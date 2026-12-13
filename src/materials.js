import * as T from 'three';

export const finishes = [
  {
    name: '月白银',
    body: [0.861, 0.86, 0.852],
    shade: [0.511, 0.5, 0.489],
    spark: [1, 0.287, 0.052],
    rim: [1, 0.815, 0.593],
  },
  {
    name: '日冕橙',
    body: [1, 0.533, 0.244],
    shade: [0.64, 0.187, 0.051],
    spark: [1, 0.241, 0.032],
    rim: [1, 0.759, 0.47],
  },
  {
    name: '雾凇蓝',
    body: [0.739, 0.827, 0.904],
    shade: [0.317, 0.443, 0.576],
    spark: [0.126, 0.52, 1],
    rim: [0.73, 0.914, 1],
  },
  {
    name: '蚀影黑',
    body: [0.281, 0.285, 0.29],
    shade: [0.076, 0.077, 0.081],
    spark: [0.935, 0.39, 0.102],
    rim: [1, 0.831, 0.674],
  },
];
export const common = {
  time: { value: 0 },
  base: { value: new T.Vector3(...finishes[0].body) },
  lows: { value: new T.Vector3(...finishes[0].shade) },
  hue: { value: new T.Vector3(...finishes[0].spark) },
  rim: { value: new T.Vector3(...finishes[0].rim) },
  orbit: { value: 0 },
  energy: { value: 0 },
  burst: { value: 0 },
  scan: { value: 0.15 },
  pointer: { value: new T.Vector2(0.5, 0.5) },
  optical: { value: 0 },
  frontLight: { value: 0 },
  haloOn: { value: 1 },
  seed: { value: 0 },
};
export const vertex = `
varying vec3 pos;
varying vec3 N;
varying vec3 eye;
varying vec2 st;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  eye=-p.xyz;
  pos=position;
  N=normalMatrix*normal;
  st=uv;
  gl_Position=projectionMatrix*p;
}
`;
export const util = `
uniform vec3 base,lows,hue,rim;
uniform float time,orbit,energy,burst,scan,optical,frontLight,haloOn,seed;
uniform vec2 pointer;
const float PI=3.14159265359;
const vec3 ice=vec3(.916,.96,1.);
const vec3 sun=vec3(1.,.967,.91);
const vec3 white=vec3(1.);
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float bell(float x,float w){return exp(-sq(x/w));}
float hash(vec2 a){ vec3 p=fract(vec3(a.xyx)*vec3(.1031,.103,.0973)); p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z); }
float windowed(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
mat2 rotate(float a){float x=cos(a),y=sin(a);return mat2(x,-y,y,x);}
float roundBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
vec3 studio(vec3 r,float rough){
  float h=r.y+r.x*.27;
  float u=r.x*.74+r.z*.59+r.y*.20;
  float v=r.z*.81-r.x*.58;
  vec3 c=mix(vec3(.104,.105,.109),vec3(.644,.654,.666),smoothstep(-.55,.6,h));
  c*=1.-.86*windowed(u,-.1,.36,.045+rough);
  c+=sun*(1.1*windowed(h,.62,.93,.08+rough)+.47*smoothstep(.7,1.,h));
  c+=ice*(1.32*windowed(u,-.84,-.51,.015+rough));
  c+=white*.84*windowed(v,-.84,-.68,.02+rough);
  c+=sun*1.37*windowed(u,.69,.98,.016+rough)*windowed(h,-.42,.63,.09+rough);
  c+=sun*.85*windowed(h,-.95,-.63,.034+rough);
  c+=ice*1.33*bell(u-.454,.042+rough)*smoothstep(-.8,.35,v);
  c+=white*1.85*bell(v+.214,.025+rough);
  return c;
}
`;
export const head =
  util +
  `
varying vec3 pos,N,eye;
varying vec2 st;
uniform float mode;
uniform float variant;
uniform sampler2D decal;
void main(){
  vec3 n=normalize(N);
  vec3 V=normalize(eye);
  vec3 r=reflect(-V,n);
  float nv=sat(dot(n,V));
  float fres=pow(1.-nv,3.);
  float lum=dot(base,vec3(.3,.59,.11));
  float dark=1.-smoothstep(.25,.76,lum);
  vec3 c=vec3(.5);
  float grain=hash(gl_FragCoord.xy)-.5;
  vec2 p=pos.xy;
`;
export const tail = `
  vec3 e=max(c-.84,vec3(0.));
  c=min(c,.84)+.16*(1.-exp(-e/.172));
  gl_FragColor=vec4(c,1.);
}
`;

