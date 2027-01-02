import { type Gpu, type Tex } from './gpu';
import type { Room, V3 } from './scene';

/** What is all around a scene, as one map: a full turn from left to right, straight up at the top. From it come a blurred version for rough things, nine numbers for soft light, and a list of places where the light mostly comes from, for rays. */
export const WIDE = 256, HIGH = 128;
const clamp = (x: number) => Math.min(1, Math.max(0, x)), soft = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => times(a, 1 / (Math.hypot(...a) || 1)), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A lit panel at a place round and up (degrees), so wide and so high. Its edge is a little soft, and its middle brighter. */
const panel = (round: number, up: number, w: number, h: number, colour: V3, edge = 0.06) => { const a = (round * Math.PI) / 180, b = (up * Math.PI) / 180, z: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], x = unit(cross([0, 1, 0], z)), y = cross(z, x); return (d: V3): V3 => { const c = dot(d, z); if (c <= 0.05) return [0, 0, 0]; const p = Math.abs(dot(d, x) / c) / w, q = Math.abs(dot(d, y) / c) / h, k = soft(1 + edge, 1 - edge, p) * soft(1 + edge, 1 - edge, q); return k ? times(colour, k * (1.15 - 0.3 * (p * p + q * q))) : [0, 0, 0]; }; };
const STUDIO = [panel(-52, 42, 0.62, 0.5, [9, 8.8, 8.4]), panel(64, 24, 0.3, 0.75, [3.4, 3.6, 4]), panel(158, 30, 0.16, 0.8, [6.5, 6.8, 7.4]), panel(-150, 16, 0.12, 0.7, [3.6, 3.4, 3.2])];
const chance = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/** The light that comes from one side. */
const VIEWS: Record<Exclude<Room['kind'], 'picture'>, (d: V3) => V3> = {
  plain: () => [1, 1, 1],
  studio: (d) => STUDIO.reduce<V3>((s, p) => plus(s, p(d)), mix([0.1, 0.098, 0.095], [0.34, 0.345, 0.36], soft(-0.5, 0.9, d[1]))),
  day: (d) => { const up = d[1], sun = unit([-0.55, 0.62, 0.56]), near = Math.max(0, dot(d, sun)); if (up < 0) return mix([0.46, 0.43, 0.38], [0.2, 0.18, 0.155], soft(0, -0.5, up)); const sky = mix([1.05, 1.26, 1.5], [0.14, 0.4, 1.05], Math.pow(up, 0.45)), cloud = soft(0.35, 0.75, 0.5 + 0.28 * Math.sin(d[0] * 5 + Math.sin(d[2] * 4) * 1.4) + 0.25 * Math.sin(d[2] * 8 + d[0] * 6 + 1)) * soft(0.08, 0.4, up) * 0.45; return plus(mix(sky, [1.5, 1.5, 1.52], cloud), times([1.5, 1.28, 0.95], Math.pow(near, 6) * 0.55 + Math.pow(near, 60) * 5)); },
  evening: (d) => { const up = d[1], sun = unit([-0.8, 0.09, 0.5]), near = Math.max(0, dot(d, sun)); if (up < 0) return times(mix([0.34, 0.2, 0.16], [0.07, 0.05, 0.07], soft(0, -0.5, up)), 0.8); const low = mix([0.62, 0.3, 0.36], [2.3, 0.86, 0.26], Math.pow(near, 2)); return plus(mix(low, [0.075, 0.115, 0.32], Math.pow(up, 0.42)), times([3.4, 1.4, 0.42], Math.pow(near, 40) * 2.2 + Math.pow(near, 8) * 0.5)); },
  night: (d) => { const up = d[1], a = Math.atan2(d[0], d[2]); let c = mix([0.06, 0.07, 0.15], [0.014, 0.034, 0.12], soft(0, 0.7, Math.abs(up))); const i = Math.floor(a * 9), j = Math.floor(up * 16); if (up > -0.14 && up < 0.3) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const u = i + x, v = j + y, r = chance(u, v); if (r < 0.55 + Math.max(0, v) * 0.07) continue; const p = (a * 9 - u - 0.3 - 0.4 * chance(v, u)) / 1, q = up * 16 - v - 0.3 - 0.4 * chance(u + 5, v), l = Math.hypot(p, q), k = soft(0.36, 0.22, l); if (k) c = plus(c, times(([[5, 2.2, 0.7], [4.5, 3.4, 2], [0.7, 1.9, 5], [5, 0.7, 1.6]] as V3[])[Math.floor(chance(u + 9, v + 3) * 4)], k * (0.7 + chance(v, u + 2)))); } return c; },
};
const aim = (x: number, y: number, w: number, h: number): V3 => { const a = ((x + 0.5) / w) * Math.PI * 2 - Math.PI, b = ((y + 0.5) / h - 0.5) * Math.PI, c = Math.cos(b); return [Math.sin(a) * c, Math.sin(b), Math.cos(a) * c]; };
const NINE = (d: V3) => { const [x, y, z] = d; return [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)]; }, BLUNT = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25];
/** Cells of the coarse map that rays choose from, and how many choices there are. */
export const CELLS: [number, number] = [64, 32]; const PICKS = 64;
export interface Around { /** Colours, and how likely a ray is to look there. */ map: Tex; /** The same, blurred for rough things. */ blur: Tex; picks: Tex; soft: Float32Array; sig: string; /** The light from a side, for whoever needs it outside of a shader. */ from: (d: V3) => V3 }

