'use client';
import {useEffect,useRef,useState} from 'react';

import { BASE } from '../../app/base';
const GLB=BASE+'/models/kallimni-bunny.glb';
const POSTER=BASE+'/models/bunny-hero.png';
const SIZE=184;

const CLIP:Record<string,string>={
  idle:'01-Idle', wave:'Wave', talk:'Talk',
  happy:'03-Jump_Full', sad:'08-Damage', offline:'Offline',
};
const ONESHOT=new Set(['wave','happy','sad']);

export function Mascot3D(){
  const host=useRef<HTMLButtonElement|null>(null);
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const [poster,setPoster]=useState(false);

  useEffect(()=>{
    const hostEl=host.current, canvas=canvasRef.current;
    if(!hostEl||!canvas) return;
    const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canWebGL=(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}})();
    if(reduce||!canWebGL){setPoster(true);return}

    let disposed=false, raf=0, mixer:any=null, actions:any={}, current:any=null, state='idle';
    let scene:any, camera:any, renderer:any, root:any, grp:any, clock:any, backTimer:any=0;
    let shake=0, clockT=0;

    const play=(name:string, fade=0.25)=>{
      const a=actions[name]; if(!a) return;
      a.reset(); a.setEffectiveWeight(1); a.play();
      if(current&&current!==a) current.crossFadeTo(a,fade,false);
      current=a;
    };
    const idleState=()=>navigator.onLine?'idle':'offline';
    const setState=(next:string, hold=0)=>{
      if(backTimer){ clearTimeout(backTimer); backTimer=0; }
      if(next!==state||ONESHOT.has(next)){
        state=next;
        play(CLIP[next]||CLIP.idle, next==='talk'?0.15:0.28);
        const spd:Record<string,number>={happy:0.72,sad:0.7,wave:0.85,talk:1,idle:1,offline:1};
        if(current) current.timeScale=spd[next]||1;
        hostEl.dataset.mascotState=next;
      }
      if(ONESHOT.has(next)||next==='talk'){
        const wait=hold||(next==='happy'?2400:next==='sad'?2300:2200);
        backTimer=setTimeout(()=>{ backTimer=0; state=''; setState(idleState()); },wait) as any;
      }
    };
    const poke=()=>{ shake=1; setState('wave'); };

    const boot=async()=>{
      const THREE=await import('three');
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
        for(const clip of gltf.animations){
          const a=mixer.clipAction(clip);
          if(clip.name==='Wave'||clip.name==='03-Jump_Full'||clip.name==='08-Damage'){ a.setLoop(THREE.LoopOnce,1); a.clampWhenFinished=true; }
          actions[clip.name]=a;
        }
        mixer.addEventListener('finished',(e:any)=>{ if(current&&e.action===current&&backTimer){ clearTimeout(backTimer); backTimer=0; state=''; setState(idleState()); } });
        play(CLIP.idle,0);
        hostEl.classList.add('loaded');
        setTimeout(()=>{ if(!disposed&&state==='idle') setState('wave'); },600);
        const loop=()=>{
          if(disposed) return;
          raf=requestAnimationFrame(loop);
          if(document.hidden) return;
          const dt=Math.min(clock.getDelta(),0.05); clockT+=dt;
          if(mixer) mixer.update(dt);
          if(grp){
            if(shake>0){ shake=Math.max(0,shake-dt*2.2); grp.rotation.z=Math.sin(shake*Math.PI*6)*0.06*shake; }
            else grp.rotation.z=0;
            grp.position.y=Math.sin(clockT*1.4)*0.004;
          }
          renderer.render(scene,camera);
        };
        loop();
      },undefined,()=>{ if(!disposed) setPoster(true); });
    };

    const onMood=(e:any)=>{
      const m=e&&e.detail&&e.detail.mood;
      if(m==='happy') setState('happy'); else if(m==='sad') setState('sad');
    };
    const onTalk=(e:any)=>{ const on=!!(e&&e.detail&&e.detail.on); if(on) setState('talk'); else setState(idleState()); };
    const onNet=()=>{ if(state!=='talk') setState(idleState()); };
    const onClick=()=>{ if(!poster) poke(); };
    window.addEventListener('kalimni:mood',onMood as any);
    window.addEventListener('kalimni:talk',onTalk as any);
    window.addEventListener('online',onNet); window.addEventListener('offline',onNet);
    hostEl.addEventListener('click',onClick);
    (window as any).__kalimniMascot={setState,poke};

    const idleCb=(cb:any)=>('requestIdleCallback' in window)?(window as any).requestIdleCallback(cb,{timeout:1500}):setTimeout(cb,300);
    let io:any=null;
    if('IntersectionObserver' in window){
      io=new IntersectionObserver(es=>{ if(es.some((x:any)=>x.isIntersecting)){ io.disconnect(); idleCb(boot); } },{rootMargin:'120px'});
      io.observe(hostEl);
    } else idleCb(boot);

    return ()=>{
      disposed=true;
      if(raf) cancelAnimationFrame(raf);
      if(backTimer) clearTimeout(backTimer);
      if(io) io.disconnect();
      window.removeEventListener('kalimni:mood',onMood as any);
      window.removeEventListener('kalimni:talk',onTalk as any);
      window.removeEventListener('online',onNet); window.removeEventListener('offline',onNet);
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
        ? <img src={POSTER} alt="" className="hx-poster"/>
        : <canvas id="kalimni-mascot" ref={canvasRef} width={SIZE*2} height={SIZE*2} role="img" aria-label="شخصية كَلِّمْني"/>}
    </button>
  );
}