export const bodyFrag =
  head +
  `
  vec3 env=studio(r,.056);
  float ang=r.x*.40+r.y*.22;
  float diag=(p.x*.88-p.y*.61)/78.;
  float vert=pos.y/76.;
  float spot=p.y*.043+p.x*.027;
  float d0=diag-.52+ang*.69-scan*.42;
  float factor=.73+.196*vert-.105*p.x/37.+.17*sin(ang*4.7-.8)+.25*bell(d0+.67,.64)-.14*bell(d0-.16,.43);
  factor+=.32*bell(diag+.77-ang*.6,.44);
  factor+=.14*bell(diag-1.22+ang*.34,.57);
  factor+=.13*bell(diag+1.-scan*2.,.43);
  factor+=.091*(n.y*2.7-n.x);
  factor=.73+(factor-.73)*.85-.071;
  if(mode<1.5){
    // Satin back and the continuously curved optical platform.
    float bump=mode;
    vec2 panel=p-vec2(-10.3,50.3);
    float island=roundBox(panel,vec2(21.3),10.65);
    float upper=1.-smoothstep(-.7,1.1,island);
    factor-=.33*bell(island-1.65,1.35)*(.65+.39*sat(-panel.y*.22));
    factor-=.15*bell(island-2.35,3.)*sat(.3-panel.y*.035+panel.x*.026);
    factor+=.09*bump-.06*upper;
    c=mix(lows,base,factor);
    c+=white*(.028*bell(diag+.24-ang,.66)+.017)*(.5+.55*lum);
    c+=ice*(fres*.25);
    float graze=1.-smoothstep(.012,.16,nv);
    c=mix(c,env,.024+.19*graze);
    if (mode>.5){
      float levelBody=smoothstep(.1,1.46,pos.z);
      c+=white*(.061+.15*sat(n.y-.06)-.195*sat(-n.y));
      c=mix(c,mix(lows,base,.418+.30*factor+.066*sin(spot*1.6))+white*.038,levelBody*.79);
      c+=ice*(.082*bell(island-1.05,.62)+.085*bell(island+.35,.39))*sat(n.y+.68);
      c-=vec3(.048)*(1.-levelBody);
      c+=smoothstep(.05,.52,1.-levelBody)*(.077*env);
      for(int i=0;i<3;i++){
        vec2 xy=i==0?vec2(-20.0,60.9):(i==1?vec2(-20.0,39.7):vec2(-1.85,50.3));
        float dist=length(p-xy);
        float sdist=length(p-xy-vec2(.45,-.92));
        float sh=.42*bell(max(0.,sdist-8.8),1.13)+.22*bell(max(0.,sdist-8.1),2.6);
        sh+=.19*bell(dist-9.,.43);
        c*=1.-sh*(1.-optical*.73);
      }
    }
    float edge=roundBox(p,vec2(36.1,75.1),11.85);
    c+=white*.036*bell(edge+.45,.65);
    c-=vec3(.08)*bell(edge+1.,.38)*sat(.54-vert);
    float ref=bell(spot+1.26-.56*sin(orbit)-.23*r.y,.96);
    c+=hue*ref*(.066+energy*.11)*haloOn;
    c+=grain*(.037-.012*dark);
  }else if(mode<2.5){
    // Satin titanium mid-frame. Longitudinal striations break the reflections.
    vec2 q=abs(pos.xy);
    float side=q.x>36.92?1.:0.;
    float along=mix(p.x/37.,p.y/76.,side);
    float k=dot(r,vec3(-.42,.34,.6))+.42*along;
    float strip= .13+.43*n.y+.12*n.z+.23*sin(k*5.+side*3.);
    strip+=.46*bell(along-.31+r.z*.68,.36)-.36*bell(along+.72-r.z*.52,.38);
    float az=abs(pos.z)/3.76;
    vec3 hot=mix(base*.84,white,.69);
    float bevel=smoothstep(.57,.995,az);
    vec3 metal=mix(lows*.51,base*1.04,strip);
    metal+=.046*sun*bell(az-.42,.56);
    c=mix(metal,min(env,vec3(1.3))*(base*.63+.24),.085+.38*bevel);
    c*=1.-.45*bell(az-.58,.087)*bevel;
    c*=.94-.26*bell(az-.49,.12);
    c+=.16*ice*bell(az-.07,.31)*bell(along+.33,.56);
    c=mix(c,hot,.19*bell(az-.85,.12));
    c+=white*.37*bell(az-.91,.057);
    c+=.018*grain+.012*(hash(vec2(floor(along*23.),floor(pos.z*116.)))-.5);
    c+=hue*bell(spot+.94-.46*sin(orbit),.73)*(.21+.15*energy)*haloOn;
    float br=abs(abs(p.y)-59.85);
    float bt=abs(abs(p.x)-21.);
    float cut=1.-smoothstep(.48,.61,mix(bt,br,step(32.,q.x)));
    c=mix(c,mix(lows*.77,base*.85,.66)+.1*env,cut*.8);
    c*=1.-.28*bell(abs(mix(bt,br,step(32.,q.x)))-.55,.055);
  }else if(mode<3.5){
    // Highly polished chamfer, camera housings and keys
    vec3 t=base;
    vec3 s=lows;
    if(variant>.5 && variant<1.5){t=vec3(.34,.34,.35);s=vec3(.067,.068,.078);}
    if(variant>1.5 && variant<2.5){t=vec3(.16,.162,.165);s=vec3(.022,.024,.027);}
    if(variant>2.5 && variant<3.5){t=hue;s=hue*.33;}
    if(variant>3.5 && variant<4.5){t=vec3(.7);s=vec3(.15);}
    vec3 lit=mix(s,t,.37+.34*n.y+.25*nv);
    c=mix(lit*.62,min(vec3(1.36),env)*(.21+.79*t),variant==5.?.26:.46);
    if(length(p)<10. && length(p)>5. && pos.z<3.2){
      float ringTheta=atan(p.y,p.x)+ang*.8;
      float sheen=pow(.5+.5*sin(3.*ringTheta-.7),3.);
      c*=.63+.29*sin(2.*ringTheta+3.);
      c+=t*.63*sheen;
      c+=ice*.41*bell(cos(ringTheta-.44),.24);
    }
    c+=.05*grain;
    if(variant==6.) {
       float phi=atan(p.y,p.x);
       c=lit*(.59+.28*sin(2.*phi-.71))+.12*min(env,vec3(1.4))+grain*.034;
       c+=t*.52*bell(cos(2.*phi+.24),.54);
     }
    if(variant==7.) c=mix(lows,base,.64+.24*n.y)+grain*.018;
  }else if(mode<4.5){
    c=vec3(.019,.019,.021)+.017*env+variant*.032;
    c+=fres*.069;
  }else if(mode<5.5){
    // Inlaid mirror logo
    float a=texture2D(decal,st).a;
    if(a<.24)discard;
    float f=(p.y*.8-p.x*.73)/10.3;
    float reflectMeter=.053+.505*smoothstep(-1.25,.65,f+r.x*.34-scan*.72);
    reflectMeter+=.17*bell(f-.63+r.x-.79*scan,.54);
    reflectMeter+=.12*bell(f+1.3-.3*r.x,.32);
    reflectMeter-=.08*bell(f+.19+r.y,.56);
    c=mix(lows*.40,base*.96,reflectMeter)+.024;
    c+=white*(.027*env+dark*.166);
    c+=hue*.07*bell(f+1.1,.56)*haloOn;
    c+=grain*.014;
  }else{
    c=vec3(.022,.023,.025)+.106*env+.21*fres;
  }
` +
  tail;

