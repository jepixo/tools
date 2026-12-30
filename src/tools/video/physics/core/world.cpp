// Real-time physics for things: bodies, joints, areas, characters and questions such as "what does this ray hit".
// The solver is Jolt, as Godot 4.8 ships it (thirdparty/jolt_physics). What is ours is the thin way in from the page.
// How a character moves is Godot's own code (slide.h), and so is how its moves are tried out (`Walker::test`, after
// modules/jolt_physics/spaces/jolt_physics_direct_space_state_3d.cpp, MIT, see public/licenses/godot.txt).
// Everything goes in and out through `io`, a table of numbers, so the page needs no glue code.
#include <Jolt/Jolt.h>
#include <Jolt/Core/UnorderedSet.h>
#include <Jolt/Core/TempAllocator.h>
#include <Jolt/Core/JobSystemSingleThreaded.h>
#include <Jolt/Physics/PhysicsSettings.h>
#include <Jolt/Physics/PhysicsSystem.h>
#include <Jolt/Physics/StateRecorder.h>
#include <Jolt/Physics/Body/BodyCreationSettings.h>
#include <Jolt/Physics/Body/BodyFilter.h>
#include <Jolt/Physics/Collision/CastResult.h>
#include <Jolt/Physics/Collision/RayCast.h>
#include <Jolt/Physics/Collision/ShapeCast.h>
#include <Jolt/Physics/Collision/CollidePointResult.h>
#include <Jolt/Physics/Collision/CollisionCollectorImpl.h>
#include <Jolt/Physics/Collision/InternalEdgeRemovingCollector.h>
#include <Jolt/Physics/Collision/EstimateCollisionResponse.h>
#include <Jolt/Physics/Collision/GroupFilter.h>
#include <Jolt/Physics/Collision/BroadPhase/BroadPhaseLayerInterfaceMask.h>
#include <Jolt/Physics/Collision/BroadPhase/ObjectVsBroadPhaseLayerFilterMask.h>
#include <Jolt/Physics/Collision/ObjectLayerPairFilterMask.h>
#include <Jolt/Physics/Collision/Shape/BoxShape.h>
#include <Jolt/Physics/Collision/Shape/SphereShape.h>
#include <Jolt/Physics/Collision/Shape/CapsuleShape.h>
#include <Jolt/Physics/Collision/Shape/CylinderShape.h>
#include <Jolt/Physics/Collision/Shape/ConvexHullShape.h>
#include <Jolt/Physics/Collision/Shape/MeshShape.h>
#include <Jolt/Physics/Collision/Shape/ScaledShape.h>
#include <Jolt/Physics/Collision/Shape/StaticCompoundShape.h>
#include <Jolt/Physics/Collision/Shape/RotatedTranslatedShape.h>
#include <Jolt/Physics/Collision/Shape/TriangleShape.h>
#include <Jolt/Physics/Collision/CollisionDispatch.h>
#include <Jolt/Physics/Collision/PhysicsMaterialSimple.h>
#include <Jolt/Physics/Constraints/FixedConstraint.h>
#include <Jolt/Physics/Constraints/PointConstraint.h>
#include <Jolt/Physics/Constraints/HingeConstraint.h>
#include <Jolt/Physics/Constraints/SliderConstraint.h>
#include <Jolt/Physics/Constraints/DistanceConstraint.h>
#include <Jolt/Physics/Constraints/ConeConstraint.h>
#include <Jolt/Physics/Constraints/SwingTwistConstraint.h>
#include <new>
#include <string.h>
#include "slide.h"
using namespace JPH;
template <class T> static T Min(T a, T b) { return a < b ? a : b; }
template <class T> static T Max(T a, T b) { return a > b ? a : b; }

#define OUT(name) extern "C" __attribute__((export_name(#name)))
#define IO 65536
static float io[IO];
static uint32 *ion = (uint32 *)io;
static inline Vec3 v3(const float *p) { return Vec3(p[0], p[1], p[2]); }
static inline void put(float *p, Vec3Arg v) { p[0] = v.GetX(); p[1] = v.GetY(); p[2] = v.GetZ(); }
static inline Vec3 J(const Vector3 &v) { return Vec3(v.x, v.y, v.z); }
static inline Vector3 G(Vec3Arg v) { return Vector3(v.GetX(), v.GetY(), v.GetZ()); }

enum { FREE = 0, STILL = 1, LED = 2, AREA = 3, WALKER = 4 };
struct Extra { uint8 kind; bool oneway; Vec3 up; Vec3 belt; };

/* What touched what in the last step. Each has 12 numbers: which (0 began, 1 ended), body, body, how hard, where, which way, how fast it slid along. */
static Array<float> news;
static Array<Extra> extra;
static PhysicsSystem *world;
static TempAllocatorImplWithMallocFallback *temp;
static JobSystemSingleThreaded *jobs;
static Array<Ref<Shape>> shapes;
static Array<Ref<TwoBodyConstraint>> joints;
static Array<float> breaks;
static bool ready;

