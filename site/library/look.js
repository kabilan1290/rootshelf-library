/* The look. The room: flat paint in two tones with a hard edge, clean window light, one thin even dark line
   that is fixed to the things themselves, so it stays still when the camera moves, then a soft smoothing pass.
   The manga pages use the same shapes with their own, older drawing (U.uSunOn = 0): leave that half alone. */
import { HALL, HOUSE, TSTAIR, TER } from './plan.js';
import * as THREE from './three.js';
THREE.ColorManagement.enabled = false;

export const SUN = new THREE.Vector3(-0.09, 0.6, -0.85).normalize();
export const WIN = { x: 0, y: 3.62, z: HALL.z0, r: 1.62 };

export const U = {
  uSun: { value: SUN }, uTime: { value: 0 }, uPix: { value: 0 }, uCur: { value: 1 }, uWin: { value: new THREE.Vector4(WIN.x, WIN.y, WIN.z, WIN.r) },
  uShM: { value: new THREE.Matrix4() }, uShN: { value: new THREE.Matrix4() }, tShS: { value: null }, tShD: { value: null },
  uLamp: { value: [new THREE.Vector4(-3.45, 1.7, 1.3, 2.3), new THREE.Vector4(3.3, 2.75, 0.9, 2.7), new THREE.Vector4(-6.4, 1.5, 4.7, 1.5), new THREE.Vector4(3.15, 1.72, -5.45, 1.3)] },
  uKey: { value: new THREE.Vector3(0.42, 0.62, 0.66).normalize() }, uShine: { value: 1 }, uSunOn: { value: 1 }, uShade: { value: new THREE.Vector3(0.6, 0.5, 0.78) }, uMid: { value: new THREE.Vector3(0.94, 0.85, 0.92) }, uSel: { value: new THREE.Vector4(0, 0, 0, 0) }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }
};

/* The time of day. 0 bright afternoon, 0.5 sunset, 1 night. Only numbers change: no new shader, nothing rebuilt.
   deep, mid, high: what the paint is multiplied by, from the darkest corner to the open light. pool: the window on the floor. beam: the light in the air.
   haze: far things. tint: the dark edges of the picture. sky: top, middle, low, cloud shade, cloud, cloud light, hills. */
const MOOD = [
  { deep: [0.44, 0.46, 0.70], mid: [0.88, 0.87, 0.95], high: [1.06, 1.03, 0.96], pool: [1.12, 1.10, 1.00], add: [0.17, 0.15, 0.08], beam: [1, 0.97, 0.84, 0.52], lamp: [0.20, 0.13, 0.03], haze: [0.70, 0.84, 0.95, 0.22], tint: [0.30, 0.34, 0.60, 0.40], grade: [1.08, 0.12, 0.25], air: [1, 1, 1], sky: [[0.16, 0.45, 0.80], [0.38, 0.70, 0.90], [0.76, 0.91, 0.92], [0.55, 0.71, 0.88], [0.86, 0.93, 0.97], [1, 1, 0.97], [0.36, 0.62, 0.62]], orb: [0, 0, 0] },
  { deep: [0.33, 0.26, 0.50], mid: [0.69, 0.52, 0.66], high: [1.08, 0.90, 0.74], pool: [1.14, 0.97, 0.82], add: [0.24, 0.12, 0.07], beam: [1, 0.72, 0.40, 0.92], lamp: [0.50, 0.30, 0.08], haze: [0.98, 0.62, 0.48, 0.26], tint: [0.26, 0.12, 0.38, 0.62], grade: [1.10, 0.22, 0.60], air: [1, 0.88, 0.74], sky: [[0.36, 0.25, 0.56], [0.94, 0.45, 0.42], [1, 0.80, 0.42], [0.52, 0.27, 0.50], [0.93, 0.44, 0.38], [1, 0.78, 0.48], [0.33, 0.22, 0.44]], orb: [1, 0, 0] },
  { deep: [0.16, 0.23, 0.39], mid: [0.36, 0.46, 0.66], high: [0.56, 0.68, 0.86], pool: [0.74, 0.92, 1.10], add: [0.06, 0.13, 0.20], beam: [0.46, 0.78, 1, 0.42], lamp: [0.98, 0.58, 0.16], haze: [0.10, 0.24, 0.40, 0.30], tint: [0.03, 0.08, 0.20, 0.66], grade: [1.06, 0.16, 1], air: [0.62, 0.72, 0.92], sky: [[0.04, 0.09, 0.24], [0.08, 0.20, 0.40], [0.16, 0.40, 0.52], [0.08, 0.17, 0.34], [0.15, 0.29, 0.47], [0.38, 0.58, 0.72], [0.04, 0.10, 0.20]], orb: [0, 1, 1] }];
export const DAY = { t: 0.46, to: 0.46, auto: true };
const LIT = {
  uDeep: { value: new THREE.Vector3() }, uHalf: { value: new THREE.Vector3() }, uHigh: { value: new THREE.Vector3() }, uPool: { value: new THREE.Vector3() }, uAdd: { value: new THREE.Vector3() }, uBeam: { value: new THREE.Vector4() }, uLampC: { value: new THREE.Vector3() }, uHaze: { value: new THREE.Vector4() }, uTint: { value: new THREE.Vector4() }, uGrade: { value: new THREE.Vector3() }, uAir: { value: new THREE.Vector3(1, 1, 1) }, uOrb: { value: new THREE.Vector3() }, uSky: { value: Array.from({ length: 7 }, () => new THREE.Vector3()) }, uFine: { value: 1 },
  uDesk: { value: [new THREE.Vector4(0, -9, 0, 1)] }, uPend: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, -9, 0, 0.1)) }, uGlobe: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -9, 0, 0.1)) },
  // the north of the hall: lamps that hang in pairs, the same on the left and on the right (x is counted from the middle), then the glow in the tree and the lamp in the reading corner upstairs. uEye: the round roof window (x, z, radius)
  uBay: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9, 0, 0.1)) }, uEye: { value: new THREE.Vector3(0, -7.5, 1) },
  // the two places beside the hall (0 west, 1 east), read only by what stands in them or near their openings. Nook: two lamps each. Gap: the window (x of the wall, z, y, radius). Ray: towards its light. Gate: the opening (from z, to z, spring, rise)
  uNook: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -9, 0, 0.1)) }, uGap: { value: [new THREE.Vector4(-99, 0, 0, 0.1), new THREE.Vector4(99, 0, 0, 0.1)] }, uRay: { value: [new THREE.Vector3(-1, 1, 0), new THREE.Vector3(1, 1, 0)] }, uGate: { value: [new THREE.Vector4(0, 1, 2, 0.5), new THREE.Vector4(0, 1, 2, 0.5)] } };
Object.assign(U, LIT);
export function setDay(t) {
  t = Math.max(0, Math.min(1, t)); DAY.t = t; const a = MOOD[t < 0.5 ? 0 : 1], b = MOOD[t < 0.5 ? 1 : 2], k = t < 0.5 ? t * 2 : t * 2 - 1, L = (u, p, q) => { const v = u.value; v.x = p[0] + (q[0] - p[0]) * k; v.y = p[1] + (q[1] - p[1]) * k; v.z = p[2] + (q[2] - p[2]) * k; if (v.isVector4) v.w = p[3] + (q[3] - p[3]) * k; };
  L(U.uDeep, a.deep, b.deep); L(U.uHalf, a.mid, b.mid); L(U.uHigh, a.high, b.high); L(U.uPool, a.pool, b.pool); L(U.uAdd, a.add, b.add); L(U.uBeam, a.beam, b.beam); L(U.uLampC, a.lamp, b.lamp); L(U.uHaze, a.haze, b.haze); L(U.uTint, a.tint, b.tint); L(U.uGrade, a.grade, b.grade); L(U.uAir, a.air, b.air); L(U.uOrb, a.orb, b.orb);
  outDay(t); for (let i = 0; i < 7; i++) { const v = U.uSky.value[i], p = a.sky[i], q = b.sky[i]; v.set(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); }
}

/* Outdoors (the terrace on the roof, see terrace.js). uOut: 0 indoors (nothing here is read), above 0 everything that stands outside the stair house gets its light straight from the sun or the moon;
   which side of the door a thing is on is decided by its place, so nothing jumps when he walks through. sun: towards the light. disc: where sun or moon stand in the picture (lower, so that one sees them).
   hi, mid, deep: open light, shade, deep shade. sky: top, high, middle, low by the sun, low on the other side, glow round the sun. sea: deep, light, glitter. far: how fast far things sink into the air (in metres) */
const OUT = [
  { sun: [0.42, 0.80, -0.50], disc: [0.5, 0.95, -0.7], hi: [1.10, 1.07, 0.99], mid: [0.68, 0.75, 0.93], deep: [0.49, 0.55, 0.78], rim: [0.10, 0.10, 0.08], far: 520, sky: [[0.10, 0.38, 0.78], [0.26, 0.60, 0.91], [0.52, 0.80, 0.95], [0.86, 0.95, 0.95], [0.80, 0.92, 0.96], [0.10, 0.10, 0.06]], sea: [[0.10, 0.50, 0.68], [0.36, 0.74, 0.82], [0.93, 1.0, 1.0]] },
  { sun: [0.15, 0.36, -0.92], disc: [0.035, 0.12, -1], hi: [1.14, 0.94, 0.74], mid: [0.72, 0.55, 0.73], deep: [0.44, 0.33, 0.58], rim: [0.36, 0.20, 0.09], far: 380, sky: [[0.24, 0.20, 0.52], [0.56, 0.33, 0.62], [0.96, 0.50, 0.45], [1.0, 0.76, 0.47], [0.80, 0.48, 0.60], [0.37, 0.18, 0.05]], sea: [[0.40, 0.26, 0.52], [0.90, 0.50, 0.48], [1.0, 0.86, 0.52]] },
  { sun: [-0.34, 0.62, -0.70], disc: [-0.16, 0.2, -1], hi: [0.60, 0.75, 1.02], mid: [0.29, 0.38, 0.62], deep: [0.17, 0.22, 0.43], rim: [0.07, 0.13, 0.20], far: 420, sky: [[0.022, 0.055, 0.18], [0.045, 0.11, 0.28], [0.08, 0.21, 0.40], [0.17, 0.38, 0.52], [0.10, 0.25, 0.42], [0.09, 0.15, 0.19]], sea: [[0.035, 0.10, 0.23], [0.09, 0.24, 0.40], [0.72, 0.88, 0.98]] }];
