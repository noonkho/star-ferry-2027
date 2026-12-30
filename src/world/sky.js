import * as THREE from 'three';
import { rng } from '../util.js';

const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

export function buildSky(uniforms) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(5200, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTime: uniforms.uTime, uFlash: uniforms.uFlash },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }',
    fragmentShader: `varying vec3 d; uniform float uTime; uniform vec3 uFlash; ${NOISE}
      void main(){ vec3 n=normalize(d); float e=max(n.y,0.);
        vec3 c=mix(vec3(.060,.042,.105),vec3(.016,.024,.075),smoothstep(0.,.32,e)); c=mix(c,vec3(.004,.008,.030),smoothstep(.25,.9,e));
        float isl=smoothstep(-.35,.8,dot(normalize(n.xz),normalize(vec2(-.15,1.))));
        c+=vec3(.20,.085,.085)*exp(-e*7.5)*(.35+.65*isl)+vec3(.02,.05,.10)*exp(-e*4.)*(1.-isl);
        vec2 q=n.xz/(n.y+.22); float cl=vn(q*2.2+uTime*.006)*.6+vn(q*5.1-uTime*.009)*.3; cl=smoothstep(.42,.85,cl)*smoothstep(.03,.2,n.y);
        c=mix(c,c*1.15+vec3(.042,.028,.050)*(1.-e),cl*.8);
        vec2 g=vec2(atan(n.z,n.x)*70.,asin(n.y)*70.), id=floor(g); float s=h21(id);
        vec2 f=abs(fract(g)-.5); float st=step(.985,s)*step(max(f.x,f.y),.10+.10*fract(s*77.));
        c+=vec3(.75,.85,1.)*st*(1.-cl)*smoothstep(.08,.35,n.y)*(.35+.35*sin(uTime*1.5+s*600.));
        c+=uFlash*(.10*exp(-e*2.)+.05*cl); gl_FragColor=vec4(c,1.); }`,
  }));
  m.renderOrder = -1; m.frustumCulled = false; return m;
}

// Square snow flakes in a box that follows the camera.
export function buildSnow(uniforms, count, box, size, speed, seed) {
  const r = rng(seed), p = new Float32Array(count * 3), s = new Float32Array(count);
  for (let i = 0; i < count; i++) { p.set([r() * box, r() * box, r() * box], i * 3); s[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: uniforms.uTime, uScale: uniforms.uScale, uGold: uniforms.uGold, uLight: uniforms.uFlash, uCam: { value: new THREE.Vector3() }, uBox: { value: box }, uSize: { value: size }, uSpeed: { value: speed } },
    vertexShader: `attribute float seed; uniform float uTime,uScale,uBox,uSize,uSpeed,uGold; uniform vec3 uCam; varying vec4 vC; varying float vS;
      void main(){ float t=uTime*uSpeed; vec3 p=position; float w=seed*6.28;
        p+=vec3(-.55*t+sin(uTime*.7+w)*.6,-(.8+.5*seed)*t,.22*t+cos(uTime*.6+w*2.)*.6);
        p=mod(p-uCam,uBox)-uBox*.5; float d=length(p);
        vec4 v=viewMatrix*vec4(p+uCam,1.); gl_Position=projectionMatrix*v;
        float a=smoothstep(uBox*.5,uBox*.32,d)*smoothstep(1.,3.2,-v.z);
        vec3 col=mix(vec3(.62,.70,.86),fract(seed*7.)<.5?vec3(1.6,1.05,.35):vec3(1.5,.45,.75),uGold*step(.35,fract(seed*13.)));
        vC=vec4(col,a*.85); vS=seed; gl_PointSize=clamp(uSize*(.6+.8*seed)*(1.+uGold*.7)*uScale/max(-v.z,.1),1.,16.); }`,
    fragmentShader: 'varying vec4 vC; uniform vec3 uLight; void main(){ gl_FragColor=vec4(vC.rgb+uLight*.6,vC.a); }',
  }));
  m.frustumCulled = false; m.renderOrder = 8; m.onBeforeRender = (_, __, cam) => m.material.uniforms.uCam.value.copy(cam.position);
  return m;
}

