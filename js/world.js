/* The land itself: splat-mapped terrain, water, trees, windy grass and endless chunk streaming. */
(() => {
const { U, clamp, lerp, smooth, perlin, fbm, rng, hash, road, terrain, forest, poisson, T, stopZ, stopNear, STOPD } = G;
const CH = G.CH = 160, C3 = (r, g, b) => new THREE.Color(r, g, b);

/* ---------- small mesh baker used by every prop ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
G.part = (geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => ({ geo, color, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)) });
G.bake = parts => {
  const pos = [], nor = [], col = [];
  for (const p of parts) {
    let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone(); g.applyMatrix4(p.m);
    const a = g.attributes.position.array, n = g.attributes.normal.array; _c.set(p.color);
    for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); const k = p.shade ? p.shade(a[i], a[i + 1], a[i + 2]) : 1; col.push(_c.r * k, _c.g * k, _c.b * k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
};

/* ---------- materials: Lambert + our own air ---------- */
G.WIND = `
uniform float uTime,uWind; uniform vec3 uPlayer;
vec2 windAt(vec2 p){
  float gust=sin(p.x*.045+p.y*.03-uTime*1.3)*.5+.5; gust*=sin(p.x*.013-p.y*.021-uTime*.5)*.5+.5;
  float fl=sin(uTime*3.1+p.x*.9+p.y*.7)*.35+sin(uTime*5.3+p.x*2.1-p.y*1.7)*.15;
  return vec2(.85,.5)*(.25+gust*1.35+fl*(.35+gust))*uWind;
}`;
G.atmo = (mat, o = {}) => {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, o.uniforms || {});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vRel; varying float vWy;\n${o.wind ? G.WIND : ''}\n${o.vPars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vMain || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 wP_=vec4(transformed,1.);
#ifdef USE_INSTANCING
wP_=instanceMatrix*wP_;
#endif
wP_=modelMatrix*wP_; vRel=wP_.xyz-cameraPosition; vWy=wP_.y;`);
    let f = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRel; varying float vWy;\n${G.GLSL_SKY}\n${o.fPars || ''}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb=aerial(gl_FragColor.rgb,vRel,vWy);`);
    if (o.fMap) f = f.replace('#include <map_fragment>', o.fMap);
    if (o.flatUp) f = f.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    if (o.fEmit) f = f.replace('#include <emissivemap_fragment>', o.fEmit);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => o.key || 'atmo'; return mat;
};
G.propMat = G.atmo(new THREE.MeshLambertMaterial({ vertexColors: true }));

/* ---------- 4. splat textures: grass, rock, snow, soil ---------- */
function tex(fn, srgb = true, N = 256) {
  const d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = fn(i / N, j / N, i, j), k = (j * N + i) * 4; for (let q = 0; q < 4; q++) d[k + q] = clamp((c[q] ?? 1) * 255, 0, 255); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
const tn = (u, v, w, o = 4, s = 0) => { let r = 0, a = .5; for (let i = 0; i < o; i++) { r += a * perlin(u * w + s, v * w + s * 0, w); w *= 2; a *= .55; } return r; };
const R0 = rng(5);
const tGrass = tex((u, v) => { const a = tn(u, v, 6), b = tn(u, v, 40, 2), g = .5 + a * .5 + b * .55 + (R0() - .5) * .16; return [.30 + g * .24, .38 + g * .27, .13 + g * .12, clamp(g, 0, 1)]; });
const tRock = tex((u, v) => { const a = tn(u, v, 4, 5), c = Math.abs(tn(u, v, 7, 4)), g = .48 + a * .45 - Math.pow(1 - clamp(c * 5, 0, 1), 3) * .26 + (R0() - .5) * .07; return [g * .98, g * .93, g * .88, clamp(g + .1, 0, 1)]; });
const tSnow = tex((u, v) => { const a = tn(u, v, 5), g = .93 + a * .08 + (R0() - .5) * .03; return [g * .97, g * .985, g * 1.01, .5 + a * .5]; });
const tDirt = tex((u, v) => { const a = tn(u, v, 5), b = Math.max(0, tn(u, v, 34, 2)), g = .5 + a * .32 + b * .45 + (R0() - .5) * .1; return [.30 + g * .36, .23 + g * .29, .15 + g * .23, clamp(g, 0, 1)]; });

const landMat = G.atmo(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
  key: 'land', uniforms: { tG: { value: tGrass }, tR: { value: tRock }, tS: { value: tSnow }, tD: { value: tDirt } },
  vPars: 'attribute vec4 splat; attribute float wood; varying vec4 vSp; varying float vWood; varying vec3 vL; varying vec3 vLn;',
  vMain: 'vSp=splat; vWood=wood; vL=position; vLn=normal;',
  fPars: 'uniform sampler2D tG,tR,tS,tD; uniform vec3 uTG,uTR,uTD,uTW; varying vec4 vSp; varying float vWood; varying vec3 vL; varying vec3 vLn;',
  fMap: `
  vec2 p1=vL.xz/8., p2=vL.xz/40.; vec3 an=abs(vLn); 
  vec4 g=texture2D(tG,p1), gB=texture2D(tG,p2); g.rgb*=.55+.9*gB.a; g.rgb=mix(g.rgb,g.rgb*vec3(1.5,1.2,.62),smoothstep(.45,.75,gB.a)*.55);
  vec4 rk=vec4(.4,.4,.4,.5), sn=vec4(.9,.9,.92,.5), dt=vec4(.4,.3,.2,.5);
  if(vSp.y>.003){ rk=(texture2D(tR,vec2(vL.x/10.,vL.y/14.))*an.z+texture2D(tR,vec2(vL.z/10.,vL.y/14.))*an.x+texture2D(tR,p1)*an.y*.6)/(an.x+an.z+an.y*.6);
  float fr=smoothstep(60.,420.,length(vRel)); vec4 rb=texture2D(tR,vec2(vL.x+vL.z,vL.y*1.5)/80.); rk.rgb=mix(rk.rgb,rb.rgb,fr*.8); rk.rgb*=.55+.85*texture2D(tR,vec2(vL.x-vL.z,vL.y*.5)/160.).a; }
  if(vSp.z>.003) sn=texture2D(tS,p1);
  if(vSp.w>.003){ dt=texture2D(tD,p1); dt.rgb*=.7+.6*texture2D(tD,p2).a; }
  // height blend: stones poke through soil, snow settles in the cracks
  vec4 hh=vec4(g.a,rk.a,1.-rk.a*.6,dt.a)*.55+vSp*1.6; hh*=step(.004,vSp);
  float mx=max(max(hh.x,hh.y),max(hh.z,hh.w))-.28; vec4 w=max(hh-mx,0.); w/=dot(w,vec4(1.));
  vec3 alb=g.rgb*uTG*w.x+rk.rgb*uTR*w.y+sn.rgb*w.z+min(dt.rgb*uTD,vec3(.95))*w.w;
  alb=mix(alb,uTW*(.7+gB.a),vWood*smoothstep(260.,900.,length(vRel))*.85);
  alb*=mix(1.,.62,smoothstep(.9,.0,vWy)*(1.-w.z));
  diffuseColor.rgb*=alb;`
});

/* ---------- 5. water ---------- */
const tWave = tex((u, v) => { const e = 1 / 256, f = (a, b) => tn(a, b, 6, 5), h = f(u, v); return [.5 + (h - f(u + e, v)) * 9, .5 + (h - f(u, v + e)) * 9, .5 + h * .6, 1]; }, false);
G.waterU = { tRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uUseRefl: { value: 0 }, tWave: { value: tWave } };
const waterMat = G.waterMat = new THREE.ShaderMaterial({
  uniforms: { ...U, ...G.waterU }, transparent: true,
  vertexShader: `attribute float depth; varying float vDep; varying vec3 vW; varying vec4 vR; uniform mat4 uReflM;
  void main(){ vDep=depth; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uReflM*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `
varying float vDep; varying vec3 vW; varying vec4 vR; uniform sampler2D tRefl,tWave,uCloudMap; uniform float uUseRefl,uTime,uNight; uniform vec3 uSun,uSunCol,uMoon;
${G.GLSL_SKY}
void main(){
  if(vDep<-.35) discard;
  vec3 rel=vW-cameraPosition; float dist=length(rel); vec3 V=-rel/dist;
  vec2 p=vW.xz; 
  vec2 a=texture2D(tWave,p/13.+uTime*vec2(.021,.013)).xy+texture2D(tWave,p.yx/31.-uTime*vec2(.011,.017)).xy+texture2D(tWave,p/97.+uTime*vec2(.004,-.003)).xy-1.5;
  float calm=mix(1.,.28,smoothstep(20.,500.,dist));
  vec3 N=normalize(vec3(a.x*.34*calm,1.,a.y*.34*calm));
  float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
  vec3 r=reflect(-V,N); r.y=abs(r.y); vec3 sky=skyLUT(r); vec4 k=texture2D(uCloudMap,r.xz/(1.+r.y)*.5+.5); sky=sky*k.a+k.rgb;
  if(uUseRefl>.5){ vec2 uv=vR.xy/vR.w+N.xz*.11*vec2(1.,1.6); sky=mix(sky,texture2D(tRefl,clamp(uv,.002,.998)).rgb,uUseRefl); }
  vec3 up=skyLUT(vec3(0.,1.,0.)); float li=dot(up,vec3(.4))+uSunCol.g*max(uSun.y,0.)*1.1;
  float dp=max(vDep,0.);
  vec3 deep=vec3(.010,.075,.095), shal=vec3(.10,.36,.33);
  vec3 body=mix(shal,deep,1.-exp(-dp*.34))*(li+.02);
  vec3 L=uSun.y>-.05?uSun:uMoon; vec3 lc=uSun.y>-.05?uSunCol*7.:vec3(.25,.3,.42)*uNight;
  float sp=pow(max(dot(N,normalize(L+V)),0.),420.)*2.2+pow(max(dot(N,normalize(L+V)),0.),60.)*.07;
  vec3 c=mix(body,sky,F)+lc*sp;
  float fn=texture2D(tWave,p/5.+uTime*.02).z, line=sin(dp*9.-uTime*1.4+fn*7.)*.5+.5;
  float foam=smoothstep(.9,.0,dp)*smoothstep(.45,.75,fn*.6+line*.45+(1.-dp)*.12)*(1.-smoothstep(70.,240.,dist));
  c=mix(c,vec3(.85,.9,.9)*(li*1.2+.02),foam*.6);
  float al=max(clamp(.35+dp*.42,0.,.97),F)*smoothstep(-.35,.05,vDep);
  gl_FragColor=vec4(aerial(c,rel,0.),max(al,foam*.7));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });

/* ---------- trees ---------- */
const cone = (r, h, s) => new THREE.ConeGeometry(r, h, s, 1, true), cyl = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s, 1, true);
const pt = G.part;
function deodar() {
  const p = [pt(cyl(.12, .3, 4, 5), 0x5b4030, 0, 2, 0)], n = 6;
  for (let i = 0; i < n; i++) { const t = i / (n - 1), r = lerp(2.5, .65, t), y = lerp(2.3, 9.2, t), q = pt(cone(r, lerp(2.5, 2, t), 8), i % 2 ? 0x2f5c40 : 0x3a6b48, 0, y, 0, .05 * Math.sin(i * 9), i * .7, .05 * Math.cos(i * 5)); q.shade = (x, yy, z) => .55 + .55 * Math.hypot(x, z) / r; p.push(q); }
  return G.bake(p);
}
function buransh() {
  const p = [pt(cyl(.1, .24, 2.6, 5), 0x6a4a3a, 0, 1.3, 0), pt(cyl(.05, .1, 1.6, 4), 0x6a4a3a, .5, 2.4, 0, 0, 0, -.7)], ic = new THREE.IcosahedronGeometry(1, 1), R = rng(3);
  for (const [x, y, z, s] of [[0, 4, 0, 1.6], [1.1, 3.3, .4, 1.15], [-1, 3.4, -.5, 1.2], [.1, 3.3, 1.1, 1.05], [-.2, 3.2, -1.2, 1]]) { const q = pt(ic, 0x4c7a3a, x, y, z, 0, x, 0, s, s * .8, s); q.shade = (a, b) => .55 + .16 * (b - 2.4); p.push(q); }
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, h = R(), r = 1.95 * Math.sqrt(1 - h * h * .8); p.push(pt(new THREE.OctahedronGeometry(.2), i % 4 ? 0xe0243c : 0xff5c78, Math.cos(a) * r, 3 + h * 2.2, Math.sin(a) * r)); }
  return G.bake(p);
}
const far1 = G.bake([Object.assign(pt(cone(2.1, 9.4, 5), 0x32603f, 0, 5.4, 0), { shade: (x, y) => .55 + y * .055 })]);
const far2 = G.bake([pt(new THREE.OctahedronGeometry(2), 0x4a7038, 0, 3.5, 0), pt(new THREE.OctahedronGeometry(.8), 0xc42c40, .9, 4.3, .5)]);
const rockG = (() => { const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = .8 + .5 * perlin(x * 1.7 + 4, z * 1.7 + y * 2.3); a.setXYZ(i, x * k, y * k * .7, z * k); } g.computeVertexNormals(); return G.bake([pt(g, 0x8c857c)]); })();
const treeMat = G.atmo(new THREE.MeshLambertMaterial({ vertexColors: true }), {
  key: 'tree', wind: true,
  vMain: `#ifdef USE_INSTANCING
  vec3 tp=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vec2 wd=windAt(tp.xz); float hb=max(position.y,0.)*.1;
  transformed.xz+=(wd*hb*hb*.75+sin(uTime*2.3+position.yx*1.7+tp.x)*.035*hb);
  #endif` });
