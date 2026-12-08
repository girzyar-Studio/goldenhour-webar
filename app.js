import * as THREE from './vendor/three/three.module.min.js';
import {MindARThree} from './vendor/mindar/mindar-image-three.prod.js';
const video=document.querySelector('#drink'), status=document.querySelector('#status');
const start=document.querySelector('#start'), replay=document.querySelector('#replay');
// v3.1m: background music only (client's SUMMER IS BLONDE theme). Nothing else changed.
// v4.0: three products share one engine. Each has its own side video, soundtrack (theme + ice/pour/soda effects mixed to that video's timeline) and tracking target (index in targets.mind).
// 0 = Pineapple cocktail (the original coaster, has the top-view video); 1 = T-Blonde and 2 = B-Tamarin (dummy targets until the client supplies the real images; no top-view video supplied).
// v4.9: optional product lock. Link a coaster's QR code to ?p=golden, ?p=b or ?p=t and only that coaster is looked for, so look-alike coasters can never be mixed up. Without ?p= all coasters are recognised (as before).
{const pp=(new URLSearchParams(location.search).get('p')||'').toLowerCase();const L={golden:[0,3],gh:[0,3],g:[0,3],b:[2],btamarin:[2],t:[1],tblonde:[1]}[pp];if(L)globalThis.JWB_ALLOWED=L;}
const PRODUCTS=[
 {name:'Pineapple cocktail',video:'drink.mp4',audio:'audio/soundtrack.mp3',top:'top.mp4',gin:[1.3,2.0]},
 {name:'T-Blonde',video:'videos/tblonde.mp4',audio:'audio/tblonde.mp3',top:'videos/top-tblonde.mp4',gin:[.1,.6],
  topMap:[[0,0],[4.33,1.0],[21.5,10.5],[29.5,11.5],[31.5,13.2],[33,14.3],[33.5,14.6]]},
 {name:'B-Tamarin',video:'videos/btamarin.mp4',audio:'audio/btamarin.mp3',top:'videos/top-btamarin.mp4',gin:[.1,.6],
  topMap:[[0,0],[4.33,.6],[8.28,4.5],[29.0,7.4],[29.4,8.0],[35.5,14.5]]}];
let prodIdx=0,prod=PRODUCTS[0],soundOn=true;
const music0=document.querySelector('#music'),soundBtn=document.querySelector('#sound');
const musics=PRODUCTS.map((p,i)=>{if(i===0)return music0;const a=new Audio();a.preload='auto';a.setAttribute('playsinline','');a.src=p.audio;return a;});
let music=musics[0],musicStop=0;
function unlockMusic(){musics.forEach(a=>{a.muted=!soundOn;a.play().then(()=>{if(a!==music||!tracked)a.pause();}).catch(()=>{});});}
function playMusic(){if(music.paused||Math.abs(music.currentTime-(video.currentTime||0))>.6)try{music.currentTime=video.currentTime||0;}catch{}if(music.paused)music.play().catch(()=>{});} // soundtrack = client's music + ice/pour effects, locked to the video timeline
soundBtn.onclick=()=>{soundOn=!soundOn;musics.forEach(a=>a.muted=!soundOn);soundBtn.textContent=soundOn?'Sound on':'Sound off';};
document.addEventListener('visibilitychange',()=>{if(document.hidden){music.pause();try{topVid.pause();}catch{}}else if(tracked)playMusic();});
const debug=document.querySelector('#debug'); debug.hidden=!new URLSearchParams(location.search).has('debug');
// Use the unmodified MindAR camera and projection together. No Unity bridge,
// frozen pose, sensor fusion, manual FOV, or camera-relative billboard.
const ar=new MindARThree({container:document.querySelector('#ar'),imageTargetSrc:'targets.mind',maxTrack:1,filterMinCF:.001,filterBeta:1000,warmupTolerance:3,missTolerance:parseInt(new URLSearchParams(location.search).get('miss')||'1'),uiLoading:'no',uiScanning:'no',uiError:'no'});
ar.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
// targets in targets.mind: 0 original coaster, 1 T-Blonde coaster, 2 B-Tamarin coaster, 3 new Golden Hour coaster (same product as 0)
// v4.9: recipe text from the client's feedback PDF. Each ingredient appears at the moment it is poured (video seconds); shown only while the coaster is tracked.
const RECIPES=[
 {title:'The Golden Hour',lines:[[4,'60 ml Johnnie Walker Blonde'],[8,'20 ml lemon juice'],[12,'30 ml simple syrup'],[16,'70 ml pineapple juice'],[20,'Grapefruit soda, to top']],how:'Shake the Blonde, lemon, syrup and pineapple with ice. Pour over fresh ice. Top with grapefruit soda.',howAt:24.5},
 {title:'B-Tamarin',lines:[[5,'60 ml Johnnie Walker Blonde'],[9.5,'35 ml tamarind syrup'],[14,'20 ml lemon juice'],[18.5,'Cucumber tonic, to top']],how:'Shake the Blonde, tamarind syrup and lemon with ice. Pour over fresh ice. Top with cucumber tonic.',howAt:29},
 {title:'T-Blonde',lines:[[4.5,'60 ml Johnnie Walker Blonde'],[9,'60 ml vanilla tea (chilled)'],[14,'30 ml simple syrup'],[19,'Classic tonic, to top']],how:'Fill a glass with ice. Add the Blonde, vanilla tea and syrup, stir. Top with classic tonic.',howAt:30}];
