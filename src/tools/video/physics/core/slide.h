/**************************************************************************/
/*  Taken from Godot 4.8 and cut down to what is needed here:             */
/*    scene/3d/physics/character_body_3d.cpp   (move_and_slide)           */
/*    scene/3d/physics/physics_body_3d.cpp     (move_and_collide)         */
/*  Changes: Godot's nodes, servers and object ids are gone. The body is  */
/*  asked through `Mover::test`, and bodies are plain numbers.            */
/**************************************************************************/
/* Copyright (c) 2014-present Godot Engine contributors (see AUTHORS.md). */
/* Copyright (c) 2007-2014 Juan Linietsky, Ariel Manzur.                  */
/* MIT licence. The whole text is in public/licenses/godot.txt            */
/**************************************************************************/
#pragma once
#include <math.h>

typedef float real_t;
#define CMP_EPSILON 0.00001f
#define FLOOR_ANGLE_THRESHOLD 0.01f

struct Vector3 {
	real_t x = 0, y = 0, z = 0;
	Vector3() {}
	Vector3(real_t a, real_t b, real_t c) : x(a), y(b), z(c) {}
	real_t dot(const Vector3 &o) const { return x * o.x + y * o.y + z * o.z; }
	Vector3 cross(const Vector3 &o) const { return Vector3(y * o.z - z * o.y, z * o.x - x * o.z, x * o.y - y * o.x); }
	real_t length_squared() const { return dot(*this); }
	real_t length() const { return sqrtf(dot(*this)); }
	void normalize() { real_t l = length(); if (l == 0) { x = y = z = 0; } else { x /= l; y /= l; z /= l; } }
	Vector3 normalized() const { Vector3 v = *this; v.normalize(); return v; }
	Vector3 operator+(const Vector3 &o) const { return Vector3(x + o.x, y + o.y, z + o.z); }
	Vector3 operator-(const Vector3 &o) const { return Vector3(x - o.x, y - o.y, z - o.z); }
	Vector3 operator-() const { return Vector3(-x, -y, -z); }
	Vector3 operator*(real_t k) const { return Vector3(x * k, y * k, z * k); }
	Vector3 operator/(real_t k) const { return Vector3(x / k, y / k, z / k); }
	Vector3 &operator+=(const Vector3 &o) { x += o.x; y += o.y; z += o.z; return *this; }
	Vector3 &operator-=(const Vector3 &o) { x -= o.x; y -= o.y; z -= o.z; return *this; }
	Vector3 &operator*=(real_t k) { x *= k; y *= k; z *= k; return *this; }
	bool operator==(const Vector3 &o) const { return x == o.x && y == o.y && z == o.z; }
	bool operator!=(const Vector3 &o) const { return !(*this == o); }
	/* Along the plane that has this normal. */
	Vector3 slide(const Vector3 &n) const { return *this - n * dot(n); }
	bool is_zero_approx() const { return fabsf(x) < CMP_EPSILON && fabsf(y) < CMP_EPSILON && fabsf(z) < CMP_EPSILON; }
	bool is_equal_approx(const Vector3 &o) const { return (*this - o).is_zero_approx(); }
};
inline Vector3 operator*(real_t k, const Vector3 &v) { return v * k; }
inline real_t safe_acos(real_t v) { return v <= -1 ? 3.14159265f : v >= 1 ? 0 : acosf(v); }

#define MAX_COLLISIONS 6
struct MotionCollision {
	Vector3 position, normal, collider_velocity, collider_angular_velocity;
	real_t depth = 0;
	int collider = -1;
	real_t get_angle(const Vector3 &up) const { return safe_acos(normal.dot(up)); }
};
struct MotionResult {
	Vector3 travel, remainder;
	real_t collision_safe_fraction = 0, collision_unsafe_fraction = 0;
	MotionCollision collisions[MAX_COLLISIONS];
	int collision_count = 0;
};
struct MotionParameters {
	Vector3 from, motion;
	real_t margin = 0.001f;
	int max_collisions = 1;
	bool recovery_as_collision = false;
	int exclude = -1;
	MotionParameters(const Vector3 &f, const Vector3 &m, real_t g) : from(f), motion(m), margin(g) {}
};

