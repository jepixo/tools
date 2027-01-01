# What comes from where

| Here | From | Changed |
|---|---|---|
| `core/slide.h` | Godot 4.8-stable, `scene/3d/physics/character_body_3d.cpp` and `physics_body_3d.cpp` (MIT) | Cut out of Godot's nodes and servers. The way a move is worked out is the same. |
| `core/world.cpp`, `Walker::test` and the settings in `open` | Godot 4.8-stable, `modules/jolt_physics/spaces/jolt_physics_direct_space_state_3d.cpp`, `jolt_space_3d.cpp`, `jolt_project_settings.cpp` (MIT) | Written anew after them. The search by halving is a shape cast. |
| `world.wasm` | the two above and Jolt Physics as Godot 4.8-stable ships it, `thirdparty/jolt_physics` (MIT) | Not changed. Built by `core/build.sh`. |
| `../paths/core/paths.cpp` | Godot 4.8-stable, `modules/navigation_3d/3d/nav_mesh_generator_3d.cpp` (MIT) | Only the order of steps and the settings. |
| `../paths/paths.wasm` | the above and Recast as Godot 4.8-stable ships it, `thirdparty/recastnavigation` (zlib) | Not changed. Built by `../paths/core/build.sh`. Going from piece to piece is written here. |

The notices are in `public/licenses/godot.txt` and `public/licenses/jolt.txt` and `public/licenses/recast.txt`.
