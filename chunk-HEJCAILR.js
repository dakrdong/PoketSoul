var wf=Object.defineProperty;var zg=(i,t,e)=>t in i?wf(i,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[t]=e;var hS=(i,t)=>{for(var e in t)wf(i,e,{get:t[e],enumerable:!0})};var al=(i,t,e)=>zg(i,typeof t!="symbol"?t+"":t,e);var Tf=class extends Set{constructor(){super(...arguments);al(this,"stick",null);al(this,"charging",!1)}clear(){super.clear(),this.stick=null,this.charging=!1}steer(e,n){let s=Math.hypot(e,n);if(s<.16){this.stick=null;return}Math.abs(e)<s*.16&&(e=0),Math.abs(n)<s*.16&&(n=0);let r=Math.hypot(e,n);this.stick={x:e/r,y:n/r,run:s>=(this.stick?.run?.59:.73)}}has(e){if(super.has(e))return!0;if(e==="KeyY")return this.charging;let n=this.stick;if(!n)return!1;switch(e){case"ShiftLeft":return n.run;case"KeyW":return n.y<0;case"KeyA":return n.x<0;case"KeyS":return n.y>0;case"KeyD":return n.x>0;default:return!1}}};function Io(i){return i.stick??{x:Number(i.has("KeyD")||i.has("ArrowRight"))-Number(i.has("KeyA")||i.has("ArrowLeft")),y:Number(i.has("KeyS")||i.has("ArrowDown"))-Number(i.has("KeyW")||i.has("ArrowUp"))}}function Po(i,t,e){let n=Math.atan2(t,e),s=Math.PI/4;return i.stick?n:Math.round(n/s)*s}var pS=[10,12.45,14.9,17.25,19.95],Vg=.18,Af=.57,Hg=.29,Gg=.82,Lo=Vg+Hg+Gg,Ef=Lo+4*Af,Wg=i=>i?.giant?i.growing?i.clock.time:Ef+1:0;function cl(i){let t=Math.min(1,Math.max(0,(Wg(i)-Lo)/(Ef-Lo)));return 9.5+(19-9.5)*t}var ll=Array.from({length:12},(i,t)=>{let e=t>=8,n=(e?(t-8)*2+.5:t)*Math.PI/4,s=Math.sin(n),r=Math.cos(n),o=e?16.22:11.35;return{x:o*s,z:o*r,s,c:r,a:n,half:e?.84:1.55,depth:e?.84:.55,height:e?3.65:2.43,pillar:e,ready:Lo+(e?2*Af:0)}});function Di(i,t,e,n,s=0){let r=null;for(let o of ll){let{s:a,c}=o,l=i-o.x,h=t-o.z,u=l*c-h*a,d=l*a+h*c,f=e*c-n*a,m=e*a+n*c,x=o.half+s,g=o.depth+s;if(Math.abs(u)>=x&&u*f>=0||Math.abs(d)>=g&&d*m>=0)continue;let p=f?(-Math.sign(f)*x-u)/f:-1/0,b=m?(-Math.sign(m)*g-d)/m:-1/0,v=Math.max(p,b);if(v>1||r&&v>=r.t)continue;if(v<0){s===0&&(r={wall:o,t:0,nx:0,nz:0});continue}if(Math.abs(u+f*v)>x+1e-7||Math.abs(d+m*v)>g+1e-7)continue;let _=p>b,w=-Math.sign(_?f:m);r={wall:o,t:v,nx:w*(_?c:a),nz:w*(_?-a:c)}}return r}function pn(i,t){return Di(i.x,i.z,t.x-i.x,t.z-i.z)}function Do(i,t,e,n=.38){for(let s=0;s<3;s++){let r=Di(i.x,i.z,t,e,n);if(!r)return i.x+=t,i.z+=e,s>0;let{t:o,nx:a,nz:c}=r;i.x+=o*t+a*1e-5,i.z+=o*e+c*1e-5;let l=t*a+e*c;t=(t-l*a)*(1-o),e=(e-l*c)*(1-o)}return!0}var fi=1.77;function ki(i,t){let e=i.x*t.x+i.z*t.z,n=Math.max(0,-e+Math.sqrt(Math.max(0,e*e+17.05**2-i.x*i.x-i.z*i.z))),s=Di(i.x,i.z,t.x*n,t.z*n,fi);return s?Math.max(0,s.t*n-1e-4):n}function hl(i,t){if(!i.giant||!t)return t;let e=i.boss.yaw,n=Math.sign(t);return n*Math.min(Math.abs(t),ki(i.origin,{x:n*Math.sin(e),z:n*Math.cos(e)}))}var pd=0,fh=1,md=2;var dh=1,Da=2,On=3,Mn=0,We=1,hn=2,ri=0,Vi=1,ph=2,mh=3,gh=4,gd=5,yi=100,xd=101,_d=102,vd=103,yd=104,Md=200,bd=201,Sd=202,wd=203,ca=204,la=205,Td=206,Ad=207,Ed=208,Cd=209,Rd=210,Id=211,Pd=212,Ld=213,Dd=214,ka=0,Ua=1,Na=2,Hi=3,Fa=4,Oa=5,Ba=6,za=7,Va=0,kd=1,Ud=2,oi=0,Nd=1,Fd=2,Od=3,Bd=4,zd=5,Vd=6,Hd=7,Vl="attached",Gd="detached",xh=300,Ji=301,ji=302,Ha=303,Ga=304,no=306,Mi=1e3,Ln=1001,As=1002,_e=1003,Wa=1004;var Qi=1005;var Me=1006,Xs=1007;var wn=1008;var rn=1009,_h=1010,vh=1011,qs=1012,Xa=1013,Ti=1014,un=1015,Bn=1016,qa=1017,Ya=1018,Ys=1020,yh=35902,Mh=35899,bh=1021,Sh=1022,Xe=1023,Es=1026,Zs=1027,Za=1028,Ka=1029,wh=1030,$a=1031;var Ja=1033,io=33776,so=33777,ro=33778,oo=33779,ja=35840,Qa=35841,tc=35842,ec=35843,nc=36196,ic=37492,sc=37496,rc=37808,oc=37809,ac=37810,cc=37811,lc=37812,hc=37813,uc=37814,fc=37815,dc=37816,pc=37817,mc=37818,gc=37819,xc=37820,_c=37821,vc=36492,yc=36494,Mc=36495,bc=36283,Sc=36284,wc=36285,Tc=36286;var Gi=2300,Wi=2301,aa=2302,Hl=2400,Gl=2401,Wl=2402,Wd=2500;var Th=0,ao=1,Ks=2,Xd=3200,qd=3201;var Ac=0,Yd=1,ai="",Ae="srgb",Ue="srgb-linear",Sr="linear",ce="srgb";var Bi=7680;var Xl=519,Zd=512,Kd=513,$d=514,Ah=515,Jd=516,jd=517,Qd=518,tp=519,ha=35044,Xg=35048;var Eh="300 es",vn=2e3,wr=2001;var jn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,t);t.target=null}}},Ne=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Cf=1234567,vr=Math.PI/180,Xi=180/Math.PI;function ln(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Ne[i&255]+Ne[i>>8&255]+Ne[i>>16&255]+Ne[i>>24&255]+"-"+Ne[t&255]+Ne[t>>8&255]+"-"+Ne[t>>16&15|64]+Ne[t>>24&255]+"-"+Ne[e&63|128]+Ne[e>>8&255]+"-"+Ne[e>>16&255]+Ne[e>>24&255]+Ne[n&255]+Ne[n>>8&255]+Ne[n>>16&255]+Ne[n>>24&255]).toLowerCase()}function $t(i,t,e){return Math.max(t,Math.min(e,i))}function Ch(i,t){return(i%t+t)%t}function qg(i,t,e,n,s){return n+(i-t)*(s-n)/(e-t)}function Yg(i,t,e){return i!==t?(e-i)/(t-i):0}function yr(i,t,e){return(1-e)*i+e*t}function Zg(i,t,e,n){return yr(i,t,1-Math.exp(-e*n))}function Kg(i,t=1){return t-Math.abs(Ch(i,t*2)-t)}function $g(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*(3-2*i))}function Jg(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*i*(i*(i*6-15)+10))}function jg(i,t){return i+Math.floor(Math.random()*(t-i+1))}function Qg(i,t){return i+Math.random()*(t-i)}function t0(i){return i*(.5-Math.random())}function e0(i){i!==void 0&&(Cf=i);let t=Cf+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function n0(i){return i*vr}function i0(i){return i*Xi}function s0(i){return(i&i-1)===0&&i!==0}function r0(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function o0(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function a0(i,t,e,n,s){let r=Math.cos,o=Math.sin,a=r(e/2),c=o(e/2),l=r((t+n)/2),h=o((t+n)/2),u=r((t-n)/2),d=o((t-n)/2),f=r((n-t)/2),m=o((n-t)/2);switch(s){case"XYX":i.set(a*h,c*u,c*d,a*l);break;case"YZY":i.set(c*d,a*h,c*u,a*l);break;case"ZXZ":i.set(c*u,c*d,a*h,a*l);break;case"XZX":i.set(a*h,c*m,c*f,a*l);break;case"YXY":i.set(c*f,a*h,c*m,a*l);break;case"ZYZ":i.set(c*m,c*f,a*h,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function _n(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function ae(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var ct={DEG2RAD:vr,RAD2DEG:Xi,generateUUID:ln,clamp:$t,euclideanModulo:Ch,mapLinear:qg,inverseLerp:Yg,lerp:yr,damp:Zg,pingpong:Kg,smoothstep:$g,smootherstep:Jg,randInt:jg,randFloat:Qg,randFloatSpread:t0,seededRandom:e0,degToRad:n0,radToDeg:i0,isPowerOfTwo:s0,ceilPowerOfTwo:r0,floorPowerOfTwo:o0,setQuaternionFromProperEuler:a0,normalize:ae,denormalize:_n},ut=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=$t(this.x,t.x,e.x),this.y=$t(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=$t(this.x,t,e),this.y=$t(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar($t(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos($t(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*s+t.x,this.y=r*s+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},ie=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,o,a){let c=n[s+0],l=n[s+1],h=n[s+2],u=n[s+3],d=r[o+0],f=r[o+1],m=r[o+2],x=r[o+3];if(a===0){t[e+0]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u;return}if(a===1){t[e+0]=d,t[e+1]=f,t[e+2]=m,t[e+3]=x;return}if(u!==x||c!==d||l!==f||h!==m){let g=1-a,p=c*d+l*f+h*m+u*x,b=p>=0?1:-1,v=1-p*p;if(v>Number.EPSILON){let w=Math.sqrt(v),A=Math.atan2(w,p*b);g=Math.sin(g*A)/w,a=Math.sin(a*A)/w}let _=a*b;if(c=c*g+d*_,l=l*g+f*_,h=h*g+m*_,u=u*g+x*_,g===1-a){let w=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=w,l*=w,h*=w,u*=w}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,s,r,o){let a=n[s],c=n[s+1],l=n[s+2],h=n[s+3],u=r[o],d=r[o+1],f=r[o+2],m=r[o+3];return t[e]=a*m+h*u+c*f-l*d,t[e+1]=c*m+h*d+l*u-a*f,t[e+2]=l*m+h*f+a*d-c*u,t[e+3]=h*m-a*u-c*d-l*f,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,o=t._order,a=Math.cos,c=Math.sin,l=a(n/2),h=a(s/2),u=a(r/2),d=c(n/2),f=c(s/2),m=c(r/2);switch(o){case"XYZ":this._x=d*h*u+l*f*m,this._y=l*f*u-d*h*m,this._z=l*h*m+d*f*u,this._w=l*h*u-d*f*m;break;case"YXZ":this._x=d*h*u+l*f*m,this._y=l*f*u-d*h*m,this._z=l*h*m-d*f*u,this._w=l*h*u+d*f*m;break;case"ZXY":this._x=d*h*u-l*f*m,this._y=l*f*u+d*h*m,this._z=l*h*m+d*f*u,this._w=l*h*u-d*f*m;break;case"ZYX":this._x=d*h*u-l*f*m,this._y=l*f*u+d*h*m,this._z=l*h*m-d*f*u,this._w=l*h*u+d*f*m;break;case"YZX":this._x=d*h*u+l*f*m,this._y=l*f*u+d*h*m,this._z=l*h*m-d*f*u,this._w=l*h*u-d*f*m;break;case"XZY":this._x=d*h*u-l*f*m,this._y=l*f*u-d*h*m,this._z=l*h*m+d*f*u,this._w=l*h*u+d*f*m;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],o=e[1],a=e[5],c=e[9],l=e[2],h=e[6],u=e[10],d=n+a+u;if(d>0){let f=.5/Math.sqrt(d+1);this._w=.25/f,this._x=(h-c)*f,this._y=(r-l)*f,this._z=(o-s)*f}else if(n>a&&n>u){let f=2*Math.sqrt(1+n-a-u);this._w=(h-c)/f,this._x=.25*f,this._y=(s+o)/f,this._z=(r+l)/f}else if(a>u){let f=2*Math.sqrt(1+a-n-u);this._w=(r-l)/f,this._x=(s+o)/f,this._y=.25*f,this._z=(c+h)/f}else{let f=2*Math.sqrt(1+u-n-a);this._w=(o-s)/f,this._x=(r+l)/f,this._y=(c+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs($t(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,o=t._w,a=e._x,c=e._y,l=e._z,h=e._w;return this._x=n*h+o*a+s*l-r*c,this._y=s*h+o*c+r*a-n*l,this._z=r*h+o*l+n*c-s*a,this._w=o*h-n*a-s*c-r*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,s=this._y,r=this._z,o=this._w,a=o*t._w+n*t._x+s*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=n,this._y=s,this._z=r,this;let c=1-a*a;if(c<=Number.EPSILON){let f=1-e;return this._w=f*o+e*this._w,this._x=f*n+e*this._x,this._y=f*s+e*this._y,this._z=f*r+e*this._z,this.normalize(),this}let l=Math.sqrt(c),h=Math.atan2(l,a),u=Math.sin((1-e)*h)/l,d=Math.sin(e*h)/l;return this._w=o*u+this._w*d,this._x=n*u+this._x*d,this._y=s*u+this._y*d,this._z=r*u+this._z*d,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},R=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Rf.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Rf.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,o=t.y,a=t.z,c=t.w,l=2*(o*s-a*n),h=2*(a*e-r*s),u=2*(r*n-o*e);return this.x=e+c*l+o*u-a*h,this.y=n+c*h+a*l-r*u,this.z=s+c*u+r*h-o*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=$t(this.x,t.x,e.x),this.y=$t(this.y,t.y,e.y),this.z=$t(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=$t(this.x,t,e),this.y=$t(this.y,t,e),this.z=$t(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar($t(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,o=e.x,a=e.y,c=e.z;return this.x=s*c-r*a,this.y=r*o-n*c,this.z=n*a-s*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return ul.copy(this).projectOnVector(t),this.sub(ul)}reflect(t){return this.sub(ul.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos($t(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},ul=new R,Rf=new ie,Yt=class i{constructor(t,e,n,s,r,o,a,c,l){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,c,l)}set(t,e,n,s,r,o,a,c,l){let h=this.elements;return h[0]=t,h[1]=s,h[2]=a,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=o,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[3],c=n[6],l=n[1],h=n[4],u=n[7],d=n[2],f=n[5],m=n[8],x=s[0],g=s[3],p=s[6],b=s[1],v=s[4],_=s[7],w=s[2],A=s[5],C=s[8];return r[0]=o*x+a*b+c*w,r[3]=o*g+a*v+c*A,r[6]=o*p+a*_+c*C,r[1]=l*x+h*b+u*w,r[4]=l*g+h*v+u*A,r[7]=l*p+h*_+u*C,r[2]=d*x+f*b+m*w,r[5]=d*g+f*v+m*A,r[8]=d*p+f*_+m*C,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8];return e*o*h-e*a*l-n*r*h+n*a*c+s*r*l-s*o*c}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],u=h*o-a*l,d=a*c-h*r,f=l*r-o*c,m=e*u+n*d+s*f;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/m;return t[0]=u*x,t[1]=(s*l-h*n)*x,t[2]=(a*n-s*o)*x,t[3]=d*x,t[4]=(h*e-s*c)*x,t[5]=(s*r-a*e)*x,t[6]=f*x,t[7]=(n*c-l*e)*x,t[8]=(o*e-n*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,o,a){let c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*o+l*a)+o+t,-s*l,s*c,-s*(-l*o+c*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(fl.makeScale(t,e)),this}rotate(t){return this.premultiply(fl.makeRotation(-t)),this}translate(t,e){return this.premultiply(fl.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},fl=new Yt;function Rh(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function Cs(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function ep(){let i=Cs("canvas");return i.style.display="block",i}var If={};function Rs(i){i in If||(If[i]=!0,console.warn(i))}function np(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var Pf=new Yt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Lf=new Yt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function c0(){let i={enabled:!0,workingColorSpace:Ue,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===ce&&(s.r=Jn(s.r),s.g=Jn(s.g),s.b=Jn(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===ce&&(s.r=Ts(s.r),s.g=Ts(s.g),s.b=Ts(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===ai?Sr:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(s,r){return Rs("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(s,r)},toWorkingColorSpace:function(s,r){return Rs("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(s,r)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Ue]:{primaries:t,whitePoint:n,transfer:Sr,toXYZ:Pf,fromXYZ:Lf,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ae},outputColorSpaceConfig:{drawingBufferColorSpace:Ae}},[Ae]:{primaries:t,whitePoint:n,transfer:ce,toXYZ:Pf,fromXYZ:Lf,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ae}}}),i}var te=c0();function Jn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Ts(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var us,ua=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{us===void 0&&(us=Cs("canvas")),us.width=t.width,us.height=t.height;let s=us.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=us}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Cs("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=Jn(r[o]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Jn(e[n]/255)*255):e[n]=Jn(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},l0=0,Is=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:l0++}),this.uuid=ln(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(dl(s[o].image)):r.push(dl(s[o]))}else r=dl(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function dl(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?ua.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var h0=0,pl=new R,De=class i extends jn{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=Ln,s=Ln,r=Me,o=wn,a=Xe,c=rn,l=i.DEFAULT_ANISOTROPY,h=ai){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:h0++}),this.uuid=ln(),this.name="",this.source=new Is(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new ut(0,0),this.repeat=new ut(1,1),this.center=new ut(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Yt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(pl).x}get height(){return this.source.getSize(pl).y}get depth(){return this.source.getSize(pl).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==xh)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Mi:t.x=t.x-Math.floor(t.x);break;case Ln:t.x=t.x<0?0:1;break;case As:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Mi:t.y=t.y-Math.floor(t.y);break;case Ln:t.y=t.y<0?0:1;break;case As:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};De.DEFAULT_IMAGE=null;De.DEFAULT_MAPPING=xh;De.DEFAULT_ANISOTROPY=1;var Jt=class i{constructor(t=0,e=0,n=0,s=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*s+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,c=t.elements,l=c[0],h=c[4],u=c[8],d=c[1],f=c[5],m=c[9],x=c[2],g=c[6],p=c[10];if(Math.abs(h-d)<.01&&Math.abs(u-x)<.01&&Math.abs(m-g)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+x)<.1&&Math.abs(m+g)<.1&&Math.abs(l+f+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let v=(l+1)/2,_=(f+1)/2,w=(p+1)/2,A=(h+d)/4,C=(u+x)/4,P=(m+g)/4;return v>_&&v>w?v<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(v),s=A/n,r=C/n):_>w?_<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(_),n=A/s,r=P/s):w<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(w),n=C/r,s=P/r),this.set(n,s,r,e),this}let b=Math.sqrt((g-m)*(g-m)+(u-x)*(u-x)+(d-h)*(d-h));return Math.abs(b)<.001&&(b=1),this.x=(g-m)/b,this.y=(u-x)/b,this.z=(d-h)/b,this.w=Math.acos((l+f+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=$t(this.x,t.x,e.x),this.y=$t(this.y,t.y,e.y),this.z=$t(this.z,t.z,e.z),this.w=$t(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=$t(this.x,t,e),this.y=$t(this.y,t,e),this.z=$t(this.z,t,e),this.w=$t(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar($t(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},fa=class extends jn{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Me,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new Jt(0,0,t,e),this.scissorTest=!1,this.viewport=new Jt(0,0,t,e);let s={width:t,height:e,depth:n.depth},r=new De(s);this.textures=[];let o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(t={}){let e={minFilter:Me,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),t!==null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n,this.textures[s].isArrayTexture=this.textures[s].image.depth>1;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new Is(s)}return this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},be=class extends fa{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},Tr=class extends De{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=_e,this.minFilter=_e,this.wrapR=Ln,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var Ps=class extends De{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=_e,this.minFilter=_e,this.wrapR=Ln,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var nn=class{constructor(t=new R(1/0,1/0,1/0),e=new R(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(mn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(mn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=mn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,mn):mn.fromBufferAttribute(r,o),mn.applyMatrix4(t.matrixWorld),this.expandByPoint(mn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),ko.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ko.copy(n.boundingBox)),ko.applyMatrix4(t.matrixWorld),this.union(ko)}let s=t.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,mn),mn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(hr),Uo.subVectors(this.max,hr),fs.subVectors(t.a,hr),ds.subVectors(t.b,hr),ps.subVectors(t.c,hr),di.subVectors(ds,fs),pi.subVectors(ps,ds),Ui.subVectors(fs,ps);let e=[0,-di.z,di.y,0,-pi.z,pi.y,0,-Ui.z,Ui.y,di.z,0,-di.x,pi.z,0,-pi.x,Ui.z,0,-Ui.x,-di.y,di.x,0,-pi.y,pi.x,0,-Ui.y,Ui.x,0];return!ml(e,fs,ds,ps,Uo)||(e=[1,0,0,0,1,0,0,0,1],!ml(e,fs,ds,ps,Uo))?!1:(No.crossVectors(di,pi),e=[No.x,No.y,No.z],ml(e,fs,ds,ps,Uo))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,mn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(mn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Xn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Xn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Xn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Xn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Xn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Xn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Xn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Xn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Xn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Xn=[new R,new R,new R,new R,new R,new R,new R,new R],mn=new R,ko=new nn,fs=new R,ds=new R,ps=new R,di=new R,pi=new R,Ui=new R,hr=new R,Uo=new R,No=new R,Ni=new R;function ml(i,t,e,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){Ni.fromArray(i,r);let a=s.x*Math.abs(Ni.x)+s.y*Math.abs(Ni.y)+s.z*Math.abs(Ni.z),c=t.dot(Ni),l=e.dot(Ni),h=n.dot(Ni);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>a)return!1}return!0}var u0=new nn,ur=new R,gl=new R,Ye=class{constructor(t=new R,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):u0.setFromPoints(t).getCenter(n);let s=0;for(let r=0,o=t.length;r<o;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;ur.subVectors(t,this.center);let e=ur.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(ur,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(gl.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(ur.copy(t.center).add(gl)),this.expandByPoint(ur.copy(t.center).sub(gl))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},qn=new R,xl=new R,Fo=new R,mi=new R,_l=new R,Oo=new R,vl=new R,qi=class{constructor(t=new R,e=new R(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,qn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=qn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(qn.copy(this.origin).addScaledVector(this.direction,e),qn.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){xl.copy(t).add(e).multiplyScalar(.5),Fo.copy(e).sub(t).normalize(),mi.copy(this.origin).sub(xl);let r=t.distanceTo(e)*.5,o=-this.direction.dot(Fo),a=mi.dot(this.direction),c=-mi.dot(Fo),l=mi.lengthSq(),h=Math.abs(1-o*o),u,d,f,m;if(h>0)if(u=o*c-a,d=o*a-c,m=r*h,u>=0)if(d>=-m)if(d<=m){let x=1/h;u*=x,d*=x,f=u*(u+o*d+2*a)+d*(o*u+d+2*c)+l}else d=r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*c)+l;else d=-r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*c)+l;else d<=-m?(u=Math.max(0,-(-o*r+a)),d=u>0?-r:Math.min(Math.max(-r,-c),r),f=-u*u+d*(d+2*c)+l):d<=m?(u=0,d=Math.min(Math.max(-r,-c),r),f=d*(d+2*c)+l):(u=Math.max(0,-(o*r+a)),d=u>0?r:Math.min(Math.max(-r,-c),r),f=-u*u+d*(d+2*c)+l);else d=o>0?-r:r,u=Math.max(0,-(o*d+a)),f=-u*u+d*(d+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(xl).addScaledVector(Fo,d),f}intersectSphere(t,e){qn.subVectors(t.center,this.origin);let n=qn.dot(this.direction),s=qn.dot(qn)-n*n,r=t.radius*t.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,c=n+o;return c<0?null:a<0?this.at(c,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,o,a,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return l>=0?(n=(t.min.x-d.x)*l,s=(t.max.x-d.x)*l):(n=(t.max.x-d.x)*l,s=(t.min.x-d.x)*l),h>=0?(r=(t.min.y-d.y)*h,o=(t.max.y-d.y)*h):(r=(t.max.y-d.y)*h,o=(t.min.y-d.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(t.min.z-d.z)*u,c=(t.max.z-d.z)*u):(a=(t.max.z-d.z)*u,c=(t.min.z-d.z)*u),n>c||a>s)||((a>n||n!==n)&&(n=a),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,qn)!==null}intersectTriangle(t,e,n,s,r){_l.subVectors(e,t),Oo.subVectors(n,t),vl.crossVectors(_l,Oo);let o=this.direction.dot(vl),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;mi.subVectors(this.origin,t);let c=a*this.direction.dot(Oo.crossVectors(mi,Oo));if(c<0)return null;let l=a*this.direction.dot(_l.cross(mi));if(l<0||c+l>o)return null;let h=-a*mi.dot(vl);return h<0?null:this.at(h/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Xt=class i{constructor(t,e,n,s,r,o,a,c,l,h,u,d,f,m,x,g){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,c,l,h,u,d,f,m,x,g)}set(t,e,n,s,r,o,a,c,l,h,u,d,f,m,x,g){let p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=c,p[2]=l,p[6]=h,p[10]=u,p[14]=d,p[3]=f,p[7]=m,p[11]=x,p[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,s=1/ms.setFromMatrixColumn(t,0).length(),r=1/ms.setFromMatrixColumn(t,1).length(),o=1/ms.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let d=o*h,f=o*u,m=a*h,x=a*u;e[0]=c*h,e[4]=-c*u,e[8]=l,e[1]=f+m*l,e[5]=d-x*l,e[9]=-a*c,e[2]=x-d*l,e[6]=m+f*l,e[10]=o*c}else if(t.order==="YXZ"){let d=c*h,f=c*u,m=l*h,x=l*u;e[0]=d+x*a,e[4]=m*a-f,e[8]=o*l,e[1]=o*u,e[5]=o*h,e[9]=-a,e[2]=f*a-m,e[6]=x+d*a,e[10]=o*c}else if(t.order==="ZXY"){let d=c*h,f=c*u,m=l*h,x=l*u;e[0]=d-x*a,e[4]=-o*u,e[8]=m+f*a,e[1]=f+m*a,e[5]=o*h,e[9]=x-d*a,e[2]=-o*l,e[6]=a,e[10]=o*c}else if(t.order==="ZYX"){let d=o*h,f=o*u,m=a*h,x=a*u;e[0]=c*h,e[4]=m*l-f,e[8]=d*l+x,e[1]=c*u,e[5]=x*l+d,e[9]=f*l-m,e[2]=-l,e[6]=a*c,e[10]=o*c}else if(t.order==="YZX"){let d=o*c,f=o*l,m=a*c,x=a*l;e[0]=c*h,e[4]=x-d*u,e[8]=m*u+f,e[1]=u,e[5]=o*h,e[9]=-a*h,e[2]=-l*h,e[6]=f*u+m,e[10]=d-x*u}else if(t.order==="XZY"){let d=o*c,f=o*l,m=a*c,x=a*l;e[0]=c*h,e[4]=-u,e[8]=l*h,e[1]=d*u+x,e[5]=o*h,e[9]=f*u-m,e[2]=m*u-f,e[6]=a*h,e[10]=x*u+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(f0,t,d0)}lookAt(t,e,n){let s=this.elements;return tn.subVectors(t,e),tn.lengthSq()===0&&(tn.z=1),tn.normalize(),gi.crossVectors(n,tn),gi.lengthSq()===0&&(Math.abs(n.z)===1?tn.x+=1e-4:tn.z+=1e-4,tn.normalize(),gi.crossVectors(n,tn)),gi.normalize(),Bo.crossVectors(tn,gi),s[0]=gi.x,s[4]=Bo.x,s[8]=tn.x,s[1]=gi.y,s[5]=Bo.y,s[9]=tn.y,s[2]=gi.z,s[6]=Bo.z,s[10]=tn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[4],c=n[8],l=n[12],h=n[1],u=n[5],d=n[9],f=n[13],m=n[2],x=n[6],g=n[10],p=n[14],b=n[3],v=n[7],_=n[11],w=n[15],A=s[0],C=s[4],P=s[8],S=s[12],y=s[1],E=s[5],D=s[9],F=s[13],k=s[2],U=s[6],O=s[10],W=s[14],B=s[3],tt=s[7],et=s[11],st=s[15];return r[0]=o*A+a*y+c*k+l*B,r[4]=o*C+a*E+c*U+l*tt,r[8]=o*P+a*D+c*O+l*et,r[12]=o*S+a*F+c*W+l*st,r[1]=h*A+u*y+d*k+f*B,r[5]=h*C+u*E+d*U+f*tt,r[9]=h*P+u*D+d*O+f*et,r[13]=h*S+u*F+d*W+f*st,r[2]=m*A+x*y+g*k+p*B,r[6]=m*C+x*E+g*U+p*tt,r[10]=m*P+x*D+g*O+p*et,r[14]=m*S+x*F+g*W+p*st,r[3]=b*A+v*y+_*k+w*B,r[7]=b*C+v*E+_*U+w*tt,r[11]=b*P+v*D+_*O+w*et,r[15]=b*S+v*F+_*W+w*st,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],o=t[1],a=t[5],c=t[9],l=t[13],h=t[2],u=t[6],d=t[10],f=t[14],m=t[3],x=t[7],g=t[11],p=t[15];return m*(+r*c*u-s*l*u-r*a*d+n*l*d+s*a*f-n*c*f)+x*(+e*c*f-e*l*d+r*o*d-s*o*f+s*l*h-r*c*h)+g*(+e*l*u-e*a*f-r*o*u+n*o*f+r*a*h-n*l*h)+p*(-s*a*h-e*c*u+e*a*d+s*o*u-n*o*d+n*c*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],u=t[9],d=t[10],f=t[11],m=t[12],x=t[13],g=t[14],p=t[15],b=u*g*l-x*d*l+x*c*f-a*g*f-u*c*p+a*d*p,v=m*d*l-h*g*l-m*c*f+o*g*f+h*c*p-o*d*p,_=h*x*l-m*u*l+m*a*f-o*x*f-h*a*p+o*u*p,w=m*u*c-h*x*c-m*a*d+o*x*d+h*a*g-o*u*g,A=e*b+n*v+s*_+r*w;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let C=1/A;return t[0]=b*C,t[1]=(x*d*r-u*g*r-x*s*f+n*g*f+u*s*p-n*d*p)*C,t[2]=(a*g*r-x*c*r+x*s*l-n*g*l-a*s*p+n*c*p)*C,t[3]=(u*c*r-a*d*r-u*s*l+n*d*l+a*s*f-n*c*f)*C,t[4]=v*C,t[5]=(h*g*r-m*d*r+m*s*f-e*g*f-h*s*p+e*d*p)*C,t[6]=(m*c*r-o*g*r-m*s*l+e*g*l+o*s*p-e*c*p)*C,t[7]=(o*d*r-h*c*r+h*s*l-e*d*l-o*s*f+e*c*f)*C,t[8]=_*C,t[9]=(m*u*r-h*x*r-m*n*f+e*x*f+h*n*p-e*u*p)*C,t[10]=(o*x*r-m*a*r+m*n*l-e*x*l-o*n*p+e*a*p)*C,t[11]=(h*a*r-o*u*r-h*n*l+e*u*l+o*n*f-e*a*f)*C,t[12]=w*C,t[13]=(h*x*s-m*u*s+m*n*d-e*x*d-h*n*g+e*u*g)*C,t[14]=(m*a*s-o*x*s-m*n*c+e*x*c+o*n*g-e*a*g)*C,t[15]=(o*u*s-h*a*s+h*n*c-e*u*c-o*n*d+e*a*d)*C,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,o=t.x,a=t.y,c=t.z,l=r*o,h=r*a;return this.set(l*o+n,l*a-s*c,l*c+s*a,0,l*a+s*c,h*a+n,h*c-s*o,0,l*c-s*a,h*c+s*o,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,o){return this.set(1,n,r,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,o=e._y,a=e._z,c=e._w,l=r+r,h=o+o,u=a+a,d=r*l,f=r*h,m=r*u,x=o*h,g=o*u,p=a*u,b=c*l,v=c*h,_=c*u,w=n.x,A=n.y,C=n.z;return s[0]=(1-(x+p))*w,s[1]=(f+_)*w,s[2]=(m-v)*w,s[3]=0,s[4]=(f-_)*A,s[5]=(1-(d+p))*A,s[6]=(g+b)*A,s[7]=0,s[8]=(m+v)*C,s[9]=(g-b)*C,s[10]=(1-(d+x))*C,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements,r=ms.set(s[0],s[1],s[2]).length(),o=ms.set(s[4],s[5],s[6]).length(),a=ms.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],gn.copy(this);let l=1/r,h=1/o,u=1/a;return gn.elements[0]*=l,gn.elements[1]*=l,gn.elements[2]*=l,gn.elements[4]*=h,gn.elements[5]*=h,gn.elements[6]*=h,gn.elements[8]*=u,gn.elements[9]*=u,gn.elements[10]*=u,e.setFromRotationMatrix(gn),n.x=r,n.y=o,n.z=a,this}makePerspective(t,e,n,s,r,o,a=vn,c=!1){let l=this.elements,h=2*r/(e-t),u=2*r/(n-s),d=(e+t)/(e-t),f=(n+s)/(n-s),m,x;if(c)m=r/(o-r),x=o*r/(o-r);else if(a===vn)m=-(o+r)/(o-r),x=-2*o*r/(o-r);else if(a===wr)m=-o/(o-r),x=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=d,l[12]=0,l[1]=0,l[5]=u,l[9]=f,l[13]=0,l[2]=0,l[6]=0,l[10]=m,l[14]=x,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,s,r,o,a=vn,c=!1){let l=this.elements,h=2/(e-t),u=2/(n-s),d=-(e+t)/(e-t),f=-(n+s)/(n-s),m,x;if(c)m=1/(o-r),x=o/(o-r);else if(a===vn)m=-2/(o-r),x=-(o+r)/(o-r);else if(a===wr)m=-1/(o-r),x=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=h,l[4]=0,l[8]=0,l[12]=d,l[1]=0,l[5]=u,l[9]=0,l[13]=f,l[2]=0,l[6]=0,l[10]=m,l[14]=x,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},ms=new R,gn=new Xt,f0=new R(0,0,0),d0=new R(1,1,1),gi=new R,Bo=new R,tn=new R,Df=new Xt,kf=new ie,Ze=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],o=s[4],a=s[8],c=s[1],l=s[5],h=s[9],u=s[2],d=s[6],f=s[10];switch(e){case"XYZ":this._y=Math.asin($t(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,l),this._z=0);break;case"YXZ":this._x=Math.asin(-$t(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin($t(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-$t(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin($t(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-$t(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,l),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,f),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Df.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Df,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return kf.setFromEuler(this),this.setFromQuaternion(kf,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Ze.DEFAULT_ORDER="XYZ";var Ar=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},p0=0,Uf=new R,gs=new ie,Yn=new Xt,zo=new R,fr=new R,m0=new R,g0=new ie,Nf=new R(1,0,0),Ff=new R(0,1,0),Of=new R(0,0,1),Bf={type:"added"},x0={type:"removed"},xs={type:"childadded",child:null},yl={type:"childremoved",child:null},pe=class i extends jn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:p0++}),this.uuid=ln(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new R,e=new Ze,n=new ie,s=new R(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new Xt},normalMatrix:{value:new Yt}}),this.matrix=new Xt,this.matrixWorld=new Xt,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ar,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return gs.setFromAxisAngle(t,e),this.quaternion.multiply(gs),this}rotateOnWorldAxis(t,e){return gs.setFromAxisAngle(t,e),this.quaternion.premultiply(gs),this}rotateX(t){return this.rotateOnAxis(Nf,t)}rotateY(t){return this.rotateOnAxis(Ff,t)}rotateZ(t){return this.rotateOnAxis(Of,t)}translateOnAxis(t,e){return Uf.copy(t).applyQuaternion(this.quaternion),this.position.add(Uf.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Nf,t)}translateY(t){return this.translateOnAxis(Ff,t)}translateZ(t){return this.translateOnAxis(Of,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Yn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?zo.copy(t):zo.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),fr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Yn.lookAt(fr,zo,this.up):Yn.lookAt(zo,fr,this.up),this.quaternion.setFromRotationMatrix(Yn),s&&(Yn.extractRotation(s.matrixWorld),gs.setFromRotationMatrix(Yn),this.quaternion.premultiply(gs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Bf),xs.child=t,this.dispatchEvent(xs),xs.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(x0),yl.child=t,this.dispatchEvent(yl),yl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Yn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Yn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Yn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Bf),xs.child=t,this.dispatchEvent(xs),xs.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(fr,t,m0),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(fr,g0,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let c=a.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(r(t.materials,this.material[c]));s.material=a}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let c=this.animations[a];s.animations.push(r(t.animations,c))}}if(e){let a=o(t.geometries),c=o(t.materials),l=o(t.textures),h=o(t.images),u=o(t.shapes),d=o(t.skeletons),f=o(t.animations),m=o(t.nodes);a.length>0&&(n.geometries=a),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),f.length>0&&(n.animations=f),m.length>0&&(n.nodes=m)}return n.object=s,n;function o(a){let c=[];for(let l in a){let h=a[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}};pe.DEFAULT_UP=new R(0,1,0);pe.DEFAULT_MATRIX_AUTO_UPDATE=!0;pe.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var xn=new R,Zn=new R,Ml=new R,Kn=new R,_s=new R,vs=new R,zf=new R,bl=new R,Sl=new R,wl=new R,Tl=new Jt,Al=new Jt,El=new Jt,vi=class i{constructor(t=new R,e=new R,n=new R){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),xn.subVectors(t,e),s.cross(xn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){xn.subVectors(s,e),Zn.subVectors(n,e),Ml.subVectors(t,e);let o=xn.dot(xn),a=xn.dot(Zn),c=xn.dot(Ml),l=Zn.dot(Zn),h=Zn.dot(Ml),u=o*l-a*a;if(u===0)return r.set(0,0,0),null;let d=1/u,f=(l*c-a*h)*d,m=(o*h-a*c)*d;return r.set(1-f-m,m,f)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,Kn)===null?!1:Kn.x>=0&&Kn.y>=0&&Kn.x+Kn.y<=1}static getInterpolation(t,e,n,s,r,o,a,c){return this.getBarycoord(t,e,n,s,Kn)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,Kn.x),c.addScaledVector(o,Kn.y),c.addScaledVector(a,Kn.z),c)}static getInterpolatedAttribute(t,e,n,s,r,o){return Tl.setScalar(0),Al.setScalar(0),El.setScalar(0),Tl.fromBufferAttribute(t,e),Al.fromBufferAttribute(t,n),El.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(Tl,r.x),o.addScaledVector(Al,r.y),o.addScaledVector(El,r.z),o}static isFrontFacing(t,e,n,s){return xn.subVectors(n,e),Zn.subVectors(t,e),xn.cross(Zn).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return xn.subVectors(this.c,this.b),Zn.subVectors(this.a,this.b),xn.cross(Zn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,o,a;_s.subVectors(s,n),vs.subVectors(r,n),bl.subVectors(t,n);let c=_s.dot(bl),l=vs.dot(bl);if(c<=0&&l<=0)return e.copy(n);Sl.subVectors(t,s);let h=_s.dot(Sl),u=vs.dot(Sl);if(h>=0&&u<=h)return e.copy(s);let d=c*u-h*l;if(d<=0&&c>=0&&h<=0)return o=c/(c-h),e.copy(n).addScaledVector(_s,o);wl.subVectors(t,r);let f=_s.dot(wl),m=vs.dot(wl);if(m>=0&&f<=m)return e.copy(r);let x=f*l-c*m;if(x<=0&&l>=0&&m<=0)return a=l/(l-m),e.copy(n).addScaledVector(vs,a);let g=h*m-f*u;if(g<=0&&u-h>=0&&f-m>=0)return zf.subVectors(r,s),a=(u-h)/(u-h+(f-m)),e.copy(s).addScaledVector(zf,a);let p=1/(g+x+d);return o=x*p,a=d*p,e.copy(n).addScaledVector(_s,o).addScaledVector(vs,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},ip={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},xi={h:0,s:0,l:0},Vo={h:0,s:0,l:0};function Cl(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var zt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ae){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,te.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=te.workingColorSpace){return this.r=t,this.g=e,this.b=n,te.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=te.workingColorSpace){if(t=Ch(t,1),e=$t(e,0,1),n=$t(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=Cl(o,r,t+1/3),this.g=Cl(o,r,t),this.b=Cl(o,r,t-1/3)}return te.colorSpaceToWorking(this,s),this}setStyle(t,e=Ae){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ae){let n=ip[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Jn(t.r),this.g=Jn(t.g),this.b=Jn(t.b),this}copyLinearToSRGB(t){return this.r=Ts(t.r),this.g=Ts(t.g),this.b=Ts(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ae){return te.workingToColorSpace(Fe.copy(this),t),Math.round($t(Fe.r*255,0,255))*65536+Math.round($t(Fe.g*255,0,255))*256+Math.round($t(Fe.b*255,0,255))}getHexString(t=Ae){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=te.workingColorSpace){te.workingToColorSpace(Fe.copy(this),e);let n=Fe.r,s=Fe.g,r=Fe.b,o=Math.max(n,s,r),a=Math.min(n,s,r),c,l,h=(a+o)/2;if(a===o)c=0,l=0;else{let u=o-a;switch(l=h<=.5?u/(o+a):u/(2-o-a),o){case n:c=(s-r)/u+(s<r?6:0);break;case s:c=(r-n)/u+2;break;case r:c=(n-s)/u+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=te.workingColorSpace){return te.workingToColorSpace(Fe.copy(this),e),t.r=Fe.r,t.g=Fe.g,t.b=Fe.b,t}getStyle(t=Ae){te.workingToColorSpace(Fe.copy(this),t);let e=Fe.r,n=Fe.g,s=Fe.b;return t!==Ae?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(xi),this.setHSL(xi.h+t,xi.s+e,xi.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(xi),t.getHSL(Vo);let n=yr(xi.h,Vo.h,e),s=yr(xi.s,Vo.s,e),r=yr(xi.l,Vo.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Fe=new zt;zt.NAMES=ip;var _0=0,Ge=class extends jn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:_0++}),this.uuid=ln(),this.name="",this.type="Material",this.blending=Vi,this.side=Mn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ca,this.blendDst=la,this.blendEquation=yi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new zt(0,0,0),this.blendAlpha=0,this.depthFunc=Hi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Xl,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Bi,this.stencilZFail=Bi,this.stencilZPass=Bi,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==Vi&&(n.blending=this.blending),this.side!==Mn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==ca&&(n.blendSrc=this.blendSrc),this.blendDst!==la&&(n.blendDst=this.blendDst),this.blendEquation!==yi&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Hi&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Xl&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Bi&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Bi&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Bi&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let c=r[a];delete c.metadata,o.push(c)}return o}if(e){let r=s(t.textures),o=s(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},bn=class extends Ge{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new zt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ze,this.combine=Va,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}};var we=new R,Ho=new ut,v0=0,se=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:v0++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=ha,this.updateRanges=[],this.gpuType=un,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Ho.fromBufferAttribute(this,e),Ho.applyMatrix3(t),this.setXY(e,Ho.x,Ho.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)we.fromBufferAttribute(this,e),we.applyMatrix3(t),this.setXYZ(e,we.x,we.y,we.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)we.fromBufferAttribute(this,e),we.applyMatrix4(t),this.setXYZ(e,we.x,we.y,we.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)we.fromBufferAttribute(this,e),we.applyNormalMatrix(t),this.setXYZ(e,we.x,we.y,we.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)we.fromBufferAttribute(this,e),we.transformDirection(t),this.setXYZ(e,we.x,we.y,we.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=_n(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=ae(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=_n(e,this.array)),e}setX(t,e){return this.normalized&&(e=ae(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=_n(e,this.array)),e}setY(t,e){return this.normalized&&(e=ae(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=_n(e,this.array)),e}setZ(t,e){return this.normalized&&(e=ae(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=_n(e,this.array)),e}setW(t,e){return this.normalized&&(e=ae(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=ae(e,this.array),n=ae(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=ae(e,this.array),n=ae(n,this.array),s=ae(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=ae(e,this.array),n=ae(n,this.array),s=ae(s,this.array),r=ae(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==ha&&(t.usage=this.usage),t}};var Er=class extends se{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var Cr=class extends se{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var ee=class extends se{constructor(t,e,n){super(new Float32Array(t),e,n)}},y0=0,cn=new Xt,Rl=new pe,ys=new R,en=new nn,dr=new nn,Pe=new R,Se=class i extends jn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:y0++}),this.uuid=ln(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Rh(t)?Cr:Er)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Yt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return cn.makeRotationFromQuaternion(t),this.applyMatrix4(cn),this}rotateX(t){return cn.makeRotationX(t),this.applyMatrix4(cn),this}rotateY(t){return cn.makeRotationY(t),this.applyMatrix4(cn),this}rotateZ(t){return cn.makeRotationZ(t),this.applyMatrix4(cn),this}translate(t,e,n){return cn.makeTranslation(t,e,n),this.applyMatrix4(cn),this}scale(t,e,n){return cn.makeScale(t,e,n),this.applyMatrix4(cn),this}lookAt(t){return Rl.lookAt(t),Rl.updateMatrix(),this.applyMatrix4(Rl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ys).negate(),this.translate(ys.x,ys.y,ys.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let o=t[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new ee(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new nn);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new R(-1/0,-1/0,-1/0),new R(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];en.setFromBufferAttribute(r),this.morphTargetsRelative?(Pe.addVectors(this.boundingBox.min,en.min),this.boundingBox.expandByPoint(Pe),Pe.addVectors(this.boundingBox.max,en.max),this.boundingBox.expandByPoint(Pe)):(this.boundingBox.expandByPoint(en.min),this.boundingBox.expandByPoint(en.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ye);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new R,1/0);return}if(t){let n=this.boundingSphere.center;if(en.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];dr.setFromBufferAttribute(a),this.morphTargetsRelative?(Pe.addVectors(en.min,dr.min),en.expandByPoint(Pe),Pe.addVectors(en.max,dr.max),en.expandByPoint(Pe)):(en.expandByPoint(dr.min),en.expandByPoint(dr.max))}en.getCenter(n);let s=0;for(let r=0,o=t.count;r<o;r++)Pe.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(Pe));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],c=this.morphTargetsRelative;for(let l=0,h=a.count;l<h;l++)Pe.fromBufferAttribute(a,l),c&&(ys.fromBufferAttribute(t,l),Pe.add(ys)),s=Math.max(s,n.distanceToSquared(Pe))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new se(new Float32Array(4*n.count),4));let o=this.getAttribute("tangent"),a=[],c=[];for(let P=0;P<n.count;P++)a[P]=new R,c[P]=new R;let l=new R,h=new R,u=new R,d=new ut,f=new ut,m=new ut,x=new R,g=new R;function p(P,S,y){l.fromBufferAttribute(n,P),h.fromBufferAttribute(n,S),u.fromBufferAttribute(n,y),d.fromBufferAttribute(r,P),f.fromBufferAttribute(r,S),m.fromBufferAttribute(r,y),h.sub(l),u.sub(l),f.sub(d),m.sub(d);let E=1/(f.x*m.y-m.x*f.y);isFinite(E)&&(x.copy(h).multiplyScalar(m.y).addScaledVector(u,-f.y).multiplyScalar(E),g.copy(u).multiplyScalar(f.x).addScaledVector(h,-m.x).multiplyScalar(E),a[P].add(x),a[S].add(x),a[y].add(x),c[P].add(g),c[S].add(g),c[y].add(g))}let b=this.groups;b.length===0&&(b=[{start:0,count:t.count}]);for(let P=0,S=b.length;P<S;++P){let y=b[P],E=y.start,D=y.count;for(let F=E,k=E+D;F<k;F+=3)p(t.getX(F+0),t.getX(F+1),t.getX(F+2))}let v=new R,_=new R,w=new R,A=new R;function C(P){w.fromBufferAttribute(s,P),A.copy(w);let S=a[P];v.copy(S),v.sub(w.multiplyScalar(w.dot(S))).normalize(),_.crossVectors(A,S);let E=_.dot(c[P])<0?-1:1;o.setXYZW(P,v.x,v.y,v.z,E)}for(let P=0,S=b.length;P<S;++P){let y=b[P],E=y.start,D=y.count;for(let F=E,k=E+D;F<k;F+=3)C(t.getX(F+0)),C(t.getX(F+1)),C(t.getX(F+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new se(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let d=0,f=n.count;d<f;d++)n.setXYZ(d,0,0,0);let s=new R,r=new R,o=new R,a=new R,c=new R,l=new R,h=new R,u=new R;if(t)for(let d=0,f=t.count;d<f;d+=3){let m=t.getX(d+0),x=t.getX(d+1),g=t.getX(d+2);s.fromBufferAttribute(e,m),r.fromBufferAttribute(e,x),o.fromBufferAttribute(e,g),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(n,m),c.fromBufferAttribute(n,x),l.fromBufferAttribute(n,g),a.add(h),c.add(h),l.add(h),n.setXYZ(m,a.x,a.y,a.z),n.setXYZ(x,c.x,c.y,c.z),n.setXYZ(g,l.x,l.y,l.z)}else for(let d=0,f=e.count;d<f;d+=3)s.fromBufferAttribute(e,d+0),r.fromBufferAttribute(e,d+1),o.fromBufferAttribute(e,d+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Pe.fromBufferAttribute(t,e),Pe.normalize(),t.setXYZ(e,Pe.x,Pe.y,Pe.z)}toNonIndexed(){function t(a,c){let l=a.array,h=a.itemSize,u=a.normalized,d=new l.constructor(c.length*h),f=0,m=0;for(let x=0,g=c.length;x<g;x++){a.isInterleavedBufferAttribute?f=c[x]*a.data.stride+a.offset:f=c[x]*h;for(let p=0;p<h;p++)d[m++]=l[f++]}return new se(d,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let a in s){let c=s[a],l=t(c,n);e.setAttribute(a,l)}let r=this.morphAttributes;for(let a in r){let c=[],l=r[a];for(let h=0,u=l.length;h<u;h++){let d=l[h],f=t(d,n);c.push(f)}e.morphAttributes[a]=c}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,c=o.length;a<c;a++){let l=o[a];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let l=n[c];t.data.attributes[c]=l.toJSON(t.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,d=l.length;u<d;u++){let f=l[u];h.push(f.toJSON(t.data))}h.length>0&&(s[c]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(e))}let r=t.morphAttributes;for(let l in r){let h=[],u=r[l];for(let d=0,f=u.length;d<f;d++)h.push(u[d].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let l=0,h=o.length;l<h;l++){let u=o[l];this.addGroup(u.start,u.count,u.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},Vf=new Xt,Fi=new qi,Go=new Ye,Hf=new R,Wo=new R,Xo=new R,qo=new R,Il=new R,Yo=new R,Gf=new R,Zo=new R,ve=class extends pe{constructor(t=new Se,e=new bn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let a=this.morphTargetInfluences;if(r&&a){Yo.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=a[c],u=r[c];h!==0&&(Il.fromBufferAttribute(u,t),o?Yo.addScaledVector(Il,h):Yo.addScaledVector(Il.sub(e),h))}e.add(Yo)}return e}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Go.copy(n.boundingSphere),Go.applyMatrix4(r),Fi.copy(t.ray).recast(t.near),!(Go.containsPoint(Fi.origin)===!1&&(Fi.intersectSphere(Go,Hf)===null||Fi.origin.distanceToSquared(Hf)>(t.far-t.near)**2))&&(Vf.copy(r).invert(),Fi.copy(t.ray).applyMatrix4(Vf),!(n.boundingBox!==null&&Fi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Fi)))}_computeIntersections(t,e,n){let s,r=this.geometry,o=this.material,a=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,f=r.drawRange;if(a!==null)if(Array.isArray(o))for(let m=0,x=d.length;m<x;m++){let g=d[m],p=o[g.materialIndex],b=Math.max(g.start,f.start),v=Math.min(a.count,Math.min(g.start+g.count,f.start+f.count));for(let _=b,w=v;_<w;_+=3){let A=a.getX(_),C=a.getX(_+1),P=a.getX(_+2);s=Ko(this,p,t,n,l,h,u,A,C,P),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{let m=Math.max(0,f.start),x=Math.min(a.count,f.start+f.count);for(let g=m,p=x;g<p;g+=3){let b=a.getX(g),v=a.getX(g+1),_=a.getX(g+2);s=Ko(this,o,t,n,l,h,u,b,v,_),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}else if(c!==void 0)if(Array.isArray(o))for(let m=0,x=d.length;m<x;m++){let g=d[m],p=o[g.materialIndex],b=Math.max(g.start,f.start),v=Math.min(c.count,Math.min(g.start+g.count,f.start+f.count));for(let _=b,w=v;_<w;_+=3){let A=_,C=_+1,P=_+2;s=Ko(this,p,t,n,l,h,u,A,C,P),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{let m=Math.max(0,f.start),x=Math.min(c.count,f.start+f.count);for(let g=m,p=x;g<p;g+=3){let b=g,v=g+1,_=g+2;s=Ko(this,o,t,n,l,h,u,b,v,_),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}}};function M0(i,t,e,n,s,r,o,a){let c;if(t.side===We?c=n.intersectTriangle(o,r,s,!0,a):c=n.intersectTriangle(s,r,o,t.side===Mn,a),c===null)return null;Zo.copy(a),Zo.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(Zo);return l<e.near||l>e.far?null:{distance:l,point:Zo.clone(),object:i}}function Ko(i,t,e,n,s,r,o,a,c,l){i.getVertexPosition(a,Wo),i.getVertexPosition(c,Xo),i.getVertexPosition(l,qo);let h=M0(i,t,e,n,Wo,Xo,qo,Gf);if(h){let u=new R;vi.getBarycoord(Gf,Wo,Xo,qo,u),s&&(h.uv=vi.getInterpolatedAttribute(s,a,c,l,u,new ut)),r&&(h.uv1=vi.getInterpolatedAttribute(r,a,c,l,u,new ut)),o&&(h.normal=vi.getInterpolatedAttribute(o,a,c,l,u,new R),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a,b:c,c:l,normal:new R,materialIndex:0};vi.getNormal(Wo,Xo,qo,d.normal),h.face=d,h.barycoord=u}return h}var Ls=class i extends Se{constructor(t=1,e=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let c=[],l=[],h=[],u=[],d=0,f=0;m("z","y","x",-1,-1,n,e,t,o,r,0),m("z","y","x",1,-1,n,e,-t,o,r,1),m("x","z","y",1,1,t,n,e,s,o,2),m("x","z","y",1,-1,t,n,-e,s,o,3),m("x","y","z",1,-1,t,e,n,s,r,4),m("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(c),this.setAttribute("position",new ee(l,3)),this.setAttribute("normal",new ee(h,3)),this.setAttribute("uv",new ee(u,2));function m(x,g,p,b,v,_,w,A,C,P,S){let y=_/C,E=w/P,D=_/2,F=w/2,k=A/2,U=C+1,O=P+1,W=0,B=0,tt=new R;for(let et=0;et<O;et++){let st=et*E-F;for(let bt=0;bt<U;bt++){let _t=bt*y-D;tt[x]=_t*b,tt[g]=st*v,tt[p]=k,l.push(tt.x,tt.y,tt.z),tt[x]=0,tt[g]=0,tt[p]=A>0?1:-1,h.push(tt.x,tt.y,tt.z),u.push(bt/C),u.push(1-et/P),W+=1}}for(let et=0;et<P;et++)for(let st=0;st<C;st++){let bt=d+st+U*et,_t=d+st+U*(et+1),Et=d+(st+1)+U*(et+1),Rt=d+(st+1)+U*et;c.push(bt,_t,Rt),c.push(_t,Et,Rt),B+=6}a.addGroup(f,B,S),f+=B,d+=W}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function ts(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function Oe(i){let t={};for(let e=0;e<i.length;e++){let n=ts(i[e]);for(let s in n)t[s]=n[s]}return t}function b0(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function Ih(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:te.workingColorSpace}var sp={clone:ts,merge:Oe},S0=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,w0=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Ee=class extends Ge{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=S0,this.fragmentShader=w0,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=ts(t.uniforms),this.uniformsGroups=b0(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},Rr=class extends pe{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Xt,this.projectionMatrix=new Xt,this.projectionMatrixInverse=new Xt,this.coordinateSystem=vn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},_i=new R,Wf=new ut,Xf=new ut,Le=class extends Rr{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Xi*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(vr*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Xi*2*Math.atan(Math.tan(vr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){_i.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(_i.x,_i.y).multiplyScalar(-t/_i.z),_i.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(_i.x,_i.y).multiplyScalar(-t/_i.z)}getViewSize(t,e){return this.getViewBounds(t,Wf,Xf),e.subVectors(Xf,Wf)}setViewOffset(t,e,n,s,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(vr*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let c=o.fullWidth,l=o.fullHeight;r+=o.offsetX*s/c,e-=o.offsetY*n/l,s*=o.width/c,n*=o.height/l}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},Ms=-90,bs=1,da=class extends pe{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Le(Ms,bs,t,e);s.layers=this.layers,this.add(s);let r=new Le(Ms,bs,t,e);r.layers=this.layers,this.add(r);let o=new Le(Ms,bs,t,e);o.layers=this.layers,this.add(o);let a=new Le(Ms,bs,t,e);a.layers=this.layers,this.add(a);let c=new Le(Ms,bs,t,e);c.layers=this.layers,this.add(c);let l=new Le(Ms,bs,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,o,a,c]=e;for(let l of e)this.remove(l);if(t===vn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===wr)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,c,l,h]=this.children,u=t.getRenderTarget(),d=t.getActiveCubeFace(),f=t.getActiveMipmapLevel(),m=t.xr.enabled;t.xr.enabled=!1;let x=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,r),t.setRenderTarget(n,1,s),t.render(e,o),t.setRenderTarget(n,2,s),t.render(e,a),t.setRenderTarget(n,3,s),t.render(e,c),t.setRenderTarget(n,4,s),t.render(e,l),n.texture.generateMipmaps=x,t.setRenderTarget(n,5,s),t.render(e,h),t.setRenderTarget(u,d,f),t.xr.enabled=m,n.texture.needsPMREMUpdate=!0}},Ir=class extends De{constructor(t=[],e=Ji,n,s,r,o,a,c,l,h){super(t,e,n,s,r,o,a,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},pa=class extends be{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new Ir(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new Ls(5,5,5),r=new Ee({name:"CubemapFromEquirect",uniforms:ts(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:We,blending:ri});r.uniforms.tEquirect.value=e;let o=new ve(s,r),a=e.minFilter;return e.minFilter===wn&&(e.minFilter=Me),new da(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,s);t.setRenderTarget(r)}},yn=class extends pe{constructor(){super(),this.isGroup=!0,this.type="Group"}},T0={type:"move"},Ds=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new yn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new yn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new R,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new R),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new yn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new R,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new R),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,o=null,a=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){o=!0;for(let x of t.hand.values()){let g=e.getJointPose(x,n),p=this._getHandJoint(l,x);g!==null&&(p.matrix.fromArray(g.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=g.radius),p.visible=g!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],d=h.position.distanceTo(u.position),f=.02,m=.005;l.inputState.pinching&&d>f+m?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&d<=f-m&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(T0)))}return a!==null&&(a.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new yn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}};var Qn=class extends pe{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Ze,this.environmentIntensity=1,this.environmentRotation=new Ze,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}},ks=class{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=ha,this.updateRanges=[],this.version=0,this.uuid=ln()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,n){t*=this.stride,n*=e.stride;for(let s=0,r=this.stride;s<r;s++)this.array[t+s]=e.array[n+s];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=ln()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);let e=new this.array.constructor(t.arrayBuffers[this.array.buffer._uuid]),n=new this.constructor(e,this.stride);return n.setUsage(this.usage),n}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){return t.arrayBuffers===void 0&&(t.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=ln()),t.arrayBuffers[this.array.buffer._uuid]===void 0&&(t.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}},He=new R,Us=class i{constructor(t,e,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=n,this.normalized=s}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,n=this.data.count;e<n;e++)He.fromBufferAttribute(this,e),He.applyMatrix4(t),this.setXYZ(e,He.x,He.y,He.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)He.fromBufferAttribute(this,e),He.applyNormalMatrix(t),this.setXYZ(e,He.x,He.y,He.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)He.fromBufferAttribute(this,e),He.transformDirection(t),this.setXYZ(e,He.x,He.y,He.z);return this}getComponent(t,e){let n=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(n=_n(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=ae(n,this.array)),this.data.array[t*this.data.stride+this.offset+e]=n,this}setX(t,e){return this.normalized&&(e=ae(e,this.array)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=ae(e,this.array)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=ae(e,this.array)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=ae(e,this.array)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=_n(e,this.array)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=_n(e,this.array)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=_n(e,this.array)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=_n(e,this.array)),e}setXY(t,e,n){return t=t*this.data.stride+this.offset,this.normalized&&(e=ae(e,this.array),n=ae(n,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this}setXYZ(t,e,n,s){return t=t*this.data.stride+this.offset,this.normalized&&(e=ae(e,this.array),n=ae(n,this.array),s=ae(s,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=ae(e,this.array),n=ae(n,this.array),s=ae(s,this.array),r=ae(r,this.array)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=s,this.data.array[t+3]=r,this}clone(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return new se(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new i(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}};var qf=new R,Yf=new Jt,Zf=new Jt,A0=new R,Kf=new Xt,$o=new R,Pl=new Ye,$f=new Xt,Ll=new qi,Pr=class extends ve{constructor(t,e){super(t,e),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=Vl,this.bindMatrix=new Xt,this.bindMatrixInverse=new Xt,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let t=this.geometry;this.boundingBox===null&&(this.boundingBox=new nn),this.boundingBox.makeEmpty();let e=t.getAttribute("position");for(let n=0;n<e.count;n++)this.getVertexPosition(n,$o),this.boundingBox.expandByPoint($o)}computeBoundingSphere(){let t=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new Ye),this.boundingSphere.makeEmpty();let e=t.getAttribute("position");for(let n=0;n<e.count;n++)this.getVertexPosition(n,$o),this.boundingSphere.expandByPoint($o)}copy(t,e){return super.copy(t,e),this.bindMode=t.bindMode,this.bindMatrix.copy(t.bindMatrix),this.bindMatrixInverse.copy(t.bindMatrixInverse),this.skeleton=t.skeleton,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}raycast(t,e){let n=this.material,s=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Pl.copy(this.boundingSphere),Pl.applyMatrix4(s),t.ray.intersectsSphere(Pl)!==!1&&($f.copy(s).invert(),Ll.copy(t.ray).applyMatrix4($f),!(this.boundingBox!==null&&Ll.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(t,e,Ll)))}getVertexPosition(t,e){return super.getVertexPosition(t,e),this.applyBoneTransform(t,e),e}bind(t,e){this.skeleton=t,e===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),e=this.matrixWorld),this.bindMatrix.copy(e),this.bindMatrixInverse.copy(e).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let t=new Jt,e=this.geometry.attributes.skinWeight;for(let n=0,s=e.count;n<s;n++){t.fromBufferAttribute(e,n);let r=1/t.manhattanLength();r!==1/0?t.multiplyScalar(r):t.set(1,0,0,0),e.setXYZW(n,t.x,t.y,t.z,t.w)}}updateMatrixWorld(t){super.updateMatrixWorld(t),this.bindMode===Vl?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===Gd?this.bindMatrixInverse.copy(this.bindMatrix).invert():console.warn("THREE.SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(t,e){let n=this.skeleton,s=this.geometry;Yf.fromBufferAttribute(s.attributes.skinIndex,t),Zf.fromBufferAttribute(s.attributes.skinWeight,t),qf.copy(e).applyMatrix4(this.bindMatrix),e.set(0,0,0);for(let r=0;r<4;r++){let o=Zf.getComponent(r);if(o!==0){let a=Yf.getComponent(r);Kf.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),e.addScaledVector(A0.copy(qf).applyMatrix4(Kf),o)}}return e.applyMatrix4(this.bindMatrixInverse)}},Ns=class extends pe{constructor(){super(),this.isBone=!0,this.type="Bone"}},Lr=class extends De{constructor(t=null,e=1,n=1,s,r,o,a,c,l=_e,h=_e,u,d){super(null,o,a,c,l,h,s,r,u,d),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},Jf=new Xt,E0=new Xt,Dr=class i{constructor(t=[],e=[]){this.uuid=ln(),this.bones=t.slice(0),this.boneInverses=e,this.boneMatrices=null,this.boneTexture=null,this.init()}init(){let t=this.bones,e=this.boneInverses;if(this.boneMatrices=new Float32Array(t.length*16),e.length===0)this.calculateInverses();else if(t.length!==e.length){console.warn("THREE.Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,s=this.bones.length;n<s;n++)this.boneInverses.push(new Xt)}}calculateInverses(){this.boneInverses.length=0;for(let t=0,e=this.bones.length;t<e;t++){let n=new Xt;this.bones[t]&&n.copy(this.bones[t].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let t=0,e=this.bones.length;t<e;t++){let n=this.bones[t];n&&n.matrixWorld.copy(this.boneInverses[t]).invert()}for(let t=0,e=this.bones.length;t<e;t++){let n=this.bones[t];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){let t=this.bones,e=this.boneInverses,n=this.boneMatrices,s=this.boneTexture;for(let r=0,o=t.length;r<o;r++){let a=t[r]?t[r].matrixWorld:E0;Jf.multiplyMatrices(a,e[r]),Jf.toArray(n,r*16)}s!==null&&(s.needsUpdate=!0)}clone(){return new i(this.bones,this.boneInverses)}computeBoneTexture(){let t=Math.sqrt(this.bones.length*4);t=Math.ceil(t/4)*4,t=Math.max(t,4);let e=new Float32Array(t*t*4);e.set(this.boneMatrices);let n=new Lr(e,t,t,Xe,un);return n.needsUpdate=!0,this.boneMatrices=e,this.boneTexture=n,this}getBoneByName(t){for(let e=0,n=this.bones.length;e<n;e++){let s=this.bones[e];if(s.name===t)return s}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null)}fromJSON(t,e){this.uuid=t.uuid;for(let n=0,s=t.bones.length;n<s;n++){let r=t.bones[n],o=e[r];o===void 0&&(console.warn("THREE.Skeleton: No bone found with UUID:",r),o=new Ns),this.bones.push(o),this.boneInverses.push(new Xt().fromArray(t.boneInverses[n]))}return this.init(),this}toJSON(){let t={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};t.uuid=this.uuid;let e=this.bones,n=this.boneInverses;for(let s=0,r=e.length;s<r;s++){let o=e[s];t.bones.push(o.uuid);let a=n[s];t.boneInverses.push(a.toArray())}return t}},bi=class extends se{constructor(t,e,n,s=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},Ss=new Xt,jf=new Xt,Jo=[],Qf=new nn,C0=new Xt,pr=new ve,mr=new Ye,kr=class extends ve{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new bi(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,C0)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new nn),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,Ss),Qf.copy(t.boundingBox).applyMatrix4(Ss),this.boundingBox.union(Qf)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new Ye),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,Ss),mr.copy(t.boundingSphere).applyMatrix4(Ss),this.boundingSphere.union(mr)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let n=e.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=t*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(t,e){let n=this.matrixWorld,s=this.count;if(pr.geometry=this.geometry,pr.material=this.material,pr.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),mr.copy(this.boundingSphere),mr.applyMatrix4(n),t.ray.intersectsSphere(mr)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Ss),jf.multiplyMatrices(n,Ss),pr.matrixWorld=jf,pr.raycast(t,Jo);for(let o=0,a=Jo.length;o<a;o++){let c=Jo[o];c.instanceId=r,c.object=this,e.push(c)}Jo.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new bi(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){let n=e.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new Lr(new Float32Array(s*this.count),s,this.count,Za,un));let r=this.morphTexture.source.data.data,o=0;for(let l=0;l<n.length;l++)o+=n[l];let a=this.geometry.morphTargetsRelative?1:1-o,c=s*t;r[c]=a,r.set(n,c+1)}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},Dl=new R,R0=new R,I0=new Yt,Pn=class{constructor(t=new R(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=Dl.subVectors(n,e).cross(R0.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(Dl),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||I0.getNormalMatrix(t),s=this.coplanarPoint(Dl).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},Oi=new Ye,P0=new ut(.5,.5),jo=new R,Fs=class{constructor(t=new Pn,e=new Pn,n=new Pn,s=new Pn,r=new Pn,o=new Pn){this.planes=[t,e,n,s,r,o]}set(t,e,n,s,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=vn,n=!1){let s=this.planes,r=t.elements,o=r[0],a=r[1],c=r[2],l=r[3],h=r[4],u=r[5],d=r[6],f=r[7],m=r[8],x=r[9],g=r[10],p=r[11],b=r[12],v=r[13],_=r[14],w=r[15];if(s[0].setComponents(l-o,f-h,p-m,w-b).normalize(),s[1].setComponents(l+o,f+h,p+m,w+b).normalize(),s[2].setComponents(l+a,f+u,p+x,w+v).normalize(),s[3].setComponents(l-a,f-u,p-x,w-v).normalize(),n)s[4].setComponents(c,d,g,_).normalize(),s[5].setComponents(l-c,f-d,p-g,w-_).normalize();else if(s[4].setComponents(l-c,f-d,p-g,w-_).normalize(),e===vn)s[5].setComponents(l+c,f+d,p+g,w+_).normalize();else if(e===wr)s[5].setComponents(c,d,g,_).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Oi.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Oi.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Oi)}intersectsSprite(t){Oi.center.set(0,0,0);let e=P0.distanceTo(t.center);return Oi.radius=.7071067811865476+e,Oi.applyMatrix4(t.matrixWorld),this.intersectsSphere(Oi)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(jo.x=s.normal.x>0?t.max.x:t.min.x,jo.y=s.normal.y>0?t.max.y:t.min.y,jo.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(jo)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var Os=class extends Ge{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new zt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},ma=new R,ga=new R,td=new Xt,gr=new qi,Qo=new Ye,kl=new R,ed=new R,Yi=class extends pe{constructor(t=new Se,e=new Os){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[0];for(let s=1,r=e.count;s<r;s++)ma.fromBufferAttribute(e,s-1),ga.fromBufferAttribute(e,s),n[s]=n[s-1],n[s]+=ma.distanceTo(ga);t.setAttribute("lineDistance",new ee(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Qo.copy(n.boundingSphere),Qo.applyMatrix4(s),Qo.radius+=r,t.ray.intersectsSphere(Qo)===!1)return;td.copy(s).invert(),gr.copy(t.ray).applyMatrix4(td);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let f=Math.max(0,o.start),m=Math.min(h.count,o.start+o.count);for(let x=f,g=m-1;x<g;x+=l){let p=h.getX(x),b=h.getX(x+1),v=ta(this,t,gr,c,p,b,x);v&&e.push(v)}if(this.isLineLoop){let x=h.getX(m-1),g=h.getX(f),p=ta(this,t,gr,c,x,g,m-1);p&&e.push(p)}}else{let f=Math.max(0,o.start),m=Math.min(d.count,o.start+o.count);for(let x=f,g=m-1;x<g;x+=l){let p=ta(this,t,gr,c,x,x+1,x);p&&e.push(p)}if(this.isLineLoop){let x=ta(this,t,gr,c,m-1,f,m-1);x&&e.push(x)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function ta(i,t,e,n,s,r,o){let a=i.geometry.attributes.position;if(ma.fromBufferAttribute(a,s),ga.fromBufferAttribute(a,r),e.distanceSqToSegment(ma,ga,kl,ed)>n)return;kl.applyMatrix4(i.matrixWorld);let l=t.ray.origin.distanceTo(kl);if(!(l<t.near||l>t.far))return{distance:l,point:ed.clone().applyMatrix4(i.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:i}}var nd=new R,id=new R,Ur=class extends Yi{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[];for(let s=0,r=e.count;s<r;s+=2)nd.fromBufferAttribute(e,s),id.fromBufferAttribute(e,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+nd.distanceTo(id);t.setAttribute("lineDistance",new ee(n,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}},Nr=class extends Yi{constructor(t,e){super(t,e),this.isLineLoop=!0,this.type="LineLoop"}},Bs=class extends Ge{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new zt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},sd=new Xt,ql=new qi,ea=new Ye,na=new R,Fr=class extends pe{constructor(t=new Se,e=new Bs){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),ea.copy(n.boundingSphere),ea.applyMatrix4(s),ea.radius+=r,t.ray.intersectsSphere(ea)===!1)return;sd.copy(s).invert(),ql.copy(t.ray).applyMatrix4(sd);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=n.index,u=n.attributes.position;if(l!==null){let d=Math.max(0,o.start),f=Math.min(l.count,o.start+o.count);for(let m=d,x=f;m<x;m++){let g=l.getX(m);na.fromBufferAttribute(u,g),rd(na,g,c,s,t,e,this)}}else{let d=Math.max(0,o.start),f=Math.min(u.count,o.start+o.count);for(let m=d,x=f;m<x;m++)na.fromBufferAttribute(u,m),rd(na,m,c,s,t,e,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function rd(i,t,e,n,s,r,o){let a=ql.distanceSqToPoint(i);if(a<e){let c=new R;ql.closestPointToPoint(i,c),c.applyMatrix4(n);let l=s.ray.origin.distanceTo(c);if(l<s.near||l>s.far)return;r.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var Si=class extends De{constructor(t,e,n=Ti,s,r,o,a=_e,c=_e,l,h=Es,u=1){if(h!==Es&&h!==Zs)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:t,height:e,depth:u};super(d,s,r,o,a,c,h,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Is(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},Or=class extends De{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}};var Yl=class i extends Se{constructor(t=1,e=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:n,thetaLength:s},e=Math.max(3,e);let r=[],o=[],a=[],c=[],l=new R,h=new ut;o.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let u=0,d=3;u<=e;u++,d+=3){let f=n+u/e*s;l.x=t*Math.cos(f),l.y=t*Math.sin(f),o.push(l.x,l.y,l.z),a.push(0,0,1),h.x=(o[d]/t+1)/2,h.y=(o[d+1]/t+1)/2,c.push(h.x,h.y)}for(let u=1;u<=e;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new ee(o,3)),this.setAttribute("normal",new ee(a,3)),this.setAttribute("uv",new ee(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.segments,t.thetaStart,t.thetaLength)}},xa=class i extends Se{constructor(t=1,e=1,n=1,s=32,r=1,o=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:c};let l=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],d=[],f=[],m=0,x=[],g=n/2,p=0;b(),o===!1&&(t>0&&v(!0),e>0&&v(!1)),this.setIndex(h),this.setAttribute("position",new ee(u,3)),this.setAttribute("normal",new ee(d,3)),this.setAttribute("uv",new ee(f,2));function b(){let _=new R,w=new R,A=0,C=(e-t)/n;for(let P=0;P<=r;P++){let S=[],y=P/r,E=y*(e-t)+t;for(let D=0;D<=s;D++){let F=D/s,k=F*c+a,U=Math.sin(k),O=Math.cos(k);w.x=E*U,w.y=-y*n+g,w.z=E*O,u.push(w.x,w.y,w.z),_.set(U,C,O).normalize(),d.push(_.x,_.y,_.z),f.push(F,1-y),S.push(m++)}x.push(S)}for(let P=0;P<s;P++)for(let S=0;S<r;S++){let y=x[S][P],E=x[S+1][P],D=x[S+1][P+1],F=x[S][P+1];(t>0||S!==0)&&(h.push(y,E,F),A+=3),(e>0||S!==r-1)&&(h.push(E,D,F),A+=3)}l.addGroup(p,A,0),p+=A}function v(_){let w=m,A=new ut,C=new R,P=0,S=_===!0?t:e,y=_===!0?1:-1;for(let D=1;D<=s;D++)u.push(0,g*y,0),d.push(0,y,0),f.push(.5,.5),m++;let E=m;for(let D=0;D<=s;D++){let k=D/s*c+a,U=Math.cos(k),O=Math.sin(k);C.x=S*O,C.y=g*y,C.z=S*U,u.push(C.x,C.y,C.z),d.push(0,y,0),A.x=U*.5+.5,A.y=O*.5*y+.5,f.push(A.x,A.y),m++}for(let D=0;D<s;D++){let F=w+D,k=E+D;_===!0?h.push(k,k+1,F):h.push(k+1,k,F),P+=3}l.addGroup(p,P,_===!0?1:2),p+=P}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Zl=class i extends xa{constructor(t=1,e=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,t,e,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(t){return new i(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},zs=class i extends Se{constructor(t=[],e=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:s};let r=[],o=[];a(s),l(n),h(),this.setAttribute("position",new ee(r,3)),this.setAttribute("normal",new ee(r.slice(),3)),this.setAttribute("uv",new ee(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(b){let v=new R,_=new R,w=new R;for(let A=0;A<e.length;A+=3)f(e[A+0],v),f(e[A+1],_),f(e[A+2],w),c(v,_,w,b)}function c(b,v,_,w){let A=w+1,C=[];for(let P=0;P<=A;P++){C[P]=[];let S=b.clone().lerp(_,P/A),y=v.clone().lerp(_,P/A),E=A-P;for(let D=0;D<=E;D++)D===0&&P===A?C[P][D]=S:C[P][D]=S.clone().lerp(y,D/E)}for(let P=0;P<A;P++)for(let S=0;S<2*(A-P)-1;S++){let y=Math.floor(S/2);S%2===0?(d(C[P][y+1]),d(C[P+1][y]),d(C[P][y])):(d(C[P][y+1]),d(C[P+1][y+1]),d(C[P+1][y]))}}function l(b){let v=new R;for(let _=0;_<r.length;_+=3)v.x=r[_+0],v.y=r[_+1],v.z=r[_+2],v.normalize().multiplyScalar(b),r[_+0]=v.x,r[_+1]=v.y,r[_+2]=v.z}function h(){let b=new R;for(let v=0;v<r.length;v+=3){b.x=r[v+0],b.y=r[v+1],b.z=r[v+2];let _=g(b)/2/Math.PI+.5,w=p(b)/Math.PI+.5;o.push(_,1-w)}m(),u()}function u(){for(let b=0;b<o.length;b+=6){let v=o[b+0],_=o[b+2],w=o[b+4],A=Math.max(v,_,w),C=Math.min(v,_,w);A>.9&&C<.1&&(v<.2&&(o[b+0]+=1),_<.2&&(o[b+2]+=1),w<.2&&(o[b+4]+=1))}}function d(b){r.push(b.x,b.y,b.z)}function f(b,v){let _=b*3;v.x=t[_+0],v.y=t[_+1],v.z=t[_+2]}function m(){let b=new R,v=new R,_=new R,w=new R,A=new ut,C=new ut,P=new ut;for(let S=0,y=0;S<r.length;S+=9,y+=6){b.set(r[S+0],r[S+1],r[S+2]),v.set(r[S+3],r[S+4],r[S+5]),_.set(r[S+6],r[S+7],r[S+8]),A.set(o[y+0],o[y+1]),C.set(o[y+2],o[y+3]),P.set(o[y+4],o[y+5]),w.copy(b).add(v).add(_).divideScalar(3);let E=g(w);x(A,y+0,b,E),x(C,y+2,v,E),x(P,y+4,_,E)}}function x(b,v,_,w){w<0&&b.x===1&&(o[v]=b.x-1),_.x===0&&_.z===0&&(o[v]=w/2/Math.PI+.5)}function g(b){return Math.atan2(b.z,-b.x)}function p(b){return Math.atan2(-b.y,Math.sqrt(b.x*b.x+b.z*b.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.vertices,t.indices,t.radius,t.details)}},Kl=class i extends zs{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,s=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-n,0,-s,n,0,s,-n,0,s,n,-s,-n,0,-s,n,0,s,-n,0,s,n,0,-n,0,-s,n,0,-s,-n,0,s,n,0,s],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,t,e),this.type="DodecahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}};var sn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,s=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),r+=n.distanceTo(s),e.push(r),s=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let n=this.getLengths(),s=0,r=n.length,o;e?o=e:o=t*n[r-1];let a=0,c=r-1,l;for(;a<=c;)if(s=Math.floor(a+(c-a)/2),l=n[s]-o,l<0)a=s+1;else if(l>0)c=s-1;else{c=s;break}if(s=c,n[s]===o)return s/(r-1);let h=n[s],d=n[s+1]-h,f=(o-h)/d;return(s+f)/(r-1)}getTangent(t,e){let s=t-1e-4,r=t+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),c=e||(o.isVector2?new ut:new R);return c.copy(a).sub(o).normalize(),c}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e=!1){let n=new R,s=[],r=[],o=[],a=new R,c=new Xt;for(let f=0;f<=t;f++){let m=f/t;s[f]=this.getTangentAt(m,new R)}r[0]=new R,o[0]=new R;let l=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),d=Math.abs(s[0].z);h<=l&&(l=h,n.set(1,0,0)),u<=l&&(l=u,n.set(0,1,0)),d<=l&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let f=1;f<=t;f++){if(r[f]=r[f-1].clone(),o[f]=o[f-1].clone(),a.crossVectors(s[f-1],s[f]),a.length()>Number.EPSILON){a.normalize();let m=Math.acos($t(s[f-1].dot(s[f]),-1,1));r[f].applyMatrix4(c.makeRotationAxis(a,m))}o[f].crossVectors(s[f],r[f])}if(e===!0){let f=Math.acos($t(r[0].dot(r[t]),-1,1));f/=t,s[0].dot(a.crossVectors(r[0],r[t]))>0&&(f=-f);for(let m=1;m<=t;m++)r[m].applyMatrix4(c.makeRotationAxis(s[m],f*m)),o[m].crossVectors(s[m],r[m])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}},Vs=class extends sn{constructor(t=0,e=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=c}getPoint(t,e=new ut){let n=e,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+t*r,c=this.aX+this.xRadius*Math.cos(a),l=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),d=c-this.aX,f=l-this.aY;c=d*h-f*u+this.aX,l=d*u+f*h+this.aY}return n.set(c,l)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},_a=class extends Vs{constructor(t,e,n,s,r,o){super(t,e,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};function Ph(){let i=0,t=0,e=0,n=0;function s(r,o,a,c){i=r,t=a,e=-3*r+3*o-2*a-c,n=2*r-2*o+a+c}return{initCatmullRom:function(r,o,a,c,l){s(o,a,l*(a-r),l*(c-o))},initNonuniformCatmullRom:function(r,o,a,c,l,h,u){let d=(o-r)/l-(a-r)/(l+h)+(a-o)/h,f=(a-o)/h-(c-o)/(h+u)+(c-a)/u;d*=h,f*=h,s(o,a,d,f)},calc:function(r){let o=r*r,a=o*r;return i+t*r+e*o+n*a}}}var ia=new R,Ul=new Ph,Nl=new Ph,Fl=new Ph,va=class extends sn{constructor(t=[],e=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=s}getPoint(t,e=new R){let n=e,s=this.points,r=s.length,o=(r-(this.closed?0:1))*t,a=Math.floor(o),c=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:c===0&&a===r-1&&(a=r-2,c=1);let l,h;this.closed||a>0?l=s[(a-1)%r]:(ia.subVectors(s[0],s[1]).add(s[0]),l=ia);let u=s[a%r],d=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(ia.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=ia),this.curveType==="centripetal"||this.curveType==="chordal"){let f=this.curveType==="chordal"?.5:.25,m=Math.pow(l.distanceToSquared(u),f),x=Math.pow(u.distanceToSquared(d),f),g=Math.pow(d.distanceToSquared(h),f);x<1e-4&&(x=1),m<1e-4&&(m=x),g<1e-4&&(g=x),Ul.initNonuniformCatmullRom(l.x,u.x,d.x,h.x,m,x,g),Nl.initNonuniformCatmullRom(l.y,u.y,d.y,h.y,m,x,g),Fl.initNonuniformCatmullRom(l.z,u.z,d.z,h.z,m,x,g)}else this.curveType==="catmullrom"&&(Ul.initCatmullRom(l.x,u.x,d.x,h.x,this.tension),Nl.initCatmullRom(l.y,u.y,d.y,h.y,this.tension),Fl.initCatmullRom(l.z,u.z,d.z,h.z,this.tension));return n.set(Ul.calc(c),Nl.calc(c),Fl.calc(c)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new R().fromArray(s))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};function od(i,t,e,n,s){let r=(n-t)*.5,o=(s-e)*.5,a=i*i,c=i*a;return(2*e-2*n+r+o)*c+(-3*e+3*n-2*r-o)*a+r*i+e}function L0(i,t){let e=1-i;return e*e*t}function D0(i,t){return 2*(1-i)*i*t}function k0(i,t){return i*i*t}function Mr(i,t,e,n){return L0(i,t)+D0(i,e)+k0(i,n)}function U0(i,t){let e=1-i;return e*e*e*t}function N0(i,t){let e=1-i;return 3*e*e*i*t}function F0(i,t){return 3*(1-i)*i*i*t}function O0(i,t){return i*i*i*t}function br(i,t,e,n,s){return U0(i,t)+N0(i,e)+F0(i,n)+O0(i,s)}var Br=class extends sn{constructor(t=new ut,e=new ut,n=new ut,s=new ut){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new ut){let n=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(br(t,s.x,r.x,o.x,a.x),br(t,s.y,r.y,o.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},ya=class extends sn{constructor(t=new R,e=new R,n=new R,s=new R){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new R){let n=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(br(t,s.x,r.x,o.x,a.x),br(t,s.y,r.y,o.y,a.y),br(t,s.z,r.z,o.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},zr=class extends sn{constructor(t=new ut,e=new ut){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new ut){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new ut){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Ma=class extends sn{constructor(t=new R,e=new R){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new R){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new R){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Vr=class extends sn{constructor(t=new ut,e=new ut,n=new ut){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new ut){let n=e,s=this.v0,r=this.v1,o=this.v2;return n.set(Mr(t,s.x,r.x,o.x),Mr(t,s.y,r.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},ba=class extends sn{constructor(t=new R,e=new R,n=new R){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new R){let n=e,s=this.v0,r=this.v1,o=this.v2;return n.set(Mr(t,s.x,r.x,o.x),Mr(t,s.y,r.y,o.y),Mr(t,s.z,r.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Hr=class extends sn{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new ut){let n=e,s=this.points,r=(s.length-1)*t,o=Math.floor(r),a=r-o,c=s[o===0?o:o-1],l=s[o],h=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return n.set(od(a,c.x,l.x,h.x,u.x),od(a,c.y,l.y,h.y,u.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new ut().fromArray(s))}return this}},$l=Object.freeze({__proto__:null,ArcCurve:_a,CatmullRomCurve3:va,CubicBezierCurve:Br,CubicBezierCurve3:ya,EllipseCurve:Vs,LineCurve:zr,LineCurve3:Ma,QuadraticBezierCurve:Vr,QuadraticBezierCurve3:ba,SplineCurve:Hr}),Sa=class extends sn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(t){this.curves.push(t)}closePath(){let t=this.curves[0].getPoint(0),e=this.curves[this.curves.length-1].getPoint(1);if(!t.equals(e)){let n=t.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new $l[n](e,t))}return this}getPoint(t,e){let n=t*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let o=s[r]-n,a=this.curves[r],c=a.getLength(),l=c===0?0:1-o/c;return a.getPointAt(l,e)}r++}return null}getLength(){let t=this.getCurveLengths();return t[t.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let t=[],e=0;for(let n=0,s=this.curves.length;n<s;n++)e+=this.curves[n].getLength(),t.push(e);return this.cacheLengths=t,t}getSpacedPoints(t=40){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return this.autoClose&&e.push(e[0]),e}getPoints(t=12){let e=[],n;for(let s=0,r=this.curves;s<r.length;s++){let o=r[s],a=o.isEllipseCurve?t*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?t*o.points.length:t,c=o.getPoints(a);for(let l=0;l<c.length;l++){let h=c[l];n&&n.equals(h)||(e.push(h),n=h)}}return this.autoClose&&e.length>1&&!e[e.length-1].equals(e[0])&&e.push(e[0]),e}copy(t){super.copy(t),this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){let s=t.curves[e];this.curves.push(s.clone())}return this.autoClose=t.autoClose,this}toJSON(){let t=super.toJSON();t.autoClose=this.autoClose,t.curves=[];for(let e=0,n=this.curves.length;e<n;e++){let s=this.curves[e];t.curves.push(s.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.autoClose=t.autoClose,this.curves=[];for(let e=0,n=t.curves.length;e<n;e++){let s=t.curves[e];this.curves.push(new $l[s.type]().fromJSON(s))}return this}},Gr=class extends Sa{constructor(t){super(),this.type="Path",this.currentPoint=new ut,t&&this.setFromPoints(t)}setFromPoints(t){this.moveTo(t[0].x,t[0].y);for(let e=1,n=t.length;e<n;e++)this.lineTo(t[e].x,t[e].y);return this}moveTo(t,e){return this.currentPoint.set(t,e),this}lineTo(t,e){let n=new zr(this.currentPoint.clone(),new ut(t,e));return this.curves.push(n),this.currentPoint.set(t,e),this}quadraticCurveTo(t,e,n,s){let r=new Vr(this.currentPoint.clone(),new ut(t,e),new ut(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(t,e,n,s,r,o){let a=new Br(this.currentPoint.clone(),new ut(t,e),new ut(n,s),new ut(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(t){let e=[this.currentPoint.clone()].concat(t),n=new Hr(e);return this.curves.push(n),this.currentPoint.copy(t[t.length-1]),this}arc(t,e,n,s,r,o){let a=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(t+a,e+c,n,s,r,o),this}absarc(t,e,n,s,r,o){return this.absellipse(t,e,n,n,s,r,o),this}ellipse(t,e,n,s,r,o,a,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(t+l,e+h,n,s,r,o,a,c),this}absellipse(t,e,n,s,r,o,a,c){let l=new Vs(t,e,n,s,r,o,a,c);if(this.curves.length>0){let u=l.getPoint(0);u.equals(this.currentPoint)||this.lineTo(u.x,u.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(t){return super.copy(t),this.currentPoint.copy(t.currentPoint),this}toJSON(){let t=super.toJSON();return t.currentPoint=this.currentPoint.toArray(),t}fromJSON(t){return super.fromJSON(t),this.currentPoint.fromArray(t.currentPoint),this}},wa=class extends Gr{constructor(t){super(t),this.uuid=ln(),this.type="Shape",this.holes=[]}getPointsHoles(t){let e=[];for(let n=0,s=this.holes.length;n<s;n++)e[n]=this.holes[n].getPoints(t);return e}extractPoints(t){return{shape:this.getPoints(t),holes:this.getPointsHoles(t)}}copy(t){super.copy(t),this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){let s=t.holes[e];this.holes.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.uuid=this.uuid,t.holes=[];for(let e=0,n=this.holes.length;e<n;e++){let s=this.holes[e];t.holes.push(s.toJSON())}return t}fromJSON(t){super.fromJSON(t),this.uuid=t.uuid,this.holes=[];for(let e=0,n=t.holes.length;e<n;e++){let s=t.holes[e];this.holes.push(new Gr().fromJSON(s))}return this}};function B0(i,t,e=2){let n=t&&t.length,s=n?t[0]*e:i.length,r=rp(i,0,s,e,!0),o=[];if(!r||r.next===r.prev)return o;let a,c,l;if(n&&(r=W0(i,t,r,e)),i.length>80*e){a=1/0,c=1/0;let h=-1/0,u=-1/0;for(let d=e;d<s;d+=e){let f=i[d],m=i[d+1];f<a&&(a=f),m<c&&(c=m),f>h&&(h=f),m>u&&(u=m)}l=Math.max(h-a,u-c),l=l!==0?32767/l:0}return Wr(r,o,e,a,c,l,0),o}function rp(i,t,e,n,s){let r;if(s===ex(i,t,e,n)>0)for(let o=t;o<e;o+=n)r=ad(o/n|0,i[o],i[o+1],r);else for(let o=e-n;o>=t;o-=n)r=ad(o/n|0,i[o],i[o+1],r);return r&&Hs(r,r.next)&&(qr(r),r=r.next),r}function Zi(i,t){if(!i)return i;t||(t=i);let e=i,n;do if(n=!1,!e.steiner&&(Hs(e,e.next)||xe(e.prev,e,e.next)===0)){if(qr(e),e=t=e.prev,e===e.next)break;n=!0}else e=e.next;while(n||e!==t);return t}function Wr(i,t,e,n,s,r,o){if(!i)return;!o&&r&&K0(i,n,s,r);let a=i;for(;i.prev!==i.next;){let c=i.prev,l=i.next;if(r?V0(i,n,s,r):z0(i)){t.push(c.i,i.i,l.i),qr(i),i=l.next,a=l.next;continue}if(i=l,i===a){o?o===1?(i=H0(Zi(i),t),Wr(i,t,e,n,s,r,2)):o===2&&G0(i,t,e,n,s,r):Wr(Zi(i),t,e,n,s,r,1);break}}}function z0(i){let t=i.prev,e=i,n=i.next;if(xe(t,e,n)>=0)return!1;let s=t.x,r=e.x,o=n.x,a=t.y,c=e.y,l=n.y,h=Math.min(s,r,o),u=Math.min(a,c,l),d=Math.max(s,r,o),f=Math.max(a,c,l),m=n.next;for(;m!==t;){if(m.x>=h&&m.x<=d&&m.y>=u&&m.y<=f&&_r(s,a,r,c,o,l,m.x,m.y)&&xe(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function V0(i,t,e,n){let s=i.prev,r=i,o=i.next;if(xe(s,r,o)>=0)return!1;let a=s.x,c=r.x,l=o.x,h=s.y,u=r.y,d=o.y,f=Math.min(a,c,l),m=Math.min(h,u,d),x=Math.max(a,c,l),g=Math.max(h,u,d),p=Jl(f,m,t,e,n),b=Jl(x,g,t,e,n),v=i.prevZ,_=i.nextZ;for(;v&&v.z>=p&&_&&_.z<=b;){if(v.x>=f&&v.x<=x&&v.y>=m&&v.y<=g&&v!==s&&v!==o&&_r(a,h,c,u,l,d,v.x,v.y)&&xe(v.prev,v,v.next)>=0||(v=v.prevZ,_.x>=f&&_.x<=x&&_.y>=m&&_.y<=g&&_!==s&&_!==o&&_r(a,h,c,u,l,d,_.x,_.y)&&xe(_.prev,_,_.next)>=0))return!1;_=_.nextZ}for(;v&&v.z>=p;){if(v.x>=f&&v.x<=x&&v.y>=m&&v.y<=g&&v!==s&&v!==o&&_r(a,h,c,u,l,d,v.x,v.y)&&xe(v.prev,v,v.next)>=0)return!1;v=v.prevZ}for(;_&&_.z<=b;){if(_.x>=f&&_.x<=x&&_.y>=m&&_.y<=g&&_!==s&&_!==o&&_r(a,h,c,u,l,d,_.x,_.y)&&xe(_.prev,_,_.next)>=0)return!1;_=_.nextZ}return!0}function H0(i,t){let e=i;do{let n=e.prev,s=e.next.next;!Hs(n,s)&&ap(n,e,e.next,s)&&Xr(n,s)&&Xr(s,n)&&(t.push(n.i,e.i,s.i),qr(e),qr(e.next),e=i=s),e=e.next}while(e!==i);return Zi(e)}function G0(i,t,e,n,s,r){let o=i;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&j0(o,a)){let c=cp(o,a);o=Zi(o,o.next),c=Zi(c,c.next),Wr(o,t,e,n,s,r,0),Wr(c,t,e,n,s,r,0);return}a=a.next}o=o.next}while(o!==i)}function W0(i,t,e,n){let s=[];for(let r=0,o=t.length;r<o;r++){let a=t[r]*n,c=r<o-1?t[r+1]*n:i.length,l=rp(i,a,c,n,!1);l===l.next&&(l.steiner=!0),s.push(J0(l))}s.sort(X0);for(let r=0;r<s.length;r++)e=q0(s[r],e);return e}function X0(i,t){let e=i.x-t.x;if(e===0&&(e=i.y-t.y,e===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(t.next.y-t.y)/(t.next.x-t.x);e=n-s}return e}function q0(i,t){let e=Y0(i,t);if(!e)return t;let n=cp(e,i);return Zi(n,n.next),Zi(e,e.next)}function Y0(i,t){let e=t,n=i.x,s=i.y,r=-1/0,o;if(Hs(i,e))return e;do{if(Hs(i,e.next))return e.next;if(s<=e.y&&s>=e.next.y&&e.next.y!==e.y){let u=e.x+(s-e.y)*(e.next.x-e.x)/(e.next.y-e.y);if(u<=n&&u>r&&(r=u,o=e.x<e.next.x?e:e.next,u===n))return o}e=e.next}while(e!==t);if(!o)return null;let a=o,c=o.x,l=o.y,h=1/0;e=o;do{if(n>=e.x&&e.x>=c&&n!==e.x&&op(s<l?n:r,s,c,l,s<l?r:n,s,e.x,e.y)){let u=Math.abs(s-e.y)/(n-e.x);Xr(e,i)&&(u<h||u===h&&(e.x>o.x||e.x===o.x&&Z0(o,e)))&&(o=e,h=u)}e=e.next}while(e!==a);return o}function Z0(i,t){return xe(i.prev,i,t.prev)<0&&xe(t.next,i,i.next)<0}function K0(i,t,e,n){let s=i;do s.z===0&&(s.z=Jl(s.x,s.y,t,e,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,$0(s)}function $0(i){let t,e=1;do{let n=i,s;i=null;let r=null;for(t=0;n;){t++;let o=n,a=0;for(let l=0;l<e&&(a++,o=o.nextZ,!!o);l++);let c=e;for(;a>0||c>0&&o;)a!==0&&(c===0||!o||n.z<=o.z)?(s=n,n=n.nextZ,a--):(s=o,o=o.nextZ,c--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=o}r.nextZ=null,e*=2}while(t>1);return i}function Jl(i,t,e,n,s){return i=(i-e)*s|0,t=(t-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,i|t<<1}function J0(i){let t=i,e=i;do(t.x<e.x||t.x===e.x&&t.y<e.y)&&(e=t),t=t.next;while(t!==i);return e}function op(i,t,e,n,s,r,o,a){return(s-o)*(t-a)>=(i-o)*(r-a)&&(i-o)*(n-a)>=(e-o)*(t-a)&&(e-o)*(r-a)>=(s-o)*(n-a)}function _r(i,t,e,n,s,r,o,a){return!(i===o&&t===a)&&op(i,t,e,n,s,r,o,a)}function j0(i,t){return i.next.i!==t.i&&i.prev.i!==t.i&&!Q0(i,t)&&(Xr(i,t)&&Xr(t,i)&&tx(i,t)&&(xe(i.prev,i,t.prev)||xe(i,t.prev,t))||Hs(i,t)&&xe(i.prev,i,i.next)>0&&xe(t.prev,t,t.next)>0)}function xe(i,t,e){return(t.y-i.y)*(e.x-t.x)-(t.x-i.x)*(e.y-t.y)}function Hs(i,t){return i.x===t.x&&i.y===t.y}function ap(i,t,e,n){let s=ra(xe(i,t,e)),r=ra(xe(i,t,n)),o=ra(xe(e,n,i)),a=ra(xe(e,n,t));return!!(s!==r&&o!==a||s===0&&sa(i,e,t)||r===0&&sa(i,n,t)||o===0&&sa(e,i,n)||a===0&&sa(e,t,n))}function sa(i,t,e){return t.x<=Math.max(i.x,e.x)&&t.x>=Math.min(i.x,e.x)&&t.y<=Math.max(i.y,e.y)&&t.y>=Math.min(i.y,e.y)}function ra(i){return i>0?1:i<0?-1:0}function Q0(i,t){let e=i;do{if(e.i!==i.i&&e.next.i!==i.i&&e.i!==t.i&&e.next.i!==t.i&&ap(e,e.next,i,t))return!0;e=e.next}while(e!==i);return!1}function Xr(i,t){return xe(i.prev,i,i.next)<0?xe(i,t,i.next)>=0&&xe(i,i.prev,t)>=0:xe(i,t,i.prev)<0||xe(i,i.next,t)<0}function tx(i,t){let e=i,n=!1,s=(i.x+t.x)/2,r=(i.y+t.y)/2;do e.y>r!=e.next.y>r&&e.next.y!==e.y&&s<(e.next.x-e.x)*(r-e.y)/(e.next.y-e.y)+e.x&&(n=!n),e=e.next;while(e!==i);return n}function cp(i,t){let e=jl(i.i,i.x,i.y),n=jl(t.i,t.x,t.y),s=i.next,r=t.prev;return i.next=t,t.prev=i,e.next=s,s.prev=e,n.next=e,e.prev=n,r.next=n,n.prev=r,n}function ad(i,t,e,n){let s=jl(i,t,e);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function qr(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function jl(i,t,e){return{i,x:t,y:e,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function ex(i,t,e,n){let s=0;for(let r=t,o=e-n;r<e;r+=n)s+=(i[o]-i[r])*(i[r+1]+i[o+1]),o=r;return s}var Ql=class{static triangulate(t,e,n=2){return B0(t,e,n)}},zi=class i{static area(t){let e=t.length,n=0;for(let s=e-1,r=0;r<e;s=r++)n+=t[s].x*t[r].y-t[r].x*t[s].y;return n*.5}static isClockWise(t){return i.area(t)<0}static triangulateShape(t,e){let n=[],s=[],r=[];cd(t),ld(n,t);let o=t.length;e.forEach(cd);for(let c=0;c<e.length;c++)s.push(o),o+=e[c].length,ld(n,e[c]);let a=Ql.triangulate(n,s);for(let c=0;c<a.length;c+=3)r.push(a.slice(c,c+3));return r}};function cd(i){let t=i.length;t>2&&i[t-1].equals(i[0])&&i.pop()}function ld(i,t){for(let e=0;e<t.length;e++)i.push(t[e].x),i.push(t[e].y)}var th=class i extends Se{constructor(t=new wa([new ut(.5,.5),new ut(-.5,.5),new ut(-.5,-.5),new ut(.5,-.5)]),e={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:t,options:e},t=Array.isArray(t)?t:[t];let n=this,s=[],r=[];for(let a=0,c=t.length;a<c;a++){let l=t[a];o(l)}this.setAttribute("position",new ee(s,3)),this.setAttribute("uv",new ee(r,2)),this.computeVertexNormals();function o(a){let c=[],l=e.curveSegments!==void 0?e.curveSegments:12,h=e.steps!==void 0?e.steps:1,u=e.depth!==void 0?e.depth:1,d=e.bevelEnabled!==void 0?e.bevelEnabled:!0,f=e.bevelThickness!==void 0?e.bevelThickness:.2,m=e.bevelSize!==void 0?e.bevelSize:f-.1,x=e.bevelOffset!==void 0?e.bevelOffset:0,g=e.bevelSegments!==void 0?e.bevelSegments:3,p=e.extrudePath,b=e.UVGenerator!==void 0?e.UVGenerator:nx,v,_=!1,w,A,C,P;p&&(v=p.getSpacedPoints(h),_=!0,d=!1,w=p.computeFrenetFrames(h,!1),A=new R,C=new R,P=new R),d||(g=0,f=0,m=0,x=0);let S=a.extractPoints(l),y=S.shape,E=S.holes;if(!zi.isClockWise(y)){y=y.reverse();for(let $=0,Y=E.length;$<Y;$++){let J=E[$];zi.isClockWise(J)&&(E[$]=J.reverse())}}function F($){let J=10000000000000001e-36,nt=$[0];for(let ft=1;ft<=$.length;ft++){let ht=ft%$.length,lt=$[ht],Ft=lt.x-nt.x,Bt=lt.y-nt.y,I=Ft*Ft+Bt*Bt,M=Math.max(Math.abs(lt.x),Math.abs(lt.y),Math.abs(nt.x),Math.abs(nt.y)),V=J*M*M;if(I<=V){$.splice(ht,1),ft--;continue}nt=lt}}F(y),E.forEach(F);let k=E.length,U=y;for(let $=0;$<k;$++){let Y=E[$];y=y.concat(Y)}function O($,Y,J){return Y||console.error("THREE.ExtrudeGeometry: vec does not exist"),$.clone().addScaledVector(Y,J)}let W=y.length;function B($,Y,J){let nt,ft,ht,lt=$.x-Y.x,Ft=$.y-Y.y,Bt=J.x-$.x,I=J.y-$.y,M=lt*lt+Ft*Ft,V=lt*I-Ft*Bt;if(Math.abs(V)>Number.EPSILON){let X=Math.sqrt(M),at=Math.sqrt(Bt*Bt+I*I),j=Y.x-Ft/X,Ut=Y.y+lt/X,xt=J.x-I/at,Lt=J.y+Bt/at,Dt=((xt-j)*I-(Lt-Ut)*Bt)/(lt*I-Ft*Bt);nt=j+lt*Dt-$.x,ft=Ut+Ft*Dt-$.y;let dt=nt*nt+ft*ft;if(dt<=2)return new ut(nt,ft);ht=Math.sqrt(dt/2)}else{let X=!1;lt>Number.EPSILON?Bt>Number.EPSILON&&(X=!0):lt<-Number.EPSILON?Bt<-Number.EPSILON&&(X=!0):Math.sign(Ft)===Math.sign(I)&&(X=!0),X?(nt=-Ft,ft=lt,ht=Math.sqrt(M)):(nt=lt,ft=Ft,ht=Math.sqrt(M/2))}return new ut(nt/ht,ft/ht)}let tt=[];for(let $=0,Y=U.length,J=Y-1,nt=$+1;$<Y;$++,J++,nt++)J===Y&&(J=0),nt===Y&&(nt=0),tt[$]=B(U[$],U[J],U[nt]);let et=[],st,bt=tt.concat();for(let $=0,Y=k;$<Y;$++){let J=E[$];st=[];for(let nt=0,ft=J.length,ht=ft-1,lt=nt+1;nt<ft;nt++,ht++,lt++)ht===ft&&(ht=0),lt===ft&&(lt=0),st[nt]=B(J[nt],J[ht],J[lt]);et.push(st),bt=bt.concat(st)}let _t;if(g===0)_t=zi.triangulateShape(U,E);else{let $=[],Y=[];for(let J=0;J<g;J++){let nt=J/g,ft=f*Math.cos(nt*Math.PI/2),ht=m*Math.sin(nt*Math.PI/2)+x;for(let lt=0,Ft=U.length;lt<Ft;lt++){let Bt=O(U[lt],tt[lt],ht);ot(Bt.x,Bt.y,-ft),nt===0&&$.push(Bt)}for(let lt=0,Ft=k;lt<Ft;lt++){let Bt=E[lt];st=et[lt];let I=[];for(let M=0,V=Bt.length;M<V;M++){let X=O(Bt[M],st[M],ht);ot(X.x,X.y,-ft),nt===0&&I.push(X)}nt===0&&Y.push(I)}}_t=zi.triangulateShape($,Y)}let Et=_t.length,Rt=m+x;for(let $=0;$<W;$++){let Y=d?O(y[$],bt[$],Rt):y[$];_?(C.copy(w.normals[0]).multiplyScalar(Y.x),A.copy(w.binormals[0]).multiplyScalar(Y.y),P.copy(v[0]).add(C).add(A),ot(P.x,P.y,P.z)):ot(Y.x,Y.y,0)}for(let $=1;$<=h;$++)for(let Y=0;Y<W;Y++){let J=d?O(y[Y],bt[Y],Rt):y[Y];_?(C.copy(w.normals[$]).multiplyScalar(J.x),A.copy(w.binormals[$]).multiplyScalar(J.y),P.copy(v[$]).add(C).add(A),ot(P.x,P.y,P.z)):ot(J.x,J.y,u/h*$)}for(let $=g-1;$>=0;$--){let Y=$/g,J=f*Math.cos(Y*Math.PI/2),nt=m*Math.sin(Y*Math.PI/2)+x;for(let ft=0,ht=U.length;ft<ht;ft++){let lt=O(U[ft],tt[ft],nt);ot(lt.x,lt.y,u+J)}for(let ft=0,ht=E.length;ft<ht;ft++){let lt=E[ft];st=et[ft];for(let Ft=0,Bt=lt.length;Ft<Bt;Ft++){let I=O(lt[Ft],st[Ft],nt);_?ot(I.x,I.y+v[h-1].y,v[h-1].x+J):ot(I.x,I.y,u+J)}}}Q(),G();function Q(){let $=s.length/3;if(d){let Y=0,J=W*Y;for(let nt=0;nt<Et;nt++){let ft=_t[nt];q(ft[2]+J,ft[1]+J,ft[0]+J)}Y=h+g*2,J=W*Y;for(let nt=0;nt<Et;nt++){let ft=_t[nt];q(ft[0]+J,ft[1]+J,ft[2]+J)}}else{for(let Y=0;Y<Et;Y++){let J=_t[Y];q(J[2],J[1],J[0])}for(let Y=0;Y<Et;Y++){let J=_t[Y];q(J[0]+W*h,J[1]+W*h,J[2]+W*h)}}n.addGroup($,s.length/3-$,0)}function G(){let $=s.length/3,Y=0;it(U,Y),Y+=U.length;for(let J=0,nt=E.length;J<nt;J++){let ft=E[J];it(ft,Y),Y+=ft.length}n.addGroup($,s.length/3-$,1)}function it($,Y){let J=$.length;for(;--J>=0;){let nt=J,ft=J-1;ft<0&&(ft=$.length-1);for(let ht=0,lt=h+g*2;ht<lt;ht++){let Ft=W*ht,Bt=W*(ht+1),I=Y+nt+Ft,M=Y+ft+Ft,V=Y+ft+Bt,X=Y+nt+Bt;vt(I,M,V,X)}}}function ot($,Y,J){c.push($),c.push(Y),c.push(J)}function q($,Y,J){Mt($),Mt(Y),Mt(J);let nt=s.length/3,ft=b.generateTopUV(n,s,nt-3,nt-2,nt-1);L(ft[0]),L(ft[1]),L(ft[2])}function vt($,Y,J,nt){Mt($),Mt(Y),Mt(nt),Mt(Y),Mt(J),Mt(nt);let ft=s.length/3,ht=b.generateSideWallUV(n,s,ft-6,ft-3,ft-2,ft-1);L(ht[0]),L(ht[1]),L(ht[3]),L(ht[1]),L(ht[2]),L(ht[3])}function Mt($){s.push(c[$*3+0]),s.push(c[$*3+1]),s.push(c[$*3+2])}function L($){r.push($.x),r.push($.y)}}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON(),e=this.parameters.shapes,n=this.parameters.options;return ix(e,n,t)}static fromJSON(t,e){let n=[];for(let r=0,o=t.shapes.length;r<o;r++){let a=e[t.shapes[r]];n.push(a)}let s=t.options.extrudePath;return s!==void 0&&(t.options.extrudePath=new $l[s.type]().fromJSON(s)),new i(n,t.options)}},nx={generateTopUV:function(i,t,e,n,s){let r=t[e*3],o=t[e*3+1],a=t[n*3],c=t[n*3+1],l=t[s*3],h=t[s*3+1];return[new ut(r,o),new ut(a,c),new ut(l,h)]},generateSideWallUV:function(i,t,e,n,s,r){let o=t[e*3],a=t[e*3+1],c=t[e*3+2],l=t[n*3],h=t[n*3+1],u=t[n*3+2],d=t[s*3],f=t[s*3+1],m=t[s*3+2],x=t[r*3],g=t[r*3+1],p=t[r*3+2];return Math.abs(a-h)<Math.abs(o-l)?[new ut(o,1-c),new ut(l,1-u),new ut(d,1-m),new ut(x,1-p)]:[new ut(a,1-c),new ut(h,1-u),new ut(f,1-m),new ut(g,1-p)]}};function ix(i,t,e){if(e.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];e.shapes.push(r.uuid)}else e.shapes.push(i.uuid);return e.options=Object.assign({},t),t.extrudePath!==void 0&&(e.options.extrudePath=t.extrudePath.toJSON()),e}var eh=class i extends zs{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}};var nh=class i extends zs{constructor(t=1,e=0){let n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],s=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,s,t,e),this.type="OctahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}},ti=class i extends Se{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,o=e/2,a=Math.floor(n),c=Math.floor(s),l=a+1,h=c+1,u=t/a,d=e/c,f=[],m=[],x=[],g=[];for(let p=0;p<h;p++){let b=p*d-o;for(let v=0;v<l;v++){let _=v*u-r;m.push(_,-b,0),x.push(0,0,1),g.push(v/a),g.push(1-p/c)}}for(let p=0;p<c;p++)for(let b=0;b<a;b++){let v=b+l*p,_=b+l*(p+1),w=b+1+l*(p+1),A=b+1+l*p;f.push(v,_,A),f.push(_,w,A)}this.setIndex(f),this.setAttribute("position",new ee(m,3)),this.setAttribute("normal",new ee(x,3)),this.setAttribute("uv",new ee(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}},ih=class i extends Se{constructor(t=.5,e=1,n=32,s=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:t,outerRadius:e,thetaSegments:n,phiSegments:s,thetaStart:r,thetaLength:o},n=Math.max(3,n),s=Math.max(1,s);let a=[],c=[],l=[],h=[],u=t,d=(e-t)/s,f=new R,m=new ut;for(let x=0;x<=s;x++){for(let g=0;g<=n;g++){let p=r+g/n*o;f.x=u*Math.cos(p),f.y=u*Math.sin(p),c.push(f.x,f.y,f.z),l.push(0,0,1),m.x=(f.x/e+1)/2,m.y=(f.y/e+1)/2,h.push(m.x,m.y)}u+=d}for(let x=0;x<s;x++){let g=x*(n+1);for(let p=0;p<n;p++){let b=p+g,v=b,_=b+n+1,w=b+n+2,A=b+1;a.push(v,_,A),a.push(_,w,A)}}this.setIndex(a),this.setAttribute("position",new ee(c,3)),this.setAttribute("normal",new ee(l,3)),this.setAttribute("uv",new ee(h,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}};var sh=class i extends Se{constructor(t=1,e=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(o+a,Math.PI),l=0,h=[],u=new R,d=new R,f=[],m=[],x=[],g=[];for(let p=0;p<=n;p++){let b=[],v=p/n,_=0;p===0&&o===0?_=.5/e:p===n&&c===Math.PI&&(_=-.5/e);for(let w=0;w<=e;w++){let A=w/e;u.x=-t*Math.cos(s+A*r)*Math.sin(o+v*a),u.y=t*Math.cos(o+v*a),u.z=t*Math.sin(s+A*r)*Math.sin(o+v*a),m.push(u.x,u.y,u.z),d.copy(u).normalize(),x.push(d.x,d.y,d.z),g.push(A+_,1-v),b.push(l++)}h.push(b)}for(let p=0;p<n;p++)for(let b=0;b<e;b++){let v=h[p][b+1],_=h[p][b],w=h[p+1][b],A=h[p+1][b+1];(p!==0||o>0)&&f.push(v,_,A),(p!==n-1||c<Math.PI)&&f.push(_,w,A)}this.setIndex(f),this.setAttribute("position",new ee(m,3)),this.setAttribute("normal",new ee(x,3)),this.setAttribute("uv",new ee(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var rh=class i extends Se{constructor(t=1,e=.4,n=12,s=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:s,arc:r},n=Math.floor(n),s=Math.floor(s);let o=[],a=[],c=[],l=[],h=new R,u=new R,d=new R;for(let f=0;f<=n;f++)for(let m=0;m<=s;m++){let x=m/s*r,g=f/n*Math.PI*2;u.x=(t+e*Math.cos(g))*Math.cos(x),u.y=(t+e*Math.cos(g))*Math.sin(x),u.z=e*Math.sin(g),a.push(u.x,u.y,u.z),h.x=t*Math.cos(x),h.y=t*Math.sin(x),d.subVectors(u,h).normalize(),c.push(d.x,d.y,d.z),l.push(m/s),l.push(f/n)}for(let f=1;f<=n;f++)for(let m=1;m<=s;m++){let x=(s+1)*f+m-1,g=(s+1)*(f-1)+m-1,p=(s+1)*(f-1)+m,b=(s+1)*f+m;o.push(x,g,b),o.push(g,p,b)}this.setIndex(o),this.setAttribute("position",new ee(a,3)),this.setAttribute("normal",new ee(c,3)),this.setAttribute("uv",new ee(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc)}};var Ki=class extends Ge{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new zt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new zt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ac,this.normalScale=new ut(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ze,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},Ke=class extends Ki{constructor(t){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new ut(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return $t(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(e){this.ior=(1+.4*e)/(1-.4*e)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new zt(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new zt(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new zt(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(t)}get anisotropy(){return this._anisotropy}set anisotropy(t){this._anisotropy>0!=t>0&&this.version++,this._anisotropy=t}get clearcoat(){return this._clearcoat}set clearcoat(t){this._clearcoat>0!=t>0&&this.version++,this._clearcoat=t}get iridescence(){return this._iridescence}set iridescence(t){this._iridescence>0!=t>0&&this.version++,this._iridescence=t}get dispersion(){return this._dispersion}set dispersion(t){this._dispersion>0!=t>0&&this.version++,this._dispersion=t}get sheen(){return this._sheen}set sheen(t){this._sheen>0!=t>0&&this.version++,this._sheen=t}get transmission(){return this._transmission}set transmission(t){this._transmission>0!=t>0&&this.version++,this._transmission=t}copy(t){return super.copy(t),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=t.anisotropy,this.anisotropyRotation=t.anisotropyRotation,this.anisotropyMap=t.anisotropyMap,this.clearcoat=t.clearcoat,this.clearcoatMap=t.clearcoatMap,this.clearcoatRoughness=t.clearcoatRoughness,this.clearcoatRoughnessMap=t.clearcoatRoughnessMap,this.clearcoatNormalMap=t.clearcoatNormalMap,this.clearcoatNormalScale.copy(t.clearcoatNormalScale),this.dispersion=t.dispersion,this.ior=t.ior,this.iridescence=t.iridescence,this.iridescenceMap=t.iridescenceMap,this.iridescenceIOR=t.iridescenceIOR,this.iridescenceThicknessRange=[...t.iridescenceThicknessRange],this.iridescenceThicknessMap=t.iridescenceThicknessMap,this.sheen=t.sheen,this.sheenColor.copy(t.sheenColor),this.sheenColorMap=t.sheenColorMap,this.sheenRoughness=t.sheenRoughness,this.sheenRoughnessMap=t.sheenRoughnessMap,this.transmission=t.transmission,this.transmissionMap=t.transmissionMap,this.thickness=t.thickness,this.thicknessMap=t.thicknessMap,this.attenuationDistance=t.attenuationDistance,this.attenuationColor.copy(t.attenuationColor),this.specularIntensity=t.specularIntensity,this.specularIntensityMap=t.specularIntensityMap,this.specularColor.copy(t.specularColor),this.specularColorMap=t.specularColorMap,this}};var Yr=class extends Ge{constructor(t){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new zt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new zt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ac,this.normalScale=new ut(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Ze,this.combine=Va,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},Gs=class extends Ge{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Xd,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Ta=class extends Ge{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function oa(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function sx(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function rx(i){function t(s,r){return i[s]-i[r]}let e=i.length,n=new Array(e);for(let s=0;s!==e;++s)n[s]=s;return n.sort(t),n}function hd(i,t,e){let n=i.length,s=new i.constructor(n);for(let r=0,o=0;o!==n;++r){let a=e[r]*t;for(let c=0;c!==t;++c)s[o++]=i[a+c]}return s}function lp(i,t,e,n){let s=1,r=i[0];for(;r!==void 0&&r[n]===void 0;)r=i[s++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(t.push(r.time),e.push(...o)),r=i[s++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(t.push(r.time),o.toArray(e,e.length)),r=i[s++];while(r!==void 0);else do o=r[n],o!==void 0&&(t.push(r.time),e.push(o)),r=i[s++];while(r!==void 0)}var ei=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let o;e:{i:if(!(t<s)){for(let a=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=e[++n],t<s)break t}o=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(n=2,r=a);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=r,r=e[--n-1],t>=r)break t}o=n,n=0;break e}break n}for(;n<o;){let a=n+o>>>1;t<e[a]?o=a:n=a+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let o=0;o!==s;++o)e[o]=n[r+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Aa=class extends ei{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Hl,endingEnd:Hl}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,o=t+1,a=s[r],c=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case Gl:r=t,a=2*e-n;break;case Wl:r=s.length-2,a=e+s[r]-s[r+1];break;default:r=t,a=n}if(c===void 0)switch(this.getSettings_().endingEnd){case Gl:o=t,c=2*n-e;break;case Wl:o=1,c=n+s[1]-s[0];break;default:o=t-1,c=e}let l=(n-e)*.5,h=this.valueSize;this._weightPrev=l/(e-a),this._weightNext=l/(c-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,m=(n-e)/(s-e),x=m*m,g=x*m,p=-d*g+2*d*x-d*m,b=(1+d)*g+(-1.5-2*d)*x+(-.5+d)*m+1,v=(-1-f)*g+(1.5+f)*x+.5*m,_=f*g-f*x;for(let w=0;w!==a;++w)r[w]=p*o[h+w]+b*o[l+w]+v*o[c+w]+_*o[u+w];return r}},Ea=class extends ei{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=(n-e)/(s-e),u=1-h;for(let d=0;d!==a;++d)r[d]=o[l+d]*u+o[c+d]*h;return r}},Ca=class extends ei{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},$e=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=oa(e,this.TimeBufferType),this.values=oa(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:oa(t.times,Array),values:oa(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Ca(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Ea(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Aa(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case Gi:e=this.InterpolantFactoryMethodDiscrete;break;case Wi:e=this.InterpolantFactoryMethodLinear;break;case aa:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Gi;case this.InterpolantFactoryMethodLinear:return Wi;case this.InterpolantFactoryMethodSmooth:return aa}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t}return this}trim(t,e){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<t;)++r;for(;o!==-1&&n[o]>e;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let c=n[a];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,c),t=!1;break}if(o!==null&&o>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,c,o),t=!1;break}o=c}if(s!==void 0&&sx(s))for(let a=0,c=s.length;a!==c;++a){let l=s[a];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===aa,r=t.length-1,o=1;for(let a=1;a<r;++a){let c=!1,l=t[a],h=t[a+1];if(l!==h&&(a!==1||l!==t[0]))if(s)c=!0;else{let u=a*n,d=u-n,f=u+n;for(let m=0;m!==n;++m){let x=e[u+m];if(x!==e[d+m]||x!==e[f+m]){c=!0;break}}}if(c){if(a!==o){t[o]=t[a];let u=a*n,d=o*n;for(let f=0;f!==n;++f)e[d+f]=e[u+f]}++o}}if(r>0){t[o]=t[r];for(let a=r*n,c=o*n,l=0;l!==n;++l)e[c+l]=e[a+l];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};$e.prototype.ValueTypeName="";$e.prototype.TimeBufferType=Float32Array;$e.prototype.ValueBufferType=Float32Array;$e.prototype.DefaultInterpolation=Wi;var ni=class extends $e{constructor(t,e,n){super(t,e,n)}};ni.prototype.ValueTypeName="bool";ni.prototype.ValueBufferType=Array;ni.prototype.DefaultInterpolation=Gi;ni.prototype.InterpolantFactoryMethodLinear=void 0;ni.prototype.InterpolantFactoryMethodSmooth=void 0;var Zr=class extends $e{constructor(t,e,n,s){super(t,e,n,s)}};Zr.prototype.ValueTypeName="color";var kn=class extends $e{constructor(t,e,n,s){super(t,e,n,s)}};kn.prototype.ValueTypeName="number";var Ra=class extends ei{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=(n-e)/(s-e),l=t*a;for(let h=l+a;l!==h;l+=4)ie.slerpFlat(r,0,o,l-a,o,l,c);return r}},Un=class extends $e{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new Ra(this.times,this.values,this.getValueSize(),t)}};Un.prototype.ValueTypeName="quaternion";Un.prototype.InterpolantFactoryMethodSmooth=void 0;var ii=class extends $e{constructor(t,e,n){super(t,e,n)}};ii.prototype.ValueTypeName="string";ii.prototype.ValueBufferType=Array;ii.prototype.DefaultInterpolation=Gi;ii.prototype.InterpolantFactoryMethodLinear=void 0;ii.prototype.InterpolantFactoryMethodSmooth=void 0;var Nn=class extends $e{constructor(t,e,n,s){super(t,e,n,s)}};Nn.prototype.ValueTypeName="vector";var Kr=class{constructor(t="",e=-1,n=[],s=Wd){this.name=t,this.tracks=n,this.duration=e,this.blendMode=s,this.uuid=ln(),this.userData={},this.duration<0&&this.resetDuration()}static parse(t){let e=[],n=t.tracks,s=1/(t.fps||1);for(let o=0,a=n.length;o!==a;++o)e.push(ax(n[o]).scale(s));let r=new this(t.name,t.duration,e,t.blendMode);return r.uuid=t.uuid,r.userData=JSON.parse(t.userData||"{}"),r}static toJSON(t){let e=[],n=t.tracks,s={name:t.name,duration:t.duration,tracks:e,uuid:t.uuid,blendMode:t.blendMode,userData:JSON.stringify(t.userData)};for(let r=0,o=n.length;r!==o;++r)e.push($e.toJSON(n[r]));return s}static CreateFromMorphTargetSequence(t,e,n,s){let r=e.length,o=[];for(let a=0;a<r;a++){let c=[],l=[];c.push((a+r-1)%r,a,(a+1)%r),l.push(0,1,0);let h=rx(c);c=hd(c,1,h),l=hd(l,1,h),!s&&c[0]===0&&(c.push(r),l.push(l[0])),o.push(new kn(".morphTargetInfluences["+e[a].name+"]",c,l).scale(1/n))}return new this(t,-1,o)}static findByName(t,e){let n=t;if(!Array.isArray(t)){let s=t;n=s.geometry&&s.geometry.animations||s.animations}for(let s=0;s<n.length;s++)if(n[s].name===e)return n[s];return null}static CreateClipsFromMorphTargetSequences(t,e,n){let s={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,c=t.length;a<c;a++){let l=t[a],h=l.name.match(r);if(h&&h.length>1){let u=h[1],d=s[u];d||(s[u]=d=[]),d.push(l)}}let o=[];for(let a in s)o.push(this.CreateFromMorphTargetSequence(a,s[a],e,n));return o}static parseAnimation(t,e){if(console.warn("THREE.AnimationClip: parseAnimation() is deprecated and will be removed with r185"),!t)return console.error("THREE.AnimationClip: No animation in JSONLoader data."),null;let n=function(u,d,f,m,x){if(f.length!==0){let g=[],p=[];lp(f,g,p,m),g.length!==0&&x.push(new u(d,g,p))}},s=[],r=t.name||"default",o=t.fps||30,a=t.blendMode,c=t.length||-1,l=t.hierarchy||[];for(let u=0;u<l.length;u++){let d=l[u].keys;if(!(!d||d.length===0))if(d[0].morphTargets){let f={},m;for(m=0;m<d.length;m++)if(d[m].morphTargets)for(let x=0;x<d[m].morphTargets.length;x++)f[d[m].morphTargets[x]]=-1;for(let x in f){let g=[],p=[];for(let b=0;b!==d[m].morphTargets.length;++b){let v=d[m];g.push(v.time),p.push(v.morphTarget===x?1:0)}s.push(new kn(".morphTargetInfluence["+x+"]",g,p))}c=f.length*o}else{let f=".bones["+e[u].name+"]";n(Nn,f+".position",d,"pos",s),n(Un,f+".quaternion",d,"rot",s),n(Nn,f+".scale",d,"scl",s)}}return s.length===0?null:new this(r,c,s,a)}resetDuration(){let t=this.tracks,e=0;for(let n=0,s=t.length;n!==s;++n){let r=this.tracks[n];e=Math.max(e,r.times[r.times.length-1])}return this.duration=e,this}trim(){for(let t=0;t<this.tracks.length;t++)this.tracks[t].trim(0,this.duration);return this}validate(){let t=!0;for(let e=0;e<this.tracks.length;e++)t=t&&this.tracks[e].validate();return t}optimize(){for(let t=0;t<this.tracks.length;t++)this.tracks[t].optimize();return this}clone(){let t=[];for(let n=0;n<this.tracks.length;n++)t.push(this.tracks[n].clone());let e=new this.constructor(this.name,this.duration,t,this.blendMode);return e.userData=JSON.parse(JSON.stringify(this.userData)),e}toJSON(){return this.constructor.toJSON(this)}};function ox(i){switch(i.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return kn;case"vector":case"vector2":case"vector3":case"vector4":return Nn;case"color":return Zr;case"quaternion":return Un;case"bool":case"boolean":return ni;case"string":return ii}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+i)}function ax(i){if(i.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");let t=ox(i.type);if(i.times===void 0){let e=[],n=[];lp(i.keys,e,n,"value"),i.times=e,i.values=n}return t.parse!==void 0?t.parse(i):new t(i.name,i.times,i.values,i.interpolation)}var Dn={enabled:!1,files:{},add:function(i,t){this.enabled!==!1&&(this.files[i]=t)},get:function(i){if(this.enabled!==!1)return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}},Ia=class{constructor(t,e,n){let s=this,r=!1,o=0,a=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.abortController=new AbortController,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=l.length;u<d;u+=2){let f=l[u],m=l[u+1];if(f.global&&(f.lastIndex=0),f.test(h))return m}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},hp=new Ia,Fn=class{constructor(t){this.manager=t!==void 0?t:hp,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};Fn.DEFAULT_MATERIAL_NAME="__DEFAULT";var $n={},oh=class extends Error{constructor(t,e){super(t),this.response=e}},Ws=class extends Fn{constructor(t){super(t),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(t,e,n,s){t===void 0&&(t=""),this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=Dn.get(`file:${t}`);if(r!==void 0)return this.manager.itemStart(t),setTimeout(()=>{e&&e(r),this.manager.itemEnd(t)},0),r;if($n[t]!==void 0){$n[t].push({onLoad:e,onProgress:n,onError:s});return}$n[t]=[],$n[t].push({onLoad:e,onProgress:n,onError:s});let o=new Request(t,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,c=this.responseType;fetch(o).then(l=>{if(l.status===200||l.status===0){if(l.status===0&&console.warn("THREE.FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||l.body===void 0||l.body.getReader===void 0)return l;let h=$n[t],u=l.body.getReader(),d=l.headers.get("X-File-Size")||l.headers.get("Content-Length"),f=d?parseInt(d):0,m=f!==0,x=0,g=new ReadableStream({start(p){b();function b(){u.read().then(({done:v,value:_})=>{if(v)p.close();else{x+=_.byteLength;let w=new ProgressEvent("progress",{lengthComputable:m,loaded:x,total:f});for(let A=0,C=h.length;A<C;A++){let P=h[A];P.onProgress&&P.onProgress(w)}p.enqueue(_),b()}},v=>{p.error(v)})}}});return new Response(g)}else throw new oh(`fetch for "${l.url}" responded with ${l.status}: ${l.statusText}`,l)}).then(l=>{switch(c){case"arraybuffer":return l.arrayBuffer();case"blob":return l.blob();case"document":return l.text().then(h=>new DOMParser().parseFromString(h,a));case"json":return l.json();default:if(a==="")return l.text();{let u=/charset="?([^;"\s]*)"?/i.exec(a),d=u&&u[1]?u[1].toLowerCase():void 0,f=new TextDecoder(d);return l.arrayBuffer().then(m=>f.decode(m))}}}).then(l=>{Dn.add(`file:${t}`,l);let h=$n[t];delete $n[t];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onLoad&&f.onLoad(l)}}).catch(l=>{let h=$n[t];if(h===void 0)throw this.manager.itemError(t),l;delete $n[t];for(let u=0,d=h.length;u<d;u++){let f=h[u];f.onError&&f.onError(l)}this.manager.itemError(t)}).finally(()=>{this.manager.itemEnd(t)}),this.manager.itemStart(t)}setResponseType(t){return this.responseType=t,this}setMimeType(t){return this.mimeType=t,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}};var ws=new WeakMap,Pa=class extends Fn{constructor(t){super(t)}load(t,e,n,s){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=this,o=Dn.get(`image:${t}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(t),setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0);else{let u=ws.get(o);u===void 0&&(u=[],ws.set(o,u)),u.push({onLoad:e,onError:s})}return o}let a=Cs("img");function c(){h(),e&&e(this);let u=ws.get(this)||[];for(let d=0;d<u.length;d++){let f=u[d];f.onLoad&&f.onLoad(this)}ws.delete(this),r.manager.itemEnd(t)}function l(u){h(),s&&s(u),Dn.remove(`image:${t}`);let d=ws.get(this)||[];for(let f=0;f<d.length;f++){let m=d[f];m.onError&&m.onError(u)}ws.delete(this),r.manager.itemError(t),r.manager.itemEnd(t)}function h(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),Dn.add(`image:${t}`,a),r.manager.itemStart(t),a.src=t,a}};var $r=class extends Fn{constructor(t){super(t)}load(t,e,n,s){let r=new De,o=new Pa(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(t,function(a){r.image=a,r.needsUpdate=!0,e!==void 0&&e(r)},n,s),r}},$i=class extends pe{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new zt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}},Jr=class extends $i{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(pe.DEFAULT_UP),this.updateMatrix(),this.groundColor=new zt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}},Ol=new Xt,ud=new R,fd=new R,jr=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new ut(512,512),this.mapType=rn,this.map=null,this.mapPass=null,this.matrix=new Xt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Fs,this._frameExtents=new ut(1,1),this._viewportCount=1,this._viewports=[new Jt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,n=this.matrix;ud.setFromMatrixPosition(t.matrixWorld),e.position.copy(ud),fd.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(fd),e.updateMatrixWorld(),Ol.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Ol,e.coordinateSystem,e.reversedDepth),e.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Ol)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},ah=class extends jr{constructor(){super(new Le(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(t){let e=this.camera,n=Xi*2*t.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=t.distance||e.far;(n!==e.fov||s!==e.aspect||r!==e.far)&&(e.fov=n,e.aspect=s,e.far=r,e.updateProjectionMatrix()),super.updateMatrices(t)}copy(t){return super.copy(t),this.focus=t.focus,this}},Qr=class extends $i{constructor(t,e,n=0,s=Math.PI/3,r=0,o=2){super(t,e),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(pe.DEFAULT_UP),this.updateMatrix(),this.target=new pe,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new ah}get power(){return this.intensity*Math.PI}set power(t){this.intensity=t/Math.PI}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.angle=t.angle,this.penumbra=t.penumbra,this.decay=t.decay,this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}},dd=new Xt,xr=new R,Bl=new R,ch=class extends jr{constructor(){super(new Le(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new ut(4,2),this._viewportCount=6,this._viewports=[new Jt(2,1,1,1),new Jt(0,1,1,1),new Jt(3,1,1,1),new Jt(1,1,1,1),new Jt(3,0,1,1),new Jt(1,0,1,1)],this._cubeDirections=[new R(1,0,0),new R(-1,0,0),new R(0,0,1),new R(0,0,-1),new R(0,1,0),new R(0,-1,0)],this._cubeUps=[new R(0,1,0),new R(0,1,0),new R(0,1,0),new R(0,1,0),new R(0,0,1),new R(0,0,-1)]}updateMatrices(t,e=0){let n=this.camera,s=this.matrix,r=t.distance||n.far;r!==n.far&&(n.far=r,n.updateProjectionMatrix()),xr.setFromMatrixPosition(t.matrixWorld),n.position.copy(xr),Bl.copy(n.position),Bl.add(this._cubeDirections[e]),n.up.copy(this._cubeUps[e]),n.lookAt(Bl),n.updateMatrixWorld(),s.makeTranslation(-xr.x,-xr.y,-xr.z),dd.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(dd,n.coordinateSystem,n.reversedDepth)}},to=class extends $i{constructor(t,e,n=0,s=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new ch}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}},Sn=class extends Rr{constructor(t=-1,e=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,o=n+t,a=s+e,c=s-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,o=r+l*this.view.width,a-=h*this.view.offsetY,c=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},lh=class extends jr{constructor(){super(new Sn(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},wi=class extends $i{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(pe.DEFAULT_UP),this.updateMatrix(),this.target=new pe,this.shadow=new lh}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}};var si=class{static extractUrlBase(t){let e=t.lastIndexOf("/");return e===-1?"./":t.slice(0,e+1)}static resolveURL(t,e){return typeof t!="string"||t===""?"":(/^https?:\/\//i.test(e)&&/^\//.test(t)&&(e=e.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(t)||/^data:.*,.*$/i.test(t)||/^blob:.*$/i.test(t)?t:e+t)}},hh=class extends Se{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}};var zl=new WeakMap,eo=class extends Fn{constructor(t){super(t),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&console.warn("THREE.ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&console.warn("THREE.ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(t){return this.options=t,this}load(t,e,n,s){t===void 0&&(t=""),this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=this,o=Dn.get(`image-bitmap:${t}`);if(o!==void 0){if(r.manager.itemStart(t),o.then){o.then(l=>{if(zl.has(o)===!0)s&&s(zl.get(o)),r.manager.itemError(t),r.manager.itemEnd(t);else return e&&e(l),r.manager.itemEnd(t),l});return}return setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0),o}let a={};a.credentials=this.crossOrigin==="anonymous"?"same-origin":"include",a.headers=this.requestHeader,a.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let c=fetch(t,a).then(function(l){return l.blob()}).then(function(l){return createImageBitmap(l,Object.assign(r.options,{colorSpaceConversion:"none"}))}).then(function(l){return Dn.add(`image-bitmap:${t}`,l),e&&e(l),r.manager.itemEnd(t),l}).catch(function(l){s&&s(l),zl.set(c,l),Dn.remove(`image-bitmap:${t}`),r.manager.itemError(t),r.manager.itemEnd(t)});Dn.add(`image-bitmap:${t}`,c),r.manager.itemStart(t)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}};var La=class extends Le{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t}};var Lh="\\[\\]\\.:\\/",cx=new RegExp("["+Lh+"]","g"),Dh="[^"+Lh+"]",lx="[^"+Lh.replace("\\.","")+"]",hx=/((?:WC+[\/:])*)/.source.replace("WC",Dh),ux=/(WCOD+)?/.source.replace("WCOD",lx),fx=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Dh),dx=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Dh),px=new RegExp("^"+hx+ux+fx+dx+"$"),mx=["material","materials","bones","map"],uh=class{constructor(t,e,n){let s=n||ue.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},ue=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(cx,"")}static parseTrackName(t){let e=px.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);mx.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let c=n(a.children);if(c)return c}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let o=t[s];if(o===void 0){let l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ue.Composite=uh;ue.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ue.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ue.prototype.GetterByBindingType=[ue.prototype._getValue_direct,ue.prototype._getValue_array,ue.prototype._getValue_arrayElement,ue.prototype._getValue_toArray];ue.prototype.SetterByBindingTypeAndVersioning=[[ue.prototype._setValue_direct,ue.prototype._setValue_direct_setNeedsUpdate,ue.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ue.prototype._setValue_array,ue.prototype._setValue_array_setNeedsUpdate,ue.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ue.prototype._setValue_arrayElement,ue.prototype._setValue_arrayElement_setNeedsUpdate,ue.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ue.prototype._setValue_fromArray,ue.prototype._setValue_fromArray_setNeedsUpdate,ue.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var gS=new Float32Array(1);function kh(i,t,e,n){let s=gx(n);switch(e){case bh:return i*t;case Za:return i*t/s.components*s.byteLength;case Ka:return i*t/s.components*s.byteLength;case wh:return i*t*2/s.components*s.byteLength;case $a:return i*t*2/s.components*s.byteLength;case Sh:return i*t*3/s.components*s.byteLength;case Xe:return i*t*4/s.components*s.byteLength;case Ja:return i*t*4/s.components*s.byteLength;case io:case so:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case ro:case oo:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Qa:case ec:return Math.max(i,16)*Math.max(t,8)/4;case ja:case tc:return Math.max(i,8)*Math.max(t,8)/2;case nc:case ic:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case sc:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case rc:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case oc:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case ac:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case cc:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case lc:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case hc:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case uc:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case fc:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case dc:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case pc:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case mc:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case gc:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case xc:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case _c:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case vc:case yc:case Mc:return Math.ceil(i/4)*Math.ceil(t/4)*16;case bc:case Sc:return Math.ceil(i/4)*Math.ceil(t/4)*8;case wc:case Tc:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function gx(i){switch(i){case rn:case _h:return{byteLength:1,components:1};case qs:case vh:case Bn:return{byteLength:2,components:1};case qa:case Ya:return{byteLength:2,components:4};case Ti:case Xa:case un:return{byteLength:4,components:1};case yh:case Mh:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");function Up(){let i=null,t=!1,e=null,n=null;function s(r,o){e(r,o),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function _x(i){let t=new WeakMap;function e(a,c){let l=a.array,h=a.usage,u=l.byteLength,d=i.createBuffer();i.bindBuffer(c,d),i.bufferData(c,l,h),a.onUploadCallback();let f;if(l instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)f=i.HALF_FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)f=i.SHORT;else if(l instanceof Uint32Array)f=i.UNSIGNED_INT;else if(l instanceof Int32Array)f=i.INT;else if(l instanceof Int8Array)f=i.BYTE;else if(l instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:d,type:f,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,c,l){let h=c.array,u=c.updateRanges;if(i.bindBuffer(l,a),u.length===0)i.bufferSubData(l,0,h);else{u.sort((f,m)=>f.start-m.start);let d=0;for(let f=1;f<u.length;f++){let m=u[d],x=u[f];x.start<=m.start+m.count+1?m.count=Math.max(m.count,x.start+x.count-m.start):(++d,u[d]=x)}u.length=d+1;for(let f=0,m=u.length;f<m;f++){let x=u[f];i.bufferSubData(l,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let c=t.get(a);c&&(i.deleteBuffer(c.buffer),t.delete(a))}function o(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let l=t.get(a);if(l===void 0)t.set(a,e(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,a,c),l.version=a.version}}return{get:s,remove:r,update:o}}var vx=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,yx=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Mx=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,bx=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Sx=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,wx=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Tx=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Ax=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Ex=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Cx=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Rx=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Ix=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Px=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Lx=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Dx=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,kx=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Ux=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Nx=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Fx=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Ox=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Bx=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,zx=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Vx=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Hx=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Gx=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,Wx=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Xx=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,qx=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Yx=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Zx=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Kx="gl_FragColor = linearToOutputTexel( gl_FragColor );",$x=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Jx=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,jx=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Qx=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,t_=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,e_=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,n_=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,i_=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,s_=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,r_=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,o_=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,a_=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,c_=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,l_=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,h_=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,u_=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,f_=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,d_=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,p_=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,m_=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,g_=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,x_=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,__=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,v_=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,y_=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,M_=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,b_=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,S_=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,w_=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,T_=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,A_=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,E_=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,C_=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,R_=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,I_=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,P_=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,L_=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,D_=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,k_=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,U_=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,N_=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,F_=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,O_=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,B_=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,z_=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,V_=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,H_=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,G_=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,W_=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,X_=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,q_=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Y_=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Z_=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,K_=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,$_=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,J_=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,j_=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Q_=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,tv=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,ev=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,nv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,iv=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,sv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,rv=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,ov=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,av=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,cv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,lv=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,hv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,uv=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,fv=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,dv=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,pv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,mv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,gv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,xv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,_v=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,vv=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,yv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Mv=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,bv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Sv=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,wv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Tv=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Av=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Ev=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Cv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Rv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Iv=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Pv=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Lv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Dv=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,kv=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Uv=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Nv=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Fv=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ov=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Bv=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,zv=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Vv=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Hv=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Gv=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Wv=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Xv=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,qv=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Yv=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Zv=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Kv=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,$v=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Jv=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Kt={alphahash_fragment:vx,alphahash_pars_fragment:yx,alphamap_fragment:Mx,alphamap_pars_fragment:bx,alphatest_fragment:Sx,alphatest_pars_fragment:wx,aomap_fragment:Tx,aomap_pars_fragment:Ax,batching_pars_vertex:Ex,batching_vertex:Cx,begin_vertex:Rx,beginnormal_vertex:Ix,bsdfs:Px,iridescence_fragment:Lx,bumpmap_pars_fragment:Dx,clipping_planes_fragment:kx,clipping_planes_pars_fragment:Ux,clipping_planes_pars_vertex:Nx,clipping_planes_vertex:Fx,color_fragment:Ox,color_pars_fragment:Bx,color_pars_vertex:zx,color_vertex:Vx,common:Hx,cube_uv_reflection_fragment:Gx,defaultnormal_vertex:Wx,displacementmap_pars_vertex:Xx,displacementmap_vertex:qx,emissivemap_fragment:Yx,emissivemap_pars_fragment:Zx,colorspace_fragment:Kx,colorspace_pars_fragment:$x,envmap_fragment:Jx,envmap_common_pars_fragment:jx,envmap_pars_fragment:Qx,envmap_pars_vertex:t_,envmap_physical_pars_fragment:u_,envmap_vertex:e_,fog_vertex:n_,fog_pars_vertex:i_,fog_fragment:s_,fog_pars_fragment:r_,gradientmap_pars_fragment:o_,lightmap_pars_fragment:a_,lights_lambert_fragment:c_,lights_lambert_pars_fragment:l_,lights_pars_begin:h_,lights_toon_fragment:f_,lights_toon_pars_fragment:d_,lights_phong_fragment:p_,lights_phong_pars_fragment:m_,lights_physical_fragment:g_,lights_physical_pars_fragment:x_,lights_fragment_begin:__,lights_fragment_maps:v_,lights_fragment_end:y_,logdepthbuf_fragment:M_,logdepthbuf_pars_fragment:b_,logdepthbuf_pars_vertex:S_,logdepthbuf_vertex:w_,map_fragment:T_,map_pars_fragment:A_,map_particle_fragment:E_,map_particle_pars_fragment:C_,metalnessmap_fragment:R_,metalnessmap_pars_fragment:I_,morphinstance_vertex:P_,morphcolor_vertex:L_,morphnormal_vertex:D_,morphtarget_pars_vertex:k_,morphtarget_vertex:U_,normal_fragment_begin:N_,normal_fragment_maps:F_,normal_pars_fragment:O_,normal_pars_vertex:B_,normal_vertex:z_,normalmap_pars_fragment:V_,clearcoat_normal_fragment_begin:H_,clearcoat_normal_fragment_maps:G_,clearcoat_pars_fragment:W_,iridescence_pars_fragment:X_,opaque_fragment:q_,packing:Y_,premultiplied_alpha_fragment:Z_,project_vertex:K_,dithering_fragment:$_,dithering_pars_fragment:J_,roughnessmap_fragment:j_,roughnessmap_pars_fragment:Q_,shadowmap_pars_fragment:tv,shadowmap_pars_vertex:ev,shadowmap_vertex:nv,shadowmask_pars_fragment:iv,skinbase_vertex:sv,skinning_pars_vertex:rv,skinning_vertex:ov,skinnormal_vertex:av,specularmap_fragment:cv,specularmap_pars_fragment:lv,tonemapping_fragment:hv,tonemapping_pars_fragment:uv,transmission_fragment:fv,transmission_pars_fragment:dv,uv_pars_fragment:pv,uv_pars_vertex:mv,uv_vertex:gv,worldpos_vertex:xv,background_vert:_v,background_frag:vv,backgroundCube_vert:yv,backgroundCube_frag:Mv,cube_vert:bv,cube_frag:Sv,depth_vert:wv,depth_frag:Tv,distanceRGBA_vert:Av,distanceRGBA_frag:Ev,equirect_vert:Cv,equirect_frag:Rv,linedashed_vert:Iv,linedashed_frag:Pv,meshbasic_vert:Lv,meshbasic_frag:Dv,meshlambert_vert:kv,meshlambert_frag:Uv,meshmatcap_vert:Nv,meshmatcap_frag:Fv,meshnormal_vert:Ov,meshnormal_frag:Bv,meshphong_vert:zv,meshphong_frag:Vv,meshphysical_vert:Hv,meshphysical_frag:Gv,meshtoon_vert:Wv,meshtoon_frag:Xv,points_vert:qv,points_frag:Yv,shadow_vert:Zv,shadow_frag:Kv,sprite_vert:$v,sprite_frag:Jv},St={common:{diffuse:{value:new zt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Yt},alphaMap:{value:null},alphaMapTransform:{value:new Yt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Yt}},envmap:{envMap:{value:null},envMapRotation:{value:new Yt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Yt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Yt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Yt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Yt},normalScale:{value:new ut(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Yt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Yt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Yt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Yt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new zt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new zt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Yt},alphaTest:{value:0},uvTransform:{value:new Yt}},sprite:{diffuse:{value:new zt(16777215)},opacity:{value:1},center:{value:new ut(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Yt},alphaMap:{value:null},alphaMapTransform:{value:new Yt},alphaTest:{value:0}}},zn={basic:{uniforms:Oe([St.common,St.specularmap,St.envmap,St.aomap,St.lightmap,St.fog]),vertexShader:Kt.meshbasic_vert,fragmentShader:Kt.meshbasic_frag},lambert:{uniforms:Oe([St.common,St.specularmap,St.envmap,St.aomap,St.lightmap,St.emissivemap,St.bumpmap,St.normalmap,St.displacementmap,St.fog,St.lights,{emissive:{value:new zt(0)}}]),vertexShader:Kt.meshlambert_vert,fragmentShader:Kt.meshlambert_frag},phong:{uniforms:Oe([St.common,St.specularmap,St.envmap,St.aomap,St.lightmap,St.emissivemap,St.bumpmap,St.normalmap,St.displacementmap,St.fog,St.lights,{emissive:{value:new zt(0)},specular:{value:new zt(1118481)},shininess:{value:30}}]),vertexShader:Kt.meshphong_vert,fragmentShader:Kt.meshphong_frag},standard:{uniforms:Oe([St.common,St.envmap,St.aomap,St.lightmap,St.emissivemap,St.bumpmap,St.normalmap,St.displacementmap,St.roughnessmap,St.metalnessmap,St.fog,St.lights,{emissive:{value:new zt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Kt.meshphysical_vert,fragmentShader:Kt.meshphysical_frag},toon:{uniforms:Oe([St.common,St.aomap,St.lightmap,St.emissivemap,St.bumpmap,St.normalmap,St.displacementmap,St.gradientmap,St.fog,St.lights,{emissive:{value:new zt(0)}}]),vertexShader:Kt.meshtoon_vert,fragmentShader:Kt.meshtoon_frag},matcap:{uniforms:Oe([St.common,St.bumpmap,St.normalmap,St.displacementmap,St.fog,{matcap:{value:null}}]),vertexShader:Kt.meshmatcap_vert,fragmentShader:Kt.meshmatcap_frag},points:{uniforms:Oe([St.points,St.fog]),vertexShader:Kt.points_vert,fragmentShader:Kt.points_frag},dashed:{uniforms:Oe([St.common,St.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Kt.linedashed_vert,fragmentShader:Kt.linedashed_frag},depth:{uniforms:Oe([St.common,St.displacementmap]),vertexShader:Kt.depth_vert,fragmentShader:Kt.depth_frag},normal:{uniforms:Oe([St.common,St.bumpmap,St.normalmap,St.displacementmap,{opacity:{value:1}}]),vertexShader:Kt.meshnormal_vert,fragmentShader:Kt.meshnormal_frag},sprite:{uniforms:Oe([St.sprite,St.fog]),vertexShader:Kt.sprite_vert,fragmentShader:Kt.sprite_frag},background:{uniforms:{uvTransform:{value:new Yt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Kt.background_vert,fragmentShader:Kt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Yt}},vertexShader:Kt.backgroundCube_vert,fragmentShader:Kt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Kt.cube_vert,fragmentShader:Kt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Kt.equirect_vert,fragmentShader:Kt.equirect_frag},distanceRGBA:{uniforms:Oe([St.common,St.displacementmap,{referencePosition:{value:new R},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Kt.distanceRGBA_vert,fragmentShader:Kt.distanceRGBA_frag},shadow:{uniforms:Oe([St.lights,St.fog,{color:{value:new zt(0)},opacity:{value:1}}]),vertexShader:Kt.shadow_vert,fragmentShader:Kt.shadow_frag}};zn.physical={uniforms:Oe([zn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Yt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Yt},clearcoatNormalScale:{value:new ut(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Yt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Yt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Yt},sheen:{value:0},sheenColor:{value:new zt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Yt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Yt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Yt},transmissionSamplerSize:{value:new ut},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Yt},attenuationDistance:{value:0},attenuationColor:{value:new zt(0)},specularColor:{value:new zt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Yt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Yt},anisotropyVector:{value:new ut},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Yt}}]),vertexShader:Kt.meshphysical_vert,fragmentShader:Kt.meshphysical_frag};var Ec={r:0,b:0,g:0},es=new Ze,jv=new Xt;function Qv(i,t,e,n,s,r,o){let a=new zt(0),c=r===!0?0:1,l,h,u=null,d=0,f=null;function m(v){let _=v.isScene===!0?v.background:null;return _&&_.isTexture&&(_=(v.backgroundBlurriness>0?e:t).get(_)),_}function x(v){let _=!1,w=m(v);w===null?p(a,c):w&&w.isColor&&(p(w,1),_=!0);let A=i.xr.getEnvironmentBlendMode();A==="additive"?n.buffers.color.setClear(0,0,0,1,o):A==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(i.autoClear||_)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function g(v,_){let w=m(_);w&&(w.isCubeTexture||w.mapping===no)?(h===void 0&&(h=new ve(new Ls(1,1,1),new Ee({name:"BackgroundCubeMaterial",uniforms:ts(zn.backgroundCube.uniforms),vertexShader:zn.backgroundCube.vertexShader,fragmentShader:zn.backgroundCube.fragmentShader,side:We,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(A,C,P){this.matrixWorld.copyPosition(P.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),es.copy(_.backgroundRotation),es.x*=-1,es.y*=-1,es.z*=-1,w.isCubeTexture&&w.isRenderTargetTexture===!1&&(es.y*=-1,es.z*=-1),h.material.uniforms.envMap.value=w,h.material.uniforms.flipEnvMap.value=w.isCubeTexture&&w.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(jv.makeRotationFromEuler(es)),h.material.toneMapped=te.getTransfer(w.colorSpace)!==ce,(u!==w||d!==w.version||f!==i.toneMapping)&&(h.material.needsUpdate=!0,u=w,d=w.version,f=i.toneMapping),h.layers.enableAll(),v.unshift(h,h.geometry,h.material,0,0,null)):w&&w.isTexture&&(l===void 0&&(l=new ve(new ti(2,2),new Ee({name:"BackgroundMaterial",uniforms:ts(zn.background.uniforms),vertexShader:zn.background.vertexShader,fragmentShader:zn.background.fragmentShader,side:Mn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=w,l.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,l.material.toneMapped=te.getTransfer(w.colorSpace)!==ce,w.matrixAutoUpdate===!0&&w.updateMatrix(),l.material.uniforms.uvTransform.value.copy(w.matrix),(u!==w||d!==w.version||f!==i.toneMapping)&&(l.material.needsUpdate=!0,u=w,d=w.version,f=i.toneMapping),l.layers.enableAll(),v.unshift(l,l.geometry,l.material,0,0,null))}function p(v,_){v.getRGB(Ec,Ih(i)),n.buffers.color.setClear(Ec.r,Ec.g,Ec.b,_,o)}function b(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(v,_=1){a.set(v),c=_,p(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(v){c=v,p(a,c)},render:x,addToRenderList:g,dispose:b}}function ty(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,o=!1;function a(y,E,D,F,k){let U=!1,O=u(F,D,E);r!==O&&(r=O,l(r.object)),U=f(y,F,D,k),U&&m(y,F,D,k),k!==null&&t.update(k,i.ELEMENT_ARRAY_BUFFER),(U||o)&&(o=!1,_(y,E,D,F),k!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(k).buffer))}function c(){return i.createVertexArray()}function l(y){return i.bindVertexArray(y)}function h(y){return i.deleteVertexArray(y)}function u(y,E,D){let F=D.wireframe===!0,k=n[y.id];k===void 0&&(k={},n[y.id]=k);let U=k[E.id];U===void 0&&(U={},k[E.id]=U);let O=U[F];return O===void 0&&(O=d(c()),U[F]=O),O}function d(y){let E=[],D=[],F=[];for(let k=0;k<e;k++)E[k]=0,D[k]=0,F[k]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:E,enabledAttributes:D,attributeDivisors:F,object:y,attributes:{},index:null}}function f(y,E,D,F){let k=r.attributes,U=E.attributes,O=0,W=D.getAttributes();for(let B in W)if(W[B].location>=0){let et=k[B],st=U[B];if(st===void 0&&(B==="instanceMatrix"&&y.instanceMatrix&&(st=y.instanceMatrix),B==="instanceColor"&&y.instanceColor&&(st=y.instanceColor)),et===void 0||et.attribute!==st||st&&et.data!==st.data)return!0;O++}return r.attributesNum!==O||r.index!==F}function m(y,E,D,F){let k={},U=E.attributes,O=0,W=D.getAttributes();for(let B in W)if(W[B].location>=0){let et=U[B];et===void 0&&(B==="instanceMatrix"&&y.instanceMatrix&&(et=y.instanceMatrix),B==="instanceColor"&&y.instanceColor&&(et=y.instanceColor));let st={};st.attribute=et,et&&et.data&&(st.data=et.data),k[B]=st,O++}r.attributes=k,r.attributesNum=O,r.index=F}function x(){let y=r.newAttributes;for(let E=0,D=y.length;E<D;E++)y[E]=0}function g(y){p(y,0)}function p(y,E){let D=r.newAttributes,F=r.enabledAttributes,k=r.attributeDivisors;D[y]=1,F[y]===0&&(i.enableVertexAttribArray(y),F[y]=1),k[y]!==E&&(i.vertexAttribDivisor(y,E),k[y]=E)}function b(){let y=r.newAttributes,E=r.enabledAttributes;for(let D=0,F=E.length;D<F;D++)E[D]!==y[D]&&(i.disableVertexAttribArray(D),E[D]=0)}function v(y,E,D,F,k,U,O){O===!0?i.vertexAttribIPointer(y,E,D,k,U):i.vertexAttribPointer(y,E,D,F,k,U)}function _(y,E,D,F){x();let k=F.attributes,U=D.getAttributes(),O=E.defaultAttributeValues;for(let W in U){let B=U[W];if(B.location>=0){let tt=k[W];if(tt===void 0&&(W==="instanceMatrix"&&y.instanceMatrix&&(tt=y.instanceMatrix),W==="instanceColor"&&y.instanceColor&&(tt=y.instanceColor)),tt!==void 0){let et=tt.normalized,st=tt.itemSize,bt=t.get(tt);if(bt===void 0)continue;let _t=bt.buffer,Et=bt.type,Rt=bt.bytesPerElement,Q=Et===i.INT||Et===i.UNSIGNED_INT||tt.gpuType===Xa;if(tt.isInterleavedBufferAttribute){let G=tt.data,it=G.stride,ot=tt.offset;if(G.isInstancedInterleavedBuffer){for(let q=0;q<B.locationSize;q++)p(B.location+q,G.meshPerAttribute);y.isInstancedMesh!==!0&&F._maxInstanceCount===void 0&&(F._maxInstanceCount=G.meshPerAttribute*G.count)}else for(let q=0;q<B.locationSize;q++)g(B.location+q);i.bindBuffer(i.ARRAY_BUFFER,_t);for(let q=0;q<B.locationSize;q++)v(B.location+q,st/B.locationSize,Et,et,it*Rt,(ot+st/B.locationSize*q)*Rt,Q)}else{if(tt.isInstancedBufferAttribute){for(let G=0;G<B.locationSize;G++)p(B.location+G,tt.meshPerAttribute);y.isInstancedMesh!==!0&&F._maxInstanceCount===void 0&&(F._maxInstanceCount=tt.meshPerAttribute*tt.count)}else for(let G=0;G<B.locationSize;G++)g(B.location+G);i.bindBuffer(i.ARRAY_BUFFER,_t);for(let G=0;G<B.locationSize;G++)v(B.location+G,st/B.locationSize,Et,et,st*Rt,st/B.locationSize*G*Rt,Q)}}else if(O!==void 0){let et=O[W];if(et!==void 0)switch(et.length){case 2:i.vertexAttrib2fv(B.location,et);break;case 3:i.vertexAttrib3fv(B.location,et);break;case 4:i.vertexAttrib4fv(B.location,et);break;default:i.vertexAttrib1fv(B.location,et)}}}}b()}function w(){P();for(let y in n){let E=n[y];for(let D in E){let F=E[D];for(let k in F)h(F[k].object),delete F[k];delete E[D]}delete n[y]}}function A(y){if(n[y.id]===void 0)return;let E=n[y.id];for(let D in E){let F=E[D];for(let k in F)h(F[k].object),delete F[k];delete E[D]}delete n[y.id]}function C(y){for(let E in n){let D=n[E];if(D[y.id]===void 0)continue;let F=D[y.id];for(let k in F)h(F[k].object),delete F[k];delete D[y.id]}}function P(){S(),o=!0,r!==s&&(r=s,l(r.object))}function S(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:P,resetDefaultState:S,dispose:w,releaseStatesOfGeometry:A,releaseStatesOfProgram:C,initAttributes:x,enableAttribute:g,disableUnusedAttributes:b}}function ey(i,t,e){let n;function s(l){n=l}function r(l,h){i.drawArrays(n,l,h),e.update(h,n,1)}function o(l,h,u){u!==0&&(i.drawArraysInstanced(n,l,h,u),e.update(h,n,u))}function a(l,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,h,0,u);let f=0;for(let m=0;m<u;m++)f+=h[m];e.update(f,n,1)}function c(l,h,u,d){if(u===0)return;let f=t.get("WEBGL_multi_draw");if(f===null)for(let m=0;m<l.length;m++)o(l[m],h[m],d[m]);else{f.multiDrawArraysInstancedWEBGL(n,l,0,h,0,d,0,u);let m=0;for(let x=0;x<u;x++)m+=h[x]*d[x];e.update(m,n,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function ny(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let C=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(C.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(C){return!(C!==Xe&&n.convert(C)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(C){let P=C===Bn&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(C!==rn&&n.convert(C)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&C!==un&&!P)}function c(C){if(C==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";C="mediump"}return C==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let u=e.logarithmicDepthBuffer===!0,d=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),m=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),b=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),v=i.getParameter(i.MAX_VARYING_VECTORS),_=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),w=m>0,A=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:u,reversedDepthBuffer:d,maxTextures:f,maxVertexTextures:m,maxTextureSize:x,maxCubemapSize:g,maxAttributes:p,maxVertexUniforms:b,maxVaryings:v,maxFragmentUniforms:_,vertexTextures:w,maxSamples:A}}function iy(i){let t=this,e=null,n=0,s=!1,r=!1,o=new Pn,a=new Yt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){let f=u.length!==0||d||n!==0||s;return s=d,n=u.length,f},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){e=h(u,d,0)},this.setState=function(u,d,f){let m=u.clippingPlanes,x=u.clipIntersection,g=u.clipShadows,p=i.get(u);if(!s||m===null||m.length===0||r&&!g)r?h(null):l();else{let b=r?0:n,v=b*4,_=p.clippingState||null;c.value=_,_=h(m,d,v,f);for(let w=0;w!==v;++w)_[w]=e[w];p.clippingState=_,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=b}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,d,f,m){let x=u!==null?u.length:0,g=null;if(x!==0){if(g=c.value,m!==!0||g===null){let p=f+x*4,b=d.matrixWorldInverse;a.getNormalMatrix(b),(g===null||g.length<p)&&(g=new Float32Array(p));for(let v=0,_=f;v!==x;++v,_+=4)o.copy(u[v]).applyMatrix4(b,a),o.normal.toArray(g,_),g[_+3]=o.constant}c.value=g,c.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,g}}function sy(i){let t=new WeakMap;function e(o,a){return a===Ha?o.mapping=Ji:a===Ga&&(o.mapping=ji),o}function n(o){if(o&&o.isTexture){let a=o.mapping;if(a===Ha||a===Ga)if(t.has(o)){let c=t.get(o).texture;return e(c,o.mapping)}else{let c=o.image;if(c&&c.height>0){let l=new pa(c.height);return l.fromEquirectangularTexture(i,o),t.set(o,l),o.addEventListener("dispose",s),e(l.texture,o.mapping)}else return null}}return o}function s(o){let a=o.target;a.removeEventListener("dispose",s);let c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}var Js=4,up=[.125,.215,.35,.446,.526,.582],ss=20,Uh=new Sn,fp=new zt,Nh=null,Fh=0,Oh=0,Bh=!1,is=(1+Math.sqrt(5))/2,$s=1/is,dp=[new R(-is,$s,0),new R(is,$s,0),new R(-$s,0,is),new R($s,0,is),new R(0,is,-$s),new R(0,is,$s),new R(-1,1,-1),new R(1,1,-1),new R(-1,1,1),new R(1,1,1)],ry=new R,Ic=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100,r={}){let{size:o=256,position:a=ry}=r;Nh=this._renderer.getRenderTarget(),Fh=this._renderer.getActiveCubeFace(),Oh=this._renderer.getActiveMipmapLevel(),Bh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(t,n,s,c,a),e>0&&this._blur(c,0,0,e),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=gp(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=mp(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Nh,Fh,Oh),this._renderer.xr.enabled=Bh,t.scissorTest=!1,Cc(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===Ji||t.mapping===ji?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Nh=this._renderer.getRenderTarget(),Fh=this._renderer.getActiveCubeFace(),Oh=this._renderer.getActiveMipmapLevel(),Bh=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:Me,minFilter:Me,generateMipmaps:!1,type:Bn,format:Xe,colorSpace:Ue,depthBuffer:!1},s=pp(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=pp(t,e,n);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=oy(r)),this._blurMaterial=ay(r,t,e)}return s}_compileMaterial(t){let e=new ve(this._lodPlanes[0],t);this._renderer.compile(e,Uh)}_sceneToCubeUV(t,e,n,s,r){let c=new Le(90,1,e,n),l=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],u=this._renderer,d=u.autoClear,f=u.toneMapping;u.getClearColor(fp),u.toneMapping=oi,u.autoClear=!1,u.state.buffers.depth.getReversed()&&(u.setRenderTarget(s),u.clearDepth(),u.setRenderTarget(null));let x=new bn({name:"PMREM.Background",side:We,depthWrite:!1,depthTest:!1}),g=new ve(new Ls,x),p=!1,b=t.background;b?b.isColor&&(x.color.copy(b),t.background=null,p=!0):(x.color.copy(fp),p=!0);for(let v=0;v<6;v++){let _=v%3;_===0?(c.up.set(0,l[v],0),c.position.set(r.x,r.y,r.z),c.lookAt(r.x+h[v],r.y,r.z)):_===1?(c.up.set(0,0,l[v]),c.position.set(r.x,r.y,r.z),c.lookAt(r.x,r.y+h[v],r.z)):(c.up.set(0,l[v],0),c.position.set(r.x,r.y,r.z),c.lookAt(r.x,r.y,r.z+h[v]));let w=this._cubeSize;Cc(s,_*w,v>2?w:0,w,w),u.setRenderTarget(s),p&&u.render(g,c),u.render(t,c)}g.geometry.dispose(),g.material.dispose(),u.toneMapping=f,u.autoClear=d,t.background=b}_textureToCubeUV(t,e){let n=this._renderer,s=t.mapping===Ji||t.mapping===ji;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=gp()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=mp());let r=s?this._cubemapMaterial:this._equirectMaterial,o=new ve(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;let c=this._cubeSize;Cc(e,0,0,3*c,2*c),n.setRenderTarget(e),n.render(o,Uh)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=dp[(s-r-1)%dp.length];this._blur(t,r-1,r,o,a)}e.autoClear=n}_blur(t,e,n,s,r){let o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,s,"latitudinal",r),this._halfBlur(o,t,n,n,s,"longitudinal",r)}_halfBlur(t,e,n,s,r,o,a){let c=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,u=new ve(this._lodPlanes[s],l),d=l.uniforms,f=this._sizeLods[n]-1,m=isFinite(r)?Math.PI/(2*f):2*Math.PI/(2*ss-1),x=r/m,g=isFinite(r)?1+Math.floor(h*x):ss;g>ss&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${ss}`);let p=[],b=0;for(let C=0;C<ss;++C){let P=C/x,S=Math.exp(-P*P/2);p.push(S),C===0?b+=S:C<g&&(b+=2*S)}for(let C=0;C<p.length;C++)p[C]=p[C]/b;d.envMap.value=t.texture,d.samples.value=g,d.weights.value=p,d.latitudinal.value=o==="latitudinal",a&&(d.poleAxis.value=a);let{_lodMax:v}=this;d.dTheta.value=m,d.mipInt.value=v-n;let _=this._sizeLods[s],w=3*_*(s>v-Js?s-v+Js:0),A=4*(this._cubeSize-_);Cc(e,w,A,3*_,2*_),c.setRenderTarget(e),c.render(u,Uh)}};function oy(i){let t=[],e=[],n=[],s=i,r=i-Js+1+up.length;for(let o=0;o<r;o++){let a=Math.pow(2,s);e.push(a);let c=1/a;o>i-Js?c=up[o-i+Js-1]:o===0&&(c=0),n.push(c);let l=1/(a-2),h=-l,u=1+l,d=[h,h,u,h,u,u,h,h,u,u,h,u],f=6,m=6,x=3,g=2,p=1,b=new Float32Array(x*m*f),v=new Float32Array(g*m*f),_=new Float32Array(p*m*f);for(let A=0;A<f;A++){let C=A%3*2/3-1,P=A>2?0:-1,S=[C,P,0,C+2/3,P,0,C+2/3,P+1,0,C,P,0,C+2/3,P+1,0,C,P+1,0];b.set(S,x*m*A),v.set(d,g*m*A);let y=[A,A,A,A,A,A];_.set(y,p*m*A)}let w=new Se;w.setAttribute("position",new se(b,x)),w.setAttribute("uv",new se(v,g)),w.setAttribute("faceIndex",new se(_,p)),t.push(w),s>Js&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function pp(i,t,e){let n=new be(i,t,e);return n.texture.mapping=no,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Cc(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function ay(i,t,e){let n=new Float32Array(ss),s=new R(0,1,0);return new Ee({name:"SphericalGaussianBlur",defines:{n:ss,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Kh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:ri,depthTest:!1,depthWrite:!1})}function mp(){return new Ee({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Kh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:ri,depthTest:!1,depthWrite:!1})}function gp(){return new Ee({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Kh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:ri,depthTest:!1,depthWrite:!1})}function Kh(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function cy(i){let t=new WeakMap,e=null;function n(a){if(a&&a.isTexture){let c=a.mapping,l=c===Ha||c===Ga,h=c===Ji||c===ji;if(l||h){let u=t.get(a),d=u!==void 0?u.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==d)return e===null&&(e=new Ic(i)),u=l?e.fromEquirectangular(a,u):e.fromCubemap(a,u),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),u.texture;if(u!==void 0)return u.texture;{let f=a.image;return l&&f&&f.height>0||h&&f&&s(f)?(e===null&&(e=new Ic(i)),u=l?e.fromEquirectangular(a):e.fromCubemap(a),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),a.addEventListener("dispose",r),u.texture):null}}}return a}function s(a){let c=0,l=6;for(let h=0;h<l;h++)a[h]!==void 0&&c++;return c===l}function r(a){let c=a.target;c.removeEventListener("dispose",r);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function ly(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&Rs("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function hy(i,t,e,n){let s={},r=new WeakMap;function o(u){let d=u.target;d.index!==null&&t.remove(d.index);for(let m in d.attributes)t.remove(d.attributes[m]);d.removeEventListener("dispose",o),delete s[d.id];let f=r.get(d);f&&(t.remove(f),r.delete(d)),n.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,e.memory.geometries--}function a(u,d){return s[d.id]===!0||(d.addEventListener("dispose",o),s[d.id]=!0,e.memory.geometries++),d}function c(u){let d=u.attributes;for(let f in d)t.update(d[f],i.ARRAY_BUFFER)}function l(u){let d=[],f=u.index,m=u.attributes.position,x=0;if(f!==null){let b=f.array;x=f.version;for(let v=0,_=b.length;v<_;v+=3){let w=b[v+0],A=b[v+1],C=b[v+2];d.push(w,A,A,C,C,w)}}else if(m!==void 0){let b=m.array;x=m.version;for(let v=0,_=b.length/3-1;v<_;v+=3){let w=v+0,A=v+1,C=v+2;d.push(w,A,A,C,C,w)}}else return;let g=new(Rh(d)?Cr:Er)(d,1);g.version=x;let p=r.get(u);p&&t.remove(p),r.set(u,g)}function h(u){let d=r.get(u);if(d){let f=u.index;f!==null&&d.version<f.version&&l(u)}else l(u);return r.get(u)}return{get:a,update:c,getWireframeAttribute:h}}function uy(i,t,e){let n;function s(d){n=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function c(d,f){i.drawElements(n,f,r,d*o),e.update(f,n,1)}function l(d,f,m){m!==0&&(i.drawElementsInstanced(n,f,r,d*o,m),e.update(f,n,m))}function h(d,f,m){if(m===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,r,d,0,m);let g=0;for(let p=0;p<m;p++)g+=f[p];e.update(g,n,1)}function u(d,f,m,x){if(m===0)return;let g=t.get("WEBGL_multi_draw");if(g===null)for(let p=0;p<d.length;p++)l(d[p]/o,f[p],x[p]);else{g.multiDrawElementsInstancedWEBGL(n,f,0,r,d,0,x,0,m);let p=0;for(let b=0;b<m;b++)p+=f[b]*x[b];e.update(p,n,1)}}this.setMode=s,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function fy(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case i.TRIANGLES:e.triangles+=a*(r/3);break;case i.LINES:e.lines+=a*(r/2);break;case i.LINE_STRIP:e.lines+=a*(r-1);break;case i.LINE_LOOP:e.lines+=a*r;break;case i.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function dy(i,t,e){let n=new WeakMap,s=new Jt;function r(o,a,c){let l=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,d=n.get(a);if(d===void 0||d.count!==u){let S=function(){C.dispose(),n.delete(a),a.removeEventListener("dispose",S)};d!==void 0&&d.texture.dispose();let f=a.morphAttributes.position!==void 0,m=a.morphAttributes.normal!==void 0,x=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],b=a.morphAttributes.color||[],v=0;f===!0&&(v=1),m===!0&&(v=2),x===!0&&(v=3);let _=a.attributes.position.count*v,w=1;_>t.maxTextureSize&&(w=Math.ceil(_/t.maxTextureSize),_=t.maxTextureSize);let A=new Float32Array(_*w*4*u),C=new Tr(A,_,w,u);C.type=un,C.needsUpdate=!0;let P=v*4;for(let y=0;y<u;y++){let E=g[y],D=p[y],F=b[y],k=_*w*4*y;for(let U=0;U<E.count;U++){let O=U*P;f===!0&&(s.fromBufferAttribute(E,U),A[k+O+0]=s.x,A[k+O+1]=s.y,A[k+O+2]=s.z,A[k+O+3]=0),m===!0&&(s.fromBufferAttribute(D,U),A[k+O+4]=s.x,A[k+O+5]=s.y,A[k+O+6]=s.z,A[k+O+7]=0),x===!0&&(s.fromBufferAttribute(F,U),A[k+O+8]=s.x,A[k+O+9]=s.y,A[k+O+10]=s.z,A[k+O+11]=F.itemSize===4?s.w:1)}}d={count:u,texture:C,size:new ut(_,w)},n.set(a,d),a.addEventListener("dispose",S)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",o.morphTexture,e);else{let f=0;for(let x=0;x<l.length;x++)f+=l[x];let m=a.morphTargetsRelative?1:1-f;c.getUniforms().setValue(i,"morphTargetBaseInfluence",m),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",d.texture,e),c.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function py(i,t,e,n){let s=new WeakMap;function r(c){let l=n.render.frame,h=c.geometry,u=t.get(c,h);if(s.get(u)!==l&&(t.update(u),s.set(u,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),s.get(c)!==l&&(e.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,i.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){let d=c.skeleton;s.get(d)!==l&&(d.update(),s.set(d,l))}return u}function o(){s=new WeakMap}function a(c){let l=c.target;l.removeEventListener("dispose",a),e.remove(l.instanceMatrix),l.instanceColor!==null&&e.remove(l.instanceColor)}return{update:r,dispose:o}}var Np=new De,xp=new Si(1,1),Fp=new Tr,Op=new Ps,Bp=new Ir,_p=[],vp=[],yp=new Float32Array(16),Mp=new Float32Array(9),bp=new Float32Array(4);function Qs(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=_p[s];if(r===void 0&&(r=new Float32Array(s),_p[s]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,i[o].toArray(r,a)}return r}function Ce(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Re(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function Pc(i,t){let e=vp[t];e===void 0&&(e=new Int32Array(t),vp[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function my(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function gy(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ce(e,t))return;i.uniform2fv(this.addr,t),Re(e,t)}}function xy(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Ce(e,t))return;i.uniform3fv(this.addr,t),Re(e,t)}}function _y(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ce(e,t))return;i.uniform4fv(this.addr,t),Re(e,t)}}function vy(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ce(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Re(e,t)}else{if(Ce(e,n))return;bp.set(n),i.uniformMatrix2fv(this.addr,!1,bp),Re(e,n)}}function yy(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ce(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Re(e,t)}else{if(Ce(e,n))return;Mp.set(n),i.uniformMatrix3fv(this.addr,!1,Mp),Re(e,n)}}function My(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ce(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Re(e,t)}else{if(Ce(e,n))return;yp.set(n),i.uniformMatrix4fv(this.addr,!1,yp),Re(e,n)}}function by(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function Sy(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ce(e,t))return;i.uniform2iv(this.addr,t),Re(e,t)}}function wy(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ce(e,t))return;i.uniform3iv(this.addr,t),Re(e,t)}}function Ty(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ce(e,t))return;i.uniform4iv(this.addr,t),Re(e,t)}}function Ay(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function Ey(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ce(e,t))return;i.uniform2uiv(this.addr,t),Re(e,t)}}function Cy(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ce(e,t))return;i.uniform3uiv(this.addr,t),Re(e,t)}}function Ry(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ce(e,t))return;i.uniform4uiv(this.addr,t),Re(e,t)}}function Iy(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?(xp.compareFunction=Ah,r=xp):r=Np,e.setTexture2D(t||r,s)}function Py(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||Op,s)}function Ly(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||Bp,s)}function Dy(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||Fp,s)}function ky(i){switch(i){case 5126:return my;case 35664:return gy;case 35665:return xy;case 35666:return _y;case 35674:return vy;case 35675:return yy;case 35676:return My;case 5124:case 35670:return by;case 35667:case 35671:return Sy;case 35668:case 35672:return wy;case 35669:case 35673:return Ty;case 5125:return Ay;case 36294:return Ey;case 36295:return Cy;case 36296:return Ry;case 35678:case 36198:case 36298:case 36306:case 35682:return Iy;case 35679:case 36299:case 36307:return Py;case 35680:case 36300:case 36308:case 36293:return Ly;case 36289:case 36303:case 36311:case 36292:return Dy}}function Uy(i,t){i.uniform1fv(this.addr,t)}function Ny(i,t){let e=Qs(t,this.size,2);i.uniform2fv(this.addr,e)}function Fy(i,t){let e=Qs(t,this.size,3);i.uniform3fv(this.addr,e)}function Oy(i,t){let e=Qs(t,this.size,4);i.uniform4fv(this.addr,e)}function By(i,t){let e=Qs(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function zy(i,t){let e=Qs(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function Vy(i,t){let e=Qs(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function Hy(i,t){i.uniform1iv(this.addr,t)}function Gy(i,t){i.uniform2iv(this.addr,t)}function Wy(i,t){i.uniform3iv(this.addr,t)}function Xy(i,t){i.uniform4iv(this.addr,t)}function qy(i,t){i.uniform1uiv(this.addr,t)}function Yy(i,t){i.uniform2uiv(this.addr,t)}function Zy(i,t){i.uniform3uiv(this.addr,t)}function Ky(i,t){i.uniform4uiv(this.addr,t)}function $y(i,t,e){let n=this.cache,s=t.length,r=Pc(e,s);Ce(n,r)||(i.uniform1iv(this.addr,r),Re(n,r));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||Np,r[o])}function Jy(i,t,e){let n=this.cache,s=t.length,r=Pc(e,s);Ce(n,r)||(i.uniform1iv(this.addr,r),Re(n,r));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||Op,r[o])}function jy(i,t,e){let n=this.cache,s=t.length,r=Pc(e,s);Ce(n,r)||(i.uniform1iv(this.addr,r),Re(n,r));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||Bp,r[o])}function Qy(i,t,e){let n=this.cache,s=t.length,r=Pc(e,s);Ce(n,r)||(i.uniform1iv(this.addr,r),Re(n,r));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||Fp,r[o])}function t1(i){switch(i){case 5126:return Uy;case 35664:return Ny;case 35665:return Fy;case 35666:return Oy;case 35674:return By;case 35675:return zy;case 35676:return Vy;case 5124:case 35670:return Hy;case 35667:case 35671:return Gy;case 35668:case 35672:return Wy;case 35669:case 35673:return Xy;case 5125:return qy;case 36294:return Yy;case 36295:return Zy;case 36296:return Ky;case 35678:case 36198:case 36298:case 36306:case 35682:return $y;case 35679:case 36299:case 36307:return Jy;case 35680:case 36300:case 36308:case 36293:return jy;case 36289:case 36303:case 36311:case 36292:return Qy}}var Vh=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=ky(e.type)}},Hh=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=t1(e.type)}},Gh=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(t,e[a.id],n)}}},zh=/(\w+)(\])?(\[|\.)?/g;function Sp(i,t){i.seq.push(t),i.map[t.id]=t}function e1(i,t,e){let n=i.name,s=n.length;for(zh.lastIndex=0;;){let r=zh.exec(n),o=zh.lastIndex,a=r[1],c=r[2]==="]",l=r[3];if(c&&(a=a|0),l===void 0||l==="["&&o+2===s){Sp(e,l===void 0?new Vh(a,i,t):new Hh(a,i,t));break}else{let u=e.map[a];u===void 0&&(u=new Gh(a),Sp(e,u)),e=u}}}var js=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){let r=t.getActiveUniform(e,s),o=t.getUniformLocation(e,r.name);e1(r,o,this)}}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,o=e.length;r!==o;++r){let a=e[r],c=n[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let o=t[s];o.id in e&&n.push(o)}return n}};function wp(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var n1=37297,i1=0;function s1(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}var Tp=new Yt;function r1(i){te._getMatrix(Tp,te.workingColorSpace,i);let t=`mat3( ${Tp.elements.map(e=>e.toFixed(4))} )`;switch(te.getTransfer(i)){case Sr:return[t,"LinearTransferOETF"];case ce:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function Ap(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),r=(i.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return e.toUpperCase()+`

`+r+`

`+s1(i.getShaderSource(t),a)}else return r}function o1(i,t){let e=r1(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function a1(i,t){let e;switch(t){case Nd:e="Linear";break;case Fd:e="Reinhard";break;case Od:e="Cineon";break;case Bd:e="ACESFilmic";break;case Vd:e="AgX";break;case Hd:e="Neutral";break;case zd:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var Rc=new R;function c1(){te.getLuminanceCoefficients(Rc);let i=Rc.x.toFixed(4),t=Rc.y.toFixed(4),e=Rc.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function l1(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(co).join(`
`)}function h1(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function u1(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:i.getAttribLocation(t,o),locationSize:a}}return e}function co(i){return i!==""}function Ep(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Cp(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var f1=/^[ \t]*#include +<([\w\d./]+)>/gm;function Wh(i){return i.replace(f1,p1)}var d1=new Map;function p1(i,t){let e=Kt[t];if(e===void 0){let n=d1.get(t);if(n!==void 0)e=Kt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return Wh(e)}var m1=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Rp(i){return i.replace(m1,g1)}function g1(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Ip(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function x1(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===dh?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===Da?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===On&&(t="SHADOWMAP_TYPE_VSM"),t}function _1(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case Ji:case ji:t="ENVMAP_TYPE_CUBE";break;case no:t="ENVMAP_TYPE_CUBE_UV";break}return t}function v1(i){let t="ENVMAP_MODE_REFLECTION";return i.envMap&&i.envMapMode===ji&&(t="ENVMAP_MODE_REFRACTION"),t}function y1(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case Va:t="ENVMAP_BLENDING_MULTIPLY";break;case kd:t="ENVMAP_BLENDING_MIX";break;case Ud:t="ENVMAP_BLENDING_ADD";break}return t}function M1(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),112)),texelHeight:n,maxMip:e}}function b1(i,t,e,n){let s=i.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,c=x1(e),l=_1(e),h=v1(e),u=y1(e),d=M1(e),f=l1(e),m=h1(r),x=s.createProgram(),g,p,b=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(g=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(co).join(`
`),g.length>0&&(g+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(co).join(`
`),p.length>0&&(p+=`
`)):(g=[Ip(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(co).join(`
`),p=[Ip(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==oi?"#define TONE_MAPPING":"",e.toneMapping!==oi?Kt.tonemapping_pars_fragment:"",e.toneMapping!==oi?a1("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Kt.colorspace_pars_fragment,o1("linearToOutputTexel",e.outputColorSpace),c1(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(co).join(`
`)),o=Wh(o),o=Ep(o,e),o=Cp(o,e),a=Wh(a),a=Ep(a,e),a=Cp(a,e),o=Rp(o),a=Rp(a),e.isRawShaderMaterial!==!0&&(b=`#version 300 es
`,g=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,p=["#define varying in",e.glslVersion===Eh?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Eh?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let v=b+g+o,_=b+p+a,w=wp(s,s.VERTEX_SHADER,v),A=wp(s,s.FRAGMENT_SHADER,_);s.attachShader(x,w),s.attachShader(x,A),e.index0AttributeName!==void 0?s.bindAttribLocation(x,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function C(E){if(i.debug.checkShaderErrors){let D=s.getProgramInfoLog(x)||"",F=s.getShaderInfoLog(w)||"",k=s.getShaderInfoLog(A)||"",U=D.trim(),O=F.trim(),W=k.trim(),B=!0,tt=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if(B=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,x,w,A);else{let et=Ap(s,w,"vertex"),st=Ap(s,A,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+E.name+`
Material Type: `+E.type+`

Program Info Log: `+U+`
`+et+`
`+st)}else U!==""?console.warn("THREE.WebGLProgram: Program Info Log:",U):(O===""||W==="")&&(tt=!1);tt&&(E.diagnostics={runnable:B,programLog:U,vertexShader:{log:O,prefix:g},fragmentShader:{log:W,prefix:p}})}s.deleteShader(w),s.deleteShader(A),P=new js(s,x),S=u1(s,x)}let P;this.getUniforms=function(){return P===void 0&&C(this),P};let S;this.getAttributes=function(){return S===void 0&&C(this),S};let y=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=s.getProgramParameter(x,n1)),y},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=i1++,this.cacheKey=t,this.usedTimes=1,this.program=x,this.vertexShader=w,this.fragmentShader=A,this}var S1=0,Xh=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new qh(t),e.set(t,n)),n}},qh=class{constructor(t){this.id=S1++,this.code=t,this.usedTimes=0}};function w1(i,t,e,n,s,r,o){let a=new Ar,c=new Xh,l=new Set,h=[],u=s.logarithmicDepthBuffer,d=s.vertexTextures,f=s.precision,m={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(S){return l.add(S),S===0?"uv":`uv${S}`}function g(S,y,E,D,F){let k=D.fog,U=F.geometry,O=S.isMeshStandardMaterial?D.environment:null,W=(S.isMeshStandardMaterial?e:t).get(S.envMap||O),B=W&&W.mapping===no?W.image.height:null,tt=m[S.type];S.precision!==null&&(f=s.getMaxPrecision(S.precision),f!==S.precision&&console.warn("THREE.WebGLProgram.getParameters:",S.precision,"not supported, using",f,"instead."));let et=U.morphAttributes.position||U.morphAttributes.normal||U.morphAttributes.color,st=et!==void 0?et.length:0,bt=0;U.morphAttributes.position!==void 0&&(bt=1),U.morphAttributes.normal!==void 0&&(bt=2),U.morphAttributes.color!==void 0&&(bt=3);let _t,Et,Rt,Q;if(tt){let oe=zn[tt];_t=oe.vertexShader,Et=oe.fragmentShader}else _t=S.vertexShader,Et=S.fragmentShader,c.update(S),Rt=c.getVertexShaderID(S),Q=c.getFragmentShaderID(S);let G=i.getRenderTarget(),it=i.state.buffers.depth.getReversed(),ot=F.isInstancedMesh===!0,q=F.isBatchedMesh===!0,vt=!!S.map,Mt=!!S.matcap,L=!!W,$=!!S.aoMap,Y=!!S.lightMap,J=!!S.bumpMap,nt=!!S.normalMap,ft=!!S.displacementMap,ht=!!S.emissiveMap,lt=!!S.metalnessMap,Ft=!!S.roughnessMap,Bt=S.anisotropy>0,I=S.clearcoat>0,M=S.dispersion>0,V=S.iridescence>0,X=S.sheen>0,at=S.transmission>0,j=Bt&&!!S.anisotropyMap,Ut=I&&!!S.clearcoatMap,xt=I&&!!S.clearcoatNormalMap,Lt=I&&!!S.clearcoatRoughnessMap,Dt=V&&!!S.iridescenceMap,dt=V&&!!S.iridescenceThicknessMap,At=X&&!!S.sheenColorMap,Gt=X&&!!S.sheenRoughnessMap,Nt=!!S.specularMap,wt=!!S.specularColorMap,Zt=!!S.specularIntensityMap,N=at&&!!S.transmissionMap,gt=at&&!!S.thicknessMap,yt=!!S.gradientMap,It=!!S.alphaMap,pt=S.alphaTest>0,rt=!!S.alphaHash,kt=!!S.extensions,qt=oi;S.toneMapped&&(G===null||G.isXRRenderTarget===!0)&&(qt=i.toneMapping);let fe={shaderID:tt,shaderType:S.type,shaderName:S.name,vertexShader:_t,fragmentShader:Et,defines:S.defines,customVertexShaderID:Rt,customFragmentShaderID:Q,isRawShaderMaterial:S.isRawShaderMaterial===!0,glslVersion:S.glslVersion,precision:f,batching:q,batchingColor:q&&F._colorsTexture!==null,instancing:ot,instancingColor:ot&&F.instanceColor!==null,instancingMorph:ot&&F.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:G===null?i.outputColorSpace:G.isXRRenderTarget===!0?G.texture.colorSpace:Ue,alphaToCoverage:!!S.alphaToCoverage,map:vt,matcap:Mt,envMap:L,envMapMode:L&&W.mapping,envMapCubeUVHeight:B,aoMap:$,lightMap:Y,bumpMap:J,normalMap:nt,displacementMap:d&&ft,emissiveMap:ht,normalMapObjectSpace:nt&&S.normalMapType===Yd,normalMapTangentSpace:nt&&S.normalMapType===Ac,metalnessMap:lt,roughnessMap:Ft,anisotropy:Bt,anisotropyMap:j,clearcoat:I,clearcoatMap:Ut,clearcoatNormalMap:xt,clearcoatRoughnessMap:Lt,dispersion:M,iridescence:V,iridescenceMap:Dt,iridescenceThicknessMap:dt,sheen:X,sheenColorMap:At,sheenRoughnessMap:Gt,specularMap:Nt,specularColorMap:wt,specularIntensityMap:Zt,transmission:at,transmissionMap:N,thicknessMap:gt,gradientMap:yt,opaque:S.transparent===!1&&S.blending===Vi&&S.alphaToCoverage===!1,alphaMap:It,alphaTest:pt,alphaHash:rt,combine:S.combine,mapUv:vt&&x(S.map.channel),aoMapUv:$&&x(S.aoMap.channel),lightMapUv:Y&&x(S.lightMap.channel),bumpMapUv:J&&x(S.bumpMap.channel),normalMapUv:nt&&x(S.normalMap.channel),displacementMapUv:ft&&x(S.displacementMap.channel),emissiveMapUv:ht&&x(S.emissiveMap.channel),metalnessMapUv:lt&&x(S.metalnessMap.channel),roughnessMapUv:Ft&&x(S.roughnessMap.channel),anisotropyMapUv:j&&x(S.anisotropyMap.channel),clearcoatMapUv:Ut&&x(S.clearcoatMap.channel),clearcoatNormalMapUv:xt&&x(S.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Lt&&x(S.clearcoatRoughnessMap.channel),iridescenceMapUv:Dt&&x(S.iridescenceMap.channel),iridescenceThicknessMapUv:dt&&x(S.iridescenceThicknessMap.channel),sheenColorMapUv:At&&x(S.sheenColorMap.channel),sheenRoughnessMapUv:Gt&&x(S.sheenRoughnessMap.channel),specularMapUv:Nt&&x(S.specularMap.channel),specularColorMapUv:wt&&x(S.specularColorMap.channel),specularIntensityMapUv:Zt&&x(S.specularIntensityMap.channel),transmissionMapUv:N&&x(S.transmissionMap.channel),thicknessMapUv:gt&&x(S.thicknessMap.channel),alphaMapUv:It&&x(S.alphaMap.channel),vertexTangents:!!U.attributes.tangent&&(nt||Bt),vertexColors:S.vertexColors,vertexAlphas:S.vertexColors===!0&&!!U.attributes.color&&U.attributes.color.itemSize===4,pointsUvs:F.isPoints===!0&&!!U.attributes.uv&&(vt||It),fog:!!k,useFog:S.fog===!0,fogExp2:!!k&&k.isFogExp2,flatShading:S.flatShading===!0&&S.wireframe===!1,sizeAttenuation:S.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:it,skinning:F.isSkinnedMesh===!0,morphTargets:U.morphAttributes.position!==void 0,morphNormals:U.morphAttributes.normal!==void 0,morphColors:U.morphAttributes.color!==void 0,morphTargetsCount:st,morphTextureStride:bt,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:S.dithering,shadowMapEnabled:i.shadowMap.enabled&&E.length>0,shadowMapType:i.shadowMap.type,toneMapping:qt,decodeVideoTexture:vt&&S.map.isVideoTexture===!0&&te.getTransfer(S.map.colorSpace)===ce,decodeVideoTextureEmissive:ht&&S.emissiveMap.isVideoTexture===!0&&te.getTransfer(S.emissiveMap.colorSpace)===ce,premultipliedAlpha:S.premultipliedAlpha,doubleSided:S.side===hn,flipSided:S.side===We,useDepthPacking:S.depthPacking>=0,depthPacking:S.depthPacking||0,index0AttributeName:S.index0AttributeName,extensionClipCullDistance:kt&&S.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(kt&&S.extensions.multiDraw===!0||q)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:S.customProgramCacheKey()};return fe.vertexUv1s=l.has(1),fe.vertexUv2s=l.has(2),fe.vertexUv3s=l.has(3),l.clear(),fe}function p(S){let y=[];if(S.shaderID?y.push(S.shaderID):(y.push(S.customVertexShaderID),y.push(S.customFragmentShaderID)),S.defines!==void 0)for(let E in S.defines)y.push(E),y.push(S.defines[E]);return S.isRawShaderMaterial===!1&&(b(y,S),v(y,S),y.push(i.outputColorSpace)),y.push(S.customProgramCacheKey),y.join()}function b(S,y){S.push(y.precision),S.push(y.outputColorSpace),S.push(y.envMapMode),S.push(y.envMapCubeUVHeight),S.push(y.mapUv),S.push(y.alphaMapUv),S.push(y.lightMapUv),S.push(y.aoMapUv),S.push(y.bumpMapUv),S.push(y.normalMapUv),S.push(y.displacementMapUv),S.push(y.emissiveMapUv),S.push(y.metalnessMapUv),S.push(y.roughnessMapUv),S.push(y.anisotropyMapUv),S.push(y.clearcoatMapUv),S.push(y.clearcoatNormalMapUv),S.push(y.clearcoatRoughnessMapUv),S.push(y.iridescenceMapUv),S.push(y.iridescenceThicknessMapUv),S.push(y.sheenColorMapUv),S.push(y.sheenRoughnessMapUv),S.push(y.specularMapUv),S.push(y.specularColorMapUv),S.push(y.specularIntensityMapUv),S.push(y.transmissionMapUv),S.push(y.thicknessMapUv),S.push(y.combine),S.push(y.fogExp2),S.push(y.sizeAttenuation),S.push(y.morphTargetsCount),S.push(y.morphAttributeCount),S.push(y.numDirLights),S.push(y.numPointLights),S.push(y.numSpotLights),S.push(y.numSpotLightMaps),S.push(y.numHemiLights),S.push(y.numRectAreaLights),S.push(y.numDirLightShadows),S.push(y.numPointLightShadows),S.push(y.numSpotLightShadows),S.push(y.numSpotLightShadowsWithMaps),S.push(y.numLightProbes),S.push(y.shadowMapType),S.push(y.toneMapping),S.push(y.numClippingPlanes),S.push(y.numClipIntersection),S.push(y.depthPacking)}function v(S,y){a.disableAll(),y.supportsVertexTextures&&a.enable(0),y.instancing&&a.enable(1),y.instancingColor&&a.enable(2),y.instancingMorph&&a.enable(3),y.matcap&&a.enable(4),y.envMap&&a.enable(5),y.normalMapObjectSpace&&a.enable(6),y.normalMapTangentSpace&&a.enable(7),y.clearcoat&&a.enable(8),y.iridescence&&a.enable(9),y.alphaTest&&a.enable(10),y.vertexColors&&a.enable(11),y.vertexAlphas&&a.enable(12),y.vertexUv1s&&a.enable(13),y.vertexUv2s&&a.enable(14),y.vertexUv3s&&a.enable(15),y.vertexTangents&&a.enable(16),y.anisotropy&&a.enable(17),y.alphaHash&&a.enable(18),y.batching&&a.enable(19),y.dispersion&&a.enable(20),y.batchingColor&&a.enable(21),y.gradientMap&&a.enable(22),S.push(a.mask),a.disableAll(),y.fog&&a.enable(0),y.useFog&&a.enable(1),y.flatShading&&a.enable(2),y.logarithmicDepthBuffer&&a.enable(3),y.reversedDepthBuffer&&a.enable(4),y.skinning&&a.enable(5),y.morphTargets&&a.enable(6),y.morphNormals&&a.enable(7),y.morphColors&&a.enable(8),y.premultipliedAlpha&&a.enable(9),y.shadowMapEnabled&&a.enable(10),y.doubleSided&&a.enable(11),y.flipSided&&a.enable(12),y.useDepthPacking&&a.enable(13),y.dithering&&a.enable(14),y.transmission&&a.enable(15),y.sheen&&a.enable(16),y.opaque&&a.enable(17),y.pointsUvs&&a.enable(18),y.decodeVideoTexture&&a.enable(19),y.decodeVideoTextureEmissive&&a.enable(20),y.alphaToCoverage&&a.enable(21),S.push(a.mask)}function _(S){let y=m[S.type],E;if(y){let D=zn[y];E=sp.clone(D.uniforms)}else E=S.uniforms;return E}function w(S,y){let E;for(let D=0,F=h.length;D<F;D++){let k=h[D];if(k.cacheKey===y){E=k,++E.usedTimes;break}}return E===void 0&&(E=new b1(i,y,S,r),h.push(E)),E}function A(S){if(--S.usedTimes===0){let y=h.indexOf(S);h[y]=h[h.length-1],h.pop(),S.destroy()}}function C(S){c.remove(S)}function P(){c.dispose()}return{getParameters:g,getProgramCacheKey:p,getUniforms:_,acquireProgram:w,releaseProgram:A,releaseShaderCache:C,programs:h,dispose:P}}function T1(){let i=new WeakMap;function t(o){return i.has(o)}function e(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,c){i.get(o)[a]=c}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function A1(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function Pp(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Lp(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function o(u,d,f,m,x,g){let p=i[t];return p===void 0?(p={id:u.id,object:u,geometry:d,material:f,groupOrder:m,renderOrder:u.renderOrder,z:x,group:g},i[t]=p):(p.id=u.id,p.object=u,p.geometry=d,p.material=f,p.groupOrder=m,p.renderOrder=u.renderOrder,p.z=x,p.group=g),t++,p}function a(u,d,f,m,x,g){let p=o(u,d,f,m,x,g);f.transmission>0?n.push(p):f.transparent===!0?s.push(p):e.push(p)}function c(u,d,f,m,x,g){let p=o(u,d,f,m,x,g);f.transmission>0?n.unshift(p):f.transparent===!0?s.unshift(p):e.unshift(p)}function l(u,d){e.length>1&&e.sort(u||A1),n.length>1&&n.sort(d||Pp),s.length>1&&s.sort(d||Pp)}function h(){for(let u=t,d=i.length;u<d;u++){let f=i[u];if(f.id===null)break;f.id=null,f.object=null,f.geometry=null,f.material=null,f.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:a,unshift:c,finish:h,sort:l}}function E1(){let i=new WeakMap;function t(n,s){let r=i.get(n),o;return r===void 0?(o=new Lp,i.set(n,[o])):s>=r.length?(o=new Lp,r.push(o)):o=r[s],o}function e(){i=new WeakMap}return{get:t,dispose:e}}function C1(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new R,color:new zt};break;case"SpotLight":e={position:new R,direction:new R,color:new zt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new R,color:new zt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new R,skyColor:new zt,groundColor:new zt};break;case"RectAreaLight":e={color:new zt,position:new R,halfWidth:new R,halfHeight:new R};break}return i[t.id]=e,e}}}function R1(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ut};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ut};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ut,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var I1=0;function P1(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function L1(i){let t=new C1,e=R1(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new R);let s=new R,r=new Xt,o=new Xt;function a(l){let h=0,u=0,d=0;for(let S=0;S<9;S++)n.probe[S].set(0,0,0);let f=0,m=0,x=0,g=0,p=0,b=0,v=0,_=0,w=0,A=0,C=0;l.sort(P1);for(let S=0,y=l.length;S<y;S++){let E=l[S],D=E.color,F=E.intensity,k=E.distance,U=E.shadow&&E.shadow.map?E.shadow.map.texture:null;if(E.isAmbientLight)h+=D.r*F,u+=D.g*F,d+=D.b*F;else if(E.isLightProbe){for(let O=0;O<9;O++)n.probe[O].addScaledVector(E.sh.coefficients[O],F);C++}else if(E.isDirectionalLight){let O=t.get(E);if(O.color.copy(E.color).multiplyScalar(E.intensity),E.castShadow){let W=E.shadow,B=e.get(E);B.shadowIntensity=W.intensity,B.shadowBias=W.bias,B.shadowNormalBias=W.normalBias,B.shadowRadius=W.radius,B.shadowMapSize=W.mapSize,n.directionalShadow[f]=B,n.directionalShadowMap[f]=U,n.directionalShadowMatrix[f]=E.shadow.matrix,b++}n.directional[f]=O,f++}else if(E.isSpotLight){let O=t.get(E);O.position.setFromMatrixPosition(E.matrixWorld),O.color.copy(D).multiplyScalar(F),O.distance=k,O.coneCos=Math.cos(E.angle),O.penumbraCos=Math.cos(E.angle*(1-E.penumbra)),O.decay=E.decay,n.spot[x]=O;let W=E.shadow;if(E.map&&(n.spotLightMap[w]=E.map,w++,W.updateMatrices(E),E.castShadow&&A++),n.spotLightMatrix[x]=W.matrix,E.castShadow){let B=e.get(E);B.shadowIntensity=W.intensity,B.shadowBias=W.bias,B.shadowNormalBias=W.normalBias,B.shadowRadius=W.radius,B.shadowMapSize=W.mapSize,n.spotShadow[x]=B,n.spotShadowMap[x]=U,_++}x++}else if(E.isRectAreaLight){let O=t.get(E);O.color.copy(D).multiplyScalar(F),O.halfWidth.set(E.width*.5,0,0),O.halfHeight.set(0,E.height*.5,0),n.rectArea[g]=O,g++}else if(E.isPointLight){let O=t.get(E);if(O.color.copy(E.color).multiplyScalar(E.intensity),O.distance=E.distance,O.decay=E.decay,E.castShadow){let W=E.shadow,B=e.get(E);B.shadowIntensity=W.intensity,B.shadowBias=W.bias,B.shadowNormalBias=W.normalBias,B.shadowRadius=W.radius,B.shadowMapSize=W.mapSize,B.shadowCameraNear=W.camera.near,B.shadowCameraFar=W.camera.far,n.pointShadow[m]=B,n.pointShadowMap[m]=U,n.pointShadowMatrix[m]=E.shadow.matrix,v++}n.point[m]=O,m++}else if(E.isHemisphereLight){let O=t.get(E);O.skyColor.copy(E.color).multiplyScalar(F),O.groundColor.copy(E.groundColor).multiplyScalar(F),n.hemi[p]=O,p++}}g>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=St.LTC_FLOAT_1,n.rectAreaLTC2=St.LTC_FLOAT_2):(n.rectAreaLTC1=St.LTC_HALF_1,n.rectAreaLTC2=St.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;let P=n.hash;(P.directionalLength!==f||P.pointLength!==m||P.spotLength!==x||P.rectAreaLength!==g||P.hemiLength!==p||P.numDirectionalShadows!==b||P.numPointShadows!==v||P.numSpotShadows!==_||P.numSpotMaps!==w||P.numLightProbes!==C)&&(n.directional.length=f,n.spot.length=x,n.rectArea.length=g,n.point.length=m,n.hemi.length=p,n.directionalShadow.length=b,n.directionalShadowMap.length=b,n.pointShadow.length=v,n.pointShadowMap.length=v,n.spotShadow.length=_,n.spotShadowMap.length=_,n.directionalShadowMatrix.length=b,n.pointShadowMatrix.length=v,n.spotLightMatrix.length=_+w-A,n.spotLightMap.length=w,n.numSpotLightShadowsWithMaps=A,n.numLightProbes=C,P.directionalLength=f,P.pointLength=m,P.spotLength=x,P.rectAreaLength=g,P.hemiLength=p,P.numDirectionalShadows=b,P.numPointShadows=v,P.numSpotShadows=_,P.numSpotMaps=w,P.numLightProbes=C,n.version=I1++)}function c(l,h){let u=0,d=0,f=0,m=0,x=0,g=h.matrixWorldInverse;for(let p=0,b=l.length;p<b;p++){let v=l[p];if(v.isDirectionalLight){let _=n.directional[u];_.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),_.direction.sub(s),_.direction.transformDirection(g),u++}else if(v.isSpotLight){let _=n.spot[f];_.position.setFromMatrixPosition(v.matrixWorld),_.position.applyMatrix4(g),_.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),_.direction.sub(s),_.direction.transformDirection(g),f++}else if(v.isRectAreaLight){let _=n.rectArea[m];_.position.setFromMatrixPosition(v.matrixWorld),_.position.applyMatrix4(g),o.identity(),r.copy(v.matrixWorld),r.premultiply(g),o.extractRotation(r),_.halfWidth.set(v.width*.5,0,0),_.halfHeight.set(0,v.height*.5,0),_.halfWidth.applyMatrix4(o),_.halfHeight.applyMatrix4(o),m++}else if(v.isPointLight){let _=n.point[d];_.position.setFromMatrixPosition(v.matrixWorld),_.position.applyMatrix4(g),d++}else if(v.isHemisphereLight){let _=n.hemi[x];_.direction.setFromMatrixPosition(v.matrixWorld),_.direction.transformDirection(g),x++}}}return{setup:a,setupView:c,state:n}}function Dp(i){let t=new L1(i),e=[],n=[];function s(h){l.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function o(h){n.push(h)}function a(){t.setup(e)}function c(h){t.setupView(e,h)}let l={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:a,setupLightsView:c,pushLight:r,pushShadow:o}}function D1(i){let t=new WeakMap;function e(s,r=0){let o=t.get(s),a;return o===void 0?(a=new Dp(i),t.set(s,[a])):r>=o.length?(a=new Dp(i),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}var k1=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,U1=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function N1(i,t,e){let n=new Fs,s=new ut,r=new ut,o=new Jt,a=new Gs({depthPacking:qd}),c=new Ta,l={},h=e.maxTextureSize,u={[Mn]:We,[We]:Mn,[hn]:hn},d=new Ee({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new ut},radius:{value:4}},vertexShader:k1,fragmentShader:U1}),f=d.clone();f.defines.HORIZONTAL_PASS=1;let m=new Se;m.setAttribute("position",new se(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new ve(m,d),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=dh;let p=this.type;this.render=function(A,C,P){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||A.length===0)return;let S=i.getRenderTarget(),y=i.getActiveCubeFace(),E=i.getActiveMipmapLevel(),D=i.state;D.setBlending(ri),D.buffers.depth.getReversed()===!0?D.buffers.color.setClear(0,0,0,0):D.buffers.color.setClear(1,1,1,1),D.buffers.depth.setTest(!0),D.setScissorTest(!1);let F=p!==On&&this.type===On,k=p===On&&this.type!==On;for(let U=0,O=A.length;U<O;U++){let W=A[U],B=W.shadow;if(B===void 0){console.warn("THREE.WebGLShadowMap:",W,"has no shadow.");continue}if(B.autoUpdate===!1&&B.needsUpdate===!1)continue;s.copy(B.mapSize);let tt=B.getFrameExtents();if(s.multiply(tt),r.copy(B.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/tt.x),s.x=r.x*tt.x,B.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/tt.y),s.y=r.y*tt.y,B.mapSize.y=r.y)),B.map===null||F===!0||k===!0){let st=this.type!==On?{minFilter:_e,magFilter:_e}:{};B.map!==null&&B.map.dispose(),B.map=new be(s.x,s.y,st),B.map.texture.name=W.name+".shadowMap",B.camera.updateProjectionMatrix()}i.setRenderTarget(B.map),i.clear();let et=B.getViewportCount();for(let st=0;st<et;st++){let bt=B.getViewport(st);o.set(r.x*bt.x,r.y*bt.y,r.x*bt.z,r.y*bt.w),D.viewport(o),B.updateMatrices(W,st),n=B.getFrustum(),_(C,P,B.camera,W,this.type)}B.isPointLightShadow!==!0&&this.type===On&&b(B,P),B.needsUpdate=!1}p=this.type,g.needsUpdate=!1,i.setRenderTarget(S,y,E)};function b(A,C){let P=t.update(x);d.defines.VSM_SAMPLES!==A.blurSamples&&(d.defines.VSM_SAMPLES=A.blurSamples,f.defines.VSM_SAMPLES=A.blurSamples,d.needsUpdate=!0,f.needsUpdate=!0),A.mapPass===null&&(A.mapPass=new be(s.x,s.y)),d.uniforms.shadow_pass.value=A.map.texture,d.uniforms.resolution.value=A.mapSize,d.uniforms.radius.value=A.radius,i.setRenderTarget(A.mapPass),i.clear(),i.renderBufferDirect(C,null,P,d,x,null),f.uniforms.shadow_pass.value=A.mapPass.texture,f.uniforms.resolution.value=A.mapSize,f.uniforms.radius.value=A.radius,i.setRenderTarget(A.map),i.clear(),i.renderBufferDirect(C,null,P,f,x,null)}function v(A,C,P,S){let y=null,E=P.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(E!==void 0)y=E;else if(y=P.isPointLight===!0?c:a,i.localClippingEnabled&&C.clipShadows===!0&&Array.isArray(C.clippingPlanes)&&C.clippingPlanes.length!==0||C.displacementMap&&C.displacementScale!==0||C.alphaMap&&C.alphaTest>0||C.map&&C.alphaTest>0||C.alphaToCoverage===!0){let D=y.uuid,F=C.uuid,k=l[D];k===void 0&&(k={},l[D]=k);let U=k[F];U===void 0&&(U=y.clone(),k[F]=U,C.addEventListener("dispose",w)),y=U}if(y.visible=C.visible,y.wireframe=C.wireframe,S===On?y.side=C.shadowSide!==null?C.shadowSide:C.side:y.side=C.shadowSide!==null?C.shadowSide:u[C.side],y.alphaMap=C.alphaMap,y.alphaTest=C.alphaToCoverage===!0?.5:C.alphaTest,y.map=C.map,y.clipShadows=C.clipShadows,y.clippingPlanes=C.clippingPlanes,y.clipIntersection=C.clipIntersection,y.displacementMap=C.displacementMap,y.displacementScale=C.displacementScale,y.displacementBias=C.displacementBias,y.wireframeLinewidth=C.wireframeLinewidth,y.linewidth=C.linewidth,P.isPointLight===!0&&y.isMeshDistanceMaterial===!0){let D=i.properties.get(y);D.light=P}return y}function _(A,C,P,S,y){if(A.visible===!1)return;if(A.layers.test(C.layers)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&y===On)&&(!A.frustumCulled||n.intersectsObject(A))){A.modelViewMatrix.multiplyMatrices(P.matrixWorldInverse,A.matrixWorld);let F=t.update(A),k=A.material;if(Array.isArray(k)){let U=F.groups;for(let O=0,W=U.length;O<W;O++){let B=U[O],tt=k[B.materialIndex];if(tt&&tt.visible){let et=v(A,tt,S,y);A.onBeforeShadow(i,A,C,P,F,et,B),i.renderBufferDirect(P,null,F,et,A,B),A.onAfterShadow(i,A,C,P,F,et,B)}}}else if(k.visible){let U=v(A,k,S,y);A.onBeforeShadow(i,A,C,P,F,U,null),i.renderBufferDirect(P,null,F,U,A,null),A.onAfterShadow(i,A,C,P,F,U,null)}}let D=A.children;for(let F=0,k=D.length;F<k;F++)_(D[F],C,P,S,y)}function w(A){A.target.removeEventListener("dispose",w);for(let P in l){let S=l[P],y=A.target.uuid;y in S&&(S[y].dispose(),delete S[y])}}}var F1={[ka]:Ua,[Na]:Ba,[Fa]:za,[Hi]:Oa,[Ua]:ka,[Ba]:Na,[za]:Fa,[Oa]:Hi};function O1(i,t){function e(){let N=!1,gt=new Jt,yt=null,It=new Jt(0,0,0,0);return{setMask:function(pt){yt!==pt&&!N&&(i.colorMask(pt,pt,pt,pt),yt=pt)},setLocked:function(pt){N=pt},setClear:function(pt,rt,kt,qt,fe){fe===!0&&(pt*=qt,rt*=qt,kt*=qt),gt.set(pt,rt,kt,qt),It.equals(gt)===!1&&(i.clearColor(pt,rt,kt,qt),It.copy(gt))},reset:function(){N=!1,yt=null,It.set(-1,0,0,0)}}}function n(){let N=!1,gt=!1,yt=null,It=null,pt=null;return{setReversed:function(rt){if(gt!==rt){let kt=t.get("EXT_clip_control");rt?kt.clipControlEXT(kt.LOWER_LEFT_EXT,kt.ZERO_TO_ONE_EXT):kt.clipControlEXT(kt.LOWER_LEFT_EXT,kt.NEGATIVE_ONE_TO_ONE_EXT),gt=rt;let qt=pt;pt=null,this.setClear(qt)}},getReversed:function(){return gt},setTest:function(rt){rt?G(i.DEPTH_TEST):it(i.DEPTH_TEST)},setMask:function(rt){yt!==rt&&!N&&(i.depthMask(rt),yt=rt)},setFunc:function(rt){if(gt&&(rt=F1[rt]),It!==rt){switch(rt){case ka:i.depthFunc(i.NEVER);break;case Ua:i.depthFunc(i.ALWAYS);break;case Na:i.depthFunc(i.LESS);break;case Hi:i.depthFunc(i.LEQUAL);break;case Fa:i.depthFunc(i.EQUAL);break;case Oa:i.depthFunc(i.GEQUAL);break;case Ba:i.depthFunc(i.GREATER);break;case za:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}It=rt}},setLocked:function(rt){N=rt},setClear:function(rt){pt!==rt&&(gt&&(rt=1-rt),i.clearDepth(rt),pt=rt)},reset:function(){N=!1,yt=null,It=null,pt=null,gt=!1}}}function s(){let N=!1,gt=null,yt=null,It=null,pt=null,rt=null,kt=null,qt=null,fe=null;return{setTest:function(oe){N||(oe?G(i.STENCIL_TEST):it(i.STENCIL_TEST))},setMask:function(oe){gt!==oe&&!N&&(i.stencilMask(oe),gt=oe)},setFunc:function(oe,Wn,In){(yt!==oe||It!==Wn||pt!==In)&&(i.stencilFunc(oe,Wn,In),yt=oe,It=Wn,pt=In)},setOp:function(oe,Wn,In){(rt!==oe||kt!==Wn||qt!==In)&&(i.stencilOp(oe,Wn,In),rt=oe,kt=Wn,qt=In)},setLocked:function(oe){N=oe},setClear:function(oe){fe!==oe&&(i.clearStencil(oe),fe=oe)},reset:function(){N=!1,gt=null,yt=null,It=null,pt=null,rt=null,kt=null,qt=null,fe=null}}}let r=new e,o=new n,a=new s,c=new WeakMap,l=new WeakMap,h={},u={},d=new WeakMap,f=[],m=null,x=!1,g=null,p=null,b=null,v=null,_=null,w=null,A=null,C=new zt(0,0,0),P=0,S=!1,y=null,E=null,D=null,F=null,k=null,U=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),O=!1,W=0,B=i.getParameter(i.VERSION);B.indexOf("WebGL")!==-1?(W=parseFloat(/^WebGL (\d)/.exec(B)[1]),O=W>=1):B.indexOf("OpenGL ES")!==-1&&(W=parseFloat(/^OpenGL ES (\d)/.exec(B)[1]),O=W>=2);let tt=null,et={},st=i.getParameter(i.SCISSOR_BOX),bt=i.getParameter(i.VIEWPORT),_t=new Jt().fromArray(st),Et=new Jt().fromArray(bt);function Rt(N,gt,yt,It){let pt=new Uint8Array(4),rt=i.createTexture();i.bindTexture(N,rt),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let kt=0;kt<yt;kt++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(gt,0,i.RGBA,1,1,It,0,i.RGBA,i.UNSIGNED_BYTE,pt):i.texImage2D(gt+kt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,pt);return rt}let Q={};Q[i.TEXTURE_2D]=Rt(i.TEXTURE_2D,i.TEXTURE_2D,1),Q[i.TEXTURE_CUBE_MAP]=Rt(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Q[i.TEXTURE_2D_ARRAY]=Rt(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Q[i.TEXTURE_3D]=Rt(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),G(i.DEPTH_TEST),o.setFunc(Hi),J(!1),nt(fh),G(i.CULL_FACE),$(ri);function G(N){h[N]!==!0&&(i.enable(N),h[N]=!0)}function it(N){h[N]!==!1&&(i.disable(N),h[N]=!1)}function ot(N,gt){return u[N]!==gt?(i.bindFramebuffer(N,gt),u[N]=gt,N===i.DRAW_FRAMEBUFFER&&(u[i.FRAMEBUFFER]=gt),N===i.FRAMEBUFFER&&(u[i.DRAW_FRAMEBUFFER]=gt),!0):!1}function q(N,gt){let yt=f,It=!1;if(N){yt=d.get(gt),yt===void 0&&(yt=[],d.set(gt,yt));let pt=N.textures;if(yt.length!==pt.length||yt[0]!==i.COLOR_ATTACHMENT0){for(let rt=0,kt=pt.length;rt<kt;rt++)yt[rt]=i.COLOR_ATTACHMENT0+rt;yt.length=pt.length,It=!0}}else yt[0]!==i.BACK&&(yt[0]=i.BACK,It=!0);It&&i.drawBuffers(yt)}function vt(N){return m!==N?(i.useProgram(N),m=N,!0):!1}let Mt={[yi]:i.FUNC_ADD,[xd]:i.FUNC_SUBTRACT,[_d]:i.FUNC_REVERSE_SUBTRACT};Mt[vd]=i.MIN,Mt[yd]=i.MAX;let L={[Md]:i.ZERO,[bd]:i.ONE,[Sd]:i.SRC_COLOR,[ca]:i.SRC_ALPHA,[Rd]:i.SRC_ALPHA_SATURATE,[Ed]:i.DST_COLOR,[Td]:i.DST_ALPHA,[wd]:i.ONE_MINUS_SRC_COLOR,[la]:i.ONE_MINUS_SRC_ALPHA,[Cd]:i.ONE_MINUS_DST_COLOR,[Ad]:i.ONE_MINUS_DST_ALPHA,[Id]:i.CONSTANT_COLOR,[Pd]:i.ONE_MINUS_CONSTANT_COLOR,[Ld]:i.CONSTANT_ALPHA,[Dd]:i.ONE_MINUS_CONSTANT_ALPHA};function $(N,gt,yt,It,pt,rt,kt,qt,fe,oe){if(N===ri){x===!0&&(it(i.BLEND),x=!1);return}if(x===!1&&(G(i.BLEND),x=!0),N!==gd){if(N!==g||oe!==S){if((p!==yi||_!==yi)&&(i.blendEquation(i.FUNC_ADD),p=yi,_=yi),oe)switch(N){case Vi:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case ph:i.blendFunc(i.ONE,i.ONE);break;case mh:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case gh:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}else switch(N){case Vi:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case ph:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case mh:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case gh:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}b=null,v=null,w=null,A=null,C.set(0,0,0),P=0,g=N,S=oe}return}pt=pt||gt,rt=rt||yt,kt=kt||It,(gt!==p||pt!==_)&&(i.blendEquationSeparate(Mt[gt],Mt[pt]),p=gt,_=pt),(yt!==b||It!==v||rt!==w||kt!==A)&&(i.blendFuncSeparate(L[yt],L[It],L[rt],L[kt]),b=yt,v=It,w=rt,A=kt),(qt.equals(C)===!1||fe!==P)&&(i.blendColor(qt.r,qt.g,qt.b,fe),C.copy(qt),P=fe),g=N,S=!1}function Y(N,gt){N.side===hn?it(i.CULL_FACE):G(i.CULL_FACE);let yt=N.side===We;gt&&(yt=!yt),J(yt),N.blending===Vi&&N.transparent===!1?$(ri):$(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),o.setFunc(N.depthFunc),o.setTest(N.depthTest),o.setMask(N.depthWrite),r.setMask(N.colorWrite);let It=N.stencilWrite;a.setTest(It),It&&(a.setMask(N.stencilWriteMask),a.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),a.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),ht(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?G(i.SAMPLE_ALPHA_TO_COVERAGE):it(i.SAMPLE_ALPHA_TO_COVERAGE)}function J(N){y!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),y=N)}function nt(N){N!==pd?(G(i.CULL_FACE),N!==E&&(N===fh?i.cullFace(i.BACK):N===md?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):it(i.CULL_FACE),E=N}function ft(N){N!==D&&(O&&i.lineWidth(N),D=N)}function ht(N,gt,yt){N?(G(i.POLYGON_OFFSET_FILL),(F!==gt||k!==yt)&&(i.polygonOffset(gt,yt),F=gt,k=yt)):it(i.POLYGON_OFFSET_FILL)}function lt(N){N?G(i.SCISSOR_TEST):it(i.SCISSOR_TEST)}function Ft(N){N===void 0&&(N=i.TEXTURE0+U-1),tt!==N&&(i.activeTexture(N),tt=N)}function Bt(N,gt,yt){yt===void 0&&(tt===null?yt=i.TEXTURE0+U-1:yt=tt);let It=et[yt];It===void 0&&(It={type:void 0,texture:void 0},et[yt]=It),(It.type!==N||It.texture!==gt)&&(tt!==yt&&(i.activeTexture(yt),tt=yt),i.bindTexture(N,gt||Q[N]),It.type=N,It.texture=gt)}function I(){let N=et[tt];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function M(){try{i.compressedTexImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function V(){try{i.compressedTexImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function X(){try{i.texSubImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function at(){try{i.texSubImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function j(){try{i.compressedTexSubImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Ut(){try{i.compressedTexSubImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function xt(){try{i.texStorage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Lt(){try{i.texStorage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Dt(){try{i.texImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function dt(){try{i.texImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function At(N){_t.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),_t.copy(N))}function Gt(N){Et.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),Et.copy(N))}function Nt(N,gt){let yt=l.get(gt);yt===void 0&&(yt=new WeakMap,l.set(gt,yt));let It=yt.get(N);It===void 0&&(It=i.getUniformBlockIndex(gt,N.name),yt.set(N,It))}function wt(N,gt){let It=l.get(gt).get(N);c.get(gt)!==It&&(i.uniformBlockBinding(gt,It,N.__bindingPointIndex),c.set(gt,It))}function Zt(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},tt=null,et={},u={},d=new WeakMap,f=[],m=null,x=!1,g=null,p=null,b=null,v=null,_=null,w=null,A=null,C=new zt(0,0,0),P=0,S=!1,y=null,E=null,D=null,F=null,k=null,_t.set(0,0,i.canvas.width,i.canvas.height),Et.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:G,disable:it,bindFramebuffer:ot,drawBuffers:q,useProgram:vt,setBlending:$,setMaterial:Y,setFlipSided:J,setCullFace:nt,setLineWidth:ft,setPolygonOffset:ht,setScissorTest:lt,activeTexture:Ft,bindTexture:Bt,unbindTexture:I,compressedTexImage2D:M,compressedTexImage3D:V,texImage2D:Dt,texImage3D:dt,updateUBOMapping:Nt,uniformBlockBinding:wt,texStorage2D:xt,texStorage3D:Lt,texSubImage2D:X,texSubImage3D:at,compressedTexSubImage2D:j,compressedTexSubImage3D:Ut,scissor:At,viewport:Gt,reset:Zt}}function B1(i,t,e,n,s,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new ut,h=new WeakMap,u,d=new WeakMap,f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(I,M){return f?new OffscreenCanvas(I,M):Cs("canvas")}function x(I,M,V){let X=1,at=Bt(I);if((at.width>V||at.height>V)&&(X=V/Math.max(at.width,at.height)),X<1)if(typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&I instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&I instanceof ImageBitmap||typeof VideoFrame<"u"&&I instanceof VideoFrame){let j=Math.floor(X*at.width),Ut=Math.floor(X*at.height);u===void 0&&(u=m(j,Ut));let xt=M?m(j,Ut):u;return xt.width=j,xt.height=Ut,xt.getContext("2d").drawImage(I,0,0,j,Ut),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+at.width+"x"+at.height+") to ("+j+"x"+Ut+")."),xt}else return"data"in I&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+at.width+"x"+at.height+")."),I;return I}function g(I){return I.generateMipmaps}function p(I){i.generateMipmap(I)}function b(I){return I.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:I.isWebGL3DRenderTarget?i.TEXTURE_3D:I.isWebGLArrayRenderTarget||I.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function v(I,M,V,X,at=!1){if(I!==null){if(i[I]!==void 0)return i[I];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+I+"'")}let j=M;if(M===i.RED&&(V===i.FLOAT&&(j=i.R32F),V===i.HALF_FLOAT&&(j=i.R16F),V===i.UNSIGNED_BYTE&&(j=i.R8)),M===i.RED_INTEGER&&(V===i.UNSIGNED_BYTE&&(j=i.R8UI),V===i.UNSIGNED_SHORT&&(j=i.R16UI),V===i.UNSIGNED_INT&&(j=i.R32UI),V===i.BYTE&&(j=i.R8I),V===i.SHORT&&(j=i.R16I),V===i.INT&&(j=i.R32I)),M===i.RG&&(V===i.FLOAT&&(j=i.RG32F),V===i.HALF_FLOAT&&(j=i.RG16F),V===i.UNSIGNED_BYTE&&(j=i.RG8)),M===i.RG_INTEGER&&(V===i.UNSIGNED_BYTE&&(j=i.RG8UI),V===i.UNSIGNED_SHORT&&(j=i.RG16UI),V===i.UNSIGNED_INT&&(j=i.RG32UI),V===i.BYTE&&(j=i.RG8I),V===i.SHORT&&(j=i.RG16I),V===i.INT&&(j=i.RG32I)),M===i.RGB_INTEGER&&(V===i.UNSIGNED_BYTE&&(j=i.RGB8UI),V===i.UNSIGNED_SHORT&&(j=i.RGB16UI),V===i.UNSIGNED_INT&&(j=i.RGB32UI),V===i.BYTE&&(j=i.RGB8I),V===i.SHORT&&(j=i.RGB16I),V===i.INT&&(j=i.RGB32I)),M===i.RGBA_INTEGER&&(V===i.UNSIGNED_BYTE&&(j=i.RGBA8UI),V===i.UNSIGNED_SHORT&&(j=i.RGBA16UI),V===i.UNSIGNED_INT&&(j=i.RGBA32UI),V===i.BYTE&&(j=i.RGBA8I),V===i.SHORT&&(j=i.RGBA16I),V===i.INT&&(j=i.RGBA32I)),M===i.RGB&&(V===i.UNSIGNED_INT_5_9_9_9_REV&&(j=i.RGB9_E5),V===i.UNSIGNED_INT_10F_11F_11F_REV&&(j=i.R11F_G11F_B10F)),M===i.RGBA){let Ut=at?Sr:te.getTransfer(X);V===i.FLOAT&&(j=i.RGBA32F),V===i.HALF_FLOAT&&(j=i.RGBA16F),V===i.UNSIGNED_BYTE&&(j=Ut===ce?i.SRGB8_ALPHA8:i.RGBA8),V===i.UNSIGNED_SHORT_4_4_4_4&&(j=i.RGBA4),V===i.UNSIGNED_SHORT_5_5_5_1&&(j=i.RGB5_A1)}return(j===i.R16F||j===i.R32F||j===i.RG16F||j===i.RG32F||j===i.RGBA16F||j===i.RGBA32F)&&t.get("EXT_color_buffer_float"),j}function _(I,M){let V;return I?M===null||M===Ti||M===Ys?V=i.DEPTH24_STENCIL8:M===un?V=i.DEPTH32F_STENCIL8:M===qs&&(V=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):M===null||M===Ti||M===Ys?V=i.DEPTH_COMPONENT24:M===un?V=i.DEPTH_COMPONENT32F:M===qs&&(V=i.DEPTH_COMPONENT16),V}function w(I,M){return g(I)===!0||I.isFramebufferTexture&&I.minFilter!==_e&&I.minFilter!==Me?Math.log2(Math.max(M.width,M.height))+1:I.mipmaps!==void 0&&I.mipmaps.length>0?I.mipmaps.length:I.isCompressedTexture&&Array.isArray(I.image)?M.mipmaps.length:1}function A(I){let M=I.target;M.removeEventListener("dispose",A),P(M),M.isVideoTexture&&h.delete(M)}function C(I){let M=I.target;M.removeEventListener("dispose",C),y(M)}function P(I){let M=n.get(I);if(M.__webglInit===void 0)return;let V=I.source,X=d.get(V);if(X){let at=X[M.__cacheKey];at.usedTimes--,at.usedTimes===0&&S(I),Object.keys(X).length===0&&d.delete(V)}n.remove(I)}function S(I){let M=n.get(I);i.deleteTexture(M.__webglTexture);let V=I.source,X=d.get(V);delete X[M.__cacheKey],o.memory.textures--}function y(I){let M=n.get(I);if(I.depthTexture&&(I.depthTexture.dispose(),n.remove(I.depthTexture)),I.isWebGLCubeRenderTarget)for(let X=0;X<6;X++){if(Array.isArray(M.__webglFramebuffer[X]))for(let at=0;at<M.__webglFramebuffer[X].length;at++)i.deleteFramebuffer(M.__webglFramebuffer[X][at]);else i.deleteFramebuffer(M.__webglFramebuffer[X]);M.__webglDepthbuffer&&i.deleteRenderbuffer(M.__webglDepthbuffer[X])}else{if(Array.isArray(M.__webglFramebuffer))for(let X=0;X<M.__webglFramebuffer.length;X++)i.deleteFramebuffer(M.__webglFramebuffer[X]);else i.deleteFramebuffer(M.__webglFramebuffer);if(M.__webglDepthbuffer&&i.deleteRenderbuffer(M.__webglDepthbuffer),M.__webglMultisampledFramebuffer&&i.deleteFramebuffer(M.__webglMultisampledFramebuffer),M.__webglColorRenderbuffer)for(let X=0;X<M.__webglColorRenderbuffer.length;X++)M.__webglColorRenderbuffer[X]&&i.deleteRenderbuffer(M.__webglColorRenderbuffer[X]);M.__webglDepthRenderbuffer&&i.deleteRenderbuffer(M.__webglDepthRenderbuffer)}let V=I.textures;for(let X=0,at=V.length;X<at;X++){let j=n.get(V[X]);j.__webglTexture&&(i.deleteTexture(j.__webglTexture),o.memory.textures--),n.remove(V[X])}n.remove(I)}let E=0;function D(){E=0}function F(){let I=E;return I>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+I+" texture units while this GPU supports only "+s.maxTextures),E+=1,I}function k(I){let M=[];return M.push(I.wrapS),M.push(I.wrapT),M.push(I.wrapR||0),M.push(I.magFilter),M.push(I.minFilter),M.push(I.anisotropy),M.push(I.internalFormat),M.push(I.format),M.push(I.type),M.push(I.generateMipmaps),M.push(I.premultiplyAlpha),M.push(I.flipY),M.push(I.unpackAlignment),M.push(I.colorSpace),M.join()}function U(I,M){let V=n.get(I);if(I.isVideoTexture&&lt(I),I.isRenderTargetTexture===!1&&I.isExternalTexture!==!0&&I.version>0&&V.__version!==I.version){let X=I.image;if(X===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(X.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Q(V,I,M);return}}else I.isExternalTexture&&(V.__webglTexture=I.sourceTexture?I.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,V.__webglTexture,i.TEXTURE0+M)}function O(I,M){let V=n.get(I);if(I.isRenderTargetTexture===!1&&I.version>0&&V.__version!==I.version){Q(V,I,M);return}e.bindTexture(i.TEXTURE_2D_ARRAY,V.__webglTexture,i.TEXTURE0+M)}function W(I,M){let V=n.get(I);if(I.isRenderTargetTexture===!1&&I.version>0&&V.__version!==I.version){Q(V,I,M);return}e.bindTexture(i.TEXTURE_3D,V.__webglTexture,i.TEXTURE0+M)}function B(I,M){let V=n.get(I);if(I.version>0&&V.__version!==I.version){G(V,I,M);return}e.bindTexture(i.TEXTURE_CUBE_MAP,V.__webglTexture,i.TEXTURE0+M)}let tt={[Mi]:i.REPEAT,[Ln]:i.CLAMP_TO_EDGE,[As]:i.MIRRORED_REPEAT},et={[_e]:i.NEAREST,[Wa]:i.NEAREST_MIPMAP_NEAREST,[Qi]:i.NEAREST_MIPMAP_LINEAR,[Me]:i.LINEAR,[Xs]:i.LINEAR_MIPMAP_NEAREST,[wn]:i.LINEAR_MIPMAP_LINEAR},st={[Zd]:i.NEVER,[tp]:i.ALWAYS,[Kd]:i.LESS,[Ah]:i.LEQUAL,[$d]:i.EQUAL,[Qd]:i.GEQUAL,[Jd]:i.GREATER,[jd]:i.NOTEQUAL};function bt(I,M){if(M.type===un&&t.has("OES_texture_float_linear")===!1&&(M.magFilter===Me||M.magFilter===Xs||M.magFilter===Qi||M.magFilter===wn||M.minFilter===Me||M.minFilter===Xs||M.minFilter===Qi||M.minFilter===wn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(I,i.TEXTURE_WRAP_S,tt[M.wrapS]),i.texParameteri(I,i.TEXTURE_WRAP_T,tt[M.wrapT]),(I===i.TEXTURE_3D||I===i.TEXTURE_2D_ARRAY)&&i.texParameteri(I,i.TEXTURE_WRAP_R,tt[M.wrapR]),i.texParameteri(I,i.TEXTURE_MAG_FILTER,et[M.magFilter]),i.texParameteri(I,i.TEXTURE_MIN_FILTER,et[M.minFilter]),M.compareFunction&&(i.texParameteri(I,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(I,i.TEXTURE_COMPARE_FUNC,st[M.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(M.magFilter===_e||M.minFilter!==Qi&&M.minFilter!==wn||M.type===un&&t.has("OES_texture_float_linear")===!1)return;if(M.anisotropy>1||n.get(M).__currentAnisotropy){let V=t.get("EXT_texture_filter_anisotropic");i.texParameterf(I,V.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(M.anisotropy,s.getMaxAnisotropy())),n.get(M).__currentAnisotropy=M.anisotropy}}}function _t(I,M){let V=!1;I.__webglInit===void 0&&(I.__webglInit=!0,M.addEventListener("dispose",A));let X=M.source,at=d.get(X);at===void 0&&(at={},d.set(X,at));let j=k(M);if(j!==I.__cacheKey){at[j]===void 0&&(at[j]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,V=!0),at[j].usedTimes++;let Ut=at[I.__cacheKey];Ut!==void 0&&(at[I.__cacheKey].usedTimes--,Ut.usedTimes===0&&S(M)),I.__cacheKey=j,I.__webglTexture=at[j].texture}return V}function Et(I,M,V){return Math.floor(Math.floor(I/V)/M)}function Rt(I,M,V,X){let j=I.updateRanges;if(j.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,M.width,M.height,V,X,M.data);else{j.sort((dt,At)=>dt.start-At.start);let Ut=0;for(let dt=1;dt<j.length;dt++){let At=j[Ut],Gt=j[dt],Nt=At.start+At.count,wt=Et(Gt.start,M.width,4),Zt=Et(At.start,M.width,4);Gt.start<=Nt+1&&wt===Zt&&Et(Gt.start+Gt.count-1,M.width,4)===wt?At.count=Math.max(At.count,Gt.start+Gt.count-At.start):(++Ut,j[Ut]=Gt)}j.length=Ut+1;let xt=i.getParameter(i.UNPACK_ROW_LENGTH),Lt=i.getParameter(i.UNPACK_SKIP_PIXELS),Dt=i.getParameter(i.UNPACK_SKIP_ROWS);i.pixelStorei(i.UNPACK_ROW_LENGTH,M.width);for(let dt=0,At=j.length;dt<At;dt++){let Gt=j[dt],Nt=Math.floor(Gt.start/4),wt=Math.ceil(Gt.count/4),Zt=Nt%M.width,N=Math.floor(Nt/M.width),gt=wt,yt=1;i.pixelStorei(i.UNPACK_SKIP_PIXELS,Zt),i.pixelStorei(i.UNPACK_SKIP_ROWS,N),e.texSubImage2D(i.TEXTURE_2D,0,Zt,N,gt,yt,V,X,M.data)}I.clearUpdateRanges(),i.pixelStorei(i.UNPACK_ROW_LENGTH,xt),i.pixelStorei(i.UNPACK_SKIP_PIXELS,Lt),i.pixelStorei(i.UNPACK_SKIP_ROWS,Dt)}}function Q(I,M,V){let X=i.TEXTURE_2D;(M.isDataArrayTexture||M.isCompressedArrayTexture)&&(X=i.TEXTURE_2D_ARRAY),M.isData3DTexture&&(X=i.TEXTURE_3D);let at=_t(I,M),j=M.source;e.bindTexture(X,I.__webglTexture,i.TEXTURE0+V);let Ut=n.get(j);if(j.version!==Ut.__version||at===!0){e.activeTexture(i.TEXTURE0+V);let xt=te.getPrimaries(te.workingColorSpace),Lt=M.colorSpace===ai?null:te.getPrimaries(M.colorSpace),Dt=M.colorSpace===ai||xt===Lt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,M.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,M.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Dt);let dt=x(M.image,!1,s.maxTextureSize);dt=Ft(M,dt);let At=r.convert(M.format,M.colorSpace),Gt=r.convert(M.type),Nt=v(M.internalFormat,At,Gt,M.colorSpace,M.isVideoTexture);bt(X,M);let wt,Zt=M.mipmaps,N=M.isVideoTexture!==!0,gt=Ut.__version===void 0||at===!0,yt=j.dataReady,It=w(M,dt);if(M.isDepthTexture)Nt=_(M.format===Zs,M.type),gt&&(N?e.texStorage2D(i.TEXTURE_2D,1,Nt,dt.width,dt.height):e.texImage2D(i.TEXTURE_2D,0,Nt,dt.width,dt.height,0,At,Gt,null));else if(M.isDataTexture)if(Zt.length>0){N&&gt&&e.texStorage2D(i.TEXTURE_2D,It,Nt,Zt[0].width,Zt[0].height);for(let pt=0,rt=Zt.length;pt<rt;pt++)wt=Zt[pt],N?yt&&e.texSubImage2D(i.TEXTURE_2D,pt,0,0,wt.width,wt.height,At,Gt,wt.data):e.texImage2D(i.TEXTURE_2D,pt,Nt,wt.width,wt.height,0,At,Gt,wt.data);M.generateMipmaps=!1}else N?(gt&&e.texStorage2D(i.TEXTURE_2D,It,Nt,dt.width,dt.height),yt&&Rt(M,dt,At,Gt)):e.texImage2D(i.TEXTURE_2D,0,Nt,dt.width,dt.height,0,At,Gt,dt.data);else if(M.isCompressedTexture)if(M.isCompressedArrayTexture){N&&gt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,It,Nt,Zt[0].width,Zt[0].height,dt.depth);for(let pt=0,rt=Zt.length;pt<rt;pt++)if(wt=Zt[pt],M.format!==Xe)if(At!==null)if(N){if(yt)if(M.layerUpdates.size>0){let kt=kh(wt.width,wt.height,M.format,M.type);for(let qt of M.layerUpdates){let fe=wt.data.subarray(qt*kt/wt.data.BYTES_PER_ELEMENT,(qt+1)*kt/wt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,pt,0,0,qt,wt.width,wt.height,1,At,fe)}M.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,pt,0,0,0,wt.width,wt.height,dt.depth,At,wt.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,pt,Nt,wt.width,wt.height,dt.depth,0,wt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else N?yt&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,pt,0,0,0,wt.width,wt.height,dt.depth,At,Gt,wt.data):e.texImage3D(i.TEXTURE_2D_ARRAY,pt,Nt,wt.width,wt.height,dt.depth,0,At,Gt,wt.data)}else{N&&gt&&e.texStorage2D(i.TEXTURE_2D,It,Nt,Zt[0].width,Zt[0].height);for(let pt=0,rt=Zt.length;pt<rt;pt++)wt=Zt[pt],M.format!==Xe?At!==null?N?yt&&e.compressedTexSubImage2D(i.TEXTURE_2D,pt,0,0,wt.width,wt.height,At,wt.data):e.compressedTexImage2D(i.TEXTURE_2D,pt,Nt,wt.width,wt.height,0,wt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):N?yt&&e.texSubImage2D(i.TEXTURE_2D,pt,0,0,wt.width,wt.height,At,Gt,wt.data):e.texImage2D(i.TEXTURE_2D,pt,Nt,wt.width,wt.height,0,At,Gt,wt.data)}else if(M.isDataArrayTexture)if(N){if(gt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,It,Nt,dt.width,dt.height,dt.depth),yt)if(M.layerUpdates.size>0){let pt=kh(dt.width,dt.height,M.format,M.type);for(let rt of M.layerUpdates){let kt=dt.data.subarray(rt*pt/dt.data.BYTES_PER_ELEMENT,(rt+1)*pt/dt.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,rt,dt.width,dt.height,1,At,Gt,kt)}M.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,dt.width,dt.height,dt.depth,At,Gt,dt.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,Nt,dt.width,dt.height,dt.depth,0,At,Gt,dt.data);else if(M.isData3DTexture)N?(gt&&e.texStorage3D(i.TEXTURE_3D,It,Nt,dt.width,dt.height,dt.depth),yt&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,dt.width,dt.height,dt.depth,At,Gt,dt.data)):e.texImage3D(i.TEXTURE_3D,0,Nt,dt.width,dt.height,dt.depth,0,At,Gt,dt.data);else if(M.isFramebufferTexture){if(gt)if(N)e.texStorage2D(i.TEXTURE_2D,It,Nt,dt.width,dt.height);else{let pt=dt.width,rt=dt.height;for(let kt=0;kt<It;kt++)e.texImage2D(i.TEXTURE_2D,kt,Nt,pt,rt,0,At,Gt,null),pt>>=1,rt>>=1}}else if(Zt.length>0){if(N&&gt){let pt=Bt(Zt[0]);e.texStorage2D(i.TEXTURE_2D,It,Nt,pt.width,pt.height)}for(let pt=0,rt=Zt.length;pt<rt;pt++)wt=Zt[pt],N?yt&&e.texSubImage2D(i.TEXTURE_2D,pt,0,0,At,Gt,wt):e.texImage2D(i.TEXTURE_2D,pt,Nt,At,Gt,wt);M.generateMipmaps=!1}else if(N){if(gt){let pt=Bt(dt);e.texStorage2D(i.TEXTURE_2D,It,Nt,pt.width,pt.height)}yt&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,At,Gt,dt)}else e.texImage2D(i.TEXTURE_2D,0,Nt,At,Gt,dt);g(M)&&p(X),Ut.__version=j.version,M.onUpdate&&M.onUpdate(M)}I.__version=M.version}function G(I,M,V){if(M.image.length!==6)return;let X=_t(I,M),at=M.source;e.bindTexture(i.TEXTURE_CUBE_MAP,I.__webglTexture,i.TEXTURE0+V);let j=n.get(at);if(at.version!==j.__version||X===!0){e.activeTexture(i.TEXTURE0+V);let Ut=te.getPrimaries(te.workingColorSpace),xt=M.colorSpace===ai?null:te.getPrimaries(M.colorSpace),Lt=M.colorSpace===ai||Ut===xt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,M.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,M.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Lt);let Dt=M.isCompressedTexture||M.image[0].isCompressedTexture,dt=M.image[0]&&M.image[0].isDataTexture,At=[];for(let rt=0;rt<6;rt++)!Dt&&!dt?At[rt]=x(M.image[rt],!0,s.maxCubemapSize):At[rt]=dt?M.image[rt].image:M.image[rt],At[rt]=Ft(M,At[rt]);let Gt=At[0],Nt=r.convert(M.format,M.colorSpace),wt=r.convert(M.type),Zt=v(M.internalFormat,Nt,wt,M.colorSpace),N=M.isVideoTexture!==!0,gt=j.__version===void 0||X===!0,yt=at.dataReady,It=w(M,Gt);bt(i.TEXTURE_CUBE_MAP,M);let pt;if(Dt){N&&gt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,It,Zt,Gt.width,Gt.height);for(let rt=0;rt<6;rt++){pt=At[rt].mipmaps;for(let kt=0;kt<pt.length;kt++){let qt=pt[kt];M.format!==Xe?Nt!==null?N?yt&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,kt,0,0,qt.width,qt.height,Nt,qt.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,kt,Zt,qt.width,qt.height,0,qt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):N?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,kt,0,0,qt.width,qt.height,Nt,wt,qt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,kt,Zt,qt.width,qt.height,0,Nt,wt,qt.data)}}}else{if(pt=M.mipmaps,N&&gt){pt.length>0&&It++;let rt=Bt(At[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,It,Zt,rt.width,rt.height)}for(let rt=0;rt<6;rt++)if(dt){N?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0,0,0,At[rt].width,At[rt].height,Nt,wt,At[rt].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0,Zt,At[rt].width,At[rt].height,0,Nt,wt,At[rt].data);for(let kt=0;kt<pt.length;kt++){let fe=pt[kt].image[rt].image;N?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,kt+1,0,0,fe.width,fe.height,Nt,wt,fe.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,kt+1,Zt,fe.width,fe.height,0,Nt,wt,fe.data)}}else{N?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0,0,0,Nt,wt,At[rt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0,Zt,Nt,wt,At[rt]);for(let kt=0;kt<pt.length;kt++){let qt=pt[kt];N?yt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,kt+1,0,0,Nt,wt,qt.image[rt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+rt,kt+1,Zt,Nt,wt,qt.image[rt])}}}g(M)&&p(i.TEXTURE_CUBE_MAP),j.__version=at.version,M.onUpdate&&M.onUpdate(M)}I.__version=M.version}function it(I,M,V,X,at,j){let Ut=r.convert(V.format,V.colorSpace),xt=r.convert(V.type),Lt=v(V.internalFormat,Ut,xt,V.colorSpace),Dt=n.get(M),dt=n.get(V);if(dt.__renderTarget=M,!Dt.__hasExternalTextures){let At=Math.max(1,M.width>>j),Gt=Math.max(1,M.height>>j);at===i.TEXTURE_3D||at===i.TEXTURE_2D_ARRAY?e.texImage3D(at,j,Lt,At,Gt,M.depth,0,Ut,xt,null):e.texImage2D(at,j,Lt,At,Gt,0,Ut,xt,null)}e.bindFramebuffer(i.FRAMEBUFFER,I),ht(M)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,X,at,dt.__webglTexture,0,ft(M)):(at===i.TEXTURE_2D||at>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&at<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,X,at,dt.__webglTexture,j),e.bindFramebuffer(i.FRAMEBUFFER,null)}function ot(I,M,V){if(i.bindRenderbuffer(i.RENDERBUFFER,I),M.depthBuffer){let X=M.depthTexture,at=X&&X.isDepthTexture?X.type:null,j=_(M.stencilBuffer,at),Ut=M.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,xt=ft(M);ht(M)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,xt,j,M.width,M.height):V?i.renderbufferStorageMultisample(i.RENDERBUFFER,xt,j,M.width,M.height):i.renderbufferStorage(i.RENDERBUFFER,j,M.width,M.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Ut,i.RENDERBUFFER,I)}else{let X=M.textures;for(let at=0;at<X.length;at++){let j=X[at],Ut=r.convert(j.format,j.colorSpace),xt=r.convert(j.type),Lt=v(j.internalFormat,Ut,xt,j.colorSpace),Dt=ft(M);V&&ht(M)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,Dt,Lt,M.width,M.height):ht(M)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Dt,Lt,M.width,M.height):i.renderbufferStorage(i.RENDERBUFFER,Lt,M.width,M.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function q(I,M){if(M&&M.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,I),!(M.depthTexture&&M.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let X=n.get(M.depthTexture);X.__renderTarget=M,(!X.__webglTexture||M.depthTexture.image.width!==M.width||M.depthTexture.image.height!==M.height)&&(M.depthTexture.image.width=M.width,M.depthTexture.image.height=M.height,M.depthTexture.needsUpdate=!0),U(M.depthTexture,0);let at=X.__webglTexture,j=ft(M);if(M.depthTexture.format===Es)ht(M)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,at,0,j):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,at,0);else if(M.depthTexture.format===Zs)ht(M)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,at,0,j):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,at,0);else throw new Error("Unknown depthTexture format")}function vt(I){let M=n.get(I),V=I.isWebGLCubeRenderTarget===!0;if(M.__boundDepthTexture!==I.depthTexture){let X=I.depthTexture;if(M.__depthDisposeCallback&&M.__depthDisposeCallback(),X){let at=()=>{delete M.__boundDepthTexture,delete M.__depthDisposeCallback,X.removeEventListener("dispose",at)};X.addEventListener("dispose",at),M.__depthDisposeCallback=at}M.__boundDepthTexture=X}if(I.depthTexture&&!M.__autoAllocateDepthBuffer){if(V)throw new Error("target.depthTexture not supported in Cube render targets");let X=I.texture.mipmaps;X&&X.length>0?q(M.__webglFramebuffer[0],I):q(M.__webglFramebuffer,I)}else if(V){M.__webglDepthbuffer=[];for(let X=0;X<6;X++)if(e.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer[X]),M.__webglDepthbuffer[X]===void 0)M.__webglDepthbuffer[X]=i.createRenderbuffer(),ot(M.__webglDepthbuffer[X],I,!1);else{let at=I.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,j=M.__webglDepthbuffer[X];i.bindRenderbuffer(i.RENDERBUFFER,j),i.framebufferRenderbuffer(i.FRAMEBUFFER,at,i.RENDERBUFFER,j)}}else{let X=I.texture.mipmaps;if(X&&X.length>0?e.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer),M.__webglDepthbuffer===void 0)M.__webglDepthbuffer=i.createRenderbuffer(),ot(M.__webglDepthbuffer,I,!1);else{let at=I.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,j=M.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,j),i.framebufferRenderbuffer(i.FRAMEBUFFER,at,i.RENDERBUFFER,j)}}e.bindFramebuffer(i.FRAMEBUFFER,null)}function Mt(I,M,V){let X=n.get(I);M!==void 0&&it(X.__webglFramebuffer,I,I.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),V!==void 0&&vt(I)}function L(I){let M=I.texture,V=n.get(I),X=n.get(M);I.addEventListener("dispose",C);let at=I.textures,j=I.isWebGLCubeRenderTarget===!0,Ut=at.length>1;if(Ut||(X.__webglTexture===void 0&&(X.__webglTexture=i.createTexture()),X.__version=M.version,o.memory.textures++),j){V.__webglFramebuffer=[];for(let xt=0;xt<6;xt++)if(M.mipmaps&&M.mipmaps.length>0){V.__webglFramebuffer[xt]=[];for(let Lt=0;Lt<M.mipmaps.length;Lt++)V.__webglFramebuffer[xt][Lt]=i.createFramebuffer()}else V.__webglFramebuffer[xt]=i.createFramebuffer()}else{if(M.mipmaps&&M.mipmaps.length>0){V.__webglFramebuffer=[];for(let xt=0;xt<M.mipmaps.length;xt++)V.__webglFramebuffer[xt]=i.createFramebuffer()}else V.__webglFramebuffer=i.createFramebuffer();if(Ut)for(let xt=0,Lt=at.length;xt<Lt;xt++){let Dt=n.get(at[xt]);Dt.__webglTexture===void 0&&(Dt.__webglTexture=i.createTexture(),o.memory.textures++)}if(I.samples>0&&ht(I)===!1){V.__webglMultisampledFramebuffer=i.createFramebuffer(),V.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,V.__webglMultisampledFramebuffer);for(let xt=0;xt<at.length;xt++){let Lt=at[xt];V.__webglColorRenderbuffer[xt]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,V.__webglColorRenderbuffer[xt]);let Dt=r.convert(Lt.format,Lt.colorSpace),dt=r.convert(Lt.type),At=v(Lt.internalFormat,Dt,dt,Lt.colorSpace,I.isXRRenderTarget===!0),Gt=ft(I);i.renderbufferStorageMultisample(i.RENDERBUFFER,Gt,At,I.width,I.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+xt,i.RENDERBUFFER,V.__webglColorRenderbuffer[xt])}i.bindRenderbuffer(i.RENDERBUFFER,null),I.depthBuffer&&(V.__webglDepthRenderbuffer=i.createRenderbuffer(),ot(V.__webglDepthRenderbuffer,I,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(j){e.bindTexture(i.TEXTURE_CUBE_MAP,X.__webglTexture),bt(i.TEXTURE_CUBE_MAP,M);for(let xt=0;xt<6;xt++)if(M.mipmaps&&M.mipmaps.length>0)for(let Lt=0;Lt<M.mipmaps.length;Lt++)it(V.__webglFramebuffer[xt][Lt],I,M,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+xt,Lt);else it(V.__webglFramebuffer[xt],I,M,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+xt,0);g(M)&&p(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Ut){for(let xt=0,Lt=at.length;xt<Lt;xt++){let Dt=at[xt],dt=n.get(Dt),At=i.TEXTURE_2D;(I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(At=I.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(At,dt.__webglTexture),bt(At,Dt),it(V.__webglFramebuffer,I,Dt,i.COLOR_ATTACHMENT0+xt,At,0),g(Dt)&&p(At)}e.unbindTexture()}else{let xt=i.TEXTURE_2D;if((I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(xt=I.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(xt,X.__webglTexture),bt(xt,M),M.mipmaps&&M.mipmaps.length>0)for(let Lt=0;Lt<M.mipmaps.length;Lt++)it(V.__webglFramebuffer[Lt],I,M,i.COLOR_ATTACHMENT0,xt,Lt);else it(V.__webglFramebuffer,I,M,i.COLOR_ATTACHMENT0,xt,0);g(M)&&p(xt),e.unbindTexture()}I.depthBuffer&&vt(I)}function $(I){let M=I.textures;for(let V=0,X=M.length;V<X;V++){let at=M[V];if(g(at)){let j=b(I),Ut=n.get(at).__webglTexture;e.bindTexture(j,Ut),p(j),e.unbindTexture()}}}let Y=[],J=[];function nt(I){if(I.samples>0){if(ht(I)===!1){let M=I.textures,V=I.width,X=I.height,at=i.COLOR_BUFFER_BIT,j=I.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Ut=n.get(I),xt=M.length>1;if(xt)for(let Dt=0;Dt<M.length;Dt++)e.bindFramebuffer(i.FRAMEBUFFER,Ut.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Dt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,Ut.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Dt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,Ut.__webglMultisampledFramebuffer);let Lt=I.texture.mipmaps;Lt&&Lt.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Ut.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Ut.__webglFramebuffer);for(let Dt=0;Dt<M.length;Dt++){if(I.resolveDepthBuffer&&(I.depthBuffer&&(at|=i.DEPTH_BUFFER_BIT),I.stencilBuffer&&I.resolveStencilBuffer&&(at|=i.STENCIL_BUFFER_BIT)),xt){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Ut.__webglColorRenderbuffer[Dt]);let dt=n.get(M[Dt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,dt,0)}i.blitFramebuffer(0,0,V,X,0,0,V,X,at,i.NEAREST),c===!0&&(Y.length=0,J.length=0,Y.push(i.COLOR_ATTACHMENT0+Dt),I.depthBuffer&&I.resolveDepthBuffer===!1&&(Y.push(j),J.push(j),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,J)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Y))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),xt)for(let Dt=0;Dt<M.length;Dt++){e.bindFramebuffer(i.FRAMEBUFFER,Ut.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Dt,i.RENDERBUFFER,Ut.__webglColorRenderbuffer[Dt]);let dt=n.get(M[Dt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,Ut.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Dt,i.TEXTURE_2D,dt,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Ut.__webglMultisampledFramebuffer)}else if(I.depthBuffer&&I.resolveDepthBuffer===!1&&c){let M=I.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[M])}}}function ft(I){return Math.min(s.maxSamples,I.samples)}function ht(I){let M=n.get(I);return I.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&M.__useRenderToTexture!==!1}function lt(I){let M=o.render.frame;h.get(I)!==M&&(h.set(I,M),I.update())}function Ft(I,M){let V=I.colorSpace,X=I.format,at=I.type;return I.isCompressedTexture===!0||I.isVideoTexture===!0||V!==Ue&&V!==ai&&(te.getTransfer(V)===ce?(X!==Xe||at!==rn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",V)),M}function Bt(I){return typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement?(l.width=I.naturalWidth||I.width,l.height=I.naturalHeight||I.height):typeof VideoFrame<"u"&&I instanceof VideoFrame?(l.width=I.displayWidth,l.height=I.displayHeight):(l.width=I.width,l.height=I.height),l}this.allocateTextureUnit=F,this.resetTextureUnits=D,this.setTexture2D=U,this.setTexture2DArray=O,this.setTexture3D=W,this.setTextureCube=B,this.rebindTextures=Mt,this.setupRenderTarget=L,this.updateRenderTargetMipmap=$,this.updateMultisampleRenderTarget=nt,this.setupDepthRenderbuffer=vt,this.setupFrameBufferTexture=it,this.useMultisampledRTT=ht}function z1(i,t){function e(n,s=ai){let r,o=te.getTransfer(s);if(n===rn)return i.UNSIGNED_BYTE;if(n===qa)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Ya)return i.UNSIGNED_SHORT_5_5_5_1;if(n===yh)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Mh)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===_h)return i.BYTE;if(n===vh)return i.SHORT;if(n===qs)return i.UNSIGNED_SHORT;if(n===Xa)return i.INT;if(n===Ti)return i.UNSIGNED_INT;if(n===un)return i.FLOAT;if(n===Bn)return i.HALF_FLOAT;if(n===bh)return i.ALPHA;if(n===Sh)return i.RGB;if(n===Xe)return i.RGBA;if(n===Es)return i.DEPTH_COMPONENT;if(n===Zs)return i.DEPTH_STENCIL;if(n===Za)return i.RED;if(n===Ka)return i.RED_INTEGER;if(n===wh)return i.RG;if(n===$a)return i.RG_INTEGER;if(n===Ja)return i.RGBA_INTEGER;if(n===io||n===so||n===ro||n===oo)if(o===ce)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===io)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===so)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===ro)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===oo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===io)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===so)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===ro)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===oo)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===ja||n===Qa||n===tc||n===ec)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===ja)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Qa)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===tc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===ec)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===nc||n===ic||n===sc)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===nc||n===ic)return o===ce?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===sc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===rc||n===oc||n===ac||n===cc||n===lc||n===hc||n===uc||n===fc||n===dc||n===pc||n===mc||n===gc||n===xc||n===_c)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===rc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===oc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===ac)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===cc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===lc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===hc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===uc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===fc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===dc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===pc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===mc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===gc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===xc)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===_c)return o===ce?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===vc||n===yc||n===Mc)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===vc)return o===ce?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===yc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Mc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===bc||n===Sc||n===wc||n===Tc)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===bc)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Sc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===wc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Tc)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Ys?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var V1=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,H1=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Yh=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new Or(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new Ee({vertexShader:V1,fragmentShader:H1,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new ve(new ti(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Zh=class extends jn{constructor(t,e){super();let n=this,s=null,r=1,o=null,a="local-floor",c=1,l=null,h=null,u=null,d=null,f=null,m=null,x=typeof XRWebGLBinding<"u",g=new Yh,p={},b=e.getContextAttributes(),v=null,_=null,w=[],A=[],C=new ut,P=null,S=new Le;S.viewport=new Jt;let y=new Le;y.viewport=new Jt;let E=[S,y],D=new La,F=null,k=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(Q){let G=w[Q];return G===void 0&&(G=new Ds,w[Q]=G),G.getTargetRaySpace()},this.getControllerGrip=function(Q){let G=w[Q];return G===void 0&&(G=new Ds,w[Q]=G),G.getGripSpace()},this.getHand=function(Q){let G=w[Q];return G===void 0&&(G=new Ds,w[Q]=G),G.getHandSpace()};function U(Q){let G=A.indexOf(Q.inputSource);if(G===-1)return;let it=w[G];it!==void 0&&(it.update(Q.inputSource,Q.frame,l||o),it.dispatchEvent({type:Q.type,data:Q.inputSource}))}function O(){s.removeEventListener("select",U),s.removeEventListener("selectstart",U),s.removeEventListener("selectend",U),s.removeEventListener("squeeze",U),s.removeEventListener("squeezestart",U),s.removeEventListener("squeezeend",U),s.removeEventListener("end",O),s.removeEventListener("inputsourceschange",W);for(let Q=0;Q<w.length;Q++){let G=A[Q];G!==null&&(A[Q]=null,w[Q].disconnect(G))}F=null,k=null,g.reset();for(let Q in p)delete p[Q];t.setRenderTarget(v),f=null,d=null,u=null,s=null,_=null,Rt.stop(),n.isPresenting=!1,t.setPixelRatio(P),t.setSize(C.width,C.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(Q){r=Q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(Q){a=Q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(Q){l=Q},this.getBaseLayer=function(){return d!==null?d:f},this.getBinding=function(){return u===null&&x&&(u=new XRWebGLBinding(s,e)),u},this.getFrame=function(){return m},this.getSession=function(){return s},this.setSession=async function(Q){if(s=Q,s!==null){if(v=t.getRenderTarget(),s.addEventListener("select",U),s.addEventListener("selectstart",U),s.addEventListener("selectend",U),s.addEventListener("squeeze",U),s.addEventListener("squeezestart",U),s.addEventListener("squeezeend",U),s.addEventListener("end",O),s.addEventListener("inputsourceschange",W),b.xrCompatible!==!0&&await e.makeXRCompatible(),P=t.getPixelRatio(),t.getSize(C),x&&"createProjectionLayer"in XRWebGLBinding.prototype){let it=null,ot=null,q=null;b.depth&&(q=b.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,it=b.stencil?Zs:Es,ot=b.stencil?Ys:Ti);let vt={colorFormat:e.RGBA8,depthFormat:q,scaleFactor:r};u=this.getBinding(),d=u.createProjectionLayer(vt),s.updateRenderState({layers:[d]}),t.setPixelRatio(1),t.setSize(d.textureWidth,d.textureHeight,!1),_=new be(d.textureWidth,d.textureHeight,{format:Xe,type:rn,depthTexture:new Si(d.textureWidth,d.textureHeight,ot,void 0,void 0,void 0,void 0,void 0,void 0,it),stencilBuffer:b.stencil,colorSpace:t.outputColorSpace,samples:b.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}else{let it={antialias:b.antialias,alpha:!0,depth:b.depth,stencil:b.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,e,it),s.updateRenderState({baseLayer:f}),t.setPixelRatio(1),t.setSize(f.framebufferWidth,f.framebufferHeight,!1),_=new be(f.framebufferWidth,f.framebufferHeight,{format:Xe,type:rn,colorSpace:t.outputColorSpace,stencilBuffer:b.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await s.requestReferenceSpace(a),Rt.setContext(s),Rt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function W(Q){for(let G=0;G<Q.removed.length;G++){let it=Q.removed[G],ot=A.indexOf(it);ot>=0&&(A[ot]=null,w[ot].disconnect(it))}for(let G=0;G<Q.added.length;G++){let it=Q.added[G],ot=A.indexOf(it);if(ot===-1){for(let vt=0;vt<w.length;vt++)if(vt>=A.length){A.push(it),ot=vt;break}else if(A[vt]===null){A[vt]=it,ot=vt;break}if(ot===-1)break}let q=w[ot];q&&q.connect(it)}}let B=new R,tt=new R;function et(Q,G,it){B.setFromMatrixPosition(G.matrixWorld),tt.setFromMatrixPosition(it.matrixWorld);let ot=B.distanceTo(tt),q=G.projectionMatrix.elements,vt=it.projectionMatrix.elements,Mt=q[14]/(q[10]-1),L=q[14]/(q[10]+1),$=(q[9]+1)/q[5],Y=(q[9]-1)/q[5],J=(q[8]-1)/q[0],nt=(vt[8]+1)/vt[0],ft=Mt*J,ht=Mt*nt,lt=ot/(-J+nt),Ft=lt*-J;if(G.matrixWorld.decompose(Q.position,Q.quaternion,Q.scale),Q.translateX(Ft),Q.translateZ(lt),Q.matrixWorld.compose(Q.position,Q.quaternion,Q.scale),Q.matrixWorldInverse.copy(Q.matrixWorld).invert(),q[10]===-1)Q.projectionMatrix.copy(G.projectionMatrix),Q.projectionMatrixInverse.copy(G.projectionMatrixInverse);else{let Bt=Mt+lt,I=L+lt,M=ft-Ft,V=ht+(ot-Ft),X=$*L/I*Bt,at=Y*L/I*Bt;Q.projectionMatrix.makePerspective(M,V,X,at,Bt,I),Q.projectionMatrixInverse.copy(Q.projectionMatrix).invert()}}function st(Q,G){G===null?Q.matrixWorld.copy(Q.matrix):Q.matrixWorld.multiplyMatrices(G.matrixWorld,Q.matrix),Q.matrixWorldInverse.copy(Q.matrixWorld).invert()}this.updateCamera=function(Q){if(s===null)return;let G=Q.near,it=Q.far;g.texture!==null&&(g.depthNear>0&&(G=g.depthNear),g.depthFar>0&&(it=g.depthFar)),D.near=y.near=S.near=G,D.far=y.far=S.far=it,(F!==D.near||k!==D.far)&&(s.updateRenderState({depthNear:D.near,depthFar:D.far}),F=D.near,k=D.far),D.layers.mask=Q.layers.mask|6,S.layers.mask=D.layers.mask&3,y.layers.mask=D.layers.mask&5;let ot=Q.parent,q=D.cameras;st(D,ot);for(let vt=0;vt<q.length;vt++)st(q[vt],ot);q.length===2?et(D,S,y):D.projectionMatrix.copy(S.projectionMatrix),bt(Q,D,ot)};function bt(Q,G,it){it===null?Q.matrix.copy(G.matrixWorld):(Q.matrix.copy(it.matrixWorld),Q.matrix.invert(),Q.matrix.multiply(G.matrixWorld)),Q.matrix.decompose(Q.position,Q.quaternion,Q.scale),Q.updateMatrixWorld(!0),Q.projectionMatrix.copy(G.projectionMatrix),Q.projectionMatrixInverse.copy(G.projectionMatrixInverse),Q.isPerspectiveCamera&&(Q.fov=Xi*2*Math.atan(1/Q.projectionMatrix.elements[5]),Q.zoom=1)}this.getCamera=function(){return D},this.getFoveation=function(){if(!(d===null&&f===null))return c},this.setFoveation=function(Q){c=Q,d!==null&&(d.fixedFoveation=Q),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=Q)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(D)},this.getCameraTexture=function(Q){return p[Q]};let _t=null;function Et(Q,G){if(h=G.getViewerPose(l||o),m=G,h!==null){let it=h.views;f!==null&&(t.setRenderTargetFramebuffer(_,f.framebuffer),t.setRenderTarget(_));let ot=!1;it.length!==D.cameras.length&&(D.cameras.length=0,ot=!0);for(let L=0;L<it.length;L++){let $=it[L],Y=null;if(f!==null)Y=f.getViewport($);else{let nt=u.getViewSubImage(d,$);Y=nt.viewport,L===0&&(t.setRenderTargetTextures(_,nt.colorTexture,nt.depthStencilTexture),t.setRenderTarget(_))}let J=E[L];J===void 0&&(J=new Le,J.layers.enable(L),J.viewport=new Jt,E[L]=J),J.matrix.fromArray($.transform.matrix),J.matrix.decompose(J.position,J.quaternion,J.scale),J.projectionMatrix.fromArray($.projectionMatrix),J.projectionMatrixInverse.copy(J.projectionMatrix).invert(),J.viewport.set(Y.x,Y.y,Y.width,Y.height),L===0&&(D.matrix.copy(J.matrix),D.matrix.decompose(D.position,D.quaternion,D.scale)),ot===!0&&D.cameras.push(J)}let q=s.enabledFeatures;if(q&&q.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&x){u=n.getBinding();let L=u.getDepthInformation(it[0]);L&&L.isValid&&L.texture&&g.init(L,s.renderState)}if(q&&q.includes("camera-access")&&x){t.state.unbindTexture(),u=n.getBinding();for(let L=0;L<it.length;L++){let $=it[L].camera;if($){let Y=p[$];Y||(Y=new Or,p[$]=Y);let J=u.getCameraImage($);Y.sourceTexture=J}}}}for(let it=0;it<w.length;it++){let ot=A[it],q=w[it];ot!==null&&q!==void 0&&q.update(ot,G,l||o)}_t&&_t(Q,G),G.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:G}),m=null}let Rt=new Up;Rt.setAnimationLoop(Et),this.setAnimationLoop=function(Q){_t=Q},this.dispose=function(){}}},ns=new Ze,G1=new Xt;function W1(i,t){function e(g,p){g.matrixAutoUpdate===!0&&g.updateMatrix(),p.value.copy(g.matrix)}function n(g,p){p.color.getRGB(g.fogColor.value,Ih(i)),p.isFog?(g.fogNear.value=p.near,g.fogFar.value=p.far):p.isFogExp2&&(g.fogDensity.value=p.density)}function s(g,p,b,v,_){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(g,p):p.isMeshToonMaterial?(r(g,p),u(g,p)):p.isMeshPhongMaterial?(r(g,p),h(g,p)):p.isMeshStandardMaterial?(r(g,p),d(g,p),p.isMeshPhysicalMaterial&&f(g,p,_)):p.isMeshMatcapMaterial?(r(g,p),m(g,p)):p.isMeshDepthMaterial?r(g,p):p.isMeshDistanceMaterial?(r(g,p),x(g,p)):p.isMeshNormalMaterial?r(g,p):p.isLineBasicMaterial?(o(g,p),p.isLineDashedMaterial&&a(g,p)):p.isPointsMaterial?c(g,p,b,v):p.isSpriteMaterial?l(g,p):p.isShadowMaterial?(g.color.value.copy(p.color),g.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(g,p){g.opacity.value=p.opacity,p.color&&g.diffuse.value.copy(p.color),p.emissive&&g.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(g.map.value=p.map,e(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.bumpMap&&(g.bumpMap.value=p.bumpMap,e(p.bumpMap,g.bumpMapTransform),g.bumpScale.value=p.bumpScale,p.side===We&&(g.bumpScale.value*=-1)),p.normalMap&&(g.normalMap.value=p.normalMap,e(p.normalMap,g.normalMapTransform),g.normalScale.value.copy(p.normalScale),p.side===We&&g.normalScale.value.negate()),p.displacementMap&&(g.displacementMap.value=p.displacementMap,e(p.displacementMap,g.displacementMapTransform),g.displacementScale.value=p.displacementScale,g.displacementBias.value=p.displacementBias),p.emissiveMap&&(g.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,g.emissiveMapTransform)),p.specularMap&&(g.specularMap.value=p.specularMap,e(p.specularMap,g.specularMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest);let b=t.get(p),v=b.envMap,_=b.envMapRotation;v&&(g.envMap.value=v,ns.copy(_),ns.x*=-1,ns.y*=-1,ns.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(ns.y*=-1,ns.z*=-1),g.envMapRotation.value.setFromMatrix4(G1.makeRotationFromEuler(ns)),g.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=p.reflectivity,g.ior.value=p.ior,g.refractionRatio.value=p.refractionRatio),p.lightMap&&(g.lightMap.value=p.lightMap,g.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,g.lightMapTransform)),p.aoMap&&(g.aoMap.value=p.aoMap,g.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,g.aoMapTransform))}function o(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,p.map&&(g.map.value=p.map,e(p.map,g.mapTransform))}function a(g,p){g.dashSize.value=p.dashSize,g.totalSize.value=p.dashSize+p.gapSize,g.scale.value=p.scale}function c(g,p,b,v){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.size.value=p.size*b,g.scale.value=v*.5,p.map&&(g.map.value=p.map,e(p.map,g.uvTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function l(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.rotation.value=p.rotation,p.map&&(g.map.value=p.map,e(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function h(g,p){g.specular.value.copy(p.specular),g.shininess.value=Math.max(p.shininess,1e-4)}function u(g,p){p.gradientMap&&(g.gradientMap.value=p.gradientMap)}function d(g,p){g.metalness.value=p.metalness,p.metalnessMap&&(g.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,g.metalnessMapTransform)),g.roughness.value=p.roughness,p.roughnessMap&&(g.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,g.roughnessMapTransform)),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)}function f(g,p,b){g.ior.value=p.ior,p.sheen>0&&(g.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),g.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(g.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,g.sheenColorMapTransform)),p.sheenRoughnessMap&&(g.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,g.sheenRoughnessMapTransform))),p.clearcoat>0&&(g.clearcoat.value=p.clearcoat,g.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(g.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,g.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(g.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===We&&g.clearcoatNormalScale.value.negate())),p.dispersion>0&&(g.dispersion.value=p.dispersion),p.iridescence>0&&(g.iridescence.value=p.iridescence,g.iridescenceIOR.value=p.iridescenceIOR,g.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(g.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,g.iridescenceMapTransform)),p.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),p.transmission>0&&(g.transmission.value=p.transmission,g.transmissionSamplerMap.value=b.texture,g.transmissionSamplerSize.value.set(b.width,b.height),p.transmissionMap&&(g.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,g.transmissionMapTransform)),g.thickness.value=p.thickness,p.thicknessMap&&(g.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=p.attenuationDistance,g.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(g.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(g.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=p.specularIntensity,g.specularColor.value.copy(p.specularColor),p.specularColorMap&&(g.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,g.specularColorMapTransform)),p.specularIntensityMap&&(g.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,g.specularIntensityMapTransform))}function m(g,p){p.matcap&&(g.matcap.value=p.matcap)}function x(g,p){let b=t.get(p).light;g.referencePosition.value.setFromMatrixPosition(b.matrixWorld),g.nearDistance.value=b.shadow.camera.near,g.farDistance.value=b.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function X1(i,t,e,n){let s={},r={},o=[],a=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function c(b,v){let _=v.program;n.uniformBlockBinding(b,_)}function l(b,v){let _=s[b.id];_===void 0&&(m(b),_=h(b),s[b.id]=_,b.addEventListener("dispose",g));let w=v.program;n.updateUBOMapping(b,w);let A=t.render.frame;r[b.id]!==A&&(d(b),r[b.id]=A)}function h(b){let v=u();b.__bindingPointIndex=v;let _=i.createBuffer(),w=b.__size,A=b.usage;return i.bindBuffer(i.UNIFORM_BUFFER,_),i.bufferData(i.UNIFORM_BUFFER,w,A),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,v,_),_}function u(){for(let b=0;b<a;b++)if(o.indexOf(b)===-1)return o.push(b),b;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(b){let v=s[b.id],_=b.uniforms,w=b.__cache;i.bindBuffer(i.UNIFORM_BUFFER,v);for(let A=0,C=_.length;A<C;A++){let P=Array.isArray(_[A])?_[A]:[_[A]];for(let S=0,y=P.length;S<y;S++){let E=P[S];if(f(E,A,S,w)===!0){let D=E.__offset,F=Array.isArray(E.value)?E.value:[E.value],k=0;for(let U=0;U<F.length;U++){let O=F[U],W=x(O);typeof O=="number"||typeof O=="boolean"?(E.__data[0]=O,i.bufferSubData(i.UNIFORM_BUFFER,D+k,E.__data)):O.isMatrix3?(E.__data[0]=O.elements[0],E.__data[1]=O.elements[1],E.__data[2]=O.elements[2],E.__data[3]=0,E.__data[4]=O.elements[3],E.__data[5]=O.elements[4],E.__data[6]=O.elements[5],E.__data[7]=0,E.__data[8]=O.elements[6],E.__data[9]=O.elements[7],E.__data[10]=O.elements[8],E.__data[11]=0):(O.toArray(E.__data,k),k+=W.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,D,E.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function f(b,v,_,w){let A=b.value,C=v+"_"+_;if(w[C]===void 0)return typeof A=="number"||typeof A=="boolean"?w[C]=A:w[C]=A.clone(),!0;{let P=w[C];if(typeof A=="number"||typeof A=="boolean"){if(P!==A)return w[C]=A,!0}else if(P.equals(A)===!1)return P.copy(A),!0}return!1}function m(b){let v=b.uniforms,_=0,w=16;for(let C=0,P=v.length;C<P;C++){let S=Array.isArray(v[C])?v[C]:[v[C]];for(let y=0,E=S.length;y<E;y++){let D=S[y],F=Array.isArray(D.value)?D.value:[D.value];for(let k=0,U=F.length;k<U;k++){let O=F[k],W=x(O),B=_%w,tt=B%W.boundary,et=B+tt;_+=tt,et!==0&&w-et<W.storage&&(_+=w-et),D.__data=new Float32Array(W.storage/Float32Array.BYTES_PER_ELEMENT),D.__offset=_,_+=W.storage}}}let A=_%w;return A>0&&(_+=w-A),b.__size=_,b.__cache={},this}function x(b){let v={boundary:0,storage:0};return typeof b=="number"||typeof b=="boolean"?(v.boundary=4,v.storage=4):b.isVector2?(v.boundary=8,v.storage=8):b.isVector3||b.isColor?(v.boundary=16,v.storage=12):b.isVector4?(v.boundary=16,v.storage=16):b.isMatrix3?(v.boundary=48,v.storage=48):b.isMatrix4?(v.boundary=64,v.storage=64):b.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",b),v}function g(b){let v=b.target;v.removeEventListener("dispose",g);let _=o.indexOf(v.__bindingPointIndex);o.splice(_,1),i.deleteBuffer(s[v.id]),delete s[v.id],delete r[v.id]}function p(){for(let b in s)i.deleteBuffer(s[b]);o=[],s={},r={}}return{bind:c,update:l,dispose:p}}var kp=class{constructor(t={}){let{canvas:e=ep(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1}=t;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=n.getContextAttributes().alpha}else f=o;let m=new Uint32Array(4),x=new Int32Array(4),g=null,p=null,b=[],v=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=oi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let _=this,w=!1;this._outputColorSpace=Ae;let A=0,C=0,P=null,S=-1,y=null,E=new Jt,D=new Jt,F=null,k=new zt(0),U=0,O=e.width,W=e.height,B=1,tt=null,et=null,st=new Jt(0,0,O,W),bt=new Jt(0,0,O,W),_t=!1,Et=new Fs,Rt=!1,Q=!1,G=new Xt,it=new R,ot=new Jt,q={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},vt=!1;function Mt(){return P===null?B:1}let L=n;function $(T,z){return e.getContext(T,z)}try{let T={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"180"}`),e.addEventListener("webglcontextlost",yt,!1),e.addEventListener("webglcontextrestored",It,!1),e.addEventListener("webglcontextcreationerror",pt,!1),L===null){let z="webgl2";if(L=$(z,T),L===null)throw $(z)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(T){throw console.error("THREE.WebGLRenderer: "+T.message),T}let Y,J,nt,ft,ht,lt,Ft,Bt,I,M,V,X,at,j,Ut,xt,Lt,Dt,dt,At,Gt,Nt,wt,Zt;function N(){Y=new ly(L),Y.init(),Nt=new z1(L,Y),J=new ny(L,Y,t,Nt),nt=new O1(L,Y),J.reversedDepthBuffer&&d&&nt.buffers.depth.setReversed(!0),ft=new fy(L),ht=new T1,lt=new B1(L,Y,nt,ht,J,Nt,ft),Ft=new sy(_),Bt=new cy(_),I=new _x(L),wt=new ty(L,I),M=new hy(L,I,ft,wt),V=new py(L,M,I,ft),dt=new dy(L,J,lt),xt=new iy(ht),X=new w1(_,Ft,Bt,Y,J,wt,xt),at=new W1(_,ht),j=new E1,Ut=new D1(Y),Dt=new Qv(_,Ft,Bt,nt,V,f,c),Lt=new N1(_,V,J),Zt=new X1(L,ft,J,nt),At=new ey(L,Y,ft),Gt=new uy(L,Y,ft),ft.programs=X.programs,_.capabilities=J,_.extensions=Y,_.properties=ht,_.renderLists=j,_.shadowMap=Lt,_.state=nt,_.info=ft}N();let gt=new Zh(_,L);this.xr=gt,this.getContext=function(){return L},this.getContextAttributes=function(){return L.getContextAttributes()},this.forceContextLoss=function(){let T=Y.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){let T=Y.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return B},this.setPixelRatio=function(T){T!==void 0&&(B=T,this.setSize(O,W,!1))},this.getSize=function(T){return T.set(O,W)},this.setSize=function(T,z,Z=!0){if(gt.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}O=T,W=z,e.width=Math.floor(T*B),e.height=Math.floor(z*B),Z===!0&&(e.style.width=T+"px",e.style.height=z+"px"),this.setViewport(0,0,T,z)},this.getDrawingBufferSize=function(T){return T.set(O*B,W*B).floor()},this.setDrawingBufferSize=function(T,z,Z){O=T,W=z,B=Z,e.width=Math.floor(T*Z),e.height=Math.floor(z*Z),this.setViewport(0,0,T,z)},this.getCurrentViewport=function(T){return T.copy(E)},this.getViewport=function(T){return T.copy(st)},this.setViewport=function(T,z,Z,K){T.isVector4?st.set(T.x,T.y,T.z,T.w):st.set(T,z,Z,K),nt.viewport(E.copy(st).multiplyScalar(B).round())},this.getScissor=function(T){return T.copy(bt)},this.setScissor=function(T,z,Z,K){T.isVector4?bt.set(T.x,T.y,T.z,T.w):bt.set(T,z,Z,K),nt.scissor(D.copy(bt).multiplyScalar(B).round())},this.getScissorTest=function(){return _t},this.setScissorTest=function(T){nt.setScissorTest(_t=T)},this.setOpaqueSort=function(T){tt=T},this.setTransparentSort=function(T){et=T},this.getClearColor=function(T){return T.copy(Dt.getClearColor())},this.setClearColor=function(){Dt.setClearColor(...arguments)},this.getClearAlpha=function(){return Dt.getClearAlpha()},this.setClearAlpha=function(){Dt.setClearAlpha(...arguments)},this.clear=function(T=!0,z=!0,Z=!0){let K=0;if(T){let H=!1;if(P!==null){let mt=P.texture.format;H=mt===Ja||mt===$a||mt===Ka}if(H){let mt=P.texture.type,Tt=mt===rn||mt===Ti||mt===qs||mt===Ys||mt===qa||mt===Ya,Pt=Dt.getClearColor(),Ct=Dt.getClearAlpha(),Ht=Pt.r,Wt=Pt.g,Ot=Pt.b;Tt?(m[0]=Ht,m[1]=Wt,m[2]=Ot,m[3]=Ct,L.clearBufferuiv(L.COLOR,0,m)):(x[0]=Ht,x[1]=Wt,x[2]=Ot,x[3]=Ct,L.clearBufferiv(L.COLOR,0,x))}else K|=L.COLOR_BUFFER_BIT}z&&(K|=L.DEPTH_BUFFER_BIT),Z&&(K|=L.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),L.clear(K)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",yt,!1),e.removeEventListener("webglcontextrestored",It,!1),e.removeEventListener("webglcontextcreationerror",pt,!1),Dt.dispose(),j.dispose(),Ut.dispose(),ht.dispose(),Ft.dispose(),Bt.dispose(),V.dispose(),wt.dispose(),Zt.dispose(),X.dispose(),gt.dispose(),gt.removeEventListener("sessionstart",In),gt.removeEventListener("sessionend",_f),Pi.stop()};function yt(T){T.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),w=!0}function It(){console.log("THREE.WebGLRenderer: Context Restored."),w=!1;let T=ft.autoReset,z=Lt.enabled,Z=Lt.autoUpdate,K=Lt.needsUpdate,H=Lt.type;N(),ft.autoReset=T,Lt.enabled=z,Lt.autoUpdate=Z,Lt.needsUpdate=K,Lt.type=H}function pt(T){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function rt(T){let z=T.target;z.removeEventListener("dispose",rt),kt(z)}function kt(T){qt(T),ht.remove(T)}function qt(T){let z=ht.get(T).programs;z!==void 0&&(z.forEach(function(Z){X.releaseProgram(Z)}),T.isShaderMaterial&&X.releaseShaderCache(T))}this.renderBufferDirect=function(T,z,Z,K,H,mt){z===null&&(z=q);let Tt=H.isMesh&&H.matrixWorld.determinant()<0,Pt=kg(T,z,Z,K,H);nt.setMaterial(K,Tt);let Ct=Z.index,Ht=1;if(K.wireframe===!0){if(Ct=M.getWireframeAttribute(Z),Ct===void 0)return;Ht=2}let Wt=Z.drawRange,Ot=Z.attributes.position,Qt=Wt.start*Ht,le=(Wt.start+Wt.count)*Ht;mt!==null&&(Qt=Math.max(Qt,mt.start*Ht),le=Math.min(le,(mt.start+mt.count)*Ht)),Ct!==null?(Qt=Math.max(Qt,0),le=Math.min(le,Ct.count)):Ot!=null&&(Qt=Math.max(Qt,0),le=Math.min(le,Ot.count));let ye=le-Qt;if(ye<0||ye===1/0)return;wt.setup(H,K,Pt,Z,Ct);let de,he=At;if(Ct!==null&&(de=I.get(Ct),he=Gt,he.setIndex(de)),H.isMesh)K.wireframe===!0?(nt.setLineWidth(K.wireframeLinewidth*Mt()),he.setMode(L.LINES)):he.setMode(L.TRIANGLES);else if(H.isLine){let Vt=K.linewidth;Vt===void 0&&(Vt=1),nt.setLineWidth(Vt*Mt()),H.isLineSegments?he.setMode(L.LINES):H.isLineLoop?he.setMode(L.LINE_LOOP):he.setMode(L.LINE_STRIP)}else H.isPoints?he.setMode(L.POINTS):H.isSprite&&he.setMode(L.TRIANGLES);if(H.isBatchedMesh)if(H._multiDrawInstances!==null)Rs("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),he.renderMultiDrawInstances(H._multiDrawStarts,H._multiDrawCounts,H._multiDrawCount,H._multiDrawInstances);else if(Y.get("WEBGL_multi_draw"))he.renderMultiDraw(H._multiDrawStarts,H._multiDrawCounts,H._multiDrawCount);else{let Vt=H._multiDrawStarts,me=H._multiDrawCounts,ne=H._multiDrawCount,je=Ct?I.get(Ct).bytesPerElement:1,hs=ht.get(K).currentProgram.getUniforms();for(let Qe=0;Qe<ne;Qe++)hs.setValue(L,"_gl_DrawID",Qe),he.render(Vt[Qe]/je,me[Qe])}else if(H.isInstancedMesh)he.renderInstances(Qt,ye,H.count);else if(Z.isInstancedBufferGeometry){let Vt=Z._maxInstanceCount!==void 0?Z._maxInstanceCount:1/0,me=Math.min(Z.instanceCount,Vt);he.renderInstances(Qt,ye,me)}else he.render(Qt,ye)};function fe(T,z,Z){T.transparent===!0&&T.side===hn&&T.forceSinglePass===!1?(T.side=We,T.needsUpdate=!0,Ro(T,z,Z),T.side=Mn,T.needsUpdate=!0,Ro(T,z,Z),T.side=hn):Ro(T,z,Z)}this.compile=function(T,z,Z=null){Z===null&&(Z=T),p=Ut.get(Z),p.init(z),v.push(p),Z.traverseVisible(function(H){H.isLight&&H.layers.test(z.layers)&&(p.pushLight(H),H.castShadow&&p.pushShadow(H))}),T!==Z&&T.traverseVisible(function(H){H.isLight&&H.layers.test(z.layers)&&(p.pushLight(H),H.castShadow&&p.pushShadow(H))}),p.setupLights();let K=new Set;return T.traverse(function(H){if(!(H.isMesh||H.isPoints||H.isLine||H.isSprite))return;let mt=H.material;if(mt)if(Array.isArray(mt))for(let Tt=0;Tt<mt.length;Tt++){let Pt=mt[Tt];fe(Pt,Z,H),K.add(Pt)}else fe(mt,Z,H),K.add(mt)}),p=v.pop(),K},this.compileAsync=function(T,z,Z=null){let K=this.compile(T,z,Z);return new Promise(H=>{function mt(){if(K.forEach(function(Tt){ht.get(Tt).currentProgram.isReady()&&K.delete(Tt)}),K.size===0){H(T);return}setTimeout(mt,10)}Y.get("KHR_parallel_shader_compile")!==null?mt():setTimeout(mt,10)})};let oe=null;function Wn(T){oe&&oe(T)}function In(){Pi.stop()}function _f(){Pi.start()}let Pi=new Up;Pi.setAnimationLoop(Wn),typeof self<"u"&&Pi.setContext(self),this.setAnimationLoop=function(T){oe=T,gt.setAnimationLoop(T),T===null?Pi.stop():Pi.start()},gt.addEventListener("sessionstart",In),gt.addEventListener("sessionend",_f),this.render=function(T,z){if(z!==void 0&&z.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(w===!0)return;if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),z.parent===null&&z.matrixWorldAutoUpdate===!0&&z.updateMatrixWorld(),gt.enabled===!0&&gt.isPresenting===!0&&(gt.cameraAutoUpdate===!0&&gt.updateCamera(z),z=gt.getCamera()),T.isScene===!0&&T.onBeforeRender(_,T,z,P),p=Ut.get(T,v.length),p.init(z),v.push(p),G.multiplyMatrices(z.projectionMatrix,z.matrixWorldInverse),Et.setFromProjectionMatrix(G,vn,z.reversedDepth),Q=this.localClippingEnabled,Rt=xt.init(this.clippingPlanes,Q),g=j.get(T,b.length),g.init(),b.push(g),gt.enabled===!0&&gt.isPresenting===!0){let mt=_.xr.getDepthSensingMesh();mt!==null&&rl(mt,z,-1/0,_.sortObjects)}rl(T,z,0,_.sortObjects),g.finish(),_.sortObjects===!0&&g.sort(tt,et),vt=gt.enabled===!1||gt.isPresenting===!1||gt.hasDepthSensing()===!1,vt&&Dt.addToRenderList(g,T),this.info.render.frame++,Rt===!0&&xt.beginShadows();let Z=p.state.shadowsArray;Lt.render(Z,T,z),Rt===!0&&xt.endShadows(),this.info.autoReset===!0&&this.info.reset();let K=g.opaque,H=g.transmissive;if(p.setupLights(),z.isArrayCamera){let mt=z.cameras;if(H.length>0)for(let Tt=0,Pt=mt.length;Tt<Pt;Tt++){let Ct=mt[Tt];yf(K,H,T,Ct)}vt&&Dt.render(T);for(let Tt=0,Pt=mt.length;Tt<Pt;Tt++){let Ct=mt[Tt];vf(g,T,Ct,Ct.viewport)}}else H.length>0&&yf(K,H,T,z),vt&&Dt.render(T),vf(g,T,z);P!==null&&C===0&&(lt.updateMultisampleRenderTarget(P),lt.updateRenderTargetMipmap(P)),T.isScene===!0&&T.onAfterRender(_,T,z),wt.resetDefaultState(),S=-1,y=null,v.pop(),v.length>0?(p=v[v.length-1],Rt===!0&&xt.setGlobalState(_.clippingPlanes,p.state.camera)):p=null,b.pop(),b.length>0?g=b[b.length-1]:g=null};function rl(T,z,Z,K){if(T.visible===!1)return;if(T.layers.test(z.layers)){if(T.isGroup)Z=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(z);else if(T.isLight)p.pushLight(T),T.castShadow&&p.pushShadow(T);else if(T.isSprite){if(!T.frustumCulled||Et.intersectsSprite(T)){K&&ot.setFromMatrixPosition(T.matrixWorld).applyMatrix4(G);let Tt=V.update(T),Pt=T.material;Pt.visible&&g.push(T,Tt,Pt,Z,ot.z,null)}}else if((T.isMesh||T.isLine||T.isPoints)&&(!T.frustumCulled||Et.intersectsObject(T))){let Tt=V.update(T),Pt=T.material;if(K&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),ot.copy(T.boundingSphere.center)):(Tt.boundingSphere===null&&Tt.computeBoundingSphere(),ot.copy(Tt.boundingSphere.center)),ot.applyMatrix4(T.matrixWorld).applyMatrix4(G)),Array.isArray(Pt)){let Ct=Tt.groups;for(let Ht=0,Wt=Ct.length;Ht<Wt;Ht++){let Ot=Ct[Ht],Qt=Pt[Ot.materialIndex];Qt&&Qt.visible&&g.push(T,Tt,Qt,Z,ot.z,Ot)}}else Pt.visible&&g.push(T,Tt,Pt,Z,ot.z,null)}}let mt=T.children;for(let Tt=0,Pt=mt.length;Tt<Pt;Tt++)rl(mt[Tt],z,Z,K)}function vf(T,z,Z,K){let H=T.opaque,mt=T.transmissive,Tt=T.transparent;p.setupLightsView(Z),Rt===!0&&xt.setGlobalState(_.clippingPlanes,Z),K&&nt.viewport(E.copy(K)),H.length>0&&Co(H,z,Z),mt.length>0&&Co(mt,z,Z),Tt.length>0&&Co(Tt,z,Z),nt.buffers.depth.setTest(!0),nt.buffers.depth.setMask(!0),nt.buffers.color.setMask(!0),nt.setPolygonOffset(!1)}function yf(T,z,Z,K){if((Z.isScene===!0?Z.overrideMaterial:null)!==null)return;p.state.transmissionRenderTarget[K.id]===void 0&&(p.state.transmissionRenderTarget[K.id]=new be(1,1,{generateMipmaps:!0,type:Y.has("EXT_color_buffer_half_float")||Y.has("EXT_color_buffer_float")?Bn:rn,minFilter:wn,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:te.workingColorSpace}));let mt=p.state.transmissionRenderTarget[K.id],Tt=K.viewport||E;mt.setSize(Tt.z*_.transmissionResolutionScale,Tt.w*_.transmissionResolutionScale);let Pt=_.getRenderTarget(),Ct=_.getActiveCubeFace(),Ht=_.getActiveMipmapLevel();_.setRenderTarget(mt),_.getClearColor(k),U=_.getClearAlpha(),U<1&&_.setClearColor(16777215,.5),_.clear(),vt&&Dt.render(Z);let Wt=_.toneMapping;_.toneMapping=oi;let Ot=K.viewport;if(K.viewport!==void 0&&(K.viewport=void 0),p.setupLightsView(K),Rt===!0&&xt.setGlobalState(_.clippingPlanes,K),Co(T,Z,K),lt.updateMultisampleRenderTarget(mt),lt.updateRenderTargetMipmap(mt),Y.has("WEBGL_multisampled_render_to_texture")===!1){let Qt=!1;for(let le=0,ye=z.length;le<ye;le++){let de=z[le],he=de.object,Vt=de.geometry,me=de.material,ne=de.group;if(me.side===hn&&he.layers.test(K.layers)){let je=me.side;me.side=We,me.needsUpdate=!0,Mf(he,Z,K,Vt,me,ne),me.side=je,me.needsUpdate=!0,Qt=!0}}Qt===!0&&(lt.updateMultisampleRenderTarget(mt),lt.updateRenderTargetMipmap(mt))}_.setRenderTarget(Pt,Ct,Ht),_.setClearColor(k,U),Ot!==void 0&&(K.viewport=Ot),_.toneMapping=Wt}function Co(T,z,Z){let K=z.isScene===!0?z.overrideMaterial:null;for(let H=0,mt=T.length;H<mt;H++){let Tt=T[H],Pt=Tt.object,Ct=Tt.geometry,Ht=Tt.group,Wt=Tt.material;Wt.allowOverride===!0&&K!==null&&(Wt=K),Pt.layers.test(Z.layers)&&Mf(Pt,z,Z,Ct,Wt,Ht)}}function Mf(T,z,Z,K,H,mt){T.onBeforeRender(_,z,Z,K,H,mt),T.modelViewMatrix.multiplyMatrices(Z.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),H.onBeforeRender(_,z,Z,K,T,mt),H.transparent===!0&&H.side===hn&&H.forceSinglePass===!1?(H.side=We,H.needsUpdate=!0,_.renderBufferDirect(Z,z,K,H,T,mt),H.side=Mn,H.needsUpdate=!0,_.renderBufferDirect(Z,z,K,H,T,mt),H.side=hn):_.renderBufferDirect(Z,z,K,H,T,mt),T.onAfterRender(_,z,Z,K,H,mt)}function Ro(T,z,Z){z.isScene!==!0&&(z=q);let K=ht.get(T),H=p.state.lights,mt=p.state.shadowsArray,Tt=H.state.version,Pt=X.getParameters(T,H.state,mt,z,Z),Ct=X.getProgramCacheKey(Pt),Ht=K.programs;K.environment=T.isMeshStandardMaterial?z.environment:null,K.fog=z.fog,K.envMap=(T.isMeshStandardMaterial?Bt:Ft).get(T.envMap||K.environment),K.envMapRotation=K.environment!==null&&T.envMap===null?z.environmentRotation:T.envMapRotation,Ht===void 0&&(T.addEventListener("dispose",rt),Ht=new Map,K.programs=Ht);let Wt=Ht.get(Ct);if(Wt!==void 0){if(K.currentProgram===Wt&&K.lightsStateVersion===Tt)return Sf(T,Pt),Wt}else Pt.uniforms=X.getUniforms(T),T.onBeforeCompile(Pt,_),Wt=X.acquireProgram(Pt,Ct),Ht.set(Ct,Wt),K.uniforms=Pt.uniforms;let Ot=K.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(Ot.clippingPlanes=xt.uniform),Sf(T,Pt),K.needsLights=Ng(T),K.lightsStateVersion=Tt,K.needsLights&&(Ot.ambientLightColor.value=H.state.ambient,Ot.lightProbe.value=H.state.probe,Ot.directionalLights.value=H.state.directional,Ot.directionalLightShadows.value=H.state.directionalShadow,Ot.spotLights.value=H.state.spot,Ot.spotLightShadows.value=H.state.spotShadow,Ot.rectAreaLights.value=H.state.rectArea,Ot.ltc_1.value=H.state.rectAreaLTC1,Ot.ltc_2.value=H.state.rectAreaLTC2,Ot.pointLights.value=H.state.point,Ot.pointLightShadows.value=H.state.pointShadow,Ot.hemisphereLights.value=H.state.hemi,Ot.directionalShadowMap.value=H.state.directionalShadowMap,Ot.directionalShadowMatrix.value=H.state.directionalShadowMatrix,Ot.spotShadowMap.value=H.state.spotShadowMap,Ot.spotLightMatrix.value=H.state.spotLightMatrix,Ot.spotLightMap.value=H.state.spotLightMap,Ot.pointShadowMap.value=H.state.pointShadowMap,Ot.pointShadowMatrix.value=H.state.pointShadowMatrix),K.currentProgram=Wt,K.uniformsList=null,Wt}function bf(T){if(T.uniformsList===null){let z=T.currentProgram.getUniforms();T.uniformsList=js.seqWithValue(z.seq,T.uniforms)}return T.uniformsList}function Sf(T,z){let Z=ht.get(T);Z.outputColorSpace=z.outputColorSpace,Z.batching=z.batching,Z.batchingColor=z.batchingColor,Z.instancing=z.instancing,Z.instancingColor=z.instancingColor,Z.instancingMorph=z.instancingMorph,Z.skinning=z.skinning,Z.morphTargets=z.morphTargets,Z.morphNormals=z.morphNormals,Z.morphColors=z.morphColors,Z.morphTargetsCount=z.morphTargetsCount,Z.numClippingPlanes=z.numClippingPlanes,Z.numIntersection=z.numClipIntersection,Z.vertexAlphas=z.vertexAlphas,Z.vertexTangents=z.vertexTangents,Z.toneMapping=z.toneMapping}function kg(T,z,Z,K,H){z.isScene!==!0&&(z=q),lt.resetTextureUnits();let mt=z.fog,Tt=K.isMeshStandardMaterial?z.environment:null,Pt=P===null?_.outputColorSpace:P.isXRRenderTarget===!0?P.texture.colorSpace:Ue,Ct=(K.isMeshStandardMaterial?Bt:Ft).get(K.envMap||Tt),Ht=K.vertexColors===!0&&!!Z.attributes.color&&Z.attributes.color.itemSize===4,Wt=!!Z.attributes.tangent&&(!!K.normalMap||K.anisotropy>0),Ot=!!Z.morphAttributes.position,Qt=!!Z.morphAttributes.normal,le=!!Z.morphAttributes.color,ye=oi;K.toneMapped&&(P===null||P.isXRRenderTarget===!0)&&(ye=_.toneMapping);let de=Z.morphAttributes.position||Z.morphAttributes.normal||Z.morphAttributes.color,he=de!==void 0?de.length:0,Vt=ht.get(K),me=p.state.lights;if(Rt===!0&&(Q===!0||T!==y)){let Ve=T===y&&K.id===S;xt.setState(K,T,Ve)}let ne=!1;K.version===Vt.__version?(Vt.needsLights&&Vt.lightsStateVersion!==me.state.version||Vt.outputColorSpace!==Pt||H.isBatchedMesh&&Vt.batching===!1||!H.isBatchedMesh&&Vt.batching===!0||H.isBatchedMesh&&Vt.batchingColor===!0&&H.colorTexture===null||H.isBatchedMesh&&Vt.batchingColor===!1&&H.colorTexture!==null||H.isInstancedMesh&&Vt.instancing===!1||!H.isInstancedMesh&&Vt.instancing===!0||H.isSkinnedMesh&&Vt.skinning===!1||!H.isSkinnedMesh&&Vt.skinning===!0||H.isInstancedMesh&&Vt.instancingColor===!0&&H.instanceColor===null||H.isInstancedMesh&&Vt.instancingColor===!1&&H.instanceColor!==null||H.isInstancedMesh&&Vt.instancingMorph===!0&&H.morphTexture===null||H.isInstancedMesh&&Vt.instancingMorph===!1&&H.morphTexture!==null||Vt.envMap!==Ct||K.fog===!0&&Vt.fog!==mt||Vt.numClippingPlanes!==void 0&&(Vt.numClippingPlanes!==xt.numPlanes||Vt.numIntersection!==xt.numIntersection)||Vt.vertexAlphas!==Ht||Vt.vertexTangents!==Wt||Vt.morphTargets!==Ot||Vt.morphNormals!==Qt||Vt.morphColors!==le||Vt.toneMapping!==ye||Vt.morphTargetsCount!==he)&&(ne=!0):(ne=!0,Vt.__version=K.version);let je=Vt.currentProgram;ne===!0&&(je=Ro(K,z,H));let hs=!1,Qe=!1,lr=!1,ge=je.getUniforms(),on=Vt.uniforms;if(nt.useProgram(je.program)&&(hs=!0,Qe=!0,lr=!0),K.id!==S&&(S=K.id,Qe=!0),hs||y!==T){nt.buffers.depth.getReversed()&&T.reversedDepth!==!0&&(T._reversedDepth=!0,T.updateProjectionMatrix()),ge.setValue(L,"projectionMatrix",T.projectionMatrix),ge.setValue(L,"viewMatrix",T.matrixWorldInverse);let qe=ge.map.cameraPosition;qe!==void 0&&qe.setValue(L,it.setFromMatrixPosition(T.matrixWorld)),J.logarithmicDepthBuffer&&ge.setValue(L,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(K.isMeshPhongMaterial||K.isMeshToonMaterial||K.isMeshLambertMaterial||K.isMeshBasicMaterial||K.isMeshStandardMaterial||K.isShaderMaterial)&&ge.setValue(L,"isOrthographic",T.isOrthographicCamera===!0),y!==T&&(y=T,Qe=!0,lr=!0)}if(H.isSkinnedMesh){ge.setOptional(L,H,"bindMatrix"),ge.setOptional(L,H,"bindMatrixInverse");let Ve=H.skeleton;Ve&&(Ve.boneTexture===null&&Ve.computeBoneTexture(),ge.setValue(L,"boneTexture",Ve.boneTexture,lt))}H.isBatchedMesh&&(ge.setOptional(L,H,"batchingTexture"),ge.setValue(L,"batchingTexture",H._matricesTexture,lt),ge.setOptional(L,H,"batchingIdTexture"),ge.setValue(L,"batchingIdTexture",H._indirectTexture,lt),ge.setOptional(L,H,"batchingColorTexture"),H._colorsTexture!==null&&ge.setValue(L,"batchingColorTexture",H._colorsTexture,lt));let an=Z.morphAttributes;if((an.position!==void 0||an.normal!==void 0||an.color!==void 0)&&dt.update(H,Z,je),(Qe||Vt.receiveShadow!==H.receiveShadow)&&(Vt.receiveShadow=H.receiveShadow,ge.setValue(L,"receiveShadow",H.receiveShadow)),K.isMeshGouraudMaterial&&K.envMap!==null&&(on.envMap.value=Ct,on.flipEnvMap.value=Ct.isCubeTexture&&Ct.isRenderTargetTexture===!1?-1:1),K.isMeshStandardMaterial&&K.envMap===null&&z.environment!==null&&(on.envMapIntensity.value=z.environmentIntensity),Qe&&(ge.setValue(L,"toneMappingExposure",_.toneMappingExposure),Vt.needsLights&&Ug(on,lr),mt&&K.fog===!0&&at.refreshFogUniforms(on,mt),at.refreshMaterialUniforms(on,K,B,W,p.state.transmissionRenderTarget[T.id]),js.upload(L,bf(Vt),on,lt)),K.isShaderMaterial&&K.uniformsNeedUpdate===!0&&(js.upload(L,bf(Vt),on,lt),K.uniformsNeedUpdate=!1),K.isSpriteMaterial&&ge.setValue(L,"center",H.center),ge.setValue(L,"modelViewMatrix",H.modelViewMatrix),ge.setValue(L,"normalMatrix",H.normalMatrix),ge.setValue(L,"modelMatrix",H.matrixWorld),K.isShaderMaterial||K.isRawShaderMaterial){let Ve=K.uniformsGroups;for(let qe=0,ol=Ve.length;qe<ol;qe++){let Li=Ve[qe];Zt.update(Li,je),Zt.bind(Li,je)}}return je}function Ug(T,z){T.ambientLightColor.needsUpdate=z,T.lightProbe.needsUpdate=z,T.directionalLights.needsUpdate=z,T.directionalLightShadows.needsUpdate=z,T.pointLights.needsUpdate=z,T.pointLightShadows.needsUpdate=z,T.spotLights.needsUpdate=z,T.spotLightShadows.needsUpdate=z,T.rectAreaLights.needsUpdate=z,T.hemisphereLights.needsUpdate=z}function Ng(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return A},this.getActiveMipmapLevel=function(){return C},this.getRenderTarget=function(){return P},this.setRenderTargetTextures=function(T,z,Z){let K=ht.get(T);K.__autoAllocateDepthBuffer=T.resolveDepthBuffer===!1,K.__autoAllocateDepthBuffer===!1&&(K.__useRenderToTexture=!1),ht.get(T.texture).__webglTexture=z,ht.get(T.depthTexture).__webglTexture=K.__autoAllocateDepthBuffer?void 0:Z,K.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(T,z){let Z=ht.get(T);Z.__webglFramebuffer=z,Z.__useDefaultFramebuffer=z===void 0};let Fg=L.createFramebuffer();this.setRenderTarget=function(T,z=0,Z=0){P=T,A=z,C=Z;let K=!0,H=null,mt=!1,Tt=!1;if(T){let Ct=ht.get(T);if(Ct.__useDefaultFramebuffer!==void 0)nt.bindFramebuffer(L.FRAMEBUFFER,null),K=!1;else if(Ct.__webglFramebuffer===void 0)lt.setupRenderTarget(T);else if(Ct.__hasExternalTextures)lt.rebindTextures(T,ht.get(T.texture).__webglTexture,ht.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){let Ot=T.depthTexture;if(Ct.__boundDepthTexture!==Ot){if(Ot!==null&&ht.has(Ot)&&(T.width!==Ot.image.width||T.height!==Ot.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");lt.setupDepthRenderbuffer(T)}}let Ht=T.texture;(Ht.isData3DTexture||Ht.isDataArrayTexture||Ht.isCompressedArrayTexture)&&(Tt=!0);let Wt=ht.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(Wt[z])?H=Wt[z][Z]:H=Wt[z],mt=!0):T.samples>0&&lt.useMultisampledRTT(T)===!1?H=ht.get(T).__webglMultisampledFramebuffer:Array.isArray(Wt)?H=Wt[Z]:H=Wt,E.copy(T.viewport),D.copy(T.scissor),F=T.scissorTest}else E.copy(st).multiplyScalar(B).floor(),D.copy(bt).multiplyScalar(B).floor(),F=_t;if(Z!==0&&(H=Fg),nt.bindFramebuffer(L.FRAMEBUFFER,H)&&K&&nt.drawBuffers(T,H),nt.viewport(E),nt.scissor(D),nt.setScissorTest(F),mt){let Ct=ht.get(T.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_CUBE_MAP_POSITIVE_X+z,Ct.__webglTexture,Z)}else if(Tt){let Ct=z;for(let Ht=0;Ht<T.textures.length;Ht++){let Wt=ht.get(T.textures[Ht]);L.framebufferTextureLayer(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0+Ht,Wt.__webglTexture,Z,Ct)}}else if(T!==null&&Z!==0){let Ct=ht.get(T.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,Ct.__webglTexture,Z)}S=-1},this.readRenderTargetPixels=function(T,z,Z,K,H,mt,Tt,Pt=0){if(!(T&&T.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ct=ht.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&Tt!==void 0&&(Ct=Ct[Tt]),Ct){nt.bindFramebuffer(L.FRAMEBUFFER,Ct);try{let Ht=T.textures[Pt],Wt=Ht.format,Ot=Ht.type;if(!J.textureFormatReadable(Wt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!J.textureTypeReadable(Ot)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}z>=0&&z<=T.width-K&&Z>=0&&Z<=T.height-H&&(T.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+Pt),L.readPixels(z,Z,K,H,Nt.convert(Wt),Nt.convert(Ot),mt))}finally{let Ht=P!==null?ht.get(P).__webglFramebuffer:null;nt.bindFramebuffer(L.FRAMEBUFFER,Ht)}}},this.readRenderTargetPixelsAsync=async function(T,z,Z,K,H,mt,Tt,Pt=0){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ct=ht.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&Tt!==void 0&&(Ct=Ct[Tt]),Ct)if(z>=0&&z<=T.width-K&&Z>=0&&Z<=T.height-H){nt.bindFramebuffer(L.FRAMEBUFFER,Ct);let Ht=T.textures[Pt],Wt=Ht.format,Ot=Ht.type;if(!J.textureFormatReadable(Wt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!J.textureTypeReadable(Ot))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Qt=L.createBuffer();L.bindBuffer(L.PIXEL_PACK_BUFFER,Qt),L.bufferData(L.PIXEL_PACK_BUFFER,mt.byteLength,L.STREAM_READ),T.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+Pt),L.readPixels(z,Z,K,H,Nt.convert(Wt),Nt.convert(Ot),0);let le=P!==null?ht.get(P).__webglFramebuffer:null;nt.bindFramebuffer(L.FRAMEBUFFER,le);let ye=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0);return L.flush(),await np(L,ye,4),L.bindBuffer(L.PIXEL_PACK_BUFFER,Qt),L.getBufferSubData(L.PIXEL_PACK_BUFFER,0,mt),L.deleteBuffer(Qt),L.deleteSync(ye),mt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(T,z=null,Z=0){let K=Math.pow(2,-Z),H=Math.floor(T.image.width*K),mt=Math.floor(T.image.height*K),Tt=z!==null?z.x:0,Pt=z!==null?z.y:0;lt.setTexture2D(T,0),L.copyTexSubImage2D(L.TEXTURE_2D,Z,0,0,Tt,Pt,H,mt),nt.unbindTexture()};let Og=L.createFramebuffer(),Bg=L.createFramebuffer();this.copyTextureToTexture=function(T,z,Z=null,K=null,H=0,mt=null){mt===null&&(H!==0?(Rs("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),mt=H,H=0):mt=0);let Tt,Pt,Ct,Ht,Wt,Ot,Qt,le,ye,de=T.isCompressedTexture?T.mipmaps[mt]:T.image;if(Z!==null)Tt=Z.max.x-Z.min.x,Pt=Z.max.y-Z.min.y,Ct=Z.isBox3?Z.max.z-Z.min.z:1,Ht=Z.min.x,Wt=Z.min.y,Ot=Z.isBox3?Z.min.z:0;else{let an=Math.pow(2,-H);Tt=Math.floor(de.width*an),Pt=Math.floor(de.height*an),T.isDataArrayTexture?Ct=de.depth:T.isData3DTexture?Ct=Math.floor(de.depth*an):Ct=1,Ht=0,Wt=0,Ot=0}K!==null?(Qt=K.x,le=K.y,ye=K.z):(Qt=0,le=0,ye=0);let he=Nt.convert(z.format),Vt=Nt.convert(z.type),me;z.isData3DTexture?(lt.setTexture3D(z,0),me=L.TEXTURE_3D):z.isDataArrayTexture||z.isCompressedArrayTexture?(lt.setTexture2DArray(z,0),me=L.TEXTURE_2D_ARRAY):(lt.setTexture2D(z,0),me=L.TEXTURE_2D),L.pixelStorei(L.UNPACK_FLIP_Y_WEBGL,z.flipY),L.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL,z.premultiplyAlpha),L.pixelStorei(L.UNPACK_ALIGNMENT,z.unpackAlignment);let ne=L.getParameter(L.UNPACK_ROW_LENGTH),je=L.getParameter(L.UNPACK_IMAGE_HEIGHT),hs=L.getParameter(L.UNPACK_SKIP_PIXELS),Qe=L.getParameter(L.UNPACK_SKIP_ROWS),lr=L.getParameter(L.UNPACK_SKIP_IMAGES);L.pixelStorei(L.UNPACK_ROW_LENGTH,de.width),L.pixelStorei(L.UNPACK_IMAGE_HEIGHT,de.height),L.pixelStorei(L.UNPACK_SKIP_PIXELS,Ht),L.pixelStorei(L.UNPACK_SKIP_ROWS,Wt),L.pixelStorei(L.UNPACK_SKIP_IMAGES,Ot);let ge=T.isDataArrayTexture||T.isData3DTexture,on=z.isDataArrayTexture||z.isData3DTexture;if(T.isDepthTexture){let an=ht.get(T),Ve=ht.get(z),qe=ht.get(an.__renderTarget),ol=ht.get(Ve.__renderTarget);nt.bindFramebuffer(L.READ_FRAMEBUFFER,qe.__webglFramebuffer),nt.bindFramebuffer(L.DRAW_FRAMEBUFFER,ol.__webglFramebuffer);for(let Li=0;Li<Ct;Li++)ge&&(L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,ht.get(T).__webglTexture,H,Ot+Li),L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,ht.get(z).__webglTexture,mt,ye+Li)),L.blitFramebuffer(Ht,Wt,Tt,Pt,Qt,le,Tt,Pt,L.DEPTH_BUFFER_BIT,L.NEAREST);nt.bindFramebuffer(L.READ_FRAMEBUFFER,null),nt.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else if(H!==0||T.isRenderTargetTexture||ht.has(T)){let an=ht.get(T),Ve=ht.get(z);nt.bindFramebuffer(L.READ_FRAMEBUFFER,Og),nt.bindFramebuffer(L.DRAW_FRAMEBUFFER,Bg);for(let qe=0;qe<Ct;qe++)ge?L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,an.__webglTexture,H,Ot+qe):L.framebufferTexture2D(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,an.__webglTexture,H),on?L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,Ve.__webglTexture,mt,ye+qe):L.framebufferTexture2D(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,Ve.__webglTexture,mt),H!==0?L.blitFramebuffer(Ht,Wt,Tt,Pt,Qt,le,Tt,Pt,L.COLOR_BUFFER_BIT,L.NEAREST):on?L.copyTexSubImage3D(me,mt,Qt,le,ye+qe,Ht,Wt,Tt,Pt):L.copyTexSubImage2D(me,mt,Qt,le,Ht,Wt,Tt,Pt);nt.bindFramebuffer(L.READ_FRAMEBUFFER,null),nt.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else on?T.isDataTexture||T.isData3DTexture?L.texSubImage3D(me,mt,Qt,le,ye,Tt,Pt,Ct,he,Vt,de.data):z.isCompressedArrayTexture?L.compressedTexSubImage3D(me,mt,Qt,le,ye,Tt,Pt,Ct,he,de.data):L.texSubImage3D(me,mt,Qt,le,ye,Tt,Pt,Ct,he,Vt,de):T.isDataTexture?L.texSubImage2D(L.TEXTURE_2D,mt,Qt,le,Tt,Pt,he,Vt,de.data):T.isCompressedTexture?L.compressedTexSubImage2D(L.TEXTURE_2D,mt,Qt,le,de.width,de.height,he,de.data):L.texSubImage2D(L.TEXTURE_2D,mt,Qt,le,Tt,Pt,he,Vt,de);L.pixelStorei(L.UNPACK_ROW_LENGTH,ne),L.pixelStorei(L.UNPACK_IMAGE_HEIGHT,je),L.pixelStorei(L.UNPACK_SKIP_PIXELS,hs),L.pixelStorei(L.UNPACK_SKIP_ROWS,Qe),L.pixelStorei(L.UNPACK_SKIP_IMAGES,lr),mt===0&&z.generateMipmaps&&L.generateMipmap(me),nt.unbindTexture()},this.initRenderTarget=function(T){ht.get(T).__webglFramebuffer===void 0&&lt.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?lt.setTextureCube(T,0):T.isData3DTexture?lt.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?lt.setTexture2DArray(T,0):lt.setTexture2D(T,0),nt.unbindTexture()},this.resetState=function(){A=0,C=0,P=null,nt.reset(),wt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return vn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=te._getDrawingBufferColorSpace(t),e.unpackColorSpace=te._getUnpackColorSpace()}};var re={atk1:{ms:[26,23,23,17,12,9,33,12,11,12,13,14,16,19,20,22,26,32],hit:6,stroke:[3,9],stop:0,contactStop:24,push:[.2,.49]},atk2:{ms:[27,25,24,18,14,10,36,13,11,12,13,14,17,19,21,23,27,36],hit:6,stroke:[3,9],stop:0,contactStop:32,push:[.21,.5]},atk3:{ms:[22,25,15,14,14,14,13,13,9,8,9,8,9,8,9,8,14,9,9,8,9,8,9,8,10,11,11,12,13,17,22,23,36,53],hit:16,stroke:[8,24],stop:46,push:[.21,.64]},atk4:{ms:[17,17,16,17,16,17,16,17,16,17,16,17,18,17,17,17,17,17,18,19,21,23,33,18,19,20,22,25],hit:12,stroke:[6,16],stop:42,push:[.12,.54]},atk5:{ms:[26,24,22,20,20,19,18,18,17,16,15,13,20,17,17,17,17,19,28,23,18,17,17,17,17,17,17,17,17,17,20,23,17,17,16],hit:12,stroke:[4,12],stop:58,push:[.12923076923076923,.3507692307692308]},atk_heavy:{ms:[22,22,23,24,26,28,30,33,33,26,18,15,27,23,20,20,23,25,29,32,33,33,28,27],hit:12,stop:50,push:[.3,.48]}};for(let i of Object.values(re)){let t=0;i.ends=i.ms.map(e=>t+=e),i.duration=t,i.impact=i.ends[i.hit-1]/t}function Vp(i,t){let e=t*i.duration,n=i.ends.findIndex(s=>e+1e-7<s);return n<0?i.ends.length-1:n}function $h(i,t){let[e,n]=i.push,s=Math.max(0,Math.min(1,(t-e)/(n-e)));return s*s*(3-2*s)}var Ai=[null,{name:"\uC804\uACA9 \uCC0C\uB974\uAE30",reach:1.8,halfWidth:.32,lunge:.64},{name:"\uBD80\uCC44\uAF34 \uBC29\uC804",reach:2.25,halfAngle:Math.PI*.32,lunge:.4},{name:"\uD68C\uC804 \uC804\uACA9",reach:2.65,halfAngle:Math.PI,lunge:.2},{name:"\uB099\uB8B0 \uAC15\uD558",reach:3.2,halfAngle:Math.PI,lunge:1.15},{name:"\uB300\uC9C0 \uBC29\uC804",reach:3.5,halfAngle:Math.PI,lunge:0}];function Hp(i,t,e,n){let s=Ai[i];if(!s)return!1;let r=n.x-t.x,o=n.z-t.z,a=r*Math.cos(e)-o*Math.sin(e),c=r*Math.sin(e)+o*Math.cos(e);return s.halfWidth?c>=0&&c<=s.reach&&Math.abs(a)<=s.halfWidth:Math.hypot(r,o)<=s.reach&&Math.abs(Math.atan2(a,c))<=s.halfAngle}function ci(i,t){let e=t.x-i.position.x,n=t.z-i.position.z,s=Math.sin(i.yaw),r=Math.cos(i.yaw);return{x:e*r-n*s,z:e*s+n*r}}function ho(i,t,e,n){let s=Math.sin(i.yaw),r=Math.cos(i.yaw);return new R(i.position.x+t*r+n*s,e,i.position.z+n*r-t*s)}function Lc(i,t,e){let n=i.clone().sub(t.position).setY(0),s=n.length();return n.setLength(Math.min(s,t.isBoss?.96*(t.water?.scale??1):.24)).add(t.position).setY(e)}var rs={atk1:-1.36,atk2:1.31,atk3:Math.PI},q1=1.82;function Y1(i,t,e){let n=(2*t-1)*rs[i];switch(i){case"atk1":return e.set(1.22*Math.sin(n),.49+.11*Math.cos(n),1.22*Math.cos(n));case"atk2":return e.set(1.28*Math.sin(n),1.23-1.1*t,1.28*Math.cos(n));case"atk3":return e.set(1.56*Math.sin(n),.46+.15*Math.sin(n+.3),1.56*Math.cos(n));case"atk4":{let s=(t-.5)*Math.PI*1.15;return e.set(.18*Math.sin(s),.4+1.05*Math.sin(s),1.09*Math.cos(s))}default:return e.set(.12*(1-t),.11+1.42*(1-t*t),.28-1.26*(1-t))}}function XT(i,t){let[e,n]=i.stroke,s=t*i.duration,r=i.ends[e-1],o=i.impact*i.duration,a=i.ends[n-1];return ct.clamp(.5+.5*(s-o)/(s<o?o-r:a-o),0,1)}function Jh(i,t){let{x:e,z:n}=ci(i,t.position),s=re[i.atk],r=Math.atan2(e,n),o=rs[i.atk],a=ct.clamp(r/o,-1,1),[c,l]=s.stroke,h=s.ends[(a<0?c:l)-1]/s.duration;return ct.lerp(s.impact,h,Math.abs(a))}function jh(i,t,e){let{x:n,z:s}=ci(i,t.position),r=ct.clamp(Math.atan2(n,s)/1.3,-1,1);return e===0?.8+.1*r:1-.1*r}function tr(i,t){let{x:e,z:n}=ci(i,t.position),s=Math.hypot(e,n);if(t.water?.growing)return null;let r=t.water?.height??0,o=t.isBoss,a=i.atk,c=Math.abs(Math.atan2(e,n)),l=o?.96*(t.water?.scale??1):.24,h=i.height||0,u,d=!1;if(a==="atk_heavy"){let f=i._atkChainFrom||1,m=Ai[f];if(!m)return null;u=f===1?.65:.28;let x=o?l:0;if(m.halfWidth){let g=Math.max(0,Math.abs(e)-m.halfWidth);d=n>=0&&Math.hypot(g,Math.max(0,n-m.reach))<=x+1e-8}else d=lo(c,s,m.halfAngle,m.reach,x)}else if(a==="power1"||a==="power2"){let f=a==="power1";d=lo(c,s,f?1.3:75*Math.PI/360,f?1.42:2.65,o?l:f?.23:0),u=f?.61:.43}else if(a==="atk5")d=s<=q1+(o?l:0),u=.18;else if(a==="atk4")d=n>=0&&Math.hypot(e,Math.max(0,n-1.09))<=l+.14,u=.4+h;else if(rs[a]){let f=ct.clamp(.5+.5*Math.atan2(e,n)/rs[a],0,1),m=Y1(a,f,new R);d=lo(c,s,Math.abs(rs[a]),Math.hypot(m.x,m.z),l+.105),u=h+m.y}return!d||r>u+.18||u>r+(o?3.95:1.72)?null:Lc(i.position,t,u)}function lo(i,t,e,n,s){if(t>n+s+1e-8)return!1;if(i<=e+1e-9)return!0;if(!s||i-e>=Math.PI*.5)return!1;let r=i-e;return Math.hypot(t*Math.sin(r),Math.max(0,t*Math.cos(r)-n))<=s+1e-8}function Qh(i,t,e,n,s,r,o,a){let c=o.map(([l])=>l);return{label:i,dur:t,cancelAt:e/t,points:n,damage:s,contacts:r,cels:o,times:c,next:a,step:0,frames:c.length}}var er=.79,Be={power1:Qh("\uD560\uD034\uAE30",1.5,1.1,5,15,[.8,1],[[0,0],[120,19],[260,1],[410,19,-1],[560,1,-1],[700,2],[755,25],[845,22,1],[905,17],[955,26],[1050,30,-1],[1100,31,-1],[1220,21],[1360,0]],"power2"),power2:Qh("\uAF2C\uB9AC \uD718\uB450\uB974\uAE30",2,1.3,10,40,[1.15],[[0,31,-1],[120,31],[265,13],[410,32],[560,32,1],[710,8,1],[855,7,1],...Array.from({length:8},(i,t)=>[1e3+Math.floor(t*37.5),24,-t]),[1300,10],[1420,11],[1550,6],[1700,16],[1850,0]],"power3"),power3:Qh("\uC804\uAD11\uC11D\uD654",1.1,1.1,15,50,[er],[[0,10],[100,11],[240,12],[370,22],[500,17],[620,20],[710,13],[er*1e3,14],[900,15],[1040,27],[1100,23],[1150,29],[1370,28],[1440,16]])};function Gp(i,t){let e=t*i.dur*1e3;return i.times.findLastIndex(n=>n<=e+1e-6)}function Dc(i){let t=Math.max(0,Math.min(1,(i-er)/(Be.power3.dur-er)));return 5*t*(.42+.58*t)}function Wp(i){let t=Dc(i)/5;return 4*.46*t*(1-t)}var Xp=.39;function qp(i){return i.landing?i.combat.time-i.landing.time:1/0}function YT(i,t){return Math.PI*(1-2*i)+t*t*.74*Math.sin(2*Math.PI*i)}function ZT(i,t){return .18+(.53+1.29*Math.sin(Math.PI*i)**2)*t}function Uc(i){return i.dead||i.hitForce&&i.hit>0&&i.hit<.72}var Z1=[1,2,3,3,4,5,6,7],K1=[24,22,20,18,17,16,15,14,13,11,10,9,8,7,6,5,4,3,2,1],$1=[24,22,20,18,16,14,12,10,9,8,7,7,7,7,7,6,5,4,2,1],J1=[24,22,20,18,16,14,12,10,9,8,7,7,6,7],kc=(i,t)=>i[Math.max(0,Math.min(i.length-1,Math.floor(t*i.length)))];function $T(i){if(i.dead)return{clip:"roll",index:kc(J1,i.dead/.72)};if(i.knockdown)return{clip:"roll",index:kc($1,i.knockdown)};if(i.hit)return i.hitForce?{clip:"roll",index:kc(K1,i.hit)}:{clip:"backstep",index:kc(Z1,i.hit)};if(i.drink){let t=i.drink;return{clip:"charge",index:t<.16?Math.floor(t/.04):t>.88?14+Math.min(3,Math.floor((t-.88)/.03)):4+Math.floor(t*22)%10}}return null}var Fc=.22,Yp=5,Zp=2.45,Nc=.42,uo=new R;function tu(i,t,e){uo.subVectors(e,i);let n=t.length();if(uo.lengthSq()<=Nc*Nc)return 0;if(!n)return 1/0;let s=uo.dot(t)/n,r=Nc*Nc-uo.lengthSq()+s*s;return s<0||r<0?1/0:(s-Math.sqrt(r))/n}var Oc=class{constructor(){this.shots=[],this.flash=new R,this.burst=0}sync(t){this.target!==t&&(this.target=t,this.shots.length=0,this.next=Yp,this.burst=0)}incoming(t){return this.shots.find(e=>!e.returning&&tu(e.position,e.velocity,t.position)<=Fc)}frontal(t,e){return-(e.velocity.x*Math.sin(t.yaw)+e.velocity.z*Math.cos(t.yaw))>=Zp*.5}reflect(t){let e=this.shots.find(n=>!n.returning&&this.frontal(t,n)&&tu(n.position,n.velocity,t.position)<=Fc);e&&(this.flash.copy(t.position),this.burst=.34,e.returning=!0,e.velocity.subVectors(this.target.position,e.position).setLength(6),t.atkEvent="\uD328\uB9C1")}deflect(t){let e=this.incoming(t);return e?(this.flash.copy(t.position),this.burst=.34,t.position.distanceTo(this.target.position)<=1.9?this.shots.splice(this.shots.indexOf(e),1):(e.returning=!0,e.velocity.subVectors(this.target.position,e.position).setLength(6)),!0):!1}advance(t,e,n){this.sync(t.combat.targets.find(r=>r.hp>0&&!r.isBoss));let s=this.target;if(s){for(this.burst=Math.max(0,this.burst-e),this.next-=e;this.next<=1e-9;){if(!s.stun){let r=new R().subVectors(t.position,s.position);r.lengthSq()||r.set(0,0,1),this.shots.push({position:s.position.clone(),velocity:r.setLength(Zp),age:0,delay:Math.max(0,e+this.next)})}this.next+=Yp}for(let r=this.shots.length-1;r>=0;r--){let o=this.shots[r],a=Math.max(0,e-o.delay),c=o.returning?s.position:n.clone(),l=o.velocity.clone();!o.returning&&e>0&&(l.sub(uo.subVectors(t.position,n).divideScalar(e)),o.delay&&c.lerp(t.position,o.delay/e)),o.delay=0,o.age+=a,tu(o.position,l,c)<=a+1e-9?(o.returning?s.receive(16,0,Math.atan2(o.velocity.x,o.velocity.z)):this.frontal(t,o)&&t.blockImpact()?(this.flash.copy(o.position),this.burst=.12):t.roll&&t.roll<.8||t.startHit(!1,8),this.shots.splice(r,1)):o.age>9?this.shots.splice(r,1):o.position.addScaledVector(o.velocity,a)}}}};var eu=120,Ei=60/eu,nu=.06,iu=.3,j1=.375;function Tn(i,t){for(let e=1;e<t.length;e++){let n=t[e]-t[e-1];if(!Number.isFinite(n)||n+1e-8<Math.max(j1,Fc+nu,iu))throw Error(i+"\uC758 \uC5F0\uC18D \uD328\uB9C1 \uAC04\uACA9\uC774 \uB108\uBB34 \uC9E7\uC2B5\uB2C8\uB2E4.")}}function eA(i){return!!(i.fortress||i.boxing||i.shell||i.surf||i.march||i.hydro||i.iron&&!i.counter||i.id==="stampede"||i.id==="salvo"||i.id==="radial")}function Kp(i,t=.5){if(!(i>1e-6&&i<1-1e-6&&t>0&&t<1))return null;let e=Math.min(i/t,(1-i)/(1-t));return{fraction:i,at:t,slope:e}}function $p(i,t){if(!i||t<=0||t>=1)return t;let{fraction:e,at:n,slope:s}=i,r=t-n;return e+s*r+r*r*(r<0?(s*n-e)/(n*n):(1-e-s*(1-n))/((1-n)*(1-n)))}function Jp(i,t){if(!i||t<=0||t>=1)return t;let{fraction:e,at:n,slope:s}=i,r=t-e;if(Math.abs(r)<1e-9)return n;let o=r<0?(s*n-e)/(n*n):(1-e-s*(1-n))/((1-n)*(1-n));return n+2*r/(s+Math.sqrt(Math.max(0,s*s+4*o*r)))}function Je(i,t,e,n=.61,s=i.boss.position){if(e!=="hit"&&e!=="block"&&e!=="parry")return;let r=t.position,o=s.x-r.x,a=s.z-r.z,c=.23/Math.max(.23,Math.hypot(o,a));i.strike={at:i.clock.time,result:e,x:r.x+c*o,y:n+(t.height||0),z:r.z+c*a},e==="parry"&&i.answer&&(i.strike.answer=i.answer)}var Q1=ct.smoothstep,Qp=1600,tm={gauntlet:{near:0,far:4.2,weight:2.4,giantOnly:!0},echo:{near:0,far:1/0,weight:1.15,giantOnly:!0},march:{near:0,far:9,weight:1.7,giantOnly:!0},fault:{near:0,far:1/0,weight:1.12,breaker:!0,wide:!0,giantOnly:!0},rally:{near:5.6,far:1/0,weight:1.55,giantOnly:!0}};function fo(i,t,e,n,s,r={}){Tn(i,t);let o=t.map((c,l)=>({at:c,i:l,kind:e[l],harm:n[l],event:"contact"})),a=[...o];if(i==="echo"||i==="rally"){for(let{i:c,at:l}of o){let h=i==="echo"?l-.32:c?(l+t[c-1])/2:l-.85;a.push({at:h,event:"launch",i:c})}a.push({at:t.at(-1)+(i==="rally"?.31:.22),event:"backfire"})}return a.sort((c,l)=>c.at-l.at),{id:i,effect:i,fortress:!0,beats:o,markers:a,impact:t[0],release:t[0]-.25,poses:[[0,1]],recover:s,next:s,...r}}var tM=[[3.5,4,4.5,5],[3.5,4,4.75,5.125],[3.5,3.875,4.625,5.125]].map((i,t)=>fo("echo",i,["bullet","bullet","bullet","beam"],[8,8,9,18],i.at(-1)+3.18,{variant:t})),lA={gauntlet:fo("gauntlet",[1,1.5,2.75,3.25],["heavy","heavy","heavy","wave"],[10,10,20,13],5.25),echo:tM[0],march:fo("march",[1.5,2,2.5,3.5,4,4.5],["heavy","heavy","heavy","heavy","heavy","heavy"],[7,7,7,11,12,19],6.25),fault:fo("fault",[1.5,2,2.5,4,4.5,5],Array(6).fill("wave"),[13,13,13,26,16,16],6.55,{breaker:{start:1,release:4,hit:4}}),rally:fo("rally",[3,4.5,5.5,6.25,6.75],Array(5).fill("orb"),[18,20,22,24,27],10.7)},hA=i=>i===0?3:i===1||i>=8?2:i%2?1:0,su=[0,6.3,12.45,19.96],em=i=>[2,1,0,0,1,2][i],eM=i=>i%3*Math.PI/8,nM=.135;function iM(i,t){return t!==3&&Math.cos((i-eM(t))*4)>Math.cos(nM*4)}function sM(i,t){let e=Math.hypot(i.x,i.z),n=em(t);return e>=su[n]&&e<su[n+1]&&!(e>.35&&iM(Math.atan2(i.x,i.z),t))}var uA=i=>i-.14,rM=7.06;function fA(i,t){let{clock:e,boss:n}=i,s=e.move;e.selected={...s,markers:s.markers.slice()};let r=new R(Math.sin(n.yaw),0,Math.cos(n.yaw)),o=i.fort={n:r,shots:[],wins:0,down:0,failAt:null,step:0,limit:ki(n.position,r),target:t.position.clone().setY(.67)};(s.id==="echo"||s.id==="rally")&&(i.fire=o)}function nm(i){let{id:t,beats:e}=i.move,n=i.time;return n>=e.at(-1).at+.22?"recover":n<e[0].at-.32?"tell":t}var oM=(i,t)=>t.slice(0,4).reduce((e,{at:n},s)=>e+(s===3?1.55:1.14)*Q1(i,n-(s===3?.74:.39),n-.24),0);function dA(i,t){let{fort:e,boss:n,clock:{time:s,move:r}}=i;if(!(!e||s<0)){if(r.id==="march"){let o=oM(s,r.beats),a=n.position.distanceTo(t.position),c=Math.min(o-e.step,Math.max(0,a-n.clearance),Math.max(0,e.limit));c>0&&(n.position.addScaledVector(e.n,c),e.limit-=c),e.step=o}if(r.id==="echo"||r.id==="rally"){let o=e.shots.at(-1);(!o||s>o.at)&&e.target.copy(t.position).setY(.67),e.n.subVectors(e.target,n.position).setY(0).normalize()}}}function aM(i,t){let{boss:e,clock:{move:n},fort:s}=i,r=0,o=0,a=0;if(n.id==="gauntlet")r=[.92,-.92,0,0][t],o=t<2?2.7:2.53,a=[1.79,1.79,2.75,4.95][t];else if(n.id==="march")r=[.88,-.88,.88,-.88,.91,0][t],o=t<4?.72:t===4?2.83:3.81,a=[3.55,3.55,3.55,4.2,2.1,2.02][t];else return n.id==="fault"?{position:new R,r:su[em(t)+1]}:{position:s.shots[t]?.target??s.target,r:n.id==="rally"?.97:t===3?1.42:1.13};let c=e.position.clone().addScaledVector(s.n,o);return c.x+=r*s.n.z,c.z-=r*s.n.x,{position:c,r:a}}function im(i,t,e){let{clock:{move:n},fort:s,boss:r}=i;if(n.id==="fault")return sM(t.position,e)&&!(t.height>.63&&e!==3);if((n.id==="echo"||n.id==="rally")&&(!s.shots[e]||s.shots[e].block))return!1;let{position:o,r:a}=aM(i,e);return Math.hypot(t.position.x-o.x,t.position.z-o.z)<=a&&!pn(r.position,t.position)&&!(n.id==="march"&&e<4&&t.height>.7)}function pA(i,t){let{move:e,time:n,cursor:s}=i.clock,r=e.markers[s];return!i.fort||r?.event!=="contact"||i.counter===r.i||!im(i,t,r.i)?1/0:Math.max(0,r.at-n)}function mA(i){let{move:t,cursor:e}=i.clock,{i:n,at:s,kind:r}=t.markers[e],o=t.id==="gauntlet"&&n<3||t.id==="march"&&n===4,a={kind:r,at:s,i:n,giant:!0,low:!1,side:n%2?-1:1};return o&&(a.socket=n===1?"palm":"claw",a.side=n===1?-1:1),t.id==="march"&&n===5&&(a.socket="mouth"),t.id==="echo"&&(a.port=i.ports?.[i.fort.shots[n].port]?.tip),t.id==="rally"&&(a.port=i.ports?.[0]?.tip,a.delay=(t.beats[n+1]?.at-s)/2||rM-s),a}function jp(i,t){let{move:e,cursor:n}=i.clock;e.markers.length=n,e.recover=e.next=t}function gA(i,t,e,n,s){let{fort:r,clock:{move:o,time:a},boss:c}=i;if(e==="launch"){let{at:f}=o.beats[n],m=t.position.clone().setY(.67);r.target.copy(m);let x=pn(c.position,m),g=x?c.position.clone().lerp(m,x.t).setY(1.48):m,p=o.id==="rally"?0:[2,3,1,0][n];r.shots[n]={t:a,at:f,target:m,end:g,port:p,block:!!x};return}if(e==="backfire"){r.wins===o.beats.length?(r.down=a,o.id==="rally"&&c.receive(120,0,c.yaw+Math.PI,c.position.clone().setY(2.6))):jp(i,a+1);return}if(e!=="contact")return;let{harm:l}=o.beats[n],h=o.id==="rally";i.counter===n?(i.outcome="parry",r.wins++,h||c.receive(o.id==="echo"&&n<3?s/4:s,0,c.yaw+Math.PI)):im(i,t,n)?Uc(t)||t.knockdown||i.dodgedBreaker||t.roll&&t.roll<.8?i.outcome="evade":!(o.breaker&&o.breaker.hit===a)&&i.frontal(t)&&t.blockImpact(.24)?i.outcome="block":(i.outcome="hit",t.yaw=Math.atan2(c.position.x-t.position.x,c.position.z-t.position.z),t.startHit(o.id==="fault"||o.id==="march"&&n<4,l)):i.outcome="miss";let u=o.id==="fault"||o.id==="march"&&n<4||o.id==="gauntlet"&&n===3;Je(i,t,i.outcome,u?.28:.64),i.contacts[n]=i.outcome;let d=r.shots[n];d&&(d.result=i.outcome,h&&(i.outcome==="parry"?d.bounce=t.position.clone().setY(.67):(r.failAt=a,jp(i,a+1.13))))}var Bc=i=>Math.min(1,Math.max(0,i));function sm(i,t,e,n,s,r){let o=i.position,a=Bc((s+.58)/.77),c=Bc((s-.29-.085)/(1.02-.29-.085)),l=Bc((s-1.02)/(1.29-1.02)),h=r?(1-c)**1.6:1-Bc((s-.2)/.55),u=(n?2.9:1.65)*a*a*(3-2*a)*h;o.lerpVectors(t,e.position,Math.min(.25,u/Math.max(1,t.distanceTo(e.position)))),o.y=r?(n?2.55:1.48)*4*(c*(1-c)+.165*l*(1-l)):0}var cM=1.42,rm=3.65,po=10,ru=7,hm=1.38,um=.24,om=.32,am=1e-9,ou=um+.32;function lM(i){let t=-Math.PI/4+i*2*Math.PI/3;return new R(Math.sin(t)*rm,0,Math.cos(t)*rm)}var cm=class{constructor(){this.time=0,this.raised=0,this.seals=[0,1,2].map(t=>({position:lM(t),charge:0,wall:null})),this.charging=null,this.prev=new R}nearby(t){return this.seals.find(e=>e.position.distanceToSquared(t)<=cM**2)}advance(t,e,n,s){this.time+=t,this.charging=s?this.nearby(e.position):null;for(let r of this.seals){if(r.wall){this.charging===r&&(this.charging=null);let f=r.wall;if(f.left=Math.max(0,f.left-t),f.left<am){r.wall=null;continue}}else if(r===this.charging){if(r.charge+=t,r.charge+am<po)continue;let f=r.position.clone().sub(n.position),m=f.length();m<.001&&f.copy(r.position),f.normalize();let x=r.position.clone().addScaledVector(f,-Math.min(.9,m*.45));r.wall={position:x,normal:f,right:new R(f.z,0,-f.x),left:ru-Math.max(0,r.charge-po),hide:new R},this.raised++,r.charge=0,this.charging=null}if(!r.wall)continue;let o=r.wall;o.height=ct.smoothstep(ru-o.left,0,om);let a=e.position.x-o.position.x,c=e.position.z-o.position.z,l=a*o.normal.x+c*o.normal.z;if(Math.abs(l)<ou&&Math.abs(a*o.right.x+c*o.right.z)<hm+.26){let f=(this.prev.x-o.position.x)*o.normal.x+(this.prev.z-o.position.z)*o.normal.z,m=o.left>ru-om||f>=0?1:-1;e.position.addScaledVector(o.normal,m*ou-l)}let h=n.position.x-o.position.x,u=n.position.z-o.position.z,d=-(h*o.normal.x+u*o.normal.z);o.side=d<0?-1:1,o.r=Math.abs(d),o.offset=h*o.right.x+u*o.right.z,o.hide.copy(o.position).addScaledVector(o.normal,1.37*o.side),o.covered=!1}this.prev.copy(e.position)}},lm=class{constructor(t,e,n){this.field=t,this.impact=n.impact,this.stop=n.deluge.stop,this.time=0,this.covered=!1,this.hitPoint=e.clone(),this.wall=null}trace(t,e){this.time=e;let n=1/0;this.wall=null;for(let s of this.field.seals){let r=s.wall;if(!r||r.r<.001)continue;let o=t.x-r.position.x,a=t.z-r.position.z,c=(o*r.normal.x+a*r.normal.z)*r.side;if(c<ou-1e-6)continue;let l=r.r/(r.r+c),h=r.offset*(1-l)+(o*r.right.x+a*r.right.z)*l;Math.abs(h)>hm-.16||l>=n||(n=l,this.wall=r,this.hitPoint.copy(r.position).addScaledVector(r.right,h).addScaledVector(r.normal,-r.side*um),this.hitPoint.y=1.58)}this.covered=!!this.wall,this.wall?this.wall.covered=!0:this.hitPoint.copy(t).setY(.56)}};function MA(i,t){let e=i.flood;if(!(e.time<e.impact||e.time>=e.stop||i.outcome==="hit")){if(e.covered){i.outcome="cover";return}i.outcome="hit",Je(i,t,i.outcome),t.yaw=i.boss.yaw+Math.PI,t.startHit(!1,75,!0)}}var dm=1.32,mo=1.52,go=5,hM=1.62,uM=.82,pm=i=>po*(i?.75:.5),fM=(i,t)=>!!i.wall||i.charge+1e-9>=pm(t),cu=(i,t)=>i.seals.length===3&&i.seals.every(e=>fM(e,t));function mm(i){return!i?.active||i.clock.time<0||i.clock.time>=i.clock.move.impact?!1:(!!i.flood||!!i.hydro&&i.clock.time>=i.hydro.close)&&cu(i.field,i.giant)}function dM(i){let{x:t,z:e}=i.position;return t*t+e*e<=dm**2}function pM(i,t){return mm(i)&&dM(t)&&!t.busy()&&!t.jump&&!t.height&&!t.exhausted&&!t.blockDelay}function AA(i,t){if(!mm(i))return;let{position:e,clearance:n,yaw:s}=i.boss,r=Math.hypot(e.x,e.z),o=Math.min(t*4.8,n+dm+.85-r);o<=0||(e.x+=o*(r>.05?e.x/r:-Math.sin(s)),e.z+=o*(r>.05?e.z/r:-Math.cos(s)),i.hydro&&i.origin.copy(e))}function mM(i,t,e){let n=e?17.05:8.4,s=Math.atan2(t.x-i.x,t.z-i.z),r=t.clone();for(let o=0;o<=360;o++){let a=s+Math.ceil(o/2)*(o%2?1:-1)*Math.PI/180,c=Math.sin(a),l=Math.cos(a),h=i.x*c+i.z*l,u=Math.sqrt(n*n-i.x*i.x-i.z*i.z+h*h)-h;if(r.set(i.x+c*u,0,i.z+l*u),!e)return r;if(!Di(i.x,i.z,r.x-i.x,r.z-i.z,.85)&&!Di(r.x,r.z,-3*c,-3*l,fi)&&ll.every(d=>{let f=r.x-d.x,m=r.z-d.z;return Math.abs(f*d.c-m*d.s)>d.half+fi||Math.abs(f*d.s+m*d.c)>d.depth+fi}))return r}return t.clone()}var fm=class{constructor(){this.reset()}reset(){this.active=!1,this.age=this.taps=0,this.lastTap=-10,this.giant=!1,this.retreat=this.mark=this.downed=null}begin(t,e){if(this.active||!pM(t,e))return!1;this.reset(),this.giant=t.giant,this.active=!0,t.field.charging=null;for(let o of t.field.seals)o.charge=Math.max(0,(o.wall?po:o.charge)-pm(t.giant)),o.wall=null;let n=t.boss.position.clone(),s=mM(e.position,n,t.giant),r=t.giant&&Di(n.x,n.z,s.x-n.x,s.z-n.z,fi);return this.mark=s,this.retreat={from:n,to:s,lift:r?4.2:Math.min(1.32,n.distanceTo(s)*.13)},e.yaw=Math.atan2(s.x-e.position.x,s.z-e.position.z),t.boss.yaw=e.yaw+Math.PI,e.combat.endCharge(),e.speed=e.stance=0,!0}get release(){return this.age-mo}get finish(){return this.release-go}get time(){return Math.max(0,Math.min(go,this.age-mo))}get phase(){return this.active?this.age<mo?"cut":this.age<mo+go?"push":"burst":"idle"}get target(){return this.giant?30:20}get won(){return this.share>=.5}get share(){return Math.min(1,.5+.41*(this.taps/this.target-this.time/go))}tap(t=0){return this.phase!=="push"||this.age+t>=mo+go?!1:(this.taps++,this.lastTap=this.age,!0)}advance(t,e,n){if(this.active){if(this.age+=t,this.retreat){let{from:s,to:r,lift:o}=this.retreat,a=Math.min(1,this.age/.88),c=Math.min(1,Math.max(0,(a-.18)/.64)),l=e.boss.position.lerpVectors(s,r,c*c*(3-2*c));l.y=o*Math.sin(Math.PI*Math.min(1,a/.36,(1-a)/.36)*.5),e.hydro&&e.origin.copy(l),a===1&&(this.retreat=null)}!this.retreat&&this.mark&&this.finish>-.58&&(sm(e.boss,this.mark,n,this.giant,this.finish,this.won),e.hydro&&e.origin.copy(e.boss.position)),!(this.finish+1e-9<(this.won?hM:uM))&&(this.active=!1,e.reset(),this.won?(e.boss.receive(80,0,n.yaw),e.boss.stun=5,e.boss.hitAge=this.finish-.29,this.downed=e.boss):(n.hurt(35),n.startKnockdown()))}}};var gM={jab:[.29,2.52,.56,1.1],cross:[-.32,2.7,.4,1.13],shoulder:[-.23,1.92,.56,1.12],tumble:[0,1.35,.85,1.03],bash:[0,1.4,1.02,1.1]},xM=2.85,_M={low:[xM,Math.PI,.57],hook:[2.83,1.03,1.07],tail:[2.82,1.18,1.02],slap:[2.68,1.04,1.02]};function uu(i,t,e,n=0,s=0){let r=gM[i];if(r){let[l,h,u,d]=r;return e<s||n>d+.16?!1:Math.hypot(t-l,Math.max(0,e-h))<=u+1e-9}let[o,a,c]=_M[i];return n<=c+.19&&lo(Math.abs(Math.atan2(t,e)),Math.hypot(t,e),a,o,0)}var lu=[[0,.235],[.065,.3],[.13,.35],[.203,.4],[.333,.45],[.5,.5],[.63,.55],[.765,.6],[.875,.65],[.933,.7],[1,.764]];function vM(i){for(let t=1;t<lu.length;t++){let[e,n]=lu[t],[s,r]=lu[t-1];if(i<=e)return ct.lerp(r,n,(i-s)/(e-s))}return .764}function _m(i){return i<.24?.235*i/.24:i>.72?.764+.236*(i-.72)/.28:vM((i-.24)/.48)}var yM=.27,li=.59;function gm(i,t){let[e,,n]=i.hits;return e.reach*ct.clamp(t<li?(t-e.at)/(li-e.at):(n.at-t)/(n.at-li),0,1)}function IA(i,t,e){let n=ct.clamp(e,0,1),s=ho(i,.24*t,.91-.37*n,1.55+(i.reach-1.55)*n);if(e>=0)return s;let r=i.ports?.[t<0?0:1]??ho(i,1.65*t,3.4,.4),o=Math.min(1,-e/hu);return s.lerp(r,o),s.y-=.38*Math.sin(o*Math.PI),s}var hu=.22;function xm(i){return i/yM*(1+hu)-hu}function PA(i,t,e){return t==="hammer"?{position:ho(i,-.92,0,1.72),radius:1.45}:e.fx==="meteor"?{position:ho(i,-.8,0,1.29),radius:e.reach}:{position:i.position.clone(),radius:e.reach}}var MM={jab:["jab"],cross:["cross"],lowTail:["low"],spinCombo:["shoulder","hook","tail"],ironCounter:["bash","slap"],roll:["tumble"],shoulder:["shoulder"]};function LA(i,t,e,n){let{x:s,z:r}=ci(i,t.position),o=(r-1.55)/(i.reach-1.55);return(t.water?.height??0)<=1.2&&o>=0&&o<=1&&o>=xm(e)-1e-8&&o<=xm(n)+1e-8&&Math.abs(Math.abs(s)-.24)<=i.width+.24}function DA(i,t,e,n,s,r,o){let a=t.hits[e],c=s.water?.height??0,{x:l,z:h}=ci(n,s.position),u=Math.hypot(l,h),d=MM[i]?.[e];if(d){if(d==="low"){let f=.48+.24*Math.atan2(l,h)/Math.PI;if(f<r-1e-8||f>o+1e-8)return!1}return uu(d,l,h,c)}if(a.fx==="hydro")return h>=1.45&&h<=a.reach&&Math.abs(l)<=a.width+.24&&c<=1.6;if(c>.72)return!1;if(a.fx==="surfOut"||a.fx==="surfIn"){if(e===0&&r>li||e===1&&o<li)return!1;let f=gm(t,e?Math.max(r,li):Math.min(r,li)),m=gm(t,e?Math.max(o,li):Math.min(o,li));return u>=Math.min(f,m)-1e-8&&u<=Math.max(f,m)+1e-8}return u<=n.radius+1e-8&&(i==="hammer"||a.arc>=179||Math.abs(Math.atan2(l,h))<=a.arc*Math.PI/180)}var vo=2.48,fu=1.15,_o=.93,SM=1.05,wM=.32,zc=ct.degToRad(35),TM=1.75,vm=ct.degToRad(200),Mm=i=>Math.atan2(Math.sin(i),Math.cos(i));function ym(i,t,e){let n=t+3,s=n+1.16,r=[];for(let o=0;o<3;o++){let a=t+Ei*(1+2*o);i==="salvo"&&r.push({at:a-wM,event:"sight",i:o}),r.push({at:a,event:"burst",i:o})}return Tn(i,r.filter(o=>o.event==="burst").map(o=>o.at)),{id:i,effect:i,artillery:!0,harm:e,release:t,impact:t+Ei,stop:n,recover:s,next:s,poses:[[0,1]],markers:r}}var nr=3,Vc=nr+fu,ke={salvo:ym("salvo",3,12),radial:ym("radial",3,7),laser:{id:"laser",effect:"laser",artillery:!0,harm:32,release:nr,impact:nr,stop:Vc,recover:Vc+1.47,next:Vc+1.47,poses:[[0,1]],breaker:{start:0,release:nr,hit:nr},markers:[{at:nr,event:"ignite"},{at:Vc,event:"extinguish"}]}};function bm(i,t){return t<i.release?i===ke.salvo?"sit":i===ke.radial?"retract":"zero":t<i.stop?i.id:"recover"}function AM({boss:i,fire:t,clock:{time:e}}){let n=t.step;n&&(n.u=ct.clamp((e-n.start)/n.duration,0,1),n.weight=ct.smoothstep(n.u,.055,.945),i.yaw=n.from+n.arc*n.weight,n.u===1&&(t.step=null))}function EM({boss:i,fire:t,clock:{time:e,move:n}},s){let r=t.target.x-i.position.x,o=t.target.z-i.position.z,a=Math.hypot(r,o);if(a<.001)return;let c=Mm(Math.atan2(r,o)-i.yaw),l=ct.clamp(c,-zc,zc),h=t.traverse??0,u=t.traverse=ct.clamp(l,h-vm*s,h+vm*s),d=i.yaw+u;if(t.target.x=i.position.x+a*Math.sin(d),t.target.z=i.position.z+a*Math.cos(d),e<TM||e>=n.stop||t.step||Math.abs(u)<zc)return;let f=Math.abs(c)-zc,m=.35-.11*ct.smoothstep(f,0,.45);if(e+m>n.stop+.13)return;let x=Math.sign(u)*Math.min(.335,.23+f);t.step={from:i.yaw,arc:x,start:e,duration:m,u:0,weight:0}}function Sm(i,t){let{boss:e,clock:n}=i,s=n.move,r=i.fire??(i.fire={n:new R,target:new R,last:vo,locked:!1});if(s===ke.salvo&&AM(i),n.time>s.stop)return;if(s===ke.radial){r.target.copy(t.position).setY(0);return}let o=Math.max(0,n.time-(r.aimTime??0));if(r.aimTime=n.time,r.locked){s===ke.salvo&&(r.traverse=Mm(Math.atan2(r.n.x,r.n.z)-e.yaw));return}if(r.target.copy(t.position).setY(s===ke.salvo?.62+(t.height??0):0),r.resume){let a=ct.smoothstep(n.time-r.resumeAt,0,.14);r.target.lerp(r.resume,1-a),a===1&&(r.resume=null)}if(s===ke.salvo&&EM(i,o),r.n.subVectors(r.target,e.position).setY(0).normalize(),r.n.lengthSq()||r.n.set(Math.sin(e.yaw),0,Math.cos(e.yaw)),s===ke.laser){e.yaw=Math.atan2(r.n.x,r.n.z);let a=e.position.dot(r.n);r.length=Math.max(vo+.15,-a+Math.sqrt(Math.max(0,a*a+(19+.6)**2-e.position.lengthSq())))}}function BA({clock:{time:i,move:t},fire:e,boss:n}){if(t!==ke.radial||i<t.release||i>=t.stop||!e)return null;let s=t.markers.find(d=>d.at>=i-.32);if(!s)return null;let r=i-s.at,o=e.impact?.i===s.i?e.impact.position:e.target,a=o.x-n.position.x,c=o.z-n.position.z,l=Math.hypot(a,c),h=Math.max(14,l/.36),u=l+h*r;return u<=0?null:{radius:u,dt:r,i:s.i}}function du(i,t){let{n:e}=i.fire,n=t.position.x-i.boss.position.x,s=t.position.z-i.boss.position.z;return{along:n*e.x+s*e.z,side:Math.abs(n*e.z-s*e.x)}}function wm(i,t){if(i.clock.move===ke.radial)return!0;let{along:e,side:n}=du(i,t);return e>0&&n<=SM}function CM(i){let{move:t,time:e}=i.clock;return ct.lerp(vo,i.fire.length,ct.clamp((e-t.release)/fu,0,1))}function RM(i,t){let{clock:{move:e,time:n,cursor:s},fire:r}=i;if(!r||n<0||n>e.stop)return 1/0;if(e!==ke.laser){let l=e.markers[s];return l?.event!=="burst"||i.counter===l.i||!wm(i,t)||pn(i.boss.position,t.position)?1/0:Math.max(0,l.at-n)}if(i.contacts.length||i.counter===0)return 1/0;let{along:o,side:a}=du(i,t);if(a>_o||o<r.last-_o||o>r.length+_o)return 1/0;let c=o-Math.sqrt(_o**2-a**2);return Math.max(0,e.release+fu*ct.clamp((c-vo)/(r.length-vo),0,1)-n)}function zA(i,t){let{clock:{move:e,time:n,cursor:s}}=i;e===ke.laser?(i.fire.counterAt=n+RM(i,t),i.counter=0):i.counter=e.markers[s].i}function Hc(i,t,e,n,s){let{boss:r,clock:{move:o}}=i;i.counter===e?(i.outcome="parry",r.receive(o===ke.laser?s:s/4,0,r.yaw+Math.PI)):n?i.dodgedBreaker||t.roll&&t.roll<.8?i.outcome="evade":!o.breaker&&i.frontal(t)&&t.blockImpact(.24)?i.outcome="block":(i.outcome="hit",t.yaw=Math.atan2(r.position.x-t.position.x,r.position.z-t.position.z),t.startHit(!1,o.harm)):i.outcome="miss",(o!==ke.radial||i.outcome==="parry"&&i.answer)&&Je(i,t,i.outcome,o===ke.laser?.34:o===ke.radial?.23:.67),i.contacts[e]=i.outcome}function IM(i,t,e){let{clock:{time:n,move:s}}=i;if(Sm(i,t),s!==ke.laser||n<s.release||n>s.stop||i.contacts.length)return;let r=i.fire,o=CM(i),{along:a,side:c}=du(i,t);i.counter===0?n+1e-9>=r.counterAt&&Hc(i,t,0,!0,e):Math.hypot(c,a-ct.clamp(a,r.last,o))<=_o&&Hc(i,t,0,!0,e),r.last=o}function VA(i,t,e,n,s){e==="sight"||e==="ignite"?(Sm(i,t),i.fire.locked=!0):e==="burst"?(i.clock.move===ke.radial&&(i.fire.impact={i:n,position:t.position.clone()}),pn(i.boss.position,t.position)?i.contacts[n]=i.outcome="cover":Hc(i,t,n,wm(i,t),s),i.fire.locked&&(i.fire.resume=i.fire.target.clone(),i.fire.resumeAt=i.clock.time),i.fire.locked=!1):e==="extinguish"&&(IM(i,t,s),i.contacts.length||Hc(i,t,0,!1,s))}var ZA=.2,Gc=ct.smoothstep,Tm=2.02,mu=2.54,Mo={id:"growth",effect:"growth",poses:[[0,1]],release:2.7,impact:3.14,recover:5.22,next:5.22,markers:[{at:.09,event:"shove"},{at:2.7,event:"steam"},{at:3.14,event:"roar"}]},ir=5*Ei,PM=2*Ei,pu=2.5*Ei,LM=4.5*Ei,yo=Array.from({length:3},(i,t)=>({i:t,start:t*ir,lock:t*ir+PM,go:t*ir+pu,end:t*ir+LM})),Ci=3*ir;for(let i of yo.slice(1))Tn("stampede",[yo[i.i-1].end,i.go]);var gu={id:"stampede",effect:"stampede",poses:[[0,1]],release:pu,impact:pu,recover:Ci+3,next:Ci+3,kneel:Ci,markers:yo.flatMap(i=>[{at:i.lock,event:"lane",i:i.i},{at:i.go,event:"dash",i:i.i},{at:i.end,event:"stop",i:i.i}]).concat({at:Ci,event:"knee"})};function xu(i){return yo[Math.min(2,Math.max(0,Math.floor(i/ir)))]}function Am(i,t){if(i===Mo)return t<.52?"scatter":t<2.7?"capsule":t<3.14?"steam":"roar";if(t>=Ci)return"kneel";let e=xu(t);return t<e.start+.43?"align":t<e.go?"scrape":t<e.end?"chargeRun":"brake"}function KA(i,t){let{mind:e,boss:n,clock:s}=i;e.giant=!0,e.enraged=!0,e.pendingFlood=!1,e.recent.length=0,e.plan=null,e.speed=0,e.pivoting=!1,n.stun=n.shock=0,i.clearVolley(),i.field.charging=null,s.selected=Mo,s.time=s.cursor=0,i.origin.copy(n.position),n.yaw=Math.atan2(t.position.x-n.position.x,t.position.z-n.position.z)}function $A(i,t,e,n,s){var a;let{boss:r,clock:o}=i;if(e==="roar"&&(r.hp=r.maxHp=Qp),e==="shove"&&(t.yaw=r.yaw+Math.PI,t.startHit(!1,0,!0)),e==="lane"){let c=new R(Math.sin(r.yaw),0,Math.cos(r.yaw)),l=r.position,h=ki(l,c),u=(t.position.x-l.x)*c.x+(t.position.z-l.z)*c.z,d=Kp((u-mu)/h);i.lane={...yo[n],n:c,origin:l.clone(),length:h,path:d,hit:!1,parried:!1}}e==="stop"&&(DM(i,t,s),(a=i.contacts)[n]??(a[n]="miss"),i.lane=null)}function JA(i,t){let e=i.lane;if(!e||e.hit||e.parried||i.clock.time>e.end)return 1/0;let n=t.position.x-e.origin.x,s=t.position.z-e.origin.z,r=n*e.n.z-s*e.n.x,o=n*e.n.x+s*e.n.z;if(Math.abs(r)>Tm||o<0||pn(e.origin,t.position))return 1/0;let a=Math.max(0,o-Math.sqrt(mu**2-r**2));return a<=e.length?e.go+(e.end-e.go)*Jp(e.path,a/Math.max(.001,e.length)):1/0}function DM(i,t,e){let{boss:n,clock:{time:s,move:r}}=i;if(r===Mo){let x=i.origin.length();n.position.copy(i.origin).multiplyScalar(1-Gc(s,.18,2.55)*Math.max(0,1-5.3/Math.max(x,.001)));return}if(r!==gu||s>=Ci)return;let o=xu(s),a=n.position;if(s<o.lock){if(i.turnIndex!==o.i){i.turnIndex=o.i,i.turnStart=n.yaw,i.turnOrigin=a.clone();let b=t.position.clone().sub(a).normalize(),v=Math.max(0,5.6-ki(a,b));b.negate(),i.turnBack=a.clone().addScaledVector(b,Math.min(v,ki(a,b)))}a.lerpVectors(i.turnOrigin,i.turnBack,Gc(s-o.start,0,.66));let x=Math.atan2(t.position.x-a.x,t.position.z-a.z)-i.turnStart,g=Math.atan2(Math.sin(x),Math.cos(x));s-o.start<.05&&(i.turnArc=g);let p=g+2*Math.PI*Math.round(((i.turnArc??g)-g)/(2*Math.PI));i.turnArc=p,n.yaw=i.turnStart+p*Gc(s-o.start,0,.58)}let c=i.lane;if(!c||s<c.go)return;let l=a.dot(c.n);if(a.copy(c.origin).addScaledVector(c.n,c.length*$p(c.path,Math.min(1,(s-c.go)/(c.end-c.go)))),c.hit)return;let h=t.position.x-a.x,u=t.position.z-a.z,d=h*c.n.z-u*c.n.x,f=h*c.n.x+u*c.n.z,m=Math.abs(d)<=Tm&&!pn(a,t.position)&&Math.hypot(d,Math.max(0,f))<=mu&&f>=l-a.dot(c.n)-.01;if(c.parried&&s>=c.at-1e-8)i.outcome="parry",n.receive(e,0,n.yaw+Math.PI);else{if(!m||c.parried)return;t.roll&&t.roll<.8?i.outcome="evade":(t.yaw=n.yaw+Math.PI,t.startHit(!1,21,!0),i.outcome="hit")}Je(i,t,i.outcome,.71),c.hit=!0,i.contacts[c.i]=i.outcome}function jA(i){let t=i.clock.time;return i.growing?{clip:"idle",u:t*.72%1,group:"emerge",blend:.19,rest:Gc(t,.26,1.34)}:t>=Ci?{clip:"stun",u:.32+.35*(.5-.5*Math.cos((t-Ci)*4.2)),blend:.24}:{clip:"walk",u:(t-xu(t).start)*1.16%1,group:"stampede",blend:.14}}var s2={bpm:eu,leadIn:2,order:["twin","twin","drawback"],range:{min:9,id:"barrage"},close:{max:3.2,id:"shell",alternate:"iron",basic:"boxing"},middle:"hydro",tide:"surf",moves:{deluge:{tell:"\uB450 \uD314\uB85C \uBB3C\uC744 \uB04C\uC5B4\uC62C\uB824 \uC591 \uD3EC\uC2E0\uACFC \uC785\uC5D0 \uC555\uCD95",effect:"deluge",poses:[[0,1],[1.5,4],[2.4,2],[4,3],[8,4]],signal:9,release:10,impact:10,stop:16,recover:21,next:22},twin:{tell:"\uC591 \uD3EC\uC2E0\uC744 \uD568\uAED8 \uB0B4\uB824 \uC870\uC900",effect:"water",poses:[[0,1],[.65,2],[1.4,3],[2.2,4]],signal:2.6,release:3,impact:4,recover:6,next:8},drawback:{tell:"\uAE4A\uC774 \uC219\uC778 \uB4A4 \uD3EC\uC2E0\uC744 \uB2E4\uC2DC \uB4E4\uC5B4 \uC62C\uB9BC",effect:"water",poses:[[0,2],[.35,3],[.75,4],[1.4,3],[1.7,2],[2,1],[2.85,2],[3.1,3],[3.3,4]],draw:2.25,signal:3.1,release:3.5,impact:4.5,recover:6.5,next:8},hydro:{tell:"\uB450 \uC190\uC744 \uC9DA\uACE0 \uC591 \uD3EC\uC2E0\uC744 \uBC14\uAE65\uC73C\uB85C \uBC8C\uB9BC",effect:"hydro",poses:[[0,1],[.28,2],[.56,3],[.84,4],[1.18,5],[1.48,6]],signal:9.56,release:10,impact:10,recover:15.2,next:15.6,hydro:{open:1.6,close:4,stop:11.6}},surf:{tell:"\uC591\uC190\uC744 \uBA38\uB9AC \uC704\uB85C \uB4E4\uACE0 \uD3EC\uAD6C\uB97C \uB545\uC73C\uB85C \uAE30\uC6B8\uC784",effect:"surf",poses:[[0,1],[.28,2],[.6,3],[.94,4],[1.3,5],[1.68,6]],signal:2,release:2.5,impact:14.5,recover:18,next:18.5,surf:{peak:5.5,reverse:6.5,gather:8.5,inside:1,outside:9,blast:4.8}},boxing:{tell:"\uC591 \uC8FC\uBA39\uC744 \uBCFC \uC606\uC5D0 \uBD99\uC774\uACE0 \uC67C\uC190\uC73C\uB85C \uB450 \uBC88 \uCC0C\uB984",effect:"boxing",poses:[[0,1],[.22,2],[.48,3],[.74,4]],signal:1.06,release:1.3,impact:1.5,recover:10,next:10.5,boxing:{jab:2.5,split:2.9,pivot:4,roll:[5,6.5],spin:[3.5,4.5,5.25],low:{start:9.44,end:10.56,recover:12.4,next:13}}},iron:{tell:"\uBC1C\uC744 \uBC8C\uB9AC\uACE0 \uB3CC\uC544\uC11C\uBA70 \uB4F1\uAECD\uC9C8\uC744 \uC138\uC6C0",effect:"iron",poses:[[0,1],[.3,2],[.54,3],[.86,4],[1,5]],signal:4,release:8,impact:8.5,recover:13,next:14,iron:{open:1,slap:10.5,wind:1.6,spin:1.36,unwind:1.1,radius:3.7}},shell:{tell:"\uC624\uB978\uD314\uC744 \uB4A4\uB85C \uD06C\uAC8C \uBE7C\uACE0 \uBC18\uB300\uCABD\uC73C\uB85C \uCCB4\uC911 \uC774\uB3D9",effect:"shell",poses:[[0,1],[.24,2],[.52,3],[.86,4],[1.2,5]],signal:1.2,release:1.56,impact:2,recover:19.3,next:20.5,shell:{settle:3.44,spin:4,turn:1.5,contact:.5,kick:7,launch:13,apex:16,lock:16,crash:17}},barrage:{tell:"\uC591 \uD3EC\uC2E0\uC744 \uC704\uB85C \uC138\uC6B4 \uB4A4 \uAC78\uC5B4\uC624\uBA70 \uAD50\uB300\uB85C \uBC1C\uC0AC",effect:"barrage",poses:[[0,1],[.45,2],[3.66,5],[3.86,6],[4.06,7]],signal:3.7,release:4.2,impact:6,recover:12,next:13,volley:{first:1.6,count:4,intervalSeconds:.3,fall:7,fallBeats:.75,slamDelay:.5,stride:.72,recoil:.11}}}},kM=3;function UM(i){let t=i.hydro?.close??i.surf?.gather??i.shell?.kick??(i.iron?i.signal:null);if(t==null)return null;let e=i.shell?.launch??(i.surf?i.impact:i.release),n=i.iron?2:kM;if(e-t<n-1e-9)throw Error(i.id+"\uC758 \uAC00\uB4DC \uBD88\uB2A5 \uACF5\uACA9\uC740 "+n+"\uCD08 \uC774\uC0C1 \uCDA9\uC804\uD574\uC57C \uD569\uB2C8\uB2E4.");return{start:t,release:e,hit:i.shell?.crash??i.impact}}function Wc(i,t){let e=i.breaker;if(!e||t<=e.start)return t;if(i.shell){let{kick:s,launch:r,lock:o,crash:a}=i.shell;return t<r?s+.5*(t-s)/(r-s):t<o?4+1.44*(t-r)/(o-r):t<a?5.44+.31*(t-o)/(a-o):5.75+t-a}let n=i.iron?.5:.75;return e.start+n*Math.min(1,(t-e.start)/(e.release-e.start))+Math.max(0,t-e.release)}function r2({bpm:i,leadIn:t,order:e,moves:n,range:s,close:r,middle:o,tide:a}){if(!(i>0&&Number.isFinite(i)&&t>=0&&Number.isFinite(t)&&e.length))throw Error("\uBC15\uC790\uC640 \uC2DC\uC791 \uC2DC\uAC04\uC744 \uD655\uC778\uD558\uC138\uC694.");let c=60/i,l=new Set,h=new Set,u=new Map;for(let[f,m]of Object.entries(n)){let{tell:x,poses:g,signal:p,release:b,impact:v,recover:_,next:w}=m,A=m.effect+"/"+g.filter(([k],U)=>k<p&&(!U||g[U-1][1]!==g[U][1])).map(([,k])=>k).join(",");if(!x||!m.effect||l.has(x)||h.has(A))throw Error(f+"\uC758 \uC900\uBE44 \uC790\uC138\uAC00 \uC5C6\uAC70\uB098 \uB2E4\uB978 \uACF5\uACA9\uACFC \uACB9\uCE69\uB2C8\uB2E4.");if(l.add(x),h.add(A),!(g[0]?.[0]===0&&g.every(([k,U],O)=>k<b&&Number.isInteger(U)&&U>0&&(!O||k>g[O-1][0]))&&p>0&&b>p&&v>=b&&_>v&&w>=_&&Number.isFinite(w)&&Number.isInteger(v*2)))throw Error(f+"\uC758 \uC790\uC138\xB7\uC2E0\uD638\xB7\uBC1C\uC0AC\xB7\uD310\uC815\xB7\uD68C\uBCF5 \uC21C\uC11C\uB97C \uD655\uC778\uD558\uC138\uC694.");let C=[{at:b*c,event:"release"},{at:v*c,event:"impact"}],P,S,y,E,D;if(m.surf){let{peak:k,reverse:U,gather:O,inside:W,outside:B,blast:tt}=m.surf;if(!(b<k&&k<U&&U<O&&O<v&&W>0&&W<tt&&tt<B&&Number.isFinite(B)))throw Error(f+"\uC758 \uD30C\uB3C4\xB7\uC5ED\uB958\xB7\uD3ED\uBC1C \uC2DC\uAC01\uACFC \uBC18\uACBD\uC744 \uD655\uC778\uD558\uC138\uC694.");D={peak:k*c,reverse:U*c,gather:O*c,inside:W,outside:B,blast:tt},Tn(f,[D.peak,D.reverse]),Tn(f,[D.gather,v*c]);for(let[et,st,bt]of[[0,b*c,D.peak],[1,D.reverse,D.gather]]){for(let _t=0;st+_t/60<bt-1e-9;_t++)C.push({at:st+_t/60,event:"wave",i:et});C.push({at:bt,event:"wave",i:et})}C[1].i=2}if(m.iron){let{open:k,slap:U,wind:O,spin:W,unwind:B,radius:tt}=m.iron;if(!(k>0&&k<p&&p<b&&b<v&&v<U&&U<_&&B>0&&O>.44&&W>0&&tt>0))throw Error(f+"\uC758 \uCCA0\uBCBD\xB7\uB4E4\uC774\uBC1B\uAE30\xB7\uD6C4\uC18D\uD0C0 \uC21C\uC11C\uB97C \uD655\uC778\uD558\uC138\uC694.");let et=(p+O)*c;E={open:k*c,slap:U*c,unwind:B*c,cyclone:et,settle:et+W*c,radius:tt},C[1].i=0,C.push({at:E.slap,event:"slap",i:1})}if(m.hydro){let{open:k,close:U,stop:O}=m.hydro;if(!(k>0&&k<U&&U<p&&b===v&&v<O&&O<_))throw Error(f+"\uC758 \uBD09\uC1C4\xB7\uCDA9\uC804\xB7\uBD84\uC0AC \uC2DC\uAC01\uC744 \uD655\uC778\uD558\uC138\uC694.");y={open:k*c,close:U*c,stop:O*c};for(let W=0;y.open+W/60<y.close-1e-9;W++)C.push({at:y.open+W/60,event:"curtain"});for(let W=1;v*c+W/60<y.stop-1e-9;W++)C.push({at:v*c+W/60,event:"pump"});C.push({at:y.close,event:"charge"},{at:y.stop,event:"vent"})}if(m.shell){let{settle:k,spin:U,turn:O,contact:W,kick:B,launch:tt,apex:et,lock:st,crash:bt}=m.shell;if(!(v<k&&k<U&&W>0&&W<O&&U+2*O===B&&B<tt&&tt<et&&et===st&&st<bt&&bt<_))throw Error(f+"\uC758 \uB450 \uBC14\uD034\uC640 \uC774\uB959\xB7\uCC29\uC9C0 \uC21C\uC11C\uB97C \uD655\uC778\uD558\uC138\uC694.");S=Object.fromEntries(Object.entries(m.shell).map(([_t,Et])=>[_t,Et*c])),C[1].i=0;for(let _t=0;_t<2;_t++)C.push({at:(U+O*_t+W)*c,event:"whirl",i:_t+1});C.push({at:S.launch,event:"launch"},{at:S.lock,event:"lock"},{at:S.crash,event:"crash",i:3})}if(m.volley){let{first:k,count:U,intervalSeconds:O,fall:W,slamDelay:B,stride:tt,recoil:et}=m.volley,st=m.volley.fallBeats*c,bt=W*c+(U-1)*st+B;if(!(Number.isInteger(U)&&U>0&&O>0&&k>0&&k*c+(U-1)*O<b*c&&W>v&&B>0&&bt<_*c))throw Error(f+"\uC758 \uC5F0\uC18D \uBC1C\uC0AC \uC2DC\uAC01\uC744 \uD655\uC778\uD558\uC138\uC694.");let _t=g.find(([,Rt])=>Rt===2)?.[0]*c,Et=g.find(([,Rt])=>Rt===5)?.[0]*c;if(!(_t<k*c&&Et>=k*c+(U-1)*O+et&&tt>0&&Number.isFinite(tt)&&et>0&&et<O))throw Error(f+"\uC758 \uBCF4\uD589\uACFC \uBC18\uB3D9 \uAD6C\uAC04\uC744 \uD655\uC778\uD558\uC138\uC694.");P={start:_t,end:Et,stride:tt,recoil:et},C.push({at:bt,event:"slam"});for(let Rt=0;Rt<U;Rt++)C.push({at:k*c+Rt*O,event:"lob",i:Rt}),C.push({at:W*c+Rt*st,event:"fall",i:Rt})}C.sort((k,U)=>k.at-U.at),(P||S||E)&&Tn(f,C.filter(k=>k.i!=null&&k.event!=="lob"||k.event==="slam"||k.event==="impact").map(k=>k.at));let F={id:f,tell:x,effect:m.effect,markers:C,march:P,shell:S,hydro:y,iron:E,surf:D,slam:C.find(k=>k.event==="slam")?.at,draw:m.draw*c||0,poses:g.map(([k,U])=>[k*c,U]),signal:p*c,release:b*c,impact:v*c,recover:_*c,next:w*c};if(m.effect==="deluge"){let k=m.stop*c;if(F.impact!==5||F.release!==F.impact||k-F.impact!==3||k>=F.recover)throw Error("\uC804\uC5ED\uAE30\uB294 5\uCD08 \uCDA9\uC804\uD558\uACE0 3\uCD08 \uB3D9\uC548 \uBC1C\uC0AC\uD569\uB2C8\uB2E4.");F.deluge={stop:k},C.push({at:k,event:"vent"})}if(F.breaker=UM(F),m.boxing){let{jab:k,split:U,pivot:O,roll:W,spin:B,low:tt}=m.boxing;if(!(v<k&&k<U&&U<B[0]&&B[0]<B[1]&&B[1]<B[2]&&B[2]<_&&U<O&&O+.5<W[0]&&W[0]<W[1]&&W[1]<tt.start&&tt.start<tt.end&&tt.end<tt.recover&&tt.recover<tt.next&&Number.isFinite(tt.next)))throw Error("\uC7BD\uACFC \uD6C4\uC18D \uACF5\uACA9\uC758 \uBC15\uC790\uB97C \uD655\uC778\uD558\uC138\uC694.");let et=(st,bt,_t)=>{let Et=[v,k,...bt].map((it,ot)=>({at:it*c,i:ot,event:ot<2?"jab":_t[ot-2]})),Rt=[...Et],Q={kind:st,split:U*c,pivot:O*c,strikes:Et},G={...F,boxing:Q,markers:Rt};if(st==="roll"){Rt.splice(2,0,{at:O*c,event:"pivot"});let it=tt.start*c,ot=tt.end*c;Q.low={start:it,end:ot},G.recover=tt.recover*c,G.next=tt.next*c;let q=Et.length,vt=2*Math.ceil((ot-it)*30);Et.push({at:(it+ot)/2,event:"low",i:q});for(let Mt=0;Mt<=vt;Mt++)Rt.push({at:it+(ot-it)*Mt/vt,event:"low",i:q})}return Tn(f,Et.map(it=>it.event==="low"?Q.low.start:it.at)),G};u.set(f,{roll:et("roll",W,["cross","tumble"]),spin:et("spin",B,["shoulder","hook","tail"])});continue}u.set(f,E?{...F,counter:F,breaker:null,recover:E.settle+E.unwind,next:E.settle+E.unwind+.36,markers:[{at:E.open,event:"brace"},{at:F.signal,event:"wind"},{at:E.cyclone,event:"cyclone",i:0}]}:F)}let d=e.map(f=>{if(!u.has(f))throw Error("\uB4F1\uB85D\uB418\uC9C0 \uC54A\uC740 \uACF5\uACA9 "+f);return u.get(f)});if(s&&(!u.has(s.id)||!(s.min>0)))throw Error("\uC6D0\uAC70\uB9AC \uBD84\uAE30\uB97C \uD655\uC778\uD558\uC138\uC694.");if(r&&(!u.get(r.id)?.shell||!(r.max>0&&r.max<(s?.min??1/0))))throw Error("\uADFC\uC811 \uBD84\uAE30\uB97C \uD655\uC778\uD558\uC138\uC694.");if(o&&(!u.get(o)?.hydro||!s||!r))throw Error("\uC911\uAC70\uB9AC \uBD84\uAE30\uB97C \uD655\uC778\uD558\uC138\uC694.");if(a&&(!o||!u.get(a)?.surf))throw Error("\uD30C\uB3C4\uD0C0\uAE30 \uBD84\uAE30\uB97C \uD655\uC778\uD558\uC138\uC694.");if(r?.alternate&&!u.get(r.alternate)?.counter)throw Error("\uCCA0\uBCBD \uBC18\uACA9 \uBD84\uAE30\uB97C \uD655\uC778\uD558\uC138\uC694.");if(r?.basic&&!u.get(r.basic)?.roll?.boxing)throw Error("\uAD8C\uD22C \uBD84\uAE30\uB97C \uD655\uC778\uD558\uC138\uC694.");return{beat:c,leadIn:t*c,catalog:u,sequence:d,middle:u.get(o),tide:u.get(a),range:s&&{min:s.min,move:u.get(s.id)},close:r&&{max:r.max,move:u.get(r.id),alternate:u.get(r.alternate),basic:u.get(r.basic)}}}function o2({start:i,end:t,stride:e},n){let s=4*Math.max(0,Math.min(1,(n-i)/(t-i))),r=s<1?.5*s**2:s>3?3-.5*(4-s)**2:s-.5;return{phase:s,distance:r*e}}var Em=class{constructor(t,e=Math.random){this.score=t,this.random=e,this.reset()}reset(){this.index=0,this.ironNext=!1,this.boxNext=!0,this.surfNext=!1,this.selected=null,this.cursor=0,this.time=-this.score.leadIn,this.mind&&(this.mind.plan=null,this.mind.speed=0)}get move(){return this.selected??this.score.sequence[this.index]}get phase(){let t=this.time,e=this.move;if(t<0)return"idle";if(e.fortress)return nm(this);if(e.artillery)return bm(e,t);if(e===Mo||e===gu)return Am(e,t);if(e.deluge)return t<e.impact?"deluge":t<e.deluge.stop?"torrent":"recover";if(e.boxing){let{kind:n,split:s,strikes:r}=e.boxing;if(t<e.release)return"gloves";if(t+1e-9<s)return"jab";if(n==="roll"){if(t<r[2].at-.2)return"windup";if(t<r[2].at+.2)return"cross";if(t<r[3].at+.26)return"tumble";if(t<e.boxing.low.start)return"rise";if(t<e.boxing.low.end)return"low"}else{if(t<r[2].at+.2)return"shoulder";if(t<r[3].at+.08)return"hook";if(t<r[4].at+.31)return"tail";if(t<e.recover)return"kneel"}return t<e.recover?"recover":"rest"}if(e.surf)return t<e.release?"raise":t<e.surf.peak?"outward":t<e.surf.reverse?"crest":t<e.surf.gather?"return":t<e.impact?"vortex":t<e.impact+.55?"blast":t<e.recover?"recover":"rest";if(e.iron)return e.counter?t<e.iron.open?"turn":t<e.signal?"brace":t<e.iron.cyclone?"wind":t<e.iron.settle?"cyclone":"unwind":t<e.release?"coil":t<e.impact?"bash":t<e.iron.slap?"slap":t<e.recover?"recover":"rest";if(e.hydro)return t<e.hydro.open?"tell":t<e.hydro.close?"curtain":t+1e-9<e.signal?"charge":t<e.impact?"signal":t<e.hydro.stop?"pump":t<e.recover?"recover":"rest";if(t<e.signal)return"tell";if(t<e.release)return"signal";if(e.shell){if(t<e.impact)return"sweep";if(t<e.shell.spin)return"tuck";if(t<e.shell.kick)return"spin";if(t<e.shell.launch)return"kick";if(t<e.shell.apex)return"rise";if(t<e.shell.crash)return"dive"}return t<e.impact?e.effect==="barrage"?"rush":"flight":e.markers[this.cursor]?.event==="fall"?"rain":t<e.slam?"slam":t<e.recover?"recover":"rest"}get pose(){let t=this.time;return t<0||t>=this.move.release?0:this.move.poses.findLast(([e])=>e<=t)[1]}get boundary(){let t=this.time,e=this.move;return(t<0?0:e.markers[this.cursor]?.at??(this.mind?Math.min(e.recover,e.next):e.next))-t}advance(t,e,n,s=0){for(;t>1e-10;){let r=this.boundary;if(t<r-1e-10){this.time+=t;return}t-=r;let o=this.move,a=o.markers[this.cursor];if(this.mind&&(this.time<0||!a)){let{mind:c}=this,l=this.time<0&&c.ready(n,s);l?(this.selected=l,this.time=0,this.cursor=0,e("tell",l)):(this.time=this.time<0?-.08:-c.rest(n,Math.abs(s)>2),this.selected=null,this.cursor=0)}else if(this.time<0||!a){let c=this.time>=0&&!this.selected;c&&(this.index=(this.index+1)%this.score.sequence.length);let{range:l,close:h,middle:u,tide:d}=this.score,f=h&&n<=h.max&&(c||this.time<0&&(this.openWithShell||this.openWithIron||this.openWithBox)),m=u&&n>h.max&&n<l.min&&(c&&this.index===0||this.time<0&&(this.openWithHydro||this.openWithSurf)),x=m&&d&&(c?this.surfNext:this.openWithSurf);m&&(this.surfNext=!x);let g=f&&h.basic&&(c?this.boxNext:!!this.openWithBox),p=f&&!g&&h.alternate&&(c?this.ironNext:this.openWithIron);if(f&&(this.boxNext=!g),f&&!g&&(this.ironNext=!p),this.time<0&&this.openWithDeluge)this.selected=this.score.catalog.get("deluge");else if(g){let b=c||this.openWithBox==="mix"?this.random()<.5?"roll":"spin":this.openWithBox;this.selected=h.basic[b]}else this.selected=l&&n>=l.min?l.move:f?p?h.alternate:h.move:m?x?d:u:null;this.cursor=0,this.time=0,e("tell",this.move)}else for(this.time=a.at;o.markers[this.cursor]?.at===this.time;){let c=o.markers[this.cursor++];e(c.event,o,c.i)}}}};var _u={cols:16,rows:15,angles:[-30,0,30,60],pivots:[220,220,201,174],at:[0,80,150,210,270,350,430,500,740,2e3,2130,2340,2480,2570,2650,2750,2820,2930,3050,3170,3300,3470,3580,3650,3710,3750,3820,3970,4270,4650],tips:[[[-79.5,152.7,27.5],[79.5,152.7,27.5],[-58,129,2.7],[58,129,2.7],[-75,82.1,68],[0,87.3,-61.8]],[[-87.1,144.2,20.4],[68.4,144.2,53.4],[-60.4,123.3,-1.7],[53,123.3,22.4],[-89,82,50.8],[10.6,88.4,-56.7]],[[-94.6,139.3,-12],[34,139.3,81.5],[-60.4,120.3,-22.5],[33.4,120.3,45.7],[-104.8,82,9.6],[28.1,90.4,-45.6]],[[-73.1,138.5,-68.8],[-29.2,138.5,84.1],[-39.4,120,-56],[-7.4,120,55.5],[-92.8,82,-58.4],[45.1,91.3,-19.9]],[[-17.8,135.6,-101.9],[-82.4,135.6,43.3],[.2,117.7,-70.4],[-47,117.7,35.6],[-38,82,-106],[42.2,90.2,11.8]],[[34.2,131,-100.3],[-99.1,131,-13.7],[32.6,114.6,-63.3],[-64.7,114.6,-.2],[22.1,82,-110.7],[23.7,90.9,29.6]],[[67.1,127.1,-78.3],[-89,127.1,-48],[51.8,111.2,-44.4],[-62,111.2,-22.2],[59.3,82,-94.9],[8.9,88.9,38.9]],[[59,134.7,-82.8],[-92.2,134.7,-33.6],[47.6,116.7,-48.3],[-62.8,116.7,-12.5],[48.2,82,-101.5],[14.6,89.3,37.8]],[[61,131,-82.8],[-91.9,131,-39],[48.5,114,-48.2],[-63,114,-16.2],[51.4,82,-99.8],[12.8,89.1,37.7]],[[61,125.2,-91],[-93.3,125.2,-52.5],[47.6,109.8,-56],[-65,109.8,-28],[54.6,82,-97.9],[9.2,88.7,29.7]],[[67.6,123.2,-88.4],[-89.4,123.2,-63.5],[51.2,108.9,-54.2],[-63.3,108.9,-36],[62.3,82,-92.8],[5.6,90.4,28.5]],[[75.5,119.7,-85.8],[-83.3,119.7,-77.5],[55.7,106.6,-53.1],[-60.2,106.6,-47],[71,82.7,-85.8],[1.7,90.7,25.1]],[[85.9,118.6,-77],[-72.5,118.6,-90.8],[61.7,106,-47.1],[-53.8,106,-57.2],[81.3,83.7,-75.2],[-2.6,91.5,23]],[[79.5,120.8,-78.3],[-79.5,120.8,-78.3],[58,107.1,-46.8],[-58,107.1,-46.8],[75,82.7,-82],[0,89.9,28.1]],[[69.5,134.3,-65.9],[-86.5,134.3,-35.6],[53.9,115.3,-33.8],[-60,115.3,-11.6],[59.3,82,-94.9],[10.4,85.4,46.8]],[[61.6,145.1,-61.2],[-80,145.1,11],[53.9,121.8,-28.9],[-49.4,121.8,23.8],[32.8,83.5,-101.4],[31.9,81.2,55.5]],[[46,139.8,-79],[-82.7,139.8,14.5],[44.3,118.4,-44.6],[-49.5,118.4,23.5],[16.6,82,-111.8],[37.3,82.4,44.4]],[[19.3,132.3,-96.6],[-87.1,132.3,21.6],[26.2,113.3,-61.5],[-51.4,113.3,24.7],[-5.6,82,-112.9],[40,83.4,29]],[[-22.2,139.8,-92],[-81.2,126.3,55],[-2.7,119.6,-62.8],[-45.8,109.8,44.4],[-34.2,77,-105.2],[42.8,86.2,15.1]],[[-46.4,152.3,-66.7],[-45.3,125,89.9],[-19,128.1,-49.3],[-18.2,108.1,65],[-58.5,97,-89.7],[49.9,84,1.4]],[[-38.7,166.3,-46.1],[2.2,125.2,101.9],[-12.7,136.3,-38.5],[17.2,106.3,69.5],[-71.9,115.9,-67.8],[58.2,76.6,-12.4]],[[-31,167.8,-38.5],[25.1,119.1,102],[-7.3,135.2,-35],[33.6,99.6,67.6],[-73.9,121.1,-57.1],[60.1,68.2,-19.5]],[[-74.3,151,-16.5],[47.6,128.9,83.2],[-43.7,125.9,-25.2],[45.2,109.8,47.6],[-107.3,100.9,-14.5],[38.9,79.9,-43.7]],[[-89.2,129.1,43.7],[69,137.1,57.1],[-64.4,113.3,15.9],[51,119.2,25.6],[-93.4,72.3,61.8],[.7,91.4,-51.6]],[[-64.6,115,87.7],[84.6,135.3,36.7],[-53.1,104.8,50.2],[55.8,119.6,13],[-41.2,57,98.7],[-21.1,96.7,-40.2]],[[-23.1,105.3,112.6],[92.2,137.4,7.9],[-27.6,98.7,72.9],[56.5,122.2,-3.5],[29.7,45,94.9],[-35,99.5,-23.1]],[[24.3,95.5,113.7],[91.8,133.9,-25.1],[4.7,91.8,78.5],[53.9,119.7,-22.8],[74.2,45.5,57.7],[-38.8,99.3,-7]],[[31.8,93.1,109.7],[91.5,128.7,-33.4],[10,89.4,75.8],[53.5,115.4,-28.6],[74.8,44.7,42.9],[-38.5,97.1,-7]],[[-30.5,107,104.2],[88.6,137.4,3.4],[-33,98.4,64.8],[53.9,120.6,-8.8],[23,43.2,86.5],[-36,94.5,-31.4]],[[-75.8,130.2,63.6],[78.5,146.4,29],[-59.4,114.1,30.3],[53.2,125.9,5],[-46.1,56.4,85.4],[-15.9,91.5,-52.6]]],insets:[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,-4,-6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]]};var bo=ct.smoothstep;function FM(i,t=i.clock.time){let[,,e,n]=_u.tips[OM(i,t)];return i.boss.yaw+Math.atan2(e[2]-n[2],n[0]-e[0])}function vu(i,t,e){if(!i?.iron||!i.active)return!1;let{time:n,move:s}=i.clock,r=n+t;if(r<s.iron.open-1e-9||r>=(s.counter?s.signal:s.impact)-1e-9)return!1;let o=e.x-i.boss.position.x,a=e.z-i.boss.position.z,c=FM(i,r);return o*Math.sin(c)+a*Math.cos(c)>=Math.hypot(o,a)*Math.cos(70*Math.PI/180)?!1:(s.counter&&(i.ironCaught=!0),!0)}function OM(i,t=i.clock.time){let e=i.clock.move;if(t<0||t>=e.recover)return-1;let n=Wc(e,t)*1e3;return e.counter&&(t>=e.iron.settle?n=500*Math.max(0,1-(t-e.iron.settle)/e.iron.unwind):t>=e.signal?n=740:t>=e.iron.open&&(n=Math.floor((t-e.iron.open)/.25)%2?740:500)),_u.at.findLastIndex(s=>s<=n+1e-6)}function m2(i,t){let{clock:e,boss:n}=i;e.selected=e.move.counter,e.time=e.move.signal,e.cursor=0,i.ironCaught=!1;let s=t.position.x-n.position.x,r=t.position.z-n.position.z;n.yaw=Math.atan2(s,r),i.origin.copy(n.position),i.aim.copy(t.position);let o=hl(i,ct.clamp(Math.hypot(s,r)-n.clearance,0,1.85));i.end.copy(n.position),i.end.x+=o*Math.sin(n.yaw),i.end.z+=o*Math.cos(n.yaw)}function BM(i){let{clock:t,boss:e,origin:n,end:s}=i,{move:r,time:o}=t;if(r.counter)return;let a=bo(o,r.release,r.impact),c=.95*bo(o,r.signal,r.release)*(1-a),l=(i.contacts[0]==="parry"?.64:.19)*bo(o,r.impact,r.impact+.29),h=hl(i,n.distanceTo(s)*a-c-l);e.position.copy(n),e.position.x+=Math.sin(e.yaw)*h,e.position.z+=Math.cos(e.yaw)*h}function zM(i,t,e){if(i.clock.move.counter)return t.position.distanceToSquared(i.boss.position)<=(i.iron.radius*i.scale)**2;let n=e?i.boss.position:i.end,s=t.position.x-n.x,r=t.position.z-n.z,o=Math.sin(i.boss.yaw),a=Math.cos(i.boss.yaw),c=(s*o+r*a)/i.scale,l=(s*a-r*o)/i.scale;return uu(e?"slap":"bash",l,c,t.height,e?0:-.1)}function g2(i,t,e,n){BM(i),e||i.aim.copy(t.position),i.counter===e?(i.outcome="parry",i.boss.receive(n,0,i.boss.yaw+Math.PI)):zM(i,t,e)?i.dodgedBreaker||t.roll&&t.roll<.8?i.outcome="evade":e===1&&i.frontal(t)&&t.blockImpact(.32,20)?i.outcome="block":(i.outcome="hit",!e&&t.guarding&&(i.ironShield={position:t.position.clone(),yaw:t.yaw}),t.yaw=Math.atan2(i.boss.position.x-t.position.x,i.boss.position.z-t.position.z),i.clock.move.counter?t.startHit(!1,25,!0):t.startHit(!1,e?20:32)):i.outcome="miss",Je(i,t,i.outcome,e?.73:.54),i.contacts.push(i.outcome)}function x2(i){let{time:t,move:e}=i;if(!e.counter||t<e.signal)return 0;let{cyclone:n,settle:s}=e.iron,r=bo(t,n-.14,s);return-.48*bo(t,e.signal,n)*(1-r)+4*Math.PI*r}var So=1e-9,VM={atk1:10,atk2:12,atk3:16,atk4:18,atk5:26,atk_heavy:30};function Cm(i,t){return!!tr(i,t)}var Rm=class{constructor(t,e,n){this.position=new R(t,0,e),this.yaw=n,this.hp=this.maxHp=2e3,this.shock=this.stun=this.quiet=this.clock=0,this.hitAge=1/0,this.lastDamage=this.totalDamage=this.hits=0,this.kick=0}advance(t){let e=Math.max(0,t-this.stun);if(this.stun=Math.max(0,this.stun-t),this.stun<So&&(this.stun=0),this.clock+=e,this.hitAge+=t,this.shock>0){this.quiet+=t;let n=Math.floor((this.quiet+So)/5);this.shock=Math.max(0,this.shock-5*n),this.quiet-=5*n}}receive(t,e,n,s=null){this.water?.growing||(this.hitPoint=s,this.lastDamage=t,this.totalDamage=Math.round((this.totalDamage+t)*10)/10,this.hp=Math.max(0,Math.round((this.hp-t)*10)/10),this.hits++,this.kick=n,this.hitAge=0,!(!e||this.water?.rushing&&this.water.clock.phase!=="kneel"||this.water?.flood&&this.water.clock.time<this.water.flood.stop)&&(this.quiet=0,this.shock+=e,this.shock>=100&&(this.shock=0,this.stun=5)))}},Xc=class{constructor(){this.targets=[],this.energy=this.fraction=this.remaining=this.chargeTime=this.release=0,this.charging=this.locked=!1,this.strike=null,this.time=0}get powered(){return this.remaining>0}rewardParry(){this.powered?this.energy=Math.min(100,this.energy+10):this.gain(10)}gain(t){this.powered||(this.energy=Math.min(100,this.energy+t),this.energy===100&&(this.remaining=10,this.fraction=0,this.locked=!0,this.endCharge()))}endCharge(){this.charging&&(this.release=.18),this.charging=!1,this.chargeTime=0}advance(t,e,n,s=!1){this.time+=t;for(let r of this.targets)r.advance(t);if(e||(this.locked=!1),e&&n&&!this.powered&&!this.locked){this.charging=!0,this.release=0;let r=Math.min(t,(100-this.energy)*.1-this.fraction);this.chargeTime+=r,this.fraction+=r;let o=100-this.energy,a=this.fraction*10+So>=o?o:Math.floor((this.fraction+So)*10);this.fraction=Math.max(0,this.fraction-a*.1),this.gain(a),t-=r}else e&&n&&s?(this.charging=!0,this.release=0,this.chargeTime+=t):this.endCharge();this.release=n?Math.max(0,this.release-t):0,this.powered&&(this.remaining-=t,this.remaining<So&&(this.energy=this.remaining=0))}powerImpact(t,e,n,s=0,r=this.targets){let o=this.powered,a=e.damage*(o?1.5:1),c=r.filter(u=>{if(u.hp<=0||u.water?.growing||u.water?.height>1.2)return!1;if(!n)return Cm(t,u);if(t.crossed.has(u))return!1;let d=t.position.clone().sub(n),f=u.position.clone().sub(n),m=Math.max(0,Math.min(1,f.dot(d)/(d.lengthSq()||1)));return f.addScaledVector(d,-m).lengthSq()>(u.isBoss?1.37+.96*((u.water?.scale??1)-1):.65)**2?!1:(t.crossed.add(u),!0)}).filter(u=>!vu(u.water,s,n??t.position));if(!c.length)return;let l=o?15:10;for(let u of c)u.receive(a,l,t.yaw,n?Lc(t.position,u,.46):tr(t,u));let h=n?Lc(t.position,c[0],.46):tr(t,c[0]);this.strike={time:this.time,action:t.atk,boost:o,volts:l,hits:c,amount:a,point:h},t.impactAge=0,!t.awarded&&(t.awarded=!0,o?(this.energy=Math.min(100,this.energy+e.points),this.remaining+=e.points/10):this.gain(e.points))}impact(t,e=0,n=this.targets){let s=t.atk==="atk_heavy",r=this.powered,o=Math.round(VM[t.atk]*(r?13:10))/10,a=s?r?15:10:r?5:0,c=n.filter(l=>l.hp>0&&!(t.parrying&&l.water)&&Cm(t,l)&&!vu(l.water,e,t.position));for(let l of c)l.receive(o,a,t.yaw,tr(t,l));if(c.length||!t.sweepConnected){let l=c.length?tr(t,c[0]):null;this.strike={time:this.time,action:t.atk,boost:r,volts:a,hits:c,amount:o,point:l}}c.length&&!t.parrying&&this.gain(s?10:5)}travel(t,e,n=1.07){let s=Math.sin(t.yaw),r=Math.cos(t.yaw);for(let o of this.targets){if(o.hp<=0)continue;let a=o.position.x-t.position.x,c=o.position.z-t.position.z,l=a*r-c*s,h=a*s+c*r,u=o.clearance??n;h>0&&Math.abs(l)<u&&(e=Math.min(e,Math.max(0,h-Math.sqrt(u**2-l**2))))}return e}};var qc={idle:10,run:15,cheer:12,charge:18,hit:12,knockdown:18,dash_fwd:12,dash_side:14,roll:27,jump:21,atk1:re.atk1.ms.length,atk2:re.atk2.ms.length,atk3:re.atk3.ms.length,atk4:re.atk4.ms.length,atk5:re.atk5.ms.length,atk_heavy:re.atk_heavy.ms.length},HM=[-30,0,30,60],GM=-15,yu=[0,15,30,45,60],WM=.24;function T2(i,t,e){return i>=0?i:Math.min(1,i/(GM*Math.PI/180))*Math.asin((WM-t)/e)}var Yc=[5,6,7,8,9,10],hi={start:32,ms:[17,17,16,48,68,190,130,100,200,120,140,38,55],cycle:[...Yc,11,12,11,...Yc,...Yc]},XM=hi.cycle.reduce((i,t)=>i+hi.ms[t],0);function qM(i){let t=i*1e3;for(let e of[3,4]){if(t<hi.ms[e])return e;t-=hi.ms[e]}t%=XM;for(let e of hi.cycle){if(t<hi.ms[e])return e;t-=hi.ms[e]}return Yc[0]}var Mu=[-15,15,45],Im=2.5,Pm=1;function YM(i,t,e){let n=(i-t)*4/Math.PI;if(e!=null){let s=n-e;if(Math.abs(s-8*Math.round(s/8))<=.5+Pm/45)return e}return(Math.round(n)%8+8)%8}function A2(i,t){let e=Math.max(0,i)*180/Math.PI;if(yu.includes(t)&&Math.abs(e-t)<=7.5+Pm)return t;let n=Math.round(e/15);return yu[Math.min(yu.length-1,n)]}function ZM(i,t=1){let e=i*180/Math.PI,n=Math.max(0,Math.min(HM.length-1,t));for(;n<Mu.length&&e>Mu[n]+Im;)n++;for(;n>0&&e<Mu[n-1]-Im;)n--;return n}var cs={hit:[4,5,5,6,8,10,8,6,6,6,7,8],knockdown:[4,4,3,3,3,4,5,6,7,5,5,6,9,10,8,6,6,6],dash_fwd:[8,7,6,5,5,4,5,6,7,8,9,10],dash_side:[9,7,6,5,4,4,4,4,5,5,6,7,9,11],jump:[4,4,4,4,4,5,6,6,7,7,6,6,5,6,6,6,3,3,3,3,2],roll:[7,6,5,5,4,4,4,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,4,5,6,6,7]};for(let[i,t]of Object.entries(cs)){let e=0,n=t.reduce((s,r)=>s+r);cs[i]=t.map(s=>(e+=s)/n)}function as(i,t){let e=cs[i].findIndex(n=>t<n);return e<0?qc[i]-1:e}var Ri={jump:[cs.jump[2],cs.jump[15]],roll:[cs.roll[3],cs.roll[21]]},sr={fallStart:.22,contact:.09};function E2(i,t,e,n,s=0,r=1,o){let a=YM(i.yaw,e,o),c=ZM(s,r);if(i.knockdown>0){let f=as("knockdown",i.knockdown);return{action:"knockdown",dir:a,pitch:c,frame:f,angle:0,flipX:0}}if(i.hit>0){let f=as("hit",i.hit);return{action:"hit",dir:a,pitch:c,frame:f,angle:0,flipX:0}}if(i.dashFwd>0){let f=as("dash_fwd",i.dashFwd);return{action:"dash_fwd",dir:a,pitch:c,frame:f,angle:0,flipX:0}}if(i.dashSide>0){let f=as("dash_side",i.dashSide),m=i.sideDir<0?1:0;return{action:"dash_side",dir:m?(8-a)%8:a,pitch:c,frame:f,angle:0,flipX:m}}if(i.atk){let f=qc[i.atk],m=re[i.atk],x=Be[i.atk]?Gp(Be[i.atk],i.atkT):m?Vp(m,i.atkT):Math.min(f-1,Math.floor(i.atkT*f)),g={action:i.atk,dir:a,pitch:c,frame:x,angle:0,flipX:0,branch:i._atkChainFrom||1};if(i.atk==="atk1"||i.atk==="atk2"||i.atk==="atk4"){let p=i.atkT*m.duration-(m.ends[x-1]??0);g.fraction=Math.max(0,Math.min(.999999,p/m.ms[x]))}return c>=2&&i.atk==="atk5"&&x>=hi.start&&(g.returnFrame=x-hi.start),g}if(i.comboStep===4&&i.comboWindow>0){if(i.comboWindow<=sr.contact){let f=1-i.comboWindow/sr.contact,m=as("jump",Ri.jump[1]+f*(1-Ri.jump[1]));return{action:"jump",dir:a,pitch:c,frame:m,angle:0,flipX:0}}return i.height<.32?{action:"jump",dir:a,pitch:c,frame:15,angle:0,flipX:0}:{action:"atk4",dir:a,pitch:c,frame:qc.atk4-1,angle:0,flipX:0}}if(i.roll>0){let f=as("roll",i.roll);return{action:"roll",dir:a,pitch:c,frame:f,angle:0,flipX:0}}if(i.jump>0){let f=as("jump",i.jump);return{action:"jump",dir:a,pitch:c,frame:f,angle:0,flipX:0}}if(i.velocity.lengthSq()>0){let f=i.step/(Math.PI*2),m=i.stance<.72?0:1+Math.floor(f*12)%12;return{action:"run",dir:a,pitch:c,frame:m,angle:0,flipX:0}}if(!i.spark&&i.stance>.25)return{action:"run",dir:a,pitch:c,frame:i.stance>.65?13:14,angle:0,flipX:0};let l=i.combat;if(l?.charging||l?.release>0){let f=l.chargeTime,m=l.charging?f<.2?Math.floor(f/.05):4+Math.floor((f-.2)*15+(f-.2)**2*.58)%10:Math.min(17,14+Math.floor((.18-l.release)/.045));return{action:"charge",dir:a,pitch:c,frame:m,angle:0,flipX:0}}if(!n&&!i.spark&&i.afterFifth!=null){if(c>=2)return{action:"idle",dir:a,pitch:c,frame:0,returnFrame:qM(i.afterFifth),angle:0,flipX:0};t=Math.max(0,i.afterFifth-.17)}let h=t%4.6,u=h>3.9&&h<4.018||h>4.14&&h<4.22,d=n||i.spark?Math.floor((i.spark||t*1.35%1)*qc.cheer):u?8+Math.floor(t*25)%2:Math.floor(t*5.8)%8;return{action:n||i.spark?"cheer":"idle",dir:a,pitch:c,frame:d,angle:0,flipX:0}}var Su={walk:.74,run:1.44},Zc=(i,t,e)=>({name:i,duration:t,ms:Array(e).fill(t*1e3/e)});function bu(i){let t=re[i.startsWith("heavy")?"atk_heavy":i];return{name:i,duration:t.duration/1e3,ms:t.ms}}var I2=[Zc("Idle",2.4,16),Zc("Walk",Su.walk/2.55,8),Zc("Run",Su.run/4.75,8),{name:"Roll",duration:.465,ms:[38,34,32,30,30,30,30,30,30,32,34,36,38,41]},...["atk1","atk2","atk3","atk4"].map(bu),Zc("Hover",.14,4),bu("atk5"),...["heavy1","heavy2","heavy3","heavy4","heavy5"].map(bu),{name:"Charge",duration:1.047,ms:[...Array(4).fill(50),...Array(10).fill(1e3/15),...Array(4).fill(45)]}];var An={...tm,salvo:{near:0,far:1/0,weight:1.55,giantOnly:!0},radial:{near:0,far:1/0,weight:1.2,wide:!0,giantOnly:!0},laser:{near:0,far:1/0,weight:1.45,breaker:!0,grand:!0,giantOnly:!0},stampede:{near:0,far:1/0,weight:1.75,giantOnly:!0},deluge:{near:0,far:1/0,grand:!0,scripted:!0},boxing:{near:0,far:2.35,weight:3.2},shell:{near:0,far:3,weight:2,breaker:!0,wide:!0},iron:{near:0,far:2.6,weight:1.1,breaker:!0,wide:!0},twin:{near:2.8,far:9,weight:2.1},drawback:{near:2.8,far:9,weight:1.7},hydro:{near:3,far:8.6,weight:1.6,breaker:!0,grand:!0},surf:{near:0,far:7.6,weight:1,breaker:!0,grand:!0,wide:!0},barrage:{near:5.6,far:1/0,weight:2.4}},KM=6.4,$M=.5,U2=3200,Um=1.25,Lm=1.25,Dm=[.7,.3],JM=[null,{rest:[.75,1.35],speed:1.5,turn:2.1,patience:2.6,read:.62,chain:0},{rest:[.32,.8],speed:2.25,turn:3,patience:1.7,read:.88,chain:.38}],Nm=i=>Math.atan2(Math.sin(i),Math.cos(i)),km=class{constructor(t,e=Math.random){this.moves=t,this.random=e,this.restart()}restart(){this.awake=!1,this.phase=1,this.enraged=!1,this.giant=!1,this.plan=null,this.recent=[],this.waited=0,this.guard=0,this.pressure=0,this.hits=0,this.noticed=!1,this.speed=0,this.stride=0,this.pivoting=!1,this.obstructed=!1,this.deluges=0,this.pendingFlood=!1,this.chained=!1}get tempo(){return JM[this.phase]}watch(t,e,n){let s=1-Math.exp(-n/2.2);this.guard+=((e.guarding?1:0)-this.guard)*s,this.pressure=Math.max(0,this.pressure-n*.55),t.hits>this.hits&&(this.pressure=Math.min(6,this.pressure+t.hits-this.hits)),this.hits=t.hits,!this.awake&&(t.hp<t.maxHp||t.position.distanceTo(e.position)<=KM)&&(this.awake=!0),this.phase===1&&t.hp>0&&t.hp<=t.maxHp*$M&&(this.phase=2),this.pendingFlood=t.hp>0&&(this.giant?!!t.water?.field&&cu(t.water.field,!0):this.deluges<Dm.length&&t.hp<=t.maxHp*Dm[this.deluges])}weigh(t,e,n){let s=An[t],r=s.weight;return e>s.far&&(r*=Math.max(0,1-(e-s.far)/5.5)*.85),e<s.near&&(r*=.12),this.recent[0]===t?r*=.06:this.recent[1]===t&&(r*=.45),s.grand&&this.recent.slice(0,2).some(o=>An[o].grand)&&(r*=.1),s.breaker&&(r*=1+2.4*this.guard),n&&e<3.4&&(r*=s.wide?2.2:.5),t==="iron"&&(r*=.4+.55*this.pressure),t==="shell"&&(r*=1+.16*this.pressure),this.phase===2&&(s.breaker||t==="boxing")&&(r*=1.3),r}choose(t,e=!1,n=null){let s=Object.keys(An).filter(c=>(this.giant?An[c].giantOnly||c==="boxing"||c==="iron":!An[c].giantOnly)&&!An[c].scripted&&this.moves[c]&&(!n||n(An[c]))),r=s.map(c=>this.weigh(c,t,e)),o=this.random()*r.reduce((c,l)=>c+l,0),a=r.findIndex(c=>(o-=c)<0);return s[a<0?r.indexOf(Math.max(...r)):a]}take(t){this.plan={id:t,...An[t]},this.giant&&!An[t].giantOnly&&(this.plan.far*=2),this.waited=0,this.noticed=!1}rest(t,e){let{rest:[n,s],chain:r}=this.tempo;if(this.giant){let o=this.practice?.shift()??(this.pendingFlood&&this.recent[0]!=="deluge"?"deluge":this.recent.length?this.choose(t*.5,e):"stampede");return this.take(o),this.recent.length?.48:.1}return this.phase===2&&!this.enraged?(this.enraged=!0,this.take("surf"),1.5):this.pendingFlood&&this.moves.deluge&&this.recent[0]!=="deluge"?(this.take("deluge"),.88):(this.take(this.recent.length?this.choose(t,e):"twin"),this.chained=!this.chained&&this.recent.length>0&&this.random()<r,this.chained?.14:n+(s-n)*this.random())}ready(t,e){if(!this.awake)return null;this.giant&&!this.plan&&this.rest(t,!1),this.plan||this.rest(t,Math.abs(e)>2);let{far:n}=this.plan,s=this.waited>this.tempo.patience;if(this.giant&&this.plan.id==="rally"&&(t<this.plan.near||this.obstructed))return this.take(t<=An.gauntlet.far?"gauntlet":"echo"),null;let r=t<=n,o=Math.abs(e)<.38;if(!r&&s)return this.take(this.choose(t,!1,c=>t<=c.far&&t>=c.near)),null;if(!r||!o)return null;let{id:a}=this.plan;return this.recent.unshift(a),this.recent.length=Math.min(this.recent.length,3),this.speed=0,this.moves[a]}roam(t,e,n,s){this.waited+=this.awake?s:0;let r=e.position.x-t.position.x,o=e.position.z-t.position.z,a=Math.hypot(r,o),c=a>1e-6?Nm(Math.atan2(r,o)-t.yaw):0,{speed:l,turn:h,read:u}=this.tempo,d=Math.abs(c);if(this.pivoting=d>(this.pivoting?.19:1.12),!this.awake&&!this.pivoting){this.speed=0;return}let f=this.pivoting?5.7:h,m=Math.max(-f*s,Math.min(f*s,c));if(t.yaw+=m,this.pivoting){this.stride+=Math.abs(m)*.93,this.speed=0;return}if(!this.giant&&e.drink&&!this.noticed&&!this.plan?.scripted){if(this.noticed=!0,this.random()<u){let P=a<3.2?"boxing":"twin";P!==this.plan?.id&&this.take(P),this.noticed=!0,n.time=Math.max(n.time,-.2)}}else e.drink||(this.noticed=!1);let x=this.plan??An.twin;if(this.giant&&(this.obstructed=!!pn(t.position,e.position),x.giantOnly&&x.far===1/0)){this.speed=0;return}let g=Math.max(t.clearance+.12,x.far===1/0?0:x.far-.35),p=0;a>g&&Math.abs(c)<.9?p=l*Math.min(1,(a-g)/.5+.25):a<x.near-.6&&this.waited<1.1&&(p=-l*.55);let b=5.5*s;this.speed+=Math.max(-b,Math.min(b,p-this.speed)),Math.abs(this.speed)<.02&&!p&&(this.speed=0);let v=this.speed*s;if(this.giant){let P=t.position,S=P.x,y=P.z;Do(P,v*Math.sin(t.yaw),v*Math.cos(t.yaw),fi),P.clampLength(0,17.05),this.stride+=Math.sign(v)*Math.hypot(P.x-S,P.z-y);return}if(!v&&t.position.length()<=8.4)return;let _=t.position.x,w=t.position.z;t.position.x+=v*Math.sin(t.yaw),t.position.z+=v*Math.cos(t.yaw);let A=t.position.length(),C=2.2*s;A>8.4?t.position.multiplyScalar(Math.max(8.4,A-C-Math.abs(v))/A):A<Lm&&A>1e-6&&t.position.multiplyScalar(Math.min(Lm,A+C+Math.abs(v))/A),this.stride+=Math.sign(v)*Math.hypot(t.position.x-_,t.position.z-w)}get walking(){return this.pivoting||Math.abs(this.speed)>.12}};function N2(i,t){return Nm(Math.atan2(t.position.x-i.position.x,t.position.z-i.position.z)-i.yaw)}var Fm=()=>({x:0,z:0,lift:0}),wo=i=>i*i*(3-2*i),Kc=class{constructor(){this.feet=[Fm(),Fm()],this.swing=0,this.phase=this.length=0}walk(t,e,n){for(;t>1e-9;){let s=.28-.058*Math.abs(e);this.length||(this.swing=e<0?1:0,this.length=s*.55,this.phase=0);let r=this.phase,o=this.feet[1-this.swing],a=.174+o.x*e+o.z*n,c=Math.min((1-r)*this.length,Math.max(.064*(1-r),a)),l=Math.min(t,c),h=l===c?1:r+(1-r)*l/c;for(let p of this.feet)p.x-=l*e,p.z-=l*n;let u=this.feet[this.swing],d=(wo(h)-wo(r))/Math.max(1e-10,1-wo(r)),f=c-l+s*.5,m=(this.swing?-1:1)*.043*Math.abs(e),x=e*f+m,g=this.swing?Math.min(x,o.x+.136):Math.max(x,o.x-.136);u.x+=(g-u.x)*d,u.z+=(n*f-u.z)*d,u.lift=Math.sin(Math.PI*h)**2,t-=l,this.phase=h,h>1-1e-8&&(u.lift=0,this.swing=1-this.swing,this.phase=0,this.length=s)}}stop(t){if(!this.length)return;let e=this.feet[this.swing],n=this.phase,s=Math.min(1,n+t/.14),r=(1-wo(s))/Math.max(1e-10,1-wo(n));if(e.x*=r,e.z*=r,e.lift=Math.sin(Math.PI*s)**2,this.phase=s,s>=1){e.lift=0,this.swing=1-this.swing,this.phase=0;let o=this.feet[this.swing];Math.hypot(o.x,o.z)<1e-5&&(this.length=0)}}};var Hm=9.5,sb=.55,j2=.27,rb={walk:1.16,run:1.16},Tu={walk:2.55,run:4.75},Bm=i=>1-(1-i)**3*(1+3*i),zm=15,ob=20,ab={atk1:8,atk2:8,atk3:10,atk4:10,atk5:14,atk_heavy:16,power1:14,power2:16,power3:18};function Eu(i,[t,e],n){return i<=t||i>=e?0:Math.sin(Math.PI*(i-t)/(e-t))*n}var cb=i=>Eu(i,Ri.roll,.28),lb=.465,hb=i=>!!i.strides?.sheetRoll&&!i.rollSide&&!i.backstep,rr={...Be,atk1:{dur:re.atk1.duration/1e3,cancelAt:.65,lunge:.62,step:1,frames:re.atk1.ms.length,label:"\uAE30\uBCF8 1\uD0C0 \xB7 \uC67C\uC190 \uD718\uB450\uB984"},atk2:{dur:re.atk2.duration/1e3,cancelAt:.65,lunge:.72,step:2,frames:re.atk2.ms.length,label:"\uAE30\uBCF8 2\uD0C0 \xB7 \uC624\uB978\uC190 \uB300\uAC01"},atk3:{dur:re.atk3.duration/1e3,cancelAt:.72,lunge:.82,step:3,frames:re.atk3.ms.length,label:"\uAE30\uBCF8 3\uD0C0 \xB7 360\xB0 \uAF2C\uB9AC \uD6C4\uB9AC\uAE30"},atk4:{dur:re.atk4.duration/1e3,cancelAt:.8,lunge:.36,step:4,frames:re.atk4.ms.length,label:"\uAE30\uBCF8 4\uD0C0 \xB7 \uBC31\uB364\uBE14\uB9C1 \uACF5\uC911"},atk5:{dur:re.atk5.duration/1e3,cancelAt:.7,lunge:2.1,step:5,frames:re.atk5.ms.length,label:"\uAE30\uBCF8 5\uD0C0 \uB9C8\uBB34\uB9AC \xB7 \uD788\uC5B4\uB85C \uB79C\uB529!"},atk_heavy:{dur:re.atk_heavy.duration/1e3,cancelAt:1,lunge:.64,step:0,frames:re.atk_heavy.ms.length,label:"\uAC15\uACF5\uACA9 \uB9C8\uBB34\uB9AC\uD0C0!"}},Vm=class{constructor(t=rb,{strafe:e=!1,faceSprint:n=!1,lockStrafe:s=!1}={}){this.faceSprint=n,this.strafe=e,this.lockStrafe=s,this.strides=t,this.position=new R,this.velocity=new R,this.reset()}get strafing(){return this.strafe&&(!this.lockStrafe||!!this.lockTarget||this.guarding)}reset(t=!1){t||(this.combat=new Xc,this.lockTarget=null,this.stamina=100,this.exhausted=0,this.hp=100,this.flasks=5,this.dead=0),this.drink=0,this.staminaPause=0,this.hitForce=this.hitLaunch=this.hitDistance=this.hitStartHeight=0,this.parryMiss=this.parryLatch=this.wallContact=0,this.lastHurt=0,this.guarding=!1,this.blockDelay=0,this.guardAge=this.guardBlend=this.guardReach=0,this.guardSteps=null,!t&&this.strafe&&(this.orbs=new Oc),this.parrying=this.backstep=!1,this.rollSide=this.rollYaw=0,this.position.set(0,0,0),this.velocity.set(0,0,0),this.yaw=0,this.followCamera=!1,this.gaitSide=this.gaitStride=0,this.gaitForward=1,this.step=this.roll=this.rollStartSpeed=this.spark=this.lock=this.speed=this.stance=0,this.runBlend=0,this.runningForward=!1,this.jump=this.dashFwd=this.dashSide=this.hit=this.knockdown=this.height=0,this.sideDir=1,this.atk=null,this.atkT=0,this.atkStartHeight=0,this.landing=null,this.afterFifth=null,this.comboStep=0,this.comboWindow=0,this.queuedAtk=null,this.atkEvent=null,this._atkChainFrom=0,this.hitStop=0,this.impactAge=1/0}startGuard(t){!this.strafe||this.helpless||this.blockDelay||this.guarding||this.exhausted||this.busy()||this.jump||this.height||this.combat.energy<=0||(this._clearCombat(),this.combat.endCharge(),this.guarding=this.followCamera=!0,this.guardAge=0,this.guardBlend||(this.guardSteps=new Kc,this.guardBlend=1-this.stance),this.yaw=t+Math.PI,this.water?.deflect(this,!0)||this.orbs.reflect(this))}get water(){return this.combat.targets[0]?.water}get guardWeight(){return ct.smoothstep(this.guardBlend,0,1)}endGuard(){this.guarding=!1}blockImpact(t=.25,e=20){if(!this.guarding||this.exhausted||this.combat.energy<=0)return!1;let n=this.stamina+1e-8>=e;return this.spendStamina(e),n?(this.blockDelay=Math.max(this.blockDelay,t),this.lock=Math.max(this.lock,t),this.velocity.set(0,0,0),!0):!1}spendStamina(t){this.stamina=Math.max(0,this.stamina-t),this.staminaPause=.45,this.stamina<1e-8&&(this.stamina=this.runBlend=0,this.exhausted=this.mortal?1.4:3,this.endGuard())}get helpless(){return!!(this.dead||this.drink)}drinkFlask(){return this.helpless||this.blockDelay||this.guarding||this.exhausted||this.busy()||this.jump||this.height||this.flasks<=0||this.hp>=100?!1:(this._clearCombat(),this.combat.endCharge(),this.drink=.001,!0)}hurt(t){!t||this.dead||(this.water?.mind?.phase===2&&(t=Math.round(t*Um)),this.lastHurt=t,this.hp=Math.max(this.mortal?0:1,this.hp-t),this.hp||this.fall())}fall(){this._clearCombat(),this.endGuard(),this.combat.endCharge(),this.roll=this.spark=this.jump=this.dashFwd=this.dashSide=this.hit=this.drink=this.knockdown=0,this.dead=.001,this.lock=1/0,this.stance=this.speed=this.height=0}busy(){return!!(this.dead||this.drink||this.roll||this.spark||this.dashFwd||this.dashSide||this.hit||this.knockdown||this.atk)}_clampStep(t,e){let n=cl(this.water);if(n>9.5){Do(this.position,t,e)&&(this.wallContact=.22),this.position.lengthSq()>n**2&&(this.position.setLength(n),this.wallContact=.22);return}let s=this.position.x+t,r=this.position.z+e,o=Math.hypot(s,r);if(o>n){this.wallContact=.22;let a=n/o;this.position.x=s*a,this.position.z=r*a}else this.position.x=s,this.position.z=r}_clearBoss(){let t=this.combat.targets[0];if(!t?.clearance||!t.hp)return;let e=this.position.x-t.position.x,n=this.position.z-t.position.z,s=Math.hypot(e,n);if(s>=t.clearance)return;let r=cl(this.water),o=this.position.x,a=this.position.z,c=s>1e-6?Math.atan2(e,n):this.yaw+Math.PI;if(this.position.x=t.position.x+t.clearance*Math.sin(c),this.position.z=t.position.z+t.clearance*Math.cos(c),this.position.lengthSq()>r**2){let l=t.position.length();if(l>0&&l<r+t.clearance){let h=Math.acos(ct.clamp((r**2+l*l-t.clearance**2)/(2*r*l),-1,1)),u=t.position.z*Math.sin(c)-t.position.x*Math.cos(c),d=Math.atan2(t.position.x,t.position.z)+(u<0?-h:h);this.position.set(r*Math.sin(d),0,r*Math.cos(d))}else this.position.setLength(r)}if(r>9.5){let l=this.position.x-o,h=this.position.z-a;this.position.set(o,0,a),this._clampStep(l,h)}}_snapInputDir(t,e){if(!t)return;let{x:n,y:s}=Io(t);(n||s)&&(this.yaw=e+Po(t,n,s))}_clearCombat(){this.parrying=this.backstep=!1,this.rollSide=this.rollYaw=0,this.hitStop=0,this.impactAge=1/0,this.atk=null,this.atkT=0,this.comboStep=0,this.comboWindow=0,this.queuedAtk=null}_launchAtk(t,e,n,s=0){if(this.lockTarget?.hp){let o=this.lockTarget.position;this.yaw=Math.atan2(o.x-this.position.x,o.z-this.position.z)}else this._snapInputDir(e,n);this.jump=0,this.atk=t,Be[t]&&(t==="power3"&&(this.dashOrigin=this.position.clone()),this.awarded=!1,t==="power1"&&(this.claws=[new Set,new Set]),this.crossed=new Set),this.afterFifth=null,this.hitStop=0,this.impactAge=1/0,this.atkT=0,this.swept=new Set,this.sweepConnected=!1,this.atkStartHeight=this.height,this.queuedAtk=null,this.comboWindow=0,this.stance=this.speed=0,this._atkChainFrom=s;let r=rr[t];t==="atk_heavy"&&Ai[s]?this.atkEvent=`${s}\uD0C0 \u2192 ${Ai[s].name}`:this.atkEvent=r.label,this.comboStep=r.step,this.mortal&&e&&this.spendStamina(ab[t])}lightAttack(t,e){if(this.helpless||this.blockDelay||this.guarding||this.exhausted||this.parrying||this.hit||this.knockdown||this.roll||this.dashFwd||this.dashSide||this.spark)return;if(this.atk){this.comboStep>=1&&this.comboStep<=4&&this.atk!=="atk_heavy"&&(this.queuedAtk="light");return}let n=this.comboWindow>0&&this.comboStep>=1&&this.comboStep<=4?this.comboStep+1:1;this._launchAtk("atk"+n,t,e,n-1)}electricHits(t){return this.atk==="atk_heavy"&&this.impactAge<.1&&Hp(this._atkChainFrom||1,this.position,this.yaw,t)}heavyAttack(t,e){if(this.helpless||this.blockDelay||this.guarding||this.exhausted||this.parrying||this.hit||this.knockdown||this.roll||this.dashFwd||this.dashSide||this.spark)return;let n=this.comboStep;if(Be[this.atk]?.next&&(this.queuedAtk="power"),!Ai[n]){!this.atk&&!this.jump&&(this.strafing&&!this.followCamera&&Number.isFinite(e)&&(this.followCamera=!0,this.yaw=e+Math.PI),this._launchAtk("power1",t,e));return}this.atk?this.queuedAtk="heavy":this.comboWindow>0&&this._launchAtk("atk_heavy",t,e,n)}get canAttemptDodge(){return!this.helpless&&!Be[this.atk]&&!this.blockDelay&&!this.exhausted}get parryReady(){return!this.parryMiss&&!this.parryLatch&&this.canAttemptDodge&&this.strafe&&!this.guarding&&!this.hit&&!this.knockdown&&!this.roll&&!this.jump&&!this.dashSide&&!this.dashFwd&&!this.spark}attemptParry(){if(!this.parryReady)return!1;let t=this.water?.parryLead(this);if(t!=null&&this.water.deflect(this,!1,t))this.parryLatch=t+nu;else if(!this.orbs?.deflect(this))return this.parryMiss=sb,!1;return this._clearCombat(),this.combat.endCharge(),this.height=this.lock=0,this._launchAtk("atk3"),this.combat.rewardParry(),this.parrying=!0,this.comboStep=0,this.atkEvent="\uD328\uB9C1",!0}dodge(t,e){if(this.canAttemptDodge&&(this.water?.canRollOut&&(this.parrying||this.guarding)&&(this._clearCombat(),this.endGuard(),this.lock=0),!(this.guarding||this.parrying)&&!(this.hit||this.knockdown||this.spark||this.dashFwd||this.dashSide||this.roll||this.jump)&&!(this.atk&&this.atkT<.55)&&(this.lock<=0||this.atk))){if(this._clearCombat(),this.height=0,this.rollStartSpeed=this.speed,this.strafe&&t){let{x:n,y:s}=Io(t);this.followCamera=!0;let r=t.has("ShiftLeft")||t.has("ShiftRight");if(this.strafing)this.backstep=!n&&(s>0||!!this.mortal&&!s),this.rollSide=r?0:Math.sign(n),this.rollYaw=e+(n?Math.atan2(n,s):Math.PI),this.yaw=r&&n?this.rollYaw:e+Math.PI;else{this.backstep=!n&&!s&&!!this.mortal,this.rollSide=0;let o=n||s?e+Po(t,n,s):this.yaw;this.rollYaw=o,this.backstep||(this.yaw=o)}}this.strafe&&this.spendStamina(ob),this.roll=.001,this.water?.onDodge(),this.lock=this.backstep?.38:.63,this.stance=this.speed=0}}startJump(){this.helpless||this.blockDelay||this.guarding||this.exhausted||this.lock<=0&&!this.busy()&&!this.jump&&(this._clearCombat(),this.jump=.001)}startDashFwd(t,e){this.helpless||Be[this.atk]||this.blockDelay||this.guarding||this.exhausted||this.hit||this.knockdown||this.spark||this.dashFwd||this.dashSide||this.roll||this.atk&&this.atkT<.5||(this.lock<=0||this.atk)&&(this._clearCombat(),this._snapInputDir(t,e),this.jump=0,this.dashFwd=.001,this.lock=.42,this.stance=this.speed=0)}startDashSide(t=1){this.helpless||Be[this.atk]||this.blockDelay||this.guarding||this.exhausted||this.hit||this.knockdown||this.spark||this.dashFwd||this.dashSide||this.roll||this.atk&&this.atkT<.5||(this.lock<=0||this.atk)&&(this._clearCombat(),this.jump=0,this.sideDir=t>=0?1:-1,this.dashSide=.001,this.lock=.4,this.stance=this.speed=0)}startHit(t=!1,e=0,n=!1){if(n&&e===0)this.knockdown=0;else if(this.knockdown||Uc(this))return;this.hurt(e),!this.dead&&(this._clearCombat(),this.endGuard(),this.hitForce=Number(n||!!this.mortal&&e>=28),this.hitStartHeight=this.height,this.hitLaunch=n?.94:this.hitForce?.61:t?.09:.18,this.hitDistance=n?3.4:this.hitForce?2.12:t?0:.65,this.drink=this.roll=this.spark=this.jump=this.dashFwd=this.dashSide=0,this.hitVertical=t,this.hit=.001,this.lock=this.hitForce?.64:.4,this.stance=this.speed=0)}startKnockdown(){this.dead||(this._clearCombat(),this.endGuard(),this.drink=this.roll=this.spark=this.jump=this.dashFwd=this.dashSide=this.hit=0,this.knockdown=.001,this.lock=1,this.stance=this.speed=0)}zap(){this.helpless||this.blockDelay||this.guarding||this.exhausted||!this.busy()&&!this.jump&&(this._clearCombat(),this.spark=.001)}powerBoundary(t){let e=this.atkT*t.dur,n=t.contacts.find(s=>s>e+1e-9)??1/0;if(this.atk==="power1"&&this.claws)for(let[s,r]of this.claws.entries())for(let o of this.combat.targets)r.has(o)||(n=Math.min(n,jh(this,o,s)));return Math.max(0,Math.min(n,this.queuedAtk?t.cancelAt*t.dur:t.dur)-e)}advancePower(t,e,n,s){let r=this.atkT*s.dur,o=r+t;this.atkT=Math.min(1,o/s.dur);let a=Math.sin(this.yaw),c=Math.cos(this.yaw);if(this.atk==="power1"){let l=u=>.26*ct.smoothstep(u,.68,.8)+.19*ct.smoothstep(u,.89,1),h=this.combat.travel(this,l(o)-l(r));this._clampStep(h*a,h*c)}if(this.atk==="power3"){this.height=Wp(o);let l=Dc(o)-Dc(r);if(l>1e-9){let h=this.position.clone();this._clampStep(l*a,l*c),this.combat.powerImpact(this,s,h,t)}}else if(this.atk==="power1"&&this.claws)for(let[l,h]of this.claws.entries()){let u=this.combat.targets.filter(d=>h.has(d)||jh(this,d,l)>o+1e-8?!1:(h.add(d),!0));u.length&&this.combat.powerImpact(this,s,null,t,u)}else s.contacts.some(l=>r<l-1e-9&&o>=l-1e-9)&&this.combat.powerImpact(this,s,null,t);this.queuedAtk&&this.atkT>=s.cancelAt-1e-9?this._launchAtk(s.next,e,n):this.atkT>=1-1e-9&&(this.atk==="power3"&&(this.landing={time:this.combat.time,position:this.position.clone(),pose:!0}),this.height=0,this._clearCombat())}advance(t,e,n){this.wallContact=Math.max(0,this.wallContact-t),this.parryMiss=Math.max(0,this.parryMiss-t),this.parryMiss<1e-8&&(this.parryMiss=0),this.parryLatch=Math.max(0,this.parryLatch-t),this.parryLatch<1e-8&&(this.parryLatch=0);let s=this.orbs&&this.position.clone(),r=e.has("KeyY"),o=!["KeyW","KeyS","KeyA","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].some(c=>e.has(c)),a=0;for(;t>1e-9;){let c=this.water,l=c?.active?c.clock.boundary:1/0;if(this.hitStop>0){let P=Math.min(t,this.hitStop,l);this.hitStop-=P,this.impactAge+=P,this.combat.advance(P,r,!1),c?.advance(this,P),t-=P;continue}let h=this.parrying&&c?null:re[this.atk],u=h&&!Number.isFinite(this.impactAge)?(h.impact-this.atkT)*h.duration/1e3:1/0,d=this.queuedAtk&&h?Math.max(0,rr[this.atk].cancelAt-this.atkT)*h.duration/1e3:1/0,f=this.blockDelay>0,m=!f&&this.strafe&&!this.exhausted&&!this.guarding&&!this.busy()&&!o&&(e.has("ShiftLeft")||e.has("ShiftRight")),x=Be[this.atk],g=x?this.powerBoundary(x):1/0,p=h&&rs[this.atk]&&this.swept,b=1/0;if(p)for(let P of this.combat.targets)p.has(P)||(b=Math.min(b,Math.max(0,Jh(this,P)-this.atkT)*h.duration/1e3));let v=Math.min(t,u,b,d,g,l,this.exhausted||1/0,this.blockDelay||1/0,m?this.stamina/zm:1/0,this.guarding?this.combat.energy/3:1/0),_=o&&!f&&!this.busy()&&!this.jump&&!this.height&&!this.guarding&&!this.exhausted,w=r&&_&&c?.field?.nearby(this.position),A=!!w&&!w.wall;this.combat.advance(v,r,_,A);let C=this.roll>0;if(this._advance(v,e,n),this.blockDelay=Math.max(0,this.blockDelay-v),this.blockDelay<1e-8&&(this.blockDelay=0),this.atk!=="power3"&&(C||this.busy()||c?.shell&&c.clock.time>=c.shell.crash)&&this._clearBoss(),this.strafe){if(this.exhausted)this.stamina=Math.min(100,this.stamina+(this.mortal?22:5)*v),this.exhausted=Math.max(0,this.exhausted-v),this.exhausted<1e-8&&(this.exhausted=0);else if(m&&this.velocity.lengthSq())this.spendStamina(zm*v);else if(!C&&!this.guarding&&!f){let P=this.mortal?Math.min(v,this.staminaPause):0;this.staminaPause-=P,(!this.mortal||!this.atk)&&(this.stamina=Math.min(100,this.stamina+(this.mortal?34:10)*(v-P)))}this.guarding&&(this.guardAge+=v,this.combat.energy=Math.max(0,this.combat.energy-3*v),this.combat.energy<1e-8&&(this.combat.energy=0,this.endGuard()))}if(t-=v,a+=v,this.impactAge+=v,h&&h===re[this.atk]&&(v+1e-9>=u||v+1e-9>=b)){let P=v+1e-9>=u;P&&(this.atkT=h.impact,this.impactAge=0);let S=p?this.combat.targets.filter(y=>p.has(y)||Jh(this,y)>this.atkT+1e-8?!1:(p.add(y),!0)):this.combat.targets;(S.length||P)&&(this.combat.impact(this,v,S),this.combat.strike.hits.length&&!this.sweepConnected?(this.sweepConnected=!0,this.hitStop=(h.contactStop??h.stop)/1e3):P&&!this.sweepConnected&&(this.hitStop=h.stop/1e3))}c?.advance(this,v,A),(c?.iron||c?.boxing||c?.giant)&&this.atk!=="power3"&&this._clearBoss()}return this.orbs?.advance(this,a,s),a}_advance(t,e,n){this.lock=Math.max(0,this.lock-t),this.comboWindow>0&&(this.comboWindow=Math.max(0,this.comboWindow-t),this.comboWindow===0&&(this.comboStep=0));let{x:s,y:r}=Io(e),o=!this.blockDelay&&!!(s||r);this.landing&&(qp(this)>=Xp?this.landing=null:(o||this.busy()||this.jump||this.combat.charging||this.guarding)&&(this.landing.pose=!1)),this.afterFifth!=null&&(o||this.busy()||this.jump||this.combat.charging?this.afterFifth=null:this.afterFifth+=t);let a=!this.landing?.pose&&!this.spark&&!this.dashFwd&&!this.dashSide&&!this.hit&&!this.knockdown&&!this.atk&&(!this.roll||!this.strafing&&this.roll<=.001),c=n+Po(e,s,r);a&&(this.strafing&&!this.roll?(o&&(this.followCamera=!0),this.followCamera&&(this.yaw=n+Math.PI)):o&&(this.yaw=c)),(this.guarding||this.guardBlend)&&(this.busy()||this.jump||this.combat.charging?this.guardBlend=this.guardReach=0:(this.guardBlend=ct.clamp(this.guardBlend+(this.guarding?t:-t)/.24,0,1),this.guardReach=ct.clamp(this.guardReach+(this.guarding?t:-t)/.1,0,1),this.guardBlend||(this.guardReach=0)));let l=!this.blockDelay&&!this.guarding&&!this.exhausted&&(e.has("ShiftLeft")||e.has("ShiftRight")),h=this.stance===0?Number(l):ct.clamp(this.runBlend+(l?t:-t)/.15,0,1),u=this.strides.pace,d=u&&!this.strides.sheetClock?ct.lerp(u.walk,u.run,ct.smoothstep(h,0,1)):l?Tu.run:Tu.walk,f=u&&!this.strides.sheetClock?u.walk:Tu.walk,m=this.guarding?f*.5:this.exhausted?f:d,x=this.faceSprint&&this.strafing&&s&&!this.guarding&&!l&&!this.jump,g=o&&!this.busy()?m*(this.jump?.82:x?.7:1):0;if(this.runningForward=this.faceSprint&&l&&g>0&&a&&!this.roll,this.runningForward&&(this.yaw=c),this.velocity.set(Math.sin(c)*g,0,Math.cos(c)*g),this.dead){let b=this.dead;this.dead=Math.min(1,this.dead+t/2.4);let v=w=>.7*(1-(1-Math.min(1,w/.24))**2),_=v(this.dead)-v(b);this._clampStep(-_*Math.sin(this.yaw),-_*Math.cos(this.yaw))}else if(this.drink){let b=this.drink;this.drink=Math.min(1,this.drink+t/1.15),b<.58&&this.drink>=.58&&(this.flasks--,this.hp=Math.min(100,this.hp+48)),this.drink>=1&&(this.drink=0)}else if(this.knockdown){let b=this.knockdown;this.knockdown=Math.min(1,this.knockdown+t/.95);let v=Math.min(1,b/.72),w=2.5*(1-(1-Math.min(1,this.knockdown/.72))**2-(1-(1-v)**2));this._clampStep(-w*Math.sin(this.yaw),-w*Math.cos(this.yaw));let A=this.knockdown<.52?Math.sin(Math.PI*(this.knockdown/.52))*.85:0;this.height=A,this.knockdown>=1&&(this.knockdown=0,this.height=0)}else if(this.hit){let b=this.hit;this.hit=Math.min(1,this.hit+t/(this.hitForce?.62:.38));let v=this.hitForce?.69:.52,_=C=>1-(1-Math.min(1,C/(v+.12)))**2,w=this.hitDistance*(_(this.hit)-_(b));this._clampStep(-w*Math.sin(this.yaw),-w*Math.cos(this.yaw));let A=Math.min(1,this.hit/v);this.height=(1-A)*(this.hitStartHeight+4*A*this.hitLaunch),this.hit>=1&&(this.hit=0)}else if(this.dashFwd){let b=this.dashFwd;this.dashFwd=Math.min(1,this.dashFwd+t/.34);let v=1.55*(Math.cos(Math.PI*b)-Math.cos(Math.PI*this.dashFwd));this._clampStep(v*Math.sin(this.yaw),v*Math.cos(this.yaw)),this.height=Math.sin(Math.PI*this.dashFwd)*.16,this.dashFwd>=1&&(this.dashFwd=0,this.height=0)}else if(this.dashSide){let b=this.dashSide;this.dashSide=Math.min(1,this.dashSide+t/.34);let v=1.25*(Math.cos(Math.PI*b)-Math.cos(Math.PI*this.dashSide)),_=this.yaw+this.sideDir*(Math.PI/2);this._clampStep(v*Math.sin(_),v*Math.cos(_)),this.height=Math.sin(Math.PI*this.dashSide)*.14,this.dashSide>=1&&(this.dashSide=0,this.height=0)}else if(Be[this.atk])this.advancePower(t,e,n,Be[this.atk]);else if(this.atk){let b=rr[this.atk],v=this.atkT;this.atkT=Math.min(1,this.atkT+t/(this.parrying&&this.water?iu:b.dur));let _=this.atk==="atk5"?.42:this.atk==="atk_heavy"?.55:.65,w=Math.min(1,v/_),A=Math.min(1,this.atkT/_),C=re[this.atk],S=(this.atk==="atk_heavy"?Ai[this._atkChainFrom||1].lunge:b.lunge)*(C?$h(C,this.atkT)-$h(C,v):(1-w)**2-(1-A)**2),y=this.parrying?0:this.combat.travel(this,S);if(this._clampStep(y*Math.sin(this.yaw),y*Math.cos(this.yaw)),this.atk==="atk4"){let E=ct.clamp((this.atkT-.15)/(b.cancelAt-.15),0,1),D=ct.smoothstep(this.atkT,b.cancelAt,1);this.height=1.22*E*(2-E)-.5*D}else if(this.atk==="atk5"){let E=C.push[0],D=ct.smoothstep(this.atkT,0,E),F=ct.clamp((this.atkT-E)/(C.impact-E),0,1);this.height=(this.atkStartHeight+.23*D)*(1-F*F)}else if(this.atk==="atk_heavy"){let E=this.atkT,D=ct.clamp((E-.3)/(C.impact-.3),0,1);this.height=this._atkChainFrom===4?(this.atkStartHeight+.48*ct.smoothstep(E,0,.3))*(1-D*D):this._atkChainFrom===3?.16*Math.sin(Math.PI*ct.smoothstep(E,.21,.72)):0}else if(this.atk==="atk3"){let E=ct.clamp((this.atkT-.18)/.52,0,1);this.height=Math.sin(Math.PI*E)*.16}else this.height=0;if(this.queuedAtk&&this.atkT+1e-9>=b.cancelAt){let E=this.queuedAtk,D=this.comboStep;E==="heavy"?this._launchAtk("atk_heavy",e,n,D):this._launchAtk("atk"+(D+1),e,n,D)}else if(this.atkT>=1){let E=this.atk;this.atk=null,this.atkT=0,this.parrying?(this.parrying=!1,this.comboStep=this.comboWindow=0):E==="atk1"||E==="atk2"||E==="atk3"||E==="atk4"?this.comboWindow=E==="atk4"?.38:.42:E==="atk5"?(this.comboStep=5,this.comboWindow=.22,this.afterFifth=Math.max(0,t-(1-v)*b.dur),this.height=0):(this.comboStep=0,this.comboWindow=0,this.height=0)}}else if(this.roll){let b=this.roll;this.roll=Math.min(1,this.roll+t/(this.backstep?.245:lb));let v=this.backstep?1.6*(Bm(b)-Bm(this.roll)):1.3*(Math.cos(Math.PI*b)-Math.cos(Math.PI*this.roll));this.strafing&&(this.rollSide||this.backstep)&&(this.yaw=n+Math.PI);let _=this.rollSide||this.backstep?this.rollYaw:this.yaw;this._clampStep(v*Math.sin(_),v*Math.cos(_)),this.height=this.backstep?Eu(this.roll,[.09,.82],.135):this.strafe&&!hb(this)?0:cb(this.roll),this.roll>=1&&(this.roll=this.height=this.rollSide=0,this.backstep=!1,this.strafing&&this.followCamera&&(this.yaw=n+Math.PI))}else{if(g>0){let b=this.position.x,v=this.position.z,_=g*t;if(this.lockTarget?.hp&&!this.lockTarget.water?.airborne&&s&&!r){let A=this.lockTarget.position,C=b-A.x,P=v-A.z,S=s*_/Math.max(.01,Math.hypot(C,P)),y=Math.sin(S),E=Math.cos(S)-1;this._clampStep(C*E+P*y,P*E-C*y)}else this._clampStep(this.velocity.x*t,this.velocity.z*t);this._clearBoss();let w=Math.hypot(this.position.x-b,this.position.z-v);if(!this.jump&&w>=1e-6){this.runBlend=h;let{walk:A,run:C}=this.strides,P=ct.lerp(A,C,ct.smoothstep(this.runBlend,0,1)),S=this.strafing&&!this.runningForward,y=S&&r>0?-1:1,E=Math.hypot(s,r);this.guardBlend&&this.guardSteps.walk(w,-s/E,-r/E),this.gaitSide=S?-s*y/E:0,this.gaitForward=S?-r/E:1;let D=this.strides.sideWalk??.55;this.gaitStride=this.gaitSide?Math.min(P,ct.lerp(D,.82,this.runBlend)/Math.abs(this.gaitSide)):P,this.step=(this.step+y*w*2*Math.PI/this.gaitStride)%(2*Math.PI),this.step<0&&(this.step+=2*Math.PI)}w<1e-6&&this.velocity.set(0,0,0)}if(this.jump)this.jump=Math.min(1,this.jump+t/.58),this.height=Eu(this.jump,Ri.jump,1.12),this.jump>=1&&(this.jump=0,this.height=0);else if(this.height>0)if(this.comboStep===4){let{fallStart:b,contact:v}=sr,_=ct.clamp((b-this.comboWindow)/(b-v),0,1);this.height=.72*(1-_*_)}else this.height=Math.max(0,this.height-t*4.5);else this.height=0}this.spark&&(this.spark+=t/.78,this.spark>=1&&(this.spark=0)),this.guardBlend&&!this.velocity.lengthSq()&&this.guardSteps.stop(t);let p=this.velocity.lengthSq()>1e-4&&!this.jump&&this.height<=.01;this.stance=ct.clamp(this.stance+(p?t/.135:-t/.185),0,1),this.speed=ct.smoothstep(this.stance,0,1)}};async function eE(i){let t;if(typeof i=="string"){let c=await fetch(i);if(!c.ok)throw new Error(c.status+" "+i);t=new Uint8Array(await c.arrayBuffer())}else t=i;if(t[0]!==31||t[1]!==139)return typeof i=="string"?t.buffer:t.slice().buffer;let e=new Blob([t]).stream().pipeThrough(new DecompressionStream("gzip")),n=await new Response(e).arrayBuffer(),s=new DataView(n).getUint32(0,!0),r=JSON.parse(new TextDecoder().decode(new Uint8Array(n,4,s))),o=new Uint8Array(n,4+s),a=o.slice();for(let[c,l,h]of r){let u=c;for(let d=0;d<h;d++)for(let f=d;f<l;f+=h)a[c+f]=o[u++]}return a.buffer}function sE(i,t=!1){let e=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,c=new Se,l=0;for(let h=0;h<i.length;++h){let u=i[h],d=0;if(e!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let f in u.attributes){if(!n.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+f+'" attribute exists among all geometries, or in none of them.'),null;r[f]===void 0&&(r[f]=[]),r[f].push(u.attributes[f]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let f in u.morphAttributes){if(!s.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;o[f]===void 0&&(o[f]=[]),o[f].push(u.morphAttributes[f])}if(t){let f;if(e)f=u.index.count;else if(u.attributes.position!==void 0)f=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;c.addGroup(l,f,h),l+=f}}if(e){let h=0,u=[];for(let d=0;d<i.length;++d){let f=i[d].index;for(let m=0;m<f.count;++m)u.push(f.getX(m)+h);h+=i[d].attributes.position.count}c.setIndex(u)}for(let h in r){let u=Gm(r[h]);if(!u)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;c.setAttribute(h,u)}for(let h in o){let u=o[h][0].length;if(u===0)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[h]=[];for(let d=0;d<u;++d){let f=[];for(let x=0;x<o[h].length;++x)f.push(o[h][x][d]);let m=Gm(f);if(!m)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;c.morphAttributes[h].push(m)}}return c}function Gm(i){let t,e,n,s=-1,r=0;for(let l=0;l<i.length;++l){let h=i[l];if(t===void 0&&(t=h.array.constructor),t!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=h.itemSize),e!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=h.gpuType),s!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*e}let o=new t(r),a=new se(o,e,n),c=0;for(let l=0;l<i.length;++l){let h=i[l];if(h.isInterleavedBufferAttribute){let u=c/e;for(let d=0,f=h.count;d<f;d++)for(let m=0;m<e;m++){let x=h.getComponent(d,m);a.setComponent(d+u,m,x)}}else o.set(h.array,c);c+=h.count*e}return s!==void 0&&(a.gpuType=s),a}function Cu(i,t){if(t===Th)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),i;if(t===Ks||t===ao){let e=i.getIndex();if(e===null){let o=[],a=i.getAttribute("position");if(a!==void 0){for(let c=0;c<a.count;c++)o.push(c);i.setIndex(o),e=i.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),i}let n=e.count-2,s=[];if(t===Ks)for(let o=1;o<=n;o++)s.push(e.getX(0)),s.push(e.getX(o)),s.push(e.getX(o+1));else for(let o=0;o<n;o++)o%2===0?(s.push(e.getX(o)),s.push(e.getX(o+1)),s.push(e.getX(o+2))):(s.push(e.getX(o+2)),s.push(e.getX(o+1)),s.push(e.getX(o)));s.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");let r=i.clone();return r.setIndex(s),r.clearGroups(),r}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",t),i}var Wm=class extends Fn{constructor(t){super(t),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(e){return new Uu(e)}),this.register(function(e){return new Nu(e)}),this.register(function(e){return new Xu(e)}),this.register(function(e){return new qu(e)}),this.register(function(e){return new Yu(e)}),this.register(function(e){return new Ou(e)}),this.register(function(e){return new Bu(e)}),this.register(function(e){return new zu(e)}),this.register(function(e){return new Vu(e)}),this.register(function(e){return new ku(e)}),this.register(function(e){return new Hu(e)}),this.register(function(e){return new Fu(e)}),this.register(function(e){return new Wu(e)}),this.register(function(e){return new Gu(e)}),this.register(function(e){return new Lu(e)}),this.register(function(e){return new Zu(e)}),this.register(function(e){return new Ku(e)})}load(t,e,n,s){let r=this,o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){let l=si.extractUrlBase(t);o=si.resolveURL(l,this.path)}else o=si.extractUrlBase(t);this.manager.itemStart(t);let a=function(l){s?s(l):console.error(l),r.manager.itemError(t),r.manager.itemEnd(t)},c=new Ws(this.manager);c.setPath(this.path),c.setResponseType("arraybuffer"),c.setRequestHeader(this.requestHeader),c.setWithCredentials(this.withCredentials),c.load(t,function(l){try{r.parse(l,o,function(h){e(h),r.manager.itemEnd(t)},a)}catch(h){a(h)}},n,a)}setDRACOLoader(t){return this.dracoLoader=t,this}setKTX2Loader(t){return this.ktx2Loader=t,this}setMeshoptDecoder(t){return this.meshoptDecoder=t,this}register(t){return this.pluginCallbacks.indexOf(t)===-1&&this.pluginCallbacks.push(t),this}unregister(t){return this.pluginCallbacks.indexOf(t)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(t),1),this}parse(t,e,n,s){let r,o={},a={},c=new TextDecoder;if(typeof t=="string")r=JSON.parse(t);else if(t instanceof ArrayBuffer)if(c.decode(new Uint8Array(t,0,4))===Km){try{o[jt.KHR_BINARY_GLTF]=new $u(t)}catch(u){s&&s(u);return}r=JSON.parse(o[jt.KHR_BINARY_GLTF].content)}else r=JSON.parse(c.decode(t));else r=t;if(r.asset===void 0||r.asset.version[0]<2){s&&s(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let l=new sf(r,{path:e||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});l.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){let u=this.pluginCallbacks[h](l);u.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[u.name]=u,o[u.name]=!0}if(r.extensionsUsed)for(let h=0;h<r.extensionsUsed.length;++h){let u=r.extensionsUsed[h],d=r.extensionsRequired||[];switch(u){case jt.KHR_MATERIALS_UNLIT:o[u]=new Du;break;case jt.KHR_DRACO_MESH_COMPRESSION:o[u]=new Ju(r,this.dracoLoader);break;case jt.KHR_TEXTURE_TRANSFORM:o[u]=new ju;break;case jt.KHR_MESH_QUANTIZATION:o[u]=new Qu;break;default:d.indexOf(u)>=0&&a[u]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+u+'".')}}l.setExtensions(o),l.setPlugins(a),l.parse(n,s)}parseAsync(t,e){let n=this;return new Promise(function(s,r){n.parse(t,e,s,r)})}};function ub(){let i={};return{get:function(t){return i[t]},add:function(t,e){i[t]=e},remove:function(t){delete i[t]},removeAll:function(){i={}}}}var jt={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},Lu=class{constructor(t){this.parser=t,this.name=jt.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let t=this.parser,e=this.parser.json.nodes||[];for(let n=0,s=e.length;n<s;n++){let r=e[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&t._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(t){let e=this.parser,n="light:"+t,s=e.cache.get(n);if(s)return s;let r=e.json,c=((r.extensions&&r.extensions[this.name]||{}).lights||[])[t],l,h=new zt(16777215);c.color!==void 0&&h.setRGB(c.color[0],c.color[1],c.color[2],Ue);let u=c.range!==void 0?c.range:0;switch(c.type){case"directional":l=new wi(h),l.target.position.set(0,0,-1),l.add(l.target);break;case"point":l=new to(h),l.distance=u;break;case"spot":l=new Qr(h),l.distance=u,c.spot=c.spot||{},c.spot.innerConeAngle=c.spot.innerConeAngle!==void 0?c.spot.innerConeAngle:0,c.spot.outerConeAngle=c.spot.outerConeAngle!==void 0?c.spot.outerConeAngle:Math.PI/4,l.angle=c.spot.outerConeAngle,l.penumbra=1-c.spot.innerConeAngle/c.spot.outerConeAngle,l.target.position.set(0,0,-1),l.add(l.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+c.type)}return l.position.set(0,0,0),Vn(l,c),c.intensity!==void 0&&(l.intensity=c.intensity),l.name=e.createUniqueName(c.name||"light_"+t),s=Promise.resolve(l),e.cache.add(n,s),s}getDependency(t,e){if(t==="light")return this._loadLight(e)}createNodeAttachment(t){let e=this,n=this.parser,r=n.json.nodes[t],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(c){return n._getNodeRef(e.cache,a,c)})}},Du=class{constructor(){this.name=jt.KHR_MATERIALS_UNLIT}getMaterialType(){return bn}extendParams(t,e,n){let s=[];t.color=new zt(1,1,1),t.opacity=1;let r=e.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){let o=r.baseColorFactor;t.color.setRGB(o[0],o[1],o[2],Ue),t.opacity=o[3]}r.baseColorTexture!==void 0&&s.push(n.assignTexture(t,"map",r.baseColorTexture,Ae))}return Promise.all(s)}},ku=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(t,e){let s=this.parser.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=s.extensions[this.name].emissiveStrength;return r!==void 0&&(e.emissiveIntensity=r),Promise.resolve()}},Uu=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_CLEARCOAT}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let n=this.parser,s=n.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=[],o=s.extensions[this.name];if(o.clearcoatFactor!==void 0&&(e.clearcoat=o.clearcoatFactor),o.clearcoatTexture!==void 0&&r.push(n.assignTexture(e,"clearcoatMap",o.clearcoatTexture)),o.clearcoatRoughnessFactor!==void 0&&(e.clearcoatRoughness=o.clearcoatRoughnessFactor),o.clearcoatRoughnessTexture!==void 0&&r.push(n.assignTexture(e,"clearcoatRoughnessMap",o.clearcoatRoughnessTexture)),o.clearcoatNormalTexture!==void 0&&(r.push(n.assignTexture(e,"clearcoatNormalMap",o.clearcoatNormalTexture)),o.clearcoatNormalTexture.scale!==void 0)){let a=o.clearcoatNormalTexture.scale;e.clearcoatNormalScale=new ut(a,a)}return Promise.all(r)}},Nu=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_DISPERSION}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let s=this.parser.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=s.extensions[this.name];return e.dispersion=r.dispersion!==void 0?r.dispersion:0,Promise.resolve()}},Fu=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_IRIDESCENCE}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let n=this.parser,s=n.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=[],o=s.extensions[this.name];return o.iridescenceFactor!==void 0&&(e.iridescence=o.iridescenceFactor),o.iridescenceTexture!==void 0&&r.push(n.assignTexture(e,"iridescenceMap",o.iridescenceTexture)),o.iridescenceIor!==void 0&&(e.iridescenceIOR=o.iridescenceIor),e.iridescenceThicknessRange===void 0&&(e.iridescenceThicknessRange=[100,400]),o.iridescenceThicknessMinimum!==void 0&&(e.iridescenceThicknessRange[0]=o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&(e.iridescenceThicknessRange[1]=o.iridescenceThicknessMaximum),o.iridescenceThicknessTexture!==void 0&&r.push(n.assignTexture(e,"iridescenceThicknessMap",o.iridescenceThicknessTexture)),Promise.all(r)}},Ou=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_SHEEN}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let n=this.parser,s=n.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=[];e.sheenColor=new zt(0,0,0),e.sheenRoughness=0,e.sheen=1;let o=s.extensions[this.name];if(o.sheenColorFactor!==void 0){let a=o.sheenColorFactor;e.sheenColor.setRGB(a[0],a[1],a[2],Ue)}return o.sheenRoughnessFactor!==void 0&&(e.sheenRoughness=o.sheenRoughnessFactor),o.sheenColorTexture!==void 0&&r.push(n.assignTexture(e,"sheenColorMap",o.sheenColorTexture,Ae)),o.sheenRoughnessTexture!==void 0&&r.push(n.assignTexture(e,"sheenRoughnessMap",o.sheenRoughnessTexture)),Promise.all(r)}},Bu=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_TRANSMISSION}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let n=this.parser,s=n.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=[],o=s.extensions[this.name];return o.transmissionFactor!==void 0&&(e.transmission=o.transmissionFactor),o.transmissionTexture!==void 0&&r.push(n.assignTexture(e,"transmissionMap",o.transmissionTexture)),Promise.all(r)}},zu=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_VOLUME}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let n=this.parser,s=n.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=[],o=s.extensions[this.name];e.thickness=o.thicknessFactor!==void 0?o.thicknessFactor:0,o.thicknessTexture!==void 0&&r.push(n.assignTexture(e,"thicknessMap",o.thicknessTexture)),e.attenuationDistance=o.attenuationDistance||1/0;let a=o.attenuationColor||[1,1,1];return e.attenuationColor=new zt().setRGB(a[0],a[1],a[2],Ue),Promise.all(r)}},Vu=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_IOR}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let s=this.parser.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=s.extensions[this.name];return e.ior=r.ior!==void 0?r.ior:1.5,Promise.resolve()}},Hu=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_SPECULAR}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let n=this.parser,s=n.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=[],o=s.extensions[this.name];e.specularIntensity=o.specularFactor!==void 0?o.specularFactor:1,o.specularTexture!==void 0&&r.push(n.assignTexture(e,"specularIntensityMap",o.specularTexture));let a=o.specularColorFactor||[1,1,1];return e.specularColor=new zt().setRGB(a[0],a[1],a[2],Ue),o.specularColorTexture!==void 0&&r.push(n.assignTexture(e,"specularColorMap",o.specularColorTexture,Ae)),Promise.all(r)}},Gu=class{constructor(t){this.parser=t,this.name=jt.EXT_MATERIALS_BUMP}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let n=this.parser,s=n.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=[],o=s.extensions[this.name];return e.bumpScale=o.bumpFactor!==void 0?o.bumpFactor:1,o.bumpTexture!==void 0&&r.push(n.assignTexture(e,"bumpMap",o.bumpTexture)),Promise.all(r)}},Wu=class{constructor(t){this.parser=t,this.name=jt.KHR_MATERIALS_ANISOTROPY}getMaterialType(t){let n=this.parser.json.materials[t];return!n.extensions||!n.extensions[this.name]?null:Ke}extendMaterialParams(t,e){let n=this.parser,s=n.json.materials[t];if(!s.extensions||!s.extensions[this.name])return Promise.resolve();let r=[],o=s.extensions[this.name];return o.anisotropyStrength!==void 0&&(e.anisotropy=o.anisotropyStrength),o.anisotropyRotation!==void 0&&(e.anisotropyRotation=o.anisotropyRotation),o.anisotropyTexture!==void 0&&r.push(n.assignTexture(e,"anisotropyMap",o.anisotropyTexture)),Promise.all(r)}},Xu=class{constructor(t){this.parser=t,this.name=jt.KHR_TEXTURE_BASISU}loadTexture(t){let e=this.parser,n=e.json,s=n.textures[t];if(!s.extensions||!s.extensions[this.name])return null;let r=s.extensions[this.name],o=e.options.ktx2Loader;if(!o){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return e.loadTextureImage(t,r.source,o)}},qu=class{constructor(t){this.parser=t,this.name=jt.EXT_TEXTURE_WEBP}loadTexture(t){let e=this.name,n=this.parser,s=n.json,r=s.textures[t];if(!r.extensions||!r.extensions[e])return null;let o=r.extensions[e],a=s.images[o.source],c=n.textureLoader;if(a.uri){let l=n.options.manager.getHandler(a.uri);l!==null&&(c=l)}return n.loadTextureImage(t,o.source,c)}},Yu=class{constructor(t){this.parser=t,this.name=jt.EXT_TEXTURE_AVIF}loadTexture(t){let e=this.name,n=this.parser,s=n.json,r=s.textures[t];if(!r.extensions||!r.extensions[e])return null;let o=r.extensions[e],a=s.images[o.source],c=n.textureLoader;if(a.uri){let l=n.options.manager.getHandler(a.uri);l!==null&&(c=l)}return n.loadTextureImage(t,o.source,c)}},Zu=class{constructor(t){this.name=jt.EXT_MESHOPT_COMPRESSION,this.parser=t}loadBufferView(t){let e=this.parser.json,n=e.bufferViews[t];if(n.extensions&&n.extensions[this.name]){let s=n.extensions[this.name],r=this.parser.getDependency("buffer",s.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(e.extensionsRequired&&e.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){let c=s.byteOffset||0,l=s.byteLength||0,h=s.count,u=s.byteStride,d=new Uint8Array(a,c,l);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(h,u,d,s.mode,s.filter).then(function(f){return f.buffer}):o.ready.then(function(){let f=new ArrayBuffer(h*u);return o.decodeGltfBuffer(new Uint8Array(f),h,u,d,s.mode,s.filter),f})})}else return null}},Ku=class{constructor(t){this.name=jt.EXT_MESH_GPU_INSTANCING,this.parser=t}createNodeMesh(t){let e=this.parser.json,n=e.nodes[t];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let s=e.meshes[n.mesh];for(let l of s.primitives)if(l.mode!==fn.TRIANGLES&&l.mode!==fn.TRIANGLE_STRIP&&l.mode!==fn.TRIANGLE_FAN&&l.mode!==void 0)return null;let o=n.extensions[this.name].attributes,a=[],c={};for(let l in o)a.push(this.parser.getDependency("accessor",o[l]).then(h=>(c[l]=h,c[l])));return a.length<1?null:(a.push(this.parser.createNodeMesh(t)),Promise.all(a).then(l=>{let h=l.pop(),u=h.isGroup?h.children:[h],d=l[0].count,f=[];for(let m of u){let x=new Xt,g=new R,p=new ie,b=new R(1,1,1),v=new kr(m.geometry,m.material,d);for(let _=0;_<d;_++)c.TRANSLATION&&g.fromBufferAttribute(c.TRANSLATION,_),c.ROTATION&&p.fromBufferAttribute(c.ROTATION,_),c.SCALE&&b.fromBufferAttribute(c.SCALE,_),v.setMatrixAt(_,x.compose(g,p,b));for(let _ in c)if(_==="_COLOR_0"){let w=c[_];v.instanceColor=new bi(w.array,w.itemSize,w.normalized)}else _!=="TRANSLATION"&&_!=="ROTATION"&&_!=="SCALE"&&m.geometry.setAttribute(_,c[_]);pe.prototype.copy.call(v,m),this.parser.assignFinalMaterial(v),f.push(v)}return h.isGroup?(h.clear(),h.add(...f),h):f[0]}))}},Km="glTF",To=12,Xm={JSON:1313821514,BIN:5130562},$u=class{constructor(t){this.name=jt.KHR_BINARY_GLTF,this.content=null,this.body=null;let e=new DataView(t,0,To),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(t.slice(0,4))),version:e.getUint32(4,!0),length:e.getUint32(8,!0)},this.header.magic!==Km)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let s=this.header.length-To,r=new DataView(t,To),o=0;for(;o<s;){let a=r.getUint32(o,!0);o+=4;let c=r.getUint32(o,!0);if(o+=4,c===Xm.JSON){let l=new Uint8Array(t,To+o,a);this.content=n.decode(l)}else if(c===Xm.BIN){let l=To+o;this.body=t.slice(l,l+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},Ju=class{constructor(t,e){if(!e)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=jt.KHR_DRACO_MESH_COMPRESSION,this.json=t,this.dracoLoader=e,this.dracoLoader.preload()}decodePrimitive(t,e){let n=this.json,s=this.dracoLoader,r=t.extensions[this.name].bufferView,o=t.extensions[this.name].attributes,a={},c={},l={};for(let h in o){let u=ef[h]||h.toLowerCase();a[u]=o[h]}for(let h in t.attributes){let u=ef[h]||h.toLowerCase();if(o[h]!==void 0){let d=n.accessors[t.attributes[h]],f=or[d.componentType];l[u]=f.name,c[u]=d.normalized===!0}}return e.getDependency("bufferView",r).then(function(h){return new Promise(function(u,d){s.decodeDracoFile(h,function(f){for(let m in f.attributes){let x=f.attributes[m],g=c[m];g!==void 0&&(x.normalized=g)}u(f)},a,l,Ue,d)})})}},ju=class{constructor(){this.name=jt.KHR_TEXTURE_TRANSFORM}extendTexture(t,e){return(e.texCoord===void 0||e.texCoord===t.channel)&&e.offset===void 0&&e.rotation===void 0&&e.scale===void 0||(t=t.clone(),e.texCoord!==void 0&&(t.channel=e.texCoord),e.offset!==void 0&&t.offset.fromArray(e.offset),e.rotation!==void 0&&(t.rotation=e.rotation),e.scale!==void 0&&t.repeat.fromArray(e.scale),t.needsUpdate=!0),t}},Qu=class{constructor(){this.name=jt.KHR_MESH_QUANTIZATION}},$c=class extends ei{constructor(t,e,n,s){super(t,e,n,s)}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s*3+s;for(let o=0;o!==s;o++)e[o]=n[r+o];return e}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=a*2,l=a*3,h=s-e,u=(n-e)/h,d=u*u,f=d*u,m=t*l,x=m-l,g=-2*f+3*d,p=f-d,b=1-g,v=p-d+u;for(let _=0;_!==a;_++){let w=o[x+_+a],A=o[x+_+c]*h,C=o[m+_+a],P=o[m+_]*h;r[_]=b*w+v*A+g*C+p*P}return r}},fb=new ie,tf=class extends $c{interpolate_(t,e,n,s){let r=super.interpolate_(t,e,n,s);return fb.fromArray(r).normalize().toArray(r),r}},fn={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},or={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},qm={9728:_e,9729:Me,9984:Wa,9985:Xs,9986:Qi,9987:wn},Ym={33071:Ln,33648:As,10497:Mi},Ru={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},ef={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},Ii={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},db={CUBICSPLINE:void 0,LINEAR:Wi,STEP:Gi},Iu={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function pb(i){return i.DefaultMaterial===void 0&&(i.DefaultMaterial=new Ki({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:Mn})),i.DefaultMaterial}function ls(i,t,e){for(let n in e.extensions)i[n]===void 0&&(t.userData.gltfExtensions=t.userData.gltfExtensions||{},t.userData.gltfExtensions[n]=e.extensions[n])}function Vn(i,t){t.extras!==void 0&&(typeof t.extras=="object"?Object.assign(i.userData,t.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+t.extras))}function mb(i,t,e){let n=!1,s=!1,r=!1;for(let l=0,h=t.length;l<h;l++){let u=t[l];if(u.POSITION!==void 0&&(n=!0),u.NORMAL!==void 0&&(s=!0),u.COLOR_0!==void 0&&(r=!0),n&&s&&r)break}if(!n&&!s&&!r)return Promise.resolve(i);let o=[],a=[],c=[];for(let l=0,h=t.length;l<h;l++){let u=t[l];if(n){let d=u.POSITION!==void 0?e.getDependency("accessor",u.POSITION):i.attributes.position;o.push(d)}if(s){let d=u.NORMAL!==void 0?e.getDependency("accessor",u.NORMAL):i.attributes.normal;a.push(d)}if(r){let d=u.COLOR_0!==void 0?e.getDependency("accessor",u.COLOR_0):i.attributes.color;c.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(c)]).then(function(l){let h=l[0],u=l[1],d=l[2];return n&&(i.morphAttributes.position=h),s&&(i.morphAttributes.normal=u),r&&(i.morphAttributes.color=d),i.morphTargetsRelative=!0,i})}function gb(i,t){if(i.updateMorphTargets(),t.weights!==void 0)for(let e=0,n=t.weights.length;e<n;e++)i.morphTargetInfluences[e]=t.weights[e];if(t.extras&&Array.isArray(t.extras.targetNames)){let e=t.extras.targetNames;if(i.morphTargetInfluences.length===e.length){i.morphTargetDictionary={};for(let n=0,s=e.length;n<s;n++)i.morphTargetDictionary[e[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function xb(i){let t,e=i.extensions&&i.extensions[jt.KHR_DRACO_MESH_COMPRESSION];if(e?t="draco:"+e.bufferView+":"+e.indices+":"+Pu(e.attributes):t=i.indices+":"+Pu(i.attributes)+":"+i.mode,i.targets!==void 0)for(let n=0,s=i.targets.length;n<s;n++)t+=":"+Pu(i.targets[n]);return t}function Pu(i){let t="",e=Object.keys(i).sort();for(let n=0,s=e.length;n<s;n++)t+=e[n]+":"+i[e[n]]+";";return t}function nf(i){switch(i){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function _b(i){return i.search(/\.jpe?g($|\?)/i)>0||i.search(/^data\:image\/jpeg/)===0?"image/jpeg":i.search(/\.webp($|\?)/i)>0||i.search(/^data\:image\/webp/)===0?"image/webp":i.search(/\.ktx2($|\?)/i)>0||i.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}var vb=new Xt,sf=class{constructor(t={},e={}){this.json=t,this.extensions={},this.plugins={},this.options=e,this.cache=new ub,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,s=-1,r=!1,o=-1;if(typeof navigator<"u"){let a=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(a)===!0;let c=a.match(/Version\/(\d+)/);s=n&&c?parseInt(c[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&s<17||r&&o<98?this.textureLoader=new $r(this.options.manager):this.textureLoader=new eo(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Ws(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(t){this.extensions=t}setPlugins(t){this.plugins=t}parse(t,e){let n=this,s=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(o){let a={scene:o[0][s.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:s.asset,parser:n,userData:{}};return ls(r,a,s),Vn(a,s),Promise.all(n._invokeAll(function(c){return c.afterRoot&&c.afterRoot(a)})).then(function(){for(let c of a.scenes)c.updateMatrixWorld();t(a)})}).catch(e)}_markDefs(){let t=this.json.nodes||[],e=this.json.skins||[],n=this.json.meshes||[];for(let s=0,r=e.length;s<r;s++){let o=e[s].joints;for(let a=0,c=o.length;a<c;a++)t[o[a]].isBone=!0}for(let s=0,r=t.length;s<r;s++){let o=t[s];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(n[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(t,e){e!==void 0&&(t.refs[e]===void 0&&(t.refs[e]=t.uses[e]=0),t.refs[e]++)}_getNodeRef(t,e,n){if(t.refs[e]<=1)return n;let s=n.clone(),r=(o,a)=>{let c=this.associations.get(o);c!=null&&this.associations.set(a,c);for(let[l,h]of o.children.entries())r(h,a.children[l])};return r(n,s),s.name+="_instance_"+t.uses[e]++,s}_invokeOne(t){let e=Object.values(this.plugins);e.push(this);for(let n=0;n<e.length;n++){let s=t(e[n]);if(s)return s}return null}_invokeAll(t){let e=Object.values(this.plugins);e.unshift(this);let n=[];for(let s=0;s<e.length;s++){let r=t(e[s]);r&&n.push(r)}return n}getDependency(t,e){let n=t+":"+e,s=this.cache.get(n);if(!s){switch(t){case"scene":s=this.loadScene(e);break;case"node":s=this._invokeOne(function(r){return r.loadNode&&r.loadNode(e)});break;case"mesh":s=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(e)});break;case"accessor":s=this.loadAccessor(e);break;case"bufferView":s=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(e)});break;case"buffer":s=this.loadBuffer(e);break;case"material":s=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(e)});break;case"texture":s=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(e)});break;case"skin":s=this.loadSkin(e);break;case"animation":s=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(e)});break;case"camera":s=this.loadCamera(e);break;default:if(s=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(t,e)}),!s)throw new Error("Unknown type: "+t);break}this.cache.add(n,s)}return s}getDependencies(t){let e=this.cache.get(t);if(!e){let n=this,s=this.json[t+(t==="mesh"?"es":"s")]||[];e=Promise.all(s.map(function(r,o){return n.getDependency(t,o)})),this.cache.add(t,e)}return e}loadBuffer(t){let e=this.json.buffers[t],n=this.fileLoader;if(e.type&&e.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+e.type+" buffer type is not supported.");if(e.uri===void 0&&t===0)return Promise.resolve(this.extensions[jt.KHR_BINARY_GLTF].body);let s=this.options;return new Promise(function(r,o){n.load(si.resolveURL(e.uri,s.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+e.uri+'".'))})})}loadBufferView(t){let e=this.json.bufferViews[t];return this.getDependency("buffer",e.buffer).then(function(n){let s=e.byteLength||0,r=e.byteOffset||0;return n.slice(r,r+s)})}loadAccessor(t){let e=this,n=this.json,s=this.json.accessors[t];if(s.bufferView===void 0&&s.sparse===void 0){let o=Ru[s.type],a=or[s.componentType],c=s.normalized===!0,l=new a(s.count*o);return Promise.resolve(new se(l,o,c))}let r=[];return s.bufferView!==void 0?r.push(this.getDependency("bufferView",s.bufferView)):r.push(null),s.sparse!==void 0&&(r.push(this.getDependency("bufferView",s.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",s.sparse.values.bufferView))),Promise.all(r).then(function(o){let a=o[0],c=Ru[s.type],l=or[s.componentType],h=l.BYTES_PER_ELEMENT,u=h*c,d=s.byteOffset||0,f=s.bufferView!==void 0?n.bufferViews[s.bufferView].byteStride:void 0,m=s.normalized===!0,x,g;if(f&&f!==u){let p=Math.floor(d/f),b="InterleavedBuffer:"+s.bufferView+":"+s.componentType+":"+p+":"+s.count,v=e.cache.get(b);v||(x=new l(a,p*f,s.count*f/h),v=new ks(x,f/h),e.cache.add(b,v)),g=new Us(v,c,d%f/h,m)}else a===null?x=new l(s.count*c):x=new l(a,d,s.count*c),g=new se(x,c,m);if(s.sparse!==void 0){let p=Ru.SCALAR,b=or[s.sparse.indices.componentType],v=s.sparse.indices.byteOffset||0,_=s.sparse.values.byteOffset||0,w=new b(o[1],v,s.sparse.count*p),A=new l(o[2],_,s.sparse.count*c);a!==null&&(g=new se(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let C=0,P=w.length;C<P;C++){let S=w[C];if(g.setX(S,A[C*c]),c>=2&&g.setY(S,A[C*c+1]),c>=3&&g.setZ(S,A[C*c+2]),c>=4&&g.setW(S,A[C*c+3]),c>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=m}return g})}loadTexture(t){let e=this.json,n=this.options,r=e.textures[t].source,o=e.images[r],a=this.textureLoader;if(o.uri){let c=n.manager.getHandler(o.uri);c!==null&&(a=c)}return this.loadTextureImage(t,r,a)}loadTextureImage(t,e,n){let s=this,r=this.json,o=r.textures[t],a=r.images[e],c=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[c])return this.textureCache[c];let l=this.loadImageSource(e,n).then(function(h){h.flipY=!1,h.name=o.name||a.name||"",h.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(h.name=a.uri);let d=(r.samplers||{})[o.sampler]||{};return h.magFilter=qm[d.magFilter]||Me,h.minFilter=qm[d.minFilter]||wn,h.wrapS=Ym[d.wrapS]||Mi,h.wrapT=Ym[d.wrapT]||Mi,h.generateMipmaps=!h.isCompressedTexture&&h.minFilter!==_e&&h.minFilter!==Me,s.associations.set(h,{textures:t}),h}).catch(function(){return null});return this.textureCache[c]=l,l}loadImageSource(t,e){let n=this,s=this.json,r=this.options;if(this.sourceCache[t]!==void 0)return this.sourceCache[t].then(u=>u.clone());let o=s.images[t],a=self.URL||self.webkitURL,c=o.uri||"",l=!1;if(o.bufferView!==void 0)c=n.getDependency("bufferView",o.bufferView).then(function(u){l=!0;let d=new Blob([u],{type:o.mimeType});return c=a.createObjectURL(d),c});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+t+" is missing URI and bufferView");let h=Promise.resolve(c).then(function(u){return new Promise(function(d,f){let m=d;e.isImageBitmapLoader===!0&&(m=function(x){let g=new De(x);g.needsUpdate=!0,d(g)}),e.load(si.resolveURL(u,r.path),m,void 0,f)})}).then(function(u){return l===!0&&a.revokeObjectURL(c),Vn(u,o),u.userData.mimeType=o.mimeType||_b(o.uri),u}).catch(function(u){throw console.error("THREE.GLTFLoader: Couldn't load texture",c),u});return this.sourceCache[t]=h,h}assignTexture(t,e,n,s){let r=this;return this.getDependency("texture",n.index).then(function(o){if(!o)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(o=o.clone(),o.channel=n.texCoord),r.extensions[jt.KHR_TEXTURE_TRANSFORM]){let a=n.extensions!==void 0?n.extensions[jt.KHR_TEXTURE_TRANSFORM]:void 0;if(a){let c=r.associations.get(o);o=r.extensions[jt.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,c)}}return s!==void 0&&(o.colorSpace=s),t[e]=o,o})}assignFinalMaterial(t){let e=t.geometry,n=t.material,s=e.attributes.tangent===void 0,r=e.attributes.color!==void 0,o=e.attributes.normal===void 0;if(t.isPoints){let a="PointsMaterial:"+n.uuid,c=this.cache.get(a);c||(c=new Bs,Ge.prototype.copy.call(c,n),c.color.copy(n.color),c.map=n.map,c.sizeAttenuation=!1,this.cache.add(a,c)),n=c}else if(t.isLine){let a="LineBasicMaterial:"+n.uuid,c=this.cache.get(a);c||(c=new Os,Ge.prototype.copy.call(c,n),c.color.copy(n.color),c.map=n.map,this.cache.add(a,c)),n=c}if(s||r||o){let a="ClonedMaterial:"+n.uuid+":";s&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let c=this.cache.get(a);c||(c=n.clone(),r&&(c.vertexColors=!0),o&&(c.flatShading=!0),s&&(c.normalScale&&(c.normalScale.y*=-1),c.clearcoatNormalScale&&(c.clearcoatNormalScale.y*=-1)),this.cache.add(a,c),this.associations.set(c,this.associations.get(n))),n=c}t.material=n}getMaterialType(){return Ki}loadMaterial(t){let e=this,n=this.json,s=this.extensions,r=n.materials[t],o,a={},c=r.extensions||{},l=[];if(c[jt.KHR_MATERIALS_UNLIT]){let u=s[jt.KHR_MATERIALS_UNLIT];o=u.getMaterialType(),l.push(u.extendParams(a,r,e))}else{let u=r.pbrMetallicRoughness||{};if(a.color=new zt(1,1,1),a.opacity=1,Array.isArray(u.baseColorFactor)){let d=u.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],Ue),a.opacity=d[3]}u.baseColorTexture!==void 0&&l.push(e.assignTexture(a,"map",u.baseColorTexture,Ae)),a.metalness=u.metallicFactor!==void 0?u.metallicFactor:1,a.roughness=u.roughnessFactor!==void 0?u.roughnessFactor:1,u.metallicRoughnessTexture!==void 0&&(l.push(e.assignTexture(a,"metalnessMap",u.metallicRoughnessTexture)),l.push(e.assignTexture(a,"roughnessMap",u.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(t)}),l.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(t,a)})))}r.doubleSided===!0&&(a.side=hn);let h=r.alphaMode||Iu.OPAQUE;if(h===Iu.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,h===Iu.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==bn&&(l.push(e.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new ut(1,1),r.normalTexture.scale!==void 0)){let u=r.normalTexture.scale;a.normalScale.set(u,u)}if(r.occlusionTexture!==void 0&&o!==bn&&(l.push(e.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==bn){let u=r.emissiveFactor;a.emissive=new zt().setRGB(u[0],u[1],u[2],Ue)}return r.emissiveTexture!==void 0&&o!==bn&&l.push(e.assignTexture(a,"emissiveMap",r.emissiveTexture,Ae)),Promise.all(l).then(function(){let u=new o(a);return r.name&&(u.name=r.name),Vn(u,r),e.associations.set(u,{materials:t}),r.extensions&&ls(s,u,r),u})}createUniqueName(t){let e=ue.sanitizeNodeName(t||"");return e in this.nodeNamesUsed?e+"_"+ ++this.nodeNamesUsed[e]:(this.nodeNamesUsed[e]=0,e)}loadGeometries(t){let e=this,n=this.extensions,s=this.primitiveCache;function r(a){return n[jt.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,e).then(function(c){return Zm(c,a,e)})}let o=[];for(let a=0,c=t.length;a<c;a++){let l=t[a],h=xb(l),u=s[h];if(u)o.push(u.promise);else{let d;l.extensions&&l.extensions[jt.KHR_DRACO_MESH_COMPRESSION]?d=r(l):d=Zm(new Se,l,e),s[h]={primitive:l,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(t){let e=this,n=this.json,s=this.extensions,r=n.meshes[t],o=r.primitives,a=[];for(let c=0,l=o.length;c<l;c++){let h=o[c].material===void 0?pb(this.cache):this.getDependency("material",o[c].material);a.push(h)}return a.push(e.loadGeometries(o)),Promise.all(a).then(function(c){let l=c.slice(0,c.length-1),h=c[c.length-1],u=[];for(let f=0,m=h.length;f<m;f++){let x=h[f],g=o[f],p,b=l[f];if(g.mode===fn.TRIANGLES||g.mode===fn.TRIANGLE_STRIP||g.mode===fn.TRIANGLE_FAN||g.mode===void 0)p=r.isSkinnedMesh===!0?new Pr(x,b):new ve(x,b),p.isSkinnedMesh===!0&&p.normalizeSkinWeights(),g.mode===fn.TRIANGLE_STRIP?p.geometry=Cu(p.geometry,ao):g.mode===fn.TRIANGLE_FAN&&(p.geometry=Cu(p.geometry,Ks));else if(g.mode===fn.LINES)p=new Ur(x,b);else if(g.mode===fn.LINE_STRIP)p=new Yi(x,b);else if(g.mode===fn.LINE_LOOP)p=new Nr(x,b);else if(g.mode===fn.POINTS)p=new Fr(x,b);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(p.geometry.morphAttributes).length>0&&gb(p,r),p.name=e.createUniqueName(r.name||"mesh_"+t),Vn(p,r),g.extensions&&ls(s,p,g),e.assignFinalMaterial(p),u.push(p)}for(let f=0,m=u.length;f<m;f++)e.associations.set(u[f],{meshes:t,primitives:f});if(u.length===1)return r.extensions&&ls(s,u[0],r),u[0];let d=new yn;r.extensions&&ls(s,d,r),e.associations.set(d,{meshes:t});for(let f=0,m=u.length;f<m;f++)d.add(u[f]);return d})}loadCamera(t){let e,n=this.json.cameras[t],s=n[n.type];if(!s){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?e=new Le(ct.radToDeg(s.yfov),s.aspectRatio||1,s.znear||1,s.zfar||2e6):n.type==="orthographic"&&(e=new Sn(-s.xmag,s.xmag,s.ymag,-s.ymag,s.znear,s.zfar)),n.name&&(e.name=this.createUniqueName(n.name)),Vn(e,n),Promise.resolve(e)}loadSkin(t){let e=this.json.skins[t],n=[];for(let s=0,r=e.joints.length;s<r;s++)n.push(this._loadNodeShallow(e.joints[s]));return e.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",e.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(s){let r=s.pop(),o=s,a=[],c=[];for(let l=0,h=o.length;l<h;l++){let u=o[l];if(u){a.push(u);let d=new Xt;r!==null&&d.fromArray(r.array,l*16),c.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',e.joints[l])}return new Dr(a,c)})}loadAnimation(t){let e=this.json,n=this,s=e.animations[t],r=s.name?s.name:"animation_"+t,o=[],a=[],c=[],l=[],h=[];for(let u=0,d=s.channels.length;u<d;u++){let f=s.channels[u],m=s.samplers[f.sampler],x=f.target,g=x.node,p=s.parameters!==void 0?s.parameters[m.input]:m.input,b=s.parameters!==void 0?s.parameters[m.output]:m.output;x.node!==void 0&&(o.push(this.getDependency("node",g)),a.push(this.getDependency("accessor",p)),c.push(this.getDependency("accessor",b)),l.push(m),h.push(x))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(c),Promise.all(l),Promise.all(h)]).then(function(u){let d=u[0],f=u[1],m=u[2],x=u[3],g=u[4],p=[];for(let v=0,_=d.length;v<_;v++){let w=d[v],A=f[v],C=m[v],P=x[v],S=g[v];if(w===void 0)continue;w.updateMatrix&&w.updateMatrix();let y=n._createAnimationTracks(w,A,C,P,S);if(y)for(let E=0;E<y.length;E++)p.push(y[E])}let b=new Kr(r,void 0,p);return Vn(b,s),b})}createNodeMesh(t){let e=this.json,n=this,s=e.nodes[t];return s.mesh===void 0?null:n.getDependency("mesh",s.mesh).then(function(r){let o=n._getNodeRef(n.meshCache,s.mesh,r);return s.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let c=0,l=s.weights.length;c<l;c++)a.morphTargetInfluences[c]=s.weights[c]}),o})}loadNode(t){let e=this.json,n=this,s=e.nodes[t],r=n._loadNodeShallow(t),o=[],a=s.children||[];for(let l=0,h=a.length;l<h;l++)o.push(n.getDependency("node",a[l]));let c=s.skin===void 0?Promise.resolve(null):n.getDependency("skin",s.skin);return Promise.all([r,Promise.all(o),c]).then(function(l){let h=l[0],u=l[1],d=l[2];d!==null&&h.traverse(function(f){f.isSkinnedMesh&&f.bind(d,vb)});for(let f=0,m=u.length;f<m;f++)h.add(u[f]);return h})}_loadNodeShallow(t){let e=this.json,n=this.extensions,s=this;if(this.nodeCache[t]!==void 0)return this.nodeCache[t];let r=e.nodes[t],o=r.name?s.createUniqueName(r.name):"",a=[],c=s._invokeOne(function(l){return l.createNodeMesh&&l.createNodeMesh(t)});return c&&a.push(c),r.camera!==void 0&&a.push(s.getDependency("camera",r.camera).then(function(l){return s._getNodeRef(s.cameraCache,r.camera,l)})),s._invokeAll(function(l){return l.createNodeAttachment&&l.createNodeAttachment(t)}).forEach(function(l){a.push(l)}),this.nodeCache[t]=Promise.all(a).then(function(l){let h;if(r.isBone===!0?h=new Ns:l.length>1?h=new yn:l.length===1?h=l[0]:h=new pe,h!==l[0])for(let u=0,d=l.length;u<d;u++)h.add(l[u]);if(r.name&&(h.userData.name=r.name,h.name=o),Vn(h,r),r.extensions&&ls(n,h,r),r.matrix!==void 0){let u=new Xt;u.fromArray(r.matrix),h.applyMatrix4(u)}else r.translation!==void 0&&h.position.fromArray(r.translation),r.rotation!==void 0&&h.quaternion.fromArray(r.rotation),r.scale!==void 0&&h.scale.fromArray(r.scale);if(!s.associations.has(h))s.associations.set(h,{});else if(r.mesh!==void 0&&s.meshCache.refs[r.mesh]>1){let u=s.associations.get(h);s.associations.set(h,{...u})}return s.associations.get(h).nodes=t,h}),this.nodeCache[t]}loadScene(t){let e=this.extensions,n=this.json.scenes[t],s=this,r=new yn;n.name&&(r.name=s.createUniqueName(n.name)),Vn(r,n),n.extensions&&ls(e,r,n);let o=n.nodes||[],a=[];for(let c=0,l=o.length;c<l;c++)a.push(s.getDependency("node",o[c]));return Promise.all(a).then(function(c){for(let h=0,u=c.length;h<u;h++)r.add(c[h]);let l=h=>{let u=new Map;for(let[d,f]of s.associations)(d instanceof Ge||d instanceof De)&&u.set(d,f);return h.traverse(d=>{let f=s.associations.get(d);f!=null&&u.set(d,f)}),u};return s.associations=l(r),r})}_createAnimationTracks(t,e,n,s,r){let o=[],a=t.name?t.name:t.uuid,c=[];Ii[r.path]===Ii.weights?t.traverse(function(d){d.morphTargetInfluences&&c.push(d.name?d.name:d.uuid)}):c.push(a);let l;switch(Ii[r.path]){case Ii.weights:l=kn;break;case Ii.rotation:l=Un;break;case Ii.translation:case Ii.scale:l=Nn;break;default:n.itemSize===1?l=kn:l=Nn;break}let h=s.interpolation!==void 0?db[s.interpolation]:Wi,u=this._getArrayFromAccessor(n);for(let d=0,f=c.length;d<f;d++){let m=new l(c[d]+"."+Ii[r.path],e.array,u,h);s.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(m),o.push(m)}return o}_getArrayFromAccessor(t){let e=t.array;if(t.normalized){let n=nf(e.constructor),s=new Float32Array(e.length);for(let r=0,o=e.length;r<o;r++)s[r]=e[r]*n;e=s}return e}_createCubicSplineTrackInterpolant(t){t.createInterpolant=function(n){let s=this instanceof Un?tf:$c;return new s(this.times,this.values,this.getValueSize()/3,n)},t.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function yb(i,t,e){let n=t.attributes,s=new nn;if(n.POSITION!==void 0){let a=e.json.accessors[n.POSITION],c=a.min,l=a.max;if(c!==void 0&&l!==void 0){if(s.set(new R(c[0],c[1],c[2]),new R(l[0],l[1],l[2])),a.normalized){let h=nf(or[a.componentType]);s.min.multiplyScalar(h),s.max.multiplyScalar(h)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let r=t.targets;if(r!==void 0){let a=new R,c=new R;for(let l=0,h=r.length;l<h;l++){let u=r[l];if(u.POSITION!==void 0){let d=e.json.accessors[u.POSITION],f=d.min,m=d.max;if(f!==void 0&&m!==void 0){if(c.setX(Math.max(Math.abs(f[0]),Math.abs(m[0]))),c.setY(Math.max(Math.abs(f[1]),Math.abs(m[1]))),c.setZ(Math.max(Math.abs(f[2]),Math.abs(m[2]))),d.normalized){let x=nf(or[d.componentType]);c.multiplyScalar(x)}a.max(c)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}s.expandByVector(a)}i.boundingBox=s;let o=new Ye;s.getCenter(o.center),o.radius=s.min.distanceTo(s.max)/2,i.boundingSphere=o}function Zm(i,t,e){let n=t.attributes,s=[];function r(o,a){return e.getDependency("accessor",o).then(function(c){i.setAttribute(a,c)})}for(let o in n){let a=ef[o]||o.toLowerCase();a in i.attributes||s.push(r(n[o],a))}if(t.indices!==void 0&&!i.index){let o=e.getDependency("accessor",t.indices).then(function(a){i.setIndex(a)});s.push(o)}return te.workingColorSpace!==Ue&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${te.workingColorSpace}" not supported.`),Vn(i,t),yb(i,t,e),Promise.all(s).then(function(){return t.targets!==void 0?mb(i,t.targets,e):i})}var En=(i,t,e)=>ct.lerp(i,t,ct.clamp(e,0,1));function Jc(i,t,e,n=0){if(!(t>0&&t<1&&e>n&&e<1))return En(n,1,i);if(i<=t){let s=i/t;return En(n,e,s*(.82+.18*s))}return En(e,1,(i-t)/(1-t))}function mE(i,t,e){let n=t.atkT,s=re[i].impact,r=e.impactPhase;if(i==="atk5")return Jc(n,s,r,t.atkStartHeight>0?.35:0);if(i==="atk3"){if(n<=s)return Jc(n,s,r);let u=rr.atk3.cancelAt;return n<u?En(r,.87,(n-s)/(u-s)):En(.87,1,(n-u)/(1-u))}let o=e.hoverEnd+.02,a=o+.02;if(t.atk==="atk4"){if(n<=s)return Jc(n,s,r);let u=rr.atk4.cancelAt;return n<u?En(r,o,(n-s)/(u-s)):En(o,a,(n-u)/(1-u))}let{fallStart:c,contact:l}=sr,h=t.comboWindow;return h>c?En(a,.66,(.38-h)/(.38-c)):h>l?En(.66,.74,(c-h)/(c-l)):En(.74,1,1-h/l)}function Cn(i,t){if(i<=t[0][0])return t[0][1];for(let e=1;e<t.length;e++){let[n,s]=t[e-1],[r,o]=t[e];if(i<=r)return En(s,o,(i-n)/(r-n))}return t.at(-1)[1]}var Mb=22/28,bb=[[0,0],[.11,6],[Ri.roll[0],11],[.37,17],[.58,22.5],[Ri.roll[1],28],[.83,33],[.9,42],[1,50]],gE=i=>Cn(i,bb)/50;function xE(i,t,e){let n=Be[i],s=e.impactPhase,[r,o]=n.contacts;return i==="power1"?Cn(t,[[0,0],[r/n.dur,s],[o/n.dur,16/26],[1,1]]):i==="power2"?Cn(t,[[0,0],[r/n.dur,s],[n.cancelAt,18/25],[1,1]]):Cn(t,[[0,0],[er/n.dur,s],[1,Mb]])}function Sb(i,t,e,n){let s=i==="boxing_jab";return Cn(t,[[0,0],[e*.46,s?6/17:1.5/11],[e*.66,s?9/17:3/11],[e*.84,s?10.55/17:4.55/11],[e,n],[e+.055,n],[e+.16,s?14/17:8/11],[e+.36,1],[1,1]])}function _E(i,t,e){let{strikes:n,split:s}=t,[r,o,a]=n.map(h=>h.at);if(i<s){let h=e.boxing_jab.impactPhase,u=f=>[[f-.155,9/17],[f-.088,10/17],[f,h],[f+.036,h],[f+.105,14/17],[f+.18,1]];return{clip:"boxing_jab",u:i<r+.2?Cn(i,[[0,0],[r-.39,6/17],...u(r)]):Cn(i,[[o-.24,6/17],...u(o)]),blend:.06}}let c=e.boxing_cross.impactPhase;return{clip:"boxing_cross",u:Cn(i,[[s,0],[a-.32,1/11],[a-.19,3/11],[a-.09,4.35/11],[a,c],[a+.04,c],[a+.18,1]]),blend:.06}}function vE(i,t){let{u:e,impact:n,entry:s,contacts:r}=i;if(i.clip==="boxing_low_tail")return _m(e);if(n&&(i.clip==="boxing_jab"||i.clip==="boxing_cross"))return Sb(i.clip,e,n,t.impactPhase);if(n)return Jc(e,n,t.impactPhase,s);if(!r)return e;let o={boxing_spin_combo:[t.shoulder,t.hook,t.tail],iron_bash_slap:[t.bash,t.slap],surf_slam_burst:[t.slam,t.gather,t.burst],hydro_pump:[t.roar,t.blast,t.blast+.02,t.blast+.04]}[i.clip];return o?Cn(e,[[0,0],...o.map((a,c)=>[r[c].at,a]),[1,1]]):e}function yE({clip:i,u:t}){return i==="shell_01_sweep_retract"?ct.smoothstep(t,.71,.98):i==="shell_02_belly_spin"?1:i==="shell_03_inverted_ascent"?1-ct.smoothstep(t,0,.34):i==="boxing_roll"?ct.smoothstep(t,.18,.36)*(1-ct.smoothstep(t,.66,.9)):0}var{clamp:wb,smoothstep:dn}=ct,ui=(i,t,e,n,s)=>dn(i,t,e)*(1-dn(i,n,s));function wE(i,t,e,n,s=1/0,r){let o=i.material.userData.extra,{clip:a,u:c=0,beat:l=0}=t,h=/^(idle|walk|reverse|side|guardwalk|tired|barrage_march)/.test(a),u=(e+(n?1.71:.43))%3.93,d=.5+.5*Math.sin(e*3.87),f=0,m=1,x=h?0:.46,g=0,p=0;if(t.lookAt){let{x:_,z:w}=t.lookAt;g=wb(Math.atan2(_,w)-(t.lookYaw??0)*.55,-1,1)}if(h)m-=ui(u,0,.065,.099,.203),x=n?.13+.1*d:0,l>0&&(f=.41*l,m=1-.22*l,x+=.72*l),a==="tired"&&(f=.33+.38*d,m*=.63);else if(a==="drink")m=1-ui(c,.14,.37,.67,.82),f=.56*ui(c,.18,.32,.7,.84);else if(a==="stun"||a==="down"||a==="hit"||a==="hitHard"){let w=a==="down"?1-dn(t.fallTime??0,.74,.94):a==="stun"||a==="down"?1-dn(c,.73,.98):1-dn(c,.33,.88);m=1-w*(a==="stun"?1-.24*d:1),f=w*(.27+.58*(1-dn(c,.1,.52))+.13*d),x=.85*w}else m=.83+.14*l,x=.57+.41*l,f=.09+.6*l;if(n?.growing){let _=ui(n.clock.time,2.94,3.34,4.24,4.96);m=.55+.45*_,x=.45+.55*_,f=_*(.96+.04*Math.sin(e*23))}if(a==="hydro_pump"){let{time:_=0,move:w}=n?.clock??{},A=n?.flood?w.deluge.stop:n?.hydro?.stop,C=ui(c,.07,.25,.37,.49);if(f=.16*C+.93*ui(c,.31,.444,.65,.79),p=.9*ui(c,.39,.52,.63,.74),!r&&A!=null){let P=ui(_,w.impact-.94,w.impact-.08,A,A+.29);p=ui(_,w.impact-.57,w.impact,A,A+.18),f=Math.max(P,f)*(1-dn(_,A,A+.39))}m=.88-.36*C+.16*p,x=.76+.24*p}if(r&&(!r.won||r.finish<.29)){let _=dn(r.release,-1.42,-.57),w=dn(r.release,-.24,.04);p=n?_*(.46+.54*w):0,f=(.16+.84*_)*(.96+.04*Math.sin(e*20)),m=.61+.39*_-.21*w+.07*Math.sin(e*9),x=.74+.26*_,!n&&!r.won&&r.finish>=.29&&(m*=1-dn(r.finish,.29,.29+.065),f*=1-.69*dn(r.finish,.29,.61))}if(s<.28){let _=1-dn(s,.061,.28);m*=1-_,x=Math.max(x,_),f=Math.max(f,.63*_)}let b=i.userData.lip?1-i.morphTargetInfluences[0]:1;o.uFace.value.set(f*b,m,x*b,g),o.uStream.value=p*b;let v=i.userData.lip?1:0;i.morphTargetInfluences[v]=f*b,i.morphTargetInfluences[v+1]=x*b}var $m=`
  varying float vThroat;
  vec3 expressiveFace(vec3 col,vec3 p,float px,float key){
    float x=abs(p.x-(uGiant?0.:.005));
    if(vThroat>.5){
      float f=vThroat-1.;
      float w=x/(uGiant?.083:.122);
      vec3 tissue=mix(vec3(.095,.032,.062),vec3(.36,.072,.115),smoothstep(.3,.9,f));
      if(f>.63+.21*w*w&&w<.92)tissue=vec3(.76,.21,.26);
      float pool=(1.-smoothstep(.05,.86,w))*sin(f*3.14159);
      tissue=mix(tissue,mix(vec3(.08,.49,.95),vec3(.82,1.,1.),pool),uStream*(.30+.70*pool));
      if(abs(w-.74)<.11*(1.-f*3.9))tissue=vec3(.98,.93,.81);
      return tissue;
    }
    // Measure the same eye wedge on each bind mesh. Never draw a pupil
    // outside the upper lid, even at the extreme end of a sideways glance.
    if(p.z<(uGiant?.234:.257))return col;
    float scale=uGiant?.652:1.;
    vec2 pt=vec2((x-(uGiant?.036:.048))/scale,(p.y-(uGiant?.638:.871))/scale);
    float s=pt.x/.074;
    if(s<-.25||s>1.20||pt.y<-.013||pt.y>.071)return col;
    float open=uFace.y,stress=uFace.z;
    float angle=clamp(s,0.,1.);
    float base=.001+.005*angle*angle+.010*(1.-open);
    float lid=base+open*(.017+.026*angle-.011*stress*(1.-angle));
    float brow=lid+.002+.007*(1.-stress)-.003*stress*(1.-angle);
    float thickness=max(.0031,.29*px/scale);
    vec3 ink=vec3(.075,.093,.16);
    float socket=1.-smoothstep(.94,1.16,length(vec2((s-.49)*1.50,(pt.y-.024)*22.)));
    vec3 skin=(uGiant?vec3(.38,.40,.62):vec3(.43,.61,.81))*(.9+.18*key);
    if(!uToon)skin*=vec3(.46,.57,.66);
    col=mix(col,skin,socket);
    if(s>-.08&&s<1.03&&abs(pt.y-brow)<thickness+.0025*stress)return ink;
    if(s<0.||s>1.)return col;
    if(abs(pt.y-lid)<thickness||abs(pt.y-base)<thickness*.58)return ink;
    if(pt.y<=base||pt.y>lid)return col;
    vec2 iris=pt-vec2(.030+sign(p.x)*.012*uFace.w,.012+.004*stress);
    if(length(iris-vec2(-.004,.005))<.0046)return vec3(1.);
    if(length(iris*vec2(1.,.83))<.014)return uGiant?vec3(.59,.055,.15):vec3(.18,.057,.043);
    return uGiant?vec3(1.,.82,.63):vec3(1.,.98,.93);
  }
`;var jc={ink:"1a110f",warm:"381e14",dark:"4a210e",seam:"5c3016",charcoal:"342e34",bark:"6a3212",ochre:"8a4a1c",umber:"ba5e14",amber:"e48a18",gold:"f6b420",yellow:"ffd32c",light:"ffe85c",shine:"fff5a2",cheekShade:"a61a16",cheek:"e02e20",blush:"fa6048",white:"fffdf2"};function rf(i,t){return Object.entries(t).map(([e,n])=>{let s=n.match(/../g).map(r=>parseInt(r,16)+".0");return"const vec3 "+i+"_"+e+" = vec3("+s.join(",")+")/255.0;"}).join(`
`)}var of=rf("ink",jc),Jm=of+`
  // The cells are painted from the upper left. Turning in world space must
  // not move a specular spot across the forehead or change the local yellow.
  float spriteLight(vec3 n) {
    return .77*n.y-.29*n.x+.23*n.z;
  }

  vec3 spriteFill(vec3 c, float k, bool clean) {
    vec3 result=ink_yellow;
    if (!clean && min(min(c.r,c.g),c.b)>.72) result=ink_white;
    else if (!clean && c.r<.28 && c.g<.24 && c.b<.24)
      result=ink_ink;
    else if (!clean && c.r>.70 && c.g<.48 && c.r>1.75*c.g)
      result=k<-.10 ? ink_cheekShade : ink_cheek;
    else if (!clean && c.g<.52 && c.r<.72)
      result=k<-.05 ? ink_dark : k<.40 ? ink_bark : ink_ochre;
    else if (k<-.60) result=ink_umber;
    else if (k<-.35) result=ink_amber;
    else if (k<-.12) result=ink_gold;
    return result;
  }`;var Qc={ink:"172031",navy:"293653",deepBlue:"37507a",shade:"4d6a96",mid:"6489bb",skin:"7aa2ce",sky:"a5c6e0",seam:"412d25",bark:"60412f",umber:"815538",shell:"a5734e",ochre:"c99965",sand:"ad8e64",tan:"d4b888",belly:"efd59d",cream:"ffe6af",steel:"535c65",pewter:"849096",silver:"abb8ba",rim:"d6dfd9",ivory:"fff8df"},af=rf("bt",Qc)+`
  vec3 blastoiseLine(vec3 c){
    return c.r>c.b+.12 && c.r>c.g+.05 ? bt_seam : bt_ink;
  }`,jm=af+`
  uniform bool uSpriteInk;
  vec3 blastoiseFill(vec3 srgb,vec3 viewNormal){
    vec3 c=255.*srgb;
    float k=(c.r+c.g+c.b)/3.;
    if(k<65.)return bt_ink;
    if(k>245.)return bt_ivory;
    float l=dot(viewNormal,vec3(-.36,.72,.59));
    if(c.b-c.r>13. && c.b-c.g>6.){
      float z=.55*c.g+.45*c.b+21.*(l-.5);
      return z<65.?bt_navy:z<92.?bt_deepBlue:z<132.?bt_shade:
             z<162.?bt_mid:z<202.?bt_skin:bt_sky;
    }
    if(c.r-c.b>25. && c.r-c.g>8.){
      if((c.g-c.b>c.r-1.04*c.g && c.r>167.) || c.r>211.){
        float z=.44*c.r+.56*c.g+17.*(l-.5);
        return z<164.?bt_sand:z<200.?bt_tan:z<236.?bt_belly:bt_cream;
      }
      float z=.68*c.r+.32*c.g+22.*(l-.5);
      return z<80.?bt_seam:z<101.?bt_bark:z<131.?bt_umber:z<171.?bt_shell:bt_ochre;
    }
    float v=k+24.*(l-.6);
    return v<71.?bt_ink:v<107.?bt_steel:v<156.?bt_pewter:
           v<201.?bt_silver:v<240.?bt_rim:bt_ivory;
  }

  bool brownScute(vec3 c){
    return all(equal(c,bt_bark))||all(equal(c,bt_umber))||
           all(equal(c,bt_shell))||all(equal(c,bt_ochre));
  }`;function IE(i){let t=i.geometry,e=t.attributes.position,n=new R(0,.495,-.049),s=i.skeleton.bones.find(f=>f.name==="j41"),r=s.quaternion.clone().invert(),o=i.skeleton.boneInverses[i.skeleton.bones.indexOf(s)].clone().invert(),a=new R().setFromMatrixPosition(o).sub(n),c=new R,l=new R,h=new R,u=new se(new Float32Array(e.count*3),3),d=new se(new Float32Array(e.count*3),3);for(let f=0;f<e.count;f++){l.fromBufferAttribute(e,f),i.applyBoneTransform(f,c.copy(l)).sub(s.position).applyQuaternion(r).add(a);let m=c.length();c.normalize();let x=Math.abs(c.x),g=c.y,p=c.z,b=Math.abs(l.x)>.26&&l.y>.7&&l.z<.18,v=Math.max(.82*g+.57*p-.895,.83*x+.55*p-.934,.62*x-.75*g+.22*p-.924,-.85*g-.52*p-.956),_=Math.min(1,Math.max(0,(v+.075)/.085)),w=.338-.036*_;h.copy(c).multiplyScalar(b?0:_*(w-m)),d.setXYZ(f,h.x,h.y,h.z),b||u.setXYZ(f,c.x,c.y,c.z)}t.setAttribute("shellDirection",u),t.morphAttributes.position=[d],t.morphTargetsRelative=!0,i.updateMorphTargets()}var Qm=`
  varying vec3 vShellDirection;
  uniform float uRetract;
  vec3 shadeSockets(vec3 col,bool dots){
    if(uRetract<=0. || dot(vShellDirection,vShellDirection)<.5)return col;
    vec3 p=normalize(vShellDirection);
    p.x=abs(p.x);
    float gap=max(max(dot(p,vec3(0.,.82,.57))-.895,dot(p,vec3(.83,0.,.55))-.934),
                  max(dot(p,vec3(.62,-.75,.22))-.924,dot(p,vec3(0.,-.85,-.52))-.956));
    if(dots){
      // Open in shell space so the rim and the shadow turn with each
      // socket. Keep even the in-between poses on the original ramps.
      float edgeGap=gap-.16*(1.-uRetract);
      if(edgeGap<-.052)return col;
      if(edgeGap<-.012)return p.z>.43?bt_tan:bt_rim;
      if(edgeGap<0.)return p.z>.43?bt_sand:bt_pewter;
      return edgeGap<.015?bt_seam:bt_ink;
    }
    vec3 edge=p.z>.43?vec3(.82,.72,.53):vec3(.77,.80,.79);
    vec3 inner=mix(vec3(.085,.094,.118),vec3(.23,.195,.16),.68*smoothstep(.0,.065,gap));
    vec3 socket=mix(edge,inner,smoothstep(-.006,.003,gap));
    return mix(col,socket,uRetract*smoothstep(-.084,-.035,gap));
  }`;var ar=6,Tb=Hm+1.1,Ab={giant:[.81,.072,1],lightning:[1,.51,.085],fever:[1,.45,.022],water:[.135,.6,1],guard:[.25,.86,1],parry:[1,.77,.32],wound:[1,.085,.026],heal:[.32,1,.56]};function tg(i=!1){let t=Array.from({length:ar},()=>new Jt),e=t.map(()=>new R),n=new Float32Array(ar),s={fireRadius:{value:Tb},sources:{value:t},radiance:{value:e},courtClock:{value:0}};function r(a){s.courtClock.value=a,n.fill(0);for(let c of e)c.setScalar(0)}function o(a,c,l,h){if(!a||!(l>.008)||!Number.isFinite(a.x+a.y+a.z+l+h)||h<=0)return;let u=0;for(let d=1;d<ar;d++)n[d]<n[u]&&(u=d);l<=n[u]||(n[u]=l,e[u].fromArray(Ab[c]).multiplyScalar(l*(i?.45:1)),t[u].set(a.x,a.y,a.z,1/(h*h)))}return{uniforms:s,begin:r,emit:o}}var eg=`
  uniform float courtClock,fireRadius;
  uniform vec4 sources[${ar}];
  uniform vec3 radiance[${ar}];
  vec3 courtLight(vec3 pos,vec3 normal){
    vec3 rgb=vec3(0.);
    for(int i=0;i<${ar};i++){
      vec3 toLight=sources[i].xyz-pos;
      float dd=dot(toLight,toLight);
      float fade=max(0.,1.-dd*sources[i].w);
      float facing=max(0.,dot(normal,toLight)*inversesqrt(dd+.018));
      rgb+=radiance[i]*fade*fade*(.24+.76*facing);
    }
    return rgb/(1.+rgb);
  }
  float fireLight(vec3 p){
    if(dot(p.xz,p.xz)<40.)return 0.;
    float a=floor((atan(p.x,p.z)+.055)*1.27323954+.5)*.78539816-.055;
    vec3 delta=vec3(sin(a)*fireRadius,1.57,cos(a)*fireRadius)-p;
    float k=max(0.,1.-dot(delta,delta)*.054);
    return k*k*(.81+.10*sin(courtClock*7.+a*8.)+.09*sin(13.*courtClock+a*4.));
  }`;var Eb=1;function ng(){return{uWindow:{value:new Jt},uCell:{value:1}}}function ig(i,t,e,n,s){let r=i.uWindow.value;r.set(t.x,t.y+.54,t.z,1).applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix);let o=.5/Math.max(.1,r.w),a=s*e.projectionMatrix.elements[5]*o;r.set(n*(.5+r.x*o),s*(.5+r.y*o),a*Eb,.5+r.z*o),i.uCell.value=Math.max(1,Math.round(s/235))}var sg=`
  uniform vec4 uWindow;
  uniform float uCell;
  float bayer2(vec2 p){return mod(2.*p.x+3.*p.y,4.);}
  bool clearDot(){
    float r=length(gl_FragCoord.xy-uWindow.xy)/uWindow.z;
    if(r<=.7)return true;
    if(r>=1.)return false;
    vec2 p=mod(floor(gl_FragCoord.xy/uCell),4.);
    float rank=4.*bayer2(mod(p,2.))+bayer2(floor(p*.5));
    return smoothstep(.7,1.,r)<(rank+.5)/16.;
  }`;function rg(i,t=1){let e=[192,240,320][i.density];return Math.max(e,Math.min(480,Math.ceil(160/t)))}var og=`
  uniform bool uHandheld;
  vec3 fxInk(vec3 c){
    float l=dot(c,vec3(.24,.64,.12));
    vec3 hot;
    if(min(c.r,min(c.g,c.b))>.86)hot=vec3(31,31,30);
    // Keep the violet tracking line distinct from the gold parry window.
    else if(c.b>c.g+.15&&c.r>c.g+.14&&c.b>=c.r)
      hot=l<.24?vec3(7,4,12):l<.55?vec3(19,8,29):l<.73?vec3(28,14,31):vec3(31,23,31);
    else if(c.g>c.b+.095&&c.b>c.r+.17)
      hot=l<.36?vec3(2,9,10):l<.66?vec3(3,21,16):vec3(11,31,24);
    else if(c.b>c.r+.08)
      hot=l<.18?vec3(2,3,7):l<.33?vec3(3,7,13):l<.49?vec3(4,12,19):
        l<.68?vec3(6,19,25):l<.84?vec3(13,26,29):vec3(25,31,31);
    else if(c.g>c.r+.1)
      hot=l<.37?vec3(3,9,8):l<.68?vec3(8,20,16):vec3(23,31,23);
    else if(c.r>c.g*1.65&&c.b>c.g)
      hot=l<.25?vec3(9,3,7):l<.43?vec3(24,4,8):vec3(31,9,10);
    else hot=l<.22?vec3(5,3,5):l<.42?vec3(14,6,4):l<.65?vec3(26,12,4):
        l<.86?vec3(31,22,9):vec3(31,29,20);
    return mix(c,hot/31.,uHandheld?1.:.68);
  }
`;var cg=["06060c","0b0d17","121624","1a2032","232b40","2e384f","3b4860","4b5a72","5f7085","78899a","95a4ae","b4bfc2","d3d8d3","232229","383740","4f4d54","6a686d","8b888a","110b18","1c1426","2a1e36","3c2c47","533f58","150a0b","26110f","3d1b14","5a2a1a","7b3d20","a25829","c67b38","e09f4d","f0c270","f8dfa0","fff4d4","272022","3c302d","564639","735f4d","927b61","b1997a","6e1a14","a82a19","de4f27","3a1a52","56277a","7b3a9e","a65cc4","14304a","1f5779","3a8bb0","7fcfe6","bfeaf4","f6fcff","1d5546","459a76"],tl=(i,t,e=[0,0,0])=>i.match(/../g).map((n,s)=>Math.round(Math.max(0,Math.min(255,parseInt(n,16)*t[s]+e[s]))).toString(16).padStart(2,"0")).join(""),{cheekShade:VE,cheek:HE,blush:GE,white:Cb,...WE}=jc,{seam:Rb,bark:Ib,umber:Pb,shell:Lb,ochre:Db,sand:kb,tan:Ub,belly:Nb,cream:Fb,...Ob}=Qc,lg=[...new Set([...Object.values(jc),...Object.values(Qc),"e2a11d","c8790f",...[...Object.values(Ob),Cb].flatMap(i=>[tl(i,[.76,.76,.88]),tl(i,[.5,.51,.68],[2,2,6])]),...[Rb,Ib,Pb,Lb,Db,kb,Ub,Nb,Fb].flatMap(i=>[tl(i,[.82,.73,.7]),tl(i,[.6,.49,.49])]),"2b1836","4a2440","6b3348","8f4f63","b67a80","d9a094","f0c4b4","3d3a78","5650a0","7470c0","8a5cb4","b48acc","dcc2e8","ffe2a0","ffc163","ecd8b8","d2b48e","d8e8f4","9fbfe0","6fe3ff"])],cf=i=>i<=.04045?i/12.92:((i+.055)/1.055)**2.4;function ag(i,t,e){i=cf(i),t=cf(t),e=cf(e);let n=Math.cbrt(.4122214708*i+.5363325363*t+.0514459929*e),s=Math.cbrt(.2119034982*i+.6806995451*t+.1073969566*e),r=Math.cbrt(.0883024619*i+.2817188376*t+.6299787005*e);return[.2104542553*n+.793617785*s-.0040720468*r,1.9779984951*n-2.428592205*s+.4505937099*r,.0259040371*n+.7827717662*s-.808675766*r]}var Bb=i=>i.match(/../g).map(t=>parseInt(t,16)),Hn=36;function zb(i,t=1.5){let e=i.map(r=>{let o=Bb(r);return{rgb:o,lab:ag(...o.map(a=>a/255))}}),n=new Uint8Array(Hn**3*4),s=0;for(let r=0;r<Hn;r++)for(let o=0;o<Hn;o++)for(let a=0;a<Hn;a++,s+=4){let[c,l,h]=ag(...[a,o,r].map(f=>(f/(Hn-1))**2)),u,d=1/0;for(let f of e){let m=(c-f.lab[0])**2+t*((l-f.lab[1])**2+(h-f.lab[2])**2);m<d&&(d=m,u=f)}n.set(u.rgb,s),n[s+3]=255}return n}function lf(i,t){let e=new Ps(zb(i,t),Hn,Hn,Hn);return e.format=Xe,e.type=rn,e.minFilter=e.magFilter=_e,e.needsUpdate=!0,e}var hg=`
  uniform sampler3D uCourtLut,uActorLut;
  float bayer(vec2 p){
    vec2 a=mod(floor(p),4.),b=mod(a,2.),c=floor(a*.5);
    return (4.*(b.x*2.+b.y*3.-4.*b.x*b.y)+c.x*2.+c.y*3.-4.*c.x*c.y+.5)/16.-.5;
  }
  vec3 swatch(sampler3D lut,vec3 c,float spread,vec2 dot2){
    vec3 s=sqrt(clamp(c,0.,1.))+spread*bayer(dot2);
    return texture(lut,(clamp(s,0.,1.)*${(Hn-1).toFixed(1)}+.5)/${Hn.toFixed(1)}).rgb;
  }`;var hf=new R(-.651,.018,-.759).normalize(),Vb=`
  float grain(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float strata(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(grain(i),grain(i+vec2(1,0)),u.x),
               mix(grain(i+vec2(0,1)),grain(i+1.),u.x),u.y);
  }
  float drift(vec2 p){
    return strata(p)*.55+strata(p*2.32+4.)*.28+strata(p*5.3)*.12+strata(p*12.6)*.05;
  }`,qE="(.92-.30*clamp(wet,0.,1.))",YE=".95",ZE=".98",Hb="varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",Gb=`
  varying vec2 vUv;
  uniform sampler2D uColorTex,uDepth;
  uniform vec2 uTexel;
  void main(){
    vec4 sum=vec4(0.);
    for(int j=0;j<2;j++)for(int i=0;i<2;i++){
      vec2 st=vUv+(vec2(float(i),float(j))-.5)*uTexel;
      vec4 c=texture2D(uColorTex,st);
      float top=max(max(c.r,c.g),.89*c.b);
      bool magic=abs(c.a-.5)<.003||abs(c.a-.36)<.003;
      float power=magic?smoothstep(.52,.98,top):c.a>.9965?0.:smoothstep(.70,1.,top)*.8;
      sum.rgb+=c.rgb*power;
      // Open sky is the only thing left at the far plane.
      if(texture2D(uDepth,st).r>.99999)sum.a+=smoothstep(.30,.92,dot(c.rgb,vec3(.4,.5,.1)));
    }
    gl_FragColor=sum*.25;
  }`,Wb=`
  varying vec2 vUv;
  uniform sampler2D uGather;
  uniform vec2 uSun;
  void main(){
    vec2 stride=(uSun-vUv)/30.;
    // Keep an off-screen sun from skipping over whole pillars.
    stride*=min(1.,.045/max(.0001,length(stride)));
    vec2 st=vUv;
    float light=0.,weight=1.,total=0.;
    for(int i=0;i<30;i++){
      light+=texture2D(uGather,clamp(st,vec2(.004),vec2(.996))).a*weight;
      total+=weight;
      weight*=.955;
      st+=stride;
    }
    gl_FragColor=vec4(light/total);
  }`,Xb=`
  varying vec2 vUv;
  uniform sampler2D uSource;
  uniform vec2 uStep;
  void main(){
    vec4 c=texture2D(uSource,vUv)*.2042;
    c+=(texture2D(uSource,vUv+uStep*1.4)+texture2D(uSource,vUv-uStep*1.4))*.2344;
    c+=(texture2D(uSource,vUv+uStep*3.3)+texture2D(uSource,vUv-uStep*3.3))*.1163;
    c+=(texture2D(uSource,vUv+uStep*5.2)+texture2D(uSource,vUv-uStep*5.2))*.0472;
    gl_FragColor=c;
  }`,ug=`
  uniform sampler2D uGlowTex,uBeamTex;
  uniform mat4 uUnproject,uProject;
  uniform vec3 uEye,uEclipse;
  uniform float uBeam,uClock;
  ${Vb}
  vec3 placeAt(vec2 st,float z){
    vec4 p=uUnproject*vec4(vec3(st,z)*2.-1.,1.);
    return p.xyz/p.w;
  }
  vec3 airColor(vec3 ray){
    float toSun=max(0.,dot(ray,uEclipse));
    vec3 c=mix(vec3(.205,.245,.325),vec3(.35,.385,.44),smoothstep(-.2,.12,ray.y));
    return mix(c,vec3(.72,.44,.24),.74*pow(toSun,14.));
  }
  // Exponential mist, integrated along the view ray.
  float mistTo(vec3 p){
    vec3 d=p-uEye;
    float len=length(d),fall=1.25;
    float a=exp(-fall*max(0.,uEye.y)),b=exp(-fall*max(0.,p.y));
    float k=abs(d.y)<.02?b:(a-b)/(fall*(p.y-uEye.y));
    float wisps=.45+1.15*drift(p.xz*.34+vec2(.11,.047)*uClock+p.y*.4);
    return 1.-exp(-len*(.040*k*wisps+.0036));
  }`;function fg(i){let t={minFilter:Me,magFilter:Me,type:Bn,depthBuffer:!1},e=new be(4,4,t),n=new be(4,4,t),s=new be(4,4,t),r=new be(4,4,t),o=new ve(new ti(2,2)),a=new Sn(-1,1,1,-1,0,1),c=new Qn().add(o);o.frustumCulled=!1;let l=(w,A)=>new Ee({vertexShader:Hb,fragmentShader:w,uniforms:A,depthTest:!1,depthWrite:!1}),h=l(Gb,{uColorTex:{value:null},uDepth:{value:null},uTexel:{value:new ut}}),u=l(Wb,{uGather:{value:e.texture},uSun:{value:new ut}}),d=l(Xb,{uSource:{value:null},uStep:{value:new ut}}),f={uGlowTex:{value:r.texture},uBeamTex:{value:n.texture},uUnproject:{value:new Xt},uProject:{value:new Xt},uEye:{value:new R},uEclipse:{value:hf},uBeam:{value:0},uClock:{value:0},uRimDir:{value:new ut(0,1)},uBacklit:{value:0}},m=new R,x=0,g=0;function p(w,A){o.material=w,i.setRenderTarget(A),i.render(c,a)}function b(w,A){if(w===x&&A===g)return;x=w,g=A;let C=Math.min(1,320/A),P=y=>Math.max(4,Math.round(w*C/y)),S=y=>Math.max(4,Math.round(A*C/y));e.setSize(P(2),S(2)),n.setSize(P(2),S(2)),s.setSize(P(4),S(4)),r.setSize(P(4),S(4)),h.uniforms.uTexel.value.set(.5/e.width,.5/e.height)}function v(w,A,C){f.uClock.value=C,f.uEye.value.copy(w.position),f.uProject.value.multiplyMatrices(w.projectionMatrix,w.matrixWorldInverse),f.uUnproject.value.copy(f.uProject.value).invert(),m.copy(hf).transformDirection(w.matrixWorldInverse);let P=-m.z;f.uBeam.value=ct.smoothstep(P,.35,.86),m.copy(hf).multiplyScalar(90).add(w.position).applyMatrix4(f.uProject.value),u.uniforms.uSun.value.set(.5+.5*m.x,.5+.5*m.y),m.copy(A).transformDirection(w.matrixWorldInverse),f.uBacklit.value=ct.smoothstep(-m.z,-.25,.72),f.uRimDir.value.set(m.x,m.y).normalize()}function _(w){h.uniforms.uColorTex.value=w.texture,h.uniforms.uDepth.value=w.depthTexture,p(h,e),f.uBeam.value>0&&p(u,n),d.uniforms.uSource.value=e.texture,d.uniforms.uStep.value.set(1/s.width,0),p(d,s),d.uniforms.uSource.value=s.texture,d.uniforms.uStep.value.set(0,1/r.height),p(d,r)}return{uniforms:f,setSize:b,aim:v,render:_}}var el={minFilter:_e,magFilter:_e},dg={minFilter:Me,magFilter:Me},r3=`
  float worldShadow(){
    float sh=1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow dl=directionalLightShadows[0];
      sh=receiveShadow?getShadow(directionalShadowMap[0],dl.shadowMapSize,dl.shadowIntensity,dl.shadowBias,dl.shadowRadius,vDirectionalShadowCoord[0]):1.;
    #endif
    return sh;
  }`,mg=new R(-13,13,-15.2),uf=mg.clone().normalize();function o3(i,t,e){if(!e||e<=0||!Number.isFinite(t))return i;let n=e*Math.PI/180;return t+Math.round((i-t)/n)*n}function gg(){let i=-1,t="",e=60;return(n,s,r)=>{if(!s||s>=60)return i=-1,e=60,t=r,!0;let o=Math.floor(n*s+1e-9);return o===i&&r===t&&s===e?!1:(i=o,t=r,e=s,!0)}}var qb=`
  varying vec3 vNorm;
  varying vec3 vBindPos;
  varying float vLinDepth;
  varying float vStrength;
  uniform float uEdgeStrength;
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  void main(){
    vBindPos=position;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    vNorm=normalize(normalMatrix*objectNormal);
    vec4 mvPos=modelViewMatrix*vec4(transformed,1.);
    vLinDepth=-mvPos.z;
    vStrength=uEdgeStrength;
    gl_Position=projectionMatrix*mvPos;
  }`,ff=`
  ${sg}
  uniform bool uProtectHero;
  uniform sampler2D uHeroDepth;
  bool blocksHero(){
    if(!uProtectHero)return false;
    if(gl_FragCoord.z<uWindow.w&&clearDot())return true;
    float d=texelFetch(uHeroDepth,ivec2(gl_FragCoord.xy),0).r;
    return d<1. && gl_FragCoord.z<d;
  }`,Yb=`
  ${ff}
  varying vec3 vNorm;
  varying vec3 vBindPos;
  varying float vLinDepth;
  varying float vStrength;
  uniform float uActor;
  void main(){
    if(uActor==2. && blocksHero())discard;
    vec3 n=normalize(vNorm)*.5+.5;
    float d=max(.01,vLinDepth)*vStrength;
    // Mark Pikachu's front face (eyes/nose/mouth/cheeks) with negative signed depth so outer
    // silhouette remains 100% identical via abs(d) while internal creases never smudge the face!
    bool eyeRim=length(vec2(abs(vBindPos.x)-.104,vBindPos.y-.606))<.070;
    bool muzzle=vBindPos.y>.508&&vBindPos.y<.668&&abs(vBindPos.x)<.148;
    if(uActor==1.&&((vBindPos.z>.048&&muzzle)||(vBindPos.z>.018&&eyeRim))){
      d=-d;
    }
    // The half-float normal buffer has room for an actor tag outside [0,1].
    n.b+=2.*uActor;
    gl_FragColor=vec4(n,d);
  }`,xg=`
  const float btOuter=42./255.;
  const float btBody=128./255.;`,Zb=`
  ${xg}
  uniform bool uProtectHero;
  uniform vec4 uWindow;
  uniform sampler2D uEdgeTex;
  uniform vec2 uTexel;
  uniform bool uDots;
  uniform bool uCel;
  uniform sampler2D uSceneDepth;
  uniform vec2 uNearFar;
  uniform float uLine;
  varying vec2 vUv;

  void main(){
    vec4 c=texture2D(uEdgeTex,vUv);
    bool turtle=c.b>3.5;
    bool pika=!turtle&&c.b>1.5;
    c.b-=turtle?4.:pika?2.:0.;
    bool nearPika=false,nearTurtle=false;
    float depthStep=0.;
    float litEdge=0.;
    float dc=abs(c.a);
    // The normal pass contains actors only. Keep their ink behind opaque
    // world surfaces, including when the camera crosses the arena boundary.
    if(dc>.005){
      float z=texture2D(uSceneDepth,vUv).r;
      float surface=uNearFar.x*uNearFar.y/mix(uNearFar.y,uNearFar.x,z);
      if(dc>surface+.015){
        gl_FragColor=vec4(0.);
        return;
      }
    }
    bool faceZone=c.a<0.;
    vec3 nc=normalize(c.rgb*2.-1.);

    // 4-neighbor cardinal cross:
    // - outerE: untouched 1px silhouette core + gentle anti-alias fringe
    // - innerZ: strictly ONE-SIDED behind-surface depth step (leaves foreground hands/feet clean!)
    // - innerN: strictly ONE-SIDED forward-difference normal crease (+x / -y only -> exact 1px!)
    float bgCard=0.,actCard=0.,maxBehindZ=0.,maxNDiff=0.,maxChin=0.;
    for(int j=-1;j<=1;j++){
      for(int i=-1;i<=1;i++){
        if((i==0&&j==0)||(i!=0&&j!=0))continue;
        vec4 s=texture2D(uEdgeTex,vUv+vec2(float(i),float(j))*uTexel);
        if(s.b>3.5){
          s.b-=4.;
          nearTurtle=true;
        }else if(s.b>1.5){
          s.b-=2.;
          nearPika=true;
          litEdge+=float(i)-float(j);
        }
        float ds=abs(s.a);
        if(ds>.005)actCard+=1.;
        else bgCard+=1.;
        if(dc>.005&&ds>.005){
          if(dc>ds){
            float gap=dc-ds;
            if(pika){
              // One distant dot spans a long stretch of a curved limb. A
              // surface that keeps falling away beyond it is no overlap.
              float beyond=abs(texture2D(uEdgeTex,vUv-vec2(float(i),float(j))*uTexel).a);
              if(beyond>.005)gap-=(1.-uLine)*max(0.,beyond-dc);
            }
            depthStep=max(depthStep,gap);
            float relZ=gap/max(.45,ds);
            maxBehindZ=max(maxBehindZ,relZ);
          }
          if((i==1&&j==0)||(i==0&&j==-1)){
            vec3 ns=normalize(s.rgb*2.-1.);
            float nd=1.-clamp(dot(nc,ns),-1.,1.);
            maxNDiff=max(maxNDiff,nd);
          }
          // Subtle 1px chin/jaw overhang fold right below the face
          if(j==-1&&i==0){
            vec3 ns=normalize(s.rgb*2.-1.);
            float downTurn=clamp(-nc.y,0.,1.)*clamp(ns.y-nc.y+.20,0.,1.5);
            maxChin=max(maxChin,downTurn);
          }
        }
      }
    }

    // Crisp 1px actor-side contour core + delicate outside anti-alias fringe (preserved!)
    float outerE=0.;
    if(dc>.005){
      outerE=bgCard>0.?mix(.78,1.,clamp((bgCard-1.)*.35,0.,1.)):0.;
    }else if(actCard>0.){
      outerE=clamp(.22+.14*actCard,0.,.54);
    }

    if(pika)maxNDiff*=mix(.72,1.,uLine);
    // Whisper-thin 1px internal lines (hands on chest, foot-thigh joints, chin fold)
    float innerZ=smoothstep(.008,.025,maxBehindZ);
    float innerN=smoothstep(.26,.64,maxNDiff);
    float chinE=smoothstep(.22,.54,maxChin)*.74;

    float innerE=faceZone?0.:max(max(innerZ,innerN),chinE);
    if(uDots && pika && !faceZone){
      // On the far side of each paw the gap to the chest can be less
      // than one depth step. Keep that side of the line continuous.
      innerE=max(innerE,smoothstep(.004,.017,maxBehindZ));
    }
    float actorMask=dc>.005?1.:0.;
    // For the pixel pass keep *one* exterior pixel and a hard interior seam.
    // Pack edge orientation into alpha without changing the smooth mask.
    float tag=pika?1.:dc<.005&&nearPika?(litEdge>0.?.66:.33):0.;
    if(uDots && turtle){
      // The sheet draws on the far side of a seven-dot depth jump.
      // 178 source dots correspond to the rig's 3.986 world units.
      innerE=nearPika?1.:step(7.*3.986/178.,depthStep);
      tag=btBody;
    }else if(uDots && dc<.005 && nearTurtle && !nearPika)tag=btOuter;
    if(uCel && dc>.005 && (pika||turtle)){
      // Only ink the far side of overlaps. Suppress little ripples on the
      // skinned surface, retaining the chin, elbow and shell boundaries.
      float gap=turtle?.138:mix(.088,.054,uLine);
      innerE=faceZone?0.:max(smoothstep(gap*.65,gap,depthStep),
        maxNDiff>.70&&depthStep>gap*.28?.65:0.);
    }
    // A gap in the ordered dots is not an exterior ink edge. Preserve the
    // small player's outline and the normal seams farther out on the shell.
    if(uProtectHero&&!pika&&!nearPika&&(turtle||nearTurtle)&&
       length(gl_FragCoord.xy-uWindow.xy)<uWindow.z+1.){
      if(!turtle){gl_FragColor=vec4(0.);return;}
      outerE=0.;
    }
    gl_FragColor=vec4(outerE,innerE,actorMask,tag);
  }`,Kb=`
  ${of}
  ${af}
  ${xg}
  uniform sampler2D uColorTex,uDepth;
  uniform vec2 uPlanes;
  uniform float uGlow;
  uniform sampler2D uMaskTex;
  uniform vec2 uTexel;
  uniform bool uToon;
  uniform bool uDots;
  uniform bool uCel;
  uniform float uExposure;
  ${og}
  varying vec2 vUv;

  ${hg}
  ${ug}
  uniform vec2 uRimDir;
  uniform float uBacklit;
  // 1 beside the lens, 0 far away. A line is never thinner than one dot, so
  // a small hero lets part of the paint behind the ink show through.
  uniform float uLine;

  float distanceAt(vec2 st){
    return uPlanes.x*uPlanes.y/mix(uPlanes.y,uPlanes.x,texture2D(uDepth,st).r);
  }
  // Only visible emitters can scatter. Disallow HUD paint near the lens and
  // reject taps behind the surface under this pixel, even around thin ears.
  vec3 scatter(vec2 st,float here){
    vec4 e=texture2D(uColorTex,st);
    if(abs(e.a-.5)>.003&&abs(e.a-.36)>.003)return vec3(0.);
    float z=distanceAt(st);
    if(z<.28||z>here+.24)return vec3(0.);
    float power=smoothstep(.54,.99,max(max(e.g,e.r),.89*e.b));
    return power*e.rgb*e.rgb*(uDots?.53:1.);
  }
  vec3 aura(vec2 st,float here){
    if(uGlow==0.)return vec3(0.);
    vec2 s=uTexel*max(1.,floor(.005/uTexel.y));
    vec3 light=vec3(0.);
    mat2 turn=mat2(1.);
    for(int i=0;i<4;i++){
      light+=scatter(st+s*(turn*vec2(1.,0.)),here)*.052;
      light+=scatter(st+s*(turn*vec2(2.,1.)),here)*.041;
      light+=scatter(st+s*(turn*vec2(1.,3.)),here)*.028;
      light+=scatter(st+s*(turn*vec2(5.,-1.)),here)*.017;
      turn=turn*mat2(0.,1.,-1.,0.);
    }
    return light*uGlow;
  }

  bool covered(vec2 st){return texture2D(uMaskTex,st).b>.5;}

  // One dot of light on the side of the silhouette that faces the key. A
  // lens looking away from the eclipse gets a thin cold edge from the sky.
  vec3 rimDot(vec3 col,float body){
    vec2 to=mix(vec2(0.,1.),uRimDir,smoothstep(.12,.5,uBacklit));
    vec2 axis=abs(to.x)>abs(to.y)*.42?vec2(sign(to.x),0.):vec2(0.);
    vec2 lift=abs(to.y)>abs(to.x)*.42?vec2(0.,sign(to.y)):vec2(0.);
    bool open=(axis.x!=0.&&!covered(vUv+axis*uTexel))||(lift.y!=0.&&!covered(vUv+lift*uTexel));
    if(!open)return col;
    vec3 lit=mix(vec3(.60,.73,.88),vec3(1.,.80,.47),smoothstep(.15,.5,uBacklit));
    return mix(col,max(col,lit),body*mix(.34,.92,uBacklit));
  }

  // Walk the mirrored ray through the depth buffer. Slate has no geometry
  // of its own below the horizon, so a miss simply shows the pale air.
  vec3 mirror(vec3 p,vec3 eyeRay,float wet){
    float ripple=strata(p.xz*vec2(3.1,3.7)+uClock*.16)-.5;
    vec3 ray=normalize(reflect(eyeRay,normalize(vec3(ripple*.022,1.,ripple*.03))));
    vec3 seen=airColor(ray)*.62;
    vec4 far=uProject*vec4(p+ray*100.,1.);
    vec2 sky=far.xy/far.w*.5+.5;
    if(far.w>0.&&sky.x>0.&&sky.x<1.&&sky.y<1.&&texture2D(uDepth,sky).r>.99999)seen=texture2D(uColorTex,sky).rgb;
    float t=.10,last=0.;
    for(int i=0;i<26;i++){
      vec4 q=uProject*vec4(p+ray*t,1.);
      if(q.w<=0.)break;
      vec2 st=q.xy/q.w*.5+.5;
      if(st.x<0.||st.x>1.||st.y<0.||st.y>1.)break;
      float gap=q.w-distanceAt(st);
      if(gap>.015&&gap<.25+(t-last)*1.4){
        vec4 hit=texture2D(uColorTex,st);
        if(hit.a>.93||hit.a<.55)seen=hit.rgb;
        break;
      }
      last=t;
      t*=1.255;
    }
    return seen;
  }

  // Carved edges for the galleries: a dark dot behind each nearer stone and
  // a warm or pale dot along the stone that catches the light.
  vec3 carve(vec3 col,float here,float air){
    vec2 dx=vec2(uTexel.x,0.),dy=vec2(0.,uTexel.y);
    float l=distanceAt(vUv-dx),r=distanceAt(vUv+dx),u=distanceAt(vUv+dy),d=distanceAt(vUv-dy);
    float nearest=min(min(l,r),min(u,d));
    if(here-nearest>.045*here&&nearest>9.)return col*mix(.50,1.,air);
    vec2 to=uBacklit>.3?uRimDir:vec2(.3,1.);
    float side=to.x>0.?r:l;
    bool lit=side-here>.05*here||(u-here>.05*here&&to.y>.2);
    if(lit)col+=mix(vec3(.10,.125,.16),vec3(.52,.31,.13),smoothstep(.3,.8,uBacklit))*(1.-air);
    return col;
  }

  vec3 finish(vec3 col,bool fighter,float spread){
    if(!uHandheld)return clamp(col,0.,1.);
    vec2 grid=floor(vUv/uTexel);
    // Plain shading has no ink steps; the sheet colours would turn its soft
    // yellow shade into skin.
    if(fighter)return uToon?swatch(uActorLut,col,0.,grid):clamp(col,0.,1.);
    return swatch(uCourtLut,col,spread,grid);
  }

  void main(){
    vec4 base=texture2D(uColorTex,vUv);
    vec3 col=base.rgb;
    float z=texture2D(uDepth,vUv).r;
    float here=uPlanes.x*uPlanes.y/mix(uPlanes.y,uPlanes.x,z);
    vec3 bloom=aura(vUv,here);
    vec3 haze=texture2D(uGlowTex,vUv).rgb;
    if(abs(base.a-.36)<.003){
      gl_FragColor=vec4(finish(col+.12*bloom+.35*haze,false,.02),1.);
      return;
    }
    if(abs(base.a-.5)<.003){
      vec3 graded=mix(fxInk(col),col,uDots?.12:.68);
      gl_FragColor=vec4(graded+.14*bloom+.10*haze,1.);
      return;
    }
    bool open=z>.99999,fighter=base.a>.9965,slate=base.a<.93;
    vec3 p=placeAt(vUv,z),ray=normalize(p-uEye);
    float air=open?0.:mistTo(p);

    if(!fighter&&!open&&base.a>.965)col=carve(col,here,clamp(here/70.,0.,1.));
    if(slate){
      float wet=clamp((.92-base.a)/.30,0.,1.);
      float graze=pow(1.-clamp(-ray.y,0.,1.),2.4);
      if(wet>.02)col=mix(col,mirror(p,ray,wet)*vec3(.80,.86,.95),wet*(.16+.66*graze));
    }

    bool drawn=false;
    if(uToon){
      vec4 mC=texture2D(uMaskTex,vUv);
      if(uDots&&mC.a>.1){
        fighter=true;
        if(abs(mC.a-btOuter)<.01){
          col=bt_ink;
          drawn=true;
        }else if(abs(mC.a-btBody)<.01){
          if(uCel&&mC.r>.7){
            // Weight the lower contour while keeping the lit side one dot.
            bool lower=texture2D(uMaskTex,vUv-vec2(0.,uTexel.y)).b<.5;
            if(lower)col=blastoiseLine(col);
            else col=rimDot(col,1.);
          }else if(mC.g>.5)col=blastoiseLine(col);
        }else if(mC.a<.85){
          col=mix(col,!uCel&&mC.a>.5 ? ink_warm : ink_ink,mix(.62,1.,uLine));
          fighter=uLine>.99;
          drawn=true;
        }else if(mC.r>.7 && col.g>.28 && col.b<.68){
          // A dark second pixel on the underside, a fine ochre rim on top.
          // Pick the lit side from the silhouette, not the mesh triangles.
          vec2 dx=vec2(uTexel.x,0.),dy=vec2(0.,uTexel.y);
          bool below=texture2D(uMaskTex,vUv-dy).b<.5;
          bool right=texture2D(uMaskTex,vUv+dx).b<.5;
          vec3 edge=below?ink_warm:right?ink_bark:(uCel?ink_amber:ink_ochre);
          edge=mix(below?mix(col,ink_umber,.55):col,edge,uLine);
          vec3 lit=rimDot(col,mix(.45,1.,uLine));
          col=below||all(equal(lit,col))?edge:lit;
        }else if(mC.g>.33 && col.g>.28 && col.b<.68){
          // A shallow crease needs a second sample. Ignore isolated normal noise.
          vec2 dx=vec2(uTexel.x,0.),dy=vec2(0.,uTexel.y);
          float side=max(texture2D(uMaskTex,vUv+dx).g,texture2D(uMaskTex,vUv-dx).g);
          float vert=max(texture2D(uMaskTex,vUv+dy).g,texture2D(uMaskTex,vUv-dy).g);
          if(mC.g>.85 || max(side,vert)>.26)
            col=mix(mC.g>.54?ink_umber:ink_amber,mC.g>.80?ink_dark:mC.g>.54?ink_seam:ink_ochre,uLine);
        }
      }else{
        vec4 mL=texture2D(uMaskTex,vUv+vec2(-uTexel.x,0.));
        vec4 mR=texture2D(uMaskTex,vUv+vec2( uTexel.x,0.));
        vec4 mU=texture2D(uMaskTex,vUv+vec2(0., uTexel.y));
        vec4 mD=texture2D(uMaskTex,vUv+vec2(0.,-uTexel.y));

        // Outer silhouette: preserved tight 5-tap brush feather
        float outerB=mC.r*.68+(mL.r+mR.r+mU.r+mD.r)*.08;

        // Sample nearest actor surface hue so edge ink matches Pikachu warm brown vs Blastoise deep slate
        vec3 actorSum=vec3(0.);
        float actorW=0.;
        if(mC.b>.5){actorSum+=col*2.;actorW+=2.;}
        if(mL.b>.5){actorSum+=texture2D(uColorTex,vUv+vec2(-uTexel.x,0.)).rgb;actorW+=1.;}
        if(mR.b>.5){actorSum+=texture2D(uColorTex,vUv+vec2( uTexel.x,0.)).rgb;actorW+=1.;}
        if(mU.b>.5){actorSum+=texture2D(uColorTex,vUv+vec2(0., uTexel.y)).rgb;actorW+=1.;}
        if(mD.b>.5){actorSum+=texture2D(uColorTex,vUv+vec2(0.,-uTexel.y)).rgb;actorW+=1.;}

        // Protect crisp dark eyes & bright eye glints from inner-line smudge
        float lumC=dot(col,vec3(.299,.587,.114));
        float eyeProtect=smoothstep(.14,.28,lumC)*(1.-smoothstep(.88,.95,min(col.r,min(col.g,col.b))));

        float softOuter=max(mC.r*.92,outerB);
        // Zero 5-tap blur widening on internal lines -> keeps hands & foot-thigh joints razor-thin 1px!
        float softInner=mC.g*mC.b*eyeProtect*(1.-clamp(softOuter*1.35,0.,1.));

        // Preserved rich outer ink (.92) + delicate subtle internal ink (.46)
        float inkW=clamp(softOuter*.92+softInner*.46,0.,.93);

        if(inkW>.02&&actorW>.001){
          vec3 surf=actorSum/actorW;
          float warm=clamp((surf.r-surf.b)*2.2+.38,0.,1.);
          vec3 warmInk=mix(surf*vec3(.34,.16,.05),vec3(.20,.09,.035),.55);
          vec3 coolInk=mix(surf*vec3(.22,.28,.40),vec3(.075,.11,.185),.58);
          vec3 inkCol=mix(coolInk,warmInk,warm);

          // Delicate warmer ochre-brown for thin internal hand/ankle/chin lines
          float isInner=clamp(softInner-softOuter*.65,0.,1.);
          vec3 thinWarm=mix(surf*vec3(.52,.27,.075),vec3(.36,.18,.055),.36);
          vec3 thinCool=mix(surf*vec3(.36,.42,.54),vec3(.14,.18,.28),.36);
          inkCol=mix(inkCol,mix(thinCool,thinWarm,warm),isInner*.72);

          col=mix(col,inkCol,inkW);
          drawn=inkW>.5;
        }
      }
    }

    if(!drawn){
      col=mix(col,airColor(ray),air*(fighter?.32:slate?1.:.30));
      float shaft=texture2D(uBeamTex,vUv).r*uBeam;
      float depth=open?.62:1.-exp(-here*(fighter?.026:.055));
      col+=vec3(.66,.40,.19)*smoothstep(.05,.62,shaft)*depth;
    }
    col+=bloom*(fighter?.62:1.)+haze*(fighter?.20:.62)*(drawn?.3:1.);
    if(!fighter){
      vec2 corners=2.*vUv-1.;
      col*=uExposure*(1.-.34*smoothstep(.42,1.9,dot(corners,corners)));
    }
    gl_FragColor=vec4(finish(col,fighter,open?.013:.010),1.);
  }`,pg=`
  uniform sampler2D uPicture;
  uniform vec2 uGrid,uScreen;
  uniform bool uCrisp;
  varying vec2 vUv;
  void main(){
    vec2 st=vUv;
    if(uCrisp){
      vec2 p=vUv*uGrid,cell=floor(p),off=p-cell-.5,per=max(vec2(1.),uScreen/uGrid);
      vec2 flat2=.5-.5/per;
      st=(cell+.5+(off-clamp(off,-flat2,flat2))*per)/uGrid;
    }
    gl_FragColor=vec4(texture2D(uPicture,st).rgb,1.);
  }`,$b=`
  ${Jm}
  uniform bool uSpriteInk;
  // Crisp Pikachu eyes, eye catchlights, inverted-triangle nose, and 'w' smile anchored in
  // bind-pose local coordinates so they stay crisp on the logical screen and track all 33+ animations.
  vec3 pikachuFaceDetail(vec3 c,vec3 bp,float pxW,out bool hit,out bool cleanYellow){
    hit=false;
    cleanYellow=false;
    if(bp.z<.045||bp.y<.505||bp.y>.662||abs(bp.x)>.150)return vec3(0.);
    if(c.r>.70&&c.r>c.g*1.75&&c.g<.48)return vec3(0.);
    float lum=dot(c,vec3(.299,.587,.114));
    float ax=abs(bp.x);

    // The stretched painted pupils are replaced in bind space in all three modes.
    vec2 e=vec2(ax-.104,bp.y-.606);
    if(length(e)<.052&&bp.z>.05){
      cleanYellow=true;
      float h=uFace.y,bank=uFace.z;
      float lid=.035*h+bank*(.5*e.x-.012)+.006*(1.-h);
      float line=.006*(1.-h)+.52*bank*e.x-.006*pow(abs(e.x)/.034,2.);
      if(h<.28){
        hit=abs(e.x)<.035&&abs(e.y-line)<max(.005,pxW*.48);
        return vec3(.13,.058,.04);
      }
      if(length(e)<.035&&e.y<lid&&e.y>-.036*h){
        hit=true;
        vec2 shine=e-vec2(-.010,min(.014,lid-.010));
        if(length(shine)<max(.010,pxW*.48))return vec3(1.,.985,.96);
        return mix(vec3(.068,.04,.043),vec3(.32,.135,.045),smoothstep(.011,.037,-e.y));
      }
      return vec3(0.);
    }

    // 2. Crisp little inverted-triangle nose (centered at x=0, y=0.573)
    if(ax<.028&&bp.y>.558&&bp.y<.588&&bp.z>.115){
      float nDy=max(0.,max(.568-bp.y,bp.y-.5775));
      float nHW=mix(.0035,.015,clamp((bp.y-.5675)/.010,0.,1.));
      float nD=length(vec2(max(0.,ax-nHW),nDy));
      if(nD<max(.0020,pxW*.46)||(nD<.006&&lum<.46)){
        hit=true;
        return vec3(.095,.055,.048);
      }
      cleanYellow=true;
    }

    // 3. Crisp cute 'w' smile mouth (anchored to the muzzle)
    if(ax<.068&&bp.y>.505&&bp.y<.551&&bp.z>.105){
      float ang=min(ax,.058)/.058*4.55;
      float yM=.531+.007*cos(ang)-.004*uFace.z;
      float width=.037*uFace.x;
      if(ax<width&&length(vec2(ax,(bp.y-.529)*1.95))<width){
        hit=true;
        return bp.y<.522?vec3(.82,.26,.25):vec3(.28,.067,.063);
      }
      float slope=-.549*sin(ang);
      float dCurve=abs(bp.y-yM)/sqrt(1.+slope*slope);
      float dEnd=max(0.,ax-.058);
      float mD=length(vec2(dCurve,dEnd));
      if(mD<max(.0026,pxW*.44)){
        hit=true;
        return vec3(.145,.068,.042);
      }
      cleanYellow=true;
    }
    return vec3(0.);
  }

  vec3 charPalette(vec3 c,float key,vec3 bp,float pxW){
    bool faceHit=false,cleanYellow=false;
    vec3 faceCol=pikachuFaceDetail(c,bp,pxW,faceHit,cleanYellow);
    vec3 result=vec3(.942,.782,.180);
    if(uSpriteInk||uCel){
      // The scan has unequal painted eye rims. Keep a single outline and
      // catchlight on each side instead of sampling a second, offset pupil.
      vec2 eye=vec2(abs(bp.x)-.104,bp.y-.606);
      bool cheek=c.r>.70 && c.g<.48 && c.r>1.75*c.g;
      if(bp.z>.018 && length(eye)<.070 && !cheek){
        cleanYellow=true;
      }
      result=spriteFill(c,key,cleanYellow);
      if(faceHit)result=faceCol.r>.9?ink_white:faceCol.r>.65?ink_blush:ink_ink;
      // Small painted accents follow the skin. Do not put a round, moving
      // highlight on every limb, the back and the muzzle.
      else if(all(equal(result,ink_yellow))){
        if(bp.y>.68 && bp.y<.81 && abs(bp.x)<.15 && bp.z>-.065){
          vec2 patchUV=vec2(bp.x+.052,bp.y-.746-.21*(bp.x+.052));
          float band=abs(patchUV.x)/.070+abs(patchUV.y)/.026;
          if(band<1.0)result=band<.46?ink_shine:ink_light;
        }else if((bp.z<-.37 || bp.y>.795) && key>.70){
          result=key>.812?ink_shine:ink_light;
        }
      }else if(cheek && bp.y>.55 && key>.34)result=ink_blush;
    }else if(faceHit)result=faceCol;
    else if(!cleanYellow&&c.b>.72&&c.g>.72&&c.r>.72)result=vec3(.955,.945,.900);
    else if(!cleanYellow&&c.r<.28&&c.g<.24&&c.b<.24)result=vec3(.110,.075,.067);
    else if(!cleanYellow&&c.g<.52&&c.r<.72)result=key<.06?vec3(.325,.148,.062):vec3(.445,.210,.078);
    else if(c.r>c.g*1.75&&c.g<.48)result=key<.04?vec3(.650,.105,.082):vec3(.825,.185,.118);
    else if(key<-.42)result=vec3(.715,.368,.075);
    else if(key<-.12)result=vec3(.838,.525,.094);
    else if(key<.20)result=vec3(.910,.672,.130);
    else if(key>.84)result=vec3(.972,.888,.425);
    return result;
  }`,Jb=`
  ${jm}
  vec3 pikachuFaceDetail(vec3 c,vec3 bp,float pxW,out bool hit,out bool cleanYellow){
    hit=false;cleanYellow=false;return vec3(0.);
  }
  vec3 charPalette(vec3 c,float key,vec3 bp,float pxW){
    if(c.r<.22&&c.g<.22&&c.b<.25)return vec3(.095,.125,.185);
    if(c.r>c.b+.14&&c.r-c.g>.11&&c.g<c.r*.78&&c.r<.74){
      if(key<-.36)return vec3(.230,.160,.130);
      if(key<-.04)return vec3(.340,.230,.165);
      if(key<.28)return vec3(.460,.305,.200);
      return vec3(.585,.408,.275);
    }
    if(c.r>c.b+.06&&c.r>=.30&&c.g>=.24){
      if(key<-.36)return vec3(.600,.490,.345);
      if(key<-.02)return vec3(.740,.635,.465);
      if(key<.74)return vec3(.845,.745,.545);
      return vec3(.915,.815,.615);
    }
    if(c.b>c.r+.06){
      if(key<-.45)return vec3(.195,.285,.435);
      if(key<-.14)return vec3(.275,.380,.540);
      if(key<.16)return vec3(.360,.495,.675);
      if(key<.76)return vec3(.445,.590,.750);
      return vec3(.575,.700,.810);
    }
    if((c.r+c.g+c.b)/3.>.68){
      if(key<-.18)return vec3(.600,.645,.655);
      if(key<.48)return vec3(.755,.790,.770);
      return vec3(.895,.875,.790);
    }
    if(key<-.30)return vec3(.155,.200,.295);
    if(key<.05)return vec3(.300,.335,.370);
    if(key<.45)return vec3(.470,.515,.540);
    return vec3(.615,.660,.670);
  }`;function a3(i,t,e,n=!1){let s=tg(n);t.shadowMap.enabled=!0,t.shadowMap.type=Da;let r={value:!1},o={...ng(),uProtectHero:{value:!1},uHeroDepth:{value:null}},a,c,l,h=new Gs({colorWrite:!1}),u=new wi(16638651,1.46);u.position.copy(mg),u.castShadow=!0,u.shadow.mapSize.set(2048,2048),u.shadow.camera.near=2,u.shadow.camera.far=48;let d=14.5;u.shadow.camera.left=-d,u.shadow.camera.right=d,u.shadow.camera.top=d,u.shadow.camera.bottom=-d,u.shadow.bias=-45e-5,u.shadow.normalBias=.038,u.shadow.radius=2.2,i.add(u),i.add(u.target);let f=new Jr(9609174,4666426,.52);i.add(f);let m=new wi(9614571,.34);m.position.set(10,6,-11),i.add(m);function x(q,vt){let Mt=new Yr({map:vt}),L={...s.uniforms,...o,uSunDir:{value:uf.clone()},uGiant:{value:!1},uFace:{value:new Jt(0,1,0,0)},uStream:{value:0},uToon:{value:!0},uSpriteInk:{value:!1},uCel:r,uCharge:{value:0},uBoost:{value:0},uSteel:{value:-1},uRetract:{value:0},uFade:{value:0}};return Mt.userData.extra=L,Mt.onBeforeCompile=$=>{Object.assign($.uniforms,L),$.vertexShader=$.vertexShader.replace("#include <common>",`#include <common>
          varying vec3 vLitPoint;
          varying vec3 vWorldNormal3D;
          varying vec3 vViewNormal3D;
          varying vec3 vLocalPos3D;
          varying vec3 vBindPos3D;
          ${q==="blastoise"?"attribute float throat; varying float vThroat; attribute vec3 shellDirection; varying vec3 vShellDirection;":""}`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
          vLitPoint=(modelMatrix*vec4(transformed,1.)).xyz;
          vWorldNormal3D=normalize(mat3(modelMatrix)*objectNormal);
          vViewNormal3D=normalize(transformedNormal);
          vLocalPos3D=transformed;
          vBindPos3D=position;
          ${q==="blastoise"?"vThroat=throat; vShellDirection=shellDirection;":""}`),$.fragmentShader=$.fragmentShader.replace("#include <map_fragment>",q==="blastoise"?`
          #ifdef USE_MAP
            diffuseColor*=texture2D(map,vMapUv,uCel||(uToon&&uSpriteInk)?-1.25:0.);
          #endif`:"#include <map_fragment>").replace("#include <common>",`#include <common>
          varying vec3 vWorldNormal3D;
          varying vec3 vViewNormal3D;
          varying vec3 vLocalPos3D;
          varying vec3 vBindPos3D;
          varying vec3 vLitPoint;
          ${eg}
          uniform vec3 uSunDir;
          uniform bool uToon;
          uniform bool uCel;
          uniform float uCharge,uBoost,uSteel,uFade;
          uniform bool uGiant;
          uniform vec4 uFace;
          uniform float uStream;
          ${ff}
          ${q==="blastoise"?Jb+Qm+$m:$b}`).replace("#include <opaque_fragment>",`
          ${q==="blastoise"?"if(blocksHero())discard;":""}
          // Defeat burning-ember dissolution from top down
          float ember=0.;
          if(uFade>0.){
            vec2 tx=floor(gl_FragCoord.xy*.5);
            float grain=fract(sin(dot(tx,vec2(12.9898,78.233)))*43758.5453);
            float left=clamp(1.-vLocalPos3D.y,0.,1.)+.34*grain-1.36*uFade;
            if(left<0.)discard;
            ember=1.-smoothstep(0.,.10,left);
          }

          vec3 rawAlbedo=sRGBTransferOETF(vec4(diffuseColor.rgb,1.)).rgb;
          if(uGiant && rawAlbedo.r>rawAlbedo.b+.032 && rawAlbedo.r<.41)
            rawAlbedo=rawAlbedo*vec3(1.84,1.46,1.3)+vec3(.008,.024,.034);
          vec3 wn=normalize(vWorldNormal3D);
          vec3 vn=normalize(vViewNormal3D);
          float shMask=1.;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            DirectionalLightShadow dl0=directionalLightShadows[0];
            shMask=receiveShadow?getShadow(directionalShadowMap[0],dl0.shadowMapSize,dl0.shadowIntensity,dl0.shadowBias,dl0.shadowRadius,vDirectionalShadowCoord[0]):1.;
          #endif
          float sh=mix(.58,1.,shMask);
          float ndl=dot(wn,uSunDir);
          float fill=dot(vn,normalize(vec3(-.22,.42,.88)));
          float key=(.62*ndl+.30*fill)*sh-.06;
          float pxW=clamp(.5*(fwidth(vBindPos3D.x)+fwidth(vBindPos3D.y)),.001,.022);

          vec3 col;
          if(uToon){
            if(uCel){
              ${q==="pikachu"?`
              // A broad two-tone shadow and small painted accents. Use
              // vertical light in world space so orbiting won't relight the face.
              float painted=.82*wn.y-.16*vn.x+.17*vn.z;
              col=charPalette(rawAlbedo,painted,vBindPos3D,pxW);
              if(all(equal(col,ink_gold)))col=ink_yellow;
              if(all(equal(col,ink_umber)))col=ink_amber;
              if(all(equal(col,ink_ochre)))col=ink_bark;
              if(all(equal(col,ink_cheekShade)))col=ink_cheek;
              `:`
              // Keep the painted folds, belly plates and blue skin on
              // separate ramps. Broad shadows replace round limb highlights.
              vec3 painted=vec3(.16*vn.x,.27+.38*wn.y,.18+.10*vn.z);
              col=blastoiseFill(rawAlbedo,painted);
              if(all(equal(col,bt_mid)))col=wn.y<-.25?bt_shade:bt_skin;
              else if(all(equal(col,bt_sky))&&wn.y<.82)col=bt_skin;
              else if(all(equal(col,bt_deepBlue)))col=bt_shade;
              else if(all(equal(col,bt_ochre))&&wn.y<.7)col=bt_shell;
              else if(all(equal(col,bt_sand)))col=bt_tan;
              else if(all(equal(col,bt_cream)))col=bt_belly;
              `}
            }else if(uSpriteInk){
              ${q==="pikachu"?"col=charPalette(rawAlbedo,spriteLight(vn),vBindPos3D,pxW);":"col=blastoiseFill(rawAlbedo,vn);"}
            }else col=charPalette(rawAlbedo,key,vBindPos3D,pxW);
          }else{
            float rimL=pow(1.-max(0.,vn.z),2.6)*.12;
            float spec=pow(max(0.,key+.15),18.)*.05;
            col=clamp(rawAlbedo*(.64+.32*key)*sh+vec3(.92,.95,.98)*(rimL+spec),0.,1.);
            bool fHit=false,fClean=false;
            vec3 fCol=pikachuFaceDetail(rawAlbedo,vBindPos3D,pxW,fHit,fClean);
            if(fClean)col=vec3(.99,.79,.16)*(.75+.23*key);
            if(fHit)col=fCol;
          }

          ${q==="blastoise"?"col=expressiveFace(col,vBindPos3D,pxW,key); col=shadeSockets(col,uCel||(uToon&&uSpriteInk));":""}

          // Preserve the painted material steps, then shade on deformed
          // world normals. Tiny dark facial features never pick up the rim.
          float facing=dot(wn,normalize(cameraPosition-vLitPoint));
          float sideKey=smoothstep(-.33,.54,ndl)*shMask;
          float skyFill=smoothstep(-.84,.55,wn.y);
          float keyLight=.68*sideKey+.32*skyFill;
          if(uToon)keyLight=floor(keyLight*3.+.45)/3.;
${q==="blastoise"?`
          // A heavy body sits in the dark from the knees down. The belly and
          // the underside of the arms turn away from the only open light.
          float mass=smoothstep(-.35,uGiant?4.6:2.3,vLitPoint.y+.55*wn.y);
          mass=uToon?floor(mass*4.+.5)/4.:mass;`:"const float mass=1.;"}
          vec3 ambient=mix(${q==="pikachu"?"vec3(.93,.84,.70)":"vec3(.71,.685,.75)"},vec3(1.03,.97,.89),keyLight)*mix(vec3(.60,.60,.72),vec3(1.),mass);
          vec3 bounce=courtLight(vLitPoint,wn);
          float rimPower=pow(1.-clamp(facing,0.,1.),2.);
          vec3 edgeLight=mix(vec3(.32,.55,.9),vec3(1.,.75,.38),sideKey);
          float skin=smoothstep(.14,.44,max(col.r,max(col.g,col.b)));
          float grazing=uToon?step(.26,rimPower)*.6:rimPower;
          float fire=fireLight(vLitPoint);
          col=col*ambient+skin*(vec3(.045,.039,.045)+edgeLight*grazing*(.17+.38*sideKey)
            +bounce*(.69+.53*rimPower)+fire*vec3(.56,.21,.054));
          ${q==="pikachu"?"if(uProtectHero)col+=skin*vec3(.115,.084,.014)*(1.-.55*keyLight);":""}
          // Iron Defense animated steel glint on Blastoise brown shell scutes!
          float glint=0.;
          bool scute=rawAlbedo.r<.74&&rawAlbedo.r-rawAlbedo.g>.11&&rawAlbedo.g<rawAlbedo.r*.78&&rawAlbedo.r>rawAlbedo.b+.14;
          ${q==="blastoise"?"if(uCel||(uToon&&uSpriteInk))scute=brownScute(col);":""}
          if(uSteel>=0.&&scute){
            float band=abs(vLocalPos3D.x+.65*vLocalPos3D.y-(mod(uSteel,1.05)*1.8-.85));
            glint=band<.055?.42:band<.14?.17:0.;
            col=vec3(.74,.96,1.10)*col.r+vec3(.02,.05,.09)+glint;
          }

          // Powered-up Pikachu 3D Fresnel electric rim aura
          if(uBoost>0.){
            float f=pow(1.-max(0.,vn.z),2.1);
            col+=vec3(1.,.64,.075)*f*uBoost*.65;
          }

          col=mix(col,vec3(.98,.80,.34),ember);
          col+=uCharge*mix(vec3(.074,.083,.18),vec3(.18,.099,.009),uBoost);
          gl_FragColor=vec4(clamp(col,0.,1.),1.);`).replace("#include <colorspace_fragment>","")},Mt.customProgramCacheKey=()=>"poketsoul-char3d-"+q,Mt}let g=new Map;function p(q,vt){let Mt=q.toFixed(2)+"_"+vt;return g.has(Mt)||g.set(Mt,new Ee({uniforms:{...o,uEdgeStrength:{value:q},uActor:{value:vt==="pikachu"?1:vt==="blastoise"?2:0}},vertexShader:qb,fragmentShader:Yb})),g.get(Mt)}let b=[];function v(q,vt=1,Mt="generic"){b.push({object:q,strength:vt,kind:Mt}),Mt==="pikachu"&&(a=q,c=q.getObjectByProperty("isSkinnedMesh",!0))}let _=320,w=180,A=new be(_,w,{...el,depthBuffer:!0});A.depthTexture=new Si(_,w);let C=new be(_,w,{...el,type:Bn,depthBuffer:!0}),P=new be(_,w,{...el,depthBuffer:!1}),S={value:1},y=new ti(2,2),E=new Sn(-1,1,1,-1,0,1),D=new Ee({uniforms:{uWindow:o.uWindow,uProtectHero:o.uProtectHero,uEdgeTex:{value:C.texture},uTexel:{value:new ut(1/_,1/w)},uDots:{value:!0},uCel:r,uSceneDepth:{value:A.depthTexture},uNearFar:{value:new ut},uLine:S},depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:Zb}),F=new Qn;F.add(new ve(y,D));let k=fg(t),U=new Ee({uniforms:{...k.uniforms,uCourtLut:{value:lf(cg)},uActorLut:{value:lf(lg,2.2)},uColorTex:{value:A.texture},uDepth:{value:A.depthTexture},uPlanes:D.uniforms.uNearFar,uGlow:{value:0},uMaskTex:{value:P.texture},uTexel:{value:new ut(1/_,1/w)},uToon:{value:!0},uDots:{value:!0},uHandheld:{value:!0},uExposure:{value:.94},uCel:r,uLine:S},depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:Kb}),O=new Qn;O.add(new ve(y,U));let W=new be(_,w,{...dg,depthBuffer:!1}),B=new Ee({uniforms:{uPicture:{value:W.texture},uGrid:{value:new ut(_,w)},uScreen:{value:new ut(1,1)},uCrisp:{value:!0}},depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:pg}),tt=new Qn;tt.add(new ve(y,B));let et=new zt,st=[];function bt(q,vt){let Mt=q/Math.max(1,vt),L=e.dots?rg(e,Mt):Math.min(900,Math.max(480,vt)),$=Math.max(1,Math.round(L*Mt)),Y=Math.max(120,L);($!==_||Y!==w)&&(_=$,w=Y,A.setSize($,Y),C.setSize($,Y),P.setSize($,Y),W.setSize($,Y),_t?.setSize($,Y),Et?.setSize($,Y),B.uniforms.uGrid.value.set($,Y),D.uniforms.uTexel.value.set(1/$,1/Y),U.uniforms.uTexel.value.set(1/$,1/Y));let J=e.dots?_e:Me;A.texture.magFilter!==J&&(A.texture.minFilter=A.texture.magFilter=J,A.texture.needsUpdate=!0,P.texture.minFilter=P.texture.magFilter=J,P.texture.needsUpdate=!0)}let _t=null,Et=null,Rt=null,Q=tt.children[0];function G(q,vt=!1,Mt=!1,L=null){if(!L){_t&&(_t.dispose(),Et?.dispose(),Et=null,Rt.dispose(),_t=Rt=null),it(q,vt,Mt,W),t.setRenderTarget(null),t.render(tt,E);return}_t||(_t=new be(_,w,{...dg,depthBuffer:!1}),Rt=new Ee({uniforms:{...B.uniforms,uRight:{value:_t.texture},uLeft:{value:W.texture},uPeel:{value:0},uCut:{value:L.axis}},depthTest:!1,depthWrite:!1,vertexShader:B.vertexShader,fragmentShader:pg.replace("void main(){",`
          uniform sampler2D uRight,uLeft;
          uniform float uPeel;
          uniform vec3 uCut;
          void main(){`).replace("gl_FragColor=vec4(texture2D(uPicture,st).rgb,1.);",`
          vec2 uv=vUv-.5;
          float dist=dot(uv,uCut.xy)/length(uCut.xy/uScreen);
          vec2 move=normalize(uCut.xy)*uPeel;
          float gap=abs(dist)-dot(move,uCut.xy)/length(uCut.xy/uScreen);
          float d=abs(gap);
          vec2 tile=clamp(st-sign(dist)*move,0.,1.);
          vec3 color=gap<0.?texture2D(uPicture,st).rgb:
            (dist<0.?texture2D(uLeft,tile).rgb:texture2D(uRight,tile).rgb);
          float edge=clamp(.005*min(uScreen.x,uScreen.y),2.,5.);
          vec3 amber=mix(vec3(.87,.45,.17),vec3(1.,.91,.62),1.-smoothstep(.04,.62,length(uv)));
          float core=1.-smoothstep(.26*edge,.26*edge+1.,d);
          float stroke=1.-smoothstep(edge,edge+1.,d);
          color*=1.-uCut.z*.48*exp(-d/(6.*edge));
          color=mix(color,mix(vec3(.06,.042,.05),amber,core),uCut.z*stroke);
          gl_FragColor=vec4(color,1.);`)}));let $=L.axis.z>.025,Y=L.peel>0;L.peel===0&&!Et&&(Et=_t.clone()),Rt.uniforms.uCut.value=L.axis,Rt.uniforms.uLeft.value=(Et??W).texture,Rt.uniforms.uPeel.value=Y?Et?.78*L.peel:1:0,Y?it(q,vt,Mt,W):(it(L.right,vt,!1,_t,$?"pikachu":null),it(L.left,vt,!1,Et??W,$?"blastoise":null)),t.setRenderTarget(null),Q.material=Rt,t.render(tt,E),Q.material=B}function it(q,vt,Mt,L,$=null){U.uniforms.uGlow.value=vt?n?.42:1:0;let Y=t.getSize(new ut);bt(Y.x,Y.y),k.setSize(_,w),k.aim(q,uf,s.uniforms.courtClock.value),B.uniforms.uScreen.value.copy(Y),B.uniforms.uCrisp.value=!!e.dots,r.value=!!(e.cel&&e.toon),D.uniforms.uNearFar.value.set(q.near,q.far);let J=r.value||e.dots&&e.spriteInk!==!1,nt=a?q.position.distanceTo(a.position):1;if(S.value=ct.smoothstep(.5*w*q.projectionMatrix.elements[5]/Math.max(.1,nt),36,62),o.uProtectHero.value=!!(Mt&&c&&a.visible),o.uProtectHero.value){ig(o,a.position,q,_,w),l||(l=new be(_,w,{...el,depthBuffer:!0}),l.depthTexture=new Si(_,w),o.uHeroDepth.value=l.depthTexture),l.setSize(_,w);let lt=c.material,Ft=t.shadowMap.autoUpdate;t.shadowMap.autoUpdate=!1,c.material=h,t.setRenderTarget(l),t.clearDepth(),t.render(a,q),c.material=lt,t.shadowMap.autoUpdate=Ft}let ft=$&&b.find(lt=>lt.kind===$)?.object,ht=ft?.visible;if(ft&&(ft.visible=!1),t.setRenderTarget(A),t.render(i,q),ft&&(ft.visible=ht),e.toon&&b.length){let lt=[];for(let I of i.children)lt.push(I.visible),I.visible=!1;st.length=0;for(let I of b){let M=I.object;if(M===ft)continue;let V=M;for(;V&&V!==i;)V.visible=!0,V=V.parent;if(M.userData.activeVisible===!1){M.visible=!1;continue}M.traverse(X=>{X.isMesh&&X.visible&&!X.userData.noEdge&&(st.push([X,X.material]),X.material=p(I.strength,I.kind))})}t.getClearColor(et);let Ft=t.getClearAlpha(),Bt=t.shadowMap.autoUpdate;t.shadowMap.autoUpdate=!1,t.setClearColor(0,0),t.setRenderTarget(C),t.clear(!0,!0,!1),t.render(i,q);for(let[I,M]of st)I.material=M;st.length=0;for(let I=0;I<i.children.length;I++)i.children[I].visible=lt[I];t.setClearColor(et,Ft),t.shadowMap.autoUpdate=Bt,D.uniforms.uDots.value=J,t.setRenderTarget(P),t.render(F,E)}U.uniforms.uToon.value=e.toon,U.uniforms.uDots.value=J,U.uniforms.uHandheld.value=e.dots,U.uniforms.uExposure.value=e.toon?.95:.9,k.render(A),t.setRenderTarget(L),t.render(O,E)}function ot(q){q.onBeforeCompile=vt=>{Object.assign(vt.uniforms,o),vt.fragmentShader=ff+`
`+vt.fragmentShader.replace("#include <opaque_fragment>",`if(blocksHero())discard;
#include <opaque_fragment>`)}}return{sun:u,hemi:f,rim:m,light:s,protectHero:ot,height:()=>w,sunDir:uf,createCharacterMaterial:x,registerOutlined:v,render:G}}var{smoothstep:Te,lerp:nl}=ct;function jb(i,t){let e=Math.abs(i-(t?0:.005))/(t?.082:.14);return t?.575-.005*Math.sin(e*6)**2+.022*Te(e,1.06,1.48):.789-.016*Te(e,.39,.82)+.048*Te(e,.82,1.16)}function h3(i,t=!1){let e=i.geometry,n=e.attributes,s=n.position,r=s.count,o=t?.232:.286,a=t?.596:.81,c=t?.129:.176,l=e.morphTargetsRelative,h=e.morphAttributes.position[0],u={...n,fold:h},d=[],f=new Map,m=[],x=Object.fromEntries(Object.keys(u).map(y=>[y,[]])),g=[],p=[],b=[],v=y=>s.getY(y)-jb(s.getX(y),t),_=new R;function w(y,E,D,F,k=0){let U=Math.abs(y),O=Te(D,o,o+.072)*(1-Te(U,c-.038,c)),W=O*Te(E,t?.475:.635,a-.058)*(F?1:1-Te(E,a-.01,a+.056)),B=(F?.47:-.052)*W,tt=Math.cos(B),et=Math.sin(B),st=(E-a)*(tt-1)-(D-o)*et,bt=(D-o)*(tt-1)+(E-a)*et,_t=O*k,Et=(G,it,ot,q)=>G.push(it+(l?0:y),ot+(l?0:E),q+(l?0:D));Et(p,-y*_t*.135,st,bt-_t*(t?.05:.065));let Rt=(E-(t?.662:.912))/(t?.035:.052),Q=(1-Te(Math.abs(Rt),.32,1))*Te(U,.006,.04)*(1-Te(U,t?.079:.104,t?.123:.158))*Te(D,t?.19:.235,t?.265:.302);Et(b,-Math.sign(y)*.005*Q,Q*(U*.16-.015),.009*Q)}for(let y=0;y<r;y++)w(s.getX(y),s.getY(y),s.getZ(y),v(y)<0);function A(y,E){y>E&&([y,E]=[E,y]);let D=y*r+E;if(f.has(D))return f.get(D);let F=v(y)/(v(y)-v(E)),k=new Map;for(let bt of[y,E])for(let _t=0;_t<4;_t++){let Et=n.skinIndex.getComponent(bt,_t),Rt=(bt===y?1-F:F)*n.skinWeight.getComponent(bt,_t);k.set(Et,(k.get(Et)??0)+Rt)}let U=[...k].sort((bt,_t)=>_t[1]-bt[1]).slice(0,4),O=U.reduce((bt,_t)=>bt+_t[1],0),W=nl(s.getX(y),s.getX(E),F),B=nl(s.getY(y),s.getY(E),F),tt=nl(s.getZ(y),s.getZ(E),F);function et(bt){let _t=r+g.length;g.push(bt);for(let[it,ot]of Object.entries(u))for(let q=0;q<ot.itemSize;q++){let vt=it==="skinIndex"?U[q]?.[0]??0:it==="skinWeight"?(U[q]?.[1]??0)/O:nl(ot.getComponent(y,q),ot.getComponent(E,q),F);x[it].push(vt)}let Et=bt<0?1:Math.max(0,bt-1);w(W,B,tt,!1);let Rt=p.splice(-3);b.length-=3,w(W,B,tt,!0);let Q=p.splice(-3);b.length-=3;let G=Math.sin(Math.PI*Et);w(W,B,tt,!1,G);for(let it=0;it<3;it++)p[p.length-3+it]+=Et*(Q[it]-Rt[it]);return _t}let st={x:W,y:B,z:tt,hi:et(0),lo:et(-1),inside:[1,1.23,1.59,1.82,2].map(et)};return f.set(D,st),tt>(t?.362:.408)&&Math.abs(W)<.046&&m.push(st),st}let C=e.index.array;for(let y=0;y<C.length;y+=3){let E=C[y],D=C[y+1],F=C[y+2];if(Math.max(s.getZ(E),s.getZ(D),s.getZ(F))<=o||Math.min(Math.abs(s.getX(E)),Math.abs(s.getX(D)),Math.abs(s.getX(F)))>c||v(E)<0==v(D)<0&&v(E)<0==v(F)<0){d.push(E,D,F);continue}let k=[],U=[],O=[],W=[E,D,F];for(let et=0;et<3;et++){let st=W[et],bt=W[(et+1)%3],_t=v(st)>=0;if((_t?k:U).push(st),_t===v(bt)>=0)continue;let Et=A(st,bt);k.push(Et.hi),U.push(Et.lo),_t?O[0]=Et:O[1]=Et}for(let et of[k,U])d.push(et[0],et[1],et[2]),et.length===4&&d.push(et[0],et[2],et[3]);let B=O[0].inside,tt=O[1].inside;for(let et=1;et<B.length;et++)d.push(B[et-1],B[et],tt[et-1],tt[et-1],B[et],tt[et])}for(let[y,E]of Object.entries(u)){let D=E.array.constructor,F=new D(r*E.itemSize+x[y].length);F.set(E.array),F.set(x[y],r*E.itemSize);let k=new se(F,E.itemSize,E.normalized);y==="fold"?e.morphAttributes.position[0]=k:e.setAttribute(y,k)}let P=new Float32Array(r+g.length);P.set(g,r),e.setAttribute("throat",new se(P,1)),e.setIndex(d),e.morphAttributes.position.push(new se(new Float32Array(p),3),new se(new Float32Array(b),3)),i.updateMorphTargets();let S=[-.022,0,.022].map(y=>m.reduce((E,D)=>Math.abs(E.x-y)<Math.abs(D.x-y)?E:D));return y=>{y.setScalar(0);for(let E of S)y.addScaledVector(i.getVertexPosition(E.hi,_),.46),y.addScaledVector(i.getVertexPosition(E.lo,_),.54);return y.multiplyScalar(1/S.length).applyMatrix4(i.matrixWorld)}}function u3(i){let t=i.geometry,e=t.attributes.position,n=new Float32Array(3*e.count),s=new Float32Array(3*e.count);for(let r=0;r<e.count;r++){let o=e.getX(r),a=e.getY(r),c=e.getZ(r),l=Math.abs(o),h=Te(c,.041,.118)*(1-Te(l,.058,.153))*Te(a,.417,.487)*(1-Te(a,.508,.56));n[r*3+1]=-.024*h,n[r*3+2]=-.007*h;let u=Te(c,.013,.064)*Te(l,.022,.087)*(1-Te(l,.135,.188))*Te(a,.524,.578)*(1-Te(a,.642,.72));s[r*3+1]=u*((l-.105)*.14-.005),s[r*3+2]=u*.008}t.morphTargetsRelative=!0,t.morphAttributes.position=[new se(n,3),new se(s,3)],i.updateMorphTargets()}var{smoothstep:Ie}=ct,{sin:Gn,cos:df,PI:pf}=Math,Rn=(i,t,e,n)=>Ie(i,t-e,t)*(1-Ie(i,t,t+n));function p3(i,t,e){let n=t?.impactPhase;if(i.accent=!0,i.beat=n==null?0:Rn(i.u,n,.145,.29),i.load=n==null?0:Rn(i.u,n-.158,.24,.153)*Ie(i.u,0,.115),e?.active&&i.group===e.clock.move.id){let{time:s,move:r}=e.clock,o=a=>{i.beat=Math.max(i.beat,Rn(s,a,.16,.28)),i.load=Math.max(i.load,Rn(s,a-.18,.3,.18))};if(r.beats)for(let a of r.beats)o(a.at);else if(r.id==="laser")o(r.impact);else for(let a of r.markers??[])a.event==="burst"&&o(a.at)}}function vg(i,t){let e=i.skeleton.bones,n=i.skeleton.boneInverses.map((l,h)=>{let{x:u,y:d,z:f}=new R().setFromMatrixPosition(l.clone().invert()),m=Ie(d,t?.14:.045,t?.56:.32),x=Ie(d,t?.63:.43,t?.82:.63)*(t?Ie(f,.09,.24):1),g=t?Ie(Math.abs(u),.16,.32)*Ie(d,.19,.42):Ie(f,.03,.18)*(1-Ie(d,.33,.54));return{i:h,upper:m,crown:x,arms:g,side:Math.sign(u)}}).filter(l=>l.i&&l.upper>0),s=new R,r=new ie,o=new R,a=new Ze(0,0,0,"YXZ"),c=new ie;return function(h,u){let{clip:d,u:f,beat:m,load:x,fall:g=0}=h,p=2*pf*f,b=Gn(u*(t?3.15:4.8)),v=0,_=0,w=0,A=0,C=0,P=0,S=0;if(d==="idle"||d==="tired"||d==="guardLoop"||d==="chargeLoop"){let y=d==="tired"?1.65:1;v=-.021*b*y,w=.014*Gn(u*2.1),A=-.005*y*b,C=.016*Gn(u*3.6-.8),P=.017*b,(d==="chargeLoop"||d==="guardLoop")&&(v+=.068,A+=.016+.003*Gn(u*19),C-=.06)}else if(/^(walk|reverse|run|barrage_march|guardwalk|sideLeft|sideRight|crouchDown)$/.test(d)){let y=d==="run",E=y?1.3:1;v=(y?.047:0)+.025*E*df(p*2),_=.043*Gn(p),w=(t?.042:.027)*Gn(p-.57),C=-.023*E*df(p*2-.74),P=.03*Gn(p),A=(t?.009:.004)*(1-df(p*2))}else if(d==="hydro_pump"){let y=Ie(f,.17,.44),E=Ie(f,.45,.56),D=1-Ie(f,.67,.95),F=(.26*E-.12*y)*D;v=F,C=-.58*F,A=.022*E*D,S=E*D,P=.115*y*D,w=.014*E*D*Gn(u*12)}else if(d==="stun"){let y=Ie(f,0,.28)*(1-Ie(f,.7,1));v=y*(.079+.036*b)-.12*g,_=.16*g+.046*y,w=-.094*y+.15*g,C=.075*y-.14*g,P=.36*g-.09*y}else if(/^(hit|hitHard|down)$/.test(d)){let y=Rn(f,.21,.21,.49);v=-.16*y,w=-.115*y,C=-.075*y,P=.24*y}else if(d==="drink"||d==="guard"||d==="charge")v=(d==="drink"?-.09:.07)*Gn(pf*f),C=-v*.6;else if(/^(shell_|screw|roll|boxing_roll|boxing_low_tail|boxing_spin_combo)/.test(d)){if(v=.072*Rn(f,.115,.115,.095)+.09*Rn(f,.887,.1,.113),!v)return}else{let y=/^(heavy|power|hammer|surf|iron)/.test(d),E=/^(atk2|heavy2|boxing_jab|parry|power2)/.test(d)?-1:1,D=d.startsWith("water_"),F=(y?1.3:1)*(m-x*.71);if(v=(D?-.106:.092)*F,C=-.58*v,_=(D?0:.108)*F*E,w=-.049*E*F,A=.018*x+.009*m,P=.068*x,t){let k=1-Ie(m,.54,1);_*=k,v*=k,w*=k,C*=k,A*=k}}o.set(0,t?.36:.19,0);for(let{i:y,upper:E,crown:D,arms:F,side:k}of n){let U=e[y],O=E*Ie(U.position.y,.025,t?.24:.125);if(O){if(F&&(S||g)){s.set(k*.26,.58,.085);let W=F*E;r.setFromEuler(a.set(-W*(.51*S+.43*g),k*W*.12*S,k*W*(.38*S+(k<0?.16:.45)*g),"YXZ")),U.position.sub(s).applyQuaternion(r).add(s),U.quaternion.premultiply(r)}a.set(O*(v+D*C),O*_*(1-.66*D),O*(w+k*P*F),"YXZ"),c.setFromEuler(a),U.position.sub(o).applyQuaternion(c).add(o),U.position.y-=O*A,U.quaternion.premultiply(c)}}}}var _g=new R;function Qb(i,t,e){i.updateMatrixWorld(!0);let n=t.geometry.attributes.position.count,s=Math.max(1,Math.floor(n/2400)),r=1/0;for(let o=0;o<n;o+=s)t.getVertexPosition(o,_g).applyMatrix4(t.matrixWorld),r=Math.min(r,_g.y);i.position.y+=e-r}function m3(i,t,e,n){let s=n.clip==="down",r=n.fallTime??n.u,o=s?.52:.69,a=s?Ie(r,.03,o)*(1-Ie(r,.68,.96)):Rn(r,.5,.46,.47),c=Rn(r,o+.082,.082,.109),l=Rn(r,.84,.138,.16),h=s?-.39*Rn(r,.27,.24,.22)+.085*a:-.34*a;i.rotation.set(-.14*Gn(pf*a)+.105*l,e,h+.034*c+.061*l,"YXZ"),(a||l)&&Qb(i,t,i.position.y+.045*c)}var yg={cols:16,rows:15,angles:[-30,0,30,60],pivots:[220,220,201,174],at:[0,140,280,420,590,740,800,1e3,1250,1500,1750,1940,2e3,2200,2380,2530,2650,2750,2830,2990,3550,3730,3980,4830,5100,5350,2830,2950,3120,3350],tips:[[[-79.5,150.7,31],[79.5,150.7,31],[-58,127.9,5.4],[58,127.9,5.4],[-76,79.1,67],[0,126.7,94.6]],[[-80.7,147.4,16.8],[80.7,147.4,16.8],[-58,126.5,-9.4],[58,126.5,-9.4],[-88,93,50],[0,139.3,78.7]],[[-83.7,138.8,15.7],[83.7,138.8,15.7],[-58,124.5,-12],[58,124.5,-12],[-94,100.4,40],[0,141.1,75.5]],[[-84.2,124.9,37.2],[84.2,124.9,37.2],[-58,120,6.7],[58,120,6.7],[-88.5,72.5,61.9],[0,110.4,95.3]],[[-82.7,100.9,60.3],[82.7,100.9,60.3],[-58,104.7,28.5],[58,104.7,28.5],[-75.5,35.2,73],[0,73,111.9]],[[-80.5,90.3,73.5],[80.5,90.3,73.5],[-58,96.6,40.4],[58,96.6,40.4],[-56,18.1,61],[0,58.6,118.4]],[[-80,91.8,69.9],[80,91.8,69.9],[-58,98.2,36.5],[58,98.2,36.5],[-56,16.8,61],[0,63.7,115.9]],[[-78.8,90.1,75.4],[78.8,90.1,75.4],[-58,96.6,41.3],[58,96.6,41.3],[-56,18.1,61],[0,60.3,119.2]],[[-75,90.9,74.6],[75,90.9,74.6],[-58,97.7,38.4],[58,97.7,38.4],[-56,17.3,61],[0,61.1,117.1]],[[-69.4,89.4,79.5],[69.4,89.4,79.5],[-58,96.6,41.3],[58,96.6,41.3],[-56,18.1,61],[0,60.3,119.2]],[[-62.7,90.2,77.9],[62.7,90.2,77.9],[-58,97.7,38.4],[58,97.7,38.4],[-56,17.3,61],[0,61.9,117.2]],[[-58.8,89,81.1],[58.8,89,81.1],[-58,96.6,41.3],[58,96.6,41.3],[-56,18.1,61],[0,58,118.8]],[[-60.6,87.2,82.8],[60.6,87.2,82.8],[-58,94.6,43.1],[58,94.6,43.1],[-56,19,61],[0,48.9,117.9]],[[-66.8,91.9,77.5],[66.8,91.9,77.5],[-58,97.7,38.4],[58,97.7,38.4],[-56,17.3,61],[0,66.4,117.8]],[[-71.3,95.2,72.6],[71.3,95.2,72.6],[-58,98.4,34.5],[58,98.4,34.5],[-56,16.2,61],[0,76.7,115.2]],[[-74.1,97.8,68.6],[74.1,97.8,68.6],[-58,99,31.5],[58,99,31.5],[-56,16,61],[0,85.4,111.8]],[[-74.5,97.8,70.5],[74.5,97.8,70.5],[-58,99.1,33.5],[58,99.1,33.5],[-56,16,61],[0,86.3,112.9]],[[-70.4,89,80.2],[70.4,89,80.2],[-58,94.6,42.1],[58,94.6,42.1],[-56,19.1,61],[0,51.8,117.8]],[[-72.4,97.1,69.3],[72.4,97.1,69.3],[-58,99.1,31.5],[58,99.1,31.5],[-56,16,61],[0,64.3,111.9]],[[-71.9,93.9,76.3],[71.9,93.9,76.3],[-58,97.7,38.4],[58,97.7,38.4],[-56,17.3,61],[0,58.9,116.6]],[[-73.1,92.4,79.6],[73.1,92.4,79.6],[-58,96.6,42.3],[58,96.6,42.3],[-56,18.1,61],[0,53.5,118.6]],[[-76.7,89.6,78.5],[76.7,89.6,78.5],[-58,93.8,42.8],[58,93.8,42.8],[-56,19.3,61],[0,36.7,111.2]],[[-77.5,93.5,76.6],[77.5,93.5,76.6],[-58,96,41.2],[58,96,41.2],[-56,18.5,61],[0,46.6,114.7]],[[-78.2,104.8,69.3],[78.2,104.8,69.3],[-58,101.5,34.3],[58,101.5,34.3],[-71,29,73],[0,61.2,113.9]],[[-78.7,127.7,52.3],[78.7,127.7,52.3],[-58,115.9,19.6],[58,115.9,19.6],[-75.2,52.9,73.6],[0,91.6,105.6]],[[-79.3,142.6,39.3],[79.3,142.6,39.3],[-58,123.8,10.4],[58,123.8,10.4],[-77,71,71],[0,113.4,99]],[[-78.2,121.5,48],[78.2,121.5,48],[-58,113.4,13.8],[58,113.4,13.8],[-74.1,52.1,69.6],[0,115.6,99.1]],[[-80.5,147.4,3.9],[80.5,147.4,3.9],[-58,122.8,-19],[58,122.8,-19],[-91,90.7,42],[0,152.7,64.9]],[[-80.1,150.6,-5.1],[80.1,150.6,-5.1],[-58,121.5,-22.5],[58,121.5,-22.5],[-86,96.9,28],[0,150.2,61.8]],[[-79.4,127.3,47],[79.4,127.3,47],[-58,115.3,14.8],[58,115.3,14.8],[-75.3,54,71],[0,91.1,100.6]]],insets:[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,-3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-2,0,0,0,0,0,0]],turn:26};var Mg=.42,eS=1.18,Ao=12,mf=1.45;function M3(i){let{at:t,turn:e}=yg,{time:n,move:s}=i.clock;if(n<0||n>=s.recover)return-1;let r=s.deluge?n<s.impact?Math.min(1,n)*1.4+1.35*n/s.impact:n<s.deluge.stop?2.75+n-s.impact:3.55+(n-s.deluge.stop)*.8:Wc(s,n),o=i.outcome==="parry"&&n<s.hydro.stop;if(o&&r*1e3>=t[e]-1e-6)return t.findLastIndex(c=>c<=r*1e3+1e-6);let a=r*1e3;!o&&r>=3.14&&n<(s.hydro?.stop??s.deluge.stop)?a=Math.floor((r-3.14)/.14)%2?2990:2830:r>=4.2&&r<4.83&&(a=Math.floor((r-4.2)/.24)%2?3980:3730);for(let c=e-1;c>=0;c--)if(t[c]<=a+1e-6)return c;return 0}function il(i,t,e=i.clock.time){let{open:n,close:s}=i.hydro,r=Math.max(0,Math.min(1,(e-n)/(s-n)));return 1.42+.66*(1-r*r*(3-2*r))*Math.max(0,t-mf)}function nS(i,t,e=!1){let n=t.position.x-i.origin.x,s=t.position.z-i.origin.z,r=Math.cos(i.boss.yaw),o=Math.sin(i.boss.yaw),a=n*o+s*r,c=Math.abs(n*r-s*o);return a<mf||a>Ao?!1:e?!i.cutStreams.has(Math.sign(n*r-s*o))&&Math.abs(c-il(i,a))<=Mg:c<=eS}function b3(i,t,e){let{time:n,move:s,cursor:r}=i.clock;if(n<i.hydro.open-e||n>=i.hydro.close||i.curtainResult==="hit")return null;let o=t.position.x-i.origin.x,a=t.position.z-i.origin.z,c=Math.cos(i.boss.yaw),l=Math.sin(i.boss.yaw),h=o*l+a*c,u=o*c-a*l,d=Math.sign(u);if(h<mf||h>Ao||i.cutStreams.has(d))return null;for(let f=r;f<s.markers.length;f++){let m=s.markers[f];if(m.at>n+e+1e-9)break;if(m.event==="curtain"&&Math.abs(Math.abs(u)-il(i,h,m.at))<=Mg)return{at:m.at,side:d}}return null}function S3(i,t,e,n){let{boss:s,clock:r}=i,o=r.time,a=e==="impact",c=e==="curtain";if(a){if(i.parry){i.outcome="parry",i.reflected=!0,Je(i,t,i.outcome),s.receive(n,0,s.yaw+Math.PI);return}i.outcome="miss"}if(!c&&i.outcome==="parry")return;let l=c?"curtainResult":"outcome";if(!(i[l]==="hit"||!nS(i,t,c))){if(t.roll&&t.roll<.8){i[l]="evade";return}if(!(c&&o<i.nextBlock-1e-9)){if(c&&i.frontal(t)&&t.blockImpact(.21,12)){i[l]="block",Je(i,t,i[l]),i.nextBlock=o+.2;return}i[l]="hit",c||(i.pumpHit={time:o,shield:t.guarding?{position:t.position.clone(),yaw:t.yaw}:null}),t.yaw=Math.atan2(s.position.x-t.position.x,s.position.z-t.position.z),Je(i,t,i[l]),t.startHit(!1,c?14:38)}}}var{smoothstep:ze}=ct,Eo=3.986;function R3(i,t){return Cn(i,[[-1.65,0],[-.83,.245],[-.52,t.raise],[-.275,.445],[-.16,.517],[-.072,.565],[0,t.slam],[.12,.676],[.34,.739],[1.05,1]])}var iS=new R(0,1,0),sS=new R(1,0,0),rS=new R(0,0,1),bg=new R(0,.33,-.025),gf=new ie,Sg=new ie;function Rg(i,t,e){if(!(e<=0||e>=.642))for(let n=1;n<i.length;n++){let{x:s,y:r,z:o}=t[n],a=i[n],c=ze(-s,.185,.34)*ze(o,.03,.26)*ze(r,.27,.42),l=Math.max(ze(r,.19,.59),c);if(!l)continue;let h=.061*l+.039*c,d=ze(e,.015+h,.352+h)*(1-ze(e,.368+h,.542+h))*l;d&&(gf.setFromAxisAngle(iS,-.515*d).multiply(Sg.setFromAxisAngle(sS,-.326*d)).multiply(Sg.setFromAxisAngle(rS,-.095*d)),a.position.sub(bg).applyQuaternion(gf).add(bg),a.quaternion.premultiply(gf))}}function I3(i,t){let{time:e,move:n}=i.clock;if(i.giant||!i.active||e<0||!t)return null;let s=(r,o,a,c)=>ze(e,r,o)*(1-ze(e,a,c));if(i.far){let r=n.markers.filter(o=>o.event==="lob");return{kind:"lob",weight:s(0,r[0].at-.12,r.at(-1).at+.11,n.release),target:ci(i.boss,t.position)}}if(i.hydro){let{open:r,close:o,stop:a}=i.hydro;return{kind:"curtain",weight:s(0,r-.1,a,a+.52),x:il(i,Ao),focus:ze(e,o,o+.65)}}if(i.surf)return{kind:"surf",weight:s(.05,n.signal,n.release,n.release+.53)};if(i.shell){let{spin:r,kick:o,launch:a,apex:c}=i.shell;return e<o+.32?{kind:"spin",weight:s(r-.32,r-.14,o+.15,o+.32)}:{kind:"lift",weight:s(a-.41,a-.04,a+.56*(c-a),c)}}if(i.flood||n.effect==="water"){let r=!i.flood&&e>=n.release;return{kind:"direct",target:ci(i.boss,r?i.aim:t.position),weight:s(.03,n.release*.68,n.deluge?.stop??n.impact+.15,n.deluge?n.deluge.stop+.48:n.recover)}}return null}function P3({clip:i,u:t}){return i==="hydro_pump"?{kind:"curtain",weight:ze(t,0,.2)*(1-ze(t,.65,.9)),x:0,focus:1}:i!=="water_twin"&&i!=="water_drawback"?null:{kind:"lane",weight:ze(t,0,.18)*(1-ze(t,.64,.94))}}var wg=new R,sl=new R,Tg=new R,Ag=new R,cr=new R,Eg=new ie,xf=new ie;function oS(i,t,e,n){switch(i.kind){case"spin":return n.set(e.x,0,e.z).normalize();case"lift":return n.set(0,-1,0);case"surf":return n.set(t*1.98,.08,1.22).sub(e).normalize();case"lane":return n.set(t*.24,.91,1.55).sub(e).normalize();case"curtain":{let s=i.focus??0;return n.set(t*i.x*(1-s)-e.x,-(7-6*s)*(e.y-.54),Ao-6*s-e.z).normalize()}case"lob":return n.set(i.target.x-e.x,4.4/.16,i.target.z-e.z).normalize();default:return n.set(i.target.x,.56,i.target.z).sub(e).normalize()}}var Cg=new WeakSet;function aS(i,t){if(Cg.has(i))return;let{position:e,skinIndex:n,skinWeight:s}=i.attributes,r=new R;for(let{anchor:o,sleeve:a,bore:c}of t)for(let l=0;l<e.count;l++){r.fromBufferAttribute(e,l).sub(a);let h=r.dot(c);if(h<-.049||h>.235)continue;let u=r.addScaledVector(c,-h).length(),d=ze(h,-.049,.026)*(1-ze(u,.052,.094)*(1-ze(h,.012,.04)));if(!(!d||u>.097))if(d>=1)n.setXYZW(l,o,0,0,0),s.setXYZW(l,1,0,0,0);else{let f=s.getW(l);if(f>=1)continue;let m=(1-d)/(1-f);n.setW(l,o),s.setXYZW(l,m*s.getX(l),m*s.getY(l),m*s.getZ(l),d)}}n.needsUpdate=s.needsUpdate=!0,Cg.add(i)}function Ig(i,t){let{bones:e}=i.skeleton,n=[-1,1].map(s=>{let r=new R(s*.63,.46,.62).normalize(),o=new R(.293*s,.759,-.054).addScaledVector(r,.077),c=t.flatMap((l,h)=>l.x*s>.32&&l.y>.758&&l.z>.002?[h]:[]).reduce((l,h)=>t[l].y>t[h].y?l:h);return{side:s,sleeve:o,bore:r,anchor:c}});return aS(i.geometry,n),s=>{if(s?.weight)for(let{side:r,sleeve:o,bore:a,anchor:c}of n){let l=e[c];sl.copy(o).sub(t[c]).applyQuaternion(l.quaternion).add(l.position),Tg.copy(a).applyQuaternion(l.quaternion),s.kind==="spin"||s.kind==="lift"?cr.setScalar(0):s.kind==="lob"?cr.set(.006*r,.009,.005):cr.set(.022*r,.028,.043),wg.copy(sl).add(cr).multiplyScalar(Eo),cr.multiplyScalar(s.weight),oS(s,r,wg,Ag),Eg.setFromUnitVectors(Tg,Ag),xf.identity().slerp(Eg,s.weight),l.position.sub(sl).applyQuaternion(xf).add(sl).add(cr),l.quaternion.premultiply(xf)}}}var cS=new ie,lS=new R(1,0,0),Pg=new R,Lg=ct.smoothstep;function Dg(i,t){if(!t||t.age>=.245)return;let{point:e,age:n,force:s}=t,r=1,o=1/0;for(let l=1;!t.anchor&&l<i.length;l++){let h=e.distanceToSquared(i[l].position);h<o&&(r=l,o=h)}t.anchor??(t.anchor=i[r]),Pg.copy(t.anchor.position);let a=(1-n/.245)**2*s,c=Math.sin(58*n+.73)*a;for(let l=1;l<i.length;l++){let h=i[l],u=h.position.distanceTo(Pg),d=(1-Lg(u,.02,.29))*Lg(h.position.y,.012,.105);d&&(h.position.addScaledVector(t.direction,.032*c*d),h.position.y+=.012*a*d*Math.sin(n*108),h.quaternion.premultiply(cS.setFromAxisAngle(lS,.077*c*d)))}}function z3(i,t,e,n){let s=t.skeleton.bones,r=new Map(s.map(G=>[G.name,G])),o=new Map(e.map(G=>[G.name,G])),a=new Map,c=gg(),l=s.map(()=>({p:new R,q:new ie})),h=new R,u=new ie,d=null,f=0,m=0,x=null,g=o.has("iron_bash_slap")?t.skeleton.boneInverses.map(G=>new R().setFromMatrixPosition(G.clone().invert())):null,p=vg(t,!!g),b=g&&Ig(t,g),v=new ie,_=new R(1,0,0),w=new R(0,.32,0);function A({clip:G,u:it,nearTarget:ot}){let q=(lt,Ft,Bt)=>ct.smoothstep(it,lt-Ft,lt)*(1-ct.smoothstep(it,lt,lt+Bt)),vt=G==="iron_bash_slap"?q(.69,.155,.17):0,Mt=G==="hammer_slam"?q(.66,.18,.19):0,L=G==="boxing_spin_combo"?q(.4,.09,.095):0,$=G==="boxing_spin_combo"?q(.2,.09,.1):0,Y=G==="shell_01_sweep_retract"?q(.48,.29,.22):0,J=G==="shell_04_dive_slam"?q(.4,.17,.26):0,nt=ot&&G==="boxing_jab"?q(12/17,.13,.12):0,ft=ot&&G==="boxing_cross"?q(6/11,.16,.18):0,ht=ct.clamp((ft?2.7:2.52)-(ot??3),0,.62);if(vt||Mt||L||$||Y||J||nt||ft)for(let lt=1;lt<s.length;lt++){let{x:Ft,y:Bt,z:I}=g[lt],M=s[lt],V=ct.smoothstep(Bt,.19,.45),X=V*ct.smoothstep(Math.abs(Ft),.225,.36)*ct.smoothstep(I,.02,.245)*(1-ct.smoothstep(Bt,.57,.74)),at=V*(vt*.53+Y*.33+$*.14);at&&(v.setFromAxisAngle(_,at),M.position.sub(w).applyQuaternion(v).add(w),M.quaternion.premultiply(v));let j=Ft<0?ft:nt;j&&(M.position.y-=X*j*.073,M.position.z-=X*j*ht/3.986),Ft<0?(M.position.x+=X*Mt*.096,M.position.y-=X*(Mt*.078+vt*.13+$*.1),M.position.z+=X*(Mt*.214+J*.073)):(M.position.y-=X*(L*.108+Y*.133),M.position.z+=X*Y*.114)}}let C=new R,P=new R,S=new R,y=new ie,E=new ie,D=new R,F=g?.map(({x:G,y:it,z:ot},q)=>({i:q,weight:ct.smoothstep(it,.636,.748)*ct.smoothstep(ot,.064,.155)*(1-ct.smoothstep(Math.abs(G),.175,.237))})).filter(G=>G.weight>0),k=g?.reduce((G,it,ot)=>it.z>g[G].z&&it.y>.78?ot:G,0);function U({lookYaw:G,lookDown:it=0,lookAt:ot,clip:q}){if(G==null||!F)return;let vt=s[k];if(C.set(0,.754,.205).sub(g[k]).applyQuaternion(vt.quaternion).add(vt.position),P.set(0,1,0).applyQuaternion(vt.quaternion),P.y<.45)return;S.set(0,0,1).applyQuaternion(vt.quaternion),D.set(1,0,0).applyQuaternion(vt.quaternion);let Mt=q==="idle"||q==="walk",L=Mt?.87:.61,$=G-Math.atan2(S.x,S.z),Y=Math.atan2(Math.sin($),Math.cos($)),J=1-ct.smoothstep(Math.abs(Y),2.55,Math.PI),nt=ct.clamp(Y,-L,L)*ct.smoothstep(P.y,.45,.87)*J;if(ot){let ft=Math.hypot(ot.x-C.x*Eo,ot.z-C.z*Eo),ht=Math.atan2(C.y*Eo-ot.y,Math.max(2.05,ft)),lt=Math.atan2(-S.y,Math.hypot(S.x,S.z)),Ft=ct.clamp(ht*.86,-.48,.63);it=ct.clamp(Ft-lt,-.42,Mt?.68:.56)*J*ct.smoothstep(P.y,.45,.82)}for(let{i:ft,weight:ht}of F){let lt=s[ft];y.setFromAxisAngle(P,nt*ht),it&&y.multiply(E.setFromAxisAngle(D,it*ht)),lt.position.sub(C).applyQuaternion(y).add(C),lt.quaternion.premultiply(y)}}function O({clip:G,u:it},ot=1){if(ot<=0)return;let q=o.get(G),vt=a.get(G);vt||(vt=q.tracks.map(L=>{let[$,Y]=L.name.split(".");return{value:r.get($)[Y],interpolant:L.createInterpolant(),rotation:Y==="quaternion"}}),a.set(G,vt));let Mt=ct.clamp(it,0,1)*q.duration;for(let{value:L,interpolant:$,rotation:Y}of vt){let J=$.evaluate(Mt);ot>=1?L.fromArray(J):Y?L.slerp(u.fromArray(J),ot):L.lerp(h.fromArray(J),ot)}}let W=new R,B=new R,tt=new R,et=new ie,st=new ie,bt=new ie,_t=new R,Et=null;function Rt(G){W.setScalar(0),B.setScalar(0),st.set(0,0,0,0);for(let ot=1;ot<s.length;ot++){W.add(l[ot].p),B.add(s[ot].position),et.copy(l[ot].q).multiply(u.copy(s[ot].quaternion).invert());let q=st.dot(et)<0?-1:1;st.set(st.x+q*et.x,st.y+q*et.y,st.z+q*et.z,st.w+q*et.w)}W.divideScalar(s.length-1),B.divideScalar(s.length-1),tt.lerpVectors(B,W,G),st.normalize(),(Et?st.dot(Et):st.w)<0&&st.set(-st.x,-st.y,-st.z,-st.w),(Et??(Et=new ie)).copy(st),bt.copy(st).invert(),_t.set(st.x,st.y,st.z);let it=2*Math.atan2(_t.length(),st.w);st.setFromAxisAngle(_t.normalize(),it*G);for(let ot=1;ot<s.length;ot++){let q=s[ot];h.copy(l[ot].p).sub(W).applyQuaternion(bt),q.position.sub(B).lerp(h,G).applyQuaternion(st).add(tt),u.multiplyQuaternions(bt,l[ot].q),q.quaternion.slerp(u,G).premultiply(st)}}function Q(G,it,ot=!1){let q=G.group??G.clip,vt=Math.min(1,n.timeScale??1);if(c(it/vt,n.animFps??60,ot?q+"-contact":q)){if(d!==q){m=d===null?0:G.blend??.08,f=it-ct.clamp(it-x,0,m*.4),d=q,Et=null;for(let Mt=0;Mt<s.length;Mt++)l[Mt].p.copy(s[Mt].position),l[Mt].q.copy(s[Mt].quaternion)}if(x=it,O(G),g&&G.clip==="hammer_slam"&&Rg(s,g,G.u),g&&A(G),G.layers)for(let Mt of G.layers)O(Mt,Mt.weight);if(g&&G.rest)for(let Mt=1;Mt<s.length;Mt++)s[Mt].position.lerp(g[Mt],G.rest),s[Mt].quaternion.slerp(u.identity(),G.rest);if(G.accent&&p(G,it),U(G),b?.(G.cannons),m>0&&it-f<m){let Mt=1-ct.smoothstep(it-f,0,m);Rt(Mt)}else m=0;Dg(s,G.hit),i.updateMatrixWorld(!0)}}return{applyPose:Q,hasClip:G=>o.has(G),blending:G=>m>0||d!==(G.group??G.clip)}}function V3(i){let t=i.step/(2*Math.PI),e=i.strafing&&!i.runningForward;if(e&&Math.abs(i.gaitSide)>.45)return{clip:i.gaitSide>0?"sideLeft":"sideRight",u:t,blend:.1};let n=e&&i.gaitForward<-.35,s=ct.smoothstep(i.runBlend,0,1),r=n?{clip:"reverse",u:1-t}:s===1?{clip:"run",u:t}:{clip:"walk",u:t};r.group=n?"reverse":"forward",r.blend=.085;let o=1-ct.smoothstep(i.stance,.48,1);return o===1?{...r,clip:"crouchDown",u:i.stance/.76}:(!n&&s>0&&s<1&&(r.layers=[{clip:"run",u:t,weight:s}]),o>0&&(r.layers??(r.layers=[])).push({clip:"crouchDown",u:Math.min(1,i.stance/.76),weight:o}),r)}export{hS as a,Tf as b,pS as c,Vg as d,Af as e,Hg as f,Gg as g,Ef as h,Wg as i,cl as j,ll as k,Di as l,pn as m,hl as n,We as o,hn as p,ri as q,Vi as r,ph as s,gd as t,Md as u,bd as v,ca as w,la as x,_e as y,Me as z,un as A,Za as B,Xg as C,ct as D,ut as E,ie as F,R as G,Jt as H,be as I,Xt as J,pe as K,zt as L,bn as M,se as N,ee as O,Se as P,ve as Q,Ls as R,Ee as S,Le as T,yn as U,Qn as V,ks as W,Us as X,Pr as Y,Ns as Z,Lr as _,Dr as $,bi as aa,kr as ba,Fr as ca,Yl as da,xa as ea,Zl as fa,Kl as ga,wa as ha,th as ia,eh as ja,nh as ka,ti as la,ih as ma,sh as na,rh as oa,Yr as pa,Ia as qa,$r as ra,Sn as sa,hh as ta,kp as ua,re as va,Ai as wa,ci as xa,ho as ya,Lc as za,q1 as Aa,Y1 as Ba,XT as Ca,er as Da,Be as Ea,Gp as Fa,Dc as Ga,Wp as Ha,Xp as Ia,qp as Ja,YT as Ka,ZT as La,Fc as Ma,Ei as Na,nu as Oa,eA as Pa,Kp as Qa,$p as Ra,Jp as Sa,$T as Ta,Je as Ua,Qp as Va,tM as Wa,lA as Xa,hA as Ya,su as Za,em as _a,eM as $a,nM as ab,uA as bb,rM as cb,fA as db,dA as eb,aM as fb,pA as gb,mA as hb,gA as ib,cM as jb,po as kb,ru as lb,hm as mb,um as nb,lM as ob,cm as pb,lm as qb,MA as rb,dm as sb,mo as tb,go as ub,hM as vb,uM as wb,pm as xb,fM as yb,mm as zb,dM as Ab,pM as Bb,AA as Cb,fm as Db,U2 as Eb,km as Fb,N2 as Gb,gM as Hb,xM as Ib,_M as Jb,uu as Kb,vM as Lb,gm as Mb,IA as Nb,hu as Ob,xm as Pb,PA as Qb,LA as Rb,DA as Sb,vo as Tb,_o as Ub,SM as Vb,wM as Wb,TM as Xb,ke as Yb,BA as Zb,CM as _b,RM as $b,zA as ac,IM as bc,VA as cc,ZA as dc,Tm as ec,mu as fc,Mo as gc,yo as hc,gu as ic,xu as jc,KA as kc,$A as lc,JA as mc,DM as nc,jA as oc,s2 as pc,Wc as qc,r2 as rc,o2 as sc,Em as tc,_u as uc,FM as vc,OM as wc,m2 as xc,BM as yc,zM as zc,g2 as Ac,x2 as Bc,Rm as Cc,HM as Dc,GM as Ec,yu as Fc,WM as Gc,T2 as Hc,YM as Ic,A2 as Jc,ZM as Kc,sr as Lc,E2 as Mc,Su as Nc,Hm as Oc,sb as Pc,j2 as Qc,lb as Rc,Vm as Sc,ng as Tc,ig as Uc,sg as Vc,yg as Wc,Mg as Xc,eS as Yc,Ao as Zc,mf as _c,M3 as $c,il as ad,nS as bd,b3 as cd,S3 as dd,sE as ed,rg as fd,eE as gd,Wm as hd,Jc as id,mE as jd,Cn as kd,Mb as ld,gE as md,xE as nd,_E as od,vE as pd,yE as qd,wE as rd,Tb as sd,eg as td,Jm as ud,af as vd,jm as wd,hf as xd,Vb as yd,qE as zd,YE as Ad,ZE as Bd,IE as Cd,Qm as Dd,r3 as Ed,o3 as Fd,gg as Gd,a3 as Hd,h3 as Id,u3 as Jd,p3 as Kd,Qb as Ld,m3 as Md,Eo as Nd,R3 as Od,I3 as Pd,P3 as Qd,z3 as Rd,V3 as Sd};
