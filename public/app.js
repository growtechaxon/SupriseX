const $ = (s) => document.querySelector(s);
const API = (window.SURPRISEX_API_BASE || '').replace(/\/$/, '') + '/api';
let selected = { name: 'Birthday Signature Card', id: 'birthday-normal', plan: 'free', category: 'Birthday', mode: 'normal' };
let templates = [];
let isAuthenticated = false;
let pendingAction = null;
let accountMode = 'login';
let ownerKey = '';

function showPopup(message, options = {}) {
  const modal = $('#messageModal');
  if (!modal) { console.error(message); return; }
  $('#messageTitle').textContent = options.title || 'SurpriseX';
  $('#messageText').textContent = String(message ?? '');
  $('#messageOk').textContent = options.buttonText || 'Okay';
  modal.classList.remove('hidden');
  $('#messageOk').focus();
}
window.alert = (message) => showPopup(message);
$('#messageOk').onclick = () => $('#messageModal').classList.add('hidden');
$('#messageModal').addEventListener('click', (e) => { if (e.target === $('#messageModal')) $('#messageModal').classList.add('hidden'); });
$('#year').textContent = new Date().getFullYear();

async function apiJSON(path, options = {}) {
  const response = await fetch(API + path, { credentials: 'include', ...options });
  let data;
  try { data = await response.json(); } catch { data = {}; }
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function openAccount(mode = 'login', afterLogin = null) {
  accountMode = mode;
  pendingAction = afterLogin;
  syncAccountMode();
  $('#accountModal').classList.remove('hidden');
}
function syncAccountMode() {
  const form = $('#accountForm');
  $('#accountTitle').textContent = accountMode === 'login' ? 'Sign in' : 'Create your account';
  $('#accountNameWrap').hidden = accountMode === 'login';
  form.elements.name.required = accountMode === 'register';
  $('#accountSubmit').textContent = accountMode === 'login' ? 'Sign in' : 'Create account';
  $('#switchAccount').textContent = accountMode === 'login' ? 'New here? Create account' : 'Already registered? Sign in';
  $('#accountError').textContent = '';
}
function setSignedIn(user) {
  isAuthenticated = true;
  $('#accountButton').hidden = true;
  $('#accountUser').hidden = false;
  $('#accountUser').textContent = `Signed in: ${user.name}`;
  $('#accountLogout').hidden = false;
}
async function requireLogin(action) {
  if (isAuthenticated) { await action(); return true; }
  openAccount('login', action);
  showPopup('Please sign in or create an account to continue.', { title: 'Sign in required' });
  return false;
}

$('#accountButton').onclick = () => openAccount('login');
$('#closeAccount').onclick = () => $('#accountModal').classList.add('hidden');
$('#switchAccount').onclick = () => { accountMode = accountMode === 'login' ? 'register' : 'login'; syncAccountMode(); };
$('#accountForm').onsubmit = async (e) => {
  e.preventDefault();
  const formElement = e.currentTarget;
  const submit = $('#accountSubmit');
  submit.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(formElement));
    const user = await apiJSON(accountMode === 'login' ? '/auth/login' : '/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    setSignedIn(user.user);
    $('#accountModal').classList.add('hidden');
    formElement.reset();
    showPopup(accountMode === 'login' ? 'You are now signed in.' : 'Your account has been created successfully.', { title: 'Success' });
    const action = pendingAction;
    pendingAction = null;
    if (action) setTimeout(() => Promise.resolve(action()).catch(err => showPopup(err.message, { title: 'Unable to continue' })), 0);
  } catch (err) {
    $('#accountError').textContent = '';
    showPopup(err.message, { title: 'Account error' });
  } finally { submit.disabled = false; }
};
$('#accountLogout').onclick = async () => {
  try { await apiJSON('/auth/logout', { method: 'POST' }); } catch (err) { showPopup(err.message); }
  isAuthenticated = false;
  $('#accountUser').hidden = true;
  $('#accountLogout').hidden = true;
  $('#accountButton').hidden = false;
  showPopup('You have been signed out.', { title: 'Signed out' });
};
apiJSON('/auth/me').then(data => { if (data.authenticated) setSignedIn(data.user); }).catch(() => { isAuthenticated = false; });