export const opticsFrag =
  head +
  `
  vec2 q=2.*st-1.;
  float d=length(q);
  float theta=atan(q.y,q.x);
  float px=min(.18,max(.0008,fwidth(d)*.55));
  if(d>1.) discard;
  float top=-q.x*.37+q.y*.92;
  vec2 off=vec2(r.x,r.y);
  vec3 env=studio(r,.026);
  if(mode<1.){
    // Sapphire cover. Each internal element offsets the image of the softbox.
    float spin=variant*.39+orbit*.24;
    float rad=variant==1.?.445:(variant==2.?.37:.476);
    float u=theta+.2+.15*r.x;
    float line=sat(.6+.64*sin(u*2.1)+.43*cos(u*4.));
    float sharp=sat(.38+sin(u*4.+.4));
    vec2 a=rotate(.24+spin*.22)*q;
    c=vec3(.019,.022,.025)+.017*(1.-q.y)+.014*cos(theta*2.+1.);
    c+=.011*env;
    c+=vec3(.036,.031,.026)*windowed(d,rad+.13,.80,.009+px);
    c+=vec3(.067,.076,.086)*windowed(d,.828,.944,.005+px)*(.36+.56*line);
    c+=white*.24*bell(d-.955,.010+px)*line;
    c+=vec3(.067,.072,.078)*bell(d-.81,.009+px)*(.3+.84*sharp);
    c+=white*.17*bell(d-(rad+.086),.008+px)*sharp;
    c+=ice*.145*bell(d-rad-.121,.006+px)*line;
    c*=1.-.68*windowed(d,rad-.017,rad+.046,.007+px);
    c+=white*.031*windowed(d,.711,.784,.003+px)*(.43+.57*sin(253.*d));
    vec2 center=off*.053;
    vec2 l=(q-center*.62)/rad;
    float L=length(l);
    vec3 inner=vec3(.007,.011,.020)+vec3(.024,.032,.066)*smoothstep(.2,1.,L);
    inner+=vec3(.078,.117,.195)*bell(L-.858,.11)*(.53+.44*cos(theta*2.+1.48));
    inner+=vec3(.156,.129,.356)*bell(L-.721,.048)*(.48+.41*cos(theta*3.-.63));
    inner+=vec3(.099,.125,.177)*bell(L-.958,.035)*line;
    inner+=vec3(.015,.12,.133)*bell(L-.613,.172)*sharp;
    inner*=.57+.43*smoothstep(.33,.5,L);
    inner+=vec3(.047,.079,.147)*bell(length(l+vec2(.12,.18))-.67,.031);
    inner+=vec3(.05,.116,.139)*bell(length(l+vec2(-.07,.19))-.46,.038);
    vec2 k=rotate(-.62+spin*.71)*(l+off*.26);
    inner+=vec3(.28,.42,.69)*bell(k.x+.11,.36)*bell(k.y-.59,.119);
    inner+=vec3(.365,.36,.47)*bell(k.x+.09,.22)*bell(k.y-.633,.060);
    inner+=vec3(.204,.278,.409)*bell(k.x-.051,.066)*bell(k.y-.53,.18);
    inner+=vec3(.094,.286,.45)*bell(k.x-.32,.26)*bell(k.y+.46,.16);
    inner+=vec3(.109,.13,.248)*bell(k.x+.4,.11)*bell(k.y+.19,.09);
    inner+=vec3(.062,.196,.193)*bell(k.x+.56,.06)*bell(k.y-.008,.09);
    c=mix(c,inner,1.-smoothstep(rad-.007-px,rad+.002+px,d));
    c+=vec3(.085,.082,.069)*bell(d-rad-.014,.007+px)*line;
    // Anti-reflective coating, horizon, studio strip and glints.
    float h=q.y*.88-q.x*.53+off.x*.28+off.y*.15;
    c+=ice*(.034+.108*smoothstep(.29,.95,h)+.039*windowed(h,.48,.69,.13))*(.44+.56*smoothstep(.4,.7,d));
    c+=vec3(.047,.055,.062)*bell(h+.75,.34);
    c+=sun*.094*bell(h+.858,.056)*line;
    c+=.096*pow(1.-nv,1.5);
    float arc=bell(cos(theta+1.57-.47+off.x*.18)+1.,.153);
    c+=ice*(.40*bell(d-.979,px+.008)+.28*bell(d-.931,px+.003))*arc;
    c+=vec3(.126,.078,.036)*bell(d-.96,.017)*bell(q.y+.81,.21);
    c+=grain*.011;
    if(variant>2.5){
      float chip=roundBox(q,vec2(.411,.32),.031);
      c=mix(vec3(.042,.047,.054),vec3(.135,.138,.14),smoothstep(.2,.86,d));
      c+=.054*bell(d-.727,.043)+.12*bell(d-.83,.009);
      vec3 silicon=mix(vec3(.105,.17,.197),vec3(.4,.21,.29),sat(.4+.7*q.y-.6*q.x));
      silicon+=.062*line+.038*env+.026*grain;
      c=mix(c,silicon,1.-smoothstep(-.008,.008,chip));
      c+=bell(chip,.017)*vec3(.37,.37,.4);
      c+=hue*.59*bell(d,.36);
    }
  }else if(mode<1.5){
    // True-tone flash lens and four diffusers
    float spokes=cos(theta*4.);
    vec3 topcoat=mix(vec3(.967,.91,.808),vec3(.903,.885,.824),spokes*.5+.5);
    c=mix(topcoat,vec3(.976,.97,.93),.34);
    c-=.049*bell(d-.64,.18);
    c+=.031*cos(d*145.);
    c+=.034*bell(d-.48,.054);
    c+=vec3(.034,.013,-.071)*bell(d,.53);
    c-=vec3(.14,.14,.12)*bell(d-.85,.036);
    c+=.09*bell(d-.92,.044)*top;
    c-=.14*bell(d-.97,.044);
    c+=grain*.026;
  }else if(mode<2.5){
    c=vec3(.074,.069,.071)+.027*env+.011*top;
    c+=.017*grain;
    c+=.035*bell(d-.87,.037);
    c+=vec3(.036,.008,.021)*bell(length(q-off*.03),.49);
  }else{
    c=vec3(.026)+.012*env+grain*.027;
    c+=vec3(.17)*bell(d-.9,.047)*sat(-top);
  }
` +
  tail;