class Listener final : public ContactListener {
	/* A platform that can be jumped through lets everything pass that comes from below or that is already in it. */
	static bool lets(const Body &p, const Body &o, Vec3 normal, float deep) {
		const Extra &e = extra[p.GetID().GetIndex()]; if (!e.oneway) return false; Vec3 up = p.GetRotation() * e.up; float into = (o.GetLinearVelocity() - p.GetLinearVelocity()).Dot(up);
		return normal.Dot(up) < 0.7f || into > 0.05f || deep > 0.12f;
	}
public:
	ValidateResult OnContactValidate(const Body &a, const Body &b, RVec3Arg, const CollideShapeResult &r) override {
		Vec3 n = r.mPenetrationAxis.NormalizedOr(Vec3::sAxisY()); // From the first to the second.
		if (lets(a, b, n, r.mPenetrationDepth) || lets(b, a, -n, r.mPenetrationDepth)) return ValidateResult::RejectContact;
		return extra[a.GetID().GetIndex()].oneway || extra[b.GetID().GetIndex()].oneway ? ValidateResult::AcceptContact : ValidateResult::AcceptAllContactsForThisBodyPair;
	}
	void belts(const Body &a, const Body &b, ContactSettings &s) { const Extra &x = extra[a.GetID().GetIndex()], &y = extra[b.GetID().GetIndex()]; s.mRelativeLinearSurfaceVelocity = b.GetRotation() * y.belt - a.GetRotation() * x.belt; }
	void OnContactAdded(const Body &a, const Body &b, const ContactManifold &m, ContactSettings &s) override {
		belts(a, b, s); float hard = 0, slip = 0; Vec3 at = Vec3(m.GetWorldSpaceContactPointOn1(0));
		if (!s.mIsSensor) { Vec3 v = b.GetPointVelocity(RVec3(at)) - a.GetPointVelocity(RVec3(at)); hard = Max(0.0f, -v.Dot(m.mWorldSpaceNormal)); slip = (v + hard * m.mWorldSpaceNormal).Length(); }
		say(0, a.GetID(), b.GetID(), hard, at, m.mWorldSpaceNormal, slip);
	}
	void OnContactPersisted(const Body &a, const Body &b, const ContactManifold &, ContactSettings &s) override { belts(a, b, s); }
	void OnContactRemoved(const SubShapeIDPair &p) override { say(1, p.GetBody1ID(), p.GetBody2ID(), 0, Vec3::sZero(), Vec3::sZero(), 0); }
	static void say(int what, BodyID a, BodyID b, float hard, Vec3 at, Vec3 n, float slip) { if (news.size() > 60000) return; float l[12] = { (float)what, (float)a.GetIndex(), (float)b.GetIndex(), hard, at.GetX(), at.GetY(), at.GetZ(), n.GetX(), n.GetY(), n.GetZ(), slip, 0 }; news.insert(news.end(), l, l + 12); }
};
static Listener listener;
static BroadPhaseLayerInterfaceMask *broad;
static ObjectVsBroadPhaseLayerFilterMask *versus;
static ObjectLayerPairFilterMask pairs;
/* The highest of the sixteen layers says that something never moves by itself, so it goes into a tree of its own. */
#define REST 0x8000u
class Pair final : public ObjectLayerPairFilter { public: bool ShouldCollide(ObjectLayer a, ObjectLayer b) const override { uint32 ga = ObjectLayerPairFilterMask::sGetGroup(a), gb = ObjectLayerPairFilterMask::sGetGroup(b), ma = ObjectLayerPairFilterMask::sGetMask(a), mb = ObjectLayerPairFilterMask::sGetMask(b); return (ga & mb & 0x7fff) || (gb & ma & 0x7fff); } };
class Broad final : public ObjectVsBroadPhaseLayerFilter { public: bool ShouldCollide(ObjectLayer a, BroadPhaseLayer b) const override { return !(ObjectLayerPairFilterMask::sGetGroup(a) & REST) || (BroadPhaseLayer::Type)b != 0; } };
static Pair pair; static Broad wide;

static float sFriction(const Body &a, const SubShapeID &, const Body &b, const SubShapeID &) { return Min(a.GetFriction(), b.GetFriction()); }
static float sBounce(const Body &a, const SubShapeID &, const Body &b, const SubShapeID &) { return Clamp(a.GetRestitution() + b.GetRestitution(), 0.0f, 1.0f); }

/* What hangs together by a joint does not collide, unless it should. Each body is a member under its own number. */
struct Apart final : public GroupFilter { static uint64 word(uint32 a, uint32 b) { return a < b ? (uint64(a) << 32) | b : (uint64(b) << 32) | a; } bool CanCollide(const CollisionGroup &a, const CollisionGroup &b) const override; };
static UnorderedSet<uint64> apart; static Ref<Apart> filter;
bool Apart::CanCollide(const CollisionGroup &a, const CollisionGroup &b) const { return apart.empty() || apart.find(word(a.GetSubGroupID(), b.GetSubGroupID())) == apart.end(); }

