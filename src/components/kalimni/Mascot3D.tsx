'use client';
import {useEffect,useRef,useState} from 'react';

import { BASE, IS_APP } from '../../app/base';
import { MascotMotion, findMascotBones } from './mascotMotion';
import type { MascotState } from './mascotBus';
const GLB=BASE+'/models/kallimni-bunny.glb';
const POSTER=BASE+'/models/bunny-hero.png';
const SIZE=184;

// every step of the 3D start-up is logged to logcat (via the native bridge) so a device that
// stalls on WebGL says exactly where it stopped instead of just showing a splash
const nlog=(m:string)=>{try{console.log('[KALIMNI] '+m)}catch{}try{const n:any=(window as any).KalimniNative;if(n&&typeof n.log==='function')n.log(m)}catch{}};

// clip per state; several states share a clip at a different speed
const CLIP:Record<string,string>={
  idle:'01-Idle', greet:'Wave', talk:'Talk',
  cheer:'03-Jump_Full', celebrate:'03-Jump_Full',
  oops:'08-Damage', offline:'Offline',
};
const SPEED:Record<string,number>={cheer:1.15,celebrate:1.3,oops:0.85,greet:0.9,talk:1,idle:1,offline:1};
const ONESHOT=new Set(['greet','cheer','oops','celebrate']);

// The level medallion: a gold disc with the level inside, worn on the chest.
// The ring colour changes with the level.
const LEVEL_RING:Record<string,string>={
  A0:'#d9b978',A1:'#d9b978',A2:'#8fc7a8',B1:'#8fc7a8',B2:'#a5a1ff',C1:'#a5a1ff',C2:'#f0a4c8',
};
function drawBadge(c:HTMLCanvasElement,level:string){
  const g=c.getContext('2d'); if(!g) return;
  const ring=LEVEL_RING[level]||'#d9b978';
  c.width=c.height=256;
  g.clearRect(0,0,256,256);
  g.beginPath(); g.arc(128,128,120,0,Math.PI*2); g.fillStyle='#e7c987'; g.fill();
  g.beginPath(); g.arc(128,128,110,0,Math.PI*2); g.fillStyle=ring; g.fill();
  g.beginPath(); g.arc(128,128,94,0,Math.PI*2); g.fillStyle='#101a30'; g.fill();
  g.beginPath(); g.arc(128,128,84,0,Math.PI*2); g.strokeStyle='rgba(231,201,135,.85)'; g.lineWidth=4; g.stroke();
  g.fillStyle='#f2dcae'; g.textAlign='center'; g.textBaseline='middle';
  g.font='bold 74px system-ui,-apple-system,"IBM Plex Sans Arabic",sans-serif';
  g.fillText(level||'A1',128,120);
  g.font='600 20px system-ui,sans-serif'; g.fillStyle='rgba(242,220,174,.75)';
  g.fillText('LEVEL',128,176);
}

