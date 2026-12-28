import { TURNING } from './whirl';

/** Reads how full of water the cubes are, evened out over a few of them. It says where the water goes in the large; what is finer than the cubes is added where it is drawn. */
export const EASED = `uniform sampler2D B;uniform Grid N;out vec4 o;void main(){vec3 p=vec3(cell(N))+.5;float s=0.;for(int i=0;i<27;i++){vec3 w=vec3(i%3,(i/3)%3,i/9)-1.;s+=clamp(tri(B,p+w*1.3,N).x,0.,1.)*(w.x==0.?2.:1.)*(w.y==0.?2.:1.)*(w.z==0.?2.:1.);}o=vec4(s/64.);}`;

/** The column of a waterspout, metres wide and high. From where one sees all of it, its water is torn into so many sheets and drops that it looks like nothing smooth: it is worked out as a cloud of water and foam that light goes through.
 *  The simulation says where water is. What it is too coarse for rides on that: sheets and streaks that lie along the way the water goes, round and up, down to a hand's width; the churning ring at the foot; and mist that hangs round it. */
export const COLUMN = `${TURNING}uniform sampler2D BEHIND,E;uniform Grid N;uniform vec3 EYE,AX,AY,AZ,SKYC,SUN,SUNC,BODY,SZ;uniform float ASP,H,SC,LEV,WILD,RISE,FOAMS,SEEDS;uniform vec2 TILT;uniform int STEPS;out vec4 o;
float n3(vec3 p,int s){return noise(p,s);}
/** Where the middle of the column is at a height. It sways slowly, more the higher. */
vec2 lean(float y){float k=y/CLOUDS,w=WHI.z,t=WT*.35;return WHI.xy+vec2(sin(k*5.-t*1.3)+.5*sin(k*9.+t*2.1),cos(k*4.-t)+.5*sin(k*8.-t*1.7))*w*.45*WILD*min(1.,k*2.)+TILT*CLOUDS*.5*k*(.5+.5*k);}
float girth(float y){float k=y/CLOUDS;return WHI.z*(.52+.95*k*k+.5*exp(-k*16.));}
/** How much water there is in the large, from the simulation. Above its box the column goes on into the clouds. */
float large(vec3 p,vec2 d,float r,float R){float e=r/R,own=exp(-(e-.8)*(e-.8)*9.);
#ifdef MADE
  vec3 u=(vec3(p.x-WHI.x,p.y,p.z-WHI.y)/SC+vec3(SZ.x*.5,LEV,SZ.z*.5))/H+1.;float top=float(N.n.y)-6.;if(all(greaterThan(u,vec3(2.)))&&all(lessThan(u,vec3(N.n)-2.)))own=mix(clamp(tri(E,u,N).x*1.5,0.,1.),own,smoothstep(top-14.,top,u.y));
#endif
  return own;}
/** x: how dense water and spray are at a place, y: how white, z: mist. */
vec3 there(vec3 p,bool fine_){float y=p.y,R=girth(max(y,0.));vec2 d=p.xz-lean(max(y,0.));float r=length(d)+1e-3,k=clamp(y/CLOUDS,0.,1.2);vec3 s=vec3(0.);
  // Sheets lie along the way the water goes. Seen by one who turns and climbs with it, that way stands still.
  float w=1./WHI.z,go=WT*WHI.w*w*2.4;vec2 a=spin(d,-go-y*w*1.35),b=spin(d,-go*1.35-y*w*.9);vec3 q=vec3(a.x,(y-RISE*WT)*.2,a.y),z=vec3(b.x,(y-RISE*1.5*WT)*.26,b.y);
  if(r<R*2.4){float body=large(p,d,r,R),n=n3(q*w*3.,SEED_+1)*.55+n3(z*w*7.,SEED_+2)*.34,f=0.;if(fine_){f=n3(q*w*17.,SEED_+3)*.24+n3(z*w*38.,SEED_+4)*.17;f+=n3(q*w*80.,SEED_+5)*.1;}
    float x=body*1.5-.42+(n+f)*(.55+.5*WILD)*(.7+.6*k);s.x=smoothstep(0.,.35,x);s.y=clamp(.3+FOAMS*(.42*n3(z*w*4.3,SEED_+6)+.9*f+.35*n)+.5*k+.5*exp(-y*.06)-x*.25,0.,1.);
    // What has been torn off flies round it as spray.
    float e=r/R;s.z+=.045*exp(-abs(e-1.15)*3.)*(.6+1.3*max(n3(q*w*5.+7.,SEED_+7),0.));}
  // The ring at the foot: water thrown out and up, falling back in plumes.
  float c=r/WHI.z,ring=exp(-(c-1.1)*(c-1.1)*2.6),tall=WHI.z*(.42+.4*puff(vec2(atan(d.y,d.x)*1.9099+WT*.4,WT*.6)))*ring+.4;if(y<tall*2.6&&c<4.){vec2 g=spin(d,-WT*WHI.w*w*(c>1.?1./(c*c):1.));vec3 v=vec3(g.x,y*.8-WT*4.,g.y)*w;float n=n3(v*4.,SEED_+8)*.6+n3(v*9.,SEED_+9)*.4+(fine_?n3(v*21.,SEED_+10)*.25:0.);float x=1.-y/tall+n*1.5;x*=smoothstep(3.2,1.5,c);float m=smoothstep(.1,1.2,x)*ring;s.x+=m*.7;s.y=mix(s.y,1.,m);s.z+=.05*ring*exp(-max(y,0.)/(tall*1.6))*(1.+n);}
  // Mist hangs around all of it and is drawn along.
  if(c<6.){vec2 g=spin(d,-WT*WHI.w*w*.5/max(c,1.));s.z+=.011*exp(-max(c-1.,0.)*.85)*exp(-max(y,0.)/(WHI.z*2.6))*(1.+1.4*n3(vec3(g.x,y*.6-WT,g.y)*w*1.3,SEED_+11));}
  return s;}
float dither(vec2 f){return fract(52.9829189*fract(dot(f,vec2(.06711056,.00583715))));}
void main(){ivec2 f=ivec2(gl_FragCoord.xy);o=texelFetch(BEHIND,f,0);vec2 v=u*2.-1.;vec3 dir=AZ+AX*v.x*ASP+AY*v.y,d=normalize(dir);
  // A tube round the column, wide enough for its lean.
  float reach=WHI.z*5.,A=dot(d.xz,d.xz);vec2 e=EYE.xz-WHI.xy;float B=dot(e,d.xz),C=dot(e,e)-reach*reach,D=B*B-A*C;if(D<=0.)return;D=sqrt(D);float t0=max((-B-D)/A,0.),t1=(-B+D)/A;if(d.y>0.)t1=min(t1,(CLOUDS*1.02-EYE.y)/d.y);
  // Not deeper than to the sea.
  if(d.y<.02){float t=t0;for(int i=0;i<40;i++){vec3 p=EYE+d*t;float over=p.y-whirled(p.xz);if(over<.0){t1=min(t1,t);break;}t+=max(over*.8,(t1-t0)/60.);if(t>t1)break;}}if(t1<=t0)return;
  float dt=(t1-t0)/float(STEPS),t=t0+dt*dither(gl_FragCoord.xy+SEEDS*5.588),through=1.;vec3 sum=vec3(0.);
  for(int i=0;i<STEPS*2;i++){if(t>t1||through<.01)break;vec3 p=EYE+d*t;vec2 m=p.xz-lean(max(p.y,0.));float r=length(m),R=girth(max(p.y,0.));/* Short steps where the water is, long ones where there is only mist. */float near=abs(r-R)-R*.75,step_=clamp(near*.6,dt*.32,dt*1.6);if(p.y<WHI.z*1.1&&r<WHI.z*2.2)step_=min(step_,dt*.5);vec3 s=there(p,true);float thick=s.x*1.1+s.z*.55;if(thick>.0008){float a=1.-exp(-thick*step_);
      float shade=0.;for(int j=1;j<4;j++){vec3 z=there(p+SUN*WHI.z*.13*float(j*j),false);shade+=(z.x*.5+z.z*.5)*WHI.z*.13*float(2*j-1);}float lit=exp(-shade*.5)*.85+.15*exp(-shade*.1);
      float up=.55+.45*smoothstep(-.2,1.,there(p,false).x-there(p+vec3(0.,WHI.z*.1,0.),false).x);vec3 white=SKYC*(.5*up+.18)+SUNC*lit*.62,deep=BODY*(SKYC*1.6*up+SUNC*lit*1.3)+SKYC*.035;float w=s.x>.0?mix(s.y,1.,s.z*.55/thick):1.;vec3 c=mix(deep,white,w*w*(3.-2.*w));
      // Up there it goes into the clouds, and far away everything takes the colour of the air.
      vec3 air=clouds(normalize(vec3(d.x,max(d.y,.02),d.z)),EYE,SKYC);c=mix(c,air,max(1.-exp(-t/HAZE),smoothstep(.62,1.,p.y/CLOUDS)*.95));sum+=through*c*a;through*=1.-a;}t+=step_;}
  o=vec4(o.rgb*through+sum,1.);}`.replaceAll('SEED_', '70');
