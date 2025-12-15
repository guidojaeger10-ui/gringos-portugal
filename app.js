// Gringos Pro – app.js (no dependencies)
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));

// ===== Toast =====
const toastEl = $('#toast');
let toastT = null;
function toast(msg){
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(()=> toastEl.classList.remove('show'), 2200);
}

// ===== Intro =====
const intro = $('#intro');
const introSeen = localStorage.getItem('gringoIntroSeen') === '1';
if(!introSeen) intro.hidden = false;

function endIntro(){
  intro.hidden = true;
  localStorage.setItem('gringoIntroSeen','1');
}
$('#introSkip').addEventListener('click', endIntro);
$('#introStart').addEventListener('click', () => {
  endIntro();
  setSound(true);
  toast('🌊 Sound on. Willkommen.');
  burstConfetti(140);
});

// ===== Countdown =====
const target = new Date('2026-01-03T00:00:00').getTime();
function setNumber(id, value){
  const el = document.getElementById(id);
  if(!el) return;
  el.animate([{transform:'translateY(2px) scale(0.98)', opacity:0.75},{transform:'translateY(0) scale(1)', opacity:1}],{duration:160, easing:'ease-out'});
  el.textContent = value;
}
function updateCountdown(){
  const now = Date.now();
  const diff = target - now;
  if(diff <= 0){
    setNumber('days',0); setNumber('hours',0); setNumber('minutes',0); setNumber('seconds',0);
    return;
  }
  const days = Math.floor(diff / (1000*60*60*24));
  const hours = Math.floor((diff / (1000*60*60)) % 24);
  const minutes = Math.floor((diff / (1000*60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  setNumber('days', days);
  setNumber('hours', hours);
  setNumber('minutes', minutes);
  setNumber('seconds', seconds);
}
updateCountdown();
setInterval(updateCountdown, 1000);

// ===== Themes =====
const root = document.documentElement;
const themeBtn = $('#themeBtn');
function autoTheme(){
  const h = new Date().getHours();
  if(h >= 20 || h <= 6) return 'night';
  if(h >= 17 && h <= 19) return 'sunset';
  return 'day';
}
function setTheme(mode){
  root.classList.toggle('night', mode === 'night');
  root.classList.toggle('sunset', mode === 'sunset');
  root.dataset.theme = mode;
  themeBtn.textContent = mode === 'day' ? '🌤️ Day' : (mode === 'sunset' ? '🌅 Sunset' : '🌙 Night');
}
setTheme(autoTheme());
themeBtn.addEventListener('click', ()=>{
  const cur = root.dataset.theme || 'day';
  const next = cur === 'day' ? 'sunset' : (cur === 'sunset' ? 'night' : 'day');
  setTheme(next);
  toast(`Theme: ${next.toUpperCase()}`);
});

// ===== Confetti =====
const confCanvas = document.getElementById('confetti');
const confCtx = confCanvas.getContext('2d');
let CW = confCanvas.width = window.innerWidth;
let CH = confCanvas.height = window.innerHeight;
window.addEventListener('resize', ()=>{
  CW = confCanvas.width = window.innerWidth;
  CH = confCanvas.height = window.innerHeight;
});
const confetti = [];
let confAnimating = false;

function burstConfetti(n=220){
  for(let i=0;i<n;i++){
    confetti.push({
      x: Math.random()*CW,
      y: -20 - Math.random()*CH*0.2,
      r: 3 + Math.random()*5,
      vx: -1.6 + Math.random()*3.2,
      vy: 2 + Math.random()*4,
      rot: Math.random()*Math.PI,
      vr: (-0.22 + Math.random()*0.44),
      life: 160 + Math.random()*160,
      hue: Math.random()*360,
    });
  }
  if(!confAnimating) confAnimate();
}
function confAnimate(){
  confAnimating = true;
  confCtx.clearRect(0,0,CW,CH);
  for(let i=confetti.length-1;i>=0;i--){
    const p = confetti[i];
    p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
    p.vy += 0.02; p.vx *= 0.995;

    confCtx.save();
    confCtx.translate(p.x,p.y);
    confCtx.rotate(p.rot);
    confCtx.globalAlpha = Math.max(0, Math.min(1, p.life/240));
    confCtx.fillStyle = `hsl(${p.hue}, 82%, 60%)`;
    confCtx.fillRect(-p.r, -p.r/2, p.r*2, p.r);
    confCtx.restore();

    if(p.y > CH + 60 || p.life <= 0) confetti.splice(i,1);
  }
  if(confetti.length){
    requestAnimationFrame(confAnimate);
  } else {
    confAnimating = false;
    confCtx.clearRect(0,0,CW,CH);
  }
}
$('#partyBtn').addEventListener('click', ()=> burstConfetti(280));

// ===== WebAudio – Ocean ambience + engine =====
let audioCtx = null;
let master = null;
let oceanGain = null;
let engineGain = null;
let engineFilter = null;
let soundOn = false;
const soundBtn = $('#soundBtn');

function initAudio(){
  if(audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  master = audioCtx.createGain();
  master.gain.value = 0.0;
  master.connect(audioCtx.destination);

  // noise
  const bufferSize = 2 * audioCtx.sampleRate;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for(let i=0;i<bufferSize;i++) data[i] = (Math.random()*2 - 1) * 0.35;

  const noise = audioCtx.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;

  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 520;

  oceanGain = audioCtx.createGain();
  oceanGain.gain.value = 0.22;

  noise.connect(lp);
  lp.connect(oceanGain);
  oceanGain.connect(master);
  noise.start();

  // engine
  const osc = audioCtx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = 58;

  engineFilter = audioCtx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 220;

  engineGain = audioCtx.createGain();
  engineGain.gain.value = 0.0;

  osc.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(master);
  osc.start();
}

function setSound(on){
  initAudio();
  soundOn = on;
  soundBtn.textContent = on ? '🔊 Sound' : '🔇 Sound';
  if(audioCtx.state === 'suspended') audioCtx.resume();

  const t = audioCtx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(on ? 0.75 : 0.0, t, 0.12);

  engineGain.gain.cancelScheduledValues(t);
  engineGain.gain.setTargetAtTime(on ? 0.05 : 0.0, t, 0.18);
}

soundBtn.addEventListener('click', ()=> setSound(!soundOn));

// make sure audio can start after first interaction
window.addEventListener('pointerdown', ()=>{ if(!audioCtx) initAudio(); }, {once:true});

// ===== Gallery Lightbox =====
const lb = $('#lightbox');
const lbImg = $('#lbImg');
$('#gallery').addEventListener('click', (e)=>{
  const img = e.target.closest('img');
  if(!img) return;
  lbImg.src = img.dataset.full || img.src;
  lb.classList.add('open');
  lb.setAttribute('aria-hidden','false');
});
function closeLightbox(){
  lb.classList.remove('open');
  lb.setAttribute('aria-hidden','true');
  lbImg.src = '';
}
$('#lbClose').addEventListener('click', closeLightbox);
lb.addEventListener('click', (e)=>{ if(e.target === lb) closeLightbox(); });
window.addEventListener('keydown', (e)=>{ if(e.key === 'Escape') closeLightbox(); });

// ===== Hall of Fame (Highscores) =====
const hall = $('#hall');
const hofList = $('#hofList');

function loadHighs(){
  try{ return JSON.parse(localStorage.getItem('gringoHighscores') || '{}') || {}; }
  catch { return {}; }
}
function saveHighs(h){
  localStorage.setItem('gringoHighscores', JSON.stringify(h));
}

let highs = loadHighs();

function renderHall(){
  hofList.innerHTML = '';
  const entries = Object.entries(highs).sort((a,b)=> (b[1]||0) - (a[1]||0));
  if(!entries.length){
    const p = document.createElement('div');
    p.className = 'hof-row';
    p.textContent = 'Noch keine Scores – Start Game 😈';
    hofList.appendChild(p);
    return;
  }
  entries.forEach(([name,score],i)=>{
    const row = document.createElement('div');
    row.className = 'hof-row';
    row.innerHTML = `<span>${i+1}. <strong>${name}</strong></span><span class="mono">${score}</span>`;
    hofList.appendChild(row);
  });
}

$('#hofClose').addEventListener('click', ()=> hall.hidden = true);
$('#hofReset').addEventListener('click', ()=>{
  if(confirm('Highscores wirklich löschen?')){
    highs = {};
    localStorage.removeItem('gringoHighscores');
    renderHall();
    toast('Reset done.');
  }
});
$('#openHallBtn').addEventListener('click', ()=>{ renderHall(); hall.hidden=false; });
$('#showHall').addEventListener('click', ()=>{ renderHall(); hall.hidden=false; });

// ===== Boarding Passes =====
const PAX = [
  { name:'David',  seed: 11, skin:'sunglasses' },
  { name:'Guido',  seed: 22, skin:'beer' },
  { name:'Marvin', seed: 33, skin:'cap' },
  { name:'Lucas',  seed: 44, skin:'none' },
];

function rnd(seed){
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}
function seatFor(seed){
  const row = 6 + Math.floor(rnd(seed)*24);
  const letters = ['A','B','C','D','E','F'];
  const seat = letters[Math.floor(rnd(seed+7)*letters.length)];
  return `${row}${seat}`;
}
function groupFor(seed){ return 1 + Math.floor(rnd(seed+3)*4); }
function gateFor(seed){
  const letters = ['A','B','C'];
  return `${letters[Math.floor(rnd(seed+5)*3)]}${10 + Math.floor(rnd(seed+9)*18)}`;
}
function makeQr(el, seed){
  el.innerHTML = '';
  for(let i=0;i<49;i++){
    const b = document.createElement('div');
    const on = rnd(seed + i*13) > 0.52;
    b.style.opacity = on ? '0.95' : '0.10';
    el.appendChild(b);
  }
}
function renderPasses(){
  const wrap = $('#passes');
  wrap.innerHTML = '';
  for(const p of PAX){
    const seat = seatFor(p.seed);
    const group = groupFor(p.seed);
    const gate = gateFor(p.seed);

    const card = document.createElement('div');
    card.className = 'pass';
    card.innerHTML = `
      <h3>${p.name}</h3>
      <div class="kv mono"><span>ROUTE</span><span>BER → FAO</span></div>
      <div class="kv mono"><span>SEAT</span><span>${seat}</span></div>
      <div class="kv mono"><span>GATE</span><span>${gate}</span></div>
      <div class="kv mono"><span>GROUP</span><span>${group}</span></div>
      <div class="qr" id="qr-${p.name}"></div>
      <div class="pass-actions">
        <span class="pill mono">03 JAN 2026</span>
        <button class="btn btn-ghost" data-pass="${p.name}">⬇ Download</button>
      </div>
    `;
    wrap.appendChild(card);
    makeQr($(`#qr-${p.name}`), p.seed);
  }

  $$('button[data-pass]').forEach(btn=>{
    btn.addEventListener('click', ()=> downloadPass(btn.dataset.pass));
  });
}

function downloadPass(name){
  const pax = PAX.find(x=>x.name===name);
  if(!pax) return;

  const seat = seatFor(pax.seed);
  const group = groupFor(pax.seed);
  const gate = gateFor(pax.seed);

  const c = document.createElement('canvas');
  c.width = 1100;
  c.height = 650;
  const x = c.getContext('2d');

  // background
  x.fillStyle = '#0b1a2a';
  x.fillRect(0,0,c.width,c.height);

  // card
  x.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(x, 55, 55, 990, 540, 34);
  x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.22)';
  x.lineWidth = 3;
  roundRect(x, 55, 55, 990, 540, 34);
  x.stroke();

  x.fillStyle = 'rgba(255,255,255,0.92)';
  x.font = '900 68px ui-sans-serif, system-ui';
  x.fillText('BOARDING PASS', 90, 145);

  x.font = '900 80px ui-sans-serif, system-ui';
  x.fillText(name.toUpperCase(), 90, 245);

  x.font = '800 38px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  x.fillStyle = 'rgba(255,255,255,0.86)';
  x.fillText('BER → FAO', 90, 315);

  x.fillStyle = 'rgba(255,255,255,0.78)';
  x.font = '800 30px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  x.fillText(`DATE: 03 JAN 2026`, 90, 370);
  x.fillText(`SEAT: ${seat}`, 90, 415);
  x.fillText(`GATE: ${gate}`, 90, 460);
  x.fillText(`GROUP: ${group}`, 90, 505);

  // QR
  const qx = 770, qy = 220, qs = 230;
  x.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(x, qx, qy, qs, qs, 24);
  x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.18)';
  x.lineWidth = 2;
  roundRect(x, qx, qy, qs, qs, 24);
  x.stroke();

  const grid = 7, pad = 24;
  const cell = (qs - pad*2) / grid;
  for(let i=0;i<grid*grid;i++){
    const on = rnd(pax.seed + i*13) > 0.52;
    x.globalAlpha = on ? 0.92 : 0.10;
    x.fillStyle = '#fff';
    const gx = i % grid;
    const gy = Math.floor(i / grid);
    x.fillRect(qx + pad + gx*cell, qy + pad + gy*cell, cell-3, cell-3);
  }
  x.globalAlpha = 1;

  // tiny plane
  x.save();
  x.translate(520, 430);
  x.rotate(-0.2);
  x.fillStyle = 'rgba(255,255,255,0.85)';
  x.beginPath();
  x.moveTo(-10,-6); x.lineTo(40,0); x.lineTo(-10,6); x.lineTo(2,0);
  x.closePath();
  x.fill();
  x.restore();

  x.fillStyle = 'rgba(255,255,255,0.72)';
  x.font = '800 26px ui-sans-serif, system-ui';
  x.fillText('GRINGOS AIR · BERLIN → FARO · ENDLEVEL', 90, 580);

  const a = document.createElement('a');
  a.download = `BoardingPass_${name}.png`;
  a.href = c.toDataURL('image/png');
  a.click();

  toast(`⬇ ${name} Boarding Pass gespeichert`);
  burstConfetti(120);
}

function roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y, x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x, y+h, r);
  ctx.arcTo(x, y+h, x, y, r);
  ctx.arcTo(x, y, x+w, y, r);
  ctx.closePath();
}
renderPasses();