/* A character. */
struct Walker final : public Mover {
	BodyID id; uint32 mask = 0x7fff; float turn[4] = { 0, 0, 0, 1 };
	struct Not final : public BodyFilter { BodyID self; int other; bool ShouldCollide(const BodyID &b) const override { return b != self && (int)b.GetIndex() != other; } bool ShouldCollideLocked(const Body &b) const override { return !b.IsSensor() && (apart.empty() || apart.find(Apart::word(self.GetIndex(), b.GetID().GetIndex())) == apart.end()); } };
	struct Sees final : public ObjectLayerFilter { uint32 mask; bool ShouldCollide(ObjectLayer l) const override { return ObjectLayerPairFilterMask::sGetGroup(l) & mask & 0x7fff; } };
	/* Platforms that can be jumped through, for a move that goes `way`. */
	static bool passes(const Body &b, Vec3 normal, float deep, Vec3 way) { const Extra &e = extra[b.GetID().GetIndex()]; if (!e.oneway) return false; Vec3 up = b.GetRotation() * e.up; return normal.Dot(up) < 0.7f || way.Dot(up) > 1e-5f || deep > 0.08f; }
	template <class T> void collide(const Shape *s, RMat44Arg at, const CollideShapeSettings &q, const Not &n, T &c) { Sees sees; sees.mask = mask; world->GetNarrowPhaseQueryNoLock().CollideShapeWithInternalEdgeRemoval(s, Vec3::sOne(), at, q, at.GetTranslation(), c, BroadPhaseLayerFilter(), sees, n); }
	bool test(const MotionParameters &p, MotionResult &r) override {
		const Body *me = world->GetBodyLockInterfaceNoLock().TryGetBody(id); const Shape *s = me->GetShape(); Quat q = me->GetRotation(); Vec3 motion = J(p.motion); const float margin = Max(p.margin, 0.0001f);
		RMat44 at = RMat44::sRotationTranslation(q, RVec3(J(p.from))).PreTranslated(s->GetCenterOfMass()); Not n; n.self = id; n.other = p.exclude; Vec3 recovery = Vec3::sZero(); bool recovered = false; const BodyLockInterfaceNoLock &all = world->GetBodyLockInterfaceNoLock();
		// Out of whatever it stands in.
		CollideShapeSettings cs; cs.mMaxSeparationDistance = margin;
		for (int i = 0; i < 4; i++) {
			AllHitCollisionCollector<CollideShapeCollector> c; collide(s, at, cs, n, c); int many = 0; Vec3 step = Vec3::sZero();
			for (const CollideShapeResult &h : c.mHits) {
				Vec3 axis = h.mPenetrationAxis.NormalizedOr(Vec3::sAxisY()); const Body *o = all.TryGetBody(h.mBodyID2); if (!o || passes(*o, -axis, h.mPenetrationDepth, motion)) continue; many++;
				float deep = axis.Dot(h.mContactPointOn1 + axis * margin + step) - axis.Dot(h.mContactPointOn2); if (deep > 0) step -= axis * (deep * 0.4f);
			}
			if (!many) break; recovered = true; if (step == Vec3::sZero()) break; recovery += step; at.SetTranslation(at.GetTranslation() + step);
		}
		// How far it can go, found by halving.
		float safe = 1, unsafe = 1; bool hit = false; const float length = motion.Length();
		if (length > 0) {
			ShapeCastSettings k; k.mBackFaceModeTriangles = EBackFaceMode::IgnoreBackFaces; k.mReturnDeepestPoint = true; AllHitCollisionCollector<CastShapeCollector> c; Sees sees; sees.mask = mask;
			world->GetNarrowPhaseQueryNoLock().CastShape(RShapeCast(s, Vec3::sOne(), at, motion), k, at.GetTranslation(), c, BroadPhaseLayerFilter(), sees, n);
			for (const ShapeCastResult &h : c.mHits) { Vec3 axis = h.mPenetrationAxis.NormalizedOr(Vec3::sAxisY()); const Body *o = all.TryGetBody(h.mBodyID2); if (!o || axis.Dot(motion) <= 1e-6f * length || passes(*o, -axis, h.mPenetrationDepth, motion)) continue; if (h.mFraction <= 0 && h.mPenetrationDepth < 1e-4f && axis.Dot(motion) < 0.02f * length) continue;
				// A little before it, as Godot's search ends within a thousandth of a metre.
				const float f = h.mFraction, slack = 0.0005f / length; hit = true; if (f < unsafe || safe == 1) { unsafe = Min(1.0f, f + slack); safe = Max(0.0f, Min(safe, f - slack)); } }
		}
		bool collided = false; r.collision_count = 0;
		if (hit || (recovered && p.recovery_as_collision)) {
			RMat44 there = at; there.SetTranslation(at.GetTranslation() + motion * unsafe); CollideShapeSettings k; k.mCollectFacesMode = ECollectFacesMode::CollectFaces; k.mMaxSeparationDistance = margin; AllHitCollisionCollector<CollideShapeCollector> c; collide(s, there, k, n, c); c.Sort(); Vec3 way = length > 0 ? motion / length : Vec3::sZero();
			for (const CollideShapeResult &h : c.mHits) {
				if (h.mPenetrationDepth + margin <= 0 || r.collision_count >= Min(p.max_collisions, MAX_COLLISIONS)) continue; Vec3 normal = -h.mPenetrationAxis.NormalizedOr(Vec3::sAxisY()); if (length > 0 && way.Dot(normal) >= -CMP_EPSILON) continue;
				const Body *o = all.TryGetBody(h.mBodyID2); if (!o || passes(*o, normal, h.mPenetrationDepth, motion)) continue; MotionCollision &m = r.collisions[r.collision_count++]; RVec3 w = there.GetTranslation() + h.mContactPointOn2;
				m.position = G(Vec3(w)); m.normal = G(normal); m.collider_velocity = G(pace(*o, w)); m.collider_angular_velocity = G(o->IsStatic() ? Vec3::sZero() : o->GetAngularVelocity()); m.depth = h.mPenetrationDepth + margin; m.collider = h.mBodyID2.GetIndex();
			}
			collided = r.collision_count > 0;
		}
		if (collided) { r.travel = G(recovery + motion * safe); r.remainder = G(motion - motion * safe); r.collision_safe_fraction = safe; r.collision_unsafe_fraction = unsafe; }
		else { r.travel = G(recovery + motion); r.remainder = Vector3(); r.collision_safe_fraction = r.collision_unsafe_fraction = 1; }
		return collided;
	}
	static Vec3 pace(const Body &o, RVec3 at) { return (o.IsStatic() ? Vec3::sZero() : o.GetPointVelocity(at)) + o.GetRotation() * extra[o.GetID().GetIndex()].belt; }
	bool speed_of(int b, const Vector3 &at, Vector3 &out) override { const Body *o = find(b); if (!o) return false; out = G(pace(*o, RVec3(J(at)))); return true; }
	bool is_character(int b) override { return extra[b].kind == WALKER; }
	static const Body *find(int b);
};
static Array<BodyID> ids; static Array<Walker *> walkers;
const Body *Walker::find(int b) { return b >= 0 && b < (int)ids.size() && !ids[b].IsInvalid() ? world->GetBodyLockInterfaceNoLock().TryGetBody(ids[b]) : nullptr; }
static Body *body(int b) { return const_cast<Body *>(Walker::find(b)); }

