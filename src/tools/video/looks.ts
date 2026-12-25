import type { Grade } from './model';

/** Safari's canvas knows no filters, so there the graphics card does the same sums. */
export const NATIVE = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;

const CORNERS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const LOOK = `precision highp float;varying vec2 u;uniform sampler2D s;uniform vec2 pad,step1;uniform float sigma,flip,plain,b,c,sat,gr,se;
const vec3 L=vec3(.2126,.7152,.0722);
vec4 at(vec2 q){
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec4(0.); if(flip>.5)q.y=1.-q.y; vec4 k=texture2D(s,q); if(plain>.5||k.a<=0.)return k;
  vec3 r=clamp(k.rgb/k.a*b,0.,1.); r=clamp((r-.5)*c+.5,0.,1.); float y=dot(r,vec3(.213,.715,.072)); r=clamp(mix(vec3(y),r,sat),0.,1.); r=mix(r,vec3(dot(r,L)),gr);
  r=mix(r,min(vec3(1.),vec3(dot(r,vec3(.393,.769,.189)),dot(r,vec3(.349,.686,.168)),dot(r,vec3(.272,.534,.131)))),se); return vec4(r*k.a,k.a);
}
void main(){
  vec2 q=(u-pad)/(1.-2.*pad); if(sigma<=0.){gl_FragColor=at(q);return;}
  vec4 sum=vec4(0.);float all=0.; for(int i=-12;i<=12;i++){float x=float(i)*sigma*.25,w=exp(-.5*x*x/(sigma*sigma));sum+=at(q+step1*x/(1.-2.*pad))*w;all+=w;} gl_FragColor=sum/all;
}`;
interface Kit { c: HTMLCanvasElement; g: WebGLRenderingContext; at: (n: string) => WebGLUniformLocation | null; src: WebGLTexture; mid: WebGLTexture; fb: WebGLFramebuffer }
let kit: Kit | null | undefined;
function open(): Kit | null {
  const c = document.createElement('canvas'), g = c.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!g) return null;
  const prog = g.createProgram(); for (const [kind, text] of [[g.VERTEX_SHADER, CORNERS], [g.FRAGMENT_SHADER, LOOK]] as const) { const s = g.createShader(kind)!; g.shaderSource(s, text); g.compileShader(s); g.attachShader(prog, s); }
  g.bindAttribLocation(prog, 0, 'p'); g.linkProgram(prog); if (!g.getProgramParameter(prog, g.LINK_STATUS)) return null; g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const tex = () => { const t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR); return t; };
  c.addEventListener('webglcontextlost', () => { kit = undefined; }); return { c, g, at: (n) => g.getUniformLocation(prog, n), src: tex(), mid: tex(), fb: g.createFramebuffer()! };
}

type Colours = Pick<Grade, 'brightness' | 'contrast' | 'saturation' | 'grayscale' | 'sepia'>;
/** Draws `src` with colours and a blur (in pixels of `to`) changed, `w` by `h` big at `x`, `y`. */
export function drawLook(to: CanvasRenderingContext2D, src: CanvasImageSource, x: number, y: number, w: number, h: number, look: Colours, blur = 0) {
  const same = look.brightness === 1 && look.contrast === 1 && look.saturation === 1 && !look.grayscale && !look.sepia; if (same && blur < 0.05) { to.drawImage(src, x, y, w, h); return; }
  if (kit === undefined) kit = open(); if (!kit) { to.drawImage(src, x, y, w, h); return; }
  const { c, g, at, mid, fb } = kit, k = Math.min(1, 1920 / Math.max(w, h), blur > 6 ? 6 / blur : 1), edge = Math.ceil(blur * k * 3), W = Math.max(1, Math.round(w * k)) + edge * 2, H = Math.max(1, Math.round(h * k)) + edge * 2;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0);
  g.bindTexture(g.TEXTURE_2D, kit.src); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src as TexImageSource); } catch { to.drawImage(src, x, y, w, h); return; }
  const one = (n: string, v: number) => g.uniform1f(at(n), v); one('b', look.brightness); one('c', look.contrast); one('sat', look.saturation); one('gr', look.grayscale); one('se', look.sepia); one('sigma', blur * k); one('plain', 0); one('flip', 1); g.uniform2f(at('pad'), edge / W, edge / H); g.uniform2f(at('step1'), 1 / W, 0);
  const paint = () => { g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
  if (blur >= 0.05) {
    g.bindTexture(g.TEXTURE_2D, mid); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, mid, 0); g.bindTexture(g.TEXTURE_2D, kit.src); paint();
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, mid); one('plain', 1); one('flip', 0); g.uniform2f(at('pad'), 0, 0); g.uniform2f(at('step1'), 0, 1 / H);
  } else one('sigma', 0);
  paint(); const m = edge / k; to.drawImage(c, x - m, y - m, W / k, H / k);
}