// ===== Flight simulation (Berlin -> Faro) =====
const BERLIN = { name:'Berlin', lat: 52.52, lon: 13.405 };
const FARO   = { name:'Faro',   lat: 37.0194, lon: -7.9304 };
// map bounds (stylized)
const BOUNDS = { latMin: 34, latMax: 60, lonMin: -15, lonMax: 30 };

function project({lat, lon}, W, H, pad=54){
  const x = (lon - BOUNDS.lonMin) / (BOUNDS.lonMax - BOUNDS.lonMin);
  const y = (BOUNDS.latMax - lat) / (BOUNDS.latMax - BOUNDS.latMin);
  return { x: pad + x*(W-2*pad), y: pad + y*(H-2*pad) };
}
function haversineKm(a,b){
  const R=6371; const toRad=d=>d*Math.PI/180;
  const dLat=toRad(b.lat-a.lat), dLon=toRad(b.lon-a.lon);
  const lat1=toRad(a.lat), lat2=toRad(b.lat);
  const s = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
  return 2*R*Math.asin(Math.min(1, Math.sqrt(s)));
}
function greatCirclePoints(a,b,n=180){
  const toRad=d=>d*Math.PI/180, toDeg=r=>r*180/Math.PI;
  const vec=(p)=>{
    const lat=toRad(p.lat), lon=toRad(p.lon);
    return [Math.cos(lat)*Math.cos(lon), Math.cos(lat)*Math.sin(lon), Math.sin(lat)];
  };
  const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
  const norm=(u)=>{ const m=Math.hypot(u[0],u[1],u[2]); return [u[0]/m,u[1]/m,u[2]/m]; };
  const slerp=(u,v,t)=>{
    const omega = Math.acos(clamp(dot(u,v), -1, 1));
    if(omega < 1e-6) return u;
    const so = Math.sin(omega);
    const a = Math.sin((1-t)*omega)/so;
    const b = Math.sin(t*omega)/so;
    return [a*u[0]+b*v[0], a*u[1]+b*v[1], a*u[2]+b*v[2]];
  };
  const toLatLon=(u)=>{
    u = norm(u);
    const lat = Math.asin(u[2]);
    const lon = Math.atan2(u[1],u[0]);
    return { lat: toDeg(lat), lon: toDeg(lon) };
  };
  const U=vec(a), V=vec(b);
  const pts=[];
  for(let i=0;i<=n;i++) pts.push(toLatLon(slerp(U,V,i/n)));
  return pts;
}