/* As `RegisterTypes.cpp` of Jolt, for the shapes that are made here: soft bodies, vehicles and height maps would come along with it. */
static void enlist() { CollisionDispatch::sInit(); CompoundShape::sRegister(); ConvexShape::sRegister(); StaticCompoundShape::sRegister(); TriangleShape::sRegister(); SphereShape::sRegister(); BoxShape::sRegister(); CapsuleShape::sRegister(); CylinderShape::sRegister(); MeshShape::sRegister(); ConvexHullShape::sRegister(); RotatedTranslatedShape::sRegister(); ScaledShape::sRegister(); PhysicsMaterial::sDefault = new PhysicsMaterialSimple(); }

OUT(table) float *table() { return io; }
OUT(room) void *room(int bytes) { return malloc(bytes); }
OUT(leave) void leave(void *p) { free(p); }

/* io: gravity 3. */
OUT(open) void open(int bodies, int contacts) {
	if (!ready) { ready = true; RegisterDefaultAllocator(); filter = new Apart(); enlist(); temp = new TempAllocatorImplWithMallocFallback(4 * 1024 * 1024); jobs = new JobSystemSingleThreaded(cMaxPhysicsJobs); broad = new BroadPhaseLayerInterfaceMask(2); broad->ConfigureLayer(BroadPhaseLayer(0), REST, 0); broad->ConfigureLayer(BroadPhaseLayer(1), 0x7fff, REST); }
	world = new PhysicsSystem(); world->Init(bodies, 0, contacts * 2, contacts, *broad, wide, pair);
	// What Godot sets for Jolt.
	PhysicsSettings s; s.mBaumgarte = 0.2f; s.mSpeculativeContactDistance = 0.02f; s.mPenetrationSlop = 0.02f; s.mLinearCastThreshold = 0.75f; s.mLinearCastMaxPenetration = 0.25f; s.mBodyPairCacheMaxDeltaPositionSq = 1e-6f; s.mBodyPairCacheCosMaxDeltaRotationDiv2 = 0.99984770f; s.mNumVelocitySteps = 10; s.mNumPositionSteps = 2; s.mMinVelocityForRestitution = 1.0f; s.mTimeBeforeSleep = 0.5f; s.mPointVelocitySleepThreshold = 0.03f; s.mDeterministicSimulation = true;
	world->SetPhysicsSettings(s); world->SetGravity(v3(io)); world->SetContactListener(&listener); world->SetCombineFriction(sFriction); world->SetCombineRestitution(sBounce);
	extra.clear(); extra.resize(bodies, Extra{ 0, false, Vec3::sAxisY(), Vec3::sZero() }); ids.clear(); walkers.clear(); shapes.clear(); joints.clear(); breaks.clear(); news.clear(); apart.clear();
}
OUT(close) void close() { if (!world) return; for (Walker *w : walkers) delete w; walkers.clear(); for (auto &j : joints) if (j) world->RemoveConstraint(j); joints.clear(); BodyInterface &f = world->GetBodyInterfaceNoLock(); for (BodyID id : ids) if (!id.IsInvalid()) { if (f.IsAdded(id)) f.RemoveBody(id); f.DestroyBody(id); } ids.clear(); shapes.clear(); delete world; world = nullptr; }
OUT(tune) void tune(int velocity, int position, int sleeps) { PhysicsSettings s = world->GetPhysicsSettings(); s.mNumVelocitySteps = velocity; s.mNumPositionSteps = position; s.mAllowSleeping = sleeps; world->SetPhysicsSettings(s); world->SetGravity(v3(io)); }

/* Shapes. Each gives its number, or -1 when there is nothing to make it of. */
static int keep(Shape *s) { shapes.push_back(s); return shapes.size() - 1; }
static float edge(float small) { return Min(0.05f, small * 0.08f); }
OUT(box) int box(float x, float y, float z) { x = Max(x, 1e-3f); y = Max(y, 1e-3f); z = Max(z, 1e-3f); return keep(new BoxShape(Vec3(x, y, z), edge(Min(x, Min(y, z))))); }
OUT(ball) int ball(float r) { return keep(new SphereShape(Max(r, 1e-3f))); }
OUT(pill) int pill(float half, float r) { r = Max(r, 1e-3f); return half <= 1e-4f ? ball(r) : keep(new CapsuleShape(half, r)); }
OUT(tube) int tube(float half, float r) { half = Max(half, 1e-3f); r = Max(r, 1e-3f); return keep(new CylinderShape(half, r, edge(Min(half, r)))); }
OUT(hull) int hull(const float *p, int n) { ConvexHullShapeSettings s; s.mPoints.reserve(n); Vec3 a = Vec3::sReplicate(FLT_MAX), b = -a; for (int i = 0; i < n; i++) { Vec3 v = v3(p + i * 3); a = Vec3::sMin(a, v); b = Vec3::sMax(b, v); s.mPoints.push_back(v); } s.mMaxConvexRadius = edge((b - a).ReduceMin() / 2); s.mHullTolerance = Max(1e-4f, 1e-3f * (b - a).ReduceMax()); auto r = s.Create(); return r.HasError() ? -1 : keep(const_cast<Shape *>(r.Get().GetPtr())); }
OUT(net) int net(const float *p, int n, const uint32 *t, int m) { VertexList v; v.reserve(n); for (int i = 0; i < n; i++) v.push_back(Float3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); IndexedTriangleList l; l.reserve(m); for (int i = 0; i < m; i++) l.push_back(IndexedTriangle(t[i * 3], t[i * 3 + 1], t[i * 3 + 2], 0)); MeshShapeSettings s(std::move(v), std::move(l)); s.mActiveEdgeCosThresholdAngle = 0.642787636f; auto r = s.Create(); return r.HasError() ? -1 : keep(const_cast<Shape *>(r.Get().GetPtr())); }
/* io: for each part its shape, place 3 and turn 4. */
OUT(group) int group(int n) { StaticCompoundShapeSettings s; for (int i = 0; i < n; i++) { const float *p = io + i * 8; s.AddShape(v3(p + 1), Quat(p[4], p[5], p[6], p[7]).Normalized(), shapes[(int)p[0]].GetPtr()); } auto r = s.Create(); return r.HasError() ? -1 : keep(const_cast<Shape *>(r.Get().GetPtr())); }
OUT(volume) float volume(int s) { return shapes[s]->GetVolume(); }