Object.assign(U, { uOut: { value: 0 }, uDoor: { value: 0 }, uSunO: { value: new THREE.Vector3(0, 1, 0) }, uDisc: { value: new THREE.Vector3(0, 0, -1) }, uOHi: { value: new THREE.Vector3() }, uOMid: { value: new THREE.Vector3() }, uODeep: { value: new THREE.Vector3() }, uORim: { value: new THREE.Vector3() }, uFar: { value: 400 }, uSk: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uSea: { value: Array.from({ length: 3 }, () => new THREE.Vector3()) },
  uShO: { value: new THREE.Matrix4() }, tShO: { value: null }, uOLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -99, 0, 0.1)) } }); // x, y, z and how far it reaches
function outDay(t) {
  const a = OUT[t < 0.5 ? 0 : 1], b = OUT[t < 0.5 ? 1 : 2], k = t < 0.5 ? t * 2 : t * 2 - 1, L = (v, p, q) => { v.x = p[0] + (q[0] - p[0]) * k; v.y = p[1] + (q[1] - p[1]) * k; v.z = p[2] + (q[2] - p[2]) * k; };
  L(U.uSunO.value, a.sun, b.sun); U.uSunO.value.normalize(); L(U.uDisc.value, a.disc, b.disc); U.uDisc.value.normalize(); L(U.uOHi.value, a.hi, b.hi); L(U.uOMid.value, a.mid, b.mid); L(U.uODeep.value, a.deep, b.deep); L(U.uORim.value, a.rim, b.rim); U.uFar.value = a.far + (b.far - a.far) * k;
  for (let i = 0; i < 6; i++) L(U.uSk.value[i], a.sky[i], b.sky[i]); for (let i = 0; i < 3; i++) L(U.uSea.value[i], a.sea[i], b.sea[i]);
}
// the colour of the open sky in a direction: dome, sea and the air between here and the hills all use this one
export const SKYFN = `uniform vec3 uSk[6],uDisc;
vec3 skyAt(vec3 d){ float y=max(d.y,0.),az=dot(normalize(d.xz+vec2(1e-5)),normalize(uDisc.xz))*.5+.5; vec3 c=mix(mix(uSk[4],uSk[3],smoothstep(.35,.97,az)),mix(mix(uSk[4],uSk[1],.45),uSk[2],smoothstep(.15,.92,az)),smoothstep(.01,.17,y));
 c=mix(c,uSk[1],smoothstep(.12,.36,y)); c=mix(c,uSk[0],smoothstep(.30,.86,y)); float g=max(0.,dot(d,uDisc)); return c+uSk[5]*(pow(g,14.)*.42+pow(g,120.)*.5); }`;
setDay(DAY.t);

const NOISE = `
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

const VERT = `
attribute float aid; uniform float uPull,uTime,uPix; uniform vec3 uSway;
#ifdef BOOKS
attribute vec4 aRect; attribute float aPart; varying float vPart; varying vec4 vRect; varying float vSeed;
#endif
varying vec3 vC,vN,vW; varying float vId,vZ,vGlow,vFig; varying vec2 vUv;
#include <skinning_pars_vertex>
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal; vFig=0.;
  #if defined(USE_SKINNING)||defined(DECAL)
  vFig=1.;
  #endif
  #ifdef USE_SKINNING
  { mat4 bm=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w); bm=bindMatrixInverse*bm*bindMatrix; p=vec4((bm*p).xyz,1.); n=mat3(bm)*n; }
  #endif
  #ifdef SWAY
  { float k=uSway.z>0.?uv.y:max(0.,position.y-uSway.y); k*=k*uSway.x; float q=uTime*1.35+position.x*1.9+position.z*2.3; if(uSway.z>0.){k=(1.-uv.y)*(1.-uv.y)*uSway.x; q=uTime*1.1-(1.-uv.y)*3.2+position.x*1.2;} p.x+=uSway.z>0.?uSway.y*(.5+.5*sin(q))*k+sin(q*1.7)*k*.12:(sin(q)+.4*sin(q*2.3+1.))*k; p.z+=(cos(q*.83)*.6+uSway.z*(.6+.5*sin(q*.6)))*k; }
  #endif
  vId=fract(aid); vGlow=floor(aid)*.1; vC=vec3(1.); vUv=uv;
  #ifdef USE_COLOR
  vC=color;
  #ifndef USE_MAP
  if(uv.x<-50.){ // a pen line (see pen in props.js): never thinner than a pixel, and gone when it would be much thinner
    float k=floor((-uv.x-96.8)/10.), an=uv.x+100.+10.*k, wd=k*.0001, px=-(modelViewMatrix*p).z*uPix; vec3 t1=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
    p.xyz+=(cos(an)*t1+sin(an)*cross(n,t1))*(max(uv.y,px*(.42+.24*uv.y/wd))*smoothstep(.42,.62,2.*wd/px)-uv.y); }
  #endif
  #endif
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n; vId=fract(aid+float(gl_InstanceID)*.3719); vGlow=0.;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
  #endif
  #ifdef BOOKS
  vPart=aPart; vRect=aRect; vSeed=fract(float(gl_InstanceID)*.61803+aRect.x*7.);
  #endif
  vec4 w=modelMatrix*p; vW=w.xyz; vN=mat3(modelMatrix)*n;
  vec4 v=viewMatrix*w; vZ=-v.z;
  #ifdef PULL
  v.xyz*=1.-uPull/max(-v.z,.1); 
  #endif
  gl_Position=projectionMatrix*v;
}`;

const FRAG = `
precision highp float; precision highp sampler2D;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform vec3 uSun,uKey; uniform vec4 uWin; uniform mat4 uShM,uShN; uniform sampler2D tShS,tShD; uniform vec4 uLamp[4],uSel,uHole; uniform vec3 uShade,uMid; uniform float uSunOn,uShine,uGlow,uFlat,uLine,uTime,uCur; uniform float uFine; uniform vec3 uBase,uDeep,uHalf,uHigh,uPool,uAdd,uLampC; uniform vec4 uDesk[1],uPend[7],uGlobe[5],uBay[6],uNook[4],uGap[2],uGate[2]; uniform vec3 uRay[2],uEye;
uniform float uOut,uDoor; uniform vec3 uSunO,uOHi,uOMid,uODeep,uORim; uniform mat4 uShO; uniform sampler2D tShO; uniform vec4 uOLamp[8];
#ifdef USE_MAP
uniform sampler2D map;
#endif
#ifdef BOOKS
varying float vPart; varying vec4 vRect; varying float vSeed;
#endif
varying vec3 vC,vN,vW; varying float vId,vZ,vGlow,vFig; varying vec2 vUv;
${NOISE}
float sh(sampler2D t,vec3 c){
  vec2 s=vec2(textureSize(t,0)),p=c.xy*s-.5,i=floor(p),f=fract(p); vec4 d;
  d.x=step(c.z,texelFetch(t,ivec2(i),0).r); d.y=step(c.z,texelFetch(t,ivec2(i)+ivec2(1,0),0).r);
  d.z=step(c.z,texelFetch(t,ivec2(i)+ivec2(0,1),0).r); d.w=step(c.z,texelFetch(t,ivec2(i)+ivec2(1,1),0).r);
  return smoothstep(.3,.7,mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y));
}
// the room's shadow: a smooth outline (nine reads, one clean cut), one tone, and it lets go of the ground far from what casts it. m: depth of the map in metres
float shade(sampler2D t,vec3 c,float m){
  vec2 p=c.xy*vec2(textureSize(t,0)),i=floor(p),f=p-i; vec3 wx=vec3(.5*(1.-f.x)*(1.-f.x),.5+f.x*(1.-f.x),.5*f.x*f.x),wy=vec3(.5*(1.-f.y)*(1.-f.y),.5+f.y*(1.-f.y),.5*f.y*f.y); float k=0.,b=0.;
  for(int y=0;y<3;y++)for(int x=0;x<3;x++){ float d=c.z-texelFetch(t,ivec2(i)+ivec2(x-1,y-1),0).r,w=wx[x]*wy[y]*step(0.,d); k+=w; b+=w*d; }
  if(k<.3)return 1.; float D=b*m/k, w=1.; // far from what casts it, the shadow opens up: sixteen wider reads fade it from its edge inwards
  if(D>.22&&uFine>.5){ float R=min(2.+D*9.,15.),n=0.; for(int j=0;j<16;j++){ float a=float(j)*2.4,r=R*sqrt((float(j)+.5)*.0625); n+=step(texelFetch(t,ivec2(p+vec2(cos(a),sin(a))*r),0).r,c.z); } w=mix(1.,smoothstep(.34,1.,n/16.),smoothstep(.22,.8,D)); }
  return 1.-smoothstep(.32,.56,k)*w*(1.-smoothstep(1.3,3.6,D)*.75);
}
float cut(float q){return clamp(q/max(fwidth(q),1e-4)+.5,0.,1.);} // a hard edge, one pixel soft
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
/* outdoors: one hard shadow, the sun or the moon on one side, the sky on the other */
float shadeO(sampler2D t,vec3 c){ if(any(greaterThan(abs(c-.5),vec3(.498))))return 1.; vec2 p=c.xy*vec2(textureSize(t,0)),i=floor(p),f=p-i; vec3 wx=vec3(.5*(1.-f.x)*(1.-f.x),.5+f.x*(1.-f.x),.5*f.x*f.x),wy=vec3(.5*(1.-f.y)*(1.-f.y),.5+f.y*(1.-f.y),.5*f.y*f.y); float k=0.; for(int y=0;y<3;y++)for(int x=0;x<3;x++)k+=wx[x]*wy[y]*step(texelFetch(t,ivec2(i)+ivec2(x-1,y-1),0).r,c.z); return 1.-smoothstep(.34,.60,k); }
// how far outside the stair house a point is, 0 to 1, soft only in the doorway
float outside(vec3 p){ return p.y<6.3?0.:max(max(step(${(HOUSE.x1 - 0.08).toFixed(3)},p.x),step(${(HOUSE.z1 - 0.06).toFixed(3)},p.z)),max(step(${(TER.y + HOUSE.h - 0.03).toFixed(3)},p.y),smoothstep(${(TSTAIR.door + 0.28).toFixed(3)},${(TSTAIR.door - 0.02).toFixed(3)},p.z))); }
vec3 outdoor(vec3 a,vec3 N){
  float key=dot(N,uSunO),s=1.; if(key>0.){ vec3 P=vW+N*.022, c=(uShO*vec4(P,1.)).xyz*.5+.5; c.z-=.0009; s=shadeO(tShO,c); c=(uShN*vec4(P,1.)).xyz*.5+.5; c.z-=.0012; s=min(s,shadeO(tShD,c)); }
  float form=cut(dot(N,uKey)-.09), l=cut(key-.05)*s; vec3 sh=mix(uODeep,uOMid,clamp(.5*form+.24+.30*N.y+.12*smoothstep(6.6,7.8,vW.y),0.,1.)), lt=mix(sh,uOHi*(1.-.07*vFig),l);
  float g=0.; for(int i=0;i<8;i++){ vec3 d=uOLamp[i].xyz-vW; float r=length(d),e=1.-r/uOLamp[i].w; if(e>0.)g+=(.16*smoothstep(0.,.05,e)+.18*smoothstep(.36,.41,e)+.62*e*e)*mix(.45,1.,step(-.02,dot(N,d))); }
  lt+=uLampC*min(g,1.3)*(1.-.6*l)*(1.-.5*vFig); vec3 col=a*lt; vec3 V=normalize(cameraPosition-vW);
  if(vFig>.5){ float b=max(0.,-dot(V,uSunO)); col+=uORim*(.35+1.5*b)*smoothstep(.55,.72,1.-abs(dot(N,V)))*step(.02,dot(N,uSunO)+.35)*step(abs(N.y),.86)*max(s,.4); lt=lt; } // the light behind him draws his edge
  return col; }