const mapCanvas = document.getElementById('mapCanvas');
const mctx = mapCanvas.getContext('2d');
const hudStatus = document.getElementById('hudStatus');
const hudBar = document.getElementById('hudBar');
const hudETA = document.getElementById('hudETA');
const flightInfo = document.getElementById('flightInfo');

const gc = greatCirclePoints(BERLIN, FARO, 180);
const km = Math.round(haversineKm(BERLIN, FARO));
const cruiseKmh = 820;
const hoursEst = km / cruiseKmh;
const hh = Math.floor(hoursEst);
const mm = Math.round((hoursEst - hh) * 60);
flightInfo.textContent = `~${km} km · ~${hh}h ${mm}m (simuliert)`;

function drawMapBase(){
  const W = mapCanvas.width, H = mapCanvas.height;
  const g = mctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0, 'rgba(0,160,255,0.22)');
  g.addColorStop(1, 'rgba(0,220,180,0.08)');
  mctx.fillStyle = g;
  mctx.fillRect(0,0,W,H);

  const vign = mctx.createRadialGradient(W*0.5, H*0.45, H*0.2, W*0.5, H*0.45, H*0.72);
  vign.addColorStop(0,'rgba(255,255,255,0.04)');
  vign.addColorStop(1,'rgba(0,0,0,0.16)');
  mctx.fillStyle = vign;
  mctx.fillRect(0,0,W,H);

  // stylized land blobs
  function land(poly, alpha){
    mctx.save();
    mctx.globalAlpha = alpha;
    mctx.fillStyle = 'rgba(255,255,255,0.18)';
    mctx.beginPath();
    mctx.moveTo(poly[0].x, poly[0].y);
    for(let i=1;i<poly.length;i++) mctx.lineTo(poly[i].x, poly[i].y);
    mctx.closePath();
    mctx.fill();
    mctx.restore();
  }
  land([{x:200,y:220},{x:260,y:180},{x:330,y:165},{x:410,y:180},{x:440,y:230},{x:400,y:260},{x:320,y:275},{x:245,y:270}], 0.9);
  land([{x:440,y:190},{x:500,y:160},{x:590,y:160},{x:650,y:195},{x:640,y:240},{x:570,y:255},{x:500,y:240}], 0.55);
  land([{x:650,y:220},{x:710,y:200},{x:790,y:215},{x:820,y:260},{x:770,y:300},{x:700,y:280}], 0.35);

  // faint grid
  mctx.save();
  mctx.globalAlpha = 0.12;
  mctx.strokeStyle = 'rgba(255,255,255,0.5)';
  for(let x=80;x<W;x+=140){ mctx.beginPath(); mctx.moveTo(x,0); mctx.lineTo(x,H); mctx.stroke(); }
  for(let y=70;y<H;y+=120){ mctx.beginPath(); mctx.moveTo(0,y); mctx.lineTo(W,y); mctx.stroke(); }
  mctx.restore();
}