/* io: place 3, turn 4, speed 3, spin 3, friction, bounce, mass, slows 2, gravity, layers, sees, belt 3, up 3. flags: 1 fast, 2 one way, 4 never sleeps, 8 its own turn is locked, 16 flat (x and y only). */
OUT(add) int add(int shape, int kind, int flags, int locks) {
	const float *p = io; BodyCreationSettings s; s.SetShape(shapes[shape]); s.mPosition = RVec3(v3(p)); s.mRotation = Quat(p[3], p[4], p[5], p[6]).Normalized(); bool rest = kind == STILL;
	s.mMotionType = rest ? EMotionType::Static : kind == FREE ? EMotionType::Dynamic : EMotionType::Kinematic; s.mIsSensor = kind == AREA; s.mObjectLayer = ObjectLayerPairFilterMask::sGetObjectLayer(((uint32)p[19] & 0x7fff) | (rest ? REST : 0), (uint32)p[20] & 0x7fff); s.mCollideKinematicVsNonDynamic = kind == AREA || kind == WALKER;
	if (!rest) { s.mLinearVelocity = v3(p + 7); s.mAngularVelocity = v3(p + 10); } s.mFriction = p[13]; s.mRestitution = p[14]; s.mLinearDamping = p[16]; s.mAngularDamping = p[17]; s.mGravityFactor = p[18]; s.mEnhancedInternalEdgeRemoval = true; s.mAllowSleeping = !(flags & 4) && kind != AREA && kind != WALKER; if (flags & 1) s.mMotionQuality = EMotionQuality::LinearCast;
	if (kind == FREE) { uint32 dof = 63 & ~(uint32)locks; if (flags & 16) dof &= (uint32)EAllowedDOFs::Plane2D; if (flags & 8) dof &= 7; if (!dof) dof = 7; s.mAllowedDOFs = EAllowedDOFs(dof); s.mOverrideMassProperties = EOverrideMassProperties::CalculateInertia; s.mMassPropertiesOverride.mMass = Max(p[15], 1e-3f); if (shapes[shape]->MustBeStatic()) return -1; }
	BodyInterface &f = world->GetBodyInterfaceNoLock(); Body *b = f.CreateBody(s); if (!b) return -1; int i = b->GetID().GetIndex(); if ((int)ids.size() <= i) ids.resize(i + 1); ids[i] = b->GetID(); b->SetCollisionGroup(CollisionGroup(filter, 0, i)); extra[i] = Extra{ (uint8)kind, (flags & 2) != 0, v3(p + 24).NormalizedOr(Vec3::sAxisY()), v3(p + 21) };
	f.AddBody(b->GetID(), rest ? EActivation::DontActivate : EActivation::Activate); return i;
}
OUT(drop) void drop(int i) { if (!body(i)) return; BodyInterface &f = world->GetBodyInterfaceNoLock(); for (Walker *&w : walkers) if (w && w->id == ids[i]) { delete w; w = nullptr; } for (auto &j : joints) if (j && (j->GetBody1()->GetID() == ids[i] || j->GetBody2()->GetID() == ids[i])) { world->RemoveConstraint(j); j = nullptr; } f.RemoveBody(ids[i]); f.DestroyBody(ids[i]); ids[i] = BodyID(); }
/* io: place 3, turn 4. `time` over 0 leads it there within that time, so that it pushes what is in its way. */
OUT(place) void place(int i, float time) { Body *b = body(i); if (!b) return; BodyInterface &f = world->GetBodyInterfaceNoLock(); Quat q = Quat(io[3], io[4], io[5], io[6]).Normalized(); if (time > 0 && b->IsKinematic()) f.MoveKinematic(ids[i], RVec3(v3(io)), q, time); else f.SetPositionAndRotation(ids[i], RVec3(v3(io)), q, EActivation::Activate); }
OUT(speed) void speed(int i) { Body *b = body(i); if (b && !b->IsStatic()) world->GetBodyInterfaceNoLock().SetLinearAndAngularVelocity(ids[i], v3(io), v3(io + 3)); }
/* io: what, at. 0 a knock, 1 a push for as long as this step lasts, 2 a twist, 3 a knock that turns. */
OUT(push) void push(int i, int how) { Body *b = body(i); if (!b || !b->IsDynamic()) return; BodyInterface &f = world->GetBodyInterfaceNoLock(); if (!b->IsActive()) f.ActivateBody(ids[i]); if (how == 0) b->AddImpulse(v3(io), RVec3(v3(io + 3))); else if (how == 1) b->AddForce(v3(io), RVec3(v3(io + 3))); else if (how == 2) b->AddTorque(v3(io)); else b->AddAngularImpulse(v3(io)); }
OUT(wake) void wake(int i, int on) { if (!body(i)) return; if (on) world->GetBodyInterfaceNoLock().ActivateBody(ids[i]); else world->GetBodyInterfaceNoLock().DeactivateBody(ids[i]); }
/* 0 friction, 1 bounce, 2 gravity, 3 slows, 4 slows its spin, 5 layers, 6 what it sees. */
OUT(set) void set(int i, int what, float v) { Body *b = body(i); if (!b) return; BodyInterface &f = world->GetBodyInterfaceNoLock(); if (what == 0) b->SetFriction(v); else if (what == 1) b->SetRestitution(v); else if (what == 2) f.SetGravityFactor(ids[i], v); else if (what > 4) { uint32 l = b->GetObjectLayer(), g = ObjectLayerPairFilterMask::sGetGroup(l), m = ObjectLayerPairFilterMask::sGetMask(l); if (what == 5) g = ((uint32)v & 0x7fff) | (g & REST); else m = (uint32)v & 0x7fff; f.SetObjectLayer(ids[i], ObjectLayerPairFilterMask::sGetObjectLayer(g, m)); } else if (b->IsDynamic()) { if (what == 3) b->GetMotionProperties()->SetLinearDamping(v); else b->GetMotionProperties()->SetAngularDamping(v); } }
OUT(reshape) void reshape(int i, int s) { if (body(i)) world->GetBodyInterfaceNoLock().SetShape(ids[i], shapes[s], extra[i].kind == FREE, EActivation::Activate); }
/* Water up to a height, or any plane. io: a place on it 3, its normal 3, how it flows 3. */
OUT(floats) int floats(int i, float buoyancy, float drag, float spin, float dt) { Body *b = body(i); if (!b || !b->IsDynamic()) return 0; if (!b->IsActive()) return 0; return b->ApplyBuoyancyImpulse(RVec3(v3(io)), v3(io + 3), buoyancy, drag, spin, v3(io + 6), world->GetGravity(), dt); }
/* How much of it is under that plane, from 0 to 1. */
OUT(under) float under(int i) { Body *b = body(i); if (!b) return 0; float all, wet; Vec3 mid; b->GetSubmergedVolume(RVec3(v3(io)), v3(io + 3), all, wet, mid); return all > 0 ? wet / all : 0; }

