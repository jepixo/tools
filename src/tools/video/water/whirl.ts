import type { V3 } from '../fire/grid';

/** A whirl that stands in the open sea, in metres and seconds. The sea around it is carried by it: round, faster and faster towards its foot, and slowly in. */
export interface Whirl { /** Where its foot is. */ at: [number, number]; /** How wide the foot is, from its middle. */ wide: number; /** How fast the sea goes at the edge of the foot. */ fast: number; time: number; /** How high the clouds hang that it goes up into. 0 leaves the sky to the picture behind. */ clouds: number; /** Metres after which haze hides two thirds. */ haze: number; /** How high the sea climbs at its foot, in metres. */ climb: number }
/** Where the camera is, for a sea that is seen by the camera of something else. `tall` is the tangent of half its angle of view. */
export interface Stand { eye: V3; x: V3; y: V3; z: V3; tall: number }

/** How the sea turns. The water itself goes round as in any whirl whose core turns like a wheel: slower the further out. A pattern carried that way would wind up without end, so two of them take turns, and each starts anew
 *  while it cannot be seen. Swells do not wind up: they run round as arms of a spiral that keeps its shape, as the arms of a galaxy do. */
export const TURNING = `uniform vec4 WHI;uniform float WT,CLOUDS,HAZE,CLIMB;const float WP=5.;
float h2_(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float puff(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2_(i),h2_(i+vec2(1.,0.)),f.x),mix(h2_(i+vec2(0.,1.)),h2_(i+1.),f.x),f.y);}
float puffs(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*puff(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
vec2 spin(vec2 v,float a){float s=sin(a),c=cos(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
/** How fast it turns at a distance, in radians a second. In real tornadoes the speed falls with about the 0.6th power of the distance (Wurman and Gill, 2000), slower than in a whirl without friction. Here it falls a little slower still, so that one sees the whole sea go round. */
float omega(float r){float x=r/WHI.z;return WHI.w/WHI.z*pow(x*x+.4,-.67);}
/** Where the water at a place was some seconds ago, and how far it has turned since. */
vec3 before(vec2 q,float age){vec2 d=q-WHI.xy;float r=length(d)+1e-3,a=omega(r)*age;return vec3(WHI.xy+spin(d,-a)*sqrt(1.+.3*WHI.w*WHI.z*age/(r*r+WHI.z*WHI.z)),a);}
/** One of the two patterns: how old it is, and how much it counts. */
vec2 turn_(int i){float f=fract(WT/WP+.5*float(i));return vec2(f*WP,1.-abs(f*2.-1.));}
/** The arms of the spiral at a place: 0 between them, 1 on a crest. */
float arms(vec2 q){vec2 d=q-WHI.xy;float r=length(d)+1e-3,x=r/WHI.z;vec2 g=spin(d,-.12*WT);float a=3.*atan(d.y,d.x)-.36*WT+8.5*log(x)+3.4*puffs(g*.028)+1.2*puff(g*.11);float c=.5+.5*cos(a);return c*c*(.35+1.1*puff(g*.045+5.));}
/** Heaps of torn water that the whirl drives round it, highest at its foot. */
float heaps(vec2 q){vec2 d=q-WHI.xy;float x=length(d)/WHI.z;if(x>6.)return 0.;float bend=1.9*log(max(x,.3));vec2 a=spin(d,bend-WT*.62),b=spin(d,bend*1.5-WT*.45);float n=1.-abs(puffs(a*.06+3.)*2.-1.)*1.7,m=1.-abs(puffs(b*.15+WT*.12)*2.-1.)*1.8;return (n*.7+m*.3-.4)*min(WHI.w*.24,WHI.z*.3)*smoothstep(6.5,1.8,x)*smoothstep(.45,1.5,x);}
/** The sea climbs towards the whirl, slowly at first and then steeper and steeper, like the mouth of a trumpet, until it is the column. */
float hill(float x){return CLIMB*1.5*(1.-exp(-.75/(pow(x+.05,1.2)+.08)))*smoothstep(13.,4.,x);}
/** How high the sea stands there because of the whirl. The arms and heaps ride up that slope, and it is never as high on all sides. */
float whirled(vec2 q){vec2 d=q-WHI.xy;float x=length(d)/WHI.z,arm=arms(q)-.3,side=dot(d/max(length(d),1e-3),vec2(cos(WT*.45),sin(WT*.45)));return hill(x)*(1.+(.16*side+.3*arm)*smoothstep(.15,.9,x))+arm*min(WHI.w*.24,4.)*smoothstep(1.,2.2,x)*exp(-x*.22)+heaps(q);}
/** Dark clouds, seen from below. Above the whirl they come down to it and turn. */
vec3 clouds(vec3 d,vec3 from,vec3 light){float up=max(d.y,.004),h=CLOUDS,t=(h-from.y)/up;vec2 p=from.xz+d.xz*t;float r=0.;for(int i=0;i<4;i++){r=length(p-WHI.xy);h=CLOUDS*(1.-.42*exp(-r*r/(CLOUDS*CLOUDS*.16)));t=mix(t,(h-from.y)/up,.7);p=from.xz+d.xz*t;}
  vec2 q=spin(p-WHI.xy,-(3.2*exp(-r/(CLOUDS*1.1))+WT*.09*exp(-r/(CLOUDS*.9))));float f=puffs(q/CLOUDS*1.9),g=puffs(q/CLOUDS*5.3+f*2.);float k=clamp(f*.8+g*.5-.28,0.,1.);vec3 c=light*mix(vec3(.05,.062,.075),vec3(.36,.4,.44),k*k*1.3)*(1.-.45*exp(-r*r/(CLOUDS*CLOUDS*.3)));
  return mix(light*vec3(.47,.52,.56),c,exp(-t/(CLOUDS*11.)));}
`;
/** The sky behind the sea. */
export const SKY = `${TURNING}uniform vec3 EYE,AX,AY,AZ,SKYC;uniform float ASP;out vec4 o;void main(){vec2 q=u*2.-1.;o=vec4(clouds(normalize(AZ+AX*q.x*ASP+AY*q.y),EYE,SKYC),1.);}`;
