import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function createImmersiveRoom(host, photoUrls, proposalVideo, hugVideo, ledCopy = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111528);
  scene.fog = new THREE.Fog(0x111528, 12, 28);
  const camera = new THREE.PerspectiveCamera(43, 1, .1, 80);
  // Keep the viewer inside the room: the near/front wall is behind the camera,
  // otherwise it occludes the entire scene and looks like a blank dark panel.
  camera.position.set(0, 3.0, 4.2);
  camera.lookAt(0, 2.35, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute('aria-label', 'Interactive 3D romantic room');
  host.appendChild(renderer.domElement);

  const room = new THREE.Group(); scene.add(room);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x30263b, roughness: .82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcaa879, metalness: .55, roughness: .35 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x4a3545, roughness: .48, metalness: .12 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x211d30, roughness: .9, side: THREE.DoubleSide });
  const addBox = (w,h,d,mat,x,y,z,shadow=true) => { const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;room.add(m);return m; };
  // Four enclosed walls, floor, ceiling and architectural gold trim.
  addBox(12,.25,12,floorMat,0,-.14,0);
  addBox(12,.2,12,ceilingMat,0,5.15,0,false);
  addBox(12,5.2,.22,wallMat,0,2.5,-6);
  addBox(12,5.2,.22,wallMat,0,2.5,6);
  addBox(.22,5.2,12,wallMat,-6,2.5,0);
  addBox(.22,5.2,12,wallMat,6,2.5,0);
  for (const z of [-5.86,5.86]) { addBox(12,.09,.08,trimMat,0,.08,z,false); addBox(12,.09,.08,trimMat,0,4.95,z,false); }
  for (const x of [-5.86,5.86]) { addBox(.08,.09,12,trimMat,x,.08,0,false); addBox(.08,.09,12,trimMat,x,4.95,0,false); }
  // Ceiling coves and warm practical lights.
  const hemi = new THREE.HemisphereLight(0xffe5ed,0x211a32,1.55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffdfc2,2.4); key.position.set(-3,7,5); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.camera.left=-9;key.shadow.camera.right=9;key.shadow.camera.top=9;key.shadow.camera.bottom=-9;scene.add(key);
  const pink = new THREE.PointLight(0xff8fc1,34,15);pink.position.set(0,3.7,-3);scene.add(pink);
  for (const x of [-4.7,4.7]) { const lamp=new THREE.PointLight(0xffc88e,22,9);lamp.position.set(x,3.8,-1);scene.add(lamp); }
  // Wall sconces and decorative heart medallions.
  for (const [x,z,ry] of [[-4.9,-5.7,0],[4.9,-5.7,0],[-5.7,-2.7,Math.PI/2],[5.7,-2.7,-Math.PI/2]]) {
    const s=new THREE.Mesh(new THREE.SphereGeometry(.16,20,16),new THREE.MeshStandardMaterial({color:0xffd9a6,emissive:0xff9a57,emissiveIntensity:1.8}));s.position.set(x,3.35,z);s.rotation.y=ry;room.add(s);
    const halo=new THREE.PointLight(0xffb4c9,12,5);halo.position.set(x,3.35,z);scene.add(halo);
  }
  // A wall-mounted LED panel is placed INSIDE the room, just in front of the back wall.
  // The portrait video keeps its native 9:16 ratio; it is never rendered as a floating HTML player.
  const ledFrame=addBox(2.3,3.85,.2,trimMat,0,2.48,-5.68,false);
  const ledBacking=addBox(2.16,3.71,.035,new THREE.MeshStandardMaterial({color:0x070a15,metalness:.35,roughness:.24,emissive:0x101426,emissiveIntensity:.22}),0,2.48,-5.55,false);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.02,3.59),new THREE.MeshBasicMaterial({color:0x080b19}));
  screen.position.set(0,2.48,-5.515);room.add(screen);
  const makeVideoTexture = video => { video.crossOrigin='anonymous'; video.playsInline=true; video.muted=true; video.loop=false; const t=new THREE.VideoTexture(video);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;return t; };
  const proposalTexture=makeVideoTexture(proposalVideo), hugTexture=makeVideoTexture(hugVideo);
  // A designed museum title card is shown until the proposal video is played.
  const posterCanvas=document.createElement('canvas');posterCanvas.width=675;posterCanvas.height=1200;
  const posterCtx=posterCanvas.getContext('2d');
  const posterGradient=posterCtx.createLinearGradient(0,0,675,1200);posterGradient.addColorStop(0,'#172b57');posterGradient.addColorStop(.55,'#46243e');posterGradient.addColorStop(1,'#101a35');
  posterCtx.fillStyle=posterGradient;posterCtx.fillRect(0,0,675,1200);
  posterCtx.strokeStyle='#d6ad79';posterCtx.lineWidth=12;posterCtx.strokeRect(24,24,627,1152);
  posterCtx.textAlign='center';posterCtx.fillStyle='#f4c7d9';posterCtx.font='600 25px Arial';posterCtx.fillText('✦ OUR LITTLE UNIVERSE ✦',337,250);
  posterCtx.fillStyle='#fff8f0';posterCtx.font='bold 42px Arial';posterCtx.fillText('A ROOM FULL OF',337,490);posterCtx.fillText('BEAUTIFUL',337,555);posterCtx.fillText('MEMORIES',337,620);
  posterCtx.fillStyle='#f4c7d9';posterCtx.font='italic 25px Arial';posterCtx.fillText('Made with love, just for you',337,760);
  posterCtx.font='52px Arial';posterCtx.fillText('♥',337,900);
  const posterTexture=new THREE.CanvasTexture(posterCanvas);posterTexture.colorSpace=THREE.SRGBColorSpace;
  screen.material = new THREE.MeshBasicMaterial({map:posterTexture,toneMapped:false});
  // LED header: display the same question/name copy that appears in the proposal page.
  const ledCanvas=document.createElement('canvas'); ledCanvas.width=1024; ledCanvas.height=320;
  const ctx=ledCanvas.getContext('2d');
  const ledTexture=new THREE.CanvasTexture(ledCanvas); ledTexture.colorSpace=THREE.SRGBColorSpace;
  const drawLedCopy=()=>{
    const q=String(ledCopy.question||'WILL YOU MARRY ME?');
    const names=String(ledCopy.names||'A special moment');
    const subtitle=String(ledCopy.subtitle||'A lifetime of love starts here');
    ctx.clearRect(0,0,1024,320);ctx.fillStyle='#050916';ctx.fillRect(0,0,1024,320);
    const glow=ctx.createLinearGradient(0,0,1024,0);glow.addColorStop(0,'#f09abf');glow.addColorStop(.5,'#ffe0bb');glow.addColorStop(1,'#f09abf');
    ctx.fillStyle=glow;ctx.font='700 30px Arial';ctx.textAlign='center';ctx.fillText('✦  A SPECIAL QUESTION  ✦',512,48);
    ctx.fillStyle='#fff4f7';ctx.font='bold 76px Arial';
    const words=q.split(/\s+/);let lines=[''],line=0;for(const word of words){const test=(lines[line]+' '+word).trim();if(ctx.measureText(test).width>940&&lines[line]){lines.push(word);line++;}else lines[line]=test;}
    const shown=lines.slice(0,2);shown.forEach((value,i)=>ctx.fillText(value.toUpperCase(),512,145+i*76));
    ctx.fillStyle='#f6c8d9';ctx.font='italic 34px Arial';ctx.fillText(subtitle,512,282);
    ctx.fillStyle='#e9b8d0';ctx.font='30px Arial';ctx.fillText(names,512,304);ledTexture.needsUpdate=true;
  };
  drawLedCopy();
  const ledHeader=new THREE.Mesh(new THREE.PlaneGeometry(2.7,.84),new THREE.MeshBasicMaterial({map:ledTexture,toneMapped:false}));
  ledHeader.position.set(0,4.68,-5.505);room.add(ledHeader);
  const setVideo = which => {
    screen.material.map=which==='gallery'?posterTexture:(which==='hug'?hugTexture:proposalTexture);
    screen.material.needsUpdate=true;
  };

  // Frames: use every uploaded image, repeat only to fill a minimum of 12 frames.
  const photos=(Array.isArray(photoUrls)?photoUrls:[]).filter(Boolean);
  const frameCount=photos.length>=4?photos.length:12;
  const displayPhotos=Array.from({length:frameCount},(_,i)=>photos.length?photos[i%photos.length]:null);
  const textureLoader=new THREE.TextureLoader();
  const frameGroup=new THREE.Group();room.add(frameGroup);
  const framePositions=[];
  for(let i=0;i<frameCount;i++){
    const wall=i%4, idx=Math.floor(i/4), count=Math.ceil(frameCount/4);
    const u=(idx-(count-1)/2)*Math.min(2.0,8.5/Math.max(1,count-1));
    let pos,rot;
    if(wall===0){const side=idx%2===0?-4.35:4.35;const row=Math.floor(idx/2);pos=[side,row===0?2.45:4.05,-5.78];rot=[0,0,0];}
    if(wall===1){pos=[5.78,2.45,u*.7];rot=[0,-Math.PI/2,0];}
    if(wall===2){pos=[u,2.45,5.78];rot=[0,Math.PI,0];}
    if(wall===3){pos=[-5.78,2.45,u*.7];rot=[0,Math.PI/2,0];}
    const group=new THREE.Group();group.position.set(...pos);group.rotation.set(...rot);frameGroup.add(group);
    const back=new THREE.Mesh(new THREE.BoxGeometry(1.22,1.36,.09),new THREE.MeshStandardMaterial({color:0xd7b77e,metalness:.55,roughness:.38}));back.castShadow=true;group.add(back);
    const mat=new THREE.MeshBasicMaterial({color:0x49364a});
    const image=new THREE.Mesh(new THREE.PlaneGeometry(1.08,1.08),mat);image.position.z=.052;group.add(image);
    if(displayPhotos[i]) textureLoader.load(displayPhotos[i],tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());const aspect=(tex.image?.width||1)/(tex.image?.height||1);image.scale.set(aspect>=1?1:aspect,aspect>=1?1/aspect:1,1);mat.map=tex;mat.color.set(0xffffff);mat.needsUpdate=true;},undefined,err=>console.warn('Photo frame failed to load',err));
    const plaque=new THREE.Mesh(new THREE.BoxGeometry(.7,.09,.03),new THREE.MeshStandardMaterial({color:0xf0d8b6,roughness:.7}));plaque.position.set(0,-.61,.08);group.add(plaque);
    framePositions.push(group);
  }
  // Locally bundled animated characters add movement to the museum scene.
  const characterMixers=[];
  const characterWalks=[];
  const characterActors={};
  const characterGltf={};
  const gltfLoader=new GLTFLoader();
  const makeNameTag=(label)=>{
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=160;
    const c=canvas.getContext('2d');c.clearRect(0,0,640,160);
    c.fillStyle='rgba(8,16,38,.88)';c.beginPath();c.roundRect(12,12,616,136,52);c.fill();
    c.strokeStyle='#f1bfd4';c.lineWidth=5;c.stroke();
    c.fillStyle='#fff7fb';c.font='bold 54px Arial';c.textAlign='center';c.textBaseline='middle';
    let text=String(label||'').trim();while(c.measureText(text).width>560&&text.length>3)text=text.slice(0,-1);
    c.fillText(text,320,80);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));
    sprite.scale.set(1.25,.32,1);sprite.position.y=2.03;sprite.renderOrder=20;return sprite;
  };
  const makePoseAction=(mixer,model,name,poses,duration=1)=>{
    const bones={};model.traverse(node=>{if(node.isBone)bones[node.name.toLowerCase()]=node;});
    const tracks=[];
    for(const [boneName,frames] of Object.entries(poses)){
      const bone=bones[boneName.toLowerCase()];if(!bone)continue;
      const times=frames.map(frame=>frame[0]);
      const values=frames.flatMap(frame=>new THREE.Quaternion().setFromEuler(new THREE.Euler(frame[1],frame[2],frame[3])).toArray());
      tracks.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`,times,values));
    }
    if(!tracks.length)return null;
    return mixer.clipAction(new THREE.AnimationClip(name,duration,tracks));
  };
  const playPose=(actorState,action)=>{
    if(!actorState||!action)return;
    actorState.mixer.stopAllAction();
    action.reset().setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.fadeIn(.2).play();
  };
  const waitScene=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const loadCharacter=async (file,x,z,faceY,walkIn=false)=>{
    try {
      const gltf=await gltfLoader.loadAsync(`/models/${file}`);
      const actor=new THREE.Group();actor.position.set(walkIn?x*1.42:x,0,z);actor.rotation.y=faceY;room.add(actor);
      const model=gltf.scene;
      model.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
      const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
      const height=Math.max(.001,size.y);model.scale.setScalar(1.72/height);
      const scaledBounds=new THREE.Box3().setFromObject(model);model.position.y-=scaledBounds.min.y;
      actor.add(model);
      const nameParts=String(ledCopy.names||'').split(/\\s*♥\\s*/);
      const labelText=file.includes('man')?(nameParts[0]||'From'):(nameParts[1]||'To');
      actor.add(makeNameTag(labelText));
      const mixer=new THREE.AnimationMixer(model);characterMixers.push(mixer);
      const idle=gltf.animations?.find(a=>/idle/i.test(a.name))||gltf.animations?.[0];
      const walk=gltf.animations?.find(a=>/walk/i.test(a.name));
      const idleAction=idle?mixer.clipAction(idle):null;
      const walkAction=walk?mixer.clipAction(walk):null;
      if(walkIn&&walkAction){walkAction.play();characterWalks.push({actor,startX:actor.position.x,targetX:x,elapsed:0,walkAction,idleAction});}
      else idleAction?.play();
      const state={actor,model,mixer,idleAction,walkAction,baseX:x,baseY:0,baseZ:z};
      if(file.includes('man')){
        state.kneel=makePoseAction(mixer,model,'ProposalKneel',{
          hips:[[0,0,0,0],[.65,.10,0,0],[1.2,.08,0,0]],
          spine:[[0,0,0,0],[.65,-.24,0,0],[1.2,-.18,0,0]],
          upperleg_l:[[0,0,0,0],[.65,1.18,0,.08],[1.2,1.12,0,.08]],
          lowerleg_l:[[0,0,0,0],[.65,-1.35,0,0],[1.2,-1.28,0,0]],
          upperarm_r:[[0,0,0,0],[.65,-.72,0,-.48],[1.2,-.65,0,-.42]],
          lowerarm_r:[[0,0,0,0],[.65,-.55,0,-.15],[1.2,-.5,0,-.12]]
        },1.2);
        state.stand=makePoseAction(mixer,model,'ProposalStand',{
          hips:[[0,.08,0,0],[.8,0,0,0]],
          spine:[[0,-.18,0,0],[.8,0,0,0]],
          upperleg_l:[[0,1.12,0,.08],[.8,0,0,0]],
          lowerleg_l:[[0,-1.28,0,0],[.8,0,0,0]]
        },.8);
        state.lift=makePoseAction(mixer,model,'ProposalLift',{
          upperarm_l:[[0,0,0,0],[.55,-1.15,0,-.88],[1.1,-1.15,0,-.88]],
          upperarm_r:[[0,0,0,0],[.55,-1.15,0,.88],[1.1,-1.15,0,.88]],
          lowerarm_l:[[0,0,0,0],[.55,-.35,0,-.2],[1.1,-.35,0,-.2]],
          lowerarm_r:[[0,0,0,0],[.55,-.35,0,.2],[1.1,-.35,0,.2]],
          spine:[[0,0,0,0],[.55,-.08,0,0],[1.1,-.08,0,0]]
        },1.1);
        state.hug=makePoseAction(mixer,model,'ProposalHug',{
          upperarm_l:[[0,0,0,0],[.65,-1.0,0,-.72],[1.3,-1.0,0,-.72]],
          upperarm_r:[[0,0,0,0],[.65,-1.0,0,.72],[1.3,-1.0,0,.72]],
          spine:[[0,0,0,0],[.65,-.12,0,0],[1.3,-.12,0,0]]
        },1.3);
      } else {
        state.hug=makePoseAction(mixer,model,'PartnerHug',{
          upperarm_l:[[0,0,0,0],[.65,-1.0,0,-.72],[1.3,-1.0,0,-.72]],
          upperarm_r:[[0,0,0,0],[.65,-1.0,0,.72],[1.3,-1.0,0,.72]],
          spine:[[0,0,0,0],[.65,-.08,0,0],[1.3,-.08,0,0]]
        },1.3);
      }
      characterActors[file.includes('man')?'man':'woman']=state;
      return actor;
    } catch(error){console.warn(`Could not load ${file}`,error);return null;}
  };
  const charactersPromise=Promise.all([
    loadCharacter('casual-man.glb',-1.25,1.15,Math.PI*.28,true),
    loadCharacter('casual-woman.glb',1.25,1.15,-Math.PI*.28,true)
  ]);

  // Floating dust / warm bokeh.
  const dustGeo=new THREE.BufferGeometry();const dustN=110;const dustPos=new Float32Array(dustN*3);for(let i=0;i<dustN;i++){dustPos[i*3]=(Math.random()-.5)*10;dustPos[i*3+1]=Math.random()*4.6+.2;dustPos[i*3+2]=(Math.random()-.5)*10;}dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xffd7e6,size:.025,transparent:true,opacity:.7}));room.add(dust);

  let raf=0,disposed=false,spin=false,last=performance.now(),tourTimer=null;
  const target=new THREE.Vector3(0,2.35,0);let yaw=0,pitch=-.04,radius=4.65,dragging=false,lastX=0,lastY=0;
  const updateCamera=()=>{pitch=THREE.MathUtils.clamp(pitch,-.42,.42);radius=THREE.MathUtils.clamp(radius,3.25,5.15);camera.position.set(target.x+Math.sin(yaw)*Math.cos(pitch)*radius,target.y+Math.sin(pitch)*radius,target.z+Math.cos(yaw)*Math.cos(pitch)*radius);camera.lookAt(target);};
  updateCamera();
  const onPointerDown=e=>{dragging=true;if(spin){spin=false;host.dispatchEvent(new CustomEvent('roomspinchange',{detail:{spinning:false}}));}lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture?.(e.pointerId);};
  const onPointerMove=e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.005;pitch+=dy*.004;updateCamera();};
  const onPointerUp=()=>{dragging=false;};
  const onWheel=e=>{e.preventDefault();radius=THREE.MathUtils.clamp(radius+Math.sign(e.deltaY)*.25,3.25,5.15);updateCamera();};
  renderer.domElement.style.touchAction='none';renderer.domElement.addEventListener('pointerdown',onPointerDown);renderer.domElement.addEventListener('pointermove',onPointerMove);renderer.domElement.addEventListener('pointerup',onPointerUp);renderer.domElement.addEventListener('pointercancel',onPointerUp);renderer.domElement.addEventListener('wheel',onWheel,{passive:false});
  const resize=()=>{const rect=host.getBoundingClientRect();const w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
  const ro=new ResizeObserver(resize);ro.observe(host);resize();
  const tick=now=>{if(disposed)return;const dt=Math.min(.05,(now-last)/1000);last=now;if(spin){yaw+=dt*.17;updateCamera();}for(const mixer of characterMixers)mixer.update(dt);for(let i=characterWalks.length-1;i>=0;i--){const w=characterWalks[i];w.elapsed+=dt;const t=Math.min(1,w.elapsed/1.5);w.actor.position.x=w.startX+(w.targetX-w.startX)*(1-Math.pow(1-t,3));if(t>=1){w.walkAction.crossFadeTo(w.idleAction,.65,false);w.idleAction.reset().play();characterWalks.splice(i,1);}}dust.rotation.y+=dt*.012;renderer.render(scene,camera);raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);
  await charactersPromise;
  return {setVideo,playTour(){spin=true;clearTimeout(tourTimer);},
    async playProposal(){
      spin=false;
      const man=characterActors.man,woman=characterActors.woman;
      if(man){man.actor.position.y=0;man.actor.position.x=man.baseX;playPose(man,man.kneel);}
      if(woman){woman.actor.position.y=0;woman.actor.position.x=woman.baseX;woman.mixer.stopAllAction();woman.idleAction?.reset().play();}
    },
    async playYes(){
      spin=false;
      const man=characterActors.man,woman=characterActors.woman;
      if(man){playPose(man,man.stand);await waitScene(750);man.actor.position.x=0.35;}
      if(woman){woman.actor.position.x=0.9;}
      await waitScene(450);
      if(man)playPose(man,man.lift);
      if(woman){woman.actor.position.y=.62;woman.actor.rotation.z=.12;}
      await waitScene(650);
      if(man)playPose(man,man.hug);
      if(woman)playPose(woman,woman.hug);
      await waitScene(350);
    },
    resetStory(){
      const man=characterActors.man,woman=characterActors.woman;
      for(const state of [man,woman])if(state){state.actor.position.set(state.baseX,0,state.baseZ);state.actor.rotation.z=0;state.mixer.stopAllAction();state.idleAction?.reset().fadeIn(.25).play();}
    },
    stopTour(){spin=false;},toggleSpin(){spin=!spin;return spin;},zoomIn(){radius=Math.max(3.25,radius-.3);updateCamera();},zoomOut(){radius=Math.min(5.15,radius+.3);updateCamera();},dispose(){disposed=true;clearTimeout(tourTimer);cancelAnimationFrame(raf);ro.disconnect();renderer.domElement.removeEventListener('pointerdown',onPointerDown);renderer.domElement.removeEventListener('pointermove',onPointerMove);renderer.domElement.removeEventListener('pointerup',onPointerUp);renderer.domElement.removeEventListener('pointercancel',onPointerUp);renderer.domElement.removeEventListener('wheel',onWheel);proposalTexture.dispose();hugTexture.dispose();posterTexture.dispose();ledTexture.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(m.map&&m.map!==proposalTexture&&m.map!==hugTexture&&m.map!==posterTexture&&m.map!==ledTexture)m.map.dispose();m.dispose();}}});renderer.dispose();renderer.domElement.remove();}};
}
