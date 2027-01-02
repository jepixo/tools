import{t as e}from"./209.js";import{a as t,o as n}from"./135.js";import{C as r,E as i,H as a,I as o,N as s,O as c,S as l,T as u,U as d,f,h as p,k as m,l as ee,m as h,n as te,o as ne,p as re,r as g,s as ie,t as _,w as v,y as ae}from"./140.js";import{$n as oe,$r as se,A as ce,Bn as y,Dr as le,E as ue,Er as b,G as de,I as fe,Jn as pe,Jr as me,Kn as he,Kr as ge,M as _e,Mr as ve,O as ye,Or as be,S as xe,Sn as Se,Sr as Ce,V as we,W as Te,Wr as Ee,X as et,Xn as tt,Yn as nt,Zr as rt,_n as it,at,b as ot,bn as st,br as ct,bt as lt,cn as ut,cr as dt,ct as ft,di as pt,fi as x,ft as mt,gn as ht,i as gt,ir as _t,it as vt,j as yt,jr as bt,k as xt,kr as St,lt as Ct,mi as wt,ni as Tt,ot as Et,pi as en,qn as tn,r as nn,rr as rn,sr as an,t as on,ti as sn,u as cn,un as ln,w as un,wr as dn,xn as fn,y as pn}from"./76.js";import{n as mn,r as hn}from"./240.js";import{B as gn,D as _n,E as vn,H as yn,L as bn,R as xn,V as Sn,a as Cn,et as wn,f as Tn,ft as En,gt as er,h as tr,ht as nr,i as rr,j as ir,mt as ar,o as or,p as sr,pt as cr,t as lr,u as ur,z as dr}from"./93.js";import{o as fr,r as pr,t as mr}from"./236.js";import{F as hr,L as gr,R as _r,c as vr,f as yr,h as br,l as xr,n as Sr,u as Cr,z as wr}from"./130.js";import{K as Tr,W as Er,dt as ei,st as ti}from"./128.js";import{At as ni}from"./46.js";import{h as ri,m as ii,p as ai,u as oi,v as si,y as ci}from"./42.js";import{t as li}from"./277.js";import{t as ui}from"./273.js";import{c as di}from"./145.js";import{t as fi}from"./198.js";import{o as pi,r as mi}from"./166.js";import{p as hi,r as gi}from"./176.js";import{i as S,s as _i}from"./89.js";import{f as vi,h as yi,l as bi,o as xi,r as Si,s as Ci,t as wi,u as Ti}from"./181.js";import{o as Ei}from"./197.js";import{r as ea}from"./220.js";import{a as ta,t as na}from"./237.js";var ra=new Int32Array(1),ia=new Float32Array(ra.buffer),aa=new TextDecoder,C=class{_data;_index;length;constructor(e){if(e&&!(e instanceof Uint8Array))throw Error(`Must initialize a ByteBuffer with a Uint8Array`);this._data=e||new Uint8Array(256),this._index=0,this.length=e?e.length:0}get offset(){return this._index}set offset(e){this._index=e}get bytes(){return this._data}toUint8Array(){return this._data.subarray(0,this.length)}readByte(){return this._data[this._index++]}readByteArray(){let e=this.readVarUint(),t=this._index;return this._index=t+e,this._data.slice(t,t+e)}skipByteArray(){let e=this.readVarUint();this._index+=e}readVarFloat(){let e=this._index,t=this._data,n=t[e];if(n===0)return this._index=e+1,0;let r=n|t[e+1]<<8|t[e+2]<<16|t[e+3]<<24;return this._index=e+4,r=r<<23|r>>>9,ra[0]=r,ia[0]}readVarUint(){let e=this._data,t=this._index,n=e[t++],r=n&127;return n<128||(n=e[t++],r|=(n&127)<<7,n<128)||(n=e[t++],r|=(n&127)<<14,n<128)||(n=e[t++],r|=(n&127)<<21,n<128)?(this._index=t,r):(n=e[t++],r|=(n&127)<<28,this._index=t,r>>>0)}readVarInt(){let e=this.readVarUint()|0;return e&1?~(e>>>1):e>>>1}readVarUint64(){let e=BigInt(0),t=BigInt(0),n=BigInt(7),r=this.readByte();for(;r&128&&t<56;)e|=BigInt(r&127)<<t,t+=n,r=this.readByte();return e|=BigInt(r)<<t}readVarInt64(){let e=this.readVarUint64(),t=BigInt(1),n=e&t;return e>>=t,n?~e:e}readString(){let e=this._index,t=this.findStringTerminator(e);return this._index=t+1,aa.decode(this._data.subarray(e,t))}skipString(){this._index=this.findStringTerminator(this._index)+1}findStringTerminator(e){let t=this._data,n=e;for(;n<t.length&&t[n]!==0;)n++;if(n>=t.length)throw Error(`Unterminated string in Kiwi message`);return n}_growBy(e){if(this.length+e>this._data.length){let t=new Uint8Array(this.length+e<<1);t.set(this._data),this._data=t}this.length+=e}writeByte(e){let t=this.length;this._growBy(1),this._data[t]=e}writeByteArray(e){if(!(e instanceof Uint8Array)&&!Array.isArray(e))throw TypeError(`Expected byte array`);this.writeVarUint(e.length);let t=this.length;this._growBy(e.length),this._data.set(e,t)}writeVarFloat(e){let t=this.length;ia[0]=e;let n=ra[0];if(!((n=n>>>23|n<<9)&255)){this.writeByte(0);return}this._growBy(4);let r=this._data;r[t]=n,r[t+1]=n>>8,r[t+2]=n>>16,r[t+3]=n>>24}writeVarUint(e){if(e<0||e>0xffffffff)throw Error(`Outside uint range: `+e);do{let t=e&127;e>>>=7,this.writeByte(e?t|128:t)}while(e)}writeVarInt(e){if(e<-0x80000000||e>0x7fffffff)throw Error(`Outside int range: `+e);this.writeVarUint((e<<1^e>>31)>>>0)}writeVarUint64(e){if(typeof e==`string`)e=BigInt(e);else if(typeof e!=`bigint`)throw Error(`Expected bigint but got ${typeof e}: ${String(e)}`);if(e<0||e>BigInt(`0xFFFFFFFFFFFFFFFF`))throw Error(`Outside uint64 range: `+e);let t=BigInt(127),n=BigInt(7);for(let r=0;e>t&&r<8;r++)this.writeByte(Number(e&t)|128),e>>=n;this.writeByte(Number(e))}writeVarInt64(e){if(typeof e==`string`)e=BigInt(e);else if(typeof e!=`bigint`)throw Error(`Expected bigint but got ${typeof e}: ${String(e)}`);if(e<-BigInt(`0x8000000000000000`)||e>BigInt(`0x7FFFFFFFFFFFFFFF`))throw Error(`Outside int64 range: `+e);let t=BigInt(1);this.writeVarUint64(e<0?~(e<<t):e<<t)}writeString(e){let t;for(let n=0;n<e.length;n++){let r=e.charCodeAt(n);if(n+1===e.length||r<55296||r>=56320)t=r;else{let i=e.charCodeAt(++n);t=(r<<10)+i+-56613888}if(t===0)throw Error(`Cannot encode a string containing the null character`);t<128?this.writeByte(t):(t<2048?this.writeByte(t>>6&31|192):(t<65536?this.writeByte(t>>12&15|224):(this.writeByte(t>>18&7|240),this.writeByte(t>>12&63|128)),this.writeByte(t>>6&63|128)),this.writeByte(t&63|128))}this.writeByte(0)}};function w(e){return JSON.stringify(e)}function T(e,t,n){var r=Error(e);throw r.line=t,r.column=n,r}var E={BOOL:0,BYTE:1,INT:2,UINT:3,FLOAT:4,STRING:5,INT64:6,UINT64:7,ENUM:8,STRUCT:9,MESSAGE:10},oa=new Map([[`bool`,E.BOOL],[`byte`,E.BYTE],[`int`,E.INT],[`uint`,E.UINT],[`float`,E.FLOAT],[`string`,E.STRING],[`int64`,E.INT64],[`uint64`,E.UINT64]]),sa={ENUM:E.ENUM,STRUCT:E.STRUCT,MESSAGE:E.MESSAGE},ca=Symbol(`header bytes`),la=Symbol(`header start`),ua=Symbol(`header whole decoder`);function da(e){let t=Reflect.get(e,ca),n=Reflect.get(e,la),r=Reflect.get(e,ua);if(!(t instanceof Uint8Array)||typeof n!=`number`||typeof r!=`function`)return;let i=new C(t);return i.offset=n,r(i)}function fa(e,t,n){Reflect.defineProperty(e,t,{value:n,enumerable:!1})}function pa(){throw Error(`Attempted to parse invalid message`)}function ma(e,t){let n=new Map;for(let t of e.definitions)n.set(t.name,t);let r=new Map,i=e.definitions.map(e=>{let n=[],i=[],a=[],o=new Map;if(e.kind===`ENUM`)for(let t of e.fields)a[t.value]=t.name,o.set(t.name,t.value);let s=t?.[e.name],c={name:e.name,kind:e.kind,fields:n,byId:i,names:a,values:o,header:e.kind===`MESSAGE`&&s!==void 0};return r.set(e.name,c),c});return e.definitions.forEach((e,a)=>{if(e.kind===`ENUM`)return;let o=i[a],s=o.fields,c=o.byId,l=t?.[e.name];for(let t of e.fields){let e=ha(t,l,n,r);s.push(e),c[t.value]=e}}),i}function ha(e,t,n,r){let i=e.type;i===null&&T(`Invalid type null for field `+w(e.name),e.line,e.column);let a=oa.get(i),o=a===void 0?n.get(i):void 0;return a===void 0&&!o&&T(`Invalid type `+w(i)+` for field `+w(e.name),e.line,e.column),{name:e.name,id:e.value,isArray:e.isArray,isDeprecated:e.isDeprecated,type:a??sa[o.kind],definition:o?r.get(o.name)??null:null,kept:t===void 0||t.includes(e.name)}}function ga(e,t){let n=ma(e,t),r=new Map(n.map(e=>[e.name,e])),i=0,a=new WeakMap,o=e=>{let t=r.get(e);return t||T(`Invalid type `+w(e),0,0),t},s=(e,t)=>{switch(e.type){case E.BOOL:return!!t.readByte();case E.BYTE:return t.readByte();case E.INT:return t.readVarInt();case E.UINT:return t.readVarUint();case E.FLOAT:return t.readVarFloat();case E.STRING:return t.readString();case E.INT64:return t.readVarInt64();case E.UINT64:return t.readVarUint64();case E.ENUM:return e.definition.names[t.readVarUint()];default:return f(e.definition,t)}},c=(e,t)=>{if(!e.isArray)return s(e,t);if(e.type===E.BYTE)return t.readByteArray();let n=t.readVarUint(),r=Array.from({length:n});for(let i=0;i<n;i++)r[i]=s(e,t);return r},l=(e,t)=>{switch(e.type){case E.BOOL:case E.BYTE:t.readByte();return;case E.INT:case E.UINT:case E.ENUM:t.readVarUint();return;case E.FLOAT:t.readVarFloat();return;case E.STRING:t.skipString();return;case E.INT64:case E.UINT64:t.readVarUint64();return;case E.STRUCT:for(let n of e.definition.fields)u(n,t);return;default:{let n=e.definition.byId;for(let e=t.readVarUint();e!==0;e=t.readVarUint())u(n[e]??pa(),t)}}},u=(e,t)=>{if(!e.isArray)l(e,t);else if(e.type===E.BYTE)t.skipByteArray();else for(let n=t.readVarUint();n>0;n--)l(e,t)},d=(e,t,n)=>{e.isDeprecated?u(e,t):n[e.name]=c(e,t)},f=(e,t)=>{let n={};if(e.kind===`STRUCT`){for(let r of e.fields)d(r,t,n);return n}let r=e.header&&i===0;r&&(fa(n,ca,t.bytes),fa(n,la,t.offset),fa(n,ua,p(e)));let a=e.byId;for(let e=t.readVarUint();e!==0;e=t.readVarUint()){let i=a[e]??pa();r&&!i.kept?u(i,t):d(i,t,n)}return n},p=e=>{let t=a.get(e);return t||(t=t=>{i++;try{return f(e,t)}finally{i--}},a.set(e,t)),t},m=(e,t,n)=>{switch(e.type){case E.BOOL:case E.BYTE:n.writeByte(t);return;case E.INT:n.writeVarInt(t);return;case E.UINT:n.writeVarUint(t);return;case E.FLOAT:n.writeVarFloat(t);return;case E.STRING:n.writeString(t);return;case E.INT64:n.writeVarInt64(t);return;case E.UINT64:n.writeVarUint64(t);return;case E.ENUM:{let r=e.definition,i=r.values.get(t);if(i===void 0)throw Error(`Invalid value `+JSON.stringify(t)+` for enum `+w(r.name));n.writeVarUint(i);return}default:h(e.definition,t,n)}},ee=(e,t,n)=>{if(!e.isArray){m(e,t,n);return}if(e.type===E.BYTE){n.writeByteArray(t);return}let r=t;n.writeVarUint(r.length);for(let t of r)m(e,t,n)},h=(e,t,n)=>{let r=e.kind===`MESSAGE`;for(let i of e.fields){if(i.isDeprecated)continue;let e=t[i.name];if(e!=null)r&&n.writeVarUint(i.id),ee(i,e,n);else if(!r)throw Error(`Missing required field `+w(i.name))}r&&n.writeVarUint(0)};return{definitions:n,definition:o,read:c,skip:u,write:ee,decode:f,encode:h}}function _a(e,t){let n=ga(e,t),r={ByteBuffer:C,schema:n};for(let e of n.definitions)if(e.kind===`ENUM`){let t={};for(let[n,r]of e.values)t[n]=r,t[r]=n;r[e.name]=t}else r[`decode`+e.name]=t=>n.decode(e,t instanceof r.ByteBuffer?t:new r.ByteBuffer(t)),r[`encode`+e.name]=(t,i)=>{let a=i??new r.ByteBuffer;return n.encode(e,t,a),i?void 0:a.toUint8Array()};return r}var va=[`bool`,`byte`,`int`,`uint`,`float`,`string`,`int64`,`uint64`],ya=[`ENUM`,`STRUCT`,`MESSAGE`];function ba(e){let t=e instanceof C?e:new C(e),n=t.readVarUint(),r=[];for(let e=0;e<n;e++){let e=t.readString(),n=t.readByte(),i=t.readVarUint(),a=[];for(let e=0;e<i;e++){let e=t.readString(),r=t.readVarInt(),i=!!(t.readByte()&1),o=t.readVarUint();a.push({name:e,line:0,column:0,type:ya[n]===`ENUM`?null:r,isArray:i,isDeprecated:!1,value:o})}r.push({name:e,line:0,column:0,kind:ya[n],fields:a})}for(let e=0;e<n;e++){let t=r[e].fields;for(let e=0;e<t.length;e++){let n=t[e],i=n.type;if(i!==null&&i<0){if(~i>=va.length)throw Error(`Invalid type `+i);n.type=va[~i]}else{if(i!==null&&i>=r.length)throw Error(`Invalid type `+i);n.type=i===null?null:r[i].name}}}return{package:null,definitions:r}}function xa(e){let t=new C,n=e.definitions,r={};t.writeVarUint(n.length);for(let e=0;e<n.length;e++)r[n[e].name]=e;for(let e=0;e<n.length;e++){let i=n[e];t.writeString(i.name),t.writeByte(ya.indexOf(i.kind)),t.writeVarUint(i.fields.length);for(let e=0;e<i.fields.length;e++){let n=i.fields[e],a=va.indexOf(n.type);t.writeString(n.name),t.writeVarInt(a===-1?r[n.type]:~a),t.writeByte(+!!n.isArray),t.writeVarUint(n.value)}}return t.toUint8Array()}var Sa=[`bool`,`byte`,`float`,`int`,`int64`,`string`,`uint`,`uint64`],Ca=[`ByteBuffer`,`package`],wa=/((?:-|\b)\d+\b|[=;{}]|\[\]|\[deprecated\]|\b[A-Za-z_][A-Za-z0-9_]*\b|\/\/.*|\s+)/g,Ta=/^[A-Za-z_][A-Za-z0-9_]*$/,Ea=/^\/\/.*|\s+$/,eo=/^=$/,to=/^$/,no=/^;$/,ro=/^-?\d+$/,io=/^\{$/,ao=/^\}$/,oo=/^\[\]$/,so=/^enum$/,co=/^struct$/,lo=/^message$/,uo=/^package$/,fo=/^\[deprecated\]$/;function po(e){let t=e.split(wa),n=[],r=0,i=0;for(let e=0;e<t.length;e++){let a=t[e];e&1?Ea.test(a)||n.push({text:a,line:i+1,column:r+1}):a!==``&&T(`Syntax error `+w(a),i+1,r+1);let o=a.split(`
`);o.length>1&&(r=0),i+=o.length-1,r+=o[o.length-1].length}return n.push({text:``,line:i,column:r}),n}function mo(e){function t(){return e[s]}function n(e){return e.test(t().text)?(s++,!0):!1}function r(e,r){if(!n(e)){let e=t();T(`Expected `+r+` but found `+w(e.text),e.line,e.column)}}function i(){let e=t();T(`Unexpected token `+w(e.text),e.line,e.column)}let a=[],o=null,s=0;for(n(uo)&&(o=t().text,r(Ta,`identifier`),r(no,`";"`));s<e.length&&!n(to);){let e=[],o;n(so)?o=`ENUM`:n(co)?o=`STRUCT`:n(lo)?o=`MESSAGE`:i();let s=t();for(r(Ta,`identifier`),r(io,`"{"`);!n(ao);){let i=null,a=!1,s=!1;o!==`ENUM`&&(i=t().text,r(Ta,`identifier`),a=n(oo));let c=t();r(Ta,`identifier`);let l=null;o!==`STRUCT`&&(r(eo,`"="`),l=t(),r(ro,`integer`),(l.text|0)+``!==l.text&&T(`Invalid integer `+w(l.text),l.line,l.column));let u=t();n(fo)&&(o!==`MESSAGE`&&T(`Cannot deprecate this field`,u.line,u.column),s=!0),r(no,`";"`),e.push({name:c.text,line:c.line,column:c.column,type:i,isArray:a,isDeprecated:s,value:l===null?e.length+1:l.text|0})}a.push({name:s.text,line:s.line,column:s.column,kind:o,fields:e})}return{package:o,definitions:a}}function ho(e){let t=Sa.slice(),n={};for(let r=0;r<e.definitions.length;r++){let i=e.definitions[r];t.includes(i.name)&&T(`The type `+w(i.name)+` is defined twice`,i.line,i.column),Ca.includes(i.name)&&T(`The type name `+w(i.name)+` is reserved`,i.line,i.column),t.push(i.name),n[i.name]=i}for(let n=0;n<e.definitions.length;n++){let r=e.definitions[n],i=r.fields;if(r.kind===`ENUM`||i.length===0)continue;for(let e=0;e<i.length;e++){let n=i[e];t.includes(n.type)||T(`The type `+w(n.type)+` is not defined for field `+w(n.name),n.line,n.column)}let a=[];for(let e=0;e<i.length;e++){let t=i[e];a.includes(t.value)&&T(`The id for field `+w(t.name)+` is used twice`,t.line,t.column),t.value<=0&&T(`The id for field `+w(t.name)+` must be positive`,t.line,t.column),a.push(t.value)}}let r={},i=e=>{let t=n[e];if(t&&t.kind===`STRUCT`&&(r[e]===1&&T(`Recursive nesting of `+w(e)+` is not allowed`,t.line,t.column),r[e]!==2&&t)){r[e]=1;let n=t.fields;for(let e=0;e<n.length;e++){let t=n[e];t.isArray||i(t.type)}r[e]=2}return!0};for(let t=0;t<e.definitions.length;t++)i(e.definitions[t].name)}function go(e){let t=new Set;for(let n of e.fields)t.has(n.name)&&T(`The field ${w(n.name)} is defined twice in ${w(e.name)}`,n.line,n.column),t.add(n.name)}function _o(e){let t=new Set;for(let n of e.fields)t.has(n.value)&&T(`The enum value ${n.value} is used twice in ${w(e.name)}`,n.line,n.column),t.add(n.value)}var vo=function(e){let t=mo(po(e));return ho(t),t}(`enum MessageType {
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
`);(function(e){for(let t of e.definitions)go(t),t.kind===`ENUM`&&_o(t)})(vo),new Uint8Array([40,181,47,253]);var yo={design:`fig-kiwi`,board:`fig-jam.`,slides:`fig-deck`};function bo(e){let t=new TextDecoder().decode(e.slice(0,8));return t===yo.design?`design`:t===yo.board?`board`:t===yo.slides?`slides`:null}function xo(){return globalThis.Bun?.zstdCompressSync}function So(){return globalThis.Bun?.zstdDecompressSync}var Co=e=>xo()?.(e)??t(e),wo,To;function Eo(){return To??=e(async()=>{let{Zstd:e}=await import(`./35.js`);return{Zstd:e}},[],import.meta.url).then(({Zstd:e})=>e.load()).then(e=>wo=e).catch(e=>{throw To=void 0,e})}async function es(e=3){let t=await Eo();return n=>t.compress(n,e)}async function ts(e=3){let t=xo();return t?n=>t(n,{level:e}):es(e)}async function ns(){return So()||await Eo(),as}function rs(e){let t=So();if(t){let n=t(e);return new Uint8Array(n.buffer,n.byteOffset,n.byteLength)}if(!wo)throw Error(`Zstd is not loaded: await loadFigDataDecompressor() before reading`);return wo.decompress(e)}function is(e){if(!bo(e))return null;let t=new DataView(e.buffer,e.byteOffset,e.byteLength),n=12,r=[];for(;n<e.length;){let i=t.getUint32(n,!0);n+=4,r.push(e.slice(n,n+i)),n+=i}return r.length>=2?r:null}function as(e){return e.length>=4&&e[0]===40&&e[1]===181&&e[2]===47&&e[3]===253?rs(e):function(e){try{return n(e)}catch{throw Error(`Failed to decompress fig-kiwi data`)}}(e)}function os(e,t,n=101,r=Co,i=`design`){let a=r(t),o=16+e.length+4+a.length,s=new Uint8Array(o),c=new DataView(s.buffer);s.set(new TextEncoder().encode(yo[i]),0),c.setUint32(8,n,!0);let l=12;return c.setUint32(l,e.length,!0),l+=4,s.set(e,l),l+=e.length,c.setUint32(l,a.length,!0),l+=4,s.set(a,l),s}var ss=null;async function cs(){ss||=(await ns(),_a(vo))}function ls(){if(!ss)throw Error(`Codec not initialized`);return ss}function us(){return xa(vo)}var D={sessionID:0xffffffff,localID:0xffffffff};function O(e){return e.sessionID===D.sessionID&&e.localID===D.localID}function k(e){return`${e.sessionID}:${e.localID}`}function A(e){let t=e.match(/^(?:VariableID:|VariableCollectionId:)?(\d+):(\d+)$/);if(t)return{sessionID:Number.parseInt(t[1],10),localID:Number.parseInt(t[2],10)};let[n,r]=e.split(`:`);return{sessionID:Number.parseInt(n,10),localID:Number.parseInt(r,10)}}var ds=1e4,fs=0x7fffffff;function ps(e){let t=e.count===void 0?e.numSections:e.count;return t===null||t===1/0||(t??0)>=0x7fffffff?fs:t??1}var ms=Object.freeze({r:1,g:0,b:0,a:.1});function hs(e){return e.pattern===`GRID`||e.pattern===`ROWS`||e.pattern===`COLUMNS`?e.pattern:e.axis===`Y`?`ROWS`:`COLUMNS`}function gs(e){return e.alignment??e.type??`STRETCH`}function _s(e){return e.type!==void 0||e.alignment!==void 0}function vs(e){return{...e.color??ms}}var ys=hs,bs=gs;function xs(e,t){let n=ps(t);if(n===0x7fffffff){let n=t.sectionSize??0;if(bs(t)===`STRETCH`||n<=0)return 0;let r=t.gutterSize??0,i=bs(t)===`CENTER`?0:t.offset??0;return Math.min(ds,Math.max(0,Math.floor((e-i+r)/(n+r))))}return Number.isFinite(n)?Math.min(ds,Math.max(0,Math.floor(n))):0}function Ss(e,t,n){let r=t.sectionSize??0;if(bs(t)!==`STRETCH`)return r;let i=t.gutterSize??0;return(e-(t.offset??0)*2-Math.max(0,n-1)*i)/n}function Cs(e,t){if(t.visible===!1||ys(t)===`GRID`)return[];let n=ys(t)===`ROWS`?`y`:`x`,r=n===`x`?e.width:e.height,i=xs(r,t),a=Ss(r,t,i);if(i<=0||a<=0)return[];let o=function(e,t,n,r){let i=t.gutterSize??0,a=t.offset??0,o=r*n+Math.max(0,r-1)*i;return bs(t)===`CENTER`?(e-o)/2+a:bs(t)===`MAX`?e-o-a:a}(r,t,a,i),s=a+(t.gutterSize??0);return Array.from({length:i},(e,t)=>{let r=o+t*s;return{axis:n,start:r,end:r+a}})}function ws(e,t){if(t.visible===!1)return[];let n=ys(t),r=[];if(n===`GRID`){let n=t.sectionSize??0;if(n<=0)return r;for(let i=0,a=t.offset??0;a<=e.width&&i<1e4;i++,a+=n)r.push({axis:`x`,position:a});for(let i=0,a=t.offset??0;a<=e.height&&i<1e4;i++,a+=n)r.push({axis:`y`,position:a});return r}let i=Cs(e,t);for(let e of i)r.push({axis:e.axis,position:e.start},{axis:e.axis,position:e.end});return r}function Ts(e){let t={};for(let n of e.split(`,`).map(e=>e.trim())){let e=n.indexOf(`=`);e!==-1&&(t[n.slice(0,e).trim()]=n.slice(e+1).trim())}return t}var Es=[`NONE`,`DISSOLVE`,`SLIDE_FROM_LEFT`,`SLIDE_FROM_RIGHT`,`SLIDE_FROM_BOTTOM`,`SLIDE_FROM_TOP`,`PUSH_FROM_LEFT`,`PUSH_FROM_RIGHT`,`PUSH_FROM_BOTTOM`,`PUSH_FROM_TOP`,`MOVE_FROM_LEFT`,`MOVE_FROM_RIGHT`,`MOVE_FROM_TOP`,`MOVE_FROM_BOTTOM`,`SLIDE_OUT_TO_LEFT`,`SLIDE_OUT_TO_RIGHT`,`SLIDE_OUT_TO_TOP`,`SLIDE_OUT_TO_BOTTOM`,`MOVE_OUT_TO_LEFT`,`MOVE_OUT_TO_RIGHT`,`MOVE_OUT_TO_TOP`,`MOVE_OUT_TO_BOTTOM`,`SMART_ANIMATE`],ec=[`FADE`,`SLIDE_FROM_LEFT`,`SLIDE_FROM_RIGHT`,`SLIDE_FROM_TOP`,`SLIDE_FROM_BOTTOM`];function tc(e,t){let n=new Set,r=t=>rc(e,t);for(let e of t)for(let t of r(e))n.add(t);let i=t=>[...e.instanceIndex.get(t.id)??[]].some(t=>e.getNode(t)!==void 0&&!n.has(t)),a=t=>t.type===`COMPONENT_SET`?e.getChildren(t.id).some(e=>i(e)):t.type===`COMPONENT`&&i(t),o=[],s=new Set,c=t=>{if(s.has(t.id))return!1;if(!a(t))return e.getChildren(t.id).reduce((e,t)=>c(t)||e,!1);o.push(t),s.add(t.id);for(let e of r(t.id))n.delete(e);return!0},l=new Set(t),u=t.flatMap(t=>{let n=e.getNode(t);return n?.parentId?e.closest(n.parentId,e=>l.has(e.id))?[]:[n]:n?[n]:[]}),d=!0;for(;d;)d=u.reduce((e,t)=>c(t)||e,!1);return o.filter(t=>!t.parentId||!e.closest(t.parentId,e=>s.has(e.id)))}function nc(e,t=new Set){let n=e.getPages(!0).find(e=>e.internalOnly);if(!n)return new Set;let r=new Set(e.getChildren(n.id).filter(e=>e.deletedFrom.length>0&&!t.has(e.id)).map(e=>e.id));for(;;){let t=tc(e,[...r]).flatMap(t=>e.closest(t.id,e=>r.has(e.id))?.id??[]);if(t.length===0)return r;for(let e of t)r.delete(e)}}function rc(e,t){return[t,...(e.getNode(t)?.childIds??[]).flatMap(t=>rc(e,t))]}var ic=new Set([`SECTION`,`FRAME`,`COMPONENT`,`COMPONENT_SET`,`INSTANCE`]),ac=new Set([`CANVAS`,`SECTION`]);function oc(e,t){return function(e,t){let n=[];return e.closest(t.id,t=>t.type===`CANVAS`||t.id===e.rootId||(n.push(t),!1)),n.reverse()}(e,t).find(t=>t.status!==null&&function(e,t){let n=t.parentId?e.getNode(t.parentId):void 0;return ic.has(t.type)&&n!==void 0&&ac.has(n.type)}(e,t))}var{statuses:sc}=y,cc={READY_FOR_DEV:`ready-for-dev`,COMPLETED:`completed`},lc={id:cc.READY_FOR_DEV,name:`Ready for dev`,color:S(`#14ae5c`)},uc={id:cc.COMPLETED,name:`Completed`,color:S(`#8a8a8a`)},dc={handoff:{preset:`handoff`,states:[lc,uc]},simple:{preset:`simple`,states:[{id:`draft`,name:`Draft`,color:S(`#b3b3b3`)},{id:`in-progress`,name:`In progress`,color:S(`#0d99ff`)},{...uc,name:`Done`,color:S(`#14ae5c`)}]},review:{preset:`review`,states:[{id:`draft`,name:`Draft`,color:S(`#b3b3b3`)},{id:`in-review`,name:`In review`,color:S(`#9747ff`)},{id:`changes-requested`,name:`Changes requested`,color:S(`#f24822`)},{id:`approved`,name:`Approved`,color:S(`#0d99ff`)},lc,{...uc,name:`Shipped`}]}};function fc(e){return e===cc.READY_FOR_DEV?`READY_FOR_DEV`:e===cc.COMPLETED?`COMPLETED`:null}var pc=new WeakMap;function mc(e){let t=e.getNode(e.rootId)?.pluginData,n=pc.get(e);if(n&&n.entries===t)return n.workflow;let r=dn(e.getNode(e.rootId)?.pluginData,sc)??dc.handoff;return pc.set(e,{entries:t,workflow:r}),r}function hc(e,t){let n=function(e,t){return t.status&&oc(e,t)?.id===t.id?t.status:null}(e,t);return n===null?null:function(e,t){return e.states.find(e=>e.id===t)??dc.handoff.states.find(e=>e.id===t)}(mc(e),n)??null}var gc={POLYGON:`REGULAR_POLYGON`,GROUP:`FRAME`,COMPONENT:`SYMBOL`,COMPONENT_SET:`FRAME`,SPEC:`FRAME`,CANVAS:`RECTANGLE`};function _c(e){return gc[e]??e}function vc(e){let[t,n,r,i,a,o]=ei(e);return{m00:t,m01:n,m02:r,m10:i,m11:a,m12:o}}function j(e){let t=Math.fround(e);for(let e=1;e<10;e++){let n=Number(t.toPrecision(e));if(Math.fround(n)===t)return n}return e}function yc(e){return e===`commandsBlob`||e===`vectorNetworkBlob`||e===`dataBlob`}function bc(e){let t=0x811c9dc5;for(let n of e)t=Math.imul(t^n,16777619);return t>>>0}function xc(e,t){if(e.length!==t.length)return!1;for(let n=0;n<e.length;n++)if(e[n]!==t[n])return!1;return!0}var Sc=class{blobs;byKey=new Map;constructor(e=[]){this.blobs=e}add(e){let t=bc(e),n=this.byKey.get(t),r=n?.find(t=>xc(this.blobs[t],e));if(r!==void 0)return r;let i=this.blobs.push(e)-1;return n?n.push(i):this.byKey.set(t,[i]),i}};function Cc(e,t){return Tc(e,t)}function wc(e,t){return Ec(e,t)}function Tc(e,t){return e instanceof Uint8Array?e:Array.isArray(e)?e.map(e=>Tc(e,t)):!e||typeof e!=`object`?e:Object.fromEntries(Object.entries(e).map(([e,n])=>[e,yc(e)&&typeof n==`number`?t(n):Tc(n,t)]))}function Ec(e,t){if(e instanceof Uint8Array||!e||typeof e!=`object`)return e;if(Array.isArray(e)){let n;return e.forEach((r,i)=>{let a=Ec(r,t);Object.is(a,r)||(n??=e.slice(),n[i]=a)}),n??e}let n;for(let[r,i]of Object.entries(e)){let a=yc(r)&&typeof i==`number`?t(i):Ec(i,t);Object.is(a,i)||(n??={...e},n[r]=a)}return n??e}function el(e){if(!e||typeof e!=`object`)return!1;let t=e;return Number.isFinite(t.sessionID)&&Number.isFinite(t.localID)}function tl(e,t){return e?`fig-guide:${e.sessionID}:${e.localID}`:`guide:${t}`}function nl(e){if(!Array.isArray(e))return[];let t=[];for(let[n,r]of e.entries()){if(!r||typeof r!=`object`)continue;let e=r;if(typeof e.offset!=`number`||!Number.isFinite(e.offset))continue;let i=el(e.guid)?e.guid:void 0;e.axis===`X`?t.push({id:tl(i,n),axis:`x`,position:e.offset,...i?{figGuid:i}:{}}):e.axis===`Y`&&t.push({id:tl(i,n),axis:`y`,position:e.offset,...i?{figGuid:i}:{}})}return t}function rl(e){return e.map(e=>({axis:e.axis===`x`?`X`:`Y`,offset:e.position,...e.figGuid?{guid:e.figGuid}:{}}))}function il(e,t){let n=e.baselines??[];if(e.logicalIndexToCharacterOffsetMap?.length!==t.length+1||n.length!==1)return!1;let r=n[0].position.y;return(e.glyphs??[]).every(e=>(e.rotation??0)===0&&e.position.y===r)}function al(e){if(!e.emojiCodePoints?.length)return{};let t={emojiCodePoints:[...e.emojiCodePoints]};return e.emojiImageSet===`NOTO`&&(t.emojiImageSet=`NOTO`),t}function ol(e,t,n){if(!e||il(e,n))return[];let r=[],i=e.truncationStartIndex??-1,a=e.glyphs??[];for(let e of i>=0?a.slice(0,i):a){let n=e.commandsBlob===void 0?void 0:t[e.commandsBlob];if(!n)return[];let i=e.advance*e.fontSize;r.push({commandsBlob:n,x:e.position.x,y:e.position.y,fontSize:e.fontSize,firstCharacter:e.firstCharacter,rotation:e.rotation,advance:Number.isFinite(i)?i:void 0,...al(e)})}return r}var sl=new Set((vo.definitions.find(e=>e.name===`OpenTypeFeature`)?.fields??[]).map(e=>e.name)),cl=[[`fontVariantCommonLigatures`,`LIGA`],[`fontVariantContextualLigatures`,`CALT`],[`fontVariantDiscretionaryLigatures`,`DLIG`],[`fontVariantHistoricalLigatures`,`HLIG`],[`fontVariantOrdinal`,`ORDN`],[`fontVariantSlashedZero`,`ZERO`]],ll=[[`fontVariantNumericFigure`,{LINING:`LNUM`,OLDSTYLE:`ONUM`}],[`fontVariantNumericSpacing`,{PROPORTIONAL:`PNUM`,TABULAR:`TNUM`}],[`fontVariantNumericFraction`,{DIAGONAL:`FRAC`,STACKED:`AFRC`}],[`fontVariantCaps`,{SMALL:`SMCP`,PETITE:`PCAP`,ALL_SMALL:[`SMCP`,`C2SC`],ALL_PETITE:[`PCAP`,`C2PC`],UNICASE:`UNIC`,TITLING:`TITL`}]],ul=Object.fromEntries(cl.map(([e,t])=>[t,e])),dl={LNUM:{field:`fontVariantNumericFigure`,value:`LINING`},ONUM:{field:`fontVariantNumericFigure`,value:`OLDSTYLE`},PNUM:{field:`fontVariantNumericSpacing`,value:`PROPORTIONAL`},TNUM:{field:`fontVariantNumericSpacing`,value:`TABULAR`},FRAC:{field:`fontVariantNumericFraction`,value:`DIAGONAL`},AFRC:{field:`fontVariantNumericFraction`,value:`STACKED`},SMCP:{field:`fontVariantCaps`,value:`SMALL`},PCAP:{field:`fontVariantCaps`,value:`PETITE`},C2SC:{field:`fontVariantCaps`,value:`ALL_SMALL`},C2PC:{field:`fontVariantCaps`,value:`ALL_PETITE`},UNIC:{field:`fontVariantCaps`,value:`UNICASE`},TITL:{field:`fontVariantCaps`,value:`TITLING`}};function fl(e,t,n){let r=t.toUpperCase();e.some(e=>e.tag===r)||e.push({tag:r,enabled:n})}function pl(e){let t=[];for(let[n,r]of cl){let i=e[n];i!==void 0&&fl(t,r,i)}for(let[n,r]of ll){let i=r[String(e[n])];if(Array.isArray(i))for(let e of i)fl(t,e,!0);else i&&fl(t,i,!0)}for(let n of e.toggledOnOTFeatures??[])fl(t,n,!0);for(let n of e.toggledOffOTFeatures??[])fl(t,n,!1);return t}function ml(e,t,n,r,i,a){let o=ul[t];if(o){e[o]=n;return}let s=dl[t];s?n?(e[s.field]=s.value,a.delete(s.field)):e[s.field]===void 0&&a.set(s.field,`NORMAL`):sl.has(t)&&(n?r.push(t):i.push(t))}function hl(e,t){let n=[],r=[],i=new Map;for(let a of t)ml(e,a.tag.toUpperCase(),a.enabled,n,r,i);for(let t of i.keys())e[t]=`NORMAL`;n.length>0&&(e.toggledOnOTFeatures=n),r.length>0&&(e.toggledOffOTFeatures=r)}function gl(e){return String.fromCharCode(e>>24&255,e>>16&255,e>>8&255,e&255)}function _l(e){let t=[];for(let n of e.fontVariations??[]){if(typeof n.value!=`number`)continue;let e=typeof n.axisTag==`number`?gl(n.axisTag):n.axisName||``;e&&t.push({axis:e,value:n.value})}return t}var vl=new Set([`width`,`height`]),yl=new Set([`x`,`y`,`rotation`,`flipX`,`flipY`]),M=[`textData`,`derivedTextData`,`textUserLayoutVersion`,`textExplicitLayoutVersion`],N=[`strokeGeometry`,`vectorData`],bl={fillStyleId:[`styleIdForFill`],strokeStyleId:[`styleIdForStrokeFill`],textStyleId:[`styleIdForText`],effectStyleId:[`styleIdForEffect`],gridStyleId:[`styleIdForGrid`],fills:[`fillPaints`,`backgroundPaints`,`backgroundColor`],strokes:[`strokePaints`],effects:[`effects`],blendMode:[`blendMode`],layoutGrids:[`layoutGrids`],guides:[`guides`],exportSettings:[`exportSettings`],status:[`sectionStatusInfo`],cornerRadius:[`cornerRadius`],independentCorners:[`rectangleCornerRadiiIndependent`],topLeftRadius:[`rectangleTopLeftCornerRadius`,`rectangleCornerRadiiIndependent`],topRightRadius:[`rectangleTopRightCornerRadius`,`rectangleCornerRadiiIndependent`],bottomLeftRadius:[`rectangleBottomLeftCornerRadius`,`rectangleCornerRadiiIndependent`],bottomRightRadius:[`rectangleBottomRightCornerRadius`,`rectangleCornerRadiiIndependent`],cornerSmoothing:[`cornerSmoothing`],borderTopWeight:[`borderTopWeight`,...N],borderRightWeight:[`borderRightWeight`,...N],borderBottomWeight:[`borderBottomWeight`,...N],borderLeftWeight:[`borderLeftWeight`,...N],independentStrokeWeights:[`borderStrokeWeightsIndependent`,`borderTopWeight`,`borderRightWeight`,`borderBottomWeight`,`borderLeftWeight`,...N],strokeWeight:[`strokeWeight`,...N],strokeAlign:[`strokeAlign`,...N],strokeJoin:[`strokeJoin`,...N],strokeMiterLimit:[`miterLimit`,...N],strokeCap:[...N],dashPattern:[...N],text:[...M],styleRuns:[...M],fontSize:[`fontSize`,...M],fontFamily:[`fontName`,`fontVersion`,...M],fontWeight:[`semanticWeight`,...M],italic:[`semanticItalic`,...M],fontStyle:[`fontName`,`fontVersion`,...M],textAlignHorizontal:[`textAlignHorizontal`,...M],textAlignVertical:[`textAlignVertical`,...M],lineHeight:[`lineHeight`,...M],letterSpacing:[`letterSpacing`,`textTracking`,...M],textAutoResize:[`textAutoResize`,...M],textDecorationStyle:[`textDecorationStyle`,...M],textDecorationThickness:[`textDecorationThickness`,...M],textDecorationFills:[`textDecorationFillPaints`,...M],textUnderlineOffset:[`textUnderlineOffset`,...M],leadingTrim:[`leadingTrim`,...M],maxLines:[`maxLines`,...M],textParagraphs:[...M],listSpacing:[`listSpacing`,...M],paragraphSpacing:[`paragraphSpacing`,...M],paragraphIndent:[`paragraphIndent`,...M],hangingList:[`hangingList`,...M],fontVariations:[`fontVariations`,...M],opticalSizeFromFontSize:[`detachOpticalSizeFromFontSize`,...M],fontFeatures:[`fontVariantCommonLigatures`,`fontVariantContextualLigatures`,`toggledOnOTFeatures`,`toggledOffOTFeatures`,...M],minWidth:[`minSize`],minHeight:[`minSize`],maxWidth:[`maxSize`],maxHeight:[`maxSize`],vectorNetwork:[`vectorData`,`fillGeometry`,`strokeGeometry`],fillGeometry:[`fillGeometry`,`vectorData`],strokeGeometry:[`strokeGeometry`,`vectorData`],isMask:[`mask`],maskType:[`maskType`],maskIsOutline:[`maskIsOutline`],componentPropertyDefinitions:[`componentPropDefs`,`stateGroupPropertyValueOrders`],componentPropertyReferences:[`componentPropRefs`],componentPropertyAssignments:[`componentPropAssignments`],componentPropertyValues:[`variantPropSpecs`],variantPropSpecs:[`variantPropSpecs`]},xl=new Set;function Sl(e=[]){return e.length===0?xl:new Set(e.flatMap(e=>bl[e]??[]))}function P(e){let t=Sl(e.source.editedFields??[]);return t.size===0?e.source.fig.rawNodeFields:Object.fromEntries(Object.entries(e.source.fig.rawNodeFields).filter(([e])=>!t.has(e)))}function Cl(e){let t=e.source.editedFields??[];return{...e.source.fig,rawNodeFields:P(e),rawSize:t.some(e=>vl.has(e))?null:e.source.fig.rawSize,rawTransform:t.some(e=>yl.has(e))?null:e.source.fig.rawTransform}}function wl(e,t){if(!Sl(e.source.editedFields??[]).has(t))return e.source.fig.rawNodeFields[t]}function Tl(e){if(typeof e!=`object`||!e)return e;if(Array.isArray(e))return e.map(e=>Tl(e));if(!function(e){return Object.getPrototypeOf(e)===Object.prototype}(e))return structuredClone(e);let t={};for(let n of Object.keys(e))t[n]=Tl(e[n]);return t}function F(e){return Tl(e)}var El=64;function I(e){let t=e?.value?.expressionValue;return t?.expressionFunction===`KEYFRAME`?t.expressionArguments?.[0]:e}function L(e,t=0){if(t>El)throw Error(`Variable expression exceeds maximum depth`);let n=e?.value;if(e?.dataType===`EXPRESSION`&&!n?.expressionValue)throw Error(`Missing variable expression value`);if(!n)return;if(n.alias)return{multiplier:1,reference:n.alias};if(typeof n.floatValue==`number`&&Number.isFinite(n.floatValue))return{multiplier:n.floatValue};let r=n.expressionValue;return r&&eu(e,r,t)}function eu(e,t,n){switch(t.expressionFunction){case`KEYFRAME`:return L(I(e),n+1);case`STRINGIFY`:case`IS_TRUTHY`:return tu(t);case`MULTIPLY`:if(t.expressionArguments?.length)return nu(t.expressionArguments,n)}throw Error(`Unsupported variable expression ${t.expressionFunction}`)}function tu(e){let t=e.expressionArguments??[],n=t.length===1?t[0].value?.alias:void 0,r=e.expressionFunction;if(!n)throw Error(`Variable expression ${r} must wrap one alias`);return{multiplier:1,reference:n}}function nu(e,t){let n={multiplier:1};for(let r of e){let e=L(r,t+1);if(!e||n.reference&&e.reference)throw Error(`Variable expression is not a constant multiplied by one alias`);n.multiplier*=e.multiplier,e.reference&&(n.reference=e.reference)}if(!Number.isFinite(n.multiplier))throw Error(`Variable expression has a non-finite multiplier`);return n}function ru(e,t,n=0){if(n>El)throw Error(`Variable expression exceeds maximum depth`);e?.value?.alias&&t(e.value.alias,e);for(let r of e?.value?.expressionValue?.expressionArguments??[])ru(r,t,n+1)}function iu(e,t){return{dataType:`EXPRESSION`,resolvedDataType:`FLOAT`,value:{expressionValue:{expressionFunction:`MULTIPLY`,expressionArguments:[{dataType:`FLOAT`,resolvedDataType:`FLOAT`,value:{floatValue:t}},e]}}}}var au={exposure:`exposure`,contrast:`contrast`,saturation:`vibrance`,temperature:`temperature`,tint:`tint`,highlights:`highlights`,shadows:`shadows`},ou=hn(au),su=.3;function cu(e,t){if(!t)return;let n=fr(nr(e,e=>t[e]),Boolean);return ui(n)?void 0:n}function lu(e){return{r:e.r,g:e.g,b:e.b,a:`a`in e?e.a:1}}function uu(e,t){t.imageHash&&(e.image={hash:cr(t.imageHash)}),t.videoHash&&(e.video={hash:cr(t.videoHash)}),t.imageScaleMode&&(e.imageScaleMode=t.imageScaleMode===`CROP`?`STRETCH`:t.imageScaleMode),t.imageTransform&&(e.transform=t.imageTransform),t.imageRotation&&(e.rotation=t.imageRotation);let n=cu(ou,t.filters);n?.contrast&&(n.contrast*=su),n&&(e.paintFilter=n)}function du(e){if(e.customEffectId)return{guid:A(e.customEffectId)};if(e.customEffectAssetRef)return{assetRef:{...e.customEffectAssetRef}}}function fu(e,t){t?.guid?e.customEffectId=k(t.guid):t?.assetRef&&(e.customEffectAssetRef={...t.assetRef})}function pu(e){let t=du(e);return{...t&&{customEffectId:t},...e.componentPropAssignments&&{componentPropAssignments:structuredClone(e.componentPropAssignments)}}}function mu(e){let t={type:e.type,opacity:e.opacity,visible:e.visible,blendMode:e.blendMode??`NORMAL`};return wn(e)||(t.color=lu(e.color)),e.gradientStops&&(t.stops=e.gradientStops.map(e=>({color:lu(e.color),position:e.position}))),e.gradientTransform&&(t.transform=e.gradientTransform),uu(t,e),e.sourceNodeId&&(t.sourceNodeId=A(e.sourceNodeId)),e.scale&&(t.scale=e.scale),e.spacing&&(t.spacing=e.spacing),e.patternSpacing&&(t.patternSpacing=e.patternSpacing),e.patternTileType&&(t.patternTileType=e.patternTileType),e.verticalAlignment&&(t.verticalAlignment=e.verticalAlignment),e.horizontalAlignment&&(t.horizontalAlignment=e.horizontalAlignment),e.noiseType&&(t.noiseType=e.noiseType),e.density!==void 0&&(t.density=e.density),e.noiseSize&&(t.noiseSize=e.noiseSize),Object.assign(t,pu(e)),t}function hu(e){let t=e?.hash;if(t!==void 0)return typeof t==`string`?t:En(t instanceof Uint8Array?t:Uint8Array.from(Object.values(t)))}function gu(e){if(e)return{m00:e.m00,m01:e.m01,m02:e.m02,m10:e.m10,m11:e.m11,m12:e.m12}}function _u(e){let{color:t,opacity:n}=function(e){let t=function(e){I(e.colorVar)?.value?.alias}(e);return t?{color:{...t,a:e.color?.a??1},opacity:e.opacity??t.a}:{color:_i(e.color),opacity:e.opacity??1}}(e);return{type:e.type,color:t,opacity:n,visible:e.visible??!0,blendMode:e.blendMode??`NORMAL`}}function vu(e,t){t.type.startsWith(`GRADIENT`)&&t.stops&&(e.gradientStops=t.stops.map(e=>({color:_i(e.color),position:e.position})),t.transform&&(e.gradientTransform=gu(t.transform)))}function yu(e,t){if(t.type!==`IMAGE`&&t.type!==`VIDEO`)return;let n=hu(t.image);n&&(e.imageHash=n);let r=t.type===`VIDEO`?hu(t.video):void 0;r&&(e.videoHash=r),e.imageScaleMode=t.imageScaleMode===`STRETCH`?`CROP`:t.imageScaleMode??`FILL`,t.transform&&e.imageScaleMode===`CROP`&&(e.imageTransform=gu(t.transform)),t.rotation&&(e.imageRotation=t.rotation);let i=cu(au,t.paintFilter);i?.contrast&&(i.contrast/=su),i&&(e.filters=i)}function bu(e,t){t.sourceNodeId&&(e.sourceNodeId=k(t.sourceNodeId)),t.scale&&(e.scale=t.scale),t.spacing&&(e.spacing=t.spacing),t.patternSpacing&&(e.patternSpacing=t.patternSpacing),t.patternTileType&&(e.patternTileType=t.patternTileType),t.verticalAlignment&&(e.verticalAlignment=t.verticalAlignment),t.horizontalAlignment&&(e.horizontalAlignment=t.horizontalAlignment),t.noiseType&&(e.noiseType=t.noiseType),t.density!==void 0&&(e.density=t.density),t.noiseSize&&(e.noiseSize=t.noiseSize),fu(e,t.customEffectId),t.componentPropAssignments&&(e.componentPropAssignments=t.componentPropAssignments)}function xu(e){let t=_u(e);return vu(t,e),yu(t,e),bu(t,e),t}function R(e){return e?e.map(xu):[]}function Su(e){return e===`INSIDE`||e===`OUTSIDE`?e:`CENTER`}function Cu(e,t,n,r,i,a){if(!e)return[];let o=Su(n);return e.map(e=>({...xu(e),weight:t??1,align:o,cap:r??`NONE`,join:i??`MITER`,dashPattern:a??[]}))}var wu={DROP_SHADOW:`DROP_SHADOW`,INNER_SHADOW:`INNER_SHADOW`,LAYER_BLUR:`LAYER_BLUR`,BACKGROUND_BLUR:`BACKGROUND_BLUR`,FOREGROUND_BLUR:`FOREGROUND_BLUR`,GLASS:`GLASS`,NOISE:`NOISE`,GRAIN:`TEXTURE`,CUSTOM:`SHADER`};function Tu(e){return wu[e]??null}function z(e){let t=0;return e.map(e=>Tu(e.type)?t++:null)}function Eu(e){return e?e.flatMap(e=>{var t,n;let r=Tu(e.type);if(!r)return[];let i={type:r,color:_i(e.color),offset:e.offset??{x:0,y:0},radius:e.radius??0,spread:e.spread??0,visible:e.visible??!0,blendMode:e.blendMode??`NORMAL`,showShadowBehindNode:e.showShadowBehindNode??!0};return e.type===`GLASS`&&(i.glass={refraction:e.refractionIntensity??x.refraction,depth:e.refractionRadius??x.depth,lightAngle:e.specularAngle??x.lightAngle,lightIntensity:e.specularIntensity??x.lightIntensity,dispersion:e.chromaticAberration??x.dispersion}),e.type===`NOISE`&&(i.noise=ed(e)),e.type===`GRAIN`&&(i.texture=(t={noiseSize:rd(e.noiseSize,wt.noiseSize),clipToShape:e.clipToShape??wt.clipToShape},e.seed!==void 0&&Number.isFinite(e.seed)&&(t.seed=e.seed),t)),e.type===`CUSTOM`&&(fu(i,e.customEffectId),e.componentPropAssignments&&(i.componentPropAssignments=structuredClone(e.componentPropAssignments))),e.blurOpType===`PROGRESSIVE`&&((n=e.type)===`FOREGROUND_BLUR`||n===`LAYER_BLUR`||n===`BACKGROUND_BLUR`)&&(i.progressive={startRadius:e.startRadius??0,startOffset:{...e.startOffset??{x:.5,y:0}},endOffset:{...e.endOffset??{x:.5,y:1}}}),[i]}):[]}function ed(e){let t={noiseType:e.noiseType??en.noiseType,noiseSize:rd(e.noiseSize,en.noiseSize),density:nd(e.density,en.density,0,1)};return t.noiseType===`DUOTONE`&&(t.secondaryColor=_i(e.secondaryColor??e.color)),t.noiseType===`MULTITONE`&&(t.opacity=nd(e.opacity,1,0,1)),e.seed!==void 0&&Number.isFinite(e.seed)&&(t.seed=e.seed),t}var td=100;function nd(e,t,n,r){return e!==void 0&&Number.isFinite(e)?li(e,n,r):t}function rd(e,t){return{x:nd(e?.x,t.x,0,td),y:nd(e?.y,t.y,0,td)}}var id={color:`colorVar`,radius:`radiusVar`,spread:`spreadVar`,offsetX:`xVar`,offsetY:`yVar`};function ad(e,t){let n=function(e){try{return L(e)}catch{}}(e[id[t]]);return n?.reference?{reference:n.reference,multiplier:n.multiplier}:void 0}function od(e){return ir.flatMap(t=>sd(e[id[t]]))}function sd(e){let t=[];try{ru(e,e=>t.push(e))}catch{return[]}return t}function cd(e){let t=z(e);return e.flatMap((e,n)=>{let r=t[n],i=Tu(e.type);return r===null||!i?[]:bn(i).flatMap(t=>{let n=ad(e,t),i=n?.reference.guid;return!n||!i?[]:[{field:xn(r,t),guid:i,multiplier:n.multiplier}]})})}var ld=1e-6;function ud(e){return Math.abs(e-1)<=ld}function dd(e=[]){return Object.fromEntries(cd(e).filter(({multiplier:e})=>!ud(e)).map(({field:e,multiplier:t})=>[e,t]))}function fd(e={},t=1){return fr(nr(fr(e,(e,t)=>!!dr(t)),e=>(e??1)/t),e=>!ud(e))}function pd(e,t,n,r,i,a){let o=ar(e,Object.values(id));for(let e of ir){let s=xn(t,e),c=n[s];if(!c)continue;let l={dataType:`ALIAS`,resolvedDataType:gn(e),value:{alias:a(c)}},u=gn(e)===`FLOAT`?(r[s]??1)*i:1;o[id[e]]=ud(u)?l:iu(l,u)}return o}var md={};function hd(e){return e.variableModeBySetMap?.entries??[]}function gd(e){let t=e.variableSetID?.guid;return t?k(t):void 0}function _d(e){let t=new Map;for(let n of hd(e)){let e=gd(n);e&&t.set(e,n.variableModeID?k(n.variableModeID):void 0)}return t}function vd(e,t){return!(`variableModeBySetMap`in t)||!(`variableModeBySetMap`in e)?md:yd(e,t,`keep`)}function yd(e,t,n){let r=[],i=new Map;for(let a of[...hd(e),...hd(t)]){let e=gd(a);e?a.variableModeID||n===`keep`?i.set(e,a):i.delete(e):r.push(a)}let a=[...i.values(),...r];return{variableModeBySetMap:{entries:structuredClone(a)}}}var bd={cornerRadius:`CORNER_RADIUS`,topLeftRadius:`RECTANGLE_TOP_LEFT_CORNER_RADIUS`,topRightRadius:`RECTANGLE_TOP_RIGHT_CORNER_RADIUS`,bottomLeftRadius:`RECTANGLE_BOTTOM_LEFT_CORNER_RADIUS`,bottomRightRadius:`RECTANGLE_BOTTOM_RIGHT_CORNER_RADIUS`,strokeWeight:`STROKE_WEIGHT`,borderTopWeight:`BORDER_TOP_WEIGHT`,borderBottomWeight:`BORDER_BOTTOM_WEIGHT`,borderLeftWeight:`BORDER_LEFT_WEIGHT`,borderRightWeight:`BORDER_RIGHT_WEIGHT`,itemSpacing:`STACK_SPACING`,paddingLeft:`STACK_PADDING_LEFT`,paddingTop:`STACK_PADDING_TOP`,paddingRight:`STACK_PADDING_RIGHT`,paddingBottom:`STACK_PADDING_BOTTOM`,counterAxisSpacing:`STACK_COUNTER_SPACING`,gridRowGap:`GRID_ROW_GAP`,gridColumnGap:`GRID_COLUMN_GAP`,text:`TEXT_DATA`,visible:`VISIBLE`,opacity:`OPACITY`,width:`WIDTH`,height:`HEIGHT`,minWidth:`MIN_WIDTH`,maxWidth:`MAX_WIDTH`,minHeight:`MIN_HEIGHT`,maxHeight:`MAX_HEIGHT`,x:`X_POSITION`,y:`Y_POSITION`,rotation:`ROTATION`,fontSize:`FONT_SIZE`,letterSpacing:`LETTER_SPACING`,lineHeight:`LINE_HEIGHT`,fontFamily:`FONT_FAMILY`},xd=new Set([`fontStyle`,`fontWeight`]),Sd={fontStyle:`FONT_STYLE`,fontWeight:`FONT_STYLE`,paragraphSpacing:`PARAGRAPH_SPACING`,paragraphIndent:`PARAGRAPH_INDENT`};function Cd(e){if(e.variableField===`FONT_STYLE`)return e.variableData?.resolvedDataType===`FLOAT`?`fontWeight`:`fontStyle`;if(e.variableField===`PARAGRAPH_SPACING`)return`paragraphSpacing`;if(e.variableField===`PARAGRAPH_INDENT`)return`paragraphIndent`}function wd(e,t){let n=e.variableField&&Ed[e.variableField];if(n)return[n];if(!t)return[];if(e.variableField===`FONT_STYLE`)return[`fontStyle`,`fontWeight`];let r=Cd(e);return r?[r]:[]}function Td(e){let t=Cd(e),n=t?L(e.variableData)?.reference?.guid:void 0;return t&&n?{field:t,variableId:k(n)}:void 0}var Ed=Object.fromEntries(Object.entries(bd).map(([e,t])=>[t,e])),ef=.01;function tf(e){return e===`ALIAS`||e===`EXPRESSION`}var nf={};function rf(e){return typeof e==`object`&&e?e:nf}var af=new WeakMap;function B(e){let t=rf(e.variableConsumptionMap),n=rf(e.parameterConsumptionMap),r=af.get(t),i=r?.get(n);if(i)return i;let a=of(e);return r||af.set(t,r=new WeakMap),r.set(n,a),a}function of(e){let t=e.parameterConsumptionMap,n=new Map,r=[];for(let i of[...e.variableConsumptionMap?.entries??[],...t?.entries??[]])i.variableField?n.set(i.variableField,i):r.push(i);return[...r,...n.values()]}function sf(e,t){let n=B(t);if(n.length===0)return;let r=[],i=new Map;for(let t of[...B(e),...n]){let e=t.variableField?i.get(t.variableField):void 0;e===void 0?(t.variableField&&i.set(t.variableField,r.length),r.push(t)):r[e]=t}return r}function cf(e,t){let n=sf(e,t);return n?{parameterConsumptionMap:{entries:n.map(e=>F(e))}}:{}}function lf(e,t){let n=sf(e,t);return n?{parameterConsumptionMap:{entries:n}}:{}}function uf(e,t){return{...lf(e,t),...function(e,t){return`variableModeBySetMap`in t?yd(e,t,`clear`):md}(e,t)}}var df=[`COLOR`,`FLOAT`,`STRING`,`BOOLEAN`];function ff(e){return df.some(t=>t===e)}function pf(e,t){let n=!1;return ru(e.variableData,e=>{n||=e.guid!==void 0&&k(e.guid)===t}),n}function mf(e,t){let n=[],r=(e,r)=>{e.guid!==void 0&&k(e.guid)===t&&n.push(r.resolvedDataType)};for(let t of e)for(let e of B(t))ru(e.variableData,r);return n.find(ff)}function hf(e){if(Sn(e))return`FLOAT`;if(e===`fontFamily`)return`STRING`}function gf(e,t,n,r){let i=r.variables.get(n);if(i)return i;let a=mf([P(e)],n)??hf(t);return a&&{id:n,type:a}}function _f(e,t,n,r,i=1,a=!1){let o=bd[e];if(!o)return;let s=t.boundVariables[e];if(!s)return{variableField:o};let c=gf(t,e,s,n);return c&&Tf(o,c,n,r,i,a)}var vf={fontFamily:`FONT_FAMILY`,fontStyle:`FONT_STYLE`,fontSize:`FONT_SIZE`,letterSpacing:`LETTER_SPACING`,lineHeight:`LINE_HEIGHT`,paragraphSpacing:`PARAGRAPH_SPACING`,paragraphIndent:`PARAGRAPH_INDENT`},yf=hn(vf),bf={fontFamily:`STRING`,fontStyle:`STRING`,fontSize:`FLOAT`,letterSpacing:`FLOAT`,lineHeight:`FLOAT`,paragraphSpacing:`FLOAT`,paragraphIndent:`FLOAT`};function xf(e){return Object.hasOwn(vf,e)}function Sf(e,t,n,r){return Object.entries(t).flatMap(([t,i])=>{if(!i||!xf(t))return[];let a=n.variables.get(i)??{id:i,type:mf(function(e){let t=e.source.fig.rawNodeFields.textData,n=tt(t)?t.styleOverrideTable:void 0;return Array.isArray(n)?n.filter(tt):[]}(e),i)??bf[t]};return[Tf(vf[t],a,n,r)]})}function Cf(e){let t={};for(let n of B(e)){let e=n.variableField&&yf[n.variableField],r=e?L(n.variableData)?.reference?.guid:void 0;e&&r&&(t[e]=k(r))}return t}function wf(e,t,n){let r=e.variables.get(t);return r?.key?{assetRef:{key:r.key,...r.version?{version:r.version}:{}}}:{guid:n?.get(t)??A(t)}}function Tf(e,t,n,r,i=1,a=!1){if(!Number.isFinite(i))throw Error(`Non-finite variable binding multiplier`);let o={dataType:`ALIAS`,resolvedDataType:t.type,value:{alias:wf(n,t.id,r)}},s;return e===`VISIBLE`?s=`IS_TRUTHY`:e===`TEXT_DATA`&&t.type!==`STRING`&&(s=`STRINGIFY`),s?{variableField:e,variableData:{dataType:`EXPRESSION`,resolvedDataType:s===`IS_TRUTHY`?`BOOLEAN`:`STRING`,value:{expressionValue:{expressionFunction:s,expressionArguments:[o]}}}}:t.type!==`FLOAT`||!a&&i===1?{variableField:e,variableData:o}:{variableField:e,variableData:iu(o,i)}}function Ef(e,t){return e===`opacity`?ef:e===`rotation`?1:t}function ep(e,t,n){let r=e.sharedStyleType===`TEXT`,i=new Set(Object.keys(e.boundVariables));for(let t of B(P(e)))if(tf(t.variableData?.dataType))for(let e of wd(t,r))i.add(e);let a=[...i].flatMap(i=>{let a=r?Sd[i]:void 0;if(a){let r=`fontWeight`in e.boundVariables?`fontWeight`:`fontStyle`,o=xd.has(i)?r:i,s=e.boundVariables[o];if(!s)return[{variableField:a}];let c=gf(e,o,s,t);return c?[Tf(a,c,t,n)]:[]}let o=_f(i,e,t,n,(e.variableBindingScales[i]??1)/(i===`opacity`?ef:1),e.type===`INSTANCE`&&e.componentScale!==1);return o?[o]:[]});return si(a,e=>e.variableField)}function tp(e){let t=e.variableField?Ed[e.variableField]:void 0;if(!t)return;let n=I(e.variableData),r=L(n);if(n?.value?.expressionValue&&!r?.reference)throw Error(`Variable expression must contain one alias`);let i=r?.reference?.guid;return i?{field:t,variableId:k(i),multiplier:r.multiplier}:void 0}function np(e){let t={};for(let n of B(e)){let e=tp(n);e&&Sn(e.field)&&(t[e.field]=e.multiplier*(e.field===`opacity`?ef:1))}return{...t,...dd(e.effects)}}function rp(e=1){return e===1?{}:Object.fromEntries(Object.entries(ip(bd,e)).filter(([,e])=>e!==1))}function ip(e,t,n={}){let r={};for(let i of Object.keys(e))Sn(i)&&(r[i]=n[i]??Ef(i,t));return r}function ap(e,t){return e===`opacity`?{opacity:Math.max(0,Math.min(1,t*ef))}:Sn(e)?{[e]:Sr(e,t)}:void 0}var op={translationX:`MOTION_TRANSLATION_X`,translationY:`MOTION_TRANSLATION_Y`,translation:`MOTION_TRANSLATION_XY`,rotation:`MOTION_ROTATION`,scaleX:`MOTION_SCALE_X`,scaleY:`MOTION_SCALE_Y`,scale:`MOTION_SCALE_XY`,translationZ:`TRANSFORM_3D_TRANSLATION_Z`,rotationX:`TRANSFORM_3D_ROTATION_X`,rotationY:`TRANSFORM_3D_ROTATION_Y`,rotationZ:`TRANSFORM_3D_ROTATION_Z`,perspective:`SCENE_3D_PERSPECTIVE`,trimStart:`PATH_TRIM_START`,trimEnd:`PATH_TRIM_END`},sp=new Map([...bi.map(e=>[bd[e],e]),...Object.entries(op).map(([e,t])=>[t,`motion/${e}`])]),cp=new Map([...sp].map(([e,t])=>[t,e])),lp={color:`colorVar`,opacity:`opacityVar`},up={offsetX:`xVar`,offsetY:`yVar`,opacity:`effectOpacityVar`},dp=Object.fromEntries(Ti.map(e=>[e,up[e]??`${e}Var`])),fp=new Set([`opacity`]),pp=new Set([`KEYFRAME_TRACK`,`KEYFRAME`,`ANIMATION_PRESET_INSTANCE`]),V=r({sessionID:l(),localID:l()}),mp=p({dataType:v(o()),value:v(p({alias:v(p({guid:v(V)}))}))}),hp=1;function gp(e){let{bezierEasing:t,springEasing:n}=e.easingValue??{};return u(oe,{easing:e.easingType,...t&&{bezier:{x1:t.p1x??0,y1:t.p1y??0,x2:t.p2x??0,y2:t.p2y??0}},...n&&{spring:{stiffness:n.stiffness??0,damping:n.damping??0,mass:n.mass??hp,...n.springType&&{type:n.springType},...n.springPlatform&&{platform:n.springPlatform}}}})}function _p(e){let{bezier:t,spring:n}=e;return!t&&!n?{easingType:e.easing}:{easingType:e.easing,easingValue:{...t&&{bezierEasing:{p1x:t.x1,p1y:t.y1,p2x:t.x2,p2y:t.y2}},...n&&{springEasing:{stiffness:n.stiffness,damping:n.damping,mass:n.mass,...n.type&&{springType:n.type},...n.platform&&{springPlatform:n.platform}}}}}}var vp=p({presets:_(p({animationPresetId:v(p({guid:v(V)}))}))}),yp=p({backingCodeComponentId:p({guid:v(V),assetRef:v(p({key:o(),version:v(o())}))})});function bp(e,t){let n=s(yp,e);if(!n.success||t.type!==`CODE_COMPONENT`)return!1;let{guid:r,assetRef:i}=n.output.backingCodeComponentId;return r&&t.guid?k(r)===k(t.guid):!!i&&i.key===t.key&&(i.version===void 0||i.version===t.version)}var xp=p({characters:o()}),Sp=p({textDataValue:v(xp),textValue:v(o()),floatValue:v(l()),boolValue:v(g()),easingValue:v(p({easingType:v(o())}))}),Cp=_(p({id:V,name:o(),varValue:v(p({value:v(Sp)}))})),wp=_(p({defID:V,varValue:v(p({value:v(Sp)}))}));function Tp(e){if(e){if(e.textDataValue)return e.textDataValue.characters;if(e.textValue!==void 0)return e.textValue;if(e.floatValue!==void 0)return j(e.floatValue);if(e.boolValue!==void 0)return e.boolValue;if(e.easingValue?.easingType)return gp(e.easingValue)}}var Ep=`motion.preset_name.`;function em({instance:e,definition:t}){let n=typeof t.name==`string`?t.name:``,r=n.startsWith(Ep)?n.slice(19):``;if(!wi.includes(r))return null;let i=s(Cp,t.componentPropDefs??[]),o=s(wp,e.componentPropAssignments??[]);if(!i.success||!o.success)return null;let c={},u=new Map;for(let e of i.output){u.set(k(e.id),e.name);let t=Tp(e.varValue?.value);t!==void 0&&(c[e.name]=t)}for(let e of o.output){let t=u.get(k(e.defID)),n=Tp(e.varValue?.value);t&&n!==void 0&&(c[t]=n)}let d=s(a([te(),l()]),e.timelineOffset);return{...e.guid&&{id:k(e.guid)},kind:r,settings:c,offset:d.success?Number(d.output)/1e6:0}}function tm(e,t){return function(e){let t=s(vp,e.animationPresets);return t.success?t.output.presets.flatMap(({animationPresetId:e})=>e?.guid?[k(e.guid)]:[]):[]}(e).flatMap(e=>{let n=t(e);return(n&&em(n))??[]})}var nm=r({r:l(),g:l(),b:l(),a:l()}),rm=r({x:l(),y:l()}),im=p({valueType:v(o()),value:v(p({floatValue:v(l()),colorValue:v(nm),vectorValue:v(rm),boolValue:v(g())}))}),am=p({easingType:v(o()),easingValue:v(p({}))}),om=p({type:h(`KEYFRAME`),timelinePosition:v(a([te(),l()])),keyframeValue:v(im),easingData:v(am)}),sm=p({type:h(`KEYFRAME_TRACK`),guid:V,keyframeOperation:v(c([`SET`,`SCALE`,`OFFSET`]))}),cm=p({value:p({keyframeTrackParameterValue:p({parameters:_(p({value:v(p({manual:v(p({keyframeTrackId:p({guid:v(V)})}))}))}))})})});function lm(e){let t=e?.value?.expressionValue;if(t?.expressionFunction!==`KEYFRAME`)return;let n=s(cm,t.expressionArguments?.[1]);if(!n.success)return;let r=n.output.value.keyframeTrackParameterValue.parameters.find(e=>e.value?.manual)?.value?.manual?.keyframeTrackId.guid;return r&&k(r)}var H=e=>typeof e==`object`&&e?e:{},um=e=>Array.isArray(e)?e.map(H):[];function dm(e){return H(H(H(e).value).expressionValue).expressionFunction===`KEYFRAME`}function fm(e){let t=new Map,n=(e,n)=>{let r=lm(n);r&&t.set(e,r)};for(let t of um(H(e.parameterConsumptionMap).entries)){let e=sp.get(String(t.variableField));e&&n(e,t.variableData)}for(let[t,r]of[[`fills`,e.fillPaints],[`strokes`,e.strokePaints]])um(r).forEach((e,r)=>{for(let i of vi)n(`${t}/${r}/${i}`,e[lp[i]])});let r=e.effects??[],i=z(r);return r.forEach((e,t)=>{let r=i[t];if(r!==null)for(let t of Ti)n(`effects/${r}/${t}`,H(e)[dp[t]])}),t}var pm=({x:e,y:t})=>({x:j(e),y:j(t)}),mm=({r:e,g:t,b:n,a:r})=>({r:j(e),g:j(t),b:j(n),a:j(r)}),hm=({x1:e,y1:t,x2:n,y2:r})=>({x1:j(e),y1:j(t),x2:j(n),y2:j(r)});function gm(e,t){let n=s(im,e),r=n.success?n.output.value:void 0;if(!r)return null;if(r.floatValue!==void 0){let e=j(r.floatValue);return{type:`FLOAT`,value:t?e/100:e}}return r.colorValue?{type:`COLOR`,value:mm(r.colorValue)}:r.vectorValue?{type:`VECTOR`,value:pm(r.vectorValue)}:r.boolValue===void 0?null:{type:`BOOLEAN`,value:r.boolValue}}function _m(e,t){var n;let r=s(om,e);if(!r.success)return null;let{timelinePosition:i,keyframeValue:a,easingData:o}=r.output,c=gm(a,t);return c?{time:Number(i??0)/1e6,value:c,easing:o?.easingType?(n=gp(o),{...n,...n.bezier&&{bezier:hm(n.bezier)},...n.spring&&{spring:{...n.spring,stiffness:j(n.spring.stiffness),damping:j(n.spring.damping),mass:j(n.spring.mass)}}}):pr()}:null}function vm(e,t){let n=s(sm,e.track);if(!n.success)return null;let r=fp.has(t),i=e.keyframes.flatMap(e=>_m(e,r)??[]).toSorted((e,t)=>e.time-t.time);return{operation:n.output.keyframeOperation??`SET`,keyframes:i}}function ym(e,t){let n={};for(let[r,i]of fm(e)){let e=t(i),a=e&&vm(e,r);a&&(n[r]=a)}return n}var bm=p({timelineDuration:v(a([te(),l()])),videoPlayback:v(p({autoplay:v(g()),mediaLoop:v(g()),muted:v(g())}))});function xm(e){let t=s(bm,e);if(!t.success)return null;let{timelineDuration:n,videoPlayback:r}=t.output;return n===void 0&&!r?null:{duration:n===void 0?mr.duration:Number(n)/1e6,autoplay:r?.autoplay??mr.autoplay,loop:r?.mediaLoop??mr.loop,muted:r?.muted??mr.muted}}var Sm=e=>typeof e==`object`&&e?e:{},Cm=e=>Array.isArray(e)?e.filter(e=>typeof e==`object`):[],wm=1e6;function Tm(e,t){return e.type===`FLOAT`?{floatValue:t?e.value*100:e.value}:e.type===`COLOR`?{colorValue:{...e.value}}:e.type===`VECTOR`?{vectorValue:{...e.value}}:{boolValue:e.value}}var Em={FLOAT:`FLOAT`,COLOR:`COLOR`,VECTOR:`VECTOR`,BOOLEAN:`BOOLEAN`},eh={FLOAT:`FLOAT`,COLOR:`COLOR`,VECTOR:`VECTOR`,BOOLEAN:`BOOL`};function th(e,t){let n=Em[e.type];return{value:Tm(e,t),dataType:n,resolvedDataType:n}}var nh=e=>({type:`MANUAL`,value:{manual:{keyframeTrackId:{guid:e}}}});function rh(e,t,n){if(dm(e)){let t=structuredClone(e),r=Sm(Sm(Cm(Sm(Sm(t.value).expressionValue).expressionArguments).at(1)?.value).keyframeTrackParameterValue).parameters;return Array.isArray(r)&&r.push(n),t}return{value:{expressionValue:{expressionFunction:`KEYFRAME`,expressionArguments:[e,{value:{keyframeTrackParameterValue:{parameters:[n]}},dataType:`KEYFRAME_TRACK_PARAMETER_DATA`,resolvedDataType:`KEYFRAME_TRACK_PARAMETER_DATA`}]}},dataType:`EXPRESSION`,resolvedDataType:t}}function ih(e,t,n,r,i){let a=[{guid:t,phase:`CREATED`,type:`KEYFRAME_TRACK`,name:`Keyframe Track`,visible:!0,...n.operation!==`SET`&&{keyframeOperation:n.operation}}];return n.keyframes.forEach((n,o)=>{let s=Math.round(n.time*wm);a.push({guid:ah(e,i),phase:`CREATED`,parentIndex:{guid:t,position:e.fractionalPosition(o)},type:`KEYFRAME`,name:`Keyframe`,visible:!0,...s!==0&&{timelinePosition:BigInt(s)},keyframeValue:{value:Tm(n.value,r),valueType:eh[n.value.type]},easingData:_p(n.easing)})}),a}function ah(e,t){let n={sessionID:1,localID:t.value++};return e.assignedGuidValues?.add(`${n.sessionID}:${n.localID}`),n}function oh(e){if(!dm(e))return e;let t=I(e),n=t?.value;return n?.alias||n?.expressionValue?t:void 0}function sh(e,t){if(!(t in e)||!dm(e[t]))return;let n=oh(e[t]);n?e[t]=n:Reflect.deleteProperty(e,t)}function ch(e){let t=e.parameterConsumptionMap;t?.entries&&(t.entries=t.entries.flatMap(e=>{if(!dm(e.variableData))return[e];let t=oh(e.variableData);return t?[{...e,variableData:t}]:[]}));for(let t of[...Cm(e.fillPaints),...Cm(e.strokePaints)])for(let e of Object.values(lp))sh(t,e);for(let t of Cm(e.effects))for(let[e,n]of Object.entries(dp))n===`${e}Var`&&lh(t,n,e),sh(t,n)}function lh(e,t,n){let r=e[t];if(!dm(r))return;let i=I(r)?.value?.floatValue;typeof i==`number`&&typeof e[n]!=`number`&&(e[n]=i)}function uh(e,t,n,r,i,a){let o=i.keyframes[0].value,s=fp.has(r);if(n.kind===`node`||n.kind===`motion`){let i=cp.get(r);if(!i)return!1;let c=mi(e,n)??o,l=(t.parameterConsumptionMap??{entries:[]}).entries??[],u=l.find(e=>e.variableField===i),d=rh(u?.variableData??th(c,s),Em[c.type],a);return t.parameterConsumptionMap={entries:[...l.filter(e=>e!==u),{variableField:i,variableData:d}]},!0}if(n.kind===`paint`){let r=Cm(n.list===`fills`?t.fillPaints:t.strokePaints).at(n.index);if(!r)return!1;let i=mi(e,n)??o,s=lp[n.field];return r[s]=rh(r[s]??th(i,!1),Em[i.type],a),!0}let c=t.effects??[],l=c.at(z(c).indexOf(n.index));if(!l)return!1;let u=Sm(l),d=dp[n.field],f=mi(e,n)??function(e,t){let n=e[t.replace(/Var$/,``)];return typeof n==`number`?{type:`FLOAT`,value:n}:null}(u,d)??o;return u[d]=rh(u[d]??th(f,!1),Em[f.type],a),!0}function dh(e,t,n,r){ch(n);let i=e.keyframeRecords;if(i)for(let[a,o]of Object.entries(t.keyframeTracks)){let s=yi(a);if(!s||o.keyframes.length===0)continue;let c=ah(e,r);uh(t,n,s,a,o,nh(c))&&on(i,ih(e,c,o,fp.has(a),r))}}function fh(e,t,n,r){let i=n;for(let n of e)n.parentIndex||={guid:t,position:r(i++)}}var ph=1e6,mh={position:{key:`fe27a855e62104e12173fc35fd4e58aed5ad4bb7`,version:`66:64`,session:66,firstSetting:25,settings:[`type`,`direction`,`distance`,`axis`,`startX`,`startY`,`endX`,`endY`,`delay`,`duration`,`easing`]},scale:{key:`be67e7bbc2d001a666b145988652acd8580d9bd2`,version:`66:77`,session:66,firstSetting:43,settings:[`type`,`axis`,`amount`,`wStartWithDivider`,`wEndWithoutDivider`,`hStartWithoutDivider`,`wEndWithDivider`,`hStartWithDivider`,`hEndWithoutDivider`,`delay`,`duration`,`easing`]},rotation:{key:`ecfce4a1d26665fae6459fc3f8c29554efd11ece`,version:`89:101`,session:89,firstSetting:83,settings:[`type`,`direction`,`amount`,`start`,`end`,`delay`,`duration`,`easing`]},size:{key:`86620187f7a92e41138cb214ceea6e7682a6a3ac`,version:`89:106`,session:89,firstSetting:91,settings:[`type`,`amount`,`axis`,`startWidth`,`startHeight`,`endWidth`,`endHeight`,`delay`,`duration`,`easing`]},opacity:{key:`b0355f305a5bb60ea12bef1b89ed851d5b05ed7e`,version:`66:68`,session:66,firstSetting:36,settings:[`type`,`amount`,`startFrame`,`endFrame`,`delay`,`duration`,`easing`]},path:{key:`fc76c283f94c4cbb655fb74f2e85e4677dae6837`,version:`94:141`,session:94,firstSetting:101,settings:[`type`,`direction`,`axis`,`segment`,`pathStartStartFrame`,`pathStartEndWithoutDivider`,`pathEndStartWithoutDivider`,`pathStartEndWithDivider`,`pathEndStartWithDivider`,`pathEndEndFrame`,`delay`,`duration`,`easing`]},text_stagger:{key:`ab8a577ae386c9e0cd0b6fd950036b92cfeb9e16`,version:`66:81`,session:66,firstSetting:55,settings:`animationDirection.textDelayGrouping.presetStaggerOverlap.textDelayOrder.clipContent.elementTransformOriginMode.elementTransformOriginX.elementTransformOriginY.delay.duration.easing.positionEnabled.positionVisible.direction.distance.rotationEnabled.rotationVisible.rotationDirection.rotationAmount.scaleEnabled.scaleVisible.scaleAmount.opacityEnabled.opacityVisible.opacityAmount.blurEnabled.blurVisible.blurAmount`.split(`.`)}};function hh(e){let{session:t,firstSetting:n,settings:r}=mh[e];return new Map(r.map((e,r)=>[e,{sessionID:t,localID:n+r}]))}var gh=`motion.preset_name.`,_h={number:`NUMBER`,boolean:`BOOL`,easing:`EASING`};function vh(e){let t=(e,t)=>({value:e,dataType:t,resolvedDataType:t});return typeof e==`number`?t({floatValue:e},`FLOAT`):typeof e==`boolean`?t({boolValue:e},`BOOLEAN`):typeof e==`string`?t({textDataValue:{characters:e}},`TEXT_DATA`):t({easingValue:_p(e)},`EASING`)}function yh(e,t,n){let r=mh[t];return{guid:ah(e,n),phase:`CREATED`,type:`CODE_COMPONENT`,name:`${gh}${t}`,visible:!0,key:r.key,version:r.version,codeObjectType:`ANIMATION_PRESET`,componentPropDefs:[...hh(t)].flatMap(([n,r],i)=>{let a=Si(t),o=Object.hasOwn(a,n)?a[n]:void 0;return o?[{id:r,name:n,type:typeof o.type==`string`?_h[o.type]:`TEXT`,sortPosition:e.fractionalPosition(i),varValue:vh(o.default)}]:[]})}}var bh=e=>({type:`FLOAT`,value:e});function xh(e,t){return{...e,keyframes:e.keyframes.map(e=>({...e,value:bh(e.value.type===`VECTOR`?t(e.value.value):0)}))}}var Sh=Math.PI/180;function Ch(e){if(e.kind===`text_stagger`)return wh(e);let t=[];for(let[n,r]of Object.entries(pi(e)))if(n===`motion/translation`||n===`motion/scale`)t.push({address:`${n}X`,track:xh(r,e=>e.x)},{address:`${n}Y`,track:xh(r,e=>e.y)});else if(n===`motion/rotation`){let e=r.keyframes.map(e=>({...e,value:bh(e.value.type===`FLOAT`?-e.value.value*Sh:0)}));t.push({address:n,track:{...r,keyframes:e}})}else t.push({address:n,track:r});return t}function wh(e){let t=e.offset+function(e){let t=Ci(e,`duration`);return typeof t==`number`?t:0}(e),n=Ei(e,0,1,e.offset),r=Ei(e,0,1,t),i=xi(e),a=(a,o)=>({operation:a,keyframes:[{time:e.offset,value:bh(o(n)),easing:i},{time:t,value:bh(o(r)),easing:i}]}),o=t=>Ci(e,`${t}Enabled`)===!0,s=[];return o(`position`)&&s.push({address:`motion/translationX`,track:a(`OFFSET`,e=>e.x)},{address:`motion/translationY`,track:a(`OFFSET`,e=>e.y)}),o(`rotation`)&&s.push({address:`motion/rotation`,track:a(`OFFSET`,e=>e.rotation*Sh)}),o(`scale`)&&s.push({address:`motion/scaleX`,track:a(`SCALE`,e=>e.scale)},{address:`motion/scaleY`,track:a(`SCALE`,e=>e.scale)}),o(`opacity`)&&s.push({address:`opacity`,track:a(`SCALE`,e=>e.opacity)}),o(`blur`)&&s.push({address:null,track:a(`OFFSET`,e=>e.blur)}),s}function Th(e,t){let n=Si(e.kind),r=[];for(let[i,a]of Object.entries(e.settings)){let e=t.get(i),o=Object.hasOwn(n,i)?n[i]:void 0;e&&o&&i!==`delay`&&!we(a,o.default)&&r.push({defID:e,varValue:vh(a)})}let i=t.get(`delay`);return i&&e.offset!==0&&r.push({defID:i,varValue:vh(e.offset)}),r}var Eh={grouping:[`textDelayGrouping`,`CHARACTER`],order:[`textDelayOrder`,`LEFT_RIGHT`],transformOriginMode:[`elementTransformOriginMode`,`MATCH`]};function eg(e){let t=(t,n)=>{let r=e.settings[t];return typeof r==`string`?r:n};return{enabled:!0,...Object.fromEntries(Object.entries(Eh).map(([e,[n,r]])=>[e,t(n,r)])),delayMs:0,clipContent:e.settings.clipContent===!0,transformOrigin:{x:0,y:0}}}function tg(e,t,n,r){let i=e.keyframeRecords;if(!i)return;let a=n;if(t.motionPresets.length===0){delete a.animationPresets;return}let o=[];t.motionPresets.forEach((a,s)=>{let c=function(e,t,n,r){return t.some(e=>e.type===`CODE_COMPONENT`&&e.name===`${gh}${n}`)||t.push(yh(e,n,r)),hh(n)}(e,i,a.kind,r),l=mh[a.kind],u=ah(e,r);i.push({guid:u,phase:`CREATED`,type:`ANIMATION_PRESET_INSTANCE`,name:`${gh}${a.kind}`,visible:!0,opacity:1,componentPropAssignments:Th(a,c),backingCodeComponentId:{assetRef:{key:l.key,version:l.version}},timelineOffset:BigInt(Math.round(a.offset*ph)),...a.kind===`text_stagger`&&{textElementDelayBehaviour:eg(a)}}),Ch(a).forEach(({address:o,track:s},c)=>{let l={...s,keyframes:s.keyframes.map(e=>({...e,time:e.time-a.offset}))},d=ah(e,r);if(o!==null&&!function(e,t,n,r,i,a){let o=yi(n);return o?uh(e,t,o,n,r,{type:`ANIMATION_PRESET`,value:{animationPreset:{animationPresetId:{guid:i},keyframeTrackId:{guid:a}}}}):!1}(t,n,o,l,u,d))return;let[f,...p]=ih(e,d,l,!1,r);i.push({...f,parentIndex:{guid:u,position:e.fractionalPosition(c)}}),on(i,p)}),o.push({animationPresetId:{guid:u},sortPosition:e.fractionalPosition(s)})}),a.animationPresets={presets:o}}function ng(e,t,n){return t===0&&n===0?e:ot(e,1,0,0,1,t,n)}function rg(e,t,n){let r=[...e.fillGeometry??[],...e.strokeGeometry??[]],i=r.length>0?lt(r):null,a=i?.x??0,o=i?.y??0,s=i?i.x+i.width:t,c=i?i.y+i.height:n;for(let t of e.derivedTextGlyphs??[]){let e=t.fontSize||0;a=Math.min(a,t.x-e*.25),o=Math.min(o,t.y-e),s=Math.max(s,t.x+e),c=Math.max(c,t.y+e*.35)}return{left:Math.max(0,-a+ +(a<0)),top:Math.max(0,-o+ +(o<0)),right:Math.max(0,s-t+ +(s>t)),bottom:Math.max(0,c-n+ +(c>n))}}function ig(e,t,n){e.strokeGeometry&&e.strokeGeometry.length>0&&(e.strokeGeometry=ng(e.strokeGeometry,t,n)),e.fillGeometry&&e.fillGeometry.length>0&&(e.fillGeometry=ng(e.fillGeometry,t,n)),e.derivedTextGlyphs?.length&&(e.derivedTextGlyphs=e.derivedTextGlyphs.map(e=>({...e,x:e.x+t,y:e.y+n})))}function ag(e,t){if(e.nodeType!==`TEXT`||!t)return;e.textPathData=t;let n=e.width??0,r=e.height??0;e.textPathBox={x:0,y:0,width:n,height:r};let i=rg(e,n,r);if(i.left===0&&i.top===0&&i.right===0&&i.bottom===0)return;let a=i.left,o=i.top;e.x=(e.x??0)-a,e.y=(e.y??0)-o,e.width=n+i.left+i.right,e.height=r+i.top+i.bottom,(a!==0||o!==0)&&(e.textPathBox={x:a,y:o,width:n,height:r},ig(e,a,o))}var{boundVariables:og,exportSettings:sg,libraryLayer:cg,librarySource:lg,textPathBox:ug}=y,dg={PNG:`png`,JPEG:`jpg`,SVG:`svg`,PDF:`pdf`};function U(e,t){return t.decode(e.pluginData?.find(e=>e.pluginID===`open-pencil`&&e.key===t.key)?.value)}function fg(e){let t=U(e,og)??{},n=t=>{if(dr(t))return e.effects!==void 0;let n=yn(t)?.list;return n===`fills`?e.fillPaints!==void 0:n===`strokes`&&e.strokePaints!==void 0};t=Object.fromEntries(Object.entries(t).filter(([e])=>!n(e)));for(let n of B(e)){let r=tp(n)??(e.styleType===`TEXT`?Td(n):void 0);r?t={...ar(t,wd(n,e.styleType===`TEXT`)),[r.field]:r.variableId}:n.variableField&&!tf(n.variableData?.dataType)&&(t=ar(t,wd(n,e.styleType===`TEXT`)))}return e.fillPaints?.forEach((e,n)=>{let r=I(e.colorVar)?.value?.alias?.guid;r&&(t[`fills/${n}/color`]=k(r))}),e.strokePaints?.forEach((e,n)=>{let r=I(e.colorVar)?.value?.alias?.guid;r&&(t[`strokes/${n}/color`]=k(r))}),e.effects&&Object.assign(t,function(e){return Object.fromEntries(cd(e).map(({field:e,guid:t})=>[e,k(t)]))}(e.effects)),t}function pg(e){return U(e,sg)||(e.exportSettings??[]).flatMap(e=>{var t;let n=s(_g,e);if(!n.success)return[];let r=typeof(t=n.output.imageType)==`string`?dg[t]??null:t===0?`png`:t===1?`jpg`:t===2?`svg`:t===3?`pdf`:null;return r?[vg(n.output,r)]:[]})}function mg(e,t){let n=typeof t==`number`?e[t]:t;return e.find(e=>e===n)}var hg=[`CONTENT_SCALE`,`CONTENT_WIDTH`,`CONTENT_HEIGHT`],gg=[`IF_NEEDED`,`ALWAYS`],_g=p({imageType:d(),suffix:v(o()),constraint:v(p({type:d(),value:v(m(l(),ie()))})),contentsOnly:v(g()),useAbsoluteBounds:v(g()),colorProfile:v(d()),svgOutlineText:v(g()),svgIDMode:v(d()),svgForceStrokeMasks:v(g())});function vg(e,t){let n=mg(hg,e.constraint?.type)??`CONTENT_SCALE`,r=e.constraint?.value,i=mg(gg,e.svgIDMode),a=n!==`CONTENT_SCALE`&&r!==void 0;return tn({scale:n===`CONTENT_SCALE`&&r!==void 0?he(r):1,format:t,size:a?{type:n===`CONTENT_WIDTH`?`WIDTH`:`HEIGHT`,value:r}:void 0,suffix:e.suffix,contentsOnly:e.contentsOnly,useAbsoluteBounds:e.useAbsoluteBounds,colorProfile:mg(dt,e.colorProfile),svgOutlineText:e.svgOutlineText,svgIdAttribute:i===void 0?void 0:i===`ALWAYS`,svgSimplifyStroke:e.svgForceStrokeMasks===void 0?void 0:!e.svgForceStrokeMasks})}function yg(e){return(e.pluginData??[]).map(e=>({pluginId:e.pluginID,key:e.key,value:e.value}))}function bg(e){return e.map(e=>({pluginID:e.pluginId,key:e.key,value:e.value}))}function xg(e){let t=new Map;for(let n of e.getAllNodes()){if(n.sharedStyleType===null||!n.source.id)continue;let e=P(n);typeof e.key==`string`&&t.set(n.source.id,{assetRef:{key:e.key,...typeof e.version==`string`?{version:e.version}:{}}})}return t}function W(e,t){return e.styleReferences??=xg(e.graph),e.styleReferences.get(t)??{guid:function(e,t){e.styleNodeIds||=new Map([...Tr(e.graph)].map(([e,t])=>[e,t.id]));let n=e.styleNodeIds.get(t);return(n?e.nodeIdToGuid?.get(n):void 0)??e.nodeIdToGuid?.get(t)??A(t)}(e,t)}}var Sg=0x7fffffff;function G(e,{wholeParts:t=!1}={}){if(!/^\d+:\d+$/.test(e))return null;let n=A(e);if(O(n))return null;let r=t?D.sessionID:Sg;return n.sessionID<=r&&n.localID<=r?n:null}function Cg(e,t){let n=new Set,r=t;for(;!n.has(r);){n.add(r);let t=e.graph.getNode(r);if(t?.type!==`INSTANCE`||!t.componentId)return r;r=t.componentId}return t}function K(e,t,n){let r=e.graph.getNode(t);if(!r)return;let i=e.nodeIdToGuid?.get(t);if(i)return i;let a=!r.source.id||!e.recordOwners||e.recordOwners.get(r.source.id)===t,o=r.source.id&&a?G(r.source.id):null;if(o&&e.assignedGuidValues){let r=`${o.sessionID}:${o.localID}`;if(e.assignedGuidValues.has(r)){let r={sessionID:1,localID:n.value++};return e.nodeIdToGuid?.set(t,r),e.assignedGuidValues.add(`${r.sessionID}:${r.localID}`),r}}let s=o??{sessionID:1,localID:n.value++};return e.nodeIdToGuid?.set(t,s),e.assignedGuidValues?.add(`${s.sessionID}:${s.localID}`),s}function wg(e,t,n){let r=e.propertyIdToGuid.get(t);if(r)return r;let i=G(t);if(i)return i;let a={sessionID:1,localID:n.value++};return e.propertyIdToGuid.set(t,a),e.assignedGuidValues?.add(`${a.sessionID}:${a.localID}`),a}function Tg(e,t,n){let r=e.graph.getNode(t);for(;r?.parentId;){if(r.parentId===n)return!0;r=e.graph.getNode(r.parentId)}return!1}function Eg(e,t,n,r){return e_(e,n,t.boundVariables[r])}function e_(e,t,n){if(!n){if(!t.colorVar)return t;let{colorVar:e,...n}=t;return n}return{...t,colorVar:{dataType:`ALIAS`,resolvedDataType:`COLOR`,value:{alias:wf(e.graph,n,e.varIdToGuid)}}}}function q(e,t){return t.fills.map((n,r)=>Eg(e,t,e.fillToKiwiPaint(n),`fills/${r}/color`))}function t_(e,t){return t.strokes.map((n,r)=>Eg(e,t,e.fillToKiwiPaint(n),`strokes/${r}/color`))}function n_(e,t,n,r=!1){let i=t=>wf(e.graph,t,e.varIdToGuid),a=z(n);return n.map((n,o)=>{let s=a[o];if(s===null)return n;let c=pd(n,s,t.boundVariables,t.variableBindingScales,function(e,t){let n=t.parentId?vn(e,t.parentId):void 0;return t.componentScale/(n?.componentScale??1)}(e.graph,t),i),l=t.effects.at(s);for(let i of ir){let a=id[i],o=ad(n,i)?.reference;r&&!c[a]&&o?.assetRef&&!o.guid&&(c[a]=n[a]),l&&t.boundVariables[xn(s,i)]&&(i===`color`?c.color=e.safeColor(l.color):i===`radius`?c.radius=l.radius:i===`spread`?c.spread=l.spread:c.offset={...l.offset})}return c})}function r_(e,t){return n_(e,t,t.effects.map(t=>({type:i_[t.type],color:e.safeColor(t.color),offset:t.offset,radius:t.radius,spread:t.spread,visible:t.visible,blendMode:t.blendMode??`NORMAL`,showShadowBehindNode:t.showShadowBehindNode,...a_(t)}))).filter((e,n)=>{let r=t.effects[n];return r.type!==`SHADER`||rr(r)})}var i_={DROP_SHADOW:`DROP_SHADOW`,INNER_SHADOW:`INNER_SHADOW`,LAYER_BLUR:`FOREGROUND_BLUR`,BACKGROUND_BLUR:`BACKGROUND_BLUR`,FOREGROUND_BLUR:`FOREGROUND_BLUR`,GLASS:`GLASS`,NOISE:`NOISE`,TEXTURE:`GRAIN`,SHADER:`CUSTOM`};function a_(e){var t,n,r;return e.type===`GLASS`?(t=e.glass??x,{refractionRadius:t.depth,specularAngle:t.lightAngle,specularIntensity:t.lightIntensity,bevelSize:1,chromaticAberration:t.dispersion,refractionIntensity:t.refraction}):e.type===`NOISE`?o_(e.noise??en,e.color):e.type===`TEXTURE`?(n=e.texture??wt,r={noiseSize:{...n.noiseSize},clipToShape:n.clipToShape},n.seed!==void 0&&(r.seed=n.seed),r):e.type===`SHADER`?pu(e):e.progressive?{blurOpType:`PROGRESSIVE`,startRadius:e.progressive.startRadius,startOffset:{...e.progressive.startOffset},endOffset:{...e.progressive.endOffset}}:{}}function o_(e,t){let n={noiseType:e.noiseType,noiseSize:{...e.noiseSize},density:e.density};return e.noiseType===`DUOTONE`&&(n.secondaryColor={...e.secondaryColor??t}),e.noiseType===`MULTITONE`&&(n.opacity=e.opacity??1),e.seed!==void 0&&(n.seed=e.seed),n}function s_(e,t){return n=>{let r=e.graph.getNode(n);return(r?.overrideKey?G(r.overrideKey):null)??K(e,n,t)}}function c_(e){let t=e?.dataType===`ALIAS`?e.value?.alias?.guid:void 0;return t&&k(t)}function l_(e,t){let n=t?e.graph.variables.get(t):void 0;if(t&&n)return{dataType:`ALIAS`,resolvedDataType:n.type,value:{alias:wf(e.graph,t,e.varIdToGuid)}}}function u_(e,t=[]){let n=t.map(j);if(e===`CUSTOM_CUBIC`&&n.length>=4){let[e,t,r,i]=n;return{easing:`CUSTOM_CUBIC`,bezier:{x1:e,y1:t,x2:r,y2:i}}}if(e===`CUSTOM_SPRING`&&n.length>=3){let[e,t,r]=n;return{easing:`CUSTOM_SPRING`,spring:{stiffness:t,damping:r,mass:e,type:`PHYSICAL`}}}return e&&function(e){return _t.includes(e)}(e)&&!e.startsWith(`CUSTOM_`)?hi(e):hi(`OUT_CUBIC`)}function d_(e){let{bezier:t,spring:n}=e;return e.easing===`CUSTOM_CUBIC`&&t?{easingType:`CUSTOM_CUBIC`,easingFunction:[t.x1,t.y1,t.x2,t.y2]}:e.easing===`CUSTOM_SPRING`&&n?{easingType:`CUSTOM_SPRING`,easingFunction:[n.mass,n.stiffness,n.damping,0]}:{easingType:e.easing}}var f_=[`transitionDurationVar`,`easingVar`,`transitionTimeoutVar`];function p_(e){return typeof e==`object`&&!!e}function m_(e){if(p_(e)&&p_(e.value)&&p_(e.value.alias))return e.value.alias}function h_(e){let t=[],n=[e.prototypeInteractions,e.objectAnimations].filter(Array.isArray).flat();for(let e of n){if(!p_(e))continue;let n=[e.event,...Array.isArray(e.actions)?e.actions:[]];for(let e of n)if(p_(e))for(let n of f_){let r=m_(e[n]);r&&t.push(r)}}return t}var g_=p({transitionNodeID:V,animationType:c(ec),animationPhase:v(c([`IN`,`OUT`]),`IN`),transitionDuration:v(l(),0),easingType:v(o()),easingFunction:v(_(l())),transitionDurationVar:v(mp),easingVar:v(mp)}),__=p({isDeleted:v(g()),event:v(p({interactionType:v(o())})),actions:_(d())});function v_(e,t,n){if(!Array.isArray(t.objectAnimations))return;let r=0;for(let i of t.objectAnimations){let t=s(__,i);if(!t.success||t.output.isDeleted)continue;let a=(t.output.event?.interactionType??`ON_CLICK`)===`ON_CLICK`;for(let[i,o]of t.output.actions.entries()){let t=s(g_,o);if(!t.success)continue;let c=n(k(t.output.transitionNodeID));if(!c)continue;let l=c_(t.output.transitionDurationVar),u=c_(t.output.easingVar),d={style:t.output.animationType,phase:t.output.animationPhase,trigger:i===0&&a?`ON_CLICK`:`AFTER_PREVIOUS`,duration:j(t.output.transitionDuration),easing:u_(t.output.easingType,t.output.easingFunction),...l&&{durationVariableId:l},...u&&{easingVariableId:u},order:r++};e.updateNode(c,{animation:d})}}}function y_(e,t,n){return ea(e.graph,t.id).map(t=>({id:{sessionID:1,localID:n.value++},event:t.onClick?{interactionType:`ON_CLICK`}:{interactionType:`AFTER_TIMEOUT`,transitionTimeout:0},actions:t.layers.flatMap(({id:t,animation:r})=>{let i=K(e,t,n);if(!i)return[];let a=l_(e,r.durationVariableId),o=l_(e,r.easingVariableId);return[{transitionNodeID:i,transitionDuration:r.duration,...d_(r.easing),...a!==void 0&&{transitionDurationVar:a},...o!==void 0&&{easingVar:o},connectionType:`OBJECT_ANIMATION`,animationType:r.style,animationPhase:r.phase}]}),isDeleted:!1,stateManagementVersion:1}))}var b_=p({type:v(o()),text:v(o()),children:v(_(f(()=>b_)))}),x_=m(o(),i(),r({root:b_}));function S_(e){return e.type===`linebreak`?`
`:e.text??(e.children??[]).map(S_).join(``)}function C_(e){return(e.children??[]).flatMap(e=>{if(e.type===`list`)return C_(e);let[t,n]=Te(e.children??[],({type:e})=>e===`list`);if(t.length===0)return[S_(e)];let r=n.map(S_).join(``);return[...r?[r]:[],...t.flatMap(C_)]})}function w_(e){let t=s(x_,e);return t.success?C_(t.output.root).join(`
`):``}var T_=p({id:v(V),isDeleted:v(g()),event:p({interactionType:c([`ON_CLICK`,`AFTER_TIMEOUT`]),transitionTimeout:v(l(),0),transitionTimeoutVar:v(mp)}),actions:m(_(p({navigationType:h(`NAVIGATE`),transitionType:c([`INSTANT_TRANSITION`,...Es]),transitionDuration:v(l(),0),easingType:v(o(),`OUT_CUBIC`),easingFunction:v(_(l())),transitionDurationVar:v(mp),easingVar:v(mp)})),re(1))});function E_(e){if(Array.isArray(e))for(let[t,n]of e.entries()){let e=s(T_,n);if(e.success&&!e.output.isDeleted)return{index:t,record:e.output}}}function e1(e){if(e.interactionType===`ON_CLICK`)return{type:`ON_CLICK`};let t=c_(e.transitionTimeoutVar);return{type:`AFTER_DELAY`,delay:j(e.transitionTimeout),...t&&{delayVariableId:t}}}function t1(e){let t=E_(e.prototypeInteractions)?.record;if(!t)return null;let[n]=t.actions,r=c_(n.transitionDurationVar),i=c_(n.easingVar);return{style:n.transitionType===`INSTANT_TRANSITION`?`NONE`:n.transitionType,duration:j(n.transitionDuration),easing:u_(n.easingType,n.easingFunction),...r&&{durationVariableId:r},...i&&{easingVariableId:i},timing:e1(t.event)}}function n1(e,t){let n=Object.keys(t).filter(e=>t[e]===void 0),r=Object.fromEntries(Object.entries(t).filter(([,e])=>e!==void 0));return{...ar(e??{},n),...r}}function r1(e,{timing:t},n){return n1(n,t.type===`ON_CLICK`?{interactionType:`ON_CLICK`,transitionTimeout:0,transitionTimeoutVar:void 0}:{interactionType:`AFTER_TIMEOUT`,transitionTimeout:t.delay,transitionTimeoutVar:l_(e,t.delayVariableId)})}function i1(e,t,n,r,i){let a=t.source.fig.rawNodeFields.prototypeInteractions,o=E_(a),s=Array.isArray(a)?[...a]:[];if(!r)return o&&s.splice(o.index,1),s;let c=na(e.graph,e.graph.getNode(t.id)??t),l=c&&K(e,c.id,i),u=n1({connectionType:`INTERNAL_NODE`,navigationType:`NAVIGATE`,transitionResetVideoPosition:!0,...o?.record.actions[0]},{transitionNodeID:l??n.guid,transitionType:r.style===`NONE`?`INSTANT_TRANSITION`:r.style,transitionDuration:r.duration,easingFunction:void 0,...d_(r.easing),transitionDurationVar:l_(e,r.durationVariableId),easingVar:l_(e,r.easingVariableId)}),d={...o?.record,id:o?.record.id??{sessionID:1,localID:i.value++},event:r1(e,r,o?.record.event),actions:[u],isDeleted:!1,stateManagementVersion:1};return s.splice(o?.index??s.length,+!!o,d),s}function a1(e,t,n,r){let i=ta(t);if(!i)return;i.skipped||n.isSkippedSlide!==void 0?n.isSkippedSlide=i.skipped:delete n.isSkippedSlide,w_(wl(t,`slideSpeakerNotes`))!==i.notes&&(i.notes?n.slideSpeakerNotes=function(e){let t={direction:null,format:``,indent:0,version:1},n=e.split(`
`).map(e=>({children:e?[{detail:0,format:0,mode:`normal`,style:``,text:e,type:`text`,version:1}]:[],...t,type:`paragraph`,textFormat:0,textStyle:``}));return JSON.stringify({root:{children:n,...t,type:`root`}})}(i.notes):delete n.slideSpeakerNotes);let a=i1(e,t,n,i.transition,r);a.length>0?n.prototypeInteractions=a:delete n.prototypeInteractions;let o=y_(e,t,r);o.length>0?n.objectAnimations=o:delete n.objectAnimations}var o1={READY_FOR_DEV:`BUILD`,COMPLETED:`COMPLETED`},s1=r({status:ne(c([`NONE`,`BUILD`,`COMPLETED`]),`NONE`)});function c1(e){let t=function(e){let t=s(s1,e.sectionStatusInfo),n=t.success?t.output.status:`NONE`;return n===`BUILD`?`READY_FOR_DEV`:n===`COMPLETED`?`COMPLETED`:null}(e),n=U(e,y.status)??null;return n!==null&&fc(n)===t?n:t?cc[t]:null}function l1(e,t){if(e.pluginData=b(e.pluginData,y.status,e.status??void 0),wl(e,`sectionStatusInfo`)!==void 0)return;let n=e.status?fc(e.status):null;n&&(t.sectionStatusInfo={status:o1[n]})}var u1=[`fontSize`,`fontName`,`lineHeight`,`letterSpacing`,`textDecoration`,`textCase`,`paragraphSpacing`,`paragraphIndent`,`listSpacing`,`leadingTrim`];function J(e,t,n){if(t?.guid)return e.get(k(t.guid));if(!t?.assetRef||!n)return;let{key:r,version:i}=t.assetRef,a=(i?n.get(`${r}@${i}`):void 0)??n.get(r);return a?e.get(a):void 0}function d1(e){let t=new Map;for(let n of e)if(n.guid&&typeof n.key==`string`){let e=k(n.guid);t.set(n.key,e),typeof n.version==`string`&&t.set(`${n.key}@${n.version}`,e)}return t}function f1(e,t){return n=>{let r=J(e,n,t);return r?.type===`TEXT`&&r.styleType===`TEXT`?r:void 0}}function p1(e){let t={textDecoration:e.textDecoration};for(let n of u1)e[n]!==void 0&&Object.assign(t,{[n]:e[n]});return t}function m1(e,t,n){let r=J(e,t.styleIdForFill,n);r?.styleType===`FILL`&&r.fillPaints&&(t.fillPaints=r.fillPaints)}function h1(e,t,n){let r=J(e,t.styleIdForEffect,n);r?.styleType===`EFFECT`&&r.effects&&(t.effects=r.effects);let i=J(e,t.styleIdForGrid,n);i?.styleType===`GRID`&&i.layoutGrids&&(t.layoutGrids=i.layoutGrids)}function g1(e,t,n){m1(e,t,n),function(e,t,n){let r=J(e,t.styleIdForStrokeFill,n);r?.styleType===`FILL`&&r.fillPaints&&(t.strokePaints=r.fillPaints)}(e,t,n),h1(e,t,n),function(e,t,n){let r=J(e,t.styleIdForText,n);r?.type===`TEXT`&&r.styleType===`TEXT`&&Object.assign(t,p1(r))}(e,t,n)}function Y(e){if(!e||typeof e!=`object`||!(`guid`in e))return null;let t=e.guid;return!t||typeof t!=`object`||O(t)?null:k(t)}var _1=(e,t,n)=>ri(t,n),v1={Inter:{ExtraLight:`Extra Light`,"ExtraLight Italic":`Extra Light Italic`,SemiBold:`Semi Bold`,"SemiBold Italic":`Semi Bold Italic`,ExtraBold:`Extra Bold`,"ExtraBold Italic":`Extra Bold Italic`}};function y1(e,t,n){let r=t.fontFamily??e.fontFamily,i=Er(e,t)??n(r,t.fontWeight??e.fontWeight,t.italic??e.italic);return v1[ai(r)]?.[i]??i}function b1(e,t){let n=e.derivedTextData?.fontMetaData?.find(({key:e})=>e.family===t.family&&e.style===t.style);if(n?.fontWeight!==void 0)return{fontWeight:n.fontWeight,italic:n.fontStyle===`ITALIC`};let{weight:r,italic:i}=ii(t.style);return{fontWeight:r,italic:i}}function x1(e){switch(e){case`UNDERLINE`:return`UNDERLINE`;case`STRIKETHROUGH`:return`STRIKETHROUGH`;default:return`NONE`}}var S1={value:100,units:`PERCENT`};function C1(e){return e?.units===S1.units&&e.value===S1.value}function w1(e){return!e||C1(e)?null:e.units===`PIXELS`?Tt(e.value):e.units===`PERCENT`?sn(e.value):e.units===`RAW`?sn(e.value*100):null}function T1(e){return e?e.units===`PIXELS`?Tt(e.value):sn(e.value):rt}function E1(e){return e?e.unit===`PIXELS`?{value:e.value,units:`PIXELS`}:{value:e.value/100,units:`RAW`}:{...S1}}function e0(e){return{value:e.value,units:e.unit}}var t0=new Set([`ORIGINAL`,`UPPER`,`LOWER`,`TITLE`,`SMALL_CAPS`,`SMALL_CAPS_FORCED`]);function n0(e){if(!e||typeof e!=`object`)return;let t=e;if(typeof t.url==`string`&&t.url!==``)return{type:`URL`,value:t.url};if(t.guid&&!O(t.guid))return{type:`NODE`,value:k(t.guid)}}function r0(e){let t={};return e.fillPaints?.forEach((e,n)=>{let r=e.colorVar?.value?.alias?.guid;r&&(t[`fills/${n}/color`]=k(r))}),t}function i0(e,t,n){t0.has(t.textCase)&&(e.textCase=t.textCase);let r=n0(t.hyperlink);r&&(e.hyperlink=r);for(let[r,i]of[[`textStyleId`,`styleIdForText`],[`fillStyleId`,`styleIdForFill`]]){if(t[i]===void 0)continue;let a=Y(t[i]);a!==Y(n[i])&&(e[r]=a)}let i={...U(n,y.textRunBindings)?.[String(t.styleID)],...Cf(t),...r0(t)};ui(i)||(e.boundVariables=i)}function a0(e,t){let n=t.textDecoration;if(n&&(e.textDecoration=x1(n)),t.textDecorationStyle&&(e.textDecorationStyle=t.textDecorationStyle),t.textDecorationThickness&&(e.textDecorationThickness=t.textDecorationThickness.value??null),t.textDecorationSkipInk!==void 0&&(e.textDecorationSkipInk=t.textDecorationSkipInk),t.textUnderlineOffset&&(e.textUnderlineOffset=t.textUnderlineOffset.value??null),t.textDecorationFillPaints){let n=R(t.textDecorationFillPaints);n.length>0&&(e.textDecorationFills=n)}}function o0(e,t){let n={};if(e.fontName){n.fontFamily=e.fontName.family;let r=b1(t,e.fontName);n.fontWeight=r.fontWeight,n.italic=r.italic,n.fontStyle=e.fontName.style||null}e.fontSize!==void 0&&(n.fontSize=e.fontSize);let r=_l(e);r.length>0&&(n.fontVariations=r),e.detachOpticalSizeFromFontSize!==void 0&&(n.opticalSizeFromFontSize=!e.detachOpticalSizeFromFontSize);let i=pl(e);return i.length>0&&(n.fontFeatures=i),e.letterSpacing&&(n.letterSpacing=T1(e.letterSpacing)),e.lineHeight&&(n.lineHeight=w1(e.lineHeight)),a0(n,e),e.fillPaints&&(n.fills=R(e.fillPaints)),i0(n,e,t),n}function s0(e,t){let n=new Map;for(let r of e){let e=r.styleID;if(e===void 0||e===0)continue;let i=o0(r,t);Object.keys(i).length>0&&n.set(e,i)}return n}function c0(e,t){let n=[],r=e[0],i=0;for(let a=1;a<=e.length;a++)if(a===e.length||e[a]!==r){let o=t.get(r);o&&n.push({start:i,length:a-i,style:o}),a<e.length&&(r=e[a],i=a)}return n}function l0(e){let t=e.textData,n=n0(e.hyperlink),r=t?.characters.length??0,i=s0(t?.styleOverrideTable??[],e),a=n?function(e,t,n,r){for(let e of n.values())e.hyperlink??=r;return n.set(0,{hyperlink:r}),Array.from({length:t},(t,n)=>e[n]??0)}(t?.characterStyleIDs??[],r,i,n):t?.characterStyleIDs??[];return a.length===0||i.size===0?[]:c0(a,i)}var u0={NONE:`PLAIN`,ORDERED:`ORDERED_LIST`,UNORDERED:`UNORDERED_LIST`,CHECKLIST:`CHECKLIST`};function d0(e,t=[]){if(!e)return[];let n=new Map(t.map(e=>[e.styleID,e])),r=e.map(e=>{let t=e.lineType===`ORDERED_LIST`?`ORDERED`:e.lineType===`UNORDERED_LIST`?`UNORDERED`:e.lineType===`CHECKLIST`?`CHECKLIST`:`NONE`,r={listType:t,indentation:e.indentationLevel??0,...t===`CHECKLIST`&&e.isLineChecked?{checked:!0}:{}};r.listType!==`NONE`&&(r=yt(r,r.indentation));let i=e.styleId?n.get(e.styleId):void 0;for(let e of xe){let t=i?.[e];t!==void 0&&(r=_e(r,e,t))}return r});return ce(r,r.length)}function f0(e,t=1){let n=new Set(di(e.text,e.textParagraphs).filter(e=>e.startsList).map(e=>e.paragraph)),r=[],i=new Map,a=e=>{let n={};for(let t of xe){let r=e[t];r!==void 0&&(n[t]=r)}if(ui(n))return 0;let a=JSON.stringify(n),o=i.get(a);return o===void 0&&(o=t+r.length,i.set(a,o),r.push({styleID:o,...n})),o};return{lines:xt(e.text).map((t,r)=>{let i=ye(e.textParagraphs,r);return{lineType:u0[i.listType],styleId:a(i),indentationLevel:i.indentation,sourceDirectionality:`AUTO`,listStartOffset:0,isFirstLineOfList:n.has(r),...i.listType===`CHECKLIST`?{isLineChecked:i.checked===!0}:{}}}),overrides:r}}function p0(e,t){return h0(e,t).network}function m0(e){if(!e?.fillPaints)return{};let t=R(e.fillPaints),n=Y(e.styleIdForFill);return n?{fills:t,fillStyleId:n}:{fills:t}}function h0(e,t){let n=new DataView(e.buffer,e.byteOffset,e.byteLength),r=0,i=n.getUint32(r,!0);r+=4;let a=n.getUint32(r,!0);r+=4;let o=n.getUint32(r,!0);r+=4;let s=new Map;for(let e of t??[])s.set(e.styleID,e);let c=[];for(let e=0;e<i;e++){let e=n.getUint32(r,!0);r+=4;let t=n.getFloat32(r,!0);r+=4;let i=n.getFloat32(r,!0);r+=4;let a=s.get(e),o={x:t,y:i,handleMirroring:a?.handleMirroring??`NONE`};a?.strokeCap&&(o.strokeCap=a.strokeCap),a?.strokeJoin&&(o.strokeJoin=a.strokeJoin),a?.cornerRadius!==void 0&&(o.cornerRadius=a.cornerRadius),c.push(o)}let l=[],u=[];for(let e=0;e<a;e++){u.push(n.getUint32(r,!0)),r+=4;let e=n.getUint32(r,!0);r+=4;let t=n.getFloat32(r,!0);r+=4;let i=n.getFloat32(r,!0);r+=4;let a=n.getUint32(r,!0);r+=4;let o=n.getFloat32(r,!0);r+=4;let s=n.getFloat32(r,!0);r+=4,l.push({start:e,end:a,tangentStart:{x:t,y:i},tangentEnd:{x:o,y:s}})}let d=[];for(let e=0;e<o;e++){let e=n.getUint32(r,!0),t=(e&1)==1?`NONZERO`:`EVENODD`,i=s.get(e>>>1);r+=4;let a=n.getUint32(r,!0);r+=4;let o=[];for(let e=0;e<a;e++){let e=n.getUint32(r,!0);r+=4;let t=[];for(let i=0;i<e;i++)t.push(n.getUint32(r,!0)),r+=4;o.push(t)}d.push({windingRule:t,loops:o,...m0(i)})}return{network:{vertices:c,segments:l,regions:d},segmentStyles:u}}function g0(e){return[e.handleMirroring??`NONE`,e.strokeCap??``,e.strokeJoin??``,e.cornerRadius??``].join(`|`)}function _0(e,t){let n=new Map,r=[],i=1;for(let t of e.vertices){let e=t.handleMirroring??`NONE`;if(e===`NONE`&&!t.strokeCap&&!t.strokeJoin&&t.cornerRadius===void 0)continue;let a=g0(t);if(n.has(a))continue;n.set(a,i);let o={styleID:i};e!==`NONE`&&(o.handleMirroring=e),t.strokeCap&&(o.strokeCap=t.strokeCap),t.strokeJoin&&(o.strokeJoin=t.strokeJoin),t.cornerRadius!==void 0&&(o.cornerRadius=t.cornerRadius),r.push(o),i++}return{table:r,styleToId:n,regionStyleIds:e.regions.map(e=>{if(!e.fills)return 0;let n={styleID:i,fillPaints:e.fills.map(mu)};return e.fillStyleId&&t&&(n.styleIdForFill=t(e.fillStyleId)),r.push(n),i++})}}function v0(e,t,n){let r=0;for(let t of e.regions){r+=8;for(let e of t.loops)r+=4+e.length*4}let i=new ArrayBuffer(12+e.vertices.length*12+e.segments.length*28+r),a=new DataView(i),o=0;a.setUint32(o,e.vertices.length,!0),o+=4,a.setUint32(o,e.segments.length,!0),o+=4,a.setUint32(o,e.regions.length,!0),o+=4;for(let n of e.vertices)a.setUint32(o,t?.get(g0(n))??0,!0),o+=4,a.setFloat32(o,n.x,!0),o+=4,a.setFloat32(o,n.y,!0),o+=4;for(let t of e.segments)a.setUint32(o,0,!0),o+=4,a.setUint32(o,t.start,!0),o+=4,a.setFloat32(o,t.tangentStart.x,!0),o+=4,a.setFloat32(o,t.tangentStart.y,!0),o+=4,a.setUint32(o,t.end,!0),o+=4,a.setFloat32(o,t.tangentEnd.x,!0),o+=4,a.setFloat32(o,t.tangentEnd.y,!0),o+=4;for(let[t,r]of e.regions.entries()){let e=n?.[t]??0;a.setUint32(o,e<<1|(r.windingRule===`EVENODD`?0:1),!0),o+=4,a.setUint32(o,r.loops.length,!0),o+=4;for(let e of r.loops){a.setUint32(o,e.length,!0),o+=4;for(let t of e)a.setUint32(o,t,!0),o+=4}}return new Uint8Array(i)}var y0=33554431;function b0(e){let{segmentStyles:t}=h0(e),n=t.findIndex(e=>(e&y0)===y0);return Math.max(n,0)}function x0(e){return e===`EVENODD`?`ODD`:`NONZERO`}function S0(e){return e===`ODD`||e===`EVENODD`?`EVENODD`:`NONZERO`}function C0(e,t){let n=t?.regions??[];return e.length===n.length?e.map((e,t)=>({...e,windingRule:n[t].windingRule})):e.length===1&&n.length>0&&n.every(e=>e.windingRule===n[0].windingRule)?[{...e[0],windingRule:n[0].windingRule}]:e}function w0(e,t){let n=e.vectorData;if(n?.vectorNetworkBlob===void 0)return null;let r=n.vectorNetworkBlob;if(r<0||r>=t.length)return null;try{let i=p0(t[r],n.styleOverrideTable),a=n.normalizedSize,o=e.size?.x??0,s=e.size?.y??0,c=a&&a.x>0&&o>0?o/a.x:1,l=a&&a.y>0&&s>0?s/a.y:1;if(c!==1||l!==1){for(let e of i.vertices)e.x*=c,e.y*=l;for(let e of i.segments)e.tangentStart={x:e.tangentStart.x*c,y:e.tangentStart.y*l},e.tangentEnd={x:e.tangentEnd.x*c,y:e.tangentEnd.y*l}}return i}catch{return null}}function T0(e,t){if(!e||e.length===0)return[];let n=[];for(let r of e){if(r.commandsBlob===void 0||r.commandsBlob<0||r.commandsBlob>=t.length)continue;let e=t[r.commandsBlob];e.length!==0&&n.push({windingRule:S0(r.windingRule),commandsBlob:e})}return n}function E0(e){let t={},n=e.variableModeBySetMap;for(let e of n?.entries??[]){let n=e.variableSetID?.guid,r=e.variableModeID;n&&r&&(t[k(n)]=k(r))}return t}var ev={DOCUMENT:`DOCUMENT`,VARIABLE:`VARIABLE`,CANVAS:`CANVAS`,FRAME:`FRAME`,RECTANGLE:`RECTANGLE`,ROUNDED_RECTANGLE:`ROUNDED_RECTANGLE`,ELLIPSE:`ELLIPSE`,TEXT:`TEXT`,LINE:`LINE`,STAR:`STAR`,REGULAR_POLYGON:`POLYGON`,VECTOR:`VECTOR`,BOOLEAN_OPERATION:`BOOLEAN_OPERATION`,GROUP:`GROUP`,SECTION:`SECTION`,COMPONENT:`COMPONENT`,COMPONENT_SET:`COMPONENT_SET`,INSTANCE:`INSTANCE`,SYMBOL:`COMPONENT`,CONNECTOR:`CONNECTOR`,SHAPE_WITH_TEXT:`SHAPE_WITH_TEXT`,STICKY:`STICKY`,SLIDE:`SLIDE`,SLIDE_ROW:`SLIDE_ROW`,SLIDE_GRID:`SLIDE_GRID`,CODE_COMPONENT:`CODE_COMPONENT`,TEXT_PATH:`TEXT`};function tv(e){return e?ev[e]??`RECTANGLE`:`RECTANGLE`}function nv(e){if(e.type!==`BOOLEAN_OPERATION`)return;let t=e.booleanOperation;switch(t){case`SUBTRACT`:case`INTERSECT`:return t;case`EXCLUDE`:case`XOR`:return`EXCLUDE`;default:return`UNION`}}function rv(e){switch(e){case`HORIZONTAL`:return`HORIZONTAL`;case`VERTICAL`:return`VERTICAL`;default:return`NONE`}}function iv(e){switch(e){case`RESIZE_TO_FIT`:case`RESIZE_TO_FIT_WITH_IMPLICIT_SIZE`:return`HUG`;default:return`FIXED`}}function av(e){switch(e){case`CENTER`:return`CENTER`;case`MAX`:return`MAX`;case`SPACE_BETWEEN`:case`SPACE_EVENLY`:return`SPACE_BETWEEN`;default:return`MIN`}}function ov(e){switch(e){case`CENTER`:return`CENTER`;case`MAX`:return`MAX`;case`STRETCH`:return`STRETCH`;case`BASELINE`:return`BASELINE`;default:return`MIN`}}function sv(e){switch(e){case`MIN`:return`MIN`;case`CENTER`:return`CENTER`;case`MAX`:return`MAX`;case`STRETCH`:return`STRETCH`;case`BASELINE`:return`BASELINE`;default:return`AUTO`}}function cv(e){switch(e){case`CENTER`:return`CENTER`;case`MAX`:return`MAX`;case`STRETCH`:return`STRETCH`;case`SCALE`:return`SCALE`;default:return`MIN`}}var lv=100;function uv(e){return e===void 0?lv:Number.isFinite(e)?e:0}function dv(e){return e!==void 0&&Number.isFinite(e)?e:0}function fv(e){let t=uv(e.size?.x),n=uv(e.size?.y),r=e.transform,i=dv(r?.m02),a=dv(r?.m12),o=0,s=!1,c=tv(e.type);if(r&&[r.m00,r.m01,r.m10,r.m11].every(Number.isFinite)&&c!==`DOCUMENT`&&c!==`VARIABLE`){let e=r;e.m00*e.m11-e.m01*e.m10<0&&(s=!0),o=Math.atan2(e.m10,s?e.m11:e.m00)*(180/Math.PI);let l=ei({type:c,x:0,y:0,width:t,height:n,rotation:o,flipX:s,flipY:!1});i-=l[2],a-=l[5]}return{x:i,y:a,width:t,height:n,rotation:o,flipX:s,flipY:!1}}function pv(e){return{cornerRadius:e.cornerRadius??0,topLeftRadius:e.rectangleTopLeftCornerRadius??e.cornerRadius??0,topRightRadius:e.rectangleTopRightCornerRadius??e.cornerRadius??0,bottomRightRadius:e.rectangleBottomRightCornerRadius??e.cornerRadius??0,bottomLeftRadius:e.rectangleBottomLeftCornerRadius??e.cornerRadius??0,independentCorners:e.rectangleCornerRadiiIndependent??!1,cornerSmoothing:e.cornerSmoothing??0}}function mv(e){let t={};return e.count!==void 0&&(t.pointCount=li(e.count,fi.min,fi.max)),e.starInnerScale!==void 0&&Number.isFinite(e.starInnerScale)&&(t.starInnerRadius=li(e.starInnerScale,0,1)),t}function hv(e){if(!e.lineHeight||C1(e.lineHeight))return null;let t=e.derivedTextData?.baselines?.[0];return e.lineHeight.units===`PIXELS`&&t!==void 0&&Number.isFinite(t.lineHeight)&&t.lineHeight<e.lineHeight.value&&!function(e,t,n){let r=new Set((e.textData?.styleOverrideTable??[]).filter(e=>e.lineHeight).map(e=>e.styleID));return(e.textData?.characterStyleIDs??[]).slice(t,n).some(e=>e!==0&&r.has(e))}(e,t.firstCharacter,t.endCharacter)?Tt(t.lineHeight):w1(e.lineHeight)}function gv(e,t){let n=e.fontName?b1(e,e.fontName):{fontWeight:400,italic:!1};return{text:e.textData?.characters??``,fontSize:e.fontSize??14,fontFamily:e.fontName?.family??`Inter`,fontWeight:n.fontWeight,italic:n.italic,fontStyle:e.fontName?.style||null,textAlignHorizontal:e.textAlignHorizontal??`LEFT`,textAlignVertical:e.textAlignVertical??`TOP`,textAutoResize:Sv(e),textCase:e.textCase??`ORIGINAL`,textDecoration:x1(e.textDecoration),textDecorationStyle:e.textDecorationStyle??`SOLID`,textDecorationThickness:e.textDecorationThickness?.value??null,textDecorationFills:R(e.textDecorationFillPaints),textDecorationSkipInk:e.textDecorationSkipInk??!0,textUnderlineOffset:e.textUnderlineOffset?.value??null,leadingTrim:e.leadingTrim??`NONE`,lineHeight:hv(e),letterSpacing:T1(e.letterSpacing),maxLines:e.maxLines??null,textParagraphs:d0(e.textData?.lines,e.textData?.styleOverrideTable),listSpacing:e.listSpacing??0,paragraphSpacing:e.paragraphSpacing??0,paragraphIndent:e.paragraphIndent??0,hangingList:e.hangingList??!1,styleRuns:l0(e),fontVariations:_l(e),opticalSizeFromFontSize:e.detachOpticalSizeFromFontSize!==!0,fontFeatures:pl(e),textTruncation:e.textTruncation===`ENDING`?`ENDING`:`DISABLED`,textDirection:U(e,y.textDirection)??`AUTO`,...function(e,t){let n=e.derivedTextData?.layoutSize;return{derivedLayout:n?{width:n.x,height:n.y}:null,derivedTextHeight:e.textAutoResize===`HEIGHT`||e.textAutoResize===`WIDTH_AND_HEIGHT`?null:_v(e),derivedTextGlyphs:ol(e.derivedTextData,t,e.textData?.characters??``)}}(e,t)}}function _v(e){let t=e.derivedTextData?.baselines??[];if(t.length===0)return null;let n=t.map(e=>e.lineY??e.position.y-e.lineAscent),r=t.map((e,t)=>n[t]+e.lineHeight);return nn(r)-gt(n)}function vv(e,t,n,r){let i=n===`HUG`||r===`HUG`,a=(e.fillPaints?.some(e=>e.visible!==!1)??!1)||(e.strokePaints?.some(e=>e.visible!==!1)??!1);if(t===`NONE`||!i||!a)return;let{x:o,y:s,width:c,height:l}=fv(e);return{x:o,y:s,width:c,height:l}}function yv(e,t){let n=e?.value?.[t];return typeof n==`number`&&Number.isFinite(n)&&n>0?n:null}function bv(e,t){let n=e?.value?.[t];return typeof n==`number`&&Number.isFinite(n)&&n>=0?n:null}function xv(e){let t=e.targetAspectRatio?.value;return!t||!Number.isFinite(t.x)||!Number.isFinite(t.y)?null:{x:t.x,y:t.y}}function Sv(e){return e.textAutoResize??`NONE`}function Cv(e){let t=tv(e.type);return t===`DOCUMENT`||t===`VARIABLE`||tv(e.type)===`GROUP`||ny(e)?null:ti({type:t,targetAspectRatio:xv(e),textAutoResize:Sv(e)})}function wv(e){var t;let n=rv(e.stackMode),r=e.stackPrimarySizing===void 0&&(n===`HORIZONTAL`||n===`VERTICAL`)?`HUG`:iv(e.stackPrimarySizing),i=iv(e.stackCounterSizing),a=vv(e,n,r,i);return{layoutMode:n,itemSpacing:e.stackSpacing??0,...(t=e.stackPadding??0,{paddingTop:e.stackVerticalPadding??t,paddingBottom:e.stackPaddingBottom??t,paddingLeft:e.stackHorizontalPadding??t,paddingRight:e.stackPaddingRight??t}),primaryAxisSizing:r,counterAxisSizing:i,primaryAxisAlign:av(e.stackPrimaryAlignItems??e.stackJustify),counterAxisAlign:ov(e.stackCounterAlignItems??e.stackCounterAlign),layoutWrap:e.stackWrap===`WRAP`?`WRAP`:`NO_WRAP`,counterAxisSpacing:Number.isNaN(e.stackCounterSpacing)?null:e.stackCounterSpacing??0,layoutPositioning:e.stackPositioning===`ABSOLUTE`?`ABSOLUTE`:`AUTO`,layoutGrow:e.stackChildPrimaryGrow??0,layoutAlignSelf:sv(e.stackChildAlignSelf),counterAxisAlignContent:e.stackCounterAlignContent===`SPACE_BETWEEN`?`SPACE_BETWEEN`:`AUTO`,itemReverseZIndex:e.stackReverseZIndex??!1,strokesIncludedInLayout:e.strokesIncludedInLayout??!1,layoutDirection:U(e,y.layoutDirection)??`AUTO`,...a?{derivedLayout:a}:{}}}function Tv(e){return e===`FILL`||e===`TEXT`||e===`EFFECT`||e===`GRID`?e:null}function Ev(e,t){if(e.type!==`TEXT_PATH`)return null;let n=e.vectorData,r=n?.vectorNetworkBlob,i=n?.normalizedSize;if(typeof r!=`number`||!i||i.x<=0||i.y<=0)return null;let a=t[r],o=e.textPathStart;try{return{network:p0(a,n.styleOverrideTable),normalizedSize:{x:i.x,y:i.y},tValue:o?.tValue??0,forward:o?.forward??!0,startSegment:b0(a)}}catch{return null}}function ey(e,t){var n;let r=w0(e,t),i=e.strokeCap??`NONE`,a=function(e,t){return e.strokeJoin??t?.vertices.find(e=>e.strokeJoin)?.strokeJoin??`MITER`}(e,r);return{vectorNetwork:r,fillGeometry:C0(T0(e.fillGeometry,t),r),strokeGeometry:T0(e.strokeGeometry,t),arcData:(n=e.arcData)?{startingAngle:n.startingAngle??0,endingAngle:n.endingAngle??2*Math.PI,innerRadius:n.innerRadius??0}:null,strokeCap:i,strokeJoin:a,dashPattern:e.dashPattern??[],borderTopWeight:e.borderTopWeight??0,borderRightWeight:e.borderRightWeight??0,borderBottomWeight:e.borderBottomWeight??0,borderLeftWeight:e.borderLeftWeight??0,independentStrokeWeights:e.borderStrokeWeightsIndependent??!1,strokeMiterLimit:e.miterLimit??4}}function ty(e){let t=tv(e.type);return t===`FRAME`&&_y(e)||U(e,y.nodeType)===`COMPONENT_SET`?`COMPONENT_SET`:t===`FRAME`&&U(e,y.nodeType)===`SPEC`?`SPEC`:ny(e)?`GROUP`:t}function ny(e){return tv(e.type)===`FRAME`&&e.resizeToFit===!0&&(e.stackMode===void 0||e.stackMode===`NONE`)}var ry=new Set([`stackCounterSpacing`]);function iy(e,t,n=`source`){var r,i;let a=function(e){let t=(e,t)=>typeof e==`number`&&!Number.isFinite(e)&&!(Number.isNaN(e)&&ry.has(t)),n=e;return Object.keys(n).some(e=>t(n[e],e))?nt(e,t):e}(e),o=ty(a),s=ey(a,t),c=Ev(a,t),l={nodeType:o,name:a.name??o,source:n===`source`?function(e,t){return{format:`fig`,id:e.guid?k(e.guid):null,orderKey:e.parentIndex?.position??null,editedFields:[],fig:{...xy(e,t),...Sy(e,t),hiddenSlotAssignments:[],layout:vy(e)}}}(a,t):function(e){let t=et();return t.fig.layout=vy(e),t}(a),...fv(a),opacity:a.opacity??1,visible:a.visible??!0,locked:a.locked??!1,internalOnly:a.internalOnly===!0||Tv(a.styleType)!==null,deletedFrom:(a.ancestorPathBeforeDeletion??[]).map(k),blendMode:a.blendMode??`PASS_THROUGH`,booleanOperation:nv(a),fills:R(a.fillPaints),strokes:Cu(a.strokePaints,a.strokeWeight,a.strokeAlign,s.strokeCap,s.strokeJoin,a.dashPattern??[]),strokeWeight:a.strokeWeight??1,strokeAlign:Su(a.strokeAlign),effects:Eu(a.effects),layoutGrids:(r=a.layoutGrids,Array.isArray(r)?structuredClone(r).filter(_s).map(e=>({...e,color:e.color??{...pt}})):[]),guides:nl(a.guides),fillStyleId:Y(a.styleIdForFill),strokeStyleId:Y(a.styleIdForStrokeFill),textStyleId:Y(a.styleIdForText),effectStyleId:Y(a.styleIdForEffect),gridStyleId:Y(a.styleIdForGrid),sharedStyleType:Tv(a.styleType),...pv(a),...mv(a),...gv(a,t),...a.type===`SHAPE_WITH_TEXT`?{shapeWithTextType:mn(a.shapeWithTextType)?a.shapeWithTextType:`SQUARE`,shapeUserHeight:typeof(i=a.shapeUserHeight)==`number`&&Number.isFinite(i)&&i>0?i:0,shapeTruncates:a.shapeTruncates===!0}:{},horizontalConstraint:cv(a.horizontalConstraint),verticalConstraint:cv(a.verticalConstraint),...wv(a),...s,minWidth:yv(a.minSize,`x`),maxWidth:bv(a.maxSize,`x`),minHeight:yv(a.minSize,`y`),maxHeight:bv(a.maxSize,`y`),targetAspectRatio:xv(a),isMask:a.mask??!1,maskType:a.maskType===`OUTLINE`?`VECTOR`:a.maskType??`ALPHA`,maskIsOutline:a.maskIsOutline??!1,expanded:!0,autoRename:a.autoRename??!0,boundVariables:fg(a),variableAssignmentScales:rp(),variableBindingScales:np(a),variableModes:E0(a),exportSettings:pg(a),status:c1(a),slide:a.type===`SLIDE`?{skipped:a.isSkippedSlide===!0,notes:w_(a.slideSpeakerNotes),transition:t1(a)}:null,timeline:xm(a),pluginData:yg(a),librarySource:function(e){return U(e,lg)??null}(a),libraryLayerId:function(e){return U(e,cg)??null}(a),pluginRelaunchData:(a.pluginRelaunchData??[]).map(e=>({pluginId:e.pluginID,command:e.command,message:e.message,isDeleted:e.isDeleted})),clipsContent:a.frameMaskDisabled===!1&&a.resizeToFit!==!0,componentId:function(e){let t=e.symbolData;return t?.symbolID?k(t.symbolID):null}(a),componentPropertyDefinitions:o===`INSTANCE`?[]:cy(a),componentPropertyReferences:ly(a),componentPropertyAssignments:function(e){let t=e.componentPropAssignments;return t?.length?Object.fromEntries(t.flatMap(e=>e.defID?[[k(e.defID),uy(e)]]:[])):{}}(a),componentPropertyValues:fy(a),...gy(a)};ag(l,c);let u=function(e){return U(e,ug)??null}(a);return u&&l.textPathBox&&(l.textPathBox={x:u.x+l.textPathBox.x,y:u.y+l.textPathBox.y,width:u.width,height:u.height}),l}var ay={VARIANT:`VARIANT`,TEXT:`TEXT`,BOOL:`BOOLEAN`,BOOLEAN:`BOOLEAN`,INSTANCE_SWAP:`INSTANCE_SWAP`,SLOT:`SLOT`};function oy(e){if(!e||typeof e!=`object`)return``;let t=e;return typeof t.boolValue==`boolean`?String(t.boolValue):typeof t.textValue==`string`?t.textValue:t.textValue&&typeof t.textValue==`object`?t.textValue.characters??``:t.guidValue?k(t.guidValue):``}function sy(e){let t={allowPreferredValuesOnly:e.allowPreferredValuesOnly??!1,displayEmptyByDefault:e.displayByDefault??!1,stretchChildOnInsert:e.stretchChildOnInsert??!1};return e.minChildren!==void 0&&(t.minChildren=e.minChildren),e.maxChildren!==void 0&&(t.maxChildren=e.maxChildren),t}function cy(e){let t=e.componentPropDefs;if(!t?.length)return[];let n=[];for(let r of t){if(!r.id||!r.name)continue;let t=ay[r.type??``]??`VARIANT`,i=e.stateGroupPropertyValueOrders?.find(e=>e.property===r.name)?.values,a={id:k(r.id),name:r.name,type:t,defaultValue:oy(r.initialValue),variantOptions:t===`VARIANT`?r.preferredValues?.stringValues??i:void 0,preferredValues:t===`INSTANCE_SWAP`||t===`SLOT`?r.preferredValues?.instanceSwapValues?.map(e=>e.key).filter(e=>e!==void 0):void 0};r.description&&(a.description=r.description),t===`SLOT`&&r.slotPropConfig&&(a.slotSettings=sy(r.slotPropConfig)),n.push(a)}return n}function ly(e){let t=e.componentPropRefs;if(!t?.length)return[];let n={0:`VISIBLE`,1:`TEXT`,2:`INSTANCE_SWAP`,4:`SLOT_CONTENT`,VISIBLE:`VISIBLE`,TEXT_DATA:`TEXT`,OVERRIDDEN_SYMBOL_ID:`INSTANCE_SWAP`,SLOT_CONTENT_ID:`SLOT_CONTENT`};return t.flatMap(e=>{let t=n[String(e.componentPropNodeField)];return e.defID&&t&&!e.isDeleted?[{propertyId:k(e.defID),field:t}]:[]})}function uy(e){if(e.value&&(e.value.boolValue!==void 0||e.value.textValue!==void 0||e.value.guidValue!==void 0))return oy(e.value);let t=e.varValue?.value;return t?.symbolIdValue?.guid?k(t.symbolIdValue.guid):t?.boolValue===void 0?t?.textValue===void 0?t?.textDataValue?.characters??``:t.textValue:String(t.boolValue)}function dy(e){let t=e.variantPropSpecs;return t?.length?t.filter(e=>!!e.propDefId).map(e=>({propDefId:k(e.propDefId),value:e.value??``})):[]}function fy(e){let t=dy(e),n=new Map(cy(e).map(e=>[e.id,e.name]));if(t.length>0&&n.size>0){let e={};for(let r of t)e[n.get(r.propDefId)??r.propDefId]=r.value;return e}let r=e.name;return r?.includes(`=`)?Ts(r):{}}function py(e){if(!e||typeof e!=`object`)return null;let t=e;if(typeof t.sessionID!=`number`||typeof t.localID!=`number`)return null;let n={sessionID:t.sessionID,localID:t.localID};return O(n)?null:k(n)}function my(e){return typeof e==`string`?e:null}function hy(e){return typeof e==`boolean`&&e}function gy(e){var t;let n=e.symbolLinks??[];return{componentKey:my(e.componentKey),sourceLibraryKey:my(e.sourceLibraryKey),publishId:py(e.publishID),overrideKey:py(e.overrideKey),sharedSymbolVersion:my(e.sharedSymbolVersion),publishedVersion:my(e.publishedVersion),isPublishable:hy(e.isPublishable),isSymbolPublishable:hy(e.isSymbolPublishable),isExposedInstance:hy(e.propsAreBubbled),symbolDescription:typeof(t=e.symbolDescription)==`string`?t:``,symbolLinks:n.filter(e=>typeof e.uri==`string`).map(e=>({uri:e.uri,displayName:e.displayName,displayText:e.displayText})),variantPropSpecs:dy(e)}}function _y(e){return tv(e.type)===`COMPONENT_SET`||!!e.componentPropDefs?.some(e=>e.type===`VARIANT`)||U(e,y.nodeType)===`COMPONENT_SET`}function vy(e){return{stackMode:e.stackMode,stackSpacing:e.stackSpacing,stackPadding:e.stackPadding,stackPaddingRight:e.stackPaddingRight,stackPaddingBottom:e.stackPaddingBottom,stackCounterAlign:e.stackCounterAlign,stackJustify:e.stackJustify,stackCounterAlignItems:e.stackCounterAlignItems,stackPrimaryAlignItems:e.stackPrimaryAlignItems,stackPrimarySizing:e.stackPrimarySizing,stackCounterSizing:e.stackCounterSizing,stackVerticalPadding:e.stackVerticalPadding,stackHorizontalPadding:e.stackHorizontalPadding,stackWrap:e.stackWrap,stackPositioning:e.stackPositioning,stackChildPrimaryGrow:e.stackChildPrimaryGrow,stackChildAlignSelf:e.stackChildAlignSelf,stackCounterSpacing:e.stackCounterSpacing,bordersTakeSpace:e.bordersTakeSpace,stackReverseZIndex:e.stackReverseZIndex}}function yy(e,t){if(e instanceof Uint8Array)return e;if(Array.isArray(e))return e.map(e=>yy(e,t));if(!e||typeof e!=`object`)return e;let n={};for(let[r,i]of Object.entries(e))if(yc(r)&&typeof i==`number`){let e=t[i];n[r]=e==null?i:{__openPencilFigmaBlob:e instanceof Uint8Array?e:new Uint8Array(Object.values(e))}}else n[r]=yy(i,t);return n}var by=`styleIdForFill.styleIdForStrokeFill.styleIdForText.styleIdForEffect.styleIdForGrid.styleType.componentPropAssignments.backgroundPaints.layoutGrids.exportSettings.componentPropDefs.componentPropRefs.variantPropSpecs.stateGroupPropertyValueOrders.isStateGroup.version.sourceLibraryKey.userFacingVersion.description.key.sortPosition.detachedSymbolId.documentColorProfile.variableConsumptionMap.variableModeBySetMap.parameterConsumptionMap.editInfo.backgroundColor.blendMode.pageType.isPageDivider.guides.handoffStatusMap.annotationCategories.miterLimit.mask.maskType.maskIsOutline.strokeWeight.strokeJoin.borderStrokeWeightsIndependent.borderTopWeight.borderRightWeight.borderBottomWeight.borderLeftWeight.minSize.maxSize.gridRows.gridColumns.gridRowAnchor.gridColumnAnchor.gridColumnsSizing.gridRowsSizing.gridChildVerticalAlign.gridChildHorizontalAlign.textAutoResize.textAlignHorizontal.textAlignVertical.textData.lineHeight.fontName.fontSize.letterSpacing.textTracking.fontVersion.emojiImageSet.textUserLayoutVersion.textExplicitLayoutVersion.fontVariations.detachOpticalSizeFromFontSize.fontVariantCommonLigatures.fontVariantContextualLigatures.toggledOnOTFeatures.toggledOffOTFeatures.leadingTrim.textDecorationFillPaints.textUnderlineOffset.textDecorationThickness.textDecorationStyle.semanticWeight.semanticItalic.maxLines.textPathStart.derivedTextData.fillPaints.strokePaints.effects.sectionStatusInfo.prototypeStartNodeID.prototypeInteractions.transitionInfo.codeSyntax.lockMode.slideThemeMap.objectAnimations.animationPresets.slideSpeakerNotes.codeObjectType.customToolArtifactRef.isSoftDeleted.brushType.scatterStrokeSettings.vectorOperationVersion.vectorData.fillGeometry.strokeGeometry`.split(`.`);function xy(e,t){let n={};for(let r of by){let i=e[r];i!==void 0&&(n[r]=yy(i,t))}return{rawSize:e.size?{...e.size}:null,rawTransform:e.transform?{...e.transform}:null,rawNodeFields:n}}function Sy(e,t){let n=e.symbolData;return{symbolOverrides:yy(n?.symbolOverrides??[],t),componentPropAssignments:yy(e.componentPropAssignments??[],t),derivedSymbolData:yy(e.derivedSymbolData??[],t),derivedSymbolDataLayoutVersion:typeof e.derivedSymbolDataLayoutVersion==`number`?e.derivedSymbolDataLayoutVersion:null,uniformScaleFactor:typeof n?.uniformScaleFactor==`number`?n.uniformScaleFactor:null}}var Cy=0,wy=1,Ty=2,Ey=4;function e2(e){switch(e){case`M`:case`L`:return 1+2*Float32Array.BYTES_PER_ELEMENT;case`C`:case`Q`:return 1+6*Float32Array.BYTES_PER_ELEMENT;case`Z`:return 1;default:return 0}}function t2(e,t=1){let n=e.reduce((e,t)=>e+e2(t.type),0),r=new Uint8Array(n),i=new DataView(r.buffer),a=0,o=e=>{i.setFloat32(a,(e??0)/t,!0),a+=Float32Array.BYTES_PER_ELEMENT},s=e=>e===void 0?void 0:-e,c=0,l=0;for(let t of e)switch(t.type){case`M`:r[a++]=wy,o(t.x),o(s(t.y)),c=t.x??0,l=t.y??0;break;case`L`:r[a++]=Ty,o(t.x),o(s(t.y)),c=t.x??0,l=t.y??0;break;case`C`:r[a++]=Ey,o(t.x1),o(s(t.y1)),o(t.x2),o(s(t.y2)),o(t.x),o(s(t.y)),c=t.x??0,l=t.y??0;break;case`Q`:{let e=t.x1??0,n=t.y1??0,i=t.x??0,u=t.y??0;r[a++]=Ey,o(c+2/3*(e-c)),o(s(l+2/3*(n-l))),o(i+2/3*(e-i)),o(s(u+2/3*(n-u))),o(i),o(s(u)),c=i,l=u;break}case`Z`:r[a++]=Cy}return r}function n2(e,t,n,r){if(t===1&&n===1)return e;let i=Math.cos(r),a=Math.sin(r),o=t*i*i+n*a*a,s=(n-t)*a*i,c=t*a*a+n*i*i;return pn(e,o,s,s,c)}function r2(e){let t=function(e){if(e.length===4)return(e.charCodeAt(0)<<24|e.charCodeAt(1)<<16|e.charCodeAt(2)<<8|e.charCodeAt(3))>>>0}(e.axis);return t===void 0?{axisName:e.axis,value:e.value}:{axisTag:t,axisName:e.axis,value:e.value}}function i2(e,t,n){t.textDecoration&&(e.textDecoration=t.textDecoration),t.textDecorationStyle&&(e.textDecorationStyle=t.textDecorationStyle),t.textDecorationThickness!=null&&(e.textDecorationThickness={value:t.textDecorationThickness,units:`PIXELS`}),t.textDecorationSkipInk!==void 0&&(e.textDecorationSkipInk=t.textDecorationSkipInk),t.textUnderlineOffset!=null&&(e.textUnderlineOffset={value:t.textUnderlineOffset,units:`PIXELS`}),t.textDecorationFills&&t.textDecorationFills.length>0&&(e.textDecorationFillPaints=t.textDecorationFills.map(n))}function a2(e,t,n,r,i){let a={styleID:e};return a.fontName={family:ai(t.fontFamily??n.fontFamily),style:y1(n,t,i),postscript:``},t.fontSize!==void 0&&(a.fontSize=t.fontSize),t.fontVariations&&t.fontVariations.length>0&&(a.fontVariations=t.fontVariations.map(r2)),t.opticalSizeFromFontSize!==void 0&&(a.detachOpticalSizeFromFontSize=!t.opticalSizeFromFontSize),t.fontFeatures&&t.fontFeatures.length>0&&hl(a,t.fontFeatures),t.letterSpacing!==void 0&&(a.letterSpacing=e0(t.letterSpacing)),t.lineHeight!==void 0&&(a.lineHeight=E1(t.lineHeight)),i2(a,t,r),t.textCase&&(a.textCase=t.textCase),t.fills&&(a.fillPaints=t.fills.map(r)),a}function o2(e){let t=Array.from({length:e.text.length}).fill(0),n=new Map,r=1;for(let i of e.styleRuns){let e=JSON.stringify(i.style),a=n.get(e);a||(a={id:r++,style:i.style},n.set(e,a));for(let e=i.start;e<i.start+i.length&&e<t.length;e++)t[e]=a.id}return{charIds:t,styleMap:n}}function s2(e,t,n=_1){let{charIds:r,styleMap:i}=o2(e),a=[...i.values()].map(({id:r,style:i})=>a2(r,i,e,t,n)),o=f0(e,i.size+1),s=[...a,...o.overrides],c={characters:e.text,lines:o.lines};return e.styleRuns.length>0&&(c.characterStyleIDs=r),s.length>0&&(c.styleOverrideTable=s),c}function c2(e){return{layoutSize:{x:e.node.width,y:e.node.height},baselines:e.baselines,glyphs:e.glyphs,...e.decorations?{decorations:e.decorations}:{},fontMetaData:e.fontMetaData,logicalIndexToCharacterOffsetMap:e.logicalIndexToCharacterOffsetMap,derivedLines:[{directionality:`LTR`}],truncationStartIndex:-1,truncatedHeight:-1}}var l2=[{type:`Z`}];function u2(e,t,n){let r=[],i=new Set,a=a=>{let o=ai(a.fontFamily??e.fontFamily),s=a.fontWeight??e.fontWeight,c=a.italic??e.italic,l=y1(e,a,n);i.has(`${o}|${l}`)||(i.add(`${o}|${l}`),r.push({key:{family:o,style:l,postscript:``},fontLineHeight:1.2,fontDigest:t.get(`${o}|${oi({fontWeight:s,italic:c,fontStyle:Er(e,a)})}`),fontStyle:c?`ITALIC`:`NORMAL`,fontWeight:s}))};a({});for(let t of e.styleRuns)a(t.style);return r}function d2(e){return e.commands!==null}function f2(e,t){return e.map(e=>({commandsBlob:t.blobs.add(t2(e.commands.length>0?e.commands:l2,e.fontSize)),position:{x:e.x,y:e.y},fontSize:e.fontSize,firstCharacter:e.firstCharacter,advance:e.fontSize>0?e.advance/e.fontSize:0,rotation:0,...al(e)}))}function p2(e){return e.some(({glyph:e})=>(e.rotation??0)!==0)?[e]:Object.values(ci(e,({glyph:e})=>String(e.y))).sort((e,t)=>e[0].glyph.y-t[0].glyph.y)}function m2(e,t){let n=un(e)||t.some(e=>e.firstCharacter!==void 0);return t.map((e,t)=>e.firstCharacter??(n?void 0:t))}function h2(e,t,n){let r=t.flatMap(({character:e})=>e===void 0?[]:[e]);return r.length>0?gt(r):n===void 0?0:xt(e.text)[ue(e.text,n)+1]?.start??e.text.length}function g2(e,t){let n=se(e.lineHeight,e.fontSize)??Math.ceil(e.fontSize*1.2),r=Array.from({length:e.text.length},()=>0),i=m2(e,t),a=p2(t.map((e,t)=>({glyph:e,character:i[t]}))),o=[],s;for(let t of a){o.push(h2(e,t,s));for(let{character:e}of t)e!==void 0&&(s=Math.max(s??0,e));t.every(({character:e})=>e===void 0)&&(s=o.at(-1))}return{baselines:a.map((t,i)=>{let a=t.filter(({character:e})=>e!==void 0),s=a.length?gt(a.map(({glyph:e})=>e.x)):nn(t.map(({glyph:e})=>e.x+(e.advance??0)));for(let{glyph:e,character:t}of a)t!==void 0&&t<r.length&&(r[t]=e.x-s);return{firstCharacter:o[i],endCharacter:o[i+1]??e.text.length,position:{x:s,y:t[0].glyph.y},width:e.width,lineY:i*n,lineHeight:n,lineAscent:Math.max(n-e.fontSize*.2,0)}}),logicalIndexToCharacterOffsetMap:r}}function _2(e,t){return e.fontSize<=0?0:e.advance===void 0?t?Math.max(t.x-e.x,0)/e.fontSize:0:e.advance*(e.scaleX??1)/e.fontSize}function v2(e,t,n){let r=m2(e,t);return t.map((e,i)=>{let a=t[i+1],o=i+1<t.length&&a.y===e.y&&(a.rotation??0)===(e.rotation??0);return{commandsBlob:n.blobs.add(n2(e.commandsBlob,e.scaleX??1,e.scaleY??1,e.rotation??0)),position:{x:e.x,y:e.y},fontSize:e.fontSize,firstCharacter:r[i],advance:_2(e,o?a:void 0),rotation:e.rotation??0,...al(e)}})}function y2(e,t,n){let r=n.textDecorations(e,t);if(r.length===0)return;let i=function(e){return o2(e).charIds}(e),a=ci(r,e=>String(i[e.firstCharacter]??0));return Object.entries(a).map(([e,t])=>({rects:t.map(({x:e,y:t,width:n,height:r})=>({x:e,y:t,w:n,h:r})),styleID:Number(e)}))}function b2(e,t){let n=u2(e,t.digestMap,t.fontStyleName??_1),r=e.derivedTextGlyphs??[];if(r.length>0)return c2({node:e,glyphs:v2(e,r,t),decorations:e.textPathData?void 0:y2(e,r,t),fontMetaData:n,...g2(e,r)});let i=e.textPathData?null:function(e,t){try{return t.shapeText(e)}catch(t){return console.warn(`Writing "${e.name}" without glyphs; text shaping failed:`,t),null}}(e,t),a=i?.glyphs.filter(d2)??[];if(!(i&&a.length<i.glyphs.length))return c2({node:e,glyphs:f2(a,t),decorations:i?y2(e,i.glyphs,t):void 0,fontMetaData:n,baselines:i?.baselines??[],logicalIndexToCharacterOffsetMap:i?.logicalIndexToCharacterOffsetMap??[]})}function x2(e,t){return Object.fromEntries(Object.entries(e).flatMap(([e,n])=>n&&!xf(e)&&!e.startsWith(`fills/`)?[[e,function(e,t){let n=t?.get(e);return n?k(n):/^\d+:\d+$/.test(e)?k(A(e)):e}(n,t)]]:[]))}function S2(e,t,n,r){let i=t=>e.nodeIdToGuid?.get(t)??A(t),a=r.hyperlink;a&&(n.hyperlink=a.type===`URL`?{url:a.value}:{guid:i(a.value)}),r.textStyleId!==void 0&&(n.styleIdForText=r.textStyleId?W(e,r.textStyleId):{guid:{...D}}),r.fillStyleId!==void 0&&(n.styleIdForFill=r.fillStyleId?W(e,r.fillStyleId):{guid:{...D}});let o=Sf(t,r.boundVariables??{},e.graph,e.varIdToGuid);o.length>0&&(n.parameterConsumptionMap={entries:o}),n.fillPaints&&=n.fillPaints.map((t,n)=>e_(e,t,r.boundVariables?.[`fills/${n}/color`]))}function C2(e,t,n){let r=n.styleOverrideTable;if(!r)return;let i=new Map(function(e){return[...o2(e).styleMap.values()]}(t).map(({id:e,style:t})=>[e,t])),a={};for(let n of r){let r=i.get(n.styleID);if(!r)continue;S2(e,t,n,r);let o=x2(r.boundVariables??{},e.varIdToGuid);ui(o)||(a[String(n.styleID)]=o)}t.pluginData=b(t.pluginData,y.textRunBindings,ui(a)?void 0:a)}function w2(e,t,n){e.serializeTextProps(t,n,e.graph,e.fontDigestMap,e.blobs),n.textData&&C2(e,t,n.textData)}var T2=4e7;function X(e){return{guids:[{sessionID:T2,localID:e}]}}function E2(e){let t=e.guidPath?.guids;if(t?.length===1&&t[0].sessionID===4e7)return t[0].localID}function e4(e){let t=new Map;for(let n of e?.overrides??[]){let e=E2(n);e!==void 0&&t.set(e,n)}return t}function t4(e){return e4(e.nodeGenerationData)}function n4(e){return e4(e.derivedImmutableFrameData)}function r4(e,t,n){let{guidPath:r,...i}=F(t??{}),a={...i,type:e};return n?.size&&(a.size=F(n.size)),n?.transform&&(a.transform=F(n.transform)),n?.vectorData&&(a.vectorData=F(n.vectorData)),n?.derivedTextData&&(a.derivedTextData=F(n.derivedTextData)),a}function i4(e){return{size:{x:e.width,y:e.height},transform:{m00:1,m01:0,m02:e.x,m10:0,m11:1,m12:e.y}}}function a4(e,t,n){let r={};w2(e,n,r);let{derivedTextData:i,...a}=r,o={...a,guidPath:X(t),visible:n.visible,fillPaints:q(e,n)},s={guidPath:X(t),...i4(n)};return i&&(s.derivedTextData=i),{entry:o,derived:s}}function o4(e,t){return e.text===``||(t.derivedTextData?.glyphs?.length??0)>0}var s4={line:0,label:1,labelBackground:2},c4=[`guid`,`parentIndex`,`phase`,`type`,`name`,`visible`,`opacity`,`blendMode`,`locked`,`size`,`transform`,`autoRename`,`frameMaskDisabled`,`exportSettings`,`pluginData`,`pluginRelaunchData`];function l4(e,t){return Array.isArray(e)?e.map(({position:e,axis:n})=>({position:{x:(e?.x??0)-t.x,y:(e?.y??0)-t.y},direction:n?.x?`HORIZONTAL`:`VERTICAL`})):[]}function u4(e,t){return e.map(({position:e,direction:n})=>({position:{x:e.x+t.x,y:e.y+t.y},axis:n===`HORIZONTAL`?{x:1,y:0}:{x:0,y:1}}))}var d4=new Set([`MIDDLE_TO_START`,`MIDDLE_TO_END`]),f4=new Set([`NONE`,`ABOVE`,`BELOW`]);function p4(e){if(!e||typeof e!=`object`)return null;let{section:t,offset:n,offAxisOffset:r}=e;return!t||!d4.has(t)||typeof n!=`number`?null:{section:t,offset:n,offAxis:r&&f4.has(r)?r:`NONE`}}var m4=new Set([`NONE`,`AUTO`,`AUTO_HORIZONTAL`,`TOP`,`RIGHT`,`BOTTOM`,`LEFT`,`CENTER`,`EDGE`,`ABSOLUTE`]),h4=new Set([`NONE`,`ROUND`,`SQUARE`,`ARROW_LINES`,`ARROW_EQUILATERAL`,`TRIANGLE_FILLED`,`DIAMOND_FILLED`,`CIRCLE_FILLED`]),g4=new Set([`ELBOWED`,`STRAIGHT`,`CURVED`]);function _4(e,t){return typeof e==`string`&&h4.has(e)?e:t}function v4(e){var t;let n=e??{},r=n.endpointNodeID;return{sourceId:r&&!O(r)?k(r):null,magnet:(t=n.magnet)&&m4.has(t)?t:`NONE`,position:{x:n.position?.x??0,y:n.position?.y??0}}}function y4(e,t,n){let r=e.sourceId===null?null:n(e.sourceId)??null;return r||e.sourceId===null?{nodeId:r,magnet:e.magnet,position:e.position}:{nodeId:null,magnet:`NONE`,position:t??e.position}}function b4(e,t,n,r){let{nodeType:i,name:a,...o}=iy(r4(e,t,n),r,`occurrence`);return o}function x4(e,t,n){let r=t?.nodeId?e.nodeIdToGuid?.get(t.nodeId):void 0;return t&&(r||!t.nodeId)?{endpointNodeID:r??{...D},position:{...t.position},magnet:t.magnet}:{endpointNodeID:{...D},position:{...n??{x:0,y:0}},magnet:`NONE`}}var S4={read:function(e,t,n,r){let i=t4(n),a=n4(n),{line:o,label:s,labelBackground:c}=s4,l=n.connectorLineStyle;e.updateNode(t.id,{fills:[],strokes:[],connectorLineType:typeof l==`string`&&g4.has(l)?l:`ELBOWED`,connectorStartCap:_4(n.connectorStartCap,`ROUND`),connectorEndCap:_4(n.connectorEndCap,`ARROW_LINES`),connectorControlPoints:l4(n.connectorControlPoints,t),connectorCurveHandles:function(e,t){let n=l4(e,t),r=n.at(0),i=n.at(1);return r&&i?[r.position,i.position]:null}(n.connectorBezierControlPoints,t),connectorLabelPosition:p4(n.connectorTextMidpoint)});let u=i.get(s)?.textData?.characters??``,d=b4(`RECTANGLE`,i.get(c),a.get(c),r),f=b4(`TEXT`,i.get(s),a.get(s),r);Ee(e,t,{line:b4(`VECTOR`,i.get(o),a.get(o),r),labelBackground:{...d,visible:u!==``},label:{...f,x:(f.x??0)+(d.x??0),y:(f.y??0)+(d.y??0),visible:u!==``}})},link:function(e,t,n,r){let i=ge(e,t);e.updateNode(t.id,{connectorStart:y4(v4(n.connectorStart),i?.start,r),connectorEnd:y4(v4(n.connectorEnd),i?.end,r)})},write:function(e,t,n){let r=pe(n,c4),i=me(e.graph,t);if(!i)return r;let a=ge(e.graph,t);if(r.connectorStart=x4(e,t.connectorStart,a?.start),r.connectorEnd=x4(e,t.connectorEnd,a?.end),r.connectorLineStyle=t.connectorLineType,r.connectorStartCap=t.connectorStartCap,r.connectorEndCap=t.connectorEndCap,t.connectorControlPoints.length>0&&(r.connectorControlPoints=u4(t.connectorControlPoints,t)),t.connectorCurveHandles&&(r.connectorBezierControlPoints=u4(t.connectorCurveHandles.map(e=>({position:e,direction:`HORIZONTAL`})),t)),t.connectorLabelPosition){let{section:e,offset:n,offAxis:i}=t.connectorLabelPosition;r.connectorTextMidpoint={section:e,offset:n,offAxisOffset:i}}r.connectorType=`MANUAL`,r.connectorVersion=1;let{line:o,label:s,labelBackground:c}=i,l={guidPath:X(s4.line),strokePaints:t_(e,o),strokeWeight:o.strokes[0]?.weight??o.strokeWeight,strokeCap:`ROUND`,cornerRadius:o.cornerRadius,dashPattern:[...o.dashPattern]},{entry:u,derived:d}=a4(e,s4.label,s);r.nodeGenerationData={overrides:[l,u,{guidPath:X(s4.labelBackground),visible:c.visible,fillPaints:q(e,c),cornerRadius:c.cornerRadius}],useFineGrainedSyncing:!1,diffOnlyRemovals:[]};let f={};return e.serializeGeometry(o,f,e.blobs,t=>W(e,t)),d.transform={m00:1,m01:0,m02:s.x-c.x,m10:0,m11:1,m12:s.y-c.y},f.vectorData&&o4(s,d)&&(r.derivedImmutableFrameData={overrides:[{guidPath:X(s4.line),...i4(o),vectorData:f.vectorData},d,{guidPath:X(s4.labelBackground),...i4(c)}],version:1}),r}},C4={background:0,label:1},w4=[`guid`,`parentIndex`,`phase`,`type`,`name`,`visible`,`opacity`,`blendMode`,`locked`,`size`,`transform`,`autoRename`,`frameMaskDisabled`,`exportSettings`,`pluginData`,`pluginRelaunchData`],T4=[`textAutoResize`,`textTruncation`,`maxLines`],E4=[`fillPaints`,`strokePaints`,`strokeWeight`,`strokeAlign`,`strokeCap`,`strokeJoin`,`dashPattern`,`effects`,`styleIdForFill`,`styleIdForStrokeFill`,`styleIdForEffect`];function e3(e,t){if(!e)return{};let{guidPath:n,...r}=F(e),i=iy({...r,type:`RECTANGLE`},t,`occurrence`);return pe(i,[`fills`,`strokes`,`strokeWeight`,`strokeAlign`,`strokeCap`,`strokeJoin`,`dashPattern`,`cornerRadius`,`effects`,`fillStyleId`,`strokeStyleId`,`effectStyleId`])}function t3(e,t,n){if(!e)return{};let{nodeType:r,name:i,...a}=iy(r4(`TEXT`,e,t),n,`occurrence`);return{...a,...be}}var n3={read:function(e,t,n,r){let{background:i,label:a}=C4,o=t4(n);e.updateNode(t.id,{...e3(o.get(i),r),shapeUserHeight:t.shapeUserHeight>0?t.shapeUserHeight:t.height,...bt(t.shapeWithTextType,t.width,t.height)});let s=n4(n).get(a);St(e,t,t3(o.get(a),s,r))},write:function(e,t,n){let r=ve(e.graph,t);if(!r)return n;let i=pe(n,w4);i.shapeWithTextType=t.shapeWithTextType,t.shapeUserHeight>0&&(i.shapeUserHeight=t.shapeUserHeight),t.shapeTruncates&&(i.shapeTruncates=!0);let a=C4,o={guidPath:X(a.background),...pe(n,E4),cornerRadius:t.cornerRadius},s=a4(e,a.label,r);return i.nodeGenerationData={overrides:[o,ar(s.entry,T4)],useFineGrainedSyncing:!1,diffOnlyRemovals:[]},o4(r,s.derived)&&(i.derivedImmutableFrameData={overrides:[{guidPath:X(a.background),...i4({...t,x:0,y:0})},s.derived],version:1}),i}},r3={background:0,body:1,author:2},i3=[`guid`,`parentIndex`,`phase`,`type`,`name`,`visible`,`opacity`,`blendMode`,`locked`,`size`,`transform`,`effects`,`autoRename`,`frameMaskDisabled`,`exportSettings`,`pluginData`,`pluginRelaunchData`];function a3(e,t,n){let{nodeType:r,name:i,...a}=iy(r4(`TEXT`,e,t),n,`occurrence`);return{...a,...ht}}var o3={SHAPE_WITH_TEXT:n3,STICKY:{read:function(e,t,n,r){let i=t4(n),a=n4(n),{background:o,body:s,author:c}=r3,l=a3(i.get(s),a.get(s),r),u=a3(i.get(c),a.get(c),r),d=i.has(c)?fn({fontSize:u.fontSize??0}):1;e.updateNode(t.id,{fills:R(i.get(o)?.fillPaints),...st(d)}),it(e,t,{scale:d},{body:l,author:u})},write:function(e,t,n){let r=Se(e.graph,t);if(!r)return n;let i=pe(n,i3),a=q(e,t),o=[{guidPath:X(r3.background),fillPaints:a,cornerRadius:0}],s=[{guidPath:X(r3.background),...i4({...t,x:0,y:0})}],c=!0;for(let[t,n]of[[r3.body,r.body],[r3.author,r.author]]){let r=a4(e,t,n);o.push(r.entry),s.push(r.derived),c&&=o4(n,r.derived)}return i.nodeGenerationData={overrides:o,useFineGrainedSyncing:!1,diffOnlyRemovals:[]},c&&(i.derivedImmutableFrameData={overrides:s,version:1}),i}},CONNECTOR:S4};function s3(e){return o3[e]}function Z(e,t){if(t.type!==`COMPONENT`||!t.parentId)return;let n=e.getNode(t.parentId);return n?.type===`COMPONENT_SET`?n:void 0}function c3(e,t){let n=e.closest(t.id,n=>n===t?!!Z(e,n):n.type===`INSTANCE`||!!Z(e,n));return n?.type===`INSTANCE`?l3(e,n):n}function l3(e,t){if(t.type!==`INSTANCE`)return;let n=_n(e,t);return n&&Z(e,n)?n:void 0}function u3(e,t){let n=[...t].map(([t,n])=>({id:A(t),parentPropDefId:A(n),keptBy:e.id}));e.source={...e.source,fig:{...e.source.fig,rawNodeFields:{...e.source.fig.rawNodeFields,componentPropDefs:n}}}}function d3(e,t,n){let r=new Map,i=t=>{let i=r.get(t.id);if(!i){let a=Z(e,t),o=new Set(a?.componentPropertyDefinitions.map(e=>e.id));i=new Map([...n(t)].filter(([,e])=>o.has(e))),r.set(t.id,i)}return i};for(let n of t){let t=Z(e,n)?i(n):void 0;if(t?.size&&(n.componentPropertyDefinitions=n.componentPropertyDefinitions.filter(e=>!t.has(e.id)),u3(n,t)),n.componentPropertyReferences.length>0){let t=c3(e,n),r=t?i(t):void 0;r?.size&&(n.componentPropertyReferences=n.componentPropertyReferences.map(e=>{let t=r.get(e.propertyId);return t?{...e,propertyId:t}:e}))}let r=l3(e,n),a=r?i(r):void 0;a?.size&&(n.componentPropertyAssignments=Object.fromEntries(Object.entries(n.componentPropertyAssignments).map(([e,t])=>[a.get(e)??e,t])))}}function f3(e,t,n){let r=t.parentId?vn(e,t.parentId):void 0,i=r?m3(r,t):null,a=i?e.getNode(i):void 0,o=e=>t[e].length>0?t[e].map(e=>({windingRule:x0(e.windingRule),commandsBlob:n(e.commandsBlob)})):a?.[e].length?[]:void 0;return{fillGeometry:o(`fillGeometry`),strokeGeometry:o(`strokeGeometry`)}}function p3(e,t,n,r){if(n.id===t.id&&t.componentId){let e=r(t.componentId);return e?[e]:void 0}let i=[],a=n.parentId?e.getNode(n.parentId):void 0;for(;a&&a.id!==t.id;)a.type===`INSTANCE`&&i.unshift(a),a=a.parentId?e.getNode(a.parentId):void 0;if(!a)return;let o=[],s=t;for(let t of[...i,n]){let n=h3(e,m3(s,t));if(!n)return;let i=r(n);if(!i)return;o.push(i),s=t}return o}function m3(e,t){return vt(e.instanceOverrides,e.id,t)??null}function h3(e,t){let n=new Set,r=t?e.getNode(t):void 0;for(;r;){let t=r.parentId?vn(e,r.parentId):void 0;if(!t)return r.id;if(n.has(r.id))return;n.add(r.id);let i=m3(t,r);r=i?e.getNode(i):void 0}}function g3(e,t,n,r,i){let a=e=>e.map(e=>`${e.sessionID}:${e.localID}`).join(`/`),o=new Map,s=[];for(let e of r){if(!e.guidPath?.guids?.length){s.push(e);continue}let t=a(e.guidPath.guids);o.set(t,{...o.get(t),...e})}let c=new Set,l=r=>{for(let s of e.getChildren(r.id)){let r=p3(e,t,s,n);if(!r)throw Error(`Missing instance geometry address for ${s.id} under ${t.id}`);let u=a(r);if(c.has(u))throw Error(`Ambiguous instance geometry address ${u} under ${t.id}`);c.add(u);let d={...o.get(u),guidPath:{guids:r},...i(s)};d.fillGeometry===void 0&&delete d.fillGeometry,d.strokeGeometry===void 0&&delete d.strokeGeometry,o.set(u,d),sr(e,s)||l(s)}};return l(t),[...s,...o.values()]}var _3=new WeakMap;function v3(e,t){let n=_3.get(e.propertyCopyGuids);n||(n=new Map,_3.set(e.propertyCopyGuids,n));let r=n.get(t.id);if(!r){let i=e.graph.getChildren(t.id).flatMap(e=>e.type===`COMPONENT`?e.componentPropertyDefinitions.filter(e=>e.type!==`VARIANT`):[]);r=si([...t.componentPropertyDefinitions,...i],e=>e.id),n.set(t.id,r)}return r}function y3(e,t,n,r){let i=e.propertyCopyGuids,a=`${t.id} ${n}`,o=i.get(a);if(o)return o;let s=k(wg(e,n,r)),c=P(t).componentPropDefs,l=(Array.isArray(c)?c:[]).find(e=>e.id&&e.parentPropDefId&&e.keptBy===t.id&&k(e.parentPropDefId)===s)?.id,u=l??{sessionID:1,localID:r.value++};return l||e.assignedGuidValues?.add(`${u.sessionID}:${u.localID}`),i.set(a,u),u}function b3(e){let t=[];for(let n of e.getAllNodes()){if(!Z(e,n))continue;let r=P(n).componentPropDefs;for(let e of Array.isArray(r)?r:[])e.id&&e.parentPropDefId&&t.push(k(e.id))}return t}function x3(e,t,n,r){let i=t&&Z(e.graph,t);return t&&i&&function(e,t,n){return v3(e,t).some(e=>e.id===n&&e.type!==`VARIANT`)}(e,i,n)?y3(e,t,n,r):wg(e,n,r)}function S3(e){return e.symbolData}function C3(e){return S3(e)?.symbolOverrides??[]}function w3(e){return e.derivedSymbolData??[]}function T3(e){return S3(e)?.uniformScaleFactor??1}function E3(e,t,n){t(e,n);for(let n of C3(e))E3(n,t,n)}var e6=D;function t6(e){let t=e?.slotContentIdValue?.guid;if(t)return O(t)?void 0:t}function n6(e){return{value:{slotContentIdValue:{guid:e}},dataType:`SLOT_CONTENT_ID`,resolvedDataType:`SLOT_CONTENT_ID`}}function r6(e){let t={varValue:n6({...e6})},n=e.slotSettings;if(!n)return t;let r={stretchChildOnInsert:n.stretchChildOnInsert,displayByDefault:n.displayEmptyByDefault,allowPreferredValuesOnly:n.allowPreferredValuesOnly};return n.minChildren!==void 0&&(r.minChildren=n.minChildren),n.maxChildren!==void 0&&(r.maxChildren=n.maxChildren),t.slotPropConfig=r,t}function i6(e,t,n){let r=t=>{for(let i of e.graph.getChildren(t.id)){if(tr(i)===n&&sr(e.graph,i))return i;if(i.type===`INSTANCE`)continue;let t=r(i);if(t)return t}};return r(t)}function a6(e,t,n,r,i){let a=e.slotContentRecords,o=i6(e,t,n);if(!a||!o)return null;let s=e.sceneNodeToKiwi(o,{...e6},0,i,e),c=s.at(0);return c?.guid?(function(e){e.isSlotContent=!0,Reflect.deleteProperty(e,`componentPropRefs`);let t=e.parameterConsumptionMap?.entries?.filter(e=>e.variableField!==`SLOT_CONTENT_ID`);t?.length?e.parameterConsumptionMap={entries:t}:Reflect.deleteProperty(e,`parameterConsumptionMap`)}(c),on(a,s),{defID:r,varValue:n6(c.guid)}):null}function o6(e,t){if(e.source.editedFields.includes(`componentId`))return[];let n=new Set(t.flatMap(({defID:e})=>e?[k(e)]:[]));return e.source.fig.hiddenSlotAssignments.flatMap(e=>e.defID&&!n.has(k(e.defID))?[structuredClone(e)]:[])}function s6(e,t,n,r){let i=n;for(let n of e)n.isSlotContent===!0&&(n.parentIndex={guid:t,position:r(i++)})}function c6(e,t,n,r){if(e===`BOOLEAN`)return{boolValue:t===`true`};if(e===`INSTANCE_SWAP`){let e=n.graph.getNode(t),i=e?K(n,e.id,r):G(t);return i?{guidValue:i}:{textValue:{characters:t}}}return{textValue:{characters:t}}}function l6(e,t,n,r){let i=c6(e,t,n,r);return e===`BOOLEAN`?{value:{boolValue:t===`true`},dataType:`BOOLEAN`,resolvedDataType:`BOOLEAN`}:e===`INSTANCE_SWAP`&&`guidValue`in i?{value:{symbolIdValue:{guid:i.guidValue}},dataType:`SYMBOL_ID`,resolvedDataType:`SYMBOL_ID`}:{value:{textValue:t},dataType:`STRING`,resolvedDataType:`STRING`}}function u6(e,t,n,r,i){let a=e.componentPropertyDefinitionsById.get(n);if(!a)return null;let o=function(e,t,n,r){return x3(e,l3(e.graph,t),n,r)}(e,t,n,i);return a.type===`SLOT`?a6(e,t,n,o,i):{defID:o,value:c6(a.type,r,e,i),varValue:l6(a.type,r,e,i)}}function d6(e,t){return(ut(t)?.complete(e.graph,t)??!1)&&s3(t.type)!==void 0}function f6(e,t){let n=e.getNode(t);if(!n)return;let r=n.parentId?e.getNode(n.parentId):void 0;return r?.type===`COMPONENT_SET`?r.name:n.name}function p6(e,t,n,r){if(!t.componentId)return;let i=r.findIndex(({guidPath:e})=>we(e?.guids,n));(i!==-1&&`name`in r[i]||t.name!==f6(e,t.componentId))&&(i===-1?r.push({guidPath:{guids:n},name:t.name}):r[i]={...r[i],name:t.name})}var m6={guid:{...D}},h6={name:{scene:[`name`],kind:`scalar`},opacity:{scene:[`opacity`],kind:`scalar`},fontSize:{scene:[`fontSize`],kind:`scalar`,length:!0},visible:{scene:[`visible`],kind:`visible`},variableModeBySetMap:{scene:[`variableModes`],kind:`variable-modes`},textData:{scene:[`text`,`styleRuns`,`textParagraphs`],kind:`text`},styleIdForText:{scene:[`textStyleId`],kind:`text-style`},fillPaints:{scene:[`fills`],kind:`paint`},strokePaints:{scene:[`strokes`],kind:`paint`},size:{scene:[`width`,`height`],kind:`size`,length:!0},stackSpacing:{scene:[`itemSpacing`],kind:`layout-distance`,length:!0},stackCounterSpacing:{scene:[`counterAxisSpacing`],kind:`layout-distance`,length:!0},stackHorizontalPadding:{scene:[`paddingLeft`],kind:`layout-distance`,length:!0},stackVerticalPadding:{scene:[`paddingTop`],kind:`layout-distance`,length:!0},stackPaddingRight:{scene:[`paddingRight`],kind:`layout-distance`,length:!0},stackPaddingBottom:{scene:[`paddingBottom`],kind:`layout-distance`,length:!0},textAutoResize:{scene:[`textAutoResize`],kind:`layout-mode`},stackChildPrimaryGrow:{scene:[`layoutGrow`],kind:`layout-mode`},stackPrimarySizing:{scene:[`primaryAxisSizing`],kind:`layout-mode`},stackCounterSizing:{scene:[`counterAxisSizing`],kind:`layout-mode`},stackChildAlignSelf:{scene:[`layoutAlignSelf`],kind:`layout-mode`},cornerRadius:{scene:[`cornerRadius`],kind:`node`,length:!0,absent:0},rectangleTopLeftCornerRadius:{scene:[`topLeftRadius`],kind:`node`,length:!0,absent:0},rectangleTopRightCornerRadius:{scene:[`topRightRadius`],kind:`node`,length:!0,absent:0},rectangleBottomRightCornerRadius:{scene:[`bottomRightRadius`],kind:`node`,length:!0,absent:0},rectangleBottomLeftCornerRadius:{scene:[`bottomLeftRadius`],kind:`node`,length:!0,absent:0},rectangleCornerRadiiIndependent:{scene:[`independentCorners`],kind:`node`,absent:!1},cornerSmoothing:{scene:[`cornerSmoothing`],kind:`node`,absent:0},arcData:{scene:[`arcData`],kind:`node`,absent:{startingAngle:0,endingAngle:2*Math.PI,innerRadius:0}},count:{scene:[`pointCount`],kind:`node`},starInnerScale:{scene:[`starInnerRadius`],kind:`node`},strokeWeight:{scene:[`strokeWeight`],kind:`node`,length:!0},strokeAlign:{scene:[`strokeAlign`],kind:`node`,absent:`CENTER`},borderTopWeight:{scene:[`borderTopWeight`],kind:`node`,length:!0},borderRightWeight:{scene:[`borderRightWeight`],kind:`node`,length:!0},borderBottomWeight:{scene:[`borderBottomWeight`],kind:`node`,length:!0},borderLeftWeight:{scene:[`borderLeftWeight`],kind:`node`,length:!0},borderStrokeWeightsIndependent:{scene:[`independentStrokeWeights`],kind:`node`,absent:!1},strokeCap:{scene:[`strokeCap`],kind:`node`,absent:`NONE`},strokeJoin:{scene:[`strokeJoin`],kind:`node`,absent:`MITER`},miterLimit:{scene:[`strokeMiterLimit`],kind:`node`},dashPattern:{scene:[`dashPattern`],kind:`node`,length:!0,absent:[]},blendMode:{scene:[`blendMode`],kind:`node`,absent:`PASS_THROUGH`},effects:{scene:[`effects`],kind:`node`,absent:[]},locked:{scene:[`locked`],kind:`node`,absent:!1},layoutGrids:{scene:[`layoutGrids`],kind:`node`,absent:[]},styleIdForFill:{scene:[`fillStyleId`],kind:`node`,absent:m6},styleIdForStrokeFill:{scene:[`strokeStyleId`],kind:`node`,absent:m6},styleIdForEffect:{scene:[`effectStyleId`],kind:`node`,absent:m6},stackPrimaryAlignItems:{scene:[`primaryAxisAlign`],kind:`node`},stackCounterAlignItems:{scene:[`counterAxisAlign`],kind:`node`},stackPositioning:{scene:[`layoutPositioning`],kind:`node`},fontName:{scene:[`fontFamily`,`fontWeight`,`italic`,`fontStyle`],kind:`node`},fontVariations:{scene:[`fontVariations`],kind:`node`,absent:[]},detachOpticalSizeFromFontSize:{scene:[`opticalSizeFromFontSize`],kind:`node`,absent:!1},lineHeight:{scene:[`lineHeight`],kind:`node`,absent:{value:100,units:`PERCENT`}},letterSpacing:{scene:[`letterSpacing`],kind:`node`},paragraphSpacing:{scene:[`paragraphSpacing`],kind:`node`,length:!0,absent:0},textCase:{scene:[`textCase`],kind:`node`,absent:`ORIGINAL`},textDecoration:{scene:[`textDecoration`],kind:`node`,absent:`NONE`},textAlignHorizontal:{scene:[`textAlignHorizontal`],kind:`node`},textAlignVertical:{scene:[`textAlignVertical`],kind:`node`},textTruncation:{scene:[`textTruncation`],kind:`node`,absent:`DISABLED`},maxLines:{scene:[`maxLines`],kind:`node`}},g6=Object.entries(h6),_6=new Map(Object.entries(ci(g6.flatMap(([e,t])=>t.scene.map(n=>({scene:n,raw:e,field:t}))),e=>e.scene)).map(([e,t])=>[e,t.map(({raw:e,field:t})=>({raw:e,field:t}))]));function v6(e){return g6.flatMap(([t,n])=>n.kind===e?[t]:[])}v6(`scalar`);var y6=Object.fromEntries(v6(`layout-distance`).map(e=>[h6[e].scene[0],e])),b6=[`componentKey`,`sourceLibraryKey`,`publishID`,`publishedVersion`,`sharedSymbolVersion`,`isSymbolPublishable`,`variantPropSpecs`,`componentPropDefs`,`overrideKey`],x6=[`stackChildAlignSelf`,`stackChildPrimaryGrow`,`stackPositioning`,`horizontalConstraint`,`verticalConstraint`],S6=[...b6,...x6],C6=new Set([`id`,`parentId`,`childIds`,`source`,`componentId`,`overrideKey`,`instanceOverrides`]);function w6(e){return Object.fromEntries(Object.entries(e).filter(([,e])=>e===void 0||!T6(e,1)))}function T6(e,t){return typeof e==`number`&&typeof t==`number`?Math.abs(e-t)<=1e-9*Math.max(1,Math.abs(e),Math.abs(t)):Array.isArray(e)&&Array.isArray(t)?e.length===t.length&&e.every((e,n)=>T6(e,t[n])):tt(e)&&tt(t)?[...new Set([...Object.keys(e),...Object.keys(t)])].every(n=>T6(e[n],t[n])):we(e,t)}function E6(e,t){if(t===1)return e;let n=e=>Object.fromEntries(Object.entries(e).map(([e,n])=>[e,dr(e)?n:n&&n/t]));return{...e,...hr(e,1/t,!0),variableBindingScales:n(e.variableBindingScales),variableAssignmentScales:n(e.variableAssignmentScales),componentScale:e.componentScale/t}}function eb(e,t,n,r,i){let a=E6(t,r),o={...a,variableBindingScales:w6(a.variableBindingScales),variableAssignmentScales:w6(a.variableAssignmentScales),componentPropertyReferences:a.componentPropertyReferences.map(e=>e.propertyId===i?.from?{...e,propertyId:i.to}:e)},s={...n,variableBindingScales:w6(n.variableBindingScales),variableAssignmentScales:w6(n.variableAssignmentScales)},c=new Set([...Object.keys(o),...Object.keys(s)]);for(let e of c)if(!C6.has(e)&&!T6(o[e],s[e]))return!1;if(t.type===`INSTANCE`&&t.componentId!==n.id&&t.componentId!==n.componentId)return!1;let l=e.getChildren(t.id),u=e.getChildren(n.id);return l.length===u.length&&l.every((t,n)=>eb(e,t,u[n],r))}function tb(e,t){return new Map(Tn(e,t).flatMap(e=>{let t=tr(e);return t?[[t,e]]:[]}))}function nb(e,t,n,r){let i=e.graph,a=e.componentPropertyDefinitionsById.get(r)?.name,o=t?.type===`INSTANCE`&&a!==void 0?[...tb(i,t)].find(([t])=>{let n=e.componentPropertyDefinitionsById.get(t);return n?.type===`SLOT`&&n.name===a}):void 0;if(!o)return!0;let[s,c]=o;return!eb(i,n,c,n.componentScale/c.componentScale,{from:r,to:s})}function rb(e,t,n,r){let i=function(e,t,n){let r=n.parentId&&vn(e,n.parentId)||t,i=vt(r.instanceOverrides,r.id,n);return i?e.getNode(i):void 0}(e.graph,t,n),a=tb(e.graph,n);return de(Object.entries(n.componentPropertyAssignments).map(([t,o])=>{let s=e.componentPropertyDefinitionsById.get(t);if(!s)return null;if(s.type===`SLOT`){let n=a.get(t);if(!n||!nb(e,i,n,t))return null}else if(o===(i?.type===`INSTANCE`?i.componentPropertyAssignments[t]??s.defaultValue:s.defaultValue))return null;return u6(e,n,t,o,r)}))}function ib(e,t,n){if(t.layoutMode!==`HORIZONTAL`&&t.layoutMode!==`VERTICAL`)return!1;let r=t.layoutMode===`HORIZONTAL`?`VERTICAL`:`HORIZONTAL`,i=n===`stackPrimarySizing`?t.layoutMode:r;return fe(e,t,i)===`FILL`}function ab(e,t){e.resolvedNodes??=new WeakMap;let n=e.resolvedNodes.get(t);return n||(e.textStyles??=br(e.graph),n=function(e,t,n){let r={...xr(e,t,n),...yr(e,t),...Cr(e,t,n),...vr(e,t)};return Object.keys(r).length>0?{...t,...r}:t}(e.graph,t,e.textStyles),e.resolvedNodes.set(t,n)),n}function ob(e,t,n){let r=e.varIdToGuid?.get(t)??G(t);if(!r)return[];if(n===void 0)return[{variableSetID:{guid:r}}];let i=e.modeIdToGuid?.get(n)??G(n);return i?[{variableSetID:{guid:r},variableModeID:i}]:[]}function sb(e,t){let n=e.instanceOverrides;return(t.id===e.id?n.self:n.descendants.get(t.id))??new Map}function cb(e,t,n){if(!(t.type!==`INSTANCE`||sb(t,t).has(`variableModes`)))return;let r=Object.entries(t.variableModes).flatMap(([t,n])=>ob(e,t,n));(r.length>0||t.type===`INSTANCE`)&&(n.variableModeBySetMap={entries:r})}function lb(e,t){let n=e.instanceOverrides,r=Et(n,e.id,t.id,`sourceComponentId`);return typeof r==`string`?r:void 0}function ub(e,t){let n=t.parentId?e.getNode(t.parentId):void 0;for(;n;){let r=n.type===`INSTANCE`?lb(n,t):void 0;if(r!==void 0)return r;n=n.parentId?e.getNode(n.parentId):void 0}}function db(e,t,n,r){let i=r.variableModes,a=function(e,t,n){let r=lb(t,n)??ub(e,n)??n.componentId;return r?e.getNode(r):void 0}(e.graph,t,r)?.variableModes??{},o=[...sb(n,r).keys()].flatMap(e=>mt(e)??[]),s=[...Object.keys(i),...Object.keys(a)].filter(e=>i[e]!==a[e]);return{entries:[...new Set([...o,...s])].flatMap(t=>ob(e,t,i[t]))}}function fb(e,t){let n=e.componentScale;if(!Number.isFinite(n)||n<=0)throw Error(`Invalid instance uniform scale`);return{x:t.width/n,y:t.height/n}}function pb(e,t,n,r){if(!n||t.type!==`INSTANCE`||!t.componentId)return;let i=K(e,t.componentId,r);return i?{guidPath:{guids:n},overriddenSymbolID:i}:void 0}function mb(e,t,n,r){if(typeof t==`string`||typeof t==`number`){if(e===`stackPrimarySizing`||e===`stackCounterSizing`){let i=t===`HUG`&&!ib(n,r,e);return{[e]:i?`RESIZE_TO_FIT_WITH_IMPLICIT_SIZE`:`FIXED`}}return{[e]:t}}}function hb(e,t,n){if(typeof t!=`number`)return;let r=n.componentScale;if(!Number.isFinite(r)||r<=0)throw Error(`Invalid instance uniform scale`);return{[e]:t/r}}function gb(e,t){let n=_6.get(e);if(!n)return;let r=de(n.map(({raw:n,field:r})=>vb(n,r,e,t)));return r.length>0?Object.assign({},...r):void 0}function _b(e,t,n,r){let i=n.componentScale;if(!Number.isFinite(i)||i<=0)throw Error(`Invalid instance uniform scale`);return t(i===1?r:function(e,t){return e.resolvedNodes??=new WeakMap,e.resolvedNodes.set(t,t),t}(e,{...r,...hr(r,1/i,!1)}))}function vb(e,t,n,{context:r,instance:i,owner:a,target:o,value:s,nodeFields:c}){switch(t.kind){case`node`:{let n=c(),r=e in n?n[e]:t.absent;return r===void 0?void 0:{[e]:r}}case`scalar`:return t.length?hb(e,o[n],i):{[e]:o[n]};case`visible`:return{visible:o.visible};case`text`:{let e=n===`text`&&typeof s==`string`?s:o.text;return{textData:{...c().textData,characters:e}}}case`text-style`:return{styleIdForText:o.textStyleId?W(r,o.textStyleId):structuredClone(m6)};case`paint`:return e===`fillPaints`?{fillPaints:q(r,o)}:{strokePaints:t_(r,o)};case`size`:return{size:fb(i,o)};case`layout-distance`:return hb(e,o[n],i);case`layout-mode`:return mb(e,o[n],r.graph,o);case`variable-modes`:{let e=db(r,i,a,o);return e.entries.length>0?{variableModeBySetMap:e}:void 0}}}function yb(e,t,n){let r=yn(n);if(r?.list===`fills`)return{fillPaints:q(e,t)};if(r?.list===`strokes`)return{strokePaints:t_(e,t)}}function bb({context:e,instance:t,target:n},r){let i=yb(e,n,r);if(i)return i;let a=function(e,t,n,r,i){let a=Ef(e,n.componentScale);return _f(e,t,r,i,t.variableBindingScales[e]===void 0?1:t.variableBindingScales[e]/a)}(r,n,t,e.graph,e.varIdToGuid);return a?{parameterConsumptionMap:{entries:[a]}}:void 0}function xb(e,t,n,r){let i=ab(e.context,e.target),a=()=>{let t=e.records.get(i.id);return t||(t=_b(e.context,e.writeNodeFields,e.instance,i),e.records.set(i.id,t)),t},o={...e,target:i,nodeFields:a};if(t===`componentId`)return pb(o.context,o.target,n,r);let s=ft(t);if(s!==void 0)return function(e,t,n,r,i){let a=t.type===`INSTANCE`&&Object.hasOwn(t.componentPropertyAssignments,n)?u6(e,t,n,t.componentPropertyAssignments[n],i):null;return a?{guidPath:{guids:r},componentPropAssignments:[a]}:void 0}(o.context,o.target,s,n,r);let c=Ct(t),l=c===null?gb(t,o):bb(o,c);return l&&{guidPath:{guids:n},...l}}function Sb(e,t,n,r){let i=[],a=s_(e,n),o=new Map,s=new Map,c=n=>{let r=e.graph.getNode(n);if(!r||r.id!==t.id&&!Tg(e,n,t.id))return;let i=p3(e.graph,t,r,a);return i?{target:r,path:i}:void 0},l=(e,t)=>{let n=t||e.id;o.has(n)||o.set(n,c(n));let r=o.get(n);return r&&{target:r.target,path:[...r.path]}},u=a=>{if(a.type===`INSTANCE`&&at(a.instanceOverrides,(o,c,u)=>{let d=l(a,o);if(!d)return;let f=xb({context:e,instance:t,owner:a,target:d.target,value:u,records:s,writeNodeFields:r},c,d.path,n);f&&i.push(f)}),a.type===`INSTANCE`&&a.id!==t.id){let r=l(a,a.id),o=r?rb(e,t,a,n):[];r&&o.length>0&&i.push({guidPath:{guids:r.path},componentPropAssignments:o})}if(!sr(e.graph,a))for(let t of e.graph.getChildren(a.id))u(t)};return u(t),i}function Cb(e){let t=e.guidPath?.guids;return t?.length?t.map(({sessionID:e,localID:t})=>`${e}:${t}`).join(`/`):null}function wb(e){let t=typeof e==`object`&&e&&`defID`in e?e.defID:void 0;return JSON.stringify(t??e)}function Tb(e,t){let n=e.componentPropAssignments,r=t.componentPropAssignments;if(!Array.isArray(n)||!Array.isArray(r))return{};let i=new Map;for(let e of[...n,...r])i.set(wb(e),e);return{componentPropAssignments:[...i.values()]}}function Eb(e,t){let n=new Map;e.forEach((e,t)=>{let r=Cb(e);r&&n.set(r,t)});for(let r of t){let t=Cb(r),i=t?n.get(t)??-1:-1;i<0?(t&&n.set(t,e.length),e.push(r)):e[i]={...e[i],...r,...cf(e[i],r),...vd(e[i],r),...Tb(e[i],r)}}}var e8=new Set([...lr].map(e=>i_[e]));function t8(e){let t=e.effects.flatMap((e,t)=>e.type===`SHADER`&&e.shader?[{image:e.shader.image,index:t,visible:e.visible}]:[]);if(t.length===0)return e;let n=Cn(e).flatMap(n=>{let r=t.find(e=>e.image===n.image);return r?[{...n,baked:{index:r.index,visible:r.visible,opacity:e.opacity}}]:[]});return{...e,pluginData:ur(e,[...e.fills,...e.strokes],n,e.effects)}}function n8(e,t,n,r,i){let a=or(t);if(!a?.imageHash||!e.graph.images.has(a.imageHash)||!n.parentIndex)return null;let o=t.parentId?e.graph.getNode(t.parentId):void 0,s={guid:{sessionID:1,localID:i.value++},parentIndex:{guid:n.parentIndex.guid,position:_r(n.parentIndex.position,r())},type:`RECTANGLE`,name:t.name,visible:n.visible,locked:!0,opacity:n.opacity,phase:`CREATED`,size:n.size,transform:n.transform,fillPaints:[e.fillToKiwiPaint(a)],pluginData:bg(b([],y.shaderFrame,!0))};n.blendMode&&(s.blendMode=n.blendMode);let c=n.effects?.filter(e=>e8.has(e.type));return c?.length&&(s.effects=c),o&&o.layoutMode!==`NONE`&&(s.stackPositioning=`ABSOLUTE`),n.horizontalConstraint&&(s.horizontalConstraint=n.horizontalConstraint),n.verticalConstraint&&(s.verticalConstraint=n.verticalConstraint),e.serializeCornerRadii(t,s),r8(n,s),n.opacity=0,s}function r8(e,t){let n=!1;for(let r of[`variableConsumptionMap`,`parameterConsumptionMap`]){let i=e[r]?.entries,a=i?.filter(e=>e.variableField===`OPACITY`)??[];i&&a.length!==0&&(t[r]={entries:a},e[r]={...e[r],entries:i.filter(e=>e.variableField!==`OPACITY`)},n=!0)}n&&e.variableModeBySetMap&&(t.variableModeBySetMap=structuredClone(e.variableModeBySetMap))}var i8=new WeakMap;function a8(e,t,n){let r=e.orderKeys?.get(t.id);if(r)return r;let i=t.parentId;if(!i)return e.fractionalPosition(n);let a=e.graph.getNode(i);if(!a||a.type===`CANVAS`)return e.fractionalPosition(n);let o=i8.get(e);o||(o=new Map,i8.set(e,o));let s=o.get(i);if(!s){let t=e.graph.getChildren(i).filter(e=>!e.internalOnly),n=wr(t.map(e=>e.source.orderKey));s={keyById:new Map(t.map((e,t)=>[e.id,n[t]]))},o.set(i,s)}return s.keyById.get(t.id)??e.fractionalPosition(n)}var o8=new Set([`variableConsumptionMap`,`parameterConsumptionMap`]),s8=new Set([`colorVar`,`opacityVar`]),c8=new Set([`BOOLEAN`,`FLOAT`,`STRING`,`ALIAS`,`COLOR`,`SYMBOL_ID`,`TEXT_DATA`,`PROP_REF`]);function l8(e){return!!e&&typeof e==`object`&&!Array.isArray(e)}function u8(e){if(!l8(e))return!1;let t=e,n=t.variableData?.dataType;return typeof n==`string`&&c8.has(n)||!!t.variableData?.value?.propRefValue}function d8(e){if(!l8(e))return!1;let t=e;return t.variableData?.dataType===`PROP_REF`||!!t.variableData?.value?.propRefValue}function f8(e,t,n,r){if(!(e&&typeof e==`object`&&!Array.isArray(e)&&`entries`in e))return;let i=e.entries?.filter(r)??[];if(i.length!==0)return{entries:i.map(e=>Q(e,t,n))}}function p8(e,t){let n=e.__openPencilFigmaBlob;return t.add(n instanceof Uint8Array?n:new Uint8Array(Object.values(n??{})))}function m8(e,t){return e===`stackCounterAlignItems`&&t===`STRETCH`?`MIN`:(e===`stackJustify`||e===`stackPrimaryAlignItems`||e===`stackCounterAlign`||e===`stackCounterAlignItems`)&&t===`SPACE_EVENLY`?`SPACE_BETWEEN`:t}function Q(e,t,n={}){if(e instanceof Uint8Array)return e;if(Array.isArray(e))return e.map(e=>Q(e,t,n));if(!e||typeof e!=`object`)return e;if(`__openPencilFigmaBlob`in e)return p8(e,t);let r={};for(let[i,a]of Object.entries(e))if(!s8.has(i)||n.includePaintVariables){if(o8.has(i)){let e=f8(a,t,n,n.includeVariableMaps?u8:d8);e!==void 0&&(r[i]=e)}else r[i]=m8(i,Q(a,t,n))}return r}var h8=new Set([`pageType`,`derivedSymbolData`,`derivedSymbolDataLayoutVersion`,`sourceLibraryKey`,`minSize`,`maxSize`,`variableConsumptionMap`,`parameterConsumptionMap`]);function g8(e){return e.type!==`TEXT`||e.textPathData===null||(e.derivedTextGlyphs?.length??0)===0||e.textPathBox===null||e.strokeGeometry.length!==0?!1:e.strokes.length>0}function _8(e,t){let n=P(t);return Z(e.graph,t)&&`componentPropDefs`in n&&(n={...n},delete n.componentPropDefs),(g8(t)||t.type===`TEXT`&&t.textPathData!==null&&Cl(t).rawTransform===null&&(t.derivedTextGlyphs?.length??0)>0)&&(n={...n},delete n.strokeGeometry,delete n.derivedTextData),n}function v8(e,t,n){let r=Q(_8(e,t),e.blobs,{includePaintVariables:!0,includeVariableMaps:!0});for(let i of Object.keys(r))if(!h8.has(String(i))){if((i===`fillPaints`||i===`strokePaints`)&&t.source.id){let a=r[i],o=i===`fillPaints`?t.fills:t.strokes;n[i]=a?.map((n,r)=>{let a=`${i===`fillPaints`?`fills`:`strokes`}/${r}/color`,s=Eg(e,t,n,a),c=t.boundVariables[a]?o[r]:void 0;return c?{...s,color:e.safeColor(c.color),opacity:c.opacity}:s})}else i===`effects`&&t.source.id&&r.effects?n.effects=n_(e,t,r.effects,!0):i===`derivedTextData`&&t.source.id?n.derivedTextData=r.derivedTextData:i===`textDecorationFillPaints`&&t.source.id?n.textDecorationFillPaints=r.textDecorationFillPaints:i in n||(n[i]=r[i])}}function y8(e,t,n,r){if(t.type!==`INSTANCE`||!t.componentId)return;let i=K(e,Cg(e,t.componentId),r);if(i){let a={symbolID:i},o=[];t.source.fig.symbolOverrides.length>0&&on(o,Q(t.source.fig.symbolOverrides,e.blobs,{includePaintVariables:!0,includeVariableMaps:!0})),Eb(o,Sb(e,t,r,t=>_x(e,t)));let s=p3(e.graph,t,t,s_(e,r));if(s&&p6(e.graph,t,s,o),o.length>0&&(a.symbolOverrides=o),!Number.isFinite(t.componentScale)||t.componentScale<=0)throw Error(`Invalid instance uniform scale`);(t.componentScale!==1||t.source.fig.uniformScaleFactor!=null)&&(a.uniformScaleFactor=t.componentScale),n.symbolData=a}t.source.fig.componentPropAssignments.length>0&&!t.source.editedFields.includes(`componentPropertyAssignments`)&&(n.componentPropAssignments=Q(t.source.fig.componentPropAssignments,e.blobs,{includePaintVariables:!0,includeVariableMaps:!0}));let a=Q(t.source.fig.derivedSymbolData,e.blobs,{includePaintVariables:!0,includeVariableMaps:!0});n.derivedSymbolData=g3(e.graph,t,s_(e,r),a,t=>({size:nx(t),transform:rx(e,t),...f3(e.graph,t,t=>p8({__openPencilFigmaBlob:t},e.blobs))})),t.source.fig.derivedSymbolDataLayoutVersion!=null&&(n.derivedSymbolDataLayoutVersion=t.source.fig.derivedSymbolDataLayoutVersion)}function b8(e,t){if((e.type===`INSTANCE_SWAP`||e.type===`SLOT`)&&e.preferredValues?.length)return{instanceSwapValues:e.preferredValues.map(e=>{let n=t.graph.getNode(e);return{type:`COMPONENT`,key:n?.componentKey||n?.sourceLibraryKey||e}})};if(e.type===`VARIANT`&&e.variantOptions?.length)return{stringValues:[...e.variantOptions]}}function x8(e){let t=new Map;for(let n of e.getAllNodes())for(let e of n.componentPropertyDefinitions)t.has(e.id)||t.set(e.id,e);return t}function S8(e,t,n,r=!1){return n&&!(t in P(e))&&!r}function C8(e,t){let n=t.parentId?e.graph.getNode(t.parentId):void 0;if(t.type!==`COMPONENT`||n?.type!==`COMPONENT_SET`)return t.variantPropSpecs;let r=n.componentPropertyDefinitions.flatMap(e=>e.type===`VARIANT`&&Object.hasOwn(t.componentPropertyValues,e.name)?[{propDefId:e.id,value:t.componentPropertyValues[e.name]}]:[]),i=t.variantPropSpecs;return i.length===r.length&&r.every(e=>i.some(t=>t.propDefId===e.propDefId&&t.value===e.value))?i:r}function w8(e,t){if(!t.length)return;let n=e.parameterConsumptionMap,r=new Set(t.map(e=>e.componentPropNodeField)),i=(n?.entries??[]).filter(e=>!r.has(e.variableField??``)),a={VISIBLE:`BOOLEAN`,TEXT_DATA:`STRING`,OVERRIDDEN_SYMBOL_ID:`SYMBOL_ID`,SLOT_CONTENT_ID:`SLOT_CONTENT_ID`};for(let e of t)i.push({variableField:e.componentPropNodeField,variableData:{value:{propRefValue:{defId:e.defID}},dataType:`PROP_REF`,resolvedDataType:a[e.componentPropNodeField]}});e.parameterConsumptionMap={entries:i}}function T8(e,t,n,r){let i=function(e,t,n){let r=Z(e.graph,t);return r?v3(e,r).flatMap(r=>r.type===`VARIANT`?[]:[{id:y3(e,t,r.id,n),parentPropDefId:wg(e,r.id,n)}]):null}(e,t,r),a=i&&Z(e.graph,t);if(i&&a&&function(e,t,n){let r=e.nodeIdToGuid?.get(t.id),i=n.parentIndex?.guid;return!!r&&!!i&&r.sessionID===i.sessionID&&r.localID===i.localID}(e,a,n)){i.length>0&&(n.componentPropDefs=i);return}if(i&&a){n.componentPropDefs=v3(e,a).filter(e=>e.type!==`VARIANT`).map((t,n)=>E8(e,t,i[n]?.id,r));return}let o=t.type===`COMPONENT_SET`?v3(e,t):t.componentPropertyDefinitions,s=o.map(t=>E8(e,t,void 0,r));(o.length>t.componentPropertyDefinitions.length||S8(t,`componentPropDefs`,s.length>0))&&(n.componentPropDefs=s)}function E8(e,t,n,r){var i;let a={id:n??wg(e,t.id,r),name:t.name,type:(i=t.type)===`BOOLEAN`?`BOOL`:i,preferredValues:b8(t,e)};return t.type===`SLOT`?Object.assign(a,r6(t)):(a.initialValue=c6(t.type,t.defaultValue,e,r),a.varValue=l6(t.type,t.defaultValue,e,r)),t.description&&(a.description=t.description),a}function ex(e,t,n,r){t.componentKey&&(n.componentKey=t.componentKey),t.sourceLibraryKey&&(n.sourceLibraryKey=t.sourceLibraryKey);let i=t.publishId?G(t.publishId):null,a=t.overrideKey?G(t.overrideKey):null;i&&(n.publishID=i),a&&(n.overrideKey=a),t.sharedSymbolVersion&&(n.sharedSymbolVersion=t.sharedSymbolVersion),t.publishedVersion&&(n.publishedVersion=t.publishedVersion),(t.type===`COMPONENT_SET`||t.isPublishable)&&(n.isPublishable=t.isPublishable),(t.type===`COMPONENT`||t.isSymbolPublishable)&&(n.isSymbolPublishable=t.isSymbolPublishable),t.isExposedInstance&&(n.propsAreBubbled=!0),t.symbolDescription&&(n.symbolDescription=t.symbolDescription),t.symbolLinks.length>0&&(n.symbolLinks=structuredClone(t.symbolLinks)),T8(e,t,n,r);let o=t.componentPropertyReferences.map(n=>{var i;return{defID:function(e,t,n,r){return x3(e,c3(e.graph,t),n,r)}(e,t,n.propertyId,r),componentPropNodeField:(i=n.field)===`TEXT`?`TEXT_DATA`:i===`INSTANCE_SWAP`?`OVERRIDDEN_SYMBOL_ID`:i===`SLOT_CONTENT`?`SLOT_CONTENT_ID`:`VISIBLE`}}),s=o.filter(e=>e.componentPropNodeField!==`SLOT_CONTENT_ID`);S8(t,`componentPropRefs`,s.length>0)&&(n.componentPropRefs=s),w8(n,o);let c=de(Object.entries(t.componentPropertyAssignments).map(([n,i])=>u6(e,t,n,i,r))),l=[...c,...o6(t,c)];S8(t,`componentPropAssignments`,l.length>0,!!n.componentPropAssignments)&&(n.componentPropAssignments=l);let u=C8(e,t).map(t=>({propDefId:wg(e,t.propDefId,r),value:t.value}));S8(t,`variantPropSpecs`,u.length>0)&&(n.variantPropSpecs=u)}function tx(e){let t=Cl(e);return!!t.rawSize&&!!t.rawTransform}function nx(e){let{rawSize:t}=Cl(e);return t&&tx(e)?{...t}:{x:e.width,y:e.height}}function rx(e,t){let n=Cl(t).rawTransform;return n?{...n}:e.computeExportTransform(t)}function ix(e){let t=P(e);return`fillGeometry`in t||`strokeGeometry`in t}function ax(e){return`vectorData`in P(e)}var ox=new Set([`DROP_SHADOW`,`INNER_SHADOW`,`LAYER_BLUR`,`BACKGROUND_BLUR`,`FOREGROUND_BLUR`,`GLASS`,`NOISE`,`GRAIN`]);function sx(e,t,n){let r=t.source.fig.rawNodeFields.effects;if(!Array.isArray(r))return n;let i=Q({effects:r},e.blobs,{includePaintVariables:!0}).effects;if(!i)return n;let a=z(i);if(!a.includes(null))return n;let o=[],s=0;return i.forEach((e,t)=>{a[t]===null?o.push(e):s<n.length&&o.push(n[s++])}),o.concat(n.slice(s))}function cx(e){return!ix(e)&&!ax(e)?e:{...e,fillGeometry:ix(e)?[]:e.fillGeometry,strokeGeometry:ix(e)?[]:e.strokeGeometry,vectorNetwork:ax(e)?null:e.vectorNetwork}}function lx(e){let t=hs(e);return{type:gs(e),axis:t===`ROWS`?`Y`:`X`,visible:e.visible??!0,numSections:ps(e),offset:e.offset??0,sectionSize:e.sectionSize??(e.pattern===`GRID`?10:0),gutterSize:e.gutterSize??0,color:vs(e),pattern:t===`GRID`?`GRID`:`STRIPES`}}function ux(e,t,n){let r=t=>W(e,t);t.fillStyleId&&(n.styleIdForFill=r(t.fillStyleId)),t.strokeStyleId&&(n.styleIdForStrokeFill=r(t.strokeStyleId)),t.textStyleId&&(n.styleIdForText=r(t.textStyleId)),t.effectStyleId&&(n.styleIdForEffect=r(t.effectStyleId)),t.gridStyleId&&(n.styleIdForGrid=r(t.gridStyleId)),t.layoutGrids.length>0&&(n.layoutGrids=t.layoutGrids.map(lx)),t.guides.length>0&&(n.guides=rl(t.guides))}function dx(e,t,n){if(t.independentStrokeWeights&&(n.borderStrokeWeightsIndependent=!0,n.borderTopWeight=t.borderTopWeight,n.borderRightWeight=t.borderRightWeight,n.borderBottomWeight=t.borderBottomWeight,n.borderLeftWeight=t.borderLeftWeight),t.fills.length>0&&(n.fillPaints=q(e,t)),e.serializeCornerRadii(t,n),(t.type===`POLYGON`||t.type===`STAR`)&&(n.count=t.pointCount),t.type===`STAR`&&(n.starInnerScale=t.starInnerRadius),!function(e){let t=P(e).effects;return Array.isArray(t)&&t.some(e=>e&&typeof e==`object`&&`type`in e&&!ox.has(String(e.type)))}(t)){let r=sx(e,t,t.effects.length>0?r_(e,t):[]);r.length>0&&(n.effects=r)}t.type===`TEXT`&&w2(e,t,n),t.type!==`VECTOR`&&(n.frameMaskDisabled=!t.clipsContent),ux(e,t,n),t.horizontalConstraint!==`MIN`&&(n.horizontalConstraint=t.horizontalConstraint),t.verticalConstraint!==`MIN`&&(n.verticalConstraint=t.verticalConstraint),t.strokeCap!==`NONE`&&(n.strokeCap=t.strokeCap);let r=P(t);n.strokeJoin=t.strokeJoin,(t.strokeMiterLimit!==4||`miterLimit`in r)&&(n.miterLimit=t.strokeMiterLimit);let i=t.strokes.length===0?t.dashPattern:t.strokes[0].dashPattern??[];(i.length>0||`dashPattern`in r)&&(n.dashPattern=i),t.arcData&&(n.arcData={startingAngle:t.arcData.startingAngle,endingAngle:t.arcData.endingAngle,innerRadius:t.arcData.innerRadius}),t.autoRename||(n.autoRename=!1)}function fx(e,t){return e.textPathData!==null&&e.type===`TEXT`&&(e.derivedTextGlyphs?.length??0)>0?`TEXT_PATH`:ln(e)&&!d6(t,e)?`FRAME`:t.mapToFigmaType(e.type)}function px(e,t){let n=ab(e,t);return{...n,pluginData:e.pluginDataOverrides?.get(t.id)??n.pluginData}}function mx(e,t){return e.type===`INSTANCE`||d6(t,e)||t.writeChildren===!1?[]:t.graph.getChildren(e.id).filter(e=>!e.internalOnly&&e.sharedStyleType===null&&!hx(t.graph,e))}function hx(e,t){return t.deletedFrom.length>0&&nc(e).has(t.id)}function gx(e,t){if(e.strokes.length>0)t.strokeWeight=e.strokes[0].weight,t.strokeAlign=e.strokes[0].align;else{let n=P(e);(e.strokeWeight!==1||`strokeWeight`in n)&&(t.strokeWeight=e.strokeWeight),(e.strokeAlign!==`CENTER`||`strokeAlign`in n)&&(t.strokeAlign=e.strokeAlign)}e.locked&&(t.locked=!0)}function _x(e,t){let n=px(e,t),r={};return n.blendMode!==`PASS_THROUGH`&&(r.blendMode=n.blendMode),gx(n,r),dx({...e,fontDigestMap:void 0},n,r),e.serializeLayoutProps(n,r),cb(e,n,r),r}function vx(e,t,n,r,i){var a;let o=t8(px(i,e)),s=K(i,o.id,r)??{sessionID:1,localID:r.value++},c=t_(i,o),l=fx(o,i),u={guid:s,parentIndex:{guid:t,position:a8(i,o,n)},type:l,name:o.name,visible:o.visible,opacity:o.opacity,phase:`CREATED`,size:nx(o),transform:rx(i,o)};o.sharedStyleType&&(u.styleType=o.sharedStyleType),o.blendMode!==`PASS_THROUGH`&&(u.blendMode=o.blendMode),o.type===`GROUP`&&(u.resizeToFit=!0),gx(o,u),dx(i,o,u),ex(i,o,u,r),function(e,t,n,r){t.deletedFrom.length!==0&&(n.ancestorPathBeforeDeletion=t.deletedFrom.flatMap(t=>{let n=e.graph.getNode(t)?K(e,t,r):G(t);return n?[n]:[]}))}(i,o,u,r),y8(i,o,u,r),o.type===`COMPONENT_SET`&&(o.pluginData=b(o.pluginData,y.nodeType,o.type),function(e,t,n){n.isStateGroup=!0;let r=t.componentPropertyDefinitions.flatMap(n=>n.type===`VARIANT`?[{property:n.name,values:gi(e.graph,t,n)}]:[]);S8(t,`stateGroupPropertyValueOrders`,r.length>0)&&(n.stateGroupPropertyValueOrders=r)}(i,o,u)),o.type===`SPEC`&&(o.pluginData=b(o.pluginData,y.nodeType,o.type)),u.type===`CANVAS`&&(u.pageType=`DESIGN`),o.type===`BOOLEAN_OPERATION`&&(u.booleanOperation=(a=o.booleanOperation)===`EXCLUDE`?`XOR`:a??`UNION`),c.length>0&&(u.strokePaints=c),i.serializeLayoutProps(o,u),i.serializeGeometry(cx(o),u,i.blobs,e=>W(i,e)),i.serializeVariableBindings(o,u,i.graph,i.varIdToGuid),function(e){let t=e.parameterConsumptionMap?.entries??[],n=new Set(t.map(e=>e.variableField)),r=e.variableConsumptionMap?.entries??[];r.length&&(e.parameterConsumptionMap={entries:[...r.filter(e=>!n.has(e.variableField)),...t]})}(u),v8(i,o,u),dh(i,o,u,r),tg(i,o,u,r),function(e,t){let{timeline:n}=e;n&&(t.timelineDuration=BigInt(Math.round(n.duration*wm)),t.videoPlayback={...t.videoPlayback,autoplay:n.autoplay,mediaLoop:n.loop,muted:n.muted})}(o,u),cb(i,o,u),function(e){e.exportSettings.length!==0&&(ct(e.pluginData,sg)||!Array.isArray(wl(e,`exportSettings`)))&&(e.pluginData=b(e.pluginData,sg,e.exportSettings))}(o),function(e){e.pluginData=b(e.pluginData,lg,e.librarySource??void 0),e.pluginData=b(e.pluginData,cg,e.libraryLayerId??void 0)}(o),l1(o,u),a1(i,o,u,r),function(e,t){e.textPathBox&&(e.pluginData=b(e.pluginData,ug,t?void 0:e.textPathBox))}(o,tx(o));let d=bg(o.pluginData);d.length>0&&(u.pluginData=d),o.pluginRelaunchData.length>0&&(u.pluginRelaunchData=o.pluginRelaunchData.map(e=>({pluginID:e.pluginId,command:e.command,message:e.message,isDeleted:e.isDeleted})));let f=n8(i,o,u,()=>yx(i,o,n),r),p=[function(e,t,n){return d6(e,t)?s3(t.type)?.write(e,t,n)??null:null}(i,o,u)??u],m=mx(o,i);for(let e=0;e<m.length;e++)for(let t of i.sceneNodeToKiwi(m[e],s,e,r,i))p.push(t);return f&&p.push(f),p}function yx(e,t,n){let r=t.parentId?e.graph.getChildren(t.parentId).filter(e=>!e.internalOnly):[],i=r.findIndex(e=>e.id===t.id),a=i===-1?void 0:r[i+1];return a?a8(e,a,n+1):null}var bx={shapeText:()=>null,textDecorations:()=>[],fontStyleName:_1};function xx(e,t){let n=e.topLeftRadius>0||e.topRightRadius>0||e.bottomLeftRadius>0||e.bottomRightRadius>0;if(e.cornerRadius>0&&(t.cornerRadius=e.cornerRadius),n||e.independentCorners){let n=e.source.id?P(e)?.rectangleCornerRadiiIndependent:void 0;t.rectangleCornerRadiiIndependent=typeof n==`boolean`?n:e.independentCorners,t.rectangleTopLeftCornerRadius=e.topLeftRadius,t.rectangleTopRightCornerRadius=e.topRightRadius,t.rectangleBottomLeftCornerRadius=e.bottomLeftRadius,t.rectangleBottomRightCornerRadius=e.bottomRightRadius}(e.cornerSmoothing>0||`cornerSmoothing`in P(e))&&(t.cornerSmoothing=e.cornerSmoothing)}function Sx(e,t){e.paragraphSpacing!==0&&(t.paragraphSpacing=e.paragraphSpacing),e.paragraphIndent!==0&&(t.paragraphIndent=e.paragraphIndent),e.listSpacing!==0&&(t.listSpacing=e.listSpacing),e.hangingList&&(t.hangingList=!0)}function Cx(e,t,n,r,i,a){e.pluginData=b(e.pluginData,y.textDirection,e.textDirection),t.fontSize=e.fontSize,t.fontName={family:ai(e.fontFamily),style:y1(e,{},a.fontStyleName),postscript:``},t.textData=s2(e,mu,a.fontStyleName),e.fontVariations.length>0&&(t.fontVariations=e.fontVariations.map(r2)),e.opticalSizeFromFontSize||(t.detachOpticalSizeFromFontSize=!0);let o=e.textAutoResize,s=P(e);(!e.source.id||o!==`NONE`||`textAutoResize`in s)&&(t.textAutoResize=o),t.textAlignHorizontal=e.textAlignHorizontal,t.textAlignVertical=e.textAlignVertical,t.textUserLayoutVersion=4,t.textExplicitLayoutVersion=1,t.textBidiVersion=1,t.textDecorationSkipInk=e.textDecorationSkipInk,t.fontVariantCommonLigatures=!0,t.fontVariantContextualLigatures=!0,hl(t,e.fontFeatures),t.fontVersion=``,`emojiImageSet`in s||(t.emojiImageSet=`APPLE`),e.textCase!==`ORIGINAL`&&(t.textCase=e.textCase),e.textTruncation===`ENDING`&&(t.textTruncation=`ENDING`),e.maxLines!=null&&(t.maxLines=e.maxLines),Sx(e,t),r&&(t.derivedTextData=b2(e,{digestMap:r,blobs:i,shapeText:e=>a.shapeText(e),textDecorations:(e,t)=>a.textDecorations(e,t),fontStyleName:a.fontStyleName})),e.leadingTrim!==`NONE`&&(t.leadingTrim=e.leadingTrim),t.lineHeight=E1(e.lineHeight),t.letterSpacing=e0(e.letterSpacing),e.textDecoration!==`NONE`&&(t.textDecoration=e.textDecoration===`UNDERLINE`?`UNDERLINE`:`STRIKETHROUGH`),e.textDecorationStyle!==`SOLID`&&(t.textDecorationStyle=e.textDecorationStyle),e.textDecorationThickness!=null&&(t.textDecorationThickness={value:e.textDecorationThickness,units:`PIXELS`}),e.textUnderlineOffset!=null&&(t.textUnderlineOffset={value:e.textUnderlineOffset,units:`PIXELS`}),e.textDecorationFills.length>0&&(t.textDecorationFillPaints=e.textDecorationFills.map(mu))}function wx(e){return e===`HORIZONTAL`||e===`VERTICAL`||e===`NONE`?e:void 0}function Tx(e){return e===`FIXED`||e===`RESIZE_TO_FIT`||e===`RESIZE_TO_FIT_WITH_IMPLICIT_SIZE`?e:void 0}function Ex(e){return e===`SPACE_EVENLY`?`SPACE_BETWEEN`:e}function e5(e){return e===`SPACE_EVENLY`?`SPACE_BETWEEN`:e}function t5(e){let t=e5(e);return t===`STRETCH`?`MIN`:t}function n5(e,t,n){if(!e.parentId||e.layoutAlignSelf!==`AUTO`||e.layoutPositioning===`ABSOLUTE`)return;let r=n.getNode(e.parentId);r?.counterAxisAlign===`STRETCH`&&(r.layoutMode===`HORIZONTAL`||r.layoutMode===`VERTICAL`)&&(t.stackChildAlignSelf=`STRETCH`)}function r5(e,t,n,r){return e===void 0?r===(t??n??r)?void 0:r:e}function i5(e){return e.counterAxisSpacing??NaN}function a5(e,t){e.targetAspectRatio&&(t.targetAspectRatio={value:{...e.targetAspectRatio}}),(e.minWidth!=null||e.minHeight!=null)&&(t.minSize={value:{x:e.minWidth??0,y:e.minHeight??0}}),(e.maxWidth!=null||e.maxHeight!=null)&&(t.maxSize={value:{x:e.maxWidth??1/0,y:e.maxHeight??1/0}})}function o5(e){return e===`HUG`?`RESIZE_TO_FIT_WITH_IMPLICIT_SIZE`:`FIXED`}var s5=new Set([`layoutMode`,`primaryAxisSizing`,`counterAxisSizing`,`layoutGrow`,`layoutAlignSelf`,`layoutPositioning`]);function c5(e,t,n){(!e.source.fig.layout||e.source.editedFields.some(e=>s5.has(e)))&&(ib(n,e,`stackPrimarySizing`)&&(t.stackPrimarySizing=`FIXED`),ib(n,e,`stackCounterSizing`)&&(t.stackCounterSizing=`FIXED`))}function l5(e,t){let n={layoutMode:{stackMode:wx(e.layoutMode)},itemSpacing:{stackSpacing:e.itemSpacing},paddingLeft:{stackHorizontalPadding:e.paddingLeft},paddingRight:{stackPaddingRight:e.paddingRight},paddingTop:{stackVerticalPadding:e.paddingTop},paddingBottom:{stackPaddingBottom:e.paddingBottom},primaryAxisSizing:{stackPrimarySizing:o5(e.primaryAxisSizing)},counterAxisSizing:{stackCounterSizing:o5(e.counterAxisSizing)},primaryAxisAlign:{stackPrimaryAlignItems:Ex(e.primaryAxisAlign)},counterAxisAlign:{stackCounterAlignItems:t5(e.counterAxisAlign)},layoutGrow:{stackChildPrimaryGrow:e.layoutGrow},layoutAlignSelf:{stackChildAlignSelf:e.layoutAlignSelf},layoutPositioning:{stackPositioning:e.layoutPositioning},layoutWrap:{stackWrap:e.layoutWrap},counterAxisSpacing:{stackCounterSpacing:i5(e)},strokesIncludedInLayout:{bordersTakeSpace:e.strokesIncludedInLayout},itemReverseZIndex:{stackReverseZIndex:e.itemReverseZIndex}};for(let r of e.source.editedFields)r in n&&Object.assign(t,n[r]);e.source.editedFields.includes(`layoutDirection`)&&u5(e)}function u5(e){e.pluginData=b(e.pluginData,y.layoutDirection,e.layoutDirection)}function d5(e,t,n){e.source.id||u5(e),a5(e,t);let r=e.source.fig.layout;if(r){t.stackMode=wx(r.stackMode),t.stackSpacing=r.stackSpacing,t.stackPadding=r.stackPadding,t.stackPaddingRight=r5(r.stackPaddingRight,r.stackHorizontalPadding,r.stackPadding,e.paddingRight),t.stackPaddingBottom=r5(r.stackPaddingBottom,r.stackVerticalPadding,r.stackPadding,e.paddingBottom),t.stackCounterAlign=e5(r.stackCounterAlign),t.stackJustify=Ex(r.stackJustify),t.stackCounterAlignItems=t5(r.stackCounterAlignItems),t.stackPrimaryAlignItems=Ex(r.stackPrimaryAlignItems);let i=Tx(r.stackPrimarySizing);i&&(t.stackPrimarySizing=i);let a=Tx(r.stackCounterSizing);a&&(t.stackCounterSizing=a),t.stackVerticalPadding=r.stackVerticalPadding,t.stackHorizontalPadding=r.stackHorizontalPadding,t.stackWrap=r.stackWrap,t.stackPositioning=r.stackPositioning,t.stackChildPrimaryGrow=r.stackChildPrimaryGrow,t.stackChildAlignSelf=r.stackChildAlignSelf,t.stackCounterSpacing=r.stackCounterSpacing,t.bordersTakeSpace=r.bordersTakeSpace,r.stackReverseZIndex&&(t.stackReverseZIndex=!0),n5(e,t,n),l5(e,t),c5(e,t,n)}else e.layoutMode!==`NONE`&&e.layoutMode!==`GRID`&&(t.stackMode=e.layoutMode,t.stackSpacing=e.itemSpacing,t.stackVerticalPadding=e.paddingTop,t.stackHorizontalPadding=e.paddingLeft,t.stackPaddingBottom=e.paddingBottom,t.stackPaddingRight=e.paddingRight,t.stackPrimarySizing=o5(e.primaryAxisSizing),t.stackCounterSizing=o5(e.counterAxisSizing),t.stackPrimaryAlignItems=Ex(e.primaryAxisAlign),t.stackCounterAlignItems=t5(e.counterAxisAlign),e.layoutWrap===`WRAP`&&(t.stackWrap=`WRAP`),(e.counterAxisSpacing===null||e.counterAxisSpacing>0)&&(t.stackCounterSpacing=i5(e)),t.bordersTakeSpace=e.strokesIncludedInLayout),e.itemReverseZIndex&&(t.stackReverseZIndex=!0),e.layoutPositioning===`ABSOLUTE`&&(t.stackPositioning=`ABSOLUTE`),e.layoutGrow>0&&(t.stackChildPrimaryGrow=e.layoutGrow),e.layoutAlignSelf===`AUTO`?n5(e,t,n):t.stackChildAlignSelf=e.layoutAlignSelf,c5(e,t,n)}function f5(e,t,n,r){e.isMask&&(t.mask=!0,t.maskType=e.maskType===`VECTOR`?`OUTLINE`:e.maskType,e.maskIsOutline&&(t.maskIsOutline=!0));let i=e.type===`VECTOR`?e.vectorNetwork:null,{table:a,styleToId:o,regionStyleIds:s}=i?_0(i,r):{table:[],styleToId:void 0,regionStyleIds:[]},c={};if(i&&(c.vectorNetworkBlob=n.add(v0(i,o,s)),c.normalizedSize={x:e.width,y:e.height}),e.fillGeometry.length>0){let r=e.fillGeometry.length===s.length;t.fillGeometry=e.fillGeometry.map((e,t)=>{let i=n.add(e.commandsBlob),a=r?s[t]:0;return{windingRule:x0(e.windingRule),commandsBlob:i,...a?{styleID:a}:{}}})}a.length>0&&(c.styleOverrideTable=a),Object.keys(c).length>0&&(t.vectorData=c),e.strokeGeometry.length>0&&(t.strokeGeometry=e.strokeGeometry.map(e=>({windingRule:x0(e.windingRule),commandsBlob:n.add(e.commandsBlob)})))}function p5(e,t,n,r){let i=ep(e,n,r),a={};for(let[t,i]of Object.entries(e.boundVariables))n.variables.get(i)&&(a[t]=k(r?.get(i)??A(i)));if(e.pluginData=b(e.pluginData,y.boundVariables,Object.keys(a).length>0?a:void 0),i.length>0){t.variableConsumptionMap={entries:i};let n=cf(P(e),{parameterConsumptionMap:{entries:i}}),r=t.parameterConsumptionMap;Object.assign(t,r?cf(n,{parameterConsumptionMap:r}):n)}}function m5(e,t,n,r,i,a,o={}){let{nodeIdToGuid:s,fontDigestMap:c,varIdToGuid:l,assignedGuidValues:u,runtime:d=bx,componentPropertyDefinitionsById:f=x8(i),modeIdToGuid:p,propertyIdToGuid:m=new Map,propertyCopyGuids:ee=new Map,slotContentRecords:h,keyframeRecords:te,pluginDataOverrides:ne,recordOwners:re,orderKeys:g,writeChildren:ie}=o;return vx(e,t,n,r,{graph:i,blobs:a,nodeIdToGuid:s,assignedGuidValues:u,fontDigestMap:c,varIdToGuid:l,modeIdToGuid:p,componentPropertyDefinitionsById:f,propertyIdToGuid:m,propertyCopyGuids:ee,slotContentRecords:h,keyframeRecords:te,pluginDataOverrides:ne,recordOwners:re,orderKeys:g,writeChildren:ie,fractionalPosition:gr,mapToFigmaType:_c,fillToKiwiPaint:mu,safeColor:lu,computeExportTransform:vc,serializeCornerRadii:xx,serializeTextProps:(e,t,n,r,i)=>Cx(e,t,n,r,i,d),serializeLayoutProps:(e,t)=>d5(e,t,i),serializeGeometry:f5,serializeVariableBindings:p5,sceneNodeToKiwi:vx})}var h5={m00:1,m01:0,m02:0,m10:0,m11:1,m12:0};function g5(e,t=`display-p3`){return{guid:e,type:`DOCUMENT`,name:`Document`,visible:!0,opacity:1,phase:`CREATED`,transform:{...h5},strokeWeight:1,strokeAlign:`CENTER`,strokeJoin:`MITER`,documentColorProfile:t===`display-p3`?`DISPLAY_P3`:`SRGB`}}function _5(e,t,n,r,i){return{guid:e,parentIndex:{guid:t,position:n},type:`CANVAS`,name:r,visible:!0,opacity:1,phase:`CREATED`,transform:{...h5},strokeWeight:1,strokeAlign:`CENTER`,strokeJoin:`MITER`,pageType:`DESIGN`,...i}}var v5={add:`ADDITION`,subtract:`SUBTRACTION`,multiply:`MULTIPLY`,divide:`DIVIDE`,negate:`NEGATE`,equal:`EQUALS`,notEqual:`NOT_EQUAL`,less:`LESS_THAN`,lessOrEqual:`LESS_THAN_OR_EQUAL`,greater:`GREATER_THAN`,greaterOrEqual:`GREATER_THAN_OR_EQUAL`,and:`AND`,or:`OR`,not:`NOT`,text:`STRINGIFY`,truthy:`IS_TRUTHY`,if:`TERNARY`},y5=hn(v5);function b5(e){return v5[e]}function x5(e){return e===void 0?void 0:y5[e]}var{token:S5,modeConditions:C5,modeAttribute:w5,libraryModes:T5}=y;function E5(e){return le(e,[S5,C5,w5,T5])}function e7(e){return ui(e)?void 0:e}function t7(e,t){let n=U(e,S5)??{},r=Object.entries(n.expressions??{}).filter(([e,n])=>{if(!Object.hasOwn(t,e))return!1;let r=t[e];return typeof r!=`number`||function(e,t){return t!==void 0&&Math.fround(e)===Math.fround(t)}(r,n.resolved)});return{unit:n.unit,expressions:e7(Object.fromEntries(r))}}function n7(e){return U(e,C5)??{}}function r7(e){return U(e,w5)}function i7(e){return U(e,T5)??{}}function a7(e,t){let n={unit:e.unit,expressions:e7(er(e.expressions??{},(e,n)=>t(n)))};if(n.unit||n.expressions)return Ce(S5,n)}var o7=e=>an.includes(e),s7=e=>rn.includes(e);function c7(e){let t=e.variableScopes?.filter(o7),n=E5(yg(e)),r={description:e.description??e.symbolDescription??``,hiddenFromPublishing:e.isPublishable===!1,scopes:t?.length?t:void 0,codeSyntax:function(e){let t=(e.codeSyntax?.entries??[]).flatMap(({platform:e,value:t})=>s7(e)&&t?[[e,t]]:[]);return t.length>0?Object.fromEntries(t):void 0}(e),pluginData:n.length>0?n:void 0};return typeof e.key==`string`&&(r.key=e.key),typeof e.version==`string`&&(r.version=e.version),r}function l7(e,t){let n=Object.entries(e.codeSyntax??{}).flatMap(([e,t])=>t?[{platform:e,value:t}]:[]),r=a7(e,t),i={isPublishable:!e.hiddenFromPublishing,variableScopes:e.scopes?.length?e.scopes:[`ALL_SCOPES`],pluginData:d7([...E5(e.pluginData??[]),...r?[r]:[]])};return e.description&&(i.description=e.description,i.symbolDescription=e.description),n.length>0&&(i.codeSyntax={entries:n}),i}function u7(e,t){let n=function(e,t){let n=e.modes.flatMap(e=>e.condition?[[t(e.modeId),e.condition]]:[]);return n.length>0?Ce(C5,Object.fromEntries(n)):void 0}(e,t),r=e.modeAttribute?Ce(w5,e.modeAttribute):void 0,i=function(e,t){let n=e.modes.flatMap(e=>e.libraryModeId?[[t(e.modeId),e.libraryModeId]]:[]);return n.length>0?Ce(T5,Object.fromEntries(n)):void 0}(e,t);return d7([...E5(e.pluginData??[]),...n?[n]:[],...r?[r]:[],...i?[i]:[]])}function d7(e){return e?.length?bg(e):void 0}var f7=p({sessionID:m(l(),ee(),ae(0)),localID:m(l(),ee(),ae(0))}),p7=p({guid:v(f7),assetRef:v(p({key:o(),version:v(o())}))}),$=f(()=>p({dataType:v(o()),resolvedDataType:v(o()),value:v(p({alias:v(p7),mapValue:v(p({values:v(_(p({key:v(o()),guidKey:v(f7),value:v($)})))})),colorArrayValue:v(p({colors:v(_($))})),fontStyleValue:v(p({asString:v($),asFloat:v($),asVariations:v($)})),boolValue:v(g()),floatValue:v(l()),textValue:v(o()),colorValue:v(p({r:l(),g:l(),b:l(),a:l()})),expressionValue:v(p({expressionFunction:o(),expressionArguments:v(_($))}))}))}));function m7(e,t,n=e=>e){let r=0,i=0,a=e=>{let o=e.value;if(!o)return;o.alias&&=t(o.alias,r++)??o.alias;let s=[...o.expressionValue?.expressionArguments??[],...o.colorArrayValue?.colors??[],o.fontStyleValue?.asString,o.fontStyleValue?.asFloat,o.fontStyleValue?.asVariations];for(let e of o.mapValue?.values??[])e.guidKey&&=n(e.guidKey,i++),s.push(e.value);for(let e of s)e&&a(e)};a(e)}function h7(e){let t=u($,structuredClone(e));if(t.dataType!==`EXPRESSION`||!t.value?.expressionValue)throw Error(`Invalid unsupported variable expression`);return t}function g7(e){if(!e||typeof e!=`object`)return!1;let t=e;return typeof t.r==`number`&&typeof t.g==`number`&&typeof t.b==`number`&&typeof t.a==`number`}function _7(e){let t=e.source.fig.rawNodeFields.backgroundPaints,n=Array.isArray(t)?R(t):function(e){let t=e.source.fig.rawNodeFields.backgroundColor;return[{type:`SOLID`,color:g7(t)?structuredClone(t):{...ni},opacity:1,visible:!0,blendMode:`NORMAL`}]}(e);return Object.freeze(cn(n))}function v7(e){let t=e&&_7(e).find(e=>e.visible&&e.type===`SOLID`);return t?{...t.color,a:t.color.a*t.opacity}:{...ni}}function y7(e,t){let n=structuredClone(e.source.fig.rawNodeFields);return n.backgroundPaints=t.map(e=>mu(e)),t[0]&&(n.backgroundColor=structuredClone(t[0].color)),{...structuredClone(e.source),fig:{...structuredClone(e.source.fig),rawNodeFields:n}}}export{iy as $,us as $t,yg as A,E5 as At,ym as B,D as Bt,gp as C,T3 as Ct,ad as D,l7 as Dt,od as E,B as Et,x5 as F,vs as Ft,Cc as G,os as Gt,v_ as H,O as Ht,s3 as I,ps as It,bg as J,da as Jt,cv as K,_a as Kt,nl as L,hs as Lt,b5 as M,nc as Mt,d3 as N,_s as Nt,pf as O,_d as Ot,E3 as P,gs as Pt,h_ as Q,ls as Qt,_y as R,ws as Rt,w3 as S,C3 as St,fd as T,wf as Tt,_5 as U,A as Ut,L as V,k as Vt,g5 as W,C as Wt,z as X,xa as Xt,cf as Y,as as Yt,tm as Z,bo as Zt,x8 as _,b3 as _t,Sc as a,bp as at,u7 as b,lf as bt,h6 as c,r7 as ct,Ed as d,c7 as dt,cs as en,rp as et,m1 as f,t7 as ft,t6 as g,lu as gt,d1 as h,ap as ht,bx as i,s6 as it,dy as j,hc as jt,rl as k,ru as kt,u1 as l,n7 as lt,cb as m,J as mt,v7 as n,ns as nn,G as nt,y6 as o,wl as ot,g1 as p,Cv as pt,m7 as q,ba as qt,y7 as r,is as rn,fh as rt,pp as s,i7 as st,_7 as t,ts as tn,ip as tt,S6 as u,U as ut,uf as v,m5 as vt,_p as w,h7 as wt,f1 as x,S3 as xt,F as y,wc as yt,hx as z,Cs as zt};