/* Joints. io: where 3, axis 3, from, to, spring (turns a second), damped, motor speed, motor strength, friction, breaks at, second place 3. */
OUT(join) int join(int kind, int a, int b, int collide) {
	const float *p = io; Body *x = a < 0 ? &Body::sFixedToWorld : body(a), *y = b < 0 ? &Body::sFixedToWorld : body(b); if (!x || !y || x == y) return -1; RVec3 at(v3(p)); Vec3 axis = v3(p + 3).NormalizedOr(Vec3::sAxisY()), side = axis.GetNormalizedPerpendicular(); float lo = p[6], hi = p[7]; TwoBodyConstraint *c = nullptr;
	if (kind == 0) { FixedConstraintSettings s; s.mAutoDetectPoint = true; c = s.Create(*x, *y); }
	else if (kind == 1) { PointConstraintSettings s; s.mPoint1 = s.mPoint2 = at; c = s.Create(*x, *y); }
	else if (kind == 2) { HingeConstraintSettings s; s.mPoint1 = s.mPoint2 = at; s.mHingeAxis1 = s.mHingeAxis2 = axis; s.mNormalAxis1 = s.mNormalAxis2 = side; if (lo < hi) { s.mLimitsMin = Clamp(lo, -JPH_PI, 0.0f); s.mLimitsMax = Clamp(hi, 0.0f, JPH_PI); if (p[8] > 0) s.mLimitsSpringSettings = SpringSettings(ESpringMode::FrequencyAndDamping, p[8], p[9]); } s.mMaxFrictionTorque = p[12]; if (p[11] > 0) s.mMotorSettings.SetTorqueLimit(p[11]); HingeConstraint *h = (HingeConstraint *)s.Create(*x, *y); if (p[11] > 0) { h->SetMotorState(EMotorState::Velocity); h->SetTargetAngularVelocity(p[10]); } c = h; }
	else if (kind == 3) { SliderConstraintSettings s; s.mPoint1 = s.mPoint2 = at; s.SetSliderAxis(axis); if (lo < hi) { s.mLimitsMin = Min(lo, 0.0f); s.mLimitsMax = Max(hi, 0.0f); if (p[8] > 0) s.mLimitsSpringSettings = SpringSettings(ESpringMode::FrequencyAndDamping, p[8], p[9]); } s.mMaxFrictionForce = p[12]; if (p[11] > 0) s.mMotorSettings.SetForceLimit(p[11]); SliderConstraint *h = (SliderConstraint *)s.Create(*x, *y); if (p[11] > 0) { h->SetMotorState(EMotorState::Velocity); h->SetTargetVelocity(p[10]); } c = h; }
	else if (kind == 4) { DistanceConstraintSettings s; s.mPoint1 = at; s.mPoint2 = RVec3(v3(p + 14)); s.mMinDistance = lo; s.mMaxDistance = hi; if (p[8] > 0) s.mLimitsSpringSettings = SpringSettings(ESpringMode::FrequencyAndDamping, p[8], p[9]); c = s.Create(*x, *y); }
	else { SwingTwistConstraintSettings s; s.mPosition1 = s.mPosition2 = at; s.mTwistAxis1 = s.mTwistAxis2 = axis; s.mPlaneAxis1 = s.mPlaneAxis2 = side; s.mNormalHalfConeAngle = s.mPlaneHalfConeAngle = Clamp(hi, 0.0f, JPH_PI); s.mTwistMinAngle = -Clamp(lo, 0.0f, JPH_PI); s.mTwistMaxAngle = Clamp(lo, 0.0f, JPH_PI); s.mMaxFrictionTorque = p[12]; c = s.Create(*x, *y); }
	if (!collide && a >= 0 && b >= 0) apart.insert(Apart::word(a, b));
	world->AddConstraint(c); joints.push_back(c); breaks.push_back(p[13]); if (a >= 0) wake(a, 1); if (b >= 0) wake(b, 1); return joints.size() - 1;
}
OUT(part) void part(int j) { if (j >= 0 && j < (int)joints.size() && joints[j]) { world->RemoveConstraint(joints[j]); joints[j] = nullptr; } }
/* A motor's speed and strength while it runs. */
OUT(drive) void drive(int j, float speed, float strength) { if (j < 0 || j >= (int)joints.size() || !joints[j]) return; TwoBodyConstraint *c = joints[j]; if (c->GetSubType() == EConstraintSubType::Hinge) { HingeConstraint *h = (HingeConstraint *)c; h->GetMotorSettings().SetTorqueLimit(strength); h->SetMotorState(strength > 0 ? EMotorState::Velocity : EMotorState::Off); h->SetTargetAngularVelocity(speed); } else if (c->GetSubType() == EConstraintSubType::Slider) { SliderConstraint *h = (SliderConstraint *)c; h->GetMotorSettings().SetForceLimit(strength); h->SetMotorState(strength > 0 ? EMotorState::Velocity : EMotorState::Off); h->SetTargetVelocity(speed); } world->GetBodyInterfaceNoLock().ActivateConstraint(c); }
static float pulls(TwoBodyConstraint *c) { switch (c->GetSubType()) { case EConstraintSubType::Fixed: return ((FixedConstraint *)c)->GetTotalLambdaPosition().Length() + ((FixedConstraint *)c)->GetTotalLambdaRotation().Length(); case EConstraintSubType::Point: return ((PointConstraint *)c)->GetTotalLambdaPosition().Length(); case EConstraintSubType::Hinge: return ((HingeConstraint *)c)->GetTotalLambdaPosition().Length(); case EConstraintSubType::Distance: return fabsf(((DistanceConstraint *)c)->GetTotalLambdaPosition()); case EConstraintSubType::SwingTwist: return ((SwingTwistConstraint *)c)->GetTotalLambdaPosition().Length(); default: return 0; } }