function renderMap(progress=0, phase='cruise'){
  const W = mapCanvas.width, H = mapCanvas.height;
  const pad = 54;
  const pts = gc.map(p => project({lat:p.lat, lon:p.lon}, W, H, pad));

  mctx.setTransform(1,0,0,1,0,0);
  drawMapBase();

  // route
  mctx.save();
  mctx.lineCap = 'round';
  mctx.lineJoin = 'round';
  mctx.shadowColor = 'rgba(255,255,255,0.28)';
  mctx.shadowBlur = 18;
  mctx.strokeStyle = 'rgba(255,255,255,0.18)';
  mctx.lineWidth = 10;
  mctx.beginPath();
  mctx.moveTo(pts[0].x, pts[0].y);
  for(let i=1;i<pts.length;i++) mctx.lineTo(pts[i].x, pts[i].y);
  mctx.stroke();

  mctx.shadowBlur = 0;
  mctx.setLineDash([14, 12]);
  mctx.lineDashOffset = -performance.now()/30;
  mctx.strokeStyle = 'rgba(255,255,255,0.62)';
  mctx.lineWidth = 3.6;
  mctx.beginPath();
  mctx.moveTo(pts[0].x, pts[0].y);
  for(let i=1;i<pts.length;i++) mctx.lineTo(pts[i].x, pts[i].y);
  mctx.stroke();
  mctx.setLineDash([]);

  // endpoints
  const A = pts[0], B = pts[pts.length-1];
  mctx.fillStyle = 'rgba(255,255,255,0.9)';
  mctx.beginPath(); mctx.arc(A.x, A.y, 7.2, 0, Math.PI*2); mctx.fill();
  mctx.beginPath(); mctx.arc(B.x, B.y, 7.2, 0, Math.PI*2); mctx.fill();
  mctx.font = '700 16px ui-sans-serif, system-ui';
  mctx.fillStyle = 'rgba(255,255,255,0.88)';
  mctx.fillText('Berlin', A.x + 14, A.y + 6);
  mctx.fillText('Faro', B.x + 14, B.y + 6);

  // plane
  const idx = Math.floor(progress * (pts.length-2));
  const t = (progress * (pts.length-2)) - idx;
  const P = {
    x: pts[idx].x + (pts[idx+1].x - pts[idx].x)*t,
    y: pts[idx].y + (pts[idx+1].y - pts[idx].y)*t,
  };
  const P2 = pts[Math.min(idx+1, pts.length-1)];
  const ang = Math.atan2(P2.y - pts[idx].y, P2.x - pts[idx].x);

  const take = clamp(progress/0.12, 0, 1);
  const land = clamp((1-progress)/0.12, 0, 1);
  const scale = 0.9 + 0.45*Math.min(take, land);
  const wobble = (phase === 'turbulence') ? Math.sin(performance.now()/60)*0.06 : 0;

  mctx.translate(P.x, P.y);
  mctx.rotate(ang + wobble);
  mctx.scale(scale, scale);

  // contrail
  mctx.save();
  mctx.globalAlpha = 0.38;
  mctx.strokeStyle = 'rgba(255,255,255,0.55)';
  mctx.lineWidth = 3;
  mctx.beginPath();
  mctx.moveTo(-30, 0);
  mctx.lineTo(-120, 0);
  mctx.stroke();
  mctx.restore();

  mctx.fillStyle = 'rgba(255,255,255,0.95)';
  mctx.beginPath();
  mctx.moveTo(-2, -6);
  mctx.lineTo(40, 0);
  mctx.lineTo(-2, 6);
  mctx.lineTo(6, 0);
  mctx.closePath();
  mctx.fill();

  mctx.restore();
}

