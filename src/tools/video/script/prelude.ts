/** What every Blood script has at hand, written in Blood itself. Only what a script uses is built. Sine and cosine are worked out here, so that a script which moves a million points need not leave the fast code for them. */
export const PRELUDE = `
const PI = 3.141592653589793
const TAU = 6.283185307179586
fn sin(x: f64) -> f64 { let q = nearest(x * 0.6366197723675814); if abs(x) > 1000000.0 { return far_sin(x) } let r = (x - q * 1.5707963267341256) - q * 6.077100506506192e-11; quarter(r, i32(q) & 3) }
fn cos(x: f64) -> f64 { let q = nearest(x * 0.6366197723675814); if abs(x) > 1000000.0 { return far_sin(x + 1.5707963267948966) } let r = (x - q * 1.5707963267341256) - q * 6.077100506506192e-11; quarter(r, (i32(q) + 1) & 3) }
fn quarter(r: f64, k: i32) -> f64 { let z = r * r; let v = if k & 1 == 0 { r + r * z * (-0.16666666666666632 + z * (0.00833333333332249 + z * (-0.0001984126982985795 + z * (0.0000027557313707070068 + z * (-2.5050760253406863e-8 + z * 1.58969099521155e-10))))) } else { 1.0 - 0.5 * z + z * z * (0.0416666666666666 + z * (-0.001388888888887411 + z * (0.00002480158728947673 + z * (-2.7557314351390663e-7 + z * (2.087572321298175e-9 - z * 1.1359647557788195e-11))))) }; if k & 2 == 0 { v } else { -v } }
fn tan(x: f64) -> f64 { sin(x) / cos(x) }
fn radians(d: f64) -> f64 { d * 0.017453292519943295 }
fn degrees(r: f64) -> f64 { r * 57.29577951308232 }
fn fract(x: f64) -> f64 { x - floor(x) }
fn modulo(a: f64, b: f64) -> f64 { a - b * floor(a / b) }
fn mix(a: f64, b: f64, k: f64) -> f64 { a + (b - a) * k }
fn mix(a: vec3, b: vec3, k: f64) -> vec3 { a + (b - a) * k }
fn clamp(x: f64, lo: f64, hi: f64) -> f64 { max(lo, min(hi, x)) }
fn clamp(x: i32, lo: i32, hi: i32) -> i32 { max(lo, min(hi, x)) }
fn step(edge: f64, x: f64) -> f64 { if x < edge { 0.0 } else { 1.0 } }
fn smoothstep(a: f64, b: f64, x: f64) -> f64 { let t = clamp((x - a) / (b - a), 0.0, 1.0); t * t * (3.0 - 2.0 * t) }
fn sign(x: f64) -> f64 { if x > 0.0 { 1.0 } else if x < 0.0 { -1.0 } else { 0.0 } }
fn hypot(a: f64, b: f64) -> f64 { sqrt(a * a + b * b) }
fn dot(a: vec3, b: vec3) -> f64 { a.x * b.x + a.y * b.y + a.z * b.z }
fn dot(a: vec2, b: vec2) -> f64 { a.x * b.x + a.y * b.y }
fn cross(a: vec3, b: vec3) -> vec3 { vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x) }
fn length(a: vec3) -> f64 { sqrt(a.x * a.x + a.y * a.y + a.z * a.z) }
fn length(a: vec2) -> f64 { sqrt(a.x * a.x + a.y * a.y) }
fn distance(a: vec3, b: vec3) -> f64 { length(a - b) }
fn distance(a: vec2, b: vec2) -> f64 { length(a - b) }
fn normalize(a: vec3) -> vec3 { let l = length(a); if l > 0.0 { a / l } else { a } }
fn turn_x(p: vec3, a: f64) -> vec3 { let c = cos(a); let s = sin(a); vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c) }
fn turn_y(p: vec3, a: f64) -> vec3 { let c = cos(a); let s = sin(a); vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) }
fn turn_z(p: vec3, a: f64) -> vec3 { let c = cos(a); let s = sin(a); vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z) }
fn scramble(a: u32) -> u32 { let mut h = a; h = h ^ (h >> 16); h = h * 0x45d9f3bu32; h = h ^ (h >> 16); h = h * 0x45d9f3bu32; h ^ (h >> 16) }
fn chance(n: i32) -> f64 { f64(scramble(u32(n) + 0x9e3779b9u32)) / 4294967296.0 }
fn corner(x: i32, y: i32, z: i32) -> f64 { f64(scramble(u32(x) * 73856093u32 ^ u32(y) * 19349663u32 ^ u32(z) * 83492791u32)) / 2147483648.0 - 1.0 }
fn noise(p: vec3) -> f64 { let a = vec3(floor(p.x), floor(p.y), floor(p.z)); let f = p - a; let x = i32(a.x); let y = i32(a.y); let z = i32(a.z); let u = f.x * f.x * f.x * (f.x * (f.x * 6.0 - 15.0) + 10.0); let v = f.y * f.y * f.y * (f.y * (f.y * 6.0 - 15.0) + 10.0); let w = f.z * f.z * f.z * (f.z * (f.z * 6.0 - 15.0) + 10.0); mix(mix(mix(corner(x, y, z), corner(x + 1, y, z), u), mix(corner(x, y + 1, z), corner(x + 1, y + 1, z), u), v), mix(mix(corner(x, y, z + 1), corner(x + 1, y, z + 1), u), mix(corner(x, y + 1, z + 1), corner(x + 1, y + 1, z + 1), u), v), w) }
fn clouds(p: vec3, detail: i32) -> f64 { let mut sum = 0.0; let mut a = 0.5; let mut q = p; for i in 0..detail { sum += noise(q) * a; q = q * 2.03 + 17.1; a *= 0.5 } sum }
`;
