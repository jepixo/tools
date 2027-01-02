import { mapped, opt, reader } from '../fire/nodes';
import { calledOf } from '../mesh/work';
import type { ColourNode } from '../nodes';

/** What a thing of the scene is called in Godot. */
export const kindIs = (l: ColourNode[], n: ColourNode): string => { if (n.op === 'cam3d') return 'Camera3D'; if (n.op === 'firelamp') return ['DirectionalLight3D', 'OmniLight3D', 'SpotLight3D'][opt(n, 'kind')]; if (n.op === 'rig3d') return 'Skeleton3D'; if (n.op === 'swarm') return 'GPUParticles3D'; const r = reader(mapped(l)), b = r.at(n, 'body', 'body3d'); if (r.at(n, 'body', 'walker3d')) return 'CharacterBody3D'; if (b) return ['RigidBody3D', 'StaticBody3D', 'AnimatableBody3D', 'Area3D'][opt(b, 'kind')]; return opt(n, 'kind') === 8 && !n.ins?.geo ? 'Node3D' : 'MeshInstance3D'; };
/** All things of a scene that a script may name, with what they are. */
export const kindsIn = (l: ColourNode[]): Map<string, string> => new Map(l.filter((n) => ['object3d', 'cam3d', 'firelamp', 'rig3d', 'swarm'].includes(n.op ?? '')).map((n) => [calledOf(n), kindIs(l, n)]));