renderMap(0,'cruise');

let simRunning = false;
let simStart = 0;
const SIM_MS = 9000; // fast
function easeInOut(t){ return t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2; }
function simPhase(t){
  if(t < 0.12) return 'takeoff';
  if(t > 0.86) return 'landing';
  if(t > 0.48 && t < 0.55) return 'turbulence';
  return 'cruise';
}
function startSimulation(){
  if(simRunning) return;
  simRunning = true;
  simStart = performance.now();
  toast('🛫 Takeoff…');
  burstConfetti(120);

  if(soundOn){
    const t = audioCtx.currentTime;
    engineFilter.frequency.setTargetAtTime(420, t, 0.08);
    engineGain.gain.setTargetAtTime(0.10, t, 0.08);
    setTimeout(()=>{
      if(!audioCtx) return;
      const tt = audioCtx.currentTime;
      engineFilter.frequency.setTargetAtTime(240, tt, 0.14);
      engineGain.gain.setTargetAtTime(0.06, tt, 0.14);
    }, 900);
  }

  requestAnimationFrame(stepSim);
}
function stepSim(now){
  const t = clamp((now - simStart) / SIM_MS, 0, 1);
  const e = easeInOut(t);
  const phase = simPhase(t);

  renderMap(e, phase);
  hudBar.style.width = `${Math.round(e*100)}%`;

  const eta = Math.max(0, Math.round((SIM_MS - (now - simStart))/1000));
  hudETA.textContent = `ETA ${eta}s`;

  if(phase === 'takeoff') hudStatus.textContent = '🛫 Takeoff';
  else if(phase === 'landing') hudStatus.textContent = '🛬 Landing';
  else if(phase === 'turbulence') hudStatus.textContent = '🟠 Turbulence';
  else hudStatus.textContent = '🟢 Cruise';

  if(phase === 'turbulence' && Math.random() < 0.08){
    burstConfetti(24); // tiny sparkles
  }

  if(t < 1){
    requestAnimationFrame(stepSim);
  } else {
    simRunning = false;
    hudStatus.textContent = '✅ Arrived';
    hudETA.textContent = 'ETA 0s';
    toast('🇵🇹 Faro erreicht. Endlevel.');
    burstConfetti(240);
    if(soundOn){
      const tt = audioCtx.currentTime;
      engineGain.gain.setTargetAtTime(0.03, tt, 0.18);
      engineFilter.frequency.setTargetAtTime(200, tt, 0.18);
    }
  }
}
$('#simulateBtn').addEventListener('click', startSimulation);