const PRODUCT_RECIPE=[0,2,1]; // PRODUCTS order: Pineapple/Golden Hour, T-Blonde, B-Tamarin -> RECIPES index
// v4.9 recipe card: styled to match the coaster (Johnnie Walker Blonde yellow / navy / white condensed type)
const recipeStyle=document.createElement('style');recipeStyle.textContent='@keyframes rcIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}.rc-row{animation:rcIn .35s ease both}';document.head.appendChild(recipeStyle);
const RC_FONT='"Oswald","Bebas Neue","Roboto Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif';
const recipeEl=document.createElement('div');recipeEl.style.cssText='position:fixed;z-index:9;top:14px;left:12px;width:min(300px,78vw);border-radius:14px;overflow:hidden;box-shadow:0 6px 18px #0006;font:13px/1.35 '+RC_FONT+';color:#10213f;opacity:0;transition:opacity .35s;pointer-events:none';
const recipeHead=document.createElement('div');recipeHead.style.cssText='display:flex;align-items:center;gap:10px;background:#12307a;padding:9px 10px 9px 14px';
const recipeHeadText=document.createElement('div');recipeHeadText.style.cssText='flex:1;min-width:0';
const recipeKicker=document.createElement('div');recipeKicker.textContent='RECIPE';recipeKicker.style.cssText='color:#ffcb05;font-size:10px;letter-spacing:.22em;font-weight:600;line-height:1.1';
const recipeTitle=document.createElement('div');recipeTitle.style.cssText='color:#fff;font-size:19px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
recipeHeadText.append(recipeKicker,recipeTitle);
const recipeBtn=document.createElement('button');recipeBtn.setAttribute('aria-label','Minimise or maximise recipe');recipeBtn.style.cssText='pointer-events:auto;flex:none;display:flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:#ffcb05;cursor:pointer;-webkit-tap-highlight-color:transparent';
recipeBtn.innerHTML='<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#12307a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="transition:transform .25s"><path d="M2.5 5 7 9.5 11.5 5"/></svg>';
const recipeBody=document.createElement('div');recipeBody.style.cssText='background:#fffdf3;border-top:3px solid #ffcb05;padding:6px 14px 10px';
let recipeMin=false;function applyMin(){recipeBody.style.display=recipeMin?'none':'block';recipeBtn.firstChild.style.transform=recipeMin?'rotate(180deg)':'none';}
recipeBtn.onclick=()=>{recipeMin=!recipeMin;applyMin();};applyMin();
recipeHead.append(recipeHeadText,recipeBtn);recipeEl.append(recipeHead,recipeBody);document.body.appendChild(recipeEl);
function rcRow(txt){let amt='',name=txt,m;if(m=/^(\d+\s?ml)\s+(.*)$/i.exec(txt)){amt=m[1].toUpperCase();name=m[2];}else if(m=/^(.*?),\s*to top$/i.exec(txt)){amt='TOP UP';name=m[1];}
 return '<div class="rc-row" style="display:flex;align-items:baseline;gap:10px;padding:5px 0;border-bottom:1px dashed #12307a33"><span style="flex:none;min-width:58px;color:#12307a;font-weight:700;font-size:14px;letter-spacing:.04em">'+amt+'</span><span style="font-size:14px;letter-spacing:.01em">'+name+'</span></div>';}
