import * as T from 'three';
import { common, util } from './materials.js';
const math = `
uniform float ellipse, heightRing, thickness, bend, spread, glow, opacity, life, spin;
uniform float speed, dist, phi, screenScale, swing;
uniform vec2 drift;
uniform vec4 pull;
vec3 orbitPath(float t,float f,float w,float layer) {
  float c=cos(t),s=sin(t);
  float wave=sin(t*2.+.55+.165*life-.19*phi);
  float curl=sin(2.*t-.6-.21*life+.24*phi);
  float radius=ellipse + 1.2*wave*bend;
  float h=heightRing+1.4*curl*bend;
  float tw=t*2.-.18+.25*life+.53*phi+.33*layer;
  float splay=.97+.15*sin(t*3.-life*.17)+.08*cos(t*2.+life*.17);
  float size=thickness*splay;
  float mixF=sin(tw)*.57+.43*cos(t+.14*phi-.12*life);
  float ribbon=f*cos(tw)+w*(.61+.26*mixF)*sin(tw);
  float x=size*(.72*ribbon+.37*f+.11*w);
  float y=size*(f*sin(tw)+w*cos(tw));
  float d=f*size*spread;
  float u=c*(radius+1.08*x+d*2.2);
  float v=s*(h+.73*x+d)+.115*y+.72*w*cos(t*2.-.28*life);
  v+=cos(3.*t+life*.29+phi*.15)*1.03*bend;
  v+=sin(2.*t+.3-life*.26+phi*.84)*swing+cos(3.*t-.7+phi*.76)*swing*.4;
  u+=(swing*.33+spread*6.)*sin(3.*t+phi*.24);
  float z=-s*(78.+y+w*5.)+c*6.;
  vec2 xy=rotate(-spin)*vec2(u,v);
  xy+=drift;
  float along=1.-cos(t-pull.z);
  float waveDelay=pull.w-1.08*along-.082*f-.12*w;
  float impact=cos(1.05*waveDelay)*exp(-.265*pull.w*pull.w);
  float grip=exp(-along*3.7);
  float shoulder=exp(-sq((along-pull.w*.22)/.31))*.41*min(1.,pull.w)*exp(-.2*pull.w);
  xy+=pull.xy*(grip*impact-shoulder*.95)*(1.-.05*w+.09*f);
  return vec3(xy*(dist-z)/dist,z);
}
`;
const vs =
  util +
  math +
  `
attribute vec3 inFlow;
varying vec3 param;
void main(){
  param=inFlow;
  float t=inFlow.x;
  float f=inFlow.y;
  float layer=inFlow.z;
  vec3 p=orbitPath(t,f,layer,layer);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const fs =
  util +
  math +
  `
varying vec3 param;
void main(){
  float t=param.x;
  float x=param.y;
  float z=param.z;
  float k=t-.43*life-phi*.69+.58*z;
  float s=sin(k*3.+.76*life);
  float phase=x+.041*sin(t*2.+.43*life+3.6*x+2.2*z);
  float comb=.5+.5*cos(phase*116.+6.8*sin(phase*6.21+life*.22+t*2.)+3.7*s);
  float midcomb=.5+.5*cos(phase*47.+1.49*sin(t+x*5.+.26*life)+3.71*z);
  float lines=pow(comb,4.)*.53+pow(midcomb,3.)*.43;
  float depth=.92+.24*cos(t*2.+.45*life+z)+.16*sin(t*3.-.35*life+2.84*z);
  float shine=bell(sin(k+z*.39+.3),.38);
  float fire=bell(phase-.12,.17)+bell(phase+.52,.13)*.58;
  vec3 scarlet=max(hue*vec3(1.,.17,.10),vec3(.88,.034,.002));
  scarlet=mix(scarlet,hue*vec3(.17,.48,.84),smoothstep(.65,1.,hue.b));
  vec3 tangerine=mix(hue,rim,.29);
  float slim=bell(phase+.27,.11)*(.55+.45*sin(t*3.+life*.21));
  float f=.21+.35*x+.48*s;
  vec3 col=mix(scarlet,hue,sat(f)+.15);
  col=mix(col,tangerine,.24*fire+.11*midcomb+.022);
  col=mix(col,rim,sat(.096*shine+.17*lines+.80*fire*shine+.95*slim));
  float edge=bell(abs(phase)-.86,.09);
  col=mix(col,white,.37*edge);
  float alpha=(.89*bell(phase,1.01)+.34*edge+.31*lines+.25*fire)*depth;
  alpha*=1.-smoothstep(.67,1.,abs(x));
  alpha*=1.-.37*abs(z);
  float noise=hash(gl_FragCoord.xy)-.5;
  float feel=sat(length(pull.xy)*.023);
  col=mix(col,white,.54*feel*bell(1.-cos(t-pull.z),.17)*(.51+.49*lines));
  col+=.038*noise;
  gl_FragColor=vec4(col,clamp(alpha*opacity,0.,1.));
}`;
const lineVS =
  util +
  math +
  `
attribute vec3 inFlow;
attribute vec4 pro;
varying vec4 style;
varying float th;
void main(){
  float t=inFlow.x;
  float f=inFlow.y;
  float w=inFlow.z;
  float z=pro.z;
  th=t;
  f+=.026*sin(4.*t+6.28*z+.36*life);
  vec3 a=orbitPath(t,f,w,z);
  vec3 b=orbitPath(t+.003,f,w,z);
  vec2 dir=normalize(b.xy-a.xy);
  float scale=mix(.62,1.,.5+.5*sin(3.*t+4.*w));
  float breadth=pro.x*max(pro.y*scale,.49/screenScale);
  a.xy+=vec2(-dir.y,dir.x)*breadth*(dist-a.z)/dist;
  style=vec4(pro.w,pro.x,z,f);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
}`;
const lineFS =
  util +
  math +
  `