/** Spreads a map as a surface of some roughness would, with sixty-four looks for each point (GGX, as if seen from straight above). */
const SPREAD = `in vec2 u;uniform sampler2D S;uniform float R;out vec4 o;void main(){float a=u.x*6.2831853-3.14159265,b=(u.y-.5)*3.14159265;vec3 n=vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b)),t=normalize(cross(abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),n)),e=cross(n,t);float al=R*R,w=0.;vec3 s=vec3(0.);
for(int i=0;i<64;i++){float x=(float(i)+.5)/64.,f=float(i)*2.3999632,c2=(1.-x)/(1.+(al*al-1.)*x),c=sqrt(c2),q=sqrt(max(1.-c2,0.));vec3 h=t*cos(f)*q+e*sin(f)*q+n*c,l=reflect(-n,h);float nl=dot(n,l);if(nl<=0.)continue;float d=al*al/(3.14159*pow(c2*(al*al-1.)+1.,2.)),area=1./(64.*max(d*.25,1e-4)),lod=clamp(.5*log2(area/(4.*3.14159/float(${WIDE * HIGH})))+1.,0.,6.);vec3 k=textureLod(S,vec2(atan(l.x,l.z)/6.2831853+.5,asin(clamp(l.y,-1.,1.))/3.14159265+.5),lod).rgb;s+=k*nl;w+=nl;}o=vec4(s/w,1.);}`;
/** Steps of blur in the smaller versions of the map: sharp, and then as rough as 1/4, 1/2, 3/4 and 1. */
const LEVELS = 4;