/* Rajasthan: khejri and thor cactus */
function khejri() {
  const p = [pt(cyl(.13, .24, 2.2, 5), 0x6f5136, 0, 1.1, 0, 0, 0, .08), pt(cyl(.06, .12, 1.8, 4), 0x6f5136, .55, 2.6, 0, 0, 0, -.75), pt(cyl(.06, .12, 1.8, 4), 0x6f5136, -.6, 2.5, .2, .2, 0, .75)], ic = new THREE.IcosahedronGeometry(1, 1);
  for (const [x, y, z, s] of [[0, 3.7, 0, 1.6], [1.4, 3.3, .2, 1.1], [-1.4, 3.3, .3, 1.15], [.2, 3.4, -1.2, 1.05]]) { const q = pt(ic, 0x7d8a45, x, y, z, 0, x, 0, s, s * .5, s); q.shade = (a, b) => .55 + .2 * (b - 2.6); p.push(q); } return G.bake(p);
}
const cactus = () => { const C = 0x5c8a4c, k = (h, x, y, z = 0, rz = 0, r = .2) => [pt(cyl(r, r, h, 7), C, x, y, z, 0, 0, rz), pt(new THREE.SphereGeometry(r, 7, 4), C, x, y + (rz ? 0 : h / 2), z)]; return G.bake([...k(3, 0, 1.5, 0, 0, .27), ...k(.8, .5, 1.4, 0, 1.57, .17), ...k(1.2, .9, 2, 0, 0, .17), ...k(.7, -.45, 1.9, 0, 1.57, .16), ...k(.9, -.8, 2.35, 0, 0, .16), pt(new THREE.OctahedronGeometry(.14), 0xff5a8a, 0, 3.3, 0)]); };
/* Kerala: coconut palm and mango */
function palm() {
  const p = []; let x = 0, y = 0; for (let i = 0; i < 6; i++) { const a = .05 + i * .035; p.push(pt(cyl(.13 - i * .008, .16 - i * .008, 1.55, 6), i % 2 ? 0x8a7258 : 0x7b654d, x + Math.sin(a) * .7, y + .7, 0, 0, 0, -a)); x += Math.sin(a) * 1.4; y += Math.cos(a) * 1.4; }
  for (let i = 0; i < 9; i++) {
    const a = i * .698, g = new THREE.BufferGeometry(), v = [], S = [[0, 0, .1], [.9, .38, .42], [1.9, .3, .46], [2.8, -.35, .32], [3.3, -1.1, .02]];
    for (let k = 0; k < 4; k++) { const [r0, h0, w0] = S[k], [r1, h1, w1] = S[k + 1]; for (const s of [-1, 1]) { const q = [[r0, h0, 0], [r1, h1, 0], [r0, h0 - w0 * .45, s * w0], [r0, h0 - w0 * .45, s * w0], [r1, h1, 0], [r1, h1 - w1 * .45, s * w1]]; for (const t of s > 0 ? [2, 1, 0, 5, 4, 3] : [0, 1, 2, 3, 4, 5]) v.push(...q[t]); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    const top = pt(g, i % 2 ? 0x4f9a3a : 0x3f8733, x, y, 0, 0, a, 0); p.push(top);
    const u = g.clone(), b = u.attributes.position.array; for (let k = 0; k < b.length; k += 9) for (let m = 0; m < 3; m++) { const t = b[k + m]; b[k + m] = b[k + 6 + m]; b[k + 6 + m] = t; } u.computeVertexNormals(); p.push(pt(u, 0x35702c, x, y, 0, 0, a, 0));
  }
  for (let i = 0; i < 5; i++) p.push(pt(new THREE.SphereGeometry(.17, 6, 5), i % 2 ? 0x6f8f2e : 0x9a6a2c, x + Math.cos(i * 1.26) * .24, y - .18, Math.sin(i * 1.26) * .24)); return G.bake(p);
}
const mango = () => { const p = [pt(cyl(.16, .3, 2.6, 6), 0x5f4634, 0, 1.3, 0)], ic = new THREE.IcosahedronGeometry(1, 1); for (const [x, y, z, s] of [[0, 4.4, 0, 2.1], [1.3, 3.6, .5, 1.4], [-1.3, 3.7, -.5, 1.45], [.2, 3.5, -1.4, 1.3], [-.2, 3.5, 1.4, 1.25]]) { const q = pt(ic, 0x2f7a35, x, y, z, 0, x, 0, s, s * .85, s); q.shade = (a, b) => .5 + .14 * (b - 2.4); p.push(q); } for (let i = 0; i < 10; i++) p.push(pt(new THREE.OctahedronGeometry(.17), 0xf0a92a, Math.cos(i * 2.4) * 2, 3 + (i % 4) * .4, Math.sin(i * 2.4) * 2)); return G.bake(p); };
/* Ladakh: poplar and sea-buckthorn */
const poplar = () => { const p = [pt(cyl(.08, .16, 2, 5), 0xb9ab93, 0, 1, 0)], ic = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 5; i++) { const q = pt(ic, i % 2 ? 0xa9b23c : 0xc4b03a, Math.sin(i * 3) * .12, 2.3 + i * 1.35, Math.cos(i * 3) * .12, 0, i, 0, .85 - i * .1, 1.15, .85 - i * .1); q.shade = (x, y) => .6 + y * .055; p.push(q); } return G.bake(p); };
const shrub = () => { const ic = new THREE.IcosahedronGeometry(1, 1), p = []; for (const [x, y, z, s] of [[0, .5, 0, .9], [.8, .35, .3, .6], [-.7, .35, -.2, .65]]) p.push(pt(ic, 0x7f8a5a, x, y, z, 0, x, 0, s, s * .7, s)); for (let i = 0; i < 12; i++) p.push(pt(new THREE.OctahedronGeometry(.08), 0xf08a1c, Math.cos(i * 2.4) * .8, .7 + (i % 3) * .15, Math.sin(i * 2.4) * .6)); return G.bake(p); };
const blob = (c, w, h, y) => G.bake([Object.assign(pt(new THREE.OctahedronGeometry(1), c, 0, y, 0, 0, 0, 0, w, h, w), { shade: (a, b) => .6 + .4 * clamp((b - y + h) / h / 2, 0, 1) })]);
const farPalm = G.bake([pt(cyl(.12, .18, 7.6, 3), 0x7b654d, .5, 3.8, 0, 0, 0, -.12), pt(new THREE.OctahedronGeometry(1), 0x3f8733, 1.1, 7.6, 0, 0, 0, 0, 2.5, .8, 2.5)]);
const TREESET = { deodar: [[deodar(), buransh()], [far1, far2]], reg: [[khejri(), cactus()], [blob(0x7d8a45, 1.9, .9, 3.4), blob(0x5c8a4c, .35, 1.7, 1.6)]], tat: [[palm(), mango()], [farPalm, blob(0x2f7a35, 2.6, 2, 3.9)]], thand: [[poplar(), shrub()], [blob(0xb7b13b, .95, 3.9, 5), blob(0x7f8a5a, 1, .6, .5)]] };
const TREES = poisson(CH, 5.2, 21), ROCKS = poisson(CH, 17, 33);

/* ---------- 7. grass that bends in the wind ---------- */
const GT = 16, GRASS = poisson(GT, .46, 77), FLOW = poisson(GT, 1.7, 78);
const tuft = (() => {
  const pos = [], nor = [], col = [], R = rng(12);
  for (let b = 0; b < 6; b++) {
    const a = b * 1.05 + R(), r = .05 + R() * .2, cx = Math.cos(a * 2.3) * r, cz = Math.sin(a * 2.3) * r, h = .42 + R() * .36, w = .03 + R() * .014, dx = Math.cos(a) * w, dz = Math.sin(a) * w, lx = -Math.sin(a) * .16 * R(), lz = Math.cos(a) * .16 * R();
    const A = [cx - dx, 0, cz - dz], B = [cx + dx, 0, cz + dz], C = [cx - dx * .7 + lx * .4, h * .55, cz - dz * .7 + lz * .4], D = [cx + dx * .7 + lx * .4, h * .55, cz + dz * .7 + lz * .4], E = [cx + lx, h, cz + lz];
    for (const v of [A, B, C, C, B, D, C, D, E]) { pos.push(...v); nor.push(0, 1, 0); const k = .38 + .95 * v[1] / .7; col.push(k, k, k * .9); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
})();
const sarson = G.bake([pt(cyl(.012, .016, .85, 3), 0x5f7a2e, 0, .42, 0), ...[0, 1, 2, 3, 4, 5].map(i => pt(new THREE.OctahedronGeometry(.055), 0xffffff, Math.cos(i * 2.4) * .07, .72 + i * .045, Math.sin(i * 2.4) * .07))]);
const grassWind = `
  #ifdef USE_INSTANCING
  vec3 tp=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float cd=distance(tp.xz,cameraPosition.xz);
  transformed*=1.-smoothstep(GFAR*.72,GFAR,cd);
  float hb=transformed.y; vec2 wd=windAt(tp.xz+position.xz);
  vec2 pu=tp.xz-uPlayer.xz; float pl=length(pu); wd+=pu/max(pl,.1)*smoothstep(2.6,.8,pl)*2.2;
  mat3 gm=mat3(instanceMatrix); vec3 off=vec3(wd.x,0.,wd.y)*hb*.62; 
  transformed+=transpose(gm)*off/dot(gm[1],gm[1]); transformed.y-=dot(wd,wd)*hb*.10;
  #endif`.replace(/GFAR/g, '66.');
const grassMat = G.atmo(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'grass', wind: true, flatUp: true, vMain: grassWind });
const flowerMat = G.atmo(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'flower', wind: true, flatUp: true, vMain: grassWind });

/* ---------- road ribbon ---------- */
const roadTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'), R = rng(9);
  x.fillStyle = '#6b696a'; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 9000; i++) { const g = 78 + R() * 66 | 0; x.fillStyle = `rgba(${g},${g},${g + 2},.5)`; x.fillRect(R() * 256, R() * 512, 1.6, 1.6); }
  x.fillStyle = 'rgba(40,38,40,.16)'; for (const u of [48, 92, 164, 208]) x.fillRect(u - 12, 0, 24, 512);
  x.strokeStyle = 'rgba(38,36,38,.55)'; x.lineWidth = 1.6; for (let i = 0; i < 7; i++) { let a = R() * 256, b = R() * 400; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 7; k++) x.lineTo(a += (R() - .5) * 26, b += R() * 18); x.stroke(); }
  x.fillStyle = '#e9e4d6'; x.fillRect(13, 0, 5, 512); x.fillRect(238, 0, 5, 512); x.fillStyle = '#f0c23c'; x.fillRect(125, 40, 6, 200); x.fillRect(125, 296, 6, 176);
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 6; t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const roadMat = G.atmo(new THREE.MeshLambertMaterial({ map: roadTex }), { key: 'road' });
const kerbGeo = G.bake([pt(new THREE.BoxGeometry(.38, .75, 1.15), 0xf3efe4, 0, .34, 0), pt(new THREE.BoxGeometry(.4, .77, .38), 0x24242a, 0, .34, 0)]);
function buildRoad(k) {
  const g = new THREE.Group(), z0 = k * CH, n = 64, pos = [], uv = [], nor = [], idx = [], r = {}, W = [-4.9, -4.5, 4.5, 4.9], Y = [-.35, .03, .03, -.35];
  for (let j = 0; j <= n; j++) {
    const z = z0 + j * CH / n; road(z, r); const l = Math.hypot(1, r.s);
    for (let i = 0; i < 4; i++) { pos.push(r.x + W[i] / l, r.y + Y[i], z - z0 - W[i] * r.s / l); uv.push(clamp((W[i] + 4.5) / 9, 0, 1), j * CH / n / 14); nor.push(0, 1, 0); }
    if (j < n) for (let i = 0; i < 3; i++) { const a = j * 4 + i; idx.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
  }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(idx);
  const m = new THREE.Mesh(b, roadMat); m.receiveShadow = true; m.position.z = z0; g.add(m);
  // black-and-white parapet stones wherever the hill drops away
  const M = [];
  for (let z = z0; z < z0 + CH; z += 3.2) {
    if (Math.abs(z - stopZ(stopNear(z))) < 34) continue;
    road(z, r); const l = Math.hypot(1, r.s), a = Math.atan2(r.s, 1);
    for (const s of [-1, 1]) { const px = r.x + s * 26 / l, pz = z - s * 26 * r.s / l; if (terrain(px, pz) < r.y - 4) M.push(new THREE.Matrix4().makeRotationY(a).setPosition(r.x + s * 5.7 / l, r.y - .1, z - s * 5.7 * r.s / l - z0)); }
  }
  if (M.length) { const im = new THREE.InstancedMesh(kerbGeo, G.propMat, M.length); M.forEach((q, i) => im.setMatrixAt(i, q)); im.position.z = z0; im.receiveShadow = true; g.add(im); }
  return g;
}

/* ---------- 10. chunk streaming ---------- */
const idxCache = {};
function gridIndex(n) {
  if (idxCache[n]) return idxCache[n]; const w = n + 3, a = [];
  for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const p = j * w + i; a.push(p, p + w, p + 1, p + 1, p + w, p + w + 1); }
  return idxCache[n] = new THREE.BufferAttribute(new Uint16Array(a), 1);
}
const RES = [64, 32, 16, 8];
class Chunk {
  constructor(cx, cz) { this.cx = cx; this.cz = cz; this.lod = -1; this.g = new THREE.Group(); this.g.position.set(cx * CH, 0, cz * CH); this.own = []; this.trees = []; }
  clear() { for (const o of this.own) { this.g.remove(o); if (o.isInstancedMesh) o.dispose(); else o.geometry.dispose(); } this.own = []; this.trees = []; this.water = null; }
  build(lod) {
    const n = RES[lod], s = CH / n, w = n + 3, X0 = this.cx * CH, Z0 = this.cz * CH, N = w * w;
    const H = new Float32Array(N), D = new Float32Array(N), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), sp = new Float32Array(N * 4), wood = new Float32Array(N); let mn = 1e9, mx = -1e9;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const k = j * w + i, h = terrain(X0 + (i - 1) * s, Z0 + (j - 1) * s, s); H[k] = h; D[k] = T.d; if (h < mn) mn = h; if (h > mx) mx = h; }
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, ci = clamp(i, 1, n + 1), cj = clamp(j, 1, n + 1), q = cj * w + ci, edge = ci !== i || cj !== j;
      const x = (ci - 1) * s, z = (cj - 1) * s, h = H[q];
      pos[k * 3] = x; pos[k * 3 + 1] = edge ? h - s * 1.2 - 1 : h; pos[k * 3 + 2] = z;
      let nx = H[q - 1] - H[q + 1], nz = H[q - w] - H[q + w], ny = 2 * s; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
      const wx = X0 + x, wz = Z0 + z, sl = 1 - ny, d = D[q], v = perlin(wx * .02, wz * .02);
      let rk = smooth(.17, .36, sl + v * .06), sn = smooth(G.loc.snow, G.loc.snow + 50, h + v * 34) * (1 - smooth(.38, .62, sl)), dt = Math.max((1 - smooth(5, 10 + v * 4, d)) * .9, (1 - smooth(.6, 2.6, h + v)) * .9, smooth(.35, .6, v) * .35);
      const za = Math.abs(wz - stopZ(stopNear(wz))); if (za < 30 && d < 24) dt = Math.max(dt, .55 * (1 - smooth(18, 30, za)));
      if (G.loc.bare) dt = Math.max(dt, G.loc.bare - (G.loc.bare < .95 ? .7 * smooth(.1, .4, v) * (1 - smooth(8, 40, h)) : 0));
      dt *= 1 - rk; rk *= 1 - sn; dt *= 1 - sn; const gr = Math.max(0, 1 - rk - sn - dt);
      sp[k * 4] = gr; sp[k * 4 + 1] = rk; sp[k * 4 + 2] = sn; sp[k * 4 + 3] = dt; wood[k] = forest(wx, wz, h, sl, d);
    }
    this.clear(); this.lod = lod; this.H = H; this.n = n; this.s = s;
    const g = new THREE.BufferGeometry(), A = (nm, a, c) => g.setAttribute(nm, new THREE.BufferAttribute(a, c));
    A('position', pos, 3); A('normal', nor, 3); A('splat', sp, 4); A('wood', wood, 1); g.setIndex(gridIndex(n));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(CH / 2, (mn + mx) / 2, CH / 2), Math.hypot(CH * .71, (mx - mn) / 2 + s * 2));
    const m = new THREE.Mesh(g, landMat); m.receiveShadow = lod < 2; m.castShadow = lod === 0; this.add(m);
    if (mn < .4) {
      const wp = new Float32Array(N * 3), dp = new Float32Array(N);
      for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const k = j * w + i, ci = clamp(i, 1, n + 1), cj = clamp(j, 1, n + 1); wp[k * 3] = (ci - 1) * s; wp[k * 3 + 2] = (cj - 1) * s; dp[k] = -H[cj * w + ci]; }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('depth', new THREE.BufferAttribute(dp, 1)); wg.setIndex(gridIndex(n)); wg.boundingSphere = new THREE.Sphere(new THREE.Vector3(CH / 2, 0, CH / 2), CH * .72);
      const o = new THREE.Mesh(wg, waterMat); o.renderOrder = 60; o.layers.set(1); this.water = o; this.add(o);
    }
    if (lod < 3) this.plant(lod, X0, Z0);
  }
  add(o) { this.g.add(o); this.own.push(o); }
  hAt(x, z) { const n = this.n, s = this.s, w = n + 3, fx = clamp(x / s, 0, n - 1e-4), fz = clamp(z / s, 0, n - 1e-4), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = (j + 1) * w + i + 1, H = this.H; const a = H[k], b = H[k + 1], c = H[k + w], d = H[k + w + 1]; this.sl = 1 - 1 / Math.sqrt(1 + ((b - a) / s) ** 2 + ((c - a) / s) ** 2); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
  plant(lod, X0, Z0) {
    const L = [[], []], rk = [];
    for (const [x, z, a, b, c] of TREES) {
      const h = this.hAt(x, z), wx = X0 + x, wz = Z0 + z; if (h < 1.6 || h > 190) continue;
      const dx = Math.abs(wx - road(wz).x), d = dx < 90 ? Math.abs(G.nearest(wx, wz).d) : dx;
      if (Math.abs(wz - stopZ(stopNear(wz))) < 36 && d < 32) continue;
      const f = forest(wx, wz, h, this.sl, d); if (hash(wx * 7 | 0, wz * 7 | 0) > f * .85 + .012 * smooth(9, 15, d) * (h < 120)) continue;
      const kind = perlin(wx * .018 + 40, wz * .018) + (b - .5) * .5 > .24 && h < 95 ? 1 : 0, sc = .65 + c * .75;
      L[kind].push([x, h - .15, z, a * 6.283, sc, b]); if (lod === 0) this.trees.push([wx, wz, .55 * sc]);
    }
    for (let k = 0; k < 2; k++) this.inst(TREESET[G.loc.set][lod < 2 ? 0 : 1][k], treeMat, L[k], lod === 0, 11);
    if (lod < 2) {
      for (const [x, z, a, b, c] of ROCKS) { const h = this.hAt(x, z), wx = X0 + x, wz = Z0 + z; if (hash(wx | 0, wz | 0) > .4 || h < -2) continue; const d = Math.abs(G.nearest(wx, wz).d); if (d < 11 || (d < 30 && Math.abs(wz - stopZ(stopNear(wz))) < 36)) continue; const sc = .5 + c * c * 2; rk.push([x, h, z, a * 6.283, sc, b]); if (lod === 0 && sc > .8) this.trees.push([wx, wz, sc * .9]); }
      this.inst(rockG, G.propMat, rk, lod === 0, 3);
    }
  }
  inst(geo, mat, list, shadow, hgt) {
    if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); let mn = 1e9, mx = -1e9;
    list.forEach(([x, y, z, a, s, t], i) => { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, a, 0)), _s.set(s, s * (.9 + t * .3), s)); im.setMatrixAt(i, _m); im.setColorAt(i, _c.setRGB(.78 + t * .4, .85 + t * .25, .8 + (1 - t) * .3)); mn = Math.min(mn, y); mx = Math.max(mx, y + hgt * 1.6); });
    im.boundingSphere = new THREE.Sphere(new THREE.Vector3(CH / 2, (mn + mx) / 2, CH / 2), Math.hypot(CH * .72, (mx - mn) / 2)); im.castShadow = shadow; im.receiveShadow = shadow; this.add(im);
  }
}

