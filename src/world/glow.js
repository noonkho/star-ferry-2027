import * as THREE from 'three';

// Soft light dots. One draw call for each group of lights.
export function glowMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uScale: uniforms.uScale, uBoost: { value: 1 } },
    vertexShader: `
      attribute vec3 color; attribute float size; attribute float phase; attribute float mode;
      uniform float uTime, uScale; varying vec3 vC;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mv;
        float tw = 1.;
        if(mode>.5 && mode<1.5) tw = .65+.35*sin(uTime*2.4+phase*6.28);       // twinkle
        else if(mode>1.5 && mode<2.5) tw = smoothstep(.3,1.,sin(uTime*2.1+phase*6.28)); // slow warning light
        else if(mode>2.5) tw = .35+.65*step(.5,fract(uTime*.7+phase));         // chase
        vC = color*tw;
        gl_PointSize = clamp(size*uScale/max(-mv.z,.1), 1.5, 160.);
      }`,
    fragmentShader: `
      uniform float uBoost; varying vec3 vC;
      void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
        float a=pow(1.-d,2.2)+.9*smoothstep(.36,.2,d); gl_FragColor=vec4(vC*a*uBoost,1.); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export class GlowSet {
  constructor() { this.p = []; this.c = []; this.s = []; this.f = []; this.m = []; this.col = new THREE.Color(); }
  add(x, y, z, hex, size = 1, mode = 0, phase = Math.abs(Math.sin(x * 7.1 + y * 3.3 + z * 5.7))) {
    this.col.setHex(hex); this.p.push(x, y, z); this.c.push(this.col.r, this.col.g, this.col.b); this.s.push(size); this.f.push(phase); this.m.push(mode); return this;
  }
  // A string of lamps that hangs between two points.
  string(a, b, sag, n, colors, size, mode = 1) {
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      this.add(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k, colors[i % colors.length], size, mode, i / 5);
    }
    return this;
  }
  build(material) {
    const g = new THREE.BufferGeometry(); const f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('size', f(this.s, 1));
    g.setAttribute('phase', f(this.f, 1)); g.setAttribute('mode', f(this.m, 1));
    const o = new THREE.Points(g, material); o.frustumCulled = false; o.renderOrder = 5; return o;
  }
}
