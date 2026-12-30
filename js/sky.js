/* 9. Atmospheric scattering and 8. volumetric clouds.
   The sky is ray-marched into a small table; the dome, the haze, the clouds and the lake all read that table,
   so distant mountains always melt into the right colour. */
(() => {
const { clamp, lerp, smooth, perlin, rng } = G;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const U = G.U = {
  uTime: { value: 0 }, uSun: { value: V3(0, 1, 0) }, uSunCol: { value: V3(1, 1, 1) }, uMoon: { value: V3(0, 1, 0) },
  uNight: { value: 0 }, uSkyLUT: { value: null }, uCloudMap: { value: null }, uPlayer: { value: V3(0, 0, 0) }, uWind: { value: 1 },
  uHaze: { value: 1500 }, uPeak: { value: new THREE.Vector2(1, 1) }, uTG: { value: V3(1, 1, 1) }, uTR: { value: V3(1, 1, 1) }, uTD: { value: V3(1, 1, 1) }, uTW: { value: V3(0, 0, 0) }
};

/* shared by every material */
G.GLSL_SKY = `
uniform sampler2D uSkyLUT; uniform float uHaze;
vec3 skyLUT(vec3 d){
  float el=clamp(d.y,-.05,1.);
  return texture2D(uSkyLUT, vec2(atan(d.x,d.z)*.15915494+.5, sqrt((el+.05)/1.05))).rgb;
}
vec3 aerial(vec3 c, vec3 rel, float wy){
  float d=length(rel); vec3 dir=rel/max(d,.001);
  float mist=1.+.7*exp(-max(wy,0.)*.022);
  float q=d*mist/uHaze; q=q*q+q*.12;
  vec3 ext=exp(-q*vec3(.8,1.,1.3));
  return c*ext + skyLUT(vec3(dir.x,max(dir.y,.015),dir.z))*(1.-ext);
}`;
const FS_VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

/* ---------- the scattering table ---------- */
const lutMat = new THREE.ShaderMaterial({
  uniforms: { uSun: U.uSun, uMoon: U.uMoon, uNight: U.uNight }, vertexShader: FS_VERT, depthTest: false, depthWrite: false,
  fragmentShader: `
varying vec2 vUv; uniform vec3 uSun,uMoon; uniform float uNight;
const float RE=6371e3, RA=6451e3; const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6); const float BM=5.5e-6; const vec3 BO=vec3(.65e-6,1.88e-6,.085e-6);
float hit(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; return h<0.?-1.:-b+sqrt(h); }
vec3 dens(float h){ return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25e3)/15e3)); }
void main(){
  float az=(vUv.x-.5)*6.2831853, sy=vUv.y*vUv.y*1.05-.05, cy=sqrt(max(0.,1.-sy*sy));
  vec3 d=vec3(sin(az)*cy,max(sy,.004),cos(az)*cy), o=vec3(0.,RE+400.,0.);
  float L=hit(o,d,RA), ds=L/20.; vec3 od=vec3(0.), sr=vec3(0.), sm=vec3(0.);
  for(int i=0;i<20;i++){
    float a=float(i)/20., b=float(i+1)/20.; a*=a; b*=b;
    float st=(b-a)*L; vec3 p=o+d*(a+b)*.5*L; float h=length(p)-RE;
    vec3 k=dens(h)*st; od+=k;
    float e=dot(normalize(p),uSun), sh=smoothstep(-.035,.03,e+sqrt(max(0.,2.*h/RE)));
    float LL=hit(p,uSun,RA)/8.; vec3 ol=vec3(0.);
    for(int j=0;j<8;j++){ float hh=length(p+uSun*(float(j)+.5)*LL)-RE; ol+=dens(max(hh,0.))*LL; }
    vec3 q=od+ol, t=exp(-(BR*q.x+BM*1.1*q.y+BO*q.z))*sh;
    sr+=t*k.x; sm+=t*k.y;
  }
  float mu=dot(d,uSun), g=.78;
  float pr=.0596831*(1.+mu*mu), pm=.1193662*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  vec3 c=22.*(sr*BR*pr+sm*BM*pm);
  // light bounced a second time keeps dusk soft
  c+=22.*sr*BR*.022;
  float mm=max(dot(d,uMoon),0.);
  c+=uNight*(vec3(.010,.017,.040)*(1.4-.7*sy)+vec3(.03,.04,.06)*pow(mm,24.));
  gl_FragColor=vec4(c,1.);
}` });

/* ---------- a 3D Perlin-Worley texture for the clouds ---------- */
function cloudNoise() {
  const N = 64, data = new Uint8Array(N * N * N * 2), R = rng(88);
  const grad = [], per = [];
  for (let i = 0; i < 4096; i++) { const a = R() * 6.283, z = R() * 2 - 1, s = Math.sqrt(1 - z * z); grad.push([Math.cos(a) * s, Math.sin(a) * s, z]); }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const perl = (x, y, z, w, off) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = x - X, fy = y - Y, fz = z - Z;
    const g = (i, j, k) => { const q = grad[(((X + i) % w) + ((Y + j) % w) * w + ((Z + k) % w) * w * w + off) & 4095]; return q[0] * (fx - i) + q[1] * (fy - j) + q[2] * (fz - k); };
    const u = fade(fx), v = fade(fy), s = fade(fz);
    return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), s);
  };
  const cells = {}; for (const w of [4, 8, 16]) { cells[w] = new Float32Array(w * w * w * 3); for (let i = 0; i < cells[w].length; i++) cells[w][i] = R(); }
  const worl = (x, y, z, w) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), c = cells[w]; let m = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const q = 3 * (((X + i + w) % w) + ((Y + j + w) % w) * w + ((Z + k + w) % w) * w * w);
      const dx = X + i + c[q] - x, dy = Y + j + c[q + 1] - y, dz = Z + k + c[q + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d;
    } return 1 - Math.min(1, Math.sqrt(m));
  };
  let p = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, z = k / N;
    const pf = .5 + .62 * perl(x * 4, y * 4, z * 4, 4, 0) + .32 * perl(x * 8, y * 8, z * 8, 8, 900);
    const w1 = worl(x * 4, y * 4, z * 4, 4), w2 = worl(x * 8, y * 8, z * 8, 8), w3 = worl(x * 16, y * 16, z * 16, 16);
    data[p++] = 255 * clamp(pf * .55 + (w1 * .65 + w2 * .35) * .5, 0, 1);
    data[p++] = 255 * clamp(w2 * .6 + w3 * .4, 0, 1);
  }
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