varying vec4 style;
varying float th;
void main(){
  float s=style.z;
  float f=style.w;
  float m=th+.75*s-.42*life-.62*phi;
  float bright=pow(.5+.5*cos(m*3.+.32*life),4.);
  float strength=.68+.28*sin(3.*th+s*5.-.67*life);
  float opacityLine=style.x*(.22+.78*strength+.47*bright);
  float distance=abs(style.y);
  float feather=1.-smoothstep(.34,1.,distance);
  vec3 col=mix(hue,rim,sat(.17+.18*cos(s*82.)+.34*bright+step(.23,s)*.43));
  if(s<-.33)col=mix(hue,hue*vec3(1.,.32,.23),.76);
  if(s>.69 && abs(f)<1.35)col=mix(col,white,.69);
  gl_FragColor=vec4(col,opacityLine*feather*opacity);
}`;
const dustVS =
  util +
  math +
  `
attribute vec4 fly;
varying vec3 speck;
void main(){
  float t=fly.x+life*fly.w*.19+phi*.61;
  float f=fly.y;
  float w=fly.z;
  vec3 a=orbitPath(t,f,w,sin(w*5.));
  float d=fly.w;
  float scale=pow(d,5.);
  float fl=.25+.5*(.5+.5*sin(4.*t+life*d*1.81+14.*w));
  float radius=1.2*scale+.25;
  speck=vec3(fl,sin(w*24.),scale);
  gl_PointSize=max(1.,radius*screenScale);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
}`;
const dustFS =
  util +
  math +
  `
varying vec3 speck;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  vec3 col=mix(hue,rim,sat(speck.y));
  float alpha=opacity*(1.-smoothstep(.22,.96,d))*speck.x;
  gl_FragColor=vec4(col,alpha*.74);
}`;

function arc(count, start, end, steps, params) {
  const coords = [],
    pr = [],
    indices = [];
  for (let j = 0; j < count; j++) {
    const attrs = params(j);
    for (let i = 0; i <= steps; i++) {
      const a = start + (end - start) * (i / steps),
        k = coords.length / 3;
      coords.push(a, ...attrs[0], a, ...attrs[1]);
      if (attrs[2]) {
        pr.push(-1, ...attrs[2], 1, ...attrs[2]);
      }
      if (i < steps) indices.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(coords.length), 3));
  g.setAttribute('inFlow', new T.Float32BufferAttribute(coords, 3));
  if (pr.length) g.setAttribute('pro', new T.Float32BufferAttribute(pr, 4));
  g.setIndex(indices);
  return g;
}
export function lightOrbit() {
  const root = new T.Group();
  const uniforms = { ...common };
  for (const [key, value] of Object.entries({
    ellipse: 101,
    heightRing: 32,
    spin: 0.315,
    bend: 0.93,
    thickness: 11,
    spread: 0.024,
    swing: 0,
    life: 0,
    phi: 0,
    speed: 0,
    glow: 1,
    opacity: 1,
    pull: new T.Vector4(0, 0, 0, 0),
    screenScale: 4.5,
    dist: 485,
    drift: new T.Vector2(),
  }))
    uniforms[key] = { value };
  function material(v, f) {
    return new T.ShaderMaterial({
      vertexShader: v,
      fragmentShader: f,
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
      depthTest: true,
      blending: T.NormalBlending,
    });
  }
  const silk = material(vs, fs),
    wires = material(lineVS, lineFS);
  let x = 3781;
  function rnd() {
    x = (x * 16807) % 2147483647;
    return x / 2147483647;
  }
  function add(g, m, order, isPoints = false) {
    const obj = isPoints ? new T.Points(g, m) : new T.Mesh(g, m);
    obj.frustumCulled = false;
    obj.renderOrder = order;
    root.add(obj);
    return obj;
  }
  const strands = [];
  for (let j = 0; j < 165; j++) {
    const out = j > 132;
    const u = rnd() * 2 - 1,
      v = rnd() * 2 - 1;
    const t = out ? Math.sign(u) * (1.04 + 0.31 * Math.abs(u)) : u;
    const b = (out ? 1.15 : 0.9) * v;
    const a = (out ? 0.48 : 0.46) * (0.31 + 0.69 * rnd());
    const width = 0.067 + 0.105 * rnd() ** 3;
    strands.push([
      [t, b],
      [t, b],
      [width, 2 * rnd() - 1, a],
    ]);
  }
  for (let j = 0; j < 1; j++) {
    const a = Math.PI * 0.5,
      b = Math.PI * 2.5;
    const order = j * 8 + 1;
    for (const [idx, z] of [-0.73, -0.38, 0.65, 0.04].entries()) {
      const n = 10;
      const sheet = arc(n, a, b, 336, (k) => [
        [(k * 2) / n - 1, z],
        [((k + 1) * 2) / n - 1, z],
      ]);
      add(sheet, silk, order + idx);
    }
    add(
      arc(strands.length, a, b, 260, (k) => strands[k]),
      wires,
      order + 4,
    );
  }
  const dots = new T.BufferGeometry(),
    flies = [];
  for (let i = 0; i < 950; i++) {
    flies.push(6.2831853 * rnd(), (rnd() - 0.5) * 4.37, (rnd() - 0.5) * 4.96, 0.09 + rnd() * 0.814);
  }
  dots.setAttribute(
    'position',
    new T.Float32BufferAttribute(new Float32Array((flies.length / 4) * 3), 3),
  );
  dots.setAttribute('fly', new T.Float32BufferAttribute(flies, 4));
  add(dots, material(dustVS, dustFS), 15, true);
  return { root, uniforms };
}