export const screenFrag =
  head +
  `
  // Polar fibres over a changing optical field.
  vec2 q=vec2(p.x/36.1,p.y/75.9);
  vec2 uv=vec2(q.x*.48,q.y);
  float phase=time*.33+orbit*.44+seed+scan*.52;
  uv+=(pointer-.5)*.12;
  float pulse=sin(phase);
  vec3 sky=mix(vec3(.991,.968,.93),rim,.22+.21*pulse);
  vec3 shadow=mix(hue*.45,vec3(.22,.037,.004),.47);
  vec3 ground=mix(hue,rim,.62+.35*cos(uv.y*3.+pulse));
  c=mix(sky,ground,.24+.18*uv.y);
  for(int j=0;j<4;j++){
    float i=float(j);
    vec2 q2=uv;
    q2-=vec2(.12+.083*pulse,-.12);
    q2=rotate(-.56+.32*pulse+i*.95)*q2;
    vec2 s=q2-vec2(.06+i*.07,.035*sin(phase+i*.67));
    s*=vec2(1.,1.61+.32*pulse);
    float a=atan(s.y,s.x);
    float h=length(s);
    float radius=.42+.12*i+.102*cos(a*2.+phase+i)+.047*cos(a*3.+phase*.62);
    float dd=h-radius;
    float mask=1.-smoothstep(-.006,.005,dd);
    float amp=smoothstep(-1.,.98,sin(a+.27+phase*.3+i));
    vec3 col=mix(shadow,hue,.5+.42*amp);
    col=mix(col,rim,smoothstep(-.5,.28,dd+.24*amp));
    col=mix(col,sky,.8*bell(dd,.051)*(.41+amp*.64));
    col*=1.-.57*bell(dd+.23,.184)*(1.-amp);
    col+=.042*cos(560.*dd+22.*sin(a))*(1.-smoothstep(.003,.03,fwidth(dd)));
    c*=1.-.18*bell(dd-.015,.059);
    c=mix(c,col,mask*.97);
  }
  c+=.042*studio(r,.27);
  c+=grain*.018;
  c+=white*.13*fres;
  c+=.088*bell(q.y-.7,.34);
  c=mix(c,vec3(.012,.013,.014)+.077*studio(r,.16),frontLight);
` +
  tail;
