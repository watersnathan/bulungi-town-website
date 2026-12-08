// The one full-screen shader behind the home page's opening journey: two bowed shutters closing over the intro,
// the moving Bulungi blue / cyan / yellow field, a ray-marched soft-play cushion that turns with the cursor, an
// arcade-style dotted LED matrix and the lit name, then a broad glow that gathers into a doorway of light with a
// winding path of light flowing out of it. `progress` is the journey's scroll progress 0 → 1; `time` is seconds
// (0 with reduced motion). Keep the ss(…) ranges in step with journey.ts.
export const VERTEX = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`

export const FRAGMENT = `precision highp float;
uniform vec2 res;uniform vec2 pointer;uniform float pointerActive;uniform float time;uniform float progress;
uniform sampler2D blurredWordImage;uniform sampler2D wordImage;uniform float wordReady;
float ss(float a,float b,float v){return smoothstep(a,b,v);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
mat2 turn(float angle){float c=cos(angle),s=sin(angle);return mat2(c,-s,s,c);}
vec3 cushionLocal(vec3 p){
  p.xy=turn(-.17)*p.xy;
  p.xz=turn((pointer.x-.5)*.9+.18)*p.xz;
  p.yz=turn((pointer.y-.5)*.65-.24)*p.yz;
  return p;
}
// A puffy soft-play block: rounded corners, pinched sides, swollen centre.
float cushionDistance(vec3 p){
  vec3 local=cushionLocal(p);
  vec2 q=abs(local.xy)/vec2(.87,.60);
  vec2 pinched=abs(local.xy)/vec2(1.-.12*(1.-min(q.y*q.y,1.)),1.-.12*(1.-min(q.x*q.x,1.)));
  vec2 edge=pinched-vec2(.80,.54);
  float outline=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-.07;
  vec2 face=pinched/vec2(.87,.60);
  float fullness=max(0.,(1.-face.x*face.x)*(1.-face.y*face.y));
  float thickness=.03+.27*pow(fullness,.5);
  return max(outline,abs(local.z)-thickness)*.5;
}
void main(){
  vec2 uv=gl_FragCoord.xy/res;float aspect=res.x/res.y;
  float t=time*.18;float s=progress;
  vec3 deep=vec3(.07,.18,.42),royal=vec3(.17,.39,.80),cyan=vec3(.27,.71,.89),gold=vec3(.98,.81,.09),sky=vec3(.66,.88,1.);
  // The moving field: royal and cyan waves, a sunny band at the top, a deep pool at the bottom.
  float flow=sin(uv.x*5.+uv.y*3.+t)+.45*sin(uv.x*8.-uv.y*4.-t*.8);
  vec3 field=mix(royal,cyan,ss(-1.,1.,flow));
  field=mix(field,gold,ss(.74,1.16,uv.y+.10*sin(uv.x*7.+t))*.75);
  field=mix(field,sky,ss(-.4,.9,sin(uv.x*6.-uv.y*4.+t*.7))*.32);
  field=mix(field,deep,ss(.35,-.05,uv.y)*.55);
  // Two bowed shutters close towards a narrow slit.
  float cover=ss(.19,.39,s);
  float bow=.13*pow(abs(uv.x-.5)*2.,1.6);
  float aperture=mix(.78,-.15,cover)-bow;
  float curtain=ss(aperture-.14,aperture+.14,abs(uv.y-.5));
  curtain*=ss(.18,.22,s);
  float opening=ss(.38,.43,s);
  float transition=ss(.59,.90,s);
  // Fixed stage coordinates: the light boundary morphs; the camera never zooms.
  float stageAspect=1.7917;
  float stageHeight=max(1.,1.12*aspect/stageAspect);
  float stageWidth=stageHeight*stageAspect/aspect;
  float stageTop=.309-.222*stageHeight;
  vec2 tex=vec2((uv.x-.497)/stageWidth+.5,1.-((1.-uv.y)-stageTop)/stageHeight);
  float crownReveal=ss(.65,.76,s);
  float gather=ss(.72,.85,s);
  float radiusX=mix(1.30,.068,gather);
  float radiusY=mix(.34,.068,ss(.70,.85,s));
  float shoulder=mix(1.12,.710,crownReveal);
  vec2 archPoint=vec2((tex.x-.5)*stageAspect,max(tex.y-shoulder,0.));
  float archDistance=(length(archPoint/vec2(radiusX,radiusY))-1.)*min(radiusX,radiusY);
  float portalBase=mix(-.35,.56,ss(.73,.84,s));
  float footSoftness=mix(.04,.0018,ss(.74,.81,s));
  float footFade=ss(portalBase-footSoftness,portalBase+footSoftness,tex.y);
  float contourFocus=ss(.74,.81,s);
  float softness=mix(.032,.0018,contourFocus);
  float archMask=1.-ss(-softness,softness,archDistance);
  float rim=exp(-pow(archDistance/(softness*1.7),2.));
  float outerGlow=exp(-max(archDistance,0.)/mix(.065,.009,contourFocus));
  float depth=max(shoulder+radiusY-tex.y,0.);
  // Sunny light drains down the crown and shoulders, exposing the night behind it.
  float descending=ss(.65,.85,s)*1.15;
  float lightFront=exp(-pow((depth-descending*.50)/.15,2.));
  float innerBand=exp(-pow((archDistance+.025)/.035,2.));
  vec3 warm=mix(field,vec3(1.,.74,.12),ss(.65,.80,s)*.55);
  warm=mix(warm,vec3(1.,.95,.62),innerBand*.68+lightFront*.20);
  // The night around the doorway stays brand navy; a cyan glow hugs the contour.
  vec3 nightBase=vec3(.035,.09,.23);
  vec3 exterior=nightBase+vec3(.03,.10,.18)*outerGlow*(1.-.5*ss(.69,.81,s));
  vec3 sculpted=mix(exterior,warm,archMask);
  sculpted=mix(sculpted,vec3(.27,.71,.95),rim*.58);
  sculpted+=vec3(.02,.06,.12)*outerGlow*(1.-archMask);
  sculpted=mix(nightBase,sculpted,footFade);
  vec3 result=mix(field,sculpted,ss(.64,.69,s));
  // A winding path of light flows out of the doorway's foot and widens towards the viewer.
  float d=clamp((.56-tex.y)/.56,0.,1.3);
  float fit=min(1.,.62*aspect/stageHeight);
  float px=(tex.x-.5)*stageAspect/fit;
  float centre=.40*d*sin(d*5.2+.25*sin(time*.3))+.018*sin(d*14.-time*.9)*d;
  float width=.016+.17*d*d;
  float across=(px-centre)/width;
  float core=exp(-across*across*2.2);
  float halo=exp(-across*across*.22);
  float streak=.72+.28*sin(d*38.-time*2.6+px*6.);
  vec2 glintCell=floor(vec2(px*28.,d*36.-time*1.6));
  float glint=step(.93,hash(glintCell))*ss(.45,0.,length(fract(vec2(px*28.,d*36.-time*1.6))-.5))*halo;
  vec3 river=cyan*halo*.55+mix(sky,vec3(1.,.93,.58),core)*core*streak+vec3(1.,.95,.7)*glint*.8;
  river*=ss(0.,.05,d)*ss(1.3,.95,d);
  float riverArrival=ss(.88,.96,s);
  float revealFront=mix(.48,-.20,riverArrival);
  float riverReveal=ss(revealFront-.12,revealFront+.12,tex.y);
  result+=river*riverReveal*ss(.855,.88,s);
  vec3 shutterColor=mix(gold,royal,ss(.04,.5,abs(uv.y-.5)));
  vec3 night=mix(vec3(.04,.10,.26),vec3(.08,.20,.45),ss(0.,1.,uv.y))+vec3(.02,.05,.09)*exp(-dot((uv-.5)*vec2(aspect,1.),(uv-.5)*vec2(aspect,1.))*2.5);
  result=mix(mix(night,shutterColor,curtain),result,opening);
  float grain=hash(gl_FragCoord.xy*.37)-.5;
  result+=grain*.012*max(curtain,opening)*mix(1.,.25,transition);
  // The soft-play cushion, turned by the cursor, behind the name and its light.
  float cushionVisibility=ss(.43,.49,s)*(1.-ss(.58,.65,s));
  if(cushionVisibility>.001){
    float cushionScale=min(.58,aspect*.43)*.60;
    vec2 cushionUV=(uv-.5)*vec2(aspect,1.)/cushionScale;
    float aura=exp(-dot(cushionUV/vec2(1.1,.85),cushionUV/vec2(1.1,.85))*1.5);
    result=mix(result,vec3(.06,.18,.46),aura*.34*cushionVisibility);
    if(length(cushionUV)<1.25){
      vec3 origin=vec3(cushionUV,1.25);
      float ray=0.;float hit=0.;vec3 surface=origin;
      for(int i=0;i<48;i++){
        surface=origin-vec3(0.,0.,ray);
        float dist=cushionDistance(surface);
        if(dist<.0015){hit=1.;break;}
        ray+=max(dist,.002);
        if(ray>2.5)break;
      }
      if(hit>.5){
        vec2 e=vec2(.002,0.);
        vec3 normal=normalize(vec3(
          cushionDistance(surface+e.xyy)-cushionDistance(surface-e.xyy),
          cushionDistance(surface+e.yxy)-cushionDistance(surface-e.yxy),
          cushionDistance(surface+e.yyx)-cushionDistance(surface-e.yyx)));
        vec3 local=cushionLocal(surface);
        float light=clamp(dot(normal,normalize(vec3(-.4,.65,1.))),0.,1.);
        float shade=clamp(.18+.70*light+.08*sin(local.x*3.+local.y*2.),0.,1.);
        vec3 vinyl=mix(vec3(.80,.47,.02),vec3(.96,.70,.05),ss(.05,.40,shade));
        vinyl=mix(vinyl,gold,ss(.40,.78,shade));
        vinyl=mix(vinyl,vec3(1.,.97,.80),ss(.86,1.,shade)*.85);
        float seam=exp(-pow(local.z/.02,2.));
        vinyl=mix(vinyl,royal,seam*.8);
        vinyl+=(hash(gl_FragCoord.xy*.91)-.5)*.035;
        result=mix(result,vinyl,cushionVisibility*.9);
      }
    }
  }
  // An arcade LED matrix: short connected runs pulse around the pointer.
  vec2 grid=uv*vec2(aspect,1.)*180.;
  vec2 cell=floor(grid);
  vec2 block=floor(cell/vec2(7.,6.));
  float seed=hash(block);
  float route=mod(floor(seed*11.),6.);
  float horizontal=1.-step(.5,abs(mod(cell.y,6.)-route));
  float vertical=1.-step(.5,abs(mod(cell.x,7.)-floor(seed*7.)));
  float pulse=ss(-.5,.7,sin(time*.65+seed*6.283+block.y*.24));
  float twinkle=.25+.75*pow(.5+.5*sin(time*(1.4+seed*1.8)+dot(cell,vec2(2.17,3.31))),3.);
  float dots=1.-ss(.081,.216,length(fract(grid)-.5));
  float cursorDistance=length((uv-pointer)*vec2(aspect,1.));
  float cursorMask=(1.-ss(.06,.40,cursorDistance))*pointerActive;
  float edgeFade=ss(0.,.12,uv.y)*(1.-ss(.88,1.,uv.y));
  float heroDots=ss(.43,.49,s)*(1.-ss(.59,.65,s));
  float dotAlpha=dots*max(horizontal,vertical)*(.144+.576*pulse)*twinkle*cursorMask*edgeFade*heroDots;
  result=mix(result,mix(vec3(1.,.97,.82),vec3(1.,.86,.25),seed),dotAlpha);
  // The lit name: a horizontal spotlight follows the pointer and casts a fan of light from the letters.
  float wordVisibility=ss(.42,.49,s)*(1.-ss(.59,.65,s))*wordReady;
  if(wordVisibility>.001){
    float spot=exp(-pow((uv.x-pointer.x)/.15,2.))*pointerActive;
    float glyph=texture2D(wordImage,uv).a;
    float blurred=texture2D(blurredWordImage,uv).a;
    float wordAlpha=mix(glyph,blurred,ss(0.,.18,spot))*(.62+.36*spot);
    vec2 lightOrigin=vec2(mix(.5,pointer.x,.65),.5-(pointer.y-.5)*.10);
    float beam=0.;
    for(int i=1;i<=64;i++){
      float travel=float(i)/64.;
      vec2 source=mix(uv,lightOrigin,travel*.92);
      float emission=texture2D(wordImage,source,2.8+travel*1.5).a;
      float sourceSpot=exp(-pow((source.x-pointer.x)/.18,2.));
      beam+=emission*sourceSpot*(1.-travel*.55)/64.;
    }
    float beamAlpha=(1.-exp(-beam*6.))*.52*pointerActive;
    float outsideWord=ss(.07,.22,abs(uv.y-.5));
    float projection=beamAlpha*mix(.22,1.,outsideWord);
    result=mix(result,vec3(1.,.97,.86),projection*wordVisibility);
    result=mix(result,vec3(1.),clamp(wordAlpha*wordVisibility,0.,.98));
  }
  gl_FragColor=vec4(max(result,0.),1.);
}`
