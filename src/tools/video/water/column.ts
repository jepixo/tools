import { TURNING } from './whirl';

/** Reads how full of water the cubes are, evened out over a few of them. It says where the water goes in the large; what is finer than the cubes is added where it is drawn. */
export const EASED = `uniform sampler2D B;uniform Grid N;out vec4 o;void main(){vec3 p=vec3(cell(N))+.5;float s=0.;for(int i=0;i<27;i++){vec3 w=vec3(i%3,(i/3)%3,i/9)-1.;s+=clamp(tri(B,p+w*1.3,N).x,0.,1.)*(w.x==0.?2.:1.)*(w.y==0.?2.:1.)*(w.z==0.?2.:1.);}o=vec4(s/64.);}`;

/** The column of a waterspout, metres wide and high. From where one sees all of it, its water is torn into so many sheets and drops that it looks like nothing smooth: it is worked out as a cloud of water and foam that light goes through.
 *  The simulation says where water is. What it is too coarse for rides on that: sheets and streaks that lie along the way the water goes, round and up, down to a hand's width; the churning ring at the foot; and mist that hangs round it. */
export const COLUMN = `${TURNING}uniform sampler2D BEHIND,E;uniform Grid N;uniform vec3 EYE,AX,AY,AZ,SKYC,SUN,SUNC,BODY,SZ;uniform float ASP,H,SC,LEV,FINE,WILD,GONE,ROSE,UP,FOAMS,SEEDS;uniform vec2 TILT;uniform int STEPS;out vec4 o;
float n3(vec3 p,int s){return noise(p,s);}float on_(float c){return smoothstep(1.2,.6,c)*.6;}
/** Where the middle of the column is at a height. It sways slowly, more the higher. */
vec2 lean(float y){float k=y/CLOUDS,w=WHI.z,t=WT*.35;return WHI.xy+vec2(sin(k*5.-t*1.3)+.5*sin(k*9.+t*2.1),cos(k*4.-t)+.5*sin(k*8.-t*1.7))*w*.45*WILD*min(1.,k*2.)+TILT*CLOUDS*.5*k*(.5+.5*k);}
float girth(float y){float k=y/CLOUDS;return WHI.z*(.52+.95*k*k+.5*exp(-k*16.));}
/** How much water there is in the large, from the simulation. Above its box the column goes on into the clouds. */
float large(vec3 p,vec2 d,float r,float R){float e=r/R,own=exp(-(e-.8)*(e-.8)*9.)*(1.-smoothstep(UP-.18,UP,p.y/CLOUDS));
#ifdef MADE
  vec3 u=(vec3(p.x-WHI.x,p.y,p.z-WHI.y)/SC+vec3(SZ.x*.5,LEV,SZ.z*.5))/H+1.;float top=float(N.n.y)-6.;if(all(greaterThan(u,vec3(2.)))&&all(lessThan(u,vec3(N.n)-2.)))own=mix(clamp(tri(E,u,N).x*1.5,0.,1.),own,smoothstep(top*.72,top,u.y));
#endif
  return own;}
/** x: how dense water and spray are at a place, y: how white, z: mist. */
vec3 there(vec3 p,bool fine_){float y=p.y,R=girth(max(y,0.));vec2 d=p.xz-lean(max(y,0.));float r=length(d)+1e-3,k=clamp(y/CLOUDS,0.,1.2);vec3 s=vec3(0.);
  // Sheets lie along the way the water goes. Seen by one who turns and climbs with it, that way stands still.
  float w=1./WHI.z,go=GONE;vec2 a=spin(d,-go-y*w*1.35),b=spin(d,-go*1.35-y*w*.9);vec3 q=vec3(a.x,(y-ROSE)*.2,a.y),z=vec3(b.x,(y-ROSE*1.5)*.26,b.y);
  if(r<R*2.4){float body=large(p,d,r,R),n=n3(q*w*3.,SEED_+1)*.55+n3(z*w*7.,SEED_+2)*.34,f=0.;if(fine_){/* Up high it is torn to spray: strokes give way to flakes of all sizes. */float loose=smoothstep(.42,.95,k+.35*n3(z*w*1.7,SEED_+15));vec3 v=vec3(a.x,(y-ROSE)*mix(.2,.75,loose),a.y);f=n3(mix(q,v,loose)*w*mix(17.,11.,loose),SEED_+3)*.24+n3(v*w*38.,SEED_+4)*.17*mix(1.,1.7,loose);f+=n3(v*w*80.,SEED_+5)*.12*FINE*mix(1.,1.8,loose);n=mix(n,n3(v*w*2.1,SEED_+16)*.95,loose*.6);}
    /* As far as it has climbed. */float bare=smoothstep(UP-.06,UP+.12,k),torn_=smoothstep(2.4,1.45,r/R),x=body*1.5-.42+(n+f)*(.55+.5*WILD)*(.7+.6*k)*mix(.45,1.,torn_)-(1.-torn_)*.2-2.*bare;s.x=smoothstep(0.,.35,x);s.y=clamp(.05+FOAMS*(.6*n3(z*w*4.3,SEED_+6)+1.1*f+.55*n)+.3*k+.12*exp(-y*.03)-x*.12,0.,1.);
    // What has been torn off flies round it as spray.
    float e=r/R;s.z+=(.045+.05*smoothstep(.35,.9,k))*(1.-bare)*smoothstep(2.4,1.5,e)*exp(-abs(e-1.15)*mix(3.,1.7,k))*(.45+1.8*max(n3(vec3(a.x,(y-ROSE)*.7,a.y)*w*4.+7.,SEED_+7),0.));}
  // The ring at the foot: water thrown out and up, falling back in plumes.
  float c=r/WHI.z,yy=y;y=abs(y-hill(c));float ring=exp(-(c-1.3)*(c-1.3)*1.7)*smoothstep(0.,.3,UP),tall=WHI.z*(.4+.85*puff(spin(d,-GONE*.25)*w*1.5+WT*.3))*ring+.4;if(y<tall*4.&&c<4.){vec2 g=spin(d,-GONE*.42);vec3 v=vec3(g.x,y*.8-WT*4.,g.y)*w;float n=n3(v*3.,SEED_+8)*.7+n3(v*7.,SEED_+9)*.5+(fine_?n3(v*17.,SEED_+10)*.32+n3(v*43.,SEED_+12)*.2:0.);float x=.8-y/tall*.75-max(y/tall-1.6,0.)*.8+n*1.9;x*=smoothstep(3.2,1.5,c);float m=smoothstep(.1,1.2,x)*ring;s.x+=m*.2;s.y=mix(s.y,1.,m);s.z+=.07*ring*exp(-max(y,0.)/(tall*1.1))*smoothstep(4.,2.2,y/tall)*max(.35+1.6*n,0.);}
  // Close over the sea the wind tears spindrift off it.
  if(c<5.5&&c>.45){float over=yy-whirled(p.xz);if(over<9.&&over>-1.){vec2 g=spin(d,-GONE*.2);/* Bursts of spray stand in front of the line where it meets the sea. */float burst=smoothstep(.1,.55,n3(vec3(g.x,y*.6+WT*.9,g.y)*w*3.1,SEED_+17)+.6*n3(vec3(g.x,y-WT*3.,g.y)*w*11.,SEED_+18));s.x+=.22*burst*smoothstep(3.4,1.7,c)*smoothstep(1.,1.5,c)*exp(-max(over,0.)/(WHI.z*.13));s.y=mix(s.y,1.,burst);/* Where the slope becomes the wall it breaks. */float lip=exp(-abs(c-.85)*3.2)*exp(-max(over,0.)*2.6/WHI.z)*max(0.,.35+1.9*n3(vec3(g.x,y*.55-WT*5.,g.y)*w*5.,SEED_+19)+n3(vec3(g.x,y*.8-WT*5.,g.y)*w*14.,SEED_+20));s.x+=.3*lip;s.y=mix(s.y,1.,min(lip*1.5,1.));/* The sheets of the column begin on the slope already, as a skin on it. */if(c<1.7){vec2 a_=spin(d,-GONE-over*w);float t_=n3(vec3(a_.x,(yy-ROSE)*.16,a_.y)*w*5.,SEED_+21)+.6*n3(vec3(a_.x,(yy-ROSE)*.2,a_.y)*w*14.,SEED_+22),on=smoothstep(1.65,.85,c)*smoothstep(WHI.z*.2,0.,over)*smoothstep(-.35,.5,t_+on_(c));s.x+=on*.55;s.y=mix(s.y,clamp(.35+1.1*t_,0.,1.),min(on*1.4,1.)*(1.-lip));}s.z+=.1*exp(-max(over,0.)*.42)*smoothstep(9.,5.,over)*smoothstep(5.5,2.2,c)*max(0.,.25+1.5*n3(vec3(g.x,y*.5,g.y)*w*2.6,SEED_+13)+.6*n3(vec3(g.x,y,g.y)*w*8.,SEED_+14));}}
  // Mist hangs around all of it and is drawn along.
  if(c<6.){vec2 g=spin(d,-GONE*.15);s.z+=.011*smoothstep(0.,.5,UP)*exp(-max(c-1.,0.)*.85)*exp(-max(y,0.)/(WHI.z*2.6))*(1.+1.4*n3(vec3(g.x,y*.6-WT,g.y)*w*1.3,SEED_+11));}
  return s;}
float dither(vec2 f){return fract(52.9829189*fract(dot(f,vec2(.06711056,.00583715))));}
void main(){ivec2 f=ivec2(gl_FragCoord.xy);o=texelFetch(BEHIND,f,0);vec2 v=u*2.-1.;vec3 dir=AZ+AX*v.x*ASP+AY*v.y,d=normalize(dir);
  // A tube round the column, wide enough for its lean.
  float reach=WHI.z*5.,A=dot(d.xz,d.xz);vec2 e=EYE.xz-WHI.xy;float B=dot(e,d.xz),C=dot(e,e)-reach*reach,D=B*B-A*C;if(D<=0.)return;D=sqrt(D);float t0=max((-B-D)/A,0.),t1=(-B+D)/A;if(d.y>0.)t1=min(t1,(CLOUDS*1.02-EYE.y)/d.y);
  // Not deeper than to the sea.
  float ends=1e6;if(d.y<.3){float t=t0,was=t0;for(int i=0;i<90;i++){vec3 p=EYE+d*t;float over=p.y-whirled(p.xz);if(over<.0){for(int j=0;j<7;j++){float m=(was+t)*.5;vec3 z=EYE+d*m;if(z.y<whirled(z.xz))t=m;else was=m;}/* On the steep part of the slope the water is torn already: the eye goes on into it, deeper the higher up, and sees the column begin in there. */vec3 z=EYE+d*t;float c=length(z.xz-WHI.xy)/WHI.z,tear=n3(vec3(spin(z.xz-WHI.xy,-GONE*.6),z.y*.5).xzy/WHI.z*vec3(2.6,2.6,2.6),SEED_+23);t1=min(t1,t+WHI.z*1.3*smoothstep(1.75,.95,c+.45*tear));ends=t;break;}was=t;t+=max(over*.8,(t1-t0)/110.);if(t>t1)break;}}if(t1<=t0)return;
  float dt=(t1-t0)/float(STEPS),t=t0+dt*dither(gl_FragCoord.xy+SEEDS*5.588),through=1.;vec3 sum=vec3(0.);
  for(int i=0;i<STEPS*2;i++){if(t>t1||through<.01)break;vec3 p=EYE+d*t;vec2 m=p.xz-lean(max(p.y,0.));float r=length(m),R=girth(max(p.y,0.));/* Short steps where the water is, long ones where there is only mist. */float near=abs(r-R)-R*.75,step_=clamp(near*.6,dt*.32,dt*1.6);step_=min(step_,mix(dt*.5,dt*1.6,smoothstep(WHI.z*1.,WHI.z*2.2,max(p.y,r-WHI.z*1.4))));vec3 s=there(p,true);if(s.x>.02)step_=min(step_,dt*.36);float thick=s.x*1.1+s.z*.55;/* Where it meets the sea in front of it, its foam runs out into that of the sea. */if(ends<1e5)thick*=mix(1.,smoothstep(0.,.42,(ends-t)/WHI.z*(.5+1.1*puff(p.xz*.33+WT))),smoothstep(1.2,2.2,length(p.xz-WHI.xy)/WHI.z));if(thick>.0008){float a=1.-exp(-thick*step_);
      float shade=0.;for(int j=1;j<4;j++){vec3 z=there(p+SUN*WHI.z*.13*float(j*j),false);shade+=(z.x*.5+z.z*.5)*WHI.z*.13*float(2*j-1);}float lit=exp(-shade*.8)*.8+.2*exp(-shade*.12);
      float up=.55+.45*smoothstep(-.2,1.,there(p,false).x-there(p+vec3(0.,WHI.z*.1,0.),false).x);vec3 white=SKYC*(.42*up+.06+.12*lit)+SUNC*lit*.8,deep=BODY*(SKYC*1.6*up+SUNC*lit*1.3)+SKYC*.035;float w=s.x>.0?mix(s.y,1.,s.z*.55/(s.x*1.1+s.z*.55)):1.;vec3 c=mix(deep,white,w*w*(3.-2.*w));
      // Up there it goes into the clouds, and far away everything takes the colour of the air.
      vec3 air=clouds(normalize(vec3(d.x,max(d.y,.02),d.z)),EYE,SKYC);c=mix(c,air,max(1.-exp(-t/HAZE),smoothstep(.62,1.,p.y/CLOUDS)*.95));sum+=through*c*a;through*=1.-a;}t+=step_;}
  o=vec4(o.rgb*through+sum,1.);}`.replaceAll('SEED_', '70');