// ===== Multiplayer Game =====
const gameCanvas = document.getElementById('gameCanvas');
const gctx = gameCanvas.getContext('2d');
const startBtn = $('#startGame');
const pauseBtn = $('#pauseGame');
const liveScoresEl = $('#liveScores');
const teamScoreEl = $('#teamScore');
const hsLineEl = $('#hsLine');
const touchHint = $('#touchHint');

const COLORS = ['#ff5a5f','#ffb703','#2a9d8f','#3a86ff'];

const controls = {
  David: { up:'w', down:'s' },
  Guido: { up:'i', down:'k' },
  Marvin:{ up:'ArrowUp', down:'ArrowDown' },
  Lucas:{ up:'t', down:'g' }
};

function highsLine(){
  const parts = PAX.map(p => `${p.name}:${highs[p.name]||0}`);
  hsLineEl.textContent = 'Highscores: ' + parts.join(' · ');
}
highsLine();

let keys = {};
window.addEventListener('keydown', e => { keys[e.key] = true; });
window.addEventListener('keyup', e => { keys[e.key] = false; });

let running = false;
let paused = false;
let lastTime = 0;

let players = [];
let obstacles = [];
let clouds = [];
let difficulty = 1;
let teamScore = 0;

function resetGame(){
  teamScore = 0;
  difficulty = 1;
  obstacles = [];
  clouds = [];
  players = PAX.map((p,i)=>({
    name: p.name,
    x: 200,
    y: 120 + i*110,
    alive: true,
    score: 0,
    hs: highs[p.name] || 0,
    color: COLORS[i%COLORS.length],
    skin: p.skin
  }));
  // ambient clouds
  for(let i=0;i<18;i++){
    clouds.push({ x: Math.random()*gameCanvas.width, y: Math.random()*gameCanvas.height, r: 18+Math.random()*46, a: 0.10+Math.random()*0.18, vx: 0.15+Math.random()*0.35 });
  }
  renderHUD();
}