export function Mascot3D({level=''}:{level?:string}){
  const host=useRef<HTMLButtonElement|null>(null);
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const [poster,setPoster]=useState(false);
  const [posterFailed,setPosterFailed]=useState(false);
  const [ready,setReady]=useState(false);
  const levelRef=useRef(level);
  const badgeCanvas=useRef<HTMLCanvasElement|null>(null);
  const badgeTex=useRef<any>(null);
  const medalMesh=useRef<any>(null);
  const medalAnchor=useRef<any>(null);
  const medalGroup=useRef<any>(null);

  useEffect(()=>{
    levelRef.current=level;
    const c=badgeCanvas.current;
    if(c&&badgeTex.current){ drawBadge(c,level); badgeTex.current.needsUpdate=true; }
  },[level]);

  useEffect(()=>{
    const hostEl=host.current;
    if(!hostEl) return;
    // the app ships the still frame only: WebGL on a phone's software/virtual GPU froze the
    // whole page for minutes, and no animation is worth a splash that never leaves
    if(IS_APP&&!/[?&]mascot3d=1/.test(location.search)){ nlog('mascot off: app build, poster only'); setPoster(true); return; }
    const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canWebGL=(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}})();
    if(reduce||!canWebGL){nlog('mascot poster: no webgl');setPoster(true);return}
    // a software GL driver renders the model at a crawl and can freeze the page for a minute:
    // the still frame of the same character is the honest choice there
    const gpu=(()=>{try{const c=document.createElement('canvas');const g:any=c.getContext('webgl2')||c.getContext('webgl');const d=g&&g.getExtension('WEBGL_debug_renderer_info');return d?String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)||''):''}catch{return ''}})();
    const software=/swiftshader|software|llvmpipe|lavapipe/i.test(gpu);
    nlog('mascot gpu: '+(gpu||'unknown'));
    if(software){nlog('mascot poster: software renderer');setPoster(true);return}
    // in the app the model only starts when the learner taps the character, so the first screen
    // can never wait on WebGL (add ?mascot3d=1 to force it on)
    const auto3d=!IS_APP||/[?&]mascot3d=1/.test(location.search);

    let disposed=false, raf=0, mixer:any=null, actions:any={}, current:any=null, state='idle';
    let scene:any, camera:any, renderer:any, root:any, grp:any, clock:any, backTimer:any=0;
    let motion:MascotMotion|null=null;
    let clockT=0, leanT=0, scrollTimer:any=0, fpsT=0, fpsN=0, lowQ=false, started=false;
    let tick:(()=>void)|null=null;

    const play=(name:string, fade=0.24)=>{
      const a=actions[name]; if(!a) return;
      a.reset(); a.setEffectiveWeight(1); a.play();
      if(current&&current!==a) current.crossFadeTo(a,fade,false);
      current=a;
    };
    const idleState=()=>navigator.onLine?'idle':'offline';

    // one place that owns "which state are we in, and when do we fall back"
    const go=(next:string, hold=0)=>{
      if(backTimer){ clearTimeout(backTimer); backTimer=0; }
      const changed=next!==state||ONESHOT.has(next);
      state=next;
      if(changed){
        play(CLIP[next]||CLIP.idle, next==='talk'?0.15:0.24);
        const spd=SPEED[next]||1;
        if(current) current.timeScale=spd;
        hostEl.dataset.mascotState=next;
        if(next==='cheer'||next==='celebrate') motion&&motion.hop();
        if(next==='oops') motion&&motion.twitch();
      }
      if(ONESHOT.has(next)||next==='talk'){
        const clipMs=current&&current.getClip?current.getClip().duration*1000/(SPEED[next]||1):2200;
        const wait=hold||Math.max(700,clipMs-120);
        backTimer=setTimeout(()=>{ backTimer=0; go(idleState()); },wait) as any;
      }
    };

    const poke=()=>{ motion&&motion.hop(); go('greet'); };

    const boot=()=>{
      if(disposed||started) return;
      const canvas=canvasRef.current;
      if(!canvas){ nlog('mascot fail: no canvas'); return; }
      started=true;
      nlog('glb start');
      import('three').then(async(THREE)=>{
        const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
        if(disposed) return;
        renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
        renderer.setSize(SIZE,SIZE,false);
        renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
        renderer.outputColorSpace=THREE.SRGBColorSpace;
        scene=new THREE.Scene();
        scene.add(new THREE.HemisphereLight(0xffffff,0xE4DFF3,1.0));
        const key=new THREE.DirectionalLight(0xffffff,3.2); key.position.set(2.6,4.0,3.2); scene.add(key);
        const fill=new THREE.DirectionalLight(0xF3F0FF,0.5); fill.position.set(-3.4,1.8,2.4); scene.add(fill);
        const rim=new THREE.DirectionalLight(0xffffff,2.4); rim.position.set(-0.6,2.6,-3.4); scene.add(rim);
        camera=new THREE.PerspectiveCamera(27,1,0.01,60);
        clock=new THREE.Clock();
        new GLTFLoader().load(GLB,(gltf:any)=>{
          if(disposed) return;
          root=gltf.scene;
          root.traverse((o:any)=>{ if(o.isMesh){ o.frustumCulled=false; if(o.material&&'roughness' in o.material) o.material.roughness=Math.min(0.9,o.material.roughness??0.5); } });
          root.updateMatrixWorld(true);
          const box=new THREE.Box3().setFromObject(root);
          const c=box.getCenter(new THREE.Vector3()); const size=box.getSize(new THREE.Vector3());
          root.position.sub(c);
          grp=new THREE.Group(); grp.add(root); scene.add(grp);
          const d=Math.max(size.x,size.y,size.z)*2.55;
          camera.position.set(0.18*d,0.10*d,d); camera.lookAt(0,-0.02,0);
          mixer=new THREE.AnimationMixer(root);
          const animated=new Set<string>();
          for(const clip of gltf.animations){
            for(const tr of clip.tracks){
              const m=/^([^.]+)\./.exec(tr.name);
              if(m) animated.add(m[1]);
            }
            const a=mixer.clipAction(clip);
            if(clip.name==='Wave'||clip.name==='03-Jump_Full'||clip.name==='08-Damage'){ a.setLoop(THREE.LoopOnce,1); a.clampWhenFinished=true; }
            actions[clip.name]=a;
          }
          motion=new MascotMotion(findMascotBones(root),animated);
          // Level medallion: drawn in the group (not on the bone) and placed at the
          // chest's WORLD position each frame, so the bone's local axes cannot throw
          // it off to the side. It always faces the camera.
          try{
            const c=document.createElement('canvas'); drawBadge(c,levelRef.current||level);
            badgeCanvas.current=c;
            const tex=new THREE.CanvasTexture(c); tex.needsUpdate=true; badgeTex.current=tex;
            const med=new THREE.Mesh(new THREE.CircleGeometry(0.075,48), new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
            med.renderOrder=3;
            grp.add(med);
            const bone=root.getObjectByName&&root.getObjectByName('DEF-spine.006');
            const anchor=new THREE.Object3D();
            (bone||root).add(anchor);
            anchor.position.set(0,0,0);
            medalMesh.current=med; medalAnchor.current=anchor; medalGroup.current=grp;
            nlog('medallion '+(bone?'anchored to bone':'anchored to root'));
          }catch(e){ nlog('medallion fail'); }
          mixer.addEventListener('finished',(e:any)=>{ if(current&&e.action===current&&backTimer){ clearTimeout(backTimer); backTimer=0; go(idleState()); } });
          play(CLIP.idle,0);
          hostEl.classList.add('loaded');
          setReady(true);
          nlog('glb ready');
          // greeting waits until the page is quiet, never during first paint
          setTimeout(()=>{ if(!disposed&&state==='idle') go('greet'); },900);

          const loop=()=>{
            if(disposed) return;
            raf=requestAnimationFrame(loop);
            if(document.hidden) return;
            const dt=Math.min(clock.getDelta(),0.05); clockT+=dt;
            if(mixer) mixer.update(dt);
            if(medalMesh.current&&medalAnchor.current&&medalGroup.current){
              const p=new THREE.Vector3();
              medalAnchor.current.getWorldPosition(p);
              const dir=camera.position.clone().sub(p).normalize();
              p.addScaledVector(dir,0.06);
              medalGroup.current.worldToLocal(p);
              medalMesh.current.position.copy(p);
              const gq=new THREE.Quaternion();
              medalGroup.current.getWorldQuaternion(gq).invert();
              medalMesh.current.quaternion.copy(gq.multiply(camera.quaternion));
            }
            if(motion) motion.update(dt,clockT);
            if(grp){
              grp.rotation.z=Math.sin(clockT*0.9)*0.004+leanT*0.03;
              grp.position.y=Math.sin(clockT*1.4)*0.004+(motion?motion.popHeight():0);
            }
            renderer.render(scene,camera);
            if(!(window as any).__kalimniFrame){ (window as any).__kalimniFrame=1; nlog('glb frame'); }
            // adaptive quality: if the device cannot hold ~40fps, drop the extras
            fpsT+=dt; fpsN++;
            if(fpsT>1.6){
              const fps=fpsN/fpsT; fpsT=0; fpsN=0;
              if(!lowQ&&fps<40){ lowQ=true; motion&&motion.setLowQuality(true); try{renderer.setPixelRatio(1)}catch{} }
            }
          };
          tick=loop;
          loop();
        },undefined,()=>{ nlog('glb fail'); if(!disposed) setPoster(true); });
      }).catch((e:any)=>{ nlog('glb fail: '+(e&&e.message||e)); if(!disposed) setPoster(true); });
    };

    // start after the page is interactive and the mascot is near the viewport
    const startWhenQuiet=()=>{
      const idle=(cb:any)=>('requestIdleCallback' in window)?(window as any).requestIdleCallback(cb,{timeout:1200}):setTimeout(cb,260);
      idle(boot);
    };
    const afterLoad=()=>{ if(document.readyState==='complete') startWhenQuiet(); else window.addEventListener('load',startWhenQuiet,{once:true}); };
    let io:any=null;
    if(!auto3d){ setPoster(true); }
    else if('IntersectionObserver' in window){
      io=new IntersectionObserver(es=>{ if(es.some((x:any)=>x.isIntersecting)){ io.disconnect(); afterLoad(); } },{rootMargin:'120px'});
      io.observe(hostEl);
    } else afterLoad();

    const onMoment=(e:any)=>{
      const s=e&&e.detail&&e.detail.state as MascotState|undefined;
      if(!s) return;
      if(s==='press'){ motion&&motion.hop(); return; }
      if(s==='talk'||s==='idle'){ go(s); return; }
      if(s==='scroll') return;
      go(s);
    };
    const onMood=(e:any)=>{ const m=e&&e.detail&&e.detail.mood; if(m==='happy') go('cheer'); else if(m==='sad') go('oops'); };
    const onTalk=(e:any)=>{ const on=!!(e&&e.detail&&e.detail.on); if(on) go('talk'); else go(idleState()); };
    const onNet=()=>{ if(state!=='talk') go(idleState()); };
    const startOnTap=()=>{ if(started||disposed) return; nlog('mascot tap: starting 3d'); setPoster(false); setTimeout(()=>boot(),60); };
    const onClick=()=>{ if(!auto3d&&!started){ startOnTap(); return } if(!poster) poke(); };
    // lean with the page: the character reacts to scrolling instead of looping
    let lastScrollY=-1;
    const onScroll=()=>{
      const y=window.scrollY||document.documentElement.scrollTop||0;
      if(lastScrollY<0) lastScrollY=y;
      const dy=y-lastScrollY; lastScrollY=y;
      if(Math.abs(dy)>0.5){ leanT=Math.max(-1,Math.min(1,dy/40)); if(motion) motion.setLean(leanT); }
      if(scrollTimer) clearTimeout(scrollTimer);
      scrollTimer=setTimeout(()=>{ leanT=0; motion&&motion.setLean(0); },1200);
    };
    // the loop stops completely while the tab is hidden, and picks up again on return
    const onVis=()=>{
      if(document.hidden){ if(raf) cancelAnimationFrame(raf); raf=0; return; }
      if(!raf&&tick){ if(clock) clock.getDelta(); tick(); }
    };
    window.addEventListener('kalimni:mascot',onMoment as any);
    window.addEventListener('kalimni:mood',onMood as any);
    window.addEventListener('kalimni:talk',onTalk as any);
    window.addEventListener('online',onNet); window.addEventListener('offline',onNet);
    window.addEventListener('scroll',onScroll,{passive:true});
    document.addEventListener('visibilitychange',onVis);
    hostEl.addEventListener('click',onClick);
    (window as any).__kalimniMascot={go,poke};

    return ()=>{
      disposed=true;
      if(raf) cancelAnimationFrame(raf);
      if(backTimer) clearTimeout(backTimer);
      if(scrollTimer) clearTimeout(scrollTimer);
      if(io) io.disconnect();
      window.removeEventListener('kalimni:mascot',onMoment as any);
      window.removeEventListener('kalimni:mood',onMood as any);
      window.removeEventListener('kalimni:talk',onTalk as any);
      window.removeEventListener('online',onNet); window.removeEventListener('offline',onNet);
      window.removeEventListener('scroll',onScroll);
      document.removeEventListener('visibilitychange',onVis);
      hostEl.removeEventListener('click',onClick);
      try{ renderer&&renderer.dispose(); }catch{}
      try{ (window as any).__kalimniMascot=null; }catch{}
    };
  },[]);

  return (
    <button type="button" className="hx-stage" id="kalimni-mascot-stage" ref={host}
      aria-label="شخصية كَلِّمْني — اضغط عليه يتفاعل معاك">
      <span className="hx-shadow" aria-hidden="true"/>
      {poster
        ? (posterFailed?<span className="hx-poster-fallback" aria-hidden="true"><b>ك</b></span>:<img src={POSTER} alt="" className="hx-poster" onError={()=>setPosterFailed(true)}/>)
        : <>
            <img src={POSTER} alt="" aria-hidden="true" className={'hx-poster hx-poster-live'+(ready?' hx-poster-out':'')} onError={()=>setPosterFailed(true)}/>
            <canvas id="kalimni-mascot" ref={canvasRef} width={SIZE*2} height={SIZE*2} role="img" aria-label="شخصية كَلِّمْني"
              className={'hx-canvas'+(ready?' hx-canvas-in':'')}/>
          </>}
    </button>
  );
}