/* ---------- clouds, marched into a sky map a few tiles per frame ---------- */
const cloudU = { uNoise: { value: null }, uCloudT: { value: 0 }, uJit: { value: 0 }, uMix: { value: 1 }, uCover: { value: .5 }, uOff: { value: new THREE.Vector2() }, uAmb: { value: V3(1, 1, 1) } };
const cloudMat = new THREE.ShaderMaterial({
  uniforms: { ...cloudU, uSun: U.uSun, uSunCol: U.uSunCol, uSkyLUT: U.uSkyLUT, uNight: U.uNight, uMoon: U.uMoon },
  vertexShader: FS_VERT, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendSrc: 213, blendDst: 214 /* constant-alpha factors */,
  fragmentShader: `
precision highp sampler3D;
varying vec2 vUv; uniform sampler3D uNoise; uniform vec3 uSun,uSunCol,uMoon; uniform float uCloudT,uJit,uCover,uNight; uniform vec2 uOff;
${G.GLSL_SKY}
const float B=620., H=520.;
float den(vec3 p,bool fine){
  float h=(p.y-B)/H; if(h<0.||h>1.) return 0.;
  vec3 q=p; q.xz+=uOff+vec2(uCloudT*9.,uCloudT*4.);
  float w=texture(uNoise,q*vec3(.00011,.0001,.00011)).r;
  float n=texture(uNoise,q*vec3(.00062,.0007,.00062)).r;
  float shape=smoothstep(0.,.16,h)*(1.-smoothstep(.35+.5*w,1.,h));
  float d=(n*.74+w*.40)*(.55+.45*shape)*step(.001,shape)-(1.-uCover)-(1.-shape)*.12;
  if(d<=0.) return 0.;
  if(fine) d-=(1.-texture(uNoise,q*vec3(.0027)+vec3(0.,-uCloudT*.004,0.)).g)*.13;
  return clamp(d*7.,0.,1.);
}
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){
  vec2 s=vUv*2.-1.; float r2=dot(s,s);
  if(r2>1.02){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
  vec3 d=vec3(2.*s.x,1.-r2,2.*s.y)/(1.+r2);
  float dy=max(d.y,.035), t0=B/dy, t1=(B+H)/dy; t1=min(t1,t0+5200.);
  const int N=44; float st=(t1-t0)/float(N), t=t0+st*fract(ign(gl_FragCoord.xy)+uJit);
  vec3 L=uSun.y>-.06?normalize(vec3(uSun.x,max(uSun.y,.06),uSun.z)):uMoon;
  float mu=dot(d,L), ph=.55*(1.-.49)/pow(1.49-1.4*mu,1.5)+.45*(1.-.04)/pow(1.04+.4*mu,1.5);
  vec3 sunC=uSunCol*1.15, up=skyLUT(vec3(0.,1.,0.)), hz=skyLUT(normalize(vec3(d.x,.12,d.z)));
  vec3 col=vec3(0.); float tr=1.;
  for(int i=0;i<N;i++){
    vec3 p=vec3(d.x,dy,d.z)*t; float a=den(p,true);
    if(a>.002){
      float o=0.; float ls=34.; vec3 lp=p;
      for(int j=0;j<5;j++){ lp+=L*ls; o+=den(lp,j<2)*ls; ls*=1.55; }
      float k=.0095, beer=exp(-o*k)*.8+exp(-o*k*.22)*.25, pow_=1.-.6*exp(-a*7.);
      float hh=(p.y-B)/H;
      vec3 lit=sunC*beer*pow_*ph*.62+mix(hz,up,.45)*(.62+.6*hh)+vec3(.004,.005,.009)*uNight;
      float sa=exp(-a*st*.016);
      col+=tr*(1.-sa)*lit; tr*=sa; if(tr<.012) break;
    }
    t+=st;
  }
  float fade=exp(-t0/7200.)*smoothstep(.0,.07,d.y);
  gl_FragColor=vec4(col*fade,mix(1.,tr,fade));
}` });