// Harbour water. It bends a real mirror picture of the city into long broken light lines.
export class Water {
  constructor(uniforms) {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.cam = new THREE.PerspectiveCamera(); this.m = new THREE.Matrix4();
    this.u = { uTime: uniforms.uTime, uFlash: uniforms.uFlash, uTex: { value: this.rt.texture }, uM: { value: this.m }, uShip: { value: new THREE.Vector4() }, uWake: { value: 0 } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'uniform mat4 uM; varying vec4 vP; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vP=uM*w; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform sampler2D uTex; uniform float uTime,uWake; uniform vec3 uFlash; uniform vec4 uShip; varying vec4 vP; varying vec3 vW; ${NOISE}
        void main(){ vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
          float cell=dist<70.?.5:dist<220.?1.5:4.; vec2 g=floor(vW.xz/cell)*cell;
          float n1=vn(g*.22+vec2(uTime*.35,uTime*.2)), n2=vn(g*.75-vec2(uTime*.5,-uTime*.42)), n3=vn(g*vec2(.05,.045)+uTime*.05);
          float w=(n1*.55+n2*.45)-.5; vec2 uv=vP.xy/vP.w; float far=clamp(60./dist,.05,1.);
          vec2 o=vec2((n2-.5)*.022,(w*.11)*(.35+far)); vec3 r=vec3(0.);
          for(int i=0;i<5;i++){ float k=float(i)-1.6; r+=texture2D(uTex,clamp(uv+o+vec2(0.,k*.021*(.5+far)),.002,.998)).rgb*(i==1||i==2?.27:.153); }
          float fr=.16+.84*pow(1.-max(V.y,0.),4.);
          vec3 c=vec3(.006,.020,.042)+vec3(.010,.028,.045)*n1+r*fr*(.72+.7*w)*vec3(.92,1.,1.08);
          c+=smoothstep(.72,.95,n1*n2+n3*.35)*vec3(.05,.08,.11)*far;
          vec2 q=vW.xz-uShip.xy; float along=dot(q,uShip.zw), side=dot(q,vec2(-uShip.w,uShip.z)); // wake
          float back=-along+12.; float wid=4.5+max(back,0.)*.16; float foam=0.;
          if(back>-6.&&back<150.){ float edge=1.-smoothstep(0.,1.6+back*.018,abs(abs(side)-wid)); float mid=(1.-smoothstep(1.,5.,abs(side)))*smoothstep(26.,32.,back)*.8;
            foam=(edge*.8+mid)*step(.42,n2*.6+n1*.4)*(1.-back/150.)*uWake; }
          c+=foam*vec3(.34,.42,.50)*(.7+.6*h21(g)); 
          c+=vec3(.34,.19,.07)*exp(-pow(abs(side)/9.,2.))*exp(-pow(abs(along)/19.,4.))*(.35+.9*n2)*.8;
          c+=uFlash*.10*(.4+n1*n2*2.)*fr; c=mix(c,vec3(.030,.030,.062),smoothstep(900.,3600.,dist)*.85); gl_FragColor=vec4(c,1.); }`,
    }));
    this.mesh.frustumCulled = false;
  }
  setSize(w, h) { this.rt.setSize(Math.max(64, Math.round(w)), Math.max(64, Math.round(h))); }
  render(renderer, scene, camera) {
    const c = this.cam, p = camera.position, d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    camera.getWorldDirection(d); c.position.set(p.x, -p.y, p.z); c.up.set(-up.x, up.y, -up.z);
    c.up.set(up.x, -up.y, up.z).negate(); c.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z);
    c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrixInverse.copy(camera.projectionMatrixInverse); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    this.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    c.layers.set(1); renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null);
  }
}
