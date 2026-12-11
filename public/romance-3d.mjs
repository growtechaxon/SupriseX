import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// SurpriseX ships with a self-contained, clothed 3D fallback so the scene works
// even when optional GLB files are not supplied. Add licensed GLBs at
// /models/casual-man.glb and /models/casual-woman.glb to use those assets instead.
const SOURCES = { male: "/models/casual-man.glb", female: "/models/casual-woman.glb" };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function material(color, roughness=.78) { return new THREE.MeshStandardMaterial({color, roughness}); }
function capsule(radius, length, mat) { return new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 8, 12), mat); }
function segment(parent, a, b, radius, mat) {
  const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b), d = bv.clone().sub(av);
  const mesh = capsule(radius, Math.max(.02, d.length()-radius*2), mat);
  mesh.position.copy(av.add(bv).multiplyScalar(.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize());
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function sphere(parent, pos, scale, mat, geo=new THREE.SphereGeometry(1,20,16)) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.scale.set(...scale); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
}
function createProcedural(kind) {
  const root = new THREE.Group();
  const male = kind === "male";
  const skin = material(male ? 0xc88e70 : 0xd9a17f);
  const hair = material(male ? 0x30251f : 0x241c28);
  const shirt = material(male ? 0x233f62 : 0xc28a36);
  const pants = material(male ? 0x263b56 : 0x343849);
  const shoes = material(male ? 0xe4e5e8 : 0x8b644e);
  const hips = new THREE.Bone(); hips.name="Hips"; hips.position.y=1.0; root.add(hips);
  const spine = new THREE.Bone(); spine.name="Spine"; spine.position.y=.22; hips.add(spine);
  const chest = new THREE.Bone(); chest.name="Chest"; chest.position.y=.22; spine.add(chest);
  const neck = new THREE.Bone(); neck.name="Neck"; neck.position.y=.24; chest.add(neck);
  const head = new THREE.Bone(); head.name="Head"; head.position.y=.12; neck.add(head);
  // torso and head
  const torso = capsule(.205,.32,shirt); torso.position.y=.02; torso.scale.set(1.08,1.05,.72); torso.castShadow=true; chest.add(torso);
  sphere(head,[0,.06,0],[.135,.17,.125],skin);
  sphere(head,[0,.17,-.018],[.14,.09,.13],hair);
  // Simple readable facial features on the clothed 3D characters.
  const eyeMat=material(0x241b19), lipMat=material(0x8d4651);
  for(const side of [-1,1]) {
    sphere(head,[side*.047,.085,.112],[.014,.018,.009],eyeMat);
    sphere(head,[side*.047,.116,.108],[.028,.008,.009],hair);
    sphere(head,[side*.132,.045,0],[.027,.045,.026],skin);
  }
  sphere(head,[0,.043,.126],[.018,.032,.02],skin);
  sphere(head,[0,.005,.119],[.032,.009,.008],lipMat);
  if (!male) { const pony=sphere(head,[0,.04,-.12],[.07,.16,.07],hair); pony.rotation.x=-.25; }
  // neck collar
  sphere(neck,[0,.025,0],[.07,.09,.07],skin);
  const bones = {hips,spine,chest,neck,head};
  for (const side of ["L","R"]) {
    const sign = side === "L" ? -1 : 1;
    const upperArm = new THREE.Bone(); upperArm.name=`UpperArm_${side}`; upperArm.position.set(sign*.205,.14,0); chest.add(upperArm);
    const lowerArm = new THREE.Bone(); lowerArm.name=`LowerArm_${side}`; lowerArm.position.set(sign*.28,-.22,0); upperArm.add(lowerArm);
    const hand = new THREE.Bone(); hand.name=`Hand_${side}`; hand.position.set(sign*.23,-.19,0); lowerArm.add(hand);
    segment(upperArm,[0,0,0],[sign*.28,-.22,0],.065,shirt);
    segment(lowerArm,[0,0,0],[sign*.23,-.19,0],.047,skin);
    sphere(hand,[sign*.025,-.025,0],[.055,.075,.045],skin);
    const upperLeg = new THREE.Bone(); upperLeg.name=`UpperLeg_${side}`; upperLeg.position.set(sign*.105,-.04,0); hips.add(upperLeg);
    const lowerLeg = new THREE.Bone(); lowerLeg.name=`LowerLeg_${side}`; lowerLeg.position.set(0,-.43,0); upperLeg.add(lowerLeg);
    const foot = new THREE.Bone(); foot.name=`Foot_${side}`; foot.position.set(0,-.42,.035); lowerLeg.add(foot);
    segment(upperLeg,[0,0,0],[0,-.43,0],.105,pants);
    segment(lowerLeg,[0,0,0],[0,-.42,0],.072,pants);
    const shoe=sphere(foot,[0,-.035,.075],[.085,.055,.15],shoes); shoe.rotation.x=.05;
    bones[`upperarm_${side.toLowerCase()}`]=upperArm; bones[`lowerarm_${side.toLowerCase()}`]=lowerArm;
    bones[`upperleg_${side.toLowerCase()}`]=upperLeg; bones[`lowerleg_${side.toLowerCase()}`]=lowerLeg;
  }
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return {scene:root, animations:[], bones};
}