/* ---------- the dome ---------- */
const domeMat = new THREE.ShaderMaterial({
  uniforms: U, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; gl_Position.z*=.999999; }`,
  fragmentShader: `
varying vec3 vD; uniform vec3 uSun,uSunCol,uMoon; uniform float uNight,uTime; uniform vec2 uPeak; uniform sampler2D uCloudMap;
${G.GLSL_SKY}
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float rf(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*(1.-abs(2.*vn(p)-1.)); p=p*2.1+7.3; a*=.48; } return s; }
void main(){
  vec3 d=normalize(vD), c=skyLUT(d);
  float mu=dot(d,uSun);
  c+=uSunCol*(smoothstep(.99985,.99994,mu)*26.+pow(max(mu,0.),900.)*.7)*smoothstep(-.03,.0,d.y);
  if(uNight>.01&&d.y>0.){
    vec3 q=d*170.; vec2 g=vec2(atan(d.x,d.z)*110.,d.y*170.); vec2 id=floor(g); float r=h1(id);
    vec2 o=fract(g)-.5-(vec2(h1(id+3.1),h1(id+7.7))-.5)*.6;
    c+=uNight*step(.93,r)*smoothstep(.11,.0,length(o))*(.5+.5*sin(uTime*2.+r*90.))*smoothstep(0.,.25,d.y)*.7;
    float m=dot(d,uMoon); c+=uNight*vec3(1.,.95,.82)*smoothstep(.99962,.99972,m)*1.3*(.75+.25*vn(d.xy*160.));
  }
  if(d.y>0.){ vec4 k=texture2D(uCloudMap,d.xz/(1.+d.y)*.5+.5); c=c*k.a+k.rgb; }
  // the great Himalaya, far beyond anything you can reach
  if(d.y<.19&&d.y>-.05){
  float az=atan(d.x,d.z); vec2 rp=vec2(az*3.,0.);
  float seam=smoothstep(3.14159,2.9,abs(az));
  float top=(.035+.12*pow(rf(vec2(az*2.4+20.,3.7)),2.2))*seam*uPeak.x+.02*uPeak.x;
  if(d.y<top&&d.y>-.05){
    float y=d.y/top; vec2 e=vec2(az*9.,d.y*26.);
    float a=rf(e), b=rf(e+vec2(.12,.05)); float sl=clamp((a-b)*5.+.5,0.,1.);
    float side=clamp(.5+.5*dot(normalize(vec3(cos(az)*(sl-.5)*2.,.55,-sin(az)*(sl-.5)*2.)),uSun),0.,1.);
    vec3 hz=skyLUT(vec3(d.x,.03,d.z));
    float snow=uPeak.y*smoothstep(.12,.42,y+(a-.6)*.7);
    vec3 m=mix(vec3(.13,.16,.24),vec3(1.05,1.06,1.1),snow)*(uSunCol*side*.55+skyLUT(vec3(0.,1.,0.))*.9);
    c=mix(c,mix(hz,m,.55*smoothstep(.0,.6,y)),smoothstep(top,top-.0016,d.y));
  } }
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });

/* sunlight that survives the air, worked out the same way as the shader */
function sunTrans(d) {
  const RE = 6371e3, RA = 6451e3, oy = RE + 200, b = oy * d.y, L = -b + Math.sqrt(b * b - oy * oy + RA * RA); let r = 0, m = 0, o = 0;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) ** 2, e = ((i + 1) / 40) ** 2, s = (a + e) / 2 * L, dl = (e - a) * L;
    const h = Math.max(0, Math.hypot(d.x * s, oy + d.y * s, d.z * s) - RE);
    r += Math.exp(-h / 8000) * dl; m += Math.exp(-h / 1200) * dl; o += Math.max(0, 1 - Math.abs(h - 25e3) / 15e3) * dl;
  }
  return [[5.8e-6, .65e-6], [13.5e-6, 1.88e-6], [33.1e-6, .085e-6]].map(([a, c]) => Math.exp(-(a * r + 6e-6 * m + c * o)));
}

