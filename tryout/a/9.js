var e=Uint8Array,t=Uint16Array,n=Int32Array,r=new e([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),i=new e([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),a=new e([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),o=function(e,r){for(var i=new t(31),a=0;a<31;++a)i[a]=r+=1<<e[a-1];for(var o=new n(i[30]),a=1;a<30;++a)for(var s=i[a];s<i[a+1];++s)o[s]=s-i[a]<<5|a;return{b:i,r:o}},s=o(r,2),c=s.b,l=s.r;c[28]=258,l[258]=28;for(var u=o(i,0),d=u.b,f=u.r,p=new t(32768),m=0;m<32768;++m){var h=(m&43690)>>1|(m&21845)<<1;h=(h&52428)>>2|(h&13107)<<2,h=(h&61680)>>4|(h&3855)<<4,p[m]=((h&65280)>>8|(h&255)<<8)>>1}for(var g=(function(e,n,r){for(var i=e.length,a=0,o=new t(n);a<i;++a)e[a]&&++o[e[a]-1];var s=new t(n);for(a=1;a<n;++a)s[a]=s[a-1]+o[a-1]<<1;var c;if(r){c=new t(1<<n);var l=15-n;for(a=0;a<i;++a)if(e[a])for(var u=a<<4|e[a],d=n-e[a],f=s[e[a]-1]++<<d,m=f|(1<<d)-1;f<=m;++f)c[p[f]>>l]=u}else for(c=new t(i),a=0;a<i;++a)e[a]&&(c[a]=p[s[e[a]-1]++]>>15-e[a]);return c}),_=new e(288),m=0;m<144;++m)_[m]=8;for(var m=144;m<256;++m)_[m]=9;for(var m=256;m<280;++m)_[m]=7;for(var m=280;m<288;++m)_[m]=8;for(var v=new e(32),m=0;m<32;++m)v[m]=5;var y=/*#__PURE__*/ g(_,9,0),b=/*#__PURE__*/ g(_,9,1),x=/*#__PURE__*/ g(v,5,0),ee=/*#__PURE__*/ g(v,5,1),S=function(e){for(var t=e[0],n=1;n<e.length;++n)e[n]>t&&(t=e[n]);return t},C=function(e,t,n){var r=t/8|0;return(e[r]|e[r+1]<<8)>>(t&7)&n},te=function(e,t){var n=t/8|0;return(e[n]|e[n+1]<<8|e[n+2]<<16)>>(t&7)},ne=function(e){return(e+7)/8|0},re=function(t,n,r){return(n==null||n<0)&&(n=0),(r==null||r>t.length)&&(r=t.length),new e(t.subarray(n,r))},ie=[`unexpected EOF`,`invalid block type`,`invalid length/literal`,`invalid distance`,`stream finished`,`no stream handler`,,`no callback`,`invalid UTF-8 data`,`invalid extra field`,`date not in range 1980-2099`,`filename too long`,`stream finishing`,`invalid zip data`,`comment too long`],w=function(e,t,n){var r=Error(t||ie[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,w),!n)throw r;return r},ae=function(t,n,o,s){var l=t.length,u=s?s.length:0,f=l*8,p=!o,m=n.i,h=p||m!=2,_=n.f||0,v=n.p||0,y=n.b||0,x=n.l,ie=n.d,ae=n.m,T=n.n;if(!l||_&&!x)return p?new e(0):o.subarray(0,n.b||0);p&&(o=new e(l*3));var oe=function(t){var n=o.length;if(t>n){var r=new e(Math.max(n*2,t));r.set(o),o=r}};do{if(!x){_=C(t,v,1);var se=C(t,v+1,3);if(v+=3,!se){var ce=ne(v)+4,E=t[ce-4]|t[ce-3]<<8,le=ce+E;if(le>l){m&&w(0);break}h&&oe(y+E),o.set(t.subarray(ce,Math.min(le,ce+o.length-y)),y),n.b=y+=E,n.p=v=le*8,n.f=_;continue}if(se==1)x=b,ie=ee,ae=9,T=5;else if(se==2){var ue=C(t,v,31)+257,de=C(t,v+10,15)+4,fe=ue+C(t,v+5,31)+1;v+=14;for(var pe=new e(fe),me=new e(19),he=0;he<de;++he)me[a[he]]=C(t,v+he*3,7);v+=de*3;for(var ge=S(me),_e=(1<<ge)-1,ve=g(me,ge,1),he=0;he<fe;){var D=ve[C(t,v,_e)];v+=D&15;var ce=D>>4;if(ce<16)pe[he++]=ce;else{var O=0,ye=0;for(ce==16?(ye=3+C(t,v,3),v+=2,O=pe[he-1]):ce==17?(ye=3+C(t,v,7),v+=3):ce==18&&(ye=11+C(t,v,127),v+=7);ye--;)pe[he++]=O}}var k=pe.subarray(0,ue),be=pe.subarray(ue);ae=S(k),T=S(be),x=g(k,ae,1),ie=g(be,T,1)}else w(1);if(v>f){m&&w(0);break}}h&&oe(y+131072);for(var xe=(1<<ae)-1,Se=(1<<T)-1,Ce=v;;Ce=v){var O=x[te(t,v)&xe],we=O>>4;if((v+=O&15)>f){m&&w(0);break}if(O||w(2),we<256)o[y++]=we;else if(we==256){Ce=v,x=null;break}else{var Te=we-254;if(we>264){var he=we-257,Ee=r[he];Te=C(t,v,(1<<Ee)-1)+c[he],v+=Ee}var et=ie[te(t,v)&Se],tt=et>>4;et||w(3),v+=et&15;var be=d[tt];if(tt>3){var Ee=i[tt];be+=te(t,v)&(1<<Ee)-1,v+=Ee}if(v>f){m&&w(0);break}h&&oe(y+131072);var nt=y+Te;if(y<be){var rt=u-be,it=Math.min(be,nt);for(rt+y<0&&w(3);y<it;++y)o[y]=s[rt+y]}for(;y<nt;++y)o[y]=o[y-be]}}n.l=x,n.p=Ce,n.b=y,n.f=_,x&&(_=1,n.m=ae,n.d=ie,n.n=T)}while(!_&&(h||y<o.length));return y!=o.length&&p?re(o,0,y):o.subarray(0,y)},T=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8},oe=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8,e[r+2]|=n>>16},se=function(n,r){for(var i=[],a=0;a<n.length;++a)n[a]&&i.push({s:a,f:n[a]});var o=i.length,s=i.slice();if(o<=1){var c=o&&i[0].s,l=new e(c+1);return l[c]=1,{t:l,l:1}}i.sort(function(e,t){return e.f-t.f}),i.push({s:-1,f:25001});var u=i[0],d=i[1],f=0,p=1,m=2;for(i[0]={s:-1,f:u.f+d.f,l:u,r:d};p!=o-1;)u=i[i[f].f<i[m].f?f++:m++],d=i[f!=p&&i[f].f<i[m].f?f++:m++],i[p++]={s:-1,f:u.f+d.f,l:u,r:d};for(var h=s[0].s,a=1;a<o;++a)s[a].s>h&&(h=s[a].s);var g=new t(h+1),_=ce(i[p-1],g,0);if(_>r){var a=0,v=0,y=_-r,b=1<<y;for(s.sort(function(e,t){return g[t.s]-g[e.s]||e.f-t.f});a<o;++a){var x=s[a].s;if(g[x]>r)v+=b-(1<<_-g[x]),g[x]=r;else break}for(v>>=y;v>0;){var ee=s[a].s;g[ee]<r?v-=1<<r-g[ee]++-1:++a}for(;a>=0&&v;--a){var S=s[a].s;g[S]==r&&(--g[S],++v)}_=r}return{t:new e(g),l:_}},ce=function(e,t,n){return e.s==-1?Math.max(ce(e.l,t,n+1),ce(e.r,t,n+1)):t[e.s]=n},E=function(e){for(var n=e.length;n&&!e[--n];);for(var r=new t(++n),i=0,a=e[0],o=1,s=function(e){r[i++]=e},c=1;c<=n;++c)if(e[c]==a&&c!=n)++o;else{if(!a&&o>2){for(;o>138;o-=138)s(32754);o>2&&(s(o>10?o-11<<5|28690:o-3<<5|12305),o=0)}else if(o>3){for(s(a),--o;o>6;o-=6)s(8304);o>2&&(s(o-3<<5|8208),o=0)}for(;o--;)s(a);o=1,a=e[c]}return{c:r.subarray(0,i),n}},le=function(e,t){for(var n=0,r=0;r<t.length;++r)n+=e[r]*t[r];return n},ue=function(e,t,n){var r=n.length,i=ne(t+2);e[i]=r,e[i+1]=r>>8,e[i+2]=e[i]^255,e[i+3]=e[i+1]^255;for(var a=0;a<r;++a)e[i+a+4]=n[a];return(i+4+r)*8},de=function(e,n,o,s,c,l,u,d,f,p,m){T(n,m++,o),++c[256];for(var h=se(c,15),b=h.t,ee=h.l,S=se(l,15),C=S.t,te=S.l,ne=E(b),re=ne.c,ie=ne.n,w=E(C),ae=w.c,ce=w.n,de=new t(19),fe=0;fe<re.length;++fe)++de[re[fe]&31];for(var fe=0;fe<ae.length;++fe)++de[ae[fe]&31];for(var pe=se(de,7),me=pe.t,he=pe.l,ge=19;ge>4&&!me[a[ge-1]];--ge);var _e=p+5<<3,ve=le(c,_)+le(l,v)+u,D=le(c,b)+le(l,C)+u+14+3*ge+le(de,me)+2*de[16]+3*de[17]+7*de[18];if(f>=0&&_e<=ve&&_e<=D)return ue(n,m,e.subarray(f,f+p));var O,ye,k,be;if(T(n,m,1+(D<ve)),m+=2,D<ve){O=g(b,ee,0),ye=b,k=g(C,te,0),be=C;var xe=g(me,he,0);T(n,m,ie-257),T(n,m+5,ce-1),T(n,m+10,ge-4),m+=14;for(var fe=0;fe<ge;++fe)T(n,m+3*fe,me[a[fe]]);m+=3*ge;for(var Se=[re,ae],Ce=0;Ce<2;++Ce)for(var we=Se[Ce],fe=0;fe<we.length;++fe){var Te=we[fe]&31;T(n,m,xe[Te]),m+=me[Te],Te>15&&(T(n,m,we[fe]>>5&127),m+=we[fe]>>12)}}else O=y,ye=_,k=x,be=v;for(var fe=0;fe<d;++fe){var Ee=s[fe];if(Ee>255){var Te=Ee>>18&31;oe(n,m,O[Te+257]),m+=ye[Te+257],Te>7&&(T(n,m,Ee>>23&31),m+=r[Te]);var et=Ee&31;oe(n,m,k[et]),m+=be[et],et>3&&(oe(n,m,Ee>>5&8191),m+=i[et])}else oe(n,m,O[Ee]),m+=ye[Ee]}return oe(n,m,O[256]),m+ye[256]},fe=/*#__PURE__*/ new n([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),pe=/*#__PURE__*/ new e(0),me=function(a,o,s,c,u,d){var p=d.z==null?a.length:d.z,m=new e(c+p+5*(1+Math.ceil(p/7e3))+u),h=m.subarray(c,m.length-u),g=d.l,_=(d.r||0)&7,v=d.w||0;if(o){_&&(h[0]=d.r>>3);for(var y=fe[o-1],b=y>>13,x=y&8191,ee=(1<<s)-1,S=d.p||new t(32768),C=d.h||new t(ee+1),te=Math.ceil(s/3),ie=2*te,w=function(e){return(a[e]^a[e+1]<<te^a[e+2]<<ie)&ee},ae=new n(25e3),T=new t(288),oe=new t(32),se=0,ce=0,E=d.i||0,le=0,pe=v;E+2<p;++E){var me=w(E),he=E&32767,ge=C[me];if(S[he]=ge,C[me]=he,v<=E){var _e=p-E;if((se>7e3||le>24576)&&(_e>423||!g)){_=de(a,h,0,ae,T,oe,ce,le,pe,E-pe,_),le=se=ce=0,pe=E;for(var ve=0;ve<286;++ve)T[ve]=0;for(var ve=0;ve<30;++ve)oe[ve]=0}var D=2,O=0,ye=x,k=he-ge&32767;if(_e>2&&me==w(E-k))for(var be=Math.min(b,_e)-1,xe=Math.min(32767,E),Se=Math.min(258,_e);k<=xe&&--ye&&he!=ge;){if(a[E+D]==a[E+D-k]){for(var Ce=0;Ce<Se&&a[E+Ce]==a[E+Ce-k];++Ce);if(Ce>D){if(D=Ce,O=k,Ce>be)break;for(var we=Math.min(k,Ce-2),Te=0,ve=0;ve<we;++ve){var Ee=E-k+ve&32767,et=Ee-S[Ee]&32767;et>Te&&(Te=et,ge=Ee)}}}he=ge,ge=S[he],k+=he-ge&32767}if(O){ae[le++]=268435456|l[D]<<18|f[O];var tt=l[D]&31,nt=f[O]&31;ce+=r[tt]+i[nt],++T[257+tt],++oe[nt],v=E+D,++se}else ae[le++]=a[E],++T[a[E]]}}for(E=Math.max(E,v);E<p;++E)ae[le++]=a[E],++T[a[E]];_=de(a,h,g,ae,T,oe,ce,le,pe,E-pe,_),g||(d.r=_&7|h[_/8|0]<<3,_-=7,d.h=C,d.p=S,d.i=E)}else{for(var rt=Math.max(p,v+g),E=v;E<rt;E+=65535){var it=E+65535;it>=p&&(h[_/8|0]=g,it=p),_=ue(h,_+1,a.subarray(E,it))}d.i=p}return re(m,0,c+ne(_)+u)},he=/*#__PURE__*/ (function(){for(var e=/* @__PURE__ */ new Int32Array(256),t=0;t<256;++t){for(var n=t,r=9;--r;)n=(n&1&&-306674912)^n>>>1;e[t]=n}return e})(),ge=function(){var e=-1;return{p:function(t){for(var n=e,r=0;r<t.length;++r)n=he[n&255^t[r]]^n>>>8;e=n},d:function(){return~e}}},_e=function(t,n,r,i,a){if(!a&&(a={l:1},n.dictionary)){var o=n.dictionary.subarray(-32768),s=new e(o.length+t.length);s.set(o),s.set(t,o.length),t=s,a.w=o.length}return me(t,n.level==null?6:n.level,n.mem==null?a.l?Math.ceil(Math.max(8,Math.min(13,Math.log(t.length)))*1.5):20:12+n.mem,r,i,a)},ve=function(e,t){var n={};for(var r in e)n[r]=e[r];for(var r in t)n[r]=t[r];return n},D=function(e,t){return e[t]|e[t+1]<<8},O=function(e,t){return(e[t]|e[t+1]<<8|e[t+2]<<16|e[t+3]<<24)>>>0},ye=function(e,t){return O(e,t)+O(e,t+4)*4294967296},k=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},be=function(e,t,n){for(;n;++t)n-=e[t]=n%256,n/=256},xe=/* @__PURE__ */ function(){function t(t,n){if(typeof t==`function`&&(n=t,t={}),this.ondata=n,this.o=t||{},this.s={l:0,z:0},this.b=new e(98304),this.o.dictionary){var r=this.o.dictionary.subarray(-32768);this.b.set(r),this.s.z=this.s.w=r.length}}return t.prototype.p=function(e,t){this.ondata(_e(e,this.o,0,0,this.s),t)},t.prototype.push=function(t,n){this.ondata||w(5),this.s.l&&w(4);var r=t.length+this.s.z;if(r>this.b.length){if(r>2*this.b.length-32768){var i=new e(r&-32768);i.set(this.b.subarray(0,this.s.z)),this.b=i}var a=this.b.length-this.s.z;this.b.set(t.subarray(0,a),this.s.z),this.s.z=this.b.length,this.p(this.b,!1),this.b.set(this.b.subarray(-32768)),this.b.set(t.subarray(a),32768),this.s.z=t.length-a+32768,this.s.i=32766,this.s.w=32768}else this.b.set(t,this.s.z),this.s.z+=t.length;this.s.l=n&1,(this.s.z>this.s.w+8191||n)&&(this.p(this.b,n||!1),this.s.w=this.s.i,this.s.i-=2),n&&(this.s=this.o={l:1},this.b=pe)},t.prototype.flush=function(t){if(this.ondata||w(5),this.s.l&&w(4),this.p(this.b,!1),this.s.w=this.s.i,this.s.i-=2,t){var n=new e(6);n[0]=this.s.r>>3;var r=ue(n,(this.s.r&7)+1,pe);this.s.r=0,this.ondata(n.subarray(0,r>>3),!1)}},t}();function Se(e,t){return ae(e,{i:2},t&&t.out,t&&t.dictionary)}var Ce=typeof TextEncoder<`u`&&/*#__PURE__*/ new TextEncoder,we=typeof TextDecoder<`u`&&/*#__PURE__*/ new TextDecoder;try{we.decode(pe,{stream:!0})}catch{}var Te=function(e){for(var t=``,n=0;;){var r=e[n++],i=(r>127)+(r>223)+(r>239);if(n+i>e.length)return{s:t,r:re(e,n-1)};i?i==3?(r=((r&15)<<18|(e[n++]&63)<<12|(e[n++]&63)<<6|e[n++]&63)-65536,t+=String.fromCharCode(55296|r>>10,56320|r&1023)):i&1?t+=String.fromCharCode((r&31)<<6|e[n++]&63):t+=String.fromCharCode((r&15)<<12|(e[n++]&63)<<6|e[n++]&63):t+=String.fromCharCode(r)}};function Ee(t,n){if(n){for(var r=new e(t.length),i=0;i<t.length;++i)r[i]=t.charCodeAt(i);return r}if(Ce)return Ce.encode(t);for(var a=t.length,o=new e(t.length+(t.length>>1)),s=0,c=function(e){o[s++]=e},i=0;i<a;++i){if(s+5>o.length){var l=new e(s+8+(a-i<<1));l.set(o),o=l}var u=t.charCodeAt(i);u<128||n?c(u):u<2048?(c(192|u>>6),c(128|u&63)):u>55295&&u<57344?(u=65536+((u&1023)<<10)|t.charCodeAt(++i)&1023,c(240|u>>18),c(128|u>>12&63),c(128|u>>6&63),c(128|u&63)):(c(224|u>>12),c(128|u>>6&63),c(128|u&63))}return re(o,0,s)}function et(e,t){if(t){for(var n=``,r=0;r<e.length;r+=16384)n+=String.fromCharCode.apply(null,e.subarray(r,r+16384));return n}if(we)return we.decode(e);var i=Te(e),a=i.s,n=i.r;return n.length&&w(8),a}var tt=function(e){return e==1?3:e<6?2:+(e==9)},nt=function(e,t){return t+30+D(e,t+26)+D(e,t+28)},rt=function(e,t,n){return t?et(e):n?n(e):et(e,!0)},it=function(e){return new Date((e>>25)+1980,(e>>21&15)-1,e>>16&31,e>>11&31,e>>5&63,(e&31)<<1)},at=function(e,t,n){var r=D(e,t+28),i=D(e,t+30),a=rt(e.subarray(t+46,t+46+r),D(e,t+8)&2048,n),o=t+46+r,s=ot(e,o,i,O(e,t+20),O(e,t+24),O(e,t+42)),c=s[0],l=s[1],u=s[2];return[D(e,t+10),it(O(e,t+12)),c,l,a,o+i+D(e,t+32),O(e,t+38),u]},ot=function(e,t,n,r,i,a){var o=r==0xffffffff,s=i==0xffffffff,c=a==0xffffffff,l=t+n;if(o+s+c){for(;t+4<l;t+=4+D(e,t+2))if(D(e,t)==1)return[o?ye(e,t+4+8*s):r,s?ye(e,t+4):i,c?ye(e,t+4+8*(s+o)):a,1]}return[r,i,a,0]},st=function(e){var t=0;if(e)for(var n in e){var r=e[n].length;t+=r+4}return t>65535&&w(9),t},ct=function(e,t,n){return Math.max(e,t,n)>0xffffffff?n<0?20:28:0},lt=function(t,n,r,i,a,o,s,c){var l=i.length,u=c&&c.length,d=r.extra,f=r.size;d&&d[1]&&w(9),k(t,n,s>=0?33639248:67324752),n+=4,s>=0&&(t[n++]=20,t[n++]=r.os),t[n]=20,n+=2,t[n++]=r.flag<<1|(o<0&&8),t[n++]=a&&8,t[n++]=r.compression,t[n++]=r.compression>>8;var p=new Date(r.mtime==null?Date.now():r.mtime),m=p.getFullYear()-1980;if((m<0||m>119)&&w(10),k(t,n,m<<25|p.getMonth()+1<<21|p.getDate()<<16|p.getHours()<<11|p.getMinutes()<<5|p.getSeconds()>>1),n+=4,o>=0){var h=ct(f,o,s);if(h){var g=new e(h-4);d=ve(d||{},{1:g}),be(g,0,f),be(g,8,o),s>=0&&(be(g,16,s),s=0xffffffff),f=o=0xffffffff}k(t,n,r.crc),k(t,n+4,o),k(t,n+8,f)}for(var _ in k(t,n+12,l),k(t,n+14,st(d)),n+=16,s>=0&&(k(t,n,u),k(t,n+6,r.attrs),k(t,n+10,s),n+=14),t.set(i,n),n+=l,d){var v=d[_],y=v.length;k(t,n,+_),k(t,n+2,y),t.set(v,n+4),n+=4+y}return u&&(t.set(c,n),n+=u),n},ut=function(e,t){return e>65535||t>0xffffffff?98:22},dt=function(e,t,n,r,i,a){(r>65535||a>0xffffffff)&&(k(e,t,0x6064b50),e[t+4]=44,e[t+12]=e[t+14]=45,be(e,t+24,r),be(e,t+32,r),be(e,t+40,i),be(e,t+48,a),k(e,t+56,0x7064b50),be(e,t+64,t+n),e[t+72]=1,r=65535,i=a=0xffffffff,t+=76),k(e,t,0x6054b50),k(e,t+8,r),k(e,t+10,r),k(e,t+12,i),k(e,t+16,a)},ft=/* @__PURE__ */ function(){function e(e){this.filename=e,this.c=ge(),this.size=0,this.compression=0}return e.prototype.process=function(e,t){this.ondata(null,e,t)},e.prototype.push=function(e,t){this.ondata||w(5),this.c.p(e),this.size+=e.length,t&&(this.crc=this.c.d()),this.process(e,t||!1)},e}(),pt=/* @__PURE__ */ function(){function e(e,t){var n=this;t||={},ft.call(this,e),this.d=new xe(t,function(e,t){n.ondata(null,e,t)}),this.compression=8,this.flag=tt(t.level)}return e.prototype.process=function(e,t){try{this.d.push(e,t)}catch(e){this.ondata(e,null,null)}},e.prototype.push=function(e,t){ft.prototype.push.call(this,e,t)},e}(),mt=/* @__PURE__ */ function(){function t(e){this.ondata=e,this.u=[],this.d=1}return t.prototype.add=function(t){var n=this;this.ondata||w(5);try{this.d&2&&w(4+(this.d&1)*8);var r=Ee(t.filename),i=r.length,a=t.comment,o=a&&Ee(a),s=o?o.length:0,c=i!=t.filename.length||o&&a.length!=s,l=i+st(t.extra)+30;i>65535&&w(11),s>65535&&w(15);var u=new e(l);lt(u,0,t,r,c,-1,-1);var d=[u],f=function(){for(var e=0,t=d;e<t.length;e++){var r=t[e];n.ondata(null,r,!1)}d=[]},p=this.d;this.d=0;var m=this.u.length,h=ve(t,{f:r,u:c,o,t:function(){t.terminate&&t.terminate()},r:function(){if(f(),p){var e=n.u[m+1];e?ht(e.r):n.d=1}p=1}}),g=0;t.ondata=function(r,i,a){if(r)n.ondata(r,i,a),n.terminate();else if(g+=i.length,d.push(i),a){var o=Math.max(g,t.size)>0xffffffff,s=new e(o?24:16);k(s,0,0x8074b50),k(s,4,t.crc),be(s,8,g),be(s,o?16:12,t.size),d.push(s),h.c=g,h.b=l+g+s.length,h.crc=t.crc,h.size=t.size,p&&h.r(),p=1}else p&&f()},this.u.push(h)}catch(e){this.ondata(e,null,null)}},t.prototype.end=function(){var e=this;this.d&2?this.ondata(w(4+(this.d&1)*8,0,1),null,null):(this.d?this.e():this.u.push({r:function(){e.d&1&&(e.u.splice(-1,1),e.e())},t:function(){}}),this.d=3)},t.prototype.e=function(){for(var t=0,n=0,r=0,i=0,a=0,o=this.u;a<o.length;a++){var s=o[a];r+=46+s.f.length+st(s.extra)+ct(s.size,s.c,i)+(s.o?s.o.length:0),i+=s.b}for(var c=new e(r+ut(this.u.length,i)),l=0,u=this.u;l<u.length;l++){var s=u[l];t=lt(c,t,s,s.f,s.u,s.c,n,s.o),n+=s.b}dt(c,t,i,this.u.length,r,n),this.ondata(null,c,!0),this.d=2},t.prototype.terminate=function(){for(var e=0,t=this.u;e<t.length;e++)t[e].t();this.d=2},t}(),ht=typeof queueMicrotask==`function`?queueMicrotask:typeof setTimeout==`function`?setTimeout:function(e){e()};function gt(t,n){for(var r=Object.create(null),i=t.length,a=i-22;O(t,a)!=0x6054b50;--a)(a<0||i-a>65558)&&w(13);var o=D(t,a+8),s=O(t,a+16);if(O(t,a-20)==0x7064b50){var c=ye(t,a-12);O(t,c)==0x6064b50&&(o=O(t,c+32),s=ye(t,c+48))}if(!o)return r;for(var l=n&&n.filter,u=n&&n.filenameDecoder,d=0;d<o;++d){var f=at(t,s,u),p=f[0],m=f[1],h=f[2],g=f[3],_=f[4],v=f[5],y=f[6],b=nt(t,f[7]);((s=v)>i||b+h>i||p==8&&g>h*1032)&&w(13),(!l||l({name:_,compression:p,mtime:m,attrs:y,size:h,originalSize:g}))&&(p?p==8?r[_]=Se(t.subarray(b,b+h),{out:new e(g)}):w(14,`unknown compression type `+p):r[_]=re(t,b,b+h))}return r}let _t=/* @__PURE__ */ new Int32Array(1),vt=new Float32Array(_t.buffer);const yt=new TextDecoder;var bt=class{_data;_index;length;constructor(e){if(e&&!(e instanceof Uint8Array))throw Error(`Must initialize a ByteBuffer with a Uint8Array`);this._data=e||/* @__PURE__ */ new Uint8Array(256),this._index=0,this.length=e?e.length:0}get offset(){return this._index}set offset(e){this._index=e}get bytes(){return this._data}toUint8Array(){return this._data.subarray(0,this.length)}readByte(){return this._data[this._index++]}readByteArray(){let e=this.readVarUint(),t=this._index;return this._index=t+e,this._data.slice(t,t+e)}skipByteArray(){let e=this.readVarUint();this._index+=e}readVarFloat(){let e=this._index,t=this._data,n=t[e];if(n===0)return this._index=e+1,0;let r=n|t[e+1]<<8|t[e+2]<<16|t[e+3]<<24;return this._index=e+4,r=r<<23|r>>>9,_t[0]=r,vt[0]}readVarUint(){let e=this._data,t=this._index,n=e[t++],r=n&127;return n<128||(n=e[t++],r|=(n&127)<<7,n<128)||(n=e[t++],r|=(n&127)<<14,n<128)||(n=e[t++],r|=(n&127)<<21,n<128)?(this._index=t,r):(n=e[t++],r|=(n&127)<<28,this._index=t,r>>>0)}readVarInt(){let e=this.readVarUint()|0;return e&1?~(e>>>1):e>>>1}readVarUint64(){let e=BigInt(0),t=BigInt(0),n=BigInt(7),r=this.readByte();for(;r&128&&t<56;)e|=BigInt(r&127)<<t,t+=n,r=this.readByte();return e|=BigInt(r)<<t}readVarInt64(){let e=this.readVarUint64(),t=BigInt(1),n=e&t;return e>>=t,n?~e:e}readString(){let e=this._index,t=this.findStringTerminator(e);return this._index=t+1,yt.decode(this._data.subarray(e,t))}skipString(){this._index=this.findStringTerminator(this._index)+1}findStringTerminator(e){let t=this._data,n=e;for(;n<t.length&&t[n]!==0;)n++;if(n>=t.length)throw Error(`Unterminated string in Kiwi message`);return n}_growBy(e){if(this.length+e>this._data.length){let t=new Uint8Array(this.length+e<<1);t.set(this._data),this._data=t}this.length+=e}writeByte(e){let t=this.length;this._growBy(1),this._data[t]=e}writeByteArray(e){if(!(e instanceof Uint8Array)&&!Array.isArray(e))throw TypeError(`Expected byte array`);this.writeVarUint(e.length);let t=this.length;this._growBy(e.length),this._data.set(e,t)}writeVarFloat(e){let t=this.length;vt[0]=e;let n=_t[0];if(!((n=n>>>23|n<<9)&255)){this.writeByte(0);return}this._growBy(4);let r=this._data;r[t]=n,r[t+1]=n>>8,r[t+2]=n>>16,r[t+3]=n>>24}writeVarUint(e){if(e<0||e>0xffffffff)throw Error(`Outside uint range: `+e);do{let t=e&127;e>>>=7,this.writeByte(e?t|128:t)}while(e)}writeVarInt(e){if(e<-0x80000000||e>0x7fffffff)throw Error(`Outside int range: `+e);this.writeVarUint((e<<1^e>>31)>>>0)}writeVarUint64(e){if(typeof e==`string`)e=BigInt(e);else if(typeof e!=`bigint`)throw Error(`Expected bigint but got ${typeof e}: ${String(e)}`);if(e<0||e>BigInt(`0xFFFFFFFFFFFFFFFF`))throw Error(`Outside uint64 range: `+e);let t=BigInt(127),n=BigInt(7);for(let r=0;e>t&&r<8;r++)this.writeByte(Number(e&t)|128),e>>=n;this.writeByte(Number(e))}writeVarInt64(e){if(typeof e==`string`)e=BigInt(e);else if(typeof e!=`bigint`)throw Error(`Expected bigint but got ${typeof e}: ${String(e)}`);if(e<-BigInt(`0x8000000000000000`)||e>BigInt(`0x7FFFFFFFFFFFFFFF`))throw Error(`Outside int64 range: `+e);let t=BigInt(1);this.writeVarUint64(e<0?~(e<<t):e<<t)}writeString(e){let t;for(let n=0;n<e.length;n++){let r=e.charCodeAt(n);if(n+1===e.length||r<55296||r>=56320)t=r;else{let i=e.charCodeAt(++n);t=(r<<10)+i+-56613888}if(t===0)throw Error(`Cannot encode a string containing the null character`);t<128?this.writeByte(t):(t<2048?this.writeByte(t>>6&31|192):(t<65536?this.writeByte(t>>12&15|224):(this.writeByte(t>>18&7|240),this.writeByte(t>>12&63|128)),this.writeByte(t>>6&63|128)),this.writeByte(t&63|128))}this.writeByte(0)}};function xt(e){return JSON.stringify(e)}function St(e,t,n){var r=Error(e);throw r.line=t,r.column=n,r}const A={BOOL:0,BYTE:1,INT:2,UINT:3,FLOAT:4,STRING:5,INT64:6,UINT64:7,ENUM:8,STRUCT:9,MESSAGE:10},Ct=/* @__PURE__ */ new Map([[`bool`,A.BOOL],[`byte`,A.BYTE],[`int`,A.INT],[`uint`,A.UINT],[`float`,A.FLOAT],[`string`,A.STRING],[`int64`,A.INT64],[`uint64`,A.UINT64]]),wt={ENUM:A.ENUM,STRUCT:A.STRUCT,MESSAGE:A.MESSAGE},Tt=Symbol(`header bytes`),Et=Symbol(`header start`),en=Symbol(`header whole decoder`);function tn(e){let t=Reflect.get(e,Tt),n=Reflect.get(e,Et),r=Reflect.get(e,en);if(!(t instanceof Uint8Array)||typeof n!=`number`||typeof r!=`function`)return;let i=new bt(t);return i.offset=n,r(i)}function nn(e,t,n){Reflect.defineProperty(e,t,{value:n,enumerable:!1})}function rn(){throw Error(`Attempted to parse invalid message`)}function an(e,t){let n=/* @__PURE__ */ new Map;for(let t of e.definitions)n.set(t.name,t);let r=/* @__PURE__ */ new Map,i=e.definitions.map(e=>{let n=[],i=[],a=[],o=/* @__PURE__ */ new Map;if(e.kind===`ENUM`)for(let t of e.fields)a[t.value]=t.name,o.set(t.name,t.value);let s=t?.[e.name],c={name:e.name,kind:e.kind,fields:n,byId:i,names:a,values:o,header:e.kind===`MESSAGE`&&s!==void 0};return r.set(e.name,c),c});return e.definitions.forEach((e,a)=>{if(e.kind===`ENUM`)return;let o=i[a],s=o.fields,c=o.byId,l=t?.[e.name];for(let t of e.fields){let e=on(t,l,n,r);s.push(e),c[t.value]=e}}),i}function on(e,t,n,r){let i=e.type;i===null&&St(`Invalid type null for field `+xt(e.name),e.line,e.column);let a=Ct.get(i),o=a===void 0?n.get(i):void 0;return a===void 0&&!o&&St(`Invalid type `+xt(i)+` for field `+xt(e.name),e.line,e.column),{name:e.name,id:e.value,isArray:e.isArray,isDeprecated:e.isDeprecated,type:a??wt[o.kind],definition:o?r.get(o.name)??null:null,kept:t===void 0||t.includes(e.name)}}function sn(e,t){let n=an(e,t),r=new Map(n.map(e=>[e.name,e])),i=0,a=/* @__PURE__ */ new WeakMap,o=e=>{let t=r.get(e);return t||St(`Invalid type `+xt(e),0,0),t},s=(e,t)=>{switch(e.type){case A.BOOL:return!!t.readByte();case A.BYTE:return t.readByte();case A.INT:return t.readVarInt();case A.UINT:return t.readVarUint();case A.FLOAT:return t.readVarFloat();case A.STRING:return t.readString();case A.INT64:return t.readVarInt64();case A.UINT64:return t.readVarUint64();case A.ENUM:return e.definition.names[t.readVarUint()];default:return f(e.definition,t)}},c=(e,t)=>{if(!e.isArray)return s(e,t);if(e.type===A.BYTE)return t.readByteArray();let n=t.readVarUint(),r=Array.from({length:n});for(let i=0;i<n;i++)r[i]=s(e,t);return r},l=(e,t)=>{switch(e.type){case A.BOOL:case A.BYTE:t.readByte();return;case A.INT:case A.UINT:case A.ENUM:t.readVarUint();return;case A.FLOAT:t.readVarFloat();return;case A.STRING:t.skipString();return;case A.INT64:case A.UINT64:t.readVarUint64();return;case A.STRUCT:for(let n of e.definition.fields)u(n,t);return;default:{let n=e.definition.byId;for(let e=t.readVarUint();e!==0;e=t.readVarUint())u(n[e]??rn(),t)}}},u=(e,t)=>{if(!e.isArray)l(e,t);else if(e.type===A.BYTE)t.skipByteArray();else for(let n=t.readVarUint();n>0;n--)l(e,t)},d=(e,t,n)=>{e.isDeprecated?u(e,t):n[e.name]=c(e,t)},f=(e,t)=>{let n={};if(e.kind===`STRUCT`){for(let r of e.fields)d(r,t,n);return n}let r=e.header&&i===0;r&&(nn(n,Tt,t.bytes),nn(n,Et,t.offset),nn(n,en,p(e)));let a=e.byId;for(let e=t.readVarUint();e!==0;e=t.readVarUint()){let i=a[e]??rn();r&&!i.kept?u(i,t):d(i,t,n)}return n},p=e=>{let t=a.get(e);return t||(t=t=>{i++;try{return f(e,t)}finally{i--}},a.set(e,t)),t},m=(e,t,n)=>{switch(e.type){case A.BOOL:case A.BYTE:n.writeByte(t);return;case A.INT:n.writeVarInt(t);return;case A.UINT:n.writeVarUint(t);return;case A.FLOAT:n.writeVarFloat(t);return;case A.STRING:n.writeString(t);return;case A.INT64:n.writeVarInt64(t);return;case A.UINT64:n.writeVarUint64(t);return;case A.ENUM:{let r=e.definition,i=r.values.get(t);if(i===void 0)throw Error(`Invalid value `+JSON.stringify(t)+` for enum `+xt(r.name));n.writeVarUint(i);return}default:g(e.definition,t,n)}},h=(e,t,n)=>{if(!e.isArray){m(e,t,n);return}if(e.type===A.BYTE){n.writeByteArray(t);return}let r=t;n.writeVarUint(r.length);for(let t of r)m(e,t,n)},g=(e,t,n)=>{let r=e.kind===`MESSAGE`;for(let i of e.fields){if(i.isDeprecated)continue;let e=t[i.name];if(e!=null)r&&n.writeVarUint(i.id),h(i,e,n);else if(!r)throw Error(`Missing required field `+xt(i.name))}r&&n.writeVarUint(0)};return{definitions:n,definition:o,read:c,skip:u,write:h,decode:f,encode:g}}function cn(e,t){let n=sn(e,t),r={ByteBuffer:bt,schema:n};for(let e of n.definitions)if(e.kind===`ENUM`){let t={};for(let[n,r]of e.values)t[n]=r,t[r]=n;r[e.name]=t}else r[`decode`+e.name]=t=>n.decode(e,t instanceof r.ByteBuffer?t:new r.ByteBuffer(t)),r[`encode`+e.name]=(t,i)=>{let a=i??new r.ByteBuffer;return n.encode(e,t,a),i?void 0:a.toUint8Array()};return r}let ln=[`bool`,`byte`,`int`,`uint`,`float`,`string`,`int64`,`uint64`],un=[`ENUM`,`STRUCT`,`MESSAGE`];function dn(e){let t=e instanceof bt?e:new bt(e),n=t.readVarUint(),r=[];for(let e=0;e<n;e++){let e=t.readString(),n=t.readByte(),i=t.readVarUint(),a=[];for(let e=0;e<i;e++){let e=t.readString(),r=t.readVarInt(),i=!!(t.readByte()&1),o=t.readVarUint();a.push({name:e,line:0,column:0,type:un[n]===`ENUM`?null:r,isArray:i,isDeprecated:!1,value:o})}r.push({name:e,line:0,column:0,kind:un[n],fields:a})}for(let e=0;e<n;e++){let t=r[e].fields;for(let e=0;e<t.length;e++){let n=t[e],i=n.type;if(i!==null&&i<0){if(~i>=ln.length)throw Error(`Invalid type `+i);n.type=ln[~i]}else{if(i!==null&&i>=r.length)throw Error(`Invalid type `+i);n.type=i===null?null:r[i].name}}}return{package:null,definitions:r}}let fn=[`bool`,`byte`,`float`,`int`,`int64`,`string`,`uint`,`uint64`],pn=[`ByteBuffer`,`package`],mn=/((?:-|\b)\d+\b|[=;{}]|\[\]|\[deprecated\]|\b[A-Za-z_][A-Za-z0-9_]*\b|\/\/.*|\s+)/g,hn=/^[A-Za-z_][A-Za-z0-9_]*$/,gn=/^\/\/.*|\s+$/,_n=/^=$/,vn=/^$/,yn=/^;$/,bn=/^-?\d+$/,xn=/^\{$/,Sn=/^\}$/,Cn=/^\[\]$/,wn=/^enum$/,Tn=/^struct$/,En=/^message$/,er=/^package$/,tr=/^\[deprecated\]$/;function nr(e){let t=e.split(mn),n=[],r=0,i=0;for(let e=0;e<t.length;e++){let a=t[e];e&1?gn.test(a)||n.push({text:a,line:i+1,column:r+1}):a!==``&&St(`Syntax error `+xt(a),i+1,r+1);let o=a.split(`
`);o.length>1&&(r=0),i+=o.length-1,r+=o[o.length-1].length}return n.push({text:``,line:i,column:r}),n}function rr(e){function t(){return e[s]}function n(e){return e.test(t().text)?(s++,!0):!1}function r(e,r){if(!n(e)){let e=t();St(`Expected `+r+` but found `+xt(e.text),e.line,e.column)}}function i(){let e=t();St(`Unexpected token `+xt(e.text),e.line,e.column)}let a=[],o=null,s=0;for(n(er)&&(o=t().text,r(hn,`identifier`),r(yn,`";"`));s<e.length&&!n(vn);){let e=[],o;n(wn)?o=`ENUM`:n(Tn)?o=`STRUCT`:n(En)?o=`MESSAGE`:i();let s=t();for(r(hn,`identifier`),r(xn,`"{"`);!n(Sn);){let i=null,a=!1,s=!1;o!==`ENUM`&&(i=t().text,r(hn,`identifier`),a=n(Cn));let c=t();r(hn,`identifier`);let l=null;o!==`STRUCT`&&(r(_n,`"="`),l=t(),r(bn,`integer`),(l.text|0)+``!==l.text&&St(`Invalid integer `+xt(l.text),l.line,l.column));let u=t();n(tr)&&(o!==`MESSAGE`&&St(`Cannot deprecate this field`,u.line,u.column),s=!0),r(yn,`";"`),e.push({name:c.text,line:c.line,column:c.column,type:i,isArray:a,isDeprecated:s,value:l===null?e.length+1:l.text|0})}a.push({name:s.text,line:s.line,column:s.column,kind:o,fields:e})}return{package:o,definitions:a}}function ir(e){let t=fn.slice(),n={};for(let r=0;r<e.definitions.length;r++){let i=e.definitions[r];t.includes(i.name)&&St(`The type `+xt(i.name)+` is defined twice`,i.line,i.column),pn.includes(i.name)&&St(`The type name `+xt(i.name)+` is reserved`,i.line,i.column),t.push(i.name),n[i.name]=i}for(let n=0;n<e.definitions.length;n++){let r=e.definitions[n],i=r.fields;if(r.kind===`ENUM`||i.length===0)continue;for(let e=0;e<i.length;e++){let n=i[e];t.includes(n.type)||St(`The type `+xt(n.type)+` is not defined for field `+xt(n.name),n.line,n.column)}let a=[];for(let e=0;e<i.length;e++){let t=i[e];a.includes(t.value)&&St(`The id for field `+xt(t.name)+` is used twice`,t.line,t.column),t.value<=0&&St(`The id for field `+xt(t.name)+` must be positive`,t.line,t.column),a.push(t.value)}}let r={},i=e=>{let t=n[e];if(t&&t.kind===`STRUCT`&&(r[e]===1&&St(`Recursive nesting of `+xt(e)+` is not allowed`,t.line,t.column),r[e]!==2&&t)){r[e]=1;let n=t.fields;for(let e=0;e<n.length;e++){let t=n[e];t.isArray||i(t.type)}r[e]=2}return!0};for(let t=0;t<e.definitions.length;t++)i(e.definitions[t].name)}function ar(e){let t=/* @__PURE__ */ new Set;for(let n of e.fields)t.has(n.name)&&St(`The field ${xt(n.name)} is defined twice in ${xt(e.name)}`,n.line,n.column),t.add(n.name)}function or(e){let t=/* @__PURE__ */ new Set;for(let n of e.fields)t.has(n.value)&&St(`The enum value ${n.value} is used twice in ${xt(e.name)}`,n.line,n.column),t.add(n.value)}const sr=function(e){let t=rr(nr(e));return ir(t),t}(`enum MessageType {
  JOIN_START = 0;
  NODE_CHANGES = 1;
  USER_CHANGES = 2;
  JOIN_END = 3;
  SIGNAL = 4;
  STYLE = 5;
  STYLE_SET = 6;
  JOIN_START_SKIP_RELOAD = 7;
  NOTIFY_SHOULD_UPGRADE = 8;
  UPGRADE_DONE = 9;
  UPGRADE_REFRESH = 10;
  SCENE_GRAPH_QUERY = 11;
  SCENE_GRAPH_REPLY = 12;
  DIFF = 13;
  CLIENT_BROADCAST = 14;
  JOIN_START_JOURNALED = 15;
  STREAM_START = 16;
  STREAM_END = 17;
  INTERACTIVE_SLIDE_CHANGE = 18;
  RECONNECT_SCENE_GRAPH_QUERY = 19;
  RECONNECT_SCENE_GRAPH_REPLY = 20;
  JOIN_END_INCREMENTAL_RECONNECT = 21;
  NODE_STATUS_CHANGE = 22;
  CLIENT_RENDERED = 23;
  BUZZ_APPROVAL_CHANGE = 24;
}

enum Axis {
  X = 0;
  Y = 1;
}

enum Access {
  READ_ONLY = 0;
  READ_WRITE = 1;
}

enum NodePhase {
  CREATED = 0;
  REMOVED = 1;
}

enum FrameUnits {
  PIXELS = 0;
  INCHES = 1;
  MM = 2;
  CM = 3;
}

enum WindingRule {
  NONZERO = 0;
  ODD = 1;
}

enum NodeType {
  NONE = 0;
  DOCUMENT = 1;
  CANVAS = 2;
  GROUP = 3;
  FRAME = 4;
  BOOLEAN_OPERATION = 5;
  VECTOR = 6;
  STAR = 7;
  LINE = 8;
  ELLIPSE = 9;
  RECTANGLE = 10;
  REGULAR_POLYGON = 11;
  ROUNDED_RECTANGLE = 12;
  TEXT = 13;
  SLICE = 14;
  SYMBOL = 15;
  INSTANCE = 16;
  STICKY = 17;
  SHAPE_WITH_TEXT = 18;
  CONNECTOR = 19;
  CODE_BLOCK = 20;
  WIDGET = 21;
  STAMP = 22;
  MEDIA = 23;
  HIGHLIGHT = 24;
  SECTION = 25;
  SECTION_OVERLAY = 26;
  WASHI_TAPE = 27;
  VARIABLE = 28;
  TABLE = 29;
  TABLE_CELL = 30;
  VARIABLE_SET = 31;
  SLIDE = 32;
  ASSISTED_LAYOUT = 33;
  INTERACTIVE_SLIDE_ELEMENT = 34;
  VARIABLE_OVERRIDE = 35;
  MODULE = 36;
  SLIDE_GRID = 37;
  SLIDE_ROW = 38;
  RESPONSIVE_SET = 39;
  CODE_COMPONENT = 40;
  TEXT_PATH = 41;
  CODE_INSTANCE = 42;
  CODE_LIBRARY = 43;
  CODE_FILE = 44;
  CODE_LAYER = 45;
  BRUSH = 46;
  MANAGED_STRING = 47;
  TRANSFORM = 48;
  CMS_RICH_TEXT = 49;
  REPEATER = 50;
  JSX = 51;
  EMBEDDED_PROTOTYPE = 52;
  REACT_FIBER = 53;
  RESPONSIVE_NODE_SET = 54;
  WEBPAGE = 55;
  KEYFRAME = 56;
  KEYFRAME_TRACK = 57;
  ANIMATION_PRESET_INSTANCE = 58;
  CODE_EMBED = 59;
  BINARY_FILE = 60;
  SPEC_BLOCK = 61;
  TOOL_INSTANCE = 62;
  CUSTOM_EFFECT_INSTANCE = 63;
  NATIVE_CODE_LAYER_INSTANCE = 64;
}

enum ShapeWithTextType {
  SQUARE = 0;
  ELLIPSE = 1;
  DIAMOND = 2;
  TRIANGLE_UP = 3;
  TRIANGLE_DOWN = 4;
  ROUNDED_RECTANGLE = 5;
  PARALLELOGRAM_RIGHT = 6;
  PARALLELOGRAM_LEFT = 7;
  ENG_DATABASE = 8;
  ENG_QUEUE = 9;
  ENG_FILE = 10;
  ENG_FOLDER = 11;
  TRAPEZOID = 12;
  PREDEFINED_PROCESS = 13;
  SHIELD = 14;
  DOCUMENT_SINGLE = 15;
  DOCUMENT_MULTIPLE = 16;
  MANUAL_INPUT = 17;
  HEXAGON = 18;
  CHEVRON = 19;
  PENTAGON = 20;
  OCTAGON = 21;
  STAR = 22;
  PLUS = 23;
  ARROW_LEFT = 24;
  ARROW_RIGHT = 25;
  SUMMING_JUNCTION = 26;
  OR = 27;
  SPEECH_BUBBLE = 28;
  INTERNAL_STORAGE = 29;
}

enum BlendMode {
  PASS_THROUGH = 0;
  NORMAL = 1;
  DARKEN = 2;
  MULTIPLY = 3;
  LINEAR_BURN = 4;
  COLOR_BURN = 5;
  LIGHTEN = 6;
  SCREEN = 7;
  LINEAR_DODGE = 8;
  COLOR_DODGE = 9;
  OVERLAY = 10;
  SOFT_LIGHT = 11;
  HARD_LIGHT = 12;
  DIFFERENCE = 13;
  EXCLUSION = 14;
  HUE = 15;
  SATURATION = 16;
  COLOR = 17;
  LUMINOSITY = 18;
  UNSET = 19;
}

enum PaintType {
  SOLID = 0;
  GRADIENT_LINEAR = 1;
  GRADIENT_RADIAL = 2;
  GRADIENT_ANGULAR = 3;
  GRADIENT_DIAMOND = 4;
  IMAGE = 5;
  EMOJI = 6;
  VIDEO = 7;
  PATTERN = 8;
  NOISE = 9;
  CUSTOM = 10;
}

enum ImageScaleMode {
  STRETCH = 0;
  FIT = 1;
  FILL = 2;
  TILE = 3;
}

enum EffectType {
  INNER_SHADOW = 0;
  DROP_SHADOW = 1;
  FOREGROUND_BLUR = 2;
  BACKGROUND_BLUR = 3;
  REPEAT = 4;
  SYMMETRY = 5;
  GRAIN = 6;
  NOISE = 7;
  GLASS = 8;
  CUSTOM = 9;
}

enum TextCase {
  ORIGINAL = 0;
  UPPER = 1;
  LOWER = 2;
  TITLE = 3;
  SMALL_CAPS = 4;
  SMALL_CAPS_FORCED = 5;
}

enum TextDecoration {
  NONE = 0;
  UNDERLINE = 1;
  STRIKETHROUGH = 2;
}

enum TextDecorationStyle {
  SOLID = 0;
  DOTTED = 1;
  WAVY = 2;
}

enum LeadingTrim {
  NONE = 0;
  CAP_HEIGHT = 1;
}

enum NumberUnits {
  RAW = 0;
  PIXELS = 1;
  PERCENT = 2;
}

enum ConstraintType {
  MIN = 0;
  CENTER = 1;
  MAX = 2;
  STRETCH = 3;
  SCALE = 4;
  FIXED_MIN = 5;
  FIXED_MAX = 6;
}

enum StrokeAlign {
  CENTER = 0;
  INSIDE = 1;
  OUTSIDE = 2;
  OFFSET = 3;
}

enum StrokeCap {
  NONE = 0;
  ROUND = 1;
  SQUARE = 2;
  ARROW_LINES = 3;
  ARROW_EQUILATERAL = 4;
  DIAMOND_FILLED = 5;
  TRIANGLE_FILLED = 6;
  HIGHLIGHT = 7;
  WASHI_TAPE_1 = 8;
  WASHI_TAPE_2 = 9;
  WASHI_TAPE_3 = 10;
  WASHI_TAPE_4 = 11;
  WASHI_TAPE_5 = 12;
  WASHI_TAPE_6 = 13;
  CIRCLE_FILLED = 14;
  ERD_ZERO_OR_ONE = 15;
  ERD_EXACTLY_ONE = 16;
  ERD_ZERO_OR_MORE = 17;
  ERD_ONE_OR_MORE = 18;
  ERD_ONE = 19;
  ERD_MANY = 20;
}

enum StrokeJoin {
  MITER = 0;
  BEVEL = 1;
  ROUND = 2;
}

enum BooleanOperation {
  UNION = 0;
  INTERSECT = 1;
  SUBTRACT = 2;
  XOR = 3;
}

enum TextAlignHorizontal {
  LEFT = 0;
  CENTER = 1;
  RIGHT = 2;
  JUSTIFIED = 3;
}

enum TextAlignVertical {
  TOP = 0;
  CENTER = 1;
  BOTTOM = 2;
}

enum MouseCursor {
  DEFAULT = 0;
  CROSSHAIR = 1;
  EYEDROPPER = 2;
  HAND = 3;
  PAINT_BUCKET = 4;
  PEN = 5;
  PENCIL = 6;
  MARKER = 7;
  ERASER = 8;
  HIGHLIGHTER = 9;
  LASSO = 10;
}

enum VectorMirror {
  NONE = 0;
  ANGLE = 1;
  ANGLE_AND_LENGTH = 2;
}

enum DashMode {
  CLIP = 0;
  STRETCH = 1;
}

message GeoBundleParam {
  uint key = 1;
  float number = 2;
  Vector vector = 3;
  Color color = 4;
  GUID node = 5;
  float[] numbers = 6;
  uint integer = 7;
  uint64 big = 8;
  bool flag = 9;
  string text = 10;
}

message GeoBundleColumn {
  uint key = 1;
  float[] numbers = 2;
  uint[] integers = 3;
  GUID[] guids = 4;
}

message GeoBundleOpRow {
  uint kind = 1;
  uint[] inputs = 2;
  GUID id = 3;
  bool disabled = 4;
  GeoBundleParam[] params = 5;
  GeoBundleColumn[] columns = 6;
}

message GeoBundleHead {
  GUID id = 1;
  GeoBundleParam[] params = 2;
}

message GeoBundleLayerRow {
  uint kind = 1;
  GUID id = 2;
  uint geoIndex = 3;
  uint paintIndex = 4;
  GeoBundleParam[] params = 5;
  GeoBundleHead[] heads = 6;
  GeoBundleColumn[] records = 7;
}

message GeoBundleTable {
  uint kind = 1;
  GUID id = 2;
  GeoBundleColumn[] columns = 3;
}

message GeoBundle {
  GeoBundleOpRow[] ops = 1;
  GeoBundleLayerRow[] layers = 2;
  GeoBundleTable[] tables = 3;
}

message GeoBundleParamBinding {
  GUID targetId = 1;
  uint paramKey = 2;
  uint component = 3;
  VariableData varValue = 4;
}

enum ImageType {
  PNG = 0;
  JPEG = 1;
  SVG = 2;
  PDF = 3;
  MP4 = 4;
  GIF = 5;
  WEBM = 6;
  LOTTIE = 7;
  DOTLOTTIE = 8;
}

enum ExportConstraintType {
  CONTENT_SCALE = 0;
  CONTENT_WIDTH = 1;
  CONTENT_HEIGHT = 2;
}

enum LayoutGridType {
  MIN = 0;
  CENTER = 1;
  STRETCH = 2;
  MAX = 3;
}

enum LayoutGridPattern {
  STRIPES = 0;
  GRID = 1;
}

enum TextAutoResize {
  NONE = 0;
  WIDTH_AND_HEIGHT = 1;
  HEIGHT = 2;
}

enum TextTruncation {
  DISABLED = 0;
  ENDING = 1;
}

enum TextWrapStyle {
  AUTO = 0;
  BALANCE = 1;
  PRETTY = 2;
}

enum StyleSetType {
  PERSONAL = 0;
  TEAM = 1;
  CUSTOM = 2;
  FREQUENCY = 3;
  TEMPORARY = 4;
}

enum StyleSetContentType {
  SOLID = 0;
  GRADIENT = 1;
  IMAGE = 2;
}

enum StackMode {
  NONE = 0;
  HORIZONTAL = 1;
  VERTICAL = 2;
  GRID = 3;
}

enum StackAlign {
  MIN = 0;
  CENTER = 1;
  MAX = 2;
  BASELINE = 3;
}

enum StackCounterAlign {
  MIN = 0;
  CENTER = 1;
  MAX = 2;
  STRETCH = 3;
  AUTO = 4;
  BASELINE = 5;
}

enum StackJustify {
  MIN = 0;
  CENTER = 1;
  MAX = 2;
  SPACE_EVENLY = 3;
  SPACE_BETWEEN = 4;
  SPACE_AROUND = 5;
  SPACE_EVENLY_CSS = 6;
}

enum GridChildAlign {
  AUTO = 0;
  MIN = 1;
  CENTER = 2;
  MAX = 3;
}

enum GridAutoTracks {
  NONE = 0;
  ROWS = 1;
}

enum StackSize {
  FIXED = 0;
  RESIZE_TO_FIT = 1;
  RESIZE_TO_FIT_WITH_IMPLICIT_SIZE = 2;
}

enum StackPositioning {
  AUTO = 0;
  ABSOLUTE = 1;
}

enum StackWrap {
  NO_WRAP = 0;
  WRAP = 1;
}

enum StackCounterAlignContent {
  AUTO = 0;
  SPACE_BETWEEN = 1;
  STRETCH = 2;
}

enum ConnectionType {
  NONE = 0;
  INTERNAL_NODE = 1;
  URL = 2;
  BACK = 3;
  CLOSE = 4;
  SET_VARIABLE = 5;
  UPDATE_MEDIA_RUNTIME = 6;
  CONDITIONAL = 7;
  SET_VARIABLE_MODE = 8;
  OBJECT_ANIMATION = 9;
  UPDATE_ANIMATION_TIMELINE_STATE = 10;
}

enum InteractionType {
  ON_CLICK = 0;
  AFTER_TIMEOUT = 1;
  MOUSE_IN = 2;
  MOUSE_OUT = 3;
  ON_HOVER = 4;
  MOUSE_DOWN = 5;
  MOUSE_UP = 6;
  ON_PRESS = 7;
  NONE = 8;
  DRAG = 9;
  ON_KEY_DOWN = 10;
  ON_VOICE = 11;
  ON_MEDIA_HIT = 12;
  ON_MEDIA_END = 13;
  MOUSE_ENTER = 14;
  MOUSE_LEAVE = 15;
}

enum TransitionType {
  INSTANT_TRANSITION = 0;
  DISSOLVE = 1;
  FADE = 2;
  SLIDE_FROM_LEFT = 3;
  SLIDE_FROM_RIGHT = 4;
  SLIDE_FROM_TOP = 5;
  SLIDE_FROM_BOTTOM = 6;
  PUSH_FROM_LEFT = 7;
  PUSH_FROM_RIGHT = 8;
  PUSH_FROM_TOP = 9;
  PUSH_FROM_BOTTOM = 10;
  MOVE_FROM_LEFT = 11;
  MOVE_FROM_RIGHT = 12;
  MOVE_FROM_TOP = 13;
  MOVE_FROM_BOTTOM = 14;
  SLIDE_OUT_TO_LEFT = 15;
  SLIDE_OUT_TO_RIGHT = 16;
  SLIDE_OUT_TO_TOP = 17;
  SLIDE_OUT_TO_BOTTOM = 18;
  MOVE_OUT_TO_LEFT = 19;
  MOVE_OUT_TO_RIGHT = 20;
  MOVE_OUT_TO_TOP = 21;
  MOVE_OUT_TO_BOTTOM = 22;
  MAGIC_MOVE = 23;
  SMART_ANIMATE = 24;
  SCROLL_ANIMATE = 25;
}

enum EasingType {
  IN_CUBIC = 0;
  OUT_CUBIC = 1;
  INOUT_CUBIC = 2;
  LINEAR = 3;
  IN_BACK_CUBIC = 4;
  OUT_BACK_CUBIC = 5;
  INOUT_BACK_CUBIC = 6;
  CUSTOM_CUBIC = 7;
  SPRING = 8;
  GENTLE_SPRING = 9;
  CUSTOM_SPRING = 10;
  SPRING_PRESET_ONE = 11;
  SPRING_PRESET_TWO = 12;
  SPRING_PRESET_THREE = 13;
  HOLD = 14;
  EASE_IN = 15;
}

enum TextElementGrouping {
  CHARACTER = 0;
  CHARACTER_NO_WHITESPACE = 1;
  WORD = 2;
  LINE = 3;
  PARAGRAPH = 4;
}

enum TextElementDelayOrder {
  LEFT_RIGHT = 0;
  RIGHT_LEFT = 1;
  CENTER_OUT = 2;
  RANDOM = 3;
}

enum TextElementTransformOriginMode {
  MATCH = 0;
  CHARACTER = 1;
  WORD = 2;
  LINE = 3;
  PARAGRAPH = 4;
}

enum ScrollDirection {
  NONE = 0;
  HORIZONTAL = 1;
  VERTICAL = 2;
  BOTH = 3;
}

enum ScrollContractedState {
  EXPANDED = 0;
  CONTRACTED = 1;
}

struct GUID {
  uint sessionID;
  uint localID;
}

struct Color {
  float r;
  float g;
  float b;
  float a;
}

struct Vector {
  float x;
  float y;
}

struct Rect {
  float x;
  float y;
  float w;
  float h;
}

struct ColorStop {
  Color color;
  float position;
}

message ColorStopVar {
  Color color = 1;
  VariableData colorVar = 2;
  float position = 3;
  AuthoredColor authoredColor = 4;
}

enum ColorSpace {
  DEFAULT = 0;
  SRGB = 1;
  DISPLAY_P3 = 2;
  HSL = 3;
  HSB = 4;
  OKLAB = 5;
  OKLCH = 6;
  CMYK = 7;
}

message AuthoredColor {
  ColorSpace space = 1;
  float c0 = 2;
  float c1 = 3;
  float c2 = 4;
  float c3 = 5;
  float c4 = 6;
  AuthoredColor spotFallbackColor = 7;
}

message AuthoredColorStop {
  AuthoredColor authoredColor = 1;
  float position = 2;
}

struct Matrix {
  float m00;
  float m01;
  float m02;
  float m10;
  float m11;
  float m12;
}

struct ParentIndex {
  GUID guid;
  string position;
}

struct Number {
  float value;
  NumberUnits units;
}

struct FontName {
  string family;
  string style;
  string postscript;
}

enum FontVariantNumericFigure {
  NORMAL = 0;
  LINING = 1;
  OLDSTYLE = 2;
}

enum FontVariantNumericSpacing {
  NORMAL = 0;
  PROPORTIONAL = 1;
  TABULAR = 2;
}

enum FontVariantNumericFraction {
  NORMAL = 0;
  DIAGONAL = 1;
  STACKED = 2;
}

enum FontVariantCaps {
  NORMAL = 0;
  SMALL = 1;
  ALL_SMALL = 2;
  PETITE = 3;
  ALL_PETITE = 4;
  UNICASE = 5;
  TITLING = 6;
}

enum FontVariantPosition {
  NORMAL = 0;
  SUB = 1;
  SUPER = 2;
}

enum FontStyle {
  NORMAL = 0;
  ITALIC = 1;
}

enum SemanticWeight {
  NORMAL = 0;
  BOLD = 1;
}

enum SemanticItalic {
  NORMAL = 0;
  ITALIC = 1;
}

enum CodeSnapshotState {
  INITIAL = 0;
  SNAPSHOTTING = 1;
  OK = 2;
  SNAPSHOT_ERROR = 3;
  LLM_IN_PROGRESS = 4;
  STALE = 5;
  BUILD_ERROR = 6;
}

enum CachedPreviewStatus {
  UNKNOWN = 0;
  PENDING = 1;
  COMPLETE = 2;
  FAILED = 3;
  ERROR = 4;
}

enum SnapshotCaptureMode {
  FULL = 0;
  PARTIAL = 1;
}

message CodeSourceInfo {
  string originReferenceId = 1;
  GUID originNodeId = 2;
  GUID linkedSnapshotId = 3;
  SnapshotCaptureMode captureMode = 4;
  string sourceBlobRef = 5;
  string sourceElementId = 6;
}

enum CodeObjectType {
  WEB_LAYER = 0;
  WEB_INTERACTION = 1;
  NATIVE_LAYER = 2;
  ANIMATION_PRESET = 3;
  TOOL = 4;
  CUSTOM_EFFECT = 5;
  PLUGIN = 6;
  WEB_LAYER_GENERIC = 7;
  CUSTOM_FILL = 8;
}

message CustomToolArtifactRef {
  string customToolId = 1;
  string customToolVersion = 2;
  string publishedCustomToolId = 3;
  string publishedCustomToolVersionId = 4;
}

enum LockMode {
  NONE = 0;
  ALL = 1;
  BACKGROUND_ONLY = 2;
}

enum OpenTypeFeature {
  PCAP = 0;
  C2PC = 1;
  CASE = 2;
  CPSP = 3;
  TITL = 4;
  UNIC = 5;
  ZERO = 6;
  SINF = 7;
  ORDN = 8;
  AFRC = 9;
  DNOM = 10;
  NUMR = 11;
  LIGA = 12;
  CLIG = 13;
  DLIG = 14;
  HLIG = 15;
  RLIG = 16;
  AALT = 17;
  CALT = 18;
  RCLT = 19;
  SALT = 20;
  RVRN = 21;
  VERT = 22;
  SWSH = 23;
  CSWH = 24;
  NALT = 25;
  CCMP = 26;
  STCH = 27;
  HIST = 28;
  SIZE = 29;
  ORNM = 30;
  ITAL = 31;
  RAND = 32;
  DTLS = 33;
  FLAC = 34;
  MGRK = 35;
  SSTY = 36;
  KERN = 37;
  FWID = 38;
  HWID = 39;
  HALT = 40;
  TWID = 41;
  QWID = 42;
  PWID = 43;
  JUST = 44;
  LFBD = 45;
  OPBD = 46;
  RTBD = 47;
  PALT = 48;
  PKNA = 49;
  LTRA = 50;
  LTRM = 51;
  RTLA = 52;
  RTLM = 53;
  ABRV = 54;
  ABVM = 55;
  ABVS = 56;
  VALT = 57;
  VHAL = 58;
  BLWF = 59;
  BLWM = 60;
  BLWS = 61;
  AKHN = 62;
  CJCT = 63;
  CFAR = 64;
  CPCT = 65;
  CURS = 66;
  DIST = 67;
  EXPT = 68;
  FALT = 69;
  FINA = 70;
  FIN2 = 71;
  FIN3 = 72;
  HALF = 73;
  HALN = 74;
  HKNA = 75;
  HNGL = 76;
  HOJO = 77;
  INIT = 78;
  ISOL = 79;
  JP78 = 80;
  JP83 = 81;
  JP90 = 82;
  JP04 = 83;
  LJMO = 84;
  LOCL = 85;
  MARK = 86;
  MEDI = 87;
  MED2 = 88;
  MKMK = 89;
  NLCK = 90;
  NUKT = 91;
  PREF = 92;
  PRES = 93;
  VPAL = 94;
  PSTF = 95;
  PSTS = 96;
  RKRF = 97;
  RPHF = 98;
  RUBY = 99;
  SMPL = 100;
  TJMO = 101;
  TNAM = 102;
  TRAD = 103;
  VATU = 104;
  VJMO = 105;
  VKNA = 106;
  VKRN = 107;
  VRTR = 108;
  VRT2 = 109;
  SS01 = 110;
  SS02 = 111;
  SS03 = 112;
  SS04 = 113;
  SS05 = 114;
  SS06 = 115;
  SS07 = 116;
  SS08 = 117;
  SS09 = 118;
  SS10 = 119;
  SS11 = 120;
  SS12 = 121;
  SS13 = 122;
  SS14 = 123;
  SS15 = 124;
  SS16 = 125;
  SS17 = 126;
  SS18 = 127;
  SS19 = 128;
  SS20 = 129;
  CV01 = 130;
  CV02 = 131;
  CV03 = 132;
  CV04 = 133;
  CV05 = 134;
  CV06 = 135;
  CV07 = 136;
  CV08 = 137;
  CV09 = 138;
  CV10 = 139;
  CV11 = 140;
  CV12 = 141;
  CV13 = 142;
  CV14 = 143;
  CV15 = 144;
  CV16 = 145;
  CV17 = 146;
  CV18 = 147;
  CV19 = 148;
  CV20 = 149;
  CV21 = 150;
  CV22 = 151;
  CV23 = 152;
  CV24 = 153;
  CV25 = 154;
  CV26 = 155;
  CV27 = 156;
  CV28 = 157;
  CV29 = 158;
  CV30 = 159;
  CV31 = 160;
  CV32 = 161;
  CV33 = 162;
  CV34 = 163;
  CV35 = 164;
  CV36 = 165;
  CV37 = 166;
  CV38 = 167;
  CV39 = 168;
  CV40 = 169;
  CV41 = 170;
  CV42 = 171;
  CV43 = 172;
  CV44 = 173;
  CV45 = 174;
  CV46 = 175;
  CV47 = 176;
  CV48 = 177;
  CV49 = 178;
  CV50 = 179;
  CV51 = 180;
  CV52 = 181;
  CV53 = 182;
  CV54 = 183;
  CV55 = 184;
  CV56 = 185;
  CV57 = 186;
  CV58 = 187;
  CV59 = 188;
  CV60 = 189;
  CV61 = 190;
  CV62 = 191;
  CV63 = 192;
  CV64 = 193;
  CV65 = 194;
  CV66 = 195;
  CV67 = 196;
  CV68 = 197;
  CV69 = 198;
  CV70 = 199;
  CV71 = 200;
  CV72 = 201;
  CV73 = 202;
  CV74 = 203;
  CV75 = 204;
  CV76 = 205;
  CV77 = 206;
  CV78 = 207;
  CV79 = 208;
  CV80 = 209;
  CV81 = 210;
  CV82 = 211;
  CV83 = 212;
  CV84 = 213;
  CV85 = 214;
  CV86 = 215;
  CV87 = 216;
  CV88 = 217;
  CV89 = 218;
  CV90 = 219;
  CV91 = 220;
  CV92 = 221;
  CV93 = 222;
  CV94 = 223;
  CV95 = 224;
  CV96 = 225;
  CV97 = 226;
  CV98 = 227;
  CV99 = 228;
}

struct ExportConstraint {
  ExportConstraintType type;
  float value;
}

struct GUIDMapping {
  GUID from;
  GUID to;
}

struct Blob {
  byte[] bytes;
}

message Image {
  byte[] hash = 1;
  string name = 2;
  uint dataBlob = 3;
}

message Video {
  byte[] hash = 1;
  string s3Url = 2;
}

message PasteSource {
  string srcFile = 1;
  GUID srcNode = 2;
}

message WeaveConnection {
  string workflowId = 1;
  string nodeId = 2;
}

message WeaveLayerConnection {
  string weaveVariableId = 1;
  string paintId = 2;
}

struct FilterColorAdjust {
  float tint;
  float shadows;
  float highlights;
  float detail;
  float exposure;
  float vignette;
  float temperature;
  float vibrance;
}

message PaintFilterMessage {
  float tint = 1;
  float shadows = 2;
  float highlights = 3;
  float detail = 4;
  float exposure = 5;
  float vignette = 6;
  float temperature = 7;
  float vibrance = 8;
  float contrast = 9;
  float brightness = 10;
}

message Paint {
  PaintType type = 1;
  Color color = 2;
  float opacity = 3;
  bool visible = 4;
  BlendMode blendMode = 5;
  ColorStop[] stops = 6;
  Matrix transform = 7;
  Image image = 8;
  Image imageThumbnail = 9;
  Image animatedImage = 16;
  uint animationFrame = 17;
  ImageScaleMode imageScaleMode = 10;
  bool imageShouldColorManage = 22;
  float rotation = 11;
  float scale = 12;
  FilterColorAdjust filterColorAdjust = 13;
  PaintFilterMessage paintFilter = 14;
  uint[] emojiCodePoints = 15;
  Video video = 18;
  VideoFillPlayback videoFillPlayback = 47;
  uint originalImageWidth = 19;
  uint originalImageHeight = 20;
  VariableData opacityVar = 38;
  VariableData colorVar = 21;
  VariableData imageVar = 31;
  ColorStopVar[] stopsVar = 23;
  VariableData gradientVar = 43;
  VariableData paintVar = 46;
  string thumbHashBase64 = 24;
  byte[] thumbHash = 25;
  GUID sourceNodeId = 26;
  float spacing = 27;
  Vector patternSpacing = 37;
  PatternTileType patternTileType = 28;
  PatternAlignment verticalAlignment = 29;
  PatternAlignment horizontalAlignment = 30;
  GUID id = 32;
  string altText = 33;
  NoiseType noiseType = 34;
  float density = 35;
  Vector noiseSize = 36;
  CodeComponentId customEffectId = 39;
  ComponentPropAssignment[] componentPropAssignments = 40;
  TimingInfo timingInfo = 48;
  InterpolationColorSpace interpolationColorSpace = 41;
  InterpolationHueMethod interpolationHueMethod = 42;
  AuthoredColor authoredColor = 44;
  AuthoredColorStop[] authoredStops = 45;
}

enum InterpolationColorSpace {
  DEFAULT = 0;
  OKLAB = 1;
  OKLCH = 2;
  HSL = 3;
  SRGB_LINEAR = 4;
}

enum InterpolationHueMethod {
  SHORTER = 0;
  LONGER = 1;
  INCREASING = 2;
  DECREASING = 3;
}

enum NoiseType {
  MULTITONE = 0;
  MONOTONE = 1;
  DUOTONE = 2;
}

enum PatternTileType {
  RECTANGULAR = 0;
  HORIZONTAL_HEXAGONAL = 1;
  VERTICAL_HEXAGONAL = 2;
}

enum PatternAlignment {
  START = 0;
  CENTER = 1;
  END = 2;
}

message FontMetaData {
  FontName key = 1;
  float fontLineHeight = 2;
  byte[] fontDigest = 3;
  FontStyle fontStyle = 4;
  int fontWeight = 5;
}

message FontVariation {
  uint axisTag = 1;
  string axisName = 2;
  float value = 3;
}

message TextData {
  string characters = 1;
  uint[] characterStyleIDs = 2;
  NodeChange[] styleOverrideTable = 3;
  TextLineData[] lines = 12;
  uint layoutVersion = 8;
  FontName[] fallbackFonts = 10;
  float minContentHeight = 17;
  Vector layoutSize = 4;
  Baseline[] baselines = 5;
  Glyph[] glyphs = 6;
  Decoration[] decorations = 7;
  Blockquote[] blockquotes = 16;
  FontMetaData[] fontMetaData = 9;
  HyperlinkBox[] hyperlinkBoxes = 11;
  int truncationStartIndex = 13;
  float truncatedHeight = 14;
  float[] logicalIndexToCharacterOffsetMap = 15;
  MentionBox[] mentionBoxes = 18;
  DerivedTextLineData[] derivedLines = 19;
}

message DerivedLayoutData {
  float width = 1;
  float height = 2;
}

message DerivedTextData {
  Vector layoutSize = 1;
  Baseline[] baselines = 2;
  Glyph[] glyphs = 3;
  Decoration[] decorations = 4;
  Blockquote[] blockquotes = 5;
  FontMetaData[] fontMetaData = 6;
  HyperlinkBox[] hyperlinkBoxes = 7;
  int truncationStartIndex = 8;
  float truncatedHeight = 9;
  float[] logicalIndexToCharacterOffsetMap = 10;
  MentionBox[] mentionBoxes = 11;
  DerivedTextLineData[] derivedLines = 12;
  ChecklistMarker[] checklistMarkers = 13;
}

message HyperlinkBox {
  Rect bounds = 1;
  string url = 2;
  GUID guid = 3;
  CMSItemPageTarget cmsTarget = 5;
  bool openInNewTab = 6;
  int hyperlinkID = 4;
}

message MentionBox {
  Rect bounds = 1;
  uint startIndex = 2;
  uint endIndex = 3;
  bool isValid = 4;
  uint mentionKey = 5;
}

message Baseline {
  Vector position = 1;
  float width = 2;
  float lineY = 3;
  float lineHeight = 4;
  float lineAscent = 7;
  float ignoreLeadingTrim = 8;
  uint firstCharacter = 5;
  uint endCharacter = 6;
}

message Glyph {
  uint commandsBlob = 1;
  Vector position = 2;
  uint styleID = 3;
  float fontSize = 4;
  uint firstCharacter = 5;
  float advance = 6;
  uint[] emojiCodePoints = 7;
  EmojiImageSet emojiImageSet = 8;
  float rotation = 9;
}

message Decoration {
  Rect[] rects = 1;
  uint styleID = 2;
}

message Blockquote {
  Rect verticalBar = 1;
  Rect quoteMarkBounds = 2;
  uint styleID = 3;
}

message ChecklistMarker {
  Rect bounds = 1;
  uint styleID = 2;
  uint lineIndex = 3;
  bool isChecked = 4;
}

message VectorData {
  uint vectorNetworkBlob = 1;
  Vector normalizedSize = 2;
  NodeChange[] styleOverrideTable = 3;
}

message TextPathStart {
  float tValue = 1;
  bool forward = 2;
}

message GUIDPath {
  GUID[] guids = 1;
}

message SymbolData {
  GUID symbolID = 1;
  NodeChange[] symbolOverrides = 2;
  float uniformScaleFactor = 3;
}

message GUIDPathMapping {
  GUID id = 1;
  GUIDPath path = 2;
}

message DerivedBreakpointData {
  NodeChange[] overrides = 1;
}

message NodeGenerationData {
  NodeChange[] overrides = 1;
  bool useFineGrainedSyncing = 2;
  NodeChange[] diffOnlyRemovals = 3;
}

message DerivedImmutableFrameData {
  NodeChange[] overrides = 1;
  uint version = 2;
}

message JsxData {
  NodeChange[] overrides = 1;
}

message DerivedJsxData {
  NodeChange[] overrides = 1;
}

message AssetIdMap {
  AssetIdEntry[] entries = 1;
}

message AssetIdEntry {
  string assetKey = 1;
  AssetId assetId = 2;
}

message AssetRef {
  string key = 1;
  string version = 2;
}

message AssetId {
  GUID guid = 1;
  AssetRef assetRef = 2;
  StateGroupId stateGroupId = 3;
  StyleId styleId = 4;
  SymbolId symbolId = 5;
  VariableID variableId = 6;
  VariableSetID variableSetId = 7;
}

message StateGroupId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message StyleId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message SymbolId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message VariableID {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message VariableOverrideId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message VariableSetID {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message ModuleId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message ResponsiveSetId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message WebpageId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message ThemeID {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message CodeLibraryId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message CodeFileId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message CodeComponentId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message CanvasNodeId {
  GUID guid = 1;
  SymbolId symbolId = 2;
  StateGroupId stateGroupId = 3;
}

struct IndexRange {
  uint startIndex;
  uint endIndexExclusive;
}

struct CollaborativeTextOpID {
  uint sessionID;
  uint counterID;
}

enum CollaborativeTextOpType {
  INSERT = 0;
  DELETE = 1;
}

message CollaborativeTextStrippedOpRunWithIDs {
  CollaborativeTextOpID firstId = 1;
  uint runLength = 2;
  CollaborativeTextOpID[] parentIds = 3;
  CollaborativeTextOpID[] rebasedOnOpIds = 4;
}

message CollaborativeTextStrippedOpRunWithLoc {
  CollaborativeTextOpType type = 1;
  IndexRange range = 2;
  bool rangeShouldBeIteratedInReverse = 3;
  IndexRange contentBytesInBuffer = 4;
  IndexRange rebasedRange = 5;
}

message CollaborativeTextOpRun {
  CollaborativeTextOpID id = 1;
  CollaborativeTextOpID[] parentIds = 2;
  CollaborativeTextOpType type = 3;
  IndexRange range = 4;
  bool rangeShouldBeIteratedInReverse = 5;
  string content = 6;
  CollaborativeTextOpID[] rebasedOnOpIds = 7;
  IndexRange rebasedRange = 8;
}

message CollaborativePlainText {
  CollaborativeTextStrippedOpRunWithIDs[] historyOpsWithIds = 1;
  CollaborativeTextStrippedOpRunWithLoc[] historyOpsWithLoc = 2;
  byte[] historyStringContentBuffer = 3;
  CollaborativeTextOpRun[] changesToAppend = 4;
  string snapshotText = 5;
  CollaborativeTextOpID[] snapshotVersion = 6;
  string resolvedDiscoveryPipelineText = 7;
}

message CollaborativeTextSelection {
  GUID node = 1;
  uint field = 2;
  IndexRange selectedRange = 3;
  bool caretAtFront = 4;
  CollaborativeTextOpID[] textVersion = 5;
}

message ResponsiveTextStyleVariant {
  float minWidth = 1;
  NodeChange fields = 2;
  VariableData variableFontSize = 3;
  VariableData variableLineHeight = 4;
  VariableData variableLetterSpacing = 5;
  VariableData variableParagraphSpacing = 6;
  string name = 7;
}

enum FlappType {
  POLL = 0;
  EMBED = 1;
  FACEPILE = 2;
  ALIGNMENT = 3;
  YOUTUBE = 4;
}

message SlideThemeProps {
  string themeVersion = 1;
  VariableSetID variableSetId = 2;
  StyleId[] textStyleIds = 3;
  bool isTextColorManuallySelected = 4;
  bool isBorderColorManuallySelected = 5;
  AssetRef subscribedThemeRef = 6;
  uint schemaVersion = 7;
  bool isGeneratedFromDesign = 8;
}

message SlideThemeMap {
  SlideThemeMapEntry[] entries = 1;
}

message SlideThemeMapEntry {
  ThemeID themeId = 1;
  SlideThemeProps themeProps = 2;
}

message SharedSymbolReference {
  string fileKey = 1;
  GUID symbolID = 2;
  string versionHash = 3;
  GUIDPathMapping[] guidPathMappings = 4;
  byte[] bytes = 5;
  GUIDMapping[] libraryGUIDToSubscribingGUID = 6;
  string componentKey = 7;
  GUIDPathMapping[] unflatteningMappings = 8;
  bool isUnflattened = 9;
}

message SharedComponentMasterData {
  string componentKey = 1;
  GUIDPathMapping[] publishingGUIDPathToTeamLibraryGUID = 2;
  bool isUnflattened = 3;
}

message InstanceOverrideStash {
  GUIDPath overridePathOfSwappedInstance = 1;
  string componentKey = 2;
  NodeChange[] overrides = 3;
}

message InstanceOverrideStashV2 {
  GUIDPath overridePathOfSwappedInstance = 1;
  GUID localSymbolID = 2;
  NodeChange[] overrides = 3;
}

message ImportedCodeFileEntry {
  CodeFileId codeFileId = 1;
}

message ImportedCodeFiles {
  ImportedCodeFileEntry[] entries = 1;
}

enum BlurOpType {
  NORMAL = 0;
  PROGRESSIVE = 1;
}

enum RepeatType {
  LINEAR = 0;
  RADIAL = 1;
}

enum UnitType {
  PIXELS = 0;
  RELATIVE = 1;
}

enum RepeatOrder {
  FORWARD = 0;
  REVERSE = 1;
}

enum EffectAxis {
  X = 0;
  Y = 1;
  X_AND_Y = 2;
}

message Effect {
  EffectType type = 1;
  Vector offset = 3;
  float radius = 4;
  bool visible = 5;
  BlendMode blendMode = 6;
  float spread = 7;
  bool showShadowBehindNode = 8;
  VariableData radiusVar = 9;
  VariableData colorVar = 10;
  VariableData spreadVar = 11;
  VariableData xVar = 12;
  VariableData yVar = 13;
  uint count = 14;
  RepeatType repeatType = 15;
  EffectAxis axis = 16;
  UnitType unitType = 17;
  RepeatOrder order = 18;
  BlurOpType blurOpType = 19;
  Vector startOffset = 20;
  Vector endOffset = 28;
  float startRadius = 21;
  Color color = 2;
  Color secondaryColor = 24;
  AuthoredColor authoredColor = 56;
  AuthoredColor secondaryAuthoredColor = 57;
  Vector noiseSize = 22;
  uint seed = 29;
  bool clipToShape = 23;
  float density = 25;
  NoiseType noiseType = 26;
  float opacity = 27;
  float refractionRadius = 30;
  float specularAngle = 31;
  float specularIntensity = 32;
  float bevelSize = 33;
  float chromaticAberration = 34;
  float reflectionDistance = 35;
  float refractionIntensity = 36;
  VariableData refractionRadiusVar = 37;
  VariableData specularAngleVar = 38;
  VariableData specularIntensityVar = 39;
  VariableData chromaticAberrationVar = 40;
  VariableData splayVar = 41;
  VariableData refractionIntensityVar = 42;
  CodeComponentId customEffectId = 43;
  ComponentPropAssignment[] componentPropAssignments = 44;
  TimingInfo timingInfo = 58;
  bool customEffectUseBackdrop = 59;
  VariableData startRadiusVar = 45;
  VariableData startOffsetXVar = 46;
  VariableData startOffsetYVar = 47;
  VariableData endOffsetXVar = 48;
  VariableData endOffsetYVar = 49;
  VariableData noiseSizeXVar = 50;
  VariableData noiseSizeYVar = 51;
  VariableData densityVar = 52;
  VariableData effectOpacityVar = 53;
  VariableData secondaryColorVar = 54;
  GUID id = 55;
}

enum TransformModifierType {
  REPEAT = 0;
  SYMMETRY = 1;
  SKEW = 2;
}

message TransformModifier {
  TransformModifierType type = 1;
  Vector offset = 2;
  bool visible = 3;
  uint count = 4;
  RepeatType repeatType = 5;
  EffectAxis axis = 6;
  UnitType unitType = 7;
  RepeatOrder order = 8;
  float skewX = 9;
  float skewY = 10;
}

enum TransformSchemaType {
  NONE = 0;
  FIXED_ORDER = 1;
  FREEFORM = 2;
}

struct Matrix4f {
  float m00;
  float m01;
  float m02;
  float m03;
  float m10;
  float m11;
  float m12;
  float m13;
  float m20;
  float m21;
  float m22;
  float m23;
  float m30;
  float m31;
  float m32;
  float m33;
}

message FixedOrderTransform3d {
  float perspective = 1;
  float translateZ = 2;
  float rotateX = 3;
  float rotateY = 4;
  float rotateZ = 5;
}

enum TransformFnType {
  NONE = 0;
  MATRIX_3D = 1;
  PERSPECTIVE = 2;
  TRANSLATE_Z = 3;
  ROTATE_X = 4;
  ROTATE_Y = 5;
  ROTATE_Z = 6;
}

message TransformFnValue {
  Matrix4f matrix3d = 1;
  float perspective = 2;
  float rotateAngle = 3;
  float translateValue = 4;
}

message TransformFn {
  TransformFnType type = 1;
  TransformFnValue value = 2;
}

message TransformSchemaValue {
  FixedOrderTransform3d fixedOrderTransform3d = 1;
  TransformFn[] transformFunctions = 2;
}

message Transform3d {
  TransformSchemaType type = 1;
  TransformSchemaValue value = 2;
  bool backfaceHidden = 3;
  bool visible = 4;
}

struct NumberVector2D {
  Number x;
  Number y;
}

message Scene3d {
  float perspective = 1;
  NumberVector2D perspectiveOrigin = 2;
  bool preserve3d = 3;
  bool visible = 4;
}

message TransformOrigin {
  Number x = 1;
  Number y = 2;
}

message TransitionInfo {
  TransitionType type = 1;
  float duration = 2;
}

enum PrototypeDeviceType {
  NONE = 0;
  PRESET = 1;
  CUSTOM = 2;
  PRESENTATION = 3;
}

enum CodePreviewDevice {
  BROWSER = 0;
  IOS_SIMULATOR = 1;
}

enum DeviceRotation {
  NONE = 0;
  CCW_90 = 1;
}

message PrototypeDevice {
  PrototypeDeviceType type = 1;
  Vector size = 2;
  string presetIdentifier = 3;
  DeviceRotation rotation = 4;
  CodePreviewDevice device = 5;
}

enum OverlayPositionType {
  CENTER = 0;
  TOP_LEFT = 1;
  TOP_CENTER = 2;
  TOP_RIGHT = 3;
  BOTTOM_LEFT = 4;
  BOTTOM_CENTER = 5;
  BOTTOM_RIGHT = 6;
  MANUAL = 7;
}

enum OverlayBackgroundInteraction {
  NONE = 0;
  CLOSE_ON_CLICK_OUTSIDE = 1;
}

enum OverlayBackgroundType {
  NONE = 0;
  SOLID_COLOR = 1;
}

message OverlayBackgroundAppearance {
  OverlayBackgroundType backgroundType = 1;
  Color backgroundColor = 2;
}

enum NavigationType {
  NAVIGATE = 0;
  OVERLAY = 1;
  SWAP = 2;
  SWAP_STATE = 3;
  SCROLL_TO = 4;
}

enum ExportColorProfile {
  DOCUMENT = 0;
  SRGB = 1;
  DISPLAY_P3_V4 = 2;
  CMYK = 3;
}

enum ExportBackgroundType {
  SOLID = 0;
  TRANSPARENT = 1;
  GRID = 2;
}

enum ExportMp4VideoCodecFamily {
  H264 = 0;
  AV1 = 1;
  VP9 = 2;
}

message ExportSettings {
  string suffix = 1;
  ImageType imageType = 2;
  ExportConstraint constraint = 3;
  bool svgDataName = 4;
  ExportSVGIDMode svgIDMode = 5;
  bool svgOutlineText = 6;
  bool contentsOnly = 7;
  bool svgForceStrokeMasks = 8;
  bool useAbsoluteBounds = 9;
  ExportColorProfile colorProfile = 10;
  float quality = 11;
  bool useBicubicSampler = 12;
  int frameRate = 13;
  int loopCount = 14;
  ExportBackgroundType backgroundType = 15;
  float duration = 16;
  bool svgAnimated = 17;
  bool pdfPrint = 18;
  ExportMp4VideoCodecFamily mp4VideoCodecFamily = 19;
  FrameRate frameRateRatio = 20;
}

enum ExportSVGIDMode {
  IF_NEEDED = 0;
  ALWAYS = 1;
}

message LayoutGrid {
  LayoutGridType type = 1;
  Axis axis = 2;
  bool visible = 3;
  int numSections = 4;
  float offset = 5;
  float sectionSize = 6;
  float gutterSize = 7;
  Color color = 8;
  LayoutGridPattern pattern = 9;
  VariableData numSectionsVar = 10;
  VariableData offsetVar = 11;
  VariableData sectionSizeVar = 12;
  VariableData gutterSizeVar = 13;
}

message Guide {
  Axis axis = 1;
  float offset = 2;
  GUID guid = 3;
}

message Path {
  WindingRule windingRule = 1;
  uint commandsBlob = 2;
  uint styleID = 3;
}

enum StyleType {
  NONE = 0;
  FILL = 1;
  STROKE = 2;
  TEXT = 3;
  EFFECT = 4;
  EXPORT = 5;
  GRID = 6;
  ANIMATION = 7;
}

enum BrushOrientation {
  FORWARD = 0;
  REVERSE = 1;
}

enum BrushType {
  STRETCH = 0;
  SCATTER = 1;
}

message DynamicStrokeSettings {
  float frequency = 1;
  float wiggle = 2;
  float smoothen = 3;
}

message ScatterStrokeSettings {
  float gap = 1;
  float wiggle = 2;
  float angularJitter = 3;
  float rotation = 4;
  float sizeJitter = 5;
}

message StretchStrokeSettings {
  BrushOrientation orientation = 1;
}

message StrokeData {
  Stroke[] strokes = 1;
  uint version = 2;
}

message Stroke {
  int strokeId = 1;
  float strokeWeight = 2;
  VariableData strokeWeightVar = 3;
  Paint[] strokePaint = 4;
  StyleId styleIdForStrokeFill = 5;
  StrokeAlign strokeAlign = 6;
  StrokeCap strokeCap = 7;
  Number strokeCapSize = 8;
  StrokeJoin strokeJoin = 9;
  float miterLimit = 10;
  float[] dashPattern = 11;
  OptionalVector pathTrim = 12;
  float strokeOffset = 13;
  bool isDeleted = 14;
}

message VariableWidthPoint {
  float position = 1;
  float ascent = 2;
  float descent = 3;
  int segmentId = 4;
}

message SharedStyleReference {
  string styleKey = 1;
  string versionHash = 2;
}

message SharedStyleMasterData {
  string styleKey = 1;
  string sortPosition = 2;
  string fileKey = 3;
}

enum ScrollBehavior {
  SCROLLS = 0;
  FIXED_WHEN_CHILD_OF_SCROLLING_FRAME = 1;
  STICKY_SCROLLS = 2;
}

message ArcData {
  float startingAngle = 1;
  float endingAngle = 2;
  float innerRadius = 3;
}

message SymbolLink {
  string uri = 1;
  string displayName = 2;
  string displayText = 3;
}

message PluginData {
  string pluginID = 1;
  string value = 2;
  string key = 3;
}

message PluginRelaunchData {
  string pluginID = 1;
  string message = 2;
  string command = 3;
  bool isDeleted = 4;
  CodeComponentId customToolId = 5;
}

message MultiplayerFieldVersion {
  uint counter = 1;
  uint sessionID = 2;
}

enum ConnectorMagnet {
  NONE = 0;
  AUTO = 1;
  TOP = 2;
  LEFT = 3;
  BOTTOM = 4;
  RIGHT = 5;
  CENTER = 6;
  AUTO_HORIZONTAL = 7;
  EDGE = 8;
  ABSOLUTE = 9;
}

message ConnectorEndpoint {
  GUID endpointNodeID = 1;
  Vector position = 2;
  ConnectorMagnet magnet = 3;
  Vector relativePosition = 4;
}

message ConnectorControlPoint {
  Vector position = 1;
  Vector axis = 2;
}

enum ConnectorTextSection {
  MIDDLE_TO_START = 0;
  MIDDLE_TO_END = 1;
}

enum ConnectorOffAxisOffset {
  NONE = 0;
  ABOVE = 1;
  BELOW = 2;
}

message ConnectorTextMidpoint {
  ConnectorTextSection section = 1;
  float offset = 2;
  ConnectorOffAxisOffset offAxisOffset = 3;
}

enum ConnectorLineStyle {
  ELBOWED = 0;
  STRAIGHT = 1;
  CURVED = 2;
}

enum ConnectorType {
  MANUAL = 0;
  DIAGRAM = 1;
}

enum AnnotationPropertyType {
  FILL = 0;
  STROKE = 1;
  WIDTH = 2;
  HEIGHT = 3;
  MIN_WIDTH = 4;
  MIN_HEIGHT = 5;
  MAX_WIDTH = 6;
  MAX_HEIGHT = 7;
  STROKE_WIDTH = 8;
  CORNER_RADIUS = 9;
  EFFECT = 10;
  TEXT_STYLE = 11;
  TEXT_ALIGN_HORIZONTAL = 12;
  FONT_FAMILY = 13;
  FONT_SIZE = 14;
  FONT_WEIGHT = 15;
  LINE_HEIGHT = 16;
  LETTER_SPACING = 17;
  STACK_SPACING = 18;
  STACK_PADDING = 19;
  STACK_MODE = 20;
  STACK_ALIGNMENT = 21;
  OPACITY = 22;
  COMPONENT = 23;
  FONT_STYLE = 24;
  GRID_ROW_GAP = 25;
  GRID_COLUMN_GAP = 26;
  GRID_ROW_COUNT = 27;
  GRID_COLUMN_COUNT = 28;
  GRID_ROW_ANCHOR_INDEX = 29;
  GRID_COLUMN_ANCHOR_INDEX = 30;
  GRID_ROW_SPAN = 31;
  GRID_COLUMN_SPAN = 32;
}

message AnnotationProperty {
  AnnotationPropertyType type = 1;
}

enum AnnotationCategoryPreset {
  NONE = 0;
  ACCESSIBILITY = 1;
  BEHAVIOR = 2;
  CONTENT = 3;
  DEVELOPMENT = 4;
  INTERACTION = 5;
}

enum AnnotationCategoryColor {
  YELLOW = 0;
  ORANGE = 1;
  RED = 2;
  PINK = 3;
  VIOLET = 4;
  BLUE = 5;
  TEAL = 6;
  GREEN = 7;
}

message AnnotationCategoryCustom {
  AnnotationCategoryColor color = 1;
  Color customColor = 2;
  string label = 3;
}

message AnnotationCategory {
  GUID id = 1;
  AnnotationCategoryPreset preset = 2;
  AnnotationCategoryCustom custom = 3;
}

message AnnotationCategories {
  uint version = 1;
  AnnotationCategory[] items = 2;
}

message Annotation {
  string label = 1;
  AnnotationProperty[] properties = 2;
  string labelV2 = 3;
  GUID categoryId = 4;
  Vector offset = 5;
}

enum AnnotationMeasurementNodeSide {
  TOP = 0;
  BOTTOM = 1;
  LEFT = 2;
  RIGHT = 3;
}

message AnnotationMeasurement {
  GUID id = 1;
  GUID fromNode = 2;
  GUID toNode = 3;
  AnnotationMeasurementNodeSide fromNodeSide = 4;
  bool toSameSide = 5;
  float innerOffsetRelative = 6;
  float outerOffsetFixed = 7;
  GUIDPath toNodeStablePath = 8;
  string freeText = 9;
}

message LibraryMoveInfo {
  string oldKey = 1;
  string pasteFileKey = 2;
}

message LibraryMoveHistoryItem {
  GUID sourceNodeId = 1;
  string sourceComponentKey = 2;
}

message DeveloperRelatedLink {
  string nodeId = 1;
  string fileKey = 2;
  string linkName = 3;
  string linkUrl = 4;
}

message WidgetPointer {
  GUID nodeId = 1;
}

enum AttributionRole {
  UNKNOWN = 0;
  EDITOR = 1;
  FIGMA_AGENT = 2;
  EXTERNAL_AGENT = 3;
  INTERNAL_OPERATION = 4;
}

message ChangeAttribution {
  AttributionRole role = 1;
}

message EditInfo {
  string timestampIso8601 = 1;
  string userId = 2;
  uint lastEditedAt = 3;
  uint createdAt = 4;
  string createdUserId = 5;
  ChangeAttribution createAttribution = 6;
  ChangeAttribution lastEditAttribution = 7;
}

enum EditorType {
  DESIGN = 0;
  WHITEBOARD = 1;
  SLIDES = 2;
  DEV_HANDOFF = 3;
  SITES = 4;
  COOPER = 5;
  ILLUSTRATION = 6;
  FIGMAKE = 7;
  FIGSPEC = 8;
}

enum MaskType {
  ALPHA = 0;
  OUTLINE = 1;
  LUMINANCE = 2;
}

enum ModuleType {
  NONE = 0;
  SINGLE_NODE = 1;
  MULTI_NODE = 2;
}

enum SectionStatus {
  NONE = 0;
  BUILD = 1;
  COMPLETED = 2;
}

message SectionStatusInfo {
  SectionStatus status = 1;
  uint lastUpdateUnixTimestamp = 2;
  string description = 3;
  string userId = 4;
  SectionStatus prevStatus = 5;
}

message BuzzApprovalRequestInfo {
  string requestId = 1;
  string requesterUserId = 2;
  uint requestedAt = 3;
  string[] reviewerUserIds = 4;
  string title = 5;
  string note = 6;
  GUID[] assetsInRequest = 7;
}

message BuzzApprovalRequests {
  BuzzApprovalRequestInfo[] requests = 1;
}

enum BuzzApprovalNodeStatus {
  NONE = 0;
  IN_REVIEW = 1;
  APPROVED = 2;
  CHANGES_REQUESTED = 3;
}

message BuzzApprovalNodeStatusInfo {
  BuzzApprovalNodeStatus currentStatus = 1;
  bool wasPreviouslyApproved = 2;
  uint[] approvalRevokedAtHistory = 3;
}

message CodeEmbedInfo {
  string url = 1;
  string srcUrl = 2;
  string title = 3;
  string thumbnailImageHash = 4;
  bool isPublishedSite = 5;
}

enum VariableTimingDisplayUnit {
  MILLISECONDS = 0;
  SECONDS = 1;
}

message NodeChange {
  GUID guid = 1;
  uint guidTag = 53;
  NodePhase phase = 2;
  uint phaseTag = 54;
  ParentIndex parentIndex = 3;
  uint parentIndexTag = 55;
  NodeType type = 4;
  uint typeTag = 56;
  string name = 5;
  uint nameTag = 57;
  bool webCompatibleRendering = 627;
  bool isPublishable = 174;
  string description = 318;
  LibraryMoveInfo libraryMoveInfo = 256;
  LibraryMoveHistoryItem[] libraryMoveHistory = 281;
  string key = 319;
  AssetIdMap fileAssetIds = 383;
  uint styleID = 49;
  uint styleIDTag = 101;
  bool isFillStyle = 157;
  bool isStrokeStyle = 161;
  bool isOverrideOverTextStyle = 376;
  StyleType styleType = 163;
  string styleDescription = 191;
  string version = 171;
  string userFacingVersion = 399;
  string sortPosition = 320;
  SharedStyleMasterData ojansSuperSecretNodeField = 345;
  SharedStyleMasterData sevMoonlitLilyData = 348;
  bool isSoftDeletedStyle = 176;
  bool isNonUpdateable = 177;
  SharedStyleMasterData sharedStyleMasterData = 172;
  SharedStyleReference sharedStyleReference = 173;
  GUID inheritFillStyleID = 158;
  GUID inheritStrokeStyleID = 162;
  GUID inheritTextStyleID = 167;
  GUID inheritExportStyleID = 168;
  GUID inheritEffectStyleID = 169;
  GUID inheritGridStyleID = 170;
  GUID inheritFillStyleIDForStroke = 185;
  StyleId styleIdForFill = 332;
  StyleId styleIdForStrokeFill = 333;
  StyleId styleIdForText = 334;
  StyleId styleIdForEffect = 335;
  StyleId styleIdForGrid = 336;
  StyleAnimation[] styleAnimations = 580;
  Paint[] backgroundPaints = 193;
  GUID inheritFillStyleIDForBackground = 194;
  bool isStateGroup = 225;
  StateGroupPropertyValueOrder[] stateGroupPropertyValueOrders = 238;
  PartialPasteAnnotation partialPasteAnnotation = 581;
  SharedSymbolReference sharedSymbolReference = 122;
  bool isSymbolPublishable = 123;
  GUIDPathMapping[] sharedSymbolMappings = 124;
  string sharedSymbolVersion = 126;
  SharedComponentMasterData sharedComponentMasterData = 152;
  string symbolDescription = 144;
  GUIDPathMapping[] unflatteningMappings = 164;
  GUIDPathMapping[] forceUnflatteningMappings = 228;
  string publishFile = 214;
  string sourceLibraryKey = 395;
  GUID publishID = 215;
  string componentKey = 216;
  bool isC2 = 217;
  string publishedVersion = 218;
  string originComponentKey = 252;
  ComponentPropDef[] componentPropDefs = 266;
  ComponentPropRef[] componentPropRefs = 267;
  VariantPropSpec[] variantPropSpecs = 483;
  SymbolData symbolData = 113;
  uint symbolDataTag = 114;
  NodeChange[] derivedSymbolData = 125;
  bool nestedInstanceResizeEnabled = 394;
  GUID overriddenSymbolID = 143;
  ComponentPropAssignment[] componentPropAssignments = 268;
  bool propsAreBubbled = 305;
  InstanceOverrideStash[] overrideStash = 248;
  InstanceOverrideStashV2[] overrideStashV2 = 250;
  GUIDPath guidPath = 111;
  uint guidPathTag = 112;
  int overrideLevel = 321;
  ModuleType moduleType = 382;
  bool isSlot = 463;
  bool isSlotContent = 495;
  float fontSize = 21;
  uint fontSizeTag = 73;
  float paragraphIndent = 22;
  uint paragraphIndentTag = 74;
  float paragraphSpacing = 23;
  uint paragraphSpacingTag = 75;
  TextAlignHorizontal textAlignHorizontal = 32;
  uint textAlignHorizontalTag = 84;
  TextAlignVertical textAlignVertical = 33;
  uint textAlignVerticalTag = 85;
  TextCase textCase = 34;
  uint textCaseTag = 86;
  TextDecoration textDecoration = 35;
  uint textDecorationTag = 87;
  Number lineHeight = 40;
  uint lineHeightTag = 92;
  FontName fontName = 41;
  uint fontNameTag = 93;
  TextData textData = 42;
  uint textDataTag = 94;
  DerivedTextData derivedTextData = 359;
  bool fontVariantCommonLigatures = 127;
  bool fontVariantContextualLigatures = 128;
  bool fontVariantDiscretionaryLigatures = 129;
  bool fontVariantHistoricalLigatures = 130;
  bool fontVariantOrdinal = 131;
  bool fontVariantSlashedZero = 132;
  FontVariantNumericFigure fontVariantNumericFigure = 133;
  FontVariantNumericSpacing fontVariantNumericSpacing = 134;
  FontVariantNumericFraction fontVariantNumericFraction = 135;
  FontVariantCaps fontVariantCaps = 136;
  FontVariantPosition fontVariantPosition = 137;
  string textLanguage = 626;
  Number letterSpacing = 165;
  string fontVersion = 202;
  LeadingTrim leadingTrim = 322;
  bool hangingPunctuation = 337;
  bool hangingList = 339;
  bool fallbackGlyphs = 550;
  int maxLines = 351;
  ResponsiveTextStyleVariant[] responsiveTextStyleVariants = 417;
  SectionStatus sectionStatus = 352;
  SectionStatusInfo sectionStatusInfo = 355;
  uint textUserLayoutVersion = 203;
  uint textExplicitLayoutVersion = 396;
  OpenTypeFeature[] toggledOnOTFeatures = 205;
  OpenTypeFeature[] toggledOffOTFeatures = 206;
  Hyperlink hyperlink = 223;
  Mention mention = 340;
  FontVariation[] fontVariations = 260;
  uint textBidiVersion = 279;
  TextTruncation textTruncation = 280;
  TextWrapStyle textWrapStyle = 594;
  bool hasHadRTLText = 292;
  EmojiImageSet emojiImageSet = 391;
  string slideThumbnailHash = 392;
  bool visible = 6;
  uint visibleTag = 58;
  bool locked = 7;
  uint lockedTag = 59;
  LockMode lockMode = 434;
  float opacity = 8;
  uint opacityTag = 60;
  BlendMode blendMode = 9;
  uint blendModeTag = 61;
  Vector size = 11;
  uint sizeTag = 63;
  float width = 628;
  float height = 629;
  DerivedLayoutData derivedLayoutData = 630;
  Matrix transform = 12;
  uint transformTag = 64;
  float[] dashPattern = 13;
  uint dashPatternTag = 65;
  bool mask = 16;
  uint maskTag = 68;
  Vector rotationOrigin = 424;
  bool maskIsOutline = 18;
  uint maskIsOutlineTag = 70;
  MaskType maskType = 317;
  float backgroundOpacity = 19;
  uint backgroundOpacityTag = 71;
  float cornerRadius = 20;
  uint cornerRadiusTag = 72;
  float strokeWeight = 26;
  uint strokeWeightTag = 78;
  StrokeAlign strokeAlign = 29;
  uint strokeAlignTag = 81;
  StrokeCap strokeCap = 30;
  uint strokeCapTag = 82;
  Number strokeCapSize = 497;
  StrokeJoin strokeJoin = 31;
  uint strokeJoinTag = 83;
  Paint[] fillPaints = 38;
  uint fillPaintsTag = 90;
  Paint[] strokePaints = 39;
  uint strokePaintsTag = 91;
  GeoBundle geoBundleGeometry = 617;
  Paint[] geoBundlePaints = 618;
  GeoBundleParamBinding[] geoBundleParamBindings = 619;
  Effect[] effects = 43;
  uint effectsTag = 95;
  AudioFill[] audioFills = 603;
  AudioTrack[] audioTracks = 605;
  AudioBeatAnalysis[] audioBeatAnalyses = 613;
  Color backgroundColor = 50;
  uint backgroundColorTag = 102;
  string cmykIccProfile = 622;
  Path[] fillGeometry = 51;
  uint fillGeometryTag = 103;
  Path[] strokeGeometry = 52;
  uint strokeGeometryTag = 104;
  Path[] offsetFillMaskGeometry = 564;
  Paint[] textDecorationFillPaints = 411;
  bool textDecorationSkipInk = 412;
  Number textUnderlineOffset = 413;
  Number textDecorationThickness = 415;
  TextDecorationStyle textDecorationStyle = 416;
  TransformModifier[] transformModifiers = 455;
  Transform3d transform3d = 570;
  StrokeData strokeData = 571;
  Scene3d scene3d = 572;
  TransformOrigin transformOrigin = 587;
  float rectangleTopLeftCornerRadius = 145;
  float rectangleTopRightCornerRadius = 146;
  float rectangleBottomLeftCornerRadius = 147;
  float rectangleBottomRightCornerRadius = 148;
  bool rectangleCornerRadiiIndependent = 149;
  bool rectangleCornerToolIndependent = 150;
  bool proportionsConstrained = 151;
  OptionalVector targetAspectRatio = 423;
  bool useAbsoluteBounds = 258;
  bool borderTopHidden = 287;
  bool borderBottomHidden = 288;
  bool borderLeftHidden = 289;
  bool borderRightHidden = 290;
  bool bordersTakeSpace = 294;
  float borderTopWeight = 295;
  float borderBottomWeight = 296;
  float borderLeftWeight = 297;
  float borderRightWeight = 298;
  bool borderStrokeWeightsIndependent = 299;
  ConstraintType horizontalConstraint = 28;
  uint horizontalConstraintTag = 80;
  StackMode stackMode = 105;
  uint stackModeTag = 106;
  float stackSpacing = 107;
  uint stackSpacingTag = 108;
  float stackPadding = 109;
  uint stackPaddingTag = 110;
  StackCounterAlign stackCounterAlign = 120;
  StackJustify stackJustify = 121;
  StackAlign stackAlign = 208;
  float stackHorizontalPadding = 209;
  float stackVerticalPadding = 210;
  StackSize stackWidth = 211;
  StackSize stackHeight = 212;
  StackSize stackPrimarySizing = 229;
  StackJustify stackPrimaryAlignItems = 230;
  StackAlign stackCounterAlignItems = 231;
  float stackChildPrimaryGrow = 232;
  float stackPaddingRight = 233;
  float stackPaddingBottom = 234;
  StackCounterAlign stackChildAlignSelf = 236;
  StackPositioning stackPositioning = 269;
  bool stackReverseZIndex = 271;
  StackWrap stackWrap = 323;
  float stackCounterSpacing = 324;
  OptionalVector minSize = 325;
  OptionalVector maxSize = 326;
  StackCounterAlignContent stackCounterAlignContent = 343;
  int[] sortedMovingChildIndices = 406;
  uint stackLayoutVersion = 574;
  float stackChildMarginTop = 606;
  float stackChildMarginRight = 607;
  float stackChildMarginBottom = 608;
  float stackChildMarginLeft = 609;
  GUIDPositionMap gridRows = 435;
  GUIDPositionMap gridColumns = 436;
  float gridRowGap = 437;
  float gridColumnGap = 438;
  GUID gridRowAnchor = 439;
  GUID gridColumnAnchor = 440;
  uint gridRowSpan = 441;
  uint gridColumnSpan = 442;
  GUIDGridTrackSizeMap gridColumnsSizing = 474;
  GUIDGridTrackSizeMap gridRowsSizing = 475;
  GridChildAlign gridChildVerticalAlign = 476;
  GridChildAlign gridChildHorizontalAlign = 477;
  GridAutoTracks gridAutoTracks = 555;
  bool gridReflowEnabled = 556;
  bool isSnakeGameBoard = 344;
  GUID transitionNodeID = 139;
  GUID prototypeStartNodeID = 140;
  Color prototypeBackgroundColor = 141;
  TransitionInfo transitionInfo = 153;
  TransitionType transitionType = 154;
  float transitionDuration = 155;
  EasingType easingType = 156;
  bool transitionPreserveScroll = 181;
  ConnectionType connectionType = 182;
  string connectionURL = 183;
  PrototypeDevice prototypeDevice = 184;
  InteractionType interactionType = 187;
  float transitionTimeout = 188;
  bool interactionMaintained = 189;
  float interactionDuration = 190;
  bool destinationIsOverlay = 192;
  bool transitionShouldSmartAnimate = 207;
  PrototypeInteraction[] prototypeInteractions = 226;
  PrototypeInteraction[] objectAnimations = 426;
  PrototypeStartingPoint prototypeStartingPoint = 249;
  PluginData[] pluginData = 204;
  PluginRelaunchData[] pluginRelaunchData = 219;
  ConnectorEndpoint connectorStart = 242;
  ConnectorEndpoint connectorEnd = 243;
  ConnectorLineStyle connectorLineStyle = 244;
  StrokeCap connectorStartCap = 245;
  StrokeCap connectorEndCap = 246;
  ConnectorControlPoint[] connectorControlPoints = 253;
  ConnectorControlPoint[] connectorBezierControlPoints = 479;
  ConnectorTextMidpoint connectorTextMidpoint = 255;
  ConnectorType connectorType = 373;
  int connectorVersion = 533;
  Annotation[] annotations = 369;
  AnnotationMeasurement[] measurements = 384;
  AnnotationCategories annotationCategories = 453;
  ShapeWithTextType shapeWithTextType = 241;
  float shapeUserHeight = 247;
  bool isStrokePaintDerived = 530;
  DerivedImmutableFrameData derivedImmutableFrameData = 254;
  MultiplayerFieldVersion derivedImmutableFrameDataVersion = 338;
  NodeGenerationData nodeGenerationData = 240;
  JsxData jsxData = 491;
  DerivedJsxData derivedJsxData = 492;
  string stableKey = 493;
  CodeBlockLanguage codeBlockLanguage = 259;
  CodeBlockTheme codeBlockTheme = 433;
  LinkPreviewData linkPreviewData = 278;
  bool shapeTruncates = 282;
  bool sectionContentsHidden = 283;
  VideoPlayback videoPlayback = 300;
  StampData stampData = 301;
  SectionPresetInfo sectionPresetInfo = 370;
  PlatformShapeDefinition platformShapeDefinition = 409;
  MultiplayerMap widgetSyncedState = 273;
  uint widgetSyncCursor = 274;
  WidgetDerivedSubtreeCursor widgetDerivedSubtreeCursor = 275;
  WidgetPointer widgetCachedAncestor = 276;
  WidgetInputBehavior widgetInputBehavior = 285;
  string widgetTooltip = 286;
  WidgetHoverStyle widgetHoverStyle = 291;
  bool isWidgetStickable = 293;
  bool shouldHideCursorsOnWidgetHover = 360;
  WidgetMetadata widgetMetadata = 262;
  WidgetEvent[] widgetEvents = 263;
  WidgetPropertyMenuItem[] widgetPropertyMenuItems = 265;
  WidgetInputTextNodeType widgetInputTextNodeType = 401;
  MultiplayerMap jsxProps = 489;
  TableRowColumnPositionMap tableRowPositions = 308;
  TableRowColumnPositionMap tableColumnPositions = 309;
  TableRowColumnSizeMap tableRowHeights = 310;
  TableRowColumnSizeMap tableColumnWidths = 311;
  TableMergedCellMap tableMergedCells = 538;
  MultiplayerMap interactiveSlideConfigData = 371;
  MultiplayerMap interactiveSlideParticipantData = 372;
  FlappType flappType = 402;
  bool isEmbeddedPrototype = 486;
  string slideSpeakerNotes = 389;
  bool isSkippedSlide = 410;
  MultiplayerMap presentationOutlines = 573;
  ThemeID themeID = 379;
  SlideThemeData slideThemeData = 381;
  SlideThemeMap slideThemeMap = 390;
  string slideTemplateFileKey = 393;
  SlideNumber slideNumber = 443;
  string slideNumberSeparator = 456;
  GUID diagramParentId = 363;
  GUID layoutRoot = 362;
  string layoutPosition = 364;
  DiagramLayoutRuleType diagramLayoutRuleType = 366;
  DiagramParentIndex diagramParentIndex = 367;
  DiagramLayoutPaused diagramLayoutPaused = 368;
  bool isPageDivider = 380;
  InternalEnumForTest internalEnumForTest = 251;
  InternalDataForTest internalDataForTest = 257;
  bool autoRename = 14;
  uint autoRenameTag = 66;
  bool backgroundEnabled = 15;
  uint backgroundEnabledTag = 67;
  bool exportContentsOnly = 17;
  uint exportContentsOnlyTag = 69;
  float miterLimit = 25;
  uint miterLimitTag = 77;
  float textTracking = 27;
  uint textTrackingTag = 79;
  ConstraintType verticalConstraint = 37;
  uint verticalConstraintTag = 89;
  ExportSettings[] exportSettings = 45;
  uint exportSettingsTag = 97;
  TextAutoResize textAutoResize = 46;
  uint textAutoResizeTag = 98;
  LayoutGrid[] layoutGrids = 47;
  uint layoutGridsTag = 99;
  bool frameMaskDisabled = 115;
  uint frameMaskDisabledTag = 116;
  bool resizeToFit = 117;
  uint resizeToFitTag = 118;
  FrameUnits frameUnits = 620;
  bool forPrint = 625;
  BooleanOperation booleanOperation = 36;
  uint booleanOperationTag = 88;
  VectorMirror handleMirroring = 44;
  uint handleMirroringTag = 96;
  uint count = 10;
  uint countTag = 62;
  float starInnerScale = 24;
  uint starInnerScaleTag = 76;
  ArcData arcData = 195;
  VectorData vectorData = 48;
  uint vectorDataTag = 100;
  uint vectorOperationVersion = 425;
  TextPathStart textPathStart = 432;
  bool exportBackgroundDisabled = 119;
  Guide[] guides = 138;
  bool internalOnly = 142;
  ScrollDirection scrollDirection = 159;
  float cornerSmoothing = 160;
  Vector scrollOffset = 166;
  bool exportTextAsSVGText = 175;
  ScrollContractedState scrollContractedState = 178;
  Vector contractedSize = 179;
  string fixedChildrenDivider = 180;
  ScrollBehavior scrollBehavior = 186;
  int derivedSymbolDataLayoutVersion = 196;
  NavigationType navigationType = 197;
  OverlayPositionType overlayPositionType = 198;
  Vector overlayRelativePosition = 199;
  OverlayBackgroundInteraction overlayBackgroundInteraction = 200;
  OverlayBackgroundAppearance overlayBackgroundAppearance = 201;
  GUID overrideKey = 213;
  bool containerSupportsFillStrokeAndCorners = 220;
  StackSize stackCounterSizing = 221;
  bool containersSupportFillStrokeAndCorners = 222;
  KeyTrigger keyTrigger = 224;
  string voiceEventPhrase = 227;
  GUID[] ancestorPathBeforeDeletion = 235;
  SymbolLink[] symbolLinks = 237;
  TextListData textListData = 239;
  bool detachOpticalSizeFromFontSize = 261;
  float listSpacing = 264;
  EmbedData embedData = 270;
  RichMediaData richMediaData = 272;
  MultiplayerMap renderedSyncedState = 277;
  bool simplifyInstancePanels = 284;
  HTMLTag accessibleHTMLTag = 302;
  ARIARole ariaRole = 303;
  ARIAAttributesMap ariaAttributes = 357;
  string accessibleLabel = 304;
  bool isDecorativeImage = 490;
  VariableData variableData = 306;
  VariableDataMap variableConsumptionMap = 307;
  VariableModeBySetMap variableModeBySetMap = 316;
  VariableSetMode[] variableSetModes = 312;
  VariableSetID variableSetID = 313;
  VariableResolvedDataType variableResolvedType = 314;
  VariableDataValues variableDataValues = 315;
  string variableTokenName = 350;
  VariableTimingDisplayUnit timingDisplayUnit = 566;
  VariableScope[] variableScopes = 353;
  VariableDataMap parameterConsumptionMap = 445;
  CodeSyntaxMap codeSyntax = 358;
  PasteSource pasteSource = 388;
  EditorType pageType = 397;
  GUID strokeBrushGuid = 446;
  uint64 strokeSeed = 482;
  VariableWidthPoint[] variableWidthPoints = 447;
  DynamicStrokeSettings dynamicStrokeSettings = 448;
  ScatterStrokeSettings scatterStrokeSettings = 449;
  StretchStrokeSettings stretchStrokeSettings = 450;
  Matrix[] scatterBrushTransforms = 488;
  BrushType brushType = 452;
  OptionalVector pathTrim = 542;
  float strokeOffset = 554;
  VariableSetID backingVariableSetId = 377;
  VariableID overriddenVariableId = 464;
  VariableIdOrVariableOverrideId backingVariableId = 378;
  bool isCollectionExtendable = 385;
  string rootVariableKey = 386;
  InheritedVariablesData inheritedVariableIds = 517;
  HandoffStatusMap handoffStatusMap = 361;
  AgendaPositionMap agendaPositionMap = 327;
  AgendaMetadataMap agendaMetadataMap = 328;
  MigrationStatus migrationStatus = 329;
  bool isSoftDeleted = 330;
  EditInfo editInfo = 331;
  ColorProfile colorProfile = 341;
  SymbolId detachedSymbolId = 342;
  ChildReadingDirection childReadingDirection = 346;
  string readingIndex = 347;
  DocumentColorProfile documentColorProfile = 349;
  DeveloperRelatedLink[] developerRelatedLinks = 354;
  string slideActiveThemeLibKey = 356;
  EditScopeInfo editScopeInfo = 365;
  SemanticWeight semanticWeight = 374;
  SemanticItalic semanticItalic = 375;
  bool areSlidesManuallyIndented = 403;
  bool isAuthoredAnimationPlaybackEnabled = 621;
  bool isResponsiveSet = 387;
  DerivedBreakpointData derivedBreakpointData = 500;
  GUID defaultResponsiveSetId = 398;
  bool isPrimaryBreakpoint = 458;
  GUID primaryResponsiveNodeId = 457;
  GUID multiEditGlueId = 462;
  float breakpointMinWidth = 501;
  bool isBreakpointInFocus = 522;
  ResponsiveSetSettings responsiveSetSettings = 400;
  NodeBehaviors behaviors = 404;
  string sourceCode = 414;
  CollaborativeTextOpID[] sourceCodeCollaborativeTextVersion = 534;
  CollaborativePlainText collaborativeSourceCode = 444;
  CodeLibraryId belongsToCodeLibraryId = 427;
  ImportedCodeFiles importedCodeFiles = 467;
  CanvasNodeId codeFileCanvasNodeId = 468;
  bool isEntrypointCodeFile = 498;
  string componentOrStateGroupKey = 502;
  uint componentOrStateGroupVersion = 503;
  string sourceCodeLibraryKey = 504;
  string[] sourceCodeLibraryKeys = 515;
  UsedMakeLibrary[] usedMakeLibraries = 524;
  CodeSource[] attachedCodeSources = 615;
  string makeLibraryComponentId = 518;
  bool shouldHidePreviewForMakeKitCreation = 520;
  bool isMakeKit = 551;
  PrototypeDevice codePreviewSettings = 531;
  CodePreviewState codePreviewState = 612;
  CodeExample[] codeExamples = 525;
  CodeFileId exportedFromCodeFileId = 428;
  string codeExportName = 430;
  string codeExportPath = 631;
  string codeComponentDescription = 547;
  CodeComponentId backingCodeComponentId = 429;
  bool isMainCodeComponent = 487;
  CodeSnapshotState codeSnapshotState = 431;
  NodeChatMessage[] chatMessages = 451;
  NodeChatCompressionState chatCompressionState = 485;
  AIChatThread aiChatThread = 496;
  string codeChatMessagesKey = 484;
  CodeSnapshot codeSnapshot = 459;
  CodeSnapshotLayers codeSnapshotLayers = 589;
  string nativeCodeSlotId = 614;
  uint codeSnapshotInvalidatedAt = 480;
  bool isCodeBehavior = 465;
  bool autoForkCode = 469;
  bool hasBeenManuallyRenamed = 470;
  bool codeCreatedFromDesign = 471;
  CanvasNodeId codeCreatedFromDesignNodeId = 481;
  ImageImportMap imageImports = 473;
  CodeObjectType codeObjectType = 516;
  string codeFilePath = 472;
  CodeBehaviorData codeBehaviorData = 478;
  uint codeLibraryFormat = 519;
  bool isCodePreviewPlayingOnCanvas = 527;
  CodeEmbedInfo codeEmbedInfo = 532;
  bool isEmbedCodeLayer = 546;
  CodeSourceInfo codeSourceInfo = 558;
  string mimeType = 536;
  byte[] blobRef = 537;
  CMSSelector cmsSelector = 419;
  CMSConsumptionMap cmsConsumptionMap = 420;
  CMSRichTextStyleMap cmsRichTextStyleMap = 460;
  SymbolId repeaterSymbolId = 539;
  RepeaterCmsOverrideData repeaterCmsOverrideData = 540;
  RepeaterSymbolOverrideData repeaterSymbolOverrideData = 549;
  RepeaterOverrideData repeaterOverrideData = 541;
  uint[] aiEditedNodeChangeFieldNumbers = 405;
  string aiEditScopeLabel = 408;
  FirstDraftData firstDraftData = 407;
  FirstDraftKitElementData firstDraftKitElementData = 418;
  CooperRevertData cooperRevertData = 421;
  CooperTemplateData cooperTemplateData = 461;
  BuzzApprovalRequests buzzApprovalRequests = 528;
  BuzzApprovalNodeStatusInfo buzzApprovalNodeStatusInfo = 529;
  HubFileAttribution hubFileAttribution = 422;
  ManagedStringData managedStringData = 454;
  ThumbnailInfo thumbnailInfo = 466;
  AiCanvasPrompt aiCanvasPrompt = 494;
  CanvasNodeId backingNodeId = 499;
  string pageStatus = 548;
  TRSSTransform2D motionTransform = 523;
  bool linkMotionScaleAspectRatio = 597;
  TextElementDelayBehaviour textElementDelayBehaviour = 610;
  int64 timelinePosition = 506;
  KeyframeValueData keyframeValue = 507;
  VariableData keyframeValueRef = 586;
  InterpolationType interpolationType = 505;
  BezierHandles bezierHandles = 508;
  EasingData easingData = 535;
  BezierHandles motionPathBezierHandles = 598;
  InterpolationColorSpace interpolationColorSpace = 599;
  InterpolationHueMethod interpolationHueMethod = 600;
  KeyframeOperation keyframeOperation = 509;
  TimelinePositionType timelinePositionType = 510;
  TrackLoopMode trackLoopMode = 591;
  bool isClip = 545;
  GUID clipId = 511;
  uint64 timelineDuration = 512;
  FrameRate timelineKeyframeSnappingFps = 601;
  bool quantizeTimelinePlayback = 602;
  int64 timelineOffset = 513;
  bool timelineDisabled = 543;
  PlaybackStyle playbackStyle = 514;
  TimelineDefinitionsMap timelineDefinitions = 552;
  TimelineAssignmentsMap timelineAssignments = 553;
  AnimationPresets animationPresets = 521;
  StyleIdForAnimation[] styleIdsForAnimation = 582;
  AnimationPresetId backingAnimationPresetId = 583;
  Tools tools = 568;
  CustomEffects customEffects = 569;
  TransitionOverrideData transitionOverrides = 526;
  bool useLegacySmartAnimate = 544;
  SourceControlConfig sourceControlConfig = 557;
  MakeContentState makeContentState = 595;
  SpecBlockType specBlockType = 559;
  CollaborativePlainText specBlockContent = 560;
  string specCodeBlockLanguage = 561;
  string specBlockTableAlignment = 562;
  int specBlockTableCellRowSpan = 623;
  int specBlockTableCellColumnSpan = 624;
  int specBlockIndentLevel = 563;
  string specImageHash = 575;
  int specWidth = 576;
  int specHeight = 577;
  TableRowColumnSizeMap specBlockTableRowHeights = 578;
  TableRowColumnSizeMap specBlockTableColumnWidths = 579;
  string specEmbedUrl = 590;
  bool specCanvasScrollEnabled = 604;
  PreviewRasterSnapshot previewRasterSnapshot = 611;
  bool placeholder = 565;
  string placeholderClientLifecycleId = 584;
  int placeholderInvalidateAt = 585;
  BehaviorAttachment[] behaviorAttachments = 616;
  bool disableJitDst = 567;
  CustomToolArtifactRef customToolArtifactRef = 588;
  WeaveConnection weaveConnection = 592;
  WeaveLayerConnection[] weaveLayerConnections = 593;
  string weaveLayerId = 596;
}

enum GitRepoRefProvider {
  UGIT = 0;
  GITHUB = 1;
  OTHER = 2;
}

message GitRepoRef {
  GitRepoRefProvider provider = 1;
  string gitRepo = 2;
  string gitRef = 3;
  string gitBaseRef = 4;
}

message SourceControlConfig {
  GitRepoRef origin = 1;
  GitRepoRef upstream = 2;
}

enum MakeContentState {
  UNKNOWN = 0;
  EMPTY = 1;
  POPULATED = 2;
  SEEDED = 3;
}

message CodePreviewState {
  string route = 1;
}

message CodeSnapshot {
  CodeSnapshotState state = 6;
  uint invalidatedAt = 7;
  CachedPreviewStatus cachedPreviewStatus = 8;
  string commitSha = 9;
  string capturedRoute = 10;
  Paint[] paints = 1;
  Vector offset = 2;
  Vector layoutSize = 3;
  Vector canvasSize = 5;
  uint devicePixelRatio = 4;
}

message PreviewRasterSnapshot {
  Paint paint = 1;
  Vector size = 2;
  string contentKey = 3;
}

message CodeOutputLayer {
  NodeChange node = 1;
  GUID sourceNodeId = 2;
}

message CodeSnapshotLayers {
  CodeSnapshotState state = 1;
  uint invalidatedAt = 2;
  CachedPreviewStatus cachedPreviewStatus = 4;
  string commitSha = 5;
  CodeOutputLayer[] layers = 3;
}

message CodeBehaviorData {
  string name = 1;
  string icon = 2;
  string[] nodeTypes = 3;
  string category = 4;
  uint apiVersion = 5;
}

message CodeExample {
  string exampleName = 1;
  string codeExportName = 2;
}

message UsedMakeLibrary {
  string makeLibraryId = 1;
}

message CodeSource {
  string id = 1;
  string type = 2;
}

message CookieBannerText {
  string bannerHeader = 1;
  string bannerDisclaimerExplicit = 2;
  string bannerDisclaimerImplicit = 3;
  string policyLabel = 4;
  string acceptText = 5;
  string acknowledgeText = 6;
  string manageText = 7;
  string rejectText = 8;
  string necessaryText = 9;
  string necessaryDescription = 10;
  string analyticsText = 11;
  string analyticsDescription = 12;
  string preferencesText = 13;
  string preferencesDescription = 14;
  string marketingText = 15;
  string marketingDescription = 16;
  string saveLabel = 17;
  string triggerLabel = 18;
}

message CookieBannerSettings {
  bool enabled = 1;
  CookieBannerComponentType componentType = 2;
  CookieXAlignment xAlignment = 3;
  CookieYAlignment yAlignment = 4;
  CookieXAlignment triggerXAlignment = 5;
  CookieYAlignment triggerYAlignment = 6;
  TriggerComponentType triggerComponentType = 7;
  string policyUrl = 8;
  CookieBannerText text = 9;
  GUID policyLink = 10;
  string locale = 11;
}

enum CookieBannerComponentType {
  BANNER = 0;
  MODAL = 1;
}

enum TriggerComponentType {
  BANNER = 0;
  TAG = 1;
}

enum CookieXAlignment {
  LEFT = 0;
  CENTER = 1;
  RIGHT = 2;
}

enum CookieYAlignment {
  TOP = 0;
  CENTER = 1;
  BOTTOM = 2;
}

message ResponsiveSetSettings {
  string title = 1;
  string description = 2;
  ResponsiveScalingMode scalingMode = 3;
  float scalingMinFontSize = 4;
  float scalingMaxFontSize = 5;
  float scalingMinLayoutWidth = 6;
  float scalingMaxLayoutWidth = 7;
  string lang = 8;
  string faviconHash = 9;
  string socialImageHash = 10;
  string googleAnalyticsID = 11;
  bool blockSearchIndexing = 12;
  string customCodeHeadStart = 13;
  string customCodeHeadEnd = 14;
  string customCodeBodyStart = 15;
  string customCodeBodyEnd = 16;
  GUID faviconID = 17;
  GUID socialImageID = 18;
  bool addBypassLinks = 19;
  bool ignoreReducedMotion = 20;
  CookieBannerSettings cookieBanner = 21;
}

enum ResponsiveScalingMode {
  REFLOW = 0;
  SCALE = 1;
}

message CMSSelector {
  string cmsCollectionId = 1;
  CMSFilterCritera filterCriteria = 2;
  CMSSelectorSort[] sorts = 3;
  uint limit = 4;
}

message CMSFilterCritera {
  CMSFilterCriteriaMatchType matchType = 1;
  CMSSelectorFilter[] filters = 2;
}

enum CMSFilterCriteriaMatchType {
  MATCH_ALL = 0;
  MATCH_ANY = 1;
}

message CMSSelectorFilter {
  string cmsFieldId = 1;
  CMSSelectorFilterOperator op = 2;
  string comparisonValue = 3;
}

enum CMSSelectorFilterOperator {
  EQUALS = 0;
}

message CMSSelectorSort {
  string cmsFieldId = 1;
  CMSFieldOrderBy orderBy = 2;
}

enum CMSFieldOrderBy {
  ASCENDING = 0;
  DESCENDING = 1;
}

message CMSConsumptionMap {
  CMSConsumptionMapEntry[] entries = 1;
}

message CMSConsumptionMapEntry {
  CMSConsumptionField consumptionField = 1;
  string cmsFieldId = 2;
}

enum CMSConsumptionField {
  MISSING = 0;
  TEXT_DATA = 1;
}

message CMSRichTextStyleMap {
  CMSRichTextStyleEntry[] entries = 1;
}

message CMSRichTextStyleEntry {
  CMSRichTextStyleClass styleClass = 1;
  CMSRichTextDescriptor textDescriptor = 2;
}

enum CMSRichTextStyleClass {
  HEADING1 = 0;
  HEADING2 = 1;
  HEADING3 = 2;
  HEADING4 = 3;
  HEADING5 = 4;
  HEADING6 = 5;
  PARAGRAPH = 6;
  LINK = 7;
  BLOCKQUOTE = 8;
}

message CMSRichTextDescriptor {
  StyleId textStyleId = 1;
  FontName[] fontNameVariants = 2;
}

message RepeaterCmsOverrideData {
  NodeChange[] overrides = 1;
}

message RepeaterOverrideData {
  NodeChange[] parentIndexOverrides = 1;
}

message RepeaterSymbolOverrideData {
  RepeaterPositionOverrides[] overridesByPosition = 1;
}

message RepeaterPositionOverrides {
  ParentIndex position = 1;
  NodeChange[] overrides = 2;
}

message InheritedVariablesData {
  InheritedVariableEntry[] variableIds = 1;
}

message InheritedVariableEntry {
  VariableID variableId = 1;
}

message HubFileAttribution {
  string hubFileId = 1;
  string hubFileName = 2;
}

message ManagedStringData {
  string key = 1;
  string context = 2;
  string locale = 3;
  ManagedStringNode content = 4;
  ManagedStringContentSchema contentSchema = 5;
}

enum ManagedStringContentSchema {
  V0 = 0;
}

enum ManagedStringNodeType {
  TEXT = 0;
  CONCATENATE = 1;
  PLURAL = 2;
  PLACEHOLDER = 3;
}

message ManagedStringNode {
  ManagedStringNodeType type = 1;
  ManagedStringTextNodeData textNodeData = 2;
  ManagedStringConcatenateAstNodeData concatenateNodeData = 3;
  ManagedStringPluralAstNodeData pluralNodeData = 4;
  ManagedStringPlaceholderAstNodeData placeholderNodeData = 5;
}

message ManagedStringTextNodeData {
  string value = 1;
}

message ManagedStringConcatenateAstNodeData {
  ManagedStringNode[] values = 1;
}

enum ManagedStringPluralType {
  ZERO = 0;
  ONE = 1;
  TWO = 2;
  FEW = 3;
  MANY = 4;
  OTHER = 5;
}

message ManagedStringPluralAstNodeData {
  string identifier = 1;
  ManagedStringPluralTypeMapEntry[] conditions = 2;
}

message ManagedStringPluralTypeMapEntry {
  ManagedStringPluralType key = 1;
  ManagedStringNode value = 2;
}

enum ManagedStringFormatType {
  TEXT = 0;
  DATE = 1;
  TIME = 2;
  NUMBER = 3;
}

message ManagedStringPlaceholderAstNodeData {
  string identifier = 1;
  ManagedStringFormatType formatType = 2;
  string formatPattern = 3;
}

message CooperRevertData {
  NodeChange originalValues = 1;
}

message VideoPlayback {
  bool autoplay = 1;
  bool mediaLoop = 2;
  bool muted = 3;
  bool showControls = 4;
  uint startTimeMs = 5;
  uint endTimeMs = 6;
  float playbackRate = 7;
}

message VideoFillPlayback {
  uint startTimeMs = 1;
  uint endTimeMs = 2;
  int64 timelineOffsetUs = 3;
  int64 playbackDurationUs = 4;
  int64 loopPhaseOffsetUs = 5;
  float volume = 6;
  bool mute = 7;
  VariableData volumeVar = 8;
  uint sourceVideoDurationMs = 9;
}

message TimingInfo {
  int64 timelineOffsetUs = 1;
  int64 playbackDurationUs = 2;
  int64 startTimeUs = 3;
}

enum MediaAction {
  PLAY = 0;
  PAUSE = 1;
  TOGGLE_PLAY_PAUSE = 2;
  MUTE = 3;
  UNMUTE = 4;
  TOGGLE_MUTE_UNMUTE = 5;
  SKIP_FORWARD = 6;
  SKIP_BACKWARD = 7;
  SKIP_TO = 8;
  SET_PLAYBACK_RATE = 9;
}

enum AnimationTimelineAction {
  PLAY = 0;
  PAUSE = 1;
  TOGGLE_PLAY_PAUSE = 2;
  SET_PLAYHEAD = 3;
}

message WidgetHoverStyle {
  Paint[] fillPaints = 1;
  Paint[] strokePaints = 2;
  float opacity = 3;
  bool areFillPaintsSet = 4;
  bool areStrokePaintsSet = 5;
  bool isOpacitySet = 6;
}

message WidgetDerivedSubtreeCursor {
  uint sessionID = 1;
  uint counter = 2;
}

message MultiplayerMap {
  MultiplayerMapEntry[] entries = 1;
}

message MultiplayerMapEntry {
  string key = 1;
  string value = 2;
}

message VariableDataMap {
  VariableDataMapEntry[] entries = 1;
}

message VariableDataMapEntry {
  uint nodeField = 1;
  VariableData variableData = 2;
  VariableField variableField = 3;
}

enum VariableField {
  MISSING = 0;
  CORNER_RADIUS = 1;
  PARAGRAPH_SPACING = 2;
  PARAGRAPH_INDENT = 3;
  STROKE_WEIGHT = 4;
  STACK_SPACING = 5;
  STACK_PADDING_LEFT = 6;
  STACK_PADDING_TOP = 7;
  STACK_PADDING_RIGHT = 8;
  STACK_PADDING_BOTTOM = 9;
  VISIBLE = 10;
  TEXT_DATA = 11;
  WIDTH = 12;
  HEIGHT = 13;
  RECTANGLE_TOP_LEFT_CORNER_RADIUS = 14;
  RECTANGLE_TOP_RIGHT_CORNER_RADIUS = 15;
  RECTANGLE_BOTTOM_LEFT_CORNER_RADIUS = 16;
  RECTANGLE_BOTTOM_RIGHT_CORNER_RADIUS = 17;
  BORDER_TOP_WEIGHT = 18;
  BORDER_BOTTOM_WEIGHT = 19;
  BORDER_LEFT_WEIGHT = 20;
  BORDER_RIGHT_WEIGHT = 21;
  VARIANT_PROPERTIES = 22;
  STACK_COUNTER_SPACING = 23;
  MIN_WIDTH = 24;
  MAX_WIDTH = 25;
  MIN_HEIGHT = 26;
  MAX_HEIGHT = 27;
  FONT_FAMILY = 28;
  FONT_STYLE = 29;
  FONT_VARIATIONS = 30;
  OPACITY = 31;
  FONT_SIZE = 32;
  LETTER_SPACING = 34;
  LINE_HEIGHT = 36;
  OVERRIDDEN_SYMBOL_ID = 37;
  HYPERLINK = 38;
  CMS_SERIALIZED_RICH_TEXT_DATA = 39;
  SLOT_CONTENT_ID = 40;
  GRID_ROW_GAP = 41;
  GRID_COLUMN_GAP = 42;
  X_POSITION = 43;
  Y_POSITION = 44;
  ROTATION = 45;
  MOTION_TRANSLATION_X = 46;
  MOTION_TRANSLATION_Y = 47;
  MOTION_ROTATION = 48;
  MOTION_SCALE_X = 49;
  MOTION_SCALE_Y = 50;
  MOTION_SHEAR = 51;
  SCROLL_OFFSET_X = 52;
  SCROLL_OFFSET_Y = 53;
  PATH_TRIM_START = 54;
  PATH_TRIM_END = 55;
  DISSOLVE_PROGRESS = 56;
  EASING_DATA = 57;
  MEDIA_CURRENT_TIME = 58;
  TRANSFORM_3D_PERSPECTIVE = 59;
  TRANSFORM_3D_TRANSLATION_Z = 60;
  TRANSFORM_3D_ROTATION_X = 61;
  TRANSFORM_3D_ROTATION_Y = 62;
  TRANSFORM_3D_ROTATION_Z = 63;
  POLYGON_COUNT = 64;
  ARC_DATA_STARTING_ANGLE = 65;
  ARC_DATA_ENDING_ANGLE = 66;
  ARC_DATA_INNER_RADIUS = 67;
  KEYFRAME_VALUE = 68;
  MOTION_TRANSLATION_XY = 69;
  MOTION_SCALE_XY = 70;
  SCENE_3D_PERSPECTIVE = 71;
  STAR_INNER_SCALE = 72;
  MOTION_TRANSFORM_ORIGIN_XY = 73;
  MOTION_TRANSFORM_ORIGIN_X = 74;
  MOTION_TRANSFORM_ORIGIN_Y = 75;
  TEXT_ELEMENT_DELAY = 76;
  TRANSFORM_3D_ROTATION_XYZ = 77;
  STACK_CHILD_MARGIN_TOP = 78;
  STACK_CHILD_MARGIN_RIGHT = 79;
  STACK_CHILD_MARGIN_BOTTOM = 80;
  STACK_CHILD_MARGIN_LEFT = 81;
  TIMELINE_DURATION = 82;
}

message VariableModeBySetMap {
  VariableModeBySetMapEntry[] entries = 1;
}

message VariableModeBySetMapEntry {
  VariableSetID variableSetID = 1;
  GUID variableModeID = 2;
  VariableSetID variableSetExtensionID = 3;
}

message CodeSyntaxMap {
  CodeSyntaxMapEntry[] entries = 1;
}

message CodeSyntaxMapEntry {
  CodeSyntaxPlatform platform = 1;
  string value = 2;
}

message TableMergedCellMap {
  TableMergedCellMapEntry[] entries = 1;
}

message TableMergedCellMapEntry {
  GUID rowId = 1;
  GUID colId = 2;
  int rowSpan = 3;
  int colSpan = 4;
}

message TableRowColumnPositionMap {
  TableRowColumnPositionMapEntry[] entries = 1;
}

message TableRowColumnPositionMapEntry {
  GUID id = 1;
  string position = 2;
}

message GUIDPositionMap {
  GUIDPositionMapEntry[] entries = 1;
}

message GUIDPositionMapEntry {
  GUID id = 1;
  string position = 2;
}

message GUIDGridTrackSizeMap {
  GUIDGridTrackSizeMapEntry[] entries = 1;
}

message GUIDGridTrackSizeMapEntry {
  GUID id = 1;
  GridTrackSize trackSize = 2;
}

message ObjectAnimationList {
  ObjectAnimationListItem[] entries = 1;
}

message ObjectAnimationListItem {
  GUID targetNodeId = 1;
  PrototypeAction animation = 2;
}

message GridTrackSize {
  GridTrackSizingFunction minSizing = 1;
  GridTrackSizingFunction maxSizing = 2;
}

message GridTrackSizingFunction {
  GridTrackSizingType type = 1;
  float value = 2;
}

enum GridTrackSizingType {
  FLEX = 0;
  FIXED = 1;
  HUG = 2;
}

message TableRowColumnSizeMap {
  TableRowColumnSizeMapEntry[] entries = 1;
}

message TableRowColumnSizeMapEntry {
  GUID id = 1;
  float size = 2;
}

message AgendaPositionMap {
  AgendaPositionMapEntry[] entries = 1;
}

message AgendaPositionMapEntry {
  GUID id = 1;
  string position = 2;
}

enum AgendaItemType {
  NODE = 0;
  BLOCK = 1;
}

message AgendaMetadataMap {
  AgendaMetadataMapEntry[] entries = 1;
}

message AgendaMetadataMapEntry {
  GUID id = 1;
  AgendaMetadata data = 2;
}

message AgendaMetadata {
  string name = 1;
  AgendaItemType type = 2;
  GUID targetNodeID = 3;
  AgendaTimerInfo timerInfo = 4;
  AgendaVoteInfo voteInfo = 5;
  AgendaMusicInfo musicInfo = 6;
}

message AgendaTimerInfo {
  uint timerLength = 1;
}

message AgendaVoteInfo {
  uint voteCount = 1;
}

message AgendaMusicInfo {
  string songID = 1;
  uint startTimeMs = 2;
}

enum DiagramLayoutRuleType {
  NONE = 0;
  TREE = 1;
}

struct DiagramParentIndex {
  GUID guid;
  string position;
}

enum DiagramLayoutPaused {
  NO = 0;
  YES = 1;
}

message ComponentPropRef {
  uint nodeField = 1;
  GUID defID = 2;
  string zombieFallbackName = 3;
  ComponentPropNodeField componentPropNodeField = 4;
  bool isDeleted = 5;
}

enum ComponentPropNodeField {
  VISIBLE = 0;
  TEXT_DATA = 1;
  OVERRIDDEN_SYMBOL_ID = 2;
  INHERIT_FILL_STYLE_ID = 3;
  SLOT_CONTENT_ID = 4;
}

message ComponentPropAssignment {
  GUID defID = 1;
  ComponentPropValue value = 2;
  VariableData varValue = 3;
  DerivedTextData legacyDerivedTextData = 4;
}

message ComponentPropDef {
  GUID id = 1;
  string name = 2;
  ComponentPropValue initialValue = 3;
  string sortPosition = 4;
  GUID parentPropDefId = 5;
  ComponentPropType type = 6;
  bool isDeleted = 7;
  ComponentPropPreferredValues preferredValues = 8;
  VariableData varValue = 9;
  ParameterConfig parameterConfig = 10;
  string description = 11;
  SlotPropConfig slotPropConfig = 12;
  ColorArrayConfig colorArrayConfig = 13;
  ComponentPropVisibilityClause[] visibleWhen = 14;
}

message ComponentPropValue {
  bool boolValue = 1;
  TextData textValue = 2;
  GUID guidValue = 3;
  float floatValue = 4;
  EasingData easingData = 5;
  Vector vectorValue = 6;
  Line lineValue = 7;
  Circle circleValue = 8;
  Rotation3D rotation3DValue = 9;
  CirclePoint circlePointValue = 10;
  Gradient gradientValue = 11;
  ColorPoint colorPointValue = 12;
  ColorArray colorArrayValue = 13;
  Paint paintValue = 14;
}

message TimelineData {
  uint64 durationUs = 1;
  bool defaultTimeline = 2;
  GUID parentTimelineDefId = 3;
  PlaybackStyle playbackStyle = 4;
  bool autoplay = 5;
  FrameRate keyframeSnappingFps = 6;
  bool quantizePlayback = 7;
  VariableData durationUsVar = 8;
}

message TimelineDefinitionsMap {
  TimelineDefinitionsMapEntry[] entries = 1;
}

message TimelineDefinitionsMapEntry {
  GUID id = 1;
  TimelineData data = 2;
}

message TimelineAssignmentKey {
  GUID assignedTimelineId = 1;
  GUID containingTimelineId = 2;
}

message TimelineBindingData {
  int64 offsetUs = 1;
  bool disabled = 2;
  bool autoplay = 3;
  PlaybackStyleData playbackStyleInParent = 4;
}

message TimelineAssignmentsMap {
  TimelineAssignmentsMapEntry[] entries = 1;
}

message TimelineAssignmentsMapEntry {
  TimelineAssignmentKey key = 1;
  TimelineBindingData value = 2;
}

enum ComponentPropType {
  BOOL = 0;
  TEXT = 1;
  COLOR = 2;
  INSTANCE_SWAP = 3;
  VARIANT = 4;
  NUMBER = 5;
  IMAGE = 6;
  SLOT = 7;
  EASING = 8;
  COLOR_ARRAY = 9;
  VECTOR = 10;
  LINE = 11;
  CIRCLE = 12;
  ROTATION_3D = 13;
  CIRCLE_POINT = 14;
  GRADIENT = 15;
  COLOR_POINT = 16;
  PAINT = 17;
  NODE = 18;
}

message ComponentPropPreferredValues {
  string[] stringValues = 1;
  InstanceSwapPreferredValue[] instanceSwapValues = 2;
  VariableData[] parameterValues = 3;
}

message ComponentPropVisibilityClause {
  ComponentPropSiblingMatch[] siblingPropDefMatches = 1;
}

message ComponentPropSiblingMatch {
  string propName = 1;
  ComponentPropVisibilityValue[] anyOf = 2;
}

message ComponentPropVisibilityValue {
  string stringValue = 1;
  float floatValue = 2;
  bool boolValue = 3;
}

message ParameterConfig {
  NumberPropConfig numberPropConfig = 1;
  ParameterConfigControl control = 2;
  SliderConfig sliderConfig = 3;
  VariableData label = 4;
  InputConfig inputConfig = 5;
  SelectConfig selectConfig = 6;
  PointConfig pointConfig = 7;
  LineConfig lineConfig = 8;
  PointRadiusConfig pointRadiusConfig = 9;
  Rotation3DConfig rotation3DConfig = 10;
  CirclePointConfig circlePointConfig = 11;
  ColorPointConfig colorPointConfig = 12;
  bool showDividerAbove = 13;
}

enum ParameterConfigControl {
  DEFAULT = 0;
  SLIDER = 1;
  INPUT = 2;
  SELECT = 3;
}

message InputConfig {
  VariableData unit = 1;
  VariableData min = 2;
  VariableData max = 3;
  string icon = 4;
}

message SliderConfig {
  VariableData min = 1;
  VariableData max = 2;
  VariableData step = 3;
  VariableData unit = 4;
}

enum PointMode {
  CANVAS_AND_UI = 0;
  CANVAS = 1;
  UI = 2;
}

message PointConfig {
  PointMode mode = 1;
  NumberUnits unit = 2;
}

message Line {
  Vector a = 1;
  Vector b = 2;
}

message LineConfig {
  PointMode mode = 1;
  NumberUnits unit = 2;
}

message Circle {
  Vector center = 1;
  float radius = 2;
}

message PointRadiusConfig {
  PointMode mode = 1;
  NumberUnits positionUnit = 2;
  NumberUnits radiusUnit = 3;
  float minRadius = 4;
  float maxRadius = 5;
}

message Rotation3D {
  float x = 1;
  float y = 2;
  float z = 3;
  float translateZ = 4;
}

message Rotation3DConfig {
  PointMode mode = 1;
}

message CirclePoint {
  Vector center = 1;
  float radius = 2;
  float angle = 3;
}

message CirclePointConfig {
  PointMode mode = 1;
  NumberUnits positionUnit = 2;
  NumberUnits radiusUnit = 3;
  float minRadius = 4;
  float maxRadius = 5;
}

message ColorPoint {
  Vector point = 1;
  VariableData color = 2;
}

message ColorPointConfig {
  PointMode mode = 1;
  NumberUnits unit = 2;
}

message Gradient {
  GradientStop[] stops = 1;
}

message GradientStop {
  float position = 1;
  VariableData color = 2;
}

message GradientParameterValue {
  ColorStop[] stops = 1;
  Matrix transform = 2;
  float opacity = 3;
}

message SelectOption {
  VariableData value = 1;
  string label = 2;
  string icon = 3;
}

message SelectConfig {
  SelectOption[] options = 1;
}

message ColorArrayConfig {
  uint minLength = 1;
  uint maxLength = 2;
}

message SlotPropConfig {
  bool stretchChildOnInsert = 1;
  bool displayByDefault = 2;
  uint minChildren = 3;
  uint maxChildren = 4;
  bool allowPreferredValuesOnly = 5;
}

message NumberPropConfig {
  ParameterConfigControl control = 1;
  VariableData min = 2;
  VariableData max = 3;
  VariableData step = 4;
}

message InstanceSwapPreferredValue {
  InstanceSwapPreferredValueType type = 1;
  string key = 2;
}

enum InstanceSwapPreferredValueType {
  COMPONENT = 0;
  STATE_GROUP = 1;
}

enum WidgetEvent {
  MOUSE_DOWN = 0;
  CLICK = 1;
  TEXT_EDIT_END = 2;
  ATTACHED_STICKABLES_CHANGED = 3;
  STUCK_STATUS_CHANGED = 4;
}

enum WidgetInputBehavior {
  WRAP = 0;
  TRUNCATE = 1;
  MULTILINE = 2;
}

message WidgetMetadata {
  string pluginID = 1;
  string pluginVersionID = 2;
  string widgetName = 3;
  bool isResizable = 4;
  bool isRotatable = 5;
}

enum WidgetPropertyMenuItemType {
  ACTION = 0;
  SEPARATOR = 1;
  COLOR = 2;
  DROPDOWN = 3;
  COLOR_SELECTOR = 4;
  TOGGLE = 5;
  LINK = 6;
}

message WidgetPropertyMenuSelectorOption {
  string option = 1;
  string tooltip = 2;
}

enum WidgetInputTextNodeType {
  WIDGET_CONTROLLED = 0;
  RICH_TEXT = 1;
}

message WidgetPropertyMenuItem {
  string propertyName = 1;
  string tooltip = 2;
  WidgetPropertyMenuItemType itemType = 3;
  string icon = 4;
  WidgetPropertyMenuSelectorOption[] options = 5;
  string selectedOption = 6;
  bool isToggled = 7;
  string href = 8;
  bool allowCustomColor = 9;
}

enum CodeBlockLanguage {
  TYPESCRIPT = 0;
  CPP = 1;
  RUBY = 2;
  CSS = 3;
  JAVASCRIPT = 4;
  HTML = 5;
  JSON = 6;
  GRAPHQL = 7;
  PYTHON = 8;
  GO = 9;
  SQL = 10;
  SWIFT = 11;
  KOTLIN = 12;
  RUST = 13;
  BASH = 14;
  PLAINTEXT = 15;
  MARKDOWN = 16;
}

enum CodeBlockTheme {
  FIGJAM_DARK = 0;
  DRACULA = 1;
  DUOTONE_SEA = 2;
  DUOTONE_SPACE = 3;
  DUOTONE_EARTH = 4;
  DUOTONE_FOREST = 5;
  DUOTONE_LIGHT = 6;
}

enum SpecBlockType {
  DEFAULT = 0;
  PARAGRAPH = 1;
  HEADING_1 = 2;
  HEADING_2 = 3;
  HEADING_3 = 4;
  HEADING_4 = 5;
  HEADING_5 = 6;
  HEADING_6 = 7;
  CODE_BLOCK = 8;
  BLOCK_QUOTE = 9;
  HORIZONTAL_RULE = 10;
  ORDERED_LIST_ITEM = 11;
  UNORDERED_LIST_ITEM = 12;
  DOCUMENT = 13;
  TABLE = 14;
  TABLE_ROW = 15;
  TABLE_CELL = 16;
  TODO_LIST_ITEM_UNCHECKED = 17;
  TODO_LIST_ITEM_CHECKED = 18;
  IMAGE = 19;
  EMBED = 20;
  EMBEDDED_CANVAS = 21;
  VIDEO = 22;
  CODE_LAYER = 23;
}

enum InternalEnumForTest {
  OLD = 1;
}

message InternalDataForTest {
  int testFieldA = 1;
}

message StateGroupPropertyValueOrder {
  string property = 1;
  string[] values = 2;
}

enum BackfillError {
  NONE = 0;
  TRANSIENT_RETRYING = 1;
  PERMANENTLY_FAILED = 2;
  PASTE_FAILED = 3;
}

message PartialPasteAnnotation {
  bool isPartial = 1;
  uint64 annotatedAt = 2;
  BackfillError errorState = 3;
  bool upserted = 4;
}

message VariantPropSpec {
  GUID propDefId = 1;
  string value = 2;
}

message TextListData {
  int listID = 1;
  BulletType bulletType = 2;
  int indentationLevel = 3;
  int lineNumber = 4;
}

enum BulletType {
  ORDERED = 0;
  UNORDERED = 1;
  INDENT = 2;
  NO_LIST = 3;
}

message TextLineData {
  LineType lineType = 1;
  int styleId = 10;
  int indentationLevel = 2;
  SourceDirectionality sourceDirectionality = 9;
  Directionality directionality = 3;
  DirectionalityIntent directionalityIntent = 4;
  int downgradeStyleId = 5;
  int consistencyStyleId = 6;
  int listStartOffset = 7;
  bool isFirstLineOfList = 8;
  bool isLineChecked = 11;
}

message DerivedTextLineData {
  Directionality directionality = 1;
}

enum LineType {
  PLAIN = 0;
  ORDERED_LIST = 1;
  UNORDERED_LIST = 2;
  BLOCKQUOTE = 3;
  HEADER = 4;
  CHECKLIST = 5;
}

enum SourceDirectionality {
  AUTO = 0;
  LTR = 1;
  RTL = 2;
}

enum Directionality {
  LTR = 0;
  RTL = 1;
}

enum DirectionalityIntent {
  IMPLICIT = 0;
  EXPLICIT = 1;
}

message PrototypeInteraction {
  GUID id = 1;
  PrototypeEvent event = 2;
  PrototypeAction[] actions = 3;
  bool isDeleted = 4;
  int stateManagementVersion = 5;
}

message PrototypeEvent {
  InteractionType interactionType = 1;
  bool interactionMaintained = 2;
  float interactionDuration = 3;
  KeyTrigger keyTrigger = 4;
  string voiceEventPhrase = 5;
  float transitionTimeout = 6;
  float mediaHitTime = 7;
  VariableData transitionTimeoutVar = 8;
}

message PrototypeVariableTarget {
  VariableID id = 1;
  NodeFieldAlias nodeFieldAlias = 2;
}

message ConditionalActions {
  PrototypeAction[] actions = 1;
  VariableData condition = 2;
}

message PrototypeAction {
  GUID transitionNodeID = 1;
  TransitionType transitionType = 2;
  float transitionDuration = 3;
  EasingType easingType = 4;
  VariableData transitionDurationVar = 46;
  VariableData easingVar = 47;
  float transitionTimeout = 5;
  bool transitionShouldSmartAnimate = 6;
  bool enableJitSmartAnimate = 43;
  InterpolationColorSpace interpolationColorSpace = 44;
  InterpolationHueMethod interpolationHueMethod = 45;
  ConnectionType connectionType = 7;
  Vector overlayRelativePosition = 9;
  NavigationType navigationType = 10;
  bool transitionPreserveScroll = 11;
  float[] easingFunction = 12;
  Vector extraScrollOffset = 13;
  bool transitionResetScrollPosition = 25;
  bool transitionResetInteractiveComponents = 26;
  bool transitionOverridesEnabled = 42;
  string connectionURL = 8;
  bool openUrlInNewTab = 18;
  VariableData linkParam = 34;
  CMSItemPageTarget cmsTarget = 35;
  GUID targetVariableID = 14;
  VariableAnyValue targetVariableValue = 15;
  PrototypeVariableTarget targetVariable = 19;
  VariableData targetVariableData = 20;
  MediaAction mediaAction = 16;
  bool transitionResetVideoPosition = 17;
  float mediaSkipToTime = 21;
  float mediaSkipByAmount = 22;
  float mediaPlaybackRate = 36;
  VariableData[] conditions = 23;
  ConditionalActions[] conditionalActions = 24;
  VariableSetID targetVariableSetID = 27;
  GUID targetVariableModeID = 28;
  string targetVariableSetKey = 29;
  VariableSetID variableSetTargetExtensionId = 38;
  AnimationType animationType = 30;
  GUID animationTargetId = 31;
  AnimationPhase animationPhase = 32;
  AnimationState animationState = 33;
  bool simpleLink = 37;
  AnimationTimelineAction animationTimelineAction = 39;
  GUID animationTimelineDefId = 41;
  float animationSkipToTime = 40;
}

enum AnimationPhase {
  IN = 0;
  OUT = 1;
}

enum AnimationType {
  NONE = 0;
  FADE = 1;
  SLIDE_FROM_LEFT = 2;
  SLIDE_FROM_RIGHT = 3;
  SLIDE_FROM_TOP = 4;
  SLIDE_FROM_BOTTOM = 5;
}

message AnimationState {
  float opacity = 1;
  Matrix transform = 2;
}

message PrototypeStartingPoint {
  string name = 1;
  string description = 2;
  string position = 3;
}

enum TriggerDevice {
  KEYBOARD = 0;
  UNKNOWN_CONTROLLER = 1;
  XBOX_ONE = 2;
  PS4 = 3;
  SWITCH_PRO = 4;
}

message KeyTrigger {
  int[] keyCodes = 1;
  TriggerDevice triggerDevice = 2;
}

message Hyperlink {
  string url = 1;
  GUID guid = 2;
  CMSItemPageTarget cmsTarget = 4;
  bool openInNewTab = 3;
}

message CMSItemPageTarget {
  GUID nodeId = 1;
  string cmsItemId = 2;
  string fieldSchemaId = 3;
}

enum MentionSource {
  DEFAULT = 0;
  COPY_DUPLICATE = 1;
  SILENT_INSERT = 2;
}

message Mention {
  GUID id = 1;
  string mentionedUserId = 2;
  string mentionedByUserId = 3;
  string fileKey = 4;
  MentionSource source = 5;
  uint64 mentionedUserIdInt = 6;
  uint64 mentionedByUserIdInt = 7;
  string mentionedUserGroupId = 8;
}

message EmbedData {
  string url = 1;
  string srcUrl = 2;
  string title = 3;
  string thumbnailUrl = 4;
  float width = 5;
  float height = 6;
  string embedType = 7;
  string thumbnailImageHash = 8;
  string faviconImageHash = 9;
  string provider = 10;
  string originalText = 11;
  string description = 12;
  string embedVersionId = 13;
  bool isPublishedSite = 14;
}

message StampData {
  string userId = 1;
  string votingSessionId = 2;
  string stampedByUserId = 3;
}

message LinkPreviewData {
  string url = 1;
  string title = 2;
  string provider = 3;
  string description = 4;
  string thumbnailImageHash = 5;
  string faviconImageHash = 6;
  float thumbnailImageWidth = 7;
  float thumbnailImageHeight = 8;
}

message Viewport {
  Rect canvasSpaceBounds = 1;
  bool pixelPreview = 2;
  float pixelDensity = 3;
  GUID canvasGuid = 4;
}

message Mouse {
  MouseCursor cursor = 1;
  Vector canvasSpaceLocation = 2;
  Rect canvasSpaceSelectionBox = 3;
  GUID canvasGuid = 4;
  uint cursorHiddenReason = 5;
}

struct Click {
  uint id;
  Vector point;
}

struct ScrollPosition {
  GUID node;
  Vector scrollOffset;
}

struct TriggeredOverlay {
  GUID overlayGuid;
  GUID hotspotGuid;
  GUID swapGuid;
}

message TriggeredOverlayData {
  GUID overlayGuid = 1;
  GUID hotspotGuid = 2;
  GUID swapGuid = 3;
  GUID prototypeInteractionGuid = 4;
  GUIDPath hotspotBlueprintId = 5;
}

message TriggeredSetVariableActionData {
  GUID nodeForFindingTopmostScreenId = 1;
  string targetVariableId = 2;
  string targetVariableData = 3;
  string resolvedVariableModes = 4;
}

message TriggeredSetVariableModeActionData {
  GUID nodeForFindingTopmostScreenId = 1;
  string targetVariableSetKey = 2;
  string targetVariableModeId = 3;
  VariableSetID targetVariableSetId = 4;
}

message VideoStateChangeData {
  GUID targetNodeId = 1;
  bool isPlaying = 2;
  bool isPlayingSound = 3;
  uint[] currentTimes = 4;
  uint actionTakenTimestamp = 5;
  float playbackRate = 6;
  bool hasMuteOverride = 7;
  uint64 timelinePositionUs = 8;
  uint64[] nativeSourceTimesUs = 9;
  TimelinePlaybackStateData sharedTimelineState = 10;
}

message TimelinePlaybackStateData {
  uint status = 1;
  uint64 playbackTimeUs = 2;
  GUID timelineRootId = 3;
  GUID timelineDefId = 4;
  GUID focusedSubtimelineRootId = 5;
  bool reversing = 6;
  bool timelinePlaybackUnboundFromParent = 7;
  bool timelinePlaybackOverridesAutoplay = 8;
}

message EmbeddedPrototypeData {
  GUID nodeId = 1;
  uint sessionId = 2;
}

message PresentedState {
  GUID baseScreenID = 1;
  TriggeredOverlayData[] overlays = 2;
}

enum TransitionDirection {
  FORWARD = 0;
  REVERSE = 1;
}

message TopLevelPlaybackChange {
  PresentedState oldState = 1;
  PresentedState newState = 2;
  GUIDPath hotspotBlueprintID = 3;
  GUID interactionID = 4;
  bool isHotspotInNewPresentedState = 5;
  TransitionDirection direction = 6;
  GUIDPath instanceStablePath = 7;
}

message InstanceStateChange {
  GUID stateID = 1;
  GUID interactionID = 2;
  GUIDPath hotspotStablePath = 3;
  GUIDPath instanceStablePath = 4;
  PlaybackChangePhase phase = 5;
}

message TextCursor {
  Rect selectionBox = 1;
  GUID canvasGuid = 2;
  GUID textNodeGuid = 3;
}

message TextSelection {
  Rect[] selectionBoxes = 1;
  GUID canvasGuid = 2;
  GUID textNodeGuid = 3;
  Vector textSelectionRange = 4;
  GUID textNodeOrContainingIfGuid = 5;
  GUID tableCellRowId = 6;
  GUID tableCellColId = 7;
}

enum PlaybackChangePhase {
  INITIATED = 0;
  ABORTED = 1;
  COMMITTED = 2;
}

message PlaybackChangeKeyframe {
  PlaybackChangePhase phase = 1;
  float progress = 2;
  float timestamp = 3;
}

message StateMapping {
  GUIDPath stablePath = 1;
  TopLevelPlaybackChange lastTopLevelChange = 2;
  PlaybackChangeKeyframe lastTopLevelChangeStatus = 3;
  float timestamp = 4;
}

message ScrollMapping {
  GUIDPath blueprintID = 1;
  uint overlayIndex = 2;
  Vector scrollOffset = 3;
}

message PlaybackUpdate {
  TopLevelPlaybackChange lastTopLevelChange = 1;
  PlaybackChangeKeyframe lastTopLevelChangeStatus = 2;
  ScrollMapping[] scrollMappings = 3;
  float timestamp = 4;
  Vector pointerLocation = 5;
  bool isTopLevelFrameChange = 6;
  StateMapping[] stateMappings = 7;
}

message ChatMessage {
  string text = 1;
  string previousText = 2;
}

message VoiceMetadata {
  string connectedCallId = 1;
}

message AprilFunCursor {
  string id = 1;
  bool trailEnabled = 2;
}

message AprilFunFigPal {
  string customization = 1;
  string name = 2;
}

message SanrioCharacter {
  string character = 1;
}

enum Heartbeat {
  FOREGROUND = 0;
  BACKGROUND = 1;
}

enum SitesViewState {
  FILE = 0;
  CODE = 1;
  DAKOTA = 2;
  SETTINGS = 3;
  INSERT = 4;
  VARIABLES = 5;
}

enum DesignFullPageViewState {
  NONE = 0;
  DESIGN_SYSTEM = 1;
  VARIABLES = 2;
}

message AgentInfo {
  string name = 1;
  string logo = 2;
  string oauthClientId = 3;
}

enum AgentActivityStatus {
  RUNNING = 1;
  COMPLETED = 2;
}

message AgentCanvasActivity {
  GUID[] nodeIds = 1;
  AgentActivityStatus status = 2;
  string triggeringUserId = 3;
}

message UserChange {
  uint sessionID = 1;
  string stableSessionID = 44;
  bool connected = 2;
  string name = 3;
  Color color = 4;
  string imageURL = 5;
  Viewport viewport = 6;
  Mouse mouse = 7;
  GUID[] selection = 8;
  uint[] observing = 9;
  string deviceName = 10;
  Click[] recentClicks = 11;
  ScrollPosition[] scrollPositions = 12;
  TriggeredOverlay[] triggeredOverlays = 13;
  string userID = 14;
  GUID lastTriggeredHotspot = 15;
  GUID lastTriggeredPrototypeInteractionID = 16;
  uint lastTriggeredObjectAnimationIndex = 38;
  TriggeredOverlayData[] triggeredOverlaysData = 17;
  PlaybackUpdate[] playbackUpdates = 18;
  ChatMessage chatMessage = 19;
  VoiceMetadata voiceMetadata = 20;
  bool canWrite = 21;
  bool highFiveStatus = 22;
  InstanceStateChange[] instanceStateChanges = 23;
  TextCursor textCursor = 24;
  TextSelection textSelection = 25;
  uint connectedAtTimeS = 26;
  bool focusOnTextCursor = 27;
  Heartbeat heartbeat = 28;
  TriggeredSetVariableActionData[] triggeredSetVariableActionData = 29;
  VideoStateChangeData[] videoStateChangeData = 30;
  string clientID = 31;
  GUID focusedSlideId = 32;
  TriggeredSetVariableModeActionData[] triggeredSetVariableModeActionData = 33;
  AprilFunCursor aprilFunCursor = 34;
  EmbeddedPrototypeData[] embeddedPrototypeData = 35;
  GUID activeSlidesEmbeddablePrototype = 36;
  GUID[] activeEmbeddedPrototypes = 43;
  GUID activeCodeComponentId = 37;
  AprilFunFigPal aprilFunFigPal = 39;
  CollaborativeTextSelection collaborativeTextSelection = 40;
  SitesViewState sitesViewState = 41;
  NodeChatExchange[] nodeChatExchanges = 42;
  DesignFullPageViewState designFullPageViewState = 45;
  AgentInfo agentInfo = 46;
  TimelinePlaybackStateData[] timelinePlaybackState = 47;
  AgentCanvasActivity agentCanvasActivity = 48;
  string assistantThreadId = 49;
  SanrioCharacter sanrioCharacter = 50;
}

message InteractiveSlideElementChange {
  string userID = 1;
  string anonymousUserID = 2;
  GUID nodeID = 3;
  string responseData = 4;
}

message NodeStatusChange {
  GUID[] nodeIds = 1;
  SectionStatusInfo statusInfo = 2;
}

message BuzzApprovalAssetEntry {
  GUID assetNodeId = 1;
  bool approved = 2;
}

message BuzzApprovalChange {
  BuzzApprovalAssetEntry[] assetEntries = 1;
  GUID canvasGridNodeId = 2;
  string requestId = 3;
}

enum SceneGraphQueryBehavior {
  DEFAULT = 0;
  CONTAINING_PAGE = 1;
  PLUGIN = 2;
}

enum SceneGraphQueryMode {
  ADD = 0;
  SET = 1;
}

message SceneGraphQuery {
  GUID startingNode = 1;
  uint depth = 2;
  SceneGraphQueryBehavior behavior = 3;
}

message NodeChangesMetadata {
  uint blobsFieldOffset = 1;
}

message CursorReaction {
  string imageUrl = 1;
}

message TimerInfo {
  bool isPaused = 1;
  uint timeRemainingMs = 2;
  uint totalTimeMs = 3;
  uint timerID = 4;
  string setBy = 5;
  uint songID = 6;
  uint lastReceivedSongTimestampMs = 7;
  string songUUID = 8;
}

message MusicInfo {
  bool isPaused = 1;
  uint messageID = 2;
  string songID = 3;
  uint lastReceivedSongTimestampMs = 4;
  bool isStopped = 5;
}

message PresenterNomination {
  uint sessionID = 1;
  bool isCancelled = 2;
}

message PresenterInfo {
  uint sessionID = 1;
  PresenterNomination nomination = 2;
  bool isReconnected = 3;
}

message ClientBroadcast {
  uint sessionID = 1;
  CursorReaction cursorReaction = 2;
  TimerInfo timer = 3;
  PresenterInfo presenter = 4;
  PresenterInfo prototypePresenter = 5;
  MusicInfo music = 6;
}

enum PasteAssetType {
  UNKNOWN = 0;
  VARIABLE = 1;
  STYLE_PROPERTIES = 2;
  STYLE_PROPERTIES_FILL = 3;
  STYLE_PROPERTIES_STROKE = 4;
  STYLE_PROPERTIES_EFFECT = 5;
}

enum NodeChangeOrder {
  GUID = 0;
  PREORDER = 1;
  TOPOLOGICAL = 2;
}

message ChangeSetIdentifiers {
  string clientLifecycleId = 1;
  string toolCallId = 2;
}

message Message {
  MessageType type = 1;
  uint sessionID = 2;
  string stableSessionID = 42;
  uint ackID = 3;
  bool isRetransmission = 37;
  NodeChange[] nodeChanges = 4;
  UserChange[] userChanges = 5;
  InteractiveSlideElementChange interactiveSlideElementChange = 32;
  NodeStatusChange nodeStatusChange = 36;
  BuzzApprovalChange buzzApprovalChange = 44;
  Blob[] blobs = 6;
  uint blobBaseIndex = 30;
  string signalName = 7;
  Access access = 8;
  string styleSetName = 9;
  StyleSetType styleSetType = 10;
  StyleSetContentType styleSetContentType = 11;
  int pasteID = 12;
  Vector pasteOffset = 13;
  string pasteFileKey = 14;
  string signalPayload = 15;
  SceneGraphQuery[] sceneGraphQueries = 16;
  NodeChangesMetadata nodeChangesMetadata = 17;
  uint fileVersion = 18;
  bool pasteIsPartiallyOutsideEnclosingFrame = 19;
  GUID pastePageId = 20;
  bool isCut = 21;
  Message[] localUndoStack = 22;
  Message[] localRedoStack = 23;
  ClientBroadcast[] broadcasts = 24;
  uint reconnectSequenceNumber = 25;
  string pasteBranchSourceFileKey = 26;
  EditorType pasteEditorType = 27;
  string postSyncActions = 28;
  GUID[] publishedAssetGuids = 29;
  bool dirtyFromInitialLoad = 31;
  ClipboardSelectionRegion[] clipboardSelectionRegions = 33;
  EncodedOffsetsIndex encodedOffsetsIndex = 34;
  bool hasRepeatingContent = 35;
  uint64 sentTimestamp = 38;
  AnnotationCategory[] annotationCategories = 39;
  ClientRenderedMetadata clientRenderedMetadata = 40;
  PasteAssetType pasteAssetType = 41;
  ObjectAnimationList objectAnimations = 43;
  SceneGraphQueryMode sceneGraphQueryMode = 45;
  GUID[] undoBatchPageIds = 46;
  string originFileKey = 47;
  NodeChangeOrder nodeChangeOrder = 48;
  ChangeSetIdentifiers changeSetIdentifiers = 49;
}

message EncodedOffsetsIndex {
  uint nodeChangesFieldOffset = 1;
  uint nodeChangesFieldLength = 2;
  uint blobsFieldOffset = 3;
  GUIDAndEncodedOffset[] nodeChangeOffsets = 4;
}

struct GUIDAndEncodedOffset {
  GUID guid;
  uint offset;
}

message DiffChunk {
  uint[] nodeChanges = 1;
  NodePhase phase = 2;
  NodeChange displayNode = 3;
  GUID canvasId = 4;
  string canvasName = 5;
  bool canvasIsInternal = 6;
  uint[] chunksAffectingThisChunk = 7;
  NodeChange[] basisParentHierarchy = 8;
  NodeChange[] parentHierarchy = 9;
  GUID[] basisParentHierarchyGuids = 10;
  GUID[] parentHierarchyGuids = 11;
}

enum DiffType {
  BRANCHING = 0;
  NODE_CHANGES_ONLY = 1;
}

message DiffPayload {
  NodeChange[] nodeChanges = 1;
  Blob[] blobs = 2;
  DiffChunk[] diffChunks = 3;
  NodeChange[] diffBasis = 4;
  NodeChange[] basisParentNodeChanges = 5;
  NodeChange[] parentNodeChanges = 6;
  DiffType diffType = 7;
}

enum RichMediaType {
  ANIMATED_IMAGE = 0;
  VIDEO = 1;
}

message RichMediaData {
  string mediaHash = 1;
  RichMediaType richMediaType = 2;
}

enum LengthUnit {
  AUTO = 0;
  PIXELS = 1;
  PERCENT = 2;
  REM = 3;
}

message Length {
  float value = 1;
  LengthUnit unit = 2;
}

enum Unit {
  AUTO = 0;
  PIXELS = 1;
  PERCENT = 2;
  REM = 3;
}

message UnitNumber {
  float value = 1;
  Unit unit = 2;
}

enum VariableDataType {
  BOOLEAN = 0;
  FLOAT = 1;
  STRING = 2;
  ALIAS = 3;
  COLOR = 4;
  EXPRESSION = 5;
  MAP = 6;
  SYMBOL_ID = 7;
  FONT_STYLE = 8;
  TEXT_DATA = 9;
  INVALID = 10;
  NODE_FIELD_ALIAS = 11;
  CMS_ALIAS = 12;
  PROP_REF = 13;
  IMAGE = 14;
  MANAGED_STRING_ALIAS = 15;
  LINK = 16;
  JS_RUNTIME_ALIAS = 17;
  SLOT_CONTENT_ID = 18;
  DATE = 19;
  KEYFRAME_TRACK_ID = 20;
  KEYFRAME_TRACK_PARAMETER_DATA = 21;
  EASING = 22;
  TIMING = 23;
  VECTOR = 24;
  COLOR_ARRAY = 25;
  LINE = 26;
  CIRCLE = 27;
  ROTATION_3D = 28;
  CIRCLE_POINT = 29;
  GRADIENT = 30;
  COLOR_POINT = 31;
  GRADIENT_PAINT = 32;
  PAINT = 33;
  LENGTH = 34;
  TRANSITION_PARAMETER_DATA = 35;
  UNIT_NUMBER = 36;
}

enum VariableResolvedDataType {
  BOOLEAN = 0;
  FLOAT = 1;
  STRING = 2;
  COLOR = 4;
  MAP = 5;
  SYMBOL_ID = 6;
  FONT_STYLE = 7;
  TEXT_DATA = 8;
  IMAGE = 9;
  LINK = 10;
  JS_RUNTIME_ALIAS = 11;
  SLOT_CONTENT_ID = 12;
  KEYFRAME_TRACK_ID = 13;
  KEYFRAME_TRACK_PARAMETER_DATA = 14;
  EASING = 15;
  TIMING = 16;
  VECTOR = 17;
  COLOR_ARRAY = 18;
  LINE = 19;
  CIRCLE = 20;
  ROTATION_3D = 21;
  CIRCLE_POINT = 22;
  GRADIENT = 23;
  COLOR_POINT = 24;
  GRADIENT_PAINT = 25;
  PAINT = 26;
  LENGTH = 27;
  TRANSITION_PARAMETER_DATA = 28;
  UNIT_NUMBER = 29;
}

message VariableAnyValue {
  bool boolValue = 1;
  string textValue = 2;
  float floatValue = 3;
  VariableID alias = 4;
  Color colorValue = 5;
  Expression expressionValue = 6;
  VariableMap mapValue = 7;
  SymbolId symbolIdValue = 8;
  VariableFontStyle fontStyleValue = 9;
  TextData textDataValue = 10;
  NodeFieldAlias nodeFieldAliasValue = 11;
  CMSAlias cmsAliasValue = 12;
  PropRefValue propRefValue = 13;
  ImageParameterValue imageValue = 14;
  ManagedStringAlias managedStringAliasValue = 15;
  Hyperlink linkValue = 16;
  JsRuntimeAlias jsRuntimeAliasValue = 17;
  SlotContentId slotContentIdValue = 18;
  KeyframeTrackId keyframeTrackIdValue = 19;
  KeyframeTrackParameterValue keyframeTrackParameterValue = 20;
  EasingData easingValue = 21;
  Vector vectorValue = 22;
  ColorArray colorArrayValue = 23;
  Line lineValue = 24;
  Circle circleValue = 25;
  Rotation3D rotation3DValue = 26;
  CirclePoint circlePointValue = 27;
  Gradient gradientValue = 28;
  ColorPoint colorPointValue = 29;
  GradientParameterValue gradientParameterValue = 30;
  Paint paintValue = 31;
  Length lengthValue = 32;
  TransitionParameterValue transitionParameterValue = 33;
  UnitNumber unitNumberValue = 34;
}

enum ExpressionFunction {
  ADDITION = 0;
  SUBTRACTION = 1;
  RESOLVE_VARIANT = 2;
  MULTIPLY = 3;
  DIVIDE = 4;
  EQUALS = 5;
  NOT_EQUAL = 6;
  LESS_THAN = 7;
  LESS_THAN_OR_EQUAL = 8;
  GREATER_THAN = 9;
  GREATER_THAN_OR_EQUAL = 10;
  AND = 11;
  OR = 12;
  NOT = 13;
  STRINGIFY = 14;
  TERNARY = 15;
  VAR_MODE_LOOKUP = 16;
  NEGATE = 17;
  IS_TRUTHY = 18;
  KEYFRAME = 19;
  COMPOSE_COLOR = 20;
  PAINT_TO_COLOR = 21;
  RESOLVE_LENGTH = 22;
  TRANSITION = 23;
}

message Expression {
  ExpressionFunction expressionFunction = 1;
  VariableData[] expressionArguments = 2;
}

message VariableMapValue {
  string key = 1;
  VariableData value = 2;
  GUID guidKey = 3;
}

message VariableMap {
  VariableMapValue[] values = 1;
}

message ColorArray {
  VariableData[] colors = 1;
}

message VariableFontStyle {
  VariableData asString = 1;
  VariableData asFloat = 2;
  VariableData asVariations = 3;
}

message ImageParameterValue {
  Image image = 1;
  Image imageThumbnail = 2;
  Image animatedImage = 6;
  string altText = 3;
  uint originalImageHeight = 4;
  uint originalImageWidth = 5;
  uint animationFrame = 7;
}

message ThumbnailInfo {
  GUID nodeID = 1;
  string thumbnailVersion = 2;
}

message AiCanvasPrompt {
  string userPrompt = 1;
  string authorId = 2;
  GUID[] parentNodeIds = 3;
}

message NodeFieldAlias {
  GUIDPath stablePathToNode = 1;
  NodeFieldAliasType nodeField = 2;
  string indexOrKey = 3;
}

enum NodeFieldAliasType {
  MISSING = 0;
  COMPONENT_PROP_ASSIGNMENTS = 1;
}

message CMSAlias {
  string collectionId = 1;
  string itemId = 2;
  string fieldId = 3;
  VariableDataType type = 4;
}

message JsRuntimeAlias {
  string lookupKey = 1;
}

message PropRefValue {
  GUID defId = 1;
}

message ManagedStringId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message ManagedStringPlaceholderMapEntry {
  string key = 1;
  string value = 2;
}

message SlotContentId {
  GUID guid = 1;
}

message ManagedStringAlias {
  ManagedStringId managedStringId = 1;
  ManagedStringPlaceholderMapEntry[] placeholderValues = 2;
}

message KeyframeTrackId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message AnimationPresetId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message ToolId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message CustomEffectId {
  GUID guid = 1;
  AssetRef assetRef = 2;
}

message TRSSTransform2D {
  Vector translation = 1;
  float rotation = 2;
  Vector scale = 3;
  float shearX = 4;
}

message TextElementDelayBehaviour {
  bool enabled = 1;
  TextElementGrouping grouping = 2;
  float delayMs = 3;
  TextElementDelayOrder order = 4;
  bool clipContent = 5;
  TextElementTransformOriginMode transformOriginMode = 6;
  Vector transformOrigin = 7;
}

message VariableData {
  VariableAnyValue value = 1;
  VariableDataType dataType = 2;
  VariableResolvedDataType resolvedDataType = 3;
}

message VariableSetMode {
  GUID id = 1;
  string name = 2;
  string sortPosition = 3;
  VariableSetID parentVariableSetId = 4;
  GUID parentModeId = 5;
}

message VariableDataValues {
  VariableDataValuesEntry[] entries = 1;
}

message VariableDataValuesEntry {
  GUID modeID = 1;
  VariableData variableData = 2;
}

enum VariableScope {
  ALL_SCOPES = 0;
  TEXT_CONTENT = 1;
  CORNER_RADIUS = 2;
  WIDTH_HEIGHT = 3;
  GAP = 4;
  ALL_FILLS = 5;
  FRAME_FILL = 6;
  SHAPE_FILL = 7;
  TEXT_FILL = 8;
  STROKE = 9;
  STROKE_FLOAT = 10;
  EFFECT_FLOAT = 11;
  EFFECT_COLOR = 12;
  OPACITY = 13;
  FONT_STYLE = 14;
  FONT_FAMILY = 15;
  FONT_SIZE = 16;
  LINE_HEIGHT = 17;
  LETTER_SPACING = 18;
  PARAGRAPH_SPACING = 19;
  PARAGRAPH_INDENT = 20;
  FONT_VARIATIONS = 21;
  TRANSFORM = 22;
  COLOR_OPACITY = 23;
}

message KeyframeAnyValue {
  float floatValue = 1;
  Color colorValue = 2;
  TextData textDataValue = 3;
  Vector vectorValue = 4;
  bool boolValue = 5;
  Circle circleValue = 6;
  Line lineValue = 7;
  CirclePoint circlePointValue = 8;
  ColorPoint colorPointValue = 9;
  GradientParameterValue gradientParameterValue = 10;
  Paint paintValue = 11;
  Rotation3D rotation3DValue = 12;
  UnitNumber unitNumberValue = 13;
}

enum KeyframeValueType {
  FLOAT = 0;
  INVALID = 1;
  COLOR = 2;
  TEXT_DATA = 3;
  VECTOR = 4;
  BOOL = 5;
  CIRCLE = 6;
  LINE = 7;
  CIRCLE_POINT = 8;
  COLOR_POINT = 9;
  GRADIENT_PAINT = 10;
  PAINT = 11;
  ROTATION_3D = 12;
  UNIT_NUMBER = 13;
}

message KeyframeValueData {
  KeyframeAnyValue value = 1;
  KeyframeValueType valueType = 2;
}

enum KeyframeTrackParameterType {
  INVALID = 0;
  MANUAL = 1;
  ANIMATION_PRESET = 2;
}

message ManualKeyframeTrackParameter {
  KeyframeTrackId keyframeTrackId = 1;
  GUID timelineDefId = 2;
}

message AnimationPresetKeyframeTrackParameter {
  AnimationPresetId animationPresetId = 1;
  KeyframeTrackId keyframeTrackId = 2;
  GUID timelineDefId = 3;
}

message KeyframeTrackAnyParameter {
  ManualKeyframeTrackParameter manual = 1;
  AnimationPresetKeyframeTrackParameter animationPreset = 2;
  GUID animationStyleBindingId = 3;
}

message KeyframeTrackParameter {
  KeyframeTrackAnyParameter value = 1;
  KeyframeTrackParameterType type = 2;
}

message KeyframeTrackParameterValue {
  KeyframeTrackParameter[] parameters = 1;
}

message TransitionParameterValue {
  KeyframeValueData startValue = 1;
  KeyframeValueData endValue = 2;
  EasingData easing = 3;
  int64 offsetUs = 4;
  int64 durationUs = 5;
  GUID timelineDefId = 6;
  KeyframeOperation operation = 7;
}

message AnimationPresets {
  AnimationPresetData[] presets = 1;
}

message AnimationPresetData {
  AnimationPresetId animationPresetId = 1;
  GUID timelineDefId = 2;
  string sortPosition = 3;
}

message StyleAnimation {
  AnimationPresetId animationPresetId = 1;
}

message StyleIdForAnimation {
  GUID id = 1;
  GUID timelineDefId = 2;
  StyleId animationStyleId = 3;
  int64 timelineOffset = 4;
  GeneratedAnimationPreset[] generatedAnimationPresets = 5;
  string sortPosition = 6;
  VariableData timelineOffsetVar = 7;
}

message GeneratedAnimationPreset {
  AnimationPresetId animationPresetId = 1;
}

message Tools {
  ToolData[] tools = 1;
}

message ToolNodePropAssignment {
  GUID defId = 1;
  GUID nodeId = 2;
}

message ToolData {
  ToolId toolId = 1;
  CodeComponentId backingCodeComponentId = 2;
  ComponentPropAssignment[] componentPropAssignments = 3;
  ToolNodePropAssignment[] nodePropAssignments = 4;
}

enum SpringType {
  NORMALIZED = 0;
  PHYSICAL = 1;
}

enum SpringPlatform {
  IOS_WEB = 0;
  ANDROID = 1;
}

message SpringParams {
  float stiffness = 1;
  float damping = 2;
  float mass = 3;
  SpringType springType = 4;
  SpringPlatform springPlatform = 5;
}

message TransitionEasingAnyValue {
  SpringParams springEasing = 1;
  BezierHandles bezierEasing = 2;
}

message EasingData {
  EasingType easingType = 1;
  TransitionEasingAnyValue easingValue = 2;
}

message TransitionOverride {
  GUID id = 1;
  float duration = 2;
  VariableData durationVar = 3;
  float delay = 4;
  VariableData delayVar = 5;
  EasingData easing = 6;
  VariableData easingVar = 7;
  uint64 createdAtMs = 8;
  GUID[] interactionIDs = 9;
  bool disabled = 10;
}

message TransitionOverrideData {
  TransitionOverride[] all = 1;
  TransitionOverridePropMap propertyOverrides = 2;
}

enum TransitionOverrideProp {
  ALL = 0;
  OPACITY = 1;
  TRANSLATION = 2;
  ROTATION = 3;
  SCALE = 4;
}

enum TransitionOverrideBindingTopLevelField {
  MISSING = 0;
  PARAMETER_CONSUMPTION_MAP = 1;
  EFFECT_DATA = 2;
  FILL_PAINT_DATA = 3;
  STROKE_PAINT_DATA = 4;
  AUDIO_FILLS = 6;
  GEO_BUNDLE_DATA = 7;
}

enum AudioParametrizedField {
  MISSING = 0;
  GAIN = 1;
  TIMELINE_OFFSET = 2;
}

enum KeyframeBindingPaintParametrizedField {
  MISSING = 0;
  COLOR = 1;
  OPACITY = 2;
  GRADIENT = 3;
  VIDEO_VOLUME = 4;
  PAINT = 5;
}

message TransitionOverrideBindingLocation {
  TransitionOverrideBindingTopLevelField topLevelField = 1;
  int parameterFieldValue = 2;
  int index = 3;
  int effectParametrizedFieldValue = 4;
  AudioParametrizedField audioParametrizedField = 5;
  KeyframeBindingPaintParametrizedField paintParametrizedField = 6;
}

enum KeyframeBindingEffectParametrizedField {
  MISSING = 0;
  OFFSET_X = 1;
  OFFSET_Y = 2;
  RADIUS = 3;
  SPREAD = 4;
  COLOR = 5;
  REFRACTION_RADIUS = 6;
  SPECULAR_ANGLE = 7;
  SPECULAR_INTENSITY = 8;
  CHROMATIC_ABERRATION = 9;
  SPLAY = 10;
  REFRACTION_INTENSITY = 11;
  START_RADIUS = 12;
  START_OFFSET_X = 13;
  START_OFFSET_Y = 14;
  END_OFFSET_X = 15;
  END_OFFSET_Y = 16;
  NOISE_SIZE_X = 17;
  NOISE_SIZE_Y = 18;
  DENSITY = 19;
  EFFECT_OPACITY = 20;
  SECONDARY_COLOR = 21;
}

message NodeContentsKeyframeBindingLocation {
  TransitionOverrideBindingTopLevelField topLevelField = 1;
  VariableField parameterFieldValue = 2;
  int index = 3;
  KeyframeBindingEffectParametrizedField effectParametrizedFieldValue = 4;
  AudioParametrizedField audioParametrizedField = 5;
  GUID geoTargetId = 6;
  uint geoParamKey = 7;
  uint geoComponent = 8;
  KeyframeBindingPaintParametrizedField paintParametrizedField = 9;
  uint axisTag = 10;
}

message TransitionOverridePropMap {
  TransitionOverridePropMapEntry[] entries = 1;
}

message TransitionOverridePropMapEntry {
  TransitionOverrideProp prop = 1;
  TransitionOverride[] overrides = 2;
  TransitionOverrideBindingLocation bindingLocation = 3;
  NodeContentsKeyframeBindingLocation nodeContentsBindingLocation = 4;
}

enum CodeSyntaxPlatform {
  WEB = 0;
  ANDROID = 1;
  iOS = 2;
}

message OptionalVector {
  Vector value = 1;
}

enum HTMLTag {
  AUTO = 0;
  ARTICLE = 1;
  SECTION = 2;
  NAV = 3;
  ASIDE = 4;
  H1 = 5;
  H2 = 6;
  H3 = 7;
  H4 = 8;
  H5 = 9;
  H6 = 10;
  HGROUP = 11;
  HEADER = 12;
  FOOTER = 13;
  ADDRESS = 14;
  P = 15;
  HR = 16;
  PRE = 17;
  BLOCKQUOTE = 18;
  OL = 19;
  UL = 20;
  MENU = 21;
  LI = 22;
  DL = 23;
  DT = 24;
  DD = 25;
  FIGURE = 26;
  FIGCAPTION = 27;
  MAIN = 28;
  DIV = 29;
  A = 30;
  EM = 31;
  STRONG = 32;
  SMALL = 33;
  S = 34;
  CITE = 35;
  Q = 36;
  DFN = 37;
  ABBR = 38;
  RUBY = 39;
  RT = 40;
  RP = 41;
  DATA = 42;
  TIME = 43;
  CODE = 44;
  VAR = 45;
  SAMP = 46;
  KBD = 47;
  SUB = 48;
  SUP = 49;
  I = 50;
  B = 51;
  U = 52;
  MARK = 53;
  BDI = 54;
  BDO = 55;
  SPAN = 56;
  BR = 57;
  WBR = 58;
  PICTURE = 59;
  SOURCE = 60;
  IMG = 61;
  FORM = 62;
  LABEL = 63;
  INPUT = 64;
  BUTTON = 65;
  SELECT = 66;
  DATALIST = 67;
  OPTGROUP = 68;
  OPTION = 69;
  TEXTAREA = 70;
  OUTPUT = 71;
  PROGRESS = 72;
  METER = 73;
  FIELDSET = 74;
  LEGEND = 75;
  VIDEO = 76;
}

enum ARIARole {
  AUTO = 0;
  NONE = 52;
  APPLICATION = 30;
  BANNER = 67;
  COMPLEMENTARY = 68;
  CONTENTINFO = 69;
  FORM = 70;
  MAIN = 71;
  NAVIGATION = 72;
  REGION = 73;
  SEARCH = 74;
  SEPARATOR = 13;
  ARTICLE = 31;
  COLUMNHEADER = 35;
  DEFINITION = 36;
  DIRECTORY = 38;
  DOCUMENT = 39;
  GROUP = 44;
  HEADING = 45;
  IMG = 46;
  LIST = 48;
  LISTITEM = 49;
  MATH = 50;
  NOTE = 53;
  PRESENTATION = 55;
  ROW = 56;
  ROWGROUP = 57;
  ROWHEADER = 58;
  TABLE = 62;
  TOOLBAR = 65;
  BUTTON = 1;
  CHECKBOX = 2;
  GRIDCELL = 3;
  LINK = 4;
  MENUITEM = 5;
  MENUITEMCHECKBOX = 6;
  MENUITEMRADIO = 7;
  OPTION = 8;
  PROGRESSBAR = 9;
  RADIO = 10;
  SCROLLBAR = 11;
  SLIDER = 14;
  SPINBUTTON = 15;
  TAB = 17;
  TABPANEL = 18;
  TEXTBOX = 19;
  TREEITEM = 20;
  COMBOBOX = 21;
  GRID = 22;
  LISTBOX = 23;
  MENU = 24;
  MENUBAR = 25;
  RADIOGROUP = 26;
  TABLIST = 27;
  TREE = 28;
  TREEGRID = 29;
  TOOLTIP = 66;
  ALERT = 75;
  LOG = 76;
  MARQUEE = 77;
  STATUS = 78;
  TIMER = 79;
  ALERTDIALOG = 80;
  DIALOG = 81;
  SEARCHBOX = 12;
  SWITCH = 16;
  BLOCKQUOTE = 32;
  CAPTION = 33;
  CELL = 34;
  DELETION = 37;
  EMPHASIS = 40;
  FEED = 41;
  FIGURE = 42;
  GENERIC = 43;
  INSERTION = 47;
  METER = 51;
  PARAGRAPH = 54;
  STRONG = 59;
  SUBSCRIPT = 60;
  SUPERSCRIPT = 61;
  TERM = 63;
  TIME = 64;
  IMAGE = 82;
  HEADING_1 = 83;
  HEADING_2 = 84;
  HEADING_3 = 85;
  HEADING_4 = 86;
  HEADING_5 = 87;
  HEADING_6 = 88;
  HEADER = 89;
  FOOTER = 90;
  SIDEBAR = 91;
  SECTION = 92;
  MAINCONTENT = 93;
  TABLE_CELL = 94;
  WIDGET = 95;
}

message MigrationStatus {
  bool dsdCleanup = 1;
}

message NodeFieldMap {
  NodeFieldMapEntry[] entries = 1;
}

message NodeFieldMapEntry {
  GUID guid = 1;
  uint field = 2;
  uint lastModifiedSequenceNumber = 3;
}

enum ColorProfile {
  SRGB = 0;
  DISPLAY_P3 = 1;
}

enum DocumentColorProfile {
  LEGACY = 0;
  SRGB = 1;
  DISPLAY_P3 = 2;
}

enum ChildReadingDirection {
  NONE = 0;
  LEFT_TO_RIGHT = 1;
  RIGHT_TO_LEFT = 2;
}

message ARIAAttributeAnyValue {
  bool boolValue = 1;
  string stringValue = 2;
  float floatValue = 3;
  int intValue = 4;
  string[] stringArrayValue = 5;
}

enum ARIAAttributeDataType {
  BOOLEAN = 0;
  STRING = 1;
  FLOAT = 2;
  INT = 3;
  STRING_LIST = 4;
}

message ARIAAttributeData {
  ARIAAttributeDataType type = 1;
  ARIAAttributeAnyValue value = 2;
}

message ARIAAttributesMap {
  ARIAAttributesMapEntry[] entries = 1;
}

message ARIAAttributesMapEntry {
  string attribute = 1;
  ARIAAttributeData value = 2;
}

message HandoffStatusMapEntry {
  GUID guid = 1;
  SectionStatusInfo handoffStatus = 2;
}

message HandoffStatusMap {
  HandoffStatusMapEntry[] entries = 1;
}

message EditScopeInfo {
  EditScopeStack[] editScopeStacks = 1;
  EditScopeSnapshot[] snapshots = 2;
}

message EditScopeSnapshot {
  EditScopeStack[] frames = 1;
  uint[] nodeChangeFieldNumbers = 2;
}

message EditScopeStack {
  EditScope[] stack = 1;
}

message EditScope {
  EditScopeType type = 1;
  string label = 2;
  EditorType editorType = 3;
  bool isAction = 4;
  string actionId = 5;
}

enum EditScopeType {
  INVALID = 0;
  TEST_SETUP = 1;
  USER = 2;
  PLUGIN = 3;
  SYSTEM = 4;
  REST_API = 5;
  ONBOARDING = 6;
  AUTOSAVE = 7;
  AI = 8;
}

enum SectionPresetState {
  INSERTED = 0;
  USER_EDITED = 1;
}

enum EmojiImageSet {
  APPLE = 0;
  NOTO = 1;
}

enum SelectionRegionFocusType {
  NONE = 0;
  PRIMARY = 1;
  SECONDARY = 2;
}

message SectionPresetInfo {
  uint64 shelfId = 1;
  uint64 templateId = 2;
  string templateName = 3;
  SectionPresetState state = 4;
}

message ClipboardTextRange {
  int start = 1;
  int end = 2;
}

message ClipboardSelectionRegion {
  GUID parent = 1;
  GUID[] nodes = 2;
  Vector enclosingFrameOffset = 3;
  bool pasteIsPartiallyOutsideEnclosingFrame = 4;
  SelectionRegionFocusType focusType = 5;
  ClipboardTextRange textRange = 6;
}

enum FirstDraftKitType {
  LOCAL = 0;
  LIBRARY = 1;
  NONE = 2;
}

message FirstDraftKit {
  string key = 1;
  FirstDraftKitType type = 2;
}

message FirstDraftData {
  string generationId = 1;
  FirstDraftKit kit = 2;
}

enum FirstDraftKitElementType {
  NONE = 0;
  BUILDING_BLOCK = 1;
  GROUPED_COMPONENT = 2;
}

message FirstDraftKitElementData {
  FirstDraftKitElementType type = 1;
}

enum PlatformShapeProperty {
  FILL = 0;
  STROKE = 1;
  TEXT = 2;
  STROKE_COLOR = 3;
}

enum PlatformShapeBehaviorType {
  SHAPE = 0;
  CONTAINER = 1;
  ADVANCED_CONTAINER = 2;
}

message PlatformShapePropertyMapEntry {
  PlatformShapeProperty property = 1;
  GUIDPath[] nodePaths = 2;
}

message PlatformShapeDefinition {
  PlatformShapePropertyMapEntry[] propertyMapEntries = 1;
  PlatformShapeBehaviorType behaviorType = 2;
  GUIDPath thumbnailNode = 3;
}

message NodeBehaviors {
  LinkBehavior link = 1;
  AppearBehavior appear = 2;
  HoverBehavior hover = 3;
  PressBehavior press = 4;
  FocusBehavior focus = 5;
  ScrollParallaxBehavior scrollParallax = 6;
  ScrollTransformBehavior scrollTransform = 7;
  CursorBehavior cursor = 8;
  MarqueeBehavior marquee = 9;
  CodeBehavior[] code = 10;
}

message BehaviorTransition {
  EasingType easingType = 1;
  float[] easingFunction = 2;
  float transitionDuration = 3;
  float delay = 4;
  VariableData transitionDurationVar = 5;
  VariableData delayVar = 6;
}

enum AppearBehaviorTrigger {
  PAGE_LOAD = 1;
  THIS_LAYER_IN_VIEW = 2;
  OTHER_LAYER_IN_VIEW = 3;
  SCROLL_DIRECTION = 4;
}

enum RelativeDirection {
  UP = 1;
  DOWN = 2;
  LEFT = 3;
  RIGHT = 4;
}

message AppearBehavior {
  AppearBehaviorTrigger trigger = 1;
  RelativeDirection direction = 2;
  GUID otherLayer = 3;
  BehaviorTransition enterTransition = 4;
  NodeChange enterState = 5;
  BehaviorTransition exitTransition = 6;
  NodeChange exitState = 7;
  bool playsOnce = 8;
  VariableData playsOnceVar = 9;
  bool isDeleted = 10;
}

message HoverBehavior {
  BehaviorTransition transition = 1;
  NodeChange state = 2;
  bool isDeleted = 3;
}

message PressBehavior {
  BehaviorTransition transition = 1;
  NodeChange state = 2;
  bool isDeleted = 3;
}

message FocusBehavior {
  BehaviorTransition transition = 1;
  NodeChange state = 2;
  bool isDeleted = 3;
}

message ScrollParallaxBehavior {
  ScrollDirection axis = 1;
  float speed = 2;
  bool relativeToPage = 3;
  VariableData speedVar = 4;
  bool isDeleted = 5;
}

enum ScrollTransformBehaviorTrigger {
  PAGE_HEIGHT = 1;
  THIS_LAYER_IN_VIEW = 2;
  OTHER_LAYER_IN_VIEW = 3;
}

message ScrollTransformBehavior {
  ScrollTransformBehaviorTrigger trigger = 1;
  GUID otherLayer = 2;
  BehaviorTransition transition = 3;
  NodeChange fromState = 4;
  NodeChange toState = 5;
  bool playsOnce = 6;
  bool playsOnceVar = 7;
  VariableData playsOnceVar2 = 8;
  bool isDeleted = 9;
}

message CursorBehavior {
  float hotspotX = 1;
  float hotspotY = 2;
  GUID cursorGuid = 3;
  bool isDeleted = 4;
}

message MarqueeBehavior {
  RelativeDirection direction = 1;
  float speed = 2;
  bool shouldLoopInfinitely = 3;
  VariableData speedVar = 4;
  VariableData shouldLoopInfinitelyVar = 5;
  VariableData pauseOnHover = 6;
  bool isDeleted = 7;
}

message CodeBehavior {
  CodeComponentId codeComponentId = 1;
  ComponentPropAssignment[] componentPropAssignments = 2;
  bool isDeleted = 3;
}

message BehaviorTimelineReference {
  GUID timelineRootId = 1;
  GUID timelineDefId = 2;
}

message BehaviorTimingValue {
  float durationMs = 1;
}

message BehaviorPropAssignment {
  string propId = 1;
  BehaviorTimelineReference timelineReference = 2;
  string enumValue = 3;
  GUID nodeReference = 4;
  float numberValue = 5;
  string stringValue = 6;
  bool booleanValue = 7;
  Color colorValue = 8;
  BehaviorTimingValue timingValue = 9;
  EasingData easingValue = 10;
  VariableData variableBinding = 11;
  Vector vec2Value = 12;
}

message BehaviorAttachment {
  GUID attachmentId = 1;
  string behaviorId = 2;
  string revision = 3;
  BehaviorPropAssignment[] propAssignments = 4;
  bool enabled = 5;
  bool isDeleted = 6;
}

message ClientRenderedMetadata {
  string loadID = 1;
  string trackingSessionId = 2;
  uint trackingSessionSequenceId = 3;
  string reconnectID = 4;
}

message CustomEffects {
  CustomEffectData[] customEffects = 1;
}

message CustomEffectData {
  CustomEffectId customEffectId = 1;
}

enum LinkBehaviorType {
  URL = 1;
  PAGE = 2;
}

message LinkBehavior {
  LinkBehaviorType type = 1;
  string url = 2;
  GUID page = 3;
  bool openInNewWindow = 4;
}

message VariableIdOrVariableOverrideId {
  VariableID variableId = 1;
  VariableOverrideId variableOverrideId = 2;
}

struct IndexFontVariationAxis {
  string tag;
  string name;
  float min;
  float max;
  float defaultValue;
}

struct IndexFontVariationAxisValue {
  string tag;
  float value;
}

message IndexFontStyle {
  string name = 1;
  string postscript = 2;
  float weight = 3;
  bool italic = 4;
  float stretch = 5;
  IndexFontVariationAxisValue[] variationAxisValues = 6;
}

message IndexFontFile {
  string filename = 1;
  uint version = 2;
  string family = 3;
  IndexFontStyle[] styles = 4;
  IndexFontVariationAxis[] variationAxes = 5;
  bool useFontOpticalSize = 6;
}

struct IndexFamilyRename {
  string oldFamily;
  string newFamily;
}

struct IndexStyleRename {
  string oldStyle;
  string newStyle;
}

struct IndexFamilyStylesRename {
  string familyName;
  IndexStyleRename[] styleRenames;
}

struct IndexRenames {
  IndexFamilyRename[] family;
  IndexFamilyStylesRename[] style;
}

struct IndexEmojiSequence {
  uint[] codepoints;
}

struct IndexEmojis {
  uint revision;
  uint[] sizes;
  IndexEmojiSequence[] sequences;
}

message FontIndex {
  uint schemaVersion = 1;
  IndexFontFile[] files = 2;
  IndexRenames renames = 3;
  IndexEmojis emojis = 4;
}

message SlideThemeData {
  ThemeID themeID = 1;
  string version = 2;
}

enum SlideNumber {
  NONE = 0;
  SLIDE = 1;
  SECTION = 2;
  SUBSECTION = 3;
  TOTAL_WITHIN_DECK = 4;
  TOTAL_WITHIN_SECTION = 5;
}

enum NodeChatMessageType {
  USER_MESSAGE = 0;
  ASSISTANT_MESSAGE = 1;
  TOOL_MESSAGE = 2;
  SYSTEM_MESSAGE = 3;
}

message NodeChatMessage {
  GUID id = 1;
  NodeChatMessageType type = 2;
  string userId = 3;
  string textContent = 4;
  uint sentAt = 5;
  NodeChatToolCall[] toolCalls = 6;
  NodeChatToolResult[] toolResults = 7;
  uint64 sentAt64 = 8;
}

message NodeChatToolCall {
  string toolCallId = 1;
  string toolName = 2;
  string argsJson = 3;
}

message NodeChatToolResult {
  string toolCallId = 1;
  string toolName = 2;
  string resultJson = 3;
}

message NodeChatExchange {
  GUID node = 1;
  NodeChatMessage[] messages = 2;
  bool isTyping = 3;
  FileUpdate[] fileUpdates = 4;
  string sessionId = 5;
}

message NodeChatCompressionState {
  uint startIndex = 1;
  string summary = 2;
}

message FileUpdate {
  string name = 1;
  string contents = 2;
  bool isDeleted = 3;
}

message AIChatContentPart {
  AIChatContentPartType type = 1;
  AIChatContentPartAnyValue value = 2;
}

enum AIChatContentPartType {
  INVALID = 0;
  TEXT = 1;
  SELECTED_NODE_IDS = 2;
}

message AIChatContentPartAnyValue {
  string textValue = 1;
  string[] selectedNodeIds = 2;
}

enum AIChatMessageRole {
  USER = 0;
  ASSISTANT = 1;
  TOOL = 2;
  SYSTEM = 3;
}

message AIChatMessage {
  uint createdAtMs = 1;
  AIChatMessageRole role = 2;
  AIChatContentPart[] content = 3;
  string clientId = 4;
  uint64 createdAtMs64 = 5;
}

message AIChatThread {
  AIChatMessage[] messages = 1;
}

enum CooperTemplateType {
  CUSTOM = 0;
  TWITTER_POST = 1;
  LINKEDIN_POST = 2;
  INSTA_POST_SQUARE = 3;
  INSTA_POST_PORTRAIT = 4;
  INSTA_STORY = 5;
  INSTA_AD = 6;
  FACEBOOK_POST = 7;
  FACEBOOK_COVER_PHOTO = 8;
  FACEBOOK_EVENT_COVER = 9;
  FACEBOOK_AD_PORTRAIT = 10;
  FACEBOOK_AD_SQUARE = 11;
  PINTEREST_AD_PIN = 12;
  TWITTER_BANNER = 13;
  LINKEDIN_POST_SQUARE = 15;
  LINKEDIN_POST_PORTRAIT = 16;
  LINKEDIN_POST_LANDSCAPE = 17;
  LINKEDIN_PROFILE_BANNER = 18;
  LINKEDIN_ARTICLE_BANNER = 19;
  LINKEDIN_AD_LANDSCAPE = 20;
  LINKEDIN_AD_SQUARE = 21;
  LINKEDIN_AD_VERTICAL = 22;
  YOUTUBE_THUMBNAIL = 23;
  YOUTUBE_BANNER = 24;
  YOUTUBE_AD = 25;
  TWITCH_BANNER = 26;
  GOOGLE_LEADERBOARD_AD = 27;
  GOOGLE_LARGE_AD = 28;
  GOOGLE_MED_AD = 29;
  GOOGLE_MOBILE_BANNER_AD = 30;
  GOOGLE_SKYSCRAPER_AD = 31;
  CARD_HORIZONTAL = 32;
  CARD_VERTICAL = 33;
  PRINT_US_LETTER = 34;
  POSTER = 35;
  BANNER_STANDARD = 36;
  BANNER_WIDE = 37;
  BANNER_ULTRAWIDE = 38;
  NAME_TAG_PORTRAIT = 39;
  NAME_TAG_LANDSCAPE = 40;
  INSTA_REEL_COVER = 41;
  ZOOM_BACKGROUND = 42;
  TIKTOK_POST = 43;
  INSTA_AD_PORTRAIT = 44;
  INSTA_POST_TALL_PORTRAIT = 45;
  TWITTER_POST_SQUARE = 46;
  FACEBOOK_POST_SQUARE = 47;
  FACEBOOK_POST_PORTRAIT = 48;
  FACEBOOK_STORY = 49;
  GOOGLE_SQUARE_AD = 50;
  GOOGLE_SMALL_SQUARE_AD = 51;
  GOOGLE_NARROW_SKYSCRAPER_AD = 52;
  GOOGLE_HALF_PAGE_AD = 53;
  GOOGLE_LARGE_LEADERBOARD_AD = 54;
  GOOGLE_BILLBOARD_AD = 55;
  GOOGLE_BANNER_LEADERBOARD_AD = 56;
  GOOGLE_TOP_BANNER_AD = 57;
  GOOGLE_MOBILE_LEADERBOARD_BANNER_AD = 58;
  GOOGLE_LARGE_MOBILE_BANNER_AD = 59;
  GOOGLE_MOBILE_INTERSTITIAL_AD = 60;
  GOOGLE_MOBILE_MED_RECTANGLE_AD = 61;
  PINTEREST_PIN_STANDARD = 62;
  PINTEREST_PIN_SQUARE = 63;
  PINTEREST_AD_SQUARE = 64;
  PRINT_A4 = 65;
}

message CooperTemplateData {
  CooperTemplateType type = 1;
}

message ImageImportMap {
  ImageImport[] imports = 1;
}

message ImageImport {
  string name = 1;
  Image image = 2;
}

message FrameRate {
  uint numerator = 1;
  uint denominator = 2;
}

enum InterpolationType {
  HOLD = 0;
  BEZIER = 1;
  SPRING = 2;
}

message BezierHandles {
  float p1x = 1;
  float p1y = 2;
  float p2x = 3;
  float p2y = 4;
}

enum KeyframeOperation {
  SET = 0;
  SCALE = 1;
  OFFSET = 2;
}

enum TimelinePositionType {
  ABSOLUTE = 0;
  RELATIVE = 1;
}

enum PlaybackStyle {
  ONCE = 0;
  LOOP = 1;
  BOOMERANG = 2;
}

message PlaybackLoopStyle {
  uint count = 1;
}

message PlaybackPingPongStyle {
  uint count = 1;
}

message PlaybackStyleAnyValue {
  PlaybackLoopStyle loopValue = 1;
  PlaybackPingPongStyle pingPongValue = 2;
}

message PlaybackStyleData {
  PlaybackStyle styleType = 1;
  PlaybackStyleAnyValue value = 2;
}

enum TrackLoopMode {
  NONE = 0;
  LOOP = 1;
}

message AudioFill {
  GUID id = 1;
  string mediaHash = 2;
  int64 timelineOffsetUs = 3;
  int64 startTimeUs = 4;
  int64 durationUs = 5;
  float volume = 6;
  bool mute = 7;
  string displayName = 8;
  bool loopEnabled = 9;
  int64 playbackDurationUs = 10;
  GUID trackId = 11;
  int64 loopPhaseOffsetUs = 12;
  int64 sourceDurationUs = 13;
  float bpm = 14;
  int64 beatOffsetUs = 15;
  uint timeSignatureNumerator = 16;
  uint timeSignatureDenominator = 17;
  float beatConfidence = 18;
  VariableData volumeVar = 19;
  VariableData timelineOffsetVar = 20;
}

message AudioBeatAnalysis {
  string mediaHash = 1;
  float bpm = 2;
  int64 beatOffsetUs = 3;
  float beatConfidence = 4;
  uint timeSignatureNumerator = 5;
  uint timeSignatureDenominator = 6;
}

message AudioTrack {
  GUID id = 1;
  string name = 2;
  float gain = 3;
  bool mute = 4;
}
`);(function(e){for(let t of e.definitions)ar(t),t.kind===`ENUM`&&or(t)})(sr),new Uint8Array([40,181,47,253]);const cr={design:`fig-kiwi`,board:`fig-jam.`,slides:`fig-deck`};function lr(e){let t=new TextDecoder().decode(e.slice(0,8));return t===cr.design?`design`:t===cr.board?`board`:t===cr.slides?`slides`:null}function ur(){return globalThis.Bun?.zstdCompressSync}function dr(){return globalThis.Bun?.zstdDecompressSync}const fr=e=>ur()?.(e)??function(e,t){return _e(e,{},0,0)}(e);let pr,mr;function hr(){return mr??=import(`./34.js`).then(({Zstd:e})=>e.load()).then(e=>pr=e).catch(e=>{throw mr=void 0,e})}async function gr(e=3){let t=await hr();return n=>t.compress(n,e)}async function _r(e=3){let t=ur();return t?n=>t(n,{level:e}):gr(e)}async function vr(){return dr()||await hr(),xr}function yr(e){let t=dr();if(t){let n=t(e);return new Uint8Array(n.buffer,n.byteOffset,n.byteLength)}if(!pr)throw Error(`Zstd is not loaded: await loadFigDataDecompressor() before reading`);return pr.decompress(e)}function br(e){if(!lr(e))return null;let t=new DataView(e.buffer,e.byteOffset,e.byteLength),n=12,r=[];for(;n<e.length;){let i=t.getUint32(n,!0);n+=4,r.push(e.slice(n,n+i)),n+=i}return r.length>=2?r:null}function xr(e){return e.length>=4&&e[0]===40&&e[1]===181&&e[2]===47&&e[3]===253?yr(e):function(e){try{return Se(e)}catch{throw Error(`Failed to decompress fig-kiwi data`)}}(e)}function Sr(e,t,n=101,r=fr,i=`design`){let a=r(t),o=16+e.length+4+a.length,s=new Uint8Array(o),c=new DataView(s.buffer);s.set(new TextEncoder().encode(cr[i]),0),c.setUint32(8,n,!0);let l=12;return c.setUint32(l,e.length,!0),l+=4,s.set(e,l),l+=e.length,c.setUint32(l,a.length,!0),l+=4,s.set(a,l),s}function Cr(e){return e instanceof Error?e.message:String(e)}let wr=()=>({emit(e,...t){for(let n=this.events[e]||[],r=0,i=n.length;r<i;r++)n[r](...t)},events:{},on(e,t){return(this.events[e]||=[]).push(t),()=>{this.events[e]=this.events[e]?.filter(e=>t!==e)}}});var Tr=class extends AggregateError{committed=!0;constructor(e){super(e,`Committed graph event delivery failed`),this.name=`CommittedGraphEventError`}},Er=class{delegate=wr();buffers=[];get events(){return this.delegate.events}set events(e){this.delegate.events=e}on(e,t){return this.delegate.on(e,t)}emit(e,...t){let n=this.buffers.at(-1);n?n.push(()=>this.delegate.emit(e,...t)):this.delegate.emit(e,...t)}batch(e){let t=[],n;this.buffers.push(t);try{n=e()}catch(e){throw this.buffers.pop(),e}this.buffers.pop();let r=this.buffers.at(-1);if(r)for(let e of t)r.push(e);else{let e=[];for(let n of t)try{n()}catch(t){e.push(t)}if(e.length)throw new Tr(e)}return n}};function ei(e){return Object.getOwnPropertySymbols(e).filter(t=>Object.prototype.propertyIsEnumerable.call(e,t))}function ti(e){return e==null?e===void 0?`[object Undefined]`:`[object Null]`:Object.prototype.toString.call(e)}const ni=`[object Object]`,ri=typeof globalThis==`object`&&globalThis||typeof window==`object`&&window||typeof self==`object`&&self||typeof global==`object`&&global||(function(){return this})();function ii(e){return ri.Buffer!==void 0&&ri.Buffer.isBuffer(e)}function ai(e){if(!e||typeof e!=`object`)return!1;let t=Object.getPrototypeOf(e);return t!==null&&t!==Object.prototype&&Object.getPrototypeOf(t)!==null?!1:Object.prototype.toString.call(e)===`[object Object]`}function oi(e){let t={},n=Object.keys(e);for(let r=0;r<n.length;r++){let i=n[r],a=e[i];t[a]=i}return t}function si(e,t){let n={},r=Object.keys(e);for(let i=0;i<r.length;i++){let a=r[i],o=e[a];n[t(o,a,e)]=o}return n}function ci(e,t){let n={},r=Object.keys(e);for(let i=0;i<r.length;i++){let a=r[i];n[a]=t(e[a],a,e)}return n}function li(e,t){let n={...e};for(let e=0;e<t.length;e++){let r=t[e];delete n[r]}return n}function ui(e,t){let n={},r=Object.keys(e);for(let i=0;i<r.length;i++){let a=r[i],o=a,s=e[o];t(s,a)||(n[o]=s)}return n}function di(e,t){let n={};for(let r=0;r<t.length;r++){let i=t[r];Object.hasOwn(e,i)&&(n[i]=e[i])}return n}function fi(e,t){let n={},r=Object.keys(e);for(let i=0;i<r.length;i++){let a=r[i],o=a,s=e[o];t(s,a)&&(n[o]=s)}return n}function pi(e){return ai(e)&&Object.keys(e).length===0}function mi(e,t){return e===t||Number.isNaN(e)&&Number.isNaN(t)}function hi(e,t,n,r,i,a,o){let s=o(e,t,n,r,i,a);if(s!==void 0)return s;if(typeof e==typeof t)switch(typeof e){case`bigint`:case`string`:case`boolean`:case`symbol`:case`undefined`:return e===t;case`number`:return e===t||Object.is(e,t);case`function`:return e===t;case`object`:return gi(e,t,a,o)}return gi(e,t,a,o)}function gi(e,t,n,r){if(Object.is(e,t))return!0;let i=ti(e),a=ti(t);if(i===`[object Arguments]`&&(i=ni),a===`[object Arguments]`&&(a=ni),i!==a)return!1;switch(i){case`[object String]`:return e.toString()===t.toString();case`[object Number]`:return mi(e.valueOf(),t.valueOf());case`[object Boolean]`:case`[object Date]`:case`[object Symbol]`:return Object.is(e.valueOf(),t.valueOf());case`[object RegExp]`:return e.source===t.source&&e.flags===t.flags;case`[object Function]`:return e===t}n??=/* @__PURE__ */ new Map;let o=n.get(e),s=n.get(t);if(o!=null&&s!=null)return o===t;n.set(e,t),n.set(t,e);try{switch(i){case`[object Map]`:if(e.size!==t.size)return!1;for(let[i,a]of e.entries())if(!t.has(i)||!hi(a,t.get(i),i,e,t,n,r))return!1;return!0;case`[object Set]`:{if(e.size!==t.size)return!1;let i=Array.from(e.values()),a=Array.from(t.values());for(let o=0;o<i.length;o++){let s=i[o],c=a.findIndex(i=>hi(s,i,void 0,e,t,n,r));if(c===-1)return!1;a.splice(c,1)}return!0}case`[object Array]`:case`[object Uint8Array]`:case`[object Uint8ClampedArray]`:case`[object Uint16Array]`:case`[object Uint32Array]`:case`[object BigUint64Array]`:case`[object Int8Array]`:case`[object Int16Array]`:case`[object Int32Array]`:case`[object BigInt64Array]`:case`[object Float32Array]`:case`[object Float64Array]`:if(ii(e)!==ii(t)||e.length!==t.length)return!1;for(let i=0;i<e.length;i++)if(!hi(e[i],t[i],i,e,t,n,r))return!1;return!0;case`[object ArrayBuffer]`:return e.byteLength===t.byteLength&&gi(new Uint8Array(e),new Uint8Array(t),n,r);case`[object DataView]`:return e.byteLength!==t.byteLength||e.byteOffset!==t.byteOffset?!1:gi(new Uint8Array(e),new Uint8Array(t),n,r);case`[object Error]`:return e.name===t.name&&e.message===t.message;case ni:{if(!(gi(e.constructor,t.constructor,n,r)||ai(e)&&ai(t)))return!1;let i=[...Object.keys(e),...ei(e)],a=[...Object.keys(t),...ei(t)];if(i.length!==a.length)return!1;for(let a=0;a<i.length;a++){let o=i[a],s=e[o];if(!Object.hasOwn(t,o)||!hi(s,t[o],o,e,t,n,r))return!1}return!0}default:return!1}}finally{n.delete(e),n.delete(t)}}function _i(){}function j(e,t){return function(e,t,n){return hi(e,t,void 0,void 0,void 0,void 0,n)}(e,t,_i)}function vi(e){return e===void 0}const yi=/* @__PURE__ */ new Set(/* @__PURE__ */ `width.height.minWidth.maxWidth.minHeight.maxHeight.x.y.cornerRadius.topLeftRadius.topRightRadius.bottomLeftRadius.bottomRightRadius.strokeWeight.borderTopWeight.borderBottomWeight.borderLeftWeight.borderRightWeight.fontSize.letterSpacing.lineHeight.paddingLeft.paddingRight.paddingTop.paddingBottom.itemSpacing.counterAxisSpacing.gridRowGap.gridColumnGap`.split(`.`)),bi=/* @__PURE__ */ new Set([`opacity`,`rotation`,...yi]);function xi(e){return bi.has(e)}const Si=/* @__PURE__ */ new Set([`text`,`fontFamily`]),Ci=[`STRING`,`FLOAT`],wi=/* @__PURE__ */ new Set([`visible`]),Ti=[`BOOLEAN`,`STRING`],Ei=/^(fills|strokes)\/(\d+)\/color$/;function ea(e){if(!e.endsWith(`/color`))return null;let t=Ei.exec(e);return t?{list:t[1]===`fills`?`fills`:`strokes`,index:Number(t[2])}:null}const ta=[`color`,`radius`,`spread`,`offsetX`,`offsetY`],na=/^effects\/(\d+)\/(color|radius|spread|offsetX|offsetY)$/,ra=[`radius`];function ia(e,t){return`effects/${e}/${t}`}function aa(e){if(!e.startsWith(`effects/`))return null;let t=na.exec(e);return t?{index:Number(t[1]),property:t[2]}:null}function oa(e,t){return si(e,(e,n)=>{let r=aa(n);return r&&r.index>=t?ia(r.index+1,r.property):n})}function sa(e){return e===`DROP_SHADOW`||e===`INNER_SHADOW`?ta:ra}function ca(e,t,n){let r=e[t].length,i=Object.keys(e.boundVariables).filter(n=>{if(n===t)return!0;if(!n.startsWith(`${t}/`))return!1;let i=Number.parseInt(n.split(`/`)[1]??``,10);return Number.isNaN(i)||i<0||i>=r?!0:t===`effects`&&!function(e,t){let n=aa(t),r=n&&e.effects.at(n.index);return!r||sa(r.type).includes(n.property)}(e,n)});i.length!==0&&(e.boundVariables=li(e.boundVariables,i),n.boundVariables={...e.boundVariables})}function la(e,t,n,r,i){let a=1-i,o=a*a*a,s=3*a*a*i,c=3*a*i*i,l=i*i*i;return{x:o*e.x+s*t.x+c*n.x+l*r.x,y:o*e.y+s*t.y+c*n.y+l*r.y}}const ua=5/Math.sqrt(3),da=8/3,fa=Math.PI/4,pa=Math.max(5,Math.hypot(5,ua),da),ma=/* @__PURE__ */ new Set([`ARROW_LINES`,`ARROW_EQUILATERAL`,`TRIANGLE_FILLED`,`DIAMOND_FILLED`,`CIRCLE_FILLED`]);function ha(e){return e!==void 0&&ma.has(e)}function ga(e,t,n){let r=n?.vertices.some(e=>ha(e.strokeCap))??!1,i=0;for(let n of e??[])n.visible&&(r||ha(n.cap??t))&&(i=Math.max(i,pa*n.weight));return i}function _a(e,t){let n=Array.from({length:e.vertices.length},()=>0);for(let t of e.segments)n[t.start]++,n[t.end]++;let r=[];return e.segments.forEach((i,a)=>{for(let o of[`start`,`end`]){let s=e.vertices[i[o]];if(n[i[o]]!==1)continue;let c=s.strokeCap??t;ha(c)&&r.push({segment:a,side:o,cap:c})}}),r}function va(e,t){let n=[];for(let{segment:r,side:i,cap:a}of _a(e,t)){let t=e.segments[r],o=e.vertices[t[i]],s=i===`start`?t.tangentStart:t.tangentEnd,c,l;if(Math.abs(s.x)>.001||Math.abs(s.y)>.001)c=o.x+s.x,l=o.y+s.y;else{let n=e.vertices[i===`start`?t.end:t.start];c=n.x,l=n.y}let u=o.x-c,d=o.y-l;(u!==0||d!==0)&&n.push({x:o.x,y:o.y,angle:Math.atan2(d,u),cap:a})}return n}function ya(e,t,n,r){let i=4.5*r,a={x:e,y:t},o=n=>({from:a,to:{x:e+i*Math.cos(n),y:t+i*Math.sin(n)}});return[o(n+Math.PI-fa),o(n+Math.PI+fa)]}function ba(e){let t={x:Math.cos(e),y:Math.sin(e)};return{dir:t,perp:{x:-t.y,y:t.x}}}function xa(e){return da*e}function Sa(e,t,n,r,i=!1){let a=Math.hypot(e,t);if(a===0)return{start:{x:0,y:0},end:{x:0,y:0}};let o=e/a,s=t/a,c=r===void 0||r===`NONE`||r===`ARROW_EQUILATERAL`?0:(i?n:Math.min(n,a))/2,l={x:s*n/2,y:-o*n/2};return{start:{x:o*c+l.x,y:s*c+l.y},end:{x:e-o*c+l.x,y:t-s*c+l.y}}}const Ca=()=>[1,0,0,0,1,0,0,0,1],wa=(e,t)=>[e[0]*t[0]+e[1]*t[3]+e[2]*t[6],e[0]*t[1]+e[1]*t[4]+e[2]*t[7],e[0]*t[2]+e[1]*t[5]+e[2]*t[8],e[3]*t[0]+e[4]*t[3]+e[5]*t[6],e[3]*t[1]+e[4]*t[4]+e[5]*t[7],e[3]*t[2]+e[4]*t[5]+e[5]*t[8],e[6]*t[0]+e[7]*t[3]+e[8]*t[6],e[6]*t[1]+e[7]*t[4]+e[8]*t[7],e[6]*t[2]+e[7]*t[5]+e[8]*t[8]],Ta=(...e)=>{if(e.length===0)return Ca();let t=e[0].slice();for(let n=1;n<e.length;n++)t=wa(t,e[n]);return t},Ea=(e,t)=>[1,0,e,0,1,t,0,0,1],eo=(e,t=0,n=0)=>{let r=Math.sin(e),i=Math.cos(e);return[i,-r,r*n+(1-i)*t,r,i,-r*t+(1-i)*n,0,0,1]},to=(e,t,n=0,r=0)=>[e,0,n-e*n,0,t,r-t*r,0,0,1],no=e=>{let t=e[0]*e[4]*e[8]+e[1]*e[5]*e[6]+e[2]*e[3]*e[7]-e[2]*e[4]*e[6]-e[1]*e[3]*e[8]-e[0]*e[5]*e[7];return t?[(e[4]*e[8]-e[5]*e[7])/t,(e[2]*e[7]-e[1]*e[8])/t,(e[1]*e[5]-e[2]*e[4])/t,(e[5]*e[6]-e[3]*e[8])/t,(e[0]*e[8]-e[2]*e[6])/t,(e[2]*e[3]-e[0]*e[5])/t,(e[3]*e[7]-e[4]*e[6])/t,(e[1]*e[6]-e[0]*e[7])/t,(e[0]*e[4]-e[1]*e[3])/t]:null},ro=(e,t)=>{if(t.length%2)throw Error(`mapPoints requires even length [x,y,...].`);let n=t.slice();for(let t=0;t<n.length;t+=2){let r=n[t],i=n[t+1],a=e[6]*r+e[7]*i+e[8],o=e[0]*r+e[1]*i+e[2],s=e[3]*r+e[4]*i+e[5];n[t]=o/a,n[t+1]=s/a}return n},M={identity:Ca,multiply:Ta,translated:Ea,rotated:eo,scaled:to,invert:no,mapPoints:ro,mapPoint:(e,t)=>{let n=ro(e,[t.x,t.y]);return{x:n[0],y:n[1]}},fromAffine:e=>[e.m00,e.m01,e.m02,e.m10,e.m11,e.m12,0,0,1],toAffine:([e,t,n,r,i,a])=>({m00:e,m01:t,m02:n,m10:r,m11:i,m12:a})};function io(e){if(e.length===0)return[];let t=/* @__PURE__ */ new Map;for(let n=0;n<e.length;n++){let r=e[n],i=t.get(r.start)??[];i.push(n),t.set(r.start,i);let a=t.get(r.end)??[];a.push(n),t.set(r.end,a)}let n=/* @__PURE__ */ new Set,r=[],i=[...[...t.entries()].filter(([,e])=>e.length===1).map(([e])=>e),...e.map(e=>e.start)];for(let a of i){let i=a,o=[];for(;;){let r=t.get(i);if(!r)break;let a=r.find(e=>!n.has(e));if(a===void 0)break;n.add(a),o.push(a);let s=e[a];i=s.start===i?s.end:s.start}let s=o.length===1?e[o[0]].start:a;o.length>0&&r.push({start:s,segments:o})}return r}const ao=2*Math.PI;function oo(){return{minX:1/0,minY:1/0,maxX:-1/0,maxY:-1/0}}function so(e,t,n){e.minX=Math.min(e.minX,t),e.minY=Math.min(e.minY,n),e.maxX=Math.max(e.maxX,t),e.maxY=Math.max(e.maxY,n)}function co(e){return{x:e.minX,y:e.minY,width:e.maxX-e.minX,height:e.maxY-e.minY}}function lo(e,t){let n=t.x+t.width,r=t.y+t.height,i=M.mapPoints(e,[t.x,t.y,n,t.y,n,r,t.x,r]),a=oo();for(let e=0;e<i.length;e+=2)so(a,i[e],i[e+1]);return a}function uo(e){let t=e.width/2,n=e.height/2,r=e.width/2,i=e.height/2,a=Math.max(3,e.pointCount),o=e.type===`STAR`,s=o?e.starInnerRadius:1,c=o?a*2:a,l=-Math.PI/2;return Array.from({length:c},(e,a)=>{let u=l+2*Math.PI*a/c,d=o&&a%2==1?s:1;return{x:t+r*d*Math.cos(u),y:n+i*d*Math.sin(u)}})}const fo=/* @__PURE__ */ new Set([`FRAME`,`RECTANGLE`,`ROUNDED_RECTANGLE`,`COMPONENT`,`INSTANCE`,`SECTION`,`GROUP`,`SLIDE`]);function po(e,t){return e?t?{minX:Math.min(e.minX,t.minX),minY:Math.min(e.minY,t.minY),maxX:Math.max(e.maxX,t.maxX),maxY:Math.max(e.maxY,t.maxY)}:e:t}const mo={CLOSE:0,MOVE:1,LINE:2,QUAD:3,CUBIC:4};function ho(e){return e===mo.CLOSE?0:e===mo.MOVE||e===mo.LINE?1:e===mo.QUAD?2:e===mo.CUBIC?3:null}function go(e,t){let n=new DataView(e.buffer,e.byteOffset,e.byteLength),r=[],i=0;for(;i<e.length;){let a=e[i],o=ho(a);if(o===null||i+1+o*8>e.length)return;i+=1,r.length=0;for(let e=0;e<o;e++)r.push(n.getFloat32(i+e*8,!0),n.getFloat32(i+e*8+4,!0));t(a,r,i),i+=o*8}}function _o(e){let t=oo();for(let n of e)go(n.commandsBlob,(e,n)=>{for(let e=0;e<n.length;e+=2)so(t,n[e],n[e+1])});return t.minX===1/0?null:t.minX===1/0?{x:0,y:0,width:0,height:0}:co(t)}const vo={r:0,g:0,b:0,a:1},yo={r:0,g:0,b:0,a:0},bo={refraction:0,depth:1,lightAngle:0,lightIntensity:0,dispersion:0},xo={noiseType:`MONOTONE`,noiseSize:{x:1,y:1},density:0},So={noiseSize:{x:1,y:1},clipToShape:!0},Co=`boundVariables/`;function wo(e){return`${Co}${e}`}function To(e){return e.startsWith(Co)?e.slice(15):null}function Eo(e){return{self:new Map([...e.self].map(([e,t])=>[e,structuredClone(t)])),descendants:new Map([...e.descendants].map(([e,t])=>[e,new Map([...t].map(([e,t])=>[e,structuredClone(t)]))]))}}const es=`componentPropertyAssignments/`;function ts(e){return`${es}${e}`}function ns(e){return e.startsWith(es)?e.slice(29):void 0}const rs=`variableModes/`;function is(e){return`${rs}${e}`}function as(e,t){let n=(e,n)=>typeof n==`string`?e===`componentId`||e===`sourceComponentId`?t.node(n):To(e)===null?n:t.variable(n):structuredClone(n),r=e=>{let n=ns(e);if(n!==void 0&&t.property){let e=t.property(n);return e===void 0?void 0:ts(e)}let r=e.startsWith(rs)?e.slice(14):void 0;if(r===void 0||!t.collection)return e;let i=t.collection(r);return i===void 0?void 0:is(i)},i=e=>new Map([...e].flatMap(([e,t])=>{let i=r(e);return i===void 0?[]:[[i,n(e,t)]]})),a=/* @__PURE__ */ new Map;for(let[n,r]of e.descendants){let e=t.node(n);if(a.has(e))throw Error(`Duplicate remapped override target ${e}`);a.set(e,i(r))}return{self:i(e.self),descendants:a}}function os(e,t,n,r){return n===t?e.self.get(r):e.descendants.get(n)?.get(r)}function ss(e,t,n){let r=os(e,t,n.id,`sourceComponentId`);return typeof r==`string`?r:n.componentId??void 0}function cs(e,t,n,r){return(n===t?e.self:e.descendants.get(n))?.has(r)??!1}function N(e,t,n,r,i=!0){if(n===t){e.self.set(r,i);return}let a=e.descendants.get(n)??/* @__PURE__ */ new Map;a.set(r,i),e.descendants.set(n,a)}function ls(e,t){for(let[n,r]of e.self)t(``,n,r);for(let[n,r]of e.descendants)for(let[e,i]of r)t(n,e,i)}const us={value:0,unit:`PERCENT`};function ds(e,t){return e?function(e,t){return e.unit===`PIXELS`?e.value:e.value/100*t}(e,t):null}function fs(e){return{value:e,unit:`PIXELS`}}function ps(e){return{value:e,unit:`PERCENT`}}function ms(e,t){return e.unit===`PIXELS`?fs(e.value*t):e}const hs=[],gs={};Object.freeze(hs),Object.freeze(gs);function P(e){return e&&e.length>0?e:hs}function _s(e){return e&&Object.keys(e).length>0?e:gs}function vs(e){let{fig:t}=e,n={rawNodeFields:_s(t.rawNodeFields),symbolOverrides:P(t.symbolOverrides),componentPropAssignments:P(t.componentPropAssignments),hiddenSlotAssignments:P(t.hiddenSlotAssignments),derivedSymbolData:P(t.derivedSymbolData)},r=P(e.editedFields),i=Object.keys(n).some(e=>n[e]!==t[e]);return!i&&r===e.editedFields?e:{...e,editedFields:r,fig:i?{...t,...n}:t}}function ys(){return{format:null,id:null,orderKey:null,editedFields:P(void 0),fig:{rawSize:null,rawTransform:null,rawNodeFields:_s(void 0),layout:null,symbolOverrides:P(void 0),componentPropAssignments:P(void 0),hiddenSlotAssignments:P(void 0),derivedSymbolData:P(void 0),derivedSymbolDataLayoutVersion:null,uniformScaleFactor:null}}}const bs=/* @__PURE__ */ `childIds.fills.strokes.effects.layoutGrids.guides.fillGeometry.strokeGeometry.textDecorationFills.textParagraphs.styleRuns.fontVariations.fontFeatures.dashPattern.connectorControlPoints.gridTemplateColumns.gridTemplateRows.componentPropertyDefinitions.componentPropertyReferences.componentPropertyAssignments.componentPropertyValues.symbolLinks.variantPropSpecs.boundVariables.variableBindingScales.variableAssignmentScales.variableModes.exportSettings.pluginData.pluginRelaunchData.deletedFrom`.split(`.`);function xs(e,t,n={}){let r={id:e(),type:t,name:function(e){let t=e.toLowerCase().replaceAll(`_`,` `);return t.charAt(0).toUpperCase()+t.slice(1)}(t),parentId:null,childIds:P(n.childIds),x:0,y:0,width:100,height:100,rotation:0,source:n.source?vs(n.source):ys(),derivedLayout:null,fills:n.fills?P(n.fills):t===`TEXT`?[{type:`SOLID`,color:vo,opacity:1,visible:!0}]:P(void 0),strokes:P(n.strokes),effects:P(n.effects),layoutGrids:P(n.layoutGrids),guides:P(n.guides),fillStyleId:null,strokeStyleId:null,textStyleId:null,effectStyleId:null,gridStyleId:null,sharedStyleType:null,opacity:1,cornerRadius:0,topLeftRadius:0,topRightRadius:0,bottomRightRadius:0,bottomLeftRadius:0,independentCorners:!1,cornerSmoothing:0,visible:!0,locked:!1,clipsContent:!1,text:``,fontSize:14,fontFamily:`Inter`,fontWeight:400,italic:!1,fontStyle:null,textAlignHorizontal:`LEFT`,textDirection:`AUTO`,textLanguage:null,leadingTrim:`NONE`,lineHeight:null,letterSpacing:us,layoutMode:`NONE`,layoutDirection:`AUTO`,layoutWrap:`NO_WRAP`,primaryAxisAlign:`MIN`,counterAxisAlign:`MIN`,primaryAxisSizing:`FIXED`,counterAxisSizing:`FIXED`,itemSpacing:0,counterAxisSpacing:0,paddingTop:0,paddingRight:0,paddingBottom:0,paddingLeft:0,blendMode:`PASS_THROUGH`,layoutPositioning:`AUTO`,layoutGrow:0,layoutAlignSelf:`AUTO`,vectorNetwork:null,handleMirroring:`NONE`,fillGeometry:P(n.fillGeometry),strokeGeometry:P(n.strokeGeometry),arcData:null,textAlignVertical:`TOP`,textAutoResize:`NONE`,textCase:`ORIGINAL`,textDecoration:`NONE`,textDecorationStyle:`SOLID`,textDecorationThickness:null,textDecorationFills:P(n.textDecorationFills),textDecorationSkipInk:!0,textUnderlineOffset:null,maxLines:null,textParagraphs:P(n.textParagraphs),listSpacing:0,paragraphSpacing:0,paragraphIndent:0,hangingList:!1,styleRuns:P(n.styleRuns),fontVariations:P(n.fontVariations),opticalSizeFromFontSize:!0,fontFeatures:P(n.fontFeatures),horizontalConstraint:`MIN`,verticalConstraint:`MIN`,strokeCap:`NONE`,strokeJoin:`MITER`,dashPattern:P(n.dashPattern),borderTopWeight:0,borderRightWeight:0,borderBottomWeight:0,borderLeftWeight:0,independentStrokeWeights:!1,strokeWeight:1,strokeAlign:t===`LINE`||t===`VECTOR`?`CENTER`:t===`TEXT`?`OUTSIDE`:`INSIDE`,strokeMiterLimit:4,minWidth:null,maxWidth:null,minHeight:null,maxHeight:null,targetAspectRatio:null,connectorStart:null,connectorEnd:null,connectorLineType:`ELBOWED`,connectorStartCap:`ROUND`,connectorEndCap:`ARROW_LINES`,connectorControlPoints:P(n.connectorControlPoints),connectorCurveHandles:null,connectorLabelPosition:null,isMask:!1,maskType:`ALPHA`,maskIsOutline:!1,gridTemplateColumns:P(n.gridTemplateColumns),gridTemplateRows:P(n.gridTemplateRows),gridColumnGap:0,gridRowGap:0,gridPosition:null,counterAxisAlignContent:`AUTO`,itemReverseZIndex:!1,strokesIncludedInLayout:!1,expanded:!0,textTruncation:`DISABLED`,autoRename:!0,pointCount:5,starInnerRadius:(3-Math.sqrt(5))/2,shapeWithTextType:`SQUARE`,slide:null,animation:null,keyframeTracks:{},timeline:null,motionPresets:[],shapeUserHeight:0,shapeTruncates:!1,componentId:null,instanceOverrides:n.instanceOverrides??{self:/* @__PURE__ */ new Map,descendants:/* @__PURE__ */ new Map},componentPropertyDefinitions:P(n.componentPropertyDefinitions),componentPropertyReferences:P(n.componentPropertyReferences),componentPropertyAssignments:_s(n.componentPropertyAssignments),componentPropertyValues:_s(n.componentPropertyValues),componentKey:null,sourceLibraryKey:null,publishId:null,overrideKey:null,sharedSymbolVersion:null,publishedVersion:null,librarySource:null,libraryLayerId:null,isPublishable:!1,isSymbolPublishable:!1,isExposedInstance:!1,symbolDescription:``,symbolLinks:P(n.symbolLinks),variantPropSpecs:P(n.variantPropSpecs),boundVariables:_s(n.boundVariables),variableBindingScales:_s(n.variableBindingScales),variableAssignmentScales:_s(n.variableAssignmentScales),componentScale:1,variableModes:_s(n.variableModes),exportSettings:P(n.exportSettings),status:null,pluginData:P(n.pluginData),pluginRelaunchData:P(n.pluginRelaunchData),internalOnly:!1,deletedFrom:P(n.deletedFrom),flipX:!1,flipY:!1,textPicture:null,derivedTextGlyphs:null,derivedTextHeight:null,textPathData:null,textPathBox:null,booleanOperation:void 0},i={...r,...n};for(let e of bs)Reflect.set(i,e,r[e]);return i.source=r.source,i}const Ss=/* @__PURE__ */ new Set([`GROUP`,`BOOLEAN_OPERATION`]),Cs=/* @__PURE__ */ new Set([`FRAME`,`COMPONENT`,`COMPONENT_SET`,`INSTANCE`,`SLIDE`]);function ws(e){return e.clipsContent&&Cs.has(e.type)}const Ts=/* @__PURE__ */ new Set([`CANVAS`,`FRAME`,`GROUP`,`BOOLEAN_OPERATION`,`SECTION`,`COMPONENT`,`COMPONENT_SET`,`INSTANCE`,`SLIDE`,`SLIDE_ROW`,`SLIDE_GRID`]);function Es(e,t){let n=[],r=e;for(;r&&(n.unshift(r),r.parentId);)r=t.getNode(r.parentId);let i=M.identity();for(let e of n){let t=ic(e);i=M.multiply(i,t)}return i}function ec(e){return{x:0,y:0,width:e.width,height:e.height}}function tc(e,t){return!e||e.id===t.rootId?M.identity():Es(e,t)}function nc(e,t,n){let r=M.invert(tc(n.getNode(t),n))??M.identity(),i=null;for(let t of e){let e=M.multiply(r,Es(t,n));i=po(i,lo(e,ec(t)))}return i?co(i):{x:0,y:0,width:0,height:0}}function rc(e,t){let n=Es(e,t),r=M.mapPoints(n,[0,0]);return{x:r[0],y:r[1]}}function ic(e,t=e){let n=M.translated(t.x,t.y);if((e.flipX||e.flipY)&&(n=M.multiply(n,M.scaled(e.flipX?-1:1,e.flipY?-1:1,e.width/2,e.height/2))),e.rotation){let t=function(e){return e.type===`LINE`?{x:0,y:0}:{x:e.width/2,y:e.height/2}}(e);n=M.multiply(n,M.rotated(e.rotation*Math.PI/180,t.x,t.y))}return n}function ac(e,t,n){let r=M.invert(n);if(!r)return null;let i=M.multiply(r,t),[a,o,,s,c]=i,l=e.flipX?-1:1,u=a*c-o*s<0?-l:l,d=Math.atan2(u*s,l*a)*180/Math.PI;Math.abs(d)<1e-9&&(d=0);let f={rotation:d,flipX:l<0,flipY:u<0},p=ic({...e,...f},{x:0,y:0});return{...f,x:i[2]-p[2],y:i[5]-p[5]}}function oc(e){return e[0]===1&&e[1]===0&&e[3]===0&&e[4]===1}function sc(e){let t={...e,color:{...e.color}};return e.gradientStops&&(t.gradientStops=e.gradientStops.map(Ec)),e.gradientTransform&&(t.gradientTransform={...e.gradientTransform}),e.imageTransform&&(t.imageTransform={...e.imageTransform}),e.filters&&(t.filters={...e.filters}),e.patternSpacing&&(t.patternSpacing={...e.patternSpacing}),e.noiseSize&&(t.noiseSize={...e.noiseSize}),cc(e,t),t}function cc(e,t){e.customEffectAssetRef&&(t.customEffectAssetRef={...e.customEffectAssetRef}),e.componentPropAssignments&&(t.componentPropAssignments=structuredClone(e.componentPropAssignments))}function lc(e){let t=sc(e);return e.dashPattern&&(t.dashPattern=[...e.dashPattern]),t}function uc(e){let t={...e,color:{...e.color},offset:{...e.offset}};return e.glass&&(t.glass={...e.glass}),e.noise&&(t.noise=structuredClone(e.noise)),e.texture&&(t.texture=structuredClone(e.texture)),e.shader&&(t.shader={...e.shader}),cc(e,t),e.progressive&&(t.progressive={startRadius:e.progressive.startRadius,startOffset:{...e.progressive.startOffset},endOffset:{...e.progressive.endOffset}}),t}function dc(e){let t={...e,style:{...e.style,fills:e.style.fills?e.style.fills.map(sc):void 0,textDecorationFills:e.style.textDecorationFills?e.style.textDecorationFills.map(sc):void 0,fontVariations:e.style.fontVariations?e.style.fontVariations.map(e=>({...e})):void 0,fontFeatures:e.style.fontFeatures?e.style.fontFeatures.map(e=>({...e})):void 0}};return e.style.hyperlink&&(t.style.hyperlink={...e.style.hyperlink}),e.style.lineHeight&&(t.style.lineHeight={...e.style.lineHeight}),e.style.letterSpacing&&(t.style.letterSpacing={...e.style.letterSpacing}),e.style.boundVariables&&(t.style.boundVariables={...e.style.boundVariables}),t}const fc=/* @__PURE__ */ new WeakMap;function pc(e,t){return fc.set(t,fc.get(e)??e),t}function mc(e){return e.map(sc)}function hc(e){return e.map(lc)}function gc(e){return e.map(uc)}function _c(e){return e.map(e=>({...e,color:e.color?{...e.color}:void 0}))}function vc(e){return e.map(dc)}function yc(e,t=e.loops.map(e=>[...e])){let n={windingRule:e.windingRule,loops:t};return e.fills&&(n.fills=mc(e.fills)),e.fillStyleId&&(n.fillStyleId=e.fillStyleId),n}function bc(e){return{vertices:e.vertices.map(e=>({...e})),segments:e.segments.map(e=>({...e,tangentStart:{...e.tangentStart},tangentEnd:{...e.tangentEnd}})),regions:e.regions.map(e=>yc(e))}}function xc(e){return e.map(e=>({windingRule:e.windingRule,commandsBlob:e.commandsBlob.slice()}))}function Sc(e,t,n,r,i,a=0,o=0){let s=e.slice(),c=new DataView(s.buffer,s.byteOffset,s.byteLength);return go(s,(e,s,l)=>{for(let e=0;e<s.length;e+=2){let u=s[e],d=s[e+1];c.setFloat32(l+e*4,t*u+n*d+a,!0),c.setFloat32(l+e*4+4,r*u+i*d+o,!0)}}),s}function Cc(e,t,n,r,i,a=0,o=0){return e.map(e=>({windingRule:e.windingRule,commandsBlob:Sc(e.commandsBlob,t,n,r,i,a,o)}))}function wc(e,t,n){return t===1&&n===1?xc(e):Cc(e,t,0,0,n)}function Tc(e,t){if(e!==void 0)return e.length>0?t(e):[]}function Ec(e){return{color:{...e.color},position:e.position}}function el(e){return e?.map(e=>({...e}))??[]}function tl(e){return e?e.map(e=>({...e,commandsBlob:new Uint8Array(e.commandsBlob),...e.emojiCodePoints?{emojiCodePoints:[...e.emojiCodePoints]}:{}})):null}function nl(e){return{...e,position:{...e.position}}}function rl(e,t,n=`deep`){var r;let{id:i,parentId:a,childIds:o,...s}=e;return n===`fig-import`?{...s,...t===null?{}:{componentId:t},source:ys(),boundVariables:{...e.boundVariables},variableBindingScales:{...e.variableBindingScales},variableAssignmentScales:{...e.variableAssignmentScales},variableModes:{...e.variableModes},instanceOverrides:Eo(e.instanceOverrides),componentPropertyAssignments:{...e.componentPropertyAssignments},componentPropertyValues:{...e.componentPropertyValues}}:{...s,...t===null?{}:{componentId:t},boundVariables:{...e.boundVariables},variableBindingScales:{...e.variableBindingScales},variableAssignmentScales:{...e.variableAssignmentScales},variableModes:{...e.variableModes},instanceOverrides:Eo(e.instanceOverrides),fills:Tc(e.fills,e=>pc(e,mc(e))),strokes:Tc(e.strokes,e=>pc(e,hc(e))),effects:Tc(e.effects,e=>pc(e,gc(e))),layoutGrids:Tc(e.layoutGrids,_c),guides:Tc(e.guides,e=>e.map(e=>({...e}))),styleRuns:Tc(e.styleRuns,e=>pc(e,vc(e))),source:t===null?structuredClone(e.source):ys(),dashPattern:Tc(e.dashPattern,e=>[...e]),fontVariations:Tc(e.fontVariations,e=>e.map(e=>({...e}))),lineHeight:e.lineHeight&&{...e.lineHeight},letterSpacing:{...e.letterSpacing},fontFeatures:Tc(e.fontFeatures,e=>e.map(e=>({...e}))),textParagraphs:Tc(e.textParagraphs,e=>e.map(e=>({...e}))),textDecorationFills:Tc(e.textDecorationFills,mc),fillGeometry:Tc(e.fillGeometry,xc),strokeGeometry:Tc(e.strokeGeometry,xc),gridTemplateColumns:el(e.gridTemplateColumns),gridTemplateRows:el(e.gridTemplateRows),componentPropertyDefinitions:function(e){return e?.map(e=>({...e,variantOptions:e.variantOptions?[...e.variantOptions]:void 0,preferredValues:e.preferredValues?[...e.preferredValues]:void 0,slotSettings:e.slotSettings?{...e.slotSettings}:void 0}))??[]}(e.componentPropertyDefinitions),componentPropertyReferences:el(e.componentPropertyReferences),componentPropertyAssignments:{...e.componentPropertyAssignments},symbolLinks:el(e.symbolLinks),variantPropSpecs:el(e.variantPropSpecs),pluginData:el(e.pluginData),pluginRelaunchData:el(e.pluginRelaunchData),exportSettings:el(e.exportSettings),deletedFrom:[],status:t===null?e.status:null,componentPropertyValues:{...e.componentPropertyValues},derivedLayout:e.derivedLayout?{...e.derivedLayout}:null,arcData:e.arcData?(r=e.arcData,{startingAngle:r.startingAngle,endingAngle:r.endingAngle,innerRadius:r.innerRadius}):null,vectorNetwork:e.vectorNetwork?bc(e.vectorNetwork):null,textPicture:e.textPicture?new Uint8Array(e.textPicture):null,derivedTextGlyphs:e.derivedTextGlyphs?pc(e.derivedTextGlyphs,tl(e.derivedTextGlyphs)??[]):null,textPathData:e.textPathData?structuredClone(e.textPathData):null,textPathBox:e.textPathBox?{...e.textPathBox}:null,gridPosition:e.gridPosition?{...e.gridPosition}:null,targetAspectRatio:e.targetAspectRatio?{...e.targetAspectRatio}:null,slide:structuredClone(e.slide),animation:structuredClone(e.animation),keyframeTracks:structuredClone(e.keyframeTracks),timeline:structuredClone(e.timeline),motionPresets:structuredClone(e.motionPresets),connectorStart:e.connectorStart?nl(e.connectorStart):null,connectorEnd:e.connectorEnd?nl(e.connectorEnd):null,connectorControlPoints:structuredClone(e.connectorControlPoints),connectorCurveHandles:structuredClone(e.connectorCurveHandles),connectorLabelPosition:e.connectorLabelPosition?{...e.connectorLabelPosition}:null}}function il(e,t){let n=[t.created?e.on(`node:created`,t.created):null,t.updated?e.on(`node:updated`,t.updated):null,t.previewUpdated?e.on(`node:previewUpdated`,t.previewUpdated):null,t.deleted?e.on(`node:deleted`,t.deleted):null,t.reparented?e.on(`node:reparented`,t.reparented):null,t.reordered?e.on(`node:reordered`,t.reordered):null].filter(e=>!!e);return()=>{for(let e of n)e()}}const al=[`x`,`y`,`rotation`,`flipX`,`flipY`],ol=[`width`,`height`],sl=[`layoutMode`,`layoutDirection`,`layoutWrap`,`primaryAxisAlign`,`counterAxisAlign`,`counterAxisAlignContent`,`primaryAxisSizing`,`counterAxisSizing`,`itemSpacing`,`counterAxisSpacing`,`paddingTop`,`paddingRight`,`paddingBottom`,`paddingLeft`,`strokesIncludedInLayout`,`gridTemplateColumns`,`gridTemplateRows`,`gridColumnGap`,`gridRowGap`],cl=[`minWidth`,`maxWidth`,`minHeight`,`maxHeight`,`targetAspectRatio`],ll=/* @__PURE__ */ new Set([...al,...ol,...sl,`layoutPositioning`,`layoutGrow`,`layoutAlignSelf`,`horizontalConstraint`,`verticalConstraint`,`gridPosition`,...cl]),ul={r:117/255,g:117/255,b:117/255,a:1},dl={family:`Inter`,weight:500};function fl(e=ul){return{type:`SOLID`,color:{...e},opacity:1,visible:!0,weight:4,align:`CENTER`,cap:`ROUND`,join:`ROUND`}}function pl(e,t){let n=e.getChildren(t.id);if(n.length!==3)return null;let[r,i,a]=n;return r.type!==`VECTOR`||a.type!==`TEXT`?null:{line:r,labelBackground:i,label:a}}const ml={complete:(e,t)=>pl(e,t)!==null,text:(e,t)=>pl(e,t)?.label,rotates:!1,resizes:!1,namedByText:!1,textSelection:`all`};function hl(e,t=1){return{type:`SOLID`,color:{...e},opacity:t,visible:!0}}function gl(e,t,n={}){return{line:e.createNode(`VECTOR`,t.id,{name:`Line`,vectorNetwork:{vertices:[],segments:[],regions:[]},fills:[],strokes:[fl()],strokeWeight:4,cornerRadius:24,...n.line}),labelBackground:e.createNode(`RECTANGLE`,t.id,{name:`Label background`,fills:[hl({r:1,g:1,b:1,a:1})],cornerRadius:3,visible:!1,...n.labelBackground}),label:e.createNode(`TEXT`,t.id,{name:`Label`,text:``,fontFamily:dl.family,fontWeight:dl.weight,fontSize:16,lineHeight:fs(24),textAlignHorizontal:`CENTER`,textAutoResize:`WIDTH_AND_HEIGHT`,fills:[hl(vo)],visible:!1,...n.label})}}function _l(e,t){let n=function(e,t){let n=pl(e,t)?.line,r=n?.vectorNetwork?.vertices??[],i=r.at(0),a=r.at(-1);return n&&i&&a?{line:n,start:i,end:a}:null}(e,t);if(!n)return null;let r=e=>({x:t.x+n.line.x+e.x,y:t.y+n.line.y+e.y});return{start:r(n.start),end:r(n.end)}}const vl={small:{fontSize:16,tracking:-1.1},medium:{fontSize:24,tracking:-1.9},large:{fontSize:40,tracking:-2.2},extraLarge:{fontSize:64,tracking:-2.2},huge:{fontSize:96,tracking:-2.3}},yl={simple:{fontFamily:`Inter`,fontWeight:500,tracked:!0},bookish:{fontFamily:`Merriweather`,fontWeight:400,tracked:!0},technical:{fontFamily:`Roboto Mono`,fontWeight:500,tracked:!0},scribbled:{fontFamily:`Figma Hand`,fontWeight:400,tracked:!1}};function bl(e,t=`simple`){let{fontSize:n,tracking:r}=vl[e],i=yl[t].tracked;return{fontSize:n,lineHeight:ps(150),letterSpacing:ps(i?r:0)}}function xl(e,t){return Math.min(24,t*.25,e*.25)}function Sl(e){return e>=300}function Cl(e,t){let n=4*t/e;return[t/2+n,8+n]}const wl=(e,t)=>{let n=Math.round(e/Math.SQRT2),r=(e-n)/2,i=(t-t*Math.sqrt(1-(n/e)**2))/2;return[r,i,r,i]},Tl={SQUARE:(e,t,n)=>[n,n,n,n],ROUNDED_RECTANGLE:(e,t,n)=>{let r=Sl(e)?n*2:n;return[r,r,r,r]},ELLIPSE:wl,SUMMING_JUNCTION:wl,OR:wl,DIAMOND:(e,t)=>[e/4+4,t/4+4,e/4+4,t/4+4],TRIANGLE_UP:(e,t)=>{let[n,r]=Cl(e,t);return[e/4,n,e/4,r]},TRIANGLE_DOWN:(e,t)=>{let[n,r]=Cl(e,t);return[e/4,r,e/4,n]},PARALLELOGRAM_RIGHT:(e,t,n)=>[13*e/62+6,n,13*e/62+6,n],PARALLELOGRAM_LEFT:(e,t,n)=>[13*e/62+6,n,13*e/62+6,n],ENG_DATABASE:(e,t,n)=>[n,xl(e,t)*2+n,n,xl(e,t)],ENG_QUEUE:(e,t,n)=>[24,n,64,n],ENG_FILE:(e,t,n)=>[n,64,n,64],ENG_FOLDER:(e,t,n)=>[n,60,n,n],TRAPEZOID:(e,t,n)=>[16*e/121,n,16*e/121,n],HEXAGON:(e,t,n)=>[8*e/121,n,8*e/121,n],PREDEFINED_PROCESS:e=>Sl(e)?[48,24,48,24]:[32,16,32,16],INTERNAL_STORAGE:e=>Sl(e)?[40,40,24,24]:[24,24,16,16],SHIELD:(e,t,n)=>[n,t*.075,n,t*.1977],DOCUMENT_SINGLE:(e,t,n)=>[n,n,n,28],DOCUMENT_MULTIPLE:(e,t,n)=>[32,n,n,28],MANUAL_INPUT:(e,t,n)=>[n,24,n,n],CHEVRON:(e,t,n)=>[43,n,43,n],PENTAGON:(e,t)=>[e*.115,t*.27403,e*.115,t*.08454],OCTAGON:(e,t)=>[e*.11466,t*.1193,e*.11466,t*.1193],STAR:(e,t)=>[e*.19531,t*.3028,e*.19531,t*.109],PLUS:(e,t,n)=>[n,t*5/18,n,t*5/18],ARROW_LEFT:(e,t,n)=>[54,t*.25465,n,t*.25465],ARROW_RIGHT:(e,t,n)=>[n,t*.25465,54,t*.25465],SPEECH_BUBBLE:(e,t,n)=>[n,n,n,n+Math.min(32,Math.min(e,t)/8)]};function El(e,t,n){let[r,i,a,o]=Tl[e](t,n,function(e,t){return Math.min(e,t)<100?8:16}(t,n)),s=eu(r,a,t),c=eu(i,o,n);return{x:s,y:c,width:Math.max(0,t-s-a),height:Math.max(0,n-c-o)}}function eu(e,t,n){return e+t<=n?e:n*e/(e+t)}const tu={type:`SOLID`,color:{...vo},opacity:.8,visible:!0},nu={textAutoResize:`HEIGHT`,layoutAlignSelf:`STRETCH`};function ru(e,t,n){let r=El(e,t,n);return{layoutMode:`VERTICAL`,primaryAxisAlign:`CENTER`,counterAxisAlign:`CENTER`,primaryAxisSizing:`FIXED`,counterAxisSizing:`FIXED`,itemSpacing:0,paddingTop:r.y,paddingRight:Math.max(0,t-r.x-r.width),paddingBottom:Math.max(0,n-r.y-r.height),paddingLeft:r.x,clipsContent:!1,...e===`ROUNDED_RECTANGLE`?{cornerRadius:.4*Math.min(t,n)}:{}}}function iu(e,t){if(t.type!==`SHAPE_WITH_TEXT`)return null;let n=e.getChildren(t.id);if(n.length!==1)return null;let[r]=n;return r.type===`TEXT`?r:null}const au={complete:(e,t)=>iu(e,t)!==null,text:(e,t)=>iu(e,t)??void 0,rotates:!0,resizes:!0,namedByText:!0,textSelection:`all`,sized:({height:e},t)=>e===void 0||e===t.height?{}:{shapeUserHeight:e,shapeTruncates:!0}};function ou(e,t,n={}){let r=El(t.shapeWithTextType,t.width,t.height),i={name:`Text`,fontFamily:yl.simple.fontFamily,fontWeight:yl.simple.fontWeight,...bl(`small`),textAlignHorizontal:`CENTER`,textAlignVertical:`TOP`,fills:[{...tu,color:{...tu.color}}],...nu};return e.createNode(`TEXT`,t.id,{...i,x:r.x,y:r.y,width:r.width,height:ds(i.lineHeight??null,i.fontSize??0)??void 0,text:``,...n})}const su={lang:void 0,message:void 0,abortEarly:void 0,abortPipeEarly:void 0};/* @__NO_SIDE_EFFECTS__ */
function cu(e){return e?{lang:e?.lang??void 0,message:e?.message,abortEarly:e?.abortEarly??void 0,abortPipeEarly:e?.abortPipeEarly??void 0}:su}/* @__NO_SIDE_EFFECTS__ */
function lu(e){let t=typeof e;return t===`string`?`"${e}"`:t===`number`||t===`bigint`||t===`boolean`?`${e}`:t===`object`||t===`function`?(e&&Object.getPrototypeOf(e)?.constructor?.name)??`null`:t}function F(e,t,n,r,i){let a=i&&`input`in i?i.input:n.value,o=i?.expected??e.expects??null,s=i?.received??/* @__PURE__ */ lu(a),c={kind:e.kind,type:e.type,input:a,expected:o,received:s,message:`Invalid ${t}: ${o?`Expected ${o} but r`:`R`}eceived ${s}`,requirement:e.requirement,path:i?.path,issues:i?.issues,lang:r.lang,abortEarly:r.abortEarly,abortPipeEarly:r.abortPipeEarly},l=e.kind===`schema`,u=i?.message??e.message??(e.reference,c.lang,void 0)??(l?(c.lang,void 0):null)??r.message??(c.lang,void 0);u!==void 0&&(c.message=typeof u==`function`?u(c):u),l&&(n.typed=!1),n.issues?n.issues.push(c):n.issues=[c]}/* @__NO_SIDE_EFFECTS__ */
function uu(e,t){return Object.prototype.hasOwnProperty.call(e,t)&&t!==`__proto__`&&t!==`prototype`&&t!==`constructor`}/* @__NO_SIDE_EFFECTS__ */
function du(e,t){let n=[...new Set(e)];return n.length>1?`(${n.join(` ${t} `)})`:n[0]??`never`}function fu(e){return e[`~standard`]={version:1,vendor:`valibot`,validate:t=>e[`~run`]({value:t},/* @__PURE__ */ cu())},e}var pu=class extends Error{constructor(e){super(e[0].message),this.name=`ValiError`,this.issues=e}};/* @__NO_SIDE_EFFECTS__ */
function mu(e,t){return{kind:`validation`,type:`check`,reference:mu,async:!1,expects:null,requirement:e,message:t,"~run"(e,t){return e.typed&&!this.requirement(e.value)&&F(this,`input`,e,t),e}}}/* @__NO_SIDE_EFFECTS__ */
function hu(e){return{kind:`validation`,type:`finite`,reference:hu,async:!1,expects:null,requirement:Number.isFinite,message:e,"~run"(e,t){return e.typed&&!this.requirement(e.value)&&F(this,`finite`,e,t),e}}}/* @__NO_SIDE_EFFECTS__ */
function gu(e,t){return{kind:`validation`,type:`gt_value`,reference:gu,async:!1,expects:`>${e instanceof Date?e.toJSON():/* @__PURE__ */ lu(e)}`,requirement:e,message:t,"~run"(e,t){return e.typed&&!(e.value>this.requirement)&&F(this,`value`,e,t,{received:e.value instanceof Date?e.value.toJSON():/* @__PURE__ */ lu(e.value)}),e}}}/* @__NO_SIDE_EFFECTS__ */
function _u(e){return{kind:`validation`,type:`integer`,reference:_u,async:!1,expects:null,requirement:Number.isInteger,message:e,"~run"(e,t){return e.typed&&!this.requirement(e.value)&&F(this,`integer`,e,t),e}}}/* @__NO_SIDE_EFFECTS__ */
function vu(e,t){return{kind:`validation`,type:`length`,reference:vu,async:!1,expects:`${e}`,requirement:e,message:t,"~run"(e,t){return e.typed&&e.value.length!==this.requirement&&F(this,`length`,e,t,{received:`${e.value.length}`}),e}}}/* @__NO_SIDE_EFFECTS__ */
function yu(e,t){return{kind:`validation`,type:`max_length`,reference:yu,async:!1,expects:`<=${e}`,requirement:e,message:t,"~run"(e,t){return e.typed&&e.value.length>this.requirement&&F(this,`length`,e,t,{received:`${e.value.length}`}),e}}}/* @__NO_SIDE_EFFECTS__ */
function bu(e,t){return{kind:`validation`,type:`max_value`,reference:bu,async:!1,expects:`<=${e instanceof Date?e.toJSON():/* @__PURE__ */ lu(e)}`,requirement:e,message:t,"~run"(e,t){return e.typed&&!(e.value<=this.requirement)&&F(this,`value`,e,t,{received:e.value instanceof Date?e.value.toJSON():/* @__PURE__ */ lu(e.value)}),e}}}/* @__NO_SIDE_EFFECTS__ */
function xu(e,t){return{kind:`validation`,type:`min_length`,reference:xu,async:!1,expects:`>=${e}`,requirement:e,message:t,"~run"(e,t){return e.typed&&e.value.length<this.requirement&&F(this,`length`,e,t,{received:`${e.value.length}`}),e}}}/* @__NO_SIDE_EFFECTS__ */
function Su(e,t){return{kind:`validation`,type:`min_value`,reference:Su,async:!1,expects:`>=${e instanceof Date?e.toJSON():/* @__PURE__ */ lu(e)}`,requirement:e,message:t,"~run"(e,t){return e.typed&&!(e.value>=this.requirement)&&F(this,`value`,e,t,{received:e.value instanceof Date?e.value.toJSON():/* @__PURE__ */ lu(e.value)}),e}}}/* @__NO_SIDE_EFFECTS__ */
function Cu(e){return{kind:`validation`,type:`non_empty`,reference:Cu,async:!1,expects:`!0`,message:e,"~run"(e,t){return e.typed&&e.value.length===0&&F(this,`length`,e,t,{received:`0`}),e}}}/* @__NO_SIDE_EFFECTS__ */
function wu(e,t){return{kind:`transformation`,type:`parse_json`,reference:wu,config:e,message:t,async:!1,"~run"(e,t){try{e.value=JSON.parse(e.value,this.config?.reviver)}catch(n){if(n instanceof Error)F(this,`JSON`,e,t,{received:`"${n.message}"`}),e.typed=!1;else throw n}return e}}}/* @__NO_SIDE_EFFECTS__ */
function Tu(e,t){return{kind:`validation`,type:`regex`,reference:Tu,async:!1,expects:`${e}`,requirement:e,message:t,"~run"(e,t){return e.typed&&!this.requirement.test(e.value)&&F(this,`format`,e,t),e}}}/* @__NO_SIDE_EFFECTS__ */
function Eu(e){return{kind:`transformation`,type:`transform`,reference:Eu,async:!1,operation:e,"~run"(e){return e.value=this.operation(e.value),e}}}/* @__NO_SIDE_EFFECTS__ */
function ed(){return{kind:`transformation`,type:`trim`,reference:ed,async:!1,"~run"(e){return e.value=e.value.trim(),e}}}/* @__NO_SIDE_EFFECTS__ */
function td(e,t,n){return typeof e.fallback==`function`?e.fallback(t,n):e.fallback}/* @__NO_SIDE_EFFECTS__ */
function nd(e,t){return fu({...e,fallback:t,"~run"(t,n){let r=e[`~run`](t,n);return r.issues?{typed:!0,value:/* @__PURE__ */ td(this,r,n)}:r}})}/* @__NO_SIDE_EFFECTS__ */
function rd(e,t,n){return typeof e.default==`function`?e.default(t,n):e.default}/* @__NO_SIDE_EFFECTS__ */
function I(e,t){return fu({kind:`schema`,type:`array`,reference:I,expects:`Array`,async:!1,item:e,message:t,"~run"(e,t){let n=e.value;if(Array.isArray(n)){e.typed=!0,e.value=[];for(let r=0;r<n.length;r++){let i=n[r],a=this.item[`~run`]({value:i},t);if(a.issues){let o={type:`array`,origin:`value`,input:n,key:r,value:i};for(let t of a.issues)t.path?t.path.unshift(o):t.path=[o],e.issues?.push(t);if(e.issues||=a.issues,t.abortEarly){e.typed=!1;break}}a.typed||(e.typed=!1),e.value.push(a.value)}}else F(this,`type`,e,t);return e}})}/* @__NO_SIDE_EFFECTS__ */
function id(e){return fu({kind:`schema`,type:`bigint`,reference:id,expects:`bigint`,async:!1,message:e,"~run"(e,t){return typeof e.value==`bigint`?e.typed=!0:F(this,`type`,e,t),e}})}/* @__NO_SIDE_EFFECTS__ */
function ad(e){return fu({kind:`schema`,type:`boolean`,reference:ad,expects:`boolean`,async:!1,message:e,"~run"(e,t){return typeof e.value==`boolean`?e.typed=!0:F(this,`type`,e,t),e}})}/* @__NO_SIDE_EFFECTS__ */
function od(e,t){return fu({kind:`schema`,type:`custom`,reference:od,expects:`unknown`,async:!1,check:e,message:t,"~run"(e,t){return this.check(e.value)?e.typed=!0:F(this,`type`,e,t),e}})}/* @__NO_SIDE_EFFECTS__ */
function sd(e){return fu({kind:`schema`,type:`lazy`,reference:sd,expects:`unknown`,async:!1,getter:e,"~run"(e,t){return this.getter(e.value)[`~run`](e,t)}})}/* @__NO_SIDE_EFFECTS__ */
function cd(e,t){return fu({kind:`schema`,type:`literal`,reference:cd,expects:/* @__PURE__ */ lu(e),async:!1,literal:e,message:t,"~run"(e,t){return/* @__PURE__ */ function(e,t){return e===t||Number.isNaN(e)&&Number.isNaN(t)}(e.value,this.literal)?e.typed=!0:F(this,`type`,e,t),e}})}/* @__NO_SIDE_EFFECTS__ */
function L(e,t){return fu({kind:`schema`,type:`loose_object`,reference:L,expects:`Object`,async:!1,entries:e,message:t,"~run"(e,t){let n=e.value;if(n&&typeof n==`object`){e.typed=!0,e.value={};for(let r in this.entries){let i=this.entries[r],a=r in n;if(a||(i.type===`exact_optional`||i.type===`optional`||i.type===`nullish`)&&i.default!==void 0){let o=a?n[r]:/* @__PURE__ */ rd(i),s=i[`~run`]({value:o},t);if(s.issues){let i={type:`object`,origin:`value`,input:n,key:r,value:o};for(let t of s.issues)t.path?t.path.unshift(i):t.path=[i],e.issues?.push(t);if(e.issues||=s.issues,t.abortEarly){e.typed=!1;break}}s.typed||(e.typed=!1),e.value[r]=s.value}else if(i.fallback!==void 0)e.value[r]=/* @__PURE__ */ td(i);else if(i.type!==`exact_optional`&&i.type!==`optional`&&i.type!==`nullish`&&(F(this,`key`,e,t,{input:void 0,expected:`"${r}"`,path:[{type:`object`,origin:`key`,input:n,key:r,value:n[r]}]}),t.abortEarly))break}if(!e.issues||!t.abortEarly)for(let t in n)/* @__PURE__ */ uu(n,t)&&!Object.prototype.hasOwnProperty.call(this.entries,t)&&(e.value[t]=n[t])}else F(this,`type`,e,t);return e}})}/* @__NO_SIDE_EFFECTS__ */
function ld(e,t){return fu({kind:`schema`,type:`nullable`,reference:ld,expects:`(${e.expects} | null)`,async:!1,wrapped:e,default:t,"~run"(e,t){return e.value===null&&(this.default!==void 0&&(e.value=/* @__PURE__ */ rd(this,e,t)),e.value===null)?(e.typed=!0,e):this.wrapped[`~run`](e,t)}})}/* @__NO_SIDE_EFFECTS__ */
function R(e){return fu({kind:`schema`,type:`number`,reference:R,expects:`number`,async:!1,message:e,"~run"(e,t){return typeof e.value==`number`&&!isNaN(e.value)?e.typed=!0:F(this,`type`,e,t),e}})}/* @__NO_SIDE_EFFECTS__ */
function z(e,t){return fu({kind:`schema`,type:`object`,reference:z,expects:`Object`,async:!1,entries:e,message:t,"~run"(e,t){let n=e.value;if(n&&typeof n==`object`){e.typed=!0,e.value={};for(let r in this.entries){let i=this.entries[r],a=r in n;if(a||(i.type===`exact_optional`||i.type===`optional`||i.type===`nullish`)&&i.default!==void 0){let o=a?n[r]:/* @__PURE__ */ rd(i),s=i[`~run`]({value:o},t);if(s.issues){let i={type:`object`,origin:`value`,input:n,key:r,value:o};for(let t of s.issues)t.path?t.path.unshift(i):t.path=[i],e.issues?.push(t);if(e.issues||=s.issues,t.abortEarly){e.typed=!1;break}}s.typed||(e.typed=!1),e.value[r]=s.value}else if(i.fallback!==void 0)e.value[r]=/* @__PURE__ */ td(i);else if(i.type!==`exact_optional`&&i.type!==`optional`&&i.type!==`nullish`&&(F(this,`key`,e,t,{input:void 0,expected:`"${r}"`,path:[{type:`object`,origin:`key`,input:n,key:r,value:n[r]}]}),t.abortEarly))break}}else F(this,`type`,e,t);return e}})}/* @__NO_SIDE_EFFECTS__ */
function B(e,t){return fu({kind:`schema`,type:`optional`,reference:B,expects:`(${e.expects} | undefined)`,async:!1,wrapped:e,default:t,"~run"(e,t){return e.value===void 0&&(this.default!==void 0&&(e.value=/* @__PURE__ */ rd(this,e,t)),e.value===void 0)?(e.typed=!0,e):this.wrapped[`~run`](e,t)}})}/* @__NO_SIDE_EFFECTS__ */
function V(e,t){return fu({kind:`schema`,type:`picklist`,reference:V,expects:/* @__PURE__ */ du(e.map(lu),`|`),async:!1,options:e,message:t,"~run"(e,t){return this.options.includes(e.value)?e.typed=!0:F(this,`type`,e,t),e}})}/* @__NO_SIDE_EFFECTS__ */
function ud(e,t,n){return fu({kind:`schema`,type:`record`,reference:ud,expects:`Object`,async:!1,key:e,value:t,message:n,"~run"(e,t){let n=e.value;if(n&&typeof n==`object`){e.typed=!0,e.value={};for(let r in n)if(/* @__PURE__ */ uu(n,r)){let i=n[r],a=this.key[`~run`]({value:r},t);if(a.issues){let o={type:`object`,origin:`key`,input:n,key:r,value:i};for(let t of a.issues)t.path=[o],e.issues?.push(t);if(e.issues||=a.issues,t.abortEarly){e.typed=!1;break}}let o=this.value[`~run`]({value:i},t);if(o.issues){let a={type:`object`,origin:`value`,input:n,key:r,value:i};for(let t of o.issues)t.path?t.path.unshift(a):t.path=[a],e.issues?.push(t);if(e.issues||=o.issues,t.abortEarly){e.typed=!1;break}}a.typed&&o.typed||(e.typed=!1),a.typed&&(e.value[a.value]=o.value)}}else F(this,`type`,e,t);return e}})}/* @__NO_SIDE_EFFECTS__ */
function H(e){return fu({kind:`schema`,type:`string`,reference:H,expects:`string`,async:!1,message:e,"~run"(e,t){return typeof e.value==`string`?e.typed=!0:F(this,`type`,e,t),e}})}/* @__NO_SIDE_EFFECTS__ */
function dd(e){let t;if(e)for(let n of e)if(t)for(let e of n.issues)t.push(e);else t=n.issues;return t}/* @__NO_SIDE_EFFECTS__ */
function fd(e,t){return fu({kind:`schema`,type:`union`,reference:fd,expects:/* @__PURE__ */ du(e.map(e=>e.expects),`|`),async:!1,options:e,message:t,"~run"(e,t){let n,r,i;for(let a of this.options){let o=a[`~run`]({value:e.value},t);if(o.typed){if(o.issues)r?r.push(o):r=[o];else{n=o;break}}else i?i.push(o):i=[o]}if(n)return n;if(r){if(r.length===1)return r[0];F(this,`type`,e,t,{issues:/* @__PURE__ */ dd(r)}),e.typed=!0}else if(i?.length===1)return i[0];else F(this,`type`,e,t,{issues:/* @__PURE__ */ dd(i)});return e}})}/* @__NO_SIDE_EFFECTS__ */
function pd(){return fu({kind:`schema`,type:`unknown`,reference:pd,expects:`unknown`,async:!1,"~run"(e){return e.typed=!0,e}})}function md(e,t,n){let r=e[`~run`]({value:t},/* @__PURE__ */ cu(n));if(r.issues)throw new pu(r.issues);return r.value}/* @__NO_SIDE_EFFECTS__ */
function U(...e){return fu({...e[0],pipe:e,"~run"(t,n){for(let r of e)if(r.kind!==`metadata`){if(t.issues&&(r.kind===`schema`||r.kind===`transformation`)){t.typed=!1;break}t.issues&&(n.abortEarly||n.abortPipeEarly)||(t=r[`~run`](t,n))}return t}})}/* @__NO_SIDE_EFFECTS__ */
function W(e,t,n){let r=e[`~run`]({value:t},/* @__PURE__ */ cu(n));return{typed:r.typed,success:!r.issues,output:r.value,issues:r.issues}}function G(e,t,n){let r=/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ wu(),n);return{key:e,role:t,decode(e){if(e==null)return;let t=/* @__PURE__ */ W(r,e);return t.success?t.output:void 0},encode:e=>JSON.stringify(e)}}function hd(e,t,n){let r=/* @__PURE__ */ V(n);return{key:e,role:t,decode(e){if(e==null)return;let t=/* @__PURE__ */ W(r,e);return t.success?t.output:void 0},encode:e=>e}}function gd(e,t){return e.pluginId===`open-pencil`&&e.key===t.key}function _d(e,t){return t.decode(e?.find(e=>gd(e,t))?.value)}function vd(e,t){return(e??[]).flatMap(e=>{if(!gd(e,t))return[];let n=t.decode(e.value);return n===void 0?[]:[n]})}function yd(e,t){return{pluginId:`open-pencil`,key:e.key,value:e.encode(t)}}function bd(e,t){return e.filter(e=>!t.some(t=>gd(e,t)))}function xd(e,t,n){return[...bd(e,[t]),...n.map(e=>yd(t,e))]}const Sd=[`button`,`textField`,`textarea`,`numberField`,`toggle`,`switch`,`checkbox`,`radio`,`radioGroup`,`toggleGroup`,`slider`,`progress`,`tabs`,`tab`,`collapsible`,`accordion`,`popover`,`tooltip`,`hoverCard`,`dropdownMenu`,`select`,`dialog`],Cd={id:`disabled`,type:`boolean`,required:!1},wd={id:`invalid`,type:`boolean`,required:!1},Td={values:[{id:`value`,type:`text`,required:!0},{id:`filled`,type:`boolean`,required:!1},Cd,wd],parts:[]},Ed={id:`open`,type:`boolean`,required:!1},ef={values:[Ed,Cd],parts:[{id:`trigger`,required:!0},{id:`content`,required:!0}]},tf={button:{values:[Cd],parts:[]},textField:Td,textarea:Td,numberField:{values:[{id:`value`,type:`number`,required:!1},{id:`text`,type:`text`,required:!0},Cd,wd],parts:[{id:`increment`,required:!1},{id:`decrement`,required:!1}]},toggle:{values:[{id:`value`,type:`boolean`,required:!0},Cd],parts:[]},switch:{values:[{id:`value`,type:`boolean`,required:!0},Cd,wd],parts:[{id:`thumb`,required:!1}]},checkbox:{values:[{id:`value`,type:`boolean`,required:!0},Cd,wd],parts:[{id:`indicator`,required:!1}]},radio:{values:[{id:`value`,type:`boolean`,required:!0},Cd,wd],parts:[{id:`indicator`,required:!1}]},radioGroup:{values:[Cd,wd],parts:[{id:`items`,required:!0,items:!0,children:`item`}]},toggleGroup:{values:[Cd],parts:[{id:`items`,required:!0,items:!0,children:`item`}]},slider:{values:[{id:`value`,type:`number`,required:!1},Cd],parts:[{id:`track`,required:!0},{id:`range`,required:!1},{id:`thumb`,required:!0}]},tabs:{values:[{id:`value`,type:`choice`,required:!1}],parts:[{id:`list`,required:!0,items:!0,children:`trigger`},{id:`panels`,required:!1,children:`content`}]},tab:{values:[{id:`value`,type:`boolean`,required:!0},{id:`disabled`,type:`boolean`,required:!1}],parts:[]},progress:{values:[{id:`value`,type:`number`,required:!1}],parts:[{id:`track`,required:!1},{id:`indicator`,required:!0}]},collapsible:{values:[{id:`open`,type:`boolean`,required:!1},Cd],parts:[{id:`header`,required:!1},{id:`trigger`,required:!0},{id:`content`,required:!0}]},accordion:{values:[Cd],parts:[{id:`items`,required:!0,items:!0,children:`item`}]},popover:ef,tooltip:ef,hoverCard:ef,dropdownMenu:{values:ef.values,parts:[{id:`trigger`,required:!0},{id:`content`,required:!0,children:`item`}]},select:{values:[Ed,{id:`value`,type:`text`,required:!1},Cd],parts:[{id:`trigger`,required:!0},{id:`content`,required:!0,children:`item`},{id:`viewport`,required:!1,children:`item`}]},dialog:{values:ef.values,parts:[...ef.parts,{id:`title`,required:!1,recommended:!0},{id:`description`,required:!1}]}},nf=[`group`,`label`,`separator`],rf=/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu()),af=/* @__PURE__ */ z({x:rf,y:rf}),of=/* @__PURE__ */ z({r:rf,g:rf,b:rf,a:rf}),sf=[`DOCUMENT`,`SRGB`,`DISPLAY_P3_V4`],cf=/* @__PURE__ */ V(sf),lf=[`fontFamily`,`fontSize`,`fontStyle`,`fontWeight`,`letterSpacing`,`lineHeight`,`paragraphSpacing`,`paragraphIndent`],uf=[`IN_CUBIC`,`OUT_CUBIC`,`INOUT_CUBIC`,`LINEAR`,`IN_BACK_CUBIC`,`OUT_BACK_CUBIC`,`INOUT_BACK_CUBIC`,`CUSTOM_CUBIC`,`SPRING`,`GENTLE_SPRING`,`CUSTOM_SPRING`,`SPRING_PRESET_ONE`,`SPRING_PRESET_TWO`,`SPRING_PRESET_THREE`,`HOLD`,`EASE_IN`],df=[`add`,`subtract`,`multiply`,`divide`,`negate`,`equal`,`notEqual`,`less`,`lessOrEqual`,`greater`,`greaterOrEqual`,`and`,`or`,`not`,`text`,`truthy`,`if`],ff=[`ALL_SCOPES`,`TEXT_CONTENT`,`CORNER_RADIUS`,`WIDTH_HEIGHT`,`GAP`,`ALL_FILLS`,`FRAME_FILL`,`SHAPE_FILL`,`TEXT_FILL`,`STROKE`,`STROKE_FLOAT`,`EFFECT_FLOAT`,`EFFECT_COLOR`,`OPACITY`,`FONT_STYLE`,`FONT_FAMILY`,`FONT_SIZE`,`LINE_HEIGHT`,`LETTER_SPACING`,`PARAGRAPH_SPACING`,`PARAGRAPH_INDENT`,`FONT_VARIATIONS`,`TRANSFORM`],pf=[`WEB`,`ANDROID`,`iOS`],mf=[`none`,`px`,`rem`,`%`,`ms`,`s`,`deg`],hf=/^[A-Za-z_][\w-]*$/,gf=/* @__PURE__ */ z({aliasId:/* @__PURE__ */ H()}),_f=/* @__PURE__ */ z({expression:/* @__PURE__ */ cd(`COMPOSE_COLOR`),color:/* @__PURE__ */ fd([gf,of]),opacity:/* @__PURE__ */ fd([gf,rf])}),vf=/* @__PURE__ */ z({x1:rf,y1:rf,x2:rf,y2:rf}),yf=/* @__PURE__ */ U(rf,/* @__PURE__ */ Su(0)),bf=/* @__PURE__ */ z({easing:/* @__PURE__ */ V(uf),bezier:/* @__PURE__ */ B(vf),spring:/* @__PURE__ */ B(/* @__PURE__ */ z({stiffness:yf,damping:yf,mass:/* @__PURE__ */ U(rf,/* @__PURE__ */ gu(0)),type:/* @__PURE__ */ B(/* @__PURE__ */ V([`NORMALIZED`,`PHYSICAL`])),platform:/* @__PURE__ */ B(/* @__PURE__ */ V([`IOS_WEB`,`ANDROID`]))}))}),xf=/* @__PURE__ */ z({propertyId:/* @__PURE__ */ H(),on:/* @__PURE__ */ B(/* @__PURE__ */ H()),off:/* @__PURE__ */ B(/* @__PURE__ */ H())}),Sf=/* @__PURE__ */ U(/* @__PURE__ */ z({min:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu()),max:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu()),step:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu()),default:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu())}),/* @__PURE__ */ mu(e=>e.max>e.min&&e.step>0,`A number value needs max above min and a positive step`)),Cf={rest:/* @__PURE__ */ B(/* @__PURE__ */ H()),hover:/* @__PURE__ */ B(/* @__PURE__ */ H()),pressed:/* @__PURE__ */ B(/* @__PURE__ */ H()),focus:/* @__PURE__ */ B(/* @__PURE__ */ H()),disabled:/* @__PURE__ */ B(/* @__PURE__ */ H()),invalid:/* @__PURE__ */ B(/* @__PURE__ */ H())},wf=/* @__PURE__ */ z({propertyId:/* @__PURE__ */ H(),...Cf}),Tf=/* @__PURE__ */ U(/* @__PURE__ */ z({kind:/* @__PURE__ */ V(Sd),booleans:/* @__PURE__ */ ud(/* @__PURE__ */ H(),xf),texts:/* @__PURE__ */ B(/* @__PURE__ */ ud(/* @__PURE__ */ H(),/* @__PURE__ */ z({propertyId:/* @__PURE__ */ H()})),{}),numbers:/* @__PURE__ */ ud(/* @__PURE__ */ H(),Sf),parts:/* @__PURE__ */ ud(/* @__PURE__ */ H(),/* @__PURE__ */ H()),states:/* @__PURE__ */ B(wf),transition:/* @__PURE__ */ B(/* @__PURE__ */ z({duration:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu(),/* @__PURE__ */ Su(0)),easing:bf,durationVariableId:/* @__PURE__ */ B(/* @__PURE__ */ H()),easingVariableId:/* @__PURE__ */ B(/* @__PURE__ */ H())}))}),/* @__PURE__ */ Eu(function(e){if(e.states?.invalid===void 0||function(e){return tf[e].values.some(e=>e.id===`invalid`)}(e.kind))return e;let{invalid:t,...n}=e.states;return{...e,states:n}}));({...Cf});const Ef={author:/* @__PURE__ */ nd(/* @__PURE__ */ H(),``),authorColor:/* @__PURE__ */ nd(/* @__PURE__ */ B(/* @__PURE__ */ z({r:/* @__PURE__ */ R(),g:/* @__PURE__ */ R(),b:/* @__PURE__ */ R(),a:/* @__PURE__ */ R()})),void 0),agent:/* @__PURE__ */ nd(/* @__PURE__ */ B(/* @__PURE__ */ H()),void 0),text:/* @__PURE__ */ nd(/* @__PURE__ */ H(),``),createdAt:/* @__PURE__ */ nd(/* @__PURE__ */ H(),``),deleted:/* @__PURE__ */ B(/* @__PURE__ */ ad())},ep=/* @__PURE__ */ z({id:/* @__PURE__ */ H(),...Ef}),tp=/* @__PURE__ */ z({id:/* @__PURE__ */ H(),pageId:/* @__PURE__ */ H(),pageName:/* @__PURE__ */ B(/* @__PURE__ */ H()),nodeId:/* @__PURE__ */ B(/* @__PURE__ */ ld(/* @__PURE__ */ H())),nodeName:/* @__PURE__ */ B(/* @__PURE__ */ ld(/* @__PURE__ */ H())),offsetX:/* @__PURE__ */ B(/* @__PURE__ */ R()),offsetY:/* @__PURE__ */ B(/* @__PURE__ */ R()),x:/* @__PURE__ */ nd(/* @__PURE__ */ R(),0),y:/* @__PURE__ */ nd(/* @__PURE__ */ R(),0),...Ef,updatedAt:/* @__PURE__ */ nd(/* @__PURE__ */ H(),``),resolved:/* @__PURE__ */ nd(/* @__PURE__ */ ad(),!1),resolvedAt:/* @__PURE__ */ B(/* @__PURE__ */ ld(/* @__PURE__ */ H())),replies:/* @__PURE__ */ nd(/* @__PURE__ */ I(ep),[])}),np=/* @__PURE__ */ U(/* @__PURE__ */ I(/* @__PURE__ */ pd()),/* @__PURE__ */ Eu(e=>e.flatMap(e=>{let t=/* @__PURE__ */ W(tp,e);if(!t.success)return[];let n=t.output;return[{...n,updatedAt:n.updatedAt||n.createdAt}]}))),rp=[`png`,`jpg`,`webp`,`svg`,`pdf`,`pptx`,`drawio`,`md`,`spec`],ip={suffix:``,contentsOnly:!0,useAbsoluteBounds:!1,colorProfile:`DOCUMENT`,svgOutlineText:!0,svgIdAttribute:!1,svgSimplifyStroke:!0};function ap({scale:e,format:t,size:n,...r}){let i=ui(r,(e,t)=>e===void 0||e===ip[t]);return n?{scale:e,format:t,size:n,...i}:{scale:e,format:t,...i}}function op(e){return Math.min(1024,Math.max(.01,e))}const sp=[`fast`,`smaller`,`smallest`],cp=/* @__PURE__ */ z({name:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Tu(/^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:[-_.][a-z0-9]+)*$/)),glyph:/* @__PURE__ */ B(/* @__PURE__ */ H()),options:/* @__PURE__ */ B(/* @__PURE__ */ ud(/* @__PURE__ */ H(),/* @__PURE__ */ fd([/* @__PURE__ */ R(),/* @__PURE__ */ H()])))}),lp=/* @__PURE__ */ U(/* @__PURE__ */ I(/* @__PURE__ */ V([`fill`,`stroke`])),/* @__PURE__ */ xu(1)),up=/* @__PURE__ */ z({position:af,left:/* @__PURE__ */ B(af),right:/* @__PURE__ */ B(af),top:/* @__PURE__ */ B(af),bottom:/* @__PURE__ */ B(af)}),dp=/* @__PURE__ */ U(rf,/* @__PURE__ */ _u(),/* @__PURE__ */ Su(2),/* @__PURE__ */ bu(32)),fp=/* @__PURE__ */ z({image:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu()),mesh:/* @__PURE__ */ U(/* @__PURE__ */ z({columns:dp,rows:dp,points:/* @__PURE__ */ I(up),colors:/* @__PURE__ */ I(of)}),/* @__PURE__ */ mu(e=>e.points.length===e.columns*e.rows&&e.colors.length===e.columns*e.rows,`A mesh has one point and one colour for each of its columns × rows`)),frame:/* @__PURE__ */ B(/* @__PURE__ */ z({width:/* @__PURE__ */ U(rf,/* @__PURE__ */ Su(0)),height:/* @__PURE__ */ U(rf,/* @__PURE__ */ Su(0)),key:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu())}))}),pp=/* @__PURE__ */ z({type:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu(),/* @__PURE__ */ yu(100)),id:/* @__PURE__ */ B(/* @__PURE__ */ H()),props:/* @__PURE__ */ B(/* @__PURE__ */ ud(/* @__PURE__ */ H(),/* @__PURE__ */ pd())),children:/* @__PURE__ */ B(/* @__PURE__ */ I(/* @__PURE__ */ sd(()=>pp)))}),mp=/* @__PURE__ */ z({image:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu()),preset:/* @__PURE__ */ z({components:/* @__PURE__ */ U(/* @__PURE__ */ I(pp),/* @__PURE__ */ xu(1)),structureVersion:/* @__PURE__ */ B(/* @__PURE__ */ R())}),frame:/* @__PURE__ */ B(/* @__PURE__ */ z({width:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu(),/* @__PURE__ */ Su(0)),height:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu(),/* @__PURE__ */ Su(0)),preset:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu())})),baked:/* @__PURE__ */ B(/* @__PURE__ */ z({index:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ _u(),/* @__PURE__ */ Su(0)),visible:/* @__PURE__ */ ad(),opacity:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu(),/* @__PURE__ */ Su(0),/* @__PURE__ */ bu(1))}))}),hp=/* @__PURE__ */ z({kind:/* @__PURE__ */ V([`heading`,`paragraph`,`list`,`quote`,`code`,`rule`,`instance`,`tokens`,`raw`]),source:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ yu(1e6))}),gp=/* @__PURE__ */ U(/* @__PURE__ */ z({preset:/* @__PURE__ */ B(/* @__PURE__ */ H()),states:/* @__PURE__ */ U(/* @__PURE__ */ I(/* @__PURE__ */ z({id:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu()),name:/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ ed(),/* @__PURE__ */ Cu(),/* @__PURE__ */ yu(100)),color:/* @__PURE__ */ z({r:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ Su(0),/* @__PURE__ */ bu(1)),g:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ Su(0),/* @__PURE__ */ bu(1)),b:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ Su(0),/* @__PURE__ */ bu(1)),a:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ Su(0),/* @__PURE__ */ bu(1))})})),/* @__PURE__ */ xu(1))}),/* @__PURE__ */ mu(({states:e})=>new Set(e.map(e=>e.id)).size===e.length,`Status ids must be unique`)),_p=/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu()),vp=[`AUTO`,`LTR`,`RTL`],yp=/* @__PURE__ */ U(/* @__PURE__ */ z({x:/* @__PURE__ */ R(),y:/* @__PURE__ */ R(),width:/* @__PURE__ */ R(),height:/* @__PURE__ */ R()}),/* @__PURE__ */ mu(({x:e,y:t,width:n,height:r})=>Number.isFinite(e+t+n+r)&&n>0&&r>0)),bp=/* @__PURE__ */ U(/* @__PURE__ */ od(e=>typeof e==`object`&&!!e&&!Array.isArray(e)),/* @__PURE__ */ Eu(e=>Object.fromEntries(Object.entries(e).filter(e=>typeof e[1]==`string`)))),xp=/* @__PURE__ */ U(/* @__PURE__ */ ud(/* @__PURE__ */ H(),/* @__PURE__ */ pd()),/* @__PURE__ */ Eu(e=>Object.fromEntries(Object.entries(e).flatMap(([e,t])=>{let n=/* @__PURE__ */ W(bp,t);return/^\d+$/.test(e)&&n.success?[[e,n.output]]:[]})))),Sp=/* @__PURE__ */ I(/* @__PURE__ */ U(/* @__PURE__ */ z({scale:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu()),format:/* @__PURE__ */ od(function(e){return rp.some(t=>t===e)}),suffix:/* @__PURE__ */ B(/* @__PURE__ */ H()),size:/* @__PURE__ */ B(/* @__PURE__ */ z({type:/* @__PURE__ */ V([`WIDTH`,`HEIGHT`]),value:/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu())})),contentsOnly:/* @__PURE__ */ B(/* @__PURE__ */ ad()),useAbsoluteBounds:/* @__PURE__ */ B(/* @__PURE__ */ ad()),colorProfile:/* @__PURE__ */ B(cf),svgOutlineText:/* @__PURE__ */ B(/* @__PURE__ */ ad()),svgIdAttribute:/* @__PURE__ */ B(/* @__PURE__ */ ad()),svgSimplifyStroke:/* @__PURE__ */ B(/* @__PURE__ */ ad())}),/* @__PURE__ */ Eu(e=>({...e,scale:op(e.scale)})))),Cp=/* @__PURE__ */ U(/* @__PURE__ */ z({identity:/* @__PURE__ */ z({libraryId:/* @__PURE__ */ H(),assetKey:/* @__PURE__ */ H(),revisionId:/* @__PURE__ */ H()}),sourceNodeId:/* @__PURE__ */ B(/* @__PURE__ */ pd()),readOnly:/* @__PURE__ */ B(/* @__PURE__ */ pd())}),/* @__PURE__ */ Eu(({identity:e,sourceNodeId:t,readOnly:n})=>({identity:e,sourceNodeId:typeof t==`string`?t:null,readOnly:n===!0}))),wp=/* @__PURE__ */ z({libraryId:/* @__PURE__ */ H(),revisionId:/* @__PURE__ */ H(),enabled:/* @__PURE__ */ B(/* @__PURE__ */ pd())}),Tp=/* @__PURE__ */ U(/* @__PURE__ */ I(/* @__PURE__ */ pd()),/* @__PURE__ */ Eu(e=>e.flatMap(e=>{let t=/* @__PURE__ */ W(wp,e);if(!t.success)return[];let{libraryId:n,revisionId:r,enabled:i}=t.output;return[{libraryId:n,revisionId:r,enabled:i===!0}]}))),Ep=/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ ed(),/* @__PURE__ */ Cu(),/* @__PURE__ */ yu(1e3)),em=/* @__PURE__ */ z({unit:/* @__PURE__ */ B(/* @__PURE__ */ V(mf)),expressions:/* @__PURE__ */ B(/* @__PURE__ */ ud(/* @__PURE__ */ H(),/* @__PURE__ */ z({css:Ep,resolved:/* @__PURE__ */ B(/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu()))})))}),tm=/* @__PURE__ */ z({version:/* @__PURE__ */ cd(1),kind:/* @__PURE__ */ V([`fill`,`stroke`]),index:/* @__PURE__ */ R(),color:/* @__PURE__ */ z({h:/* @__PURE__ */ R(),c:/* @__PURE__ */ R(),l:/* @__PURE__ */ R(),a:/* @__PURE__ */ nd(/* @__PURE__ */ B(/* @__PURE__ */ R()),void 0)})}),nm=/* @__PURE__ */ z({libraryId:/* @__PURE__ */ H(),revisionId:/* @__PURE__ */ H(),name:/* @__PURE__ */ H(),catalogSource:/* @__PURE__ */ B(/* @__PURE__ */ H())}),K={textDirection:hd(`textDirection`,`format`,vp),layoutDirection:hd(`layoutDirection`,`format`,vp),nodeType:hd(`nodeType`,`format`,[`COMPONENT_SET`,`SPEC`]),boundVariables:G(`boundVariables`,`format`,bp),textRunBindings:G(`textRunBindings`,`format`,xp),exportSettings:G(`exportSettings`,`format`,Sp),textPathBox:G(`textPathBox`,`format`,yp),librarySource:G(`librarySource`,`bookkeeping`,Cp),libraryLayer:G(`libraryLayer`,`bookkeeping`,/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu(),/* @__PURE__ */ yu(1024))),documentId:G(`documentId`,`bookkeeping`,/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu(),/* @__PURE__ */ yu(64))),enabledLibraries:G(`enabledLibraries`,`bookkeeping`,Tp),sourceLibraryPublication:G(`sourceLibraryPublication`,`bookkeeping`,nm),thumbnail:G(`thumbnail`,`bookkeeping`,/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ Cu(),/* @__PURE__ */ yu(64))),comments:G(`comments`,`bookkeeping`,np),statuses:G(`statuses`,`bookkeeping`,gp),figCompression:hd(`figCompression`,`bookkeeping`,sp),status:G(`status`,`format`,_p),token:G(`token`,`format`,em),modeConditions:G(`modeConditions`,`format`,/* @__PURE__ */ ud(/* @__PURE__ */ H(),Ep)),modeAttribute:G(`modeAttribute`,`format`,/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ ed(),/* @__PURE__ */ yu(100),/* @__PURE__ */ Tu(hf))),libraryModes:G(`libraryModes`,`format`,/* @__PURE__ */ ud(/* @__PURE__ */ H(),/* @__PURE__ */ H())),okhcl:G(`okhcl`,`content`,tm),behaviour:G(`behaviour`,`content`,Tf),listingPart:hd(`listingPart`,`content`,nf),icon:G(`icon`,`content`,cp),iconTint:G(`iconTint`,`content`,lp),shader:G(`shader`,`content`,mp),mesh:G(`mesh`,`content`,fp),specBlock:G(`specBlock`,`content`,hp),shaderFrame:G(`shaderFrame`,`format`,/* @__PURE__ */ cd(!0))},rm=Object.values(K).filter(e=>e.role===`content`);Object.values(K).filter(e=>e.role!==`content`);function im(e){return _d(e.pluginData,K.specBlock)??null}const am=/* @__PURE__ */ new Set([`heading`,`paragraph`,`list`,`quote`,`code`]);function om(e,t){let n=im(t);return n&&am.has(n.kind)?function(e,t){return t.type===`TEXT`?t:e.getChildren(t.id).find(e=>e.type===`TEXT`)}(e,t):void 0}const sm={complete:()=>!0,text:(e,t,n)=>{if(n){let r=function(e,t,n){return e.closest(n.id,e=>e.parentId===t.id)}(e,t,n);return r?om(e,r):void 0}for(let n of e.getChildren(t.id)){let t=om(e,n);if(t)return t}},embeds:e=>im(e)?.kind===`instance`,rotates:!0,resizes:!0,namedByText:!1,textSelection:`caret`};({white:{r:1,g:1,b:1,a:1},gray:{r:230/255,g:230/255,b:230/255,a:1},red:{r:1,g:175/255,b:163/255,a:1},orange:{r:1,g:211/255,b:168/255,a:1},yellow:{r:1,g:226/255,b:.6,a:1},green:{r:179/255,g:239/255,b:189/255,a:1},teal:{r:179/255,g:244/255,b:239/255,a:1},blue:{r:168/255,g:218/255,b:1,a:1},violet:{r:211/255,g:189/255,b:1,a:1},pink:{r:1,g:168/255,b:219/255,a:1}}).blue;function cm(e,t=1){return{type:`SOLID`,color:{...e},opacity:t,visible:!0}}function lm(e=1){let t=20*e;return{layoutMode:`VERTICAL`,primaryAxisAlign:`SPACE_BETWEEN`,counterAxisAlign:`MIN`,primaryAxisSizing:`HUG`,counterAxisSizing:`FIXED`,itemSpacing:16*e,paddingTop:t,paddingRight:t,paddingBottom:t,paddingLeft:t,minHeight:240*e,cornerRadius:0,clipsContent:!1}}const um={textAutoResize:`HEIGHT`,layoutAlignSelf:`STRETCH`};function dm(e,t=1,n=e===`body`?16*t:12*t){return{name:e===`body`?`Text`:`Author`,fontFamily:`Inter`,fontWeight:500,fontSize:n,lineHeight:e===`body`?ps(150):fs(16*t),letterSpacing:ps(-1.1),textAlignHorizontal:`LEFT`,textAlignVertical:`TOP`,...um,fills:[cm(vo,e===`body`?.8:128/255)]}}function fm(e,t){let n=e.getChildren(t.id);if(n.length!==2)return null;let[r,i]=n;return r.type!==`TEXT`||i.type!==`TEXT`?null:{body:r,author:i}}function pm(e,t,n={},r={}){let i=n.scale??1,a=t.width-40*i,o=dm(`body`,i),s=dm(`author`,i);return{body:e.createNode(`TEXT`,t.id,{...o,width:a,height:ds(o.lineHeight??null,o.fontSize??0)??void 0,text:n.text??``,...r.body}),author:e.createNode(`TEXT`,t.id,{...s,width:a,height:ds(s.lineHeight??null,s.fontSize??0)??void 0,text:n.author??``,visible:n.authorVisible??!0,...r.author})}}const mm={SHAPE_WITH_TEXT:au,STICKY:{complete:(e,t)=>fm(e,t)!==null,text:(e,t)=>fm(e,t)?.body,rotates:!1,resizes:!1,namedByText:!0,textSelection:`all`},CONNECTOR:ml,SPEC:sm},hm=new Set(Object.keys(mm));function gm(e){return hm.has(e.type)}function _m(e,t){let n=gm(e)?mm[e.type]:void 0;return!n?.sized||t.width===void 0&&t.height===void 0?t:{...n.sized(t,e),...t}}function vm(e,t){let n=0;for(let r of e)for(let e=0;e<r.length;e++){let i=r[e],a=r[(e+1)%r.length],o=(a.x-i.x)*(t.y-i.y)-(t.x-i.x)*(a.y-i.y);i.y<=t.y?a.y>t.y&&o>0&&n++:a.y<=t.y&&o<0&&n--}return n}function ym(e,t,n){let r=vm(e,n);return t===`EVENODD`?r%2!=0:r!==0}function bm(e,t,n){let r=n.x-t.x,i=n.y-t.y,a=r*r+i*i,o=a===0?0:Math.max(0,Math.min(1,((e.x-t.x)*r+(e.y-t.y)*i)/a));return Math.hypot(e.x-(t.x+o*r),e.y-(t.y+o*i))}function xm(e,t){let n=1/0;for(let r of e){r.length===1&&(n=Math.min(n,Math.hypot(t.x-r[0].x,t.y-r[0].y)));for(let e=0;e+1<r.length;e++)n=Math.min(n,bm(t,r[e],r[e+1]))}return n}function Sm(e){let{handleFrom:t,handleTo:n}=e;return t.x===0&&t.y===0&&n.x===0&&n.y===0}function Cm(e,t){let{from:n,to:r}=e;if(Sm(e))return{x:n.x+(r.x-n.x)*t,y:n.y+(r.y-n.y)*t};let[i,a]=function(e){let{from:t,to:n}=e;return[{x:t.x+e.handleFrom.x,y:t.y+e.handleFrom.y},{x:n.x+e.handleTo.x,y:n.y+e.handleTo.y}]}(e);return la(n,i,a,r,t)}function wm(e,t,n,r,i=0){let a=pl(e,t)?.line,o=a?.vectorNetwork;if(!a||!o)return!1;let s=M.invert(Es(a,e));if(!s)return!1;let[c,l]=M.mapPoints(s,[n,r]),u={x:c,y:l},d=(a.strokes[0]?.weight??a.strokeWeight)/2+4+i;return o.segments.some(e=>{let t={from:o.vertices[e.start],to:o.vertices[e.end],handleFrom:e.tangentStart,handleTo:e.tangentEnd};if(Sm(t))return bm(u,t.from,t.to)<=d;let n=t.from;for(let e=1;e<=24;e++){let r=Cm(t,e/24);if(bm(u,n,r)<=d)return!0;n=r}return!1})}function Tm(e){return e.itemReverseZIndex&&e.layoutMode!==`NONE`?e.childIds.toReversed():e.childIds}function Em(e){return e.visible&&e.isMask}function eh(e,t){let n=[],r=0;for(;r<e.length;){if(!t(e[r])){r++;continue}let i=r;for(;r<e.length&&t(e[r]);)r++;let a=r;for(;r<e.length&&!t(e[r]);)r++;n.push({start:i,maskedStart:a,end:r})}return n}function th(e){let t=[];for(let n=0;n<e.length;n++){let r=e[n];r&&t.push(r)}return t}function nh(e,t){let n={};for(let r=0;r<e.length;r++){let i=e[r],a=t(i,r,e);Object.hasOwn(n,a)||(n[a]=[]),n[a].push(i)}return n}function rh(e){return Number.isNaN(e)?1:e===null?2:e===void 0?3:0}function ih(e,t){let n=rh(e),r=rh(t);return n<r?-1:n>r?1:n===0?e<t?-1:+(e>t):0}function ah(e,t,n){return n===`asc`?ih(e,t):ih(t,e)}function oh(e,t,n){return e.slice().sort((e,r)=>{let i=n.length;for(let a=0;a<t.length;a++){let o=i>a?n[a]:n[i-1],s=t[a],c=typeof s==`function`,l=ah(c?s(e):e[s],c?s(r):r[s],o);if(l!==0)return l}return 0})}function sh(e,t){let n=[],r=[];for(let i=0;i<e.length;i++){let a=e[i];t(a,i,e)?n.push(a):r.push(a)}return[n,r]}function ch(e){return[...new Set(e)]}function lh(e,t,n){return n==null?Math.min(e,t):Math.min(Math.max(e,t),n)}function uh(e){return!e.visible||!(e.opacity>0)?!1:e.gradientStops?e.gradientStops.some(e=>e.color.a>0):e.type!==`SOLID`||e.color.a>0}const dh={ARROW_EQUILATERAL:function(e,t,n,r){let{dir:i,perp:a}=ba(n),o=ua*r,s=e-5*r*i.x,c=t-5*r*i.y;return[{x:e,y:t},{x:s-o*a.x,y:c-o*a.y},{x:s+o*a.x,y:c+o*a.y}]},TRIANGLE_FILLED:function(e,t,n,r){let{dir:i,perp:a}=ba(n),o={x:e-5*r*i.x,y:t-5*r*i.y},s=(e,t)=>({x:e.x+t*a.x,y:e.y+t*a.y}),c=ua*r;return[s(o,r/2),s({x:e,y:t},c),s({x:e,y:t},-c),s(o,-r/2)]},DIAMOND_FILLED:function(e,t,n,r){let{dir:i,perp:a}=ba(n),o=ua*r;return[{x:e+o*i.x,y:t+o*i.y},{x:e+o*a.x,y:t+o*a.y},{x:e-o*i.x,y:t-o*i.y},{x:e-o*a.x,y:t-o*a.y}]}};function fh(e,t,n,r,i){for(let{x:a,y:o,angle:s,cap:c}of va(e,t)){if(c===`CIRCLE_FILLED`){if(Math.hypot(r.x-a,r.y-o)<=xa(n)+i)return!0;continue}if(c===`ARROW_LINES`){if(ya(a,o,s,n).some(e=>bm(r,e.from,e.to)<=n/2+i))return!0;continue}let e=dh[c](a,o,s,n);if(ym([e],`NONZERO`,r)||xm([[...e,e[0]]],r)<=i)return!0}return!1}function ph(e,t,n){let[r,i,a,o]=n,s=(e,t,n)=>t+n>e?Math.max(0,e)/(t+n):1,c=s(e,r,i),l=s(t,i,a),u=s(e,a,o),d=s(t,o,r);return[r*Math.min(c,d),i*Math.min(c,l),a*Math.min(l,u),o*Math.min(u,d)]}function mh(e){return ph(e.width,e.height,(e.independentCorners?[e.topLeftRadius,e.topRightRadius,e.bottomRightRadius,e.bottomLeftRadius]:[e.cornerRadius,e.cornerRadius,e.cornerRadius,e.cornerRadius]).map(e=>Math.max(0,e)))}const hh=Math.PI*2,gh={startingAngle:0,endingAngle:hh,innerRadius:0};function _h(e){let{startingAngle:t,endingAngle:n,innerRadius:r}=e.arcData??gh,i=e.width/2,a=e.height/2,o=function(e,t){return ao-Math.abs(t-e)<.001}(t,n),s=o?hh:n-t,c={type:`arc`,rx:i,ry:a,start:t,sweep:s};if(r>0){let e={type:`arc`,rx:i*r,ry:a*r,start:t+s,sweep:-s};return{cx:i,cy:a,contours:o?[[c],[e]]:[[c,e]]}}return{cx:i,cy:a,contours:[o?[c]:[c,{type:`centre`}]]}}const vh={min:3,max:60},yh=(e,t)=>({x:e.x-t.x,y:e.y-t.y}),bh=(e,t,n)=>({x:e.x+t.x*n,y:e.y+t.y*n});function xh(e){let t=Math.hypot(e.x,e.y);return t>0?{x:e.x/t,y:e.y/t}:{x:0,y:0}}function Sh(e,t){let n={x:-e.y,y:e.x};return n.x*t.x+n.y*t.y<0?{x:e.y,y:-e.x}:n}function Ch(e){let t=uo(e),n=t.length,r=e=>t[(e+n)%n],i=t.map((e,t)=>{let n=xh(yh(e,r(t-1))),i=xh(yh(r(t+1),e)),a=Math.min(1,Math.max(-1,n.x*i.x+n.y*i.y)),o=Math.acos(a);return{vertex:e,incoming:n,outgoing:i,turn:o,factor:Math.tan(o/2)}}),a=e=>{let t=i[(e+n)%n],r=i[(e+1+n)%n],a=Math.hypot(r.vertex.x-t.vertex.x,r.vertex.y-t.vertex.y),o=t.factor+r.factor;return o>0?a/o:1/0},o=Math.max(0,e.cornerRadius);return i.map(({factor:e,...t},n)=>{let r=Math.min(o,a(n-1),a(n));return{...t,radius:r,extent:r*e}})}function wh(e,t){let{radius:n,extent:r}=e,i=(1+t)*r,a=e.turn*t/2,o=n*Math.tan(a/2),s=o*Math.cos(a),c=o*Math.sin(a),l=(i-(r-n*Math.sin(a)-c)-s-c)/3;return{p:i,a:2*l,b:l,c:s,d:c,ease:a}}function Th(e,t,n){let r=Sh(e,t);return{x:e.x*Math.cos(n)+r.x*Math.sin(n),y:e.y*Math.cos(n)+r.y*Math.sin(n)}}function Eh(e,t,n){return{type:`C`,x1:e.x,y1:e.y,x2:t.x,y2:t.y,x:n.x,y:n.y}}function eg(e,t){let{vertex:n,incoming:r,outgoing:i,radius:a,turn:o}=e,{p:s,a:c,b:l,c:u,d,ease:f}=t,p={x:-r.x,y:-r.y},m=bh(n,p,s),h=bh(n,i,s),g=Sh(r,i),_=Sh(i,p),v=bh(bh(m,r,c+l+u),g,d),y=bh(bh(h,i,-(c+l+u)),_,d),b=[];f>0&&b.push(Eh(bh(m,r,c),bh(m,r,c+l),v));let x=o-2*f;if(x>0){let e=4/3*Math.tan(x/4)*a,t=Th(r,i,f),n=Th(i,r,f);b.push(Eh(bh(v,t,e),bh(y,n,-e),y))}return f>0&&b.push(Eh(bh(h,i,-(c+l)),bh(h,i,-c),h)),b}function tg(e,t){let n=e.length,r=(e,t)=>Math.hypot(t.vertex.x-e.vertex.x,t.vertex.y-e.vertex.y)*e.extent/(e.extent+t.extent);return e.reduce((t,i,a)=>{if(!(i.extent>0))return t;let o=Math.min(r(i,e[(a-1+n)%n]),r(i,e[(a+1)%n]));return Math.min(t,o/i.extent-1)},Math.min(Math.max(t,0),1))}function ng(e){let t=Ch(e),n=Math.max(0,tg(t,e.cornerSmoothing)),r=[],i=null,a=({x:e,y:t})=>{i&&Math.hypot(e-i.x,t-i.y)<1e-6||(r.push({type:i?`L`:`M`,x:e,y:t}),i={x:e,y:t})};for(let e of t){if(!(e.radius>0)||!(e.turn>0)){a(e.vertex);continue}let t=wh(e,n);a(bh(e.vertex,{x:-e.incoming.x,y:-e.incoming.y},t.p));for(let n of eg(e,t))r.push(n),n.type===`C`&&(i={x:n.x,y:n.y})}return r.push({type:`Z`}),r}function rg(e,t){for(let n of t)e.push(n)}function ig(e){let t=-1/0;for(let n of e){if(Number.isNaN(n))return NaN;n>t&&(t=n)}return t}function ag(e){let t=1/0;for(let n of e){if(Number.isNaN(n))return NaN;n<t&&(t=n)}return t}const og=65536;function sg(e,t,n,r,i){let a=Math.max(Math.hypot(e.x-2*t.x+n.x,e.y-2*t.y+n.y),Math.hypot(t.x-2*n.x+r.x,t.y-2*n.y+r.y)),o=Math.ceil(Math.sqrt(6*a/(8*i)));return Math.min(og,Math.max(1,o))}function cg(e,t,n,r,i){let a=sg(e,t,n,r,i),o=[];for(let i=1;i<=a;i++)o.push(la(e,t,n,r,i/a));return o}function lg(e,t,n){if(!Number.isInteger(t)||t<0)return null;let r=e.segments.at(t);if(!r||r.start<0||r.end<0)return null;let i=e.vertices.at(r.start),a=e.vertices.at(r.end);if(!i||!a)return null;let{tangentStart:o,tangentEnd:s}=r;return o.x===0&&o.y===0&&s.x===0&&s.y===0?[i,a]:[i,...cg(i,{x:i.x+o.x,y:i.y+o.y},{x:a.x+s.x,y:a.y+s.y},a,n)]}function ug(e,t,n){let{segments:r}=e,i=r.at(t[0]??-1),a=r.at(t[1]??-1);if(!i)return[];let o=!a||i.end===a.start||i.end===a.end?i.start:i.end,s=[];for(let i of t){let t=r.at(i),a=lg(e,i,n);if(!t||!a)continue;let c=t.start===o;rg(s,c?a:a.toReversed()),o=c?t.end:t.start}return s}function dg(e,t){let n=[];for(let r of io(e.segments)){let i=r.start,a=[];for(let o of r.segments){let r=e.segments[o],s=r.start===i;i=s?r.end:r.start;let c=lg(e,o,t);if(!c){a.length>1&&n.push(a),a=[];continue}let l=s?c:c.toReversed();rg(a,a.length>0?l.slice(1):l)}a.length>1&&n.push(a)}return n}function fg(e,t){let n=[],r=[],i=()=>{r.length>1&&n.push(r),r=[]};return go(e,(e,n)=>{if(e===mo.CLOSE)return i();if(e===mo.MOVE){i(),r.push({x:n[0],y:n[1]});return}let a={x:n[n.length-2],y:n[n.length-1]},o=r.at(-1);if(!o||e===mo.LINE)r.push(a);else if(e===mo.QUAD){let e={x:n[0],y:n[1]},i={x:o.x+2/3*(e.x-o.x),y:o.y+2/3*(e.y-o.y)},s={x:a.x+2/3*(e.x-a.x),y:a.y+2/3*(e.y-a.y)};rg(r,cg(o,i,s,a,t))}else rg(r,cg(o,{x:n[0],y:n[1]},{x:n[2],y:n[3]},a,t))}),i(),n}function pg(e,t){let n=[],r=[];for(let i of e){if(i.type===`Z`||i.type===`M`){r.length>1&&n.push(r),r=i.type===`M`?[{x:i.x,y:i.y}]:[];continue}let e=r.at(-1)??{x:0,y:0};i.type===`C`?rg(r,cg(e,{x:i.x1,y:i.y1},{x:i.x2,y:i.y2},{x:i.x,y:i.y},t)):r.push({x:i.x,y:i.y})}return r.length>1&&n.push(r),n}function mg(e,t,n,r,i,a,o){let s=Math.max(n,r),c=s>o?2*Math.acos(Math.max(-1,1-o/s)):Math.PI/2,l=Math.min(og,Math.max(1,Math.ceil(Math.abs(a-i)/Math.max(c,.001)))),u=[];for(let o=0;o<=l;o++){let s=i+(a-i)*o/l;u.push({x:e+n*Math.cos(s),y:t+r*Math.sin(s)})}return u}function hg(e){let t=e.at(0),n=e.at(-1);return!t||!n||t.x===n.x&&t.y===n.y?e:[...e,t]}function gg(e,t=`NONZERO`){return{areas:[{windingRule:t,contours:e}],lines:e.map(hg)}}function _g(e,t){let{width:n,height:r}=e,[i,a,o,s]=mh(e),c=(e,n,r,i)=>r>0?mg(e,n,r,r,i,i+Math.PI/2,t):[{x:e,y:n}];return[...c(n-a,a,a,-Math.PI/2),...c(n-o,r-o,o,0),...c(s,r-s,s,Math.PI/2),...c(i,i,i,Math.PI)]}function vg(e,t){let{width:n,height:r}=e,[i,a,o,s]=mh(e),c=Math.PI/4,l=(e,n,r,i)=>r>0?mg(e,n,r,r,i,i+c,t):[{x:e,y:n}];return{lines:[[...l(i,i,i,5*c),...l(n-a,a,a,-2*c)],[...l(n-a,a,a,-c),...l(n-o,r-o,o,0)],[...l(n-o,r-o,o,c),...l(s,r-s,s,2*c)],[...l(s,r-s,s,3*c),...l(i,i,i,4*c)]],lineWeights:[e.borderTopWeight,e.borderRightWeight,e.borderBottomWeight,e.borderLeftWeight]}}function yg(e,t){let{cx:n,cy:r,contours:i}=_h(e);return i.map(e=>e.flatMap(e=>e.type===`centre`?[{x:n,y:r}]:mg(n,r,e.rx,e.ry,e.start,e.start+e.sweep,t)))}function bg(e,t){let n=e.vectorNetwork,r=e.fillGeometry.map(e=>({windingRule:e.windingRule,contours:e.commandsBlob.length>0?fg(e.commandsBlob,t):[]}));if(!n)return r.length===0&&e.strokeGeometry.length===0?null:{areas:r,lines:[],strokeAreas:e.strokeGeometry.map(e=>({windingRule:e.windingRule,contours:e.commandsBlob.length>0?fg(e.commandsBlob,t):[]}))};let i=/* @__PURE__ */ new Map;for(let e of n.segments)i.set(e.start,(i.get(e.start)??0)+1),i.set(e.end,(i.get(e.end)??0)+1);let a=[],o=[];for(let[e,r]of n.segments.entries()){let s=lg(n,e,t);s&&(a.push(s),o.push([i.get(r.start)===1,i.get(r.end)===1]))}let s=o.some(([e,t])=>e||t),c=n.regions.length===0&&(s||e.strokeGeometry.length===0);return r.length>0?{areas:r,lines:a,lineEnds:o,strokeCentered:c}:{areas:n.regions.length>0?n.regions.map(e=>({windingRule:e.windingRule,contours:e.loops.map(e=>ug(n,e,t))})):[{windingRule:`NONZERO`,contours:dg(n,t)}],lines:a,lineEnds:o,strokeCentered:c}}function xg(e,t){switch(e.type){case`RECTANGLE`:case`ROUNDED_RECTANGLE`:{let n=gg([_g(e,t)]);return e.independentStrokeWeights?{...n,...vg(e,t)}:n}case`ELLIPSE`:return e.fillGeometry.length>0?bg(e,t):gg(yg(e,t));case`POLYGON`:case`STAR`:return gg(pg(ng(e),t));case`LINE`:return{areas:[],lines:[[{x:0,y:0},{x:e.width,y:e.height}]],lineEnds:[[!0,!0]]};case`VECTOR`:return bg(e,t);default:return null}}const Sg=.25;function Cg(e,t){return ym(e.contours,e.windingRule,t)}function wg(e,t){let n=function(e,t){return e.independentStrokeWeights===!0&&(!e.type||fo.has(e.type))?Math.max(e.borderTopWeight??0,e.borderRightWeight??0,e.borderBottomWeight??0,e.borderLeftWeight??0):t.weight}(e,t);return Number.isFinite(n)?n:e.strokeWeight}function Tg(e){let t=0;for(let n of e.strokes){if(!uh(n))continue;let r=wg(e,n),i=e.type===`LINE`||n.align===`OUTSIDE`;t=Math.max(t,i?r:r/2)}let n=e.strokes.filter(uh);return Math.max(t,ga(n,e.strokeCap,e.vectorNetwork))}function Eg(e,t,n,r){let i=M.invert(Es(t,e));if(!i)return null;let[a,o]=M.mapPoints(i,[n,r]);return{x:a,y:o}}function e_(e,t,n,r,i){let a=Math.max(1e-6,Math.min(i,r/4)/4);for(let i of e)for(let e=0;e+1<i.length;e++){let o=i[e],s=i[e+1];if(o.x===s.x&&o.y===s.y||bm(n,o,s)>r)continue;let c=s.x-o.x,l=s.y-o.y,u=Math.hypot(c,l),d=-l/u,f=c/u,p=((n.x-o.x)*c+(n.y-o.y)*l)/(u*u),m=Math.abs((n.x-o.x)*d+(n.y-o.y)*f),h=Math.sqrt(Math.max(0,r*r-m*m))/u,g=Math.max(0,p-h),_=Math.min(1,p+h);for(let e=0;e<=8;e++){let n=g+(_-g)*e/8,r=o.x+c*n,i=o.y+l*n,s=t(r+d*a,i+f*a),u=t(r-d*a,i-f*a);if(s!==null&&u!==null&&s!==u)return!0}}return!1}function t_(e,t,n){let r={distance:xm([e],n),beyond:0,across:0};if(!t||e.length<2)return r;let i=[[t[0],e[0],e[1]],[t[1],e[e.length-1],e[e.length-2]]];for(let[e,t,a]of i){if(!e)continue;let i=t.x-a.x,o=t.y-a.y,s=Math.hypot(i,o);if(s===0)continue;let c=((n.x-t.x)*i+(n.y-t.y)*o)/s;c<=0||Math.hypot(n.x-t.x,n.y-t.y)>r.distance+1e-9||(r.beyond=c,r.across=Math.abs((n.x-t.x)*o-(n.y-t.y)*i)/s)}return r}function n_(e,t,n){let r=(t,n)=>e.areas.some(e=>Cg(e,{x:t,y:n})),i=e.areas.flatMap(e=>e.contours.map(r_)),{strokeAreas:a}=e;return{inside:r(t.x,t.y),local:t,edgeWithin:e=>e_(i,r,t,e,n),lines:e.lines.map((n,r)=>t_(n,e.lineEnds?.[r],t)),lineWeights:e.lineWeights,closed:e.areas.some(e=>e.contours.length>0),centered:e.strokeCentered,strokeAreaWithin:a?e=>a.some(e=>Cg(e,t))||e_(a.flatMap(e=>e.contours.map(r_)),(e,t)=>a.some(n=>Cg(n,{x:e,y:t})),t,e,n):void 0}}function r_(e){let t=e.at(0);return t?[...e,t]:e}const i_={UNION:e=>e.some(Boolean),INTERSECT:e=>e.length>0&&e.every(Boolean),SUBTRACT:([e=!1,...t])=>e&&!t.some(Boolean),EXCLUDE:e=>th(e).length%2==1};function a_(e,t,n){if(t.type===`BOOLEAN_OPERATION`&&t.fillGeometry.length===0)return e.getChildren(t.id).filter(e=>e.visible).flatMap(t=>a_(e,t,n));let r=t.type===`BOOLEAN_OPERATION`?xg({...t,type:`VECTOR`,vectorNetwork:null},n):xg(t,n);if(!r)return[];let i=Es(t,e);return[...r.lines,...r.areas.flatMap(e=>e.contours.map(r_))].map(e=>e.map(e=>{let[t,n]=M.mapPoints(i,[e.x,e.y]);return{x:t,y:n}}))}function o_(e,t,n,r,i){let a=e.getChildren(t.id).filter(e=>e.visible);if(a.length===0)return null;let o=i_[t.booleanOperation??`UNION`],s=(t,n)=>{let r=[];for(let o of a){let a=s_(e,o,t,n,i);if(!a)return null;r.push(a.inside)}return o(r)},c=s(n,r);if(c===null)return null;let l={x:n,y:r},u=a.flatMap(t=>a_(e,t,i));return{inside:c,edgeWithin:e=>e_(u,s,l,e,i),lines:[],closed:!0,strokeOnEdge:!0}}function s_(e,t,n,r,i){if(t.type===`BOOLEAN_OPERATION`&&t.fillGeometry.length===0)return o_(e,t,n,r,i);let a=t.type===`BOOLEAN_OPERATION`?xg({...t,type:`VECTOR`,vectorNetwork:null},i):xg(t,i);if(!a)return null;let o=Eg(e,t,n,r);return o?n_(a,o,i):null}function c_(e,t,n){return e===`INSIDE`?n?t:0:e===`OUTSIDE`?n?0:t:t/2}function l_(e,t,n,r){if(n.strokeAreaWithin)return n.strokeAreaWithin(r);let i=n.closed&&!n.centered?t.align:`CENTER`;if(n.strokeOnEdge){let a=wg(e,t);return n.edgeWithin(c_(i,a,n.inside)+r)}let a=t.cap??e.strokeCap,o=a===`NONE`,s=(e,t)=>o&&e.beyond>0?Math.hypot(e.beyond,Math.max(0,e.across-t))<=r:e.distance<=t+r;if(e.type===`LINE`&&n.local){let i=wg(e,t);if(!(i>0))return!1;let{start:o,end:c}=Sa(e.width,e.height,i,a);if(s(t_([o,c],[!0,!0],n.local),i/2))return!0;if(!ha(a))return!1;let l={x:0,y:0};return fh({vertices:[o,c],segments:[{start:0,end:1,tangentStart:l,tangentEnd:l}],regions:[]},a,i,n.local,r)}let c=e.type===`VECTOR`?e.vectorNetwork:null;if(c&&n.local){let i=wg(e,t);if(i>0&&fh(c,a,i,n.local,r))return!0}return n.lines.some((r,a)=>{let o=n.lineWeights?.[a]??wg(e,t);return o>0&&s(r,c_(i,o,n.inside))})}function u_(e,t,n,r,i=0){let a=s_(e,t,n,r,i>0?Math.min(Sg,i/4):Sg);return a?t.fills.filter(uh).length>0&&a.closed&&(a.inside||a.edgeWithin(i))?!0:t.strokes.some(e=>uh(e)&&l_(t,e,a,i)):null}const d_=/* @__PURE__ */ new Set([`CANVAS`,`FRAME`,`GROUP`,`SECTION`,`COMPONENT`,`COMPONENT_SET`,`INSTANCE`,`SLIDE`,`SLIDE_ROW`,`SLIDE_GRID`,`SPEC`]),f_=/* @__PURE__ */ new Set([`SLIDE_ROW`,`SLIDE_GRID`]),p_=/* @__PURE__ */ new Set([`COMPONENT`,`INSTANCE`]);function m_(e){return e.fills.some(uh)||e.strokes.some(uh)}function h_(e,t){let n=t.parentId?e.nodes.get(t.parentId):void 0;return n?.type===`CANVAS`||n?.type===`SECTION`}function g_(e,t){return t.type===`FRAME`&&t.layoutMode!==`NONE`&&h_(e,t)}function __(e,t,n){let r=n.get(e.id);if(r!==void 0)return r;let i=e.parentId?t.getNode(e.parentId):void 0,a=e.rotation!==0||e.flipX||e.flipY||(i?__(i,t,n):!1);return n.set(e.id,a),a}function v_(e,t,n,r,i,a=0){if(!__(n,r,i)){let i=r.getAbsolutePosition(n.id);return e>=i.x-a&&e<=i.x+n.width+a&&t>=i.y-a&&t<=i.y+n.height+a}let o=Es(n,r),s=M.invert(o);if(!s)return!1;let[c,l]=M.mapPoints(s,[e,t]);return c>=-a&&c<=n.width+a&&l>=-a&&l<=n.height+a}function y_(e,t=0,n=!1,r=!1,i){return{deep:e,pad:t,instanceBodies:n,locked:r,transformCache:/* @__PURE__ */ new Map,drawn:i}}function b_(e,t,n,r){return e.drawn?e.drawn(t,{x:n,y:r}):{x:n,y:r}}function x_(e,t,n){return e.locked||!n?e:t}function S_(e,t,n,r,i){if(r.type===`GROUP`){let a=b_(i,r,t,n);if(!i.drawn&&!v_(a.x,a.y,r,e,i.transformCache,i.pad))return null;let o=T_(e,t,n,r.id,i);return o?x_(r,o,i.deep):null}let a=T_(e,t,n,r.id,i);if(a)return x_(r,a,!0);let o=b_(i,r,t,n);return v_(o.x,o.y,r,e,i.transformCache)&&function(e,t,n){return t.type===`COMPONENT`||m_(t)||g_(e,t)?!0:n.instanceBodies&&t.type===`INSTANCE`}(e,r,i)?r:null}function C_(e,t){let n=eh(t,t=>{let n=e.nodes.get(t);return n!==void 0&&Em(n)}),r=n.length-1;return e=>{for(;r>=0&&n[r].start>e;)r--;let t=n.at(r);return t&&r>=0&&e>=t.maskedStart?t:void 0}}function w_(e,t,n,r,i,a){return!i||r.slice(i.start,i.maskedStart).some(r=>{let i=e.nodes.get(r);if(!i)return!1;let o=b_(a,i,t,n);if(!d_.has(i.type))return E_(e,o.x,o.y,i.maskType===`VECTOR`?{...i,fills:i.fills.map(e=>({...e,opacity:1,color:{...e.color,a:1}}))}:i,a.transformCache,0);if(m_(i)&&v_(o.x,o.y,i,e,a.transformCache))return!0;let s={...a,deep:!0,pad:0,locked:!0};return T_(e,t,n,i.id,s)!==null})}function T_(e,t,n,r,i){let a=e.nodes.get(r);if(!a)return null;let{transformCache:o,pad:s}=i;if(ws(a)){let r=b_(i,a,t,n);if(!v_(r.x,r.y,a,e,o))return null}let c=Tm(a),l=C_(e,c),u=/* @__PURE__ */ new Map,d=r=>{if(!r)return!0;let a=u.get(r);return a===void 0&&(a=w_(e,t,n,c,r,i),u.set(r,a)),a};for(let r=c.length-1;r>=0;r--){let a=l(r),u=e.nodes.get(c[r]);if(!u||u.internalOnly||!u.visible||u.locked&&!i.locked||!d(a))continue;let f=b_(i,u,t,n);if(d_.has(u.type)){if(p_.has(u.type)&&!i.deep){if(v_(f.x,f.y,u,e,o))return u;continue}let r=S_(e,t,n,u,i);if(r)return r}else if(u.type===`CONNECTOR`){if(wm(e,u,f.x,f.y,s))return u}else if(E_(e,f.x,f.y,u,o,s))return u}return null}function E_(e,t,n,r,i,a){return v_(t,n,r,e,i,a+Tg(r))?u_(e,r,t,n,a)??v_(t,n,r,e,i,a):!1}function e1(e,t,n,r){return T_(e,t,n,r??e.rootId,y_(!1))}function t1(e,t,n,r,i=0,a){return T_(e,t,n,r??e.rootId,y_(!0,i,!1,!1,a))}function n1(e,t,n=!0){return t.type===`COMPONENT_SET`||f_.has(t.type)?!0:t.childIds.length===0?!1:t.type===`SECTION`||t.type===`SLIDE`||n&&t.type===`FRAME`&&h_(e,t)}function r1(e,t,n,r,i=!0,a=!1,o){let s=/* @__PURE__ */ new Map;for(let c=t.childIds.length-1;c>=0;c--){let l=e.nodes.get(t.childIds[c]);if(!l||l.internalOnly||!l.visible||l.type!==`FRAME`||l.locked&&!a||n1(e,l,i)&&!g_(e,l))continue;let u=b_({drawn:o},l,n,r);if(v_(u.x,u.y,l,e,s))return l}return null}function i1(e,t,n,r,i){let a=/* @__PURE__ */ new Set;for(let t=i;t&&t!==n&&!a.has(t);)a.add(t),t=e.nodes.get(t)?.parentId??null;for(let i of t){let t=e.nodes.get(i);t&&t.childIds.length>0&&t.type!==`GROUP`&&t.type!==`BOOLEAN_OPERATION`&&(r||t.type!==`FRAME`||!h_(e,t))&&a.add(i);let o=t?.parentId;for(;o&&o!==n&&!a.has(o);)a.add(o),o=e.nodes.get(o)?.parentId}return a}function a1(e,t,n,r,i,a={}){let{pad:o=0,framesOpen:s=!0,enteredId:c=null,locked:l=!1,drawn:u}=a,d=T_(e,t,n,r,y_(!0,o,!0,l,u));if(!d){let i=e.nodes.get(r);return i?r1(e,i,t,n,s,l,u):null}let f=[];for(let t=d;t&&t.id!==r;)f.unshift(t),t=t.parentId?e.nodes.get(t.parentId):void 0;let p=i1(e,i,r,s,c);for(let t of f)if(t.locked||!p.has(t.id)&&!n1(e,t,s))return t;let m=f.at(-1);return m?r1(e,m,t,n,s,l,u)||(g_(e,m)||p.has(m.id)&&!n1(e,m,s)?m:null):null}function o1(e,t,n=!0){let r=e.nodes.get(t);return r!==void 0&&n1(e,r,n)}function s1(e,t,n,r){let i=T_(e,t,n,r,y_(!0));for(let t=i??void 0;t&&t.id!==r;){if(!n1(e,t)||g_(e,t))return null;t=t.parentId?e.nodes.get(t.parentId):void 0}return i}function c1(e,t,n,r){let i=e.nodes.get(t);return i!==void 0&&v_(n,r,i,e,/* @__PURE__ */ new Map)}const l1=/* @__PURE__ */ new Set([`FRAME`,`SECTION`,`COMPONENT`,`INSTANCE`,`SLIDE`]),u1=/* @__PURE__ */ new Set([`FRAME`,`SECTION`,`INSTANCE`,`SLIDE`]);function d1(e){let{componentSetIds:t}=e;return t?{takes:e=>u1.has(e.type)||e.type===`COMPONENT_SET`&&t.has(e.id),passThrough:/* @__PURE__ */ new Set([...f_,`GROUP`])}:{takes:e=>l1.has(e.type),passThrough:/* @__PURE__ */ new Set([...f_,`GROUP`,`COMPONENT_SET`])}}function f1(e,t,n,r,i,a,o){if(ws(r)&&!v_(t,n,r,e,o))return null;let s=Tm(r);for(let r=s.length-1;r>=0;r--){let c=s[r];if(i.has(c))continue;let l=e.nodes.get(c);if(!l||l.internalOnly||!l.visible||l.locked)continue;let u=a.takes(l);if(!u&&!a.passThrough.has(l.type))continue;let d=f1(e,t,n,l,i,a,o);if(d)return d;if(u&&v_(t,n,l,e,o))return l}return null}function p1(e,t,n,r,i,a={}){let o=e.nodes.get(i??e.rootId);return o?f1(e,t,n,o,r,d1(a),/* @__PURE__ */ new Map):null}let m1=2+function(e){if(!Number.isInteger(e))throw RangeError(`length must be a positive integer`);let t=/* @__PURE__ */ new Uint32Array(1);do crypto.getRandomValues(t);while(t[0]>=0xfffffffc);return t[0]%e}(0x7ffffffe),h1=1;function g1(){return`${m1}:${h1++}`}const _1=/* @__PURE__ */ new Set([`FRAME`,`COMPONENT`,`COMPONENT_SET`,`INSTANCE`,`SLIDE`]);function v1(e,t,n){return e?.nodeId===null?{...e,position:{x:e.position.x-t,y:e.position.y-n}}:e}function y1(e){let t=e.filter(e=>e.visible),n=eh(t,Em);return(n.length===0?t:[...t.slice(0,n[0].start),...n.flatMap(e=>t.slice(e.start,e.maskedStart))]).filter(e=>!(e.type===`BOOLEAN_OPERATION`&&e.childIds.length===0&&!((e.width>0||e.height>0)&&function(e){let t=_o(e.fillGeometry);return t!==null&&[t.x,t.y,t.width,t.height].every(Number.isFinite)}(e))))}function b1(e,t,n,r){let i=y1(t);return i.length>0?nc(i,n,e):{x:r.x,y:r.y,width:0,height:0}}function x1(e,t,n){let r={x:e.x-t,y:e.y-n};return e.type===`CONNECTOR`?{...r,connectorStart:v1(e.connectorStart,t,n),connectorEnd:v1(e.connectorEnd,t,n)}:r}function S1(e,t,n,r,i){if(!(t.rotation!==0||t.flipX||t.flipY)){let a=(t.type===`BOOLEAN_OPERATION`?i.booleanBounds?.(t):null)??b1(e,r,n,t);return{box:a,shift:{x:a.x-t.x,y:a.y-t.y}}}if(t.type===`BOOLEAN_OPERATION`)return null;let a=b1(e,r,t.id,{x:0,y:0}),[o,s]=M.mapPoints(ic(t),[a.x,a.y]),c={...t,width:a.width,height:a.height},[l,u]=M.mapPoints(ic(c,{x:0,y:0}),[0,0]);return{box:{x:o-l,y:s-u,width:a.width,height:a.height},shift:{x:a.x,y:a.y}}}function C1(e,t){return Math.abs(e-t)<=1e-9*Math.max(1,Math.abs(t))}function w1(e,t,n,r={}){if(!t.parentId)return null;let i=S1(e,t,t.parentId,n,r);if(!i)return null;let{box:a,shift:o}=i;if(C1(o.x,0)&&C1(o.y,0)&&C1(a.width,t.width)&&C1(a.height,t.height))return null;let s=/* @__PURE__ */ new Map([[t.id,a]]);for(let e of n)s.set(e.id,x1(e,o.x,o.y));return s}function T1(e){let t=e.targetAspectRatio;return!t||!(t.x>0)||!(t.y>0)||e.type===`TEXT`&&e.textAutoResize!==`NONE`?null:t.x/t.y}function E1(e){let t=e.derivedTextGlyphs??[];return t.length===0?!1:!!e.textPathData||!!e.textPathBox||t.some(e=>(e.rotation??0)!==0)}const e0=[`type`,`x`,`y`,`width`,`height`,`flipX`,`flipY`,`vectorNetwork`,`fillGeometry`,`strokeGeometry`,`derivedTextGlyphs`,`strokes`,`textPathData`,`textPathBox`],t0=/* @__PURE__ */ new Set([..._1,...Ss]);function n0(e,t,n,r,i){let a=Math.round(r)-Math.round(n);if(i===`MAX`)return{position:e+a,size:t};if(i===`CENTER`)return{position:e+Math.round(r/2)-Math.round(n/2),size:t};if(i===`STRETCH`){let n=t+a;return n===0?{position:e,size:t}:n>0?{position:e,size:n}:{position:e+n,size:-n,flipped:!0}}if(i===`SCALE`&&n>0){let i=r/n;return{position:e*i,size:t*i}}return{position:e,size:t}}const r0=/* @__PURE__ */ new Set([`STRETCH`,`SCALE`]);function i0(e,t,n){return n===`MAX`?{position:e.position+e.size-t,size:t}:n===`CENTER`?{position:e.position+(e.size-t)/2,size:t}:{position:e.position,size:t}}function a0(e,t,n,r,i){let a=r0.has(n);return i===null||a===r0.has(r)?{x:e,y:t}:a?{x:e,y:i0(t,e.size/i,r)}:{x:i0(e,t.size*i,n),y:t}}function o0(e,t,n,r,i,a=null){let{x:o,y:s}=a0(n0(e.x,e.width,t.width,n.width,r),n0(e.y,e.height,t.height,n.height,i),r,i,a),c={x:o.position,y:s.position,width:o.size,height:s.size};return o.flipped&&(c.flipsX=!0),s.flipped&&(c.flipsY=!0),c}function s0(e,t,n){return o0(e,t,n,`SCALE`,`SCALE`)}function c0(e,t){return e>0?t/e:1}function l0(e,t,n,r,i){if(!e||t<=0&&n<=0)return null;let a=c0(t,r),o=c0(n,i);return a===1&&o===1?null:{vertices:e.vertices.map(e=>({...e,x:e.x*a,y:e.y*o})),segments:e.segments.map(e=>({...e,tangentStart:{x:e.tangentStart.x*a,y:e.tangentStart.y*o},tangentEnd:{x:e.tangentEnd.x*a,y:e.tangentEnd.y*o}})),regions:e.regions}}function u0(e){return{type:e.type,x:e.x,y:e.y,width:e.width,height:e.height,flipX:e.flipX,flipY:e.flipY,vectorNetwork:e.vectorNetwork?bc(e.vectorNetwork):null,fillGeometry:xc(e.fillGeometry),strokeGeometry:xc(e.strokeGeometry),derivedTextGlyphs:tl(e.derivedTextGlyphs),strokes:hc(e.strokes),textPathData:e.textPathData?structuredClone(e.textPathData):null,textPathBox:e.textPathBox?{...e.textPathBox}:null}}function d0(e,t,n){return e?.length?e.map(e=>({...e,x:e.x*t,y:e.y*n,scaleX:(e.scaleX??1)*t,scaleY:(e.scaleY??1)*n,commandsBlob:new Uint8Array(e.commandsBlob)})):e}function f0(e,t,n){if(e.length===0)return e;let r=(Math.abs(t)+Math.abs(n))/2;return e.map(e=>({...lc(e),weight:e.weight*r}))}function p0(e,t,n,r,i){if(t<=0&&n<=0)return{};let a=c0(t,r),o=c0(n,i);if(a===1&&o===1)return{};let s={},c=l0(e.vectorNetwork,t,n,r,i);c&&(s.vectorNetwork=c),e.fillGeometry.length>0&&(s.fillGeometry=wc(e.fillGeometry,a,o));let l=e.type===`TEXT`||e.type===`VECTOR`&&!function(e){return(e.vectorNetwork?.segments.length??0)>0}(e);e.strokeGeometry.length>0&&(s.strokeGeometry=l?wc(e.strokeGeometry,a,o):[]);let u=E1(e);return u&&(s.derivedTextGlyphs=d0(e.derivedTextGlyphs,a,o),e.textPathBox&&(s.textPathBox={x:e.textPathBox.x*a,y:e.textPathBox.y*o,width:e.textPathBox.width*a,height:e.textPathBox.height*o})),e.strokes.length>0&&u&&(s.strokes=f0(e.strokes,a,o)),s}function m0(e,t){return c0(e.width,t.width)!==1||c0(e.height,t.height)!==1}function h0(e){return di(e,e0)}function g0(e,t,n=u0){let r=e.getNode(t);if(!r||!t0.has(r.type))return null;let i=/* @__PURE__ */ new Map,a=t=>{let r=e.getNode(t);if(r)for(let t of r.childIds){let r=e.getNode(t);r&&(i.set(t,n(r)),a(t))}};return a(t),i.size>0?i:null}function _0(e,t,n=!1,r=!1){let i={},a=e.flipX!==n,o=e.flipY!==r;return a!==t.flipX&&(i.flipX=a),o!==t.flipY&&(i.flipY=o),i}function v0(e,t){let n=e.graph.getNode(t),r=e.originals.get(t);return n&&r?{...n,...r}:n}function y0(e,t){let n=v0(e,t),r=e.changes.get(t);return n&&r?{...n,...r}:n}function b0(e,t,n){e.changes.set(t,{...e.changes.get(t),...n})}function x0(e,t,n,r,i){let{flipsX:a,flipsY:o,...s}=r,c=i?M.mapPoint(i,s):s;e.changes.set(t.id,{...s,...c,..._0(n,t,a,o),...function(e,t,n){return m0(e,n)?p0(e,e.width,e.height,n.width,n.height):m0(e,t)?{vectorNetwork:e.vectorNetwork?bc(e.vectorNetwork):null,fillGeometry:xc(e.fillGeometry),strokeGeometry:xc(e.strokeGeometry),derivedTextGlyphs:tl(e.derivedTextGlyphs),strokes:hc(e.strokes),textPathBox:e.textPathBox?{...e.textPathBox}:null}:{}}(n,t,s)}),T0(e,t.id,n,t.layoutMode===`NONE`?s:t)}function S0(e,t,n,r,i){for(let a of t.childIds){let t=e.graph.getNode(a),o=e.originals.get(a),s=v0(e,a);t&&o&&s&&(Ss.has(t.type)?S0(e,s,M.multiply(n,ic(s)),r,i):x0(e,t,o,o0({...M.mapPoint(n,o),width:o.width,height:o.height},r,i,t.horizontalConstraint,t.verticalConstraint,T1(t)),M.invert(n)))}w0(e,t.id)}const C0=[`x`,`y`,`width`,`height`];function w0(e,t){let n=y0(e,t);if(!n)return;let{x:r,y:i,width:a,height:o}=n;if(b0(e,t,{x:r,y:i,width:a,height:o}),!n.childIds.some(t=>{let n=v0(e,t),r=y0(e,t);return n&&r&&C0.some(e=>n[e]!==r[e])}))return;let s={rootId:e.graph.rootId,getNode:t=>y0(e,t)},c=w1(s,n,n.childIds.flatMap(e=>s.getNode(e)??[]));for(let[t,n]of c??[])b0(e,t,n)}function T0(e,t,n,r){let i=e.graph.getNode(t);if(!i)return;let a=Ss.has(i.type);for(let t of i.childIds){let o=e.originals.get(t),s=e.graph.getNode(t);if(o&&s){if(i.layoutMode!==`NONE`&&s.layoutPositioning!==`ABSOLUTE`)T0(e,t,o,s);else if(!a&&Ss.has(s.type)){let t={...s,...o};S0(e,t,ic(t),n,r)}else x0(e,s,o,a?s0(o,n,r):o0(o,n,r,s.horizontalConstraint,s.verticalConstraint,T1(s)),null)}}}function E0(e,t,n,r,i){let a={graph:e,originals:i,changes:/* @__PURE__ */ new Map};return T0(a,t,n,r),a.changes}function ev(e,t){let n=/* @__PURE__ */ new Set,r=t.componentId?e.getNode(t.componentId):void 0;for(;r?.type===`INSTANCE`&&r.componentId&&!n.has(r.id);)n.add(r.id),r=e.getNode(r.componentId);return r?.type===`COMPONENT`?r:void 0}function tv(e,t){let n=e.instanceOverrides.self;if(t===`fills`||t===`fillStyleId`)return n.has(t)||n.has(`fills`);let r=To(t);return r!==null&&ea(r)?.list===`fills`&&(n.has(t)||n.has(`boundVariables`)||n.has(`fills`))}function nv(e,t,n){if(t.type!==`INSTANCE`||n.type!==`INSTANCE`)return t;let r=ev(e,t),i=ev(e,n);if(!r||!i||r.id===i.id)return t;let a=(e,t)=>Object.fromEntries([...Object.entries(e).filter(([e])=>!e.startsWith(`fills/`)),...Object.entries(t).filter(([e])=>e.startsWith(`fills/`))]);return{...t,fills:i.fills,fillStyleId:i.fillStyleId,boundVariables:a(t.boundVariables,i.boundVariables),variableBindingScales:a(t.variableBindingScales,i.variableBindingScales)}}function rv(e,t){let n=e.nodes.get(t);for(;n;){if(n.type===`INSTANCE`)return n;n=n.parentId?e.nodes.get(n.parentId):void 0}}function iv(e){return e.componentPropertyReferences.find(e=>e.field===`SLOT_CONTENT`)?.propertyId}function av(e,t,n=iv(t)){if(!n||!t.parentId)return!1;let r=e.closest(t.parentId,e=>e.type===`INSTANCE`);return!!r&&Object.hasOwn(r.componentPropertyAssignments,n)}function ov(e,t,n){let r=ev(e,t);return[r,r?.parentId?e.nodes.get(r.parentId):void 0].flatMap(e=>e?.componentPropertyDefinitions??[]).find(e=>e.id===n&&e.type===`SLOT`)?.name}function sv(e,t){let n=[],r=t=>{for(let i of t.childIds){let t=e.nodes.get(i);t&&(iv(t)?n.push(t):t.type!==`INSTANCE`&&r(t))}};return r(t),n}function cv(e,t){let n=[],r=t=>{for(let i of t.childIds){let t=e.nodes.get(i);t&&!iv(t)&&(t.type===`INSTANCE`?n.push(t):r(t))}};return r(t),n}function lv(e,t,n){let r=t;for(let t of n)r&&=cv(e,r).find(e=>e.name===t);return r}function uv(e,t){let n={slots:[],propertyIds:[]},r=(i,a)=>{for(let t of cv(e,i))r(t,[...a,t.name]);for(let r of sv(e,i)){let o=iv(r);if(!o||!Object.hasOwn(i.componentPropertyAssignments,o))continue;i.id===t.id&&n.propertyIds.push(o);let s=ov(e,i,o),c=[...a,s].join(`\0`);if(!s||n.slots.some(e=>[...e.path,e.name].join(`\0`)===c))continue;let l=[...r.childIds];for(let n of l)e.insertChildAt(n,t.id,t.childIds.length);n.slots.push({path:a,name:s,content:l,ownerId:i.id,propertyId:o})}};return r(t,[]),n}function dv(e,t,n){return(e.id!==n.ownerId||t!==n.propertyId)&&Object.hasOwn(e.componentPropertyAssignments,t)}function fv(e,t,n){if(n.slots.length!==0||n.propertyIds.length!==0){e.updateNode(t.id,{componentPropertyAssignments:Object.fromEntries(Object.entries(t.componentPropertyAssignments).filter(([e])=>!n.propertyIds.includes(e)))});for(let r of n.slots){let n=lv(e,t,r.path),i=n&&sv(e,n).find(t=>{let i=iv(t);return!!i&&ov(e,n,i)===r.name}),a=i&&iv(i);if(!n||!i||!a||dv(n,a,r))for(let t of r.content)e.deleteNode(t);else{for(let t of Array.from(i.childIds))e.deleteNode(t);for(let[t,n]of r.content.entries())e.insertChildAt(n,i.id,t);e.updateNode(n.id,{componentPropertyAssignments:{...n.componentPropertyAssignments,[a]:``}})}}}}const pv=[`weight`,`align`,`cap`,`join`,`dashPattern`],mv={weight:`strokeWeight`,align:`strokeAlign`,cap:`strokeCap`,join:`strokeJoin`,dashPattern:`dashPattern`};function hv(e,t){return t===`dashPattern`?e.dashPattern??[]:e[t]}function gv(e,t){return e.map(e=>{let n=lc(e);for(let e of pv){let r=t[e];r!==void 0&&Reflect.set(n,e,structuredClone(r))}return n})}function _v(e,t){if(t.strokes){let n=t.strokes.at(0);if(!n)return{};let r={};for(let i of pv){let a=mv[i],o=a in t?t[a]:e[a],s=hv(n,i)??o;j(o,s)||Reflect.set(r,a,structuredClone(s))}let i=r.strokeCap??t.strokeCap??e.strokeCap,a=r.strokeJoin??t.strokeJoin??e.strokeJoin;return t.strokes.some(e=>e.cap===void 0||e.join===void 0)&&(r.strokes=t.strokes.map(e=>({...lc(e),cap:e.cap??i,join:e.join??a}))),r}if(e.strokes.length===0)return{};let n={},r=!1;for(let e of pv){let i=t[mv[e]];i!==void 0&&(Reflect.set(n,e,i),r=!0)}if(!r)return{};let i=gv(e.strokes,n);return j(i,e.strokes)?{}:{strokes:i}}var vv=class extends Error{name=`VariableFormulaError`};function yv(e,t,n=0){if(n>64)throw new vv(`Formula is too deeply nested`);return typeof e==`object`&&`operator`in e?t.operation(e,e.operands.map(e=>yv(e,t,n+1))):typeof e==`object`&&`aliasId`in e?t.reference(e.aliasId):t.literal(e)}function bv(e){if(typeof e==`string`)return e;if(typeof e==`boolean`)return String(e);if(typeof e==`number`&&Number.isFinite(e))return xv(e)}function xv(e){let t=Math.fround(e);if(Math.abs(t)<1e-6)return`0`;if(Number.isInteger(t))return String(Math.min(0x7fffffff,Math.max(-0x80000000,t)));let n=Math.abs(t)*100,r=Math.floor(n),i=n-r===.5?r+r%2:Math.round(n);return`${t<0?`-`:``}${Math.floor(i/100)}.${String(i%100).padStart(2,`0`)}`}const Sv=/* @__PURE__ */ new Set([`false`,`no`,`off`]);function Cv(e){if(typeof e==`boolean`)return e;if(typeof e==`number`)return e!==0;if(typeof e==`string`)return e!==``&&!Sv.has(e.trim().toLowerCase())}const wv=[`FLOAT`,`FLOAT`],Tv=[`FLOAT`,`BOOLEAN`,`STRING`],Ev={add:{spellings:[`+`],arity:2,precedence:5,associative:!0,overloads:[{operands:wv,result:`FLOAT`},{operands:[`STRING`,`STRING`],result:`STRING`},...[`FLOAT`,`BOOLEAN`].flatMap(e=>[{operands:[`STRING`,e],result:`STRING`},{operands:[e,`STRING`],result:`STRING`}])],needs:`adds numbers or joins text`,apply:([e,t])=>typeof e==`number`&&typeof t==`number`?e+t:`${bv(e)??``}${bv(t)??``}`},subtract:ey(`-`,5,(e,t)=>e-t),multiply:{...ey(`*`,6,(e,t)=>e*t),associative:!0},divide:ey(`/`,6,(e,t)=>{if(t===0)throw new vv(`Cannot divide by zero`);return e/t}),negate:{spellings:[`-`],arity:1,precedence:7,overloads:[{operands:[`FLOAT`],result:`FLOAT`}],needs:`needs numbers`,apply:([e])=>-Number(e)},equal:ny(`==`,(e,t)=>e===t),notEqual:ny(`!=`,(e,t)=>e!==t),less:ty(`<`,(e,t)=>e<t),lessOrEqual:ty(`<=`,(e,t)=>e<=t),greater:ty(`>`,(e,t)=>e>t),greaterOrEqual:ty(`>=`,(e,t)=>e>=t),and:ry([`and`,`&&`],2,(e,t)=>e&&t),or:ry([`or`,`||`],1,(e,t)=>e||t),not:{spellings:[`not`,`!`],arity:1,precedence:7,overloads:[{operands:[`BOOLEAN`],result:`BOOLEAN`}],needs:`needs true or false`,apply:([e])=>e!==!0},text:{spellings:[`text`],call:!0,arity:1,overloads:Tv.map(e=>({operands:[e],result:`STRING`})),needs:`needs a number, text, or true or false`,apply:([e])=>bv(e)??``},truthy:{spellings:[`truthy`],call:!0,arity:1,overloads:Tv.map(e=>({operands:[e],result:`BOOLEAN`})),needs:`needs a number, text, or true or false`,apply:([e])=>Cv(e)??!1},if:{spellings:[`if`],call:!0,arity:3,overloads:[`FLOAT`,`BOOLEAN`,`STRING`,`COLOR`].map(e=>({operands:[`BOOLEAN`,e,e],result:e})),needs:`needs true or false, then two values of the same type`,apply:([e,t,n])=>e===!0?t:n}};function ey(e,t,n){return{spellings:[e],arity:2,precedence:t,overloads:[{operands:wv,result:`FLOAT`}],needs:`needs numbers`,apply:([e,t])=>n(Number(e),Number(t))}}function ty(e,t){return{spellings:[e],arity:2,precedence:4,nonAssociative:!0,overloads:[{operands:wv,result:`BOOLEAN`}],needs:`needs numbers`,apply:([e,n])=>t(Number(e),Number(n))}}function ny(e,t){return{spellings:[e],arity:2,precedence:3,nonAssociative:!0,overloads:Tv.map(e=>({operands:[e,e],result:`BOOLEAN`})),needs:`compares two numbers, two texts, or two true or false values`,apply:([e,n])=>t(e,n)}}function ry(e,t,n){return{spellings:e,arity:2,precedence:t,associative:!0,overloads:[{operands:[`BOOLEAN`,`BOOLEAN`],result:`BOOLEAN`}],needs:`needs true or false`,apply:([e,t])=>n(e===!0,t===!0)}}const iy=Object.keys(Ev);function ay(e){return new Map(iy.filter(t=>e(Ev[t])).flatMap(e=>Ev[e].spellings.map(t=>[t,e])))}const oy=ay(({arity:e,call:t})=>e===2&&!t),sy=ay(({arity:e,call:t})=>e===1&&!t);ay(({call:e})=>e===!0),new Set([...oy.keys(),...sy.keys()].filter(e=>/^\p{L}+$/u.test(e)));function cy(e){return Ev[e].arity}new Set(iy.flatMap(e=>{let{nonAssociative:t,precedence:n}=Ev[e];return t&&n!==void 0?[n]:[]}));function ly(e){return Ev[e].overloads}function uy(e,t){let n=[];if(t.length!==cy(e))return n;for(let{operands:r,result:i}of ly(e)){let e=!0;for(let n=0;e&&n<r.length;n++)e=t[n]===void 0||t[n]===r[n];e&&!n.includes(i)&&n.push(i)}return n}function dy(e,t){for(let n of ly(e)){let{operands:e}=n,r=e.length===t.length;for(let n=0;r&&n<e.length;n++)r=e[n]===t[n];if(r)return n}}function fy(e,t){let n=dy(e,t);if(n)return n.result;let r=cy(e),{name:i,needs:a}=function(e){let{call:t,needs:n}=Ev[e],r=function(e){return Ev[e].spellings[0]}(e);return{name:t?`${r}()`:r,needs:n}}(e);throw t.length===r?new vv(`${i} ${a}`):function(e){return Ev[e].call===!0}(e)?new vv(`${i} takes ${r} ${r===1?`value`:`values`}`):new vv(`Wrong number of operands for ${e}`)}function py(e){if(typeof e==`number`)return`FLOAT`;if(typeof e==`boolean`)return`BOOLEAN`;if(typeof e==`string`)return`STRING`;if(function(e){let t={...e};return[`r`,`g`,`b`,`a`].every(e=>Number.isFinite(t[e]))}(e))return`COLOR`;throw new vv(`Formulas use numbers, text, true or false, and colors`)}function my(e,t=()=>void 0){return yv(e,{literal:py,reference:t,operation:({operator:e},t)=>{if(t.every(e=>e!==void 0))return fy(e,t);let n=uy(e,t);return n.length||fy(e,t.map(e=>e??`FLOAT`)),n.length===1?n[0]:void 0}})}function hy(e){if(typeof e!=`number`)py(e);else if(!Number.isFinite(e))throw new vv(`Formula result must be finite`);return e}function gy(e,t){return yv(e,{literal:hy,reference:e=>{let n=t(e);if(n===void 0)throw new vv(`Cannot resolve variable ${e}`);return hy(n)},operation:({operator:e},t)=>{if(!function(e){return Object.hasOwn(Ev,e)}(e))throw new vv(`Unknown formula operator ${String(e)}`);return fy(e,t.map(py)),hy(function(e,t){return Ev[e].apply(t)}(e,t))}})}function _y(e){return typeof e==`object`&&`expression`in e&&e.expression===`UNSUPPORTED`}function vy(e){if(_y(e))return th(e.references);if(typeof e!=`object`)return[];if(`aliasId`in e)return[e.aliasId];if(`expression`in e&&e.expression===`FORMULA`){let t=[];return function(e,t){return yv(e,{literal:e=>typeof e==`object`?{...e}:e,reference:e=>({aliasId:t(e)}),operation:({operator:e},t)=>({operator:e,operands:t})})}(e.value,e=>(t.push(e),e)),t}return`expression`in e?[...vy(e.color),...vy(e.opacity)]:[]}function yy(e,t){if(_y(e))return;if(typeof e!=`object`)return e;if(`aliasId`in e)return t(e.aliasId);if(!(`expression`in e))return e;if(e.expression===`FORMULA`){let n=gy(e.value,t);if(py(n)!==e.type)throw new vv(`Wrong formula result type`);return n}let n=md(_f,e),r=`aliasId`in n.color?t(n.color.aliasId):n.color,i=typeof n.opacity==`object`?t(n.opacity.aliasId):n.opacity;if(r&&typeof r==`object`&&Object.values(r).every(Number.isFinite)&&typeof i==`number`&&Number.isFinite(i))return{...r,a:Math.min(1,Math.max(0,i/100))}}function by(e,t){return e.variableCollections.get(t)?.defaultModeId??``}function xy(e,t,n){return Cy(e,t,n)??by(e,n)}function Sy(e,t,n){let r=e.variableCollections.get(t);return!r||r.modes.some(e=>e.modeId===n)}function Cy(e,t,n){let r=e.nodes.get(t);for(;r;){let t=r.variableModes[n];if(t&&Sy(e,n,t))return t;r=r.parentId?e.nodes.get(r.parentId):void 0}return null}function wy(e,t){let n=[...t],r=/* @__PURE__ */ new Set,i=/* @__PURE__ */ new Set;for(let t=n.pop();t!==void 0;t=n.pop()){if(r.has(t))continue;r.add(t);let a=e.variables.get(t);if(a){i.add(a.collectionId);for(let e of Object.values(a.valuesByMode))rg(n,vy(e))}}return i}function Ty(e,t,n,r){let i=e.variables.get(t);return r2(e,t,t=>n&&i?.collectionId===t?n:by(e,t),r)}var Ey=class extends vv{code;variableId;name=`VariableResolutionError`;constructor(e,t,n){super(n),this.code=e,this.variableId=t}};function e2(e,t){return t===`COLOR`?typeof e==`object`&&`r`in e:t===`EASING`?typeof e==`object`&&`easing`in e:t===`BOOLEAN`?typeof e==`boolean`:t===`STRING`?typeof e==`string`:typeof e==`number`}function t2(e,t,n,r=/* @__PURE__ */ new Set,i,a){let o=i?.get(t);if(o!==void 0)return o;if(r.has(t))throw new Ey(`cycle`,t,`Circular variable reference`);if(r.size>=64)throw new Ey(`depth`,t,`Too many linked variables`);let s=e.variables.get(t);if(!s)throw new Ey(`missing-variable`,t,`Missing variable: ${t}`);let c=a?.get(t)??o2(e,s,n(s.collectionId));if(c===void 0)throw new Ey(`missing-value`,t,`Missing value: ${s.name}`);return n2(e,s,c,n,r,i,a)}function n2(e,t,n,r,i,a,o){let s=t.id;i.add(s);try{let c=yy(n,t=>t2(e,t,r,i,a,o));if(c===void 0||!e2(c,t.type))throw new Ey(`type`,s,`Wrong result type: ${t.name}`);if(typeof c==`number`&&!Number.isFinite(c))throw new Ey(`non-finite`,s,`Non-finite value: ${t.name}`);return a?.set(s,c),c}finally{i.delete(s)}}function r2(e,t,n,r,i){let a=i?.get(t);if(a!==void 0)return a;let o=e.variables.get(t);if(!o)return;let s=t;for(let a=r?.size??0;a<64;a++){let a=s===t?o:e.variables.get(s);if(!a||r?.has(s))return;let c=o2(e,a,n(a.collectionId));if(typeof c==`object`&&`aliasId`in c)s=c.aliasId;else return a2(typeof c==`object`&&`expression`in c?i2(e,a,c,n,r,i):c,o.type)}}function i2(e,t,n,r,i,a){try{return n2(e,t,n,r,i??/* @__PURE__ */ new Set,a??/* @__PURE__ */ new Map)}catch{}}function a2(e,t){if(e!==void 0&&e2(e,t))return typeof e==`number`&&!Number.isFinite(e)?void 0:e}function o2(e,t,n){let r=t.valuesByMode;if(Object.hasOwn(r,n))return r[n];let i=e.variableCollections.get(t.collectionId)?.defaultModeId??``;return Object.hasOwn(r,i)?r[i]:Object.values(r).at(0)}function s2(e,t){let n=Ty(e,t);if(n&&typeof n==`object`&&`r`in n)return n}function c2(e,t){let n=Ty(e,t);return typeof n==`number`?n:void 0}function l2(e,t,n){let r=d2(e,t,n);if(r&&typeof r==`object`&&`r`in r)return r}function u2(e,t,n){let r=d2(e,t,n);return typeof r==`number`?r:void 0}function d2(e,t,n){return r2(e,n,n=>xy(e,t,n))}function f2(e,t,n){let r=d2(e,t,n);return typeof r==`string`?r:void 0}function p2(e,t){let n=[],r=[...t];for(let t=r.pop();t!==void 0;t=r.pop()){let i=e.getNode(t);if(i){n.push(i);for(let e of i.childIds)r.push(e)}}return n}const m2=/* @__PURE__ */ new WeakMap,h2=[`fills`,`strokes`];function g2(e){let t=[];for(let[n,r]of Object.entries(e.boundVariables)){let i=ea(n);i&&e[i.list].at(i.index)&&t.push({field:n,...i,variableId:r})}return t}function _2(e){for(let t in e.boundVariables)if(ea(t))return!0;return!1}function v2(e){return{r:e.color.r,g:e.color.g,b:e.color.b,a:e.opacity}}const y2=1e-6;function b2(e,t){return Math.abs(e.r-t.r)<=y2&&Math.abs(e.g-t.g)<=y2&&Math.abs(e.b-t.b)<=y2&&Math.abs(e.a-t.a)<=y2}function x2(e,t,n){let r={};for(let i of wy(e,[n]))r[i]=Cy(e,t.id,i);return r}function S2(e,t,n,r,i){let a=m2.get(e)?.get(t.field);return a?.variableId===t.variableId?!b2(a.color,r)||!j(a.modes,i):!b2(v2(n),r)}function C2(e,t){let n=m2.get(e);n&&m2.set(t,new Map(n))}function w2(e,t,n,r){let i=m2.get(e);i||(i=/* @__PURE__ */ new Map,m2.set(e,i)),i.set(t.field,{variableId:t.variableId,color:{...n},modes:r})}function T2(e,t){Object.assign(e,{color:{...t,a:1},opacity:t.a})}function E2(e,t){return b2(v2(e),t)&&e.color.a===1}function e4(e,t,n){let r={copied:!1},i=e.closest(t.id,e=>e.type===`INSTANCE`&&(r.copied=!0,cs(e.instanceOverrides,e.id,t.id,n)));return r.copied&&!i}function t4(e,t,n){let r,i;for(let a of g2(t)){let o=e.resolveColorVariableForNode(t.id,a.variableId),s=t[a.list].at(a.index);if(!o||!s)continue;let c=x2(e,t,a.variableId),l=S2(t,a,s,o,c);w2(t,a,o,c),!n(a.field)&&!l||E2(s,o)||(a.list===`fills`?(r??=mc(t.fills),T2(r[a.index],o)):(i??=hc(t.strokes),T2(i[a.index],o)))}let a={};r&&(a.fills=r),i&&(a.strokes=i),(r||i)&&function(e,t,n){let r=h2.every(r=>!n[r]||e4(e,t,r)),i=()=>e.updateNode(t.id,n);r?e.applyComponentDerivedDuring(i):i()}(e,t,a)}function n4(e,t,n){let r;for(let[i,a]of Object.entries(n.boundVariables??{})){let o=ea(i),s=o?.list===`fills`?n.fills?.at(o.index):void 0,c=s&&a&&e.resolveColorVariableForNode(t,a);o&&s&&c&&!E2(s,c)&&(r??=mc(n.fills??[]),T2(r[o.index],c))}return r??null}const r4=()=>!1,i4=()=>!0;function a4(e,t){_2(t)&&t4(e,t,r4)}function o4(e,t,n){ea(n)&&t4(e,t,e=>e===n)}function s4(e,t){for(let n of p2(e,[t]))_2(n)&&t4(e,n,i4)}function c4(e,t,n){for(let r of g2(t)){if(!n[r.list])continue;let i=e.resolveColorVariableForNode(t.id,r.variableId);i&&w2(t,r,i,x2(e,t,r.variableId))}}function l4(e,t,n){if(e.isApplyingImportedState||e.variableCollections.size===0)return;let r=e.nodes.get(t)?.parentId;if(!r)return;let i=n&&e.nodes.has(n)?n:null,a=new Set([...e.variableCollections.keys()].filter(t=>!i||Cy(e,i,t)!==Cy(e,r,t)));if(a.size===0)return;let o=/* @__PURE__ */ new Map,s=t=>{let n=o.get(t);return n===void 0&&(n=[...wy(e,[t])].some(e=>a.has(e)),o.set(t,n)),n};for(let n of p2(e,[t]))g2(n).some(e=>s(e.variableId))&&t4(e,n,r4)}function u4(e,t,n){return e[n].some((r,i)=>{let a=`${n}/${i}/color`;return a in t&&t[a]!==e.boundVariables[a]})}function d4(e,t,n){let r=n.boundVariables??t.boundVariables;for(let i of h2)!n[i]&&u4(t,r,i)&&Object.assign(n,{[i]:i===`fills`?mc(t.fills):hc(t.strokes)}),n[i]?.forEach((n,a)=>{let o=`${i}/${a}/color`,s=r[o];if(!s)return;let c={field:o,list:i,index:a,variableId:s},l=t[i].at(a),u=l!==void 0&&t.boundVariables[o]===s;u&&(n.color={...l.color},n.opacity=l.opacity);let d=e.resolveColorVariableForNode(t.id,s);if(!d)return;let f=x2(e,t,s);(!u||S2(t,c,l,d,f))&&T2(n,d),w2(t,c,d,f)})}const f4=[`text`,`fontSize`,`fontFamily`,`fontWeight`,`italic`,`letterSpacing`,`styleRuns`,`fontVariations`,`opticalSizeFromFontSize`,`fontFeatures`,`textParagraphs`,`listSpacing`,`paragraphSpacing`,`paragraphIndent`,`hangingList`,`leadingTrim`],p4=[...f4,`lineHeight`,`textCase`,`textDirection`,`textAlignHorizontal`,`textAlignVertical`],m4=[`width`,`height`,`textAutoResize`,`maxLines`],h4=[`fontFamily`,`fontSize`,`fontWeight`,`italic`,`lineHeight`,`letterSpacing`,`paragraphSpacing`,`paragraphIndent`,`textAlignHorizontal`,`textAlignVertical`,`textCase`,`textDecoration`,`textDecorationStyle`,`textDecorationThickness`,`textUnderlineOffset`,`textDecorationFills`,`textDecorationSkipInk`,`fontFeatures`,`fontVariations`,`opticalSizeFromFontSize`];function g4(e){return e===`VERTICAL`?`VERTICAL`:`HORIZONTAL`}function _4(e,t,n){return e.layoutMode===`NONE`?!1:n===g4(e.layoutMode)?t.layoutGrow>0:t.layoutAlignSelf===`STRETCH`||t.layoutAlignSelf===`AUTO`&&e.layoutMode!==`GRID`&&e.counterAxisAlign===`STRETCH`}function v4(e,t){if(e.type===`TEXT`)return function(e,t){return e===`WIDTH_AND_HEIGHT`||t===`VERTICAL`&&e===`HEIGHT`}(e.textAutoResize,t);let n=function(e,t){if(e.layoutMode!==`NONE`)return t===g4(e.layoutMode)?`primaryAxisSizing`:`counterAxisSizing`}(e,t);return n!==void 0&&e[n]===`HUG`}function y4(e,t,n){return function(e,t,n){let r=function(e,t){if(e&&e.layoutMode!==`NONE`&&t.layoutPositioning!==`ABSOLUTE`)return e}(e,t);return r&&_4(r,t,n)?`FILL`:v4(t,n)&&(r||t.layoutMode!==`NONE`)?`HUG`:`FIXED`}(function(e,t){return t.parentId?e.getNode(t.parentId):void 0}(e,t),t,n)}const b4=new Set(f4);function x4(e,t,n,r){let i={...t,...r};if(i.type===`TEXT`){if(p4.every(e=>j(i[e],n[e])))return{width:!1,height:!1};let e=i.textAutoResize;return{width:e===`WIDTH_AND_HEIGHT`,height:e===`WIDTH_AND_HEIGHT`||e===`HEIGHT`}}let a=t=>{let n=y4(e,i,t);return n===`FILL`||n===`HUG`&&i.layoutMode!==`NONE`};return{width:a(`HORIZONTAL`),height:a(`VERTICAL`)}}function S4(e,t,n,r,i){let a=x4(e,n,r,t);if(a.width&&Reflect.deleteProperty(t,`width`),a.height&&Reflect.deleteProperty(t,`height`),!i)return;let o={...n,...t},s=function(e,t,n,r){let i=i0({position:e.x,size:e.width},t.width,n),a=i0({position:e.y,size:e.height},t.height,r);return{x:i.position,y:a.position,width:i.size,height:a.size}}(i.placed,o,o.horizontalConstraint,o.verticalConstraint);i.x&&o.width!==i.placed.width&&(t.x=s.x),i.y&&o.height!==i.placed.height&&(t.y=s.y)}function C4(e,t){return{instanceId:e,overrides:t,matched:/* @__PURE__ */ new Set,leftovers:/* @__PURE__ */ new Set}}function w4(e,t){return ss(t.overrides,t.instanceId,e)}function T4(e,t,n){if(t.type===`INSTANCE`||cs(n.overrides,n.instanceId,t.id,`componentId`))return!1;let r=t.componentId?e.nodes.get(t.componentId):void 0;return!r||!av(e,t,iv(r))}function E4(e,t){if(t.copies)return t.copies;let n=/* @__PURE__ */ new Map,r=i=>{for(let a of i.childIds){let i=e.nodes.get(a);if(!i)continue;let o=w4(i,t);o&&n.set(o,[...n.get(o)??[],i]),T4(e,i,t)&&r(i)}},i=e.nodes.get(t.instanceId);return i&&r(i),t.copies=n,n}function e3(e,t,n,r){return E4(e,t).get(n)?.find(n=>!t.matched.has(n.id)&&e.nodes.has(n.id)&&n.id!==r&&!e.isDescendant(r,n.id))}function t3(e,t,n){let r=E4(e,t);return r.size!==0&&(e.nodes.get(n)?.childIds??[]).some(n=>r.get(n)?.some(e=>!t.matched.has(e.id))||t3(e,t,n))}const n3=/* @__PURE__ */ new WeakMap;function r3(e){let t=n3.get(e);return t||(t={byInstance:/* @__PURE__ */ new Map,removals:[]},n3.set(e,t)),t}function i3(e,t){if(t.keys.length===0)return;let n=r3(e);for(n.removals.push(t);n.removals.length>200;){let e=n.removals.shift();for(let[t,r]of e?.keys??[]){let i=n.byInstance.get(t);i&&i.get(r)?.removals===e&&(i.delete(r),i.size===0&&n.byInstance.delete(t))}}}const a3=/* @__PURE__ */ new WeakMap;function o3(e,t){let n=a3.get(e);if(n)return t(n);let r={keys:[]};a3.set(e,r);try{return t(r)}finally{a3.delete(e),i3(e,r)}}function s3(e,t,n,r){let i=r3(e),a=i.byInstance.get(t.instanceId),o=a?.get(n);if(!a||!o)return;a.delete(n),a.size===0&&i.byInstance.delete(t.instanceId);let s=o.nodes.at(0);if(s&&!o.nodes.some(t=>e.nodes.has(t.id))){for(let t of o.nodes){let{id:n,type:i,parentId:a,childIds:o,...c}=structuredClone(t);e.createNodeWithId(n,i,n===s.id?r:a,c)}for(let[e,n]of o.overrides)t.overrides.descendants.set(e,new Map(n));return e.nodes.get(s.id)}}function c3(e,t,n){let r=r3(e);for(let i of t.leftovers){let a=e.nodes.get(i),o=a?w4(a,t):void 0;if(!a||!o||t.matched.has(i))continue;let s=[],c=t=>{s.push(structuredClone(t));for(let n of t.childIds){let t=e.nodes.get(n);t&&c(t)}};c(a);let l=/* @__PURE__ */ new Map;for(let e of s){let n=t.overrides.descendants.get(e.id);n&&l.set(e.id,new Map(n)),t.overrides.descendants.delete(e.id)}let u=r.byInstance.get(t.instanceId);u||(u=/* @__PURE__ */ new Map,r.byInstance.set(t.instanceId,u)),u.set(o,{nodes:s,overrides:l,removals:n}),n.keys.push([t.instanceId,o]),e.deleteNode(i)}t.leftovers.clear()}function l3(e,t){let n=/* @__PURE__ */ new Set;return e.closest(t,t=>{if(t.type===`COMPONENT`&&n.add(t.id),t.type===`INSTANCE`){let r=ev(e,t);r&&n.add(r.id)}return!1}),n}function u3(e,t,n){let r=l3(e,n);if(r.size===0)return!1;let i=/* @__PURE__ */ new Set;function a(t){if(r.has(t))return!0;if(i.has(t))return!1;i.add(t);let n=e.getNode(t);return n?n.type===`INSTANCE`&&n.componentId&&a(n.componentId)?!0:n.childIds.some(a):!1}return a(t)}function d3(e,t,n){return e.getNode(t)?.type===`COMPONENT`&&!u3(e,t,n)}const f3=[`fills`,`strokes`,`effects`,`opacity`,`blendMode`],p3=[`strokeWeight`,`strokeAlign`,`strokeCap`,`strokeJoin`,`strokeMiterLimit`,`dashPattern`,`independentStrokeWeights`,`borderTopWeight`,`borderRightWeight`,`borderBottomWeight`,`borderLeftWeight`],m3=[`cornerRadius`,`topLeftRadius`,`topRightRadius`,`bottomRightRadius`,`bottomLeftRadius`,`independentCorners`,`cornerSmoothing`];Object.freeze({listType:`NONE`,indentation:0});const h3=[`listSpacing`,`paragraphSpacing`,`paragraphIndent`];function g3(e){return h3.some(t=>e[t]!==void 0)}function _3(e,t,n){let{[t]:r,...i}=e;return n===void 0?i:{...i,[t]:n}}function v3(e,t){let n=e.slice(0,t).map(e=>({...e}));for(;n.length>0;){let e=n[n.length-1];if(e.listType!==`NONE`||e.indentation!==0||g3(e))break;n.pop()}return n}function y3(e,t){return e==null?null:e*t}function b3(e,t){return e.map(e=>({...structuredClone(e),offset:{x:e.offset.x*t,y:e.offset.y*t},radius:e.radius*t,spread:e.spread*t,...e.progressive?{progressive:{...structuredClone(e.progressive),startRadius:e.progressive.startRadius*t}}:{}}))}function x3(e,t){return e.map(e=>({...structuredClone(e),scale:e.scale==null?void 0:e.scale*t,spacing:e.spacing==null?void 0:e.spacing*t,patternSpacing:e.patternSpacing?{x:e.patternSpacing.x*t,y:e.patternSpacing.y*t}:void 0,noiseSize:e.noiseSize?{x:e.noiseSize.x*t,y:e.noiseSize.y*t}:void 0}))}const S3=[`fontSize`,`lineHeight`,`letterSpacing`,`paragraphSpacing`,`paragraphIndent`,`listSpacing`],C3=new Set(S3);function w3(e){return C3.has(e)}function T3(e,t){return typeof e==`number`?e*t:typeof e==`object`&&e&&`unit`in e&&`value`in e?ms(e,t):e}function E3(e,t){let n={...e};for(let[r,i]of Object.entries(e))w3(r)&&Object.assign(n,{[r]:T3(i,t)});return n}function e6(e,t){return e.map(e=>({...structuredClone(e),style:{...structuredClone(e.style),fontSize:e.style.fontSize==null?void 0:e.style.fontSize*t,letterSpacing:e.style.letterSpacing&&ms(e.style.letterSpacing,t),lineHeight:e.style.lineHeight&&ms(e.style.lineHeight,t),textDecorationThickness:y3(e.style.textDecorationThickness??null,t),textUnderlineOffset:y3(e.style.textUnderlineOffset??null,t)}}))}function t6(e,t){return e.map(e=>{let n={...e};for(let r of h3){let i=e[r];i!==void 0&&(n[r]=i*t)}return n})}function n6(e,t){return e.map(e=>({...structuredClone(e),offset:e.offset==null?void 0:e.offset*t,sectionSize:e.sectionSize==null?void 0:e.sectionSize*t,gutterSize:e.gutterSize==null?void 0:e.gutterSize*t}))}function r6(e,t){return e.map(e=>({...e,value:e.sizing===`FIXED`?e.value*t:e.value}))}function i6(e,t){if(!e.vectorNetwork)return null;let n=bc(e.vectorNetwork);for(let e of n.vertices)e.x*=t,e.y*=t;for(let e of n.segments)e.tangentStart.x*=t,e.tangentStart.y*=t,e.tangentEnd.x*=t,e.tangentEnd.y*=t;for(let e of n.regions)e.fills&&=x3(e.fills,t);return n}function a6(e,t){if(!e.textPathData&&!E1(e))return{};let n=e.textPathBox;return{derivedTextGlyphs:tl(e.derivedTextGlyphs)?.map(e=>({...e,x:e.x*t,y:e.y*t,fontSize:e.fontSize*t,...e.advance===void 0?{}:{advance:e.advance*t}}))??null,textPathBox:n&&{x:n.x*t,y:n.y*t,width:n.width*t,height:n.height*t}}}function o6(e,t,n){return{x:n?e.x*t:e.x,y:n?e.y*t:e.y,width:e.width*t,height:e.height*t,minWidth:y3(e.minWidth,t),maxWidth:y3(e.maxWidth,t),minHeight:y3(e.minHeight,t),maxHeight:y3(e.maxHeight,t),cornerRadius:e.cornerRadius*t,topLeftRadius:e.topLeftRadius*t,topRightRadius:e.topRightRadius*t,bottomRightRadius:e.bottomRightRadius*t,bottomLeftRadius:e.bottomLeftRadius*t,...E3(di(e,S3),t),textDecorationThickness:y3(e.textDecorationThickness,t),textUnderlineOffset:y3(e.textUnderlineOffset,t),styleRuns:e6(e.styleRuns,t),textParagraphs:t6(e.textParagraphs,t),derivedTextHeight:y3(e.derivedTextHeight,t),itemSpacing:e.itemSpacing*t,counterAxisSpacing:e.counterAxisSpacing===null?null:e.counterAxisSpacing*t,paddingTop:e.paddingTop*t,paddingRight:e.paddingRight*t,paddingBottom:e.paddingBottom*t,paddingLeft:e.paddingLeft*t,gridColumnGap:e.gridColumnGap*t,gridRowGap:e.gridRowGap*t,gridTemplateColumns:r6(e.gridTemplateColumns,t),gridTemplateRows:r6(e.gridTemplateRows,t),strokes:function(e,t){return e.map(e=>({...structuredClone(e),weight:e.weight*t,dashPattern:e.dashPattern?.map(e=>e*t)}))}(e.strokes,t),strokeWeight:e.strokeWeight*t,dashPattern:e.dashPattern.map(e=>e*t),borderTopWeight:e.borderTopWeight*t,borderRightWeight:e.borderRightWeight*t,borderBottomWeight:e.borderBottomWeight*t,borderLeftWeight:e.borderLeftWeight*t,strokeMiterLimit:e.strokeMiterLimit,effects:b3(e.effects,t),fills:x3(e.fills,t),layoutGrids:n6(e.layoutGrids,t),vectorNetwork:i6(e,t),fillGeometry:wc(e.fillGeometry,t,t),strokeGeometry:wc(e.strokeGeometry,t,t),...a6(e,t)}}function s6(e,t){return e.map(e=>{let{boundVariables:n,textStyleId:r,fillStyleId:i,hyperlink:a}=e.style,o=a?.type===`NODE`&&t.node!==void 0;if(!n&&!r&&!i&&!o)return e;let s={...e.style};return a?.type===`NODE`&&t.node&&(s.hyperlink={type:`NODE`,value:t.node(a.value)}),n&&(s.boundVariables=Object.fromEntries(Object.entries(n).map(([e,n])=>[e,t.variable(n)]))),r&&(s.textStyleId=t.style(r)),i&&(s.fillStyleId=t.style(i)),{...e,style:s}})}const c6=Object.values({fill:`fillStyleId`,stroke:`strokeStyleId`,text:`textStyleId`,effect:`effectStyleId`,grid:`gridStyleId`}),l6=[`fontFamily`,`fontWeight`,`italic`,`fontStyle`,`fontSize`,`lineHeight`,`letterSpacing`,`textDecoration`,`textCase`,`fontFeatures`],u6=[`paragraphSpacing`,`paragraphIndent`,`listSpacing`],d6={fill:[`fills`],stroke:[`strokes`],text:[...l6,...u6],effect:[`effects`],grid:[`layoutGrids`]};function f6(e){let t=/* @__PURE__ */ new Map;for(let n of e.getAllNodes())n.sharedStyleType!==null&&n.source.id&&t.set(n.source.id,n);return t}const p6=new Set(d6.text);function m6(e){return p6.has(e)}const h6=[`name`,`text`,...h4,`textDirection`,`textAutoResize`,`textTruncation`,`maxLines`,`leadingTrim`,`listSpacing`,`hangingList`,`styleRuns`,`textParagraphs`],g6={fillStyleId:`fills`,styleRuns:`text`,textParagraphs:`text`},_6=[...al,`horizontalConstraint`,`verticalConstraint`,`layoutPositioning`,`counterAxisAlignContent`,`isMask`,`maskType`,`maskIsOutline`,`booleanOperation`,`isExposedInstance`,`connectorStart`,`connectorEnd`,`connectorLineType`,`connectorStartCap`,`connectorEndCap`,`shapeWithTextType`,`slide`,`animation`,`keyframeTracks`,`timeline`,`motionPresets`,`shapeUserHeight`,`shapeTruncates`],v6=function(e,t){let n=new Set(t);return e.filter(e=>!n.has(e))}([...ol,...cl,...f3,...p3,...m3,...sl,`itemReverseZIndex`,`gridPosition`,`clipsContent`,`layoutGrids`,`arcData`,`pointCount`,`starInnerRadius`,`boundVariables`,`variableModes`,...c6],_6),y6=[`layoutGrow`,`layoutAlignSelf`,`locked`],b6=[...v6,...h6,...y6,`visible`],x6=[...b6,..._6],S6=e=>!1;function C6(e){let t=/* @__PURE__ */ new Set;for(let n of e){let e=[...n].some(e=>To(e)!==null);for(let r of n)r===`boundVariables`&&e||t.add(r)}return e=>{if(t.has(e))return!0;let n=To(e);if(n===null)return!1;let r=ea(n);return r?t.has(r.list):t.has(`effects`)&&aa(n)!==null}}function w6(e){return pi(e.boundVariables)&&pi(e.variableBindingScales)}function T6(e,t,n,r){if(r(`boundVariables`)||w6(t)&&w6(e))return;let i={...t.boundVariables},a={...t.variableBindingScales};for(let n of/* @__PURE__ */ new Set([...Object.keys(t.boundVariables),...Object.keys(e.boundVariables),...Object.keys(e.variableBindingScales)]))r(wo(n))&&(Object.hasOwn(e.boundVariables,n)?i[n]=e.boundVariables[n]:Reflect.deleteProperty(i,n),e.variableBindingScales[n]===void 0?Reflect.deleteProperty(a,n):a[n]=e.variableBindingScales[n]);n.boundVariables=i,n.variableBindingScales=a}function E6(e,t,n){return n(t)||t in e.boundVariables&&(n(`boundVariables`)||n(wo(t)))}function eb(e,t){let n=[];return t.parentId&&e.closest(t.parentId,e=>(e.type===`INSTANCE`&&n.push(new Set(e.instanceOverrides.descendants.get(t.id)?.keys())),!1)),n}function tb(e,t,n){let r=eb(e,t);if(r.push(new Set(n.descendants.get(t.id)?.keys())),t.instanceOverrides.self.size===0&&r.every(e=>e.size===0))return S6;let i=C6(r);return e=>i(e)||tv(t,e)}function nb(e,t,n,r=!1){if(t.type!==`INSTANCE`||!t.componentId)return;let i=e.getNode(t.componentId);if(!i)return;let a=(i,o)=>{let s=/* @__PURE__ */ new Map;for(let n of e.getChildren(o.id)){let e=ss(t.instanceOverrides,t.id,n);if(e){if(r&&s.has(e))throw Error(`Ambiguous component-property target ${e}`);s.set(e,n)}}for(let t of i.childIds){let r=e.getNode(t),i=s.get(t);r&&i&&n(r,i)&&a(r,i)}};a(i,t)}function rb(e,t){if(t.type!==`INSTANCE`)return[];let n=ev(e,t);if(!n)return[];let r=n.parentId?e.getNode(n.parentId):null;return r?.type===`COMPONENT_SET`?[r,n]:[n]}function ib(e,t){let n=/* @__PURE__ */ new Map;for(let r of rb(e,t))for(let e of r.componentPropertyDefinitions)n.has(e.id)||n.set(e.id,e);return[...n.values()]}function ab(e,t){let n=e.getNode(t);if(n?.type===`COMPONENT`)return n;if(n?.type===`COMPONENT_SET`){let t=n.childIds.find(t=>e.getNode(t)?.type===`COMPONENT`);return t?e.getNode(t)??null:null}for(let n of e.getAllNodes())if(n.type===`COMPONENT`&&(n.componentKey===t||n.sourceLibraryKey===t||n.source.id===t))return n;return null}function ob(e,t,n){let r=[];return nb(e,t,(e,t)=>{let i=e.componentPropertyReferences.find(e=>e.propertyId===n);return i&&r.push({node:t,field:i.field,source:e}),!0},!0),r}function sb(e,t,n,r){for(let i of n)i.field===`TEXT`&&i.node.type===`TEXT`&&(e.updateNode(i.node.id,{text:r}),rv(e,i.node.id)&&N(t.instanceOverrides,t.id,i.node.id,`text`,r))}function cb(e,t,n,r){for(let i of n){if(i.field!==`VISIBLE`)continue;let n=rv(e,i.node.id);e.updateNode(i.node.id,{visible:r===`true`}),n&&N(t.instanceOverrides,t.id,i.node.id,`visible`,r===`true`)}}function lb(e,t,n,r){for(let i of n)i.field===`INSTANCE_SWAP`&&i.node.type===`INSTANCE`&&(e.swapInstanceComponent(i.node.id,r.id),N(t.instanceOverrides,t.id,i.node.id,`name`,r.name),N(t.instanceOverrides,t.id,i.node.id,`componentId`,r.id),N(t.instanceOverrides,t.id,i.node.id,`sourceComponentId`,i.source.id),e.updateNode(t.id,{instanceOverrides:t.instanceOverrides}))}function ub(e,t,n,r){let i=e.getNode(t);if(i?.type!==`INSTANCE`||n.type===`VARIANT`)return null;let a=ob(e,i,n.id),o=n.type===`INSTANCE_SWAP`?ab(e,r):null;return n.type===`INSTANCE_SWAP`&&!o?null:(n.type===`TEXT`?sb(e,i,a,r):n.type===`BOOLEAN`?cb(e,i,a,r):o&&lb(e,i,a,o),e.updateNode(i.id,{componentPropertyAssignments:{...i.componentPropertyAssignments,[n.id]:n.type===`INSTANCE_SWAP`&&o?o.id:r}}),n.type===`INSTANCE_SWAP`?o:i)}function db(e,t){let n=e.getNode(t);if(n?.type!==`INSTANCE`)return[];let r=new Map(ib(e,n).map(e=>[e.id,e])),i=[];for(let[a,o]of Object.entries(n.componentPropertyAssignments)){let n=r.get(a);n&&n.type!==`VARIANT`&&(ub(e,t,n,o),i.push(n))}return i}const fb={VISIBLE:`visible`,TEXT:`text`,INSTANCE_SWAP:`componentId`};function pb(e,t,n){let r=t.componentId?e.nodes.get(t.componentId):void 0;for(let t=0;r?.type===`INSTANCE`&&t<16;t++)r=r.componentId?e.nodes.get(r.componentId):void 0;let i=r?.parentId?e.nodes.get(r.parentId):void 0,a=i?.type===`COMPONENT_SET`?i:void 0;return[r,a].flatMap(e=>e?.componentPropertyDefinitions??[]).some(e=>e.id===n)}function mb(e,t,n){let r=t.parentId?e.nodes.get(t.parentId):void 0;for(;r;){if(r.type===`INSTANCE`){if(Object.hasOwn(r.componentPropertyAssignments,n))return{instance:r,value:r.componentPropertyAssignments[n]};if(pb(e,r,n))return}r=r.parentId?e.nodes.get(r.parentId):void 0}}function hb(e,t,n){return mb(e,t,n)?.value}function gb(e,t,n){return e.findLastIndex(e=>e.instanceOverrides.descendants.get(t.id)?.has(n))}function _b(e,t,n,r){let i=function(e,t){let n=[];return t.parentId&&e.closest(t.parentId,e=>(e.type===`INSTANCE`&&n.push(e),!1)),n}(e,t),a=gb(i,t,`text`);if(a<0)return!1;let o=gb(i,r.instance,ts(n));return a>(o<0?i.indexOf(r.instance):o)}function vb(e,t,n){return hb(e,t,n)!==void 0}function yb(e,t){for(let n of t.componentPropertyReferences){let r=fb[n.field];if(!r)continue;let i=hb(e,t,n.propertyId);i!==void 0&&(r===`visible`?e.updateNode(t.id,{visible:i===`true`}):r===`text`?e.updateNode(t.id,{text:i}):r===`componentId`&&t.type===`INSTANCE`&&e.nodes.has(i)&&e.swapInstanceComponent(t.id,i))}for(let n of e.getChildren(t.id))yb(e,n)}function bb(e,t,n){let r=/* @__PURE__ */ new Set;for(let i of n.componentPropertyReferences){let n=fb[i.field];n&&vb(e,t,i.propertyId)&&r.add(n)}return r}function xb(e,t,n){let r={};for(let i of n.componentPropertyReferences){let n=mb(e,t,i.propertyId);n&&(i.field===`TEXT`&&t.type===`TEXT`?_b(e,t,i.propertyId,n)||(r.text=n.value):i.field===`VISIBLE`&&(r.visible=n.value===`true`))}return r}const Sb=/* @__PURE__ */ new Set([`sourceComponentId`,`componentId`]),Cb=/* @__PURE__ */ new WeakMap;function wb(e,t){let n=Cb.get(e.graph);!n&&t&&(n=/* @__PURE__ */ new Map,Cb.set(e.graph,n));let r=n?.get(e.instance.id);return!r&&n&&t&&(r=/* @__PURE__ */ new Map,n.set(e.instance.id,r)),r}function Tb(e,t){let n=[],r=t;for(;r.id!==e.instance.id;){let t=r.parentId?e.graph.getNode(r.parentId):void 0;if(!t)return;let i=0;for(let n of t.childIds){if(n===r.id)break;e.graph.getNode(n)?.name===r.name&&i++}n.push(`${r.name} ${i}`),r=t}return n.reverse().join(``)}function Eb(e,t,n,r,i){let a=new Map([...i].filter(([e])=>!Sb.has(e))),o=i.has(`componentId`)&&t.type===`INSTANCE`?ev(e,t)?.id:void 0;if(a.size===0&&!o)return;let s={},c={},l={};for(let e of a.keys()){let n=To(e),r=ns(e);r===void 0?n===null?e in t&&e!==`boundVariables`&&Object.assign(s,{[e]:structuredClone(t[e])}):c[n]={variableId:t.boundVariables[n],scale:t.variableBindingScales[n]}:Object.hasOwn(t.componentPropertyAssignments,r)&&(l[r]=t.componentPropertyAssignments[r])}return{owner:n,self:r,fields:a,values:s,bindings:c,allBindings:a.has(`boundVariables`)?{boundVariables:{...t.boundVariables},scales:{...t.variableBindingScales}}:void 0,swappedTo:o,assignments:l}}function e8(e,t,n){let r=[];for(let n of e.owners){let i=n.instanceOverrides.descendants.get(t.id);if(!i)continue;e.willChange(n),n.instanceOverrides.descendants.delete(t.id);let a=Eb(e.graph,t,{id:n.id},!1,i);a&&r.push(a)}for(let i of n){let n=i.instanceOverrides.descendants.get(t.id),a=Tb(e,i),o=n&&a?Eb(e.graph,t,{path:a},!1,n):void 0;o&&r.push(o)}let i=t.type===`INSTANCE`?Tb(e,t):void 0,a=i?Eb(e.graph,t,{path:i},!0,t.instanceOverrides.self):void 0;return a&&r.push(a),r}function t8(e,t,n=[]){let r=Tb(e,t),i=e8(e,t,n);r&&i.length>0?wb(e,!0).set(r,i):r&&wb(e,!1)?.delete(r);let a=t.type===`INSTANCE`?[...n,t]:n;for(let n of e.graph.getChildren(t.id))t8(e,n,a)}function n8(e,t){if(`id`in t)return e.owners.find(e=>e.id===t.id);let n=e.instance;for(let r of t.path.split(``)){let[t,i]=r.split(`\0`);n=n?e.graph.getChildren(n.id).filter(e=>e.name===t)[Number(i)]:void 0}return n?.type===`INSTANCE`?n:void 0}function r8(e,t,n){let r=n.find(e=>e.swappedTo)?.swappedTo;return r&&t.type===`INSTANCE`&&e.graph.getNode(r)&&ev(e.graph,t)?.id!==r&&e.graph.swapInstanceComponent(t.id,r),e.graph.getNode(t.id)??t}function i8(e,t){let n={...e.boundVariables},r={...e.variableBindingScales};for(let{bindings:e,allBindings:i}of t){i&&(n={...i.boundVariables},r={...i.scales});for(let[t,{variableId:i,scale:a}]of Object.entries(e))n=i?{...n,[t]:i}:li(n,[t]),r=a===void 0?li(r,[t]):{...r,[t]:a}}return{boundVariables:n,scales:r}}function a8(e,t,n){let r=n.flatMap(t=>{let n=n8(e,t.owner);return n?[{entry:t,owner:n}]:[]}),i=r.map(({entry:e})=>e),a=r8(e,t,i),o={};for(let{entry:t,owner:n}of r){let{self:r,fields:i,values:s}=t;e.willChange(n);let c=r?n.instanceOverrides.self:n.instanceOverrides.descendants.get(a.id),l=new Map([...c??[],...i]);r?n.instanceOverrides.self=l:n.instanceOverrides.descendants.set(a.id,l),Object.assign(o,structuredClone(s))}let{boundVariables:s,scales:c}=i8(a,i);j(s,a.boundVariables)||(o.boundVariables=s),j(c,a.variableBindingScales)||(o.variableBindingScales=c);let l=Object.assign({},...i.map(e=>e.assignments)),u=Object.keys(l).length>0;u&&(o.componentPropertyAssignments={...a.componentPropertyAssignments,...l}),Object.keys(o).length>0&&e.graph.updateNode(a.id,o),u&&db(e.graph,a.id)}function o8(e,t){let n=wb(e,!1);if(!n?.size)return;let r=t=>{let i=Tb(e,t),a=i?n.get(i):void 0;a&&a8(e,t,a);for(let n of e.graph.getChildren(t.id))r(n)};r(t)}const s8=new Set(l6),c8=Object.freeze({});function l8(e){let t;for(let n in e.boundVariables)s8.has(n)&&(t??={},t[n]=e.boundVariables[n]);return t??c8}function u8(e){let t=/* @__PURE__ */ new Map;return n=>{if(!t.has(n)){let r=e.getSharedStyleNode(n,`TEXT`);t.set(n,r&&l8(r))}return t.get(n)}}function d8(e,t,n){let r=t&&n(t)?Object.keys(e).filter(m6):[];return r.length===0?e:li(e,r)}function f8(e,t){return e&&t(e)||c8}function p8(e,t){return e.type===`TEXT`?f8(e.textStyleId,t):c8}function m8(e,t){return f8(e.style.textStyleId,t)}function h8(e,t){return t===c8?e:pi(e)?t:{...e,...t}}function g8(e,t){return h8(function(e,t){return e.type===`TEXT`?d8(e.boundVariables,e.textStyleId,t):e.boundVariables}(e,t),p8(e,t))}function _8(e,t){let n=t,r=t;for(;r&&r.type!==`COMPONENT`&&r.type!==`COMPONENT_SET`;)r.type===`INSTANCE`&&(n=r),r=r.parentId?e.getNode(r.parentId):void 0;return n}function v8(e,t,n){if(!xi(n)){t.variableBindingScales=li(t.variableBindingScales,[n]);return}let r=_8(e,t);t.variableBindingScales={...t.variableBindingScales,[n]:r.variableAssignmentScales[n]??1}}const y8=/* @__PURE__ */ new Set([`lineHeight`,`letterSpacing`]);function b8(e,t,n){let r=e.closest(t,e=>e.type===`INSTANCE`);return!!r&&cs(r.instanceOverrides,r.id,t,n)}function x8(e,t){return w3(e)?t:1}function S8(e,t,n){return t in n?x8(t,e.componentScale):e.variableBindingScales[t]??1}const C8=[`fontSize`,`fontWeight`,`letterSpacing`,`lineHeight`],w8=new Set(C8);function T8(e){return bi.has(e)||w8.has(e)}function E8(e,t){return y8.has(e)?fs(t):t}function ex(e,t,n=u8(e)){let r=p8(t,n);return tx(e,t,g8(t,n),r)}function tx(e,t,n,r){let i={};for(let[a,o]of Object.entries(n)){if(!T8(a)||(a===`width`||a===`height`)&&b8(e,t.id,a))continue;let n=e.resolveNumberVariableForNode(t.id,o);if(n===void 0||!Number.isFinite(n))continue;let s=n*S8(t,a,r);if(!Number.isFinite(s))continue;let c=E8(a,a===`opacity`?Math.max(0,Math.min(1,s)):s);j(t[a],c)||Object.assign(i,{[a]:c})}return i}function nx(e,t){let n={},r=n=>{let r=t.boundVariables[n];if(r&&!b8(e,t.id,n))return e.resolveVariableForNode(t.id,r)},i=t.type===`TEXT`?bv(r(`text`)):void 0;i!==void 0&&i!==t.text&&(n.text=i);let a=Cv(r(`visible`));return a!==void 0&&a!==t.visible&&(n.visible=a),n}function rx(e,t,n=u8(e)){let r=ix(e,t,e=>function(e,t){return h8(function(e,t){return d8(e.style.boundVariables??c8,e.style.textStyleId,t)}(e,t),m8(e,t))}(e,n)),i=r.styleRuns??t.styleRuns,a;for(let[n,r]of i.entries()){let o=n4(e,t.id,r.style);o&&(a??=[...i],a[n]={...r,style:{...r.style,fills:o}})}return a?{styleRuns:a}:r}function ix(e,t,n){let r=t.styleRuns.map(r=>{let i=n(r),a=r.style;for(let n of C8){let r=i[n];if(!r)continue;let o=e.resolveNumberVariableForNode(t.id,r);if(o===void 0||!Number.isFinite(o))continue;let s=E8(n,o*x8(n,t.componentScale));j(a[n],s)||(a={...a,[n]:s})}return a===r.style?r:{...r,style:a}});return r.some((e,n)=>e!==t.styleRuns[n])?{styleRuns:r}:{}}function ax(e,t,n){if(t.type!==`TEXT`)return{};let r=p8(t,n);return{...tx(e,t,r,r),...ix(e,t,e=>m8(e,n))}}function ox(e,t,n){return typeof n==`number`?t===`offsetX`?{...e,offset:{...e.offset,x:n}}:t===`offsetY`?{...e,offset:{...e.offset,y:n}}:t===`radius`||t===`spread`?{...e,[t]:n}:e:t===`color`?{...e,color:n}:e}function sx(e,t,n){if(e!==void 0)return e*(t.variableBindingScales[n]??1)*t.componentScale}function cx(e,t){let n;for(let[r,i]of Object.entries(t.boundVariables)){let a=aa(r);if(!a)continue;let o=(n??t.effects).at(a.index);if(!o||!sa(o.type).includes(a.property))continue;let s=a.property===`color`?e.resolveColorVariableForNode(t.id,i):sx(e.resolveNumberVariableForNode(t.id,i),t,r);if(s==null||typeof s==`number`&&!Number.isFinite(s))continue;let c=ox(o,a.property,s);j(c,o)||(n??=[...t.effects],n[a.index]=c)}return n?{effects:n}:{}}function lx(e,t){let n={...e.variableBindingScales},r={...e.variableAssignmentScales};for(let i of yi)i in e.boundVariables&&(n[i]=(n[i]??1)*t),e.type===`INSTANCE`&&(r[i]=(r[i]??1)*t);return{variableBindingScales:n,variableAssignmentScales:r}}function ux(e){return e instanceof Uint8Array||ArrayBuffer.isView(e)&&e.constructor.name===`Uint8Array`&&`BYTES_PER_ELEMENT`in e&&e.BYTES_PER_ELEMENT===1}const dx=e=>e?`"${e}" `:``;function fx(e,t=``){if(typeof e!=`number`)throw TypeError(dx(t)+`expected number, got `+typeof e);if(!Number.isSafeInteger(e)||e<0)throw RangeError(dx(t)+`expected integer >= 0, got `+e);return e}function px(e,t,n=``){if(ux(e)&&(t===void 0||e.length===t))return e;t!==void 0&&fx(t,`length`);let r=ux(e),i=t===void 0?``:` of length ${t}`,a=r?`length=${e.length}`:`type=${typeof e}`,o=dx(n)+`expected Uint8Array`+i+`, got `+a;throw r?RangeError(o):TypeError(o)}const mx=typeof Uint8Array.from([]).toHex==`function`&&typeof Uint8Array.fromHex==`function`,hx=/* @__PURE__ */ Array.from({length:256},(e,t)=>t.toString(16).padStart(2,`0`));function gx(e){if(px(e),mx)return e.toHex();let t=[],n=``;for(let r of e)t.push(hx[r]),t.length===4096&&(n+=t.join(``),t.length=0);return n+t.join(``)}const _x={validate:e=>e.is(0,`BM`),calculate:e=>({height:Math.abs(e.i32le(22)),width:e.u32le(18)})};function vx(e,t){let n=e.u8(t);return n===0?256:n}function yx(e,t){let n=6+t*16;return{height:vx(e,n+1),width:vx(e,n)}}const bx={validate(e){let t=e.u16le(0),n=e.u16le(4);return t!==0||n===0?!1:e.u16le(2)===1},calculate(e){let t=e.u16le(4);if(6+t*16>e.byteLength)throw TypeError(`Invalid ICO`);let n=yx(e,0);if(t===1)return n;let r=[];for(let n=0;n<t;n+=1)r.push(yx(e,n));return{width:n.width,height:n.height,images:r}}},xx={validate(e){let t=e.u16le(0),n=e.u16le(4);return t!==0||n===0?!1:e.u16le(2)===2},calculate:e=>bx.calculate(e)},Sx={validate:e=>e.u32le(0)===542327876,calculate:e=>({height:e.u32le(12),width:e.u32le(16)})},Cx={validate:e=>e.is(0,`GIF8`)&&(e.u8(4)===55||e.u8(4)===57)&&e.u8(5)===97,calculate:e=>({height:e.u16le(8),width:e.u16le(6)})},wx=e=>e.charCodeAt(0)<<24|e.charCodeAt(1)<<16|e.charCodeAt(2)<<8|e.charCodeAt(3);function Tx(e,t,n){let r=e.byteLength-t;if(r<8)return;let i=e.u32be(t),a;if(i===1){if(r<16)return;let n=e.u64be(t+8);if(n<BigInt(16)||n>BigInt(r))return;a=Number(n)}else a=i===0?r:i;if(!(r<a))return{offset:t,size:a,matches:e.u32be(t+4)===n}}function Ex(e,t,n){let r=wx(t),i=n;for(;i<e.byteLength&&!(e.byteLength-i<8);){let n=Tx(e,i,r);if(!n)break;if(n.matches)return{name:t,offset:n.offset,size:n.size};i+=Math.max(n.size,8)}}const e5=new Map(Object.keys({avif:`avif`,avis:`avif`,mif1:`heif`,msf1:`heif`,heic:`heic`,heix:`heic`,hevc:`heic`,hevx:`heic`}).map(e=>[wx(e),e])),t5=(e,t,n,r)=>{if(t.size<40)return;let i=e.u32be(t.offset+8),a=e.u32be(t.offset+12),o=e.u32be(t.offset+16),s=e.u32be(t.offset+20);if(a===0||s===0)return;let c=Math.round(i/a),l=Math.round(o/s);if(!(c<=0||l<=0)&&!(c>n||l>r))return{width:c,height:l}},n5=(e,t)=>{let n=e??0;return t===void 0?[1,8,3,6][n]:t===0?[2,5,4,7][n]:[4,7,2,5][n]},r5=(e,t)=>{if(t)for(let n of e){let e=t.get(n);if(e!==void 0)return e}},i5=(e,t,n,r)=>{if(!t||!n)return;let i=Ex(e,`ipma`,r.offset+r.size);if(!i||i.offset+i.size>n.offset+n.size)return;let a=e.u8(i.offset+11),o=e.u32be(i.offset+12),s=i.offset+16,c=/* @__PURE__ */ new Map;for(let t=0;t<o&&s<e.byteLength;t++){if(s+2>e.byteLength)return;let t=a&1?e.u32be(s):e.u16be(s);if((s+=a&1?4:2)+1>e.byteLength)return;let n=e.u8(s);s+=1;let r=[];for(let t=0;t<n&&s<e.byteLength;t++)if(a&1){if(s+2>e.byteLength)return;r.push(e.u16be(s)&32767),s+=2}else r.push(e.u8(s)&127),s+=1;c.set(t,r)}return c},a5=e=>{let t=/* @__PURE__ */ new Map;if(e)for(let n of e.values())for(let e of n)t.has(e)||t.set(e,n);return e=>t.get(e)},o5=(e,t)=>{e.length>0&&!e[e.length-1]&&(e[e.length-1]=t)},s5={validate(e){if(!e.is(4,`ftyp`))return!1;let t=Ex(e,`ftyp`,0);return t?e5.has(e.u32be(t.offset+8)):!1},calculate(e){let t=Ex(e,`meta`,0),n=t&&Ex(e,`iprp`,t.offset+12),r=n&&Ex(e,`ipco`,n.offset+8);if(!r)throw TypeError(`Invalid HEIF, no ipco box found`);let i=e5.get(e.u32be(8)),a=[],o=[],s=[],c=[],l=/* @__PURE__ */ new Map,u=1,d=r.offset+8,f=r.offset+r.size,p,m,h,g,_=1;for(;d+8<=f;){let t=e.u32be(d);if(t<8||d+t>f)break;if(e.is(d+4,`ispe`)){if(t<20)throw TypeError(`Invalid HEIF`);let n=e.u32be(d+12),r=e.u32be(d+16);u=n5(p,m);let i={height:r,width:n};a.push(i),o.push(i),c.push(void 0),s.push(_),m=p=void 0}else if(e.is(d+4,`clap`)){let e={offset:d,size:t};l.set(_,e),o5(c,e)}else if(e.is(d+4,`irot`)){let t=e.u8(d+8)&3;p=t,(h||=/* @__PURE__ */ new Map).set(_,t)}else if(e.is(d+4,`imir`)){let t=e.u8(d+8)&1;m=t,(g||=/* @__PURE__ */ new Map).set(_,t)}_++,d+=t}let v=i5(e,t,n,r),y=a5(v),b=t&&Ex(e,`pitm`,t.offset+12),x=b?e.u8(b.offset+8)===0?e.u16be(b.offset+12):e.u32be(b.offset+12):void 0,ee=x===void 0?void 0:v?.get(x);for(let t=0;t<a.length;t++){let n=y(s[t]),r=n?r5(n,l):c[t],i=o[t];a[t]=r?t5(e,r,i.width,i.height)??i:i}if(ee){let e=r5(ee,h),t=r5(ee,g);(e!==void 0||t!==void 0)&&(u=n5(e,t))}if(a.length===0)throw TypeError(`Invalid HEIF, no sizes found`);return{width:a[0].width,height:a[0].height,orientation:u,type:i,...a.length>1?{images:a}:{}}}},c5=new Map(Object.entries({ICON:32,"ICN#":32,"icm#":16,icm4:16,icm8:16,ic04:16,ic05:32,"ics#":16,ics4:16,ics8:16,is32:16,s8mk:16,icp4:16,icl4:32,icl8:32,il32:32,l8mk:32,icp5:32,ic11:32,"ich#":48,ich4:48,ich8:48,ih32:48,h8mk:48,icp6:64,ic12:32,it32:128,t8mk:128,ic07:128,ic08:256,ic13:256,ic09:512,ic14:512,ic10:1024}).map(([e,t])=>[wx(e),{size:t,type:e}])),l5={validate:e=>e.is(0,`icns`),calculate(e){let t=e.u32be(4),n=8,r=[];for(;n<t&&n<e.byteLength;){let t=n+4;if(t+4>e.byteLength)throw TypeError(`Invalid ICNS`);let i=e.u32be(t);if(i<8)throw TypeError(`Invalid ICNS`);let a=c5.get(e.u32be(n));if(a===void 0)throw TypeError(`Invalid ICNS, unsupported icon type`);r.push({width:a.size,height:a.size,type:a.type}),n+=i}if(r.length===0)throw TypeError(`Invalid ICNS, no sizes found`);return{width:r[0].width,height:r[0].height,...r.length>1?{images:r}:{}}}},u5={validate:e=>e.u32be(0)===0xff4fff51,calculate:e=>({height:e.u32be(12),width:e.u32be(8)})},d5={validate(e){if(!e.is(4,`jP  `))return!1;let t=Ex(e,`ftyp`,0);return t?e.is(t.offset+8,`jp2 `):!1},calculate(e){let t=Ex(e,`jp2h`,0),n=t&&Ex(e,`ihdr`,t.offset+8);if(n)return{height:e.u32be(n.offset+8),width:e.u32be(n.offset+12)};throw TypeError(`Unsupported JPEG 2000 format`)}},f5={ORIENTATION:274},p5={BYTE:1,ASCII:2,SHORT:3,LONG:4,RATIONAL:5},m5=(e,t=0,n=Object.values(f5))=>{let r=e.is(t,`II`);if(!r&&!e.is(t,`MM`)||t+8>e.byteLength)return;let i=e.getUint32(t+4,r);if(t+i+2>e.byteLength)return;let a=e.getUint16(t+i,r),o=t+i+2;if(o+a*12>e.byteLength)return;let s={};for(let t=0;t<a;t++){let i=o+t*12,a=e.getUint16(i,r);if(!n.includes(a))continue;let c=e.getUint16(i+2,r);(c===p5.SHORT||c===p5.LONG)&&e.getUint32(i+4,r)===1&&(s[a]=c===p5.SHORT?e.getUint16(i+8,r):e.getUint32(i+8,r))}return{byteOrder:r?`little-endian`:`big-endian`,tags:s}},h5=(e,t=0)=>m5(e,t)?.tags[f5.ORIENTATION],g5=new TextDecoder;var _5=class e extends DataView{static from(t){return new e(t.buffer,t.byteOffset,t.length)}bytes(){return new Uint8Array(this.buffer,this.byteOffset,this.byteLength)}utf8(e=0,t=this.byteLength){let n=Math.max(0,Math.min(e,this.byteLength)),r=Math.max(0,Math.min(t,this.byteLength)-n);return g5.decode(new DataView(this.buffer,this.byteOffset+n,r))}hex(e=0,t=this.byteLength){let n=``;for(let r=e;r<Math.min(t,this.byteLength);r++)n+=this.getUint8(r).toString(16).padStart(2,`0`);return n}is(e,t){if(e<0||e+t.length>this.byteLength)return!1;for(let n=0;n<t.length;n++)if(this.getUint8(e+n)!==t.charCodeAt(n))return!1;return!0}u8(e){return this.getUint8(e)}i16le(e){return this.getInt16(e,!0)}u16be(e){return this.getUint16(e,!1)}u16le(e){return this.getUint16(e,!0)}u24le(e){return this.getUint16(e,!0)+(this.getUint8(e+2)<<16)}i32le(e){return this.getInt32(e,!0)}u32be(e){return this.getUint32(e,!1)}u32le(e){return this.getUint32(e,!0)}u64be(e){return this.getBigUint64(e,!1)}u64le(e){return this.getBigUint64(e,!0)}};function v5(e,t,n){let r=new _5(e.buffer,e.byteOffset+t+2,n-2),i=r.u16be(6);if(i===19789||i===18761)return h5(r,6)}const y5={validate:e=>e.u16be(0)===65496,calculate(e){let t=e.byteLength>=10&&e.u8(2)===255?e.u8(3):void 0;if(t===192||t===193||t===194)return{height:e.u16be(7),width:e.u16be(9)};let n=4,r,i;for(;n<e.byteLength;){let t=e.u16be(n);if(n+t>e.byteLength)throw TypeError(`Invalid JPG, exceeded buffer limits`);if(n+t+9>e.byteLength)throw TypeError(`Invalid JPG, no size found`);if(e.u8(n+t)!==255)n+=1;else{if(e.is(n+2,`Exif`)&&(r=v5(e,n,t)),(i=e.u8(n+t+1))===192||i===193||i===194){let i=e.u16be(n+t+5),a=e.u16be(n+t+7);return r?{height:i,orientation:r,width:a}:{height:i,width:a}}n+=t+2}}throw TypeError(`Invalid JPG, no size found`)}};var b5=class{input;endianness;byteOffset=2;bitOffset=0;constructor(e,t){this.input=e,this.endianness=t}getBits(e=1){let t=0,n=0;for(;n<e;){if(this.byteOffset>=this.input.length)throw RangeError(`Reached end of input`);let r=this.input[this.byteOffset],i=8-this.bitOffset,a=Math.min(e-n,i);if(this.endianness===`little-endian`){let e=(1<<a)-1,i=r>>this.bitOffset&e;t|=i<<n}else{let e=(r&(1<<a)-1<<8-this.bitOffset-a)>>8-this.bitOffset-a;t=t<<a|e}n+=a,this.bitOffset+=a,this.bitOffset===8&&(this.byteOffset++,this.bitOffset=0)}return t}};function x5(e,t){if(t)return 8*(1+e.getBits(5));let n=[9,13,18,30][e.getBits(2)];return 1+e.getBits(n)}function S5(e,t,n,r){return t&&n===0?8*(1+e.getBits(5)):n===0?x5(e,!1):Math.floor(r*[1,1.2,4/3,1.5,16/9,5/4,2][n-1])}const C5={validate:e=>e.u8(0)===255&&e.u8(1)===10,calculate(e){let t=new b5(e.bytes(),`little-endian`),n=t.getBits(1)===1,r=x5(t,n);return{width:S5(t,n,t.getBits(3),r),height:r}}};function w5(e){let t,n=0,r=0;for(;r<e.byteLength;){let i=Ex(e,`jxlp`,r);if(!i)break;if(i.size<12)throw TypeError(`Invalid JXL`);t??=/* @__PURE__ */ new Uint8Array(16);let a=Math.min(i.size-12,t.length-n);if(t.set(new Uint8Array(e.buffer,e.byteOffset+i.offset+12,a),n),(n+=a)===16)break;r=i.offset+i.size}if(t)return t.subarray(0,n)}const T5={validate(e){if(!e.is(4,`JXL `))return!1;let t=Ex(e,`ftyp`,0);return t?e.is(t.offset+8,`jxl `):!1},calculate(e){let t=function(e){let t=Ex(e,`jxlc`,0);return t?function(e,t,n){return new Uint8Array(e.buffer.slice(e.byteOffset+t,e.byteOffset+n))}(e,t.offset+8,t.offset+t.size):w5(e)}(e);if(t)return C5.calculate(_5.from(t));throw TypeError(`Invalid JXL`)}},E5={WIDTH:48256,HEIGHT:48257},e7={validate:e=>e.u32be(0)===0x4949bc01,calculate(e){let t=e.u32le(4),n=e.u16le(t),r=0,i=0;for(let a=0;a<n;a++){let n=t+2+a*12,o=e.u16le(n);o===E5.WIDTH?r=e.u32le(n+8):o===E5.HEIGHT&&(i=e.u32le(n+8))}return{width:r,height:i}}},t7={validate:e=>e.is(1,`KTX 11`)||e.is(1,`KTX 20`),calculate:e=>{let t=e.u8(5)===49?`ktx`:`ktx2`,n=t===`ktx`?36:20;return{height:e.u32le(n+4),width:e.u32le(n),type:t}}},n7=`IHDR`,r7=`CgBI`;function i7(e){let t=8;for(;t+8<e.byteLength;){let n=e.u32be(t);if(e.is(t+4,`eXIf`))return t+8;if(e.is(t+4,`IDAT`)||e.is(t+4,`IEND`))return;t+=12+n}}const a7={validate(e){if(e.is(1,`PNG\r

`)){if(!(e.is(12,r7)?e.is(28,n7):e.is(12,n7)))throw TypeError(`Invalid PNG`);return!0}return!1},calculate(e){if(e.is(12,r7))return{height:e.u32be(36),width:e.u32be(32)};let t=i7(e),n=t?h5(e,t):void 0;return{height:e.u32be(20),...n?{orientation:n}:{},width:e.u32be(16)}}},o7=new Map(Object.entries({P1:`pbm/ascii`,P2:`pgm/ascii`,P3:`ppm/ascii`,P4:`pbm`,P5:`pgm`,P6:`ppm`,P7:`pam`,PF:`pfm`}).map(([e,t])=>[e.charCodeAt(0)*256+e.charCodeAt(1),t])),s7=e=>e.byteLength<2?-1:e.u8(0)*256+e.u8(1),c7=e=>e===32||e===9||e===10||e===13,l7=e=>e===10||e===13,u7={default:e=>{let t=[],n=``,r=!1;for(let i=2;i<e.byteLength&&t.length<2;i++){let a=e.u8(i);r?r=!l7(a):a===35?r=!0:c7(a)?n&&=(t.push(n),``):n+=String.fromCharCode(a)}if(n&&t.length<2&&t.push(n),t.length<2)throw TypeError(`Invalid PNM`);return{width:Number.parseInt(t[0],10),height:Number.parseInt(t[1],10)}},pam:e=>{let t={},n=``,r=!1;for(let i=0;i<e.byteLength&&!(t.height&&t.width);i++){let a=e.u8(i);if(!l7(a))n.length<16?n+=String.fromCharCode(a):r=!0;else{if(n&&!r){let[e,r]=n.split(` `);e&&r&&(t[e.toLowerCase()]=Number.parseInt(r,10))}n=``,r=!1}}if(t.height&&t.width)return{height:t.height,width:t.width};throw TypeError(`Invalid PAM`)}},d7={validate:e=>o7.has(s7(e)),calculate(e){let t=o7.get(s7(e));return(t&&u7[t]||u7.default)(e)}},f7={validate:e=>e.is(0,`8BPS`),calculate:e=>({height:e.u32be(14),width:e.u32be(18)})},p7=/<svg\s([^>"']|"[^"]*"|'[^']*')*>/,m7={height:/\sheight=(['"])([^%]+?)\1/,root:p7,viewbox:/\sviewBox=(['"])(.+?)\1/i,width:/\swidth=(['"])([^%]+?)\1/},h7=2.54,g7={in:96,cm:96/h7,em:16,ex:8,m:96/h7*100,mm:96/h7/10,pc:96/72/12,pt:96/72,px:1},_7=RegExp(`^([0-9.]+(?:e\\d+)?)(${Object.keys(g7).join(`|`)})?$`);function v7(e){let t=_7.exec(e);if(!t)return;let n=Number(t[1])*(g7[t[2]]||1);return Number.isFinite(n)?Math.round(n):void 0}function y7(e){let t=e.match(m7.width),n=e.match(m7.height),r=e.match(m7.viewbox);return{height:n&&v7(n[2]),viewbox:r&&function(e){let t=e.trim().split(/[\s,]+/);return{height:v7(t[3]),width:v7(t[2])}}(r[2]),width:t&&v7(t[2])}}const b7={validate:e=>p7.test(e.utf8(0,1e3)),calculate(e){let t=e.utf8().match(m7.root);if(t){let e=y7(t[0]);if(e.width&&e.height)return function(e){return{height:e.height,width:e.width}}(e);if(e.viewbox)return function(e,t){let n=t.width/t.height;return e.width?{height:Math.floor(e.width/n),width:e.width}:e.height?{height:e.height,width:Math.floor(e.height*n)}:{height:t.height,width:t.width}}(e,e.viewbox)}throw TypeError(`Invalid SVG`)}},x7=/* @__PURE__ */ new Set([1,2,3,9,10,11]),S7=/* @__PURE__ */ new Set([1,9]),C7=/* @__PURE__ */ new Set([8,15,16,24,32]),w7=e=>e<=1,T7=e=>x7.has(e),E7=e=>S7.has(e),e9=(e,t)=>t===(e===1),t9=e=>e.u16le(3)!==0||e.u16le(5)!==0||e.u8(7)!==0,n9=e=>C7.has(e),r9={validate(e){let t=e.u8(1);if(!w7(t))return!1;let n=e.u8(2);if(!T7(n))return!1;let r=E7(n);return!e9(t,r)||!r&&t9(e)?!1:n9(e.u8(16))},calculate(e){return{height:e.u16le(14),width:e.u16le(12)}}},i9={TAG:{WIDTH:256,HEIGHT:257,COMPRESSION:259,ORIENTATION:274},TYPE:{SHORT:3,LONG:4,LONG8:16},ENTRY_SIZE:{STANDARD:12,BIG:20},COUNT_SIZE:{STANDARD:2,BIG:8}};function a9(e,t,n,r){switch(t){case i9.TYPE.SHORT:return e.getUint16(n,r);case i9.TYPE.LONG:return e.getUint32(n,r);case i9.TYPE.LONG8:{let t=Number(e.getBigUint64(n,r));if(t>2**53-1)throw TypeError(`Invalid Tiff. Value too large`);return t}default:return 0}}function o9(e,t,{isBigEndian:n,isBigTiff:r}){let i={},a=r?i9.ENTRY_SIZE.BIG:i9.ENTRY_SIZE.STANDARD,o=r?12:8,s=!n;for(let n=t;n+a<e.byteLength;n+=a){let t=e.getUint16(n,s),a=e.getUint16(n+2,s),c=r?Number(e.getBigUint64(n+4,s)):e.getUint32(n+4,s);if(t===0)break;c===1&&(a===i9.TYPE.SHORT||a===i9.TYPE.LONG||r&&a===i9.TYPE.LONG8)&&(i[t]=a9(e,a,n+o,s))}return i}const s9=/* @__PURE__ */ new Set([0x49492a00,0x4d4d002a,0x49492b00,0x4d4d002b]);function c9(e){return{height:1+((e.u8(24)&15)<<10|e.u8(23)<<2|(e.u8(22)&192)>>6),width:1+((e.u8(22)&63)<<8|e.u8(21))}}const l9=/* @__PURE__ */ new Map([[`bmp`,_x],[`cur`,xx],[`dds`,Sx],[`gif`,Cx],[`heif`,s5],[`icns`,l5],[`ico`,bx],[`j2c`,u5],[`jp2`,d5],[`jpg`,y5],[`jxl`,T5],[`jxl-stream`,C5],[`jxr`,e7],[`ktx`,t7],[`png`,a7],[`pnm`,d7],[`psd`,f7],[`svg`,b7],[`tga`,r9],[`tiff`,{validate:e=>s9.has(e.u32be(0)),calculate(e){var t=e.is(0,`MM`);let n={isBigEndian:t,isBigTiff:e.getUint16(2,!t)===43};n.isBigTiff&&function(e,t){let n=!t,r=e.getUint16(4,n),i=e.getUint16(6,n);if(r!==8||i!==0)throw TypeError(`Invalid BigTIFF header`)}(e,n.isBigEndian);let r=n.isBigTiff?i9.COUNT_SIZE.BIG:i9.COUNT_SIZE.STANDARD,i=!n.isBigEndian,a=o9(e,(n.isBigTiff?Number(e.getBigUint64(8,i)):e.getUint32(4,i))+r,n),o={height:a[i9.TAG.HEIGHT],width:a[i9.TAG.WIDTH],type:n.isBigTiff?`bigtiff`:`tiff`};if(a[i9.TAG.COMPRESSION]&&(o.compression=a[i9.TAG.COMPRESSION]),a[i9.TAG.ORIENTATION]&&(o.orientation=a[i9.TAG.ORIENTATION]),!o.width||!o.height)throw TypeError(`Invalid Tiff. Missing tags`);return o}}],[`webp`,{validate(e){return e.is(0,`RIFF`)&&e.is(8,`WEBP`)&&e.is(12,`VP8`)},calculate(e){if(e.is(12,`VP8X`)){let t=e.u8(20),n=!(t&192),r=!(t&1);if(n&&r)return function(e){return{height:1+e.u24le(27),width:1+e.u24le(24)}}(e);throw TypeError(`Invalid WebP`)}if(e.is(12,`VP8 `)&&e.u8(20)!==47)return{height:e.i16le(28)&16383,width:e.i16le(26)&16383};let t=e.u8(23)!==157||e.u8(24)!==1||e.u8(25)!==42;if(e.is(12,`VP8L`)&&t)return c9(e);throw TypeError(`Invalid WebP`)}}]]),u9=Array.from(l9.keys()),d9=/* @__PURE__ */ new Map([[0,[`cur`,`heif`,`ico`,`jp2`,`jxl`,`tga`]],[56,[`psd`]],[60,[`svg`]],[66,[`bmp`]],[68,[`dds`]],[71,[`gif`]],[73,[`tiff`,`jxr`]],[77,[`tiff`]],[80,[`pnm`]],[82,[`webp`]],[105,[`icns`]],[137,[`png`]],[171,[`ktx`]],[255,[`j2c`,`jpg`,`jxl-stream`]]]);function f9(e){let t=e.byteLength>0?e.u8(0):-1,n=d9.get(t),r=t=>{try{return!!l9.get(t)?.validate(e)}catch(e){if(e instanceof RangeError)return!1;throw e}};return n?.find(r)||u9.find(r)}const p9={disabledTypes:[]};function m9(e){let t=_5.from(e),n=f9(t);if(n!==void 0){if(p9.disabledTypes.indexOf(n)>-1)throw TypeError(`disabled file type: ${n}`);let e;try{e=l9.get(n)?.calculate(t)}catch(e){throw e instanceof RangeError?TypeError(`Invalid ${n}, input is truncated`):e}if(e!==void 0){if(e.type=e.type??n,e.images&&e.images.length>1){let t=e.images.reduce((e,t)=>t.width*t.height>e.width*e.height?t:e,e.images[0]);e.width=t.width,e.height=t.height}return e}}throw TypeError(`unsupported file type: ${n}`)}const h9={png:`image/png`,jpg:`image/jpeg`,gif:`image/gif`,webp:`image/webp`,avif:`image/avif`};function g9(e){let t;try{t=m9(e)}catch{return null}let n=t.type===void 0?void 0:h9[t.type];return n?{type:n,width:t.width,height:t.height,orientation:t.orientation}:null}function _9(e){return[...e].flatMap(e=>(e.type===`IMAGE`||e.type===`VIDEO`?e.imageHash:void 0)??[])}function v9(e,t){return vd(e.pluginData,t)}function y9(e,t,n,r=[],i=[]){let a=/* @__PURE__ */ new Set([..._9(t),...i]),o=new Map(v9(e,n).map(e=>[e.image,e]));for(let e of r)o.set(e.image,e);return xd(e.pluginData,n,[...o.values()].filter(e=>a.has(e.image)))}function b9(e){return{key:e.key,rename(t,n){let r=e.decode(t),i=r?n(r.image):null;return r&&i&&i!==r.image?e.encode({...r,image:i}):null}}}b9(K.shader),b9(K.mesh);function x9(e){return v9(e,K.shader)}const S9=/* @__PURE__ */ new Set([`DROP_SHADOW`,`BACKGROUND_BLUR`,`GLASS`,`LAYER_BLUR`,`FOREGROUND_BLUR`]);function C9(e){return e.flatMap(e=>e.type===`SHADER`&&e.shader?[e.shader.image]:[])}function w9(e,t,n=[],r=[]){return y9(e,t,K.shader,n,C9(r))}const T9={fill:`fills`,stroke:`strokes`},E9=[`fill`,`stroke`];function eS(e,t){return e.pluginData.filter(e=>gd(e,t))}const tS=e=>({layer:t})=>eS(t,e);function nS(e,t){return({copy:n,layer:r,synced:i,kept:a})=>{let o=[{list:`fills`,images:_9(i.fills)},{list:`strokes`,images:_9(i.strokes)},...t?[{list:`effects`,images:C9(i.effects)}]:[]],s=/* @__PURE__ */ new Map;for(let{list:t,images:i}of o){let o=eS(a(t)?n:r,e);for(let t of i){let n=o.find(n=>e.decode(n.value)?.image===t);n&&!s.has(t)&&s.set(t,n)}}return[...s.values()]}}const rS=/* @__PURE__ */ new Map([[K.okhcl.key,({copy:e,layer:t,kept:n})=>{let r=K.okhcl;return E9.flatMap(i=>eS(n(T9[i])?e:t,r).filter(e=>r.decode(e.value)?.kind===i))}],[K.iconTint.key,({copy:e,layer:t,kept:n})=>{let r=K.iconTint,i=E9.filter(i=>_d((n(T9[i])?e:t).pluginData,r)?.includes(i)??!1);return i.length>0?[yd(r,i)]:[]}],[K.shader.key,nS(K.shader,!0)],[K.mesh.key,nS(K.mesh,!1)]]),iS=/* @__PURE__ */ new Set([K.listingPart.key]);function aS(e){let t;for(let n of rm){if(e.swapped&&!iS.has(n.key))continue;let r=(rS.get(n.key)??tS(n))(e);j(eS(e.copy,n),r)||(t=[...bd(t??e.copy.pluginData,[n]),...r])}return t}function oS(e,t,n,r,i){let{overrides:a}=t,o=cs(a,n,r.id,`sourceComponentId`);if(r.type===`INSTANCE`||o){let o=e.nodes.get(t.instanceId);e.willChangeNode(o),N(a,n,r.id,`sourceComponentId`,i),o&&e.updateNode(o.id,{instanceOverrides:o.instanceOverrides})}r.type!==`INSTANCE`&&e.updateNode(r.id,{componentId:i})}function sS(e,t,n,r,i,a,o){let s=/* @__PURE__ */ new Map,c=/* @__PURE__ */ new Map,l=/* @__PURE__ */ new Map;for(let n of t.childIds){if(a.has(n))continue;let t=e.nodes.get(n);t&&l.set(t.type,(l.get(t.type)??0)+1)}for(let t of n.childIds){let n=e.nodes.get(t);if(!n||o.has(n.id))continue;c.set(n.type,(c.get(n.type)??0)+1);let r=s.get(n.type);r||(r=/* @__PURE__ */ new Map,s.set(n.type,r));let i=r.get(n.name);i?i.push(n):r.set(n.name,[n])}for(let n of t.childIds){if(a.has(n))continue;let t=e.nodes.get(n);if(!t)continue;let u=s.get(t.type),d=c.get(t.type)??0;if(d>(l.get(t.type)??0))continue;let f=u?.get(t.name)?.shift();f&&(c.set(t.type,d-1),a.set(n,f),o.add(f.id),oS(e,i,r,f,n))}}function cS(e,t,n,r,i,a,o){for(let s of t.childIds){let t=e.nodes.get(s);if(!t)continue;let c=ss(r,n,t);c&&i.has(c)&&(a.set(c,t),o.add(t.id))}}const lS=/* @__PURE__ */ new Set([`x`,`y`,`width`,`height`,`flipX`,`flipY`]);function uS(e,t){let n=M.identity(),r=e.closest(t.id,e=>!Ss.has(e.type)||(n=M.multiply(ic(e),n),!1));return r?{frame:r,toFrame:n}:null}function dS(e,t,n,r,i){if(Ss.has(t.type))return t;let a=uS(e,n),o=uS(e,r);if(!a||!o)return t;let s={width:a.frame.width*i,height:a.frame.height*i};if(s.width===o.frame.width&&s.height===o.frame.height)return t;let c=M.multiply(M.scaled(i,i),M.multiply(a.toFrame,M.scaled(1/i,1/i))),{flipsX:l,flipsY:u,...d}=o0({...M.mapPoint(c,t),width:t.width,height:t.height},s,o.frame,t.horizontalConstraint,t.verticalConstraint,T1(t)),f=M.invert(o.toFrame),p=f?M.mapPoint(f,d):d,m={...t,...d,...p,..._0(t,t,l,u)};return[...lS].some(e=>m[e]!==t[e])?m:t}function fS(e,t){let n=e.getNode(t);if(!n||!Ss.has(n.type))return;let r=w1(e,n,e.getChildren(t));for(let[t,n]of r??[])e.updateNode(t,n)}function pS(e,t){let n=t=>({x:e[0]*t.x+e[1]*t.y,y:e[3]*t.x+e[4]*t.y});return{vertices:t.vertices.map(t=>({...t,x:e[0]*t.x+e[1]*t.y+e[2],y:e[3]*t.x+e[4]*t.y+e[5]})),segments:t.segments.map(e=>({...e,tangentStart:n(e.tangentStart),tangentEnd:n(e.tangentEnd)})),regions:t.regions.map(e=>yc(e))}}function mS(e){let t={x:0,y:0};return{vertices:e.vertices,segments:e.segments.map(e=>({start:e.start,end:e.end,tangentStart:e.tangentStart??{...t},tangentEnd:e.tangentEnd??{...t}})),regions:e.regions??[]}}const hS=[`strokes`,`strokeWeight`,`strokeAlign`,`strokeCap`,`strokeJoin`,`strokeMiterLimit`,`dashPattern`],gS=(e,t)=>Math.abs(e-t)<=.001;function _S(e,t){if(!e||!t)return e===t;if(e.vertices.length!==t.vertices.length||e.segments.length!==t.segments.length)return!1;let n=e.vertices.every((e,n)=>{let{x:r,y:i,...a}=e,{x:o,y:s,...c}=t.vertices[n];return gS(r,o)&&gS(i,s)&&j(a,c)}),r=e.segments.every((e,n)=>{let r=t.segments[n];return e.start===r.start&&e.end===r.end&&gS(e.tangentStart.x,r.tangentStart.x)&&gS(e.tangentStart.y,r.tangentStart.y)&&gS(e.tangentEnd.x,r.tangentEnd.x)&&gS(e.tangentEnd.y,r.tangentEnd.y)});return n&&r&&j(e.regions,t.regions)}function vS(e,t,n){if(n.type!==`VECTOR`)return;let r=e.width??t.width,i=e.height??t.height,a=n.width>0?r/n.width:1,o=n.height>0?i/n.height:1,s=a!==1||o!==1,c=n.vectorNetwork?(e=>s?pS([a,0,0,0,o,0,0,0,1],e):bc(e))(n.vectorNetwork):null;if(_S(t.vectorNetwork,c))return;let l=e=>s?wc(e,a,o):xc(e),u=hS.every(r=>j(e[r]??t[r],n[r]));e.vectorNetwork=c,e.fillGeometry=l(n.fillGeometry),e.strokeGeometry=u?l(n.strokeGeometry):[]}function yS(e,t,n){e[t]=n}function bS(e,t,n){if(n===`fills`)yS(e,n,mc(t.fills));else if(n===`strokes`)yS(e,n,hc(t.strokes));else if(n===`effects`)yS(e,n,gc(t.effects));else if(n===`styleRuns`)yS(e,n,vc(t.styleRuns));else if(n===`boundVariables`)yS(e,n,{...t.boundVariables}),yS(e,`variableBindingScales`,{...t.variableBindingScales});else if(n===`variableModes`)yS(e,n,{...t.variableModes});else if(n===`gridPosition`)yS(e,n,t.gridPosition?{...t.gridPosition}:null);else if(n===`targetAspectRatio`)yS(e,n,t.targetAspectRatio?{...t.targetAspectRatio}:null);else if(n===`booleanOperation`)yS(e,n,t.booleanOperation??`UNION`);else{let r=t[n];yS(e,n,Array.isArray(r)?structuredClone(r):r)}}function xS(e,t){let n=t/e.componentScale;if(!Number.isFinite(n)||n<=0)throw Error(`Invalid component coordinate scale`);return n===1?e:{...e,...o6(e,n,!0),...lx(e,n)}}const SS=x6.filter(e=>e!==`boundVariables`).map(e=>({key:e,owner:g6[e],placement:lS.has(e),position:e===`x`||e===`y`}));function CS(e,t,n,r,{compParent:i,instParent:a,factor:o,skip:s}){let c=a.layoutMode!==`NONE`&&r.layoutPositioning!==`ABSOLUTE`,l=c?r:dS(e,r,i,a,o);for(let{key:e,owner:i,placement:a,position:o}of SS){if(c&&o||s(e)||i&&s(i))continue;let u=a?l:r;n[e]===u[e]||j(n[e],u[e])||bS(t,u,e)}return t.fills&&(t.fillStyleId=s(`fillStyleId`)?n.fillStyleId:r.fillStyleId),vS(t,n,r),function(e,t){t.type===`TEXT`&&t.derivedLayout&&Object.keys(e).some(e=>b4.has(e))&&(e.derivedLayout=null)}(t,n),{placed:l,x:!c&&!s(`x`),y:!c&&!s(`y`)}}function wS(e,t,n,r=()=>!1){ES(e,t,n,r),eC(e,t,n,r),(n.fills||n.strokes||n.boundVariables)&&(aC(e,t,n),d4(e,t,n)),TS(t,n,r);let i;for(let e of Object.keys(n)){let r=t[e],a=n[e];r!==a&&!j(r,a)&&(i??={},Reflect.set(i,e,a))}i&&(i.fills&&n.fillStyleId!==void 0&&(i.fillStyleId=n.fillStyleId),e.updateNode(t.id,i))}function TS(e,t,n){let r=t.strokes,i=r?.at(0);if(!r||!i)return;let a={},o=!1;for(let s of pv){let c=mv[s],l=n(c),u=l?e[c]:t[c];u!==void 0&&(l?r.some(e=>!j(u,hv(e,s))):!j(u,hv(i,s)))&&(Reflect.set(a,s,u),o=!0)}o&&(t.strokes=gv(r,a))}function ES(e,t,n,r){let i=n.boundVariables??t.boundVariables,a=n.boundVariables?tC(t.boundVariables,i):[],o=rC.get(e)??u8(e),s=n.textStyleId===void 0?t.textStyleId:n.textStyleId,c=g8({type:t.type,textStyleId:s,boundVariables:i},o),l=s===t.textStyleId?[]:Object.keys(c),u=ch([...Object.keys(n),...a,...l]).filter(e=>T8(e)&&c[e]&&!r(e));if(nC(e,t,n,o),u.length===0)return;aC(e,t,n);let d=ex(e,{...t,...n},o);Object.assign(n,di(d,u))}function eC(e,t,n,r){let i=n.boundVariables??t.boundVariables,a=n.boundVariables?tC(t.boundVariables,i):[],o=[`text`,`visible`].filter(e=>(n[e]!==void 0||a.includes(e))&&i[e]&&!r(e));if(o.length===0)return;aC(e,t,n);let s=nx(e,{...t,...n});Object.assign(n,di(s,o))}function tC(e,t){return ch([...Object.keys(e),...Object.keys(t)]).filter(n=>e[n]!==t[n])}function nC(e,t,n,r){if(!n.styleRuns)return;aC(e,t,n);let i={id:t.id,styleRuns:n.styleRuns,componentScale:n.componentScale??t.componentScale};Object.assign(n,rx(e,i,r))}const rC=/* @__PURE__ */ new WeakMap;function iC(e,t){if(rC.has(e))t();else{rC.set(e,u8(e));try{t()}finally{rC.delete(e)}}}function aC(e,t,n){n.variableModes&&!j(n.variableModes,t.variableModes)&&e.updateNode(t.id,{variableModes:n.variableModes})}function oC(e,t,n,r,i=`deep`){let a=t.componentScale*r.componentScale/n.componentScale,o=e.createNode(t.type,r.id,{...rl(xS(t,a),t.id,i),componentScale:a});return C2(t,o),o}function sC(e,t,n,r=`deep`){if(t===n||e.isDescendant(n,t))return;let i=e.nodes.get(t),a=e.nodes.get(n);if(i&&a)for(let t of i.childIds){let n=e.nodes.get(t);if(!n)continue;let o=oC(e,n,i,a,r);n.childIds.length>0&&sC(e,t,o.id,r)}}function cC(e,t,n,r,i){let a=/* @__PURE__ */ new Map;for(let e=0;e<r.length;e++)a.set(r[e],e);let o=/* @__PURE__ */ new Map;for(let s=0;s<t.childIds.length;s++){let c=t.childIds[s],l=e.nodes.get(c),u=l&&ss(i,n,l),d=u?a.get(u):void 0;o.set(c,d??r.length+s)}t.childIds.toSorted((e,t)=>(o.get(e)??0)-(o.get(t)??0)).forEach((r,i)=>{t.childIds[i]!==r&&e.insertChildAt(r,n,i)})}function lC(e,{compParent:t,instParent:n,compChild:r,instChild:i},a,o){let s=bb(e,i,r),c=s.size===0&&a===S6?S6:e=>s.has(e)||E6(i,e,a),l=r.componentScale*n.componentScale/t.componentScale,u=nv(e,r,i),d=xS(u,l),f={};i.componentScale!==l&&(f.componentScale=l),j(i.componentPropertyReferences,r.componentPropertyReferences)||(f.componentPropertyReferences=structuredClone(r.componentPropertyReferences)),o!==void 0&&(f.componentId=o),T6(i,d,f,a);let p=CS(e,f,i,d,{compParent:t,instParent:n,factor:l/r.componentScale,skip:c}),m=aS({copy:i,layer:r,synced:{fills:f.fills??i.fills,strokes:f.strokes??i.strokes,effects:f.effects??i.effects},kept:c,swapped:u!==r});return m&&(f.pluginData=m),Object.assign(f,xb(e,i,r)),S4(e,f,i,d,p),wS(e,i,f,c),p.placed!==d}function uC(e,t,n,r,i,a){for(let e of r.values())a.matched.add(e.id);for(let o of t.childIds){if(r.has(o))continue;let s=e3(e,a,o,n.id)??s3(e,a,o,n.id);if(s){e.insertChildAt(s.id,n.id,n.childIds.length),r.set(o,s),i.add(s.id),a.matched.add(s.id);continue}let c=e.nodes.get(o);if(!c)continue;let l=oC(e,c,t,n);c.childIds.length>0&&!t3(e,a,o)&&sC(e,o,l.id),yb(e,l),s4(e,l.id),r.set(o,l),i.add(l.id),a.matched.add(l.id)}for(let e of n.childIds)i.has(e)||a.leftovers.add(e)}function dC(e,t,n,r,i=C4(n,r)){if(function(e,t,n){return t===n||e.isDescendant(n,t)}(e,t,n))return!1;let a=e.nodes.get(t),o=e.nodes.get(n);if(!a||!o)return!1;let s=/* @__PURE__ */ new Map,c=/* @__PURE__ */ new Set;cS(e,o,n,r,new Set(a.childIds),s,c),sS(e,a,o,n,i,s,c),uC(e,a,o,s,c,i);let l=!1;for(let t of a.childIds){let c=e.nodes.get(t),u=s.get(t);c&&u&&(lC(e,{compParent:a,instParent:o,compChild:c,instChild:u},tb(e,u,r))&&(l=!0),c.childIds.length>0&&!cs(r,n,u.id,`componentId`)&&!av(e,u,iv(c))&&dC(e,t,u.id,r,i)&&(l=!0))}return cC(e,o,n,a.childIds,r),l&&fS(e,n),l}const fC=[`textPathData`,`textPathBox`,`exportSettings`];function pC(e,t){for(let n=e.owners.length-1;n>=0;n--){let r=e.owners[n].instanceOverrides.descendants.get(t.id)?.get(`sourceComponentId`);if(typeof r==`string`)return e.graph.getNode(r)}let n=t.componentId?e.graph.getNode(t.componentId):void 0;return n?.type===`COMPONENT`?void 0:n}function mC(e,t){let n=e.namesakeOrdinals.get(t.id);if(n!==void 0)return n;let r=t.parentId?e.graph.getNode(t.parentId):void 0,i=/* @__PURE__ */ new Map;for(let t of r?.childIds??[]){let n=e.graph.getNode(t);if(n){let r=i.get(n.name)??0;i.set(n.name,r+1),e.namesakeOrdinals.set(t,r)}}return e.namesakeOrdinals.get(t.id)??0}function hC(e,t,n,r){let i=e.linked.get(n.name)??[];return e.linked.set(n.name,i),i[r]===void 0&&(i[r]=t,!0)}function gC(e,t){let n=e.unlinked.get(t.name);n?n.push(t):e.unlinked.set(t.name,[t])}function _C(e,t,n){let r={linked:/* @__PURE__ */ new Map,unlinked:/* @__PURE__ */ new Map};for(let i of t.childIds){let t=e.graph.getNode(i);if(!t||e.parked.has(i))continue;let a=pC(e,t);a?hC(r,t,a,mC(e,a))||n.push(t):gC(r,t)}return r}function vC(e){let t=[];for(let n of e.linked.values())for(let e of n)e&&t.push(e);for(let n of e.unlinked.values())rg(t,n);return t}function yC(e,t){e.changedOwners.has(t)||(e.graph.willChangeNode(t),e.changedOwners.add(t))}function bC(e,t){for(let n of e.owners)n.instanceOverrides.descendants.has(t.id)&&(yC(e,n),n.instanceOverrides.descendants.delete(t.id));for(let n of e.graph.getChildren(t.id))bC(e,n)}function xC(e){return{graph:e.graph,instance:e.instance,owners:e.owners,willChange:t=>yC(e,t)}}function SC(e,t){t8(xC(e),t),function(e,t){e.owners.some(e=>e.instanceOverrides.descendants.size>0)&&bC(e,t),e.graph.deleteNode(t.id)}(e,t)}function CC(e,t,n){let r=[];for(let n of e.owners){let e=n.instanceOverrides.descendants.get(t.id);e&&r.push(new Set(e.keys()))}let i=e=>tv(t,e)||n!==void 0&&wC(t,n,e);if(r.length===0)return t.instanceOverrides.self.size===0?S6:i;let a=C6(r);return e=>a(e)||i(e)}function wC(e,t,n){let r=e.instanceOverrides.self,i=To(n);if(i!==null)return(r.has(n)||r.has(`boundVariables`))&&!j(e.boundVariables[i],t.boundVariables[i]);if(n===`boundVariables`||!r.has(n))return!1;let a=n;return!j(e[a],t[a])}function TC(e,t,n){let r={};for(let e of fC)t[e]!==n[e]&&!j(t[e],n[e])&&Object.assign(r,{[e]:structuredClone(n[e])});Object.keys(r).length>0&&e.updateNode(t.id,r)}function EC(e,t){let n=/* @__PURE__ */ new Set;for(let r of e.owners)for(let e of r.instanceOverrides.descendants.get(t.id)?.keys()??[]){let t=ns(e);t!==void 0&&n.add(t)}return n}function ew(e,t,n){if(j(t.componentPropertyAssignments,n.componentPropertyAssignments))return!1;let r=EC(e,t),i={...n.componentPropertyAssignments};for(let[e,n]of Object.entries(t.componentPropertyAssignments))r.has(e)&&(i[e]=n);return!j(i,t.componentPropertyAssignments)&&(e.graph.updateNode(t.id,{componentPropertyAssignments:i}),!0)}function tw(e,t,n){let r=[],i=/* @__PURE__ */ new Map,a=_C(e,n,r),o=/* @__PURE__ */ new Map,s=t.childIds.map((t,n)=>{let r=e.graph.getNode(t);if(!r)return;let s=o.get(r.name)??0;o.set(r.name,s+1);let c=function(e,t,n){let r=e.linked.get(t),i=r?.[n];return r&&i?(r[n]=void 0,i):e.unlinked.get(t)?.shift()}(a,r.name,s);if(!c||c.type===r.type)return c;i.set(n,c)});return rg(r,vC(a)),{matched:s,stale:r,retyped:i}}function nw(e,t,n,r){if(t.type!==n.type||e.parked.has(t.id))return!1;let i=pC(e,t);if(!i)return t.name===n.name;let a=i.parentId?e.graph.getNode(i.parentId):void 0;return i.name===n.name&&a?.childIds[r]===i.id}function rw(e,t,n){let r=t.childIds,i=n.childIds;if(r.length!==i.length)return!1;for(let t=0;t<r.length;t++){let n=e.graph.getNode(r[t]),a=e.graph.getNode(i[t]);if(!n||!a||!nw(e,a,n,t))return!1}return!0}function iw(e,t,n){if(rw(e,t,n)){(function(e,t,n){t.childIds.forEach((r,i)=>{let a=e.graph.getNode(r),o=e.graph.getNode(n.childIds[i]);a&&o&&aw(e,{compParent:t,instParent:n,compChild:a,instChild:o})})})(e,t,n);return}let{graph:r}=e,{matched:i,stale:a,retyped:o}=tw(e,t,n);for(let t of[...a,...o.values()])SC(e,t);t.childIds.forEach((a,o)=>{let s=r.getNode(a);if(!s)return;let c=i[o]??function(e,t,n,r){let i=oC(e.graph,r,t,n);return r.childIds.length>0&&sC(e.graph,r.id,i.id),s4(e.graph,i.id),i}(e,t,n,s);n.childIds[o]!==c.id&&r.insertChildAt(c.id,n.id,o),c===i[o]?aw(e,{compParent:t,instParent:n,compChild:s,instChild:c}):(yb(r,c),o8(xC(e),c),function(e,t){for(let n of p2(e,[t]))a4(e,n)}(r,c.id))})}function aw(e,t){let{compChild:n,instChild:r}=t,i=function(e,t){return e.owners.some(e=>cs(e.instanceOverrides,e.id,t.id,`componentId`))}(e,r),a=pC(e,r),o=CC(e,r,a),s=function(e,t,n,r){return function(e,t,n){for(let r of e.owners)r.instanceOverrides.descendants.get(t.id)?.has(`sourceComponentId`)&&(yC(e,r),N(r.instanceOverrides,r.id,t.id,`sourceComponentId`,n.id))}(e,t,n),r||t.componentId===n.id?void 0:n.id}(e,r,n,i);if(lC(e.graph,t,o,s),a!==n&&TC(e.graph,r,n),i||av(e.graph,r,iv(n)))return;let c=r.type===`INSTANCE`&&ew(e,r,n);(function(e,t,n){let r=n.type===`INSTANCE`;r&&e.owners.push(n),iw(e,t,n),r&&e.owners.pop()})(e,n,r),c&&db(e.graph,r.id)}function ow(e,t,n,r){let i={graph:e,instance:t,owners:function(e,t){let n=[];return e.closest(t.id,e=>(e.type===`INSTANCE`&&n.push(e),!1)),n.reverse()}(e,t),changedOwners:/* @__PURE__ */ new Set,parked:r,namesakeOrdinals:/* @__PURE__ */ new Map};iw(i,n,t);for(let t of i.changedOwners)e.updateNode(t.id,{instanceOverrides:t.instanceOverrides})}function sw(e){let t={};for(let n of v6)bS(t,e,n);return t}function cw(e,t,n,r={}){let i=e.nodes.get(t);if(i?.type!==`COMPONENT`||!d3(e,t,n))return null;let a={...sw(i),name:i.name},o=e.createNode(`INSTANCE`,n,{...a,...r,componentId:t});return sC(e,i.id,o.id),lw(e,i,o),s4(e,o.id),o}function lw(e,t,n){if(n.childIds.length===0)return;let r=xS(t,n.componentScale);if(r.width===n.width&&r.height===n.height)return;let i=g0(e,n.id,h0);if(i)for(let t=0;t<=i.size;t++){let t=E0(e,n.id,r,n,i),a=[...t].some(([t,n])=>dw(e,t,n));for(let[n,r]of t)uw(e,n,r);if(!a)return}}function uw(e,t,n){let r=e.nodes.get(t);if(!r)return;let i=ui(n,(e,t)=>r[t]===e);pi(i)||e.updateNode(t,i)}function dw(e,t,n){let r=e.nodes.get(t);if(!r||r.layoutMode===`NONE`)return!1;let{width:i=r.width,height:a=r.height}=n;return i!==r.width||a!==r.height}function fw(e,t,n,r=`deep`){let i=e.nodes.get(t),a=e.nodes.get(n);i&&a&&i.type===`INSTANCE`&&sC(e,n,t,r)}function pw(e,t,n){let r=t.parentId?rv(e,t.parentId):void 0;r&&(typeof os(r.instanceOverrides,r.id,t.id,`sourceComponentId`)!=`string`&&t.componentId&&N(r.instanceOverrides,r.id,t.id,`sourceComponentId`,t.componentId),N(r.instanceOverrides,r.id,t.id,`componentId`,n),e.updateNode(r.id,{instanceOverrides:r.instanceOverrides}))}function mw(e,t,n,r){e.closest(n,e=>{if(e.type===`INSTANCE`){let r=e.id===n?e.instanceOverrides.self:e.instanceOverrides.descendants.get(n);for(let[e,n]of r??[])t.has(e)||t.set(e,n)}return e.id===r})}function hw(e,t,n){let r=/* @__PURE__ */ new Map,i=t,a=n;for(let t=0;i?.type===`INSTANCE`&&a&&t<e.nodes.size;t++)mw(e,r,a.id,i.id),i=i.componentId?e.getNode(i.componentId):void 0,a=a.componentId?e.getNode(a.componentId):void 0;return r}function gw(e){return b6.includes(e)||To(e)!==null}function _w(e,t){let n=t.componentId?e.getNode(t.componentId):void 0,r;if(n?.type===`INSTANCE`){for(let{node:i}of e.flattenTree(t.id)){let a=i.id===t.id?void 0:e.getNode(i.componentId??``);if(a)for(let[o,s]of hw(e,n,a)){let e=r??t.instanceOverrides;gw(o)&&!cs(e,t.id,i.id,o)&&(r??=Eo(t.instanceOverrides),N(r,t.id,i.id,o,s))}}r&&e.updateNode(t.id,{instanceOverrides:r})}}function vw(e,t,n,{keepName:r=!1}={}){let i=e.nodes.get(t),a=e.nodes.get(n);if(!i||a?.type!==`COMPONENT`||i.type!==`INSTANCE`||i.parentId&&!d3(e,n,i.parentId))return;let o=function(e,t,n){let r=ev(e,t),i=r?.parentId?e.nodes.get(r.parentId):void 0;return i?.type===`COMPONENT_SET`&&n.parentId===i.id?r:t.componentId?e.nodes.get(t.componentId):void 0}(e,i,a);_w(e,i),pw(e,i,n);let s=bw(e,i,xS(a,i.componentScale)),c={componentId:n,...s.updates};r||o&&i.name!==o.name||(c.name=a.name),d4(e,i,c),TS(i,c,s.kept);let l=uv(e,i);e.updateNode(t,c),ow(e,i,a,l.slots.length===0?yw:new Set(l.slots.flatMap(e=>e.content))),fv(e,i,l)}const yw=/* @__PURE__ */ new Set;function bw(e,t,n){let r=eb(e,t);r.push(new Set(t.instanceOverrides.self.keys()));let i=C6(r),a={};T6(t,n,a,i);let o=e=>E6(t,e,i);for(let e of v6)e!==`boundVariables`&&!o(e)&&bS(a,n,e);return{updates:a,kept:o}}const xw=/* @__PURE__ */ new WeakMap;function Sw(e,t){Tw(e,t,iT(e,t))}function Cw(e,t){o3(e,()=>{for(let n of t)Sw(e,n)})}function ww(e,t){let n=e.nodes.get(t);n?.type===`INSTANCE`&&n.componentId&&Tw(e,n.componentId,[n])}function Tw(e,t,n){let r=e.nodes.get(t);if(r?.type!==`COMPONENT`)return;let i=xw.get(e);if(i||(i=/* @__PURE__ */ new Set,xw.set(e,i)),!i.has(t)){i.add(t);try{iC(e,()=>{o3(e,t=>{for(let i of n){let n=xS(r,i.componentScale),{updates:a,kept:o}=bw(e,i,n);S4(e,a,i,n),wS(e,i,a,o);let s=C4(i.id,i.instanceOverrides);dC(e,r.id,i.id,i.instanceOverrides,s),c3(e,s,t)}})})}finally{i.delete(t)}}}function Ew(e,t){let n=e.nodes.get(t);if(n?.type===`INSTANCE`){for(let t of tT(e,n))nT(e,n,t);n.componentId&&e.instanceIndex.get(n.componentId)?.delete(t),n.type=`FRAME`,n.componentId=null,function(e){e.self.clear(),e.descendants.clear()}(n.instanceOverrides)}}const eT=/* @__PURE__ */ new Set([`componentId`,`sourceComponentId`]);function tT(e,t){return e.getChildren(t.id).flatMap(t=>t.type===`INSTANCE`?[t]:tT(e,t))}function nT(e,t,n){let r=/* @__PURE__ */ new Map;nb(e,n,(e,t)=>(r.set(e.id,t.id),!0));let{self:i,descendants:a}=Eo(n.instanceOverrides),o=Eo(t.instanceOverrides).descendants,s=/* @__PURE__ */ new Map,c=(e,t)=>{let n=s.get(e);if(!n)s.set(e,t);else for(let[e,r]of t)n.set(e,r)};for(let[e,t]of a)r.has(e)&&c(r.get(e)??e,t);for(let[e,t]of a)r.has(e)||c(e,t);for(let[t,r]of o)if(t===n.id)for(let[e,t]of r)eT.has(e)||i.set(e,t);else e.isDescendant(t,n.id)&&c(t,r);e.updateNode(n.id,{instanceOverrides:{self:i,descendants:s}})}function rT(e,t){let n=e.nodes.get(t);if(n?.componentId)return e.nodes.get(n.componentId)}function iT(e,t){let n=e.instanceIndex.get(t);if(!n)return[];let r=[];for(let t of n){let n=e.nodes.get(t);n&&r.push(n)}return r}const aT=/* @__PURE__ */ new Set([...al,...ol,`vectorNetwork`,`fillGeometry`,`strokeGeometry`]);var oT=class{layers=/* @__PURE__ */ new Map;record(e,t,n){let r=this.layers.get(e.id);r||(r={before:{},changed:/* @__PURE__ */ new Set,edited:/* @__PURE__ */ new Set},this.layers.set(e.id,r));for(let i of Object.keys(t))Object.hasOwn(r.before,i)||Object.assign(r.before,{[i]:e[i]}),Object.is(e[i],t[i])||r.changed.add(i),n&&aT.has(i)&&r.edited.add(i)}*updates(e){for(let[t,{before:n,changed:r,edited:i}]of this.layers){let a=e(t);if(!a)continue;let o={};for(let e of Object.keys(n))r.has(e)&&Object.is(a[e],n[e])||Object.assign(o,{[e]:a[e]});let s=Object.keys(o);s.length>0&&(yield[a,o,s.filter(e=>i.has(e))])}}};const sT=/* @__PURE__ */ new Set([...p4,`textDecoration`,`fills`,`width`,`height`]),cT=new Set(p4);function lT(e,t){let n={},r=Object.keys(t).filter(n=>!j(e[n],t[n]));e.textPicture&&r.some(e=>sT.has(e))&&(n.textPicture=null);let i=r.some(e=>cT.has(e))||m4.some(e=>r.includes(e));if(i&&!(`derivedLayout`in t)&&(n.derivedLayout=null),i&&!t.derivedTextGlyphs){let i=!!e.textPathData&&r.every(e=>e===`width`||e===`height`),a=r.includes(`textPathBox`)&&!!t.textPathBox;e.derivedTextGlyphs&&!i&&(n.derivedTextGlyphs=null),e.textPathData&&!i&&!a&&(n.textPathData=null)}return n}const uT=/* @__PURE__ */ new Set(/* @__PURE__ */ `x.y.width.height.rotation.flipX.flipY.parentId.childIds.layoutMode.layoutDirection.layoutWrap.primaryAxisSizing.counterAxisSizing.itemSpacing.counterAxisSpacing.paddingTop.paddingRight.paddingBottom.paddingLeft.layoutGrow.layoutAlignSelf.layoutPositioning.minWidth.maxWidth.minHeight.maxHeight.visible.text.fontSize.lineHeight.letterSpacing.styleRuns.textAutoResize`.split(`.`));function dT(e,t,n,r){let i=e.nodes.get(t);if(!i||(n=Object.fromEntries(Object.entries(n).filter(([,e])=>e!==void 0)),Object.keys(n).every(e=>i[e]===n[e])))return null;Object.keys(n).some(e=>uT.has(e))&&e.clearAbsPosCache();let a=n;return i.type===`TEXT`&&(a={...lT(i,n),...n}),n.vectorNetwork&&(a={...a,vectorNetwork:mS(n.vectorNetwork)}),r?.(i,a),e.positionPreviewVersion++,Object.assign(i,a),a}const fT=/* @__PURE__ */ new Set([`source`,`sharedStyleType`]);function pT(e){for(let t of fT)if(t in e)return!0;return!1}function mT(e){return e.sharedStyleType&&e.source.id?e.source.id:null}var hT=class{nodes;nodeIdsByStyleId=/* @__PURE__ */ new Map;indexed=null;constructor(e){this.nodes=e}styleNode(e,t){if(!e)return;let n=this.current();for(let r of this.nodeIdsByStyleId.get(e)??[]){let i=n.get(r);if(i?.sharedStyleType===t&&i.source.id===e)return i}}added(e){this.indexed&&this.add(e)}removed(e){this.indexed&&this.remove(e)}willChange(e,t){let n=pT(t);return n&&this.removed(e),n}didChange(e,t){t&&this.added(e)}invalidate(){this.indexed=null}current(){let e=this.nodes();if(this.indexed!==e){this.nodeIdsByStyleId.clear();for(let t of e.values())this.add(t);this.indexed=e}return e}add(e){let t=mT(e);if(!t)return;let n=this.nodeIdsByStyleId.get(t);n||(n=/* @__PURE__ */ new Set,this.nodeIdsByStyleId.set(t,n)),n.add(e.id)}remove(e){let t=mT(e),n=t?this.nodeIdsByStyleId.get(t):void 0;t&&n&&(n.delete(e.id),n.size===0&&this.nodeIdsByStyleId.delete(t))}};function gT(e,t){if(t.length===0)return;let n=new Set(e.source.editedFields);for(let e of t)n.add(e);e.source.editedFields=[...n]}function _T(e){return e.replace(/\s+/g,` `).trim()||`Text`}function vT(e,t){if(e.type!==`TEXT`||`name`in t||!(`text`in t)&&t.autoRename!==!0||!(t.autoRename??e.autoRename))return{};let n=_T(t.text??e.text);return n===e.name?{}:{name:n}}function yT(e,t){return e.type!==`TEXT`||!(`name`in t)||`autoRename`in t?vT(e,t):e.name===_T(e.text)?{}:{autoRename:!1}}function bT(e){return e.filter(e=>e.type===`INSTANCE_SWAP`).map(e=>e.id)}function xT(e,t,n,r){let i={},a=e.componentId?n.component(e.componentId,t.componentId):null;a!==e.componentId&&(i.componentId=a);let o=as(e.instanceOverrides,{node:e=>n.layer(e,a),variable:n.variable});j(o,e.instanceOverrides)||(i.instanceOverrides=o);let s=new Map(t.componentPropertyDefinitions.map(e=>[e.id,e.defaultValue])),c=e.componentPropertyDefinitions.map(e=>e.type===`INSTANCE_SWAP`&&e.defaultValue?{...e,defaultValue:n.component(e.defaultValue,s.get(e.id)??null)}:e);j(c,e.componentPropertyDefinitions)||(i.componentPropertyDefinitions=c);let l=ci(e.componentPropertyAssignments,(e,i)=>r.has(i)?n.component(e,t.componentPropertyAssignments[i]??null):e);j(l,e.componentPropertyAssignments)||(i.componentPropertyAssignments=l);for(let t of[`connectorStart`,`connectorEnd`]){let r=e[t],a=r?.nodeId?n.endpoint(r.nodeId):null;r&&a&&a!==r.nodeId&&(i[t]={...r,nodeId:a})}if(n.link){let t=s6(e.styleRuns,{variable:e=>e,style:e=>e,node:n.link});j(t,e.styleRuns)||(i.styleRuns=t)}return i}function ST(e,t,n={}){let r=e=>t.get(e)??n.aliases?.get(e)??e,i={component:r,layer:r,endpoint:r,link:n.followTextLinks?r:void 0,variable:e=>e},a=[...t.values()].flatMap(t=>e.getNode(t)??[]),o=function(e){return new Set([...e].flatMap(e=>bT(e.componentPropertyDefinitions)))}(a);for(let t of a){let n=xT(t,t,i,/* @__PURE__ */ new Set([...o,...bT(ib(e,t))]));Object.keys(n).length>0&&e.updateNode(t.id,n)}}function CT(e,t){return e===t?0:e<t?-1:1}function wT(e,t){if(e!==null&&t!==null&&e>=t)return null;let n=e??``,r=t??``,i=0;for(;i<n.length&&i<r.length&&n[i]===r[i];)i++;let a=i<n.length?n.charCodeAt(i):32,o=t!==null&&i<t.length?t.charCodeAt(i):127;if(o-a>1)return n.slice(0,i)+String.fromCharCode(Math.floor((a+o)/2));if(i<n.length)return n.slice(0,i+1)+(wT(n.slice(i+1),null)??`O`);let s=t?.slice(i+1)??``;return!t||s===``?null:t.slice(0,i+1)+(wT(null,s)??``)}function TT(e,t,n){for(let r=wT(e,t);r!==null;r=wT(r,t)){if(r+n<t)return r+n;if(!t.startsWith(r))return null}return null}function ET(e,t,n=``){let r=wT(e,t);return r===null?(wT(e,null)??`O`)+n:n?t===null?r+n:TT(e,t,n)??r:r}function eE(e,t){return wT(e,t)!==null}function tE(e){let t=``;for(let n of e){if(!n||n<=t)return!1;t=n}return!0}function nE(e){let t=[],n=/* @__PURE__ */ new Map;for(let r=0;r<e.length;r++){let i=e[r];if(!i)continue;let a=0,o=t.length;for(;a<o;){let n=a+o>>1;(e[t[n]]??``)<i?a=n+1:o=n}a===0&&r>0&&!eE(null,i)||(a>0&&n.set(r,t[a-1]),t[a]=r)}let r=/* @__PURE__ */ new Set;for(let e=t.at(-1);e!==void 0;e=n.get(e))r.add(e);return r}function rE(e,t={}){if(tE(e))return e.slice();let n=[],r=null,i=[],a=(e,n,r)=>{if(t.suffix){let e=ET(n,r,t.suffix());return r===null||e<r?e:null}let i=function(e){let t=Math.floor(e/94),n=String.fromCharCode(33+e%94);return`~`.repeat(t)+n}(e);return(n===null||i>n)&&(r===null||i<r)?i:wT(n,r)},o=e=>{let t=[],n=r;for(let r of i){let i=a(r,n,e);if(i===null)return null;t.push(i),n=i}return t},s=nE(e);for(let t=0;t<e.length;t++){let a=e[t],c=a&&s.has(t)?o(a):null;a&&c?(i.forEach((e,t)=>n[e]=c[t]),n[t]=a,r=a,i=[]):i.push(t)}let c=o(null)??[];return i.forEach((e,t)=>n[e]=c[t]),n}const iE={x1:.42,y1:0,x2:.58,y2:1},aE={IN_CUBIC:{x1:.42,y1:0,x2:1,y2:1},EASE_IN:{x1:.42,y1:0,x2:1,y2:1},OUT_CUBIC:{x1:0,y1:0,x2:.58,y2:1},INOUT_CUBIC:iE,LINEAR:{x1:0,y1:0,x2:1,y2:1},IN_BACK_CUBIC:{x1:.3,y1:-.05,x2:.7,y2:-.5},OUT_BACK_CUBIC:{x1:.45,y1:1.45,x2:.8,y2:1},INOUT_BACK_CUBIC:{x1:.7,y1:-.4,x2:.4,y2:1.4}},oE={GENTLE_SPRING:{stiffness:100,damping:15,mass:1},SPRING_PRESET_ONE:{stiffness:300,damping:20,mass:1},SPRING_PRESET_TWO:{stiffness:600,damping:15,mass:1},SPRING_PRESET_THREE:{stiffness:80,damping:20,mass:1}};function sE(e){if(e===`HOLD`)return{easing:e};if(e===`CUSTOM_CUBIC`)return{easing:e,bezier:{...iE}};if(e===`CUSTOM_SPRING`||e===`SPRING`)return{easing:e,spring:{stiffness:100,damping:20,mass:1}};let t=oE[e];if(t)return{easing:e,spring:{...t}};let n=aE[e];return n?{easing:e,bezier:{...n}}:{easing:e}}const cE=(e,t)=>{if(typeof e==`number`){if(t===3)return{mode:`rgb`,r:(e>>8&15|e>>4&240)/255,g:(e>>4&15|e&240)/255,b:(e&15|e<<4&240)/255};if(t===4)return{mode:`rgb`,r:(e>>12&15|e>>8&240)/255,g:(e>>8&15|e>>4&240)/255,b:(e>>4&15|e&240)/255,alpha:(e&15|e<<4&240)/255};if(t===6)return{mode:`rgb`,r:(e>>16&255)/255,g:(e>>8&255)/255,b:(e&255)/255};if(t===8)return{mode:`rgb`,r:(e>>24&255)/255,g:(e>>16&255)/255,b:(e>>8&255)/255,alpha:(e&255)/255}}},lE={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},uE=e=>cE(lE[e.toLowerCase()],6),dE=/^#?([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})$/i,fE=e=>{let t;return(t=e.match(dE))?cE(parseInt(t[1],16),t[1].length):void 0},pE=`([+-]?\\d*\\.?\\d+(?:[eE][+-]?\\d+)?)`,mE=`${pE}%`,hE=`(?:${pE}%|${pE})`,gE=`(?:${pE}%|${pE}|none)`,_E=`(?:${pE}(deg|grad|rad|turn)|${pE})`,vE=`\\s*,\\s*`;RegExp(`^`+gE+`$`);const yE=RegExp(`^rgba?\\(\\s*${pE}${vE}${pE}${vE}${pE}\\s*(?:,\\s*${hE}\\s*)?\\)$`),bE=RegExp(`^rgba?\\(\\s*${mE}${vE}${mE}${vE}${mE}\\s*(?:,\\s*${hE}\\s*)?\\)$`),xE=e=>{let t={mode:`rgb`},n;if(n=e.match(yE))n[1]!==void 0&&(t.r=n[1]/255),n[2]!==void 0&&(t.g=n[2]/255),n[3]!==void 0&&(t.b=n[3]/255);else if(n=e.match(bE))n[1]!==void 0&&(t.r=n[1]/100),n[2]!==void 0&&(t.g=n[2]/100),n[3]!==void 0&&(t.b=n[3]/100);else return;return n[4]===void 0?n[5]!==void 0&&(t.alpha=Math.max(0,Math.min(1,+n[5]))):t.alpha=Math.max(0,Math.min(1,n[4]/100)),t},SE=(e,t)=>e===void 0?void 0:typeof e==`object`?e.mode===void 0?t?{...e,mode:t}:void 0:e:_D(e),CE=(e=`rgb`)=>t=>(t=SE(t,e))===void 0?void 0:t.mode===e?t:wE[t.mode][e]?wE[t.mode][e](t):e===`rgb`?wE[t.mode].rgb(t):wE.rgb[e](wE[t.mode].rgb(t)),wE={},TE={},EE=[],eD={},tD=e=>e,q=e=>(wE[e.mode]={...wE[e.mode],...e.toMode},Object.keys(e.fromMode||{}).forEach(t=>{wE[t]||(wE[t]={}),wE[t][e.mode]=e.fromMode[t]}),e.ranges||={},e.difference||={},e.channels.forEach(t=>{if(e.ranges[t]===void 0&&(e.ranges[t]=[0,1]),!e.interpolate[t])throw Error(`Missing interpolator for: ${t}`);typeof e.interpolate[t]==`function`&&(e.interpolate[t]={use:e.interpolate[t]}),e.interpolate[t].fixup||(e.interpolate[t].fixup=tD)}),TE[e.mode]=e,(e.parse||[]).forEach(t=>{rD(t,e.mode)}),CE(e.mode)),nD=e=>TE[e],rD=(e,t)=>{if(typeof e==`string`){if(!t)throw Error(`'mode' required when 'parser' is a string`);eD[e]=t}else typeof e==`function`&&EE.indexOf(e)<0&&EE.push(e)},iD=/[^\x00-\x7F]|[a-zA-Z_]/,aD=/[^\x00-\x7F]|[-\w]/,J={Function:`function`,Ident:`ident`,Number:`number`,Percentage:`percentage`,ParenClose:`)`,None:`none`,Hue:`hue`,Alpha:`alpha`};let Y=0;function oD(e){let t=e[Y],n=e[Y+1];return t===`-`||t===`+`?/\d/.test(n)||n===`.`&&/\d/.test(e[Y+2]):t===`.`?/\d/.test(n):/\d/.test(t)}function sD(e){if(Y>=e.length)return!1;let t=e[Y];if(iD.test(t))return!0;if(t===`-`){if(e.length-Y<2)return!1;let t=e[Y+1];return!!(t===`-`||iD.test(t))}return!1}const cD={deg:1,rad:180/Math.PI,grad:.9,turn:360};function lD(e){let t=``;if((e[Y]===`-`||e[Y]===`+`)&&(t+=e[Y++]),t+=uD(e),e[Y]===`.`&&/\d/.test(e[Y+1])&&(t+=e[Y++]+uD(e)),(e[Y]===`e`||e[Y]===`E`)&&((e[Y+1]===`-`||e[Y+1]===`+`)&&/\d/.test(e[Y+2])?t+=e[Y++]+e[Y++]+uD(e):/\d/.test(e[Y+1])&&(t+=e[Y++]+uD(e))),sD(e)){let n=dD(e);return n===`deg`||n===`rad`||n===`turn`||n===`grad`?{type:J.Hue,value:t*cD[n]}:void 0}return e[Y]===`%`?(Y++,{type:J.Percentage,value:+t}):{type:J.Number,value:+t}}function uD(e){let t=``;for(;/\d/.test(e[Y]);)t+=e[Y++];return t}function dD(e){let t=``;for(;Y<e.length&&aD.test(e[Y]);)t+=e[Y++];return t}function fD(e){let t=dD(e);return e[Y]===`(`?(Y++,{type:J.Function,value:t}):t===`none`?{type:J.None,value:void 0}:{type:J.Ident,value:t}}function pD(e=``){let t=e.trim(),n=[],r;for(Y=0;Y<t.length;)if((r=t[Y++])===`
`||r===`	`||r===` `)for(;Y<t.length&&(t[Y]===`
`||t[Y]===`	`||t[Y]===` `);)Y++;else{if(r===`,`)return;if(r===`)`)n.push({type:J.ParenClose});else{if(r===`+`){if(Y--,oD(t)){n.push(lD(t));continue}return}if(r===`-`){if(Y--,oD(t)){n.push(lD(t));continue}if(sD(t)){n.push({type:J.Ident,value:dD(t)});continue}return}if(r===`.`){if(Y--,oD(t)){n.push(lD(t));continue}return}if(r===`/`){for(;Y<t.length&&(t[Y]===`
`||t[Y]===`	`||t[Y]===` `);)Y++;let e;if(oD(t)&&(e=lD(t),e.type!==J.Hue)){n.push({type:J.Alpha,value:e});continue}if(sD(t)&&dD(t)===`none`){n.push({type:J.Alpha,value:{type:J.None,value:void 0}});continue}return}if(/\d/.test(r))Y--,n.push(lD(t));else if(iD.test(r))Y--,n.push(fD(t));else return}}return n}function mD(e){e._i=0;let t=e[e._i++];if(!t||t.type!==J.Function||t.value!==`color`||(t=e[e._i++]).type!==J.Ident)return;let n=eD[t.value];if(!n)return;let r={mode:n},i=hD(e,!1);if(!i)return;let a=nD(n).channels;for(let e=0,t,n;e<a.length;e++)t=i[e],n=a[e],t.type!==J.None&&(r[n]=t.type===J.Number?t.value:t.value/100,n===`alpha`&&(r[n]=Math.max(0,Math.min(1,r[n]))));return r}function hD(e,t){let n=[],r;for(;e._i<e.length;)if((r=e[e._i++]).type===J.None||r.type===J.Number||r.type===J.Alpha||r.type===J.Percentage||t&&r.type===J.Hue)n.push(r);else if(r.type===J.ParenClose){if(e._i<e.length)return}else return;if(!(n.length<3||n.length>4)){if(n.length===4){if(n[3].type!==J.Alpha)return;n[3]=n[3].value}return n.length===3&&n.push({type:J.None,value:void 0}),n.every(e=>e.type!==J.Alpha)?n:void 0}}function gD(e,t){e._i=0;let n=e[e._i++];if(!n||n.type!==J.Function)return;let r=hD(e,t);if(r)return r.unshift(n.value),r}const _D=e=>{if(typeof e!=`string`)return;let t=pD(e),n=t?gD(t,!0):void 0,r,i=0,a=EE.length;for(;i<a;)if((r=EE[i++](e,n))!==void 0)return r;return t?mD(t):void 0},vD=e=>e===`transparent`?{mode:`rgb`,r:0,g:0,b:0,alpha:0}:void 0,yD=(e,t,n)=>e+n*(t-e),bD=e=>{let t=[];for(let n=0;n<e.length-1;n++){let r=e[n],i=e[n+1];r===void 0&&i===void 0?t.push(void 0):r!==void 0&&i!==void 0?t.push([r,i]):t.push(r===void 0?[i,i]:[r,r])}return t},X=(e=>t=>{let n=bD(t);return t=>{let r=t*n.length,i=t>=1?n.length-1:Math.max(Math.floor(r),0),a=n[i];return a===void 0?void 0:e(a[0],a[1],r-i)}})(yD),xD=e=>{let t=!1,n=e.map(e=>e===void 0?1:(t=!0,e));return t?n:e},SD={mode:`rgb`,channels:[`r`,`g`,`b`,`alpha`],parse:[function(e,t){if(!t||t[0]!==`rgb`&&t[0]!==`rgba`)return;let n={mode:`rgb`},[,r,i,a,o]=t;if(r.type!==J.Hue&&i.type!==J.Hue&&a.type!==J.Hue)return r.type!==J.None&&(n.r=r.type===J.Number?r.value/255:r.value/100),i.type!==J.None&&(n.g=i.type===J.Number?i.value/255:i.value/100),a.type!==J.None&&(n.b=a.type===J.Number?a.value/255:a.value/100),o.type!==J.None&&(n.alpha=Math.min(1,Math.max(0,o.type===J.Number?o.value:o.value/100))),n},fE,xE,uE,vD,`srgb`],serialize:`srgb`,interpolate:{r:X,g:X,b:X,alpha:{use:X,fixup:xD}},gamut:!0,white:{r:1,g:1,b:1},black:{r:0,g:0,b:0}},CD=(e=0)=>Math.abs(e)**(563/256)*Math.sign(e),wD=e=>{let t=CD(e.r),n=CD(e.g),r=CD(e.b),i={mode:`xyz65`,x:.5766690429101305*t+.1855582379065463*n+.1882286462349947*r,y:.297344975250536*t+.6273635662554661*n+.0752914584939979*r,z:.0270313613864123*t+.0706888525358272*n+.9913375368376386*r};return e.alpha!==void 0&&(i.alpha=e.alpha),i},TD=e=>Math.abs(e)**(256/563)*Math.sign(e),ED=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i={mode:`a98`,r:TD(e*2.0415879038107465-t*.5650069742788597-.3447313507783297*n),g:TD(e*-.9692436362808798+t*1.8759675015077206+.0415550574071756*n),b:TD(e*.0134442806320312-t*.1183623922310184+1.0151749943912058*n)};return r!==void 0&&(i.alpha=r),i},eO=(e=0)=>{let t=Math.abs(e);return t<=.04045?e/12.92:(Math.sign(e)||1)*((t+.055)/1.055)**2.4},tO=({r:e,g:t,b:n,alpha:r})=>{let i={mode:`lrgb`,r:eO(e),g:eO(t),b:eO(n)};return r!==void 0&&(i.alpha=r),i},nO=e=>{let{r:t,g:n,b:r,alpha:i}=tO(e),a={mode:`xyz65`,x:.4123907992659593*t+.357584339383878*n+.1804807884018343*r,y:.2126390058715102*t+.715168678767756*n+.0721923153607337*r,z:.0193308187155918*t+.119194779794626*n+.9505321522496607*r};return i!==void 0&&(a.alpha=i),a},rO=(e=0)=>{let t=Math.abs(e);return t>.0031308?(Math.sign(e)||1)*(1.055*t**(1/2.4)-.055):e*12.92},iO=({r:e,g:t,b:n,alpha:r},i=`rgb`)=>{let a={mode:i,r:rO(e),g:rO(t),b:rO(n)};return r!==void 0&&(a.alpha=r),a},aO=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=iO({r:e*3.2409699419045226-t*1.537383177570094-.4986107602930034*n,g:e*-.9692436362808796+t*1.8759675015077204+.0415550574071756*n,b:e*.0556300796969936-t*.2039769588889765+1.0569715142428784*n});return r!==void 0&&(i.alpha=r),i},oO={...SD,mode:`a98`,parse:[`a98-rgb`],serialize:`a98-rgb`,fromMode:{rgb:e=>ED(nO(e)),xyz65:ED},toMode:{rgb:e=>aO(wD(e)),xyz65:wD}},sO=e=>(e%=360)<0?e+360:e,cO=(e,t)=>e.map((n,r,i)=>{if(n===void 0)return n;let a=sO(n);return r===0||e[r-1]===void 0?a:t(a-sO(i[r-1]))}).reduce((e,t)=>!e.length||t===void 0||e[e.length-1]===void 0?(e.push(t),e):(e.push(t+e[e.length-1]),e),[]),lO=e=>cO(e,e=>Math.abs(e)<=180?e:e-360*Math.sign(e)),uO=[-.14861,1.78277,-.29227,-.90649,1.97294,0],dO=Math.PI/180,fO=180/Math.PI;let pO=uO[3]*uO[4],mO=uO[1]*uO[4],hO=uO[1]*uO[2]-uO[0]*uO[3];const gO=({r:e,g:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=(hO*n+e*pO-t*mO)/(hO+pO-mO),a=n-i,o=(uO[4]*(t-i)-uO[2]*a)/uO[3],s={mode:`cubehelix`,l:i,s:i===0||i===1?void 0:Math.sqrt(a*a+o*o)/(uO[4]*i*(1-i))};return s.s&&(s.h=Math.atan2(o,a)*fO-120),r!==void 0&&(s.alpha=r),s},_O=({h:e,s:t,l:n,alpha:r})=>{let i={mode:`rgb`};e=(e===void 0?0:e+120)*dO,n===void 0&&(n=0);let a=t===void 0?0:t*n*(1-n),o=Math.cos(e),s=Math.sin(e);return i.r=n+a*(uO[0]*o+uO[1]*s),i.g=n+a*(uO[2]*o+uO[3]*s),i.b=n+a*(uO[4]*o+uO[5]*s),r!==void 0&&(i.alpha=r),i},vO=(e,t)=>{if(e.h===void 0||t.h===void 0||!e.s||!t.s)return 0;let n=sO(e.h),r=sO(t.h),i=Math.sin((r-n+360)/2*Math.PI/180);return 2*Math.sqrt(e.s*t.s)*i},yO=(e,t)=>{if(e.h===void 0||t.h===void 0)return 0;let n=sO(e.h),r=sO(t.h);return Math.abs(r-n)>180?n-(r-360*Math.sign(r-n)):r-n},bO=(e,t)=>{if(e.h===void 0||t.h===void 0||!e.c||!t.c)return 0;let n=sO(e.h),r=sO(t.h),i=Math.sin((r-n+360)/2*Math.PI/180);return 2*Math.sqrt(e.c*t.c)*i},xO=(e=`rgb`,t=[1,1,1,0])=>{let n=nD(e),r=n.channels,i=n.difference,a=CE(e);return(e,n)=>{let o=a(e),s=a(n);return Math.sqrt(r.reduce((e,n,r)=>{let a=i[n]?i[n](o,s):o[n]-s[n];return e+(t[r]||0)*(isNaN(a)?0:a)**2},0))}},SO=e=>{let t=e.reduce((e,t)=>{if(t!==void 0){let n=t*Math.PI/180;e.sin+=Math.sin(n),e.cos+=Math.cos(n)}return e},{sin:0,cos:0}),n=Math.atan2(t.sin,t.cos)*180/Math.PI;return n<0?360+n:n},CO={mode:`cubehelix`,channels:[`h`,`s`,`l`,`alpha`],parse:[`--cubehelix`],serialize:`--cubehelix`,ranges:{h:[0,360],s:[0,4.614],l:[0,1]},fromMode:{rgb:gO},toMode:{rgb:_O},interpolate:{h:{use:X,fixup:lO},s:X,l:X,alpha:{use:X,fixup:xD}},difference:{h:vO},average:{h:SO}},wO=({l:e,a:t,b:n,alpha:r},i=`lch`)=>{t===void 0&&(t=0),n===void 0&&(n=0);let a=Math.sqrt(t*t+n*n),o={mode:i,l:e,c:a};return a&&(o.h=sO(Math.atan2(n,t)*180/Math.PI)),r!==void 0&&(o.alpha=r),o},TO=({l:e,c:t,h:n,alpha:r},i=`lab`)=>{n===void 0&&(n=0);let a={mode:i,l:e,a:t?t*Math.cos(n/180*Math.PI):0,b:t?t*Math.sin(n/180*Math.PI):0};return r!==void 0&&(a.alpha=r),a},EO=29**3/27,ek=216/29**3,tk={X:.3457/.3585,Y:1,Z:.2958/.3585},nk={X:.3127/.329,Y:1,Z:.3583/.329};let rk=e=>e**3>ek?e**3:(116*e-16)/EO;const ik=({l:e,a:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=(e+16)/116,a=t/500+i,o=i-n/200,s={mode:`xyz65`,x:rk(a)*nk.X,y:rk(i)*nk.Y,z:rk(o)*nk.Z};return r!==void 0&&(s.alpha=r),s},ak=e=>aO(ik(e)),ok=e=>e>ek?Math.cbrt(e):(EO*e+16)/116,sk=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=ok(e/nk.X),a=ok(t/nk.Y),o=ok(n/nk.Z),s={mode:`lab65`,l:116*a-16,a:500*(i-a),b:200*(a-o)};return r!==void 0&&(s.alpha=r),s},ck=e=>{let t=sk(nO(e));return e.r===e.b&&e.b===e.g&&(t.a=t.b=0),t},lk=26/180*Math.PI,uk=Math.cos(lk),dk=Math.sin(lk),fk=100/Math.log(1.39),pk=({l:e,c:t,h:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i={mode:`lab65`,l:(Math.exp(+e/fk)-1)/.0039},a=(Math.exp(.0435*t)-1)/.075,o=a*Math.cos(n/180*Math.PI-lk),s=a*Math.sin(n/180*Math.PI-lk);return i.a=o*uk-s/.83*dk,i.b=o*dk+s/.83*uk,r!==void 0&&(i.alpha=r),i},mk=({l:e,a:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=t*uk+n*dk,a=.83*(n*uk-t*dk),o=Math.sqrt(i*i+a*a),s={mode:`dlch`,l:+fk*Math.log(1+.0039*e),c:Math.log(1+.075*o)/.0435};return s.c&&(s.h=sO((Math.atan2(a,i)+lk)/Math.PI*180)),r!==void 0&&(s.alpha=r),s},hk=e=>pk(wO(e,`dlch`)),gk=e=>TO(mk(e),`dlab`),_k={mode:`dlab`,parse:[`--din99o-lab`],serialize:`--din99o-lab`,toMode:{lab65:hk,rgb:e=>ak(hk(e))},fromMode:{lab65:gk,rgb:e=>gk(ck(e))},channels:[`l`,`a`,`b`,`alpha`],ranges:{l:[0,100],a:[-40.09,45.501],b:[-40.469,44.344]},interpolate:{l:X,a:X,b:X,alpha:{use:X,fixup:xD}}},vk={mode:`dlch`,parse:[`--din99o-lch`],serialize:`--din99o-lch`,toMode:{lab65:pk,dlab:e=>TO(e,`dlab`),rgb:e=>ak(pk(e))},fromMode:{lab65:mk,dlab:e=>wO(e,`dlch`),rgb:e=>mk(ck(e))},channels:[`l`,`c`,`h`,`alpha`],ranges:{l:[0,100],c:[0,51.484],h:[0,360]},interpolate:{l:X,c:X,h:{use:X,fixup:lO},alpha:{use:X,fixup:xD}},difference:{h:bO},average:{h:SO}},yk={mode:`hsi`,toMode:{rgb:function({h:e,s:t,i:n,alpha:r}){e=sO(e===void 0?0:e),t===void 0&&(t=0),n===void 0&&(n=0);let i=Math.abs(e/60%2-1),a;switch(Math.floor(e/60)){case 0:a={r:n*(1+t*(3/(2-i)-1)),g:n*(1+t*(3*(1-i)/(2-i)-1)),b:n*(1-t)};break;case 1:a={r:n*(1+t*(3*(1-i)/(2-i)-1)),g:n*(1+t*(3/(2-i)-1)),b:n*(1-t)};break;case 2:a={r:n*(1-t),g:n*(1+t*(3/(2-i)-1)),b:n*(1+t*(3*(1-i)/(2-i)-1))};break;case 3:a={r:n*(1-t),g:n*(1+t*(3*(1-i)/(2-i)-1)),b:n*(1+t*(3/(2-i)-1))};break;case 4:a={r:n*(1+t*(3*(1-i)/(2-i)-1)),g:n*(1-t),b:n*(1+t*(3/(2-i)-1))};break;case 5:a={r:n*(1+t*(3/(2-i)-1)),g:n*(1-t),b:n*(1+t*(3*(1-i)/(2-i)-1))};break;default:a={r:n*(1-t),g:n*(1-t),b:n*(1-t)}}return a.mode=`rgb`,r!==void 0&&(a.alpha=r),a}},parse:[`--hsi`],serialize:`--hsi`,fromMode:{rgb:function({r:e,g:t,b:n,alpha:r}){e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=Math.max(e,t,n),a=Math.min(e,t,n),o={mode:`hsi`,s:e+t+n===0?0:1-3*a/(e+t+n),i:(e+t+n)/3};return i-a!==0&&(o.h=(i===e?(t-n)/(i-a)+(t<n)*6:i===t?(n-e)/(i-a)+2:(e-t)/(i-a)+4)*60),r!==void 0&&(o.alpha=r),o}},channels:[`h`,`s`,`i`,`alpha`],ranges:{h:[0,360]},gamut:`rgb`,interpolate:{h:{use:X,fixup:lO},s:X,i:X,alpha:{use:X,fixup:xD}},difference:{h:vO},average:{h:SO}},bk=(e,t)=>{switch(t){case`deg`:return+e;case`rad`:return e/Math.PI*180;case`grad`:return e/10*9;case`turn`:return e*360}},xk=RegExp(`^hsla?\\(\\s*${_E}${vE}${mE}${vE}${mE}\\s*(?:,\\s*${hE}\\s*)?\\)$`),Sk={mode:`hsl`,toMode:{rgb:function({h:e,s:t,l:n,alpha:r}){e=sO(e===void 0?0:e),t===void 0&&(t=0),n===void 0&&(n=0);let i=n+t*(n<.5?n:1-n),a=i-(i-n)*2*Math.abs(e/60%2-1),o;switch(Math.floor(e/60)){case 0:o={r:i,g:a,b:2*n-i};break;case 1:o={r:a,g:i,b:2*n-i};break;case 2:o={r:2*n-i,g:i,b:a};break;case 3:o={r:2*n-i,g:a,b:i};break;case 4:o={r:a,g:2*n-i,b:i};break;case 5:o={r:i,g:2*n-i,b:a};break;default:o={r:2*n-i,g:2*n-i,b:2*n-i}}return o.mode=`rgb`,r!==void 0&&(o.alpha=r),o}},fromMode:{rgb:function({r:e,g:t,b:n,alpha:r}){e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=Math.max(e,t,n),a=Math.min(e,t,n),o={mode:`hsl`,s:i===a?0:(i-a)/(1-Math.abs(i+a-1)),l:.5*(i+a)};return i-a!==0&&(o.h=(i===e?(t-n)/(i-a)+(t<n)*6:i===t?(n-e)/(i-a)+2:(e-t)/(i-a)+4)*60),r!==void 0&&(o.alpha=r),o}},channels:[`h`,`s`,`l`,`alpha`],ranges:{h:[0,360]},gamut:`rgb`,parse:[function(e,t){if(!t||t[0]!==`hsl`&&t[0]!==`hsla`)return;let n={mode:`hsl`},[,r,i,a,o]=t;if(r.type!==J.None){if(r.type===J.Percentage)return;n.h=r.value}if(i.type!==J.None){if(i.type===J.Hue)return;n.s=i.value/100}if(a.type!==J.None){if(a.type===J.Hue)return;n.l=a.value/100}return o.type!==J.None&&(n.alpha=Math.min(1,Math.max(0,o.type===J.Number?o.value:o.value/100))),n},e=>{let t=e.match(xk);if(!t)return;let n={mode:`hsl`};return t[3]===void 0?t[1]!==void 0&&t[2]!==void 0&&(n.h=bk(t[1],t[2])):n.h=+t[3],t[4]!==void 0&&(n.s=Math.min(Math.max(0,t[4]/100),1)),t[5]!==void 0&&(n.l=Math.min(Math.max(0,t[5]/100),1)),t[6]===void 0?t[7]!==void 0&&(n.alpha=Math.max(0,Math.min(1,+t[7]))):n.alpha=Math.max(0,Math.min(1,t[6]/100)),n}],serialize:e=>`hsl(${e.h===void 0?`none`:e.h} ${e.s===void 0?`none`:e.s*100+`%`} ${e.l===void 0?`none`:e.l*100+`%`}${e.alpha<1?` / ${e.alpha}`:``})`,interpolate:{h:{use:X,fixup:lO},s:X,l:X,alpha:{use:X,fixup:xD}},difference:{h:vO},average:{h:SO}};function Ck({h:e,s:t,v:n,alpha:r}){e=sO(e===void 0?0:e),t===void 0&&(t=0),n===void 0&&(n=0);let i=Math.abs(e/60%2-1),a;switch(Math.floor(e/60)){case 0:a={r:n,g:n*(1-t*i),b:n*(1-t)};break;case 1:a={r:n*(1-t*i),g:n,b:n*(1-t)};break;case 2:a={r:n*(1-t),g:n,b:n*(1-t*i)};break;case 3:a={r:n*(1-t),g:n*(1-t*i),b:n};break;case 4:a={r:n*(1-t*i),g:n*(1-t),b:n};break;case 5:a={r:n,g:n*(1-t),b:n*(1-t*i)};break;default:a={r:n*(1-t),g:n*(1-t),b:n*(1-t)}}return a.mode=`rgb`,r!==void 0&&(a.alpha=r),a}function wk({r:e,g:t,b:n,alpha:r}){e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=Math.max(e,t,n),a=Math.min(e,t,n),o={mode:`hsv`,s:i===0?0:1-a/i,v:i};return i-a!==0&&(o.h=(i===e?(t-n)/(i-a)+(t<n)*6:i===t?(n-e)/(i-a)+2:(e-t)/(i-a)+4)*60),r!==void 0&&(o.alpha=r),o}const Tk={mode:`hsv`,toMode:{rgb:Ck},parse:[`--hsv`],serialize:`--hsv`,fromMode:{rgb:wk},channels:[`h`,`s`,`v`,`alpha`],ranges:{h:[0,360]},gamut:`rgb`,interpolate:{h:{use:X,fixup:lO},s:X,v:X,alpha:{use:X,fixup:xD}},difference:{h:vO},average:{h:SO}},Ek={mode:`hwb`,toMode:{rgb:function({h:e,w:t,b:n,alpha:r}){if(t===void 0&&(t=0),n===void 0&&(n=0),t+n>1){let e=t+n;t/=e,n/=e}return Ck({h:e,s:n===1?1:1-t/(1-n),v:1-n,alpha:r})}},fromMode:{rgb:function(e){let t=wk(e);if(t===void 0)return;let n=t.s===void 0?0:t.s,r=t.v===void 0?0:t.v,i={mode:`hwb`,w:(1-n)*r,b:1-r};return t.h!==void 0&&(i.h=t.h),t.alpha!==void 0&&(i.alpha=t.alpha),i}},channels:[`h`,`w`,`b`,`alpha`],ranges:{h:[0,360]},gamut:`rgb`,parse:[function(e,t){if(!t||t[0]!==`hwb`)return;let n={mode:`hwb`},[,r,i,a,o]=t;if(r.type!==J.None){if(r.type===J.Percentage)return;n.h=r.value}if(i.type!==J.None){if(i.type===J.Hue)return;n.w=i.value/100}if(a.type!==J.None){if(a.type===J.Hue)return;n.b=a.value/100}return o.type!==J.None&&(n.alpha=Math.min(1,Math.max(0,o.type===J.Number?o.value:o.value/100))),n}],serialize:e=>`hwb(${e.h===void 0?`none`:e.h} ${e.w===void 0?`none`:e.w*100+`%`} ${e.b===void 0?`none`:e.b*100+`%`}${e.alpha<1?` / ${e.alpha}`:``})`,interpolate:{h:{use:X,fixup:lO},w:X,b:X,alpha:{use:X,fixup:xD}},difference:{h:yO},average:{h:SO}},eA=.1593017578125,tA=78.84375,nA=.8359375,rA=18.8515625,iA=18.6875;function aA(e){if(e<0)return 0;let t=e**(1/tA);return 1e4*(Math.max(0,t-nA)/(rA-iA*t))**(1/eA)}function oA(e){if(e<0)return 0;let t=(e/1e4)**eA;return((nA+rA*t)/(1+iA*t))**tA}const sA=e=>Math.max(e/203,0),cA=({i:e,t,p:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=aA(e+.008609037037932761*t+.11102962500302593*n),a=aA(e-.00860903703793275*t-.11102962500302599*n),o=aA(e+.5600313357106791*t-.32062717498731885*n),s={mode:`xyz65`,x:sA(2.070152218389422*i-1.3263473389671556*a+.2066510476294051*o),y:sA(.3647385209748074*i+.680566024947227*a-.0453045459220346*o),z:sA(-.049747207535812*i-.0492609666966138*a+1.1880659249923042*o)};return r!==void 0&&(s.alpha=r),s},lA=(e=0)=>Math.max(e*203,0),uA=({x:e,y:t,z:n,alpha:r})=>{let i=lA(e),a=lA(t),o=lA(n),s=oA(.3592832590121217*i+.6976051147779502*a-.0358915932320289*o),c=oA(-.1920808463704995*i+1.1004767970374323*a+.0753748658519118*o),l=oA(.0070797844607477*i+.0748396662186366*a+.8433265453898765*o),u={mode:`itp`,i:.5*s+.5*c,t:1.61376953125*s-3.323486328125*c+1.709716796875*l,p:4.378173828125*s-4.24560546875*c-.132568359375*l};return r!==void 0&&(u.alpha=r),u},dA={mode:`itp`,channels:[`i`,`t`,`p`,`alpha`],parse:[`--ictcp`],serialize:`--ictcp`,toMode:{xyz65:cA,rgb:e=>aO(cA(e))},fromMode:{xyz65:uA,rgb:e=>uA(nO(e))},ranges:{i:[0,.581],t:[-.369,.272],p:[-.164,.331]},interpolate:{i:X,t:X,p:X,alpha:{use:X,fixup:xD}}},fA=e=>{if(e<0)return 0;let t=(e/1e4)**eA;return((nA+rA*t)/(1+iA*t))**134.03437499999998},pA=(e=0)=>Math.max(e*203,0),mA=({x:e,y:t,z:n,alpha:r})=>{e=pA(e),t=pA(t),n=pA(n);let i=1.15*e-.15*n,a=.66*t+.34*e,o=fA(.41478972*i+.579999*a+.014648*n),s=fA(-.20151*i+1.120649*a+.0531008*n),c=fA(-.0166008*i+.2648*a+.6684799*n),l=(o+s)/2,u={mode:`jab`,j:.44*l/(1-.56*l)-16295499532821565e-27,a:3.524*o-4.066708*s+.542708*c,b:.199076*o+1.096799*s-1.295875*c};return r!==void 0&&(u.alpha=r),u},hA=16295499532821565e-27,gA=e=>{if(e<0)return 0;let t=e**.007460772656268216;return 1e4*((nA-t)/(iA*t-rA))**(1/eA)},_A=e=>e/203,vA=({j:e,a:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=(e+hA)/(.44+.56*(e+hA)),a=gA(i+.13860504*t+.058047316*n),o=gA(i-.13860504*t-.058047316*n),s=gA(i-.096019242*t-.8118919*n),c={mode:`xyz65`,x:_A(1.661373024652174*a-.914523081304348*o+.23136208173913045*s),y:_A(-.3250758611844533*a+1.571847026732543*o-.21825383453227928*s),z:_A(-.090982811*a-.31272829*o+1.5227666*s)};return r!==void 0&&(c.alpha=r),c},yA=e=>{let t=mA(nO(e));return e.r===e.b&&e.b===e.g&&(t.a=t.b=0),t},bA=e=>aO(vA(e)),xA={mode:`jab`,channels:[`j`,`a`,`b`,`alpha`],parse:[`--jzazbz`],serialize:`--jzazbz`,fromMode:{rgb:yA,xyz65:mA},toMode:{rgb:bA,xyz65:vA},ranges:{j:[0,.222],a:[-.109,.129],b:[-.185,.134]},interpolate:{j:X,a:X,b:X,alpha:{use:X,fixup:xD}}},SA=({j:e,a:t,b:n,alpha:r})=>{t===void 0&&(t=0),n===void 0&&(n=0);let i=Math.sqrt(t*t+n*n),a={mode:`jch`,j:e,c:i};return i&&(a.h=sO(Math.atan2(n,t)*180/Math.PI)),r!==void 0&&(a.alpha=r),a},CA=({j:e,c:t,h:n,alpha:r})=>{n===void 0&&(n=0);let i={mode:`jab`,j:e,a:t?t*Math.cos(n/180*Math.PI):0,b:t?t*Math.sin(n/180*Math.PI):0};return r!==void 0&&(i.alpha=r),i},wA={mode:`jch`,parse:[`--jzczhz`],serialize:`--jzczhz`,toMode:{jab:CA,rgb:e=>bA(CA(e))},fromMode:{rgb:e=>SA(yA(e)),jab:SA},channels:[`j`,`c`,`h`,`alpha`],ranges:{j:[0,.221],c:[0,.19],h:[0,360]},interpolate:{h:{use:X,fixup:lO},c:X,j:X,alpha:{use:X,fixup:xD}},difference:{h:bO},average:{h:SO}},TA=29**3/27,EA=216/29**3;let ej=e=>e**3>EA?e**3:(116*e-16)/TA;const tj=({l:e,a:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=(e+16)/116,a=t/500+i,o=i-n/200,s={mode:`xyz50`,x:ej(a)*tk.X,y:ej(i)*tk.Y,z:ej(o)*tk.Z};return r!==void 0&&(s.alpha=r),s},nj=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=iO({r:e*3.1341359569958707-t*1.6173863321612538-.4906619460083532*n,g:e*-.978795502912089+t*1.916254567259524+.03344273116131949*n,b:e*.07195537988411677-t*.2289768264158322+1.405386058324125*n});return r!==void 0&&(i.alpha=r),i},rj=e=>nj(tj(e)),ij=e=>{let{r:t,g:n,b:r,alpha:i}=tO(e),a={mode:`xyz50`,x:.436065742824811*t+.3851514688337912*n+.14307845442264197*r,y:.22249319175623702*t+.7168870538238823*n+.06061979053616537*r,z:.013923904500943465*t+.09708128566574634*n+.7140993584005155*r};return i!==void 0&&(a.alpha=i),a},aj=e=>e>EA?Math.cbrt(e):(TA*e+16)/116,oj=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=aj(e/tk.X),a=aj(t/tk.Y),o=aj(n/tk.Z),s={mode:`lab`,l:116*a-16,a:500*(i-a),b:200*(a-o)};return r!==void 0&&(s.alpha=r),s},sj=e=>{let t=oj(ij(e));return e.r===e.b&&e.b===e.g&&(t.a=t.b=0),t},cj={mode:`lab`,toMode:{xyz50:tj,rgb:rj},fromMode:{xyz50:oj,rgb:sj},channels:[`l`,`a`,`b`,`alpha`],ranges:{l:[0,100],a:[-125,125],b:[-125,125]},parse:[function(e,t){if(!t||t[0]!==`lab`)return;let n={mode:`lab`},[,r,i,a,o]=t;if(r.type!==J.Hue&&i.type!==J.Hue&&a.type!==J.Hue)return r.type!==J.None&&(n.l=Math.min(Math.max(0,r.value),100)),i.type!==J.None&&(n.a=i.type===J.Number?i.value:i.value*125/100),a.type!==J.None&&(n.b=a.type===J.Number?a.value:a.value*125/100),o.type!==J.None&&(n.alpha=Math.min(1,Math.max(0,o.type===J.Number?o.value:o.value/100))),n}],serialize:e=>`lab(${e.l===void 0?`none`:e.l} ${e.a===void 0?`none`:e.a} ${e.b===void 0?`none`:e.b}${e.alpha<1?` / ${e.alpha}`:``})`,interpolate:{l:X,a:X,b:X,alpha:{use:X,fixup:xD}}},lj={...cj,mode:`lab65`,parse:[`--lab-d65`],serialize:`--lab-d65`,toMode:{xyz65:ik,rgb:ak},fromMode:{xyz65:sk,rgb:ck},ranges:{l:[0,100],a:[-125,125],b:[-125,125]}},uj={mode:`lch`,toMode:{lab:TO,rgb:e=>rj(TO(e))},fromMode:{rgb:e=>wO(sj(e)),lab:wO},channels:[`l`,`c`,`h`,`alpha`],ranges:{l:[0,100],c:[0,150],h:[0,360]},parse:[function(e,t){if(!t||t[0]!==`lch`)return;let n={mode:`lch`},[,r,i,a,o]=t;if(r.type!==J.None){if(r.type===J.Hue)return;n.l=Math.min(Math.max(0,r.value),100)}if(i.type!==J.None&&(n.c=Math.max(0,i.type===J.Number?i.value:i.value*150/100)),a.type!==J.None){if(a.type===J.Percentage)return;n.h=a.value}return o.type!==J.None&&(n.alpha=Math.min(1,Math.max(0,o.type===J.Number?o.value:o.value/100))),n}],serialize:e=>`lch(${e.l===void 0?`none`:e.l} ${e.c===void 0?`none`:e.c} ${e.h===void 0?`none`:e.h}${e.alpha<1?` / ${e.alpha}`:``})`,interpolate:{h:{use:X,fixup:lO},c:X,l:X,alpha:{use:X,fixup:xD}},difference:{h:bO},average:{h:SO}},dj={...uj,mode:`lch65`,parse:[`--lch-d65`],serialize:`--lch-d65`,toMode:{lab65:e=>TO(e,`lab65`),rgb:e=>ak(TO(e,`lab65`))},fromMode:{rgb:e=>wO(ck(e),`lch65`),lab65:e=>wO(e,`lch65`)},ranges:{l:[0,100],c:[0,150],h:[0,360]}},fj=({l:e,u:t,v:n,alpha:r})=>{t===void 0&&(t=0),n===void 0&&(n=0);let i=Math.sqrt(t*t+n*n),a={mode:`lchuv`,l:e,c:i};return i&&(a.h=sO(Math.atan2(n,t)*180/Math.PI)),r!==void 0&&(a.alpha=r),a},pj=({l:e,c:t,h:n,alpha:r})=>{n===void 0&&(n=0);let i={mode:`luv`,l:e,u:t?t*Math.cos(n/180*Math.PI):0,v:t?t*Math.sin(n/180*Math.PI):0};return r!==void 0&&(i.alpha=r),i},mj=(e,t,n)=>4*e/(e+15*t+3*n),hj=(e,t,n)=>9*t/(e+15*t+3*n),gj=mj(tk.X,tk.Y,tk.Z),_j=hj(tk.X,tk.Y,tk.Z),vj=e=>e<=EA?TA*e:116*Math.cbrt(e)-16,yj=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=vj(t/tk.Y),a=mj(e,t,n),o=hj(e,t,n);!isFinite(a)||!isFinite(o)?i=a=o=0:(a=13*i*(a-gj),o=13*i*(o-_j));let s={mode:`luv`,l:i,u:a,v:o};return r!==void 0&&(s.alpha=r),s},bj=(e,t,n)=>4*e/(e+15*t+3*n),xj=(e,t,n)=>9*t/(e+15*t+3*n),Sj=bj(tk.X,tk.Y,tk.Z),Cj=xj(tk.X,tk.Y,tk.Z),wj=({l:e,u:t,v:n,alpha:r})=>{if(e===void 0&&(e=0),e===0)return{mode:`xyz50`,x:0,y:0,z:0};t===void 0&&(t=0),n===void 0&&(n=0);let i=t/(13*e)+Sj,a=n/(13*e)+Cj,o=tk.Y*(e<=8?e/TA:((e+16)/116)**3),s={mode:`xyz50`,x:9*i*o/(4*a),y:o,z:o*(12-3*i-20*a)/(4*a)};return r!==void 0&&(s.alpha=r),s},Tj={mode:`lchuv`,toMode:{luv:pj,rgb:e=>nj(wj(pj(e)))},fromMode:{rgb:e=>fj(yj(ij(e))),luv:fj},channels:[`l`,`c`,`h`,`alpha`],parse:[`--lchuv`],serialize:`--lchuv`,ranges:{l:[0,100],c:[0,176.956],h:[0,360]},interpolate:{h:{use:X,fixup:lO},c:X,l:X,alpha:{use:X,fixup:xD}},difference:{h:bO},average:{h:SO}},Ej={...SD,mode:`lrgb`,toMode:{rgb:iO},fromMode:{rgb:tO},parse:[`srgb-linear`],serialize:`srgb-linear`},eM={mode:`luv`,toMode:{xyz50:wj,rgb:e=>nj(wj(e))},fromMode:{xyz50:yj,rgb:e=>yj(ij(e))},channels:[`l`,`u`,`v`,`alpha`],parse:[`--luv`],serialize:`--luv`,ranges:{l:[0,100],u:[-84.936,175.042],v:[-125.882,87.243]},interpolate:{l:X,u:X,v:X,alpha:{use:X,fixup:xD}}},tM=({r:e,g:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=Math.cbrt(.412221469470763*e+.5363325372617348*t+.0514459932675022*n),a=Math.cbrt(.2119034958178252*e+.6806995506452344*t+.1073969535369406*n),o=Math.cbrt(.0883024591900564*e+.2817188391361215*t+.6299787016738222*n),s={mode:`oklab`,l:.210454268309314*i+.7936177747023054*a-.0040720430116193*o,a:1.9779985324311684*i-2.42859224204858*a+.450593709617411*o,b:.0259040424655478*i+.7827717124575296*a-.8086757549230774*o};return r!==void 0&&(s.alpha=r),s},nM=e=>{let t=tM(tO(e));return e.r===e.b&&e.b===e.g&&(t.a=t.b=0),t},rM=({l:e,a:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=(e+.3963377773761749*t+.2158037573099136*n)**3,a=(e-.1055613458156586*t-.0638541728258133*n)**3,o=(e-.0894841775298119*t-1.2914855480194092*n)**3,s={mode:`lrgb`,r:4.076741636075957*i-3.3077115392580616*a+.2309699031821044*o,g:-1.2684379732850317*i+2.6097573492876887*a-.3413193760026573*o,b:-.0041960761386756*i-.7034186179359362*a+1.7076146940746117*o};return r!==void 0&&(s.alpha=r),s},iM=e=>iO(rM(e));function aM(e){let t=.206,n=1.206/1.03;return .5*(n*e-t+Math.sqrt((n*e-t)*(n*e-t)+.12*n*e))}function oM(e){return(e*e+.206*e)/(1.206/1.03*(e+.03))}function sM(e,t){let n,r,i,a,o,s,c,l;-1.88170328*e-.80936493*t>1?(n=1.19086277,r=1.76576728,i=.59662641,a=.75515197,o=.56771245,s=4.0767416621,c=-3.3077115913,l=.2309699292):1.81444104*e-1.19445276*t>1?(n=.73956515,r=-.45954404,i=.08285427,a=.1254107,o=.14503204,s=-1.2684380046,c=2.6097574011,l=-.3413193965):(n=1.35733652,r=-.00915799,i=-1.1513021,a=-.50559606,o=.00692167,s=-.0041960863,c=-.7034186147,l=1.707614701);let u=n+r*e+i*t+a*e*e+o*e*t,d=.3963377774*e+.2158037573*t,f=-.1055613458*e-.0638541728*t,p=-.0894841775*e-1.291485548*t;{let e=1+u*d,t=1+u*f,n=1+u*p,r=e*e*e,i=t*t*t,a=n*n*n,o=3*d*e*e,m=3*f*t*t,h=3*p*n*n,g=6*d*d*e,_=6*f*f*t,v=6*p*p*n,y=s*r+c*i+l*a,b=s*o+c*m+l*h,x=s*g+c*_+l*v;u-=y*b/(b*b-.5*y*x)}return u}function cM(e,t){let n=sM(e,t),r=rM({l:1,a:n*e,b:n*t}),i=Math.cbrt(1/Math.max(r.r,r.g,r.b));return[i,i*n]}function lM(e,t,n,r,i,a=null){a||=cM(e,t);let o;if((n-i)*a[1]-(a[0]-i)*r<=0)o=a[1]*i/(r*a[0]+a[1]*(i-n));else{o=a[1]*(i-1)/(r*(a[0]-1)+a[1]*(i-n));{let a=n-i,s=r,c=.3963377774*e+.2158037573*t,l=-.1055613458*e-.0638541728*t,u=-.0894841775*e-1.291485548*t,d=a+s*c,f=a+s*l,p=a+s*u;{let e=i*(1-o)+o*n,t=o*r,a=e+t*c,s=e+t*l,m=e+t*u,h=a*a*a,g=s*s*s,_=m*m*m,v=3*d*a*a,y=3*f*s*s,b=3*p*m*m,x=6*d*d*a,ee=6*f*f*s,S=6*p*p*m,C=4.0767416621*h-3.3077115913*g+.2309699292*_-1,te=4.0767416621*v-3.3077115913*y+.2309699292*b,ne=4.0767416621*x-3.3077115913*ee+.2309699292*S,re=te/(te*te-.5*C*ne),ie=-C*re,w=-1.2684380046*h+2.6097574011*g-.3413193965*_-1,ae=-1.2684380046*v+2.6097574011*y-.3413193965*b,T=-1.2684380046*x+2.6097574011*ee-.3413193965*S,oe=ae/(ae*ae-.5*w*T),se=-w*oe,ce=-.0041960863*h-.7034186147*g+1.707614701*_-1,E=-.0041960863*v-.7034186147*y+1.707614701*b,le=-.0041960863*x-.7034186147*ee+1.707614701*S,ue=E/(E*E-.5*ce*le),de=-ce*ue;ie=re>=0?ie:1e6,se=oe>=0?se:1e6,de=ue>=0?de:1e6,o+=Math.min(ie,Math.min(se,de))}}}return o}function uM(e,t,n=null){n||=cM(e,t);let r=n[0],i=n[1];return[i/r,i/(1-r)]}function dM(e,t,n){let r=cM(t,n),i=lM(t,n,e,1,e,r),a=uM(t,n,r),o=.11516993+1/(7.4477897+4.1590124*n+t*(-2.19557347+1.75198401*n+t*(-2.13704948-10.02301043*n+t*(-4.24894561+5.38770819*n+4.69891013*t)))),s=.11239642+1/(1.6132032-.68124379*n+t*(.40370612+.90148123*n+t*(-.27087943+.6122399*n+t*(.00299215-.45399568*n-.14661872*t)))),c=i/Math.min(e*a[0],(1-e)*a[1]),l=e*o,u=(1-e)*s,d=.9*c*Math.sqrt(Math.sqrt(1/(1/(l*l*l*l)+1/(u*u*u*u))));return l=e*.4,u=(1-e)*.8,[Math.sqrt(1/(1/(l*l)+1/(u*u))),d,i]}function fM(e){let t=e.l===void 0?0:e.l,n=e.a===void 0?0:e.a,r=e.b===void 0?0:e.b,i={mode:`okhsl`,l:aM(t)};e.alpha!==void 0&&(i.alpha=e.alpha);let a=Math.sqrt(n*n+r*r);if(!a)return i.s=0,i;let[o,s,c]=dM(t,n/a,r/a),l;if(a<s){let e=.8*o,t=1-e/s;l=+a/(e+t*+a)*.8}else{let e=s,t=.2*s*s*1.25*1.25/o,n=1-t/(c-s);l=.8+.2*((a-e)/(t+n*(a-e)))}return l&&(i.s=l,i.h=sO(Math.atan2(r,n)*180/Math.PI)),i}function pM(e){let t=e.h===void 0?0:e.h,n=e.s===void 0?0:e.s,r=e.l===void 0?0:e.l,i={mode:`oklab`,l:oM(r)};if(e.alpha!==void 0&&(i.alpha=e.alpha),!n||r===1)return i.a=i.b=0,i;let a=Math.cos(t/180*Math.PI),o=Math.sin(t/180*Math.PI),[s,c,l]=dM(i.l,a,o),u,d,f,p;n<.8?(u=1.25*n,d=0,f=.8*s,p=1-f/c):(u=5*(n-.8),d=c,f=.2*c*c*1.25*1.25/s,p=1-f/(l-c));let m=d+u*f/(1-p*u);return i.a=m*a,i.b=m*o,i}const mM={...Sk,mode:`okhsl`,channels:[`h`,`s`,`l`,`alpha`],parse:[`--okhsl`],serialize:`--okhsl`,fromMode:{oklab:fM,rgb:e=>fM(nM(e))},toMode:{oklab:pM,rgb:e=>iM(pM(e))}};function hM(e){let t=e.l===void 0?0:e.l,n=e.a===void 0?0:e.a,r=e.b===void 0?0:e.b,i=Math.sqrt(n*n+r*r),a=i?n/i:1,o=i?r/i:1,[s,c]=uM(a,o),l=.5,u=1-l/s,d=c/(i+t*c),f=d*t,p=d*i,m=oM(f),h=p*m/f,g=rM({l:m,a:a*h,b:o*h}),_=Math.cbrt(1/Math.max(g.r,g.g,g.b,0));t/=_,i=i/_*aM(t)/t,t=aM(t);let v={mode:`okhsv`,s:i?(l+c)*p/(c*l+c*u*p):0,v:t?t/f:0};return v.s&&(v.h=sO(Math.atan2(r,n)*180/Math.PI)),e.alpha!==void 0&&(v.alpha=e.alpha),v}function gM(e){let t={mode:`oklab`};e.alpha!==void 0&&(t.alpha=e.alpha);let n=e.h===void 0?0:e.h,r=e.s===void 0?0:e.s,i=e.v===void 0?0:e.v,a=Math.cos(n/180*Math.PI),o=Math.sin(n/180*Math.PI),[s,c]=uM(a,o),l=.5,u=1-l/s,d=1-r*l/(l+c-c*u*r),f=r*c*l/(l+c-c*u*r),p=oM(d),m=f*p/d,h=rM({l:p,a:a*m,b:o*m}),g=Math.cbrt(1/Math.max(h.r,h.g,h.b,0)),_=oM(i*d),v=f*_/d;return t.l=_*g,t.a=v*a*g,t.b=v*o*g,t}const _M={...Tk,mode:`okhsv`,channels:[`h`,`s`,`v`,`alpha`],parse:[`--okhsv`],serialize:`--okhsv`,fromMode:{oklab:hM,rgb:e=>hM(nM(e))},toMode:{oklab:gM,rgb:e=>iM(gM(e))}},vM={...cj,mode:`oklab`,toMode:{lrgb:rM,rgb:iM},fromMode:{lrgb:tM,rgb:nM},ranges:{l:[0,1],a:[-.4,.4],b:[-.4,.4]},parse:[function(e,t){if(!t||t[0]!==`oklab`)return;let n={mode:`oklab`},[,r,i,a,o]=t;if(r.type!==J.Hue&&i.type!==J.Hue&&a.type!==J.Hue)return r.type!==J.None&&(n.l=Math.min(Math.max(0,r.type===J.Number?r.value:r.value/100),1)),i.type!==J.None&&(n.a=i.type===J.Number?i.value:i.value*.4/100),a.type!==J.None&&(n.b=a.type===J.Number?a.value:a.value*.4/100),o.type!==J.None&&(n.alpha=Math.min(1,Math.max(0,o.type===J.Number?o.value:o.value/100))),n}],serialize:e=>`oklab(${e.l===void 0?`none`:e.l} ${e.a===void 0?`none`:e.a} ${e.b===void 0?`none`:e.b}${e.alpha<1?` / ${e.alpha}`:``})`},yM={...uj,mode:`oklch`,toMode:{oklab:e=>TO(e,`oklab`),rgb:e=>iM(TO(e,`oklab`))},fromMode:{rgb:e=>wO(nM(e),`oklch`),oklab:e=>wO(e,`oklch`)},parse:[function(e,t){if(!t||t[0]!==`oklch`)return;let n={mode:`oklch`},[,r,i,a,o]=t;if(r.type!==J.None){if(r.type===J.Hue)return;n.l=Math.min(Math.max(0,r.type===J.Number?r.value:r.value/100),1)}if(i.type!==J.None&&(n.c=Math.max(0,i.type===J.Number?i.value:i.value*.4/100)),a.type!==J.None){if(a.type===J.Percentage)return;n.h=a.value}return o.type!==J.None&&(n.alpha=Math.min(1,Math.max(0,o.type===J.Number?o.value:o.value/100))),n}],serialize:e=>`oklch(${e.l===void 0?`none`:e.l} ${e.c===void 0?`none`:e.c} ${e.h===void 0?`none`:e.h}${e.alpha<1?` / ${e.alpha}`:``})`,ranges:{l:[0,1],c:[0,.4],h:[0,360]}},bM=e=>{let{r:t,g:n,b:r,alpha:i}=tO(e),a={mode:`xyz65`,x:.486570948648216*t+.265667693169093*n+.1982172852343625*r,y:.2289745640697487*t+.6917385218365062*n+.079286914093745*r,z:0*t+.0451133818589026*n+1.043944368900976*r};return i!==void 0&&(a.alpha=i),a},xM=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=iO({r:e*2.4934969119414263-t*.9313836179191242-.402710784450717*n,g:e*-.8294889695615749+t*1.7626640603183465+.0236246858419436*n,b:e*.0358458302437845-t*.0761723892680418+.9568845240076871*n},`p3`);return r!==void 0&&(i.alpha=r),i},SM={...SD,mode:`p3`,parse:[`display-p3`],serialize:`display-p3`,fromMode:{rgb:e=>xM(nO(e)),xyz65:xM},toMode:{rgb:e=>aO(bM(e)),xyz65:bM}},CM=e=>{let t=Math.abs(e);return t>=1/512?Math.sign(e)*t**(1/1.8):16*e},wM=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i={mode:`prophoto`,r:CM(e*1.3457868816471585-t*.2555720873797946-.0511018649755453*n),g:CM(e*-.5446307051249019+t*1.5082477428451466+.0205274474364214*n),b:CM(e*0+t*0+1.2119675456389452*n)};return r!==void 0&&(i.alpha=r),i},TM=(e=0)=>{let t=Math.abs(e);return t>=.03125?Math.sign(e)*t**1.8:e/16},EM=e=>{let t=TM(e.r),n=TM(e.g),r=TM(e.b),i={mode:`xyz50`,x:.7977666449006423*t+.1351812974005331*n+.0313477341283922*r,y:.2880748288194013*t+.7118352342418731*n+899369387256e-16*r,z:0*t+0*n+.8251046025104602*r};return e.alpha!==void 0&&(i.alpha=e.alpha),i},eN={...SD,mode:`prophoto`,parse:[`prophoto-rgb`],serialize:`prophoto-rgb`,fromMode:{xyz50:wM,rgb:e=>wM(ij(e))},toMode:{xyz50:EM,rgb:e=>nj(EM(e))}},tN=e=>{let t=Math.abs(e);return t>.018053968510807?(Math.sign(e)||1)*(1.09929682680944*t**.45-.09929682680944008):4.5*e},nN=({x:e,y:t,z:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i={mode:`rec2020`,r:tN(e*1.7166511879712683-t*.3556707837763925-.2533662813736599*n),g:tN(e*-.6666843518324893+t*1.6164812366349395+.0157685458139111*n),b:tN(e*.0176398574453108-t*.0427706132578085+.9421031212354739*n)};return r!==void 0&&(i.alpha=r),i},rN=1.09929682680944,iN=(e=0)=>{let t=Math.abs(e);return t<.08124285829863151?e/4.5:(Math.sign(e)||1)*((t+rN-1)/rN)**(1/.45)},aN=e=>{let t=iN(e.r),n=iN(e.g),r=iN(e.b),i={mode:`xyz65`,x:.6369580483012911*t+.1446169035862083*n+.1688809751641721*r,y:.262700212011267*t+.6779980715188708*n+.059301716469862*r,z:0*t+.0280726930490874*n+1.0609850577107909*r};return e.alpha!==void 0&&(i.alpha=e.alpha),i},oN={...SD,mode:`rec2020`,fromMode:{xyz65:nN,rgb:e=>nN(nO(e))},toMode:{xyz65:aN,rgb:e=>aO(aN(e))},parse:[`rec2020`],serialize:`rec2020`},sN=.0037930732552754493,cN=Math.cbrt(sN),lN=e=>Math.cbrt(e)-cN,uN=e=>{let{r:t,g:n,b:r,alpha:i}=tO(e),a=lN(.3*t+.622*n+.078*r+sN),o=lN(.23*t+.692*n+.078*r+sN),s=lN(.2434226892454782*t+.2047674442449682*n+.5518098665095535*r+sN),c={mode:`xyb`,x:(a-o)/2,y:(a+o)/2,b:s-(a+o)/2};return i!==void 0&&(c.alpha=i),c},dN=e=>(e+cN)**3,fN={mode:`xyb`,channels:[`x`,`y`,`b`,`alpha`],parse:[`--xyb`],serialize:`--xyb`,toMode:{rgb:({x:e,y:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i=dN(e+t)-sN,a=dN(t-e)-sN,o=dN(n+t)-sN,s=iO({r:11.031566904639861*i-9.866943908131562*a-.16462299650829934*o,g:-3.2541473810744237*i+4.418770377582723*a-.16462299650829934*o,b:-3.6588512867136815*i+2.7129230459360922*a+1.9459282407775895*o});return r!==void 0&&(s.alpha=r),s}},fromMode:{rgb:uN},ranges:{x:[-.0154,.0281],y:[0,.8453],b:[-.2778,.388]},interpolate:{x:X,y:X,b:X,alpha:{use:X,fixup:xD}}},pN={mode:`xyz50`,parse:[`xyz-d50`],serialize:`xyz-d50`,toMode:{rgb:nj,lab:oj},fromMode:{rgb:ij,lab:tj},channels:[`x`,`y`,`z`,`alpha`],ranges:{x:[0,.964],y:[0,.999],z:[0,.825]},interpolate:{x:X,y:X,z:X,alpha:{use:X,fixup:xD}}},mN={mode:`xyz65`,toMode:{rgb:aO,xyz50:e=>{let{x:t,y:n,z:r,alpha:i}=e;t===void 0&&(t=0),n===void 0&&(n=0),r===void 0&&(r=0);let a={mode:`xyz50`,x:1.0479298208405488*t+.0229467933410191*n-.0501922295431356*r,y:.0296278156881593*t+.990434484573249*n-.0170738250293851*r,z:-.0092430581525912*t+.0150551448965779*n+.7518742899580008*r};return i!==void 0&&(a.alpha=i),a}},fromMode:{rgb:nO,xyz50:e=>{let{x:t,y:n,z:r,alpha:i}=e;t===void 0&&(t=0),n===void 0&&(n=0),r===void 0&&(r=0);let a={mode:`xyz65`,x:.9554734527042182*t-.0230985368742614*n+.0632593086610217*r,y:-.0283697069632081*t+1.0099954580058226*n+.021041398966943*r,z:.0123140016883199*t-.0205076964334779*n+1.3303659366080753*r};return i!==void 0&&(a.alpha=i),a}},ranges:{x:[0,.95],y:[0,1],z:[0,1.088]},channels:[`x`,`y`,`z`,`alpha`],parse:[`xyz`,`xyz-d65`],serialize:`xyz-d65`,interpolate:{x:X,y:X,z:X,alpha:{use:X,fixup:xD}}},hN={mode:`yiq`,toMode:{rgb:({y:e,i:t,q:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i={mode:`rgb`,r:e+.95608445*t+.6208885*n,g:e-.27137664*t-.6486059*n,b:e-1.10561724*t+1.70250126*n};return r!==void 0&&(i.alpha=r),i}},fromMode:{rgb:({r:e,g:t,b:n,alpha:r})=>{e===void 0&&(e=0),t===void 0&&(t=0),n===void 0&&(n=0);let i={mode:`yiq`,y:.29889531*e+.58662247*t+.11448223*n,i:.59597799*e-.2741761*t-.32180189*n,q:.21147017*e-.52261711*t+.31114694*n};return r!==void 0&&(i.alpha=r),i}},channels:[`y`,`i`,`q`,`alpha`],parse:[`--yiq`],serialize:`--yiq`,ranges:{i:[-.595,.595],q:[-.522,.522]},interpolate:{y:X,i:X,q:X,alpha:{use:X,fixup:xD}}},gN=e=>{let t={mode:e.mode,r:Math.max(0,Math.min(e.r===void 0?0:e.r,1)),g:Math.max(0,Math.min(e.g===void 0?0:e.g,1)),b:Math.max(0,Math.min(e.b===void 0?0:e.b,1))};return e.alpha!==void 0&&(t.alpha=e.alpha),t},_N=e=>e!==void 0&&(e.r===void 0||e.r>=0&&e.r<=1)&&(e.g===void 0||e.g>=0&&e.g<=1)&&(e.b===void 0||e.b>=0&&e.b<=1);function vN(e=`rgb`){let{gamut:t}=nD(e);if(!t)return e=>!0;let n=CE(typeof t==`string`?t:e);return e=>_N(n(e))}function yN(e=`rgb`){let{gamut:t}=nD(e);if(!t)return e=>SE(e);let n=typeof t==`string`?t:e,r=CE(n),i=vN(n);return e=>{let t=SE(e);if(!t)return;let n=r(t);if(i(n))return t;let a=gN(n);return t.mode===a.mode?a:CE(t.mode)(a)}}function bN(e=`rgb`,t=`oklch`,n=xO(`oklch`),r=.02){let i=CE(e),a=nD(e);if(!a.gamut)return e=>i(e);let o=vN(e),s=yN(e),c=CE(t),{ranges:l}=nD(t);if(!l.l||!l.c)throw Error(`LCH-like space expected`);return t=>{if((t=SE(t))===void 0)return;let u={...c(t)};if(u.l===void 0&&(u.l=0),u.c===void 0&&(u.c=0),u.l>=l.l[1]){let n={...a.white,mode:e};return t.alpha!==void 0&&(n.alpha=t.alpha),n}if(u.l<=l.l[0]){let n={...a.black,mode:e};return t.alpha!==void 0&&(n.alpha=t.alpha),n}if(o(u))return i(u);let d=0,f=u.c,p=(l.c[1]-l.c[0])/4e3,m=s(u);for(;f-d>p;)u.c=(d+f)*.5,m=s(u),o(u)||n&&r>0&&n(u,m)<=r?d=u.c:f=u.c;return i(o(u)?u:m)}}q(oO),q(CO),q(_k),q(vk),q(yk),q(Sk),q(Tk),q(Ek),q(dA),q(xA),q(wA),q(cj),q(lj),q(uj),q(dj),q(Tj),q(Ej),q(eM),q(mM),q(_M),q(vM),q(yM),q(SM),q(eN),q(oN),q(SD),q(fN),q(pN),q(mN),q(hN);function xN(e){return e?{r:e.r??0,g:e.g??0,b:e.b??0,a:e.a??1}:{...vo}}const SN=CE(`lrgb`),CN=CE(`rgb`),wN=CE(`p3`),TN=bN(`rgb`,`oklch`),EN=bN(`p3`,`oklch`);function eP(e,t){let{r:n,g:r,b:i}=t===`display-p3`?wN(e):CN(e);return{r:n,g:r,b:i,a:e.alpha??1}}function tP(e,t){let n=xN(eP(e,t)),r=![n.r,n.g,n.b].every(e=>e>=-1e-6&&e<=1.000001),i=r?xN(eP(t===`display-p3`?EN(e):TN(e),t)):n,a=e=>Math.min(1,Math.max(0,e));return{color:{r:a(i.r),g:a(i.g),b:a(i.b),a:e.alpha??1},clipped:r}}{let e=[{r:1,g:0,b:0},{r:0,g:1,b:0},{r:0,g:0,b:1}].map(e=>SN({mode:`p3`,...e}));[`r`,`g`,`b`].flatMap(t=>e.map(e=>e[t]))}const nP=/* @__PURE__ */ new Set([`rgb`,`hsl`,`hwb`]);function rP(e,t=`srgb`){let n=_D(e);if(!n||Object.values(n).some(e=>typeof e==`number`&&!Number.isFinite(e)))return null;let r=n.alpha??1;return nP.has(n.mode)?xN({...CN(n),a:r}):function(e,t){return tP(e,t).color}(n,t)}function iP(e,t=`srgb`){return rP(e,t)??{...vo}}const aP=/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu()),oP=/* @__PURE__ */ ad(),sP=/* @__PURE__ */ H(),cP=/* @__PURE__ */ z({r:aP,g:aP,b:aP,a:aP});function lP(e,t){let n=t.get(e);if(n)return n;let r=e>0?/* @__PURE__ */ U(/* @__PURE__ */ z({operator:/* @__PURE__ */ V(df),operands:/* @__PURE__ */ U(/* @__PURE__ */ I(lP(e-1,t)),/* @__PURE__ */ xu(1),/* @__PURE__ */ yu(3))}),/* @__PURE__ */ mu(e=>e.operands.length===cy(e.operator),`Wrong number of operands`)):void 0,i=/* @__PURE__ */ sd(e=>typeof e==`number`?aP:typeof e==`boolean`?oP:typeof e==`string`?sP:typeof e==`object`&&e&&`operator`in e&&r?r:typeof e==`object`&&e&&`aliasId`in e?gf:cP);return t.set(e,i),i}const uP=/* @__PURE__ */ U(/* @__PURE__ */ z({expression:/* @__PURE__ */ cd(`FORMULA`),type:/* @__PURE__ */ V([`FLOAT`,`BOOLEAN`,`STRING`,`COLOR`]),value:lP(64,/* @__PURE__ */ new Map)}),/* @__PURE__ */ mu(function(e){try{let t=my(e.value);return t===void 0||t===e.type}catch{return!1}},`Formula operands do not fit their operators`));function dP(e){return[...e.variables.values()].filter(t=>!t.deleted&&!e.variableCollections.get(t.collectionId)?.deleted)}function fP(e){return[...e.variableCollections.values()].filter(e=>!e.deleted)}function pP(e,t){return[...e.variables.values()].filter(e=>e.collectionId===t&&e.deleted)}function mP(e,t){return[...e.variableCollections.get(t)?.variableIds??[],...pP(e,t).map(e=>e.id)]}function hP(e,t){e.willChangeVariable(t.id),e.variables.set(t.id,t);let n=e.variableCollections.get(t.collectionId);n&&n.variableIds.includes(t.id)!==!t.deleted&&(e.willChangeCollection(n.id),n.variableIds=t.deleted?n.variableIds.filter(e=>e!==t.id):[...n.variableIds,t.id])}function gP(e,t){let n=e.variables.get(t);if(!n)return;e.willChangeVariable(t),e.variables.delete(t);let r=e.variableCollections.get(n.collectionId);r&&(e.willChangeCollection(r.id),r.variableIds=r.variableIds.filter(e=>e!==t));for(let n of e.nodes.values())Object.values(n.boundVariables).includes(t)&&(e.willChangeNode(n),n.boundVariables=ui(n.boundVariables,e=>e===t),n.variableBindingScales=ui(n.variableBindingScales,(e,t)=>!(t in n.boundVariables)),e.emitter.emit(`node:updated`,n.id,{boundVariables:{...n.boundVariables},variableBindingScales:{...n.variableBindingScales}}),dF(e,n.id))}function _P(e,t){let n=e.variables.get(t);n&&!n.deleted&&hP(e,{...n,deleted:!0})}function vP(e,t){let n=e.variableCollections.get(t);if(n&&!n.deleted){for(let t of n.variableIds)_P(e,t);yP(e,{...n,deleted:!0})}}function yP(e,t){e.willChangeCollection(t.id),e.variableCollections.set(t.id,t)}function bP(e,t){return t===void 0?e===`COLOR`?{...vo}:e===`FLOAT`||e===`TIMING`?0:e===`BOOLEAN`?!1:e===`EASING`?{easing:`IN_CUBIC`}:``:t}function xP(e,t,n,r,i,a){let o=e.variableCollections.get(i);if(!o)throw Error(`Collection "${i}" not found`);let s=t(),c=bP(r,a),l={};for(let e of o.modes)l[e.modeId]=structuredClone(c);let u={id:s,name:n,type:r,collectionId:i,valuesByMode:l,description:``,hiddenFromPublishing:!1};return hP(e,u),u}function SP(e,t,n){let r=t(),i=t(),a={id:r,name:n,modes:[{modeId:i,name:`Mode 1`}],defaultModeId:i,variableIds:[]};return yP(e,a),a}function CP(e,t){let n=e.variableCollections.get(t);if(n){for(let t of Array.from(n.variableIds))gP(e,t);for(let n of pP(e,t))gP(e,n.id)}e.willChangeCollection(t),e.variableCollections.delete(t)}function wP(e,t,n,r,i){let a=e.variableCollections.get(t);if(!a)return;e.willChangeCollection(t),a.modes.push({modeId:n,name:r});let o=i??a.defaultModeId;for(let r of mP(e,t)){let t=e.variables.get(r);t&&(e.willChangeVariable(r),t.valuesByMode[n]=structuredClone(t.valuesByMode[o]??Object.values(t.valuesByMode)[0]))}}function TP(e,t,n,r,i){if(!e.variableCollections.has(n))return;let a=t();return wP(e,n,a,r,i),a}function EP(e,t,n){let r=e.variableCollections.get(t);if(!(!r||r.modes.length<=1)){e.willChangeCollection(t),r.modes=r.modes.filter(e=>e.modeId!==n),r.defaultModeId===n&&(r.defaultModeId=r.modes[0].modeId);for(let r of mP(e,t)){let t=e.variables.get(r);t&&(e.willChangeVariable(r),t.valuesByMode=li(t.valuesByMode,[n]))}}}function eF(e,t,n,r){let i=e.variableCollections.get(t);if(!i)return;let a=i.modes.find(e=>e.modeId===n);a&&(e.willChangeCollection(t),a.name=r)}function tF(e,t,n){let r=e.variableCollections.get(t);r&&r.modes.some(e=>e.modeId===n)&&(e.willChangeCollection(t),r.defaultModeId=n,r.modes=nF(function(e){let[t,n]=sh(e.modes,t=>t.modeId===e.defaultModeId);return[...t,...n]}(r)))}function nF(e){if(e.every(e=>!e.sortPosition))return e;let t=rE(e.map(e=>e.sortPosition));return e.map((e,n)=>({...e,sortPosition:t[n]}))}function rF(e,t){let n=e.variableCollections.get(t);return n?n.variableIds.map(t=>e.variables.get(t)).filter(e=>e!==void 0):[]}function iF(e,t){return dP(e).filter(e=>e.type===t)}function aF(e,t,n,r){let i=e.at(t.index);if(!i)throw Error(`Index ${t.index} out of range for effects (length ${e.length})`);if(!sa(i.type).includes(t.property))throw Error(`A ${i.type} effect has no bindable ${t.property} ("${r}")`);if(n!==(t.property===`color`?`COLOR`:`FLOAT`))throw Error(`Cannot bind ${n} variable to effect field "${r}"`)}function oF(e,t,n,r,i){if(r.type!==`COLOR`)throw Error(`Cannot bind ${r.type} variable to color field "${i}"`);let a=t[n.list].length;if(n.index>=a)throw Error(`Index ${n.index} out of range for ${n.list} (length ${a})`);n.list in t.boundVariables&&(e.willChangeNode(t),t.boundVariables=li(t.boundVariables,[n.list]))}const sF=new Set(lf);function cF(e,t,n){if(xi(t)){if(n.type!==`FLOAT`)throw Error(`Cannot bind ${n.type} variable to scalar field "${t}"`);return!0}if(Si.has(t)){if(!(t===`text`?Ci:[`STRING`]).includes(n.type))throw Error(`Cannot bind ${n.type} variable to string field "${t}"`);return!0}if(wi.has(t)){if(!Ti.some(e=>e===n.type))throw Error(`Cannot bind ${n.type} variable to boolean field "${t}"`);return!0}if(e.sharedStyleType!==`TEXT`||!function(e){return sF.has(e)}(t))return!1;let r=t===`fontStyle`?`STRING`:`FLOAT`;if(n.type!==r)throw Error(`Cannot bind ${n.type} variable to text style field "${t}"`);return!0}function lF(e,t,n,r){let i=e.nodes.get(t);if(!i)return;let a=e.variables.get(r);if(!a)throw Error(`Variable "${r}" not found`);let o=ea(n);o&&oF(e,i,o,a,n);let s=aa(n);if(s&&aF(i.effects,s,a.type,n),!(cF(i,n,a)||o!==null||s!==null))throw Error(`Unknown binding field "${n}"`);e.willChangeNode(i),i.boundVariables={...i.boundVariables,[n]:r},v8(e,i,n),dF(e,t,n),e.emitter.emit(`node:updated`,t,{boundVariables:{...i.boundVariables},variableBindingScales:{...i.variableBindingScales}}),o&&o4(e,i,n)}function uF(e,t,n){let r=e.nodes.get(t);r&&n in r.boundVariables&&(e.willChangeNode(r),r.boundVariables=li(r.boundVariables,[n]),r.variableBindingScales=li(r.variableBindingScales,[n]),dF(e,t,n),e.emitter.emit(`node:updated`,t,{boundVariables:{...r.boundVariables},variableBindingScales:{...r.variableBindingScales}}))}function dF(e,t,n){let r=e.nodes.get(t);if(!r)return;let i=_8(e,r);if(i.type!==`INSTANCE`)return;let a=rv(e,t),o=ch(th([a,i])).filter(e=>e.id!==t);for(let t of o)e.willChangeNode(t);if(a&&N(a.instanceOverrides,a.id,t,`boundVariables`),N(i.instanceOverrides,i.id,t,`boundVariables`),n)for(let e of ch(th([a,i])))N(e.instanceOverrides,e.id,t,wo(n),r.boundVariables[n]??null);for(let t of o)e.updateNode(t.id,{instanceOverrides:t.instanceOverrides})}function fF(e,t){var n;(n=e.childIds)===hs||n===gs?e.childIds=[t]:e.childIds.push(t)}var pF=class{idGenerator;nodes=/* @__PURE__ */ new Map;images=/* @__PURE__ */ new Map;variables=/* @__PURE__ */ new Map;variableCollections=/* @__PURE__ */ new Map;rootId;figKiwiVersion=null;figSchemaDeflated=null;documentColorSpace=`srgb`;documentKind=`design`;enabledLibraries=/* @__PURE__ */ new Map;emitter=new Er;absPosCache=/* @__PURE__ */ new Map;scopeDepths={preview:0,sourceMetadata:0,importedState:0,layout:0,derivedLayout:0,componentDerived:0,peerChanges:0};previewObservers=[];changeObservers=/* @__PURE__ */ new Set;outsideWaits=/* @__PURE__ */ new Map;outsideWrites=0;importedIdGenerator;layoutWrites=null;positionPreviewVersion=0;instanceIndex=/* @__PURE__ */ new Map;connectorIds=/* @__PURE__ */ new Set;sharedStyleIndex=new hT(()=>this.nodes);constructor(e=g1){this.idGenerator=e;let t=xs(this.idGenerator,`FRAME`,{name:`Document`,width:0,height:0});this.rootId=t.id,this.nodes.set(t.id,t),this.addPage(`Page 1`)}addPage(e){return this.createNode(`CANVAS`,this.rootId,{name:e,width:0,height:0})}getPages(e=!1){return this.getChildren(this.rootId).filter(t=>t.type===`CANVAS`&&(e||!t.internalOnly))}getAllNodes(){return this.nodes.values()}getNode(e){return this.nodes.get(e)}onNodeEvents(e){return il(this.emitter,e)}observeNodeChanges(e){return this.changeObservers.add(e),()=>this.changeObservers.delete(e)}async waitOutsideEdit(e){let t=this.pauseOpenEdits();try{return await e}finally{t()}}runOutsideEdits(e){let t=this.pauseOpenEdits();this.outsideWrites++;try{return e()}finally{this.outsideWrites--,t()}}get isWritingOutsideEdits(){return this.outsideWrites>0}applyPeerChangesDuring(e){return this.withScope(`peerChanges`,()=>this.runOutsideEdits(e))}get isApplyingPeerChanges(){return this.scopeDepths.peerChanges>0}pauseOpenEdits(){let e=[...this.changeObservers];for(let t of e){let e=this.outsideWaits.get(t)??0;e===0&&t.pause?.(),this.outsideWaits.set(t,e+1)}return()=>{for(let t of e){let e=(this.outsideWaits.get(t)??1)-1;e>0?this.outsideWaits.set(t,e):(this.outsideWaits.delete(t),this.changeObservers.has(t)&&t.resume?.())}}}willChangeNode(e){if(e)for(let t of this.changeObservers)t.before(e)}willChangeVariable(e){for(let t of this.changeObservers)t.beforeRecord?.(`variable`,e)}willChangeCollection(e){for(let t of this.changeObservers)t.beforeRecord?.(`collection`,e)}countDescendants(e){let t=this.nodes.get(e);if(!t)return 0;let n=0,r=[...t.childIds];for(;r.length>0;){let e=r.pop();if(e===void 0)break;n++;let t=this.nodes.get(e);if(t)for(let e of t.childIds)r.push(e)}return n}addVariable(e){hP(this,e)}removeVariable(e){gP(this,e)}deleteVariable(e){_P(this,e)}addCollection(e){yP(this,e)}createVariable(e,t,n,r){return xP(this,()=>this.generateEntityId(),e,t,n,r)}createCollection(e){let t=/* @__PURE__ */ new Set;return SP(this,()=>this.generateEntityId(t),e)}createMode(e,t,n){return TP(this,()=>this.generateEntityId(),e,t,n)}removeCollection(e){CP(this,e)}deleteCollection(e){vP(this,e)}getNodeVariableModeId(e,t){return xy(this,e,t)}addMode(e,t,n,r){wP(this,e,t,n,r)}removeMode(e,t){EP(this,e,t)}renameMode(e,t,n){eF(this,e,t,n)}setDefaultMode(e,t){tF(this,e,t)}resolveVariable(e,t,n){return Ty(this,e,t,n)}resolveColorVariable(e){return s2(this,e)}resolveNumberVariable(e){return c2(this,e)}resolveColorVariableForNode(e,t){return l2(this,e,t)}resolveNumberVariableForNode(e,t){return u2(this,e,t)}resolveVariableForNode(e,t){return d2(this,e,t)}resolveStringVariableForNode(e,t){return f2(this,e,t)}getVariablesForCollection(e){return rF(this,e)}getVariablesByType(e){return iF(this,e)}getLiveVariables(){return dP(this)}getLiveCollections(){return fP(this)}bindVariable(e,t,n){lF(this,e,t,n)}unbindVariable(e,t){uF(this,e,t)}getChildren(e){let t=this.nodes.get(e);return t?t.childIds.map(e=>this.nodes.get(e)).filter(e=>e!==void 0):[]}isContainer(e){let t=this.nodes.get(e);return t?Ts.has(t.type):!1}isDescendant(e,t){return this.closest(e,e=>e.id===t)!==void 0}closest(e,t){let n=this.nodes.get(e);for(let e=0;n&&e<this.nodes.size;e++){if(t(n))return n;n=n.parentId?this.nodes.get(n.parentId):void 0}}pageOf(e){return this.closest(e,e=>e.type===`CANVAS`)?.id??null}clearAbsPosCache(){this.absPosCache.clear()}getAbsolutePosition(e){let t=this.absPosCache.get(e);if(t)return t;let n=this.getNode(e);if(!n)return{x:0,y:0};let r=rc(n,this);return this.absPosCache.set(e,r),r}getAbsoluteBounds(e){let t=this.getAbsolutePosition(e),n=this.nodes.get(e);return{x:t.x,y:t.y,width:n?.width??0,height:n?.height??0}}generateEntityId(e){let t=1/0;for(let n=0;n<t;n++){let n=(this.importedIdGenerator??this.idGenerator)();if(this.isEntityIdTaken(n)||e?.has(n))t===1/0&&(t=this.entityIdCount()+(e?.size??0)+1);else return e?.add(n),n}throw Error(`The ID generator only returned IDs that are in use`)}entityIdCount(){let e=this.nodes.size+this.variables.size+this.variableCollections.size;for(let t of this.variableCollections.values())e+=t.modes.length;return e}isEntityIdTaken(e){if(this.nodes.has(e)||this.variables.has(e)||this.variableCollections.has(e))return!0;for(let t of this.variableCollections.values())for(let n of t.modes)if(n.modeId===e)return!0;return!1}indexInstance(e,t){let n=this.instanceIndex.get(e);n||(n=/* @__PURE__ */ new Set,this.instanceIndex.set(e,n)),n.add(t)}unindexInstance(e,t){this.instanceIndex.get(e)?.delete(t)}registerNode(e,t){e.parentId=t,this.nodes.set(e.id,e),e.type===`CONNECTOR`&&this.connectorIds.add(e.id),this.sharedStyleIndex.added(e);for(let t of this.changeObservers)t.created(e);return e.type===`INSTANCE`&&e.componentId&&this.indexInstance(e.componentId,e.id),this.emitter.emit(`node:created`,e),e}withBufferedEvents(e){return this.emitter.batch(e)}createNode(e,t,n={}){let r=xs(()=>this.generateEntityId(),e,n);Object.assign(r,_v(r,n),this.textName(yT(r,n),t));let i=this.nodes.get(t);return this.willChangeNode(i),i&&fF(i,r.id),this.registerNode(r,t)}createNodeWithId(e,t,n,r={}){let i=xs(()=>e,t,r);i.id=e;let a=n?this.nodes.get(n):void 0;return a&&!a.childIds.includes(e)&&(this.willChangeNode(a),fF(a,e)),this.registerNode(i,n)}withScope(e,t){this.scopeDepths[e]++;try{return t()}finally{this.scopeDepths[e]--}}runPreviewUpdates(e,t){t&&this.previewObservers.push(t);try{this.withScope(`preview`,e)}finally{t&&this.previewObservers.pop()}}preserveSourceMetadataDuring(e){return this.withScope(`sourceMetadata`,e)}get isPreservingSourceMetadata(){return this.scopeDepths.sourceMetadata>0}applyImportedStateDuring(e,t){let n=this.importedIdGenerator;this.importedIdGenerator=t??n;try{return this.withScope(`importedState`,()=>this.preserveSourceMetadataDuring(e))}finally{this.importedIdGenerator=n}}get isApplyingImportedState(){return this.scopeDepths.importedState>0}applyDerivedLayoutDuring(e){this.withScope(`derivedLayout`,e)}applyComponentDerivedDuring(e){this.withScope(`componentDerived`,()=>this.preserveSourceMetadataDuring(e))}get isApplyingComponentDerived(){return this.scopeDepths.componentDerived>0}get isApplyingDerivedLayout(){return this.scopeDepths.derivedLayout>0}withLayoutMutations(e){let t=this.scopeDepths.layout===0;this.scopeDepths.layout++,t&&(this.layoutWrites=new oT);try{e()}finally{try{t&&this.publishLayoutUpdates()}finally{this.scopeDepths.layout--}}}publishLayoutUpdates(){let e=this.layoutWrites;if(this.layoutWrites=null,e)for(let[t,n,r]of e.updates(e=>this.nodes.get(e)))gT(t,r),this.emitter.emit(`node:updated`,t.id,n)}get isApplyingLayout(){return this.scopeDepths.layout>0}updateNodePositionPreview(e,t,n){this.updateNodePreview(e,{x:t,y:n})}updateNodePreview(e,t){let n=this.nodes.get(e);n&&(t=this.impliedChanges(n,t));let r=dT(this,e,t,(e,t)=>{for(let t of this.changeObservers)t.previewed?.(e);for(let n of this.previewObservers)n(e,t)});r&&this.emitter.emit(`node:previewUpdated`,e,r)}updateNode(e,t){if(this.scopeDepths.preview>0){this.updateNodePreview(e,t);return}let n=this.nodes.get(e);n&&this.applyNodeChanges(n,this.impliedChanges(n,ui(t,vi)))}getSharedStyleNode(e,t){return this.sharedStyleIndex.styleNode(e,t)}styleIndexWillChange(e,t){return!this.isApplyingLayout&&this.sharedStyleIndex.willChange(e,t)}impliedChanges(e,t){let n=this.isApplyingLayout?t:_m(e,t),r={..._v(e,n),...this.textName(vT(e,n),e.parentId)};return pi(r)?n:{...n,...r}}textName(e,t){return this.isApplyingImportedState||pi(e)||t&&this.closest(t,e=>e.type===`INSTANCE`||gm(e))?{}:e}restoreNodeProperties(e,t,n){let r=this.nodes.get(e);r&&this.applyNodeChanges(r,t,n)}applyNodeChanges(e,t,n=[]){let{id:r}=e;if(this.willChangeNode(e),n.length){t={...t};for(let e of n)Reflect.set(t,e,void 0)}Object.keys(t).some(e=>ll.has(e))&&this.absPosCache.clear(),e.type===`INSTANCE`&&`componentId`in t&&t.componentId!==e.componentId&&(e.componentId&&this.unindexInstance(e.componentId,r),t.componentId&&this.indexInstance(t.componentId,r)),this.markEdited(e,Object.keys(t)),e.type===`TEXT`&&(t={...ui(lT(e,t),(t,n)=>Object.is(e[n],t)),...t}),t.vectorNetwork&&(t={...t,vectorNetwork:mS(t.vectorNetwork)}),this.layoutWrites?.record(e,t,this.scopeDepths.sourceMetadata===0&&!this.isApplyingDerivedLayout);let i=this.styleIndexWillChange(e,t);Object.assign(e,t),this.followListBindings(e,t);for(let t of n)Reflect.deleteProperty(e,t);this.sharedStyleIndex.didChange(e,i),this.publishNodeUpdate(r,t)}followListBindings(e,t){t.fills&&ca(e,`fills`,t),t.strokes&&ca(e,`strokes`,t),t.effects&&ca(e,`effects`,t),(t.fills||t.strokes)&&!this.isApplyingImportedState&&c4(this,e,t)}markEdited(e,t){this.scopeDepths.sourceMetadata===0&&!this.isApplyingLayout&&gT(e,t)}publishNodeUpdate(e,t){this.layoutWrites||this.emitter.emit(`node:updated`,e,t)}reparentNode(e,t){let n=this.nodes.get(e);if(!n||e===this.rootId||this.isDescendant(t,e))return;let r=n.parentId?this.nodes.get(n.parentId):void 0,i=this.nodes.get(t);if(!i||n.parentId===t)return;let a=n.parentId;this.willChangeNode(n),this.willChangeNode(r),this.willChangeNode(i),this.absPosCache.clear();let o=tc(r,this),s=tc(i,this);r&&(r.childIds=r.childIds.filter(t=>t!==e)),n.parentId=t,fF(i,e);let c=di(n,al);if(oc(o)&&oc(s))n.x+=o[2]-s[2],n.y+=o[5]-s[5];else{let e=ac(n,M.multiply(o,ic(n)),s);e&&Object.assign(n,e)}this.markEdited(n,al.filter(e=>n[e]!==c[e])),this.emitter.emit(`node:reparented`,e,a,t),l4(this,e,a)}insertChildAt(e,t,n){let r=this.nodes.get(e),i=this.nodes.get(t);if(!r||!i||this.isDescendant(t,e))return;let a=r.parentId,o=a?this.nodes.get(a):void 0;this.willChangeNode(r),this.willChangeNode(o),this.willChangeNode(i),o&&(o.childIds=o.childIds.filter(t=>t!==e)),i.childIds=i.childIds.filter(t=>t!==e);let s=Math.min(n,i.childIds.length);i.childIds.splice(s,0,e),r.parentId=t,this.absPosCache.clear(),this.emitter.emit(`node:reordered`,e,t,s,a),a!==t&&l4(this,e,a)}deleteNode(e){let t=this.nodes.get(e);if(t&&e!==this.rootId){if(this.willChangeNode(t),t.parentId){let n=this.nodes.get(t.parentId);this.willChangeNode(n),n&&(n.childIds=n.childIds.filter(t=>t!==e))}for(let e of Array.from(t.childIds))this.deleteNode(e);t.type===`INSTANCE`&&t.componentId&&this.unindexInstance(t.componentId,e),this.connectorIds.delete(e),this.sharedStyleIndex.removed(t),this.nodes.delete(e),this.emitter.emit(`node:deleted`,e,t.parentId)}}hitTest(e,t,n){return e1(this,e,t,n)}hitTestDeep(e,t,n,r=0,i){return t1(this,e,t,n,r,i)}hitTestSelectable(e,t,n,r,i){return a1(this,e,t,n,r,i)}hitTestOpenContainer(e,t,n){return s1(this,e,t,n)}isOpenContainer(e,t=!0){return o1(this,e,t)}isPointInNode(e,t,n){return c1(this,e,t,n)}hitTestDropTarget(e,t,n,r,i){return p1(this,e,t,n,r,i)}cloneTree(e,t,n={}){let r=/* @__PURE__ */ new Map,i=this.cloneSubtree(e,t,n,r);return ST(this,r),i&&l4(this,i.id,this.nodes.get(e)?.parentId),i}cloneSubtree(e,t,n,r){let i=this.nodes.get(e);if(!i)return null;let a=rl(i,null);a.source&&={...a.source,id:null,orderKey:null},a.status=null;let o=this.createNode(i.type,t,{...a,...n});C2(i,o),i.status&&gT(o,[`status`]),r.set(i.id,o.id);for(let e of i.childIds)this.cloneSubtree(e,o.id,{},r);return o}createInstance(e,t,n={}){return cw(this,e,t,n)}populateInstanceChildren(e,t,n=`deep`){fw(this,e,t,n)}swapInstanceComponent(e,t,n){vw(this,e,t,n)}syncInstances(e){Sw(this,e)}syncInstancesTogether(e){Cw(this,e)}syncInstance(e){ww(this,e)}detachInstance(e){Ew(this,e)}getMainComponent(e){return rT(this,e)}getInstances(e){return iT(this,e)}flattenTree(e,t=0){let n=e??this.rootId,r=this.nodes.get(n);if(!r)return[];let i=[],a=[{node:r,depth:t,index:0}],o=/* @__PURE__ */ new Set([r]);for(;a.length>0;){let e=a.at(-1);if(!e)break;if(e.index>=e.node.childIds.length){a.pop();continue}let t=this.nodes.get(e.node.childIds[e.index++]);if(!t)continue;let n=t.childIds.length>0;n&&o.has(t)||(i.push({node:t,depth:e.depth}),n&&(o.add(t),a.push({node:t,depth:e.depth+1,index:0})))}return i}};function mF(e){return{rootId:e.rootId,nodes:[...e.nodes],images:[...e.images],variables:[...e.variables],variableCollections:[...e.variableCollections],instanceIndex:[...e.instanceIndex].map(([e,t])=>[e,[...t]]),figKiwiVersion:e.figKiwiVersion,figSchemaDeflated:e.figSchemaDeflated,documentColorSpace:e.documentColorSpace,documentKind:e.documentKind,enabledLibraries:[...e.enabledLibraries]}}function hF(e,t){e.preserveSourceMetadataDuring(()=>{for(let n of t.nodes){let t=e.getNode(n.id);if(!t){e.createNodeWithId(n.id,n.type,n.parentId,n);continue}let r=Object.keys(t).filter(e=>!(e in n));e.restoreNodeProperties(n.id,n,r)}for(let n of t.removed){let t=e.getNode(n);if(!t)continue;let r=t.childIds.filter(t=>e.getNode(t)?.parentId===n);r.length!==t.childIds.length&&e.restoreNodeProperties(n,{childIds:r},[])}for(let n of t.removed)e.deleteNode(n);for(let[n,r]of t.variables)e.willChangeVariable(n),r?e.variables.set(n,r):e.variables.delete(n);for(let[n,r]of t.collections)e.willChangeCollection(n),r?e.variableCollections.set(n,r):e.variableCollections.delete(n);t.settings&&(e.documentColorSpace=t.settings.colorSpace,e.documentKind=t.settings.kind,e.enabledLibraries=new Map(t.settings.libraries))})}const gF={sessionID:0xffffffff,localID:0xffffffff};function _F(e){return e.sessionID===gF.sessionID&&e.localID===gF.localID}function Z(e){return`${e.sessionID}:${e.localID}`}function vF(e){let t=e.match(/^(?:VariableID:|VariableCollectionId:)?(\d+):(\d+)$/);if(t)return{sessionID:Number.parseInt(t[1],10),localID:Number.parseInt(t[2],10)};let[n,r]=e.split(`:`);return{sessionID:Number.parseInt(n,10),localID:Number.parseInt(r,10)}}Object.freeze({r:1,g:0,b:0,a:.1});function yF(e){return e.type!==void 0||e.alignment!==void 0}const bF=new Set(/* @__PURE__ */ `SQUARE.ELLIPSE.DIAMOND.TRIANGLE_UP.TRIANGLE_DOWN.ROUNDED_RECTANGLE.PARALLELOGRAM_RIGHT.PARALLELOGRAM_LEFT.ENG_DATABASE.ENG_QUEUE.ENG_FILE.ENG_FOLDER.TRAPEZOID.PREDEFINED_PROCESS.SHIELD.DOCUMENT_SINGLE.DOCUMENT_MULTIPLE.MANUAL_INPUT.HEXAGON.CHEVRON.PENTAGON.OCTAGON.STAR.PLUS.ARROW_LEFT.ARROW_RIGHT.SUMMING_JUNCTION.OR.SPEECH_BUBBLE.INTERNAL_STORAGE`.split(`.`));function xF(e){let t={};for(let n of e.split(`,`).map(e=>e.trim())){let e=n.indexOf(`=`);e!==-1&&(t[n.slice(0,e).trim()]=n.slice(e+1).trim())}return t}function SF(e,t){let n=e.readVarUint();return t?.kind===`ENUM`?t.names[n]??null:null}function CF(e,t,n){let r=null,i=null,a=null,o=null,s=null,c=null,l=null,u=null,d=!1;for(let f=e.readVarUint();f!==0;f=e.readVarUint()){let p=n.byId[f];if(!p)throw Error(`Invalid field ${f} in Kiwi NodeChange`);switch(p.name){case`guid`:r=e.readVarUint(),i=e.readVarUint();break;case`parentIndex`:a=e.readVarUint(),o=e.readVarUint(),s=e.offset,e.skipString();break;case`phase`:c=SF(e,p.definition);break;case`type`:l=SF(e,p.definition);break;case`name`:l===`DOCUMENT`||l===`CANVAS`?u=e.readString():e.skipString();break;case`internalOnly`:d=!!e.readByte();break;default:t.skip(p,e)}}if(l!==`DOCUMENT`&&l!==`CANVAS`||r===null||i===null)return null;let f=null;if(s!==null){let t=e.offset;e.offset=s,f=e.readString(),e.offset=t}let p=a===null||o===null?null:`${a}:${o}`;return{sourceId:`${r}:${i}`,parentId:p,position:f,phase:c,type:l,name:u??`Page`,internalOnly:d}}function wF(e,t){let n=e.definition(`Message`),r=e.definition(`NodeChange`);if(n.kind!==`MESSAGE`||r.kind!==`MESSAGE`)return[];let i=new bt(t),a=[];for(let t=i.readVarUint();t!==0;t=i.readVarUint()){let o=n.byId[t];if(!o)throw Error(`Invalid field ${t} in Kiwi Message`);if(o.name!==`nodeChanges`||!o.isArray)e.skip(o,i);else{for(let t=i.readVarUint();t>0;t--){let t=CF(i,e,r);t&&a.push(t)}break}}let o=a.find(e=>e.type===`DOCUMENT`&&e.phase!==`REMOVED`)?.sourceId;return a.filter(e=>e.type===`CANVAS`&&e.phase!==`REMOVED`&&(!o||e.parentId===o)).sort((e,t)=>{let n=e.position??``,r=t.position??``;return n<r?-1:+(n>r)}).map(({sourceId:e,name:t,position:n,internalOnly:r})=>({sourceId:e,name:t,position:n,internalOnly:r}))}const TF=[`opacity`,`width`,`height`,`cornerRadius`,`topLeftRadius`,`topRightRadius`,`bottomLeftRadius`,`bottomRightRadius`,`strokeWeight`,`borderTopWeight`,`borderBottomWeight`,`borderLeftWeight`,`borderRightWeight`,`itemSpacing`,`counterAxisSpacing`,`paddingLeft`,`paddingTop`,`paddingRight`,`paddingBottom`,`gridRowGap`,`gridColumnGap`],EF=[`color`,`opacity`],eI=[`offsetX`,`offsetY`,`radius`,`spread`,`color`,`refractionRadius`,`specularAngle`,`specularIntensity`,`chromaticAberration`,`splay`,`refractionIntensity`,`startRadius`,`startOffsetX`,`startOffsetY`,`endOffsetX`,`endOffsetY`,`noiseSizeX`,`noiseSizeY`,`density`,`opacity`,`secondaryColor`],tI=[`position`,`scale`,`rotation`,`size`,`opacity`,`path`,`text_stagger`],Q=(e,t)=>({type:`number`,default:e,...t&&{unit:t}}),nI={delay:Q(0,`s`),duration:Q(.5,`s`),easing:{type:`easing`,default:sE(`OUT_CUBIC`)}};Q(200),Q(200),Q(200),Q(0),Q(0),{...nI},Q(120,`%`),Q(120,`%`),Q(100,`%`),Q(120,`%`),Q(100,`%`),Q(120,`%`),Q(100,`%`),{...nI},Q(180,`°`),Q(180,`°`),Q(0,`°`),{...nI},Q(50),Q(50),Q(50),Q(100),Q(100),{...nI},Q(0,`%`),Q(0,`%`),Q(100,`%`),{...nI},Q(10,`%`),Q(100,`%`),Q(0,`%`),Q(20,`%`),Q(80,`%`),Q(0,`%`),Q(100,`%`),{...nI},Q(40,`px`),Q(180,`°`),Q(120,`%`),Q(0,`%`),Q(20,`px`),Q(50,`%`),Q(50,`%`),Q(50,`%`),{...nI};const rI={duration:2,autoplay:!0,loop:!0,muted:!1},iI=[`NONE`,`DISSOLVE`,`SLIDE_FROM_LEFT`,`SLIDE_FROM_RIGHT`,`SLIDE_FROM_BOTTOM`,`SLIDE_FROM_TOP`,`PUSH_FROM_LEFT`,`PUSH_FROM_RIGHT`,`PUSH_FROM_BOTTOM`,`PUSH_FROM_TOP`,`MOVE_FROM_LEFT`,`MOVE_FROM_RIGHT`,`MOVE_FROM_TOP`,`MOVE_FROM_BOTTOM`,`SLIDE_OUT_TO_LEFT`,`SLIDE_OUT_TO_RIGHT`,`SLIDE_OUT_TO_TOP`,`SLIDE_OUT_TO_BOTTOM`,`MOVE_OUT_TO_LEFT`,`MOVE_OUT_TO_RIGHT`,`MOVE_OUT_TO_TOP`,`MOVE_OUT_TO_BOTTOM`,`SMART_ANIMATE`],aI=[`FADE`,`SLIDE_FROM_LEFT`,`SLIDE_FROM_RIGHT`,`SLIDE_FROM_TOP`,`SLIDE_FROM_BOTTOM`],{statuses:oI}=K,sI={READY_FOR_DEV:`ready-for-dev`,COMPLETED:`completed`};sI.READY_FOR_DEV,iP(`#14ae5c`);const cI={id:sI.COMPLETED,name:`Completed`,color:iP(`#8a8a8a`)};iP(`#b3b3b3`),iP(`#0d99ff`),{...cI},iP(`#14ae5c`),iP(`#b3b3b3`),iP(`#9747ff`),iP(`#f24822`),iP(`#0d99ff`),{...cI};const lI=new Map([{weight:100,names:[`thin`,`hairline`,`extrathin`,`ultrathin`]},{weight:200,names:[`extralight`,`ultralight`]},{weight:300,names:[`light`]},{weight:400,names:[`regular`,`normal`,`book`,`roman`,`plain`]},{weight:500,names:[`medium`]},{weight:600,names:[`semibold`,`demibold`]},{weight:700,names:[`bold`]},{weight:800,names:[`extrabold`,`ultrabold`]},{weight:900,names:[`black`,`heavy`]}].flatMap(({names:e,weight:t})=>e.map(e=>[e,t]))),uI=new RegExp([`ultracondensed`,`ultracompressed`,`extracompressed`,`extracondensed`,`compressed`,`condensed`,`narrow`,`semicompressed`,`semicondensed`,`demicondensed`,`semiexpanded`,`semiextended`,`expanded`,`extended`,`wide`,`extraexpanded`,`extraextended`,`ultraexpanded`,`ultraextended`].toSorted((e,t)=>t.length-e.length).join(`|`),`u`);function dI(e){let t=e??``;return{weight:function(e){let t=e.match(/(?:^|[^0-9])([1-9]00)(?:[^0-9]|$)/u)?.[1];return t?Number(t):lI.get(e)??400}(t.toLowerCase().replace(/italic|oblique/u,``).replace(/[^a-z0-9]+/gu,``).replace(uI,``)),italic:/(?:italic|oblique)/iu.test(t)}}function fI(e){let t=Math.fround(e);for(let e=1;e<10;e++){let n=Number(t.toPrecision(e));if(Math.fround(n)===t)return n}return e}function pI(e){return e===`commandsBlob`||e===`vectorNetworkBlob`||e===`dataBlob`}function mI(e,t){return e instanceof Uint8Array?e:Array.isArray(e)?e.map(e=>mI(e,t)):!e||typeof e!=`object`?e:Object.fromEntries(Object.entries(e).map(([e,n])=>[e,pI(e)&&typeof n==`number`?t(n):mI(n,t)]))}function hI(e){if(!e||typeof e!=`object`)return!1;let t=e;return Number.isFinite(t.sessionID)&&Number.isFinite(t.localID)}function gI(e,t){return e?`fig-guide:${e.sessionID}:${e.localID}`:`guide:${t}`}function _I(e){if(!Array.isArray(e))return[];let t=[];for(let[n,r]of e.entries()){if(!r||typeof r!=`object`)continue;let e=r;if(typeof e.offset!=`number`||!Number.isFinite(e.offset))continue;let i=hI(e.guid)?e.guid:void 0;e.axis===`X`?t.push({id:gI(i,n),axis:`x`,position:e.offset,...i?{figGuid:i}:{}}):e.axis===`Y`&&t.push({id:gI(i,n),axis:`y`,position:e.offset,...i?{figGuid:i}:{}})}return t}function vI(e,t){let n=e.baselines??[];if(e.logicalIndexToCharacterOffsetMap?.length!==t.length+1||n.length!==1)return!1;let r=n[0].position.y;return(e.glyphs??[]).every(e=>(e.rotation??0)===0&&e.position.y===r)}function yI(e){if(!e.emojiCodePoints?.length)return{};let t={emojiCodePoints:[...e.emojiCodePoints]};return e.emojiImageSet===`NOTO`&&(t.emojiImageSet=`NOTO`),t}function bI(e,t,n){if(!e||vI(e,n))return[];let r=[],i=e.truncationStartIndex??-1,a=e.glyphs??[];for(let e of i>=0?a.slice(0,i):a){let n=e.commandsBlob===void 0?void 0:t[e.commandsBlob];if(!n)return[];let i=e.advance*e.fontSize;r.push({commandsBlob:n,x:e.position.x,y:e.position.y,fontSize:e.fontSize,firstCharacter:e.firstCharacter,rotation:e.rotation,advance:Number.isFinite(i)?i:void 0,...yI(e)})}return r}new Set((sr.definitions.find(e=>e.name===`OpenTypeFeature`)?.fields??[]).map(e=>e.name));const xI=[[`fontVariantCommonLigatures`,`LIGA`],[`fontVariantContextualLigatures`,`CALT`],[`fontVariantDiscretionaryLigatures`,`DLIG`],[`fontVariantHistoricalLigatures`,`HLIG`],[`fontVariantOrdinal`,`ORDN`],[`fontVariantSlashedZero`,`ZERO`]],SI=[[`fontVariantNumericFigure`,{LINING:`LNUM`,OLDSTYLE:`ONUM`}],[`fontVariantNumericSpacing`,{PROPORTIONAL:`PNUM`,TABULAR:`TNUM`}],[`fontVariantNumericFraction`,{DIAGONAL:`FRAC`,STACKED:`AFRC`}],[`fontVariantCaps`,{SMALL:`SMCP`,PETITE:`PCAP`,ALL_SMALL:[`SMCP`,`C2SC`],ALL_PETITE:[`PCAP`,`C2PC`],UNICASE:`UNIC`,TITLING:`TITL`}]];Object.fromEntries(xI.map(([e,t])=>[t,e]));function CI(e,t,n){let r=t.toUpperCase();e.some(e=>e.tag===r)||e.push({tag:r,enabled:n})}function wI(e){let t=[];for(let[n,r]of xI){let i=e[n];i!==void 0&&CI(t,r,i)}for(let[n,r]of SI){let i=r[String(e[n])];if(Array.isArray(i))for(let e of i)CI(t,e,!0);else i&&CI(t,i,!0)}for(let n of e.toggledOnOTFeatures??[])CI(t,n,!0);for(let n of e.toggledOffOTFeatures??[])CI(t,n,!1);return t}function TI(e){return String.fromCharCode(e>>24&255,e>>16&255,e>>8&255,e&255)}function EI(e){let t=[];for(let n of e.fontVariations??[]){if(typeof n.value!=`number`)continue;let e=typeof n.axisTag==`number`?TI(n.axisTag):n.axisName||``;e&&t.push({axis:e,value:n.value})}return t}const $=[`textData`,`derivedTextData`,`textUserLayoutVersion`,`textExplicitLayoutVersion`],eL=[`strokeGeometry`,`vectorData`],tL={fillStyleId:[`styleIdForFill`],strokeStyleId:[`styleIdForStrokeFill`],textStyleId:[`styleIdForText`],effectStyleId:[`styleIdForEffect`],gridStyleId:[`styleIdForGrid`],fills:[`fillPaints`,`backgroundPaints`,`backgroundColor`],strokes:[`strokePaints`],effects:[`effects`],blendMode:[`blendMode`],layoutGrids:[`layoutGrids`],guides:[`guides`],exportSettings:[`exportSettings`],status:[`sectionStatusInfo`],cornerRadius:[`cornerRadius`],independentCorners:[`rectangleCornerRadiiIndependent`],topLeftRadius:[`rectangleTopLeftCornerRadius`,`rectangleCornerRadiiIndependent`],topRightRadius:[`rectangleTopRightCornerRadius`,`rectangleCornerRadiiIndependent`],bottomLeftRadius:[`rectangleBottomLeftCornerRadius`,`rectangleCornerRadiiIndependent`],bottomRightRadius:[`rectangleBottomRightCornerRadius`,`rectangleCornerRadiiIndependent`],cornerSmoothing:[`cornerSmoothing`],borderTopWeight:[`borderTopWeight`,...eL],borderRightWeight:[`borderRightWeight`,...eL],borderBottomWeight:[`borderBottomWeight`,...eL],borderLeftWeight:[`borderLeftWeight`,...eL],independentStrokeWeights:[`borderStrokeWeightsIndependent`,`borderTopWeight`,`borderRightWeight`,`borderBottomWeight`,`borderLeftWeight`,...eL],strokeWeight:[`strokeWeight`,...eL],strokeAlign:[`strokeAlign`,...eL],strokeJoin:[`strokeJoin`,...eL],strokeMiterLimit:[`miterLimit`,...eL],strokeCap:[...eL],dashPattern:[...eL],text:[...$],styleRuns:[...$],fontSize:[`fontSize`,...$],fontFamily:[`fontName`,`fontVersion`,...$],fontWeight:[`semanticWeight`,...$],italic:[`semanticItalic`,...$],fontStyle:[`fontName`,`fontVersion`,...$],textAlignHorizontal:[`textAlignHorizontal`,...$],textAlignVertical:[`textAlignVertical`,...$],lineHeight:[`lineHeight`,...$],letterSpacing:[`letterSpacing`,`textTracking`,...$],textAutoResize:[`textAutoResize`,...$],textDecorationStyle:[`textDecorationStyle`,...$],textDecorationThickness:[`textDecorationThickness`,...$],textDecorationFills:[`textDecorationFillPaints`,...$],textUnderlineOffset:[`textUnderlineOffset`,...$],leadingTrim:[`leadingTrim`,...$],maxLines:[`maxLines`,...$],textParagraphs:[...$],listSpacing:[`listSpacing`,...$],paragraphSpacing:[`paragraphSpacing`,...$],paragraphIndent:[`paragraphIndent`,...$],hangingList:[`hangingList`,...$],fontVariations:[`fontVariations`,...$],opticalSizeFromFontSize:[`detachOpticalSizeFromFontSize`,...$],fontFeatures:[`fontVariantCommonLigatures`,`fontVariantContextualLigatures`,`toggledOnOTFeatures`,`toggledOffOTFeatures`,...$],minWidth:[`minSize`],minHeight:[`minSize`],maxWidth:[`maxSize`],maxHeight:[`maxSize`],vectorNetwork:[`vectorData`,`fillGeometry`,`strokeGeometry`],fillGeometry:[`fillGeometry`,`vectorData`],strokeGeometry:[`strokeGeometry`,`vectorData`],isMask:[`mask`],maskType:[`maskType`],maskIsOutline:[`maskIsOutline`],componentPropertyDefinitions:[`componentPropDefs`,`stateGroupPropertyValueOrders`],componentPropertyReferences:[`componentPropRefs`],componentPropertyAssignments:[`componentPropAssignments`],componentPropertyValues:[`variantPropSpecs`],variantPropSpecs:[`variantPropSpecs`]},nL=/* @__PURE__ */ new Set;function rL(e=[]){return e.length===0?nL:new Set(e.flatMap(e=>tL[e]??[]))}function iL(e){let t=rL(e.source.editedFields??[]);return t.size===0?e.source.fig.rawNodeFields:Object.fromEntries(Object.entries(e.source.fig.rawNodeFields).filter(([e])=>!t.has(e)))}function aL(e){if(typeof e!=`object`||!e)return e;if(Array.isArray(e))return e.map(e=>aL(e));if(!function(e){return Object.getPrototypeOf(e)===Object.prototype}(e))return structuredClone(e);let t={};for(let n of Object.keys(e))t[n]=aL(e[n]);return t}function oL(e){return aL(e)}function sL(e){let t=e?.value?.expressionValue;return t?.expressionFunction===`KEYFRAME`?t.expressionArguments?.[0]:e}function cL(e,t=0){if(t>64)throw Error(`Variable expression exceeds maximum depth`);let n=e?.value;if(e?.dataType===`EXPRESSION`&&!n?.expressionValue)throw Error(`Missing variable expression value`);if(!n)return;if(n.alias)return{multiplier:1,reference:n.alias};if(typeof n.floatValue==`number`&&Number.isFinite(n.floatValue))return{multiplier:n.floatValue};let r=n.expressionValue;return r&&lL(e,r,t)}function lL(e,t,n){switch(t.expressionFunction){case`KEYFRAME`:return cL(sL(e),n+1);case`STRINGIFY`:case`IS_TRUTHY`:return uL(t);case`MULTIPLY`:if(t.expressionArguments?.length)return dL(t.expressionArguments,n)}throw Error(`Unsupported variable expression ${t.expressionFunction}`)}function uL(e){let t=e.expressionArguments??[],n=t.length===1?t[0].value?.alias:void 0,r=e.expressionFunction;if(!n)throw Error(`Variable expression ${r} must wrap one alias`);return{multiplier:1,reference:n}}function dL(e,t){let n={multiplier:1};for(let r of e){let e=cL(r,t+1);if(!e||n.reference&&e.reference)throw Error(`Variable expression is not a constant multiplied by one alias`);n.multiplier*=e.multiplier,e.reference&&(n.reference=e.reference)}if(!Number.isFinite(n.multiplier))throw Error(`Variable expression has a non-finite multiplier`);return n}function fL(e,t,n=0){if(n>64)throw Error(`Variable expression exceeds maximum depth`);e?.value?.alias&&t(e.value.alias,e);for(let r of e?.value?.expressionValue?.expressionArguments??[])fL(r,t,n+1)}const pL={exposure:`exposure`,contrast:`contrast`,saturation:`vibrance`,temperature:`temperature`,tint:`tint`,highlights:`highlights`,shadows:`shadows`};oi(pL);function mL(e,t){if(!t)return;let n=fi(ci(e,e=>t[e]),Boolean);return pi(n)?void 0:n}function hL(e,t){t?.guid?e.customEffectId=Z(t.guid):t?.assetRef&&(e.customEffectAssetRef={...t.assetRef})}function gL(e){let t=e?.hash;if(t!==void 0)return typeof t==`string`?t:gx(t instanceof Uint8Array?t:Uint8Array.from(Object.values(t)))}function _L(e){if(e)return{m00:e.m00,m01:e.m01,m02:e.m02,m10:e.m10,m11:e.m11,m12:e.m12}}function vL(e){let{color:t,opacity:n}=function(e){let t=function(e){sL(e.colorVar)?.value?.alias}(e);return t?{color:{...t,a:e.color?.a??1},opacity:e.opacity??t.a}:{color:xN(e.color),opacity:e.opacity??1}}(e);return{type:e.type,color:t,opacity:n,visible:e.visible??!0,blendMode:e.blendMode??`NORMAL`}}function yL(e,t){t.type.startsWith(`GRADIENT`)&&t.stops&&(e.gradientStops=t.stops.map(e=>({color:xN(e.color),position:e.position})),t.transform&&(e.gradientTransform=_L(t.transform)))}function bL(e,t){if(t.type!==`IMAGE`&&t.type!==`VIDEO`)return;let n=gL(t.image);n&&(e.imageHash=n);let r=t.type===`VIDEO`?gL(t.video):void 0;r&&(e.videoHash=r),e.imageScaleMode=t.imageScaleMode===`STRETCH`?`CROP`:t.imageScaleMode??`FILL`,t.transform&&e.imageScaleMode===`CROP`&&(e.imageTransform=_L(t.transform)),t.rotation&&(e.imageRotation=t.rotation);let i=mL(pL,t.paintFilter);i?.contrast&&(i.contrast/=.3),i&&(e.filters=i)}function xL(e,t){t.sourceNodeId&&(e.sourceNodeId=Z(t.sourceNodeId)),t.scale&&(e.scale=t.scale),t.spacing&&(e.spacing=t.spacing),t.patternSpacing&&(e.patternSpacing=t.patternSpacing),t.patternTileType&&(e.patternTileType=t.patternTileType),t.verticalAlignment&&(e.verticalAlignment=t.verticalAlignment),t.horizontalAlignment&&(e.horizontalAlignment=t.horizontalAlignment),t.noiseType&&(e.noiseType=t.noiseType),t.density!==void 0&&(e.density=t.density),t.noiseSize&&(e.noiseSize=t.noiseSize),hL(e,t.customEffectId),t.componentPropAssignments&&(e.componentPropAssignments=t.componentPropAssignments)}function SL(e){let t=vL(e);return yL(t,e),bL(t,e),xL(t,e),t}function CL(e){return e?e.map(SL):[]}function wL(e){return e===`INSIDE`||e===`OUTSIDE`?e:`CENTER`}function TL(e,t,n,r,i,a){if(!e)return[];let o=wL(n);return e.map(e=>({...SL(e),weight:t??1,align:o,cap:r??`NONE`,join:i??`MITER`,dashPattern:a??[]}))}const EL={DROP_SHADOW:`DROP_SHADOW`,INNER_SHADOW:`INNER_SHADOW`,LAYER_BLUR:`LAYER_BLUR`,BACKGROUND_BLUR:`BACKGROUND_BLUR`,FOREGROUND_BLUR:`FOREGROUND_BLUR`,GLASS:`GLASS`,NOISE:`NOISE`,GRAIN:`TEXTURE`,CUSTOM:`SHADER`};function eR(e){return EL[e]??null}function tR(e){let t=0;return e.map(e=>eR(e.type)?t++:null)}function nR(e){return e?e.flatMap(e=>{var t,n;let r=eR(e.type);if(!r)return[];let i={type:r,color:xN(e.color),offset:e.offset??{x:0,y:0},radius:e.radius??0,spread:e.spread??0,visible:e.visible??!0,blendMode:e.blendMode??`NORMAL`,showShadowBehindNode:e.showShadowBehindNode??!0};return e.type===`GLASS`&&(i.glass={refraction:e.refractionIntensity??bo.refraction,depth:e.refractionRadius??bo.depth,lightAngle:e.specularAngle??bo.lightAngle,lightIntensity:e.specularIntensity??bo.lightIntensity,dispersion:e.chromaticAberration??bo.dispersion}),e.type===`NOISE`&&(i.noise=rR(e)),e.type===`GRAIN`&&(i.texture=(t={noiseSize:aR(e.noiseSize,So.noiseSize),clipToShape:e.clipToShape??So.clipToShape},e.seed!==void 0&&Number.isFinite(e.seed)&&(t.seed=e.seed),t)),e.type===`CUSTOM`&&(hL(i,e.customEffectId),e.componentPropAssignments&&(i.componentPropAssignments=structuredClone(e.componentPropAssignments))),e.blurOpType===`PROGRESSIVE`&&((n=e.type)===`FOREGROUND_BLUR`||n===`LAYER_BLUR`||n===`BACKGROUND_BLUR`)&&(i.progressive={startRadius:e.startRadius??0,startOffset:{...e.startOffset??{x:.5,y:0}},endOffset:{...e.endOffset??{x:.5,y:1}}}),[i]}):[]}function rR(e){let t={noiseType:e.noiseType??xo.noiseType,noiseSize:aR(e.noiseSize,xo.noiseSize),density:iR(e.density,xo.density,0,1)};return t.noiseType===`DUOTONE`&&(t.secondaryColor=xN(e.secondaryColor??e.color)),t.noiseType===`MULTITONE`&&(t.opacity=iR(e.opacity,1,0,1)),e.seed!==void 0&&Number.isFinite(e.seed)&&(t.seed=e.seed),t}function iR(e,t,n,r){return e!==void 0&&Number.isFinite(e)?lh(e,n,r):t}function aR(e,t){return{x:iR(e?.x,t.x,0,100),y:iR(e?.y,t.y,0,100)}}const oR={color:`colorVar`,radius:`radiusVar`,spread:`spreadVar`,offsetX:`xVar`,offsetY:`yVar`};function sR(e,t){let n=function(e){try{return cL(e)}catch{}}(e[oR[t]]);return n?.reference?{reference:n.reference,multiplier:n.multiplier}:void 0}function cR(e){return ta.flatMap(t=>lR(e[oR[t]]))}function lR(e){let t=[];try{fL(e,e=>t.push(e))}catch{return[]}return t}function uR(e){let t=tR(e);return e.flatMap((e,n)=>{let r=t[n],i=eR(e.type);return r===null||!i?[]:sa(i).flatMap(t=>{let n=sR(e,t),i=n?.reference.guid;return!n||!i?[]:[{field:ia(r,t),guid:i,multiplier:n.multiplier}]})})}function dR(e){return Math.abs(e-1)<=1e-6}function fR(e=[]){return Object.fromEntries(uR(e).filter(({multiplier:e})=>!dR(e)).map(({field:e,multiplier:t})=>[e,t]))}function pR(e={},t=1){return fi(ci(fi(e,(e,t)=>!!aa(t)),e=>(e??1)/t),e=>!dR(e))}const mR={};function hR(e){return e.variableModeBySetMap?.entries??[]}function gR(e){let t=e.variableSetID?.guid;return t?Z(t):void 0}function _R(e){let t=/* @__PURE__ */ new Map;for(let n of hR(e)){let e=gR(n);e&&t.set(e,n.variableModeID?Z(n.variableModeID):void 0)}return t}function vR(e,t,n){let r=[],i=/* @__PURE__ */ new Map;for(let a of[...hR(e),...hR(t)]){let e=gR(a);e?a.variableModeID||n===`keep`?i.set(e,a):i.delete(e):r.push(a)}let a=[...i.values(),...r];return{variableModeBySetMap:{entries:structuredClone(a)}}}const yR={cornerRadius:`CORNER_RADIUS`,topLeftRadius:`RECTANGLE_TOP_LEFT_CORNER_RADIUS`,topRightRadius:`RECTANGLE_TOP_RIGHT_CORNER_RADIUS`,bottomLeftRadius:`RECTANGLE_BOTTOM_LEFT_CORNER_RADIUS`,bottomRightRadius:`RECTANGLE_BOTTOM_RIGHT_CORNER_RADIUS`,strokeWeight:`STROKE_WEIGHT`,borderTopWeight:`BORDER_TOP_WEIGHT`,borderBottomWeight:`BORDER_BOTTOM_WEIGHT`,borderLeftWeight:`BORDER_LEFT_WEIGHT`,borderRightWeight:`BORDER_RIGHT_WEIGHT`,itemSpacing:`STACK_SPACING`,paddingLeft:`STACK_PADDING_LEFT`,paddingTop:`STACK_PADDING_TOP`,paddingRight:`STACK_PADDING_RIGHT`,paddingBottom:`STACK_PADDING_BOTTOM`,counterAxisSpacing:`STACK_COUNTER_SPACING`,gridRowGap:`GRID_ROW_GAP`,gridColumnGap:`GRID_COLUMN_GAP`,text:`TEXT_DATA`,visible:`VISIBLE`,opacity:`OPACITY`,width:`WIDTH`,height:`HEIGHT`,minWidth:`MIN_WIDTH`,maxWidth:`MAX_WIDTH`,minHeight:`MIN_HEIGHT`,maxHeight:`MAX_HEIGHT`,x:`X_POSITION`,y:`Y_POSITION`,rotation:`ROTATION`,fontSize:`FONT_SIZE`,letterSpacing:`LETTER_SPACING`,lineHeight:`LINE_HEIGHT`,fontFamily:`FONT_FAMILY`};function bR(e){if(e.variableField===`FONT_STYLE`)return e.variableData?.resolvedDataType===`FLOAT`?`fontWeight`:`fontStyle`;if(e.variableField===`PARAGRAPH_SPACING`)return`paragraphSpacing`;if(e.variableField===`PARAGRAPH_INDENT`)return`paragraphIndent`}function xR(e,t){let n=e.variableField&&CR[e.variableField];if(n)return[n];if(!t)return[];if(e.variableField===`FONT_STYLE`)return[`fontStyle`,`fontWeight`];let r=bR(e);return r?[r]:[]}function SR(e){let t=bR(e),n=t?cL(e.variableData)?.reference?.guid:void 0;return t&&n?{field:t,variableId:Z(n)}:void 0}const CR=Object.fromEntries(Object.entries(yR).map(([e,t])=>[t,e])),wR=.01;function TR(e){return e===`ALIAS`||e===`EXPRESSION`}const ER={};function ez(e){return typeof e==`object`&&e?e:ER}const tz=/* @__PURE__ */ new WeakMap;function nz(e){let t=ez(e.variableConsumptionMap),n=ez(e.parameterConsumptionMap),r=tz.get(t),i=r?.get(n);if(i)return i;let a=rz(e);return r||tz.set(t,r=/* @__PURE__ */ new WeakMap),r.set(n,a),a}function rz(e){let t=e.parameterConsumptionMap,n=/* @__PURE__ */ new Map,r=[];for(let i of[...e.variableConsumptionMap?.entries??[],...t?.entries??[]])i.variableField?n.set(i.variableField,i):r.push(i);return[...r,...n.values()]}function iz(e,t){let n=nz(t);if(n.length===0)return;let r=[],i=/* @__PURE__ */ new Map;for(let t of[...nz(e),...n]){let e=t.variableField?i.get(t.variableField):void 0;e===void 0?(t.variableField&&i.set(t.variableField,r.length),r.push(t)):r[e]=t}return r}function az(e,t){let n=iz(e,t);return n?{parameterConsumptionMap:{entries:n.map(e=>oL(e))}}:{}}function oz(e,t){let n=iz(e,t);return n?{parameterConsumptionMap:{entries:n}}:{}}const sz=[`COLOR`,`FLOAT`,`STRING`,`BOOLEAN`];function cz(e){return sz.some(t=>t===e)}function lz(e,t){let n=[],r=(e,r)=>{e.guid!==void 0&&Z(e.guid)===t&&n.push(r.resolvedDataType)};for(let t of e)for(let e of nz(t))fL(e.variableData,r);return n.find(cz)}const uz={fontFamily:`FONT_FAMILY`,fontStyle:`FONT_STYLE`,fontSize:`FONT_SIZE`,letterSpacing:`LETTER_SPACING`,lineHeight:`LINE_HEIGHT`,paragraphSpacing:`PARAGRAPH_SPACING`,paragraphIndent:`PARAGRAPH_INDENT`},dz=oi(uz),fz={fontFamily:`STRING`,fontStyle:`STRING`,fontSize:`FLOAT`,letterSpacing:`FLOAT`,lineHeight:`FLOAT`,paragraphSpacing:`FLOAT`,paragraphIndent:`FLOAT`};function pz(e){return Object.hasOwn(uz,e)}function mz(e,t,n,r){return Object.entries(t).flatMap(([t,i])=>{if(!i||!pz(t))return[];let a=n.variables.get(i)??{id:i,type:lz(function(e){let t=e.source.fig.rawNodeFields.textData,n=ai(t)?t.styleOverrideTable:void 0;return Array.isArray(n)?n.filter(ai):[]}(e),i)??fz[t]};return[_z(uz[t],a,n,r)]})}function hz(e){let t={};for(let n of nz(e)){let e=n.variableField&&dz[n.variableField],r=e?cL(n.variableData)?.reference?.guid:void 0;e&&r&&(t[e]=Z(r))}return t}function gz(e,t,n){let r=e.variables.get(t);return r?.key?{assetRef:{key:r.key,...r.version?{version:r.version}:{}}}:{guid:n?.get(t)??vF(t)}}function _z(e,t,n,r,i=1,a=!1){if(!Number.isFinite(i))throw Error(`Non-finite variable binding multiplier`);let o={dataType:`ALIAS`,resolvedDataType:t.type,value:{alias:gz(n,t.id,r)}},s;return e===`VISIBLE`?s=`IS_TRUTHY`:e===`TEXT_DATA`&&t.type!==`STRING`&&(s=`STRINGIFY`),s?{variableField:e,variableData:{dataType:`EXPRESSION`,resolvedDataType:s===`IS_TRUTHY`?`BOOLEAN`:`STRING`,value:{expressionValue:{expressionFunction:s,expressionArguments:[o]}}}}:t.type!==`FLOAT`||!a&&i===1?{variableField:e,variableData:o}:{variableField:e,variableData:function(e,t){return{dataType:`EXPRESSION`,resolvedDataType:`FLOAT`,value:{expressionValue:{expressionFunction:`MULTIPLY`,expressionArguments:[{dataType:`FLOAT`,resolvedDataType:`FLOAT`,value:{floatValue:t}},e]}}}}(o,i)}}function vz(e,t){return e===`opacity`?wR:e===`rotation`?1:t}function yz(e){let t=e.variableField?CR[e.variableField]:void 0;if(!t)return;let n=sL(e.variableData),r=cL(n);if(n?.value?.expressionValue&&!r?.reference)throw Error(`Variable expression must contain one alias`);let i=r?.reference?.guid;return i?{field:t,variableId:Z(i),multiplier:r.multiplier}:void 0}function bz(e){let t={};for(let n of nz(e)){let e=yz(n);e&&xi(e.field)&&(t[e.field]=e.multiplier*(e.field===`opacity`?wR:1))}return{...t,...fR(e.effects)}}function xz(e=1){return e===1?{}:Object.fromEntries(Object.entries(Sz(yR,e)).filter(([,e])=>e!==1))}function Sz(e,t,n={}){let r={};for(let i of Object.keys(e))xi(i)&&(r[i]=n[i]??vz(i,t));return r}function Cz(e,t){return e===`opacity`?{opacity:Math.max(0,Math.min(1,t*wR))}:xi(e)?{[e]:E8(e,t)}:void 0}const wz={translationX:`MOTION_TRANSLATION_X`,translationY:`MOTION_TRANSLATION_Y`,translation:`MOTION_TRANSLATION_XY`,rotation:`MOTION_ROTATION`,scaleX:`MOTION_SCALE_X`,scaleY:`MOTION_SCALE_Y`,scale:`MOTION_SCALE_XY`,translationZ:`TRANSFORM_3D_TRANSLATION_Z`,rotationX:`TRANSFORM_3D_ROTATION_X`,rotationY:`TRANSFORM_3D_ROTATION_Y`,rotationZ:`TRANSFORM_3D_ROTATION_Z`,perspective:`SCENE_3D_PERSPECTIVE`,trimStart:`PATH_TRIM_START`,trimEnd:`PATH_TRIM_END`},Tz=new Map([...TF.map(e=>[yR[e],e]),...Object.entries(wz).map(([e,t])=>[t,`motion/${e}`])]);new Map([...Tz].map(([e,t])=>[t,e]));const Ez={color:`colorVar`,opacity:`opacityVar`},eB={offsetX:`xVar`,offsetY:`yVar`,opacity:`effectOpacityVar`},tB=Object.fromEntries(eI.map(e=>[e,eB[e]??`${e}Var`])),nB=/* @__PURE__ */ new Set([`opacity`]),rB=/* @__PURE__ */ new Set([`KEYFRAME_TRACK`,`KEYFRAME`,`ANIMATION_PRESET_INSTANCE`]),iB=/* @__PURE__ */ z({sessionID:/* @__PURE__ */ R(),localID:/* @__PURE__ */ R()}),aB=/* @__PURE__ */ L({dataType:/* @__PURE__ */ B(/* @__PURE__ */ H()),value:/* @__PURE__ */ B(/* @__PURE__ */ L({alias:/* @__PURE__ */ B(/* @__PURE__ */ L({guid:/* @__PURE__ */ B(iB)}))}))});function oB(e){let{bezierEasing:t,springEasing:n}=e.easingValue??{};return md(bf,{easing:e.easingType,...t&&{bezier:{x1:t.p1x??0,y1:t.p1y??0,x2:t.p2x??0,y2:t.p2y??0}},...n&&{spring:{stiffness:n.stiffness??0,damping:n.damping??0,mass:n.mass??1,...n.springType&&{type:n.springType},...n.springPlatform&&{platform:n.springPlatform}}}})}const sB=/* @__PURE__ */ L({presets:/* @__PURE__ */ I(/* @__PURE__ */ L({animationPresetId:/* @__PURE__ */ B(/* @__PURE__ */ L({guid:/* @__PURE__ */ B(iB)}))}))}),cB=/* @__PURE__ */ L({backingCodeComponentId:/* @__PURE__ */ L({guid:/* @__PURE__ */ B(iB),assetRef:/* @__PURE__ */ B(/* @__PURE__ */ L({key:/* @__PURE__ */ H(),version:/* @__PURE__ */ B(/* @__PURE__ */ H())}))})});function lB(e,t){let n=/* @__PURE__ */ W(cB,e);if(!n.success||t.type!==`CODE_COMPONENT`)return!1;let{guid:r,assetRef:i}=n.output.backingCodeComponentId;return r&&t.guid?Z(r)===Z(t.guid):!!i&&i.key===t.key&&(i.version===void 0||i.version===t.version)}const uB=/* @__PURE__ */ L({textDataValue:/* @__PURE__ */ B(/* @__PURE__ */ L({characters:/* @__PURE__ */ H()})),textValue:/* @__PURE__ */ B(/* @__PURE__ */ H()),floatValue:/* @__PURE__ */ B(/* @__PURE__ */ R()),boolValue:/* @__PURE__ */ B(/* @__PURE__ */ ad()),easingValue:/* @__PURE__ */ B(/* @__PURE__ */ L({easingType:/* @__PURE__ */ B(/* @__PURE__ */ H())}))}),dB=/* @__PURE__ */ I(/* @__PURE__ */ L({id:iB,name:/* @__PURE__ */ H(),varValue:/* @__PURE__ */ B(/* @__PURE__ */ L({value:/* @__PURE__ */ B(uB)}))})),fB=/* @__PURE__ */ I(/* @__PURE__ */ L({defID:iB,varValue:/* @__PURE__ */ B(/* @__PURE__ */ L({value:/* @__PURE__ */ B(uB)}))}));function pB(e){if(e){if(e.textDataValue)return e.textDataValue.characters;if(e.textValue!==void 0)return e.textValue;if(e.floatValue!==void 0)return fI(e.floatValue);if(e.boolValue!==void 0)return e.boolValue;if(e.easingValue?.easingType)return oB(e.easingValue)}}function mB({instance:e,definition:t}){let n=typeof t.name==`string`?t.name:``,r=n.startsWith(`motion.preset_name.`)?n.slice(19):``;if(!tI.includes(r))return null;let i=/* @__PURE__ */ W(dB,t.componentPropDefs??[]),a=/* @__PURE__ */ W(fB,e.componentPropAssignments??[]);if(!i.success||!a.success)return null;let o={},s=/* @__PURE__ */ new Map;for(let e of i.output){s.set(Z(e.id),e.name);let t=pB(e.varValue?.value);t!==void 0&&(o[e.name]=t)}for(let e of a.output){let t=s.get(Z(e.defID)),n=pB(e.varValue?.value);t&&n!==void 0&&(o[t]=n)}let c=/* @__PURE__ */ W(/* @__PURE__ */ fd([/* @__PURE__ */ id(),/* @__PURE__ */ R()]),e.timelineOffset);return{...e.guid&&{id:Z(e.guid)},kind:r,settings:o,offset:c.success?Number(c.output)/1e6:0}}function hB(e,t){return function(e){let t=/* @__PURE__ */ W(sB,e.animationPresets);return t.success?t.output.presets.flatMap(({animationPresetId:e})=>e?.guid?[Z(e.guid)]:[]):[]}(e).flatMap(e=>{let n=t(e);return(n&&mB(n))??[]})}const gB=/* @__PURE__ */ L({valueType:/* @__PURE__ */ B(/* @__PURE__ */ H()),value:/* @__PURE__ */ B(/* @__PURE__ */ L({floatValue:/* @__PURE__ */ B(/* @__PURE__ */ R()),colorValue:/* @__PURE__ */ B(/* @__PURE__ */ z({r:/* @__PURE__ */ R(),g:/* @__PURE__ */ R(),b:/* @__PURE__ */ R(),a:/* @__PURE__ */ R()})),vectorValue:/* @__PURE__ */ B(/* @__PURE__ */ z({x:/* @__PURE__ */ R(),y:/* @__PURE__ */ R()})),boolValue:/* @__PURE__ */ B(/* @__PURE__ */ ad())}))}),_B=/* @__PURE__ */ L({type:/* @__PURE__ */ cd(`KEYFRAME`),timelinePosition:/* @__PURE__ */ B(/* @__PURE__ */ fd([/* @__PURE__ */ id(),/* @__PURE__ */ R()])),keyframeValue:/* @__PURE__ */ B(gB),easingData:/* @__PURE__ */ B(/* @__PURE__ */ L({easingType:/* @__PURE__ */ B(/* @__PURE__ */ H()),easingValue:/* @__PURE__ */ B(/* @__PURE__ */ L({}))}))}),vB=/* @__PURE__ */ L({type:/* @__PURE__ */ cd(`KEYFRAME_TRACK`),guid:iB,keyframeOperation:/* @__PURE__ */ B(/* @__PURE__ */ V([`SET`,`SCALE`,`OFFSET`]))}),yB=/* @__PURE__ */ L({value:/* @__PURE__ */ L({keyframeTrackParameterValue:/* @__PURE__ */ L({parameters:/* @__PURE__ */ I(/* @__PURE__ */ L({value:/* @__PURE__ */ B(/* @__PURE__ */ L({manual:/* @__PURE__ */ B(/* @__PURE__ */ L({keyframeTrackId:/* @__PURE__ */ L({guid:/* @__PURE__ */ B(iB)})}))}))}))})})});function bB(e){let t=e?.value?.expressionValue;if(t?.expressionFunction!==`KEYFRAME`)return;let n=/* @__PURE__ */ W(yB,t.expressionArguments?.[1]);if(!n.success)return;let r=n.output.value.keyframeTrackParameterValue.parameters.find(e=>e.value?.manual)?.value?.manual?.keyframeTrackId.guid;return r&&Z(r)}const xB=e=>typeof e==`object`&&e?e:{},SB=e=>Array.isArray(e)?e.map(xB):[];function CB(e){let t=/* @__PURE__ */ new Map,n=(e,n)=>{let r=bB(n);r&&t.set(e,r)};for(let t of SB(xB(e.parameterConsumptionMap).entries)){let e=Tz.get(String(t.variableField));e&&n(e,t.variableData)}for(let[t,r]of[[`fills`,e.fillPaints],[`strokes`,e.strokePaints]])SB(r).forEach((e,r)=>{for(let i of EF)n(`${t}/${r}/${i}`,e[Ez[i]])});let r=e.effects??[],i=tR(r);return r.forEach((e,t)=>{let r=i[t];if(r!==null)for(let t of eI)n(`effects/${r}/${t}`,xB(e)[tB[t]])}),t}const wB=({x:e,y:t})=>({x:fI(e),y:fI(t)}),TB=({r:e,g:t,b:n,a:r})=>({r:fI(e),g:fI(t),b:fI(n),a:fI(r)}),EB=({x1:e,y1:t,x2:n,y2:r})=>({x1:fI(e),y1:fI(t),x2:fI(n),y2:fI(r)});function eV(e,t){let n=/* @__PURE__ */ W(gB,e),r=n.success?n.output.value:void 0;if(!r)return null;if(r.floatValue!==void 0){let e=fI(r.floatValue);return{type:`FLOAT`,value:t?e/100:e}}return r.colorValue?{type:`COLOR`,value:TB(r.colorValue)}:r.vectorValue?{type:`VECTOR`,value:wB(r.vectorValue)}:r.boolValue===void 0?null:{type:`BOOLEAN`,value:r.boolValue}}function tV(e,t){var n;let r=/* @__PURE__ */ W(_B,e);if(!r.success)return null;let{timelinePosition:i,keyframeValue:a,easingData:o}=r.output,s=eV(a,t);return s?{time:Number(i??0)/1e6,value:s,easing:o?.easingType?(n=oB(o),{...n,...n.bezier&&{bezier:EB(n.bezier)},...n.spring&&{spring:{...n.spring,stiffness:fI(n.spring.stiffness),damping:fI(n.spring.damping),mass:fI(n.spring.mass)}}}):{easing:`CUSTOM_CUBIC`,bezier:{x1:.5,y1:0,x2:.5,y2:1}}}:null}function nV(e,t){let n=/* @__PURE__ */ W(vB,e.track);if(!n.success)return null;let r=nB.has(t),i=e.keyframes.flatMap(e=>tV(e,r)??[]).toSorted((e,t)=>e.time-t.time);return{operation:n.output.keyframeOperation??`SET`,keyframes:i}}function rV(e,t){let n={};for(let[r,i]of CB(e)){let e=t(i),a=e&&nV(e,r);a&&(n[r]=a)}return n}const iV=/* @__PURE__ */ L({timelineDuration:/* @__PURE__ */ B(/* @__PURE__ */ fd([/* @__PURE__ */ id(),/* @__PURE__ */ R()])),videoPlayback:/* @__PURE__ */ B(/* @__PURE__ */ L({autoplay:/* @__PURE__ */ B(/* @__PURE__ */ ad()),mediaLoop:/* @__PURE__ */ B(/* @__PURE__ */ ad()),muted:/* @__PURE__ */ B(/* @__PURE__ */ ad())}))});function aV(e){let t=/* @__PURE__ */ W(iV,e);if(!t.success)return null;let{timelineDuration:n,videoPlayback:r}=t.output;return n===void 0&&!r?null:{duration:n===void 0?rI.duration:Number(n)/1e6,autoplay:r?.autoplay??rI.autoplay,loop:r?.mediaLoop??rI.loop,muted:r?.muted??rI.muted}}function oV(e,t,n){return t===0&&n===0?e:Cc(e,1,0,0,1,t,n)}function sV(e,t,n){let r=[...e.fillGeometry??[],...e.strokeGeometry??[]],i=r.length>0?_o(r):null,a=i?.x??0,o=i?.y??0,s=i?i.x+i.width:t,c=i?i.y+i.height:n;for(let t of e.derivedTextGlyphs??[]){let e=t.fontSize||0;a=Math.min(a,t.x-e*.25),o=Math.min(o,t.y-e),s=Math.max(s,t.x+e),c=Math.max(c,t.y+e*.35)}return{left:Math.max(0,-a+ +(a<0)),top:Math.max(0,-o+ +(o<0)),right:Math.max(0,s-t+ +(s>t)),bottom:Math.max(0,c-n+ +(c>n))}}function cV(e,t,n){e.strokeGeometry&&e.strokeGeometry.length>0&&(e.strokeGeometry=oV(e.strokeGeometry,t,n)),e.fillGeometry&&e.fillGeometry.length>0&&(e.fillGeometry=oV(e.fillGeometry,t,n)),e.derivedTextGlyphs?.length&&(e.derivedTextGlyphs=e.derivedTextGlyphs.map(e=>({...e,x:e.x+t,y:e.y+n})))}function lV(e,t){if(e.nodeType!==`TEXT`||!t)return;e.textPathData=t;let n=e.width??0,r=e.height??0;e.textPathBox={x:0,y:0,width:n,height:r};let i=sV(e,n,r);if(i.left===0&&i.top===0&&i.right===0&&i.bottom===0)return;let a=i.left,o=i.top;e.x=(e.x??0)-a,e.y=(e.y??0)-o,e.width=n+i.left+i.right,e.height=r+i.top+i.bottom,(a!==0||o!==0)&&(e.textPathBox={x:a,y:o,width:n,height:r},cV(e,a,o))}const{boundVariables:uV,exportSettings:dV,libraryLayer:fV,librarySource:pV,textPathBox:mV}=K,hV={PNG:`png`,JPEG:`jpg`,SVG:`svg`,PDF:`pdf`};function gV(e,t){return t.decode(e.pluginData?.find(e=>e.pluginID===`open-pencil`&&e.key===t.key)?.value)}function _V(e){let t=gV(e,uV)??{},n=t=>{if(aa(t))return e.effects!==void 0;let n=ea(t)?.list;return n===`fills`?e.fillPaints!==void 0:n===`strokes`&&e.strokePaints!==void 0};t=Object.fromEntries(Object.entries(t).filter(([e])=>!n(e)));for(let n of nz(e)){let r=yz(n)??(e.styleType===`TEXT`?SR(n):void 0);r?t={...li(t,xR(n,e.styleType===`TEXT`)),[r.field]:r.variableId}:n.variableField&&!TR(n.variableData?.dataType)&&(t=li(t,xR(n,e.styleType===`TEXT`)))}return e.fillPaints?.forEach((e,n)=>{let r=sL(e.colorVar)?.value?.alias?.guid;r&&(t[`fills/${n}/color`]=Z(r))}),e.strokePaints?.forEach((e,n)=>{let r=sL(e.colorVar)?.value?.alias?.guid;r&&(t[`strokes/${n}/color`]=Z(r))}),e.effects&&Object.assign(t,function(e){return Object.fromEntries(uR(e).map(({field:e,guid:t})=>[e,Z(t)]))}(e.effects)),t}function vV(e){return gV(e,dV)||(e.exportSettings??[]).flatMap(e=>{var t;let n=/* @__PURE__ */ W(SV,e);if(!n.success)return[];let r=typeof(t=n.output.imageType)==`string`?hV[t]??null:t===0?`png`:t===1?`jpg`:t===2?`svg`:t===3?`pdf`:null;return r?[CV(n.output,r)]:[]})}function yV(e,t){let n=typeof t==`number`?e[t]:t;return e.find(e=>e===n)}const bV=[`CONTENT_SCALE`,`CONTENT_WIDTH`,`CONTENT_HEIGHT`],xV=[`IF_NEEDED`,`ALWAYS`],SV=/* @__PURE__ */ L({imageType:/* @__PURE__ */ pd(),suffix:/* @__PURE__ */ B(/* @__PURE__ */ H()),constraint:/* @__PURE__ */ B(/* @__PURE__ */ L({type:/* @__PURE__ */ pd(),value:/* @__PURE__ */ B(/* @__PURE__ */ U(/* @__PURE__ */ R(),/* @__PURE__ */ hu()))})),contentsOnly:/* @__PURE__ */ B(/* @__PURE__ */ ad()),useAbsoluteBounds:/* @__PURE__ */ B(/* @__PURE__ */ ad()),colorProfile:/* @__PURE__ */ B(/* @__PURE__ */ pd()),svgOutlineText:/* @__PURE__ */ B(/* @__PURE__ */ ad()),svgIDMode:/* @__PURE__ */ B(/* @__PURE__ */ pd()),svgForceStrokeMasks:/* @__PURE__ */ B(/* @__PURE__ */ ad())});function CV(e,t){let n=yV(bV,e.constraint?.type)??`CONTENT_SCALE`,r=e.constraint?.value,i=yV(xV,e.svgIDMode),a=n!==`CONTENT_SCALE`&&r!==void 0;return ap({scale:n===`CONTENT_SCALE`&&r!==void 0?op(r):1,format:t,size:a?{type:n===`CONTENT_WIDTH`?`WIDTH`:`HEIGHT`,value:r}:void 0,suffix:e.suffix,contentsOnly:e.contentsOnly,useAbsoluteBounds:e.useAbsoluteBounds,colorProfile:yV(sf,e.colorProfile),svgOutlineText:e.svgOutlineText,svgIdAttribute:i===void 0?void 0:i===`ALWAYS`,svgSimplifyStroke:e.svgForceStrokeMasks===void 0?void 0:!e.svgForceStrokeMasks})}function wV(e){return(e.pluginData??[]).map(e=>({pluginId:e.pluginID,key:e.key,value:e.value}))}function TV(e){let t=/* @__PURE__ */ new Map;for(let n of e.getAllNodes()){if(n.sharedStyleType===null||!n.source.id)continue;let e=iL(n);typeof e.key==`string`&&t.set(n.source.id,{assetRef:{key:e.key,...typeof e.version==`string`?{version:e.version}:{}}})}return t}function EV(e,t){return e.styleReferences??=TV(e.graph),e.styleReferences.get(t)??{guid:function(e,t){e.styleNodeIds||=new Map([...f6(e.graph)].map(([e,t])=>[e,t.id]));let n=e.styleNodeIds.get(t);return(n?e.nodeIdToGuid?.get(n):void 0)??e.nodeIdToGuid?.get(t)??vF(t)}(e,t)}}function eH(e,t,n,r){return tH(e,n,t.boundVariables[r])}function tH(e,t,n){if(!n){if(!t.colorVar)return t;let{colorVar:e,...n}=t;return n}return{...t,colorVar:{dataType:`ALIAS`,resolvedDataType:`COLOR`,value:{alias:gz(e.graph,n,e.varIdToGuid)}}}}function nH(e,t){return t.fills.map((n,r)=>eH(e,t,e.fillToKiwiPaint(n),`fills/${r}/color`))}const rH={DROP_SHADOW:`DROP_SHADOW`,INNER_SHADOW:`INNER_SHADOW`,LAYER_BLUR:`FOREGROUND_BLUR`,BACKGROUND_BLUR:`BACKGROUND_BLUR`,FOREGROUND_BLUR:`FOREGROUND_BLUR`,GLASS:`GLASS`,NOISE:`NOISE`,TEXTURE:`GRAIN`,SHADER:`CUSTOM`};function iH(e){let t=e?.dataType===`ALIAS`?e.value?.alias?.guid:void 0;return t&&Z(t)}function aH(e,t=[]){let n=t.map(fI);if(e===`CUSTOM_CUBIC`&&n.length>=4){let[e,t,r,i]=n;return{easing:`CUSTOM_CUBIC`,bezier:{x1:e,y1:t,x2:r,y2:i}}}if(e===`CUSTOM_SPRING`&&n.length>=3){let[e,t,r]=n;return{easing:`CUSTOM_SPRING`,spring:{stiffness:t,damping:r,mass:e,type:`PHYSICAL`}}}return e&&function(e){return uf.includes(e)}(e)&&!e.startsWith(`CUSTOM_`)?sE(e):sE(`OUT_CUBIC`)}const oH=[`transitionDurationVar`,`easingVar`,`transitionTimeoutVar`];function sH(e){return typeof e==`object`&&!!e}function cH(e){if(sH(e)&&sH(e.value)&&sH(e.value.alias))return e.value.alias}function lH(e){let t=[],n=[e.prototypeInteractions,e.objectAnimations].filter(Array.isArray).flat();for(let e of n){if(!sH(e))continue;let n=[e.event,...Array.isArray(e.actions)?e.actions:[]];for(let e of n)if(sH(e))for(let n of oH){let r=cH(e[n]);r&&t.push(r)}}return t}const uH=/* @__PURE__ */ L({transitionNodeID:iB,animationType:/* @__PURE__ */ V(aI),animationPhase:/* @__PURE__ */ B(/* @__PURE__ */ V([`IN`,`OUT`]),`IN`),transitionDuration:/* @__PURE__ */ B(/* @__PURE__ */ R(),0),easingType:/* @__PURE__ */ B(/* @__PURE__ */ H()),easingFunction:/* @__PURE__ */ B(/* @__PURE__ */ I(/* @__PURE__ */ R())),transitionDurationVar:/* @__PURE__ */ B(aB),easingVar:/* @__PURE__ */ B(aB)}),dH=/* @__PURE__ */ L({isDeleted:/* @__PURE__ */ B(/* @__PURE__ */ ad()),event:/* @__PURE__ */ B(/* @__PURE__ */ L({interactionType:/* @__PURE__ */ B(/* @__PURE__ */ H())})),actions:/* @__PURE__ */ I(/* @__PURE__ */ pd())});function fH(e,t,n){if(!Array.isArray(t.objectAnimations))return;let r=0;for(let i of t.objectAnimations){let t=/* @__PURE__ */ W(dH,i);if(!t.success||t.output.isDeleted)continue;let a=(t.output.event?.interactionType??`ON_CLICK`)===`ON_CLICK`;for(let[i,o]of t.output.actions.entries()){let t=/* @__PURE__ */ W(uH,o);if(!t.success)continue;let s=n(Z(t.output.transitionNodeID));if(!s)continue;let c=iH(t.output.transitionDurationVar),l=iH(t.output.easingVar),u={style:t.output.animationType,phase:t.output.animationPhase,trigger:i===0&&a?`ON_CLICK`:`AFTER_PREVIOUS`,duration:fI(t.output.transitionDuration),easing:aH(t.output.easingType,t.output.easingFunction),...c&&{durationVariableId:c},...l&&{easingVariableId:l},order:r++};e.updateNode(s,{animation:u})}}}const pH=/* @__PURE__ */ L({type:/* @__PURE__ */ B(/* @__PURE__ */ H()),text:/* @__PURE__ */ B(/* @__PURE__ */ H()),children:/* @__PURE__ */ B(/* @__PURE__ */ I(/* @__PURE__ */ sd(()=>pH)))}),mH=/* @__PURE__ */ U(/* @__PURE__ */ H(),/* @__PURE__ */ wu(),/* @__PURE__ */ z({root:pH}));function hH(e){return e.type===`linebreak`?`
`:e.text??(e.children??[]).map(hH).join(``)}function gH(e){return(e.children??[]).flatMap(e=>{if(e.type===`list`)return gH(e);let[t,n]=sh(e.children??[],({type:e})=>e===`list`);if(t.length===0)return[hH(e)];let r=n.map(hH).join(``);return[...r?[r]:[],...t.flatMap(gH)]})}const _H=/* @__PURE__ */ L({id:/* @__PURE__ */ B(iB),isDeleted:/* @__PURE__ */ B(/* @__PURE__ */ ad()),event:/* @__PURE__ */ L({interactionType:/* @__PURE__ */ V([`ON_CLICK`,`AFTER_TIMEOUT`]),transitionTimeout:/* @__PURE__ */ B(/* @__PURE__ */ R(),0),transitionTimeoutVar:/* @__PURE__ */ B(aB)}),actions:/* @__PURE__ */ U(/* @__PURE__ */ I(/* @__PURE__ */ L({navigationType:/* @__PURE__ */ cd(`NAVIGATE`),transitionType:/* @__PURE__ */ V([`INSTANT_TRANSITION`,...iI]),transitionDuration:/* @__PURE__ */ B(/* @__PURE__ */ R(),0),easingType:/* @__PURE__ */ B(/* @__PURE__ */ H(),`OUT_CUBIC`),easingFunction:/* @__PURE__ */ B(/* @__PURE__ */ I(/* @__PURE__ */ R())),transitionDurationVar:/* @__PURE__ */ B(aB),easingVar:/* @__PURE__ */ B(aB)})),/* @__PURE__ */ vu(1))});function vH(e){if(Array.isArray(e))for(let[t,n]of e.entries()){let e=/* @__PURE__ */ W(_H,n);if(e.success&&!e.output.isDeleted)return{index:t,record:e.output}}}function yH(e){if(e.interactionType===`ON_CLICK`)return{type:`ON_CLICK`};let t=iH(e.transitionTimeoutVar);return{type:`AFTER_DELAY`,delay:fI(e.transitionTimeout),...t&&{delayVariableId:t}}}function bH(e){let t=vH(e.prototypeInteractions)?.record;if(!t)return null;let[n]=t.actions,r=iH(n.transitionDurationVar),i=iH(n.easingVar);return{style:n.transitionType===`INSTANT_TRANSITION`?`NONE`:n.transitionType,duration:fI(n.transitionDuration),easing:aH(n.easingType,n.easingFunction),...r&&{durationVariableId:r},...i&&{easingVariableId:i},timing:yH(t.event)}}const xH=/* @__PURE__ */ z({status:/* @__PURE__ */ nd(/* @__PURE__ */ V([`NONE`,`BUILD`,`COMPLETED`]),`NONE`)});function SH(e){let t=function(e){let t=/* @__PURE__ */ W(xH,e.sectionStatusInfo),n=t.success?t.output.status:`NONE`;return n===`BUILD`?`READY_FOR_DEV`:n===`COMPLETED`?`COMPLETED`:null}(e),n=gV(e,K.status)??null;return n!==null&&(n===sI.READY_FOR_DEV?`READY_FOR_DEV`:n===sI.COMPLETED?`COMPLETED`:null)===t?n:t?sI[t]:null}const CH=[`fontSize`,`fontName`,`lineHeight`,`letterSpacing`,`textDecoration`,`textCase`,`paragraphSpacing`,`paragraphIndent`,`listSpacing`,`leadingTrim`];function wH(e,t,n){if(t?.guid)return e.get(Z(t.guid));if(!t?.assetRef||!n)return;let{key:r,version:i}=t.assetRef,a=(i?n.get(`${r}@${i}`):void 0)??n.get(r);return a?e.get(a):void 0}function TH(e){let t=/* @__PURE__ */ new Map;for(let n of e)if(n.guid&&typeof n.key==`string`){let e=Z(n.guid);t.set(n.key,e),typeof n.version==`string`&&t.set(`${n.key}@${n.version}`,e)}return t}function EH(e){let t={textDecoration:e.textDecoration};for(let n of CH)e[n]!==void 0&&Object.assign(t,{[n]:e[n]});return t}function eU(e,t,n){let r=wH(e,t.styleIdForFill,n);r?.styleType===`FILL`&&r.fillPaints&&(t.fillPaints=r.fillPaints)}function tU(e,t,n){let r=wH(e,t.styleIdForEffect,n);r?.styleType===`EFFECT`&&r.effects&&(t.effects=r.effects);let i=wH(e,t.styleIdForGrid,n);i?.styleType===`GRID`&&i.layoutGrids&&(t.layoutGrids=i.layoutGrids)}function nU(e,t,n){eU(e,t,n),function(e,t,n){let r=wH(e,t.styleIdForStrokeFill,n);r?.styleType===`FILL`&&r.fillPaints&&(t.strokePaints=r.fillPaints)}(e,t,n),tU(e,t,n),function(e,t,n){let r=wH(e,t.styleIdForText,n);r?.type===`TEXT`&&r.styleType===`TEXT`&&Object.assign(t,EH(r))}(e,t,n)}function rU(e){if(!e||typeof e!=`object`||!(`guid`in e))return null;let t=e.guid;return!t||typeof t!=`object`||_F(t)?null:Z(t)}function iU(e,t){let n=e.derivedTextData?.fontMetaData?.find(({key:e})=>e.family===t.family&&e.style===t.style);if(n?.fontWeight!==void 0)return{fontWeight:n.fontWeight,italic:n.fontStyle===`ITALIC`};let{weight:r,italic:i}=dI(t.style);return{fontWeight:r,italic:i}}function aU(e){switch(e){case`UNDERLINE`:return`UNDERLINE`;case`STRIKETHROUGH`:return`STRIKETHROUGH`;default:return`NONE`}}const oU={value:100,units:`PERCENT`};function sU(e){return e?.units===oU.units&&e.value===oU.value}function cU(e){return!e||sU(e)?null:e.units===`PIXELS`?fs(e.value):e.units===`PERCENT`?ps(e.value):e.units===`RAW`?ps(e.value*100):null}function lU(e){return e?e.units===`PIXELS`?fs(e.value):ps(e.value):us}const uU=/* @__PURE__ */ new Set([`ORIGINAL`,`UPPER`,`LOWER`,`TITLE`,`SMALL_CAPS`,`SMALL_CAPS_FORCED`]);function dU(e){if(!e||typeof e!=`object`)return;let t=e;if(typeof t.url==`string`&&t.url!==``)return{type:`URL`,value:t.url};if(t.guid&&!_F(t.guid))return{type:`NODE`,value:Z(t.guid)}}function fU(e){let t={};return e.fillPaints?.forEach((e,n)=>{let r=e.colorVar?.value?.alias?.guid;r&&(t[`fills/${n}/color`]=Z(r))}),t}function pU(e,t,n){uU.has(t.textCase)&&(e.textCase=t.textCase);let r=dU(t.hyperlink);r&&(e.hyperlink=r);for(let[r,i]of[[`textStyleId`,`styleIdForText`],[`fillStyleId`,`styleIdForFill`]]){if(t[i]===void 0)continue;let a=rU(t[i]);a!==rU(n[i])&&(e[r]=a)}let i={...gV(n,K.textRunBindings)?.[String(t.styleID)],...hz(t),...fU(t)};pi(i)||(e.boundVariables=i)}function mU(e,t){let n=t.textDecoration;if(n&&(e.textDecoration=aU(n)),t.textDecorationStyle&&(e.textDecorationStyle=t.textDecorationStyle),t.textDecorationThickness&&(e.textDecorationThickness=t.textDecorationThickness.value??null),t.textDecorationSkipInk!==void 0&&(e.textDecorationSkipInk=t.textDecorationSkipInk),t.textUnderlineOffset&&(e.textUnderlineOffset=t.textUnderlineOffset.value??null),t.textDecorationFillPaints){let n=CL(t.textDecorationFillPaints);n.length>0&&(e.textDecorationFills=n)}}function hU(e,t){let n={};if(e.fontName){n.fontFamily=e.fontName.family;let r=iU(t,e.fontName);n.fontWeight=r.fontWeight,n.italic=r.italic,n.fontStyle=e.fontName.style||null}e.fontSize!==void 0&&(n.fontSize=e.fontSize);let r=EI(e);r.length>0&&(n.fontVariations=r),e.detachOpticalSizeFromFontSize!==void 0&&(n.opticalSizeFromFontSize=!e.detachOpticalSizeFromFontSize);let i=wI(e);return i.length>0&&(n.fontFeatures=i),e.letterSpacing&&(n.letterSpacing=lU(e.letterSpacing)),e.lineHeight&&(n.lineHeight=cU(e.lineHeight)),mU(n,e),e.fillPaints&&(n.fills=CL(e.fillPaints)),pU(n,e,t),n}function gU(e,t){let n=/* @__PURE__ */ new Map;for(let r of e){let e=r.styleID;if(e===void 0||e===0)continue;let i=hU(r,t);Object.keys(i).length>0&&n.set(e,i)}return n}function _U(e,t){let n=[],r=e[0],i=0;for(let a=1;a<=e.length;a++)if(a===e.length||e[a]!==r){let o=t.get(r);o&&n.push({start:i,length:a-i,style:o}),a<e.length&&(r=e[a],i=a)}return n}function vU(e){let t=e.textData,n=dU(e.hyperlink),r=t?.characters.length??0,i=gU(t?.styleOverrideTable??[],e),a=n?function(e,t,n,r){for(let e of n.values())e.hyperlink??=r;return n.set(0,{hyperlink:r}),Array.from({length:t},(t,n)=>e[n]??0)}(t?.characterStyleIDs??[],r,i,n):t?.characterStyleIDs??[];return a.length===0||i.size===0?[]:_U(a,i)}function yU(e,t=[]){if(!e)return[];let n=new Map(t.map(e=>[e.styleID,e])),r=e.map(e=>{let t=e.lineType===`ORDERED_LIST`?`ORDERED`:e.lineType===`UNORDERED_LIST`?`UNORDERED`:e.lineType===`CHECKLIST`?`CHECKLIST`:`NONE`,r={listType:t,indentation:e.indentationLevel??0,...t===`CHECKLIST`&&e.isLineChecked?{checked:!0}:{}};r.listType!==`NONE`&&(r=function(e,t){return e.listType===`NONE`?{...e,indentation:Math.max(0,Math.min(5,Math.round(t)))}:{...e,indentation:function(e){return Math.max(1,Math.min(5,Math.round(e)))}(t)}}(r,r.indentation));let i=e.styleId?n.get(e.styleId):void 0;for(let e of h3){let t=i?.[e];t!==void 0&&(r=_3(r,e,t))}return r});return v3(r,r.length)}function bU(e,t){return SU(e,t).network}function xU(e){if(!e?.fillPaints)return{};let t=CL(e.fillPaints),n=rU(e.styleIdForFill);return n?{fills:t,fillStyleId:n}:{fills:t}}function SU(e,t){let n=new DataView(e.buffer,e.byteOffset,e.byteLength),r=0,i=n.getUint32(r,!0);r+=4;let a=n.getUint32(r,!0);r+=4;let o=n.getUint32(r,!0);r+=4;let s=/* @__PURE__ */ new Map;for(let e of t??[])s.set(e.styleID,e);let c=[];for(let e=0;e<i;e++){let e=n.getUint32(r,!0);r+=4;let t=n.getFloat32(r,!0);r+=4;let i=n.getFloat32(r,!0);r+=4;let a=s.get(e),o={x:t,y:i,handleMirroring:a?.handleMirroring??`NONE`};a?.strokeCap&&(o.strokeCap=a.strokeCap),a?.strokeJoin&&(o.strokeJoin=a.strokeJoin),a?.cornerRadius!==void 0&&(o.cornerRadius=a.cornerRadius),c.push(o)}let l=[],u=[];for(let e=0;e<a;e++){u.push(n.getUint32(r,!0)),r+=4;let e=n.getUint32(r,!0);r+=4;let t=n.getFloat32(r,!0);r+=4;let i=n.getFloat32(r,!0);r+=4;let a=n.getUint32(r,!0);r+=4;let o=n.getFloat32(r,!0);r+=4;let s=n.getFloat32(r,!0);r+=4,l.push({start:e,end:a,tangentStart:{x:t,y:i},tangentEnd:{x:o,y:s}})}let d=[];for(let e=0;e<o;e++){let e=n.getUint32(r,!0),t=(e&1)==1?`NONZERO`:`EVENODD`,i=s.get(e>>>1);r+=4;let a=n.getUint32(r,!0);r+=4;let o=[];for(let e=0;e<a;e++){let e=n.getUint32(r,!0);r+=4;let t=[];for(let i=0;i<e;i++)t.push(n.getUint32(r,!0)),r+=4;o.push(t)}d.push({windingRule:t,loops:o,...xU(i)})}return{network:{vertices:c,segments:l,regions:d},segmentStyles:u}}const CU=33554431;function wU(e){let{segmentStyles:t}=SU(e),n=t.findIndex(e=>(e&CU)==CU);return Math.max(n,0)}function TU(e){return e===`ODD`||e===`EVENODD`?`EVENODD`:`NONZERO`}function EU(e,t){let n=t?.regions??[];return e.length===n.length?e.map((e,t)=>({...e,windingRule:n[t].windingRule})):e.length===1&&n.length>0&&n.every(e=>e.windingRule===n[0].windingRule)?[{...e[0],windingRule:n[0].windingRule}]:e}function eW(e,t){let n=e.vectorData;if(n?.vectorNetworkBlob===void 0)return null;let r=n.vectorNetworkBlob;if(r<0||r>=t.length)return null;try{let i=bU(t[r],n.styleOverrideTable),a=n.normalizedSize,o=e.size?.x??0,s=e.size?.y??0,c=a&&a.x>0&&o>0?o/a.x:1,l=a&&a.y>0&&s>0?s/a.y:1;if(c!==1||l!==1){for(let e of i.vertices)e.x*=c,e.y*=l;for(let e of i.segments)e.tangentStart={x:e.tangentStart.x*c,y:e.tangentStart.y*l},e.tangentEnd={x:e.tangentEnd.x*c,y:e.tangentEnd.y*l}}return i}catch{return null}}function tW(e,t){if(!e||e.length===0)return[];let n=[];for(let r of e){if(r.commandsBlob===void 0||r.commandsBlob<0||r.commandsBlob>=t.length)continue;let e=t[r.commandsBlob];e.length!==0&&n.push({windingRule:TU(r.windingRule),commandsBlob:e})}return n}function nW(e){let t={},n=e.variableModeBySetMap;for(let e of n?.entries??[]){let n=e.variableSetID?.guid,r=e.variableModeID;n&&r&&(t[Z(n)]=Z(r))}return t}const rW={DOCUMENT:`DOCUMENT`,VARIABLE:`VARIABLE`,CANVAS:`CANVAS`,FRAME:`FRAME`,RECTANGLE:`RECTANGLE`,ROUNDED_RECTANGLE:`ROUNDED_RECTANGLE`,ELLIPSE:`ELLIPSE`,TEXT:`TEXT`,LINE:`LINE`,STAR:`STAR`,REGULAR_POLYGON:`POLYGON`,VECTOR:`VECTOR`,BOOLEAN_OPERATION:`BOOLEAN_OPERATION`,GROUP:`GROUP`,SECTION:`SECTION`,COMPONENT:`COMPONENT`,COMPONENT_SET:`COMPONENT_SET`,INSTANCE:`INSTANCE`,SYMBOL:`COMPONENT`,CONNECTOR:`CONNECTOR`,SHAPE_WITH_TEXT:`SHAPE_WITH_TEXT`,STICKY:`STICKY`,SLIDE:`SLIDE`,SLIDE_ROW:`SLIDE_ROW`,SLIDE_GRID:`SLIDE_GRID`,CODE_COMPONENT:`CODE_COMPONENT`,TEXT_PATH:`TEXT`};function iW(e){return e?rW[e]??`RECTANGLE`:`RECTANGLE`}function aW(e){if(e.type!==`BOOLEAN_OPERATION`)return;let t=e.booleanOperation;switch(t){case`SUBTRACT`:case`INTERSECT`:return t;case`EXCLUDE`:case`XOR`:return`EXCLUDE`;default:return`UNION`}}function oW(e){switch(e){case`HORIZONTAL`:return`HORIZONTAL`;case`VERTICAL`:return`VERTICAL`;default:return`NONE`}}function sW(e){switch(e){case`RESIZE_TO_FIT`:case`RESIZE_TO_FIT_WITH_IMPLICIT_SIZE`:return`HUG`;default:return`FIXED`}}function cW(e){switch(e){case`CENTER`:return`CENTER`;case`MAX`:return`MAX`;case`SPACE_BETWEEN`:case`SPACE_EVENLY`:return`SPACE_BETWEEN`;default:return`MIN`}}function lW(e){switch(e){case`CENTER`:return`CENTER`;case`MAX`:return`MAX`;case`STRETCH`:return`STRETCH`;case`BASELINE`:return`BASELINE`;default:return`MIN`}}function uW(e){switch(e){case`MIN`:return`MIN`;case`CENTER`:return`CENTER`;case`MAX`:return`MAX`;case`STRETCH`:return`STRETCH`;case`BASELINE`:return`BASELINE`;default:return`AUTO`}}function dW(e){switch(e){case`CENTER`:return`CENTER`;case`MAX`:return`MAX`;case`STRETCH`:return`STRETCH`;case`SCALE`:return`SCALE`;default:return`MIN`}}function fW(e){return e===void 0?100:Number.isFinite(e)?e:0}function pW(e){return e!==void 0&&Number.isFinite(e)?e:0}function mW(e){let t=fW(e.size?.x),n=fW(e.size?.y),r=e.transform,i=pW(r?.m02),a=pW(r?.m12),o=0,s=!1,c=iW(e.type);if(r&&[r.m00,r.m01,r.m10,r.m11].every(Number.isFinite)&&c!==`DOCUMENT`&&c!==`VARIABLE`){let e=r;e.m00*e.m11-e.m01*e.m10<0&&(s=!0),o=Math.atan2(e.m10,s?e.m11:e.m00)*(180/Math.PI);let l=ic({type:c,x:0,y:0,width:t,height:n,rotation:o,flipX:s,flipY:!1});i-=l[2],a-=l[5]}return{x:i,y:a,width:t,height:n,rotation:o,flipX:s,flipY:!1}}function hW(e){return{cornerRadius:e.cornerRadius??0,topLeftRadius:e.rectangleTopLeftCornerRadius??e.cornerRadius??0,topRightRadius:e.rectangleTopRightCornerRadius??e.cornerRadius??0,bottomRightRadius:e.rectangleBottomRightCornerRadius??e.cornerRadius??0,bottomLeftRadius:e.rectangleBottomLeftCornerRadius??e.cornerRadius??0,independentCorners:e.rectangleCornerRadiiIndependent??!1,cornerSmoothing:e.cornerSmoothing??0}}function gW(e){let t={};return e.count!==void 0&&(t.pointCount=lh(e.count,vh.min,vh.max)),e.starInnerScale!==void 0&&Number.isFinite(e.starInnerScale)&&(t.starInnerRadius=lh(e.starInnerScale,0,1)),t}function _W(e){if(!e.lineHeight||sU(e.lineHeight))return null;let t=e.derivedTextData?.baselines?.[0];return e.lineHeight.units===`PIXELS`&&t!==void 0&&Number.isFinite(t.lineHeight)&&t.lineHeight<e.lineHeight.value&&!function(e,t,n){let r=new Set((e.textData?.styleOverrideTable??[]).filter(e=>e.lineHeight).map(e=>e.styleID));return(e.textData?.characterStyleIDs??[]).slice(t,n).some(e=>e!==0&&r.has(e))}(e,t.firstCharacter,t.endCharacter)?fs(t.lineHeight):cU(e.lineHeight)}function vW(e,t){let n=e.fontName?iU(e,e.fontName):{fontWeight:400,italic:!1};return{text:e.textData?.characters??``,fontSize:e.fontSize??14,fontFamily:e.fontName?.family??`Inter`,fontWeight:n.fontWeight,italic:n.italic,fontStyle:e.fontName?.style||null,textAlignHorizontal:e.textAlignHorizontal??`LEFT`,textAlignVertical:e.textAlignVertical??`TOP`,textAutoResize:wW(e),textCase:e.textCase??`ORIGINAL`,textDecoration:aU(e.textDecoration),textDecorationStyle:e.textDecorationStyle??`SOLID`,textDecorationThickness:e.textDecorationThickness?.value??null,textDecorationFills:CL(e.textDecorationFillPaints),textDecorationSkipInk:e.textDecorationSkipInk??!0,textUnderlineOffset:e.textUnderlineOffset?.value??null,leadingTrim:e.leadingTrim??`NONE`,lineHeight:_W(e),letterSpacing:lU(e.letterSpacing),maxLines:e.maxLines??null,textParagraphs:yU(e.textData?.lines,e.textData?.styleOverrideTable),listSpacing:e.listSpacing??0,paragraphSpacing:e.paragraphSpacing??0,paragraphIndent:e.paragraphIndent??0,hangingList:e.hangingList??!1,styleRuns:vU(e),fontVariations:EI(e),opticalSizeFromFontSize:e.detachOpticalSizeFromFontSize!==!0,fontFeatures:wI(e),textTruncation:e.textTruncation===`ENDING`?`ENDING`:`DISABLED`,textDirection:gV(e,K.textDirection)??`AUTO`,...function(e,t){let n=e.derivedTextData?.layoutSize;return{derivedLayout:n?{width:n.x,height:n.y}:null,derivedTextHeight:e.textAutoResize===`HEIGHT`||e.textAutoResize===`WIDTH_AND_HEIGHT`?null:yW(e),derivedTextGlyphs:bI(e.derivedTextData,t,e.textData?.characters??``)}}(e,t)}}function yW(e){let t=e.derivedTextData?.baselines??[];if(t.length===0)return null;let n=t.map(e=>e.lineY??e.position.y-e.lineAscent);return ig(t.map((e,t)=>n[t]+e.lineHeight))-ag(n)}function bW(e,t,n,r){let i=n===`HUG`||r===`HUG`,a=(e.fillPaints?.some(e=>e.visible!==!1)??!1)||(e.strokePaints?.some(e=>e.visible!==!1)??!1);if(t===`NONE`||!i||!a)return;let{x:o,y:s,width:c,height:l}=mW(e);return{x:o,y:s,width:c,height:l}}function xW(e,t){let n=e?.value?.[t];return typeof n==`number`&&Number.isFinite(n)&&n>0?n:null}function SW(e,t){let n=e?.value?.[t];return typeof n==`number`&&Number.isFinite(n)&&n>=0?n:null}function CW(e){let t=e.targetAspectRatio?.value;return!t||!Number.isFinite(t.x)||!Number.isFinite(t.y)?null:{x:t.x,y:t.y}}function wW(e){return e.textAutoResize??`NONE`}function TW(e){let t=iW(e.type);return t===`DOCUMENT`||t===`VARIABLE`||iW(e.type)===`GROUP`||iG(e)?null:T1({type:t,targetAspectRatio:CW(e),textAutoResize:wW(e)})}function EW(e){var t;let n=oW(e.stackMode),r=e.stackPrimarySizing===void 0&&(n===`HORIZONTAL`||n===`VERTICAL`)?`HUG`:sW(e.stackPrimarySizing),i=sW(e.stackCounterSizing),a=bW(e,n,r,i);return{layoutMode:n,itemSpacing:e.stackSpacing??0,...(t=e.stackPadding??0,{paddingTop:e.stackVerticalPadding??t,paddingBottom:e.stackPaddingBottom??t,paddingLeft:e.stackHorizontalPadding??t,paddingRight:e.stackPaddingRight??t}),primaryAxisSizing:r,counterAxisSizing:i,primaryAxisAlign:cW(e.stackPrimaryAlignItems??e.stackJustify),counterAxisAlign:lW(e.stackCounterAlignItems??e.stackCounterAlign),layoutWrap:e.stackWrap===`WRAP`?`WRAP`:`NO_WRAP`,counterAxisSpacing:Number.isNaN(e.stackCounterSpacing)?null:e.stackCounterSpacing??0,layoutPositioning:e.stackPositioning===`ABSOLUTE`?`ABSOLUTE`:`AUTO`,layoutGrow:e.stackChildPrimaryGrow??0,layoutAlignSelf:uW(e.stackChildAlignSelf),counterAxisAlignContent:e.stackCounterAlignContent===`SPACE_BETWEEN`?`SPACE_BETWEEN`:`AUTO`,itemReverseZIndex:e.stackReverseZIndex??!1,strokesIncludedInLayout:e.strokesIncludedInLayout??!1,layoutDirection:gV(e,K.layoutDirection)??`AUTO`,...a?{derivedLayout:a}:{}}}function eG(e){return e===`FILL`||e===`TEXT`||e===`EFFECT`||e===`GRID`?e:null}function tG(e,t){if(e.type!==`TEXT_PATH`)return null;let n=e.vectorData,r=n?.vectorNetworkBlob,i=n?.normalizedSize;if(typeof r!=`number`||!i||i.x<=0||i.y<=0)return null;let a=t[r],o=e.textPathStart;try{return{network:bU(a,n.styleOverrideTable),normalizedSize:{x:i.x,y:i.y},tValue:o?.tValue??0,forward:o?.forward??!0,startSegment:wU(a)}}catch{return null}}function nG(e,t){var n;let r=eW(e,t),i=e.strokeCap??`NONE`,a=function(e,t){return e.strokeJoin??t?.vertices.find(e=>e.strokeJoin)?.strokeJoin??`MITER`}(e,r);return{vectorNetwork:r,fillGeometry:EU(tW(e.fillGeometry,t),r),strokeGeometry:tW(e.strokeGeometry,t),arcData:(n=e.arcData)?{startingAngle:n.startingAngle??0,endingAngle:n.endingAngle??2*Math.PI,innerRadius:n.innerRadius??0}:null,strokeCap:i,strokeJoin:a,dashPattern:e.dashPattern??[],borderTopWeight:e.borderTopWeight??0,borderRightWeight:e.borderRightWeight??0,borderBottomWeight:e.borderBottomWeight??0,borderLeftWeight:e.borderLeftWeight??0,independentStrokeWeights:e.borderStrokeWeightsIndependent??!1,strokeMiterLimit:e.miterLimit??4}}function rG(e){let t=iW(e.type);return t===`FRAME`&&yG(e)||gV(e,K.nodeType)===`COMPONENT_SET`?`COMPONENT_SET`:t===`FRAME`&&gV(e,K.nodeType)===`SPEC`?`SPEC`:iG(e)?`GROUP`:t}function iG(e){return iW(e.type)===`FRAME`&&e.resizeToFit===!0&&(e.stackMode===void 0||e.stackMode===`NONE`)}const aG=/* @__PURE__ */ new Set([`stackCounterSpacing`]);function oG(e,t,n=`source`){var r,i,a;let o=function(e){let t=(e,t)=>typeof e==`number`&&!Number.isFinite(e)&&!(Number.isNaN(e)&&aG.has(t)),n=e;return Object.keys(n).some(e=>t(n[e],e))?ui(e,t):e}(e),s=rG(o),c=nG(o,t),l=tG(o,t),u={nodeType:s,name:o.name??s,source:n===`source`?function(e,t){return{format:`fig`,id:e.guid?Z(e.guid):null,orderKey:e.parentIndex?.position??null,editedFields:[],fig:{...CG(e,t),...wG(e,t),hiddenSlotAssignments:[],layout:bG(e)}}}(o,t):function(e){let t=ys();return t.fig.layout=bG(e),t}(o),...mW(o),opacity:o.opacity??1,visible:o.visible??!0,locked:o.locked??!1,internalOnly:o.internalOnly===!0||eG(o.styleType)!==null,deletedFrom:(o.ancestorPathBeforeDeletion??[]).map(Z),blendMode:o.blendMode??`PASS_THROUGH`,booleanOperation:aW(o),fills:CL(o.fillPaints),strokes:TL(o.strokePaints,o.strokeWeight,o.strokeAlign,c.strokeCap,c.strokeJoin,o.dashPattern??[]),strokeWeight:o.strokeWeight??1,strokeAlign:wL(o.strokeAlign),effects:nR(o.effects),layoutGrids:(r=o.layoutGrids,Array.isArray(r)?structuredClone(r).filter(yF).map(e=>({...e,color:e.color??{...yo}})):[]),guides:_I(o.guides),fillStyleId:rU(o.styleIdForFill),strokeStyleId:rU(o.styleIdForStrokeFill),textStyleId:rU(o.styleIdForText),effectStyleId:rU(o.styleIdForEffect),gridStyleId:rU(o.styleIdForGrid),sharedStyleType:eG(o.styleType),...hW(o),...gW(o),...vW(o,t),...o.type===`SHAPE_WITH_TEXT`?{shapeWithTextType:typeof(i=o.shapeWithTextType)==`string`&&bF.has(i)?o.shapeWithTextType:`SQUARE`,shapeUserHeight:typeof(a=o.shapeUserHeight)==`number`&&Number.isFinite(a)&&a>0?a:0,shapeTruncates:o.shapeTruncates===!0}:{},horizontalConstraint:dW(o.horizontalConstraint),verticalConstraint:dW(o.verticalConstraint),...EW(o),...c,minWidth:xW(o.minSize,`x`),maxWidth:SW(o.maxSize,`x`),minHeight:xW(o.minSize,`y`),maxHeight:SW(o.maxSize,`y`),targetAspectRatio:CW(o),isMask:o.mask??!1,maskType:o.maskType===`OUTLINE`?`VECTOR`:o.maskType??`ALPHA`,maskIsOutline:o.maskIsOutline??!1,expanded:!0,autoRename:o.autoRename??!0,boundVariables:_V(o),variableAssignmentScales:xz(),variableBindingScales:bz(o),variableModes:nW(o),exportSettings:vV(o),status:SH(o),slide:o.type===`SLIDE`?{skipped:o.isSkippedSlide===!0,notes:function(e){let t=/* @__PURE__ */ W(mH,e);return t.success?gH(t.output.root).join(`
`):``}(o.slideSpeakerNotes),transition:bH(o)}:null,timeline:aV(o),pluginData:wV(o),librarySource:function(e){return gV(e,pV)??null}(o),libraryLayerId:function(e){return gV(e,fV)??null}(o),pluginRelaunchData:(o.pluginRelaunchData??[]).map(e=>({pluginId:e.pluginID,command:e.command,message:e.message,isDeleted:e.isDeleted})),clipsContent:o.frameMaskDisabled===!1&&o.resizeToFit!==!0,componentId:function(e){let t=e.symbolData;return t?.symbolID?Z(t.symbolID):null}(o),componentPropertyDefinitions:s===`INSTANCE`?[]:uG(o),componentPropertyReferences:dG(o),componentPropertyAssignments:function(e){let t=e.componentPropAssignments;return t?.length?Object.fromEntries(t.flatMap(e=>e.defID?[[Z(e.defID),fG(e)]]:[])):{}}(o),componentPropertyValues:mG(o),...vG(o)};lV(u,l);let d=function(e){return gV(e,mV)??null}(o);return d&&u.textPathBox&&(u.textPathBox={x:d.x+u.textPathBox.x,y:d.y+u.textPathBox.y,width:d.width,height:d.height}),u}const sG={VARIANT:`VARIANT`,TEXT:`TEXT`,BOOL:`BOOLEAN`,BOOLEAN:`BOOLEAN`,INSTANCE_SWAP:`INSTANCE_SWAP`,SLOT:`SLOT`};function cG(e){if(!e||typeof e!=`object`)return``;let t=e;return typeof t.boolValue==`boolean`?String(t.boolValue):typeof t.textValue==`string`?t.textValue:t.textValue&&typeof t.textValue==`object`?t.textValue.characters??``:t.guidValue?Z(t.guidValue):``}function lG(e){let t={allowPreferredValuesOnly:e.allowPreferredValuesOnly??!1,displayEmptyByDefault:e.displayByDefault??!1,stretchChildOnInsert:e.stretchChildOnInsert??!1};return e.minChildren!==void 0&&(t.minChildren=e.minChildren),e.maxChildren!==void 0&&(t.maxChildren=e.maxChildren),t}function uG(e){let t=e.componentPropDefs;if(!t?.length)return[];let n=[];for(let r of t){if(!r.id||!r.name)continue;let t=sG[r.type??``]??`VARIANT`,i=e.stateGroupPropertyValueOrders?.find(e=>e.property===r.name)?.values,a={id:Z(r.id),name:r.name,type:t,defaultValue:cG(r.initialValue),variantOptions:t===`VARIANT`?r.preferredValues?.stringValues??i:void 0,preferredValues:t===`INSTANCE_SWAP`||t===`SLOT`?r.preferredValues?.instanceSwapValues?.map(e=>e.key).filter(e=>e!==void 0):void 0};r.description&&(a.description=r.description),t===`SLOT`&&r.slotPropConfig&&(a.slotSettings=lG(r.slotPropConfig)),n.push(a)}return n}function dG(e){let t=e.componentPropRefs;if(!t?.length)return[];let n={0:`VISIBLE`,1:`TEXT`,2:`INSTANCE_SWAP`,4:`SLOT_CONTENT`,VISIBLE:`VISIBLE`,TEXT_DATA:`TEXT`,OVERRIDDEN_SYMBOL_ID:`INSTANCE_SWAP`,SLOT_CONTENT_ID:`SLOT_CONTENT`};return t.flatMap(e=>{let t=n[String(e.componentPropNodeField)];return e.defID&&t&&!e.isDeleted?[{propertyId:Z(e.defID),field:t}]:[]})}function fG(e){if(e.value&&(e.value.boolValue!==void 0||e.value.textValue!==void 0||e.value.guidValue!==void 0))return cG(e.value);let t=e.varValue?.value;return t?.symbolIdValue?.guid?Z(t.symbolIdValue.guid):t?.boolValue===void 0?t?.textValue===void 0?t?.textDataValue?.characters??``:t.textValue:String(t.boolValue)}function pG(e){let t=e.variantPropSpecs;return t?.length?t.filter(e=>!!e.propDefId).map(e=>({propDefId:Z(e.propDefId),value:e.value??``})):[]}function mG(e){let t=pG(e),n=new Map(uG(e).map(e=>[e.id,e.name]));if(t.length>0&&n.size>0){let e={};for(let r of t)e[n.get(r.propDefId)??r.propDefId]=r.value;return e}let r=e.name;return r?.includes(`=`)?xF(r):{}}function hG(e){if(!e||typeof e!=`object`)return null;let t=e;if(typeof t.sessionID!=`number`||typeof t.localID!=`number`)return null;let n={sessionID:t.sessionID,localID:t.localID};return _F(n)?null:Z(n)}function gG(e){return typeof e==`string`?e:null}function _G(e){return typeof e==`boolean`&&e}function vG(e){var t;let n=e.symbolLinks??[];return{componentKey:gG(e.componentKey),sourceLibraryKey:gG(e.sourceLibraryKey),publishId:hG(e.publishID),overrideKey:hG(e.overrideKey),sharedSymbolVersion:gG(e.sharedSymbolVersion),publishedVersion:gG(e.publishedVersion),isPublishable:_G(e.isPublishable),isSymbolPublishable:_G(e.isSymbolPublishable),isExposedInstance:_G(e.propsAreBubbled),symbolDescription:typeof(t=e.symbolDescription)==`string`?t:``,symbolLinks:n.filter(e=>typeof e.uri==`string`).map(e=>({uri:e.uri,displayName:e.displayName,displayText:e.displayText})),variantPropSpecs:pG(e)}}function yG(e){return iW(e.type)===`COMPONENT_SET`||!!e.componentPropDefs?.some(e=>e.type===`VARIANT`)||gV(e,K.nodeType)===`COMPONENT_SET`}function bG(e){return{stackMode:e.stackMode,stackSpacing:e.stackSpacing,stackPadding:e.stackPadding,stackPaddingRight:e.stackPaddingRight,stackPaddingBottom:e.stackPaddingBottom,stackCounterAlign:e.stackCounterAlign,stackJustify:e.stackJustify,stackCounterAlignItems:e.stackCounterAlignItems,stackPrimaryAlignItems:e.stackPrimaryAlignItems,stackPrimarySizing:e.stackPrimarySizing,stackCounterSizing:e.stackCounterSizing,stackVerticalPadding:e.stackVerticalPadding,stackHorizontalPadding:e.stackHorizontalPadding,stackWrap:e.stackWrap,stackPositioning:e.stackPositioning,stackChildPrimaryGrow:e.stackChildPrimaryGrow,stackChildAlignSelf:e.stackChildAlignSelf,stackCounterSpacing:e.stackCounterSpacing,bordersTakeSpace:e.bordersTakeSpace,stackReverseZIndex:e.stackReverseZIndex}}function xG(e,t){if(e instanceof Uint8Array)return e;if(Array.isArray(e))return e.map(e=>xG(e,t));if(!e||typeof e!=`object`)return e;let n={};for(let[r,i]of Object.entries(e))if(pI(r)&&typeof i==`number`){let e=t[i];n[r]=e==null?i:{__openPencilFigmaBlob:e instanceof Uint8Array?e:new Uint8Array(Object.values(e))}}else n[r]=xG(i,t);return n}const SG=/* @__PURE__ */ `styleIdForFill.styleIdForStrokeFill.styleIdForText.styleIdForEffect.styleIdForGrid.styleType.componentPropAssignments.backgroundPaints.layoutGrids.exportSettings.componentPropDefs.componentPropRefs.variantPropSpecs.stateGroupPropertyValueOrders.isStateGroup.version.sourceLibraryKey.userFacingVersion.description.key.sortPosition.detachedSymbolId.documentColorProfile.variableConsumptionMap.variableModeBySetMap.parameterConsumptionMap.editInfo.backgroundColor.blendMode.pageType.isPageDivider.guides.handoffStatusMap.annotationCategories.miterLimit.mask.maskType.maskIsOutline.strokeWeight.strokeJoin.borderStrokeWeightsIndependent.borderTopWeight.borderRightWeight.borderBottomWeight.borderLeftWeight.minSize.maxSize.gridRows.gridColumns.gridRowAnchor.gridColumnAnchor.gridColumnsSizing.gridRowsSizing.gridChildVerticalAlign.gridChildHorizontalAlign.textAutoResize.textAlignHorizontal.textAlignVertical.textData.lineHeight.fontName.fontSize.letterSpacing.textTracking.fontVersion.emojiImageSet.textUserLayoutVersion.textExplicitLayoutVersion.fontVariations.detachOpticalSizeFromFontSize.fontVariantCommonLigatures.fontVariantContextualLigatures.toggledOnOTFeatures.toggledOffOTFeatures.leadingTrim.textDecorationFillPaints.textUnderlineOffset.textDecorationThickness.textDecorationStyle.semanticWeight.semanticItalic.maxLines.textPathStart.derivedTextData.fillPaints.strokePaints.effects.sectionStatusInfo.prototypeStartNodeID.prototypeInteractions.transitionInfo.codeSyntax.lockMode.slideThemeMap.objectAnimations.animationPresets.slideSpeakerNotes.codeObjectType.customToolArtifactRef.isSoftDeleted.brushType.scatterStrokeSettings.vectorOperationVersion.vectorData.fillGeometry.strokeGeometry`.split(`.`);function CG(e,t){let n={};for(let r of SG){let i=e[r];i!==void 0&&(n[r]=xG(i,t))}return{rawSize:e.size?{...e.size}:null,rawTransform:e.transform?{...e.transform}:null,rawNodeFields:n}}function wG(e,t){let n=e.symbolData;return{symbolOverrides:xG(n?.symbolOverrides??[],t),componentPropAssignments:xG(e.componentPropAssignments??[],t),derivedSymbolData:xG(e.derivedSymbolData??[],t),derivedSymbolDataLayoutVersion:typeof e.derivedSymbolDataLayoutVersion==`number`?e.derivedSymbolDataLayoutVersion:null,uniformScaleFactor:typeof n?.uniformScaleFactor==`number`?n.uniformScaleFactor:null}}function TG(e){let t=Array.from({length:e.text.length}).fill(0),n=/* @__PURE__ */ new Map,r=1;for(let i of e.styleRuns){let e=JSON.stringify(i.style),a=n.get(e);a||(a={id:r++,style:i.style},n.set(e,a));for(let e=i.start;e<i.start+i.length&&e<t.length;e++)t[e]=a.id}return{charIds:t,styleMap:n}}function EG(e,t){return Object.fromEntries(Object.entries(e).flatMap(([e,n])=>n&&!pz(e)&&!e.startsWith(`fills/`)?[[e,function(e,t){let n=t?.get(e);return n?Z(n):/^\d+:\d+$/.test(e)?Z(vF(e)):e}(n,t)]]:[]))}function eK(e,t,n,r){let i=t=>e.nodeIdToGuid?.get(t)??vF(t),a=r.hyperlink;a&&(n.hyperlink=a.type===`URL`?{url:a.value}:{guid:i(a.value)}),r.textStyleId!==void 0&&(n.styleIdForText=r.textStyleId?EV(e,r.textStyleId):{guid:{...gF}}),r.fillStyleId!==void 0&&(n.styleIdForFill=r.fillStyleId?EV(e,r.fillStyleId):{guid:{...gF}});let o=mz(t,r.boundVariables??{},e.graph,e.varIdToGuid);o.length>0&&(n.parameterConsumptionMap={entries:o}),n.fillPaints&&=n.fillPaints.map((t,n)=>tH(e,t,r.boundVariables?.[`fills/${n}/color`]))}function tK(e,t,n){let r=n.styleOverrideTable;if(!r)return;let i=new Map(function(e){return[...TG(e).styleMap.values()]}(t).map(({id:e,style:t})=>[e,t])),a={};for(let n of r){let r=i.get(n.styleID);if(!r)continue;eK(e,t,n,r);let o=EG(r.boundVariables??{},e.varIdToGuid);pi(o)||(a[String(n.styleID)]=o)}t.pluginData=function(e,t,n){return xd(e,t,n===void 0?[]:[n])}(t.pluginData,K.textRunBindings,pi(a)?void 0:a)}function nK(e){return{guids:[{sessionID:4e7,localID:e}]}}function rK(e){let t=e.guidPath?.guids;if(t?.length===1&&t[0].sessionID===4e7)return t[0].localID}function iK(e){let t=/* @__PURE__ */ new Map;for(let n of e?.overrides??[]){let e=rK(n);e!==void 0&&t.set(e,n)}return t}function aK(e){return iK(e.nodeGenerationData)}function oK(e){return iK(e.derivedImmutableFrameData)}function sK(e,t,n){let{guidPath:r,...i}=oL(t??{}),a={...i,type:e};return n?.size&&(a.size=oL(n.size)),n?.transform&&(a.transform=oL(n.transform)),n?.vectorData&&(a.vectorData=oL(n.vectorData)),n?.derivedTextData&&(a.derivedTextData=oL(n.derivedTextData)),a}function cK(e){return{size:{x:e.width,y:e.height},transform:{m00:1,m01:0,m02:e.x,m10:0,m11:1,m12:e.y}}}function lK(e,t,n){let r={};(function(e,t,n){e.serializeTextProps(t,n,e.graph,e.fontDigestMap,e.blobs),n.textData&&tK(e,t,n.textData)})(e,n,r);let{derivedTextData:i,...a}=r,o={...a,guidPath:nK(t),visible:n.visible,fillPaints:nH(e,n)},s={guidPath:nK(t),...cK(n)};return i&&(s.derivedTextData=i),{entry:o,derived:s}}function uK(e,t){return e.text===``||(t.derivedTextData?.glyphs?.length??0)>0}const dK={line:0,label:1,labelBackground:2},fK=[`guid`,`parentIndex`,`phase`,`type`,`name`,`visible`,`opacity`,`blendMode`,`locked`,`size`,`transform`,`autoRename`,`frameMaskDisabled`,`exportSettings`,`pluginData`,`pluginRelaunchData`];function pK(e,t){return Array.isArray(e)?e.map(({position:e,axis:n})=>({position:{x:(e?.x??0)-t.x,y:(e?.y??0)-t.y},direction:n?.x?`HORIZONTAL`:`VERTICAL`})):[]}function mK(e,t){return e.map(({position:e,direction:n})=>({position:{x:e.x+t.x,y:e.y+t.y},axis:n===`HORIZONTAL`?{x:1,y:0}:{x:0,y:1}}))}const hK=/* @__PURE__ */ new Set([`MIDDLE_TO_START`,`MIDDLE_TO_END`]),gK=/* @__PURE__ */ new Set([`NONE`,`ABOVE`,`BELOW`]);function _K(e){if(!e||typeof e!=`object`)return null;let{section:t,offset:n,offAxisOffset:r}=e;return!t||!hK.has(t)||typeof n!=`number`?null:{section:t,offset:n,offAxis:r&&gK.has(r)?r:`NONE`}}const vK=/* @__PURE__ */ new Set([`NONE`,`AUTO`,`AUTO_HORIZONTAL`,`TOP`,`RIGHT`,`BOTTOM`,`LEFT`,`CENTER`,`EDGE`,`ABSOLUTE`]),yK=/* @__PURE__ */ new Set([`NONE`,`ROUND`,`SQUARE`,`ARROW_LINES`,`ARROW_EQUILATERAL`,`TRIANGLE_FILLED`,`DIAMOND_FILLED`,`CIRCLE_FILLED`]),bK=/* @__PURE__ */ new Set([`ELBOWED`,`STRAIGHT`,`CURVED`]);function xK(e,t){return typeof e==`string`&&yK.has(e)?e:t}function SK(e){var t;let n=e??{},r=n.endpointNodeID;return{sourceId:r&&!_F(r)?Z(r):null,magnet:(t=n.magnet)&&vK.has(t)?t:`NONE`,position:{x:n.position?.x??0,y:n.position?.y??0}}}function CK(e,t,n){let r=e.sourceId===null?null:n(e.sourceId)??null;return r||e.sourceId===null?{nodeId:r,magnet:e.magnet,position:e.position}:{nodeId:null,magnet:`NONE`,position:t??e.position}}function wK(e,t,n,r){let{nodeType:i,name:a,...o}=oG(sK(e,t,n),r,`occurrence`);return o}function TK(e,t,n){let r=t?.nodeId?e.nodeIdToGuid?.get(t.nodeId):void 0;return t&&(r||!t.nodeId)?{endpointNodeID:r??{...gF},position:{...t.position},magnet:t.magnet}:{endpointNodeID:{...gF},position:{...n??{x:0,y:0}},magnet:`NONE`}}const EK={read:function(e,t,n,r){let i=aK(n),a=oK(n),{line:o,label:s,labelBackground:c}=dK,l=n.connectorLineStyle;e.updateNode(t.id,{fills:[],strokes:[],connectorLineType:typeof l==`string`&&bK.has(l)?l:`ELBOWED`,connectorStartCap:xK(n.connectorStartCap,`ROUND`),connectorEndCap:xK(n.connectorEndCap,`ARROW_LINES`),connectorControlPoints:pK(n.connectorControlPoints,t),connectorCurveHandles:function(e,t){let n=pK(e,t),r=n.at(0),i=n.at(1);return r&&i?[r.position,i.position]:null}(n.connectorBezierControlPoints,t),connectorLabelPosition:_K(n.connectorTextMidpoint)});let u=i.get(s)?.textData?.characters??``,d=wK(`RECTANGLE`,i.get(c),a.get(c),r),f=wK(`TEXT`,i.get(s),a.get(s),r);gl(e,t,{line:wK(`VECTOR`,i.get(o),a.get(o),r),labelBackground:{...d,visible:u!==``},label:{...f,x:(f.x??0)+(d.x??0),y:(f.y??0)+(d.y??0),visible:u!==``}})},link:function(e,t,n,r){let i=_l(e,t);e.updateNode(t.id,{connectorStart:CK(SK(n.connectorStart),i?.start,r),connectorEnd:CK(SK(n.connectorEnd),i?.end,r)})},write:function(e,t,n){let r=di(n,fK),i=pl(e.graph,t);if(!i)return r;let a=_l(e.graph,t);if(r.connectorStart=TK(e,t.connectorStart,a?.start),r.connectorEnd=TK(e,t.connectorEnd,a?.end),r.connectorLineStyle=t.connectorLineType,r.connectorStartCap=t.connectorStartCap,r.connectorEndCap=t.connectorEndCap,t.connectorControlPoints.length>0&&(r.connectorControlPoints=mK(t.connectorControlPoints,t)),t.connectorCurveHandles&&(r.connectorBezierControlPoints=mK(t.connectorCurveHandles.map(e=>({position:e,direction:`HORIZONTAL`})),t)),t.connectorLabelPosition){let{section:e,offset:n,offAxis:i}=t.connectorLabelPosition;r.connectorTextMidpoint={section:e,offset:n,offAxisOffset:i}}r.connectorType=`MANUAL`,r.connectorVersion=1;let{line:o,label:s,labelBackground:c}=i,l={guidPath:nK(dK.line),strokePaints:function(e,t){return t.strokes.map((n,r)=>eH(e,t,e.fillToKiwiPaint(n),`strokes/${r}/color`))}(e,o),strokeWeight:o.strokes[0]?.weight??o.strokeWeight,strokeCap:`ROUND`,cornerRadius:o.cornerRadius,dashPattern:[...o.dashPattern]},{entry:u,derived:d}=lK(e,dK.label,s);r.nodeGenerationData={overrides:[l,u,{guidPath:nK(dK.labelBackground),visible:c.visible,fillPaints:nH(e,c),cornerRadius:c.cornerRadius}],useFineGrainedSyncing:!1,diffOnlyRemovals:[]};let f={};return e.serializeGeometry(o,f,e.blobs,t=>EV(e,t)),d.transform={m00:1,m01:0,m02:s.x-c.x,m10:0,m11:1,m12:s.y-c.y},f.vectorData&&uK(s,d)&&(r.derivedImmutableFrameData={overrides:[{guidPath:nK(dK.line),...cK(o),vectorData:f.vectorData},d,{guidPath:nK(dK.labelBackground),...cK(c)}],version:1}),r}},eq={background:0,label:1},tq=[`guid`,`parentIndex`,`phase`,`type`,`name`,`visible`,`opacity`,`blendMode`,`locked`,`size`,`transform`,`autoRename`,`frameMaskDisabled`,`exportSettings`,`pluginData`,`pluginRelaunchData`],nq=[`textAutoResize`,`textTruncation`,`maxLines`],rq=[`fillPaints`,`strokePaints`,`strokeWeight`,`strokeAlign`,`strokeCap`,`strokeJoin`,`dashPattern`,`effects`,`styleIdForFill`,`styleIdForStrokeFill`,`styleIdForEffect`];function iq(e,t){if(!e)return{};let{guidPath:n,...r}=oL(e);return di(oG({...r,type:`RECTANGLE`},t,`occurrence`),[`fills`,`strokes`,`strokeWeight`,`strokeAlign`,`strokeCap`,`strokeJoin`,`dashPattern`,`cornerRadius`,`effects`,`fillStyleId`,`strokeStyleId`,`effectStyleId`])}function aq(e,t,n){if(!e)return{};let{nodeType:r,name:i,...a}=oG(sK(`TEXT`,e,t),n,`occurrence`);return{...a,...nu}}const oq={read:function(e,t,n,r){let{background:i,label:a}=eq,o=aK(n);e.updateNode(t.id,{...iq(o.get(i),r),shapeUserHeight:t.shapeUserHeight>0?t.shapeUserHeight:t.height,...ru(t.shapeWithTextType,t.width,t.height)});let s=oK(n).get(a);ou(e,t,aq(o.get(a),s,r))},write:function(e,t,n){let r=iu(e.graph,t);if(!r)return n;let i=di(n,tq);i.shapeWithTextType=t.shapeWithTextType,t.shapeUserHeight>0&&(i.shapeUserHeight=t.shapeUserHeight),t.shapeTruncates&&(i.shapeTruncates=!0);let a=eq,o={guidPath:nK(a.background),...di(n,rq),cornerRadius:t.cornerRadius},s=lK(e,a.label,r);return i.nodeGenerationData={overrides:[o,li(s.entry,nq)],useFineGrainedSyncing:!1,diffOnlyRemovals:[]},uK(r,s.derived)&&(i.derivedImmutableFrameData={overrides:[{guidPath:nK(a.background),...cK({...t,x:0,y:0})},s.derived],version:1}),i}},sq={background:0,body:1,author:2},cq=[`guid`,`parentIndex`,`phase`,`type`,`name`,`visible`,`opacity`,`blendMode`,`locked`,`size`,`transform`,`effects`,`autoRename`,`frameMaskDisabled`,`exportSettings`,`pluginData`,`pluginRelaunchData`];function lq(e,t,n){let{nodeType:r,name:i,...a}=oG(sK(`TEXT`,e,t),n,`occurrence`);return{...a,...um}}const uq={SHAPE_WITH_TEXT:oq,STICKY:{read:function(e,t,n,r){var i;let a=aK(n),o=oK(n),{background:s,body:c,author:l}=sq,u=lq(a.get(c),o.get(c),r),d=lq(a.get(l),o.get(l),r),f=a.has(l)&&(i={fontSize:d.fontSize??0})?i.fontSize/12:1;e.updateNode(t.id,{fills:CL(a.get(s)?.fillPaints),...lm(f)}),pm(e,t,{scale:f},{body:u,author:d})},write:function(e,t,n){let r=fm(e.graph,t);if(!r)return n;let i=di(n,cq),a=nH(e,t),o=[{guidPath:nK(sq.background),fillPaints:a,cornerRadius:0}],s=[{guidPath:nK(sq.background),...cK({...t,x:0,y:0})}],c=!0;for(let[t,n]of[[sq.body,r.body],[sq.author,r.author]]){let r=lK(e,t,n);o.push(r.entry),s.push(r.derived),c&&=uK(n,r.derived)}return i.nodeGenerationData={overrides:o,useFineGrainedSyncing:!1,diffOnlyRemovals:[]},c&&(i.derivedImmutableFrameData={overrides:s,version:1}),i}},CONNECTOR:EK};function dq(e){return uq[e]}function fq(e,t){if(t.type!==`COMPONENT`||!t.parentId)return;let n=e.getNode(t.parentId);return n?.type===`COMPONENT_SET`?n:void 0}function pq(e,t){let n=e.closest(t.id,n=>n===t?!!fq(e,n):n.type===`INSTANCE`||!!fq(e,n));return n?.type===`INSTANCE`?mq(e,n):n}function mq(e,t){if(t.type!==`INSTANCE`)return;let n=ev(e,t);return n&&fq(e,n)?n:void 0}function hq(e,t){let n=[...t].map(([t,n])=>({id:vF(t),parentPropDefId:vF(n),keptBy:e.id}));e.source={...e.source,fig:{...e.source.fig,rawNodeFields:{...e.source.fig.rawNodeFields,componentPropDefs:n}}}}function gq(e,t,n){let r=/* @__PURE__ */ new Map,i=t=>{let i=r.get(t.id);if(!i){let a=fq(e,t),o=new Set(a?.componentPropertyDefinitions.map(e=>e.id));i=new Map([...n(t)].filter(([,e])=>o.has(e))),r.set(t.id,i)}return i};for(let n of t){let t=fq(e,n)?i(n):void 0;if(t?.size&&(n.componentPropertyDefinitions=n.componentPropertyDefinitions.filter(e=>!t.has(e.id)),hq(n,t)),n.componentPropertyReferences.length>0){let t=pq(e,n),r=t?i(t):void 0;r?.size&&(n.componentPropertyReferences=n.componentPropertyReferences.map(e=>{let t=r.get(e.propertyId);return t?{...e,propertyId:t}:e}))}let r=mq(e,n),a=r?i(r):void 0;a?.size&&(n.componentPropertyAssignments=Object.fromEntries(Object.entries(n.componentPropertyAssignments).map(([e,t])=>[a.get(e)??e,t])))}}function _q(e){return e.symbolData}function vq(e){return _q(e)?.symbolOverrides??[]}function yq(e){return _q(e)?.uniformScaleFactor??1}function bq(e,t,n){t(e,n);for(let n of vq(e))bq(n,t,n)}function xq(e){let t=e?.slotContentIdValue?.guid;if(t)return _F(t)?void 0:t}const Sq={guid:{...gF}},Cq={name:{scene:[`name`],kind:`scalar`},opacity:{scene:[`opacity`],kind:`scalar`},fontSize:{scene:[`fontSize`],kind:`scalar`,length:!0},visible:{scene:[`visible`],kind:`visible`},variableModeBySetMap:{scene:[`variableModes`],kind:`variable-modes`},textData:{scene:[`text`,`styleRuns`,`textParagraphs`],kind:`text`},styleIdForText:{scene:[`textStyleId`],kind:`text-style`},fillPaints:{scene:[`fills`],kind:`paint`},strokePaints:{scene:[`strokes`],kind:`paint`},size:{scene:[`width`,`height`],kind:`size`,length:!0},stackSpacing:{scene:[`itemSpacing`],kind:`layout-distance`,length:!0},stackCounterSpacing:{scene:[`counterAxisSpacing`],kind:`layout-distance`,length:!0},stackHorizontalPadding:{scene:[`paddingLeft`],kind:`layout-distance`,length:!0},stackVerticalPadding:{scene:[`paddingTop`],kind:`layout-distance`,length:!0},stackPaddingRight:{scene:[`paddingRight`],kind:`layout-distance`,length:!0},stackPaddingBottom:{scene:[`paddingBottom`],kind:`layout-distance`,length:!0},textAutoResize:{scene:[`textAutoResize`],kind:`layout-mode`},stackChildPrimaryGrow:{scene:[`layoutGrow`],kind:`layout-mode`},stackPrimarySizing:{scene:[`primaryAxisSizing`],kind:`layout-mode`},stackCounterSizing:{scene:[`counterAxisSizing`],kind:`layout-mode`},stackChildAlignSelf:{scene:[`layoutAlignSelf`],kind:`layout-mode`},cornerRadius:{scene:[`cornerRadius`],kind:`node`,length:!0,absent:0},rectangleTopLeftCornerRadius:{scene:[`topLeftRadius`],kind:`node`,length:!0,absent:0},rectangleTopRightCornerRadius:{scene:[`topRightRadius`],kind:`node`,length:!0,absent:0},rectangleBottomRightCornerRadius:{scene:[`bottomRightRadius`],kind:`node`,length:!0,absent:0},rectangleBottomLeftCornerRadius:{scene:[`bottomLeftRadius`],kind:`node`,length:!0,absent:0},rectangleCornerRadiiIndependent:{scene:[`independentCorners`],kind:`node`,absent:!1},cornerSmoothing:{scene:[`cornerSmoothing`],kind:`node`,absent:0},arcData:{scene:[`arcData`],kind:`node`,absent:{startingAngle:0,endingAngle:2*Math.PI,innerRadius:0}},count:{scene:[`pointCount`],kind:`node`},starInnerScale:{scene:[`starInnerRadius`],kind:`node`},strokeWeight:{scene:[`strokeWeight`],kind:`node`,length:!0},strokeAlign:{scene:[`strokeAlign`],kind:`node`,absent:`CENTER`},borderTopWeight:{scene:[`borderTopWeight`],kind:`node`,length:!0},borderRightWeight:{scene:[`borderRightWeight`],kind:`node`,length:!0},borderBottomWeight:{scene:[`borderBottomWeight`],kind:`node`,length:!0},borderLeftWeight:{scene:[`borderLeftWeight`],kind:`node`,length:!0},borderStrokeWeightsIndependent:{scene:[`independentStrokeWeights`],kind:`node`,absent:!1},strokeCap:{scene:[`strokeCap`],kind:`node`,absent:`NONE`},strokeJoin:{scene:[`strokeJoin`],kind:`node`,absent:`MITER`},miterLimit:{scene:[`strokeMiterLimit`],kind:`node`},dashPattern:{scene:[`dashPattern`],kind:`node`,length:!0,absent:[]},blendMode:{scene:[`blendMode`],kind:`node`,absent:`PASS_THROUGH`},effects:{scene:[`effects`],kind:`node`,absent:[]},locked:{scene:[`locked`],kind:`node`,absent:!1},layoutGrids:{scene:[`layoutGrids`],kind:`node`,absent:[]},styleIdForFill:{scene:[`fillStyleId`],kind:`node`,absent:Sq},styleIdForStrokeFill:{scene:[`strokeStyleId`],kind:`node`,absent:Sq},styleIdForEffect:{scene:[`effectStyleId`],kind:`node`,absent:Sq},stackPrimaryAlignItems:{scene:[`primaryAxisAlign`],kind:`node`},stackCounterAlignItems:{scene:[`counterAxisAlign`],kind:`node`},stackPositioning:{scene:[`layoutPositioning`],kind:`node`},fontName:{scene:[`fontFamily`,`fontWeight`,`italic`,`fontStyle`],kind:`node`},fontVariations:{scene:[`fontVariations`],kind:`node`,absent:[]},detachOpticalSizeFromFontSize:{scene:[`opticalSizeFromFontSize`],kind:`node`,absent:!1},lineHeight:{scene:[`lineHeight`],kind:`node`,absent:{value:100,units:`PERCENT`}},letterSpacing:{scene:[`letterSpacing`],kind:`node`},paragraphSpacing:{scene:[`paragraphSpacing`],kind:`node`,length:!0,absent:0},textCase:{scene:[`textCase`],kind:`node`,absent:`ORIGINAL`},textDecoration:{scene:[`textDecoration`],kind:`node`,absent:`NONE`},textAlignHorizontal:{scene:[`textAlignHorizontal`],kind:`node`},textAlignVertical:{scene:[`textAlignVertical`],kind:`node`},textTruncation:{scene:[`textTruncation`],kind:`node`,absent:`DISABLED`},maxLines:{scene:[`maxLines`],kind:`node`}},wq=Object.entries(Cq);new Map(Object.entries(nh(wq.flatMap(([e,t])=>t.scene.map(n=>({scene:n,raw:e,field:t}))),e=>e.scene)).map(([e,t])=>[e,t.map(({raw:e,field:t})=>({raw:e,field:t}))]));function Tq(e){return wq.flatMap(([t,n])=>n.kind===e?[t]:[])}Tq(`scalar`);const Eq=Object.fromEntries(Tq(`layout-distance`).map(e=>[Cq[e].scene[0],e])),eJ=[`componentKey`,`sourceLibraryKey`,`publishID`,`publishedVersion`,`sharedSymbolVersion`,`isSymbolPublishable`,`variantPropSpecs`,`componentPropDefs`,`overrideKey`],tJ=[`stackChildAlignSelf`,`stackChildPrimaryGrow`,`stackPositioning`,`horizontalConstraint`,`verticalConstraint`],nJ=[...eJ,...tJ];new Set([...S9].map(e=>rH[e]));const rJ=oi({add:`ADDITION`,subtract:`SUBTRACTION`,multiply:`MULTIPLY`,divide:`DIVIDE`,negate:`NEGATE`,equal:`EQUALS`,notEqual:`NOT_EQUAL`,less:`LESS_THAN`,lessOrEqual:`LESS_THAN_OR_EQUAL`,greater:`GREATER_THAN`,greaterOrEqual:`GREATER_THAN_OR_EQUAL`,and:`AND`,or:`OR`,not:`NOT`,text:`STRINGIFY`,truthy:`IS_TRUTHY`,if:`TERNARY`}),{token:iJ,modeConditions:aJ,modeAttribute:oJ,libraryModes:sJ}=K;function cJ(e){return bd(e,[iJ,aJ,oJ,sJ])}function lJ(e,t){var n;let r=gV(e,iJ)??{},i=Object.entries(r.expressions??{}).filter(([e,n])=>{if(!Object.hasOwn(t,e))return!1;let r=t[e];return typeof r!=`number`||function(e,t){return t!==void 0&&Math.fround(e)===Math.fround(t)}(r,n.resolved)});return{unit:r.unit,expressions:(n=Object.fromEntries(i),pi(n)?void 0:n)}}function uJ(e){return gV(e,aJ)??{}}function dJ(e){return gV(e,oJ)}function fJ(e){return gV(e,sJ)??{}}const pJ=e=>ff.includes(e),mJ=e=>pf.includes(e);function hJ(e){let t=e.variableScopes?.filter(pJ),n=cJ(wV(e)),r={description:e.description??e.symbolDescription??``,hiddenFromPublishing:e.isPublishable===!1,scopes:t?.length?t:void 0,codeSyntax:function(e){let t=(e.codeSyntax?.entries??[]).flatMap(({platform:e,value:t})=>mJ(e)&&t?[[e,t]]:[]);return t.length>0?Object.fromEntries(t):void 0}(e),pluginData:n.length>0?n:void 0};return typeof e.key==`string`&&(r.key=e.key),typeof e.version==`string`&&(r.version=e.version),r}function gJ(e,t,n=e=>e){let r=0,i=0,a=e=>{let o=e.value;if(!o)return;o.alias&&=t(o.alias,r++)??o.alias;let s=[...o.expressionValue?.expressionArguments??[],...o.colorArrayValue?.colors??[],o.fontStyleValue?.asString,o.fontStyleValue?.asFloat,o.fontStyleValue?.asVariations];for(let e of o.mapValue?.values??[])e.guidKey&&=n(e.guidKey,i++),s.push(e.value);for(let e of s)e&&a(e)};a(e)}function _J(e){return e.layoutScale??1}function vJ(e,t,n,r){let i=t.boundVariables[n];if(!i||e.variables.has(i)||!function(e,t){let n=!1;return fL(e.variableData,e=>{n||=e.guid!==void 0&&Z(e.guid)===t}),n}(r,i))return;let a=t.source.fig.rawNodeFields;t.source.fig.rawNodeFields={...a,...az(a,{parameterConsumptionMap:{entries:[r]}})}}function yJ(e,t,n,r){for(let i of nz(r)){if(i.variableData&&![`ALIAS`,`EXPRESSION`].includes(i.variableData.dataType??``))continue;let r=i.variableField&&CR[i.variableField];r&&(N(t.instanceOverrides,t.id,n.id,wo(r),n.boundVariables[r]??null),N(t.instanceOverrides,t.id,n.id,`boundVariables`),vJ(e,n,r,i))}}function bJ(e,t){xJ(e,t,yq(t))}function xJ(e,t,n=1){for(let r of nz(t)){let t=r.variableField&&CR[r.variableField];if(!t)continue;e.variableBindingScales??={};let i=cL(r.variableData),a=i?.reference?i.multiplier:1,o=t===`opacity`?.01:1,s=r.variableData?.value?.expressionValue&&t!==`opacity`&&t!==`rotation`;e.variableBindingScales[t]=a*o/(s?n:1)}}function SJ(e){let t=/* @__PURE__ */ new Map;for(let n of e){if(!n.guid||typeof n.key!=`string`)continue;let e=t.get(n.key)??/* @__PURE__ */ new Map,r=typeof n.version==`string`?n.version:``,i=e.get(r)??[],a=Z(n.guid);i.includes(a)||i.push(a),e.set(r,i),t.set(n.key,e)}return t}function CJ(e){let t=SJ(e),n=e=>{if(e?.guid)return[Z(e.guid)];let n=e?.assetRef;if(!n)return[];let r=t.get(n.key);return n.version?r?.get(n.version)??[]:r?.has(``)?r.get(``)??[]:r?.size===1?r.values().next().value??[]:[]};return Object.assign(e=>n(e)[0],{candidates:n})}var wJ=class extends Error{name=`UnsupportedExpressionError`};function TJ(e,t,n=0){if(n>64)throw Error(`Variable expression is too deeply nested`);let{value:r,dataType:i,resolvedDataType:a}=e;if(!r)throw Error(`Missing variable value`);let o=i??a;if(o===`ALIAS`){let e=t(r.alias);if(!e)throw Error(`Unresolved variable alias`);return{aliasId:e}}if(o===`COLOR`&&r.colorValue)return structuredClone(r.colorValue);if(o===`BOOLEAN`&&r.boolValue!==void 0)return r.boolValue;if(o===`STRING`&&r.textValue!==void 0)return r.textValue;if(o===`FLOAT`&&r.floatValue!==void 0)return r.floatValue;if(o===`EASING`&&r.easingValue)return oB(r.easingValue);if(o===`EXPRESSION`)return EJ(e,t,n);throw Error(`Unsupported variable value ${o}`)}function EJ(e,t,n){var r;let i=e.value;if(!i)throw Error(`Missing expression`);if(i.expressionValue?.expressionFunction===`COMPOSE_COLOR`)return tY(e,t);let a=i.expressionValue,o=(r=a?.expressionFunction)===void 0?void 0:rJ[r];if(!o)throw a?.expressionFunction?new wJ(`Unsupported variable expression ${a.expressionFunction}`):Error(`Missing variable expression function`);let s={operator:o,operands:(a?.expressionArguments??[]).map(e=>{if((e.dataType??e.resolvedDataType)===`ALIAS`&&!t(e.value?.alias))throw new wJ(`${o} uses a variable this document lacks`);return eY(TJ(e,t,n+1))})},c=/* @__PURE__ */ W(/* @__PURE__ */ V([`FLOAT`,`BOOLEAN`,`STRING`,`COLOR`]),e.resolvedDataType),l=/* @__PURE__ */ W(uP,{expression:`FORMULA`,type:c.success?c.output:function(e){try{return my(e)}catch{}}(s),value:s});if(!l.success)throw new wJ(`Invalid ${o} expression`);return l.output}function eY(e){if(typeof e==`object`&&`easing`in e)throw new wJ(`Formulas do not use easings`);if(typeof e!=`object`||!(`expression`in e))return e;if(e.expression===`FORMULA`)return e.value;throw new wJ(`Unsupported nested ${e.expression} expression`)}function tY(e,t){let n=e.value?.expressionValue,r=n?.expressionArguments;if(n?.expressionFunction!==`COMPOSE_COLOR`||r?.length!==2)throw new wJ(`Unsupported variable expression ${n?.expressionFunction}`);if(r.some(e=>e.dataType===`EXPRESSION`))throw new wJ(`Unsupported nested color expression`);let i=TJ(r[0],t),a=TJ(r[1],t);return md(_f,{expression:`COMPOSE_COLOR`,color:i,opacity:a})}function nY(e,t,n,r){let i=e.variableDataValues?.entries??[];if(!i.length)throw Error(`Missing mode values`);let a={};for(let o of i){let i=Z(o.modeID),s;if(!t.includes(i))throw Error(`Unknown mode`);try{s=TJ(o.variableData,n);let t=e.variableResolvedType;if(rY(s)&&(t===`TIMING`||t===`EASING`))throw new wJ(`A formula cannot give ${e.variableResolvedType}`)}catch(t){if(!(t instanceof wJ)||!r)throw t;let a=structuredClone(o.variableData),c=[],l=[];gJ(a,e=>{c.push(n(e)??null)},e=>(l.push(Z(e)),e)),s={expression:`UNSUPPORTED`,function:a.value?.expressionValue?.expressionFunction??``,value:{...a},references:c,modes:l},r({sourceId:e.guid?Z(e.guid):``,modeId:i,reason:`unsupported-variable-expression`})}if(rY(s)&&s.type!==e.variableResolvedType)throw Error(`Expression result type does not match ${e.variableResolvedType}`);a[i]=s}return a}function rY(e){return typeof e==`object`&&`expression`in e&&e.expression===`FORMULA`}function iY(e){return function(e,t){return oh(e,t,[`asc`])}(e.variableSetModes??[],[e=>!e.sortPosition,e=>e.sortPosition??``])}function aY(e){let t=/* @__PURE__ */ new Map;for(let n of e){if(n.type!==`VARIABLE_SET`||!n.guid)continue;let e=iY(n).at(0);e&&t.set(Z(n.guid),Z(e.id))}return t}function oY(e){return e.type===`VARIABLE`||e.type===`VARIABLE_SET`}function sY(e,t=e=>e){let n=e.filter(oY),r=CJ(n),i=cY(n,t),a=/* @__PURE__ */ new Map;for(let e of n)e.type===`VARIABLE`&&e.guid&&a.set(Z(e.guid),e);let o=/* @__PURE__ */ new Map,s=e=>{if(!o.has(e)){let n=a.get(e);o.set(e,n?uY(t(n),r,i):void 0)}return o.get(e)},c=/* @__PURE__ */ new Map,l;return{get defaultModes(){return l??=aY(n.filter(e=>e.type===`VARIABLE_SET`).map(t))},variableIdOf:r,collectionsReachedFrom(e){let t=c.get(e);return t||(t=dY(e,s),c.set(e,t)),t}}}function cY(e,t=e=>e){let n=new Map(e.flatMap(e=>e.type===`VARIABLE_SET`&&e.guid?[[Z(e.guid),e]]:[])),r=/* @__PURE__ */ new Map;return e=>{let i=n.get(e);if(!i)return;let a=r.get(e);return a||(a=new Set(iY(t(i)).map(e=>Z(e.id))),r.set(e,a)),a}}function lY(e,t,n){if(e.variableSetID){let r=t.candidates(e.variableSetID);if(r.length<2)return r[0];let i=e.variableDataValues?.entries?.[0]?.modeID,a=i?Z(i):void 0;return r.find(e=>a!==void 0&&n(e)?.has(a))??r[0]}let r=e.parentIndex?.guid;return r?Z(r):void 0}function uY(e,t,n){let r=lY(e,t,n),i=[];for(let n of e.variableDataValues?.entries??[])fL(n.variableData,e=>{let n=t(e);n&&i.push(n)});return{collection:r||void 0,aliases:i}}function dY(e,t){let n=/* @__PURE__ */ new Set,r=/* @__PURE__ */ new Set,i=[e];for(let e=i.pop();e!==void 0;e=i.pop()){if(r.has(e))continue;r.add(e);let a=t(e);a?.collection&&n.add(a.collection),rg(i,a?.aliases??[])}return n}function fY(e,t,{onUnsupported:n,onUnsupportedExpression:r,onUnsupportedType:i}={}){let a=(e,t)=>{if(!n)throw Error(`Unsupported document resource ${e.type}: ${t}`);n(structuredClone(e))};for(let n of t){if(n.type!==`VARIABLE_SET`)continue;let t=iY(n);if(!n.guid||t.length===0){a(n,`missing collection identity or modes`);continue}let r=cJ(wV(n)),i=uJ(n),o=fJ(n);e.addCollection({id:Z(n.guid),name:n.name??`Variables`,modes:t.map(e=>{let t=Z(e.id);return{modeId:t,name:e.name,condition:i[t],libraryModeId:o[t],...e.sortPosition?{sortPosition:e.sortPosition}:{}}}),defaultModeId:Z(t[0].id),variableIds:[],modeAttribute:dJ(n),pluginData:r.length>0?r:void 0,key:typeof n.key==`string`?n.key:void 0,version:typeof n.version==`string`?n.version:void 0,...n.isSoftDeleted?{deleted:!0}:{}})}hY(e,t,{report:a,onUnsupportedExpression:r,onUnsupportedType:i})}const pY=/* @__PURE__ */ new Set([`COLOR`,`BOOLEAN`,`STRING`,`FLOAT`,`EASING`,`TIMING`]);function mY(e){return e!==void 0&&pY.has(e)}function hY(e,t,{report:n,onUnsupportedExpression:r,onUnsupportedType:i}){let a=CJ(t),o=cY(t);for(let s of t){if(s.type!==`VARIABLE`)continue;let t=s.variableResolvedType;if(!mY(t)){i?i(structuredClone(s)):n(s,`unsupported type ${String(t)}`);continue}let c=lY(s,a,o),l=c&&e.variableCollections.get(c);if(!s.guid||!l||!c){n(s,`unresolved collection or identity`);continue}let u={};try{Object.assign(u,nY(s,l.modes.map(e=>e.modeId),a,r))}catch(e){n(s,e instanceof Error?e.message:`Invalid mode value`);continue}let d=hJ(s);e.addVariable({id:Z(s.guid),name:s.name??`Variable`,type:t,collectionId:c,valuesByMode:u,...d,...lJ(s,u),...s.isSoftDeleted||l.deleted?{deleted:!0}:{}})}}function gY(e,t,n){let r=[],i=(e,a)=>{if(n(e))r.push({match:e,top:a});else if(!t.isInstance(e))for(let n of t.childrenOf(e))i(n,a)};for(let t of e)i(t,t);return r.length===1?{count:1,...r[0]}:{count:r.length}}function*_Y(e,t){yield e;for(let n of t(e))yield*_Y(n,t)}function vY(e){return e.guid?Z(e.guid):void 0}function yY(e){return e.phase!==`REMOVED`}function bY(e){return e.parentIndex?.guid?Z(e.parentIndex.guid):void 0}function xY(e,t){return CT(e.parentIndex?.position??``,t.parentIndex?.position??``)}function SY(e){let t=/* @__PURE__ */ new Map,n=/* @__PURE__ */ new Map;for(let r of e){let e=vY(r);if(e===void 0)continue;if(t.has(e))throw Error(`Duplicate source node ${e}`);t.set(e,r);let i=bY(r);if(i===void 0)continue;let a=n.get(i);a?a.push(r):n.set(i,[r])}for(let e of n.values())e.sort(xY);return{sources:t,children:n}}function CY(e,t){return e?.sessionID===t.sessionID&&e.localID===t.localID}function wY(e){if(!e||typeof e!=`object`||!(`sessionID`in e)||!(`localID`in e)||typeof e.sessionID!=`number`||typeof e.localID!=`number`)return;let t={sessionID:e.sessionID,localID:e.localID};return _F(t)?void 0:t}function TY(e,t){return CY(e.guid,t)||CY(wY(e.overrideKey),t)}function EY({children:e}){return{childrenOf:t=>e.get(vY(t)??``)??[],isInstance:e=>e.symbolData?.symbolID!==void 0}}function eX(e,t,n){let{count:r,match:i,top:a}=gY(e.children.get(t)??[],EY(e),e=>TY(e,n));return{count:r,record:i,topChild:a}}function tX(e,t,n){let r=Z(t);for(let[t,i]of n.entries()){let a=e.sources.get(r);if(!a)return!1;if(t===0&&TY(a,i))continue;let{record:o}=eX(e,r,i);if(!o)return!1;if(t===n.length-1)return!0;if(!o.symbolData?.symbolID)return!1;r=Z(o.symbolData.symbolID)}return!1}function nX({sources:e},t){let n=/* @__PURE__ */ new Set;for(let r=t;r!==void 0&&!n.has(r);){n.add(r);let t=e.get(r);if(!t)return;if(t.type===`SYMBOL`)return r;r=bY(t)}}function rX(e,t){let n=t,r=/* @__PURE__ */ new Set;for(;!r.has(n);){r.add(n);let t=e.sources.get(n);if(t?.type!==`INSTANCE`||!t.symbolData?.symbolID)return n;n=Z(t.symbolData.symbolID)}return n}function iX(e){let t=e.value;if(t&&(t.boolValue!==void 0||t.textValue!==void 0||t.guidValue!==void 0||t.textDataValue!==void 0))return t;let n=e.varValue?.value;if(n?.symbolIdValue?.guid)return{guidValue:n.symbolIdValue.guid};if(n?.boolValue!==void 0)return{boolValue:n.boolValue};if(n?.textValue!==void 0)return{textValue:n.textValue};if(n?.textDataValue!==void 0)return{textDataValue:n.textDataValue};if(n?.slotContentIdValue)return{slotContentIdValue:n.slotContentIdValue}}function aX(e,t,n,r){let i=[...e];for(let e of t){let t=iX(e);if(!e.defID||!t)continue;let a={id:e.defID,value:structuredClone(t),origin:`assignment`};n!==void 0&&(a.rank=n),r!==void 0&&(a.ownerId=r);let o=i.findIndex(e=>CY(e.id,a.id));if(o===-1){i.push(a);continue}let s=i[o];i[o]={...a,superseded:[...s.superseded??[],structuredClone(s.value)]}}return i}function oX(e,t,n){let r={...e},i=e.componentPropRefs;for(let e of i??[]){if(!e.defID||e.isDeleted)continue;let i=t.find(t=>CY(t.id,e.defID));if(!i)continue;let{value:a,origin:o}=i,s=e=>{n?.({definitionId:structuredClone(i.id),field:e,origin:o},i)};if(e.componentPropNodeField===`VISIBLE`&&a.boolValue!==void 0)r.visible=a.boolValue,s(`visible`);else if(e.componentPropNodeField===`TEXT_DATA`){let e=typeof a.textValue==`string`?a.textValue:a.textValue?.characters??a.textDataValue?.characters;e!==void 0&&(e!==r.textData?.characters&&(r.derivedTextData=void 0),r.textData={...r.textData,characters:e},s(`textData`))}else e.componentPropNodeField===`OVERRIDDEN_SYMBOL_ID`&&a.guidValue?(r.symbolData={...r.symbolData,symbolID:a.guidValue},s(`symbolData`)):e.componentPropNodeField===`SLOT_CONTENT_ID`&&a.slotContentIdValue&&s(`slotContent`)}return r}function sX(e,t){let n=[],r=[];e.type===`INSTANCE`&&e.symbolData?.symbolID&&e.variableModeBySetMap&&r.push({path:[e.symbolData.symbolID],props:{variableModeBySetMap:e.variableModeBySetMap}});for(let i of vq(e)){let{guidPath:e,overriddenSymbolID:a,componentPropAssignments:o,...s}=i,c=e?.guids??[];if(!c.length)continue;let l=o??[];(a||l.length)&&n.push({owner:t,declaredPath:c,path:c,swap:a,assignments:l}),Object.keys(s).length&&r.push({path:c,props:s})}return{structural:n,claims:r}}function cX(e,t,n){for(let r of n??[]){let n=iX(r);n?.guidValue&&e.push(n.guidValue);let i=n?.slotContentIdValue?.guid;i&&(e.push(i),t.push(i))}}const lX=[];function uX(e,t){let n=[],r=e.symbolData?.symbolID;r&&n.push(r);for(let r of vq(e))r.overriddenSymbolID&&n.push(r.overriddenSymbolID),cX(n,t,r.componentPropAssignments);return cX(n,t,e.componentPropAssignments),n}function dX(e){let t=[];for(let n of e){let e=n.initialValue;e?.guidValue&&t.push(Z(e.guidValue))}return t}function*fX({sources:e,children:t},n){let r=e.get(n);r&&(yield*_Y(r,e=>{let n=vY(e);return(n===void 0?void 0:t.get(n))??[]}))}function pX(e){let t=/* @__PURE__ */ new Map,n=/* @__PURE__ */ new Map,r=[],i=/* @__PURE__ */ new Set,a=/* @__PURE__ */ new Set,o=e=>{t.set(e,t.size),n.set(e,t.size-1),r.push(e),i.add(e)};for(let s of e.keys()){if(t.has(s))continue;o(s);let c=[{id:s,next:0}];for(;c.length>0;){let s=c[c.length-1],l=e.get(s.id)??[];if(s.next<l.length){let e=l[s.next++];t.has(e)?i.has(e)&&n.set(s.id,Math.min(n.get(s.id)??0,t.get(e)??0)):(o(e),c.push({id:e,next:0}));continue}c.pop();let u=c.at(-1);if(u&&n.set(u.id,Math.min(n.get(u.id)??0,n.get(s.id)??0)),n.get(s.id)!==t.get(s.id))continue;let d=[],f;do{if((f=r.pop())===void 0)break;i.delete(f),d.push(f)}while(f!==s.id);if(d.length>1||l.includes(s.id))for(let e of d)a.add(e)}}return a}function*mX(e,t){let n=/* @__PURE__ */ new Set;for(let r=t;r!==void 0;r=e(r)){if(n.has(r))return;n.add(r),yield r}}function hX(e,t){let n=/* @__PURE__ */ new Map;return r=>{let i=[],a=null;for(let o=r;o!==void 0;o=e(o)){let e=n.get(o);if(e!==void 0){a=e;break}if(i.includes(o))break;if(i.push(o),t.has(o)){a=o;break}}for(let e of i)n.set(e,a);return a}}function gX(e,t){let n=/* @__PURE__ */ new Set;for(let[,e]of t)for(let t of e)n.add(t);let r=hX(e,n),i=/* @__PURE__ */ new Map,a=(e,t)=>{let n=i.get(e);if(!n)i.set(e,[...t]);else for(let e of t)n.push(e)};for(let[e,n]of t){let t=r(e);t!==null&&a(t,n)}for(let t of n){let n=e(t),i=n===void 0?null:r(n);i!==null&&a(i,[t])}return i}function _X(e,t){let n=/* @__PURE__ */ new Map;for(let[t,r]of e)for(let e of r){let r=n.get(e);r?r.push(t):n.set(e,[t])}let r=new Set(t),i=[...t];for(let e=i.pop();e!==void 0;e=i.pop())for(let t of n.get(e)??[])r.has(t)||(r.add(t),i.push(t));return r}function vX(e){let t=[],n=/* @__PURE__ */ new Map,r=[],i=/* @__PURE__ */ new Map;return{add(e){let a=vY(e);if(a===void 0)return;let o=uX(e,lX);for(let e of lX)i.set(Z(e),a);lX.length=0;let s=e.componentPropDefs;if(!s){o.length>0&&t.push([a,o.map(Z)]);return}let c=dX(s);c.length>0&&n.set(a,c),s.some(e=>e.parentPropDefId)&&r.push(a);let l=[...o.map(Z),...c];l.length>0&&t.push([a,l])},slotAssigners:()=>i,reaching(){let i=[...t],a=/* @__PURE__ */ new Map,o=(t,r)=>{if(t===void 0||r.has(t))return[];let i=a.get(t);if(i)return i;r.add(t);let s=n.get(t)??[],c=o(e(t),r),l=s;return s.length===0?l=c:c.length>0&&(l=[...s,...c]),a.set(t,l),l};for(let t of r){let n=o(e(t),/* @__PURE__ */ new Set([t]));n.length>0&&i.push([t,[...n]])}let s=gX(e,i),c=pX(s);if(c.size===0)return c;let l=_X(s,c);for(let[t,n]of i)if(n.some(e=>l.has(e)))for(let n of mX(e,t))l.add(n);return l}}}function yX(e){let t=vX(t=>{let n=e.sources.get(t);return n&&bY(n)});for(let n of e.sources.values())t.add(n);return{reaching:t.reaching(),slotAssigners:t.slotAssigners()}}function bX({sources:e}){let t=[];for(let[n,r]of e){let i=bY(r);i!==void 0&&e.has(i)||t.push({id:n,document:r.type===`DOCUMENT`})}return[...t.filter(e=>e.document),...t.filter(e=>!e.document)].map(e=>e.id)}function xX(e,t){let n=[];for(let r of fX(e,t)){let i=vY(r),a=bY(r);i!==void 0&&i!==t&&r.type===`SYMBOL`&&a!==void 0&&nX(e,a)===t&&n.push({ownerId:i,componentId:i,held:!0})}return n}function SX(e){let t=e.whole(),{reaching:n,slotAssigners:r}=e.references(),i=t=>{let n=/* @__PURE__ */ new Set;for(let i=t;!n.has(i);){if(n.add(i),nX(e.order,i)!==void 0)return i;let t;for(let n=i;n!==void 0&&t===void 0;){t=r.get(n);let i=e.order.sources.get(n);n=i&&bY(i)}if(t===void 0)return i;i=t}return t},a=/* @__PURE__ */ new Set,o=/* @__PURE__ */ new Map,s=[],c=e=>{let t=s.findIndex(t=>t.componentId===e);return s.slice(t+1).find(e=>e.enteredBy!==null)?.enteredBy??void 0},l=(r,u)=>{o.set(r,`walking`),s.push({componentId:r,enteredBy:u});let d=/* @__PURE__ */ new Map;for(let t of fX(e.order,r)){let e=vY(t);e!==void 0&&d.set(e,d.size)}let f=xX(e.order,r),p=()=>[...e.discover(t,r,a).map(e=>({...e,ownerId:i(e.ownerId)})).filter(({ownerId:t})=>nX(e.order,t)===r),...f].toSorted((e,t)=>(d.get(e.ownerId)??0)-(d.get(t.ownerId)??0)),m=/* @__PURE__ */ new Set,h=p();for(let e=0;e<h.length;e++){let{ownerId:r,componentId:i,held:s}=h[e],u=`${r} ${i}`;if(a.has(r)||m.has(u))continue;m.add(u);let d=rX(t,i),f=o.get(d);if(f===`walking`){let e=s?c(d):r;e!==void 0&&a.add(e)}else if(f===void 0&&n.has(d)&&t.sources.get(d)?.type===`SYMBOL`){let t=a.size;l(d,s?null:r),a.size!==t&&(h=p(),e=-1)}}s.pop(),o.set(r,`done`)};for(let t of bX(e.order))for(let r of fX(e.order,t)){let e=vY(r);e!==void 0&&r.type===`SYMBOL`&&n.has(e)&&!o.has(e)&&l(e,null)}return a}function CX(e){let t;return{ensure(n,r){if(!t&&e.references().reaching.has(n)){t=SX(e);for(let e of t)r?.(e)}},dropped:()=>t??/* @__PURE__ */ new Set}}function wX(e,t){let n=e.properties;t.derivedTextData&&(n.derivedTextData=t.derivedTextData),t.fontSize!==void 0&&(n.fontSize=t.fontSize),t.lineHeight!==void 0&&(n.lineHeight=t.lineHeight),t.letterSpacing!==void 0&&(n.letterSpacing=t.letterSpacing),t.size&&(n.size=t.size,e.derivedSize=t.size),t.transform&&(n.transform=t.transform);let{fillGeometry:r,strokeGeometry:i,vectorData:a}=t;r&&(n.fillGeometry=r,e.inheritedOutlineScale&&(e.inheritedOutlineScale.fill={x:1,y:1})),i&&(n.strokeGeometry=i,e.inheritedOutlineScale&&(e.inheritedOutlineScale.stroke={x:1,y:1})),a&&(n.vectorData=a)}const TX={styleIdForFill:[`fillPaints`,`backgroundPaints`,`backgroundColor`],styleIdForStrokeFill:[`strokePaints`],styleIdForText:[`fontName`,`fontVersion`,`fontSize`,`semanticWeight`,`semanticItalic`,`lineHeight`,`letterSpacing`,`textTracking`,`textDecoration`,`textCase`,`fontVariantCommonLigatures`,`fontVariantContextualLigatures`,`toggledOnOTFeatures`,`toggledOffOTFeatures`,`paragraphSpacing`,`paragraphIndent`,`listSpacing`],styleIdForEffect:[`effects`],styleIdForGrid:[`layoutGrids`]};function EX(e){if(!ai(e)||!ai(e.guid))return!1;let{sessionID:t,localID:n}=e.guid;return t===gF.sessionID&&n===gF.localID}function eZ(e,t){let n=e?.[t];if(n!==void 0||!(t in Cq))return n;let r=Cq[t];return`absent`in r?r.absent:void 0}function tZ(e,t,n){for(let r of Object.keys(TX)){if(!EX(t[r]))continue;let i=TX[r];for(let r of i){if(r in t)continue;let i=eZ(n,r);i===void 0?Reflect.deleteProperty(e.properties,r):t[r]=structuredClone(i)}}}const nZ={fontSize:[`FONT_SIZE`],fontName:[`FONT_FAMILY`,`FONT_STYLE`],lineHeight:[`LINE_HEIGHT`],letterSpacing:[`LETTER_SPACING`],textDecoration:[],textCase:[],paragraphSpacing:[`PARAGRAPH_SPACING`],paragraphIndent:[`PARAGRAPH_INDENT`],listSpacing:[],leadingTrim:[]},rZ={textDecoration:`NONE`,textCase:`ORIGINAL`,paragraphSpacing:0,paragraphIndent:0,listSpacing:0,leadingTrim:`NONE`},iZ=[`variableConsumptionMap`,`parameterConsumptionMap`];function aZ(e){return new Set(nz(e).flatMap(e=>e.variableField===void 0?[]:[e.variableField]))}function oZ(e,t){return nZ[t].some(t=>e.has(t))}function sZ(e,t){return(e??[]).filter(e=>e.variableField===void 0||!t.has(e.variableField))}function cZ(e,t){for(let n of iZ){let r=e[n];if(!r)continue;let i=sZ(r.entries,t);i.length===0?Reflect.deleteProperty(e,n):e[n]={...r,entries:i}}}function lZ(e,t,n){let r=nz(t).filter(e=>e.variableField!==void 0&&n.has(e.variableField));if(cZ(e.properties,n),r.length===0)return;let i=structuredClone(r),a=e.properties.parameterConsumptionMap?.entries??[];e.properties.parameterConsumptionMap={entries:[...a,...i]},xJ(e,{parameterConsumptionMap:{entries:i}})}function uZ(e,t,n){if(`styleIdForText`in t)return;let r=aZ(t),i=CH.filter(e=>e in t||oZ(r,e));if(i.length===0)return;let a=n(e.properties.styleIdForText);if(!a)return;let o=aZ(a),s=e=>a[e]??rZ[e],c=i.filter(e=>s(e)!==void 0||oZ(o,e));for(let n of c){let r=s(n);Reflect.deleteProperty(t,n),r!==void 0&&Object.assign(e.properties,{[n]:structuredClone(r)})}let l=new Set(c.flatMap(e=>nZ[e]));cZ(t,l),lZ(e,a,l)}const dZ=[`fontSize`,`fontName`,`fontVariations`,`detachOpticalSizeFromFontSize`,`letterSpacing`,`lineHeight`,`textCase`,`textAlignHorizontal`,`textAlignVertical`,`textAutoResize`,`styleIdForText`,`fontVariantCommonLigatures`,`fontVariantContextualLigatures`];function fZ(e,t){if(`derivedTextData`in t)return;let n=t.textData;(n!==void 0&&Object.entries(n).some(([t,n])=>!j(n,e.textData?.[t]))||dZ.some(n=>n in t&&!j(e[n],t[n])))&&(e.derivedTextData=void 0)}function pZ(e,t){if(!t)return[];let n=wY(e.get(Z(t))?.overrideKey);return n?[t,n]:[t]}function mZ(e,t,n,r,i,a){let o=n.symbolData?.symbolID,s=function(e,t,n){let r=e.symbolData?.symbolID;return t?[...r?[r]:[],...n].filter(e=>!CY(e,t)):[]}(t,o,r),c=[...pZ(e,t.symbolData?.symbolID),...pZ(e,o)],l=e=>c.some(t=>CY(t,e)),u=[{assignments:n.componentPropAssignments??[],rank:a,ownerId:vY(t)}],d=[],f,p=(t,n)=>{if(!o)throw Error(`Swap target is not an instance`);CY(o,t)||s.push(o),o=t,f=n;for(let t of pZ(e,o))l(t)||c.push(t)};for(let e of i){let t=e.path.length===0||l(e.path[0]);!t||e.path.length>1?d.push(t?{...e,path:e.path.slice(1)}:e):(e.swap&&p(e.swap,e.owner),e.assignments.length&&u.push({assignments:e.assignments,rank:e.owner.rank,ownerId:e.owner.id}))}return{effective:o,replaced:s,swappedBy:f,groups:u,descendant:d}}function hZ(e,t){let n=e.get(t.sourceId);if(n?.type===`INSTANCE`)return t.properties.name;let r=n?.parentIndex?.guid,i=r?e.get(Z(r)):void 0;return i?.isStateGroup===!0?i.name:t.properties.name}function gZ(e,t){let n=xq(t.varValue?.value);return!!n&&!e.has(Z(n))}function _Z(e,t){return t?{mainComponentId:t.mainComponentId??t.sourceId,mainComponentOverrideKey:t.mainComponentOverrideKey??t.overrideKey,propertyClaims:[...t.propertyClaims],variableBindingScales:{...t.variableBindingScales},hasOwnName:e.get(t.sourceId)?.type===`INSTANCE`&&t.hasOwnName}:{mainComponentId:null,mainComponentOverrideKey:void 0,propertyClaims:[],variableBindingScales:{},hasOwnName:!1}}function vZ(e){e.scaleSavedInOwnEffectBindings=_q(e.properties)?.uniformScaleFactor}function yZ(e,t,n,r,{effective:i,replaced:a,groups:o},{base:s,children:c},l){let u=n.symbolData?.symbolID,[,d]=pZ(e,u),f=s&&i&&!CY(u,i)&&r.type===`INSTANCE`?li(r,[`fillPaints`,`styleIdForFill`]):r,p={sourceId:t,sourceComponentId:u,sourceComponentOverrideKey:d,..._Z(e,s),bindingClaims:l,overrideKey:wY(r.overrideKey),properties:{...s&&li(s.properties,nJ),...f,...i&&r.symbolData?{symbolData:{...r.symbolData,symbolID:i}}:{},...oz(s?.properties??{},r)},children:c};return r.effects&&vZ(p),r.type===`INSTANCE`&&(p.properties.componentPropAssignments=o.flatMap(e=>e.assignments).filter(t=>!gZ(e,t)),p.ownerAssignedProperties=function(e,t){return e.slice(1).flatMap(e=>e.assignments).filter(t).flatMap(e=>e.defID?[Z(e.defID)]:[])}(o,t=>!gZ(e,t))),s&&a.length&&!p.hasOwnName&&(p.properties.name=s.defaultInstanceName??s.properties.name),p.defaultInstanceName=hZ(e,p),p}const bZ={childrenOf:e=>e.children,isInstance:e=>e.mainComponentId!==null};function xZ(e){return _Y(e,e=>e.children)}var SZ=class extends Error{diagnostic;constructor(e,t){super(t),this.diagnostic=e,this.name=`InstancePathError`}},CZ=class extends Error{count;constructor(e,t){super(`Expected one instance-path target for ${Z(t)}; found ${e}`),this.count=e,this.name=`SegmentError`}};function wZ(e,t,n,r){return new SZ({ownerId:e,mainComponentId:t,path:structuredClone(n),reason:r.count===0?`missing-target`:`ambiguous-target`},`Override declared by ${e}, path [${n.map(Z).join(`, `)}]: ${r.message}`)}function TZ(e,t){let n=Z(t),{count:r,match:i}=gY(e.children,bZ,e=>CY(e.overrideKey,t)||e.sourceId===n);if(!i)throw new CZ(r,t);return i}function EZ(e,t){return CY(e.properties.symbolData?.symbolID,t)||CY(e.mainComponentOverrideKey,t)||CY(e.sourceComponentOverrideKey,t)||CY(e.sourceComponentId,t)}function eQ(e,t){let n=e;for(let[r,i]of t.entries())r===0&&EZ(e,i)||(n=TZ(n,i));return n}function tQ(e,t,n=()=>/* @__PURE__ */ new Set){return{index:e,options:t,assignedFields:/* @__PURE__ */ new WeakMap,replacedComponents:/* @__PURE__ */ new WeakMap,dropped:n}}function nQ(e,t,n){let r=t=>{let n=e.sources.get(t);return n&&bY(n)},i=/* @__PURE__ */ new Set;for(let e=r(n);e!==void 0;e=r(e)){if(e===t)return!0;if(i.has(e))return!1;i.add(e)}return!1}function rQ(e){let t=[e.mainComponentId??e.sourceId],n=e=>{if(e.slotContentId!==void 0&&t.push(e.slotContentId),!bZ.isInstance(e))for(let t of e.children)n(t)};for(let t of e.children)n(t);return t}function iQ({index:e,dropped:t},n,r){let i=t();if(i.size===0)return!1;let a=rQ(n);for(let t of i){let n=e.sources.get(t);if(n&&TY(n,r)&&a.some(n=>nQ(e,n,t)))return!0}return!1}function aQ({index:e,assignedFields:t},n,r,i,a){let o=t.get(i),s=Object.fromEntries(Object.entries(a.props).filter(([e])=>{let t=o?.get(e);return t===void 0||t>=r}));uZ(i,s,e.textStyle),Object.keys(s).length!==0&&(tZ(i,s,e.sources.get(i.sourceId)),xJ(i,s),fZ(i.properties,s),Object.assign(i.properties,oL(s),function(e,t){return{...oz(e,t),...function(e,t){return`variableModeBySetMap`in t?vR(e,t,`clear`):mR}(e,t)}}(i.properties,s)),`name`in s&&(i.hasOwnName=!0),`effects`in s&&vZ(i),n.propertyClaims.push({declaredBy:n.sourceId,path:structuredClone(a.path),properties:s}))}function oQ(e,t,n){let{index:r,replacedComponents:i}=e,a=t;for(let[t,o]of n.entries()){let s=n.slice(t);if((i.get(a)??[]).some(e=>tX(r,e,s)))return!0;if(!(t===0&&EZ(a,o)))try{a=TZ(a,o)}catch(t){if(!(t instanceof CZ))throw t;return t.count===0&&iQ(e,a,o)}}return!1}function sQ(e,t,n){try{return eQ(t,n)}catch(r){if(!(r instanceof CZ))throw r;let i=wZ(t.sourceId,t.mainComponentId,n,r);if(i.diagnostic.reason===`missing-target`&&oQ(e,t,n))return;let{options:a}=e;if(!a.onUnresolvedProperty)throw i;a.onUnresolvedProperty(i.diagnostic)}}function cQ(e,t,n,r){for(let i of r){let r=sQ(e,t,i.path);r&&aQ(e,t,n,r,i)}}function lQ(e,t,n){if(!e.options.derivedBounds)return;let r=n.derivedSymbolData;for(let n of r??[]){let r=n.guidPath?.guids;if(!r?.length)continue;let i=sQ(e,t,r);i&&i!==t&&wX(i,n)}}const uQ=/* @__PURE__ */ new Set,dQ=/* @__PURE__ */ new WeakMap;function fQ(e,t,n){for(let r of nz(e))fL(r.variableData,e=>{let r=t(e);r&&n.add(r)});for(let r of e.textData?.styleOverrideTable??[])fQ(r,t,n);for(let r of vq(e))fQ(r,t,n)}function pQ(e){let t=_q(e)?.symbolID,n=vq(e).flatMap(({overriddenSymbolID:e})=>e?[e]:[]);return t?[t,...n]:n}function mQ({sources:e,children:t,variables:n}){let r=i=>{let a=dQ.get(i);if(a)return a;dQ.set(i,uQ);let o=/* @__PURE__ */ new Set;fQ(i,n.variableIdOf,o);let s=/* @__PURE__ */ new Set;for(let e of o)for(let t of n.collectionsReachedFrom(e))s.add(t);let c=e=>{for(let t of e?r(e):uQ)s.add(t)},l=vY(i),u=l?t.get(l):void 0;for(let e of u??[])c(e);for(let t of pQ(i))c(e.get(Z(t)));let d=s.size?s:uQ;return dQ.set(i,d),d};return r}const hQ=/* @__PURE__ */ new Map,gQ=[],_Q=/* @__PURE__ */ new WeakMap,vQ=/* @__PURE__ */ new WeakMap;function yQ(e){let t=e?.variableModeBySetMap;if(!e||typeof t!=`object`||!t)return;let n=_Q.get(t);if(n)return n;let r=_R(e);return _Q.set(t,r),r}function bQ(e,...t){let n=t.filter(e=>!!e?.size);if(n.length===0)return e;let r=new Map(e);for(let[t,i]of n.flatMap(e=>[...e])){let n=i??e.get(t);n?r.set(t,n):r.delete(t)}return r}function xQ(e){let t=vQ.get(e);if(t)return t;let n=/* @__PURE__ */ new Map;return vQ.set(e,n),n}function SQ(e){if(e.length<2)return e[0];let t=/* @__PURE__ */ new Map;for(let[n,r]of e.flatMap(e=>[...e]))t.has(n)||t.set(n,r);return t}function CQ(e,t){let n=[],r=[],i=[];for(let a of e)if(!TY(t,a.path[0]))i.push(a);else if(a.path.length===1)n.push(a.modes);else{let e={path:a.path.slice(1),modes:a.modes};r.push(e),i.push(e)}if(n.length!==0||r.length!==0)return{ending:SQ(n),continuing:r,passing:i}}function wQ(e){let{sources:t,variables:n}=e,r=xQ(t),i=mQ(e),a=e=>e?t.get(Z(e)):void 0,o=e=>{let n=r.get(e);if(n)return n;let i=t.get(e),s=i?bY(i):void 0,c=s?o(s):hQ,l=i?.type===`INSTANCE`?a(i.symbolData?.symbolID):void 0,u=bQ(c,yQ(i)??yQ(l));return r.set(e,u),u},s=(e,t)=>e.get(t)??n.defaultModes.get(t),c=(e,t,n)=>{let r=o(n);if(e.placed===r)return!1;let a=i(t),c=e.expandedComponent?i(e.expandedComponent):a,l=t=>(a.has(t)||c.has(t))&&s(e.placed,t)!==s(r,t);return[...e.placed.keys(),...r.keys()].some(l)},l=(e,t,n)=>{if(n.length===0)return gQ;let r=e.symbolData?.symbolID,i=[a(t),a(r)];return function(e,t){return e.flatMap(e=>{let n=t(e.path[0])?e.path.slice(1):e.path;return n.length?[{path:n,modes:e.modes}]:[]})}(n,e=>CY(e,t)||CY(r,e)||i.some(t=>t!==void 0&&TY(t,e)))};return{atParentOf(e){let n=t.get(e),r=n?bY(n):void 0;return{placed:r?o(r):hQ,descendantClaims:gQ}},enter(e,t,n,r){if(e.expandedComponent===t)return e;let i=e.descendantClaims.length?CQ(e.descendantClaims,t):void 0,o=yQ(t),s=i?.ending;if(!n)return!o&&!i?e:{placed:bQ(e.placed,o,s),descendantClaims:i?.passing??e.descendantClaims};let c=a(n),u=[...i?.continuing??gQ,...r.flatMap(({path:e,props:t})=>{let n=yQ(t);return n&&e.length?[{path:e,modes:n}]:[]})];return{placed:bQ(e.placed,o??yQ(c),s),descendantClaims:l(t,n,u),expandedComponent:c}},applySavedSize(e,t,n){t.type===`INSTANCE`&&t.size&&(e.properties.size=structuredClone(t.size),c(n,t,e.sourceId)||(e.derivedSize=structuredClone(t.size)))}}}function TQ(e,t,n){if(t===1&&n===1)return;let r=e.inheritedOutlineScale??{fill:{x:1,y:1},stroke:{x:1,y:1}};e.inheritedOutlineScale={fill:{x:r.fill.x*t,y:r.fill.y*n},stroke:{x:r.stroke.x*t,y:r.stroke.y*n}}}function EQ(e,t,n){if(!t?.properties.size||!n.size)return;let r=yq(n);e$(e,{x:t.properties.size.x*r,y:t.properties.size.y*r},n.size)}function e$(e,t,n){if(t.x===n.x&&t.y===n.y)return;let r=e.properties.stackMode&&e.properties.stackMode!==`NONE`;for(let i of e.children){let e=i.properties;if(r&&e.stackPositioning!==`ABSOLUTE`||!e.size)continue;let a=e.transform??{m00:1,m01:0,m02:0,m10:0,m11:1,m12:0},o=o0({x:a.m02,y:a.m12,width:e.size.x,height:e.size.y},{width:t.x,height:t.y},{width:n.x,height:n.y},dW(e.horizontalConstraint),dW(e.verticalConstraint),TW(e)),s={x:o.width,y:o.height};e$(i,e.size,s),e.type===`VECTOR`&&e.size.x>0&&e.size.y>0&&TQ(i,s.x/e.size.x,s.y/e.size.y),e.size=s,e.transform=t$(a,o)}}function t$(e,t){let n={...e,m02:t.x,m12:t.y};return t.flipsX&&(n.m00=-e.m00,n.m10=-e.m10,n.m02+=t.width*e.m00,n.m12+=t.width*e.m10),t.flipsY&&(n.m01=-e.m01,n.m11=-e.m11,n.m02+=t.height*e.m01,n.m12+=t.height*e.m11),n}const n$=(e,t)=>({x:e.x*t,y:e.y*t});function r$(e,t){e.fontSize!==void 0&&(e.fontSize*=t);for(let n of[`lineHeight`,`letterSpacing`]){let r=e[n];r?.units===`PIXELS`&&(e[n]={...r,value:r.value*t})}if(e.textData?.styleOverrideTable){e.textData=structuredClone(e.textData);for(let n of e.textData.styleOverrideTable??[])r$(n,t)}if(!e.derivedTextData)return;let n=structuredClone(e.derivedTextData);n.layoutSize&&=n$(n.layoutSize,t),n.truncatedHeight!==void 0&&(n.truncatedHeight*=t);for(let e of n.glyphs??[])e.position=n$(e.position,t),e.fontSize*=t;for(let e of n.baselines??[])e.position=n$(e.position,t),e.width*=t,e.lineHeight*=t,e.lineAscent*=t,e.lineY!==void 0&&(e.lineY*=t);e.derivedTextData=n}const i$=[`stackPadding`,...Object.values(Eq)],a$=[`strokeWeight`,`cornerRadius`,`rectangleTopLeftCornerRadius`,`rectangleTopRightCornerRadius`,`rectangleBottomLeftCornerRadius`,`rectangleBottomRightCornerRadius`],o$=[`fontSize`,`lineHeight`,`letterSpacing`,`textData`,`derivedTextData`],s$=[...i$,...a$,...o$,`dashPattern`,`effects`,`size`,`transform`];function c$(e,t){for(let n of a$){let r=e[n];typeof r==`number`&&(e[n]=r*t)}e.dashPattern&&=e.dashPattern.map(e=>e*t),e.effects&&=e.effects.map(e=>({...e,offset:e.offset?{x:e.offset.x*t,y:e.offset.y*t}:e.offset,radius:typeof e.radius==`number`?e.radius*t:e.radius,spread:typeof e.spread==`number`?e.spread*t:e.spread}))}function l$(e,t){let n=yq(t);if(!Number.isFinite(n)||n<=0)throw Error(`Invalid instance uniform scale`);if(n!==1){for(let t of xZ(e)){t.layoutScale=(t.layoutScale??1)*n;for(let e of Object.keys(t.variableBindingScales??{}))t.variableBindingScales&&e!==`opacity`&&e!==`rotation`&&(t.variableBindingScales[e]*=n);let e=t.properties;r$(e,n),c$(e,n);for(let t of i$){let r=e[t];typeof r==`number`&&(e[t]=r*n)}e.type===`VECTOR`&&TQ(t,n,n),e.size&&={x:e.size.x*n,y:e.size.y*n},e.transform&&={...e.transform,m02:e.transform.m02*n,m12:e.transform.m12*n},t.derivedSize&&={x:t.derivedSize.x*n,y:t.derivedSize.y*n}}for(let n of s$){let r=t[n];r!==void 0&&Object.assign(e.properties,{[n]:structuredClone(r)})}}}function u$(e){let t=e.componentLoops??CX({order:e,references:function(e){let t;return()=>(t??={current:e()}).current}(()=>yX(e)),whole:()=>e,discover:f$}),n=n=>(r,i={})=>p$(e,r,n,i,{loops:t,dropped:t.dropped});return{instance:n(`INSTANCE`),component:n(`SYMBOL`),page:n(`CANVAS`)}}const d$=()=>void 0;function f$(e,t,n){let r=[];return p$(e,t,`SYMBOL`,{onUnresolvedProperty:d$,onUnresolvedAssignment:d$,onMissingComponent:d$,onMissingSlotContent:d$},{dropped:()=>n,onChoice:e=>r.push(e)}),r}function p$(e,t,n,r,i){let{sources:a,children:o}=e,s=[],c=wQ(e),l=tQ(e,r,i.dropped),u=({boundary:t})=>t?.replaced.some(n=>tX(e,n,t.path))??!1,d=(e,t)=>{if(t.count===0&&u(e))return;let n=wZ(e.owner.id,e.owner.mainComponentId,e.declaredPath,t);if(t.count!==0||!r.onUnresolvedAssignment)throw n;e.owner.unresolved.push({...n.diagnostic,assignments:structuredClone(e.assignments)})},f=(t,n)=>{let r=/* @__PURE__ */ new Map;for(let i of n){let[n]=i.path,{count:a,topChild:o}=eX(e,t,n);if(!o?.guid){d(i,new CZ(a,n));continue}let s=Z(o.guid),c=TY(o,n),l={...i,path:c?i.path.slice(1):i.path},u=r.get(s);u?u.push(l):r.set(s,[l])}return r},p=(e,t)=>{let n=[],i=/* @__PURE__ */ new Map,o=[],s,c,l=oX(e,t,(e,t)=>{if(n.push(e),t.origin===`assignment`&&t.rank!==void 0&&i.set(e.field,t.rank),e.field===`symbolData`&&t.rank!==void 0&&t.ownerId&&(c={ownerId:t.ownerId,rank:t.rank}),e.field===`symbolData`)for(let e of t.superseded??[])e.guidValue&&o.push(e.guidValue);if(e.field===`slotContent`){let e=xq(t.value);s=e?Z(e):void 0}});if(s&&!a.has(s)){if(!r.onMissingSlotContent)throw Error(`Missing slot content ${s}`);r.onMissingSlotContent({slotId:vY(e)??``,slotContentId:s}),s=void 0}return{source:l,claims:n,bound:i,symbolOwner:c,superseded:o,slotContent:s}},m=(e,t)=>{let n=s.length-1;for(;n>=0&&s[n].componentId!==e;)n--;if(n<0)return!1;let{rank:r}=s[n];return t<r?!1:s.slice(n+1).every(e=>e.chosenAt>=r)},h=e=>r.onCyclicComponent?.({instanceId:e}),g=(e,{effective:t,swappedBy:n},r,a)=>{if(!t)return;let o=Z(t),s=n?{ownerId:n.id,rank:n.rank}:r??{ownerId:e,rank:a};return i.onChoice?.({ownerId:s.ownerId,componentId:o}),i.loops?.ensure(o,h),m(o,s.rank)?(i.loops&&h(e),null):s},_=(e,t,n,o,u,d)=>{r.onProgress?.();let f=a.get(e);if(!f)throw Error(`Missing source node ${e}`);d===void 0&&i.loops?.ensure(e,h);let m=p(f,t),{source:_}=m,x=f.type===`SYMBOL`||d!==void 0;x&&s.push({componentId:e,rank:o,chosenAt:d??o});try{let i={id:e,rank:o,mainComponentId:null,unresolved:[]},s=sX(_,i),d=[...s.structural,...n].sort((e,t)=>t.owner.rank-e.owner.rank),p=mZ(a,f,_,m.superseded,d,o),h=g(e,p,m.symbolOwner,o);if(h===null)return null;let x=c.enter(u,f,p.effective,s.claims),S;S=p.effective&&h?v(i,{...p,effective:p.effective},o,h.rank,x):m.slotContent?b(m.slotContent,p.descendant,o,x):y(e,_,t,p.groups,p.descendant,o,x);let C=yZ(a,e,f,_,p,S,m.claims);m.slotContent&&(C.slotContentId=m.slotContent),l.assignedFields.set(C,m.bound),S.base&&p.replaced.length&&l.replacedComponents.set(C,p.replaced),bJ(C,_);let te=S.dangling?s.claims.filter(({path:e})=>e.length===1&&EZ(C,e[0])):s.claims;ee(C,S.base,_,te,o,!S.dangling,x);for(let e of i.unresolved)r.onUnresolvedAssignment?.({...e,mainComponentId:C.mainComponentId});return C}finally{x&&s.pop()}},v=(t,{effective:n,replaced:o,groups:s,descendant:c},l,u,d)=>{let f=Z(n);if(!a.has(f)||i.dropped().has(f)){if(!r.onMissingComponent)throw Error(`Missing source node ${f}`);return r.onMissingComponent({ownerId:t.id,componentId:f}),{base:null,children:[],dangling:!0}}t.mainComponentId=rX(e,f);let p=c.map(e=>o.length?{...e,boundary:{replaced:o,path:e.path}}:e),m=s.filter(e=>e.assignments.length).map(e=>({owner:{...t,id:e.ownerId??t.id,rank:e.rank},declaredPath:[],path:[],assignments:e.assignments})),h=_(f,[],[...m,...p],l+1,d,u);return h?{base:h,children:h.children}:{base:null,children:[],dangling:!0}},y=(e,t,n,r,i,a,o)=>{let s=t.type===`SYMBOL`?r.reduce((e,t)=>aX(e,t.assignments,t.rank,t.ownerId),(t.componentPropDefs??[]).flatMap(e=>e.id&&e.initialValue?[{id:e.id,value:structuredClone(e.initialValue),origin:`default`}]:[])):n;return x(e,s,i,a,o)},b=(e,t,n,r)=>x(e,[],t,n,r),x=(e,t,n,r,a)=>{let s=f(e,n);return{base:null,children:(o.get(e)??[]).flatMap(e=>{if(!e.guid)throw Error(`Indexed child has no GUID`);let n=Z(e.guid);return i.dropped().has(n)?[]:_(n,t,s.get(n)??[],r+1,a)??[]})}},ee=(e,t,n,r,i,a,o)=>{cQ(l,e,i,r),l$(e,n),EQ(e,t,n),c.applySavedSize(e,n,o),a&&lQ(l,e,n)};if(a.get(t)?.type!==n){let e={INSTANCE:`an instance`,SYMBOL:`a component`,CANVAS:`a page`}[n];throw Error(`Expected ${e} source`)}let S=_(t,[],[],0,c.atParentOf(t));if(!S)throw Error(`Instance ${t} would contain its own component`);return S}const m$=/* @__PURE__ */ new Set([`childIds`,`source`,`instanceOverrides`]);function h$(e){return e instanceof Map||e instanceof Set?!0:typeof e!=`object`||!e||ArrayBuffer.isView(e)?!1:Object.values(e).some(h$)}const g$=/* @__PURE__ */ new WeakSet;function _$(e){return g$.has(e)?!0:!h$(e)&&(g$.add(e),!0)}function v$(e,t){for(let n of Object.keys(e)){if(m$.has(n))continue;let r=Reflect.get(e,n),i=Reflect.get(t,n);r!==i&&typeof r==`object`&&r&&typeof i==`object`&&i&&(Array.isArray(r)&&Array.isArray(i)&&r.length+i.length===0||j(r,i)&&_$(i))&&Reflect.set(e,n,i)}let n=e.source.fig.layout,r=t.source.fig.layout;n&&n!==r&&j(n,r)&&(e.source.fig.layout=r)}function y$(e){if(e===`DOCUMENT`||e===`VARIABLE`)throw Error(`Cannot materialize ${e} as an instance descendant`)}function b$(e,t,n,r,i={}){let{blobs:a=[],sourceChildren:o=/* @__PURE__ */ new Map,existingNodes:s=/* @__PURE__ */ new Map,recordId:c,motion:l}=i;if(!e.getNode(t))throw Error(`Missing materialization parent`);let u=/* @__PURE__ */ new Map,d=t=>{if(u.has(t))throw Error(`Repeated or cyclic instance occurrence`);let n=oG(t.properties,a,`occurrence`);l&&Object.assign(n,l(t.properties)),function(e,t){let n=t.inheritedOutlineScale;n&&(e.fillGeometry&&=wc(e.fillGeometry,n.fill.x,n.fill.y),e.strokeGeometry&&=wc(e.strokeGeometry,n.stroke.x,n.stroke.y))}(n,t),n.nodeType===`TEXT`&&t.derivedSize&&(n.derivedLayout={width:t.derivedSize.x,height:t.derivedSize.y}),y$(n.nodeType);let i=s.get(t);if(i&&(e.getNode(i.id)!==i||i.type!==n.nodeType))throw Error(`Invalid preallocated occurrence ${t.sourceId}`);u.set(t,n);let c=o.get(t);if(c&&e.getNode(c)?.type!==n.nodeType)throw Error(`Invalid source child for ${t.sourceId}`);if(t.mainComponentId!==null){let n=r.get(t.mainComponentId);if(!n||e.getNode(n)?.type!==`COMPONENT`)throw Error(`Missing materialized component ${t.mainComponentId}`)}for(let e of t.children)d(e)};d(n);let f=new Map(s),p=(e,t,n)=>{if(n)for(let r of e.bindingClaims)r.origin===`assignment`&&r.field===`visible`&&N(n.instanceOverrides,n.id,t.id,`visible`,t.visible)},m=(t,n,r,i,a)=>{let o=a?void 0:c?.(t);return o?e.createNodeWithId(o,n,r,i):e.createNode(n,r,i)},h=(t,i,a)=>{let c=u.get(t);if(!c)throw Error(`Missing prepared occurrence`);let{nodeType:l,...d}=c;y$(l);let g=function(e,t){let n=ys();return n.orderKey=e.properties.parentIndex?.position??null,n.fig.layout=t.source?.fig.layout??null,n.fig.uniformScaleFactor=_q(e.properties)?.uniformScaleFactor??null,n}(t,c),_=Object.assign(d,{variableAssignmentScales:xz(t.mainComponentId===null?1:_J(t)),componentScale:_J(t),variableBindingScales:{...Sz(d.boundVariables??{},t.layoutScale??1,t.variableBindingScales),...pR(d.variableBindingScales,t.scaleSavedInOwnEffectBindings)},componentId:t.mainComponentId===null?o.get(t)??null:r.get(t.mainComponentId),source:g}),v=s.get(t);if(v&&v.parentId!==i)throw Error(`Preallocated occurrence has wrong parent ${t.sourceId}`);let y=v??m(t,l,i,_,a);v&&e.updateNode(v.id,_);let b=e.getNode(o.get(t)??``);if(b&&v$(y,b),f.set(t,y),v&&t!==n&&y.type===`COMPONENT`)return y;p(t,y,a),x$(a,y,t);let x=o.get(t);return a&&t.mainComponentId!==null&&x&&(N(a.instanceOverrides,a.id,y.id,`sourceComponentId`,x),e.getNode(x)?.componentId!==y.componentId&&N(a.instanceOverrides,a.id,y.id,`componentId`,y.componentId)),y.childIds=t.children.map(e=>h(e,y.id,y.type===`INSTANCE`?y:a).id),y},g=h(n,t);return E$(e,f),{root:g,nodes:f}}function x$(e,t,{ownerAssignedProperties:n=[]}){if(e)for(let r of n)Object.hasOwn(t.componentPropertyAssignments,r)&&N(e.instanceOverrides,e.id,t.id,ts(r),t.componentPropertyAssignments[r])}function S$(e,t,n){return e.kind===`text`?typeof t==`object`&&!!t&&`characters`in t:e.kind!==`text-style`||!!n.textStyleId||EX(t)}function C$(e,t,n,r){if(!Array.isArray(r))return;let i=!1;for(let[a,o]of r.entries()){if(!o.colorVar?.value?.alias)continue;let r=wo(`${n}/${a}/color`);N(e.instanceOverrides,e.id,t.id,r,t.boundVariables[`${n}/${a}/color`]??null),i=!0}i&&N(e.instanceOverrides,e.id,t.id,`boundVariables`)}function w$(e,t,n){if(n.variableModeBySetMap)for(let r of _R(n).keys()){let n=is(r);N(e.instanceOverrides,e.id,t.id,n)}}function T$(e,t,n){if(!Array.isArray(n))return;let r=!1,i=tR(n);for(let[a,o]of n.entries()){let n=i[a];if(n!==null)for(let i of ta){if(!sR(o,i))continue;let a=ia(n,i);N(e.instanceOverrides,e.id,t.id,wo(a),t.boundVariables[a]??null),r=!0}}r&&N(e.instanceOverrides,e.id,t.id,`boundVariables`)}function E$(e,t){for(let[n,r]of t)if(r.type===`INSTANCE`)for(let i of n.propertyClaims){let a=eQ(n,i.path),o=t.get(a);if(!o)throw Error(`Unmaterialized property claim target`);for(let e of Object.keys(Cq)){if(!(e in i.properties))continue;let t=Cq[e];if(S$(t,i.properties[e],o)){for(let e of t.scene){let t=o[e];N(r.instanceOverrides,r.id,o.id,e,structuredClone(t))}t.kind===`paint`&&C$(r,o,t.scene[0],i.properties[e]),e===`effects`&&T$(r,o,i.properties[e])}}yJ(e,r,o,i.properties),w$(r,o,i.properties)}}function De(e,t=/* @__PURE__ */ new Set){for(let n of e.children)n.slotContentId!==void 0&&t.add(n.slotContentId),De(n,t);return t}function Oe(e,t){let n={records:[],hidden:[]},r=(e,r)=>{let i=t.get(r);i&&n.records.push([e,i.id])},i=e=>{let r=t.get(e),i=e.properties.componentPropAssignments??[],a=De(e),o=i.filter(e=>{let t=xq(e.varValue?.value);return t!==void 0&&!a.has(Z(t))});r&&o.length>0&&n.hidden.push([r.id,o])},a=e=>{for(let t of e.children)if(t.slotContentId===void 0)a(t);else{r(t.slotContentId,t);for(let e of t.children)o(e,!0)}},o=(e,t)=>{if(t&&r(e.sourceId,e),e.mainComponentId===null)for(let n of e.children)o(n,t);else i(e),a(e)};return o(e,!1),n}function ke(e,t,n){if(e.mainComponentId===null){for(let r of e.children)ke(r,t,n);return}let r=n.get(e.mainComponentId);if(!r)throw Error(`Missing component occurrence ${e.mainComponentId}`);let i=r.materialized.nodes,a=(e,r)=>{let o=i.get(r),s=new Map((o?t.getChildren(o.id):[]).map((e,t)=>[e.id,t])),c=new Map(r.children.map(e=>[e.sourceId,e])),l=e=>{let t=c.get(e.sourceId),n=t&&i.get(t);return n&&s.get(n.id)};e.children=e.children.filter(e=>l(e)!==void 0).toSorted((e,t)=>(l(e)??0)-(l(t)??0));for(let r of e.children){let e=c.get(r.sourceId);r.mainComponentId!==null||r.slotContentId||!e?ke(r,t,n):a(r,e)}};a(e,r.occurrence)}function*Ae(e,t){let n=/* @__PURE__ */ new Map;for(let e of t.children){if(n.has(e.sourceId))throw Error(`Ambiguous source child ${e.sourceId}`);n.set(e.sourceId,e)}for(let t of e.children){let e=n.get(t.sourceId);if(!e)throw Error(`Missing source child ${t.sourceId}`);yield[t,e]}}function je(e,t){let n=/* @__PURE__ */ new Map,r=(e,i)=>{let a=t.materialized.nodes.get(i);if(a){n.set(e,a);for(let[t,n]of Ae(e,i))r(t,n)}};return r(e,t.occurrence),n}function Me(e,t,n){let r=[],i=(e,n,a,o)=>{for(let[s,c]of Ae(e,n)){let e=t.nodes.get(s),n=o.get(c);if(!e||!n)throw Error(`Missing materialized correspondence for ${s.sourceId}`);r.push({owner:a,target:e,source:n}),s.slotContentId||s.mainComponentId===c.mainComponentId&&i(s,c,a,o)}};for(let r of xZ(e)){if(r.mainComponentId===null)continue;let e=n.get(r.mainComponentId),a=t.nodes.get(r);if(!e||!a)throw Error(`Missing component ${r.mainComponentId}`);i(r,e.occurrence,a,e.materialized.nodes)}for(let{owner:e,target:t,source:n}of r)N(e.instanceOverrides,e.id,t.id,`sourceComponentId`,n.id),t.type===`INSTANCE`&&t.componentId!==n.componentId&&N(e.instanceOverrides,e.id,t.id,`componentId`,t.componentId)}function Ne(e,t){let n=/* @__PURE__ */ new Map,r=(e,t,o)=>{for(let[s,c]of Ae(e,t)){let e=o.get(c);if(!e)throw Error(`Unmaterialized source child ${c.sourceId}`);if(n.set(s,e.id),s.mainComponentId!==null)i(s);else if(s.slotContentId)for(let e of s.children)a(e);else r(s,c,o)}},i=e=>{if(e.mainComponentId===null)throw Error(`Expected instance occurrence`);let n=t.get(e.mainComponentId);if(!n)throw Error(`Missing component occurrence ${e.mainComponentId}`);r(e,n.occurrence,n.materialized.nodes)},a=e=>{if(e.mainComponentId!==null)i(e);else for(let t of e.children)a(t)};return a(e),n}function Pe(e,t,n,r){let i=r??/* @__PURE__ */ new Map;if(!r)for(let t of e.getAllNodes())for(let e of t.componentPropertyDefinitions)i.set(e.id,e.type);for(let e of n){let n;e.componentPropertyDefinitions.forEach((r,a)=>{if(i.set(r.id,r.type),r.type!==`INSTANCE_SWAP`)return;let o=t.get(r.defaultValue);o&&(n??=[...e.componentPropertyDefinitions],n[a]={...r,defaultValue:o})}),n&&(e.componentPropertyDefinitions=n)}for(let e of n){let n;for(let r in e.componentPropertyAssignments){if(i.get(r)!==`INSTANCE_SWAP`)continue;let a=t.get(e.componentPropertyAssignments[r]);a&&(n??={...e.componentPropertyAssignments},n[r]=a)}n&&(e.componentPropertyAssignments=n)}}function Fe(e,t){for(let n of t){if(n.type!==`COMPONENT`||!n.parentId||n.variantPropSpecs.length===0)continue;let t=e.getNode(n.parentId);if(t?.type!==`COMPONENT_SET`)continue;let r=new Map(t.componentPropertyDefinitions.map(e=>[e.id,e.name])),i={};for(let e of n.variantPropSpecs)i[r.get(e.propDefId)??e.propDefId]=e.value;e.updateNode(n.id,{componentPropertyValues:i})}}const Ie=[`styleIdForFill`,`styleIdForStrokeFill`,`styleIdForText`,`styleIdForEffect`,`styleIdForGrid`];function Le(e){return e.vectorData?.styleOverrideTable??[]}function Re(e,t,n){let r=/* @__PURE__ */ new Set;return bq(e,e=>{for(let i of[e,...e.textData?.styleOverrideTable??[],...Le(e)])for(let e of Ie){let a=i[e];if(!a)continue;let o=a.guid?Z(a.guid):t(a);o&&n.has(o)&&r.add(o)}}),r}function ze(e,t,n){let r=/* @__PURE__ */ new Set,i=e=>{e&&r.add(Z(e))},a=e=>{i(e.value?.guidValue),i(e.varValue?.value?.symbolIdValue?.guid)};return bq(e,(e,o)=>{i(_q(e)?.symbolID),i(o?.overriddenSymbolID);for(let i of e.componentPropDefs??[])if(i.type===`INSTANCE_SWAP`&&a({value:i.initialValue,varValue:i.varValue}),i.type===`INSTANCE_SWAP`||i.type===`SLOT`)for(let e of i.preferredValues?.instanceSwapValues??[]){if(!e.key)continue;let i=t?.({assetRef:{key:e.key,version:e.version}});if(i)r.add(i);else{if(!n)throw Error(`Unresolved preferred component ${e.key}`);n(e.key)}}for(let t of e.componentPropAssignments??[])a(t)}),r}function Be(e){let t=/* @__PURE__ */ new Set;return bq(e,e=>{for(let n of e.componentPropAssignments??[]){let e=xq(n.varValue?.value);e&&t.add(Z(e))}}),t}function Ve(e,t){for(let n of e??[])n.type===`PATTERN`&&n.sourceNodeId&&t.add(Z(n.sourceNodeId))}function He(e){let t=/* @__PURE__ */ new Set;return bq(e,e=>{Ve(e.fillPaints,t),Ve(e.strokePaints,t),Ve(e.textDecorationFillPaints,t);for(let n of Le(e))Ve(n.fillPaints,t);for(let n of e.textData?.styleOverrideTable??[])Ve(n.fillPaints,t),Ve(n.textDecorationFillPaints,t)}),t}function Ue(e){for(let t of e){if(t.pluginData&&t.pluginData.length>1){let e=/* @__PURE__ */ new Map;for(let n of t.pluginData)e.set(`${n.pluginID} ${n.key} ${n.value}`,n);e.size<t.pluginData.length&&(t.pluginData=[...e.values()])}if(t.pluginRelaunchData&&t.pluginRelaunchData.length>1){let e=/* @__PURE__ */ new Map;for(let n of t.pluginRelaunchData)e.set(`${n.pluginID} ${n.command} ${n.message} ${n.isDeleted}`,n);e.size<t.pluginRelaunchData.length&&(t.pluginRelaunchData=[...e.values()])}}}function We(e){let t=lr(e);if(!t)return null;let n=new DataView(e.buffer,e.byteOffset,e.byteLength),r=n.getUint32(8,!0),i=12,a=[];for(;i<e.length&&!(i+4>e.length);){let t=n.getUint32(i,!0);if((i+=4)+t>e.length)throw Error(`Corrupted .fig file: chunk at offset ${i-4} declares length ${t} but only ${e.length-i} bytes remain`);a.push(e.slice(i,i+t)),i+=t}return a.length<2?null:{schemaDeflated:a[0],dataRaw:xr(a[1]),version:r,kind:t}}function Ge(e,t,n){let r=We(e);if(!r)throw Error(`Invalid fig-kiwi container`);let i=cn(dn(new bt(Se(r.schemaDeflated))),n);if(t)try{let e=wF(i.schema,r.dataRaw);e.length>0&&t(e)}catch(e){console.warn(`Failed to scan FIG page manifest; continuing with full decode:`,e)}if(!i.decodeMessage)throw Error(`The fig-kiwi schema has no Message`);let a=i.decodeMessage(r.dataRaw),o=a.nodeChanges;if(!Array.isArray(o)||o.length===0)throw Error(`No nodes found in .fig file`);let s=o;return Ue(s),{nodeChanges:s,blobs:(Array.isArray(a.blobs)?a.blobs:[]).map(e=>{let t=typeof e==`object`&&e&&!Array.isArray(e)&&!(e instanceof Uint8Array)?e.bytes:void 0;return t instanceof Uint8Array?t:new Uint8Array(Object.values(t??{}))}),figKiwiVersion:r.version,figSchemaDeflated:r.schemaDeflated,kind:r.kind}}function Ke(e,t){let n=[],r=t.parentId?e.getNode(t.parentId):void 0;for(;r;)r.type===`INSTANCE`&&n.push(r),r=r.parentId?e.getNode(r.parentId):void 0;return t.type===`INSTANCE`&&n.unshift(t),n}function qe(e,t){let n=[];for(let r of Ke(e,t)){let i=ss(r.instanceOverrides,r.id,t),a=i?e.getNode(i):void 0;a&&n.push(a)}return n}function Je(e,t){e.preserveSourceMetadataDuring(()=>{for(let n of t.nodes.values()){let t=Ke(e,n),r=/* @__PURE__ */ new Set;for(let e of t){let t=e.id===n.id?e.instanceOverrides.self:e.instanceOverrides.descendants.get(n.id);for(let e of t?.keys()??[])r.add(e)}let i={};for(let t of qe(e,n))for(let e of x6)t.source.editedFields.includes(e)&&!r.has(e)&&Object.assign(i,{[e]:structuredClone(t[e])});Object.keys(i).length&&e.updateNode(n.id,i)}})}function Ye(e,t){for(let n of t){let t=cx(e,n);t.effects&&e.updateNode(n.id,t)}}function Xe(e,t,n,r=/* @__PURE__ */ new Map){let i=/* @__PURE__ */ new Map;for(let e of n)e.type===`INSTANCE`&&ls(e.instanceOverrides,(t,n)=>{if(n!==`width`&&n!==`height`)return;let r=t||e.id,a=i.get(r)??/* @__PURE__ */ new Set;a.add(n),i.set(r,a)});for(let a of n){let n={...Sz(a.boundVariables,r.get(a.id)??1,a.variableBindingScales),...pR(a.variableBindingScales)};e.updateNode(a.id,{variableBindingScales:n});for(let r in a.boundVariables){if((r===`width`||r===`height`)&&t.has(a.id)||i.get(a.id)?.has(r))continue;let o=a.boundVariables[r],s=e.variables.get(o);if(!s)continue;let c=e.getNodeVariableModeId(a.id,s.collectionId),l=e.resolveVariable(o,c);if(typeof l!=`number`)continue;let u=Cz(r,r===`opacity`?l:l*(n[r]??1));u&&e.updateNode(a.id,u)}}}function Ze(e,t){for(let n of t){c4(e,n,{fills:n.fills,strokes:n.strokes});for(let t of Object.keys(n.boundVariables)){let r=ea(t);r&&e4(e,n,r.list)&&o4(e,n,t)}}}function Qe(e){return e.styleRuns.find(e=>e.start===0)?.style.fontSize??e.fontSize}function $e(e,t){return function(e,t){let n=Qe({...e,...t});return n!==Qe(e)&&e.derivedTextGlyphs?.[0]?.fontSize===n}(e,t)?{...t,derivedLayout:e.derivedLayout,derivedTextGlyphs:e.derivedTextGlyphs}:t}function Dt(e,t){let n=u8(e);for(let r of t){let t=ax(e,r,n);pi(t)||e.updateNode(r.id,$e(r,t))}}function Ot(e,t){for(let n of t){if(n.boundVariables.visible){let{visible:t}=nx(e,n);t!==void 0&&e.updateNode(n.id,{visible:t})}if(n.type!==`TEXT`)continue;let t=n.boundVariables.text;if(!t)continue;let r=bv(e.resolveVariableForNode(n.id,t));r!==void 0&&r!==n.text&&e.updateNode(n.id,{text:r})}}function kt(e,t){let n=e.getNode(e.rootId);if(!n||!t)return;n.source.format=`fig`,n.pluginData=t.pluginData?.map(e=>({pluginId:e.pluginID,key:e.key,value:e.value}))??[],n.source.fig.rawNodeFields={...n.source.fig.rawNodeFields,strokeJoin:t.strokeJoin,strokeWeight:t.strokeWeight},e.documentColorSpace=t.documentColorProfile===`DISPLAY_P3`?`display-p3`:`srgb`;let r=gV(t,K.enabledLibraries);for(let t of r??[])e.enabledLibraries.set(t.libraryId,t)}function At(e){return new DataView(e.buffer,e.byteOffset,e.byteLength)}function jt(e){let t=At(e);for(let n=e.byteLength-22;n>=0;n--)if(t.getUint32(n,!0)===0x6054b50)return{size:t.getUint32(n+12,!0),offset:t.getUint32(n+16,!0)};return null}function Mt(e){let t=At(e),n=new TextDecoder,r=[];for(let i=0;i+46<=e.byteLength;){if(t.getUint32(i,!0)!==33639248)return null;let a=t.getUint16(i+28,!0),o=i+46+a+t.getUint16(i+30,!0)+t.getUint16(i+32,!0);if(o>e.byteLength)return null;let s=i+46;r.push({name:n.decode(e.subarray(s,s+a)),method:t.getUint16(i+10,!0),compressedSize:t.getUint32(i+20,!0),size:t.getUint32(i+24,!0),localOffset:t.getUint32(i+42,!0)}),i=o}return r}function Nt(e,t){if(t.byteLength<30)return null;let n=At(t);return n.getUint32(0,!0)===67324752?e.localOffset+30+n.getUint16(26,!0)+n.getUint16(28,!0):null}function Pt(e,t){let n=Nt(t,e.subarray(t.localOffset,t.localOffset+30));if(n===null||n+t.compressedSize>e.byteLength)throw Error(`ZIP entry ${t.name} is not where the central directory places it`);return e.subarray(n,n+t.compressedSize)}function Ft(e,t){let n=Pt(e,t);if(t.method===0)return n;if(t.method===8)return Se(n,{out:new Uint8Array(t.size)});throw Error(`ZIP entry ${t.name} uses compression method ${t.method}`)}function It(e){return g9(e)?.type===`image/png`}function Lt(){return new Date(1980,0,1)}function*Rt(e){let t=[],n=new mt((e,n)=>{if(e)throw e;t.push(n)});for(let r of e){let e=r.deflate?new pt(r.name):new ft(r.name);e.mtime=Lt(),n.add(e);let i=0;do{let n=Math.min(i+1048576,r.data.byteLength);e.push(r.data.subarray(i,n),n===r.data.byteLength),yield*t.splice(0),i=n}while(i<r.data.byteLength)}n.end(),yield*t.splice(0)}function zt(e){return new ReadableStream({pull(t){let n=e.next();n.done?t.close():t.enqueue(n.value)},cancel(){e.return?.()}},{highWaterMark:0})}function Bt(e){let t=e.toLowerCase();return t.endsWith(`.png`)||t.endsWith(`.jpg`)||t.endsWith(`.json`)}function Vt(e){for(let t of[`canvas.fig`,`canvas`])if(e.some(([e])=>e===t))return t;let t=null;for(let[n,r]of e)Bt(n)||t&&t.size>=r||(t={name:n,size:r});return t?.name??null}function Ht(e){let t=Vt(Object.entries(e).flatMap(([e,t])=>t?[[e,t.byteLength]]:[]));return t===null?null:e[t]??null}function Ut(e){return e===`canvas.fig`||e===`canvas`}function Wt(e,t,n){let r=br(e);if(!r)return null;let i=Ge(e,t,n),a=r.slice(2).find(It)??null;return{...i,images:[],thumbnailPNG:a,metaJSON:null}}function Gt(e,t,n){let r=new Uint8Array(e),i=Wt(r,t,n);if(i)return i;let a=Ht(gt(r,{filter:({name:e})=>Ut(e)})),o,s;if(a)s=Ge(a,t,n),o=gt(r,{filter:({name:e})=>!Ut(e)});else{if(o=gt(r),!(a=Ht(o)))throw Error(`No canvas data found in .fig file. Entries: ${Object.keys(o).join(`, `)}`);s=Ge(a,t,n)}let c=o[`meta.json`];return{...s,images:function(e,t){return Object.entries(e).filter(([e])=>e.startsWith(t)&&e!==t).map(([e,t])=>[e.slice(7),t])}(o,`images/`),thumbnailPNG:o[`thumbnail.png`]??null,metaJSON:Object.hasOwn(o,`meta.json`)?new TextDecoder().decode(c):null}}function Kt(e){let t=We(e);if(!t)throw Error(`Invalid fig-kiwi container`);return{schemaDeflated:t.schemaDeflated,dataRaw:t.dataRaw,figKiwiVersion:t.version,kind:t.kind}}function qt(e){let t=new Uint8Array(e),n=br(t);if(n){let e=n.slice(2).find(It)??null;return{...Kt(t),images:[],videos:[],thumbnailPNG:e,metaJSON:null}}let r=function(e){let t=Math.max(0,e.byteLength-65557),n=jt(e.subarray(t));return!n||n.offset+n.size>e.byteLength?null:Mt(e.subarray(n.offset,n.offset+n.size))}(t);if(!r)throw Error(`Not a .fig file: neither a ZIP archive nor a fig-kiwi container`);let i=new Map(r.map(e=>[e.name,e])),a=e=>{let n=e===null?void 0:i.get(e);return n?Ft(t,n):null},o=a(Vt(r.map(e=>[e.name,e.size])));if(!o)throw Error(`No canvas data found in .fig file. Entries: ${r.map(e=>e.name).join(`, `)}`);let s=e=>r.filter(t=>t.name.startsWith(e)&&t.name!==e).map(n=>[n.name.slice(e.length),Ft(t,n)]),c=a(`meta.json`);return{...Kt(o),images:s(`images/`),videos:s(`videos/`),thumbnailPNG:a(`thumbnail.png`),metaJSON:c?new TextDecoder().decode(c):null}}const Jt=/* @__PURE__ */ new Set([`VISIBLE`,`TEXT_DATA`,`OVERRIDDEN_SYMBOL_ID`,`SLOT_CONTENT_ID`]);function Yt(e){for(let t of e.componentPropDefs??[]){let e=t.varValue?.value;!t.initialValue&&e&&(t.initialValue=e.symbolIdValue?.guid?{guidValue:structuredClone(e.symbolIdValue.guid)}:structuredClone(e))}}function Xt(e){Yt(e);let t=[];for(let n of e.parameterConsumptionMap?.entries??[]){let e=n.variableData?.value?.propRefValue?.defId;n.variableData?.dataType===`PROP_REF`&&e&&n.variableField&&Jt.has(n.variableField)&&t.push({defID:structuredClone(e),componentPropNodeField:n.variableField})}t.length?e.componentPropRefs=t:Reflect.deleteProperty(e,`componentPropRefs`)}function Zt(e,t,n){for(let r of vq(e))n(r,[...t,...r.guidPath?.guids??[]]);for(let r of e.derivedSymbolData??[])n(r,[...t,...r.guidPath?.guids??[]])}function Qt(e){return(t,n,r)=>{let i=(t,i,a)=>{if(!t?.assetRef||t.guid)return;let o=e(t);o?t.guid=vF(o):r?.({sourceId:n,field:i,key:t.assetRef.key,path:structuredClone(a)})},a=(e,t)=>{Xt(e);for(let n of nz(e))fL(n.variableData,e=>i(e,n.variableField??`unknown`,t));for(let[n,r]of[[`fillPaints`,e.fillPaints],[`strokePaints`,e.strokePaints]])for(let e of r??[])i(e.colorVar?.value?.alias,n,t);for(let n of e.effects??[])for(let e of cR(n))i(e,`effects`,t);for(let n of lH(e))i(n,`prototypeInteractions`,t);let n=e.variableModeBySetMap;for(let e of n?.entries??[])i(e.variableSetID,`variableModeBySetMap`,t);for(let n of Ie)i(e[n],n,t);for(let n of e.textData?.styleOverrideTable??[])a(n,t);for(let n of Le(e))a(n,t);Zt(e,t,a)};a(t,[])}}function $t(e,t){let n=/* @__PURE__ */ new Map;for(let[r,i]of e.children){let a=i.flatMap(e=>{let t=vY(e);return e.type===`SYMBOL`&&t?[t]:[]}),o=e.sources.get(r);a.length>0&&o&&t(o)&&n.set(r,a)}return n}function Dn(e){let t=t=>{let n=e.header(t);return{id:t,name:n?.name??``,specs:n?pG(n):[],layerId:e.isBuilt(t)?e.layerOf().get(t):void 0}},n=n=>{let r=e.sets().get(n)??[];return r.every(e.isBuilt)?[]:r.map(t)};return{ofSetLayer(t){let r=e.layerOf();for(let i of e.sets().keys())if(r.get(i)===t)return n(i);return[]},bySetLayer(){let t=e.layerOf();return[...e.sets().keys()].flatMap(e=>{let r=t.get(e),i=r?n(e):[];return r&&i.length>0?[[r,i]]:[]})}}}function On(e,t,n,r=()=>!1,i=()=>!0){let a=n,o=/* @__PURE__ */ new Map,s=e=>{if(e.mainComponentId===null){e.properties.type===`SYMBOL`&&o.set(e.sourceId,e);for(let t of e.children)s(t)}};for(let t of e)s(t);let c=[],l=/* @__PURE__ */ new Set,u=/* @__PURE__ */ new Set,d=e=>{let t=/* @__PURE__ */ new Set,n=e;for(;n;){if(t.has(n))throw Error(`Cyclic source hierarchy at ${n}`);t.add(n);let e=a.get(n);if(!e)throw Error(`Missing source ancestor ${n}`);if(e.type===`CANVAS`)return n;n=bY(e)}throw Error(`Component ${e} has no source page`)},f=e=>{for(let t of xZ(e))t.mainComponentId!==null&&p(t.mainComponentId),t.properties.type===`SYMBOL`&&i(t.sourceId)&&p(t.sourceId)},p=e=>{if(l.has(e))return;if(r(e)){l.add(e);return}if(u.has(e))throw Error(`Cyclic component dependency ${e}`);u.add(e);let n=a.get(e);if(!n?.parentIndex?.guid)throw Error(`Missing component parent ${e}`);let i=d(e),s=o.get(e)??t(e);for(let e of s.children)f(e);c.push({sourceId:e,parentSourceId:Z(n.parentIndex.guid),pageSourceId:i,occurrence:s}),l.add(e),u.delete(e)};for(let t of e)f(t);return c}var kn=class{source;decode;constructor(e,t){this.source=e,this.decode=t}get size(){return this.source.size}get(e){let t=this.source.get(e);return t===void 0?void 0:this.decode(t)}has(e){return this.source.has(e)}keys(){return this.source.keys()}*values(){for(let e of this.source.values())yield this.decode(e)}*entries(){for(let[e,t]of this.source)yield[e,this.decode(t)]}forEach(e){for(let[t,n]of this.entries())e(n,t,this)}[Symbol.iterator](){return this.entries()}};function An(e,t){bq(e,e=>{for(let n of[e,...e.textData?.styleOverrideTable??[],...Le(e)]){let e=[...n.fillPaints??[],...n.strokePaints??[],...n.textDecorationFillPaints??[],...n.effects??[]];for(let n of e)n.type===`CUSTOM`&&n.customEffectId&&t(n)}})}function jn(e,t,n){let r=/* @__PURE__ */ new Set;return An(e,e=>{let i=e.customEffectId?t(e.customEffectId):void 0;i&&n.has(i)&&r.add(i)}),r}function Mn(e,t){if(t){for(let n of t)if(e.get(n)?.type!==`CANVAS`)throw Error(`Unknown page ${n}`)}}function Nn(e,t,n,r){for(let i of t){let t=/* @__PURE__ */ new Set([i]),a=e.get(i),o=a?bY(a):void 0;for(;o!==void 0;){if(t.has(o))throw Error(`Cyclic source hierarchy at ${o}`);if(t.add(o),n.has(o))break;if(n.add(o),!(a=e.get(o))){r.add(o);break}o=bY(a)}}}function Pn(e){return!!e.styleType&&e.isSoftDeleted===!0}function Fn(e,t,n,r=e=>e,i=[]){let a=CJ(e),{sources:o,children:s}=n,c=new Set(o.keys()),l=/* @__PURE__ */ new Set,u=/* @__PURE__ */ new Set,d=/* @__PURE__ */ new Set,f=/* @__PURE__ */ new Set,p=/* @__PURE__ */ new Set,m=/* @__PURE__ */ new Set,h=/* @__PURE__ */ new Set,g=/* @__PURE__ */ new Set;Mn(o,t);let _=/* @__PURE__ */ new Set,v=e=>{let t=e,n=/* @__PURE__ */ new Set;for(;t&&t.type!==`CANVAS`;){let e=bY(t);if(e===void 0||n.has(e))return!1;n.add(e),t=o.get(e)}return t?.internalOnly===!0},y=e=>{let t=e.type===`SYMBOL`?bY(e):void 0;if(t===void 0||_.has(t))return[];_.add(t);let n=o.get(t);return!n||v(n)||!yG(r(n))?[]:(s.get(t)??[]).flatMap(e=>e.type===`SYMBOL`?vY(e)??[]:[])},b=e.filter(e=>e.type===`CANVAS`&&(t?t.has(vY(e)??``):e.internalOnly!==!0)).flatMap(e=>vY(e)??[]);for(rg(b,i);b.length;){let e=b.pop();if(!e||l.has(e))continue;let t=o.get(e);if(!t){m.has(e)?p.add(e):h.has(e)?g.add(e):f.add(e);continue}if(Pn(t))continue;l.add(e);let n=r(t),i=ze(n,a,e=>d.add(e));for(let e of i)m.add(e);let u=Be(n);for(let e of u)h.add(e);let _=[...He(n)].filter(e=>c.has(e));for(let t of s.get(e)??[]){let e=vY(t);e!==void 0&&b.push(e)}for(let e of[y(t),Re(n,a,c),jn(n,a,c),i,u,_])for(let t of e)b.push(t)}return Nn(o,l,u,f),{contentIds:l,ancestorIds:u,missingIds:f,missingComponentIds:p,missingSlotContentIds:g,externalPreferredKeys:d}}function In(e,t){let n=e.componentPropDefs;n&&(e.componentPropDefs=n.map(e=>{if(!e.parentPropDefId)return e;let n=Z(e.parentPropDefId);for(let r of t){let t=(r.componentPropDefs??[]).filter(e=>e.id&&Z(e.id)===n);if(t.length>1)throw Error(`Ambiguous parent property ${n}`);if(t.length===1)return{...structuredClone(t[0]),...e}}throw Error(`Missing parent property ${n}`)}))}function Ln(e){let t=/* @__PURE__ */ new Map;for(let n of e.componentPropDefs??[])n.id&&n.parentPropDefId&&t.set(Z(n.id),Z(n.parentPropDefId));return t}function Rn(e,t){let n=new Set(e.flatMap(e=>e.type===`CANVAS`&&e.internalOnly&&e.guid?[Z(e.guid)]:[])),r=nh(e,e=>e.parentIndex?Z(e.parentIndex.guid):``),i=e=>[t(e),...(e.guid?r[Z(e.guid)]??[]:[]).flatMap(i)];return[...n].flatMap(e=>(r[e]??[]).filter(e=>e.type===`FRAME`&&t(e).isSlotContent===!0).flatMap(i))}const zn=[`guid`,`parentIndex`,`type`,`phase`,`name`,`internalOnly`,`key`,`version`,`styleType`,`isSoftDeleted`,`overrideKey`,`codeObjectType`,`componentPropDefs`,`variantPropSpecs`];function Bn(e,t,n){if(!t.styleType){nU(e,t,n),function(e,t,n){for(let r of t.textData?.styleOverrideTable??[])eU(e,r,n)}(e,t,n);for(let r of Le(t))nU(e,r,n);for(let r of[t,...t.textData?.styleOverrideTable??[],...Le(t)])Vn(e,r,n);for(let r of vq(t))Bn(e,r,n)}}function Vn(e,t,n){for(let r of Ie){let i=wH(e,t[r],n);i?.isSoftDeleted&&(r===`styleIdForText`&&Object.assign(t,az(t,i)),t[r]=void 0)}}function Hn(e){return e.type===`VARIABLE`||e.type===`VARIABLE_SET`}function Un(e){let t=tn(e);if(!t)throw Error(`Record header has no archive bytes to read it whole`);return Ue([t]),t}function Wn(e){let t=e.filter(yY),n=SY(t),r=function(e){let t=Qt(CJ(e));return(e,n)=>t(e,e.guid?Z(e.guid):`unknown`,n)}(t),i=TH(t),a=[],o=vX(e=>{let t=n.sources.get(e);return t&&bY(t)});for(let e of t){let t=Un(e);r(t,e=>a.push(e)),o.add(t)}let s={reaching:o.reaching(),slotAssigners:o.slotAssigners()},c=/* @__PURE__ */ new Map,l=new kn(n.sources,e=>e.styleType?f(e):e),u=/* @__PURE__ */ new Set,d=(e,t)=>{if(u.has(e))throw function(e){return/* @__PURE__ */ Error(`Cyclic source hierarchy at ${vY(e)??`a record without an ID`}`)}(e);u.add(e);try{let a=Un(e);r(a);let o=[];for(let r=n.sources.get(bY(e)??``);r;r=n.sources.get(bY(r)??``))o.push(t(r));return In(a,o),Bn(l,a,i),a}finally{u.delete(e)}},f=e=>{let t=c.get(e);return t||(t=d(e,f),c.set(e,t)),t},p=sY(t,Un),m=function(e,t){return n=>{let r=wH(e,n,t);return r?.type===`TEXT`&&r.styleType===`TEXT`?r:void 0}}(l,i);return{records:t,index:n,bindingDiagnostics:a,loopReferences:()=>s,scope:()=>{let e=/* @__PURE__ */ new Map,t=n=>{let r=c.get(n)??e.get(n);if(r)return r;let i=d(n,t);return e.set(n,i),i};return t},shared:f,interpreterIndex:(e=f)=>{let{sources:n,children:r}=SY(t.filter(e=>!Hn(e))),i=/* @__PURE__ */ new WeakMap;return{variables:p,textStyle:m,sources:new kn(n,e),children:new kn(r,t=>{let n=i.get(t);return n||(n=t.map(e),i.set(t,n)),n})}},variables:p,textStyle:m}}function Gn(e){let t,n,r,i=()=>t??=function(e){return CX({...e,discover:f$})}({order:e.index,references:()=>e.loopReferences(),whole:()=>e.interpreterIndex(e.scope())});return{records:e,get componentLoops(){return i()},droppedRecords:()=>t?.dropped()??/* @__PURE__ */ new Set,get sourceInterpreter(){let t=i();return n??=u$({...e.interpreterIndex(),componentLoops:t})},get componentSetVariants(){return r??=function(e){let t=e.scope();return $t(e.index,e=>yG(e)||yG(t(e)))}(e)}}}function Kn(e,t,n=[]){let r=`sourceInterpreter`in e?e:Gn(e),{records:i,index:a,bindingDiagnostics:o}=r.records,s=i,c=r.records.scope(),l=s.filter(Hn),u=Fn(s,t,a,c,n);if(u.missingIds.size)throw Error(`Missing reachable sources: ${[...u.missingIds].join(`, `)}`);let d=s.filter(e=>!Hn(e)&&(e.type===`CANVAS`||e.guid&&(u.contentIds.has(Z(e.guid))||u.ancestorIds.has(Z(e.guid))))).map(c),f=r.sourceInterpreter,p=u$({...SY(d),variables:r.records.variables,textStyle:r.records.textStyle,componentLoops:r.componentLoops}),m=s.filter(e=>e.type===`CANVAS`).toSorted(xY).map(e=>{if(!e.guid)throw Error(`Page has no GUID`);return{id:Z(e.guid),name:e.name??``,position:e.parentIndex?.position??null,internalOnly:e.internalOnly===!0}}),h=new Set(m.map(e=>e.id)),g,_;return{selectPages(e){return Kn(r,e)},selectComponents(e){return Kn(r,/* @__PURE__ */ new Set,e)},get componentSetVariants(){return r.componentSetVariants},droppedRecords:r.droppedRecords,recordHeader(e){return a.sources.get(e)},savedChildIds(e){return(a.children.get(e)??[]).flatMap(e=>vY(e)??[])},get sourceRecords(){return structuredClone(s.map(c))},get recordIds(){return g??=new Set(s.flatMap(e=>e.guid?[Z(e.guid)]:[]))},get documentRecord(){let e=s.find(e=>e.type===`DOCUMENT`);return structuredClone(e&&c(e))},dependencyClosure:u,pages:m,get resources(){return structuredClone(l.map(c))},get slotContent(){return structuredClone(Rn(s,c))},bindingDiagnostics:o,motionPreset(e){let t=a.sources.get(e);if(t?.type!==`ANIMATION_PRESET_INSTANCE`)return;let n=c(t);_??=s.filter(e=>e.type===`CODE_COMPONENT`&&e.codeObjectType===`ANIMATION_PRESET`);let r=_.find(e=>lB(n,c(e)));return r?{instance:n,definition:c(r)}:void 0},keyframeTrack(e){let t=a.sources.get(e);if(t?.type!==`KEYFRAME_TRACK`)return;let n=(a.children.get(e)??[]).filter(e=>e.type===`KEYFRAME`);return{track:c(t),keyframes:n.map(c)}},propertyCopies(e){let t=a.sources.get(e);return t?Ln(t):/* @__PURE__ */ new Map},readPage(e,t={}){if(!h.has(e))throw Error(`Unknown page ${e}`);let n=p.page(e,t);return n.children=n.children.filter(e=>e.properties.isSlotContent!==!0),n},planComponents(e,t={},n){return On(e,e=>f.component(e,t),a.sources,n,e=>u.contentIds.has(e))},readComponent:f.component}}function qn(e,t,n){let r=e.get(t);r?r.push(n):e.set(t,[n])}function Jn(e,t,n,r){let i=new Set(n),a=t.filter(e=>r.has(e));if(a.length===0)return[...i,...t.filter(e=>!i.has(e))];let o=t=>e.getNode(t)?.source.orderKey??null,s=new Set(a),c=a.flatMap(e=>{let t=o(e);return t===null?[]:[{id:e,key:t}]}).sort((e,t)=>CT(e.key,t.key)),l=/* @__PURE__ */ new Map,u=/* @__PURE__ */ new Map,d=[],f=[...i].filter(e=>!s.has(e));for(let e of f){let t=o(e);if(t===null||c.length===0){d.push(e);continue}let n=0,r=c.length;for(;n<r;){let e=n+r>>1;CT(c[e].key,t)<0?n=e+1:r=e}n===0?qn(l,c[0].id,e):qn(u,c[n-1].id,e)}let p=e=>e.sort((e,t)=>CT(o(e)??``,o(t)??``)),m=[];for(let e of a)rg(m,p(l.get(e)??[])),m.push(e),rg(m,p(u.get(e)??[]));rg(m,d);for(let e of t)!s.has(e)&&!i.has(e)&&m.push(e);return m}function Yn(e,t){return{type:`SHADER`,color:{...yo},offset:{x:0,y:0},radius:0,spread:0,visible:t,shader:{image:e}}}function Xn(e){let t=/* @__PURE__ */ new Map;for(let n of e){if(_d(n.pluginData,K.shaderFrame)===void 0)continue;let e=n.fills.find(e=>e.type===`IMAGE`)?.imageHash;e&&t.set(e,n)}return t}function Zn(e,t){let n=Xn(t),r=/* @__PURE__ */ new Set;for(let i of t){let t=x9(i),a=t.flatMap(e=>e.baked?[{shader:e,...e.baked}]:[]);if(a.length===0)continue;let o=[...i.effects],s=i.boundVariables;for(let{shader:e,index:t,visible:n}of a.sort((e,t)=>e.index-t.index)){let r=Math.min(t,o.length);o.splice(r,0,Yn(e.image,n)),s=oa(s,r)}let c=a.map(({shader:e})=>n.get(e.image)).find(e=>e!==void 0);c&&r.add(c.id);let l=c?.boundVariables.opacity;l&&(s={...s,opacity:l});let u=c?c.opacity:a[0].opacity,d=t.map(({baked:e,...t})=>t);e.updateNode(i.id,{effects:o,boundVariables:s,...i.boundVariables.opacity?{}:{opacity:u},pluginData:w9(i,[...i.fills,...i.strokes],d,o)})}for(let t of r)e.deleteNode(t)}function Qn({graph:e,components:t}){for(let[n,r]of t)e.getNode(r.materialized.root.id)||t.delete(n)}function $n(e,t){let n=[t],r=e.getNode(t)?.parentId;for(;r&&r!==e.rootId;)n.unshift(r),r=e.getNode(r)?.parentId;return n}function Dr(e){let t=/* @__PURE__ */ new Map;for(let n of e.getAllNodes())for(let e of n.componentPropertyDefinitions)t.set(e.id,e.type);return t}function Or(e){let t;do t=`0:${e.nextImportedId++}`;while(e.recordIds.has(t));return t}function kr(e,t){let n=!0,r=e,i={nextImportedId:1,recordIds:t},a=new pF(()=>{if(!n)return g1();let e=r??Or(i);return r=void 0,e});return n=!1,{graph:a,nextImportedId:i.nextImportedId}}function Ar(e,t){let n=e.documentRecord,{recordIds:r}=e,i=kr(n&&function(e,t){let n=gV(e,K.documentId);return n&&!t.has(n)?n:e.guid&&Z(e.guid)}(n,r),r),{graph:a}=i,o={graph:a,nextImportedId:i.nextImportedId,recordIds:r,sources:/* @__PURE__ */ new Map,components:/* @__PURE__ */ new Map,componentIds:/* @__PURE__ */ new Map,savedSizeNodes:/* @__PURE__ */ new Set,propertyCopies:t=>e.propertyCopies(t),keyframeTrack:t=>e.keyframeTrack(t),motionPreset:t=>e.motionPreset(t)};kt(a,n);for(let[e,n]of t.images??[])a.images.set(e,n.slice());for(let[e,n]of t.archiveImages??[])a.images.set(e,n);a.applyImportedStateDuring(()=>fY(a,e.resources,{onUnsupported:t.onUnsupportedResource,onUnsupportedExpression:t.onUnsupportedVariableExpression,onUnsupportedType:t.onUnsupportedVariableType}),()=>Or(o));for(let e of a.getPages())a.deleteNode(e.id);return o}function jr(e,t){e.preserveSourceMetadataDuring(()=>{for(let[n,r]of t){let t=e.getNode(n);if(!t)continue;let i=new Set(qe(e,t).flatMap(e=>e.source.editedFields)),a={};t.width!==r.width&&!i.has(`width`)&&(a.width=r.width),t.height!==r.height&&!i.has(`height`)&&(a.height=r.height),Object.keys(a).length>0&&e.updateNode(n,a)}})}function Mr(e,t,n,r,i={edited:!1}){for(let t of e.bindingDiagnostics){if(!n.onUnresolvedBinding)throw Error(`Unresolved binding ${t.sourceId}: ${t.field}`);n.onUnresolvedBinding(t)}let a=i.onProgress?{...n,onProgress:i.onProgress}:n,o=e.pages.map(t=>e.readPage(t.id,a)),s=r??Ar(e,n);Qn(s);let c=e.planComponents(o,a,e=>s.components.has(e));return s.graph.applyImportedStateDuring(()=>Pr(o,c,t,s,i),()=>Or(s))}function Nr(e,t){return e.children.flatMap(e=>e.properties.type===`SYMBOL`?[]:e.mainComponentId===null?Nr(e,t):t.get(e)?.id??[])}function Pr(e,t,n,r,{edited:i,onProgress:a,loadedPageIds:o}){let{graph:s,sources:c,components:l,savedSizeNodes:u,componentIds:d}=r,f=new Set(s.nodes.keys()),p=/* @__PURE__ */ new Map,m=/* @__PURE__ */ new Map,h=e=>{for(let[t,n]of e)t.derivedSize&&(u.add(n.id),m.set(n.id,{width:n.width,height:n.height})),t.layoutScale!==void 0&&p.set(n.id,t.layoutScale)},g=({sourceId:e})=>s.isEntityIdTaken(e)?void 0:e,_=[],v=[],y=e=>{let t=rV(e,r.keyframeTrack),n=hB(e,r.motionPreset);return{...Object.keys(t).length>0&&{keyframeTracks:t},...n.length>0&&{motionPresets:n}}},b=(e,t)=>{if(e.mainComponentId!==null||rB.has(e.properties.type??``))return;let r=c.get(e.sourceId);if(r){for(let t of e.children)b(t,r);return}let{nodeType:i,...a}=oG(e.properties,n);if(Object.assign(a,y(e.properties)),i===`DOCUMENT`||i===`VARIABLE`)throw Error(`Unsupported scene type ${i}`);let o=g(e),l=o?s.createNodeWithId(o,i,t,a):s.createNode(i,t,a);c.set(e.sourceId,l.id),l.type===`COMPONENT`&&d.set(e.sourceId,l.id);let u=dq(l.type);u?.read(s,l,e.properties,n),u?.link&&_.push({node:l,record:e.properties}),l.type===`SLIDE`&&v.push(e.properties);for(let t of e.children)b(t,l.id)};for(let t of e)b(t,s.rootId);let x=/* @__PURE__ */ new Set,ee=(e,t)=>{let{records:n,hidden:r}=Oe(e,t);for(let[e,t]of n)c.has(e)||c.set(e,t);for(let[e,t]of r){let n=s.getNode(e);n&&(n.source.fig.hiddenSlotAssignments=structuredClone(t))}},S=e=>{var t;i&&ke(e.occurrence,s,l);let r=d.get(e.sourceId),a=r!==void 0&&!s.getNode(r)&&o?.has(e.pageSourceId)===!0,u=c.get(e.parentSourceId),f=a?((t=s).getPages(!0).find(e=>e.internalOnly)||t.createNode(`CANVAS`,t.rootId,{name:`Internal Only Canvas`,width:0,height:0,internalOnly:!0})).id:u;if(!f)throw Error(`Unmaterialized component parent ${e.parentSourceId}`);let p=/* @__PURE__ */ new Map,m=[],_=e=>{let t=c.get(e.sourceId),n=t?s.getNode(t):void 0;n&&p.set(e,n);let r=n&&e.properties.type===`SYMBOL`?l.get(e.sourceId):void 0;r?m.push([e,r]):e.mainComponentId===null&&e.children.forEach(_)};_(e.occurrence);let v=b$(s,f,e.occurrence,d,{blobs:n,motion:y,sourceChildren:Ne(e.occurrence,l),existingNodes:p,recordId:g});if(h(v.nodes),a&&u&&(v.root.deletedFrom=$n(s,u)),i){Je(s,v);for(let t of Nr(e.occurrence,v.nodes))x.add(t)}let b=new Map(v.nodes);for(let[e,t]of m)for(let[n,r]of je(e,t))b.set(n,r);let S={root:v.root,nodes:b};ee(e.occurrence,v.nodes),Me(e.occurrence,S,l),l.set(e.sourceId,{occurrence:e.occurrence,materialized:S}),d.set(e.sourceId,S.root.id),c.set(e.sourceId,S.root.id)};for(let e of t)a?.(),l.has(e.sourceId)||S(e);let C=e=>{if(e.properties.type===`SYMBOL`)return;let t=c.get(e.sourceId);if(!t)throw Error(`Missing source container ${e.sourceId}`);let r=[];for(let o of e.children){if(rB.has(o.properties.type??``))continue;if(i&&ke(o,s,l),o.mainComponentId!==null&&!c.has(o.sourceId)){a?.();let e=b$(s,t,o,d,{blobs:n,motion:y,sourceChildren:Ne(o,l),recordId:g});h(e.nodes),ee(o,e.nodes),Me(o,e,l),i&&(Je(s,e),e.root.componentId&&x.add(e.root.id)),c.set(o.sourceId,e.root.id)}else o.mainComponentId===null&&o.properties.type!==`SYMBOL`&&C(o);let e=c.get(o.sourceId);if(!e)throw Error(`Missing assembled child ${o.sourceId}`);s.getNode(e)?.parentId===t&&r.push(e)}let o=s.getNode(t);o&&(o.childIds=Jn(s,o.childIds,r,f))};for(let t of e)C(t);let te=new Map([...d].map(([e,t])=>[t,e]));gq(s,[...s.nodes.values()].filter(e=>!f.has(e.id)),e=>r.propertyCopies(te.get(e.id)??e.id));for(let e of x)s.syncInstance(e);x.size>0&&jr(s,m);let ne=e=>c.get(e);for(let{node:e,record:t}of _)dq(e.type)?.link?.(s,e,t,ne);for(let e of v)fH(s,e,ne);for(let e of s.getAllNodes())f.has(e.id)||e.styleRuns.length===0||(e.styleRuns=s6(e.styleRuns,{variable:e=>e,style:e=>e,node:e=>c.get(e)??e}));let re=[...s.nodes.values()].filter(e=>!f.has(e.id));return r.definitionTypes??=Dr(s),Pe(s,c,re,r.definitionTypes),s.preserveSourceMetadataDuring(()=>{Fe(s,re),Xe(s,u,re,p),Dt(s,re),Ze(s,re),Ye(s,re),Ot(s,re),Zn(s,re)}),r}const Fr=/* @__PURE__ */ new Set([`VARIABLE`,`VARIABLE_SET`]);function Ir(e){return e?Z(e):void 0}function Lr(e){return{id:Ir(e.guid),parent:Ir(e.parentIndex?.guid),type:e.type,parentIndex:e.parentIndex,value:e}}const Rr=e=>!!e.type&&Fr.has(e.type);function zr(e){return(e??[]).map(Z).join(`/`)}function Br(e,t){let n=new Set(t.removed.map(zr)),r=e.filter(e=>!n.has(zr(e.guidPath?.guids))),i=new Map(r.map((e,t)=>[zr(e.guidPath?.guids),t]));for(let e of t.entries){let t=zr(e.path),n=i.get(t),a={...n===void 0?{guidPath:{guids:e.path}}:r[n],...structuredClone(e.set)};for(let t of e.unset)Reflect.deleteProperty(a,t);n===void 0?(i.set(t,r.length),r.push(a)):r[n]=a}return r}function Vr(e,t){let n={...e,...structuredClone(t.set)};for(let e of t.unset)Reflect.deleteProperty(n,e);let r=_q(n);return t.symbolOverrides&&r&&(n.symbolData={...r,symbolOverrides:Br(r.symbolOverrides??[],t.symbolOverrides)}),t.derivedSymbolData&&(n.derivedSymbolData=Br(n.derivedSymbolData??[],t.derivedSymbolData)),n}function Hr(e,t,n){let r=/* @__PURE__ */ new Map;for(let t of e){if(!t.id||!t.parent)continue;let e=r.get(t.parent)??[];e.push(t.id),r.set(t.parent,e)}let i=/* @__PURE__ */ new Set,a=t.map(Z);for(let e=a.pop();e!==void 0;e=a.pop())if(!(i.has(e)||n.has(e))){i.add(e);for(let t of r.get(e)??[])a.push(t)}return i}function Ur(e,t){let n=[],r=/* @__PURE__ */ new Set,i=/* @__PURE__ */ new Map,a=n=>!!n&&!r.has(n)&&e.has(n)&&!t.has(n),o=e=>{if(a(e.parent)){i.set(e.parent,[...i.get(e.parent)??[],e]);return}if(n.push(e),!e.id)return;r.add(e.id);let t=i.get(e.id)??[];i.delete(e.id);for(let e of t)o(e)};return{emit:o,emitted:e=>r.has(e),finish(){for(let e of i.values())for(let t of e)n.push(t);return n}}}function Wr(e,t){let n=/* @__PURE__ */ new Map;for(let r of e){let e=r.parentIndex?.position,i=Rr(r)&&!(r.id&&t.has(r.id));r.parent&&e&&!i&&e>(n.get(r.parent)??``)&&n.set(r.parent,e)}return n}function Gr(e,t){let n=Wr(e,t);for(let r of e){if(!Rr(r)||r.value instanceof Uint8Array)continue;let e=r.value,i=r.id?t.get(r.id):void 0;if(i)e.parentIndex=structuredClone(i);else if(r.parent&&e.parentIndex){let t=ET(n.get(r.parent)??null,null);e.parentIndex={...e.parentIndex,position:t},n.set(r.parent,t)}}}function Kr(e,t,n,r){let i=new Map((t.fields??[]).map(e=>[Z(e.guid),e])),a=[...i].flatMap(([e,t])=>`parentIndex`in t.set?[e]:[]),o=Hr(e,t.removed,/* @__PURE__ */ new Set([...n.keys(),...a]));for(let t of e){if(!t.id||n.has(t.id)||o.has(t.id))continue;let e=i.get(t.id);e&&n.set(t.id,Lr(Vr(r(t.value),e)))}return o}function qr(e,t,n){let r=/* @__PURE__ */ new Map;for(let e of t.records){let t=Lr(e);t.id&&r.set(t.id,t)}let i=Kr(e,t,r,n),a=new Set(e.flatMap(e=>e.id??[])),o=/* @__PURE__ */ new Map,s=Ur(r,a);for(let n of e){if(n.id&&i.has(n.id))continue;let e=n.id?r.get(n.id):void 0;t.replaceVariables&&Rr(n)?(n.id&&o.set(n.id,n.parentIndex),e&&s.emit(e)):s.emit(e??n)}for(let e of r.values())e.id&&!s.emitted(e.id)&&!a.has(e.id)&&s.emit(e);let c=s.finish();return t.replaceVariables&&Gr(c,o),c}function Jr(e,t,n,r){let{schema:i}=e,a={id:void 0,parent:void 0,type:void 0,parentIndex:void 0};for(let e=n.readVarUint();e!==0;e=n.readVarUint()){let o=t.byId[e];if(!o)throw Error(`Attempted to parse invalid message`);let s=o.isArray?``:o.name;if(s===`guid`)a.guid=i.read(o,n),a.id=Ir(a.guid);else if(s===`parentIndex`){let e=i.read(o,n);a.parentIndex=e,a.parent=Ir(e?.guid)}else s===`type`?a.type=o.definition?.names[n.readVarUint()]:s===`symbolData`&&r?a.symbolData=i.read(o,n):i.skip(o,n)}return a}function Yr(e,t,n=!1){let{schema:r}=e,i=r.definition(`Message`).byId,a=new bt(t),o={parts:[],records:[],blobs:[],hasBlobs:!1};for(;;){let s=a.offset,c=a.readVarUint();if(c===0)break;let l=i[c];if(!l)throw Error(`Attempted to parse invalid message`);let u=l.name===`nodeChanges`&&l.isArray,d=l.name===`blobs`&&l.isArray;if(!u&&!d){r.skip(l,a),o.parts.push({kind:`bytes`,bytes:t.subarray(s,a.offset)});continue}let f=l.definition;if(!f)throw Error(`Kiwi ${l.name} holds no messages`);let p=f.name,m={...l,isArray:!1};for(let i=a.readVarUint();i>0;i--){let i=a.offset;if(u){let r=Jr(e,f,a,n);o.records.push({...r,value:t.subarray(i,a.offset)})}else r.skip(m,a),o.blobs.push(t.subarray(i,a.offset))}o.hasBlobs||=d,o.parts.push({kind:u?`records`:`blobs`,fieldId:c,type:p})}if(o.records.length===0)throw Error(`No nodes found in .fig file`);return o}function Xr(e){return cn(dn(new bt(Se(e))))}function Zr(e,t,n){let r=/* @__PURE__ */ new Set;for(let i=e.get(t);i;){let t=Ir(i.guid);if(!t||r.has(t))return;if(r.add(t),i.type===n)return t;let a=Ir(i.parentIndex?.guid);i=a?e.get(a):void 0}}function Qr(e){let t=/* @__PURE__ */ new Map;for(let n of e){let e=Ir(n.guid);e&&t.set(e,n)}return t}function $r(e){let t=/* @__PURE__ */ new Map,n=(e,n)=>{if(!e)return;let r=t.get(e)??[];r.push(n),t.set(e,r)};for(let t of e){let e=Ir(t.guid);if(e&&t.type===`INSTANCE`){n(Ir(_q(t)?.symbolID),e);for(let r of vq(t))n(Ir(r.overriddenSymbolID),e)}}return{byId:Qr(e),instancesOf:t}}function Di({byId:e,instancesOf:t},n){let r=(t,n)=>Zr(e,t,n),i=/* @__PURE__ */ new Set,a=/* @__PURE__ */ new Set,o=[...n];for(let e=o.pop();e!==void 0;e=o.pop())if(!a.has(e)){a.add(e);for(let n of t.get(e)??[]){let e=r(n,`CANVAS`);e&&i.add(e);let t=r(n,`SYMBOL`);t&&o.push(t)}}return[...i]}const Oi=/* @__PURE__ */ new WeakMap;function ki(e){let t=Oi.get(e);return t||(t=$r(function(e){let t=qt(e);return Yr(Xr(t.schemaDeflated),t.dataRaw,!0).records.map(e=>({guid:e.guid,parentIndex:e.parentIndex,type:e.type,symbolData:e.symbolData}))}(e)),Oi.set(e,t)),t}function Ai(e){let t=0,n=e=>{if(e&&typeof e==`object`&&!ArrayBuffer.isView(e)){if(Array.isArray(e))for(let t of e)n(t);else{(function(e){return`sessionID`in e&&`localID`in e&&typeof e.sessionID==`number`&&typeof e.localID==`number`})(e)&&(e.sessionID===0||e.sessionID===1)&&(t=Math.max(t,e.localID));for(let t of Object.values(e))n(t)}}};return n(e),t}function ji(e){return{recordIds:e.records.flatMap(e=>e.guid?[Z(e.guid)]:[]),blobCount:e.blobs.length,nextLocalId:Ai(e.records)+1,imageHashes:[...e.imageHashes],documentId:Ir(e.records.find(e=>e.type===`DOCUMENT`)?.guid)??null,slotContent:Mi(e.slotContent,e.blobs),unreadVariables:Ni(e.resources),duplicateResources:function(e){return[...SJ(e).values()].flatMap(e=>[...e.values()].flatMap(e=>e.slice(1)))}(e.records)}}function Mi(e,t){let n=/* @__PURE__ */ new Map,r=[];return{records:e.map(e=>function(e,t){return mI(e,t)}(e,e=>{let i=n.get(e);return i===void 0?(n.set(e,r.length),r.push(t[e]??/* @__PURE__ */ new Uint8Array),r.length-1):i})),blobs:r}}function Ni(e){let t=CJ(e),n=cY(e);return e.filter(e=>e.type===`VARIABLE`&&!mY(e.variableResolvedType)).map(e=>{let r=lY(e,t,n);return r?{record:e,collectionId:r}:{record:e}})}function Pi(e){let t=new bt;return t.writeVarUint(e),t.toUint8Array().slice()}function Fi(e,t,n){let r=new bt;return e.schema.encode(e.schema.definition(t),n,r),r.toUint8Array().slice()}function Ii(e){let t=0;for(let n of e)t+=n.byteLength;let n=new Uint8Array(t),r=0;for(let t of e)n.set(t,r),r+=t.byteLength;return n}function Li(e,t,n){let r=Xr(e),{schema:i}=r,a=Yr(r,t),o=a.parts.find(e=>e.kind===`records`),s=qr(a.records,n,e=>{if(o?.kind!==`records`)throw Error(`The archive has no records`);return i.decode(i.definition(o.type),new bt(e))}),c=e=>[...a.blobs,...n.blobs.map(t=>Fi(r,e,{bytes:t}))],l=[],u=(e,t)=>{l.push(Pi(e),Pi(t.length));for(let e of t)l.push(e)};for(let e of a.parts)e.kind===`bytes`?l.push(e.bytes):e.kind===`blobs`?u(e.fieldId,c(e.type)):u(e.fieldId,s.map(t=>t.value instanceof Uint8Array?t.value:Fi(r,e.type,t.value)));if(!a.hasBlobs&&n.blobs.length>0){let e=i.definition(`Message`).fields.find(e=>e.name===`blobs`);if(!e?.definition)throw Error(`The archive schema has no blobs`);u(e.id,c(e.definition.name))}return l.push(Pi(0)),Ii(l)}function Ri(e,t,n,r){var i;let a=qt(e),o=Li(a.schemaDeflated,a.dataRaw,t),s=new Set(a.images.map(([e])=>e));return i={canvasFig:Sr(a.schemaDeflated,o,a.figKiwiVersion,r,n.kind??a.kind),thumbnailPNG:n.thumbnailPNG,metaJSON:n.metaJSON,images:[...a.images.map(([e,t])=>({name:`images/${e}`,data:t})),...a.videos.map(([e,t])=>({name:`videos/${e}`,data:t})),...n.images.filter(e=>!s.has(e.name.replace(/^images\//,``)))]},function(e){return zt(Rt(e))}([{name:`canvas.fig`,data:i.canvasFig},{name:`thumbnail.png`,data:i.thumbnailPNG},{name:`meta.json`,data:new TextEncoder().encode(i.metaJSON),deflate:!0},...(i.images??[]).map(e=>({name:e.name,data:e.data}))])}function zi(e){let t=[],n=(r,i)=>{let a=e.materialized.nodes.get(r);if(!a&&i.length>0)return;if(!a)throw Error(`Missing checkpoint occurrence`);t.push({path:i,nodeId:a.id,mainComponentId:r.mainComponentId});let o=/* @__PURE__ */ new Set;for(let e of r.children){if(o.has(e.sourceId))throw Error(`Ambiguous checkpoint child ${e.sourceId}`);o.add(e.sourceId),n(e,[...i,e.sourceId])}};return n(e.occurrence,[]),{rootId:e.materialized.root.id,nodes:t}}function Bi(e,t,n){let r=e.getNode(n.rootId);if(!r)throw Error(`Missing resumed component ${n.rootId}`);let i=/* @__PURE__ */ new Map,a=(t,n)=>{i.set(n.join(`/`),t);for(let r of e.getChildren(t.id)){let e=r.source.id;e&&a(r,[...n,e])}};a(r,[]);let o=/* @__PURE__ */ new Map;for(let r of n.nodes){let n=t;for(let e of r.path){let t=n.children.filter(t=>t.sourceId===e);if(t.length!==1)throw Error(`Invalid checkpoint source path ${e}`);n=t[0]}let a=e.getNode(r.nodeId)??i.get(r.path.join(`/`));if(a){if(o.has(n)||n.mainComponentId!==r.mainComponentId)throw Error(`Invalid checkpoint occurrence ${r.nodeId}`);o.set(n,a)}}let s=e=>{if(o.has(e))for(let t of e.children)s(t)};if(s(t),o.get(t)!==r)throw Error(`Invalid checkpoint root`);return{occurrence:t,materialized:{root:r,nodes:o}}}function Vi(e,t,n){let{graph:r}=e,i=new Set(r.nodes.keys()),a=/* @__PURE__ */ new Map,o=/* @__PURE__ */ new Set([r.rootId,...r.getPages(!0).map(e=>e.id)]);for(let n of[...t.contentIds,...t.ancestorIds]){let t=e.sources.get(n);t&&o.add(t)}for(let e of o){let t=r.getNode(e);t&&a.set(t,structuredClone(t))}let s=new Map(e.sources),c=new Map(e.components),l=new Map(e.componentIds),u=new Set(e.savedSizeNodes),d=e.nextImportedId;r.withBufferedEvents(()=>{try{n()}catch(t){for(let[e,t]of r.nodes)i.has(e)||(t.componentId&&r.instanceIndex.get(t.componentId)?.delete(e),r.nodes.delete(e));for(let[e,t]of a)if(e.componentId&&r.instanceIndex.get(e.componentId)?.delete(e.id),Object.assign(e,t),e.type===`INSTANCE`&&e.componentId){let t=r.instanceIndex.get(e.componentId)??/* @__PURE__ */ new Set;t.add(e.id),r.instanceIndex.set(e.componentId,t)}e.sources=s,e.components=c,e.componentIds=l,e.savedSizeNodes=u,e.nextImportedId=d;for(let[e,t]of r.instanceIndex)t.size||r.instanceIndex.delete(e);throw r.clearAbsPosCache(),r.sharedStyleIndex.invalidate(),t}})}function Hi(e,t,n){let r=new Map(n.map((e,t)=>[e,t])),i=new Set(t),a=new Set(e),o=e.filter(e=>i.has(e));for(let e of t){if(a.has(e))continue;let t=r.get(e)??1/0,n=o.findIndex(e=>(r.get(e)??-1)>t);o.splice(n===-1?o.length:n,0,e)}return o}function Ui(e,t,n,r){let i=[...new Set(n)].flatMap(t=>{let n=e.graph.getNode(e.sources.get(t)??``);return n&&n.childIds.length>0?[{sourceId:t,layer:n,previous:[...n.childIds]}]:[]});r();for(let{sourceId:n,layer:r,previous:a}of i){let i=t.savedChildIds(n).flatMap(t=>e.sources.get(t)??[]);i.length>0&&(r.childIds=Hi(a,r.childIds,i))}}function Wi(e,t,n){let{graph:r,checkpoint:i}=e,a=/* @__PURE__ */ new Map;for(let[e,o]of i.components)r.getNode(o.rootId)&&a.set(e,Bi(r,t.readComponent(e,n),o));return{graph:r,nextImportedId:i.nextImportedId??qi(r),recordIds:t.recordIds,components:a,sources:new Map(i.sources),componentIds:new Map(i.componentIds),savedSizeNodes:new Set(i.savedSizeNodeIds),propertyCopies:e=>t.propertyCopies(e),keyframeTrack:e=>t.keyframeTrack(e),motionPreset:e=>t.motionPreset(e)}}function Gi(e,t={},n){let r=function(e,t){let n=Gt(e,void 0,{NodeChange:zn}),r=Wn(n.nodeChanges);return{figKiwiVersion:n.figKiwiVersion,figSchemaDeflated:n.figSchemaDeflated,kind:n.kind,reader:Kn(r,t,r.records.flatMap(e=>e.styleType&&!e.isSoftDeleted&&e.guid?[Z(e.guid)]:[])),blobs:n.blobs,images:n.images,records:n.nodeChanges}}(e,/* @__PURE__ */ new Set),i=function(e,t){return e.images?e:{...e,archiveImages:t}}(t,r.images),a=n?Wi(n,r.reader,i):Mr(r.reader,r.blobs,i);a.graph.figKiwiVersion=r.figKiwiVersion,n||(a.graph.documentKind=r.kind),a.graph.figSchemaDeflated=r.figSchemaDeflated;let o=new Set(n?.checkpoint.loadedPageIds),s=Ki(a.graph,n!==void 0),c,l=Dn({sets:()=>r.reader.componentSetVariants,layerOf:()=>a.sources,isBuilt:e=>a.components.has(e),header:e=>r.reader.recordHeader(e)}),u=e=>e!==void 0&&!a.graph.getNode(e),d=({contentIds:e,ancestorIds:t})=>[...e].some(e=>u(a.componentIds.get(e)))||[...t].some(e=>u(a.sources.get(e)));return{checkpoint(){return structuredClone({nextImportedId:a.nextImportedId,sources:[...a.sources],componentIds:[...a.componentIds],savedSizeNodeIds:[...a.savedSizeNodes],loadedPageIds:[...o],components:[...a.components].map(([e,t])=>[e,zi(t)]),savedVariants:l.bySetLayer(),droppedRecordIds:ch([...n?.checkpoint.droppedRecordIds??[],...r.reader.droppedRecords()])})},savedVariants(e){return l.ofSetLayer(e)},layerOf(e){return a.sources.get(e)},loadComponents:(e,t=()=>void 0,n)=>{let c=e.filter(e=>!a.components.has(e));if(c.length===0)return!0;let l=r.reader.selectComponents(c);return!d(l.dependencyClosure)&&(Vi(a,l.dependencyClosure,()=>{Ui(a,l,l.dependencyClosure.ancestorIds,()=>Mr(l,r.blobs,i,a,{edited:s.edited,onProgress:n,loadedPageIds:o})),t()}),!0)},graph:a.graph,graphPageId(e){return r.reader.pages.some(t=>t.id===e)?a.sources.get(e):void 0},pages:r.reader.pages,archiveRecordInfo(){return c??=ji({records:r.records,resources:r.reader.resources,slotContent:r.reader.slotContent,blobs:r.blobs,imageHashes:r.images.map(([e])=>e)})},loadPage(e,t){if(o.has(e))return;let n=r.reader.selectPages(/* @__PURE__ */ new Set([e])),{contentIds:c,ancestorIds:l}=n.dependencyClosure,u=r.reader.pages.find(t=>t.id===e)?.internalOnly;if(u&&d(n.dependencyClosure))throw Error(`Page ${e} nests a component that was deleted after the file opened`);let f=u?[...c,...l]:[];Vi(a,n.dependencyClosure,()=>Ui(a,n,f,()=>{Mr(n,r.blobs,i,a,{edited:s.edited,onProgress:t,loadedPageIds:o}),o.add(e)}))},get loadedPageIds(){return new Set(o)}}}function Ki(e,t){let n=t;if(n)return{edited:n};let r=()=>!e.isApplyingImportedState&&!e.isApplyingDerivedLayout,i=()=>{r()&&(n=!0,a())},a=e.observeNodeChanges({before:i,created:i});return{get edited(){return n}}}function qi(e){let t=3,n=[...e.nodes.keys(),...e.variables.keys(),...e.variableCollections.keys(),...[...e.variableCollections.values()].flatMap(e=>e.modes.map(e=>e.modeId))];for(let e of n)/^0:\d+$/.test(e)&&(t=Math.max(t,Number(e.slice(2))+1));return t}function Ji(e,t){let n=e.getReader(),r=(e,n=[])=>t.postMessage(e,n);t.onmessage=async e=>{if(e.data.type===`cancel`)t.close(),await n.cancel();else try{let e=await n.read();if(e.done){r({type:`done`}),t.close();return}let i=e.value.slice();r({type:`chunk`,bytes:i},[i.buffer])}catch(e){r({type:`error`,message:Cr(e)}),t.close()}}}function Yi(e,t){return{original:()=>new Uint8Array(e.slice(0)),info:t,componentPages:t=>function(e,t){return Di(ki(e),t)}(e,t),recordPages:t=>function(e,t){let{byId:n}=ki(e);return t.map(e=>Zr(n,e,`CANVAS`))}(e,t).map(e=>e??null),patch:async(t,n)=>Ri(e,t,n,await _r(n.compressionLevel))}}function Xi(e){let t=new Set(e.nodes.keys()),n=/* @__PURE__ */ new Map,r=/* @__PURE__ */ new Set,i=/* @__PURE__ */ new Set,a={createNode:e.createNode.bind(e),createNodeWithId:e.createNodeWithId.bind(e),updateNode:e.updateNode.bind(e),deleteNode:e.deleteNode.bind(e)};function o(t,i){if(!t||r.has(t))return;let a=e.getNode(t);if(!a)return;let o=n.get(t)??{};n.set(t,o);for(let e of i)e in o||Object.assign(o,{[e]:structuredClone(a[e])})}return e.createNode=(e,t,n)=>{o(t,[`childIds`]);let i=a.createNode(e,t,n);return r.add(i.id),i},e.createNodeWithId=(e,t,n,i)=>{o(n,[`childIds`]);let s=a.createNodeWithId(e,t,n,i);return r.add(s.id),s},e.updateNode=(t,n)=>{let r=e.getNode(t);if(r){let e=Object.keys(n).filter(e=>!j(r[e],n[e]));e.length>0&&e.push(`source`),`componentId`in n&&e.push(`componentId`),(`fills`in n||`strokes`in n)&&e.push(`boundVariables`),o(t,e)}a.updateNode(t,n)},e.deleteNode=s=>{let c=e.getNode(s);o(c?.parentId,[`childIds`]);let l=c?[s]:[];for(;l.length>0;){let a=l.pop();if(!a)continue;let o=e.getNode(a);if(o)for(let e of o.childIds)l.push(e);t.has(a)?i.add(a):(r.delete(a),n.delete(a))}a.deleteNode(s)},{before:n,created:r,deleted:i,stop(){e.createNode=a.createNode,e.createNodeWithId=a.createNodeWithId,e.updateNode=a.updateNode,e.deleteNode=a.deleteNode}}}function Zi(e,t,n){let r=[];for(let[n,i]of t.before){let a=e.getNode(n);if(!a||t.deleted.has(n))continue;let o={};for(let e of Object.keys(i))j(i[e],a[e])||Object.assign(o,{[e]:a[e]});Object.keys(o).length>0&&r.push([n,o])}return{created:[...t.created].map(t=>e.getNode(t)).filter(e=>e!==void 0).map(e=>[e.id,e]),updated:r,deleted:[...t.deleted],populatedRootIds:[...n]}}const Qi=/* @__PURE__ */ new WeakMap;function $i(e,t){let n=Qi.get(e);n||(n=new Set(e.map(e=>JSON.stringify(e))),Qi.set(e,n));let r=JSON.stringify(t);n.has(r)||(n.add(r),e.push(t))}function Da(e){return{derivedBounds:!0,onUnresolvedProperty:t=>$i(e,{kind:`property`,diagnostic:t}),onUnresolvedAssignment:t=>$i(e,{kind:`assignment`,diagnostic:t}),onUnresolvedBinding:t=>$i(e,{kind:`binding`,diagnostic:t}),onUnsupportedVariableExpression:t=>$i(e,{kind:`variable-expression`,diagnostic:t}),onMissingComponent:t=>$i(e,{kind:`component`,diagnostic:t}),onCyclicComponent:t=>$i(e,{kind:`cycle`,diagnostic:t}),onMissingSlotContent:t=>$i(e,{kind:`slot-content`,diagnostic:t}),onUnsupportedVariableType:t=>$i(e,{kind:`variable-type`,diagnostic:t})}}function Oa(e,t=`all`){let n=[],r=Gi(e,Da(n)),i=r.pages.map(e=>({sourceId:e.id,name:e.name,position:e.position,internalOnly:e.internalOnly})),a=/* @__PURE__ */ new Map;for(let e of r.pages){let t=r.graphPageId(e.id);t&&a.set(t,e.id)}let o=()=>[...r.loadedPageIds].flatMap(e=>{let t=r.graphPageId(e);return t?[t]:[]});if(t===`all`)for(let e of i)e.internalOnly||r.loadPage(e.sourceId);else if(t===`first-page`){let e=i.find(e=>!e.internalOnly);e&&r.loadPage(e.sourceId)}let s=e=>{let t=Xi(r.graph);try{let n=e();return{checkpoint:r.checkpoint(),populated:n,delta:Zi(r.graph,t,o())}}finally{t.stop()}};return{session:r,diagnostics:n,checkpoint:()=>r.checkpoint(),graph:r.graph,pages:i,populate(e,t){let n=a.get(e);if(!n)throw Error(`Unknown graph page ${e}`);let i=!r.loadedPageIds.has(n);return s(()=>(r.loadPage(n,t),t?.(),i))},loadComponents(e,t){return s(()=>r.loadComponents(e,void 0,t))}}}let ka,Aa,ja;const Ma=1e3;function Na(e,t=[]){ja?.postMessage(e,t)}function Pa(e){if(!ka)throw Error(`FIG session has no retained reader`);let{requestId:t}=e,n=performance.now(),r=()=>{let e=performance.now();e-n<1e3||(n=e,Na({type:`population-progress`,requestId:t}))},i=e.type===`populate`?ka.populate(e.pageId,r):ka.loadComponents(e.componentIds,r),{created:a,...o}=i.delta;for(let e=0;e<a.length;e+=Ma)Na({type:`population-chunk`,requestId:t,created:a.slice(e,e+Ma).map(([,e])=>e)});Na({type:`population-result`,requestId:t,baseRevision:e.baseRevision,populated:i.populated,checkpoint:i.checkpoint,delta:{...o,created:[]}})}async function Fa(e){let{requestId:t}=e;try{if(!Aa)throw Error(`FIG session has no original archive`);if(e.type===`original-archive`){let e=Aa.original();ja?.postMessage({type:`original-archive-result`,requestId:t,bytes:e},[e.buffer])}else e.type===`archive-info`?Na({type:`archive-info-result`,requestId:t,info:Aa.info()}):e.type===`component-pages`?Na({type:`component-pages-result`,requestId:t,pageIds:Aa.componentPages(e.componentIds)}):e.type===`record-pages`?Na({type:`record-pages-result`,requestId:t,pageIds:Aa.recordPages(e.recordIds)}):(Ji(await Aa.patch(e.patch,e.input),e.port),Na({type:`patch-archive-result`,requestId:t}))}catch(e){Na({type:`archive-error`,requestId:t,error:Cr(e)})}}function Ia(e){try{if(e.type===`original-archive`||e.type===`archive-info`||e.type===`component-pages`||e.type===`record-pages`||e.type===`patch-archive`){Fa(e);return}if(e.type===`dispose`){ka=void 0,Aa=void 0,Na({type:`disposed`}),ja?.close(),ja=void 0,self.close();return}if(e.type===`cancel`)return;if(e.type===`retire`){ka=void 0;return}if(e.type===`edits`){ka&&hF(ka.graph,e.edits);return}Pa(e)}catch(t){Na({type:`population-error`,requestId:e.type===`populate`||e.type===`load-components`?e.requestId:void 0,error:Cr(t)})}}self.onmessage=async e=>{let t=e.data;ja=t.port,ja.onmessage=e=>Ia(e.data),ja.start();try{await vr();let e=Oa(t.buffer,t.options?.populate),n=e.session.archiveRecordInfo();Aa=Yi(t.buffer,()=>n),Na({type:`page-manifest`,pages:e.pages});let r=t.options?.populate===`first-page`||t.options?.populate===`none`;ka=r?e:void 0;let i=r?t.buffer.slice(0):void 0;Na({type:`graph`,graph:mF(e.graph),checkpoint:e.checkpoint(),archiveInfo:n,archive:i},i?[i]:[])}catch(e){Na({type:`graph`,error:Cr(e)})}};