function updateRecipe(t,show){const R=RECIPES[PRODUCT_RECIPE[prodIdx]];let h='';let n=0;
 for(const [at,txt] of R.lines)if(t>=at){h+=rcRow(txt);n++;}
 if(t>=R.howAt)h+='<div class="rc-row" style="margin-top:8px;padding-left:9px;border-left:3px solid #ffcb05;font:italic 12px/1.4 system-ui,sans-serif;color:#3b4560">'+R.how+'</div>';
 const key=PRODUCT_RECIPE[prodIdx]+':'+n+':'+(t>=R.howAt);if(key!==recipeKey){recipeKey=key;recipeTitle.textContent=R.title;recipeBody.innerHTML=h;}
 const on=show&&n>0;recipeEl.style.opacity=on?1:0;recipeBtn.style.pointerEvents=on?'auto':'none';}
let recipeKey='',vReady=true;
// v4.9 music gate: the soundtrack plays ONLY while the drink is actually visible (coaster tracked and the glass or top view facing the camera). It stops 0.35 s after the drink disappears (brief tracking blips are bridged) and resumes in sync when it returns.
let musicOffSince=0;
function musicGate(pi){const now=performance.now(),vis=tracked&&pi&&(pi.viewFactor>.04||topBlend>.3);
 if(vis){musicOffSince=0;if(music.paused&&!document.hidden)playMusic();}
 else if(!musicOffSince)musicOffSince=now;else if(now-musicOffSince>1000&&!music.paused)music.pause();}