export async function createRomance3D(host, status) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#11182b"); scene.fog = new THREE.Fog("#11182b", 9, 22);
  const camera = new THREE.PerspectiveCamera(34,1,.1,80); camera.position.set(0,2.05,7.7); camera.lookAt(0,1.05,0);
  const renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6)); renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.1;
  host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffe7ee,0x29354c,2.0));
  const key=new THREE.DirectionalLight(0xffe3cc,3.1); key.position.set(-3,7,5); key.castShadow=true; key.shadow.mapSize.set(1024,1024); scene.add(key);
  const rim=new THREE.PointLight(0xe78bb8,35,12); rim.position.set(3,3,-2); scene.add(rim);
  const glow=new THREE.PointLight(0xffb4d2,16,8); glow.position.set(0,2,1); scene.add(glow);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(7,64),material(0x20263a,.85)); floor.rotation.x=-Math.PI/2; floor.position.y=-.02; floor.receiveShadow=true; scene.add(floor);
  const actors={}, mixers=[], actions={}; let disposed=false, animationFrame=0;
  const findBones = model => { const map={}; model.traverse(o=>{if(o.name)map[o.name.toLowerCase()]=o;}); return map; };
  const loadActor = async (kind,x,yaw) => {
    let model, clips=[];
    try {
      const gltf=await new GLTFLoader().loadAsync(SOURCES[kind]);
      model=gltf.scene; clips=gltf.animations||[];
      // Reject malformed/empty assets rather than reporting a false "ready" state.
      let meshCount=0, invalidTransform=false;
      model.traverse(o=>{
        if(o.isMesh) meshCount++;
        const q=o.quaternion;
        if(q && (![q.x,q.y,q.z,q.w].every(Number.isFinite) || q.lengthSq()<0.5)) invalidTransform=true;
      });
      if(!meshCount || invalidTransform) throw new Error(`Invalid ${kind} GLB model`);
    } catch (error) {
      console.warn(`Using built-in ${kind} character fallback:`, error);
      const generated=createProcedural(kind); model=generated.scene; clips=generated.animations;
    }
    model.position.set(x,0,0); model.rotation.y=yaw;
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}}); scene.add(model);
    const mixer=new THREE.AnimationMixer(model); mixers.push(mixer);
    const bones=findBones(model); actors[kind]={model,mixer,clips,bones};
    const clipBy=name=>clips.find(c=>c.name.toLowerCase().includes(name.toLowerCase()));
    for(const [suffix,clip] of [["Idle",clipBy("idle")],["Walk",clipBy("walk")]]) if(clip) actions[kind+suffix]=mixer.clipAction(clip);
    if(!actions[kind+"Idle"]) actions[kind+"Idle"]=mixer.clipAction(makeClip(kind+"Idle",bones,{hips:[[0,0,0,0],[1,.015,0,0],[2,0,0,0]],upperarm_l:[[0,0,0,0],[1,.025,0,0],[2,0,0,0]]},2));
    if(!actions[kind+"Walk"]) actions[kind+"Walk"]=mixer.clipAction(makeClip(kind+"Walk",bones,{upperleg_l:[[0,0,0,0],[.35,.48,0,0],[.7,0,0,0],[1.05,-.48,0,0],[1.4,0,0,0]],upperleg_r:[[0,0,0,0],[.35,-.48,0,0],[.7,0,0,0],[1.05,.48,0,0],[1.4,0,0,0]],upperarm_l:[[0,0,0,0],[.35,-.38,0,0],[.7,0,0,0],[1.05,.38,0,0],[1.4,0,0,0]],upperarm_r:[[0,0,0,0],[.35,.38,0,0],[.7,0,0,0],[1.05,-.38,0,0],[1.4,0,0,0]]},1.4));
    actions[kind+"Idle"].play();
  };
  function makeClip(name,bones,poses,duration=1.2){
    const tracks=[];
    const aliases={hips:["hips"],spine:["spine"],chest:["chest"],head:["head"],neck:["neck"],upperarm_l:["upperarm_l","leftarm"],upperarm_r:["upperarm_r","rightarm"],lowerarm_l:["lowerarm_l"],lowerarm_r:["lowerarm_r"],upperleg_l:["upperleg_l"],upperleg_r:["upperleg_r"],lowerleg_l:["lowerleg_l"],lowerleg_r:["lowerleg_r"]};
    for(const [part,frames] of Object.entries(poses)){const bn=aliases[part]?.find(n=>bones[n]);const bone=bn&&bones[bn];if(!bone)continue;const times=frames.map(f=>f[0]);const values=frames.flatMap(f=>new THREE.Quaternion().setFromEuler(new THREE.Euler(f[1],f[2],f[3])).toArray());tracks.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`,times,values));}
    return new THREE.AnimationClip(name,duration,tracks);
  }
  const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  const setStatus=s=>{if(status)status.textContent=s;};
  setStatus("Preparing 3D characters…");
  await Promise.all([loadActor("male",-.72,.12),loadActor("female",.72,-Math.PI+.12)]);
  const visibleActors = Object.values(actors).filter(actor => {
    let meshes=0; actor.model.traverse(o=>{if(o.isMesh) meshes++;}); return meshes>0;
  }).length;
  if(visibleActors !== 2) throw new Error("Both 3D characters could not be loaded.");
  setStatus("3D characters ready");
  host.querySelector(".real3d-loading")?.remove();
  for(const kind of ["male","female"]){const b=actors[kind].bones;const add=(n,p,d=1.2)=>{const c=makeClip(kind+n,b,p,d);actions[kind+n]=actors[kind].mixer.clipAction(c);};
    add("Kneel",{hips:[[0,0,0,0],[.55,.25,0,0],[1.1,.12,0,0]],spine:[[0,0,0,0],[.55,-.25,0,0],[1.1,-.08,0,0]],upperleg_l:[[0,0,0,0],[.55,1.0,0,.12],[1.1,.8,0,.1]],lowerleg_l:[[0,0,0,0],[.55,-1.25,0,0],[1.1,-1.1,0,0]],upperarm_r:[[0,0,0,0],[.55,-.65,0,-.35],[1.1,-.5,0,-.3]]});
    add("Stand",{hips:[[0,.12,0,0],[.8,0,0,0]],spine:[[0,-.08,0,0],[.8,0,0,0]],upperleg_l:[[0,.8,0,.1],[.8,0,0,0]],lowerleg_l:[[0,-1.1,0,0],[.8,0,0,0]]},.8);
    add("Embrace",{upperarm_l:[[0,0,0,0],[.7,-1.05,0,-.72],[1.4,-1.05,0,-.72]],upperarm_r:[[0,0,0,0],[.7,-1.05,0,.72],[1.4,-1.05,0,.72]],spine:[[0,0,0,0],[.7,-.12,0,0],[1.4,-.12,0,0]],head:[[0,0,0,0],[.7,.08,0,0],[1.4,.08,0,0]]},1.4);
    add("Kiss",{spine:[[0,-.12,0,0],[.8,-.2,0,0]],neck:[[0,0,0,0],[.8,.12,0,0]],head:[[0,0,0,0],[.8,.12,0,0]]},.8);
    add("Lift",{hips:[[0,0,0,0],[.55,-.08,0,0],[1.1,-.08,0,0]],upperarm_l:[[0,-1.05,0,-.8],[.55,-1.2,0,-.9],[1.1,-1.2,0,-.9]],upperarm_r:[[0,-1.05,0,.8],[.55,-1.2,0,.9],[1.1,-1.2,0,.9]]},1.1);
  }
  const play=(kind,name,loop=false)=>{const next=actions[kind+name];if(!next)return;Object.entries(actions).forEach(([k,a])=>{if(k.startsWith(kind)&&a!==next)a.fadeOut(.3);});next.reset().setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);next.clampWhenFinished=!loop;next.fadeIn(.35).play();};
  // Root-level lift movement for the second character; the mesh remains clothed and rigged.
  const femaleRootLift = new THREE.AnimationClip("FemaleLifted",1.1,[new THREE.VectorKeyframeTrack(".position",[0,.55,1.1],[.34,0,0,.34,.2,0,.34,.2,0])]);
  actions.femaleLifted = actors.female.mixer.clipAction(femaleRootLift);
  let last=performance.now();
  const tick=now=>{if(disposed)return;const dt=clamp((now-last)/1000,0,.05);last=now;mixers.forEach(m=>m.update(dt));renderer.render(scene,camera);animationFrame=requestAnimationFrame(tick);};animationFrame=requestAnimationFrame(tick);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const setWalk=async()=>{
    ["male","female"].forEach(k=>play(k,"Walk",true));
    const start=performance.now(),duration=1150;
    await new Promise(resolve=>{const move=now=>{const t=Math.min(1,(now-start)/duration),e=t*t*(3-2*t);actors.male.model.position.x=-.72+.38*e;actors.female.model.position.x=.72-.38*e;if(t<1)requestAnimationFrame(move);else resolve();};requestAnimationFrame(move);});
    ["male","female"].forEach(k=>play(k,"Idle",true));
  };
  return {actors,mixers,proposal(){actors.male.model.position.y=-.30;play("male","Kneel");play("female","Idle",true);},async yesSequence(){actors.male.model.position.y=0;play("male","Stand");await wait(850);await setWalk();play("male","Lift");actors.female.model.position.y=.24;actors.female.model.rotation.z=.10;play("female","Lifted");await wait(900);play("male","Embrace");play("female","Embrace");await wait(900);play("male","Kiss");play("female","Kiss");setStatus("A moment to remember ♥");},reset(){
    actors.male.model.position.set(-.72,0,0);actors.female.model.position.set(.72,0,0);actors.female.model.rotation.z=0;
    actors.male.model.rotation.y=.12;actors.female.model.rotation.y=-Math.PI+.12;
    Object.values(actions).forEach(a=>a.stop());actions.maleIdle.reset().fadeIn(.2).play();actions.femaleIdle.reset().fadeIn(.2).play();
    setStatus("3D characters ready");
  host.querySelector(".real3d-loading")?.remove();
  },dispose(){disposed=true;cancelAnimationFrame(animationFrame);ro.disconnect();mixers.forEach(m=>m.stopAllAction());renderer.dispose();renderer.domElement.remove();}};
}