void shine(inout vec3 col,vec3 N){
    #ifdef HAIR2
    // one flat band of light, broken by the clumps, on the side that faces the light
    float hx=atan(vUv.x-.5,.12)*0.+vUv.x*26.+sin(vUv.x*61.)*.5, hz=.017*abs(fract(hx)-.5)*step(.0,sin(hx*3.1)+.75), hw=.011*(1.-smoothstep(.07,.2,abs(vUv.x-.46)))*step(-.55,sin(floor(hx)*2.4)); float hy=vUv.y+hz-.012*cos((vUv.x-.5)*12.); col+=uShine*vec3(.17,.17,.27)*step(.0,hy-.236)*step(.0,.236+hw-hy)*step(.2,dot(N,uKey));
    #endif
    #ifdef HAIR
    // the shine that runs round anime hair
    float zz=abs(fract(vUv.x*4.)-.5)*.09, hu=vUv.y-zz; col+=uShine*vec3(.34,.33,.50)*smoothstep(.30,.315,hu)*(1.-smoothstep(.385,.40,hu))*step(.12,dot(N,normalize(cameraPosition-vW)));
    #endif
}
void main(){
  #ifdef CUTAWAY
  // furniture between the camera and the player is cut away around him
  if(uHole.z>0.&&vW.y>.05&&vZ<uHole.w&&length((gl_FragCoord.xy-uHole.xy)/vec2(1.,1.55))<uHole.z*(1.+.1*sin(atan(gl_FragCoord.y-uHole.y,gl_FragCoord.x-uHole.x)*7.)))discard;
  if(vZ<.75)discard;
  #endif
  vec3 N=normalize(gl_FrontFacing?vN:-vN); vec3 a=vC; float id=vId,line=uLine;
  #ifdef BOOKS
  if(vPart>.5&&vPart<1.5){a=uSunOn>.5?mix(vec3(.93,.90,.82),vec3(.66,.62,.56),step(5.5,vZ)):mix(vec3(.94,.88,.77),vec3(.50,.36,.37),smoothstep(3.,6.5,vZ));id=fract(id+.21);}
  #ifdef USE_MAP
  else if(vRect.z>0.){ if(vPart>1.5) {a=texture(map,vRect.xy+vUv*vRect.zw).rgb;a+=.06;} }
  #endif
  else if(vPart>1.5){ // an empty book: a few plain bands
    float y=vUv.y,s=vSeed; vec3 b=mix(vec3(.96,.9,.8),vec3(.17,.12,.17),step(.55,dot(a,vec3(.3,.59,.11))));
    float k=step(abs(y-.88),.012)+step(abs(y-.14),.012);
    if(s>.45)k+=step(abs(y-.84),.005)+step(abs(y-.18),.005);
    if(s>.72)k+=step(abs(y-.6),.085)*step(abs(vUv.x-.5),.3);
    a=mix(a,b,clamp(k,0.,1.)*.8*(1.-smoothstep(3.,5.5,vZ)));
  }
  if(uSunOn>.5)id=mix(id,.31,smoothstep(4.5,8.5,vZ));
  #elif defined(DECAL)
  a=uBase; if(vUv.x>0.&&vUv.x<1.&&vUv.y<1.){vec4 m=texture(map,vUv); a=mix(a,m.rgb,smoothstep(.0,1.,m.a));}
  #elif defined(USE_MAP)
  vec4 m=texture(map,vUv);
  #ifdef PULL
  if(vUv.x<.02||vUv.x>.98||vUv.y>.98)discard;
  #endif
  #ifdef CUT
  if(m.a<.5)discard;
  #endif
  a*=m.rgb;
  #endif
  if(uSel.w>0.)a*=mix(1.,mix(.8,1.,1.-smoothstep(.4,.5,distance(vW,uSel.xyz))),uSel.w);
  float ok=uOut>0.&&uSunOn>.5?outside(vW):0.; vec3 a0=a;
  if(uFlat<.5&&uSunOn>.5&&ok<1.){
    // the room: a lit side and a shaded side with a hard edge, and one large fall of light across it all
    float key=dot(N,uSun), face=step(.12,key), form=cut(dot(N,uKey)-.09), s=1.;
    vec3 P=vW+N*.03; bool nook=abs(vW.x)>7.505, attic=nook&&vW.x<0.&&vW.y>3.45; int e2=vW.x<0.?0:1; float w2=0.;
    if(face>.5){ if(!nook){ vec3 c=(uShM*vec4(P,1.)).xyz*.5+.5; c.z-=.0012; s=shade(tShS,c,33.); }
      vec3 d=(uShN*vec4(P,1.)).xyz*.5+.5; d.z-=.0016; if(all(lessThan(abs(d-.5),vec3(.497))))s=min(s,shade(tShD,d,18.)); }
    // how much light reaches this spot: most round the pool under the window, least in the corners and under the roof
    float t=(uWin.z-vW.z)/uSun.z; vec2 h=vW.xy+uSun.xy*t-uWin.xy; vec3 q=vW-vec3(0.,.9,-.6); if(q.z<0.)q.z=min(q.z+6.2,0.); float up=smoothstep(2.7,5.9,vW.y);
    float v=1.36/(1.+dot(q*vec3(1.,1.15,1.),q)*.062)*(1.-.62*up)+.10*step(N.y,-.5)*(1.-smoothstep(2.,6.,length(q.xz)));
    if(attic){ // the room under the roof: a skylight, and what the lamps give
      vec3 L=vec3(-.2208,.9335,.2811); float t2=(5.98-vW.y)/L.y; vec2 m=vec2(vW.x+9.4,vW.z-4.)+L.xz*t2; float pe=.012+.012*t2, bars=min(abs(m.x),abs(m.y));
      v=.40+.34*(1.-smoothstep(.5,4.2,length(vW-vec3(-8.9,4.2,3.4))))+.08*smoothstep(-9.5,-7.5,vW.x); v*=mix(.64,1.,form)*mix(.62,1.,s);
      w2=(1.-smoothstep(.70-pe,.70+pe,abs(m.x)))*(1.-smoothstep(.80-pe,.80+pe,abs(m.y)))*smoothstep(.014,.03+pe,bars)*step(.06,dot(N,L))*step(.05,t2)*mix(.4,1.,s); }
    else if(nook){ // beside the hall: its own window and its own lamps, darker and closer than the hall
      vec4 G=uGap[e2]; vec3 L=uRay[e2], o=vec3(G.x,G.z,G.y)-vW; float far2=length(o), t2=(G.x-vW.x)/L.x, facing=dot(N,o)/max(far2,.01); vec2 m=vec2(vW.z+L.z*t2-G.y,vW.y+L.y*t2-G.z);
      v=.34+.30*smoothstep(-.2,.5,facing)*(1.-smoothstep(1.,4.6,far2))+.10*smoothstep(3.9,.4,abs(abs(vW.x)-7.5)); v*=mix(.62,1.,form)*mix(.62,1.,s);
      float r2=e2==0&&m.y<0.?abs(m.x):length(m), pe=.012+.012*t2, bars=min(abs(m.x),e2==0?min(abs(m.y),abs(m.y+.5)):abs(m.y));
      w2=(1.-smoothstep(G.w-pe*2.,G.w+pe,r2))*smoothstep(.014,.03+pe,bars)*step(.06,dot(N,L))*step(.05,t2)*mix(.4,1.,s); if(e2==0){ w2*=smoothstep(-.98-pe,-.98+pe,m.y); if(vW.x>-10.8)w2*=smoothstep(.54,.60,vW.y+L.y*(-10.8-vW.x)/L.x); } else w2*=step(.42,vW.y);
      w2*=1.-.5*smoothstep(.52,.60,n3(vec3(m*4.+vec2(sin(uTime*.5)*.12,uTime*.03),2.))); }
    else v*=mix(.60,1.,form)*mix(.42,1.,s);
    float hut=vW.y>6.&&vW.x<-6.2&&vW.z<${(HOUSE.z1 + 0.02).toFixed(3)}&&vW.z>${(HOUSE.z0 - 0.1).toFixed(3)}&&!attic?smoothstep(6.,6.7,vW.y):0.; if(hut>0.){ // in the stair house on the roof: its own lamp, and what falls in through the door and its window
      vec3 L=uSunO,d=vec3(-7.0,8.62,-4.95)-vW; float t2=(${TSTAIR.door.toFixed(3)}-vW.z)/L.z; vec2 m=vec2(vW.x+L.x*t2,vW.y+L.y*t2-${TER.y.toFixed(3)}); float e=1.-length(d)/4.2; v=mix(v,(.40+.16*step(.5,N.y))*mix(.68,1.,form)+.34*max(e,0.),hut);
      w2=hut*step(.05,dot(N,L))*step(0.,t2)*max(step(-7.34,m.x)*step(m.x,-7.34+.84*uDoor)*step(m.y,2.02),step(abs(m.x+6.9),.2)*step(abs(m.y-1.42),.32)*step(.02,abs(m.x+6.9))*step(.02,abs(m.y-1.42))*(1.-uDoor)); s=mix(s,1.,hut); }
    v=clamp(v,0.,1.);
    vec3 lt=v<.5?mix(uDeep,uHalf,v*2.):mix(uHalf,uHigh,v*2.-1.);
    // lamps: a clean pool with a soft heart. The hanging ones throw it down, the standing ones all round
    float g=0.; if(vW.x<0.&&(vW.y>3.45||vW.z>4.)){ for(int i=0;i<4;i++){ if(i==2?vW.y>3.5:vW.y<(i==1?1.6:3.6))continue; vec3 d=uLamp[i].xyz-vW; float l=length(d),e=1.-l/uLamp[i].w; if(e>0.)g+=(i==1?smoothstep(1.6,2.8,vW.y):i==2?.8:1.)*(.26*smoothstep(0.,.05,e)+.2*smoothstep(.38,.43,e)+.6*e)*mix(.4,1.,step(-.02,dot(N,d))); } }
    if(vW.x<-5.15&&vW.y>3.5)g+=.24*(.55+.45*step(-.3,N.y)); // the string of bulbs along the gallery
    if(attic){} else if(nook){ for(int i=0;i<2;i++){ vec4 q2=uNook[e2*2+i]; vec3 d=q2.xyz-vW; float l=length(d),e=1.-l/q2.w; float k2=i==0?.62*max(0.,1.-l/8.2)*(.3+.7*step(.9,N.y)):0.; if(e>0.)k2+=.20*smoothstep(0.,.05,e)+.22*smoothstep(.38,.43,e)+.55*e; g+=k2*mix(.38,1.,step(-.02,dot(N,d))); } }
    else { if(abs(vW.x)>3.&&vW.y<3.4){ vec4 G=uGate[e2]; vec4 q2=uNook[e2*2]; vec3 d=q2.xyz-vW; float u=((e2==0?-7.65:7.65)-vW.x)/d.x; vec3 c=vW+d*u; float z=(c.z-G.x)/(G.y-G.x)*2.-1., tp=G.z+G.w*sqrt(max(0.,1.-z*z)); // what falls out of the opening onto the hall's floor
      g+=step(.03,dot(N,d))*(1.-smoothstep(.96,1.,abs(z)))*(1.-smoothstep(tp-.08,tp,c.y))*max(0.,1.-length(d)/8.2)*.72; }
    { vec4 D=uDesk[0]; float n=clamp(floor((vW.z-D.z)/D.w+.5),0.,3.); vec3 d=vec3(D.x,D.y,D.z+n*D.w)-vW; float l=length(d),c=d.y/max(l,.01),e=1.-l/1.5; if(e>0.)g+=smoothstep(.16,.24,c)*(.12*smoothstep(0.,.1,e)+.42*smoothstep(.555,.59,e)+.34*e)*mix(.4,1.,step(-.02,dot(N,d))); } // the reading lamps on the long table
    if(vW.z<-.6){ float gb=0.; vec3 m3=vec3(abs(vW.x),vW.yz); for(int i=0;i<4;i++){ vec3 d=uBay[i].xyz-m3; float l=length(d),c=d.y/max(l,.01),e=1.-l/uBay[i].w; if(e>0.)gb+=smoothstep(.40,.48,c)*(.42*smoothstep(0.,.12,e)+.26*smoothstep(.30,.34,e)+1.0*e)*mix(.35,1.,step(.02,dot(N,d))); } g+=min(gb,.92);
      for(int i=4;i<6;i++){ vec3 d=uBay[i].xyz-vW; float l=length(d),e=1.-l/uBay[i].w; if(e>0.)g+=(.22*smoothstep(0.,.1,e)+.7*e)*mix(.45,1.,step(-.02,dot(N,d))); } }
    if(vW.z>-6.)for(int i=0;i<7;i++){ vec3 d=uPend[i].xyz-vW; float l=length(d),c=d.y/max(l,.01),e=1.-l/uPend[i].w; if(e>0.)g+=(i==0||i==6?.42:1.)*smoothstep(.52,.60,c)*(.45*smoothstep(0.,.12,e)+.75*e)*mix(.35,1.,step(.05,dot(N,d))); if(i>4)break;
      d=uGlobe[i].xyz-vW; l=length(d); e=1.-l/uGlobe[i].w; if(e>0.)g+=(.30*smoothstep(0.,.1,e)+.9*e)*mix(.4,1.,step(-.02,dot(N,d))); } }
    if(abs(vW.x-uDesk[0].x)<.13&&abs(vW.y-uDesk[0].y-.02)<.09&&!nook)g*=.3; // their green shades stay green
    lt+=uLampC*min(g,1.5);
    if(vFig>.5&&vW.y>1.05&&vZ<4.2)lt=mix(lt,max(lt,uHalf*1.12+uLampC*.30),smoothstep(.55,.98,uLampC.r)*.85*(1.-smoothstep(3.,4.2,vZ))*smoothstep(.45,.6,a.g)); // at night a little light for the faces that are near
    vec3 col=a*lt; if(nook)col=mix(col,a*mix(vec3(1.06),uPool,.8)+uAdd*.7,w2); else if(hut>0.)col=mix(col+a*uLampC*hut*.5*max(0.,1.-length(vec3(-7.0,8.62,-4.95)-vW)/3.4),a*mix(vec3(1.02),uOHi,.7)+uAdd*.35,w2);
    // the round window, thrown on the floor along the sun
    if(face*s>.0&&t>0.&&length(h)<uWin.w+.2){ vec2 g2=vec2(h.x,-h.y);
      // the prompt in the window is coloured glass: it throws its colours, and the thin leading throws lines
      float ga=min(sg(g2,vec2(-.80,.52),vec2(-.12,0.)),sg(g2,vec2(-.80,-.52),vec2(-.12,0.))), gb=mix(9.,sg(g2,vec2(.14,-.52),vec2(.88,-.52)),uCur), gm=min(ga,gb), pe=.012+.0026*t;
      float w=s*(1.-smoothstep(uWin.w-pe*4.,uWin.w+pe,length(h))), lead=max(1.-smoothstep(.012,.02+pe,min(abs(h.x),abs(h.y))),1.-smoothstep(.012,.018+pe,abs(gm-.125))), gl=1.-smoothstep(.125-pe,.125+pe,gm);
      float lf=n3(vec3(h*3.1+vec2(sin(uTime*.5)*.12,uTime*.03),2.)); w*=1.-.6*smoothstep(.52,.60,lf)*smoothstep(.75,1.5,length(h+vec2(.35,-.3))); // leaves outside
      float fl=step(vW.y,.05); vec3 lit=a*mix(vec3(1.06),uPool,.45+.55*fl)+uAdd*(.22+.78*fl); gl*=fl; lead*=.35+.65*fl; lit=mix(lit,(a*.4+.6)*(ga<gb?vec3(1.02,.70,.24):vec3(.98,.32,.26))*uPool,gl*.8); lit=mix(lit,col,lead*.75); col=mix(col,lit,w);
      col+=uAdd*w*1.1*smoothstep(.5,.85,1.-abs(dot(N,normalize(cameraPosition-vW))))*step(abs(N.y),.75); } // a bright edge on whoever stands in it
    // the round roof window over the tree: a quiet round of daylight on whatever lies under it
    if(vW.z<-4.5&&!nook&&N.y>.15&&vW.y<6.){ vec2 m=vW.xz-uEye.xy+vec2(.10,-.06)*(6.2-vW.y); float w=(1.-smoothstep(uEye.z-.03,uEye.z+.05,length(m)))*smoothstep(.02,.05,min(abs(m.x),abs(m.y))); col=mix(col,a*mix(vec3(1.),uPool,.6)+uAdd*.35,w*.62*step(.05,N.y)); }
    // waxed boards give the window back
    if(uFine>.5&&vW.y<.02&&N.y>.9){ vec3 r=reflect(normalize(vW-cameraPosition),vec3(0.,1.,0.)); float k=(uWin.z-vW.z)/min(r.z,-.01); vec2 m=vW.xy+r.xy*k-uWin.xy; m.y*=.62; float n=n3(vec3(vW.x*9.,vW.z*.7,1.)); col+=(uAdd*.55+uPool*.05)*(1.-smoothstep(.75,1.75,length(m)+n*.35))*step(r.z,0.)*mix(.5,1.,s); }
    shine(col,N);
    a=mix(col,a,min(1.,uGlow+vGlow));
  } else if(uFlat<.5&&ok<1.){
    // paint: broad patches a shade lighter or darker, fixed to the world
    float pn=n3(vW*vec3(1.7,2.3,1.7)+3.)+.35*n3(vW*7.);
    a*=1.+.03*uSunOn*(step(.82,pn)-step(pn,.42));
    float wob=(n3(vW*5.)-.5)*.16*uSunOn;
    float key=dot(N,uSun)+wob*.6;
    float form=smoothstep(-.02,.02,dot(N,uKey)+wob-.12);
    vec4 q=uShM*vec4(vW+N*.03,1.); vec3 c=q.xyz/q.w*.5+.5; c.z-=.0012;
    float s=uSunOn*smoothstep(.02,.06,key)*sh(tShS,c)*sh(tShD,c);
    // the round window, projected along the sun
    float t=(uWin.z-vW.z)/uSun.z; vec2 h=vW.xy+uSun.xy*t-uWin.xy; float r=length(h);
    vec2 g2=vec2(h.x,-h.y); float bar=min(min(sg(g2,vec2(-.80,.52),vec2(-.12,0.)),sg(g2,vec2(-.80,-.52),vec2(-.12,0.))),mix(9.,sg(g2,vec2(.14,-.52),vec2(.88,-.52)),uCur))-.055;
    float w=s*step(0.,t)*(1.-smoothstep(uWin.w-.02,uWin.w+.02,r))*smoothstep(.035,.065,bar);
    vec3 tone=mix(uShade,uMid,form);
    tone=mix(tone,vec3(1.02,.93,.86),s*.5);
    float cl=n3(vec3(h*.55+vec2(uTime*.045,0.),uTime*.02)); w*=mix(.45,1.,smoothstep(.28,.42,cl)); // clouds going by
    vec3 col=a*tone;
    shine(col,N);
    // lamps: two flat rings of warm light
    float g=0.; for(int i=0;i<4;i++){float d=distance(vW,uLamp[i].xyz)+wob*1.5; float q2=i==3?1.7:1.; g+=q2*(1.-smoothstep(uLamp[i].w-.03,uLamp[i].w,d))*.5+q2*(1.-smoothstep(uLamp[i].w*.6-.03,uLamp[i].w*.6,d))*.5;}
    col+=a*vec3(.34,.20,.04)*min(g,1.7)*(.4+.6*form);
    col=mix(col,min(a*vec3(1.17,1.05,.86)+vec3(.24,.18,.08),1.),w);
    // corners sink a little
    float ao=1.-.13*(1.-smoothstep(.0,.35,vW.y+wob))*step(abs(N.y),.5); col*=ao*mix(1.,.87,smoothstep(3.3,3.9,vW.y)*step(-5.7,vW.z+step(2.1,abs(vW.x))*9.));
    a=mix(col,a,min(1.,uGlow+vGlow));
  }
  if(ok>0.&&uFlat<.5){ vec3 c2=outdoor(a0,N); shine(c2,N); a=mix(a,mix(c2,a0,min(1.,uGlow+vGlow)),ok); }
  #ifdef CALM
  N=vec3(0.,0.,1.);
  #endif
  o0=vec4(a,1.); o1=vec4(N.xy*.5+.5,line>.5?id:.0,vZ);
}`;

export function toon(o = {}) {
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, vertexColors: o.vc !== false, side: o.side || THREE.FrontSide,
    uniforms: Object.assign({ uGlow: { value: o.glow || 0 }, uPull: { value: o.pull || 0 }, uSway: { value: new THREE.Vector3(...(o.sway || [0, 0, 0])) }, uFlat: { value: o.flat ? 1 : 0 }, uLine: { value: o.line === false ? 0 : 1 }, map: { value: o.map || null }, uBase: { value: new THREE.Color(o.base || '#fff') } }, U),
    defines: Object.assign({}, o.decal ? { DECAL: 1 } : {}, o.hair ? { [o.hair === 2 ? 'HAIR2' : 'HAIR']: 1 } : {}, o.pull ? { PULL: 1 } : {}, o.calm ? { CALM: 1 } : {}, o.sway ? { SWAY: 1 } : {}, o.map ? { USE_MAP: 1 } : {}, o.cut ? { CUT: 1 } : {}, o.books ? { BOOKS: 1 } : {}, o.cutaway ? { CUTAWAY: 1 } : {})
  });
  return m;
}
// see-through things: they colour the picture but leave the ink pass alone
export function sheer(o = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: o.add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: Object.assign({ uC: { value: new THREE.Color(o.color || '#fff') }, uA: { value: o.alpha ?? 0.3 }, map: { value: o.map || null } }, U),
    defines: o.map ? { USE_MAP: 1 } : {},
    vertexShader: `varying vec2 vUv; ${o.vdecl || ''} void main(){vUv=uv; vec3 p=position; ${o.vert || ''} vec4 q=vec4(p,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      gl_Position=projectionMatrix*viewMatrix*modelMatrix*q; ${o.post || ''}}`,
    fragmentShader: `precision highp float; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; varying vec2 vUv; uniform vec3 uC,uAir; uniform float uA,uTime; ${o.vdecl || ''}
      #ifdef USE_MAP
      uniform sampler2D map;
      #endif
      void main(){ float a=uA; vec3 c=uC;
      #ifdef USE_MAP
      vec4 m=texture(map,vUv); a*=m.a; c*=m.rgb;
      #endif
      ${o.frag || ''} o0=vec4(c*uAir,a); o1=vec4(0.); }`
  });
}

// outside the window: one flat picture, coloured by the hour. map: red tall clouds in three tones, green wisps, blue stars. town: the roofs, lit windows in blue on black
// view: which piece of that picture a small window shows (x, y of its middle, scale)
export function skyMat(map, town, view) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: Object.assign({ map: { value: map }, town: { value: town }, uView: { value: new THREE.Vector4(...(view || [0, 0, 0]), view ? 1 : 0) } }, U),
    vertexShader: 'varying vec2 vUv; varying vec3 vW; varying float vZ; uniform vec4 uView; void main(){vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=uView.w>.5?vec3(uView.xy+position.xy*uView.z,0.):w.xyz; w=viewMatrix*w; vZ=-w.z; gl_Position=projectionMatrix*w;}',
    fragmentShader: `precision highp float; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; varying vec2 vUv; varying vec3 vW; varying float vZ; uniform sampler2D map,town; uniform vec3 uSky[7],uOrb; uniform float uTime;
      void main(){
        float v=clamp((vW.y-1.6)/5.2,0.,1.), aa=fwidth(vW.y)*1.2; vec3 c=mix(uSky[2],uSky[1],smoothstep(.0,.42,v)); c=mix(c,uSky[0],smoothstep(.38,1.,v));
        vec2 p=vec2(vW.x/9.,(vW.y-1.4)/6.75); vec4 m=texture(map,p+vec2(uTime*.0022,0.)), f=texture(map,p*vec2(1.,1.)-vec2(uTime*.0012,0.));
        c+=uOrb.z*f.b*vec3(.95,.97,1.)*smoothstep(.2,.6,v);
        vec2 s=vW.xy-vec2(.62,4.62), n=vW.xy-vec2(1.0,5.25); float ds=length(s),dn=length(n);
        c=mix(c,vec3(1.,.93,.66),uOrb.x*(1.-smoothstep(.52,.52+aa,ds))); c+=uOrb.x*vec3(.40,.22,.04)*(1.-smoothstep(.4,2.6,ds)); 
        float mo=1.-smoothstep(.46,.46+aa,dn); c+=uOrb.y*vec3(.10,.20,.26)*(1.-smoothstep(.3,1.7,dn)); c=mix(c,mix(vec3(1.,.98,.86),vec3(.84,.88,.84),smoothstep(.11,.13,length(n-vec2(-.13,.1)))<.5?1.:step(length(n-vec2(.17,-.14)),.09)),mo*uOrb.y);
        c=mix(c,mix(c,uSky[5],.62),smoothstep(.45,.55,m.g));
        c=mix(c,uSky[3],smoothstep(.12,.22,m.r)); c=mix(c,uSky[4],smoothstep(.42,.52,m.r)); c=mix(c,uSky[5],smoothstep(.75,.85,m.r));
        vec4 q=texture(town,vec2(vW.x/9.+.5,(vW.y-.9)/3.4)); if(vW.y<4.25){ vec3 w=mix(uSky[6]*.75,uSky[6]*1.15+uSky[2]*.28,q.r); w=mix(w,vec3(1.,.80,.40),q.b*max(uOrb.y,uOrb.x*.45)); c=mix(c,w,smoothstep(.4,.6,q.a)); }
        o0=vec4(c,1.); o1=vec4(.5,.5,0.,vZ);
      }` });
}
// soft light round real lamps: small round pictures that face the eye, all in one draw. Scale x: size, y: 1 lamps, 2 the window
export function halo() {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: U,
    vertexShader: `varying vec2 vP; varying vec3 vL; varying float vK; uniform vec3 uLampC; uniform vec4 uBeam; uniform float uFine; void main(){ vP=position.xy; float k=instanceMatrix[1][1]; vK=k; vL=k<1.5?uLampC*(.45+uLampC.r)*vec3(1.2,.86,.8):uBeam.rgb*uBeam.a*.6; vec4 v=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float R=instanceMatrix[0][0]*uFine; v.xyz*=1.-min(.6,R*.5)/max(-v.z,1.); v.xy+=position.xy*R; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `precision highp float; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; varying vec2 vP; varying vec3 vL; varying float vK; void main(){ float r=length(vP); if(r>1.)discard; float a=(1.-r)*(1.-r); if(vK>1.5)a*=1.7*smoothstep(.36,.52,r); // round the window, not on the glass
      o0=vec4(vL*(a*.55+a*a*a*.8),0.); o1=vec4(0.); }` });
}