struct Mover {
	union CollisionState {
		unsigned state = 0;
		struct { bool floor, wall, ceiling; };
		CollisionState() {}
		CollisionState(bool f, bool w, bool c) { state = 0; floor = f; wall = w; ceiling = c; }
	};
	/* What one can set, with Godot's own values to start with. */
	real_t margin = 0.001f, floor_max_angle = 0.785398163f, floor_snap_length = 0.1f, wall_min_slide_angle = 0.261799388f;
	int max_slides = 6;
	bool floor_stop_on_slope = true, floor_constant_speed = false, floor_block_on_wall = true, slide_on_ceiling = true, grounded = true;
	enum { ADD_VELOCITY, ADD_UPWARD_VELOCITY, DO_NOTHING } platform_on_leave = ADD_VELOCITY;
	Vector3 up_direction = Vector3(0, 1, 0);
	unsigned locked_axis = 0;
	/* How it is. */
	Vector3 origin, previous_position, velocity, floor_normal, wall_normal, ceiling_normal, last_motion, real_velocity;
	Vector3 platform_velocity, platform_angular_velocity, platform_ceiling_velocity;
	int platform = -1;
	CollisionState collision_state;
	int hits[16], hit_count = 0;

	virtual ~Mover() {}
	virtual bool test(const MotionParameters &p, MotionResult &r) = 0;
	/* How fast a body goes at a place. False when it is gone. */
	virtual bool speed_of(int body, const Vector3 &at, Vector3 &out) = 0;
	virtual bool is_character(int body) = 0;

	void note(const MotionResult &r) { for (int i = 0; i < r.collision_count; i++) { bool had = false; for (int k = 0; k < hit_count; k++) had |= hits[k] == r.collisions[i].collider; if (!had && hit_count < 16) hits[hit_count++] = r.collisions[i].collider; } }

	bool move_and_collide(const MotionParameters &p_parameters, MotionResult &r_result, bool p_test_only, bool p_cancel_sliding) {
		bool colliding = test(p_parameters, r_result);

		// Restore direction of motion to be along original motion,
		// in order to avoid sliding due to recovery,
		// but only if collision depth is low enough to avoid tunneling.
		if (p_cancel_sliding) {
			real_t motion_length = p_parameters.motion.length();
			real_t precision = 0.001f;

			if (colliding) {
				// Can't just use margin as a threshold because collision depth is calculated on unsafe motion,
				// so even in normal resting cases the depth can be a bit more than the margin.
				precision += motion_length * (r_result.collision_unsafe_fraction - r_result.collision_safe_fraction);

				if (r_result.collisions[0].depth > p_parameters.margin + precision) {
					p_cancel_sliding = false;
				}
			}

			if (p_cancel_sliding) {
				// When motion is null, recovery is the resulting motion.
				Vector3 motion_normal;
				if (motion_length > CMP_EPSILON) {
					motion_normal = p_parameters.motion / motion_length;
				}

				// Check depth of recovery.
				real_t projected_length = r_result.travel.dot(motion_normal);
				Vector3 recovery = r_result.travel - motion_normal * projected_length;
				real_t recovery_length = recovery.length();
				// Fixes cases where canceling slide causes the motion to go too deep into the ground,
				// because we're only taking rest information into account and not general recovery.
				if (recovery_length < p_parameters.margin + precision) {
					// Apply adjustment to motion.
					r_result.travel = motion_normal * projected_length;
					r_result.remainder = p_parameters.motion - r_result.travel;
				}
			}
		}

		if (locked_axis & 1) r_result.travel.x = 0;
		if (locked_axis & 2) r_result.travel.y = 0;
		if (locked_axis & 4) r_result.travel.z = 0;

		if (!p_test_only) {
			origin = p_parameters.from + r_result.travel;
		}

		return colliding;
	}