/** `under` is what the ground throws back up: it takes the place of everything below. */
export const roomOf = (gpu: Gpu, r: Room, had?: Around, under?: (light: (d: V3) => V3) => V3 | undefined): Around => {
  const sig = (under ? JSON.stringify(under((d) => [d[1], 0.5, 0.25])) : '') + JSON.stringify([r.kind, r.turn, r.bright, r.colour, r.picture && [r.picture.w, r.picture.h, r.picture.d.length]]) + (r.picture ? `/${stamp(r.picture.d)}` : ''); if (had?.sig === sig) return had;
  const turn = (r.turn * Math.PI) / 180, [s, c] = [Math.sin(turn), Math.cos(turn)], pic = r.kind === 'picture' ? r.picture : undefined, look = VIEWS[r.kind === 'picture' ? 'studio' : r.kind];
  const above = (d: V3): V3 => { const e: V3 = [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]; let l: V3; if (pic) { const x = Math.min(pic.w - 1, Math.floor((Math.atan2(e[0], e[2]) / (Math.PI * 2) + 0.5) * pic.w)), y = Math.min(pic.h - 1, Math.floor((Math.asin(Math.max(-1, Math.min(1, e[1]))) / Math.PI + 0.5) * pic.h)), i = (y * pic.w + x) * 3; l = [pic.d[i], pic.d[i + 1], pic.d[i + 2]]; } else l = look(e); return [l[0] * r.colour[0] * r.bright, l[1] * r.colour[1] * r.bright, l[2] * r.colour[2] * r.bright]; };
  const earth = under?.(above), from = (v: V3): V3 => { if (!earth || v[1] > 0.02) return above(v); const l = above([v[0], Math.max(0.02, v[1]), v[2]]); return mix(l, earth, soft(0.02, -0.1, v[1])); };
  const d = new Float32Array(WIDE * HIGH * 4), nine = new Float64Array(27), [cw, ch] = CELLS, cell = new Float64Array(cw * ch), kx = WIDE / cw, ky = HIGH / ch;
  for (let y = 0; y < HIGH; y++) { const area = Math.cos(((y + 0.5) / HIGH - 0.5) * Math.PI) * (Math.PI / HIGH) * ((2 * Math.PI) / WIDE); for (let x = 0; x < WIDE; x++) { const v = aim(x, y, WIDE, HIGH), l = from(v), b = NINE(v); d.set(l, (y * WIDE + x) * 4); for (let k = 0; k < 9; k++) for (let i = 0; i < 3; i++) nine[k * 3 + i] += l[i] * b[k] * area; cell[Math.floor(y / ky) * cw + Math.floor(x / kx)] += (l[0] * 0.3 + l[1] * 0.6 + l[2] * 0.1) * area; } }
  // A little of the choice goes to every side, so that no light is ever missed.
  let all = 0; for (const x of cell) all += x; const ground = all * 0.1; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) cell[y * cw + x] += (ground * Math.cos(((y + 0.5) / ch - 0.5) * Math.PI) * Math.PI) / (2 * cw * ch); let sum = 0; for (const x of cell) sum += x; if (!(sum > 0)) { cell.fill(1); sum = cell.length; }
  for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) { const j = Math.floor(y / ky), a = (Math.sin((((j + 1) / ch - 0.5) * Math.PI)) - Math.sin((j / ch - 0.5) * Math.PI)) * ((2 * Math.PI) / cw); d[(y * WIDE + x) * 4 + 3] = cell[j * cw + Math.floor(x / kx)] / sum / a; }
  const picks = new Float32Array(PICKS * PICKS * 4), many = PICKS * PICKS; for (let i = 0, k = 0, run = cell[0]; i < many; i++) { const at = ((i + 0.5) / many) * sum; while (run < at && k < cell.length - 1) run += cell[++k]; picks.set([k % cw, Math.floor(k / cw), 0, 0], i * 4); }
  const softly = new Float32Array(36); for (let k = 0; k < 9; k++) for (let i = 0; i < 3; i++) softly[k * 4 + i] = nine[k * 3 + i] * BLUNT[k];
  const map = had?.map ?? gpu.tex(WIDE, HIGH, 'rgba16', { round: true }), blur = had?.blur ?? gpu.tex(WIDE, HIGH, 'rgba16', { round: true, mips: true }), pick = had?.picks ?? gpu.tex(PICKS, PICKS, 'rgba32'); gpu.fill(map, d, { round: true, mips: true }); gpu.fill(blur, d, { round: true, mips: true }); gpu.fill(pick, picks);
  for (let l = 1; l <= LEVELS + 2; l++) gpu.run(SPREAD, [blur], { S: map, R: Math.min(1, l / LEVELS) }, l); gpu.tidy();
  return { map, blur, picks: pick, soft: softly, sig, from };
};
const stamp = (d: Float32Array) => { let h = 0; for (let i = 0; i < d.length; i += Math.max(1, Math.floor(d.length / 64))) h = (h * 31 + d[i] * 1000) % 1e9; return h; };
/** What a shader needs to read it: `room` for what mirrors and is so rough, `sky` for soft light on a side. */
export const ROOM = `uniform sampler2D ROOM;uniform vec4 SOFT[9];
vec2 turn2(vec3 d){return vec2(atan(d.x,d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}
vec3 room(vec3 d,float rough){return textureLod(ROOM,turn2(d),clamp(rough*${LEVELS}.,0.,${LEVELS}.)).rgb;}
/** What stands behind everything: soft, and without a line where the ground ends. */
/** What stands behind a scene: soft, and at the horizon already the colour of the sky above it. */
vec3 backdrop(vec3 d){float k=smoothstep(-.05,.5,d.y);return mix(room(normalize(vec3(d.x,.6+max(d.y,-.1)*.9,d.z)),.5),room(vec3(d.x,max(d.y,.0),d.z),.6),k);}
/** Heaps of cloud with flat undersides, in two rows: large ones in front, small ones low over the horizon. When hard it draws them with a clean edge and two tones, as paint does. */
uniform vec4 CLOUD;uniform vec3 CLIT,CDIM;
float puff(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float puffs(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);s+=a*mix(mix(puff(i),puff(i+vec2(1,0)),f.x),mix(puff(i+vec2(0,1)),puff(i+1.),f.x),f.y);p=p*2.03+17.;a*=.5;}return s;}
vec3 clouds(vec3 d,vec3 back,bool hard){if(CLOUD.w<=0.||d.y<-.02)return back;float a=atan(d.x,d.z),e=asin(clamp(d.y,-1.,1.));vec3 c=back;vec2 toward=normalize(vec2(sin(atan(CLOUD.x,CLOUD.z)-a),CLOUD.y*1.2+.15));
  for(int row=0;row<2;row++){float big=row==0?.16:.42,cell=big*2.9,low=row==0?.035:.13;float many=floor(6.2831853/cell);cell=6.2831853/many;vec2 wob=(vec2(puffs(vec2(a,e)*(7./big)*.5+float(row)*9.),puffs(vec2(a,e)*(7./big)*.5+40.))-.47)*big*(hard?.16:.42);vec2 p=vec2(a,e)+wob;float best=-1e3,tone=0.,all=1e-9,sum=0.,i0=floor((a+3.14159265)/cell);
    for(int n=-1;n<=1;n++){float id=mod(i0+float(n),many);vec2 q=vec2(id,float(row)*7.+3.);if(puff(q+5.)>CLOUD.w*1.25)continue;float s=big*(.45+.65*puff(q)),x0=(i0+float(n)+.5+(puff(q+1.)-.5)*.7)*cell-3.14159265,y0=low+puff(q+2.)*big*.5;
      for(int k=0;k<7;k++){float t=(float(k)-3.)/3.,r=s*(.2+.3*(1.-t*t))*(.75+.5*puff(q+float(k)*3.1+9.));vec2 m=vec2(x0+t*s*1.05,y0+r*(.55+.9*puff(q+float(k)*1.7+20.)*(1.-t*t))),v=(p-m)/r;float f=(1.-length(v))*r;/* Flat below. */f=min(f,(p.y-y0+big*.02*(hard?1.:3.))*1.3);float t2=dot(v,toward)*.9+(p.y-y0)/s*.7-.25;if(hard){if(f>best){best=f;tone=t2;}}else{float m2=exp(clamp(f/(big*.05),-30.,30.));all+=m2;sum+=m2*clamp(t2,-1.5,1.5);}}}if(!hard){best=log(all)*big*.05;tone=sum/all;}
    float w=hard?max(fwidth(best)*.8,1e-5):big*.05,on=smoothstep(-w,w,best);if(on<=0.)continue;float wt=fwidth(tone),lit=hard?smoothstep(-wt,wt,tone-.02)*.75+smoothstep(-wt,wt,tone-.62)*.25:smoothstep(-.6,.8,tone+wob.x/big*1.2);vec3 k=mix(CDIM,CLIT,lit);k=mix(k,back,row==0?.35:.08);c=mix(c,k,on*(hard?1.:.92));}
  return c;}
vec3 sky(vec3 n){return max(SOFT[0].rgb*.282095+SOFT[1].rgb*.488603*n.y+SOFT[2].rgb*.488603*n.z+SOFT[3].rgb*.488603*n.x+SOFT[4].rgb*1.092548*n.x*n.y+SOFT[5].rgb*1.092548*n.y*n.z+SOFT[6].rgb*.315392*(3.*n.z*n.z-1.)+SOFT[7].rgb*1.092548*n.x*n.z+SOFT[8].rgb*.546274*(n.x*n.x-n.y*n.y),0.);}
`;