/* One step. Says how many joints broke; their numbers are in io. */
OUT(step) int step(float dt, int times) { news.clear(); world->Update(dt, times, temp, jobs); int n = 0; for (size_t j = 0; j < joints.size(); j++) if (joints[j] && breaks[j] > 0 && pulls(joints[j]) / (dt / times) > breaks[j]) { part(j); if (n < IO) io[n++] = j; } return n; }
OUT(told) int told() { return news.size() / 12; }
OUT(newsAt) float *newsAt() { return news.data(); }
/* 14 numbers a body: place, turn, speed, spin, whether it is awake. */
OUT(read) int read(float *out) { int n = ids.size(); for (int i = 0; i < n; i++) { float *o = out + i * 14; const Body *b = Walker::find(i); if (!b) { memset(o, 0, 56); o[6] = 1; continue; } put(o, Vec3(b->GetPosition())); Quat q = b->GetRotation(); o[3] = q.GetX(); o[4] = q.GetY(); o[5] = q.GetZ(); o[6] = q.GetW(); if (b->IsStatic()) { memset(o + 7, 0, 28); continue; } put(o + 7, b->GetLinearVelocity()); put(o + 10, b->GetAngularVelocity()); o[13] = b->IsActive() && b->IsDynamic(); } return n; }

/* What a ray meets first. io: from 3, way 3. Gives the body or -1, and in io: share of the way, place 3, normal 3. */
struct Seen final : public ObjectLayerFilter { uint32 mask; bool ShouldCollide(ObjectLayer l) const override { return ObjectLayerPairFilterMask::sGetGroup(l) & mask & 0x7fff; } };
struct But final : public BodyFilter { int not_; bool areas; bool ShouldCollide(const BodyID &b) const override { return (int)b.GetIndex() != not_; } bool ShouldCollideLocked(const Body &b) const override { return areas || !b.IsSensor(); } };
OUT(ray) int ray(int mask, int except, int areas) { RRayCast r(RVec3(v3(io)), v3(io + 3)); RayCastResult h; Seen s; s.mask = mask; But n; n.not_ = except; n.areas = areas; if (!world->GetNarrowPhaseQueryNoLock().CastRay(r, h, BroadPhaseLayerFilter(), s, n)) return -1; RVec3 at = r.GetPointOnRay(h.mFraction); const Body *b = world->GetBodyLockInterfaceNoLock().TryGetBody(h.mBodyID); Vec3 up = b->GetWorldSpaceSurfaceNormal(h.mSubShapeID2, at); io[0] = h.mFraction; put(io + 1, Vec3(at)); put(io + 4, up); return h.mBodyID.GetIndex(); }
/* The same with a shape. io: from 3, turn 4, way 3. */
OUT(cast) int cast(int shape, int mask, int except) { const Shape *k = shapes[shape]; RShapeCast r = RShapeCast::sFromWorldTransform(k, Vec3::sOne(), RMat44::sRotationTranslation(Quat(io[3], io[4], io[5], io[6]).Normalized(), RVec3(v3(io))), v3(io + 7)); Seen s; s.mask = mask; But n; n.not_ = except; n.areas = false; ClosestHitCollisionCollector<CastShapeCollector> c; world->GetNarrowPhaseQueryNoLock().CastShape(r, ShapeCastSettings(), RVec3::sZero(), c, BroadPhaseLayerFilter(), s, n); if (!c.HadHit()) return -1; io[0] = c.mHit.mFraction; put(io + 1, c.mHit.mContactPointOn2); put(io + 4, -c.mHit.mPenetrationAxis.NormalizedOr(Vec3::sAxisY())); return c.mHit.mBodyID2.GetIndex(); }
/* Everything a shape touches where it stands. Fills io with bodies. */
OUT(touching) int touching(int shape, int mask, int except, int areas) { const Shape *k = shapes[shape]; Seen s; s.mask = mask; But n; n.not_ = except; n.areas = areas; AllHitCollisionCollector<CollideShapeCollector> c; world->GetNarrowPhaseQueryNoLock().CollideShape(k, Vec3::sOne(), RMat44::sRotationTranslation(Quat(io[3], io[4], io[5], io[6]).Normalized(), RVec3(v3(io))).PreTranslated(k->GetCenterOfMass()), CollideShapeSettings(), RVec3::sZero(), c, BroadPhaseLayerFilter(), s, n); int m = 0; for (auto &h : c.mHits) { float b = h.mBodyID2.GetIndex(); bool had = false; for (int i = 0; i < m; i++) had |= io[i] == b; if (!had && m < 1024) io[m++] = b; } return m; }