const cats = [
  ['Love Proposal','💌','Ask the big question'], ['Birthday','🎂','Make their day sparkle'],
  ['Anniversary','🌹','Celebrate your story'], ['Friendship','🫶','For your forever people'],
  ['Our Memories','📸','Keep moments close'], ['Love Letter','✉️','Say it from the heart'],
  ['Gift Surprise','🎁','Unwrap a little joy'], ['Digital Invitation','✨','Invite in your own style'],
  ['Ask a Question','💬','Make it interactive'], ['Just Because','🌷','A surprise for no reason']
];
function selectTemplate(t) {
  selected = { name: t.name, id: t.id, plan: t.plan, category: t.category, mode: t.mode || 'normal' };
  openCreate(t.category);
}
function renderCategories() {
  $('#categories').innerHTML = '';
  cats.forEach(([name, emoji, desc]) => {
    const button = document.createElement('button');
    button.className = 'cat';
    button.type = 'button';
    button.innerHTML = `<span class="emoji">${emoji}</span><b>${escapeHTML(name)}</b><small>${escapeHTML(desc)}</small>`;
    button.addEventListener('click', () => {
      const match = templates.find(t => t.category === name && (t.mode || 'normal') === 'normal') || templates.find(t => t.category === name);
      if (!match) return showPopup(`No active template is available for ${name} right now. Please try another category.`, { title: 'Template unavailable' });
      requireLogin(() => selectTemplate(match));
    });
    $('#categories').append(button);
  });
}
async function chooseTemplate(t) {
  await requireLogin(async () => {
    selected = { name: t.name, id: t.id, plan: t.plan, category: t.category, mode: t.mode || 'normal' };
    if (selected.mode === '3d') {
      const usage = await apiJSON('/usage');
      const needsUltra = selected.plan === 'ultra';
      const correctPack = !needsUltra || usage.lastRechargePlan === 'ultra';
      if ((usage.credits || 0) > 0 && correctPack) { openCreate(t.category); return; }
      await openPayment(needsUltra ? 'ultra' : 'pro');
      return;
    }
    openCreate(t.category);
  });
}
async function renderTemplates() {
  const host = $('#templates');
  host.innerHTML = '<p class="muted">Loading templates…</p>';
  try {
    templates = await apiJSON('/templates');
    host.innerHTML = '';
    if (!templates.length) { host.textContent = 'No templates are currently available.'; return; }
    templates.forEach((t, i) => {
      const card = document.createElement('article');
      card.className = 'template';
      const art = document.createElement('div');
      art.className = `art ${/birthday/i.test(t.category) ? 'birthday' : /letter/i.test(t.category) ? 'letter' : ''}`;
      art.textContent = t.emoji || '✨';
      const plan = document.createElement('span'); plan.textContent = `${String(t.plan || 'free').toUpperCase()} · ${(t.mode || 'normal') === '3d' ? '3D EXPERIENCE' : 'NORMAL CARD'}`; art.append(plan);
      const heading = document.createElement('h3'); heading.textContent = t.name;
      const description = document.createElement('p'); description.textContent = `${t.category} · ${t.description || t.style || ''}`;
      const button = document.createElement('button'); button.type = 'button'; button.className = `btn ${t.plan === 'free' ? 'ghost' : ''}`; button.textContent = 'Use this template ↗';
      button.addEventListener('click', () => chooseTemplate(t).catch(err => showPopup(err.message, { title: 'Template error' })));
      card.append(art, heading, description, button); host.append(card);
    });
    renderCategories();
  } catch (err) {
    host.innerHTML = '';
    showPopup(`Templates could not be loaded: ${err.message}. Check that the backend and MongoDB are running.`, { title: 'Template loading error' });
  }
}
renderTemplates();

apiJSON('/payments/config').then(c => {
  const pro = document.querySelector('.plans article:nth-child(2) h3');
  const ultra = document.querySelector('.plans article:nth-child(3) h3');
  if (pro) pro.innerHTML = `₹${Number(c.proAmount || 0)} <small>/ ${Number(c.proCredits || 3)} 3D credits per recharge</small>`;
  if (ultra) ultra.innerHTML = `₹${Number(c.ultraAmount || 0)} <small>/ ${Number(c.ultraCredits || 10)} 3D credits per recharge</small>`;
}).catch(() => {});