	bool move_and_slide(real_t delta) {
		if (locked_axis & 1) velocity.x = 0;
		if (locked_axis & 2) velocity.y = 0;
		if (locked_axis & 4) velocity.z = 0;

		previous_position = origin;

		Vector3 current_platform_velocity = platform_velocity;

		if ((collision_state.floor || collision_state.wall) && platform >= 0) {
			// This approach makes sure there is less delay between the actual body velocity and the one we saved.
			if (!speed_of(platform, origin, current_platform_velocity)) {
				// Body is removed or destroyed, invalidate floor.
				current_platform_velocity = Vector3();
				platform = -1;
			}
		}

		hit_count = 0;

		bool was_on_floor = collision_state.floor;
		collision_state.state = 0;

		last_motion = Vector3();

		if (!current_platform_velocity.is_zero_approx()) {
			MotionParameters parameters(origin, current_platform_velocity * delta, margin);
			parameters.recovery_as_collision = true; // Also report collisions generated only from recovery.
			parameters.exclude = platform;

			MotionResult floor_result;
			if (move_and_collide(parameters, floor_result, false, false)) {
				note(floor_result);

				CollisionState result_state;
				_set_collision_direction(floor_result, result_state);
			}
		}

		if (grounded) {
			_move_and_slide_grounded(delta, was_on_floor);
		} else {
			_move_and_slide_floating(delta);
		}

		// Compute real velocity.
		real_velocity = (origin - previous_position) / delta;

		if (platform_on_leave != DO_NOTHING) {
			// Add last platform velocity when just left a moving platform.
			if (!collision_state.floor && !collision_state.wall) {
				if (platform_on_leave == ADD_UPWARD_VELOCITY && current_platform_velocity.dot(up_direction) < 0) {
					current_platform_velocity = current_platform_velocity.slide(up_direction);
				}
				velocity += current_platform_velocity;
			}
		}

		return hit_count > 0;
	}