/* Characters. A body of kind WALKER is moved with this. */
OUT(walker) int walker(int b) { Walker *w = new Walker(); w->id = ids[b]; w->origin = G(Vec3(body(b)->GetPosition())); w->mask = ObjectLayerPairFilterMask::sGetMask(body(b)->GetObjectLayer()); walkers.push_back(w); return walkers.size() - 1; }
/* io: steepest floor, snaps, least angle to a wall, margin, slides, stops on slopes, even speed, held by walls, slides on ceilings, on the ground or floating, what happens on leaving a platform, up 3, locked. */
OUT(walks) void walks(int i) { Walker &w = *walkers[i]; const float *p = io; w.floor_max_angle = p[0]; w.floor_snap_length = p[1]; w.wall_min_slide_angle = p[2]; w.margin = p[3]; w.max_slides = p[4]; w.floor_stop_on_slope = p[5]; w.floor_constant_speed = p[6]; w.floor_block_on_wall = p[7]; w.slide_on_ceiling = p[8]; w.grounded = p[9]; w.platform_on_leave = (decltype(w.platform_on_leave))(int)p[10]; w.up_direction = Vector3(p[11], p[12], p[13]); w.locked_axis = p[14]; }
/* io: speed 3 in. Out: place 3, speed 3, real speed 3, floor, wall, ceiling, normal of the floor 3, of the wall 3, the platform's speed 3, how many it touched, and which. */
OUT(walk) void walk(int i, float dt) {
	Walker &w = *walkers[i]; Body *b = world->GetBodyLockInterfaceNoLock().TryGetBody(w.id); if (!b) return; w.origin = G(Vec3(b->GetPosition())); w.velocity = G(v3(io)); w.move_and_slide(dt); world->GetBodyInterfaceNoLock().SetPositionAndRotation(w.id, RVec3(J(w.origin)), b->GetRotation(), EActivation::Activate); b->SetLinearVelocity(J(w.real_velocity).Length() < 400 ? J(w.real_velocity) : Vec3::sZero());
	put(io, J(w.origin)); put(io + 3, J(w.velocity)); put(io + 6, J(w.real_velocity)); io[9] = w.collision_state.floor; io[10] = w.collision_state.wall; io[11] = w.collision_state.ceiling; put(io + 12, J(w.floor_normal)); put(io + 15, J(w.wall_normal)); put(io + 18, J(w.platform_velocity)); io[21] = w.hit_count; for (int k = 0; k < w.hit_count; k++) io[22 + k] = w.hits[k];
	b->SetLinearVelocity(Vec3::sZero());
}

/* The whole world as it is, to go on from later. */
class Tape final : public StateRecorder { public: Array<uint8> d; size_t at = 0; bool bad = false; void WriteBytes(const void *p, size_t n) override { const uint8 *c = (const uint8 *)p; d.insert(d.end(), c, c + n); } void ReadBytes(void *p, size_t n) override { if (at + n > d.size()) { bad = true; memset(p, 0, n); return; } memcpy(p, d.data() + at, n); at += n; } bool IsEOF() const override { return at >= d.size(); } bool IsFailed() const override { return bad; } };
static Tape tape;
/* Characters stand in the bodies, but what they stood on last does not. */
OUT(save) int save() { tape.d.clear(); tape.at = 0; tape.bad = false; world->SaveState(tape); for (Walker *w : walkers) if (w) { tape.WriteBytes(&w->velocity, sizeof(Vector3)); tape.WriteBytes(&w->floor_normal, sizeof(Vector3)); tape.WriteBytes(&w->wall_normal, sizeof(Vector3)); tape.WriteBytes(&w->platform_velocity, sizeof(Vector3)); tape.WriteBytes(&w->platform, 4); tape.WriteBytes(&w->collision_state, 4); } return tape.d.size(); }
OUT(saved) const uint8 *saved() { return tape.d.data(); }
OUT(space) uint8 *space(int bytes) { tape.d.resize(bytes); return tape.d.data(); }
OUT(load) int load() { tape.at = 0; tape.bad = false; if (!world->RestoreState(tape)) return 0; for (Walker *w : walkers) if (w) { tape.ReadBytes(&w->velocity, sizeof(Vector3)); tape.ReadBytes(&w->floor_normal, sizeof(Vector3)); tape.ReadBytes(&w->wall_normal, sizeof(Vector3)); tape.ReadBytes(&w->platform_velocity, sizeof(Vector3)); tape.ReadBytes(&w->platform, 4); tape.ReadBytes(&w->collision_state, 4); } return !tape.bad; }