G.Sky = class {
  constructor(R, scene, size = 1024) {
    this.R = R; this.size = size; this.t = .7; this.tile = 0; this.frame = 0; this.jit = 0;
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.lut = new THREE.WebGLRenderTarget(256, 128, { ...o, wrapS: THREE.RepeatWrapping });
    this.map = new THREE.WebGLRenderTarget(size, size, o);
    U.uSkyLUT.value = this.lut.texture; U.uCloudMap.value = this.map.texture; cloudU.uNoise.value = cloudNoise();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lutMat); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), domeMat); this.dome.frustumCulled = false; this.dome.renderOrder = 50; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 10, far: 420 }); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .12;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 1); scene.add(this.sun, this.sun.target, this.hemi);
    this.place(); this.renderLUT(); for (let i = 0; i < 16; i++) this.renderCloud(1);
  }
  place() {
    const a = (this.t - .25) * Math.PI * 2, s = U.uSun.value.set(.42, Math.sin(a) * .8, -Math.cos(a)).normalize();
    U.uMoon.value.set(-.45, clamp(-Math.sin(a), .12, 1) * .7 + .1, .8).normalize();
    this.el = s.y; const night = U.uNight.value = 1 - smooth(-.16, -.02, s.y);
    const T = sunTrans({ x: s.x, y: Math.max(s.y, -.012), z: s.z }), vis = smooth(-.05, .02, s.y);
    U.uSunCol.value.set(T[0], T[1], T[2]).multiplyScalar(vis);
    const day = smooth(-.05, .35, s.y), dusk = smooth(-.16, .02, s.y) * (1 - day);
    if (s.y > -.05) { this.sun.color.setRGB(T[0], T[1], T[2]); this.sun.intensity = 4.6 * vis; this.L = s; }
    else { this.sun.color.setRGB(.55, .68, 1); this.sun.intensity = .55 * smooth(.05, .16, -s.y); this.L = U.uMoon.value; }
    this.hemi.color.setRGB(lerp(.16, .55, day) + dusk * .42, lerp(.21, .72, day) + dusk * .3, lerp(.40, 1, day) + dusk * .28);
    this.hemi.groundColor.setRGB(lerp(.05, .30, day) + dusk * .14, lerp(.07, .30, day) + dusk * .09, lerp(.1, .2, day) + dusk * .08);
    this.hemi.intensity = lerp(.9, 1.5, day) + dusk * .5;
  }
  pass(mat, target) { const R = this.R, ac = R.autoClear; R.autoClear = false; this.quad.material = mat; R.setRenderTarget(target); R.render(this.qs, this.cam); R.setRenderTarget(null); R.autoClear = ac; }
  renderLUT() { this.pass(lutMat, this.lut); }
  renderCloud(mix) {
    const n = 4, s = this.size / n, i = this.tile * 7 % 16, x = i % n, y = i / n | 0;
    cloudMat.blendAlpha = mix;
    this.map.scissorTest = true; this.map.scissor.set(x * s, y * s, s, s);
    this.pass(cloudMat, this.map);
    if (++this.tile === 16) { this.tile = 0; this.jit = (this.jit + .618034) % 1; cloudU.uJit.value = this.jit; }
  }
  update(dt, pos, tiles = 1) {
    const slow = lerp(1, .5, 1 - smooth(.05, .3, Math.abs(this.el))), fast = this.el < -.16 ? 2.6 : 1;
    this.t = (this.t + dt / 840 * slow * fast) % 1; this.place();
    cloudU.uCloudT.value += dt; cloudU.uOff.value.set(pos.x, pos.z); cloudU.uCover.value = G.loc.cover + .05 * perlin(U.uTime.value * .01, 5.5);
    if (this.frame++ % 6 === 0) this.renderLUT();
    for (let i = 0; i < tiles; i++) this.renderCloud(.4);
    const tx = Math.round(pos.x / 4) * 4, ty = Math.round(pos.y / 4) * 4, tz = Math.round(pos.z / 4) * 4, L = this.L;
    this.sun.target.position.set(tx, ty, tz); this.sun.position.set(tx + L.x * 200, ty + Math.max(L.y, .09) * 200, tz + L.z * 200);
  }
  jump(t) { this.t = t; this.place(); this.renderLUT(); for (let i = 0; i < 16; i++) this.renderCloud(1); }
};
})();