const cache = new Map();
export function surface(kind, mode = 0, variant = 0, map = null) {
  const key = kind + '-' + mode + '-' + variant + (map ? map.uuid : '');
  if (cache.has(key)) return cache.get(key);
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: kind === 'glass' ? opticsFrag : kind === 'screen' ? screenFrag : bodyFrag,
    uniforms: {
      ...common,
      mode: { value: mode },
      variant: { value: variant },
      decal: { value: map },
    },
    side: T.FrontSide,
  });
  cache.set(key, material);
  return material;
}

// Individual glass surfaces are translucent only at the edges of the stack.
export function elementGlass(layer = 0) {
  return new T.ShaderMaterial({
    uniforms: { ...common, mode: { value: 0 }, variant: { value: layer }, decal: { value: null } },
    vertexShader: vertex,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    fragmentShader:
      head +
      `
     float dr=length(pos.xy);
     vec3 env=studio(r,.04);
     float edge=smoothstep(5.71,7.24,dr);
     float angle=atan(pos.y,pos.x);
     float light=.5+.5*cos(angle*3.+variant*1.13+pointer.x);
     float sweep=bell(sin(angle+variant*1.53-.36*scan),.34);
     float glint=bell(dr-6.91,.094)*light;
     float interference=.5+.5*cos(dr*.732+variant*1.71);
     vec3 tint=mix(vec3(.101,.509,.703),vec3(.373,.24,.68),interference);
     c=mix(vec3(.094,.119,.16),tint,.21+light*.35);
     c+=ice*(.69*glint+.21*light+.22*sweep);
     c+=env*(.16+.38*fres);
     c=mix(c,hue+rim*.45,bell(dr-6.83,.4)*sweep);
     c+=bell(dr-5.57,.012)*ice*.27;
     float al=.27+.34*fres+.14*sweep+edge*.23;
     gl_FragColor=vec4(c,al);
    }`,
  });
}
export function irisMaterial() {
  return new T.ShaderMaterial({
    uniforms: { ...common, mode: { value: 0 }, variant: { value: 0 }, decal: { value: null } },
    vertexShader: vertex,
    side: T.DoubleSide,
    fragmentShader:
      head +
      `
      vec2 q=pos.xy;
      float theta=atan(q.y,q.x);
      float rad=length(q);
      float spiral=fract((theta+rad*.125+scan*.4+optical*1.5)*9./(2.*PI));
      c=vec3(.042,.046,.052)+.166*spiral+.023*sin(theta+1.);
      c+=.17*bell(spiral-.94,.034);
      c+=vec3(.044,.057,.07)*bell(rad-3.72,.91);
      c+=.062*bell(rad-6.20,.072);
      c+=.44*hue*bell(rad-6.7,.06);
      c+=.018*grain;
      if(rad<3.17+.49*(1.-optical))discard;
      gl_FragColor=vec4(c,1.);
    }`,
  });
}
export function lightColumn() {
  return new T.ShaderMaterial({
    uniforms: { ...common, mode: { value: 0 }, variant: { value: 0 }, decal: { value: null } },
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: vertex,
    fragmentShader:
      head +
      `
      float theta=atan(pos.y,pos.x);
      float z=pos.z;
      float line=.5+.5*cos(theta*19.+z*2.+time*.84);
      line=pow(line,21.);
      float flare=bell(z-.1,.17)+.84*bell(z-.9,.23);
      c=mix(hue,rim,line*.12+flare*.53);
      float alpha=.014+.37*line+.085*flare+.065*fres;
      gl_FragColor=vec4(c,alpha*optical);
    }`,
  });
}
