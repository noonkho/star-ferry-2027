import * as THREE from 'three';
import { rng } from '../util.js';

// Wall looks. The number goes to the shader.
export const ST = { solid: 0, windows: 1, bands: 2, glow: 3, rainbow: 4, chase: 5, party: 6, dots: 7, round: 8, homes: 9 };

// All buildings go into one mesh, so the phone draws the full city in one step.
export class City {
  constructor() { this.d = { position: [], normal: [], auv: [], col: [], lit: [], par: [] }; this.idx = []; this.n = 0; this.c = new THREE.Color(); this.r = rng(852); this.at(0, 0, 0); }
  at(x, z, deg = 0, y = 0) { const a = (deg * Math.PI) / 180; this.o = { x, z, y, c: Math.cos(a), s: Math.sin(a) }; this.seed = this.r() * 90 + 1; return this; }
  p(x, y, z) { const o = this.o; return [o.x + x * o.c - z * o.s, o.y + y, o.z + x * o.s + z * o.c]; }
  quad(pts, uv, o) { // pts: 4 world points, counter-clockwise from outside
    const [a, b, , d] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    if (o.ref) { const m = pts.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4, s[2] + p[2] / 4], [0, 0, 0]); if (n[0] * (m[0] - o.ref[0]) + n[1] * (m[1] - o.ref[1]) * (o.flat ? 1 : 0) + n[2] * (m[2] - o.ref[2]) < 0) n = n.map((q) => -q); }
    if (o.up && n[1] < 0) n = n.map((q) => -q);
    const D = this.d; this.c.setHex(o.col ?? 0x30343f); const c = [this.c.r, this.c.g, this.c.b]; this.c.setHex(o.lit ?? 0xffd9a0); const g = this.c, k = o.power ?? 1;
    pts.forEach((p, i) => { D.position.push(...p); D.normal.push(...n); D.auv.push(uv[i][0], uv[i][1]); D.col.push(...c); D.lit.push(g.r * k, g.g * k, g.b * k); D.par.push(o.st ?? ST.solid, o.cell ?? 4, o.on ?? 0.55, o.seed ?? this.seed); });
    this.idx.push(this.n, this.n + 1, this.n + 2, this.n, this.n + 2, this.n + 3); this.n += 4;
  }
  // A block with any floor shape. poly: [x,z] points, clockwise from above. top: one height, or one for each point.
  prism(poly, y0, top, o = {}) {
    const H = (i) => (Array.isArray(top) ? top[i % poly.length] : top); let run = 0; const n = poly.length;
    const mid = poly.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]); o = { ...o, ref: this.p(mid[0], y0, mid[1]) };
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], w = Math.hypot(b[0] - a[0], b[1] - a[1]), t = o.taper ?? 1;
      this.quad([this.p(b[0], y0, b[1]), this.p(a[0], y0, a[1]), this.p(a[0] * t, H(i), a[1] * t), this.p(b[0] * t, H(i + 1), b[1] * t)], [[run + w, y0], [run, y0], [run, H(i)], [run + w, H(i + 1)]], o); run += w;
    }
    const t = o.taper ?? 1, roof = { col: o.roof ?? 0x8f9bb8, st: o.roofSt ?? ST.solid, lit: o.roofLit ?? o.lit, power: o.roofPower ?? 0, up: true };
    for (let i = 1; i < n - 1; i += 2) { const q = [0, i, i + 1, Math.min(i + 2, n - 1)].map((k) => this.p(poly[k][0] * t, H(k), poly[k][1] * t)); this.quad([q[3], q[2], q[1], q[0]].reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], roof); }
  }
  box(x, z, w, d, y0, y1, o) { const a = w / 2, b = d / 2; this.prism([[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]].reverse(), y0, y1, o); return this; }
  round(x, z, rx, rz, n, y0, y1, o, a0 = 0) { const p = []; for (let i = 0; i < n; i++) { const a = a0 - (i / n) * Math.PI * 2; p.push([x + Math.cos(a) * rx, z + Math.sin(a) * rz]); } this.prism(p.reverse().reverse(), y0, y1, o); return this; }
  // A thin light bar between two points.
  bar(a, b, r, lit, o = {}) {
    const A = new THREE.Vector3(...this.p(...a)), B = new THREE.Vector3(...this.p(...b)), d = B.clone().sub(A), len = d.length(); d.normalize();
    const s = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(r), u = new THREE.Vector3().crossVectors(s, d).normalize().multiplyScalar(r);
    const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => s.clone().multiplyScalar(i).addScaledVector(u, j));
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; this.quad([A.clone().add(q), A.clone().add(p), B.clone().add(p), B.clone().add(q)].map((v) => v.toArray()).reverse(), [[0, a[1]], [0, a[1]], [len, b[1]], [len, b[1]]], { col: 0x222222, lit, st: ST.glow, power: 1.4, ...o }); }
    return this;
  }
  build(uniforms) {
    const g = new THREE.BufferGeometry(); const f = (n, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(this.d[n], s));
    f('position', 3); f('normal', 3); f('auv', 2); f('col', 3); f('lit', 3); f('par', 4); g.setIndex(this.idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { uTime: uniforms.uTime, uFlash: uniforms.uFlash, uParty: uniforms.uParty, uDim: uniforms.uDim, uWords: uniforms.uWords },
      vertexShader: `attribute vec2 auv; attribute vec3 col, lit; attribute vec4 par; varying vec2 vU; varying vec3 vC,vL,vN,vW; varying vec4 vP;
        void main(){ vU=auv; vC=col; vL=lit; vP=par; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uTime,uParty,uDim,uWords; uniform vec3 uFlash; varying vec2 vU; varying vec3 vC,vL,vN,vW; varying vec4 vP;
        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        vec3 hue(float x){ return clamp(abs(fract(x+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
        void main(){ float st=floor(vP.x+.5), cs=vP.y, on=vP.z, sd=vP.w; vec3 n=normalize(vN); float dist=distance(cameraPosition,vW);
          float moon=.5+.5*dot(n,normalize(vec3(.35,.75,-.55)));
          vec3 amb=vec3(.085,.105,.185)*moon*1.25+vec3(.16,.085,.045)*exp(-max(vW.y,0.)/38.)*(1.-abs(n.y));
          vec3 c=vC*(amb+uFlash*(.25+.5*max(0.,-n.z+n.y*.5)))*1.7; vec3 e=vec3(0.);
          vec2 uv=vU/vec2(cs,4.); vec2 id=floor(uv), f=fract(uv); vec2 fw=fwidth(uv); float blur=clamp(max(fw.x,fw.y)*1.4-.35,0.,1.);
          float r=h(id+sd), r2=h(id.yx+sd*1.7), slow=step(.985,h(id+floor(uTime*.12+r*9.)));
          if(st==1.||st==9.){ float lo=st==9.?.22:.12; float w=step(lo,f.x)*step(f.x,1.-lo)*step(.26,f.y)*step(f.y,.84); float lamp=step(1.-on,abs(r-slow));
            float fl=.72+.28*step(.3,h(vec2(id.y,sd))); vec3 tint=st==9.?mix(vec3(1.,.72,.42),r2<.22?vec3(.72,.88,1.):vec3(1.,.90,.70),r2):vec3(1.);
            e=vL*tint*mix(w*lamp*(.45+.75*r2)*fl,on*.42,blur); c*=mix(1.-.45*w,.85,blur); }
          else if(st==2.){ float w=step(.30,f.y)*step(f.y,.80); float lamp=step(1.-on,h(vec2(floor(id.x/5.),id.y)+sd)); e=vL*mix(w*lamp*(.5+.5*r2),on*.40,blur); c*=.9; }
          else if(st==3.) e=vL;
          else if(st==4.){ float k=vU.y/230.; vec3 q=hue(k-uTime*.05+sd); e=mix(q,vec3(1.),.12)*vL*(.6+.4*sin(uTime*.8+vU.y*.045)); }
          else if(st==5.){ e=vL*(.35+1.1*pow(.5+.5*sin(vU.y*.06-uTime*2.2+sd),3.)); }
          else if(st==6.){ float k=floor(uTime*mix(.25,1.,uParty)+sd); vec3 q=hue(h(vec2(k,sd))); e=mix(vL,q*1.2,.25+.65*uParty)*(.65+.35*sin(uTime*1.7+sd)); }
          else if(st==7.){ vec2 q=abs(f-.5); float w=step(max(q.x,q.y),.17); float wave=.55+.45*sin(id.y*.35-uTime*1.3+sin(id.x*.7+uTime*.4)); e=vL*mix(w*wave*1.9,.20*wave,blur); }
          else if(st==8.){ float q=length((f-.5)*vec2(1.,1.)); float w=step(q,.36); float lamp=step(1.-on,r); e=vL*mix(w*lamp*(.5+.6*r2),on*.32,blur); c*=mix(1.-.5*w,.85,blur); }
          c+=e*uDim*1.15; c*=1.-uWords*(.80*smoothstep(150.,290.,vW.y)+.16*smoothstep(330.,385.,vW.y));
          c=mix(c,vec3(.055,.045,.090),1.-exp(-pow(dist/3300.,1.5))); gl_FragColor=vec4(c,1.); }`,
    }));
    m.frustumCulled = false; m.layers.enable(1); return m;
  }
}