/* ---- building kit: simple shapes with a colour and a part id, merged into one mesh ---- */
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color();
let ids = 1, even = 0.3; // the first way of numbering parts runs into one number, so few parts get a line between them. The manga is drawn like that; the room turns on Kit.even
let seed = 7; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export function mat4(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
}
export class Kit {
  constructor(base) { this.parts = []; this.base = base || null; }
  // own: the shape was made for this call, so it need not be copied first
  add(geo, color, m, id, own) {
    const g = own ? geo : geo.clone(); if (m) g.applyMatrix4(m); if (this.base) g.applyMatrix4(this.base);
    this.parts.push({ g, c: COL.set(color).toArray(), id: id ?? (Kit.even ? (even = (even + 0.61803) % 1) : (ids = (ids * 0.61803 + 0.137) % 1)) }); return this;
  }
  box(w, h, d, c, x, y, z, ry, rx, rz, id) { return this.add(new THREE.BoxGeometry(w, h, d), c, mat4(x, y, z, ry, rx, rz), id, true); }
  // a box standing on y
  up(w, h, d, c, x, y, z, ry) { return this.box(w, h, d, c, x, y + h / 2, z, ry); }
  cyl(r1, r2, h, c, x, y, z, seg = 20, rx, rz, ry) { if (Kit.even) seg = Math.max(6, Math.round(seg * 0.75)); return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), c, mat4(x, y, z, ry, rx, rz), undefined, true); }
  ball(r, c, x, y, z, s = 1, seg = 20, ry = 0, rx = 0, rz = 0) { if (Kit.even) seg = Math.max(6, Math.round(seg * 0.6)); return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)), c, mat4(x, y, z, ry, rx, rz, s), undefined, true); }
  ring(r, t, c, x, y, z, ry, rx, rz, arc) { return this.add(Kit.even ? new THREE.TorusGeometry(r, t, r < 0.06 ? 4 : 5, r < 0.06 ? 10 : 16, arc) : new THREE.TorusGeometry(r, t, 8, 32, arc), c, mat4(x, y, z, ry, rx, rz), undefined, true); }
  lathe(pts, c, x, y, z, seg = 24, s = 1, ry = 0, rx = 0, rz = 0) { if (Kit.even) seg = Math.max(8, Math.round(seg * 0.7)); return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), c, mat4(x, y, z, ry, rx, rz, s), undefined, true); }
  // a soft box: a sphere pushed towards a cube
  soft(w, h, d, c, x, y, z, ry, rx, rz, k = 5) { return this.add(softBox(w, h, d, k), c, mat4(x, y, z, ry, rx, rz), undefined, true); }
  tube(pts, r, c, seg = 24, m, id) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), Kit.even ? Math.max(2, Math.round(seg * 0.7)) : seg, r, Kit.even ? 5 : 7), c, m, id, true); }
  geo() {
    let nv = 0, ni = 0; for (const { g } of this.parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), aid = new Float32Array(nv), idx = new Uint32Array(ni);
    let v = 0, i = 0;
    for (const { g, c, id } of this.parts) {
      const n = g.attributes.position.count; pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2);
      for (let k = 0; k < n; k++) { col.set(c, (v + k) * 3); aid[v + k] = id; }
      if (g.index) for (let k = 0; k < g.index.count; k++) idx[i++] = g.index.array[k] + v; else for (let k = 0; k < n; k++) idx[i++] = v + k;
      v += n;
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setAttribute('aid', new THREE.BufferAttribute(aid, 1)); o.setIndex(new THREE.BufferAttribute(idx, 1));
    this.parts = []; return o;
  }
  mesh(mat) { return new THREE.Mesh(this.geo(), mat || (Kit.mat ||= toon())); }
}
export function softBox(w, h, d, k = 5) {
  const g = Kit.even ? new THREE.SphereGeometry(1, Math.max(w, h, d) < 0.5 ? 12 : 14, Math.max(w, h, d) < 0.5 ? 7 : 9) : new THREE.SphereGeometry(1, 24, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.pow(Math.abs(x) ** k + Math.abs(y) ** k + Math.abs(z) ** k, -1 / k);
    p.setXYZ(i, x * l * w / 2, y * l * h / 2, z * l * d / 2);
  }
  g.computeVertexNormals(); return g;
}
// single textured pieces need the ids too
export function idAttr(g, id = 0.5) { g.setAttribute('aid', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(id), 1)); return g; }
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = o.aniso || 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; return t;
}

