const slug = location.pathname.split('/').filter(Boolean).pop();
const root = document.getElementById('surpriseRoot');
let roomTourTimer = null;

fetch((window.SURPRISEX_API_BASE||'').replace(/\/$/,'') + '/api/surprises/' + encodeURIComponent(slug))
  .then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'This surprise is unavailable.');
    return data;
  })
  .then(renderMuseum)
  .catch(error => {
    root.innerHTML = `<section class="museum-stage stage-door"><div class="door-copy"><span class="eyebrow">SURPRISEX</span><h1>Surprise <em>not found</em></h1><p>${escapeHtml(error.message)}</p><a class="museum-btn" href="/">Create your own</a></div></section>`;
  });

function renderMuseum(s) {
  const is3D = s.mode === '3d' || s.template === 'museum-3d' || String(s.template||'').endsWith('-3d');
  const experience = getExperience(s);
  if (!is3D) { renderSignatureCard(s, experience); return; }
  if (experience !== 'proposal') { renderImmersiveTemplate(s, experience); return; }
  const photos = [s.photos?.first, s.photos?.second, ...(s.photos?.gallery || [])].filter(Boolean).slice(0, 16);
  const name1 = escapeHtml(s.names?.first || 'Someone');
  const name2 = escapeHtml(s.names?.second || 'you');
  const question = escapeHtml(s.settings?.question || 'Will you marry me?');
  document.title = `A surprise for ${s.names?.second || 'you'} | SurpriseX`;
  root.className = 'museum-root';
  root.innerHTML = `
    <header class="museum-top"><span>✦ OUR LITTLE UNIVERSE</span><span>AN EXPERIENCE MADE FOR YOU</span></header>
    <section class="museum-stage stage-door" id="doorStage">
      <div class="door-copy"><span class="eyebrow">A PRIVATE EXHIBITION</span><h1>Our <em>Museum</em></h1><p>A collection of moments, made by ${name1} for ${name2}.</p><button class="museum-btn" id="openDoor">Open the Door <b>↗</b></button></div>
      <div class="door-architecture" aria-label="Museum entrance"><div class="door-frame"><div class="door-glow"></div><div class="door-leaf left"><span>✦</span><small>OUR STORY</small></div><div class="door-leaf right"><span>♡</span><small>ENTER</small></div><div class="door-handle left-handle"></div><div class="door-handle right-handle"></div></div><div class="door-step step-one"></div><div class="door-step step-two"></div></div>
    </section>
    <section class="museum-stage stage-gallery hidden" id="galleryStage">
      <div class="gallery-heading"><span class="eyebrow">CHAPTER 01 · OUR LITTLE UNIVERSE</span><h2>Our beautiful memories</h2><p>Every picture holds a little piece of us.</p></div>
      <div class="room-viewport" id="roomViewport"><div id="immersiveRoom" class="immersive-room"><p class="room-loading">Preparing your romantic room…</p></div><div class="room-zoom-controls"><button type="button" id="roomSpinToggle" aria-label="Pause camera rotation">Ⅱ Stop rotation</button><button type="button" id="roomZoomIn" aria-label="Zoom in">＋</button><button type="button" id="roomZoomOut" aria-label="Zoom out">−</button></div><div class="character-speech boy-speech hidden" id="boySpeech">${question}</div><div class="character-speech girl-speech hidden" id="girlSpeech">YES! ❤️</div></div>
      <div class="gallery-controls"><button class="museum-btn secondary" id="rotateRoom">↻ 360° View</button><span id="galleryHint">Look around — your memories are all around you.</span><button class="museum-btn" id="toProposal">There is one more thing <b>→</b></button></div>
    </section>
    <section class="museum-stage stage-proposal hidden" id="proposalStage">
      <div class="proposal-video-wrap hidden" id="proposalVideoWrap">
        <video class="story-video" id="proposalVideo" playsinline muted preload="auto" aria-label="Romantic proposal animation">
          <source src="/videos/proposal.mp4" type="video/mp4">
        </video>
        <video class="story-video hidden" id="yesHugVideo" playsinline muted preload="auto" aria-label="Romantic acceptance and ring animation">
          <source src="/videos/yes-hug.mp4" type="video/mp4">
        </video>
        <p class="video-status hidden" id="videoStatus" role="status" aria-live="polite">A special moment is waiting…</p>
      </div>
      <div class="proposal-actions"><button class="museum-btn yes-btn" id="yesBtn" disabled>YES! ♡</button><button class="museum-btn secondary" id="notYetBtn">NO 💔</button></div>
    </section>
    <section class="museum-stage stage-final hidden" id="finalStage"><div class="final-card"><div class="final-confetti">✦　♡　✧　♡　✦</div><div class="final-heart">♥</div><span class="eyebrow">A NEW CHAPTER BEGINS</span><h1>Congratulations!</h1><p class="final-message">${escapeHtml(s.message || "You just made this moment magical. Here's to a lifetime of love, laughter and beautiful memories.")}</p><div class="final-names">${name1} <i>♥</i> ${name2}</div><div class="feedback-box"><span>How did this surprise make you feel?</span><div class="feedback-options"><button data-feeling="Loved">🥰 Loved</button><button data-feeling="Happy">💖 Happy</button><button data-feeling="Speechless">✨ Speechless</button></div><p id="feedbackThanks" aria-live="polite"></p></div><button class="museum-btn restart-btn" id="restartStory">↻ Restart Story</button><a class="museum-btn create-own-btn" href="/" aria-label="Create your own SurpriseX experience">✦ Create Your Own Experience</a></div></section>
    <footer class="museum-footer">MADE WITH LOVE BY ${name1} · SURPRISEX</footer>`;

  const $ = id => document.getElementById(id);
  let room3d = null;
  const roomViewport = $("roomViewport");
  roomViewport.addEventListener('roomspinchange', event => { if (event.detail?.spinning === false) { $('roomSpinToggle').textContent = '▶ Resume rotation'; $('galleryHint').textContent = 'Rotation paused. Drag to choose any angle and explore the photos.'; } });
  const proposalVideo = $("proposalVideo");
  const yesHugVideo = $("yesHugVideo");
  let roomInitPromise = null;
  async function ensureRoom3D() {
    if (room3d) return room3d;
    if (roomInitPromise) return roomInitPromise;
    roomInitPromise = (async () => {
      try {
        // Initialize only after the gallery is visible. Initializing while its
        // parent has display:none can create a 1x1 WebGL canvas on some browsers.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const mod = await import("/immersive-room.mjs");
        room3d = await mod.createImmersiveRoom($("immersiveRoom"), photos, proposalVideo, yesHugVideo, { question: s.settings?.question || "Will you marry me?", names: `${s.names?.first || "Someone"} ♥ ${s.names?.second || "you"}`, subtitle: "A lifetime of memories · Make every tomorrow beautiful" });
        $("immersiveRoom").querySelector(".room-loading")?.remove();
        return room3d;
      } catch (error) {
        console.error("3D room initialization failed:", error);
        $("immersiveRoom").innerHTML = '<p class="room-loading">The 3D room could not start. Check WebGL support and reload this page.</p>';
        roomInitPromise = null;
        throw error;
      }
    })();
    return roomInitPromise;
  }
  $('openDoor').onclick = () => {
    $('openDoor').disabled = true;
    $('doorStage').classList.add('door-opening');
    setTimeout(() => {
      $('doorStage').classList.add('hidden');
      $('galleryStage').classList.remove('hidden');
      $('galleryStage').classList.add('stage-enter');
      ensureRoom3D().then(() => startRoomTour()).catch(() => {
        $('galleryHint').textContent = 'The room could not load. Please reload and check WebGL/browser support.';
      });
    }, 1250);
  };
  function startRoomTour() {
    room3d?.playTour();
    $('roomSpinToggle').textContent = 'Ⅱ Stop rotation';
    $('galleryHint').textContent = 'The room is slowly rotating. Stop anytime to explore the photos from that angle.';
    clearTimeout(roomTourTimer);
  }
  $('rotateRoom').onclick = () => { clearTimeout(roomTourTimer); startRoomTour(); };
  $('roomSpinToggle').onclick = () => { const active = room3d?.toggleSpin() || false; $('roomSpinToggle').textContent = active ? 'Ⅱ Stop rotation' : '▶ Resume rotation'; $('galleryHint').textContent = active ? 'Slow rotation is on — stop whenever you like.' : 'Rotation stopped. Drag the room to choose any angle and view the memories.'; clearTimeout(roomTourTimer); };
  $('roomZoomIn').onclick = () => room3d?.zoomIn();
  $('roomZoomOut').onclick = () => room3d?.zoomOut();
  let finalTransitionStarted = false;
  let noClickCount = 0;
  const playVideo = async video => {
    video.pause();
    video.currentTime = 0;
    try {
      await video.play();
      return true;
    } catch (error) {
      console.error('Story video playback failed:', error);
      $('videoStatus').textContent = 'Video playback was blocked. Tap YES to continue the story.';
      return false;
    }
  };
  const enterFinalCelebration = () => {
    if (finalTransitionStarted) return;
    finalTransitionStarted = true;
    $('proposalStage').classList.add('hidden');
    $('finalStage').classList.remove('hidden');
    $('finalStage').classList.add('stage-enter');
    confetti();
  };
  proposalVideo.addEventListener('canplay', () => {
    $('yesBtn').disabled = false;
    $('videoStatus').textContent = 'The question is yours to answer…';
  }, { once: true });
  proposalVideo.addEventListener('ended', () => {
    proposalVideo.pause();
    $('videoStatus').textContent = 'Will you say yes? ♥'; $('boySpeech').classList.add('hidden');
  });
  yesHugVideo.addEventListener('ended', () => {
    yesHugVideo.pause(); $('girlSpeech').classList.add('hidden');
    enterFinalCelebration();
  });
  proposalVideo.addEventListener('error', () => {
    $('videoStatus').textContent = 'Proposal video could not load. You can still continue with YES.';
    $('yesBtn').disabled = false;
  });
  yesHugVideo.addEventListener('error', () => {
    $('videoStatus').textContent = 'The hug video could not load. Opening your celebration…';
    setTimeout(enterFinalCelebration, 900);
  });
  $('toProposal').onclick = async () => {
    $('galleryStage').classList.add('hidden');
    $('proposalStage').classList.remove('hidden');
    $('proposalStage').insertBefore(roomViewport, $('proposalStage').querySelector('.proposal-actions'));
    roomViewport.classList.add('proposal-room-viewport');
    await ensureRoom3D().catch(() => null);
    room3d?.stopTour();
    room3d?.setVideo('proposal');
    room3d?.playProposal?.();
    $('proposalStage').classList.add('stage-enter');
    finalTransitionStarted = false;
    $('yesBtn').disabled = true;
    $('yesBtn').textContent = 'YES! ♡';
    $('notYetBtn').disabled = false;
    noClickCount = 0;
    $('yesBtn').style.transform = 'scale(1)';
    $('yesBtn').style.zIndex = '2';
    $('notYetBtn').classList.remove('hidden');
    $('videoStatus').textContent = 'A special moment is waiting…';
    $('boySpeech').textContent = s.settings?.question || 'Will you marry me?'; $('boySpeech').classList.remove('hidden'); $('girlSpeech').classList.add('hidden');
    $('proposalVideoWrap').classList.remove('hidden');
    await playVideo(proposalVideo);
    $('yesBtn').disabled = false;
  };
  $('notYetBtn').onclick = () => {
    if (noClickCount >= 3) return;
    noClickCount += 1;
    const scale = [1.35, 1.8, 2.35][noClickCount - 1];
    $('yesBtn').style.transform = `scale(${scale})`;
    $('yesBtn').style.zIndex = '5';
    $('yesBtn').style.transition = 'transform 350ms cubic-bezier(.2,.8,.2,1)';
    $('notYetBtn').textContent = noClickCount === 3 ? 'No more NO ♡' : 'Are you sure? 💗';
    $('notYetBtn').classList.add('gentle-pulse');
    if (noClickCount === 3) {
      $('notYetBtn').classList.add('hidden');
      $('videoStatus').textContent = 'Only one answer remains… YES? ♥';
    }
  };
  $('yesBtn').onclick = async () => {
    $('yesBtn').disabled = true;
    $('notYetBtn').disabled = true;
    $('notYetBtn').classList.add('hidden');
    $('yesBtn').style.transform = 'scale(1)';
    $('yesBtn').textContent = 'A beautiful moment… ♥';
    proposalVideo.pause();
    $('videoStatus').textContent = 'A little happiness is on its way…';
    $('girlSpeech').textContent = 'YES! ❤️'; $('girlSpeech').classList.remove('hidden'); $('boySpeech').classList.add('hidden'); clearTimeout(window.sxGirlSpeechTimer); window.sxGirlSpeechTimer = setTimeout(() => $('girlSpeech').classList.add('hidden'), 1900);
    yesHugVideo.classList.remove('hidden');
    proposalVideo.classList.add('hidden');
    room3d?.setVideo('hug');
    const sceneAnimation = room3d?.playYes?.();
    const played = await playVideo(yesHugVideo);
    if (sceneAnimation) await sceneAnimation;
    if (!played) {
      $('videoStatus').textContent = 'Continuing to your celebration…';
      setTimeout(enterFinalCelebration, 900);
    }
  };
  $('restartStory').onclick = () => {
    clearTimeout(roomTourTimer);
    ['galleryStage', 'proposalStage', 'finalStage'].forEach(id => $(id).classList.add('hidden'));
    $('doorStage').classList.remove('hidden', 'door-opening');
    $('galleryStage').insertBefore(roomViewport, $('galleryStage').querySelector('.gallery-controls'));
    roomViewport.classList.remove('proposal-room-viewport');
    room3d?.setVideo('gallery'); room3d?.stopTour(); room3d?.resetStory?.();
    $('doorStage').classList.add('stage-enter');
    $('openDoor').disabled = false;
    $('galleryHint').textContent = 'Look around — your memories are all around you.';
    $('yesBtn').disabled = true; $('yesBtn').textContent = 'YES! ♡';
    $('notYetBtn').disabled = false; $('notYetBtn').textContent = 'NO 💔';
    $('notYetBtn').classList.remove('gentle-pulse', 'hidden');
    noClickCount = 0; $('yesBtn').style.transform = 'scale(1)'; $('yesBtn').style.zIndex = '2';
    finalTransitionStarted = false;
    proposalVideo.pause(); yesHugVideo.pause();
    proposalVideo.currentTime = 0; yesHugVideo.currentTime = 0;
    proposalVideo.classList.remove('hidden'); yesHugVideo.classList.add('hidden');
    $('videoStatus').textContent = 'A special moment is waiting…'; $('boySpeech').classList.add('hidden'); $('girlSpeech').classList.add('hidden'); $('proposalVideoWrap').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  window.addEventListener('pagehide', () => room3d?.dispose(), { once: true });
  document.querySelectorAll('.feedback-options button').forEach(button => button.onclick = () => {
    $('feedbackThanks').textContent = `Thank you for sharing — ${button.dataset.feeling.toLowerCase()} is the best feeling! ♥`;
    document.querySelectorAll('.feedback-options button').forEach(item => item.classList.toggle('chosen', item === button));
  });
}


const EXPERIENCE_META = {
 birthday:{emoji:'🎂',title:'A Day Made for You',kicker:'BIRTHDAY CELEBRATION',headline:'Make a wish. Make it magical.',action:'Light the candles',palette:['#ffbd59','#ef668d','#713d87'],copy:'Today the universe celebrates the wonderful person you are.'},
 anniversary:{emoji:'💞',title:'Our Forever Story',kicker:'AN ANNIVERSARY LOVE NOTE',headline:'Every year, more in love.',action:'Open our memories',palette:['#f7a6bd','#8e456e','#39274e'],copy:'One more chapter. A thousand more reasons to choose you.'},
 friendship:{emoji:'🫶',title:'Best Friends, Always',kicker:'A NOTE FOR MY PERSON',headline:'Life is better with you.',action:'Unlock our friendship',palette:['#f9c86b','#54b7a5','#304b68'],copy:'Thanks for every laugh, every secret and every unforgettable day.'},
 memories:{emoji:'📸',title:'A Little Time Capsule',kicker:'OUR MEMORY LANE',headline:'Some moments stay forever.',action:'Open the time capsule',palette:['#9bc9e8','#8b78bd','#35466e'],copy:'A collection of little moments that mean the whole world.'},
 letter:{emoji:'💌',title:'A Letter From the Heart',kicker:'SEALED WITH LOVE',headline:'Words I wanted you to keep.',action:'Unseal your letter',palette:['#f6c9ad','#bd7d83','#744e70'],copy:'Some feelings deserve more than a message. They deserve a keepsake.'},
 gift:{emoji:'🎁',title:'A Gift Just for You',kicker:'A LITTLE SOMETHING',headline:'There is a surprise inside.',action:'Unwrap your surprise',palette:['#f6c35f','#d85c76','#6a3e75'],copy:'No occasion needed. You deserve a little magic today.'},
 invitation:{emoji:'✨',title:'You Are Invited',kicker:'SAVE THE SPECIAL DATE',headline:'A moment worth celebrating.',action:'Accept the invitation',palette:['#9bd9d1','#6088b8','#373e68'],copy:'It would not be the same without you there.'},
 question:{emoji:'💬',title:'One Little Question',kicker:'JUST BETWEEN US',headline:'Can I ask you something?',action:'Reveal the question',palette:['#f5a5c8','#8c73c9','#3e376e'],copy:'I have been waiting for the perfect way to ask.'},
 'just-because':{emoji:'🌷',title:'Just Because You Matter',kicker:'NO REASON. JUST YOU.',headline:'You make ordinary days special.',action:'Open your little joy',palette:['#b4d99a','#e7a9bc','#5d6d75'],copy:'No birthday. No anniversary. Just a reminder that you are loved.'}
};
function getExperience(s){let id=String(s.template||'').replace(/-(normal|3d)$/,'');if(id==='make-a-wish')return'birthday';if(id==='rose-garden')return'anniversary';if(id==='best-friend')return'friendship';if(id==='memory-lane')return'memories';if(id==='open-when-ready')return'letter';if(id==='museum'||id==='love-proposal')return'proposal';if(id==='digital-invitation')return'invitation';if(id==='ask-a-question')return'question';if(id==='love-letter')return'letter';if(id==='gift-surprise')return'gift';return id||'proposal'}
function renderSignatureCard(s,key){const m=EXPERIENCE_META[key]||EXPERIENCE_META['just-because'];const photos=[s.photos?.first,s.photos?.second,...(s.photos?.gallery||[])].filter(Boolean);root.className='signature-root '+key;root.innerHTML=`<style>${signatureCss(m)}</style><main class="signature-card"><div class="signature-orbit">${m.emoji}</div><span class="sig-kicker">${m.kicker}</span><h1>${m.title}</h1><h2>${escapeHtml(s.names?.first||'Someone')} <i>♥</i> ${escapeHtml(s.names?.second||'you')}</h2><div class="sig-photo">${photos[0]?`<img src="${escapeAttr(photos[0])}" alt="A special memory">`:`<span>${m.emoji}</span>`}</div><h3>${m.headline}</h3><p>${escapeHtml(s.message||m.copy)}</p><button id="sigReveal">${m.action} ✦</button><div class="sig-reveal" id="sigMessage" hidden>${experienceReveal(s,key,m)}</div><div class="sig-gallery">${photos.slice(1,7).map(x=>`<img src="${escapeAttr(x)}" alt="Memory" loading="lazy">`).join('')}</div><footer>MADE WITH LOVE · SURPRISEX<br><a href="/" class="sig-create-link">✦ Create Your Own Experience</a></footer></main>`;bindExperienceInteraction(key,'sigReveal','sigMessage');}
function renderImmersiveTemplate(s,key){const m=EXPERIENCE_META[key]||EXPERIENCE_META['just-because'];const photos=[s.photos?.first,s.photos?.second,...(s.photos?.gallery||[])].filter(Boolean);const a=escapeHtml(s.names?.first||'Someone'),b=escapeHtml(s.names?.second||'you');document.title=`${m.title} · SurpriseX`;root.className='immersive-template '+key;root.innerHTML=`<style>${signatureCss(m)}.immersive-template{min-height:100vh;display:grid;place-items:center;padding:22px;perspective:1200px;background:radial-gradient(ellipse at 50% 20%,${m.palette[1]},#10152d 72%)}.immersive-shell{width:min(920px,100%);min-height:680px;position:relative;overflow:hidden;border:1px solid #ffffff45;border-radius:28px;background:linear-gradient(145deg,${m.palette[2]}dd,${m.palette[1]}99);box-shadow:0 45px 120px #0009;transform-style:preserve-3d;padding:clamp(25px,6vw,65px);text-align:center}.immersive-shell:before,.immersive-shell:after{content:'';position:absolute;width:240px;height:240px;border:1px solid #ffffff40;border-radius:50%;transform:translateZ(-70px);box-shadow:0 0 0 35px #ffffff08,0 0 0 70px #ffffff05;pointer-events:none}.immersive-shell:before{top:-100px;left:-70px}.immersive-shell:after{right:-90px;bottom:-120px}.immersive-object{font-size:clamp(75px,12vw,125px);filter:drop-shadow(0 20px 20px #0006);animation:floatObj 4s ease-in-out infinite;transform:translateZ(65px)}.immersive-shell h1{font:800 clamp(38px,7vw,72px)/1.02 Outfit;margin:18px auto;max-width:700px;text-shadow:0 8px 35px #0005;transform:translateZ(48px)}.immersive-shell h2{font:500 18px Outfit;color:#fffde9}.immersive-shell p{max-width:600px;margin:18px auto 25px;color:#fffde9;line-height:1.8}.immersive-shell button{border:1px solid #ffffff70;border-radius:999px;padding:15px 25px;background:#ffffffed;color:#352747;font-weight:800;box-shadow:0 12px 35px #0004;transform:translateZ(55px)}.immersive-shell button:hover{transform:translateZ(75px) scale(1.04)}.immersive-photos{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:30px auto}.immersive-photos img{width:clamp(75px,15vw,125px);height:clamp(75px,15vw,125px);object-fit:cover;border:5px solid #ffffffd9;border-radius:16px;box-shadow:0 18px 30px #0006;transform:rotate(var(--r)) translateZ(35px)}.immersive-reveal{margin:25px auto;padding:24px;max-width:620px;background:#ffffff20;border:1px solid #ffffff40;border-radius:18px;backdrop-filter:blur(10px);line-height:1.8}.immersive-reveal[hidden]{display:none}@keyframes floatObj{50%{transform:translateY(-16px) rotateY(12deg) translateZ(65px)}}@media(max-width:600px){.immersive-shell{min-height:620px;padding:35px 20px}.immersive-template{padding:10px}}</style><main class="immersive-shell"><div class="immersive-object">${m.emoji}</div><span class="sig-kicker">${m.kicker} · 3D EXPERIENCE</span><h1>${m.title}</h1><h2>${a} <i>♥</i> ${b}</h2><p>${m.headline}</p><div class="immersive-photos">${photos.slice(0,5).map((x,i)=>`<img style="--r:${[-5,3,-2,5,-4][i]}deg" src="${escapeAttr(x)}" alt="A special memory">`).join('')}</div><button id="immersiveReveal">${m.action} ✦</button><div class="immersive-reveal" id="immersiveMessage" hidden>${experienceReveal(s,key,m)}<br><strong>${a} ♥ ${b}</strong></div><p class="sig-foot">MADE WITH LOVE · SURPRISEX<br><a href="/" class="sig-create-link">✦ Create Your Own Experience</a></p></main>`;bindExperienceInteraction(key,'immersiveReveal','immersiveMessage');}
function experienceReveal(s,key,m){const msg=escapeHtml(s.message||m.copy);if(key==='question')return `<h2>${escapeHtml(s.settings?.question||'Will you make this moment unforgettable?')}</h2><button class="answer-choice" data-answer="Yes">YES 💖</button> <button class="answer-choice" data-answer="Absolutely">ABSOLUTELY ✨</button><p class="answer-result" aria-live="polite"></p>`;if(key==='invitation')return `<h2>${msg}</h2><button class="answer-choice" data-answer="Accepted">I'LL BE THERE ✨</button><button class="answer-choice" data-answer="Maybe">LET ME CHECK 💌</button><p class="answer-result" aria-live="polite"></p>`;if(key==='birthday')return `<h2>🎂 Make a wish!</h2><p>${msg}</p><button class="answer-choice" data-answer="Wish made">I MADE A WISH ✨</button><p class="answer-result" aria-live="polite"></p>`;if(key==='gift')return `<h2>🎁 Surprise unlocked!</h2><p>${msg}</p><p class="answer-result">This little gift comes with a big hug. ♥</p>`;if(key==='anniversary')return `<h2>Our little timeline</h2><p>First hello · First laugh · A thousand memories · Forever to go.</p><p>${msg}</p>`;if(key==='friendship')return `<h2>Friendship badges unlocked</h2><p>Partner in crime ✦ Keeper of secrets ✦ Forever friend</p><p>${msg}</p>`;if(key==='memories')return `<h2>Memory capsule opened</h2><p>Every photo is a chapter. Every chapter is ours.</p><p>${msg}</p>`;if(key==='letter')return `<h2>Dear you,</h2><p>${msg}</p><p>Always with love. ♥</p>`;return `<h2>A little reminder</h2><p>${msg}</p>`}
function bindExperienceInteraction(key,buttonId,revealId){const trigger=document.getElementById(buttonId),panel=document.getElementById(revealId);trigger.onclick=()=>{panel.hidden=false;trigger.textContent=key==='birthday'?'Wish sent ♥':key==='gift'?'Gift opened ♥':key==='letter'?'Letter opened ♥':'This moment is yours ♥';if(key==='birthday'){for(let i=0;i<22;i++){const bit=document.createElement('i');bit.textContent=['✦','🎉','♥','✨'][i%4];bit.style.cssText=`position:fixed;z-index:99;left:${Math.random()*100}vw;top:-25px;font-size:${14+Math.random()*18}px;animation:sxFall ${2+Math.random()*2}s linear forwards;pointer-events:none`;document.body.append(bit);setTimeout(()=>bit.remove(),4200)}}panel.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{panel.querySelector('.answer-result').textContent=b.dataset.answer==='Maybe'?'No pressure — your seat is waiting. ♥':`A beautiful answer: ${b.dataset.answer}! ♥`;panel.querySelectorAll('[data-answer]').forEach(x=>x.disabled=true)})}}
function signatureCss(m){return `@keyframes sxFall{to{transform:translateY(110vh) rotate(540deg);opacity:0}}@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700&family=Outfit:wght@400;600;700;800&display=swap');.signature-root{min-height:100vh;display:grid;place-items:center;padding:22px;background:radial-gradient(circle at 50% 10%,${m.palette[1]},#10152d 75%);font-family:'DM Sans',sans-serif;color:white}.signature-card{width:min(720px,100%);padding:clamp(25px,6vw,58px);text-align:center;border:1px solid #ffffff35;border-radius:26px;background:linear-gradient(145deg,${m.palette[2]}e8,${m.palette[1]}b8);box-shadow:0 30px 90px #0007}.signature-card h1{font:800 clamp(38px,7vw,65px)/1.05 Outfit;margin:15px 0}.signature-card h2{font:500 18px Outfit}.signature-card h2 i{color:#ffe2a1}.sig-kicker{font-size:10px;letter-spacing:3px;font-weight:800;color:#fff1cf}.signature-orbit{font-size:72px;filter:drop-shadow(0 10px 15px #0005);margin-bottom:15px}.sig-photo{width:min(240px,65vw);height:min(240px,65vw);margin:25px auto;border-radius:28px;overflow:hidden;border:7px solid #ffffffc9;box-shadow:0 20px 50px #0005;display:grid;place-items:center;background:#ffffff20;font-size:85px}.sig-photo img{width:100%;height:100%;object-fit:cover}.signature-card h3{font:700 23px Outfit}.signature-card p{line-height:1.8;color:#fff2e7}.signature-card button{border:0;border-radius:999px;padding:14px 23px;background:#fff;color:#382943;font-weight:800}.sig-reveal{margin:20px auto;padding:20px;border:1px solid #ffffff50;border-radius:16px;background:#ffffff20;line-height:1.8}.sig-reveal[hidden]{display:none}.sig-gallery{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:24px}.sig-gallery img{width:75px;height:75px;object-fit:cover;border:3px solid white;border-radius:12px}.signature-card footer{justify-content:center;border:0;padding:20px 0 0;color:#ffffffa0;font-size:9px;letter-spacing:2px}`}

function wallFrames(photos, wall) {
  const labels = ['THE BEGINNING', 'LITTLE MOMENTS', 'MY FAVOURITE', 'FOREVER & ALWAYS'];
  const items = photos.slice(wall * 4, wall * 4 + 4);
  return Array.from({ length: 4 }, (_, i) => {
    const src = items[i];
    return `<div class="memory-frame frame-${i + 1}">${src ? `<img src="${escapeAttr(src)}" alt="A shared memory" loading="lazy">` : `<div class="memory-placeholder" aria-label="Empty memory frame">${['♡', '✦', '∞', '♥'][i]}</div>`}<span>${labels[i]}</span></div>`;
  }).join('');
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function escapeAttr(value) { return escapeHtml(value); }
function confetti() {
  for (let i = 0; i < 65; i++) {
    const item = document.createElement('i');
    item.textContent = ['💗', '🌸', '✨', '💖', '♥'][i % 5];
    item.className = 'falling-heart'; item.style.left = Math.random() * 100 + 'vw';
    item.style.animationDelay = Math.random() * .9 + 's'; item.style.fontSize = 14 + Math.random() * 20 + 'px';
    document.body.append(item); setTimeout(() => item.remove(), 4200);
  }
}
