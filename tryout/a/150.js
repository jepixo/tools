import{c as e,i as t,o as n,r}from"./201.js";import{dt as i,gt as a}from"./128.js";import{Pt as o,fi as s,on as c}from"./76.js";import{G as l,J as u,Y as d,ot as f,q as p,tt as m}from"./94.js";var h=`// The outline both glass shaders read: a box, an ellipse filling the box, or up to SEGMENTS
// segments grouped CHUNK to a bounding circle, so a pixel can skip a chunk whose circle it is
// outside of.
const int SEGMENTS = 128;
const int CHUNK = 8;
const int CHUNKS = SEGMENTS / CHUNK;

uniform float2 origin;
uniform float2 size;
uniform float4 radii;
uniform float isBox;
uniform float isEllipse;
uniform float depth;
uniform float segmentCount;
uniform float4 segments[SEGMENTS];
uniform float4 chunks[CHUNKS];

float boxDistance(float2 q, float2 h, float r) {
  float2 k = abs(q) - h + r;
  return length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - r;
}

// The point of the ellipse with semi-axes ab, centred on the origin, nearest to p, by four
// fixed-point steps against the ellipse's evolute from the quadrant's middle; within about a
// thousandth of a unit of the exact distance, measured up to a 40:1 ellipse.
float2 nearestOnEllipse(float2 p, float2 ab) {
  // Off the exact centre, where a circle's every direction is nearest and none can be chosen.
  float2 q = max(abs(p), float2(1e-4));
  float2 t = float2(0.70710678);
  float2 stretch = float2(ab.x * ab.x - ab.y * ab.y, ab.y * ab.y - ab.x * ab.x) / ab;
  for (int i = 0; i < 4; i++) {
    float2 evolute = stretch * t * t * t;
    float2 toCurve = ab * t - evolute;
    float2 toPoint = q - evolute;
    t = clamp((toPoint * length(toCurve) / max(length(toPoint), 1e-6) + evolute) / ab, 0.0, 1.0);
    t /= max(length(t), 1e-6);
  }
  return ab * t * float2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
}

// (distance in from the outline, inward direction), negative distance outside a box or an
// ellipse. A box's direction bends around corners rounded by at least bend; an ellipse's is its
// inward normal at the nearest point.
float3 geometry(float2 p, float bend) {
  if (isEllipse > 0.5) {
    float2 ab = max(size * 0.5, float2(1e-3));
    float2 q = p - origin - size * 0.5;
    float2 nearest = nearestOnEllipse(q, ab);
    float2 k = q / ab;
    float s = (dot(k, k) < 1.0 ? 1.0 : -1.0) * length(q - nearest);
    return float3(s, -normalize(nearest / (ab * ab)));
  }
  if (isBox > 0.5) {
    float2 h = size * 0.5;
    float2 q = p - origin - h;
    float r = q.x < 0.0 ? (q.y < 0.0 ? radii.x : radii.w) : (q.y < 0.0 ? radii.y : radii.z);
    float s = -boxDistance(q, h, r);
    float b = min(max(r, bend), min(h.x, h.y));
    float2 k = abs(q) - (h - b);
    float2 sq = float2(q.x < 0.0 ? -1.0 : 1.0, q.y < 0.0 ? -1.0 : 1.0);
    float2 dir = (k.x > 0.0 && k.y > 0.0)
      ? -normalize(k) * sq
      : (k.x > k.y ? float2(-sq.x, 0.0) : float2(0.0, -sq.y));
    return float3(s, dir);
  }
  // Each chunk of segments lies in a circle (centre, radius). Beyond depth + 8 nothing refracts
  // or lights, so a pixel that far from every circle skips the outline, and otherwise it walks
  // only the chunks that may hold the nearest segment.
  float nearest = 1e9;
  float farthest = 1e9;
  for (int c = 0; c < CHUNKS; c++) {
    if (chunks[c].z < 0.0) break;
    float centre = length(p - chunks[c].xy);
    nearest = min(nearest, centre - chunks[c].z);
    farthest = min(farthest, centre + chunks[c].z);
  }
  if (nearest >= depth + 8.0) return float3(nearest, 0.0, 0.0);
  float best = 1e9;
  float2 closest = p;
  for (int c = 0; c < CHUNKS; c++) {
    if (chunks[c].z < 0.0) break;
    if (length(p - chunks[c].xy) - chunks[c].z <= farthest) {
      for (int k = 0; k < CHUNK; k++) {
        if (float(c * CHUNK + k) >= segmentCount) break;
        float2 a = segments[c * CHUNK + k].xy;
        float2 b = segments[c * CHUNK + k].zw;
        float2 ab = b - a;
        float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
        float2 point = a + ab * t;
        float dist = length(p - point);
        if (dist < best) { best = dist; closest = point; }
      }
    }
  }
  float2 away = p - closest;
  float len = length(away);
  return float3(best, len > 1e-4 ? away / len : float2(0.0));
}
`,g=`// Where a pixel sits against the outline, as geometry() gives it: a box or an ellipse exactly,
// segments read from a map of geometry() the renderer draws once per outline and scale, when it
// has one.
uniform shader backdrop;
uniform shader geometryMap;
uniform float useMap;
uniform float2 mapOrigin;
uniform float mapScale;

float3 shape(float2 p, float bend) {
  if (isBox > 0.5 || isEllipse > 0.5 || useMap < 0.5) return geometry(p, bend);
  // Back from the map's signed form to geometry()'s: the distance to the outline, and the
  // direction away from its nearest point, which outside the outline points out.
  float3 m = geometryMap.eval((p - mapOrigin) * mapScale).rgb;
  float len = length(m.yz);
  float2 inward = len > 1e-4 ? m.yz / len : float2(0.0);
  return float3(abs(m.x), m.x >= 0.0 ? inward : -inward);
}
`,_=8,v=128/_,y=f(`glass refraction`,h,g,`uniform float refraction;
uniform float dispersion;

float edgeRamp(float s) { return max(0.19, clamp(1.12 * (s - 0.12), 0.0, 1.0)); }

float roundedProfile(float s) {
  float u = max(0.0, 1.0 - 2.0 * (abs(s) + 0.5) / depth);
  return depth * pow(u, 1.4);
}

float displacement(float s) {
  if (isBox > 0.5) {
    float t = clamp(1.0 - (s - 1.0) / depth, 0.0, 1.0);
    return depth * pow(t, 3.5) * edgeRamp(s);
  }
  float sum = 0.0;
  float weights = 0.0;
  for (int k = -4; k <= 4; k++) {
    float t = float(k) * 1.75;
    float w = exp(-t * t / 24.5);
    sum += w * roundedProfile(s + t);
    weights += w;
  }
  return sum / weights * edgeRamp(s);
}

half4 refracted(float2 p, float2 dir, float d) {
  if (dispersion <= 0.0) return backdrop.eval(p + d * dir);
  half4 red = backdrop.eval(p + d * (1.0 + 0.1 * dispersion) * dir);
  half4 green = backdrop.eval(p + d * dir);
  half4 blue = backdrop.eval(p + d * (1.0 - 0.1 * dispersion) * dir);
  return half4(red.r, green.g, blue.b, green.a);
}

// Near the outline the displacement ramps steeply, so a pixel there averages eight points
// spread over half a layer pixel along the normal: one device pixel at 2×, which is how
// exports and high-density screens draw. Points outside the outline are left to the clip's
// antialiasing.
half4 main(float2 p) {
  float3 g = shape(p, depth);
  float2 dir = g.yz;
  if (g.x >= 1.5) return refracted(p, dir, refraction * displacement(g.x));
  half4 sum = half4(0.0);
  float count = 0.0;
  for (int i = 0; i < 8; i++) {
    float t = (float(i) + 0.5) / 16.0 - 0.25;
    float s = g.x + t;
    if (s < 0.0) continue;
    sum += refracted(p + t * dir, dir, refraction * displacement(s));
    count += 1.0;
  }
  return count > 0.0 ? sum / count : refracted(p, dir, refraction * displacement(g.x));
}
`),b=f(`glass light`,h,g,`uniform float2 axis;
uniform float intensity;

float light(float3 g) {
  float facing = dot(-g.yz, axis);
  float spread = clamp(2.2 * (abs(facing) - 0.44), 0.0, 1.0);
  float rim = intensity * (facing < 0.0 ? 1.08 : 0.71) * spread * max(0.0, 1.0 - g.x);
  float band = 12.0 / 255.0 * intensity * facing * max(0.0, 1.0 - g.x / (0.65 * depth));
  return rim + band;
}

half4 main(float2 p) {
  half4 color = backdrop.eval(p);
  float3 g = shape(p, 0.0);
  if (g.x >= 1.5) return half4(clamp(color.rgb + light(g) * color.a, 0.0, color.a), color.a);
  half3 sum = half3(0.0);
  float count = 0.0;
  for (int i = 0; i < 8; i++) {
    float s = g.x + (float(i) + 0.5) / 16.0 - 0.25;
    if (s < 0.0) continue;
    sum += clamp(color.rgb + light(float3(s, g.yz)) * color.a, 0.0, color.a);
    count += 1.0;
  }
  return half4(count > 0.0 ? sum / count : color.rgb, color.a);
}
`),x=f(`glass geometry map`,h,`// The map shape() reads: geometry() at each pixel's centre, a pixel being 1 / mapScale layer
// units from mapOrigin, stored signed so it blends smoothly across the outline: the distance
// negative outside and the direction always pointing in, in a half-float image.
uniform float2 mapOrigin;
uniform float mapScale;

// 1 inside the outline by the nonzero rule, -1 outside.
float side(float2 p) {
  int winding = 0;
  for (int i = 0; i < SEGMENTS; i++) {
    if (float(i) >= segmentCount) break;
    float2 a = segments[i].xy;
    float2 b = segments[i].zw;
    if ((a.y <= p.y) != (b.y <= p.y)) {
      float cross = (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y);
      if (b.y > a.y && cross > 0.0) winding += 1;
      if (b.y < a.y && cross < 0.0) winding -= 1;
    }
  }
  return winding != 0 ? 1.0 : -1.0;
}

half4 main(float2 position) {
  float2 p = mapOrigin + position / mapScale;
  float3 g = geometry(p, 0.0);
  float sign = side(p);
  return half4(sign * g.x, sign * g.yz, 1.0);
}
`);function S(e,t){let n=new Float32Array(512);return n.set(e.segments.subarray(0,n.length)),{origin:e.origin,size:e.size,radii:e.radii,isBox:+(e.kind===`box`),isEllipse:+(e.kind===`ellipse`),depth:t,segmentCount:Math.min(128,e.segments.length/4),segments:n,chunks:C(e.segments)}}function C(e){let t=[];for(let n=0;n<v;n++){let r=n*_*4,i=Math.min(e.length,r+32);if(r>=i){t.push(0,0,-1,0);continue}let[a,o,s,c]=[1/0,1/0,-1/0,-1/0];for(let t=r;t<i;t+=2)a=Math.min(a,e[t]),s=Math.max(s,e[t]),o=Math.min(o,e[t+1]),c=Math.max(c,e[t+1]);let l=(a+s)/2,u=(o+c)/2,d=0;for(let t=r;t<i;t+=2)d=Math.max(d,Math.hypot(e[t]-l,e[t+1]-u));t.push(l,u,d,0)}return t}function w(e){let t=e*Math.PI/180;return[-Math.sin(t),Math.cos(t)]}function T(e,t,n){return Math.max(.001,Math.min(e,Math.min(t,n)/2))}function E(e){return e.glass??s}var D=.6;function O(e){return Math.hypot(D,t(e.radius))}function k(e,t){return T(E(t).depth,e.width,e.height)*1.1+n(O(t))}function A(e){return u(e,{minX:0,minY:0,maxX:0,maxY:0})}function j(e,t){let n=a(t,e),r=p(t,`drawn`);return r?u(n,r):A(n)}function M(e,t,n,r){return d(e,t,n,{reach:`drawn`,preview:r})??A(n)}function N(e,t){let n=null;for(let r of t){let t=e.getNode(r);if(!t?.visible)continue;let i=M(e,t,a(t,e));l(i)&&(n=o(n,i))}return n}function P(e,t){if(e[6]!==0||e[7]!==0||e[8]!==1)return u(e,t);let n=(t.minX+t.maxX)/2,r=(t.minY+t.maxY)/2,i=(t.maxX-t.minX)/2,a=(t.maxY-t.minY)/2,o=e[0]*n+e[1]*r+e[2],s=e[3]*n+e[4]*r+e[5],c=Math.abs(e[0])*i+Math.abs(e[1])*a,l=Math.abs(e[3])*i+Math.abs(e[4])*a;return{minX:o-c,minY:s-l,maxX:o+c,maxY:s+l}}function F(e){return e.effects.find(e=>e.visible&&(e.type===`LAYER_BLUR`||e.type===`FOREGROUND_BLUR`))}function I(e,t){let n=new Set,r=e.getNode(t)?.parentId;for(;r&&!n.has(r);)n.add(r),r=e.getNode(r)?.parentId;return n}function L(e,t){for(let n of[t,...I(e.graph,t)])e.byNode.delete(n),e.previewed?.byNode.delete(n)}var R={minX:0,minY:0,maxX:0,maxY:0},z=class{graphs=new WeakMap;observed=new Set;generation=0;ownAxes(e,t,n){if(e.getNode(t.id)!==t)return M(e,t,c.identity(),n);if(!n){let n=this.entryOf(e).byNode.get(t.id);if(n!==void 0)return n??R}let r=this.measuredIn(e,n),i=r.get(t);return i===void 0&&(i=d(e,t,c.identity(),{reach:`drawn`,preview:n,measured:r}),r.set(t,i)),i??R}clear(){this.generation++}forget(e){for(let t of this.observed){let n=t.deref();n&&L(n,e)}}dispose(){for(let e of this.observed)e.deref()?.unobserve();this.observed.clear(),this.generation++}measuredIn(e,t){let n=this.entryOf(e),r=t?this.previewedOf(e,n,t):null,i=e=>r?.ancestorIds.has(e.id)?r.byNode:n.byNode;return{get:e=>i(e).get(e.id),set:(e,t)=>{i(e).set(e.id,t)}}}previewedOf(e,t,n){let r=t.previewed;if(r&&r.nodeId===n.nodeId&&r.angle===n.angle)return r;let i={nodeId:n.nodeId,angle:n.angle,ancestorIds:I(e,n.nodeId),byNode:new Map};return t.previewed=i,i}entryOf(e){let t=this.graphs.get(e)??this.watch(e);return t.generation!==this.generation&&(t.byNode.clear(),t.previewed=null,t.generation=this.generation),t}watch(e){let t={graph:e,generation:this.generation,byNode:new Map,previewed:null,unobserve:()=>void 0},n=e=>{L(t,e.id),t.previewed=null},r=e.observeNodeChanges({before:n,created:n,previewed:e=>{L(t,e.id)}});return t.unobserve=()=>{r()},this.graphs.set(e,t),this.forgetCollectedGraphs(),this.observed.add(new WeakRef(t)),t}forgetCollectedGraphs(){for(let e of this.observed)e.deref()||this.observed.delete(e)}};function B(e,t,n,r){let a=P(function(e,t){return i(m(e,t))}(n,r),e.ownAxes(t,n,r));return{x:a.minX,y:a.minY,width:a.maxX-a.minX,height:a.maxY-a.minY}}function V(t,n){let i=0;for(let t of n.effects)t.visible&&(t.type===`GLASS`&&(i=Math.max(i,k(n,t))),t.type===`BACKGROUND_BLUR`&&(i=Math.max(i,r(e(t)))));if(i===0)return 0;let o=a(n,t);return i*Math.max(Math.hypot(o[0],o[3]),Math.hypot(o[1],o[4]))}function H(e,t,n){if(!n)return V(e,t);let r=0,i=[t];for(;i.length>0;){let t=i.pop();if(t?.visible){r=Math.max(r,V(e,t));for(let n of t.childIds){let t=e.getNode(n);t&&i.push(t)}}}return r}export{k as _,M as a,j as c,y as d,O as f,E as g,w as h,P as i,x as l,S as m,H as n,B as o,T as p,N as r,F as s,z as t,b as u};