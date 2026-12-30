import * as THREE from 'three';

const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });

// Glow, soft toy-camera blur, colour. Built for phones: all blur is done on small pictures.
export class Post {
  constructor(renderer) {
    this.r = renderer; const o = { type: THREE.HalfFloatType, generateMipmaps: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: 0 });
    this.a = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, o)); this.b = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, o)); this.s = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, o));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.down = pass(`uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 v; void main(){ vec3 c=vec3(0.);
      for(int i=0;i<4;i++){ vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); c+=min(texture2D(t,v+o*px).rgb,vec3(9.)); } c*=.25;
      float l=max(max(c.r,c.g),c.b); gl_FragColor=vec4(c*(thr>0.?smoothstep(thr,thr+.7,l):1.),1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } });
    this.blur = pass(`uniform sampler2D t; uniform vec2 px; varying vec2 v; void main(){ vec3 c=texture2D(t,v).rgb*.227; 
      c+=(texture2D(t,v+px*1.385).rgb+texture2D(t,v-px*1.385).rgb)*.316; c+=(texture2D(t,v+px*3.231).rgb+texture2D(t,v-px*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.u = { t: { value: this.main.texture }, a: { value: this.a[0].texture }, b: { value: this.b[0].texture }, s: { value: this.s[0].texture }, uTilt: { value: 1 }, uFade: { value: 1 }, uAsp: { value: 1 } };
    this.final = pass(`uniform sampler2D t,a,b,s; uniform float uTilt,uFade,uAsp; varying vec2 v;
      vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec3 c=texture2D(t,v).rgb; float k=(smoothstep(.17,.0,v.y)+smoothstep(.86,1.,v.y)*.8)*uTilt; c=mix(c,texture2D(s,v).rgb,clamp(k,0.,1.));
        c+=texture2D(a,v).rgb*.55+texture2D(b,v).rgb*.60; vec2 q=(v-.5)*vec2(min(uAsp,1.4),1.); c*=1.-.42*smoothstep(.28,.85,length(q));
        c=film(c*1.08); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.14); c=mix(c,c*vec3(1.04,1.,.96)+vec3(.006,.004,.016),.8);
        c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c*uFade,1.); }`, this.u);
  }
  setSize(w, h) {
    this.main.setSize(w, h); const f = (l, k) => l.forEach((x) => x.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))));
    f(this.a, 3); f(this.b, 9); f(this.s, 2); this.u.uAsp.value = w / h; this.w = w; this.h = h;
  }
  draw(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  chain(src, sw, sh, pair, thr) {
    this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(0.7 / sw, 0.7 / sh); this.down.uniforms.thr.value = thr; this.draw(this.down, pair[0]);
    for (const [i, x, y] of [[0, 1, 0], [1, 0, 1]]) { this.blur.uniforms.t.value = pair[i].texture; this.blur.uniforms.px.value.set(x / pair[0].width, y / pair[0].height); this.draw(this.blur, pair[1 - i]); }
  }
  render(scene, camera) {
    const r = this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    this.chain(this.main, this.w, this.h, this.a, 0.75); this.chain(this.a[0], this.a[0].width, this.a[0].height, this.b, 0);
    if (this.u.uTilt.value > 0.01) this.chain(this.main, this.w, this.h, this.s, 0);
    this.draw(this.final, null);
  }
}