G.World = class {
  constructor(scene, view = 11) { this.scene = scene; this.view = view; this.map = new Map(); this.roads = new Map(); this.grass = new Map(); this.pool = []; this.grassR = 66; this.todo = []; this.last = ''; }
  reset() {
    for (const c of this.map.values()) { c.clear(); this.scene.remove(c.g); } this.map.clear();
    for (const g of this.roads.values()) { this.scene.remove(g); g.children.forEach(m => m.isInstancedMesh ? m.dispose() : m.geometry.dispose()); } this.roads.clear();
    for (const t of this.grass.values()) { this.scene.remove(t.g); this.pool.push(t); } this.grass.clear(); this.todo = []; this.last = '';
    const l = G.loc; U.uHaze.value = l.haze; U.uPeak.value.set(l.peak, l.psnow); U.uTG.value.set(...l.tG); U.uTR.value.set(...l.tR); U.uTD.value.set(...l.tD); U.uTW.value.set(...l.wood);
  }
  lodFor(r) { return r < 1.6 ? 0 : r < 2.9 ? 1 : r < 6.3 ? 2 : 3; }
  update(px, pz, ms = 4) {
    const cx = Math.floor(px / CH), cz = Math.floor(pz / CH), key = cx + ',' + cz;
    if (key !== this.last) {
      this.last = key; const V = this.view; this.todo = [];
      for (let j = -V; j <= V; j++) for (let i = -V; i <= V; i++) {
        const r = Math.hypot(i, j); if (r > V + .3) continue; const id = (cx + i) + ',' + (cz + j), c = this.map.get(id), L = this.lodFor(r);
        if (!c || c.lod !== L) this.todo.push([r, cx + i, cz + j, L, id]);
      }
      this.todo.sort((a, b) => a[0] - b[0]);
      for (const [id, c] of this.map) if (Math.hypot(c.cx - cx, c.cz - cz) > V + 1.6) { c.clear(); this.scene.remove(c.g); this.map.delete(id); }
      for (let k = cz - 7; k <= cz + 7; k++) if (!this.roads.has(k)) { const g = buildRoad(k); this.roads.set(k, g); this.scene.add(g); }
      for (const [k, g] of this.roads) if (Math.abs(k - cz) > 8) { this.scene.remove(g); g.children.forEach(m => m.isInstancedMesh ? m.dispose() : m.geometry.dispose()); this.roads.delete(k); }
    }
    const t0 = performance.now();
    while (this.todo.length && performance.now() - t0 < ms) {
      const [, x, z, L, id] = this.todo.shift(); let c = this.map.get(id);
      if (!c) { c = new Chunk(x, z); this.map.set(id, c); this.scene.add(c.g); } c.build(L);
    }
    this.updateGrass(px, pz, ms * .6);
  }
  updateGrass(px, pz, ms) {
    const R = this.grassR + 8, gx = Math.floor(px / GT), gz = Math.floor(pz / GT), n = Math.ceil(R / GT), want = [];
    for (const [id, t] of this.grass) if (Math.hypot((t.x + .5) * GT - px, (t.z + .5) * GT - pz) > R + 12) { this.scene.remove(t.g); this.grass.delete(id); this.pool.push(t); }
    if (R < 10) return;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = gx + i, z = gz + j, r = Math.hypot((x + .5) * GT - px, (z + .5) * GT - pz), id = x + ',' + z; if (r < R && !this.grass.has(id)) want.push([r, x, z, id]); }
    want.sort((a, b) => a[0] - b[0]); const t0 = performance.now();
    for (const [, x, z, id] of want) { if (performance.now() - t0 > ms) break; const t = this.pool.pop() || this.newTile(); this.fill(t, x, z); this.grass.set(id, t); this.scene.add(t.g); }
  }
  newTile() {
    const g = new THREE.Group(), mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.setColorAt(0, _c.set(0xffffff)); m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20); m.layers.set(1); g.add(m); return m; };
    return { g, a: mk(tuft, grassMat, GRASS.length), b: mk(sarson, flowerMat, FLOW.length) };
  }
  fill(t, tx, tz) {
    const X0 = tx * GT, Z0 = tz * GT, n = 8, s = GT / n, w = n + 1, H = [], D = []; let mn = 1e9, mx = -1e9; t.x = tx; t.z = tz; t.g.position.set(X0, 0, Z0);
    // sample at the terrain grid (2.5 m) so blades sit exactly on the visible triangles
    const g0 = Math.floor(X0 / 2.5), h0 = Math.floor(Z0 / 2.5), W = 9;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const h = terrain((g0 + i) * 2.5, (h0 + j) * 2.5); H.push(h); D.push(T.d); mn = Math.min(mn, h); mx = Math.max(mx, h); }
    const at = (x, z) => { const fx = (X0 + x) / 2.5 - g0, fz = (Z0 + z) / 2.5 - h0, i = Math.min(fx | 0, W - 2), j = Math.min(fz | 0, W - 2), u = fx - i, v = fz - j, k = j * W + i, a = H[k], b = H[k + 1], c = H[k + W], d = H[k + W + 1]; at.sl = 1 - 1 / Math.sqrt(1 + ((b - a) / 2.5) ** 2 + ((c - a) / 2.5) ** 2); at.d = lerp(lerp(D[k], D[k + 1], u), lerp(D[k + W], D[k + W + 1], u), v); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
    let c = 0, f = 0; const pad = Math.abs(Z0 + 8 - stopZ(stopNear(Z0 + 8))) < 34;
    for (const [x, z, a, b, r] of GRASS) {
      const h = at(x, z), wx = X0 + x, wz = Z0 + z, d = at.d; if (h < 1.1 || h > 165 || d < 6.2 || at.sl > .27) continue;
      const v = perlin(wx * .05, wz * .05); if (b > smooth(6, 9.5, d) * (pad && d < 24 ? .05 : 1) * (.72 + v) * G.loc.grass) continue;
      const S = (.62 + r * .5) * (1 + v * .6); _m.compose(_p.set(x, h - .03, z), _q.setFromEuler(_e.set(0, a * 6.283, 0)), _s.set(S * 1.25, S, S * 1.25)); t.a.setMatrixAt(c, _m);
      const dry = clamp(smooth(-.1, .4, perlin(wx * .021 + 9, wz * .021)) + G.loc.dry, 0, 1); t.a.setColorAt(c++, _c.setRGB(lerp(.17, .42, dry) + r * .05, lerp(.36, .40, dry) + r * .07, lerp(.07, .10, dry)));
    }
    for (const [x, z, a, b, r] of FLOW) {
      const h = at(x, z), wx = X0 + x, wz = Z0 + z; if (h < 1.3 || h > 120 || at.d < (pad ? 25 : 7.5) || at.sl > .2) continue;
      const v = perlin(wx * .017 + 70, wz * .017); if (b > (smooth(.02, .3, v) + .05) * G.loc.flow) continue;
      const S = .7 + r * .5; _m.compose(_p.set(x, h - .03, z), _q.setFromEuler(_e.set(0, a * 6.283, 0)), _s.set(S, S, S)); t.b.setMatrixAt(f, _m); t.b.setColorAt(f++, v > .02 ? _c.setRGB(1, .72, .03) : r > .5 ? _c.setRGB(.95, .3, .6) : _c.setRGB(1, 1, .95));
    }
    for (const [m, k] of [[t.a, c], [t.b, f]]) { m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.boundingSphere.center.set(8, (mn + mx) / 2, 8); m.boundingSphere.radius = 13 + (mx - mn) / 2; }
  }
  hasWater() { for (const c of this.map.values()) if (c.water && c.lod < 3) return true; return false; }
  treesNear(x, z) { return this.map.get(Math.floor(x / CH) + ',' + Math.floor(z / CH))?.trees || []; }
};
})();