function renderHUD(){
  liveScoresEl.innerHTML = '';
  players.forEach(p=>{
    const chip = document.createElement('span');
    chip.className = 'pill pillDark';
    chip.textContent = `${p.name}: ${p.score}${p.alive ? '' : ' ☠'}`;
    liveScoresEl.appendChild(chip);
  });
  teamScoreEl.textContent = `Team: ${teamScore}`;
  highsLine();
}

function drawBackground(dt){
  // subtle moving clouds
  gctx.fillStyle = 'rgba(255,255,255,0.02)';
  gctx.fillRect(0,0,gameCanvas.width,gameCanvas.height);

  clouds.forEach(c=>{
    c.x -= c.vx * dt*0.06 * (1 + difficulty*0.15);
    if(c.x < -120) c.x = gameCanvas.width + 120;
    gctx.save();
    gctx.globalAlpha = c.a;
    gctx.fillStyle = '#fff';
    gctx.beginPath();
    gctx.arc(c.x, c.y, c.r, 0, Math.PI*2);
    gctx.fill();
    gctx.restore();
  });

  // 4 lane guides
  gctx.save();
  gctx.globalAlpha = 0.08;
  gctx.strokeStyle = '#fff';
  for(let i=1;i<4;i++){
    const y = (gameCanvas.height/4)*i;
    gctx.beginPath();
    gctx.moveTo(0,y);
    gctx.lineTo(gameCanvas.width,y);
    gctx.stroke();
  }
  gctx.restore();
}

function drawPlane(p){
  gctx.save();
  gctx.translate(p.x, p.y);

  // body
  gctx.fillStyle = p.color;
  gctx.beginPath();
  gctx.moveTo(-12,-7);
  gctx.lineTo(22,0);
  gctx.lineTo(-12,7);
  gctx.lineTo(-3,0);
  gctx.closePath();
  gctx.fill();

  // skins
  if(p.skin === 'sunglasses'){
    gctx.fillStyle = '#000';
    gctx.fillRect(0,-4,8,3);
  }
  if(p.skin === 'beer'){
    gctx.fillStyle = '#f5c542';
    gctx.fillRect(-16,2,4,8);
  }
  if(p.skin === 'cap'){
    gctx.fillStyle = '#222';
    gctx.fillRect(-4,-10,12,3);
  }

  // name
  gctx.font = '900 16px ui-sans-serif, system-ui';
  gctx.fillStyle = 'rgba(255,255,255,.95)';
  gctx.fillText(p.name, -12, -16);

  gctx.restore();
}

function spawnObstacle(){
  const laneH = gameCanvas.height / 4;
  const lane = Math.floor(Math.random()*4);
  const y = lane*laneH + laneH*0.5 + (-laneH*0.28 + Math.random()*laneH*0.56);
  const r = 16 + Math.random()*16;
  const vx = 5.2 + Math.random()*2.8 + difficulty*0.8;
  obstacles.push({ x: gameCanvas.width + 40, y, r, vx });
}

function collide(p,o){
  const dx = (p.x+10) - o.x;
  const dy = p.y - o.y;
  return Math.hypot(dx,dy) < (o.r + 14);
}