	void _move_and_slide_grounded(real_t p_delta, bool p_was_on_floor) {
		Vector3 motion = velocity * p_delta;
		Vector3 motion_slide_up = motion.slide(up_direction);
		Vector3 prev_floor_normal = floor_normal;

		platform = -1;
		platform_velocity = Vector3();
		platform_angular_velocity = Vector3();
		platform_ceiling_velocity = Vector3();
		floor_normal = Vector3();
		wall_normal = Vector3();
		ceiling_normal = Vector3();

		// No sliding on first attempt to keep floor motion stable when possible,
		// When stop on slope is enabled or when there is no up direction.
		bool sliding_enabled = !floor_stop_on_slope;
		// Constant speed can be applied only the first time sliding is enabled.
		bool can_apply_constant_speed = sliding_enabled;
		// If the platform's ceiling push down the body.
		bool apply_ceiling_velocity = false;
		bool first_slide = true;
		bool vel_dir_facing_up = velocity.dot(up_direction) > 0;
		Vector3 total_travel;

		for (int iteration = 0; iteration < max_slides; ++iteration) {
			MotionParameters parameters(origin, motion, margin);
			parameters.max_collisions = 6; // There can be 4 collisions between 2 walls + 2 more for the floor.
			parameters.recovery_as_collision = true; // Also report collisions generated only from recovery.

			MotionResult result;
			bool collided = move_and_collide(parameters, result, false, !sliding_enabled);

			last_motion = result.travel;

			if (collided) {
				note(result);

				CollisionState previous_state = collision_state;

				CollisionState result_state;
				_set_collision_direction(result, result_state);

				// If we hit a ceiling platform, we set the vertical velocity to at least the platform one.
				if (collision_state.ceiling && platform_ceiling_velocity != Vector3() && platform_ceiling_velocity.dot(up_direction) < 0) {
					// If ceiling sliding is on, only apply when the ceiling is flat or when the motion is upward.
					if (!slide_on_ceiling || motion.dot(up_direction) < 0 || (ceiling_normal + up_direction).length() < 0.01f) {
						apply_ceiling_velocity = true;
						Vector3 ceiling_vertical_velocity = up_direction * up_direction.dot(platform_ceiling_velocity);
						Vector3 motion_vertical_velocity = up_direction * up_direction.dot(velocity);
						if (motion_vertical_velocity.dot(up_direction) > 0 || ceiling_vertical_velocity.length_squared() > motion_vertical_velocity.length_squared()) {
							velocity = ceiling_vertical_velocity + velocity.slide(up_direction);
						}
					}
				}

				if (collision_state.floor && floor_stop_on_slope && (velocity.normalized() + up_direction).length() < 0.01f) {
					Vector3 gt = origin;
					if (result.travel.length() <= margin + CMP_EPSILON) {
						gt -= result.travel;
					}
					origin = gt;
					velocity = Vector3();
					motion = Vector3();
					last_motion = Vector3();
					break;
				}

				if (result.remainder.is_zero_approx()) {
					motion = Vector3();
					break;
				}

				// Apply regular sliding by default.
				bool apply_default_sliding = true;

				// Wall collision checks.
				if (result_state.wall && (motion_slide_up.dot(wall_normal) <= 0)) {
					// Move on floor only checks.
					if (floor_block_on_wall) {
						// Needs horizontal motion from current motion instead of motion_slide_up
						// to properly test the angle and avoid standing on slopes
						Vector3 horizontal_motion = motion.slide(up_direction);
						Vector3 horizontal_normal = wall_normal.slide(up_direction).normalized();
						real_t motion_angle = fabsf(safe_acos(-horizontal_normal.dot(horizontal_motion.normalized())));

						// Avoid to move forward on a wall if floor_block_on_wall is true.
						// Applies only when the motion angle is under 90 degrees,
						// in order to avoid blocking lateral motion along a wall.
						if (motion_angle < .5 * 3.14159265f) {
							apply_default_sliding = false;
							if (p_was_on_floor && !vel_dir_facing_up) {
								// Cancel the motion.
								Vector3 gt = origin;
								real_t travel_total = result.travel.length();
								real_t cancel_dist_max = fminf(0.1f, margin * 20.0f);
								if (travel_total <= margin + CMP_EPSILON) {
									gt -= result.travel;
									result.travel = Vector3(); // Cancel for constant speed computation.
								} else if (travel_total < cancel_dist_max) { // If the movement is large the body can be prevented from reaching the walls.
									gt -= result.travel.slide(up_direction);
									// Keep remaining motion in sync with amount canceled.
									motion = motion.slide(up_direction);
									result.travel = Vector3();
								} else {
									// Travel is too high to be safely canceled, we take it into account.
									result.travel = result.travel.slide(up_direction);
									motion = result.remainder;
								}
								origin = gt;
								// Determines if you are on the ground, and limits the possibility of climbing on the walls because of the approximations.
								_snap_on_floor(true, false);
							} else {
								// If the movement is not canceled we only keep the remaining.
								motion = result.remainder;
							}

							// Apply slide on forward in order to allow only lateral motion on next step.
							Vector3 forward = wall_normal.slide(up_direction).normalized();
							motion = motion.slide(forward);

							// Scales the horizontal velocity according to the wall slope.
							if (vel_dir_facing_up) {
								Vector3 slide_motion = velocity.slide(result.collisions[0].normal);
								// Keeps the vertical motion from velocity and add the horizontal motion of the projection.
								velocity = up_direction * up_direction.dot(velocity) + slide_motion.slide(up_direction);
							} else {
								velocity = velocity.slide(forward);
							}

							// Allow only lateral motion along previous floor when already on floor.
							// Fixes slowing down when moving in diagonal against an inclined wall.
							if (p_was_on_floor && !vel_dir_facing_up && (motion.dot(up_direction) > 0.0)) {
								// Slide along the corner between the wall and previous floor.
								Vector3 floor_side = prev_floor_normal.cross(wall_normal);
								if (floor_side != Vector3()) {
									motion = floor_side * motion.dot(floor_side);
								}
							}

							// Stop all motion when a second wall is hit (unless sliding down or jumping),
							// in order to avoid jittering in corner cases.
							bool stop_all_motion = previous_state.wall && !vel_dir_facing_up;

							// Allow sliding when the body falls.
							if (!collision_state.floor && motion.dot(up_direction) < 0) {
								Vector3 slide_motion = motion.slide(wall_normal);
								// Test again to allow sliding only if the result goes downwards.
								// Fixes jittering issues at the bottom of inclined walls.
								if (slide_motion.dot(up_direction) < 0) {
									stop_all_motion = false;
									motion = slide_motion;
								}
							}

							if (stop_all_motion) {
								motion = Vector3();
								velocity = Vector3();
							}
						}
					}

					// Stop horizontal motion when under wall slide threshold.
					if (p_was_on_floor && (wall_min_slide_angle > 0.0) && result_state.wall) {
						Vector3 horizontal_normal = wall_normal.slide(up_direction).normalized();
						real_t motion_angle = fabsf(safe_acos(-horizontal_normal.dot(motion_slide_up.normalized())));
						if (motion_angle < wall_min_slide_angle) {
							motion = up_direction * motion.dot(up_direction);
							velocity = up_direction * velocity.dot(up_direction);

							apply_default_sliding = false;
						}
					}
				}

				if (apply_default_sliding) {
					// Regular sliding, the last part of the test handle the case when you don't want to slide on the ceiling.
					if ((sliding_enabled || !collision_state.floor) && (!collision_state.ceiling || slide_on_ceiling || !vel_dir_facing_up) && !apply_ceiling_velocity) {
						const MotionCollision &collision = result.collisions[0];

						Vector3 slide_motion = result.remainder.slide(collision.normal);
						if (collision_state.floor && !collision_state.wall && !motion_slide_up.is_zero_approx()) {
							// Slide using the intersection between the motion plane and the floor plane,
							// in order to keep the direction intact.
							real_t motion_length = slide_motion.length();
							slide_motion = up_direction.cross(result.remainder).cross(floor_normal);

							// Keep the length from default slide to change speed in slopes by default,
							// when constant speed is not enabled.
							slide_motion.normalize();
							slide_motion *= motion_length;
						}

						if (slide_motion.dot(velocity) > 0.0) {
							motion = slide_motion;
						} else {
							motion = Vector3();
						}

						if (slide_on_ceiling && result_state.ceiling) {
							// Apply slide only in the direction of the input motion, otherwise just stop to avoid jittering when moving against a wall.
							if (vel_dir_facing_up) {
								velocity = velocity.slide(collision.normal);
							} else {
								// Avoid acceleration in slope when falling.
								velocity = up_direction * up_direction.dot(velocity);
							}
						}
					}
					// No sliding on first attempt to keep floor motion stable when possible.
					else {
						motion = result.remainder;
						if (result_state.ceiling && !slide_on_ceiling && vel_dir_facing_up) {
							velocity = velocity.slide(up_direction);
							motion = motion.slide(up_direction);
						}
					}
				}

				total_travel += result.travel;

				// Apply Constant Speed.
				if (p_was_on_floor && floor_constant_speed && can_apply_constant_speed && collision_state.floor && !motion.is_zero_approx()) {
					Vector3 travel_slide_up = total_travel.slide(up_direction);
					motion = motion.normalized() * fmaxf(0, (motion_slide_up.length() - travel_slide_up.length()));
				}
			}
			// When you move forward in a downward slope you don’t collide because you will be in the air.
			// This test ensures that constant speed is applied, only if the player is still on the ground after the snap is applied.
			else if (floor_constant_speed && first_slide && _on_floor_if_snapped(p_was_on_floor, vel_dir_facing_up)) {
				can_apply_constant_speed = false;
				sliding_enabled = true;
				Vector3 gt = origin;
				gt = gt - result.travel;
				origin = gt;

				// Slide using the intersection between the motion plane and the floor plane,
				// in order to keep the direction intact.
				Vector3 motion_slide_norm = up_direction.cross(motion).cross(prev_floor_normal);
				motion_slide_norm.normalize();

				motion = motion_slide_norm * (motion_slide_up.length());
				collided = true;
			}

			if (!collided || motion.is_zero_approx()) {
				break;
			}

			can_apply_constant_speed = !can_apply_constant_speed && !sliding_enabled;
			sliding_enabled = true;
			first_slide = false;
		}

		_snap_on_floor(p_was_on_floor, vel_dir_facing_up);

		// Reset the gravity accumulation when touching the ground.
		if (collision_state.floor && !vel_dir_facing_up) {
			velocity = velocity.slide(up_direction);
		}
	}