const TARGET_PRODUCT=[0,1,2,0];const anchors=TARGET_PRODUCT.map((p,i)=>ar.addAnchor(i));let anchor=anchors[0];
const texture=new THREE.VideoTexture(video);texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;
const material=new THREE.ShaderMaterial({uniforms:{map:{value:texture},fade:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D map;uniform float fade;varying vec2 vUv;void main(){float g=1./1152.;vec3 c=texture2D(map,vec2(clamp(vUv.x*.5,g,.5-g),vUv.y)).rgb;float a=texture2D(map,vec2(clamp(.5+vUv.x*.5,.5+g,1.-g),vUv.y)).r;gl_FragColor=vec4(c,a*fade);}`});
// MindAR's image is XY with outward normal +Z. Turn the card's vertical
// axis towards +Z, and register the glass base UV to the target origin.
const height=1.75,width=height*.75;
const geometry=new THREE.PlaneGeometry(width,height);
geometry.translate((.5-.517)*width,(.5-.1105)*height,0);
const quad=new THREE.Mesh(geometry,material);quad.rotation.x=Math.PI/2;anchor.group.add(quad);
// v3.3: client logo overlay (card-aligned PNG, same geometry as the drink card). v3.7: fades in as one piece with the glass (no per-pixel matte).
const logoTex=new THREE.TextureLoader().load('logo-overlay.png');
const logoMat=new THREE.ShaderMaterial({uniforms:{logo:{value:logoTex},fade:{value:1},gin:{value:0}},transparent:true,depthWrite:false,side:THREE.FrontSide,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D logo;uniform float fade,gin;varying vec2 vUv;void main(){vec4 l=texture2D(logo,vUv);gl_FragColor=vec4(l.rgb,l.a*fade*gin);}`});
const logoMesh=new THREE.Mesh(geometry,logoMat);logoMesh.position.z=.004;logoMesh.renderOrder=3;quad.add(logoMesh);
// v3.5: top view. The client's top-down pour video (top.mp4, circular cut-out) replaces the side glass only when the phone looks nearly straight down (66-80 deg).
const smooth01=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const topVid=document.createElement('video');topVid.src='top.mp4';topVid.muted=true;topVid.playsInline=true;topVid.preload='auto';topVid.setAttribute('playsinline','');
const topTex=new THREE.VideoTexture(topVid);topTex.minFilter=THREE.LinearFilter;topTex.magFilter=THREE.LinearFilter;topTex.generateMipmaps=false;
const TOP_R=.30;
const topMat=new THREE.ShaderMaterial({uniforms:{map:{value:topTex},fade:{value:0}},transparent:true,depthWrite:false,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D map;uniform float fade;varying vec2 vUv;void main(){vec2 p=vUv*2.-1.;float d=length(p);float a=smoothstep(.985,.93,d);gl_FragColor=vec4(texture2D(map,vec2(.5)+p*.4766).rgb,a*fade);}`});
const topMesh=new THREE.Mesh(new THREE.PlaneGeometry(TOP_R*2,TOP_R*2),topMat);topMesh.position.z=.006;topMesh.renderOrder=2;anchor.group.add(topMesh);
// top video follows the side video: pour starts with the liquid (4.5 s), slowed to match the fill, then loops its swirl.
// v4.9: T-Blonde / B-Tamarin top videos follow their own side video through a keyframe map [side-video time, top-video time]; after the last key the top video holds its final frame.
const mapAt=(m,t)=>{if(t<=m[0][0])return m[0][1];for(let i=1;i<m.length;i++)if(t<=m[i][0]){const a=m[i-1],b=m[i];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);}return m[m.length-1][1];};
const mapRate=(m,t)=>{for(let i=1;i<m.length;i++)if(t<=m[i][0]){const a=m[i-1],b=m[i];return Math.max(.1,(b[1]-a[1])/(b[0]-a[0]));}return .1;};
const topAt=t=>prod.topMap?mapAt(prod.topMap,t):(t<4.5?0:(t<24.5?(t-4.5)*.4:8+((t-24.5)%7))),topRate=t=>prod.topMap?mapRate(prod.topMap,t):(t<24.5?.4:1);
const topHold=t=>prod.topMap&&t>=prod.topMap[prod.topMap.length-1][0]&&prod.topMap[prod.topMap.length-1][0]<34;
// v3.6: the glass front (and logo) turns with the user: yaw-only turn about the coaster's vertical axis, so the base stays put and the glass stays upright.
// Runs before every render, time-smoothed, ignores sub-2-degree wobble, and holds still when looking almost straight down.
quad.rotation.order='ZXY';let yaw=0,yawInit=false,lean=0;
let topBlend=0,lastNow=0,topOn=false;const FORCE_TOP=new URLSearchParams(location.search).has('forcetop'); // test only: ?forcetop shows the top view regardless of angle
// v3.10: render-rate follower. The tracker delivers a (filtered) pose only ~20-30x per second, so between updates the glass used to sit still and then
// hop. Here every rendered frame glides toward the latest filtered pose (about 45 ms time constant, shortened automatically on fast movement so
// real motion is not delayed). Added on top of the v3.1 filter; ?disp=0 switches it off.
const dispOn=new URLSearchParams(location.search).get('disp')!=='0';
const D={p:new THREE.Vector3(),q:new THREE.Quaternion(),s:new THREE.Vector3(),tp:new THREE.Vector3(),tq:new THREE.Quaternion(),ts:new THREE.Vector3(),ok:false,t:0};
const _dm=new THREE.Matrix4();
function dispCapture(){if(!dispOn)return;_dm.copy(anchor.group.matrix).decompose(D.tp,D.tq,D.ts);const n=performance.now();
 if(!D.ok||n-D.t>300){D.p.copy(D.tp);D.q.copy(D.tq);D.s.copy(D.ts);D.ok=true;}D.t=n;}
function dispApply(dt){if(!dispOn||!D.ok||!tracked)return;const err=D.p.distanceTo(D.tp)/Math.max(1e-6,D.tp.length());
 const a=1-Math.exp(-dt/(.045/(1+err/.01)));D.p.lerp(D.tp,a);D.q.slerp(D.tq,a);D.s.lerp(D.ts,a);anchor.group.matrix.compose(D.p,D.q,D.s);}
function topFrame(){
 const now=performance.now(),dt=Math.min(.1,Math.max(.001,(now-lastNow)/1000));lastNow=now;dispApply(dt);
 const t=video.currentTime||0,pi=tracked?poseInfo():null;
 if(pi){const want=FORCE_TOP?1:smooth01(66,80,pi.elevationDeg);topBlend+=(want-topBlend)*Math.min(1,dt/.12);
  const [cx,cy]=pi.c,h=Math.hypot(cx,cy),target=Math.atan2(cx,-cy);
  if(!yawInit){yaw=target;yawInit=true;}
  else{let dd=target-yaw;dd=Math.atan2(Math.sin(dd),Math.cos(dd));const conf=smooth01(.2,.45,h/pi.distance),dead=.12;
   if(Math.abs(dd)>dead)yaw+=(dd-Math.sign(dd)*dead)*Math.min(1,dt/.45)*conf;}
  // lean: tilt the card back toward the viewer as the phone looks down, so it never collapses into a thin panel (apparent height >= ~0.8). Smoothed.
  const leanT=0;lean+=(leanT-lean)*Math.min(1,dt/.35); // v4.9: glass stays upright (client: straighten glass); only a few degrees of lean when nearly top-down
  quad.rotation.set(Math.PI/2-lean,0,yaw);}
 const side=1-topBlend;material.uniforms.fade.value=vReady?side:0;logoMat.uniforms.fade.value=1;logoMat.uniforms.gin.value=1; /* v4.9: logo is ALWAYS visible while the coaster is tracked (all products, any time, side or top view) */ // logo is part of the glass: whole logo appears with the glass (video 1.3-2.0 s) and never breaks while it fills
 updateRecipe(t,tracked);
 const topIn=topBlend*smooth01(4.2,5,t);topMat.uniforms.fade.value=topIn;
 if(!music.paused){const dm=t-music.currentTime,ad=Math.abs(dm);if(ad>.6)try{music.currentTime=t;}catch{}else{const r=ad>.08?1+Math.max(-.04,Math.min(.04,dm*.2)):1;if(Math.abs(music.playbackRate-r)>.005)music.playbackRate=r;}} // v4.9: no hard seeks for small drift (they made the music glitch); nudge the speed instead
 if(topIn>.02){const want=topAt(t);
  if(!topOn){topOn=true;try{topVid.currentTime=want;}catch{}}
  if(topHold(t)){if(!topVid.paused)topVid.pause();if(Math.abs(topVid.currentTime-want)>.05)try{topVid.currentTime=want;}catch{}}
  else{topVid.playbackRate=topRate(t);if(topVid.paused)topVid.play().catch(()=>{});
  if(Math.abs(topVid.currentTime-want)>.6)try{topVid.currentTime=want;}catch{}}
 }else if(topOn){topOn=false;topVid.pause();}
}

let running=false,found=0,lost=0,tracked=false,frames=0;
// v3 diagnostics (read-only, no effect on rendering): camera pose relative to the coaster, size steps between processed frames, reacquisition jumps.
const fovLongSide=()=>Number(globalThis.MINDAR_LONG_SIDE_FOV)||65;
const diag={updates:0,maxStepPct:0,steps15:0,events:[],last:null,lastT:0,lostAt:0,lostDepth:null,pendingReacq:false};
function poseInfo(){const e=anchor.group.matrix.elements,s=Math.hypot(e[0],e[1],e[2]);if(!s)return null;
 const p=[e[12]/s,e[13]/s,e[14]/s],R=(r,c)=>e[c*4+r]/s;
 const c=[0,1,2].map(k=>-(R(0,k)*p[0]+R(1,k)*p[1]+R(2,k)*p[2])),d=Math.hypot(c[0],c[1],c[2]);
 // Camera position in coaster space: x right, y up the artwork, z out of the coaster. The upright card spans x and z, so its visible width is |y|/distance.
 return{distance:d,elevationDeg:Math.asin(Math.max(-1,Math.min(1,c[2]/d)))*180/Math.PI,viewFactor:Math.abs(c[1])/d,side:c[1]<0?'front':'back',c};}
function sampleDiag(){const i=poseInfo();if(!i)return;const now=performance.now();diag.updates++;
 if(diag.pendingReacq){diag.pendingReacq=false;if(diag.lostDepth)diag.events.push({t:+(now/1000).toFixed(2),gapMs:Math.round(now-diag.lostAt),depthBefore:+diag.lostDepth.toFixed(3),depthAfter:+i.distance.toFixed(3),jumpPct:+(100*(i.distance/diag.lostDepth-1)).toFixed(1)});if(diag.events.length>40)diag.events.shift();}
 else if(diag.last&&now-diag.lastT<250){const st=Math.abs(Math.log(i.distance/diag.last.distance))*100;if(st>diag.maxStepPct)diag.maxStepPct=st;if(st>15)diag.steps15++;}
 diag.last=i;diag.lastT=now;}
// Optional ?freeze=SECONDS (e.g. 14.5) holds the drink on one still frame so anchoring/scale can be checked without animation. Replay resumes playback.
const freezeAt=parseFloat(new URLSearchParams(location.search).get('freeze'));
function selectProduct(pi,ai){ // switch the shared glass/logo/top meshes, video and soundtrack to the product whose target was just found
 anchor=anchors[ai];anchor.group.add(quad);anchor.group.add(topMesh);
 if(pi===prodIdx)return false;
 prodIdx=pi;prod=PRODUCTS[pi];music.pause();music=musics[pi];
 vReady=false;{const mine=prod.video,ok=()=>{if(prod.video===mine&&video.currentSrc.endsWith(mine.split('/').pop()))vReady=true;};video.addEventListener('loadeddata',ok,{once:true});} // v4.9: never show the previous product's video frames while the new one is still loading
 video.src=prod.video;video.load();try{video.currentTime=0;}catch{}
 topOn=false;try{topVid.pause();}catch{}topVid.src=prod.top;topVid.load();
 try{music.currentTime=0;}catch{}return true;}
anchors.forEach((a,i)=>{
a.onTargetFound=()=>{clearTimeout(musicStop);const switched=selectProduct(TARGET_PRODUCT[i],i);D.ok=false;yawInit=false;lean=0;if(found===0||switched)music.currentTime=0;playMusic();sm.h=null;sm.buf=[];tracked=true;found++;diag.pendingReacq=found>1;status.textContent='Drink attached to coaster';
 if(freezeAt>=0){try{video.currentTime=freezeAt;}catch{}video.pause();}else video.play().catch(()=>status.textContent='Tap Replay to play the drink');};
a.onTargetLost=()=>{if(anchor!==a)return;tracked=false;lost++;diag.lostAt=performance.now();diag.lostDepth=diag.last?.distance??null;status.textContent='Point at the coaster to find the drink again';};});
// v3.1 stability filter. MindAR's own One-Euro filter runs on matrix elements whose translation is in ~900-2000 px units, so with
// beta 1000 it never smooths depth/position: per-frame depth noise showed up as the glass pulsing in size. This filter works in
// physical units instead: log-distance (size), direction to the coaster (position) and orientation (lean). It is velocity-adaptive,
// so real approach/recede and fast turns pass through with little lag, and it resets on every (re)acquisition. ?smooth=0 disables it.
const smoothOn=new URLSearchParams(location.search).get('smooth')!=='0';
const _qs=new URLSearchParams(location.search),_kk=parseFloat(_qs.get('smk')||'0.5'),_bb=parseFloat(_qs.get('smb')||'2'); // v4.1: still-cutoffs x0.5 and speed gains x2 (measured jitter -35% on the noisy clip). ?smk=1&smb=1 restores v4.0 values.
const SM={dmin:1.5*_kk,dbeta:5.0*_bb,rmin:6.0*_kk,rbeta:2.0*_bb,pmin:4.0*_kk,pbeta:10.0*_bb,dc:1.0};
const sm={h:null,buf:[]};
const alphaOf=(dt,fc)=>1/(1+1/(2*Math.PI*fc)/dt);
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion();
function smoothPose(){
 const e=anchor.group.matrix.elements,s=Math.hypot(e[0],e[1],e[2]);if(!s)return;
 const now=performance.now()/1000,P=[e[12]/s,e[13]/s,e[14]/s],d0=Math.hypot(P[0],P[1],P[2]),u=[P[0]/d0,P[1]/d0,P[2]/d0];
 // median-of-3 on distance first: removes single-frame depth spikes (planar pose ambiguity) at the cost of ~1 frame, then One-Euro.
 if(!sm.h||now-sm.h.t>.3)sm.buf=[];sm.buf.push(d0);if(sm.buf.length>3)sm.buf.shift();
 const d=[...sm.buf].sort((a,b)=>a-b)[sm.buf.length>>1],ld=Math.log(d);
 _m.set(e[0]/s,e[4]/s,e[8]/s,0,e[1]/s,e[5]/s,e[9]/s,0,e[2]/s,e[6]/s,e[10]/s,0,0,0,0,1);
 const q=new THREE.Quaternion().setFromRotationMatrix(_m);let h=sm.h;
 if(!h||now-h.t>.3){sm.h={t:now,ld,u:u.slice(),q:q.clone(),rld:ld,ru:u.slice(),rq:q.clone(),vd:0,vu:0,vq:0};return;}
 const dt=Math.max(now-h.t,1e-3);h.t=now;
 let v=Math.abs(ld-h.rld)/dt;h.vd+=alphaOf(dt,SM.dc)*(v-h.vd);h.rld=ld;h.ld+=alphaOf(dt,SM.dmin+SM.dbeta*h.vd)*(ld-h.ld);
 v=Math.hypot(u[0]-h.ru[0],u[1]-h.ru[1],u[2]-h.ru[2])/dt;h.vu+=alphaOf(dt,SM.dc)*(v-h.vu);h.ru=u.slice();
 const au=alphaOf(dt,SM.pmin+SM.pbeta*h.vu);for(let i=0;i<3;i++)h.u[i]+=au*(u[i]-h.u[i]);
 const nu=Math.hypot(h.u[0],h.u[1],h.u[2]);h.u=h.u.map(x=>x/nu);
 const qq=q.dot(h.rq)<0?new THREE.Quaternion(-q.x,-q.y,-q.z,-q.w):q;
 v=2*Math.acos(Math.min(1,Math.abs(qq.dot(h.rq))))/dt;h.vq+=alphaOf(dt,SM.dc)*(v-h.vq);h.rq.copy(qq);h.q.slerp(qq,alphaOf(dt,SM.rmin+SM.rbeta*h.vq));
 const r=_m.makeRotationFromQuaternion(h.q.normalize()).elements,D=Math.exp(h.ld);
 e[0]=r[0]*s;e[1]=r[1]*s;e[2]=r[2]*s;e[4]=r[4]*s;e[5]=r[5]*s;e[6]=r[6]*s;e[8]=r[8]*s;e[9]=r[9]*s;e[10]=r[10]*s;
 e[12]=h.u[0]*D*s;e[13]=h.u[1]*D*s;e[14]=h.u[2]*D*s;}
const raw={last:null,t:0,max:0,n15:0,n5:0};
anchors.forEach(a=>a.onTargetUpdate=()=>{if(anchor!==a)return;const pr=poseInfo(),now=performance.now();   // raw = what MindAR delivered, before the stability filter
 if(pr){if(raw.last&&now-raw.t<250){const st=Math.abs(Math.log(pr.distance/raw.last))*100;if(st>raw.max)raw.max=st;if(st>15)raw.n15++;if(st>5)raw.n5++;}raw.last=pr.distance;raw.t=now;}
 if(smoothOn)smoothPose();dispCapture();sampleDiag();});
video.addEventListener('error',()=>status.textContent='Drink video could not load. Check the uploaded drink.mp4 file.');
start.onclick=async()=>{
 unlockMusic();start.disabled=true;status.textContent='Opening camera…';
 try{
  // Unlock playback without blocking camera startup on an MP4 download.
  video.play().then(()=>{if(!tracked){video.pause();video.currentTime=0;}}).catch(()=>{});
  const watchdog=setTimeout(()=>{status.textContent='Camera startup is taking too long. Check camera permission, then reload.';},20000);
  try{await ar.start();}finally{clearTimeout(watchdog);}
  await ar.video.play();running=true;start.hidden=true;replay.hidden=false;soundBtn.hidden=false;
  const track=ar.video.srcObject.getVideoTracks()[0],zoom=track.getCapabilities?.().zoom;
  if(zoom)try{await track.applyConstraints({advanced:[{zoom:Math.max(zoom.min,Math.min(1,zoom.max))}]});}catch{}
  status.textContent='Point at the coaster';
  ar.renderer.setAnimationLoop(()=>{frames++;topFrame();ar.renderer.render(ar.scene,ar.camera);const pi=tracked?poseInfo():null;musicGate(pi);debug.textContent=`MindAR · ${tracked?'tracked':'scanning'} · found ${found} lost ${lost} · fov ${fovLongSide()}°\nCamera ${ar.video.currentTime.toFixed(1)}s · video ${video.currentTime.toFixed(1)}s`+(pi?`\ndist ${pi.distance.toFixed(2)} coaster-widths · elev ${pi.elevationDeg.toFixed(0)}° · card visible ${(100*pi.viewFactor).toFixed(0)}%${pi.viewFactor<.35?' EDGE-ON':''}${pi.side==='back'?' BACK':''}\nshown max step ${diag.maxStepPct.toFixed(1)}% · raw max ${raw.max.toFixed(1)}% (>5%: ${raw.n5}) · smooth ${smoothOn?'on':'off'}`:'');});
 }catch(e){status.textContent='Could not start camera: '+(e?.message||'Check camera permission and use HTTPS');start.disabled=false;}
};
replay.onclick=()=>{music.currentTime=0;if(tracked)playMusic();video.currentTime=0;video.play().catch(e=>status.textContent=e.message);};
window.addEventListener('pagehide',()=>{ar.renderer.setAnimationLoop(null);if(running)ar.stop();video.pause();music.pause();});
// Read-only test diagnostics: pose changes while the quad's local transform stays fixed.
if(new URLSearchParams(location.search).has("test"))window.__t={THREE,quad,ar,video}; // test hook (only with ?test=1)
window.quadDiagnostics=()=>({running,tracked,found,lost,frames,cameraTime:ar.video?.currentTime,videoTime:video.currentTime,product:prod.name,music:{src:music.src.split('/').pop(),paused:music.paused,t:+music.currentTime.toFixed(2),muted:music.muted,err:music.error&&music.error.code},videoPaused:video.paused,anchor:anchor.group.matrix.elements.slice(),quadPosition:quad.position.toArray(),quadRotation:quad.rotation.toArray(),quadScale:quad.scale.toArray(),fovLongSideDeg:fovLongSide(),pose:tracked?poseInfo():null,smoothing:smoothOn,raw:{maxStepPct:+raw.max.toFixed(2),stepsOver5:raw.n5,stepsOver15:raw.n15},diag:{updates:diag.updates,maxStepPct:+diag.maxStepPct.toFixed(2),steps15:diag.steps15,reacquisitions:diag.events.slice()}});

status.textContent='Camera fix v3 - tap Start camera';start.disabled=false;
ar.renderer.domElement.addEventListener('webglcontextlost',()=>window.showARError('Graphics context lost - close other tabs and reload'));