function updateGame(dt){
  // increase difficulty slowly
  difficulty += dt * 0.000035;
  teamScore += Math.floor(dt * 0.02);

  // spawn
  if(Math.random() < 0.030 * (1 + difficulty*0.08)) spawnObstacle();

  // controls
  players.forEach(p=>{
    if(!p.alive) return;
    const c = controls[p.name];
    if(keys[c.up]) p.y -= 6;
    if(keys[c.down]) p.y += 6;
    p.y = clamp(p.y, 22, gameCanvas.height-22);

    // score
    p.score += Math.floor(dt * 0.02);
  });

  // obstacles
  for(let i=obstacles.length-1;i>=0;i--){
    const o = obstacles[i];
    o.x -= o.vx * (dt*0.06);
    if(o.x < -60){ obstacles.splice(i,1); continue; }
    // check collisions
    players.forEach(p=>{
      if(p.alive && collide(p,o)){
        p.alive = false;
        burstConfetti(40);
        toast(`${p.name} crashed 😵‍💫`);
      }
    });
  }

  // end
  const alive = players.some(p=>p.alive);
  if(!alive){
    running = false;
    endGame();
  }
}

function drawGame(dt){
  gctx.clearRect(0,0,gameCanvas.width,gameCanvas.height);
  drawBackground(dt);

  // obstacles
  for(const o of obstacles){
    gctx.save();
    gctx.globalAlpha = 0.82;
    gctx.fillStyle = 'rgba(255,255,255,0.86)';
    gctx.beginPath();
    gctx.arc(o.x,o.y,o.r,0,Math.PI*2);
    gctx.fill();
    gctx.restore();
  }

  // planes
  players.forEach(drawPlane);

  // overlay text
  gctx.save();
  gctx.globalAlpha = 0.95;
  gctx.fillStyle = 'rgba(255,255,255,0.92)';
  gctx.font = '900 18px ui-sans-serif, system-ui';
  gctx.fillText(`Difficulty: ${difficulty.toFixed(2)}`, 18, 28);
  gctx.fillText(`Team: ${teamScore}`, 18, 52);
  gctx.restore();
}

function loop(now){
  if(!running) return;
  if(paused){
    lastTime = now;
    requestAnimationFrame(loop);
    return;
  }
  const dt = Math.min(40, now - lastTime);
  lastTime = now;

  updateGame(dt);
  drawGame(dt);
  renderHUD();

  requestAnimationFrame(loop);
}

function startGame(){
  paused = false;
  running = true;
  resetGame();
  lastTime = performance.now();
  toast('Game on. GO!');
  burstConfetti(120);
  requestAnimationFrame(loop);
}

function togglePause(){
  if(!running) return;
  paused = !paused;
  toast(paused ? 'Paused' : 'Resume');
}

function endGame(){
  // update highs
  let changed = false;
  players.forEach(p=>{
    const prev = highs[p.name] || 0;
    if(p.score > prev){
      highs[p.name] = p.score;
      changed = true;
    }
  });
  if(changed) saveHighs(highs);

  highsLine();
  renderHall();
  hall.hidden = false;
  toast('Game over. Highscores updated 🏆');
  burstConfetti(220);
}

startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);

// ===== Touch controls: 4 zones =====
let touchActive = false;
function touchToPlayer(y){
  const zone = Math.floor((y / gameCanvas.getBoundingClientRect().height) * 4);
  return players[clamp(zone,0,3)];
}
function handleTouch(e){
  if(!running) return;
  e.preventDefault();
  touchActive = true;
  touchHint.hidden = false;

  const rect = gameCanvas.getBoundingClientRect();
  const touches = [...e.touches];
  touches.forEach(t=>{
    const py = t.clientY - rect.top;
    const player = touchToPlayer(py);
    if(!player || !player.alive) return;
    // move toward finger
    const targetY = clamp((py / rect.height) * gameCanvas.height, 22, gameCanvas.height-22);
    player.y += (targetY - player.y) * 0.35;
  });
}
gameCanvas.addEventListener('touchstart', handleTouch, {passive:false});
gameCanvas.addEventListener('touchmove', handleTouch, {passive:false});
gameCanvas.addEventListener('touchend', ()=>{ /* keep hint */ }, {passive:true});

// show hint if touch device
if('ontouchstart' in window){
  touchHint.hidden = false;
  touchHint.textContent = 'Touch ready (4 Zonen)';
}

// ===== Title easter egg =====
let taps = 0;
$('#title').addEventListener('click', ()=>{
  taps++;
  if(taps >= 5){
    taps = 0;
    burstConfetti(260);
    toast('🍻 Secret vibes unlocked');
  }
});

// ===== Start states =====
renderHall();
hall.hidden = true;