	void _move_and_slide_floating(real_t p_delta) {
		Vector3 motion = velocity * p_delta;

		platform = -1;
		floor_normal = Vector3();
		platform_velocity = Vector3();
		platform_angular_velocity = Vector3();

		bool first_slide = true;
		for (int iteration = 0; iteration < max_slides; ++iteration) {
			MotionParameters parameters(origin, motion, margin);
			parameters.recovery_as_collision = true; // Also report collisions generated only from recovery.

			MotionResult result;
			bool collided = move_and_collide(parameters, result, false, false);

			last_motion = result.travel;

			if (collided) {
				note(result);

				CollisionState result_state;
				_set_collision_direction(result, result_state);

				if (result.remainder.is_zero_approx()) {
					motion = Vector3();
					break;
				}

				if (wall_min_slide_angle != 0 && safe_acos(wall_normal.dot(-velocity.normalized())) < wall_min_slide_angle + FLOOR_ANGLE_THRESHOLD) {
					motion = Vector3();
					if (result.travel.length() < margin + CMP_EPSILON) {
						Vector3 gt = origin;
						gt -= result.travel;
						origin = gt;
					}
				} else if (first_slide) {
					Vector3 motion_slide_norm = result.remainder.slide(wall_normal).normalized();
					motion = motion_slide_norm * (motion.length() - result.travel.length());
				} else {
					motion = result.remainder.slide(wall_normal);
				}

				if (motion.dot(velocity) <= 0.0) {
					motion = Vector3();
				}
			}

			if (!collided || motion.is_zero_approx()) {
				break;
			}

			first_slide = false;
		}
	}