function openCreate(category) {
  $('#category').innerHTML = cats.map(([name]) => `<option value="${escapeHTML(name)}" ${name === category ? 'selected' : ''}>${escapeHTML(name)}</option>`).join('');
  $('#templateName').value = selected.name;
  $('#createModal').classList.remove('hidden');
}
$('#closeCreate').onclick = () => $('#createModal').classList.add('hidden');
$('#closeResult').onclick = () => $('#resultModal').classList.add('hidden');
$('#createForm').onsubmit = async (e) => {
  e.preventDefault();
  const formElement = e.currentTarget;
  const btn = $('#generate'); btn.disabled = true; btn.textContent = 'Creating…';
  try {
    if (!isAuthenticated) throw new Error('Please sign in before generating a surprise.');
    const fd = new FormData(formElement);
    const data = { category: $('#category').value, template: selected.id, plan: selected.plan, mode: selected.mode || 'normal', firstName: fd.get('firstName'), secondName: fd.get('secondName'), message: fd.get('message'), question: fd.get('question') };
    const first = fd.get('firstPhoto'), second = fd.get('secondPhoto'), gallery = [...formElement.elements.galleryPhotos.files];
    const files = [first, second, ...gallery].filter(f => f && f.size);
    for (const file of files) if (file.size > 5 * 1024 * 1024) throw new Error('Each photo must be under 5 MB.');
    if (files.length) {
      btn.textContent = 'Uploading photos…';
      const upload = new FormData(); files.forEach(f => upload.append('photos', f));
      const uploaded = await apiJSON('/upload', { method: 'POST', body: upload });
      if (!Array.isArray(uploaded.files) || uploaded.files.length !== files.length) throw new Error('Some photos were not uploaded. Please try again.');
      let index = 0; if (first?.size) data.firstPhoto = uploaded.files[index++]; if (second?.size) data.secondPhoto = uploaded.files[index++]; data.gallery = uploaded.files.slice(index);
    }
    const result = await apiJSON('/surprises', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const saved = JSON.parse(localStorage.getItem('sx_owned') || '[]'); saved.push({ slug: result.slug, url: result.url }); localStorage.setItem('sx_owned', JSON.stringify(saved));
    $('#resultText').textContent = `A special ${data.category.toLowerCase()} surprise for ${data.secondName}.`;
    $('#resultLink').textContent = result.url; $('#openLink').href = result.url;
    $('#qr').src = `${API}/surprises/${result.slug}/qr`; $('#qr').classList.remove('hidden');
    $('#createModal').classList.add('hidden'); $('#resultModal').classList.remove('hidden'); formElement.reset();
  } catch (err) { showPopup(err.message, { title: 'Could not create surprise' }); }
  finally { btn.disabled = false; btn.textContent = 'Generate my link ✦'; }
};
$('#copyLink').onclick = async () => {
  try { await navigator.clipboard.writeText($('#resultLink').textContent); showPopup('Your surprise link has been copied.', { title: 'Copied' }); }
  catch { showPopup('Copy is unavailable in this browser. Please select and copy the link manually.'); }
};
$('#myCreations').onclick = () => requireLogin(async () => {
  const [creations, payments, usage] = await Promise.all([apiJSON('/dashboard'), apiJSON('/payments/status'), apiJSON('/usage')]);
  const lines = [];
  if (creations.length) creations.forEach((item, i) => lines.push(`${i + 1}. ${item.category || 'Surprise'} — ${location.origin}/s/${item.slug}`));
  else lines.push('No surprises created yet.');
  lines.push('', `3D credits remaining: ${usage.credits ?? 0}`, `Free Normal Cards remaining: ${usage.freeNormalRemaining === null ? 'Unlimited' : (usage.freeNormalRemaining ?? '—')}`);
  if (payments.length) { lines.push('', 'Payment requests:'); payments.forEach(p => lines.push(`${p.plan.toUpperCase()}: ${p.status.toUpperCase()}${p.adminNote ? ` — ${p.adminNote}` : ''}`)); }
  $('#creationsText').textContent = lines.join('\n'); $('#creationsModal').classList.remove('hidden');
}).catch(err => showPopup(err.message, { title: 'My Creations error' }));
$('#closeCreations').onclick = () => $('#creationsModal').classList.add('hidden');

document.querySelectorAll('.plan').forEach(button => button.onclick = () => requireLogin(() => openPayment(button.dataset.plan)).catch(err => showPopup(err.message)));
async function openPayment(plan) {
  const config = await apiJSON('/payments/config');
  $('#payPlan').value = plan;
  const amount = plan === 'pro' ? config.proAmount : config.ultraAmount;
  $('#payAmount').textContent = `₹${amount}`;
  $('#upiDetails').textContent = config.upiId ? `Pay ₹${amount} to UPI ID: ${config.upiId} · ${config.upiName}` : 'UPI payment is not configured. Please contact the site administrator.';
  const qr = $('#upiQr');
  if (config.upiId) { qr.src = `${API}/payments/upi-qr?plan=${encodeURIComponent(plan)}&v=${Date.now()}`; qr.classList.remove('hidden'); $('#upiQrHint').textContent = 'Scan this QR in any UPI app. Pay the exact amount, then enter your UTR and upload the payment screenshot below.'; }
  else { qr.classList.add('hidden'); $('#upiQrHint').textContent = 'UPI ID is not configured on the server.'; }
  $('#paymentModal').classList.remove('hidden');
}
$('#closePayment').onclick = () => $('#paymentModal').classList.add('hidden');
$('#paymentForm').onsubmit = async (e) => {
  e.preventDefault(); const formElement = e.currentTarget; const form = new FormData(formElement), file = form.get('receipt'), button = $('#submitPayment'); button.disabled = true;
  try {
    if (!file || !file.size) throw new Error('Payment screenshot is required. UTR can be left blank.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Receipt image must be under 5 MB.');
    const upload = new FormData(); upload.append('photos', file);
    const uploaded = await apiJSON('/upload', { method: 'POST', body: upload });
    const result = await apiJSON('/payments/manual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan: $('#payPlan').value, payerName: form.get('payerName'), payerEmail: form.get('payerEmail'), transactionId: form.get('transactionId'), receiptUrl: uploaded.files?.[0] || '' }) });
    $('#paymentModal').classList.add('hidden'); formElement.reset(); showPopup(result.message || 'Payment submitted. Admin verification ke baad aapke account mein 3D credits add honge.', { title: 'Payment submitted' });
  } catch (err) { showPopup(err.message, { title: 'Payment error' }); }
  finally { button.disabled = false; }
};

function escapeHTML(value) { return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
