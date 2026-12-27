// Draws the figure as a shaded anatomy illustration: grey muscles, the working ones red.
import * as T from 'three';
export function ink(root, data, groups) {
  const N = data.m.length, A = data.m.map(m => new T.Vector4(...m.a, m.r)), B = data.m.map(m => new T.Vector4(...m.b, m.r2)), I = data.m.map(() => new T.Vector2());
  const set = (main, help) => data.m.forEach((m, i) => I[i].set(main.includes(m.g) ? 1 : help.includes(m.g) ? .5 : 0, m.p));
  root.traverse(o => { if (!o.isMesh) return; const n = o.material.name, map = o.material.map; o.frustumCulled = false; o.castShadow = o.receiveShadow = false;
    if (n === 'hair') { const old = o.material; o.material = new T.MeshBasicMaterial({ map: old.map, color: '#3a3a3a', vertexColors: true, alphaTest: .16 }); return; }
    if (n === 'eye') { o.material = new T.MeshBasicMaterial({ map }); o.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.33)));'); }; return; }
    o.material = new T.ShaderMaterial({ uniforms: { map: { value: map }, A: { value: A }, B: { value: B }, I: { value: I }, hip: { value: data.hip }, knee: { value: data.knee } }, side: T.DoubleSide,
      vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying vec3 vR,vRN,vP,vN;varying vec2 vU;
void main(){vR=position;vRN=normal;vU=uv;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
#include <project_vertex>
vP=-mvPosition.xyz;vN=transformedNormal;}`,
      fragmentShader: `uniform sampler2D map;uniform vec4 A[${N}];uniform vec4 B[${N}];uniform vec2 I[${N}];uniform float hip,knee;varying vec3 vR,vRN,vP,vN;varying vec2 vU;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=i.x+i.y*57.;return mix(mix(h1(a),h1(a+1.),f.x),mix(h1(a+57.),h1(a+58.),f.x),f.y);}
vec3 bump(vec3 n,float h){vec3 sx=dFdx(-vP),sy=dFdy(-vP),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}
void main(){vec3 p=vec3(abs(vR.x),vR.yz),rn=normalize(vec3(vR.x<0.?-vRN.x:vRN.x,vRN.yz));float d1=9.,d2=9.,hot=0.,plain=0.,hot2=0.,pl2=0.,tt=0.,ss=0.;int id=0,id2=0;float g1=0.,g2=0.;
for(int i=0;i<${N};i++){vec3 a=A[i].xyz,ab=B[i].xyz-a;float t=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);vec3 o=p-a-ab*t;float r=mix(A[i].w,B[i].w,t),d=length(o)/r;
if(d<d1){d2=d1;hot2=hot;pl2=plain;id2=id;d1=d;hot=I[i].x;plain=I[i].y;tt=t;id=i;ss=dot(o,normalize(cross(normalize(ab),rn)))/r;}else if(d<d2){d2=d;id2=i;hot2=I[i].x;pl2=I[i].y;}}
float e=d2-d1,pp=(plain+pl2>1.5)?1.:plain,same=(I[id].x>.0&&abs(hot-hot2)<.01)?1.:0.,groove=smoothstep(.0,.10,e);
float fib=n2(vec2(ss*9.+float(id)*7.3+sin(tt*3.1)*ss*3.,tt*2.2+float(id)));float fine=n2(vec2(ss*24.+float(id)*3.1+sin(tt*3.1)*ss*8.,tt*3.));
float lines=smoothstep(.62,.95,fib)*.55+smoothstep(.6,.95,fine)*.32;lines*=(1.-pp)*smoothstep(.02,.22,e);
float H=(1.-pp)*(sqrt(smoothstep(0.,.75,e))*.0052-lines*.0007)+pp*smoothstep(0.,.3,e)*.0008;
vec3 n=normalize(vN);if(dot(n,vP)<0.)n=-n;vec3 g=n;n=bump(n,H);vec3 v=normalize(vP);
float key=max(dot(n,normalize(vec3(-.35,.75,.62))),0.),fill=max(dot(n,normalize(vec3(.8,.05,.55))),0.);float rim=1.-max(dot(g,v),0.);
float l=.40+.58*key+.24*fill;l-=smoothstep(.55,1.,rim)*.46;l=clamp(l,0.,1.05);
float skin=dot(texture2D(map,vU).rgb,vec3(.35,.45,.2));
vec3 c=vec3(1.)*mix(.98,clamp(.62+skin*1.45,0.,1.),step(1.5,vR.y-hip*0.-0.)*pp);
float hh=hot*groove+(1.-groove)*(hot+hot2)*.5;vec3 red=mix(vec3(1.,.66,.57),vec3(.93,.23,.15),smoothstep(.45,1.,hh));c=mix(c,red,smoothstep(0.,.42,hh)*(1.-pp*.9));
c*=1.-lines*.42;c*=mix(mix(.60,.93,pp),1.,groove);
float top=hip+.055+.02*cos(p.x*9.),leg=hip-.175-.10*(p.x-.1);float sh=smoothstep(leg-.002,leg+.002,p.y)*smoothstep(top+.002,top-.002,p.y)*step(p.x,.26);
vec3 cloth=mix(vec3(.17),vec3(.62,.10,.07),smoothstep(0.,1.,hh)*.75);float band=smoothstep(top-.022,top-.020,p.y);
vec3 col=c*l;vec3 cl=cloth*(.55+.75*max(dot(g,normalize(vec3(-.35,.75,.62))),0.))*(1.-.45*smoothstep(.6,1.,rim))*mix(1.,.65,band);
col=mix(col,cl,sh);gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.92)),1.);}` });
  });
  return set;
}