	void apply_floor_snap() {
		if (collision_state.floor) {
			return;
		}

		// Snap by at least collision margin to keep floor state consistent.
		real_t length = fmaxf(floor_snap_length, margin);

		MotionParameters parameters(origin, -up_direction * length, margin);
		parameters.max_collisions = 4;
		parameters.recovery_as_collision = true; // Also report collisions generated only from recovery.

		MotionResult result;
		if (move_and_collide(parameters, result, true, false)) {
			CollisionState result_state;
			// Apply direction for floor only.
			_set_collision_direction(result, result_state, CollisionState(true, false, false));

			if (result_state.floor) {
				// Ensure that we only move the body along the up axis, because
				// move_and_collide may stray the object a bit when getting it unstuck.
				// Canceling this motion should not affect move_and_slide, as previous
				// calls to move_and_collide already took care of freeing the body.
				if (result.travel.length() > margin) {
					result.travel = up_direction * up_direction.dot(result.travel);
				} else {
					result.travel = Vector3();
				}

				parameters.from += result.travel;
				origin = parameters.from;
			}
		}
	}

	void _snap_on_floor(bool p_was_on_floor, bool p_vel_dir_facing_up) {
		if (collision_state.floor || !p_was_on_floor || p_vel_dir_facing_up) {
			return;
		}

		apply_floor_snap();
	}