/* ---- the picture: colour + ink data, then the lines ---- */
export class Picture {
  constructor(renderer) {
    this.r = renderer; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false; renderer.setClearColor(0x2b1a2a, 1);
    this.fs = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
      uniforms: { tC: { value: null }, tG: { value: null }, uPx: { value: new THREE.Vector2() }, uS: { value: 1 }, uT: { value: 0 }, uBoil: { value: 1 }, uManga: { value: 0 }, uPitch: { value: 7 }, uTone: { value: new THREE.Vector4(0.6, 0.37, 0.2, 0.105) }, uInk: { value: 1 }, uFade: { value: 0 }, uBloom: { value: 0.5 }, uFocus: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float; precision highp sampler2D; layout(location=0) out vec4 o; varying vec2 vUv; uniform sampler2D tC,tG; uniform vec2 uPx; uniform float uS,uT,uBoil,uInk,uFade,uFocus,uBloom,uManga,uPitch; uniform vec4 uTone;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030)*1.7);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      vec3 br(vec2 p){vec3 c=texture(tC,p).rgb; return max(c-vec3(.93,.92,.88),0.)*7.;}
      float glow(vec2 p){vec3 s=vec3(0.); float j=h(p*917.)*6.28; for(int i=0;i<12;i++){float a=float(i)*2.4+j,r=sqrt(float(i)+.5)*.017; s+=br(p+vec2(cos(a),sin(a)*uPx.y/uPx.x)*r);} return min(.35,dot(s,vec3(.033)));}
      void main(){
        vec2 q=vUv/uPx/uS; float ft=floor(uT*4.)*uBoil;
        vec2 w=(vec2(n(q/34.+ft*7.3),n(q/34.+40.+ft*3.7))-.5)*.9*uS*uPx;
        float th=mix(.62,1.02,n(q/60.+9.+ft*2.))*uInk; vec2 e=uPx*uS*th, v=vUv+w;
        vec4 c=texture(tG,v),l=texture(tG,v-vec2(e.x,0)),r=texture(tG,v+vec2(e.x,0)),t=texture(tG,v+vec2(0,e.y)),b=texture(tG,v-vec2(0,e.y));
        float z=max(min(c.a,min(min(l.a,r.a),min(t.a,b.a))),.05), i=1./max(c.a,.05);
        float d=(abs(1./max(l.a,.05)+1./max(r.a,.05)-2.*i)+abs(1./max(t.a,.05)+1./max(b.a,.05)-2.*i))*z;
        float ed=smoothstep(.018,.05,d);
        float en=smoothstep(.12,.26,max(max(distance(l.xy,r.xy),distance(t.xy,b.xy)),0.));
        float ei=smoothstep(.008,.02,max(abs(l.b-r.b),abs(t.b-b.b)));
        float far=1.-.9*smoothstep(3.5,10.,z);
        float gap=smoothstep(.2,.3,n(q/vec2(26.,19.)+z*.0+ft*.0+3.));
        float ink=max(ed*mix(1.,.45,smoothstep(5.,13.,z)),max(en,ei)*far*mix(.25,1.,gap));
        vec3 k=texture(tC,vUv).rgb;
        if(uManga>.5&&uManga<1.5){
          // black and white: flat tones become dots, dark ones solid ink
          float L=dot(k,vec3(.32,.56,.12)); vec2 g=mat2(.7071,.7071,-.7071,.7071)*(vUv/uPx)/uPitch; float ds=length(fract(g)-.5);
          float R=L>uTone.x?0.:L>uTone.y?.30:L>uTone.z?.46:L>uTone.w?.60:9.; float aa=1.1/uPitch; float w1=R<=0.?1.:R>8.?0.:smoothstep(R-aa,R+aa,ds*1.0);
          w1=mix(w1,0.,smoothstep(.1,.6,ink)); float bg=step(30.,c.a)*(1.-smoothstep(.1,.6,ink)); o=vec4(vec3(w1),1.-bg); return;
        }
        k*=1.-.016*(n(q/1.6)-.5);
        k=mix(k,mix(k*vec3(.26,.17,.30),vec3(.11,.06,.15),.5),ink*.94); k+=uBloom*vec3(1.,.86,.6)*glow(vUv);
        vec2 u=vUv-.5; k*=1.-.2*dot(u,u);
        k=mix(k,vec3(.13,.08,.13),uFade);
        o=vec4(k,uManga>1.5?1.-step(30.,c.a)*(1.-smoothstep(.1,.6,ink)):1.);
      }`
    }));
    this.fs.frustumCulled = false; this.cam = new THREE.Camera(); this.scale = 1; this.ink = 1;
    /* the room's own finish: one line pass (11 reads), then a smoothing pass (5 to 9 reads) */
    const full = (uniforms, fragmentShader) => { const m = new THREE.Mesh(this.fs.geometry, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: this.fs.material.vertexShader, fragmentShader })); m.frustumCulled = false; return m; };
    this.line = full(Object.assign({ uCam: { value: new THREE.Matrix4() }, uTan: { value: new THREE.Vector2() }, uW: { value: 1.28 }, uSun: U.uSun, uWin: U.uWin, uTime: U.uTime, uBeam: U.uBeam, uHaze: U.uHaze, uTint: U.uTint, uGrade: U.uGrade, uFine: U.uFine, uOut: U.uOut }, this.fs.material.uniforms), `precision highp float; precision highp sampler2D; layout(location=0) out vec4 o; varying vec2 vUv; uniform sampler2D tC,tG; uniform vec2 uPx,uTan; uniform float uS,uW,uInk,uFade; uniform mat4 uCam; uniform vec3 uSun,uGrade; uniform vec4 uWin,uBeam,uHaze,uTint; uniform float uTime,uFine,uOut;
      // the light in the air: the window's circle drawn out along the sun, walked in seven steps between where the eye enters it and where something stands
      float beam(float z){
        vec3 o=uCam[3].xyz,d=mat3(uCam)*vec3((vUv*2.-1.)*uTan,-1.); float R=uWin.w*1.06; vec2 k=uSun.xy/uSun.z, h0=o.xy+k*(uWin.z-o.z)-uWin.xy, h1=d.xy-k*d.z;
        float A=dot(h1,h1),B=dot(h0,h1),C=dot(h0,h0)-R*R,D=B*B-A*C; if(D<=0.)return 0.; D=sqrt(D); float t0=max((-B-D)/A,.15),t1=min((-B+D)/A,z);
        float out0=1.; if(d.z<0.){ if(z>(uWin.z+.05-o.z)/d.z)out0=.35; } if(d.z<0.)t1=min(t1,(uWin.z+.05-o.z)/d.z); else t0=max(t0,(uWin.z+.05-o.z)/d.z); if(t1<=t0)return 0.;
        float s=0.,q=(t1-t0)/7.; for(int i=0;i<7;i++){ float t=t0+q*(float(i)+.5); vec2 h=h0+h1*t; float r=length(h)/R, a=h.x*2.1+h.y*.8; 
          s+=smoothstep(.6,5.,t)*(1.-smoothstep(.80,1.,r))*(.22+.78*smoothstep(-.3,.6,sin(a*2.9+uTime*.05)+.6*sin(a*6.3-uTime*.08+1.)))*(.5+.5*smoothstep(3.5,-5.,o.z+d.z*t)); }
        return min(1.-exp(-s*q*.9),.40)*out0*mix(.26,1.,smoothstep(3.2,8.5,z)); // thin over the people who stand near
      }
      float far(float i,vec4 q){return max(max(i-q.x,i-q.y)-max(0.,max(q.x,q.y)-i),max(i-q.z,i-q.w)-max(0.,max(q.z,q.w)-i));}
      void main(){
        // two rings: the first carries every line, the second thickens outlines only. Weights at 1080 high: outline 1.6, inside 1.0, ticks (drawn on the things, see pen) 0.7
        float n=max(1.,floor(uS*.8+.5)), wo=uS*uW, m=n+max(2.,floor(uS*3.+.5)); vec2 e=uPx*n,e2=uPx*(n+1.),e5=uPx*m; vec4 c=texture(tG,vUv),l=texture(tG,vUv-vec2(e.x,0.)),r=texture(tG,vUv+vec2(e.x,0.)),t=texture(tG,vUv+vec2(0.,e.y)),b=texture(tG,vUv-vec2(0.,e.y));
        float z=max(c.a,.05), i=1./z; vec4 q=1./max(vec4(l.a,r.a,t.a,b.a),.05), q2=1./max(vec4(texture(tG,vUv-vec2(e2.x,0.)).a,texture(tG,vUv+vec2(e2.x,0.)).a,texture(tG,vUv+vec2(0.,e2.y)).a,texture(tG,vUv-vec2(0.,e2.y)).a),.05);
        // a step in depth, drawn on the nearer thing only, so the line is the same width everywhere
        // rods and boards only a few pixels thick get one line, on the side away from the light, not two
        vec4 r5=texture(tG,vUv+vec2(e5.x,0.)),t5=texture(tG,vUv+vec2(0.,e5.y)); vec2 slim=step(.03,vec2(i-1./max(r5.a,.05),i-1./max(t5.a,.05))*z); vec4 rim=step(.02,(i-q)*z); if(slim.x*rim.x*(1.-rim.y)>.5)q.x=q2.x=i; if(slim.y*rim.w*(1.-rim.z)>.5)q.w=q2.w=i;
        float ed=smoothstep(.02,.045,far(i,q)*z), ew=smoothstep(.024,.05,far(i,q2)*z)*clamp(wo-n,0.,1.);
        // two parts that touch, or a hard turn of the surface. Where the next part is only a few pixels wide its own outer line is enough, so this one is left out
        float zr=step(abs(r.a-z),.06+z*.03),zt=step(abs(t.a-z),.06+z*.03),ink=0.;
        float ir=smoothstep(.004,.012,abs(c.b-r.b))*zr, it=smoothstep(.004,.012,abs(c.b-t.b))*zt;
        if(ir+it>.01){ float kr=step(abs(r5.b-r.b),.004),kt=step(abs(t5.b-t.b),.004); ink=max(ir*kr,it*kt)*mix(1.,.3,smoothstep(4.5,9.,z)); }
        else if(z<7.)ink=smoothstep(.42,.62,max(distance(c.xy,r.xy)*zr,distance(c.xy,t.xy)*zt))*.8*(1.-smoothstep(3.5,7.,z));
        ink=max(ink*.82,max(ed,ew)*mix(1.,.55,smoothstep(5.5,11.,z)))*min(1.,uInk);
        // one ink for everything, with a little of the thing's own colour in it
        vec3 k=texture(tC,vUv).rgb; if(uOut>0.){ float u=uOut*smoothstep(10.,55.,z); k=mix(k,mix(mix(vec3(.133,.129,.173),k*.55,.15),k*.62,u),ink*mix(.94,.9*(1.-smoothstep(45.,130.,z)),uOut)); } // outdoors the lines take the colour of far things and then leave them
        else k=mix(k,mix(vec3(.133,.129,.173),k*.55,.15),ink*.94);
        // the air: far things sink into it, the window's light stands in it. Then the colour of the hour
        k=mix(k,uHaze.rgb,uHaze.a*(1.-uOut)*smoothstep(4.5,15.,min(z,15.))*step(z,17.));
        if(uFine>.5&&uOut<.5){ float b=beam(z)*uBeam.a; k+=(1.-k*.72)*uBeam.rgb*b; }
        float y=dot(k,vec3(.3,.59,.11)); k=mix(vec3(y),k,uGrade.x); k=mix(k,k*k*(3.-2.*k),uGrade.y);
        vec2 u=(vUv-vec2(.5,.47))*vec2(1.,.92); k*=mix(vec3(1.),uTint.rgb,uTint.a*(1.-.45*uOut)*smoothstep(.10,.62,dot(u,u)*1.5)*(1.-.75*smoothstep(.82,.94,y)));
        o=vec4(mix(k,vec3(.13,.12,.15),uFade),1.);
      }`);
    this.soft = full({ tI: { value: null }, uPx: this.fs.material.uniforms.uPx }, `precision highp float; layout(location=0) out vec4 o; varying vec2 vUv; uniform sampler2D tI; uniform vec2 uPx;
      float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
      void main(){
        vec3 m=texture(tI,vUv).rgb; float a=L(textureLod(tI,vUv+uPx*vec2(-.5,-.5),0.).rgb),b=L(textureLod(tI,vUv+uPx*vec2(.5,-.5),0.).rgb),c=L(textureLod(tI,vUv+uPx*vec2(-.5,.5),0.).rgb),d=L(textureLod(tI,vUv+uPx*vec2(.5,.5),0.).rgb),y=L(m);
        float lo=min(y,min(min(a,b),min(c,d))),hi=max(y,max(max(a,b),max(c,d))); if(hi-lo<max(.035,hi*.09)){o=vec4(m,1.);return;}
        vec2 v=vec2((c+d)-(a+b),(a+c)-(b+d)); v/=max(min(abs(v.x),abs(v.y)),.02)+(a+b+c+d)*.012; v=clamp(v,-5.,5.)*uPx;
        vec3 p=.5*(textureLod(tI,vUv-v*.1667,0.).rgb+textureLod(tI,vUv+v*.1667,0.).rgb), w=p*.5+.25*(textureLod(tI,vUv-v*.5,0.).rgb+textureLod(tI,vUv+v*.5,0.).rgb); float q=L(w); o=vec4(q<lo||q>hi?p:w,1.);
      }`);
    // sun camera, one map for the room (drawn once) and a small one that follows the people
    const lookSun = (c, x, y, z) => { c.position.copy(SUN).multiplyScalar(17).add(P3.set(x, y, z)); c.lookAt(x, y, z); c.updateMatrixWorld(); };
    this.sun = new THREE.OrthographicCamera(-11, 11, 9, -9, 1, 34); lookSun(this.sun, 0, 1.5, 0);
    this.near = new THREE.OrthographicCamera(-4, 4, 3.4, -3.4, 8, 26); lookSun(this.near, 0, 0.9, 0); this.side = new THREE.Vector3().setFromMatrixColumn(this.near.matrixWorld, 0); this.high = new THREE.Vector3().setFromMatrixColumn(this.near.matrixWorld, 1); this.at = new THREE.Vector3(); this.focus = null;
    U.uShM.value.multiplyMatrices(this.sun.projectionMatrix, this.sun.matrixWorldInverse);
    this.level = 2; this.shS = this.map(2048); this.shD = this.map(1024); U.tShS.value = this.shS.depthTexture; U.tShD.value = this.shD.depthTexture;
    this.depth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: '#include <skinning_pars_vertex>\nvoid main(){vec4 p=vec4(position,1.);\n#ifdef USE_SKINNING\np=vec4((bindMatrixInverse*(skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w))*bindMatrix*p).xyz,1.);\n#endif\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
  }
  map(s) { return new THREE.WebGLRenderTarget(s, s, { depthTexture: new THREE.DepthTexture(s, s, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); }
  // 2: everything. 1: fewer pixels, no multisampling. 0: for slow phones. The lines keep their width in all three
  quality(level) {
    level = Math.max(0, Math.min(2, level)); if (level === this.level) return level; this.level = level; U.uFine.value = level ? 1 : 0;
    const s = level ? 1024 : 512; if (this.shD.width !== s) { this.shD.dispose(); this.shD = this.map(s); U.tShD.value = this.shD.depthTexture; }
    if (this.asked) this.size(...this.asked); return level;
  }
  size(w, h, dpr, samples = 4) {
    this.asked = [w, h, dpr, samples]; const Q = [0.62, 0.84, 1][this.level]; if (Q < 1) { dpr *= Q; samples = 0; }
    this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); this.r.setSize(W, H, false); this.W = W; this.H = H; this.samples = samples; this.stale = true;
    const u = this.fs.material.uniforms; u.uPx.value.set(1 / W, 1 / H); u.uS.value = Math.max(1, dpr) * Math.max(0.8, Math.min(1.25, Math.min(w, h * 1.6) / 1150));
  }
  targets(room) { // made at the first picture after a change of size. 
    this.rt?.dispose(); this.ri?.dispose(); this.ri = null; this.stale = false; this.kind = room; const { W, H } = this, samples = room ? 0 : this.samples; // the room needs no multisampling: every edge gets a line, and the last pass smooths the rest
    this.rt = new THREE.WebGLMultipleRenderTargets(W, H, 2, { samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.rt.texture[1].type = THREE.HalfFloatType; this.rt.texture[1].minFilter = this.rt.texture[1].magFilter = THREE.NearestFilter;
    for (const t of this.rt.texture) { t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; }
    const u = this.fs.material.uniforms; u.tC.value = this.rt.texture[0]; u.tG.value = this.rt.texture[1];
    if (room) { this.ri = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.ri.texture.colorSpace = THREE.NoColorSpace; this.soft.material.uniforms.tI.value = this.ri.texture; }
  }
  // stand-ins for heavy figures: the same mesh with far fewer triangles, seen by the sun only
  thin(scene) {
    const L = []; scene.traverse(m => { if (m.isMesh && !m.isInstancedMesh && (m.layers.mask & 8) && m.geometry.index?.count > 4500) L.push(m); });
    for (const m of L) { const g = m.geometry, p = g.attributes.position, seen = new Map(), to = new Uint32Array(p.count), I = g.index.array, o = [], q = 1 / 0.034; for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * q) * 73856093 ^ Math.round(p.getY(i) * q) * 19349663 ^ Math.round(p.getZ(i) * q) * 83492791; const f = seen.get(k); if (f === undefined) { seen.set(k, i); to[i] = i; } else to[i] = f; }
      for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a !== b && b !== c && a !== c) o.push(a, b, c); }
      const low = new THREE.BufferGeometry(); for (const n in g.attributes) low.setAttribute(n, g.attributes[n]); low.setIndex(o); const t = m.isSkinnedMesh ? new THREE.SkinnedMesh(low, m.material) : new THREE.Mesh(low, m.material);
      if (m.isSkinnedMesh) { t.bindMode = m.bindMode; t.bind(m.skeleton, m.bindMatrix); } t.frustumCulled = m.frustumCulled; t.name = 'shade'; t.layers.set(3); m.layers.disable(3); m.add(t); }
  }
  // the terrace: a map of its own for what stands there (layer 4), drawn again only when the sun has moved a little; the small map that follows the people turns with it
  roof(scene) {
    const S = U.uSunO.value; if (!this.shO) { this.shO = this.map(1024); U.tShO.value = this.shO.depthTexture; this.sunO = new THREE.OrthographicCamera(-8.6, 8.6, 8.6, -8.6, 1, 60); this.nearO = new THREE.OrthographicCamera(-4, 4, 3.4, -3.4, 8, 26); this.sideO = new THREE.Vector3(); this.highO = new THREE.Vector3(); this.wasO = new THREE.Vector3(); }
    if (this.wasO.distanceToSquared(S) < 2e-5) return; this.wasO.copy(S); const o = this.sunO, n = this.nearO, cx = 0, cy = TER.y + 0.6, cz = (TER.z0 + TER.z1) / 2;
    o.position.copy(S).multiplyScalar(30).add(P3.set(cx, cy, cz)); o.lookAt(cx, cy, cz); o.updateMatrixWorld(); U.uShO.value.multiplyMatrices(o.projectionMatrix, o.matrixWorldInverse); n.position.copy(S); n.lookAt(0, 0, 0); n.updateMatrixWorld(); this.sideO.setFromMatrixColumn(n.matrixWorld, 0); this.highO.setFromMatrixColumn(n.matrixWorld, 1);
    o.layers.set(4); scene.overrideMaterial = this.depth; this.r.setRenderTarget(this.shO); this.r.clear(); this.r.render(scene, o); scene.overrideMaterial = null; this.r.setRenderTarget(null);
  }
  shadow(scene, still, cam) {
    if (still && U.uSunOn.value > 0.5) this.thin(scene);
    const out = !still && U.uOut.value > 0, rt = still ? this.shS : this.shD, sun = still ? this.sun : out ? this.nearO : this.near, side = this.sd = out ? this.sideO : this.side, high = this.hg = out ? this.highO : this.high;
    if (!still && cam) { // the box stands where the camera looks, and moves in whole pixels so that edges do not crawl
      const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, a = this.at; if (this.focus) a.set(this.focus.x, 0.9 + (this.focus.y || 0), this.focus.z); else a.set(e[12] - e[8] / l * 3.1, 0.9, e[14] - e[10] / l * 3.1);
      const p = 8 / this.shD.width, u = a.dot(side), v = a.dot(high); a.addScaledVector(side, Math.round(u / p) * p - u).addScaledVector(high, Math.round(v / p) * p - v);
      sun.position.copy(out ? U.uSunO.value : SUN).multiplyScalar(17).add(a); sun.updateMatrixWorld(); U.uShN.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
    }
    const away = still ? [] : this.away(scene); // figures that stand outside the small map cast nothing into it
    sun.layers.set(still ? 2 : 3); scene.overrideMaterial = this.depth;
    this.r.setRenderTarget(rt); this.r.clear(); this.r.render(scene, sun); scene.overrideMaterial = null; this.r.setRenderTarget(null); for (const m of away) m.layers.enable(3);
  }
  away(scene) { const L = this.casters ||= [], O = this.gone ||= [], p = P3; O.length = 0; if (!((this.beat = (this.beat || 0) + 1) % 90) || !L.length) { L.length = 0; scene.traverse(m => { if (m.isSkinnedMesh && (m.layers.mask & 8) && m.name !== 'toys') L.push(m); }); }
    for (const m of L) { p.setFromMatrixPosition(m.skeleton.bones[0].matrixWorld).sub(this.at); if (Math.abs(p.dot(this.sd)) > 5.4 || Math.abs(p.dot(this.hg)) > 4.9) { m.layers.disable(3); O.push(m); } } return O; }
  draw(scene, cam, time) {
    const u = this.fs.material.uniforms, room = U.uSunOn.value > 0.5; u.uT.value = time; U.uTime.value = time; U.uPix.value = room ? 2 / (cam.projectionMatrix.elements[5] * this.H) : 0; if (this.stale || this.kind !== room) this.targets(room);
    if (room) { if (U.uOut.value > 0) { this.roof(scene); if (cam.isPerspectiveCamera && cam.far < 2400) { cam.far = 2400; cam.updateProjectionMatrix(); } } this.shadow(scene, false, cam); }
    this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(scene, cam);
    if (room) { const q = this.line.material.uniforms; q.uCam.value.copy(cam.matrixWorld); q.uTan.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5]); this.r.setRenderTarget(this.ri); this.r.render(this.line, this.cam); this.r.setRenderTarget(this.out || null); this.r.render(this.soft, this.cam); return; }
    this.r.setRenderTarget(this.out || null); this.r.clear(); this.r.render(this.fs, this.cam);
  }
}