	bool _on_floor_if_snapped(bool p_was_on_floor, bool p_vel_dir_facing_up) {
		if (up_direction == Vector3() || collision_state.floor || !p_was_on_floor || p_vel_dir_facing_up) {
			return false;
		}

		// Snap by at least collision margin to keep floor state consistent.
		real_t length = fmaxf(floor_snap_length, margin);

		MotionParameters parameters(origin, -up_direction * length, margin);
		parameters.max_collisions = 4;
		parameters.recovery_as_collision = true; // Also report collisions generated only from recovery.

		MotionResult result;
		if (move_and_collide(parameters, result, true, false)) {
			CollisionState result_state;
			// Don't apply direction for any type.
			_set_collision_direction(result, result_state, CollisionState());

			return result_state.floor;
		}

		return false;
	}

	void _set_collision_direction(const MotionResult &p_result, CollisionState &r_state, CollisionState p_apply_state = CollisionState(true, true, true)) {
		r_state.state = 0;

		real_t wall_depth = -1.0;
		real_t floor_depth = -1.0;

		bool was_on_wall = collision_state.wall;
		Vector3 prev_wall_normal = wall_normal;
		int wall_collision_count = 0;
		Vector3 combined_wall_normal;
		Vector3 tmp_wall_col; // Avoid duplicate on average calculation.

		for (int i = p_result.collision_count - 1; i >= 0; i--) {
			const MotionCollision &collision = p_result.collisions[i];

			if (grounded) {
				// Check if any collision is floor.
				real_t floor_angle = collision.get_angle(up_direction);
				if (floor_angle <= floor_max_angle + FLOOR_ANGLE_THRESHOLD) {
					r_state.floor = true;
					if (p_apply_state.floor && collision.depth > floor_depth) {
						collision_state.floor = true;
						floor_normal = collision.normal;
						floor_depth = collision.depth;
						_set_platform_data(collision);
					}
					continue;
				}

				// Check if any collision is ceiling.
				real_t ceiling_angle = collision.get_angle(-up_direction);
				if (ceiling_angle <= floor_max_angle + FLOOR_ANGLE_THRESHOLD) {
					r_state.ceiling = true;
					if (p_apply_state.ceiling) {
						platform_ceiling_velocity = collision.collider_velocity;
						ceiling_normal = collision.normal;
						collision_state.ceiling = true;
					}
					continue;
				}
			}

			// Collision is wall by default.
			r_state.wall = true;

			if (p_apply_state.wall && collision.depth > wall_depth) {
				collision_state.wall = true;
				wall_depth = collision.depth;
				wall_normal = collision.normal;

				// Don't apply wall velocity when the collider is a CharacterBody3D.
				if (!is_character(collision.collider)) {
					_set_platform_data(collision);
				}
			}

			// Collect normal for calculating average.
			if (!collision.normal.is_equal_approx(tmp_wall_col)) {
				tmp_wall_col = collision.normal;
				combined_wall_normal += collision.normal;
				wall_collision_count++;
			}
		}

		if (r_state.wall) {
			if (wall_collision_count > 1 && !r_state.floor) {
				// Check if wall normals cancel out to floor support.
				if (!r_state.floor && grounded) {
					combined_wall_normal.normalize();
					real_t floor_angle = safe_acos(combined_wall_normal.dot(up_direction));
					if (floor_angle <= floor_max_angle + FLOOR_ANGLE_THRESHOLD) {
						r_state.floor = true;
						r_state.wall = false;
						if (p_apply_state.floor) {
							collision_state.floor = true;
							floor_normal = combined_wall_normal;
						}
						if (p_apply_state.wall) {
							collision_state.wall = was_on_wall;
							wall_normal = prev_wall_normal;
						}
						return;
					}
				}
			}
		}
	}

	void _set_platform_data(const MotionCollision &p_collision) {
		platform = p_collision.collider;
		platform_velocity = p_collision.collider_velocity;
		platform_angular_velocity = p_collision.collider_angular_velocity;
	}
};
