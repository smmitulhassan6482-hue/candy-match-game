const wait = ms => new Promise(r => setTimeout(r, ms));

// গেমের সেভ ডেটা, লেভেল প্রোগ্রেস ও সাউন্ড ভেরিয়েবল
let unlockedLvl = parseInt(localStorage.getItem('fc_lvl')) || 1;
let coins = parseInt(localStorage.getItem('fc_coins')) || 500;
let lives = parseInt(localStorage.getItem('fc_lives')) || 5;
let soundOn = localStorage.getItem('fc_snd') !== 'false';
let vibOn = localStorage.getItem('fc_vib') !== 'false';
let tools = JSON.parse(localStorage.getItem('fc_tools')) || { spoon: 3, rocket: 3, bomb: 3, shuffle: 3 };
let levelStars = JSON.parse(localStorage.getItem('fc_stars')) || {};

function saveGame() {
  localStorage.setItem('fc_lvl', unlockedLvl);
  localStorage.setItem('fc_coins', coins);
  localStorage.setItem('fc_lives', lives);
  localStorage.setItem('fc_snd', soundOn);
  localStorage.setItem('fc_vib', vibOn);
  localStorage.setItem('fc_tools', JSON.stringify(tools));
  localStorage.setItem('fc_stars', JSON.stringify(levelStars));
}
// লেভেল পপ-আপ ওপেন করা এবং লেভেল শুরু করার ফাংশন
function askLevel(lvl) {
  selLvl = lvl;
  const titleEl = document.getElementById('ask-title');
  if (titleEl) titleEl.innerText = 'Level ' + lvl;
  const playBtn = document.getElementById('ask-play-btn');
  if (playBtn) playBtn.onclick = () => startLevel(lvl);
  if (typeof openPop === 'function') openPop('ask-pop');
  else startLevel(lvl);
}
function startGame() { startLevel(selLvl || 1); }
function playSelectedLevel() { startLevel(selLvl || 1); }

// ম্যাপের যেকোনো লেভেল বাটন বা Play বাটনে ক্লিক করলে সরাসরি গেম চালু করা
document.addEventListener('click', function(e) {
  const node = e.target.closest('.orchard-node, .lvl-node, [data-lvl]');
  if (node) {
    if (node.classList.contains('locked')) return;
    const lvlNum = parseInt(node.dataset.lvl || node.innerText.replace(/[^0-9]/g, '')) || 1;
    startLevel(lvlNum);
    return;
  }
  const btn = e.target.closest('#ask-pop button, #ask-pop .play-btn, #ask-play-btn');
  if (btn && !btn.classList.contains('close-x') && !btn.innerText.includes('✕')) {
    startLevel(selLvl || 1);
  }
});

function startLevel(lvl) {
  if (typeof closeAllPops === 'function') closeAllPops();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const gs = document.getElementById('game-screen');
  if (gs) gs.classList.add('active');
  initBoardData(lvl);
}

function goHome() {
  if (isBonusRunning) return;
  if (typeof closeAllPops === 'function') closeAllPops();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const ms = document.getElementById('map-screen');
  if (ms) ms.classList.add('active');
  if (typeof buildSnakeMap === 'function') buildSnakeMap();
}
// স্কোর, মুভ, টার্গেট আপডেট ও সাউন্ড/পপ-আপ হেল্পার ফাংশন
function updUI() {
  const mEl = document.getElementById('moves');
  if (mEl) mEl.innerText = Math.max(0, moves);

  const sEl = document.getElementById('score');
  if (sEl) sEl.innerText = score.toLocaleString();

  const lvlEl = document.getElementById('lvl-badge');
  if (lvlEl) lvlEl.innerText = 'LEVEL ' + selLvl;

  const tEl = document.getElementById('target');
  if (tEl) {
    const rem = Math.max(0, frostLeft);
    if (missionType === 'fruit' && RAW_FRUITS[targetFruitId]) {
      tEl.innerHTML = `<img src="${RAW_FRUITS[targetFruitId]}" style="width:40px;height:40px;object-fit:contain;"> <span>${rem}</span>`;
    } else if (missionType === 'box') {
      tEl.innerHTML = `<span style="font-size:26px;">📦</span> <span>${rem}</span>`;
    } else if (missionType === 'juice') {
      tEl.innerHTML = `<span style="font-size:28px;">🍹</span> <span>${rem}</span>`;
    } else {
      tEl.innerHTML = `<span style="font-size:26px;">❄️</span> <span>${rem}</span>`;
    }
  }
}

function openPop(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function closeAllPops() {
  document.querySelectorAll('.overlay').forEach(o => o.classList.remove('active'));
}

function triggerLaserBeam(cell, horiz) {
  if (!cell) return;
  const r = cell.getBoundingClientRect();
  const beam = document.createElement('div');
  beam.className = horiz ? 'laser-beam-h' : 'laser-beam-v';
  if (horiz) beam.style.top = (r.top + r.height / 2) + 'px';
  else beam.style.left = (r.left + r.width / 2) + 'px';
  document.body.appendChild(beam);
  setTimeout(() => beam.remove(), 320);
}

// নিরাপদ সাউন্ড ফাংশন (যাতে সাউন্ড নিয়ে কোনো এরর না আসে)
const _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type, combo = 1) {
  if (!soundOn) return;
  try {
    if (_audioCtx.state === 'suspended') _audioCtx.resume();
    const osc = _audioCtx.createOscillator();
    const gain = _audioCtx.createGain();
    osc.connect(gain);
    gain.connect(_audioCtx.destination);
    const now = _audioCtx.currentTime;

    if (type === 'pop') {
      osc.frequency.setValueAtTime(320 + combo * 65, now);
      osc.frequency.exponentialRampToValueAtTime(620 + combo * 70, now + 0.11);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now); osc.stop(now + 0.12);
    } else if (type === 'bomb' || type === 'rocket') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(type === 'rocket' ? 480 : 160, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.25);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.26);
      osc.start(now); osc.stop(now + 0.26);
    } else {
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.start(now); osc.stop(now + 0.08);
    }
  } catch (e) {}
}

// =========================================================
// নতুন ৬০ FPS প্রফেশনাল বোর্ড, ৪ ফল ও ৪ বুস্টার ইঞ্জিন
// =========================================================

const RAW_FRUITS = [
  'Board fruit 1.PNG', // স্ট্রবেরি
  'Board fruit 2.PNG', // কমলা
  'Board fruit 3.PNG', // ব্লুবেরি
  'Board fruit 4.PNG'  // সবুজ আপেল
];

const SP_IMGS = {
  1: 'Chips blast.PNG', // চিপস প্যাকেট (প্লাস + সারি/কলাম ব্লাস্ট)
  2: 'Bomb blast.PNG',  // বম্ব (৩x৩ ব্লাস্ট)
  3: 'Super blast.PNG', // রেইনবো সুপার ব্লাস্ট (এক রঙের সব ফল)
  4: 'Roket blast.PNG'  // লাল রকেট (বাঁকা হয়ে ঘুরে টার্গেটে আঘাত)
};

const SVG_FRUITS = RAW_FRUITS.map(src => `<div class="fruit-wrap"><img src="${src}" class="fruit-img"></div>`);

function getSpImg(kind) {
  return `<div class="fruit-wrap"><img src="${SP_IMGS[kind]}" class="fruit-img booster-img"></div>`;
}

// ১. স্মুথ লেজার রশ্মি (সুপার ব্লাস্ট ও চিপসের জন্য)
function zap(elA, elB) {
  if (!elA || !elB) return;
  const p1 = elA.getBoundingClientRect(), p2 = elB.getBoundingClientRect();
  if (!p1.width || !p2.width) return;
  const sx = p1.left + p1.width / 2, sy = p1.top + p1.height / 2;
  const ex = p2.left + p2.width / 2, ey = p2.top + p2.height / 2;
  const len = Math.hypot(ex - sx, ey - sy);
  const deg = Math.atan2(ey - sy, ex - sx) * 180 / Math.PI;

  const ray = document.createElement('div');
  ray.style.cssText = `position:fixed;left:${sx}px;top:${sy}px;width:${len}px;height:6px;background:linear-gradient(90deg,#fff,#38bdf8,#fde047,#fff);border-radius:4px;transform-origin:0 50%;transform:rotate(${deg}deg);z-index:9998;pointer-events:none;box-shadow:0 0 12px #38bdf8;transition:opacity 0.22s;`;
  document.body.appendChild(ray);
  requestAnimationFrame(() => { ray.style.opacity = '0'; });
  setTimeout(() => ray.remove(), 230);
}

// ২. বাঁকা হয়ে ঘুরে টার্গেটে পড়া লাল রকেট (Curve Flight)
function flyRkt(fromEl, toEl) {
  return new Promise(resolve => {
    if (!fromEl || !toEl) { resolve(); return; }
    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();
    if (!r1.width || !r2.width) { resolve(); return; }

    const sx = r1.left + r1.width / 2, sy = r1.top + r1.height / 2;
    const ex = r2.left + r2.width / 2, ey = r2.top + r2.height / 2;

    const itemSrc = (typeof SP_IMGS !== 'undefined' && SP_IMGS[4]) ? SP_IMGS[4] : 'Roket blast.PNG';
    const sprite = document.createElement('img');
    sprite.src = itemSrc;
    sprite.style.cssText = `
      position: fixed;
      left: 0px;
      top: 0px;
      width: 46px;
      height: 46px;
      object-fit: contain;
      z-index: 10005;
      pointer-events: none;
    `;
    document.body.appendChild(sprite);

    const dx = ex - sx, dy = ey - sy;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist, ny = dx / dist;
    const curveDir = (sx > ex) ? 1 : -1;
    const arcOffset = Math.min(65, Math.max(32, dist * 0.3)) * curveDir;
    const ctrlX = sx + dx * 0.5 + nx * arcOffset;
    const ctrlY = sy + dy * 0.5 + ny * arcOffset;

    if (typeof playSound === 'function') playSound('rocket');

    const trailColors = ['#ffffff', '#fde047', '#ff2a85', '#00e5ff', '#fb923c', '#a855f7'];
    const duration = 950;
    const startTime = performance.now();
    let prevX = sx, prevY = sy, stepCount = 0;

    function tick(now) {
      const p = Math.min(1, (now - startTime) / duration);
      let curX, curY, angleDeg, scaleVal;

      if (p < 0.38) {
        // ধাপ ১: নিজের জায়গায় ১ পাক ঘুরবে
        const sp = p / 0.38;
        const spinAng = sp * Math.PI * 2;
        curX = sx - Math.sin(spinAng) * 10;
        curY = sy - (1 - Math.cos(spinAng)) * 8;
        angleDeg = sp * 360;
        scaleVal = 0.85 + Math.sin(sp * Math.PI) * 0.25;
      } else {
        // ধাপ ২: বাঁকানো পথে (Bezier Curve) টার্গেট ফলের দিকে উড়ে যাবে
        const fp = (p - 0.38) / 0.62;
        const ease = fp * fp * (3 - 2 * fp);
        const inv = 1 - ease;
        curX = inv * inv * sx + 2 * inv * ease * ctrlX + ease * ease * ex;
        curY = inv * inv * sy + 2 * inv * ease * ctrlY + ease * ease * ey;
        angleDeg = Math.atan2(curY - prevY, curX - prevX) * (180 / Math.PI) + 45;
        scaleVal = 1.05 - ease * 0.1;
      }

      sprite.style.transform = `translate(${curX - 23}px, ${curY - 23}px) rotate(${angleDeg}deg) scale(${scaleVal})`;

      // রকেটের ঠিক পেছনের লেজ থেকে রঙিন ও লম্বা ধোঁয়া ছাড়া
      stepCount++;
      const moveRad = (angleDeg - 45) * (Math.PI / 180);
      const tailX = curX - Math.cos(moveRad) * 16;
      const tailY = curY - Math.sin(moveRad) * 16;

      const puff = document.createElement('div');
      const col = trailColors[stepCount % trailColors.length];
      const puffSize = 15 + Math.random() * 8;
      puff.style.cssText = `
        position: fixed;
        left: ${tailX - puffSize / 2}px;
        top: ${tailY - puffSize / 2}px;
        width: ${puffSize}px;
        height: ${puffSize}px;
        border-radius: 50%;
        background: radial-gradient(circle, #ffffff 20%, ${col} 60%, transparent 80%);
        z-index: 10004;
        pointer-events: none;
      `;
      document.body.appendChild(puff);

      puff.animate([
        { transform: 'scale(1)', opacity: 0.9 },
        { transform: 'scale(1.6)', opacity: 0.45, offset: 0.5 },
        { transform: 'scale(2.2)', opacity: 0 }
      ], { duration: 550, easing: 'ease-out' }).onfinish = () => puff.remove();

      prevX = curX;
      prevY = curY;

      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        sprite.remove();
        if (typeof playSound === 'function') playSound('pop', 2);
        resolve();
      }
    }

    requestAnimationFrame(tick);
  });
}

// ৩. টার্গেট সংগ্রহ হলে উপরের বক্সে উড়ে যাওয়া
function flyToTarget(cell, fIdx) {
  const targetBox = document.getElementById('target');
  if (!cell || !targetBox) return;
  const s = cell.getBoundingClientRect();
  const d = targetBox.getBoundingClientRect();
  const fly = document.createElement('div');
  fly.style.cssText = `position:fixed;left:${s.left}px;top:${s.top}px;width:36px;height:36px;z-index:9999;pointer-events:none;transition:transform 0.45s cubic-bezier(0.22,1,0.36,1),opacity 0.45s;`;

  if (fIdx === 'ice') fly.innerHTML = '❄️';
  else if (fIdx === 'box') fly.innerHTML = '📦';
  else if (fIdx === 88) fly.innerHTML = '🍹';
  else if (RAW_FRUITS[fIdx]) fly.innerHTML = `<img src="${RAW_FRUITS[fIdx]}" style="width:100%;height:100%;object-fit:contain;">`;

  document.body.appendChild(fly);
  requestAnimationFrame(() => {
    fly.style.transform = `translate(${d.left - s.left}px, ${d.top - s.top}px) scale(0.6)`;
    fly.style.opacity = '0.2';
  });
  setTimeout(() => fly.remove(), 460);
}

function blastFX(cell, fIdx, pts = 10) {
  if (!cell) return;
  const r = cell.getBoundingClientRect();
  if (!r.width) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const cols = ['#ff2a4b', '#ffa500', '#1e90ff', '#7cfc00'];
  const col = cols[fIdx] || '#d99b66';

  // ১. সাদা আলোর ঝলক (Splash Flash)
  const fl = document.createElement('div');
  fl.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:36px;height:36px;border-radius:50%;background:radial-gradient(#fff,${col},transparent);transform:translate(-50%,-50%);pointer-events:none;z-index:9998;`;
  document.body.appendChild(fl);
  fl.animate([{ transform: 'translate(-50%,-50%) scale(0.4)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }], { duration: 240 }).onfinish = () => fl.remove();

  // ২. ফলের রসের ফোঁটা বা কাঠের টুকরো ছিটকে পড়া
  for (let i = 0; i < 7; i++) {
    const p = document.createElement('div');
    const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.5, d = 24 + Math.random() * 20;
    p.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:7px;height:7px;border-radius:${fIdx >= 0 ? '50%' : '2px'};background:${col};pointer-events:none;z-index:9999;`;
    document.body.appendChild(p);
    p.animate([
      { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a)*d}px), calc(-50% + ${Math.sin(a)*d + 14}px)) scale(0.2)`, opacity: 0 }
    ], { duration: 340, easing: 'ease-out' }).onfinish = () => p.remove();
  }

  // ৩. ভিডিওর মতো ভেসে ওঠা সাদা-লাল স্কোর (10, 50)
  const tx = document.createElement('div');
  tx.textContent = pts;
  tx.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;color:#fff;font-weight:900;font-size:15px;-webkit-text-stroke:1px #b91c1c;text-shadow:0 2px 3px rgba(0,0,0,0.6);pointer-events:none;z-index:10000;`;
  document.body.appendChild(tx);
  tx.animate([
    { transform: 'translate(-50%,-50%) scale(0.7)', opacity: 1 },
    { transform: 'translate(-50%,-160%) scale(1.15)', opacity: 0 }
  ], { duration: 520, easing: 'ease-out' }).onfinish = () => tx.remove();
}

const ROWS = 7, COLS = 7;
const SHAPES = [
  // ১. ডায়মন্ড (Diamond)
  [[-2,-2,1,1,1,-2,-2],[-2,1,2,1,2,1,-2],[1,2,1,2,1,2,1],[1,1,2,2,2,1,1],[1,2,1,2,1,2,1],[-2,1,2,1,2,1,-2],[-2,-2,1,1,1,-2,-2]],
  // ২. হার্ট (Heart)
  [[-2,1,1,-2,1,1,-2],[1,2,2,1,2,2,1],[1,2,1,2,1,2,1],[1,1,2,2,2,1,1],[-2,1,2,2,2,1,-2],[-2,-2,1,2,1,-2,-2],[-2,-2,-2,1,-2,-2,-2]],
  // ৩. প্লাস / ক্রস (Cross)
  [[-2,-2,1,2,1,-2,-2],[-2,-2,1,2,1,-2,-2],[1,1,2,1,2,1,1],[2,2,1,2,1,2,2],[1,1,2,1,2,1,1],[-2,-2,1,2,1,-2,-2],[-2,-2,1,2,1,-2,-2]],
  // ৪. প্রজাপতি (Butterfly)
  [[1,2,2,1,2,2,1],[1,2,2,1,2,2,1],[-2,2,2,1,2,2,-2],[-2,-2,2,-2,2,-2,-2],[-2,2,2,1,2,2,-2],[1,2,2,1,2,2,1],[1,2,2,1,2,2,1]],
  // ৫. রিং / মাঝখানে ফাঁকা (Hollow Ring)
  [[-2,1,1,1,1,1,-2],[1,2,2,2,2,2,1],[1,2,-2,-2,-2,2,1],[1,2,-2,-2,-2,2,1],[1,2,-2,-2,-2,2,1],[1,2,2,2,2,2,1],[-2,1,1,1,1,1,-2]],
  // ৬. স্টার / ফুল (Flower)
  [[-2,1,-2,1,-2,1,-2],[1,2,1,2,1,2,1],[-2,1,2,2,2,1,-2],[1,2,2,1,2,2,1],[-2,1,2,2,2,1,-2],[1,2,1,2,1,2,1],[-2,1,-2,1,-2,1,-2]],
  // ৭. পিরামিড (Pyramid)
  [[-2,-2,-2,1,-2,-2,-2],[-2,-2,1,2,1,-2,-2],[-2,1,2,1,2,1,-2],[1,2,1,2,1,2,1],[1,1,2,2,2,1,1],[1,2,2,1,2,2,1],[1,1,1,1,1,1,1]],
  // ৮. ডাবল টাওয়ার (Twin Towers)
  [[1,2,1,-2,1,2,1],[1,2,1,-2,1,2,1],[1,2,1,1,1,2,1],[1,2,2,2,2,2,1],[1,2,1,1,1,2,1],[1,2,1,-2,1,2,1],[1,2,1,-2,1,2,1]],
  // ৯. এক্স শেপ (X-Shape)
  [[1,1,-2,-2,-2,1,1],[1,2,1,-2,1,2,1],[-2,1,2,1,2,1,-2],[-2,-2,1,2,1,-2,-2],[-2,1,2,1,2,1,-2],[1,2,1,-2,1,2,1],[1,1,-2,-2,-2,1,1]],
  // ১০. অষ্টভুজ (Octagon)
  [[-2,1,1,1,1,1,-2],[1,1,2,1,2,1,1],[1,2,1,2,1,2,1],[1,1,2,2,2,1,1],[1,2,1,2,1,2,1],[1,1,2,1,2,1,1],[-2,1,1,1,1,1,-2]],
  // ১১. আইল্যান্ড (Four Islands)
  [[1,2,1,-2,1,2,1],[2,2,1,1,1,2,2],[1,1,2,2,2,1,1],[-2,1,2,1,2,1,-2],[1,1,2,2,2,1,1],[2,2,1,1,1,2,2],[1,2,1,-2,1,2,1]],
  // ১২. ফুল স্কয়ার (Full Board)
  [[1,1,2,1,2,1,1],[1,2,2,1,2,2,1],[2,2,1,2,1,2,2],[1,1,2,2,2,1,1],[2,2,1,2,1,2,2],[1,2,2,1,2,2,1],[1,1,2,1,2,1,1]]
];
const TOY_ICONS = ['🦄', '🦆', '⚽️', '🎾', '💎'];
let activeTypes = 4, grid = [], specials = [], jelly = [], crates = [], cement = [], hiddenToys = [];
let score = 0, moves = 25, frostLeft = 15, selLvl = 1, busy = false;
let missionType = 'box', targetFruitId = 0, targetFruits = [], currentToy = '🦄';
let dragStart = null, activeTool = null, isBonusRunning = false;
const boardEl = document.getElementById('board');

function hasValidMove() {
  const isBlocked = (r, c) => (r < 0 || r >= 7 || c < 0 || c >= 7 || grid[r][c] < 0 || grid[r][c] === 88 || crates[r]?.[c] > 0 || cement[r]?.[c] > 0);
  const canSwap = (r1, c1, r2, c2) => {
    if (isBlocked(r1, c1) || isBlocked(r2, c2) || jelly[r1]?.[c1] > 0 || jelly[r2]?.[c2] > 0) return false;
    if (specials[r1][c1] > 0 || specials[r2][c2] > 0) return true;
    [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
    let ok = false;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        let v = grid[r][c];
        if (v >= 0 && v < 4 && !crates[r]?.[c] && !cement[r]?.[c]) {
          if (c < 5 && !crates[r]?.[c+1] && !cement[r]?.[c+1] && !crates[r]?.[c+2] && !cement[r]?.[c+2] && v === grid[r][c+1] && v === grid[r][c+2]) ok = true;
          if (r < 5 && !crates[r+1]?.[c] && !cement[r+1]?.[c] && !crates[r+2]?.[c] && !cement[r+2]?.[c] && v === grid[r+1][c] && v === grid[r+2][c]) ok = true;
        }
      }
    }
    [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
    return ok;
  };
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      if (canSwap(r, c, r, c + 1) || canSwap(r, c, r + 1, c)) return true;
    }
  }
  return false;
}

function ensureValidMove() {
  let tries = 0;
  while (!hasValidMove() && tries++ < 120) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (grid[r][c] >= 0 && grid[r][c] < 4 && !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c]) {
          let f;
          do { f = Math.floor(Math.random() * 4); }
          while ((c >= 2 && grid[r][c-1] === f && grid[r][c-2] === f) || (r >= 2 && grid[r-1][c] === f && grid[r-2][c] === f));
          grid[r][c] = f;
        }
      }
    }
  }
}

function initBoardData(lvl) {
  selLvl = lvl; activeTypes = 4;
  crates = Array.from({length: 7}, () => Array(7).fill(0));
  grid = Array.from({length: 7}, () => Array(7).fill(0));
  specials = Array.from({length: 7}, () => Array(7).fill(0));
  jelly = Array.from({length: 7}, () => Array(7).fill(0));
  cement = Array.from({length: 7}, () => Array(7).fill(0));
  hiddenToys = Array.from({length: 7}, () => Array(7).fill(''));
  moves = Math.max(20, 30 - Math.floor(lvl / 15));
  score = 0; frostLeft = 0;

  const modes = ['box', 'ice', 'fruit', 'juice', 'cement', 'toy'];
  missionType = modes[(lvl - 1) % modes.length];
  targetFruitId = lvl % 4;
  targetFruits = (lvl % 2 === 0) ? [targetFruitId, (targetFruitId + 1) % 4] : [targetFruitId];
  currentToy = TOY_ICONS[Math.floor((lvl - 1) / modes.length) % TOY_ICONS.length];

  const map = SHAPES[(lvl - 1) % SHAPES.length];
  let boxCells = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      if (map[r][c] === -2) { grid[r][c] = -2; continue; }
      let f;
      do { f = Math.floor(Math.random() * 4); }
      while ((c >= 2 && grid[r][c-1] === f && grid[r][c-2] === f) || (r >= 2 && grid[r-1][c] === f && grid[r-2][c] === f));
      grid[r][c] = f;
      if (map[r][c] === 2) {
        if (missionType === 'box' || missionType === 'toy') {
          crates[r][c] = 1; boxCells.push([r, c]);
          if (missionType === 'box') frostLeft++;
        } else if (missionType === 'ice') {
          jelly[r][c] = 1; frostLeft++;
        } else if (missionType === 'cement') {
          cement[r][c] = 3; frostLeft++;
        }
      }
    }
  }
  ensureValidMove();
  if (missionType === 'fruit') frostLeft = targetFruits.length === 2 ? 24 : 15;
  if (missionType === 'juice') {
    [1, 3, 5].forEach(c => { if (grid[0][c] >= 0) { grid[0][c] = 88; frostLeft++; } });
  }
  if (missionType === 'toy') {
    boxCells.sort(() => Math.random() - 0.5).slice(0, Math.min(5, boxCells.length)).forEach(([r, c]) => {
      hiddenToys[r][c] = currentToy; frostLeft++;
    });
  }
  buildBoardDOM(); drawBoard(); updUI();
}

function buildBoardDOM() {
  if (!boardEl) return;
  boardEl.innerHTML = '';
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell' + (grid[r][c] === -2 ? ' hole' : '');
      cell.onpointerdown = e => onCellDown(r, c, e);
      cell.onpointerenter = () => onCellEnter(r, c);
      boardEl.appendChild(cell).appendChild(Object.assign(document.createElement('div'), {className: 'cell-inner'}));
    }
  }
}

function drawBoard() {
  if (!boardEl) return;
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const cell = boardEl.children[r * 7 + c];
      if (!cell) continue;
      if (grid[r][c] === -2) { cell.className = 'cell hole'; cell.firstChild.innerHTML = ''; continue; }
      cell.className = 'cell' + ((r + 1 < 7 && grid[r + 1][c] === -2) ? ' glow-edge' : '');
      const v = grid[r][c], sp = specials[r][c], cr = crates[r][c], cm = cement[r][c], jl = jelly[r][c], ty = hiddenToys[r][c];
      const key = `${v}_${sp}_${cr}_${cm}_${jl}_${ty}`;
      if (cell.firstChild.dataset.k !== key) {
        cell.firstChild.dataset.k = key;
        let html = v === 88 ? '<div class="glass-item">🍹</div>' : (sp > 0 ? getSpImg(sp) : (SVG_FRUITS[v] || ''));
        if (jl === 1) html += '<div class="ice-tile"></div>';
        if (ty) html += `<div class="hidden-toy">${ty}</div>`;
        if (cr > 0) html += '<div class="wood-box"></div>';
        if (cm > 0) html += `<div class="cement-layer cement-${cm}"></div>`;
        cell.firstChild.innerHTML = html;
      }
    }
  }
}

// ৬. মোবাইল টাচ এবং মাউস—উভয় ডিভাইসে সুপার ফাস্ট সোয়াইপ লজিক
function onCellDown(r, c, e) {
  if (busy || grid[r][c] === -2) return;
  if (activeTool && typeof useToolAt === 'function') {
    useToolAt(r, c);
    return;
  }
  // স্পেশাল বুস্টারে ডাবল ট্যাপ করলে ফেটে যাবে
  if (specials[r][c] > 0 && dragStart && dragStart.r === r && dragStart.c === c) {
    dragStart = null;
    triggerSingleBooster(r, c);
    return;
  }
  const pt = e.touches ? e.touches[0] : e;
  dragStart = { r, c, x: pt.clientX, y: pt.clientY };
}

function onCellEnter(r, c) {
  // মোবাইল টাচের জন্য নিচে pointermove ব্যবহার করা হয়েছে
}

function handleSwipeMove(clientX, clientY) {
  if (!dragStart || busy) return;
  const dx = clientX - dragStart.x;
  const dy = clientY - dragStart.y;

  // আঙুল কমপক্ষে ২২ পিক্সেল সরালেই পাশের ফলের সাথে সোয়াইপ হবে
  if (Math.abs(dx) > 22 || Math.abs(dy) > 22) {
    const s = dragStart;
    dragStart = null;
    let nr = s.r, nc = s.c;

    if (Math.abs(dx) > Math.abs(dy)) {
      nc += dx > 0 ? 1 : -1;
    } else {
      nr += dy > 0 ? 1 : -1;
    }

    if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc] !== -2) {
      swapTry(s.r, s.c, nr, nc);
    }
  }
}

window.addEventListener('pointermove', e => handleSwipeMove(e.clientX, e.clientY), { passive: true });
window.addEventListener('touchmove', e => {
  if (e.touches && e.touches[0]) handleSwipeMove(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: true });
window.addEventListener('pointerup', () => { dragStart = null; });
window.addEventListener('touchend', () => { dragStart = null; });

async function triggerSingleBooster(r, c) {
  busy = true;
  moves--;
  updUI();
  await runM({ matches: [{ r, c }], newSpecials: [] }, 1);
  checkEnd();
  busy = false;
}
async function swapTry(r1, c1, r2, c2) {
  if (busy) return;
    const isLocked = (r, c) => (crates[r]?.[c] > 0 || jelly[r]?.[c] > 0 || cement[r]?.[c] > 0);
  if (isLocked(r1, c1) || isLocked(r2, c2)) return;
  
  busy = true;
  try {
    // সোয়াইপ অদলবদল
    [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
    [specials[r1][c1], specials[r2][c2]] = [specials[r2][c2], specials[r1][c1]];
    drawBoard();
    await wait(140);

    // রেইনবো সুপার ব্লাস্ট (type 3) সোয়াইপ করলে
    if (specials[r1][c1] === 3 || specials[r2][c2] === 3) {
      const sbR = specials[r1][c1] === 3 ? r1 : r2;
      const sbC = specials[r1][c1] === 3 ? c1 : c2;
      const otherF = specials[r1][c1] === 3 ? grid[r2][c2] : grid[r1][c1];
      grid[sbR][sbC] = (otherF >= 0 && otherF < activeTypes) ? otherF : 0;
      moves--;
      updUI();
      await runM({ matches: [{ r: r1, c: c1 }, { r: r2, c: c2 }], newSpecials: [] }, 1);
      if (typeof checkEnd === 'function') checkEnd();
      return;
    }

    // দুটি স্পেশাল বুস্টার সোয়াইপ করলে
    if (specials[r1][c1] > 0 || specials[r2][c2] > 0) {
      const res = findM();
      const mList = [{ r: r1, c: c1 }, { r: r2, c: c2 }, ...res.matches];
      moves--;
      updUI();
      await runM({ matches: mList, newSpecials: res.newSpecials }, 1);
      if (typeof checkEnd === 'function') checkEnd();
      return;
    }

    const res = findM();
    if (res.matches.length > 0) {
      moves--;
      updUI();
      await runM(res, 1);
      if (typeof checkEnd === 'function') checkEnd();
    } else {
      playSound('invalid');
      [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
      [specials[r1][c1], specials[r2][c2]] = [specials[r2][c2], specials[r1][c1]];
      drawBoard();
    }
  } catch (err) {
    alert('Error in swap: ' + err.message);
  } finally {
    busy = false;
  }
}
async function checkEnd() {
  if (frostLeft <= 0) {
    isBonusRunning = true;
    busy = true;
    try {
      await wait(300);

            // অবশিষ্ট মুভগুলো স্কোরে যোগ হয়ে মাঝখানে একটি ৫ রঙের ঘূর্ণিঝড় বুস্টার তৈরি করবে
      const remMoves = moves;
      while (moves > 0) {
        moves--;
        score += 250;
        updUI();
        await wait(55);
      }

      if (remMoves > 0 && boardEl) {
        const bRect = boardEl.getBoundingClientRect();
        const cx = bRect.left + bRect.width / 2;
        const cy = bRect.top + bRect.height / 2;

                const smoke = document.createElement('canvas');
        smoke.width = 300; smoke.height = 300;
        smoke.className = 'vortex-smoke';
        const ctx = smoke.getContext('2d');
        const tints = ['rgba(255,255,255,0.18)', 'rgba(186,230,253,0.15)', 'rgba(254,240,138,0.12)', 'rgba(244,114,182,0.11)'];

        const core = document.createElement('div');
        core.className = 'vortex-core';
        core.innerHTML = `<img src="${SP_IMGS[3]}">`;

        boardEl.style.position = 'relative';
        boardEl.append(smoke, core);

        // বাস্তব বাষ্পের মতো জীবন্ত নড়াচড়া ও বামদিকে ঘূর্ণন লুপ
        let phase = 0;
        function renderLiveVapor() {
          if (!smoke.isConnected) return;
          ctx.clearRect(0, 0, 300, 300);
          phase -= 0.045; // বামদিকে ঘূর্ণনের গতি

          for (let step = 0; step < 520; step++) {
            const ratio = step / 520;
            const armIdx = step % 4;
            const base = (Math.PI * 2 * armIdx) / 4;
            // বাষ্পের ঢেউ ও নড়াচড়া (Billowing wave)
            const wave = Math.sin(ratio * 9 + phase * 2.5 + armIdx) * 8;
            const dist = 16 + ratio * 114 + wave;
            const theta = base + ratio * 4.6 + phase;
            const px = 150 + Math.cos(theta) * dist;
            const py = 150 + Math.sin(theta) * dist;
            const pulse = 1 + Math.sin(step * 0.2 + phase * 3) * 0.22;
            const rad = (1 - ratio * 0.62) * 24 * pulse;

            const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
            grad.addColorStop(0, tints[armIdx]);
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          requestAnimationFrame(renderLiveVapor);
        }
        renderLiveVapor();

        playSound('bomb');
        await wait(350);

        // কাছের ফল আগে ও দূরের ফল পরে—দূরত্ব অনুযায়ী সাজানো
        let targets = [];
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (grid[r][c] >= 0) {
              const dist = Math.hypot(r - Math.floor(ROWS / 2), c - Math.floor(COLS / 2));
              targets.push({ r, c, dist });
            }
          }
        }
        targets.sort((a, b) => a.dist - b.dist);

                // ৭x৭ গ্রিডের নিখুঁত স্থানাঙ্ক ব্যবহার করে ফলগুলোকে নিজের ঘর থেকে ঘুরিয়ে মাঝখানের বুস্টারে নেওয়া
        const cellW = boardEl.clientWidth / COLS;
        const cellH = boardEl.clientHeight / ROWS;
        const fSize = cellW * 0.85;

        for (const t of targets) {
          const cell = boardEl.children[t.r * COLS + t.c];
          const img = cell?.querySelector('img');
          if (img) {
            // কেন্দ্র (3, 3) থেকে বর্তমান ঘরের (t.r, t.c) নিখুঁত দূরত্ব
            const relX = (t.c - 3) * cellW;
            const relY = (t.r - 3) * cellH;
            const r0 = Math.hypot(relX, relY);
            const a0 = Math.atan2(relY, relX);

            const flyer = document.createElement('img');
            flyer.src = img.src;
            flyer.style.cssText = `position:absolute;left:${(boardEl.clientWidth - fSize) / 2}px;top:${(boardEl.clientHeight - fSize) / 2}px;width:${fSize}px;height:${fSize}px;object-fit:contain;z-index:61;pointer-events:none;`;
            boardEl.appendChild(flyer);

            // বামদিকে পুরো ১ চক্কর পাক খেয়ে একদম মাঝখানের ৫ রঙের বুস্টারে মিশে যাবে
            const frames = [];
            for (let s = 0; s <= 12; s++) {
              const p = s / 12;
              const curR = r0 * (1 - p);
              const curA = a0 - p * Math.PI * 2.2;
              const x = Math.cos(curA) * curR;
              const y = Math.sin(curA) * curR;
              frames.push({
                transform: `translate(${x}px, ${y}px) rotate(${-p * 540}deg) scale(${1 - p * 0.85})`,
                opacity: p > 0.85 ? (1 - p) * 6 : 1
              });
            }
            flyer.animate(frames, { duration: 850, easing: 'ease-in-out' }).onfinish = () => flyer.remove();
          }
          grid[t.r][t.c] = -1; specials[t.r][t.c] = 0;
          if (cell?.firstChild) { cell.firstChild.innerHTML = ''; cell.firstChild.dataset.k = ''; }
          score += 50; updUI();
          playSound('pop', 2);
          await wait(38);
        }

                // সব ফল বুস্টারে মিশে যাওয়ার পর বাষ্পের ঘূর্ণি ও বুস্টার একসাথে ছোট হয়ে মিলিয়ে যাবে
        await wait(750);
        smoke.classList.add('vortex-vanish');
        core.classList.add('vortex-vanish');
        await wait(650);

        // বুস্টার মিলিয়ে যাওয়ার ঠিক মুহূর্তে মুভির মতো তারা চিহ্ন জ্বলে নিভে যাবে
        const star = document.createElement('div');
        star.className = 'magic-vanish-star';
        boardEl.appendChild(star);
        playSound('star');
        await wait(650);

        star.remove();
        smoke.remove();
        core.remove();

      }

      // পরের লেভেল আনলক ও সেভ করা
      if (selLvl >= unlockedLvl) {
        unlockedLvl = selLvl + 1;
      }
      levelStars[selLvl] = 3;
      coins += 25;
      saveGame();
      playSound('star');

      // সরাসরি স্ক্রিনে সুন্দর Level Complete কার্ড দেখানো (যাতে কখনোই আটকে না থাকে)
      let winBox = document.getElementById('custom-win-card');
      if (!winBox) {
        winBox = document.createElement('div');
        winBox.id = 'custom-win-card';
        winBox.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:99999;';
        document.body.appendChild(winBox);
      }
      winBox.style.display = 'flex';
      winBox.innerHTML = `
        <div style="background:linear-gradient(180deg,#fff8e7,#f3d9a4);border:5px solid #8b5a2b;border-radius:24px;padding:26px 22px;width:82%;max-width:320px;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,0.5);">
          <h2 style="margin:0 0 8px;color:#5c3310;font-size:26px;">Level ${selLvl} Complete!</h2>
          <div style="font-size:34px;margin:8px 0;">⭐⭐⭐</div>
          <div style="font-size:18px;font-weight:bold;color:#7c4a1e;margin-bottom:18px;">Score: ${score.toLocaleString()}</div>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button id="btn-go-map" style="flex:1;padding:12px;border:none;border-radius:14px;background:#e67e22;color:#fff;font-size:16px;font-weight:bold;box-shadow:0 4px 0 #a05212;">Map</button>
            <button id="btn-next-lvl" style="flex:1.4;padding:12px;border:none;border-radius:14px;background:#2ecc71;color:#fff;font-size:16px;font-weight:bold;box-shadow:0 4px 0 #1e8449;">Next Level ▶</button>
          </div>
        </div>
      `;

      document.getElementById('btn-go-map').onclick = () => {
        winBox.style.display = 'none';
        goHome();
      };
      document.getElementById('btn-next-lvl').onclick = () => {
        winBox.style.display = 'none';
        startLevel(selLvl + 1);
      };

    } finally {
      isBonusRunning = false;
      busy = false;
    }
  } else if (moves <= 0) {
    // মুভ শেষ হয়ে গেলে Retry কার্ড দেখানো
    let loseBox = document.getElementById('custom-win-card');
    if (!loseBox) {
      loseBox = document.createElement('div');
      loseBox.id = 'custom-win-card';
      loseBox.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:99999;';
      document.body.appendChild(loseBox);
    }
    loseBox.style.display = 'flex';
    loseBox.innerHTML = `
      <div style="background:linear-gradient(180deg,#fff8e7,#f3d9a4);border:5px solid #8b5a2b;border-radius:24px;padding:26px 22px;width:82%;max-width:320px;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,0.5);">
        <h2 style="margin:0 0 8px;color:#c0392b;font-size:24px;">Out of Moves!</h2>
        <p style="color:#5c3310;margin:8px 0 18px;">আবার চেষ্টা করবেন?</p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="btn-lose-map" style="flex:1;padding:12px;border:none;border-radius:14px;background:#e67e22;color:#fff;font-size:16px;font-weight:bold;">Map</button>
          <button id="btn-retry-lvl" style="flex:1.4;padding:12px;border:none;border-radius:14px;background:#3498db;color:#fff;font-size:16px;font-weight:bold;">Retry ↻</button>
        </div>
      </div>
    `;
    document.getElementById('btn-lose-map').onclick = () => { loseBox.style.display = 'none'; goHome(); };
    document.getElementById('btn-retry-lvl').onclick = () => { loseBox.style.display = 'none'; startLevel(selLvl); };
  }
}

// ৭. ম্যাচ ও ৪টি বুস্টার তৈরির লজিক
function findM() {
  let hSet = new Set(), vSet = new Set(), sqSet = new Set();
  let newSpecials = [];
  const locked = (r, c) => (crates[r]?.[c] > 0 || jelly[r]?.[c] > 0 || cement[r]?.[c] > 0);

  // ২x২ বর্গাকারে ৪টি ফল -> চিপস প্যাকেট (1)
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      if (locked(r, c) || locked(r, c + 1) || locked(r + 1, c) || locked(r + 1, c + 1)) continue;
      let t = grid[r][c];
      if (t >= 0 && t < activeTypes && grid[r][c + 1] === t && grid[r + 1][c] === t && grid[r + 1][c + 1] === t) {
        const keys = [`${r},${c}`, `${r},${c + 1}`, `${r + 1},${c}`, `${r + 1},${c + 1}`];
        if (!keys.some(k => sqSet.has(k))) {
          keys.forEach(k => sqSet.add(k));
          newSpecials.push({ r, c, type: 1, fruit: t });
        }
      }
    }
  }
  // পাশাপাশি (Horizontal) ৩, ৪ বা ৫টি ফল
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      if (locked(r, c)) { c++; continue; }
      let t = grid[r][c];
      if (t >= 0 && t < activeTypes) {
        let len = 1;
        while (c + len < COLS && grid[r][c + len] === t && !locked(r, c + len)) len++;
        if (len >= 3) {
          for (let i = 0; i < len; i++) hSet.add(`${r},${c + i}`);
          if (len === 4) newSpecials.push({ r, c: c + 1, type: 4, fruit: t });
          else if (len >= 5) newSpecials.push({ r, c: c + 2, type: 3, fruit: t });
        }
        c += len;
      } else c++;
    }
  }

  // উপর-নিচ (Vertical) এবং L বা T শেপ -> বম্ব (2)
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      if (locked(r, c)) { r++; continue; }
      let t = grid[r][c];
      if (t >= 0 && t < activeTypes) {
        let len = 1;
        while (r + len < ROWS && grid[r + len][c] === t && !locked(r + len, c)) len++;
        if (len >= 3) {
          let isLT = false;
          for (let i = 0; i < len; i++) {
            const key = `${r + i},${c}`;
            if (hSet.has(key) && !isLT) {
              isLT = true;
              newSpecials = newSpecials.filter(s => s.r !== r + i && s.c !== c);
              newSpecials.push({ r: r + i, c, type: 2, fruit: t });
            }
            vSet.add(key);
          }
          if (!isLT) {
            if (len === 4) newSpecials.push({ r: r + 1, c, type: 4, fruit: t });
            else if (len >= 5) newSpecials.push({ r: r + 2, c, type: 3, fruit: t });
          }
        }
        r += len;
      } else r++;
    }
  }

  let allKeys = new Set([...hSet, ...vSet, ...sqSet]);
  let matches = Array.from(allKeys).map(k => {
    const [r, c] = k.split(',').map(Number);
    return { r, c };
  });
  return { matches, newSpecials };
}

  // ৮. ব্লাস্ট ও স্মুথ স্লাইড গ্র্যাভিটি ইঞ্জিন
async function runM(res, combo = 1) {
  const cells = boardEl.children;
  let toClear = new Set(res.matches.map(m => `${m.r},${m.c}`));
  let hasSpecialBlast = false;
  let rkts = [];
  let laserWait = 0;

  let doneSp = new Set(), added = true, loopGuard = 0;
  while (added && loopGuard < 25) {
    loopGuard++;
    added = false;
    Array.from(toClear).forEach(key => {
      if (doneSp.has(key)) return;
      doneSp.add(key);
      const [r, c] = key.split(',').map(Number);
      const sp = specials[r][c];
      if (!sp) return;
      hasSpecialBlast = true;
      added = true;
      const srcCell = cells[r * COLS + c];
        if (sp === 1) {
         playChipsBagBlast(srcCell);
        for (let i = 0; i < COLS; i++) if (grid[r][i] !== -2) toClear.add(`${r},${i}`);
        for (let i = 0; i < ROWS; i++) if (grid[i][c] !== -2) toClear.add(`${i},${c}`);
      } else if (sp === 2) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc] !== -2) toClear.add(`${nr},${nc}`);
          }
        }
              } else if (sp === 3) {
        const tf = (grid[r][c] >= 0 && grid[r][c] < activeTypes) ? grid[r][c] : Math.floor(Math.random() * activeTypes);
        const originCell = boardEl.children[r * COLS + c];
        let targetsList = [];

        for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            if (grid[rr][cc] === tf && !crates[rr]?.[cc] && !cement[rr]?.[cc]) {
              const targetCell = boardEl.children[rr * COLS + cc];
              if (originCell && targetCell) targetsList.push({ rr, cc, targetCell });
            }
          }
        }

        // ধাপ ১: একটার পর একটা লেজার বের হয়ে সবগুলো ফলকে ধরে থাকবে
        let activeRays = [];
        targetsList.forEach((item, idx) => {
          setTimeout(() => {
            if (typeof playSound === 'function') playSound('click');
            const ray = drawLaserRay(originCell, item.targetCell);
            activeRays.push({ ...item, ray });
          }, idx * 110);
        });

        // ধাপ ২: সবগুলো ফল ধরা শেষ হলে, একটা করে ফল ফাটবে আর ঠিক সেই ফলের লেজারটি নিভে যাবে
        const holdDoneTime = targetsList.length * 110 + 250;
        targetsList.forEach((item, idx) => {
          setTimeout(() => {
            const found = activeRays[idx];
            if (found && found.ray) found.ray.extinguish();

            const fv = grid[item.rr][item.cc];
            if (fv >= 0) {
              if (typeof playSound === 'function') playSound('laser');
              score += 50; blastFX(item.targetCell, fv, 50);
              if (missionType === 'fruit' && targetFruits.includes(fv) && frostLeft > 0) {
                frostLeft--; updUI(); flyToTarget(item.targetCell, fv);
              }
              grid[item.rr][item.cc] = -1; specials[item.rr][item.cc] = 0;
              if (item.targetCell.firstChild) { item.targetCell.firstChild.innerHTML = ''; item.targetCell.firstChild.dataset.k = ''; }
              updUI();
            }
          }, holdDoneTime + idx * 120);
        });

        laserWait = holdDoneTime + targetsList.length * 120 + 180;
      
      } else if (sp === 4) {
        let tg = [];
        for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            if (((crates[rr]?.[cc] > 0) || jelly[rr]?.[cc] === 1 || cement[rr]?.[cc] > 0) && !toClear.has(`${rr},${cc}`)) tg.push({ r: rr, c: cc });
          }
        }
        if (!tg.length) {
          for (let rr = 0; rr < ROWS; rr++) {
            for (let cc = 0; cc < COLS; cc++) {
              if (grid[rr][cc] >= 0 && !toClear.has(`${rr},${cc}`)) tg.push({ r: rr, c: cc });
            }
          }
        }
        if (tg.length) {
          const p = tg[Math.floor(Math.random() * tg.length)];
          toClear.add(`${p.r},${p.c}`);
          rkts.push({ from: srcCell, to: cells[p.r * COLS + p.c] });
        }
      }
    });
  }

  if (hasSpecialBlast) playSound('bomb');
  else playSound('pop', combo);
  if (rkts.length) await Promise.all(rkts.map(x => launchMiniColorRocket(x.from, x.to)));
if (laserWait > 0) await wait(laserWait);
  const baseMatches = [...toClear];
  baseMatches.forEach(key => {
    const [r, c] = key.split(',').map(Number);
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && (crates[nr]?.[nc] > 0 || cement[nr]?.[nc] > 0 || jelly[nr]?.[nc] > 0)) {
        toClear.add(`${nr},${nc}`);
      }
    });
  });

    toClear.forEach(key => {
    const [r, c] = key.split(',').map(Number);
    const cell = cells[r * COLS + c];
    const fVal = grid[r][c];
    if (fVal === 88 || fVal < 0) return;

    // ১. সিমেন্ট ভাঙা
    if (cement[r]?.[c] > 0) {
      cement[r][c]--;
      blastFX(cell, -1, 30);
      if (cement[r][c] === 0 && missionType === 'cement' && frostLeft > 0) {
        frostLeft--; updUI(); flyToTarget(cell, 'cement');
      }
      return;
    }

    // ২. আইস ভাঙা
    if (jelly[r]?.[c] === 1) {
      jelly[r][c] = 0;
      blastFX(cell, -1, 30);
      if (missionType === 'ice' && frostLeft > 0) {
        frostLeft--; updUI(); flyToTarget(cell, 'ice');
      }
      return;
    }

    // ৩. কাঠের বাক্স ও লুকানো খেলনা সংগ্রহ
    if (crates[r]?.[c] > 0) {
      crates[r][c]--;
      blastFX(cell, -1, 40);
      if (crates[r][c] === 0) {
        if (missionType === 'box' && frostLeft > 0) {
          frostLeft--; updUI(); flyToTarget(cell, 'box');
        }
        if (hiddenToys[r]?.[c]) {
          if (missionType === 'toy' && frostLeft > 0) { frostLeft--; updUI(); }
          flyToTarget(cell, hiddenToys[r][c]);
          hiddenToys[r][c] = '';
        }
      }
      return;
    }

    // ৪. সাধারণ মুক্ত ফল ও স্পেশাল বুস্টার ফাটানো
    const pts = (specials[r][c] > 0 ? 150 : 50);
    score += pts; blastFX(cell, fVal, pts);
    if (missionType === 'fruit' && targetFruits.includes(fVal) && frostLeft > 0) {
      frostLeft--; updUI(); flyToTarget(cell, fVal);
    }
    grid[r][c] = -1; specials[r][c] = 0;
    if (cell && cell.firstChild) { cell.firstChild.innerHTML = ''; cell.firstChild.dataset.k = ''; }
  });

  res.newSpecials.forEach(ns => {
    const spType = ns.type || ns.sp;
    const fId = (typeof ns.fruit === 'number') ? ns.fruit : Math.floor(Math.random() * activeTypes);
    grid[ns.r][ns.c] = (spType === 3) ? 99 : fId;
    specials[ns.r][ns.c] = spType;
  });

  updUI();
  await wait(115);

  // গ্র্যাভিটি: উপর থেকে একটার পর একটা ফল নিচে নামবে
  for (let c = 0; c < COLS; c++) {
    let colItems = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][c] !== -2 && grid[r][c] !== -1) {
        colItems.push({ f: grid[r][c], sp: specials[r][c], oldR: r });
      }
    }
    let idx = 0, newSpawnCount = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][c] !== -2) {
        let dropDistance = 0;
        if (idx < colItems.length) {
          grid[r][c] = colItems[idx].f;
          specials[r][c] = colItems[idx].sp;
          dropDistance = r - colItems[idx].oldR;
          idx++;
        } else {
          newSpawnCount++;
          dropDistance = r + newSpawnCount;
          grid[r][c] = Math.floor(Math.random() * activeTypes);
          specials[r][c] = 0;
        }
        if (dropDistance > 0) {
          const targetCell = boardEl.children[r * COLS + c];
          if (targetCell && targetCell.firstChild) {
            const delayMs = ((ROWS - 1 - r) * 24) + ((c % 3) * 14);
            targetCell.firstChild.style.setProperty('--drop-y', `-${dropDistance * 100}%`);
            targetCell.firstChild.style.animationDelay = delayMs + 'ms';
            targetCell.firstChild.classList.add('gravity-slide');
          }
        }
      }
    }
  }

  playSound('drop');
  drawBoard();
  await wait(140);

  if (missionType === 'juice') {
    let collected = false;
    for (let c = 0; c < COLS; c++) {
      for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r][c] === -2) continue;
        if (grid[r][c] === 88) {
          const cell = boardEl.children[r * COLS + c];
          flyToTarget(cell, 88);
          grid[r][c] = Math.floor(Math.random() * activeTypes);
          frostLeft--;
          score += 200;
          collected = true;
        }
        break;
      }
    }
    if (collected) {
      drawBoard();
      updUI();
      await wait(100);
    }
  }

  const nxt = findM();
    if (nxt.matches.length) {
    await runM(nxt);
  } else if (!hasValidMove()) {
    ensureValidMove();
    drawBoard();
  }
}

function buildSnakeMap() {
  const box = document.getElementById('map-container');
  if (!box) return;
  box.innerHTML = '';

  const mapFiles = {
    1: 'Map 1.jpg',
    2: 'Map 2.jpg',
    3: 'Map 3.jpg',
    4: 'Map 4.jpg',
    5: 'Map 5.jpg',
    6: 'Map 6.jpeg',
    7: 'Map 7.jpeg',
    8: 'Map 8.jpeg',
    9: 'Map 9.jpeg'
  };

  const rawTracks = {
    1: "61,92|75,87|64,84|38,84|24,80|43,75|65,75|75,71|64,68|36,66|23,63|36,59|62,58|75,53|60,50|38,50|24,46|36,42|62,40|75,36|63,33|42,33|24,29|39,25|64,24|75,20|63,16|37,16|24,12|40,8|51,4",
    2: "53,94|70,91|77,88|64,84|41,84|24,81|36,76|60,75|67,68|43,67|35,59|58,58|78,55|63,50|36,49|25,46|42,42|67,41|75,36|58,33|36,32|23,29|43,25|66,23|78,19|63,16|40,15|23,12|41,7",
    3: "48,95|56,90|72,87|77,83|60,80|42,79|27,76|37,71|63,69|76,65|65,61|41,60|25,56|36,52|60,49|76,45|67,41|39,40|24,36|38,32|59,31|76,27|65,23|39,21|24,17|39,13|50,9",
    4: "52,95|71,90|69,85|44,84|25,82|31,77|58,75|76,71|59,67|38,66|23,63|40,59|63,58|76,53|61,50|41,50|23,47|37,42|66,41|78,36|62,33|41,33|23,29|38,25|63,23|76,19|60,16|40,16|23,13|31,9|47,5",
    5: "55,94|69,89|59,84|38,82|48,76|64,74|63,68|43,66|37,62|57,58|68,53|55,49|34,46|50,42|66,39|60,34|42,32|38,27|59,24|68,19|53,15|36,12|47,7",
    6: "51,96|68,92|76,87|59,84|37,84|22,80|40,75|64,75|76,70|58,66|34,66|25,61|45,59|68,57|76,53|56,50|36,49|24,46|38,42|62,40|77,37|61,33|37,33|24,29|39,25|63,23|73,17|47,15|27,14|33,8|49,5",
    7: "53,95|74,91|82,86|55,84|33,84|14,80|31,76|61,75|79,73|79,68|49,66|23,66|18,61|41,59|70,57|81,51|53,50|24,49|16,45|39,42|71,40|83,35|61,33|36,33|15,30|32,25|61,24|82,21|70,16|37,16|16,13|32,8",
    8: "61,94|76,89|61,86|39,86|24,83|36,78|62,77|77,73|64,69|41,68|24,64|44,60|69,58|72,52|48,51|24,48|39,43|68,41|74,36|56,34|36,33|24,29|51,25|77,20|56,16|31,15|31,9|50,5",
    9: "54,94|75,89|65,84|44,84|25,81|41,76|70,74|74,69|53,66|32,66|25,62|45,59|66,57|74,52|50,50|26,47|46,41|74,39|64,33|45,33|26,31|35,26|61,24|78,20|61,16|39,16|25,12|37,8|50,4"
  };

  const validImgs = "1,2,3,4,5,6,7,8,9".split(",").map(Number);
  const blocksData = [];
  let currentLvl = 1;
  let epIdx = 1;

  while (currentLvl <= 2000) {
    const imgNum = validImgs[(epIdx - 1) % validImgs.length];
    const pts = rawTracks[imgNum].split("|").map(s => {
      const p = s.split(",");
      return { x: +p[0], y: +p[1] };
    });

    const startLvl = currentLvl;
    const items = [];
    for (let i = 0; i < pts.length; i++) {
      if (currentLvl > 2000) break;
      items.push({ lvl: currentLvl, pt: pts[i] });
      currentLvl++;
    }
    const endLvl = currentLvl - 1;

    blocksData.push({
      epNum: epIdx,
      startLvl: startLvl,
      endLvl: endLvl,
      imgNum: imgNum,
      imgFile: mapFiles[imgNum],
      items: items
    });

    if (unlockedLvl <= endLvl) {
      break;
    }

    epIdx++;
  }

  for (let b = blocksData.length - 1; b >= 0; b--) {
    const data = blocksData[b];
    const block = document.createElement('div');
    block.className = 'ep-map-block';
    block.style.backgroundImage = 'url("' + data.imgFile + '")';

    const sign = document.createElement('div');
    sign.style.cssText = 'position:absolute;top:14px;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,#b87c44,#6b3d17);border:2.5px solid #ffd584;color:#fff;padding:4px 18px;border-radius:16px;font-size:14px;box-shadow:0 4px 0 #3b1e06;z-index:20;white-space:nowrap;';
    sign.textContent = 'EPISODE ' + data.epNum + ' (Lv ' + data.startLvl + '-' + data.endLvl + ')';
    block.appendChild(sign);

    data.items.forEach(item => {
      const isUnlocked = item.lvl <= unlockedLvl;
      const node = document.createElement('div');
      node.className = 'orchard-node ' + (isUnlocked ? 'unlocked' : 'locked');
      node.style.left = item.pt.x + '%';
      node.style.top = item.pt.y + '%';
      node.innerHTML = (item.lvl < unlockedLvl ? '<div class="orchard-stars">⭐⭐⭐</div>' : '') + '<span>' + item.lvl + '</span>';
      node.onclick = function() {
        if (isUnlocked) askLevel(item.lvl);
      };
      block.appendChild(node);
    });

    box.appendChild(block);

    if (b > 0) {
      const cloud = document.createElement('div');
      cloud.className = 'ep-cloud-divider';
      box.appendChild(cloud);
    }
  }

  setTimeout(() => {
    const unlockedNodes = box.querySelectorAll('.orchard-node.unlocked');
    if (unlockedNodes.length > 0) {
      unlockedNodes[unlockedNodes.length - 1].scrollIntoView({ behavior: 'auto', block: 'center' });
    } else {
      box.scrollTop = box.scrollHeight;
    }
  }, 150);
}

buildSnakeMap();

let adReady = false;
const BANNER_ID = 'ca-app-pub-7190441753573832/9797906764';
const REWARD_ID = 'ca-app-pub-7190441753573832/1599531744';

async function initRealAdMob() {
  const AdMob = window.Capacitor?.Plugins?.AdMob;
  if (!AdMob) return;
  try {
    await AdMob.initialize({ initializeForTesting: false });
    await AdMob.showBanner({
      adId: BANNER_ID,
      adSize: 'BANNER',
      position: 'BOTTOM_CENTER',
      margin: 90
    });
    await AdMob.prepareRewardVideoAd({ adId: REWARD_ID });
    adReady = true;
  } catch (e) {}
}
setTimeout(initRealAdMob, 2500);

async function watchAd(amt) {
  const AdMob = window.Capacitor?.Plugins?.AdMob;
  if (AdMob) {
    try {
      if (!adReady) await AdMob.prepareRewardVideoAd({ adId: REWARD_ID });
      await AdMob.showRewardVideoAd();
      adReady = false;
      AdMob.prepareRewardVideoAd({ adId: REWARD_ID }).then(() => adReady = true);
    } catch (e) {}
  }
  if (amt > 0) {
    gold += amt;
    document.querySelectorAll('.g-val').forEach(e => e.innerText = gold);
  }
  openPop('ad-modal');
}

async function nextLevelUnlock() {
  const AdMob = window.Capacitor?.Plugins?.AdMob;
  if (AdMob) {
    try {
      if (!adReady) await AdMob.prepareRewardVideoAd({ adId: REWARD_ID });
      await AdMob.showRewardVideoAd();
      adReady = false;
      AdMob.prepareRewardVideoAd({ adId: REWARD_ID }).then(() => adReady = true);
    } catch (e) {}
  }
  closePop('win-pop');
  if (selLvl === unlockedLvl && unlockedLvl < MAX_LEVELS) {
    unlockedLvl++;
    localStorage.setItem('fruit_lvl', unlockedLvl);
  }
  buildSnakeMap();
  goScreen('map-screen');
}

let loadPct = 0;
const loadTimer = setInterval(() => {
  loadPct += 5;
  if (loadPct > 100) loadPct = 100;
  const fill = document.getElementById('l-fill');
  const txt = document.getElementById('l-txt');
  if (fill) fill.style.width = loadPct + '%';
  if (txt) txt.innerText = 'Loading.. (' + loadPct + '%)';
  if (loadPct >= 100) {
    clearInterval(loadTimer);
    setTimeout(() => {
      const sp = document.getElementById('my-custom-splash');
      if (sp) { sp.style.opacity = '0'; setTimeout(() => sp.remove(), 400); }
    }, 200);
  }
}, 80);

const bgm = document.getElementById('bg-music');
if (bgm) bgm.volume = 0.45;
let isBgmEnabled = localStorage.getItem('fruit_bgm_on') !== 'false';

function updateBgmUI() {
  const cb = document.getElementById('bgm-checkbox');
  if (cb) cb.checked = isBgmEnabled;
}
updateBgmUI();

function shouldPlayBgm() {
  if (document.hidden || document.getElementById('my-custom-splash')) return false;
  const g = document.getElementById('game-screen');
  return !g || getComputedStyle(g).display === 'none';
}

function syncBgmState() {
  if (!bgm) return;
  if (isBgmEnabled && shouldPlayBgm()) {
    if (bgm.paused) bgm.play().catch(() => {});
  } else {
    if (!bgm.paused) bgm.pause();
  }
}

function toggleBgmSetting() {
  const cb = document.getElementById('bgm-checkbox');
  isBgmEnabled = cb ? cb.checked : !isBgmEnabled;
  localStorage.setItem('fruit_bgm_on', isBgmEnabled);
  syncBgmState();
}

document.addEventListener('pointerdown', syncBgmState);
document.addEventListener('visibilitychange', syncBgmState);
window.addEventListener('blur', () => { if (bgm && !bgm.paused) bgm.pause(); });
window.addEventListener('focus', syncBgmState);

function openFollowModal() {
  const tgLink = 'https://t.me/incomebazar24';
  const fbLink = 'https://www.facebook.com/share/1EYoWMEZC5/?mibextid=wwXIfr';
  const ytLink = 'https://youtube.com/@techmitul?si=qyPGK0cNDXIOoZ9m';

  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Follow Us</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:14px;margin:6px 0 14px 0;box-shadow:inset 0 2px 4px rgba(0,0,0,0.1);">' +
      '<img src="Follow .png" alt="Follow" style="width:78px;height:78px;object-fit:contain;filter:drop-shadow(0 5px 6px rgba(0,0,0,0.45));">' +
      '<div style="color:#5c2d00;font-size:14px;margin-top:6px;">আমাদের অফিসিয়াল চ্যানেল ও পেজে যুক্ত থাকুন!</div>' +
    '</div>' +
    '<a href="' + tgLink + '" target="_blank" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#ffffff;text-decoration:none;border:2.5px solid #bae6fd;border-radius:26px;padding:12px 16px;font-size:17px;margin-bottom:10px;box-shadow:0 4px 0 #0369a1;box-sizing:border-box;">' +
      '<span>✈️ Telegram Channel</span>' +
    '</a>' +
    '<a href="' + fbLink + '" target="_blank" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:linear-gradient(180deg,#3b82f6,#1d4ed8);color:#ffffff;text-decoration:none;border:2.5px solid #bfdbfe;border-radius:26px;padding:12px 16px;font-size:17px;margin-bottom:10px;box-shadow:0 4px 0 #1e3a8a;box-sizing:border-box;">' +
      '<span>📘 Facebook Page</span>' +
    '</a>' +
    '<a href="' + ytLink + '" target="_blank" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:linear-gradient(180deg,#f87171,#dc2626);color:#ffffff;text-decoration:none;border:2.5px solid #fecaca;border-radius:26px;padding:12px 16px;font-size:17px;box-shadow:0 4px 0 #7f1d1d;box-sizing:border-box;">' +
      '<span>▶️ YouTube Channel</span>' +
    '</a>';

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function switchBottomTab(tabName) {
  const shopEl = document.getElementById('shop-screen');
  const eventsEl = document.getElementById('events-screen');
  const sideL = document.querySelector('.side-hud-left');
  const sideR = document.querySelector('.side-hud-right');
  const tabShop = document.getElementById('tab-shop');
  const tabHome = document.getElementById('tab-home');
  const tabEvents = document.getElementById('tab-events');

  // সব স্ক্রিন ও হাইলাইট রিসেট করা
  if (shopEl) shopEl.style.display = 'none';
  if (eventsEl) eventsEl.style.display = 'none';
  if (tabShop) tabShop.classList.remove('active-home');
  if (tabHome) tabHome.classList.remove('active-home');
  if (tabEvents) tabEvents.classList.remove('active-home');

  if (tabName === 'shop') {
    renderShopItems();
    if (shopEl) shopEl.style.display = 'flex';
    if (sideL) sideL.style.display = 'none';
    if (sideR) sideR.style.display = 'none';
    if (tabShop) tabShop.classList.add('active-home');
  } else if (tabName === 'events') {
    updateEventsStatus();
    if (eventsEl) eventsEl.style.display = 'flex';
    if (sideL) sideL.style.display = 'none';
    if (sideR) sideR.style.display = 'none';
    if (tabEvents) tabEvents.classList.add('active-home');
  } else {
    if (sideL) sideL.style.display = 'flex';
    if (sideR) sideR.style.display = 'flex';
    if (tabHome) tabHome.classList.add('active-home');
  }
}

function closeEventModal() {
  const m = document.getElementById('ev-modal-overlay');
  if (m) m.style.display = 'none';
}

function showLockBubble(cardEl, reqLvl) {
  document.querySelectorAll('.ev-speech-bubble').forEach(b => b.remove());
  const bubble = document.createElement('div');
  bubble.className = 'ev-speech-bubble';
  bubble.innerHTML = 'Unlock at level<br><span style="font-size:17px;color:#b45309;">' + reqLvl + ' and higher</span>';
  cardEl.appendChild(bubble);
  setTimeout(() => { if (bubble) bubble.remove(); }, 2500);
}

function updateEventsStatus() {
  if (typeof unlockedLvl !== 'undefined') {
    if (unlockedLvl >= 30) {
      const st1 = document.getElementById('fruits-day-status');
      const btn1 = document.getElementById('fruits-day-btn');
      if (st1) st1.textContent = 'Event Unlocked! Collect fruits';
      if (btn1) btn1.className = 'btn-ev-open-green';
    }
    if (unlockedLvl >= 50) {
      const st2 = document.getElementById('daily-quest-status');
      const btn2 = document.getElementById('daily-quest-btn');
      if (st2) st2.textContent = 'Quest Unlocked! Claim boosters';
      if (btn2) btn2.className = 'btn-ev-open-green';
    }
  }
}

// ১. Daily Reward পপ-আপ খোলা (প্রতিদিন ১টি বক্স ও ১টি বুস্টার)
function claimDailyEventReward() {
  const dayCount = parseInt(localStorage.getItem('candy_daily_day') || '1', 10);
  const todayStr = new Date().toDateString();
  const claimedToday = localStorage.getItem('candy_daily_claim') === todayStr;

  const dayBoosters = [
    { day: 1, icon: '✂️', name: 'Scissors' },
    { day: 2, icon: '🚀', name: 'Rocket' },
    { day: 3, icon: '💣', name: 'Bomb' },
    { day: 4, icon: '🍟', name: 'Chips' },
    { day: 5, icon: '🔄', name: 'Repeat' },
    { day: 6, icon: '🌈', name: '5-Color' }
  ];

  let gridHtml = '';
  dayBoosters.forEach(d => {
    const isDone = d.day < dayCount || (d.day === dayCount && claimedToday);
    gridHtml += '<div class="ev-day-box' + (isDone ? ' claimed' : '') + '">' +
      '<div style="font-size:13px;color:#78350f;">Day ' + d.day + '</div>' +
      '<div style="font-size:32px;margin:4px 0;">' + (isDone ? '✅' : '🎁') + '</div>' +
      '<div style="font-size:11px;color:#92400e;">' + d.icon + ' ' + d.name + '</div>' +
    '</div>';
  });

  const todayReward = dayBoosters[(dayCount - 1) % 6];
  const modal = document.getElementById('ev-modal-content');
  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Daily Reward</div>' +
    '<div style="color:#451a03;font-size:14px;">Play everyday to earn 1 Booster daily!</div>' +
    '<div class="ev-days-grid">' + gridHtml + '</div>' +
    '<div class="ev-today-box">' +
      '<div style="text-align:left;"><div style="font-size:16px;color:#78350f;">Today (Day ' + dayCount + ')</div><div style="font-size:13px;color:#b45309;">Reward: ' + todayReward.icon + ' 1x ' + todayReward.name + '</div></div>' +
      '<div style="font-size:40px;">🎁</div>' +
    '</div>' +
    (claimedToday
      ? '<button class="btn-ev-open-grey" style="width:100%;padding:10px;font-size:18px;" onclick="alert(\'⏳ আগামীকাল পরের বক্সটি খুলবে!\')">21:43:52 (Claimed)</button>'
      : '<button class="btn-ev-open-green" style="width:100%;padding:10px;font-size:20px;" onclick="collectDailyBox(\'' + todayReward.name + '\')">🎁 Open Box</button>'
    );

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function collectDailyBox(boosterName) {
  const todayStr = new Date().toDateString();
  let dayCount = parseInt(localStorage.getItem('candy_daily_day') || '1', 10);
  localStorage.setItem('candy_daily_claim', todayStr);
  localStorage.setItem('candy_daily_day', dayCount >= 7 ? 1 : dayCount + 1);
  alert('🎉 অভিনন্দন! আপনি আজকের গিফট বক্স থেকে 1x ' + boosterName + ' বুস্টার পেয়েছেন!');
  claimDailyEventReward();
}

// ২. Fruits Day (Level 30) এবং Daily Quest (Level 50) খোলা
function openSpecialEvent(name, reqLvl) {
  const btns = document.querySelectorAll('.ev-card');
  const targetCard = reqLvl === 30 ? btns[1] : btns[2];

  if (typeof unlockedLvl !== 'undefined' && unlockedLvl < reqLvl) {
    if (targetCard) showLockBubble(targetCard, reqLvl);
    return;
  }

  const modal = document.getElementById('ev-modal-content');
  if (reqLvl === 30) {
    // Fruits Day পপ-আপ (৩টি ফল, প্রতিদিন ৩টি Collect -> ১০০ ফলে ৫০ কয়েন, এবং পাশে Get বাটন)
    const fruitCount = parseInt(localStorage.getItem('candy_fruits_collected') || '0', 10);
    const todayStr = new Date().toDateString();
    const collectedToday = localStorage.getItem('candy_fruit_daily_date') === todayStr;

    modal.innerHTML =
      '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
      '<div class="ev-modal-header">Fruits Day</div>' +
      '<div style="color:#451a03;font-size:14px;margin-bottom:8px;">Collect 3 fruits daily! 100 fruits = 50 Coins</div>' +
      '<div style="background:#fffbeb;border:2.5px solid #d97706;border-radius:16px;padding:14px;margin-bottom:12px;">' +
        '<div style="display:flex;justify-content:space-around;font-size:48px;margin-bottom:8px;">' +
          '<span>🍓</span><span>🍊</span><span>🍇</span>' +
        '</div>' +
        '<div style="font-size:18px;color:#b45309;">Collected: <span id="fruit-prog-txt">' + fruitCount + '</span> / 100 🧺</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;">' +
        (collectedToday
          ? '<button class="btn-ev-open-grey" style="flex:1;padding:11px;font-size:17px;" onclick="alert(\'⏳ আজকের ৩টি ফল সংগ্রহ করা হয়েছে! আগামীকাল আবার আসুন।\')">✅ Collected Today</button>'
          : '<button id="fruit-collect-btn" class="btn-ev-open-green" style="flex:1;padding:11px;font-size:19px;" onclick="collectThreeFruits()">🍓 Collect (+3)</button>'
        ) +
        '<button class="btn-free-blue" style="width:auto;padding:11px 16px;font-size:15px;" onclick="getFruitAdReward()">🎬 Get</button>' +
      '</div>';
  } else {
    // Daily Quest পপ-আপ (Level 50 - বুস্টার কালেক্ট)
    modal.innerHTML =
      '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
      '<div class="ev-modal-header">Daily Quest</div>' +
      '<div style="color:#451a03;font-size:14px;margin-bottom:10px;">Claim your unlocked Quest Boosters!</div>' +
      '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:14px;">' +
        '<div class="ev-day-box"><div style="font-size:30px;">✂️</div><div>Scissors x1</div></div>' +
        '<div class="ev-day-box"><div style="font-size:30px;">🚀</div><div>Rocket x1</div></div>' +
        '<div class="ev-day-box"><div style="font-size:30px;">💣</div><div>Bomb x1</div></div>' +
        '<div class="ev-day-box"><div style="font-size:30px;">🌈</div><div>5-Color x1</div></div>' +
      '</div>' +
      '<button class="btn-ev-open-green" style="width:100%;padding:11px;font-size:19px;" onclick="claimQuestBoosters()">🎁 Collect Boosters</button>';
  }

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function collectThreeFruits() {
  const todayStr = new Date().toDateString();
  if (localStorage.getItem('candy_fruit_daily_date') === todayStr) {
    alert('⏳ আজকের ৩টি ফল ইতিমধ্যেই সংগ্রহ করা হয়েছে! আগামীকাল আবার আসুন।');
    return;
  }

  localStorage.setItem('candy_fruit_daily_date', todayStr);
  let fruitCount = parseInt(localStorage.getItem('candy_fruits_collected') || '0', 10) + 3;

  if (fruitCount >= 100) {
    fruitCount -= 100;
    if (typeof gold !== 'undefined') {
      gold += 50;
      localStorage.setItem('candy_gold', gold);
      document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
    }
    alert('🎉 অভিনন্দন! ১০০টি ফল পূর্ণ হয়েছে এবং আপনি ৫০ কয়েন (50 Coins) পেয়েছেন!');
  } else {
    alert('🍓 আজকের ৩টি ফল সংগ্রহ হয়েছে! মোট ফল: ' + fruitCount + '/100');
  }

  localStorage.setItem('candy_fruits_collected', fruitCount);
  openSpecialEvent('Fruits Day', 30);
}

function getFruitAdReward() {
  if (typeof watchAd === 'function') {
    watchAd(0); // অ্যাড দেখাবে
  }
  let fruitCount = parseInt(localStorage.getItem('candy_fruits_collected') || '0', 10) + 3;
  if (fruitCount >= 100) {
    fruitCount -= 100;
    if (typeof gold !== 'undefined') {
      gold += 50;
      localStorage.setItem('candy_gold', gold);
      document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
    }
    alert('🎉 অ্যাড দেখে ১০০টি ফল পূর্ণ হয়েছে! আপনি ৫০ কয়েন (50 Coins) পেয়েছেন!');
  } else {
    alert('🎬 অ্যাড দেখার জন্য ধন্যবাদ! আপনি বোনাস হিসেবে আরও +3 ফল পেয়েছেন (' + fruitCount + '/100)।');
  }
  localStorage.setItem('candy_fruits_collected', fruitCount);
  openSpecialEvent('Fruits Day', 30);
}

function claimQuestBoosters() {
  const todayStr = new Date().toDateString();
  if (localStorage.getItem('candy_quest_claim') === todayStr) {
    alert('⏳ আজকের Quest বুস্টার ইতিমধ্যেই নেওয়া হয়েছে!');
    return;
  }
  localStorage.setItem('candy_quest_claim', todayStr);
  alert('🎉 অভিনন্দন! আপনি সবগুলো Quest বুস্টার (✂️, 🚀, 💣, 🌈) সংগ্রহ করেছেন!');
  closeEventModal();
}

// অ্যাড কাউন্ট মেমোরিতে সেভ রাখা ও রিওয়ার্ড আনলক করার লজিক
let shopAdCounts = JSON.parse(localStorage.getItem('candy_shop_ads') || '{}');

function watchShopAdProgress(itemKey, targetAds, rewardCoins, label) {
  // একটি অ্যাড দেখানো হবে (watchAd ফাংশন থাকলে কল করবে)
  if (typeof watchAd === 'function') {
    watchAd(0); // শুধু অ্যাড দেখাবে, কয়েন দেবে টার্গেট পূর্ণ হলে
  }

  shopAdCounts[itemKey] = (shopAdCounts[itemKey] || 0) + 1;

  if (shopAdCounts[itemKey] >= targetAds) {
    // টার্গেট অ্যাড পূর্ণ হলে রিওয়ার্ড আনলক হবে এবং কাউন্টার আবার ০ হয়ে যাবে
    shopAdCounts[itemKey] = 0;
    localStorage.setItem('candy_shop_ads', JSON.stringify(shopAdCounts));

    // কয়েন যোগ করা
    if (typeof gold !== 'undefined') {
      gold += rewardCoins;
      localStorage.setItem('candy_gold', gold);
      document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
    }

    alert('🎉 অভিনন্দন! ' + targetAds + 'টি অ্যাড পূর্ণ হয়েছে! আপনি ' + label + ' (' + rewardCoins + ' Coins ও বুস্টার) পেয়েছেন!');
  } else {
    localStorage.setItem('candy_shop_ads', JSON.stringify(shopAdCounts));
  }

  // বাটনের কাউন্টার (যেমন 1/50) আপডেট করার জন্য শপ রিফ্রেশ করা
  const container = document.getElementById('shop-items-container');
  if (container) {
    container.innerHTML = '';
    renderShopItems();
  }
}

function claimShopReward(coins, label) {
  alert('💳 ' + label + ' (' + coins + ' Coins) কেনার জন্য পেমেন্ট গেটওয়ে প্রস্তুত হচ্ছে। আপাতত পাশের Free (Ads) বাটনে টার্গেট অ্যাড দেখে ফ্রিতে নিন!');
}

function renderShopItems() {
  const container = document.getElementById('shop-items-container');
  if (!container || container.innerHTML !== '') return;

  const bundles = [
    { key: "b_beg", name: "Beginner's Bundle", coins: 145, price: "$1.99", targetAds: 50, qty: 1, superQty: 2, pink: true, leftTag: "Only one chance!", rightTag: "560% UP!" },
    { key: "b_fru", name: "Fruits Bundle", coins: 100, price: "$3.99", targetAds: 100, qty: 1, superQty: 1 },
    { key: "b_jam", name: "Fruits Jam Bundle", coins: 330, price: "$7.99", targetAds: 200, qty: 1, superQty: 1 },
    { key: "b_tar", name: "Fruits Tart Bundle", coins: 700, price: "$15.99", targetAds: 300, qty: 3, superQty: 3, rightTag: "Most Popular" },
    { key: "b_box", name: "Fruits Box Bundle", coins: 1200, price: "$24.99", targetAds: 550, qty: 5, superQty: 5 },
    { key: "b_gar", name: "Fruits Garden Bundle", coins: 2600, price: "$49.99", targetAds: 1000, qty: 12, superQty: 12 },
    { key: "b_par", name: "Fruits Party Bundle", coins: 5500, price: "$99.99", targetAds: 1200, qty: 25, superQty: 25, rightTag: "Best Value" }
  ];

  let html = '';
  bundles.forEach(b => {
    const watched = shopAdCounts[b.key] || 0;
    html += '<div class="shop-card' + (b.pink ? ' pink-card' : '') + '">' +
      (b.leftTag ? '<div class="shop-ribbon-left">' + b.leftTag + '</div>' : '') +
      (b.rightTag ? '<div class="shop-badge-right">' + b.rightTag + '</div>' : '') +
      '<div class="shop-card-title">' + b.name + '</div>' +
      '<div class="shop-card-body">' +
        '<div class="shop-items-grid">' +
          '<div class="shop-coin-row"><img src="Coin bar.PNG" style="width:24px;height:24px;"> ' + b.coins + '</div>' +
          '<div>✂️ x' + b.qty + '</div><div>🍟 x' + b.qty + '</div>' +
          '<div>🚀 x' + b.qty + '</div><div>💣 x' + b.qty + '</div>' +
          '<div>🧨 x' + b.qty + '</div><div>🌈 x' + b.superQty + '</div>' +
          '<div>🔄 x' + b.qty + '</div><div>🎁 x' + b.qty + '</div>' +
        '</div>' +
        '<div class="shop-btn-col">' +
          '<img src="Gift.png" style="width:68px;height:68px;object-fit:contain;filter:drop-shadow(0 4px 5px rgba(0,0,0,0.4));">' +
          '<button class="btn-buy-green" onclick="claimShopReward(' + b.coins + ', \'' + b.name + '\')">' + b.price + '</button>' +
          '<button class="btn-free-blue" onclick="watchShopAdProgress(\'' + b.key + '\', ' + b.targetAds + ', ' + b.coins + ', \'' + b.name + '\')">🎬 Free (' + watched + '/' + b.targetAds + ')</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  });

  const coinPacks = [
    { key: "c_8", coins: 8, price: "Free", targetAds: 3, onlyFree: true },
    { key: "c_70", coins: 70, price: "$1.99", targetAds: 25 },
    { key: "c_200", coins: 200, price: "$4.99", targetAds: 70 },
    { key: "c_420", coins: 420, price: "$9.99", targetAds: 150 },
    { key: "c_870", coins: 870, price: "$19.99", targetAds: 300 },
    { key: "c_1800", coins: 1800, price: "$39.99", targetAds: 500 },
    { key: "c_3800", coins: 3800, price: "$79.99", targetAds: 1000 }
  ];

  coinPacks.forEach(c => {
    const watched = shopAdCounts[c.key] || 0;
    html += '<div class="coin-strip-row">' +
      '<div class="coin-strip-left"><img src="Coin bar.PNG" style="width:32px;height:32px;"> <span>' + c.coins + '</span></div>' +
      '<div class="coin-strip-btns">' +
        (c.onlyFree
          ? '<button class="btn-free-blue" style="padding:8px 16px;" onclick="watchShopAdProgress(\'' + c.key + '\', ' + c.targetAds + ', ' + c.coins + ', \'' + c.coins + ' Coins\')">🎬 Free (' + watched + '/' + c.targetAds + ')</button>'
          : '<button class="btn-buy-green" style="padding:7px 14px;" onclick="claimShopReward(' + c.coins + ', \'' + c.coins + ' Coins\')">' + c.price + '</button>' +
            '<button class="btn-free-blue" style="padding:7px 12px;" onclick="watchShopAdProgress(\'' + c.key + '\', ' + c.targetAds + ', ' + c.coins + ', \'' + c.coins + ' Coins\')">🎬 Free (' + watched + '/' + c.targetAds + ')</button>'
        ) +
      '</div>' +
    '</div>';
  });

  container.innerHTML = html;
}
// Save your progress পপ-আপ (Google ও Facebook লগইন লিংকসহ)
function openSaveModal() {
  const savedProvider = localStorage.getItem('candy_linked_provider') || '';
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Save your progress</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:18px;margin:6px 0 14px 0;box-shadow:inset 0 2px 4px rgba(0,0,0,0.1);">' +
      '<img src="Save 2.png" alt="Save" style="width:84px;height:84px;object-fit:contain;filter:drop-shadow(0 5px 6px rgba(0,0,0,0.45));">' +
    '</div>' +
    '<div style="color:#ffffff;font-size:15px;line-height:1.4;text-shadow:0 2px 2px #3b1e06;margin-bottom:16px;">' +
      'Sign in to save your progress and continue playing on any device!' +
    '</div>' +
    (savedProvider
      ? '<div style="background:#16a34a;color:#fff;padding:10px;border-radius:14px;border:2px solid #bbf7d0;margin-bottom:12px;font-size:14px;">✅ Linked with ' + savedProvider + ' (Level ' + (typeof unlockedLvl !== 'undefined' ? unlockedLvl : 1) + ')</div>'
      : ''
    ) +
    '<button onclick="linkGameAccount(\'Google\')" style="width:100%;display:flex;align-items:center;justify-content:center;gap:12px;background:#ffffff;color:#1f2937;border:2.5px solid #e5e7eb;border-radius:28px;padding:12px 16px;font-size:17px;margin-bottom:12px;box-shadow:0 4px 0 #9ca3af;cursor:pointer;">' +
      '<svg width="24" height="24" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>' +
      '<span>Sign in with Google</span>' +
    '</button>' +
    '<button onclick="linkGameAccount(\'Facebook\')" style="width:100%;display:flex;align-items:center;justify-content:center;gap:12px;background:#1877F2;color:#ffffff;border:2.5px solid #93c5fd;border-radius:28px;padding:12px 16px;font-size:17px;box-shadow:0 4px 0 #1e3a8a;cursor:pointer;">' +
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="#ffffff"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>' +
      '<span>Sign in with Facebook</span>' +
    '</button>';

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function linkGameAccount(provider) {
  localStorage.setItem('candy_linked_provider', provider);
  const curLvl = typeof unlockedLvl !== 'undefined' ? unlockedLvl : 1;
  const curGold = typeof gold !== 'undefined' ? gold : 0;
  localStorage.setItem('candy_lvl', curLvl);
  localStorage.setItem('candy_gold', curGold);

  // Google বা Facebook-এর আসল লগইন পেজ ওপেন করা
  if (provider === 'Google') {
    window.open('https://google.com', '_blank');
  } else if (provider === 'Facebook') {
    window.open('https://facebook.com', '_blank');
  }

  openSaveModal();
}
// ১. Beginner's Bundle পপ-আপ (ছবি ১-এর মতো)
function openBeginnerModal() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  const watched = (typeof shopAdCounts !== 'undefined' && shopAdCounts['b_beg']) ? shopAdCounts['b_beg'] : 0;

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div style="background:linear-gradient(180deg,#fce7f3,#f9a8d4);border:4px solid #f472b6;border-radius:20px;padding:14px 12px 16px 12px;position:relative;overflow:hidden;">' +
      '<div style="position:absolute;top:12px;left:-28px;background:#dc2626;color:#fff;font-size:10px;padding:4px 30px;transform:rotate(-42deg);border:1.5px solid #fef08a;box-shadow:0 2px 4px rgba(0,0,0,0.4);">Only<br>one chance!</div>' +
      '<div style="font-size:23px;color:#6b21a8;text-shadow:0 1.5px 0 #fff;margin-bottom:6px;">Beginner\'s Bundle</div>' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:8px;">' +
        '<img src="Coin.png" style="width:58px;height:58px;object-fit:contain;filter:drop-shadow(0 4px 5px rgba(0,0,0,0.4));">' +
        '<div><div style="text-decoration:line-through;color:#dc2626;font-size:16px;">70</div><div style="font-size:30px;color:#451a03;line-height:1;">145</div></div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.7);border:2px solid #f472b6;border-radius:14px;padding:8px 10px;margin-bottom:12px;">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px 12px;font-size:15px;color:#3b1800;text-align:left;">' +
          '<div>✂️ x1</div><div>🍟 x1</div>' +
          '<div>🚀 x1</div><div>💣 x1</div>' +
          '<div>🧨 x1</div><div>🌈 x2</div>' +
          '<div>🔄 x2</div><div>🎁 x1</div>' +
        '</div>' +
        '<div style="position:relative;">' +
          '<img src="Beginner .png" style="width:82px;height:82px;object-fit:contain;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.45));">' +
          '<div style="position:absolute;bottom:-4px;right:-4px;background:radial-gradient(circle,#ef4444,#991b1b);color:#fef08a;font-size:12px;padding:5px 7px;border-radius:50%;border:2px solid #fef08a;line-height:1.1;">560%<br>UP!</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<button class="btn-buy-green" style="flex:1;font-size:20px;padding:10px;" onclick="claimShopReward(145, \'Beginner\\\'s Bundle\')">$1.99</button>' +
        '<button class="btn-free-blue" style="flex:1;font-size:14px;padding:10px;" onclick="watchShopAdProgress(\'b_beg\', 50, 145, \'Beginner\\\'s Bundle\'); openBeginnerModal();">🎬 Free (' + watched + '/50)</button>' +
      '</div>' +
    '</div>';

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

// ২. Get free coins! পপ-আপ (ছবি ২-এর মতো)
function openFreeCoinsModal() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  const todayStr = new Date().toDateString();
  let dailyAdData = JSON.parse(localStorage.getItem('candy_free_coin_ads') || '{"date":"","count":0}');
  if (dailyAdData.date !== todayStr) dailyAdData = { date: todayStr, count: 0 };

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Get free coins!</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:14px 12px;margin:6px 0 14px 0;">' +
      '<div style="display:inline-block;background:#78350f;color:#fff;padding:4px 16px;border-radius:14px;font-size:14px;margin-bottom:10px;">⏱️ 14:10:20</div>' +
      '<div style="position:relative;margin:4px 0 10px 0;">' +
        '<img src="Coin.png" style="width:110px;height:85px;object-fit:contain;filter:drop-shadow(0 5px 6px rgba(0,0,0,0.4));">' +
        '<div style="font-size:28px;color:#b45309;text-shadow:0 1.5px 0 #fff;margin-top:-10px;">+8</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-around;background:rgba(180,83,9,0.15);border-radius:12px;padding:8px;margin-bottom:10px;font-size:16px;color:#451a03;">' +
        '<div>🍟 x1</div><div>💣 x1</div><div>🌈 x1</div>' +
      '</div>' +
      '<div style="font-size:13px;color:#5c2d00;line-height:1.35;">Receive 8 extra coins &amp;<br>3 bonus boosters -<br>3 times a day!</div>' +
    '</div>' +
    (dailyAdData.count >= 3
      ? '<button class="btn-ev-open-grey" style="width:100%;padding:12px;font-size:18px;" onclick="alert(\'⏳ আজকের ৩টি ফ্রি অ্যাড নেওয়া শেষ! আগামীকাল আবার নিন।\')">✅ Watch AD (3/3)</button>'
      : '<button class="btn-free-blue" style="width:100%;padding:12px;font-size:19px;" onclick="claimDailyFreeCoinAd()">🎬 Watch AD (' + dailyAdData.count + '/3)</button>'
    );

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function claimDailyFreeCoinAd() {
  const todayStr = new Date().toDateString();
  let dailyAdData = JSON.parse(localStorage.getItem('candy_free_coin_ads') || '{"date":"","count":0}');
  if (dailyAdData.date !== todayStr) dailyAdData = { date: todayStr, count: 0 };
  if (dailyAdData.count >= 3) return;

  if (typeof watchAd === 'function') watchAd(8);
  dailyAdData.count += 1;
  localStorage.setItem('candy_free_coin_ads', JSON.stringify(dailyAdData));
  alert('🎉 অভিনন্দন! আপনি +8 Coins এবং ৩টি বোনাস বুস্টার (🍟, 💣, 🌈) পেয়েছেন!');
  openFreeCoinsModal();
}

// ৩. Piggy Bank পপ-আপ (১৫০টি অ্যাড পূর্ণ হলে ভাঙানো যাবে)
function openPiggyModal() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  const piggyCoins = parseInt(localStorage.getItem('candy_piggy_coins') || '418', 10);
  const piggyAds = parseInt(localStorage.getItem('candy_piggy_ads') || '0', 10);
  const pct = Math.min(100, Math.round((piggyCoins / 420) * 100));

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Piggy Bank</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:14px 12px;margin:6px 0 14px 0;">' +
      '<div style="display:inline-flex;align-items:center;gap:6px;background:#78350f;color:#fff;padding:4px 16px;border-radius:16px;font-size:18px;margin-bottom:8px;">' +
        '<img src="Coin bar.PNG" style="width:22px;height:22px;"> <span>' + piggyCoins + '</span>' +
      '</div>' +
      '<div><img src="Piggy coin.png" style="width:125px;height:110px;object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,0.45));"></div>' +
      '<div style="background:#78350f;border-radius:12px;padding:3px;margin:8px 0 4px 0;border:2px solid #b45309;">' +
        '<div style="width:' + pct + '%;height:14px;background:linear-gradient(90deg,#84cc16,#22c55e);border-radius:8px;"></div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;font-size:13px;color:#78350f;margin-bottom:8px;"><span>0</span><span>200</span><span>420</span></div>' +
      '<div style="font-size:17px;color:#16a34a;margin-bottom:2px;">Great!</div>' +
      '<div style="font-size:13px;color:#5c2d00;line-height:1.35;">Watch 150 ads to break for FREE,<br>or buy the piggy bank anytime!</div>' +
    '</div>' +
    '<div style="display:flex;gap:8px;">' +
      '<button class="btn-buy-green" style="flex:1;font-size:20px;padding:10px;" onclick="alert(\'💳 পিগি ব্যাংক কেনার পেমেন্ট গেটওয়ে প্রস্তুত হচ্ছে!\')">$4.99</button>' +
      '<button class="btn-free-blue" style="flex:1;font-size:14px;padding:10px;" onclick="breakPiggyWithAd()">🎬 Free (' + piggyAds + '/150)</button>' +
    '</div>';

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function breakPiggyWithAd() {
  const piggyCoins = parseInt(localStorage.getItem('candy_piggy_coins') || '418', 10);
  if (piggyCoins < 200) {
    alert('🔒 পিগি ব্যাংক ভাঙাতে কমপক্ষে ২০০ কয়েন জমা হতে হবে!');
    return;
  }

  if (typeof watchAd === 'function') watchAd(0);

  let piggyAds = parseInt(localStorage.getItem('candy_piggy_ads') || '0', 10) + 1;

  if (piggyAds >= 150) {
    localStorage.setItem('candy_piggy_ads', '0');
    localStorage.setItem('candy_piggy_coins', '0');
    if (typeof gold !== 'undefined') {
      gold += piggyCoins;
      localStorage.setItem('candy_gold', gold);
      document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
    }
    const hud = document.getElementById('piggy-hud-val');
    if (hud) hud.textContent = '0';
    alert('🐷🎉 অভিনন্দন! ১৫০টি অ্যাড পূর্ণ হয়েছে এবং আপনি পিগি ব্যাংক থেকে ' + piggyCoins + ' Coins সংগ্রহ করেছেন!');
    closeEventModal();
  } else {
    localStorage.setItem('candy_piggy_ads', piggyAds);
    openPiggyModal();
  }
}
// বামপাশের Gift বাটনের জন্য Daily Booster Gift Box পপ-আপ
function openGiftBoxModal() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  const todayStr = new Date().toDateString();
  const claimedToday = localStorage.getItem('candy_gift_box_date') === todayStr;

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Daily Gift Box</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:14px 12px;margin:6px 0 14px 0;">' +
      '<img src="Gift.png" alt="Gift" style="width:82px;height:82px;object-fit:contain;filter:drop-shadow(0 5px 6px rgba(0,0,0,0.45));margin-bottom:6px;">' +
      '<div style="font-size:14px;color:#5c2d00;margin-bottom:10px;">Watch 1 short ad to claim 1 random Booster daily!</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;background:rgba(180,83,9,0.12);padding:10px;border-radius:14px;">' +
        '<div style="background:#fff;border:1.5px solid #d97706;border-radius:10px;padding:6px;"><div style="font-size:26px;">✂️</div><div style="font-size:11px;color:#78350f;">Scissors</div></div>' +
        '<div style="background:#fff;border:1.5px solid #d97706;border-radius:10px;padding:6px;"><div style="font-size:26px;">🚀</div><div style="font-size:11px;color:#78350f;">Rocket</div></div>' +
        '<div style="background:#fff;border:1.5px solid #d97706;border-radius:10px;padding:6px;"><div style="font-size:26px;">💣</div><div style="font-size:11px;color:#78350f;">Bomb</div></div>' +
        '<div style="background:#fff;border:1.5px solid #d97706;border-radius:10px;padding:6px;"><div style="font-size:26px;">🍟</div><div style="font-size:11px;color:#78350f;">Chips</div></div>' +
        '<div style="background:#fff;border:1.5px solid #d97706;border-radius:10px;padding:6px;"><div style="font-size:26px;">🔄</div><div style="font-size:11px;color:#78350f;">Repeat</div></div>' +
        '<div style="background:#fff;border:1.5px solid #d97706;border-radius:10px;padding:6px;"><div style="font-size:26px;">🌈</div><div style="font-size:11px;color:#78350f;">5-Color</div></div>' +
      '</div>' +
    '</div>' +
    (claimedToday
      ? '<button class="btn-ev-open-grey" style="width:100%;padding:12px;font-size:18px;" onclick="alert(\'⏳ আজকের গিফট বক্স নেওয়া হয়ে গেছে! আগামীকাল আবার আসুন।\')">✅ Claimed Today</button>'
      : '<button class="btn-ev-open-green" style="width:100%;padding:12px;font-size:20px;" onclick="claimDailyBoosterGift()">🎬 Claim (Watch Ad)</button>'
    );

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function claimDailyBoosterGift() {
  const todayStr = new Date().toDateString();
  if (localStorage.getItem('candy_gift_box_date') === todayStr) {
    alert('⏳ আজকের গিফট বক্স ইতিমধ্যেই নেওয়া হয়ে গেছে! আগামীকাল আবার আসুন।');
    return;
  }

  // ১টি অ্যাড শো করবে
  if (typeof watchAd === 'function') watchAd(0);

  const allBoosters = [
    { icon: '✂️', name: 'Scissors' },
    { icon: '🚀', name: 'Rocket' },
    { icon: '💣', name: 'Bomb' },
    { icon: '🍟', name: 'Chips Packet' },
    { icon: '🔄', name: 'Repeat' },
    { icon: '🌈', name: '5-Color Super Booster' }
  ];
  const won = allBoosters[Math.floor(Math.random() * allBoosters.length)];

  localStorage.setItem('candy_gift_box_date', todayStr);
  alert('🎁🎉 অভিনন্দন! অ্যাড দেখার পর আপনি গিফট বক্স থেকে 1x ' + won.icon + ' ' + won.name + ' জিতেছেন!');
  openGiftBoxModal();
}
 // কাঠের থিমের পূর্ণাঙ্গ Setting পপ-আপ (BGM, SFX, PUSH, HAPTIC ও ইউজার ID সহ)
let setBgmOn = localStorage.getItem('candy_set_bgm') !== 'false';
let setSfxOn = localStorage.getItem('candy_set_sfx') !== 'false';
let setPushOn = localStorage.getItem('candy_set_push') !== 'false';
let setHapticOn = localStorage.getItem('candy_set_haptic') !== 'false';

function getOrCreateUserId() {
  let uid = localStorage.getItem('candy_user_uuid');
  if (!uid) {
    uid = 'de798ff2-d883-43e1-' + Math.random().toString(16).slice(2, 6) + '-' + Math.random().toString(16).slice(2, 14);
    localStorage.setItem('candy_user_uuid', uid);
  }
  return uid;
}

function openWoodSettings() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  const uid = getOrCreateUserId();

  const greenCircle = 'width:62px;height:62px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#86efac,#16a34a);border:3px solid #dcfce7;box-shadow:0 4px 0 #14532d,0 5px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:28px;color:#fff;cursor:pointer;margin:0 auto 5px auto;position:relative;';
  const slashHtml = '<div style="position:absolute;width:44px;height:4px;background:#14532d;transform:rotate(-45deg);border-radius:2px;"></div>';

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Setting</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:16px 12px 14px 12px;margin:4px 0 12px 0;">' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:16px;">' +
        '<div onclick="toggleSettingOpt(\'bgm\')"><div style="' + greenCircle + '">🎵' + (!setBgmOn ? slashHtml : '') + '</div><div style="font-size:13px;color:#5c2d00;">BGM</div></div>' +
        '<div onclick="toggleSettingOpt(\'sfx\')"><div style="' + greenCircle + '">🔊' + (!setSfxOn ? slashHtml : '') + '</div><div style="font-size:13px;color:#5c2d00;">SFX</div></div>' +
        '<div onclick="toggleSettingOpt(\'push\')"><div style="' + greenCircle + '">🔔' + (!setPushOn ? slashHtml : '') + '</div><div style="font-size:13px;color:#5c2d00;">PUSH</div></div>' +
        '<div onclick="toggleSettingOpt(\'haptic\')"><div style="' + greenCircle + '">📳' + (!setHapticOn ? slashHtml : '') + '</div><div style="font-size:13px;color:#5c2d00;">HAPTIC</div></div>' +
      '</div>' +
      '<button class="btn-buy-green" style="width:88%;font-size:21px;padding:11px;margin-bottom:12px;border-radius:26px;" onclick="window.open(\'https://t.me\')">Support</button>' +
      '<button class="btn-buy-green" style="width:88%;font-size:21px;padding:11px;margin-bottom:14px;border-radius:26px;" onclick="alert(\'⭐⭐⭐⭐⭐ ধন্যবাদ! গেমটিকে ৫ স্টার রেটিং দেওয়ার জন্য!\')">Rate Us</button>' +
      '<button class="btn-free-blue" style="width:88%;font-size:19px;padding:12px;margin-bottom:16px;border-radius:26px;position:relative;" onclick="openSaveModal()">' +
        '<img src="Save 2.png" style="width:36px;height:36px;position:absolute;left:10px;top:50%;transform:translateY(-50%);">' +
        '<span style="margin-left:20px;">Save your progress</span>' +
      '</button>' +
      '<div style="text-align:left;padding-left:6px;">' +
        '<span onclick="confirmDeleteProgress()" style="color:#92400e;font-size:13px;cursor:pointer;text-decoration:underline;">Delete Account</span>' +
      '</div>' +
    '</div>' +
    '<div onclick="copyGameUserId(\'' + uid + '\')" style="color:#ffffff;font-size:12px;text-shadow:0 2px 2px #3b1e06;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">' +
      '<span>ID : ' + uid + '</span> <span>📋</span>' +
    '</div>';

  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function toggleSettingOpt(type) {
  if (type === 'bgm') {
    setBgmOn = !setBgmOn;
    localStorage.setItem('candy_set_bgm', setBgmOn);
    const bgmEl = document.getElementById('bg-music');
    if (bgmEl) {
      if (setBgmOn) bgmEl.play().catch(()=>{});
      else bgmEl.pause();
    }
  } else if (type === 'sfx') {
    setSfxOn = !setSfxOn;
    localStorage.setItem('candy_set_sfx', setSfxOn);
    window.sfxMuted = !setSfxOn;
  } else if (type === 'push') {
    setPushOn = !setPushOn;
    localStorage.setItem('candy_set_push', setPushOn);
  } else if (type === 'haptic') {
    setHapticOn = !setHapticOn;
    localStorage.setItem('candy_set_haptic', setHapticOn);
    if (setHapticOn && navigator.vibrate) navigator.vibrate(40);
  }
  openWoodSettings();
}

function copyGameUserId(uid) {
  if (navigator.clipboard) navigator.clipboard.writeText(uid);
  alert('📋 আপনার গেম ID কপি করা হয়েছে:\n' + uid);
}

function confirmDeleteProgress() {
  if (confirm('⚠️ আপনি কি নিশ্চিত যে আপনার সব লেভেল ও কয়েন মুছে নতুন করে শুরু করতে চান?')) {
    localStorage.clear();
    location.reload();
  }
}
// টেনিস বল বাউন্স, +10 পপ-আপ এবং নিচে বাউন্স করে উপরের টার্গেট বক্সে উড়ে যাওয়ার ইঞ্জিন
function triggerBouncePopAndFly(cellEl, imgSrc) {
  if (!cellEl) return;
  const rect = cellEl.getBoundingClientRect();
  const startX = rect.left + rect.width / 2;
  const startY = rect.top + rect.height / 2;

  // ১. সোনালী 10 পয়েন্ট পপ-আপ
  const ten = document.createElement('div');
  ten.className = 'pop-ten-label';
  ten.textContent = '10';
  ten.style.left = startX + 'px';
  ten.style.top = startY + 'px';
  document.body.appendChild(ten);
  setTimeout(() => ten.remove(), 650);

  // ২. নিচে বাউন্স করে উপরের টার্গেট বক্সে উড়ে যাওয়া (ভিডিওর 0:01 - 0:04 এর মতো)
  const targetBox = document.getElementById('target');
  if (targetBox && imgSrc) {
    const tRect = targetBox.getBoundingClientRect();
    const endX = tRect.left + tRect.width / 2;
    const endY = tRect.top + tRect.height / 2;

    const flyer = document.createElement('img');
    flyer.src = imgSrc;
    flyer.className = 'flying-target-fruit';
    flyer.style.left = (startX - 19) + 'px';
    flyer.style.top = (startY - 19) + 'px';
    document.body.appendChild(flyer);

    // প্রথমে নিচের দিকে টেনিস বলের মতো বাউন্স করে নেমে তারপর উপরের বক্সে উড়ে যাবে
    flyer.animate([
      { transform: 'translate(0, 0) scale(1)', offset: 0 },
      { transform: 'translate(0, 14px) scale(1.08, 0.92)', offset: 0.25 },
      { transform: 'translate(0, 6px) scale(0.98, 1.03)', offset: 0.42 },
      { transform: 'translate(' + (endX - startX) + 'px, ' + (endY - startY) + 'px) scale(0.55)', offset: 1 }
    ], {
      duration: 720,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards'
    });

    setTimeout(() => {
      flyer.remove();
      // টার্গেট বক্সে ঢোকার সময় হালকা বাউন্স
      targetBox.parentElement.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.25)' },
        { transform: 'scale(1)' }
      ], { duration: 220 });
    }, 720);
  }
}

// বোর্ডে নতুন ফল বসলে অটোমেটিক টেনিস বলের মতো বাউন্স ড্রপ চালু রাখা
(function initTennisBoardObserver() {
  const boardEl = document.getElementById('board');
  if (!boardEl) return;
  const obs = new MutationObserver(mutations => {
    mutations.forEach(m => {
      m.addedNodes.forEach(node => {
        if (node.nodeType === 1) {
          node.classList.add('fruit-drop-bounce');
          setTimeout(() => node.classList.remove('fruit-drop-bounce'), 450);
        }
      });
    });
  });
  obs.observe(boardEl, { childList: true, subtree: true });
})();
// --- ফল ফাটা, টুকরো ছিটকে পড়া ও ঝিলিমিলি আলোর আপগ্রেড ---
const _origBlastFX = typeof blastFX === 'function' ? blastFX : null;

window.blastFX = function(cell, fIdx, pts) {
    // আগের স্কোর বা সাউন্ড ইফেক্ট বজায় রাখা
    if (_origBlastFX) _origBlastFX(cell, fIdx, pts);
    if (!cell) return;

    const rect = cell.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    // ফলের আসল ছবি ও ব্যাকআপ কালার (সবুজ আপেল, কমলা, স্ট্রবেরি, আঙুর, ব্লুবেরি)
    const imgEl = cell.querySelector('img');
    const imgSrc = imgEl ? imgEl.src : '';
    const fallbackColors = ['#7cfc00', '#ffa500', '#ff2a4b', '#9b30ff', '#1e90ff'];
    const baseColor = fallbackColors[fIdx] || '#ffbe0b';

    // ১. ফলের ছোট টুকরো ও রসের ছিটে চারদিকে ছিটকে পড়া (১৪টি টুকরো)
    for (let i = 0; i < 14; i++) {
        const chunk = document.createElement('div');
        chunk.className = 'fruit-splatter';
        const size = Math.random() * 8 + 5; // 5px থেকে 13px টুকরো
        chunk.style.width = size + 'px';
        chunk.style.height = size + 'px';
        chunk.style.left = cx + 'px';
        chunk.style.top = cy + 'px';

        if (imgSrc) {
            chunk.style.backgroundImage = `url('${imgSrc}')`;
            chunk.style.backgroundPosition = `${Math.random() * 100}% ${Math.random() * 100}%`;
        } else {
            chunk.style.backgroundColor = baseColor;
        }

        const angle = (Math.PI * 2 * i) / 14 + (Math.random() * 0.4);
        const dist = Math.random() * 65 + 25;
        chunk.style.setProperty('--sx', (Math.cos(angle) * dist) + 'px');
        chunk.style.setProperty('--sy', (Math.sin(angle) * dist) + 'px');

        document.body.appendChild(chunk);
        setTimeout(() => chunk.remove(), 680);
    }

    // ২. ঝিলিমিলি তারা বা আলো (৮টি স্পার্কেল)
    for (let i = 0; i < 8; i++) {
        const star = document.createElement('div');
        star.className = 'sparkle-star';
        star.textContent = i % 2 === 0 ? '✦' : '✨';
        star.style.left = cx + 'px';
        star.style.top = cy + 'px';
        star.style.fontSize = (Math.random() * 10 + 13) + 'px';

        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 55 + 15;
        star.style.setProperty('--tx', (Math.cos(angle) * dist) + 'px');
        star.style.setProperty('--ty', (Math.sin(angle) * dist) + 'px');

        document.body.appendChild(star);
        setTimeout(() => star.remove(), 750);
    }
};
// ১. মূল গেমের আসল missionType ও targetFruitId অনুযায়ী উপরের বক্স ও সাদা বরফ নিয়ন্ত্রণ
function applyTrueMissionUI() {
    const gs = document.getElementById('game-screen');
    const hc = document.querySelector('#game-screen .hud-center');
    const tEl = document.getElementById('target');
    if (!hc || !tEl) return;

    // 'Target:' লেখাটি সরিয়ে শুধু সংখ্যা রাখা
    if (tEl.parentElement) {
        tEl.parentElement.childNodes.forEach(n => {
            if (n.nodeType === 3 && n.textContent.includes('Target')) n.textContent = '';
        });
    }

    // শুধু 'jelly' মিশন লেভেলেই সাদা বরফ বক্স দেখাবে, বাকি লেভেলে লুকাবে
    if (gs && typeof missionType !== 'undefined') {
        if (missionType === 'jelly') gs.classList.remove('no-jelly-mission');
        else gs.classList.add('no-jelly-mission');
    }

    // উপরের বড় টার্গেট ছবি আপডেট রাখা
    const iconEl = document.getElementById('mission-icon-badge');
    if (iconEl && typeof missionType !== 'undefined') {
        let wantHTML = '';
        if (missionType === 'fruit' && typeof RAW_FRUITS !== 'undefined' && RAW_FRUITS[targetFruitId]) {
            wantHTML = `<img src="${RAW_FRUITS[targetFruitId]}">`;
        } else if (missionType === 'box') {
            wantHTML = `<div style="width:40px;height:40px;border-radius:8px;background:linear-gradient(180deg,#b87a42,#7a481d);border:2.5px solid #4d290a;display:flex;align-items:center;justify-content:center;font-size:22px;">📦</div>`;
        } else if (missionType === 'juice') {
            wantHTML = '🍹';
        } else {
            wantHTML = `<div style="width:38px;height:38px;border-radius:9px;background:rgba(210,240,255,0.9);border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;font-size:22px;">❄️</div>`;
        }
        if (iconEl.innerHTML !== wantHTML) iconEl.innerHTML = wantHTML;
    }
}
setInterval(applyTrueMissionUI, 100);

// ২. মূল গেমের flyToTarget ফাংশন আপগ্রেড: আসল টার্গেট আইটেমটি নিচে বাউন্স করে উড়ে গিয়ে উপরের ছবিতে মিশবে
window.flyToTarget = function(cell, fIdx, iconStr = '') {
      const iconEl = document.querySelector('#target img') || document.getElementById('mission-icon-badge') || document.getElementById('target');
    if (!cell || !iconEl) return;

    const s = cell.getBoundingClientRect();
    const d = iconEl.getBoundingClientRect();
    if (s.width === 0 || d.width === 0) return;

    const sx = s.left + s.width / 2, sy = s.top + s.height / 2;
    const ex = d.left + d.width / 2, ey = d.top + d.height / 2;

    const fly = document.createElement('div');
    fly.className = 'slow-arc-fly';
    fly.style.left = sx + 'px';
    fly.style.top = sy + 'px';

    // আসল মিশন অনুযায়ী সঠিক আইটেম উড়ে যাবে (ফল হলে আসল টার্গেট ফল, বক্স হলে বক্স, বরফ হলে বরফ)
    if (typeof missionType !== 'undefined') {
        if (missionType === 'fruit' && typeof RAW_FRUITS !== 'undefined' && RAW_FRUITS[targetFruitId]) {
            fly.innerHTML = `<img src="${RAW_FRUITS[targetFruitId]}">`;
        } else if (missionType === 'box') {
            fly.innerHTML = `<div style="width:40px;height:40px;border-radius:8px;background:linear-gradient(180deg,#b87a42,#7a481d);border:2.5px solid #4d290a;display:flex;align-items:center;justify-content:center;font-size:22px;">📦</div>`;
        } else if (missionType === 'juice') {
            fly.textContent = '🍹';
        } else {
            fly.innerHTML = `<div style="width:38px;height:38px;border-radius:9px;background:rgba(210,240,255,0.9);border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;font-size:22px;">❄️</div>`;
        }
    }

    document.body.appendChild(fly);

    const cx = (sx + ex) / 2 + (sx > ex ? 45 : -45);
    const cy = (sy + ey) / 2;

    fly.animate([
        { transform: 'translate(-50%, -50%) scale(1)', offset: 0 },
        { transform: 'translate(-50%, calc(-50% + 28px)) scale(1.15)', offset: 0.25 },
        { transform: `translate(calc(-50% + ${cx - sx}px), calc(-50% + ${cy - sy}px)) scale(1.05)`, offset: 0.65 },
        { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(1)`, offset: 1 }
    ], { duration: 1050, easing: 'ease-in-out' }).onfinish = () => {
        fly.remove();
        iconEl.animate([
            { transform: 'scale(1)' },
            { transform: 'scale(1.28)' },
            { transform: 'scale(1)' }
        ], { duration: 240 });
    };
};
// --- নিচের ৪টি বুস্টারের (উড়ে গিয়ে কাঁচি কাটা ও রকেট ফ্ল্যাশ) সম্পূর্ণ সিস্টেম ---
(function() {
    let activeTool = null; // 'scissors', 'updown', 'leftright'

    function getDailyBoosters() {
        const today = new Date().toDateString();
        let data = JSON.parse(localStorage.getItem('candy_daily_boosters') || 'null');
        if (!data || data.date !== today) {
            data = { date: today, sc: 3, ud: 3, lr: 3, rp: 3 };
            localStorage.setItem('candy_daily_boosters', JSON.stringify(data));
        }
        return data;
    }

    function saveDailyBoosters(data) {
        localStorage.setItem('candy_daily_boosters', JSON.stringify(data));
        renderBottomBoosters();
    }

    function renderBottomBoosters() {
        const botBar = document.querySelector('#game-screen .game-bot');
        if (!botBar) return;
        const gear = botBar.querySelector('.glossy-gear-btn');
        const b = getDailyBoosters();

        let btnGroup = document.getElementById('custom-booster-group');
        if (!btnGroup) {
            Array.from(botBar.children).forEach(ch => { if (ch !== gear) ch.remove(); });
            btnGroup = document.createElement('div');
            btnGroup.id = 'custom-booster-group';
            btnGroup.style.cssText = 'display:flex;gap:10px;align-items:center;';
            botBar.appendChild(btnGroup);
        }

        const makeBtn = (id, innerHtml, count, isSelected) => `
            <div id="bst-${id}" onclick="selectBottomBooster('${id}')" style="position:relative;width:54px;height:54px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe680,#d97706);border:3px solid ${isSelected ? '#38bdf8' : '#fff'};box-shadow:${isSelected ? '0 0 14px #38bdf8, 0 4px 8px rgba(0,0,0,0.5)' : '0 4px 8px rgba(0,0,0,0.45)'};display:flex;align-items:center;justify-content:center;cursor:pointer;transform:${isSelected ? 'scale(1.12)' : 'scale(1)'};transition:0.15s;">
                ${innerHtml}
                <span style="position:absolute;right:-4px;bottom:-4px;background:${count > 0 ? '#9333ea' : '#64748b'};border:1.5px solid #fff;color:#fff;font-size:12px;font-weight:900;padding:1px 6px;border-radius:10px;">${count}</span>
            </div>
        `;

        btnGroup.innerHTML =
            makeBtn('sc', '<span style="font-size:26px;">✂️</span>', b.sc, activeTool === 'scissors') +
            makeBtn('ud', '<img src="Arrow flash up-down.PNG" style="width:40px;height:40px;object-fit:contain;">', b.ud, activeTool === 'updown') +
            makeBtn('lr', '<img src="Arrow flash left-right.PNG" style="width:40px;height:40px;object-fit:contain;">', b.lr, activeTool === 'leftright') +
            makeBtn('rp', '<span style="font-size:26px;">🔄</span>', b.rp, false);
    }

    // নিচের বাটন থেকে টার্গেট ফলের ওপর উড়ে যাওয়ার অ্যানিমেশন
    function flyBoosterToCell(btnId, targetCell, toolType) {
        return new Promise(resolve => {
            const btn = document.getElementById('bst-' + btnId);
            if (!btn || !targetCell) return resolve();

            const s = btn.getBoundingClientRect();
            const e = targetCell.getBoundingClientRect();
            const sx = s.left + s.width / 2, sy = s.top + s.height / 2;
            const ex = e.left + e.width / 2, ey = e.top + e.height / 2;

            const flyer = document.createElement('div');
            flyer.style.cssText = `position:fixed;left:${sx}px;top:${sy}px;width:54px;height:54px;z-index:10005;pointer-events:none;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.6));`;

            if (toolType === 'scissors') {
                flyer.innerHTML = '<span style="font-size:44px;">✂️</span>';
            } else if (toolType === 'updown') {
                flyer.innerHTML = '<img src="Arrow flash up-down.PNG" style="width:54px;height:54px;object-fit:contain;">';
            } else {
                flyer.innerHTML = '<img src="Arrow flash left-right.PNG" style="width:54px;height:54px;object-fit:contain;">';
            }

            document.body.appendChild(flyer);

            if (toolType === 'scissors') {
                // কাঁচি উড়ে গিয়ে ফলের ওপর কাটার ভঙ্গিতে ঘুরে কাটবে
                flyer.animate([
                    { transform: 'translate(-50%, -50%) scale(0.8) rotate(0deg)', offset: 0 },
                    { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(1.25) rotate(-35deg)`, offset: 0.65 },
                    { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(1.1) rotate(25deg)`, offset: 0.85 },
                    { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(1.3) rotate(-15deg)`, opacity: 0.8, offset: 1 }
                ], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).onfinish = () => {
                    flyer.remove();
                    resolve();
                };
            } else {
                // রকেট উড়ে গিয়ে টার্গেট সেলের ওপর পৌঁছে ঝলকে উঠবে
                flyer.animate([
                    { transform: 'translate(-50%, -50%) scale(0.85)', offset: 0 },
                    { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(1.25)`, offset: 0.8 },
                    { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(1.5)`, opacity: 0.9, offset: 1 }
                ], { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).onfinish = () => {
                    flyer.remove();
                    resolve();
                };
            }
        });
    }

    window.selectBottomBooster = function(type) {
        if (typeof busy !== 'undefined' && busy) return;
        const b = getDailyBoosters();

        if (b[type] <= 0) {
            alert('⏳ আজকের জন্য এই বুস্টারটি শেষ! আগামীকাল আবার ৩টি পাবেন।');
            return;
        }

        if (type === 'rp') {
            b.rp--;
            saveDailyBoosters(b);
            if (typeof shuffleBoard === 'function') shuffleBoard();
            activeTool = null;
            return;
        }

        const mapTool = { sc: 'scissors', ud: 'updown', lr: 'leftright' };
        activeTool = (activeTool === mapTool[type]) ? null : mapTool[type];
        renderBottomBoosters();
    };

    const board = document.getElementById('board');
    if (board) {
        board.addEventListener('pointerdown', async function(e) {
            if (!activeTool) return;
            const cell = e.target.closest('.cell');
            if (!cell || cell.classList.contains('void')) return;

            e.stopImmediatePropagation();
            e.preventDefault();

            const r = parseInt(cell.dataset.r, 10);
            const c = parseInt(cell.dataset.c, 10);
            const tool = activeTool;
            activeTool = null;

            const b = getDailyBoosters();
            let matches = [];
            let btnKey = '';

            if (tool === 'scissors' && b.sc > 0) {
                b.sc--; btnKey = 'sc';
                matches.push({ r, c });
            } else if (tool === 'updown' && b.ud > 0) {
                b.ud--; btnKey = 'ud';
                for (let rr = 0; rr < ROWS; rr++) {
                    if (grid[rr][c] !== -2) matches.push({ r: rr, c });
                }
            } else if (tool === 'leftright' && b.lr > 0) {
                b.lr--; btnKey = 'lr';
                for (let cc = 0; cc < COLS; cc++) {
                    if (grid[r][cc] !== -2) matches.push({ r, c: cc });
                }
            }

            saveDailyBoosters(b);

            if (matches.length > 0 && typeof runM === 'function') {
                busy = true;
                try {
                    // প্রথমে বাটন থেকে কাঁচি বা রকেট উড়ে গিয়ে ফলের ওপর পৌঁছাবে
                    await flyBoosterToCell(btnKey, cell, tool);

                    // এরপর রকেট হলে ফ্ল্যাশ লেজার ছুড়ে লাইন ফাটাবে, আর কাঁচি হলে ফলটি কেটে ফাটাবে
                    if (tool === 'updown') {
                        if (typeof playSound === 'function') playSound('rocket');
                        if (typeof triggerLaserBeam === 'function') triggerLaserBeam(cell, false);
                    } else if (tool === 'leftright') {
                        if (typeof playSound === 'function') playSound('rocket');
                        if (typeof triggerLaserBeam === 'function') triggerLaserBeam(cell, true);
                    }

                    await runM({ matches: matches, newSpecials: [] }, 1);
                    if (typeof checkEnd === 'function') checkEnd();
                } finally {
                    busy = false;
                }
            }
        }, true);
    }

    setInterval(renderBottomBoosters, 400);
})();
// --- স্কোরবোর্ডের ঠিক নিচে বামপাশে ব্যাক বাটন যোগ করা ---
(function() {
    function addTopLeftBackBtn() {
        const gameScreen = document.getElementById('game-screen');
        const hud = gameScreen ? gameScreen.querySelector('.hud') : null;
        if (!gameScreen || !hud || document.getElementById('top-left-exit-btn')) return;

        const btn = document.createElement('button');
        btn.id = 'top-left-exit-btn';
        btn.innerHTML = '↩';
        btn.title = 'Back to Map';
        btn.style.cssText = `
            position: absolute;
            top: 86px;
            left: 14px;
            width: 42px;
            height: 42px;
            border-radius: 50%;
            background: linear-gradient(180deg, #ff7b54 0%, #d9381e 100%);
            border: 2.5px solid #ffd584;
            color: #ffffff;
            font-size: 20px;
            font-weight: 900;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 3px 0 #7f1d1d, 0 5px 10px rgba(0,0,0,0.45);
            cursor: pointer;
            z-index: 9500;
        `;

        btn.onclick = function() {
            if (typeof playSound === 'function') playSound('click');
            if (typeof goScreen === 'function') {
                goScreen('map-screen');
            } else {
                location.reload();
            }
        };

        gameScreen.appendChild(btn);
    }

    setInterval(addTopLeftBackBtn, 300);
})();
// --- গেমের নিচের সেটিংস বাটনে ক্লিক করলে কাঠের Setting পপ-আপ ওপেন করা ---
(function() {
    function fixGameSettingsBtn() {
        const gearBtn = document.querySelector('#game-screen .game-bot .glossy-gear-btn');
        if (!gearBtn || gearBtn.dataset.fixedClick) return;
        gearBtn.dataset.fixedClick = '1';

        gearBtn.style.pointerEvents = 'auto';
        gearBtn.style.cursor = 'pointer';

        gearBtn.onclick = function(e) {
            e.stopPropagation();
            if (typeof playSound === 'function') playSound('click');
            if (typeof openWoodSettings === 'function') {
                openWoodSettings();
            } else if (typeof openPop === 'function') {
                openPop('settings-pop');
            }
        };
    }

    setInterval(fixGameSettingsBtn, 300);
})();
// --- রকেট বোর্ডের উপরে উঠে আসল গোল চক্কর (360° Circle Loop) ঘুরে সাদা ধোঁয়া ছেড়ে টার্গেটে আছড়ে পড়া ---
window.flyRkt = function(c1, c2, fr) {
    if (typeof playSound === 'function') playSound('rocket');
    return new Promise(ok => {
        if (!c1 || !c2) return ok();
        const a = c1.getBoundingClientRect();
        const b = c2.getBoundingClientRect();

        const sx = a.left + a.width / 2;
        const sy = a.top + a.height / 2;
        const ex = b.left + b.width / 2;
        const ey = b.top + b.height / 2;

        // বোর্ডের উপরের দিকে চক্কর দেওয়ার কেন্দ্রবিন্দু (Loop Center) ও বৃত্তের ব্যাসার্ধ (Radius)
        const loopCenterX = sx + (ex > sx ? 15 : -15);
        const loopCenterY = Math.min(sy, ey) - 65;
        const radius = 38;

        const rkWrap = document.createElement('div');
        rkWrap.style.cssText = `
            position: fixed;
            left: 0;
            top: 0;
            width: ${a.width * 1.35}px;
            height: ${a.height * 1.35}px;
            z-index: 10005;
            pointer-events: none;
            display: flex;
            align-items: center;
            justify-content: center;
            filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.55));
        `;

        const rkImg = document.createElement('img');
        rkImg.src = (typeof SP_IMGS !== 'undefined' && SP_IMGS[4]) ? SP_IMGS[4] : 'Roket blast.PNG';
        rkImg.style.cssText = 'width: 100%; height: 100%; object-fit: contain;';
        rkWrap.appendChild(rkImg);
        document.body.appendChild(rkWrap);

        // পেছন থেকে ঘন সাদা মেঘ বা ধোঁয়ার পার্টিকেল ছাড়ার ফাংশন
        function spawnWhiteSmoke(px, py) {
            for (let i = 0; i < 2; i++) {
                const smoke = document.createElement('div');
                const size = Math.random() * 14 + 14;
                const ox = (Math.random() - 0.5) * 12;
                const oy = (Math.random() - 0.5) * 12;

                smoke.style.cssText = `
                    position: fixed;
                    left: ${px + ox}px;
                    top: ${py + oy}px;
                    width: ${size}px;
                    height: ${size}px;
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(255,255,255,0.98) 35%, rgba(240,245,255,0.8) 70%, rgba(255,255,255,0) 100%);
                    box-shadow: 0 0 8px rgba(255, 255, 255, 0.9);
                    z-index: 10003;
                    pointer-events: none;
                `;
                document.body.appendChild(smoke);

                smoke.animate([
                    { transform: 'translate(-50%, -50%) scale(0.55)', opacity: 0.95 },
                    { transform: `translate(calc(-50% + ${(Math.random()-0.5)*16}px), calc(-50% + ${(Math.random()-0.5)*16}px)) scale(2.0)`, opacity: 0 }
                ], { duration: 580, easing: 'ease-out' }).onfinish = () => smoke.remove();
            }
        }

        const totalDuration = 950; // মোট সময় (প্রায় ১ সেকেন্ড)
        const startTime = performance.now();
        let lastSmokeTime = 0;

        // চক্কর শুরুর বিন্দু (বৃত্তের নিচের বিন্দু)
        const loopStartX = loopCenterX;
        const loopStartY = loopCenterY + radius;

        function animateLoop(now) {
            const elapsed = now - startTime;
            const t = Math.min(1, elapsed / totalDuration);

            let curX = sx, curY = sy, curDeg = 0, curScale = 1;

            if (t < 0.22) {
                // ধাপ ১: বোর্ডের উপরের দিকে ভেসে ওঠা
                const p = t / 0.22;
                const ease = 1 - Math.pow(1 - p, 2);
                curX = sx + (loopStartX - sx) * ease;
                curY = sy + (loopStartY - sy) * ease;
                curDeg = Math.atan2(loopStartY - sy, loopStartX - sx) * 180 / Math.PI + 45;
                curScale = 1 + 0.35 * ease;
            } else if (t < 0.72) {
                // ধাপ ২: বোর্ডের উপরে পুরো ১ পাক (360° বৃত্তাকার চক্কর) ঘোরা
                const p = (t - 0.22) / 0.50;
                const theta = Math.PI / 2 - p * Math.PI * 2; // নিচ থেকে শুরু হয়ে পুরো ৩৬০ ডিগ্রি চক্কর
                curX = loopCenterX + Math.cos(theta) * radius;
                curY = loopCenterY + Math.sin(theta) * radius;
                // রকেটের মাথা সবসময় বৃত্তের ঘূর্ণনের দিকে তাক করা থাকবে
                curDeg = (theta - Math.PI / 2) * 180 / Math.PI + 45;
                curScale = 1.4;
            } else {
                // ধাপ ৩: চক্কর শেষ করে দ্রুতগতিতে টার্গেট ঘরের ওপর আছড়ে পড়া
                const p = (t - 0.72) / 0.28;
                const ease = p * p;
                curX = loopStartX + (ex - loopStartX) * ease;
                curY = loopStartY + (ey - loopStartY) * ease;
                curDeg = Math.atan2(ey - loopStartY, ex - loopStartX) * 180 / Math.PI + 45;
                curScale = 1.4 - 0.15 * ease;
            }

            rkWrap.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%) scale(${curScale}) rotate(${curDeg}deg)`;

            // প্রতি ২২ মিলিসেকেন্ড পরপর রকেটের পেছন থেকে সাদা ধোঁয়া ছাড়া
            if (now - lastSmokeTime > 22) {
                spawnWhiteSmoke(curX, curY);
                lastSmokeTime = now;
            }

            if (t < 1) {
                requestAnimationFrame(animateLoop);
            } else {
                rkWrap.remove();

                // টার্গেটে আছড়ে পড়ার মুহূর্তে উজ্জ্বল সাদা-সোনালি ঝলকানি
                for (let i = 0; i < 6; i++) {
                    const burstGlow = document.createElement('div');
                    const ang = (Math.PI * 2 * i) / 6;
                    burstGlow.style.cssText = `
                        position: fixed;
                        left: ${ex}px;
                        top: ${ey}px;
                        width: 24px;
                        height: 24px;
                        border-radius: 50%;
                        background: radial-gradient(circle, #ffffff 30%, #fde047 70%, transparent 100%);
                        z-index: 10006;
                        pointer-events: none;
                    `;
                    document.body.appendChild(burstGlow);
                    burstGlow.animate([
                        { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 1 },
                        { transform: `translate(calc(-50% + ${Math.cos(ang)*32}px), calc(-50% + ${Math.sin(ang)*32}px)) scale(1.6)`, opacity: 0 }
                    ], { duration: 350, easing: 'ease-out' }).onfinish = () => burstGlow.remove();
                }

                ok();
            }
        }

        requestAnimationFrame(animateLoop);
    });
};
// --- সুপার বুস্টার: শুধুমাত্র বোর্ডের ভেতরের আসল টার্গেট ফলগুলোকে নিখুঁতভাবে ধরা ও ফাটানো ---
(function() {
    let zapCanvas = null, zapCtx = null, activeBeams = [], loopId = null;

    function getCtx() {
        if (!zapCanvas) {
            zapCanvas = document.createElement('canvas');
            zapCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:10006;';
            document.body.appendChild(zapCanvas);
            zapCtx = zapCanvas.getContext('2d');
        }
        const w = window.innerWidth, h = window.innerHeight;
        if (zapCanvas.width !== w || zapCanvas.height !== h) {
            zapCanvas.width = w;
            zapCanvas.height = h;
        }
        return zapCtx;
    }

          function drawFrame() {
        if (!activeBeams.length) {
            loopId = null;
            if (zapCtx) zapCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            return;
        }
        const ctx = getCtx();
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

        const boardEl = document.getElementById('board');
        if (!boardEl) return;
        const bRect = boardEl.getBoundingClientRect();

        ctx.save();
        ctx.beginPath();
        ctx.rect(bRect.left + 4, bRect.top + 4, bRect.width - 8, bRect.height - 8);
        ctx.clip();

        const now = performance.now();
        for (let i = 0; i < activeBeams.length; i++) {
            const b = activeBeams[i];
            if (b.y2 > bRect.bottom - 10 || b.y2 < bRect.top + 10 || b.x2 < bRect.left + 10 || b.x2 > bRect.right - 10) continue;

            const prog = Math.min(1, (now - b.t0) / 100);
            const x2 = b.x1 + (b.x2 - b.x1) * prog, y2 = b.y1 + (b.y2 - b.y1) * prog;
            const dx = x2 - b.x1, dy = y2 - b.y1;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len, ny = dx / len;

            ctx.beginPath();
            ctx.moveTo(b.x1, b.y1);
            for (let s = 1; s < 5; s++) {
                const t = s / 5, off = (Math.random() - 0.5) * 10;
                ctx.lineTo(b.x1 + dx * t + nx * off, b.y1 + dy * t + ny * off);
            }
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = b.color; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();

            if (prog >= 1) {
                ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(x2, y2, 11, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x2, y2, 5, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
        loopId = requestAnimationFrame(drawFrame);
    }  

        // শুধুমাত্র বোর্ডের ভেতরের দৃশ্যমান ও আসল ফল আছে এমন ঘর যাচাই করা
    function isValidBoardCell(el) {
        if (!el || !el.closest('#board')) return false;
        if (el.classList.contains('void')) return false;

        const r = parseInt(el.dataset.r, 10);
        const c = parseInt(el.dataset.c, 10);
        if (isNaN(r) || isNaN(c)) return false;

        // গ্রিডে আসল ফল (0 থেকে activeTypes-1) বা স্পেশাল আইটেম আছে কি না চেক করা
        if (typeof grid !== 'undefined' && grid[r]) {
            const val = grid[r][c];
            if (val < 0 || val === 88) return false; // -2 (ফাঁকা কোণা), -1 (খালি), 88 (জুস) বাদ
        }

        // ঘরের ভেতরে দৃশ্যমান ফলের ছবি আছে কি না চেক করা
        const img = el.querySelector('img');
        if (!img || getComputedStyle(el.firstElementChild).opacity === '0') return false;

        const rect = el.getBoundingClientRect();
        return rect.width > 10 && rect.height > 10;
    }

        window.zap = function(elA, elB, hold = false) {
        if (!elA || !elB) return null;
        const boardEl = document.getElementById('board');
        if (!boardEl || !boardEl.contains(elA) || !boardEl.contains(elB)) return null;
        if (elA.classList.contains('void') || elB.classList.contains('void')) return null;

        const r = +elB.dataset.r, c = +elB.dataset.c;
        if (typeof grid !== 'undefined' && grid[r] && (grid[r][c] < 0 || grid[r][c] === 88)) return null;

        // সরাসরি ফলের ছবি (img)-এর কেন্দ্রবিন্দু নেওয়া, যাতে নিচের খাঁজকাটা বর্ডারের কারণে নিচে না নামে
        const imgA = elA.querySelector('img') || elA;
        const imgB = elB.querySelector('img');
        if (!imgB) return null;

        const bRect = boardEl.getBoundingClientRect();
        const p1 = imgA.getBoundingClientRect(), p2 = imgB.getBoundingClientRect();

        // টার্গেট ফলের কেন্দ্র বোর্ডের সীমানার বাইরে হলে বাতিল করা
        const x2 = p2.left + p2.width / 2;
        const y2 = p2.top + p2.height / 2;
        if (x2 < bRect.left + 5 || x2 > bRect.right - 5 || y2 < bRect.top + 5 || y2 > bRect.bottom - 5) return null;

        getCtx();
        const colors = ['#38bdf8', '#fde047', '#f472b6', '#4ade80', '#c084fc'];
        const beam = {
            id: Math.random(),
            x1: p1.left + p1.width / 2, y1: p1.top + p1.height / 2,
            x2: x2, y2: y2,
            color: colors[activeBeams.length % colors.length],
            t0: performance.now()
        };
        activeBeams.push(beam);
        if (!loopId) loopId = requestAnimationFrame(drawFrame);
        if (!hold) setTimeout(() => { activeBeams = activeBeams.filter(x => x.id !== beam.id); }, 260);
        return beam;
    };

    window.superLightningBlast = async function(srcCell, targetCells) {
        if (!isValidBoardCell(srcCell) || !targetCells) return;

        // শুধুমাত্র বোর্ডের ভেতরের দৃশ্যমান টার্গেট সেলগুলোই ফিল্টার করা
        const validTargets = targetCells.filter(c => isValidBoardCell(c) && c !== srcCell);
        if (!validTargets.length) return;

        activeBeams = [];
        const records = [];

        // ১. একে একে লেজার গিয়ে বোর্ডের আসল টার্গেট ফলগুলোকে ধরবে
        for (let i = 0; i < validTargets.length; i++) {
            const cell = validTargets[i];
            const beam = window.zap(srcCell, cell, true);
            records.push({ cell, beam });
            await new Promise(r => setTimeout(r, 50));
        }

        await new Promise(r => setTimeout(r, 140));

        // ২. ফল ফাটার সাথে সাথে লেজারগুলো একটি একটি করে বন্ধ হবে
        for (let i = 0; i < records.length; i++) {
            const { cell, beam } = records[i];
            if (beam) activeBeams = activeBeams.filter(x => x.id !== beam.id);
            const inner = cell.firstElementChild;
            if (inner) inner.style.opacity = '0';
            await new Promise(r => setTimeout(r, 30));
        }
        activeBeams = [];
    };
})();
// --- স্মুথ সাউন্ড ও ফাস্ট বোনাস বুস্টার ব্লাস্ট ইঞ্জিন ---
const _lastSfxTime = {};
window.playSound = function(k) {
    const a = typeof SFX !== 'undefined' ? SFX[k] : null;
    if (!a || (typeof muted !== 'undefined' && muted) || window.sfxMuted) return;
    if (k === 'bg') {
        if (!document.hidden && a.paused) a.play().catch(() => {});
        return;
    }

    const now = performance.now();
    if (_lastSfxTime[k] && now - _lastSfxTime[k] < 75) return;
    _lastSfxTime[k] = now;

    a.pause();
    a.currentTime = 0;

    if (k === 'rocket' || k === 'line' || k === 'superBlast') {
        a.playbackRate = 1.25 + (Math.random() * 0.15);
        a.volume = 0.72;
    } else if (k === 'bomb') {
        a.playbackRate = 1.0;
        a.volume = 0.85;
    } else if (k === 'collectTop' || k === 'coin' || k === 'fruitBlast') {
        a.playbackRate = 1.05 + (Math.random() * 0.1);
        a.volume = 0.45;
    } else {
        a.playbackRate = 1.0;
        a.volume = 0.80;
    }

    a.play().catch(() => {});
};

(function() {
    let isBonusRunning = false;

    function showLevelCompleteBanner() {
        return new Promise(resolve => {
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:10020;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;';
            overlay.innerHTML = '<div style="font-size:64px;filter:drop-shadow(0 0 18px #fde047);margin-bottom:6px;">⭐</div><div style="font-size:38px;font-weight:900;color:#fde047;text-align:center;line-height:1.1;text-shadow:0 4px 0 #92400e,0 0 20px rgba(253,224,71,0.85);">Level<br>Complete!</div>';
            document.body.appendChild(overlay);
            if (typeof playSound === 'function') playSound('star');
            overlay.animate([
                { opacity: 0, transform: 'scale(0.6)' },
                { opacity: 1, transform: 'scale(1.08)', offset: 0.25 },
                { opacity: 1, transform: 'scale(1)', offset: 0.8 },
                { opacity: 0, transform: 'scale(1.1)', offset: 1 }
            ], { duration: 1400, easing: 'ease-out' }).onfinish = () => {
                overlay.remove();
                resolve();
            };
        });
    }

})();
// সব সারিতে সারি বেঁধে না পড়ে একটার পর একটা ফল টুপটাপ করে নিচে পড়ার সিস্টেম
const _origDrawBoard = drawBoard;
drawBoard = function() {
  const prevKeys = [];
  const cells = boardEl.children;
  for (let i = 0; i < cells.length; i++) {
    prevKeys[i] = cells[i].firstChild ? cells[i].firstChild.dataset.k : '';
  }
  _origDrawBoard();

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c;
      const cell = cells[idx];
      if (!cell || grid[r][c] < 0) continue;
      const wrap = cell.firstChild;
      if (wrap && wrap.dataset.k !== prevKeys[idx]) {
        wrap.classList.remove('cascade-drop');
        void wrap.offsetWidth;
        
        // নিচের ফল আগে + প্রতি কলামে আলাদা সময় + সামান্য র‍্যান্ডম বিরতি (যাতে সারি বেঁধে না পড়ে)
        const rowDelay = (ROWS - 1 - r) * 45;
        const colOffset = ((c * 37) % 5) * 28;
        const randomGap = Math.floor(Math.random() * 55);
        const totalDelay = rowDelay + colOffset + randomGap;

        wrap.style.animationDelay = totalDelay + 'ms';
        wrap.classList.add('cascade-drop');
      }
    }
  }
};
window.addEventListener('error', e => alert('JS Error: ' + e.message + ' at line ' + e.lineno));
function drawLaserRay(fromEl, toEl) {
  const r1 = fromEl.getBoundingClientRect();
  const r2 = toEl.getBoundingClientRect();
  if (!r1.width || !r2.width) return { extinguish: () => {} };

  const srcImg = fromEl.querySelector('img');
  if (srcImg) { srcImg.style.position = 'relative'; srcImg.style.zIndex = '10000'; }

  const x1 = r1.left + r1.width / 2, y1 = r1.top + r1.height / 2;
  const x2 = r2.left + r2.width / 2, y2 = r2.top + r2.height / 2;
  const cols = ['#38bdf8', '#a855f7', '#00e5ff', '#f472b6', '#60a5fa'];
  const col = cols[Math.floor(Math.random() * cols.length)];

  const buildLightningTree = () => {
    let glowPaths = '', corePaths = '';
    const createBranch = (sx, sy, ex, ey, depth, width, displace) => {
      const steps = depth === 0 ? 10 : 5;
      let pts = [{ x: sx, y: sy }];
      const dx = ex - sx, dy = ey - sy, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      let drift = 0;
      for (let i = 1; i < steps; i++) {
        const t = i / steps, env = Math.sin(t * Math.PI);
        drift = drift * 0.5 + (Math.random() - 0.5) * displace;
        pts.push({ x: sx + dx * t + nx * drift * env, y: sy + dy * t + ny * drift * env });
      }
      pts.push({ x: ex, y: ey });
      const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      if (depth === 0) {
        glowPaths += `<path d="${d}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" opacity="0.5"/>`;
        glowPaths += `<path d="${d}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>`;
      } else {
        glowPaths += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${width * 2.4}" stroke-linecap="round" opacity="0.55"/>`;
      }
      corePaths += `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="${width}" stroke-linecap="round" opacity="${depth === 0 ? 1 : 0.85}"/>`;

      if (depth < 2) {
        for (let i = 1; i < pts.length - 1; i++) {
          if (Math.random() < (depth === 0 ? 0.55 : 0.45)) {
            const p = pts[i], baseAng = Math.atan2(dy, dx);
            const spread = (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.45);
            const bLen = len * (depth === 0 ? (0.28 + Math.random() * 0.22) : (0.35 + Math.random() * 0.25));
            createBranch(p.x, p.y, p.x + Math.cos(baseAng + spread) * bLen, p.y + Math.sin(baseAng + spread) * bLen, depth + 1, width * 0.52, displace * 0.55);
          }
        }
      }
    };
    createBranch(x1, y1, x2, y2, 0, 2.8, 16);
    return glowPaths + corePaths;
  };

  const tree1 = buildLightningTree(), tree2 = buildLightningTree();
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
  box.innerHTML = `<svg width="100%" height="100%" style="display:block;overflow:visible;">
    <g class="lt-1">${tree1}</g>
    <g class="lt-2" style="display:none;">${tree2}</g>
  </svg>`;

  document.body.appendChild(box);
  const g1 = box.querySelector('.lt-1'), g2 = box.querySelector('.lt-2');
  let toggle = false;
  const iv = setInterval(() => {
    toggle = !toggle;
    if (g1 && g2) { g1.style.display = toggle ? 'none' : 'inline'; g2.style.display = toggle ? 'inline' : 'none'; }
  }, 70);

  return {
    extinguish: () => {
      clearInterval(iv);
      box.remove();
    }
  };
}
function launchMiniColorRocket(fromEl, toEl) {
  return new Promise(resolve => {
    if (!fromEl || !toEl) { resolve(); return; }
    const r1 = fromEl.getBoundingClientRect();
    const r2 = toEl.getBoundingClientRect();
    if (!r1.width || !r2.width) { resolve(); return; }

    const sx = r1.left + r1.width / 2, sy = r1.top + r1.height / 2;
    const ex = r2.left + r2.width / 2, ey = r2.top + r2.height / 2;

    // রকেটটিকে আরও ছোট (34px) করা হলো
    const itemSrc = (typeof SP_IMGS !== 'undefined' && SP_IMGS[4]) ? SP_IMGS[4] : 'Roket blast.PNG';
    const sprite = document.createElement('img');
    sprite.src = itemSrc;
    sprite.style.cssText = `
      position: fixed;
      left: 0px;
      top: 0px;
      width: 50px;
      height: 50px;
      object-fit: contain;
      z-index: 10006;
      pointer-events: none;
    `;
    document.body.appendChild(sprite);

    // লম্বা ও রঙিন আলোর লেজ আঁকার জন্য ক্যানভাস লেয়ার
    const trailCanvas = document.createElement('canvas');
    trailCanvas.width = window.innerWidth;
    trailCanvas.height = window.innerHeight;
    trailCanvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10005;';
    document.body.appendChild(trailCanvas);
    const ctx = trailCanvas.getContext('2d');

    const dx = ex - sx, dy = ey - sy;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist, ny = dx / dist;
    const curveDir = (sx > ex) ? 1 : -1;
    const arcOffset = Math.min(60, Math.max(30, dist * 0.28)) * curveDir;
    const ctrlX = sx + dx * 0.5 + nx * arcOffset;
    const ctrlY = sy + dy * 0.5 + ny * arcOffset;

    if (typeof playSound === 'function') playSound('rocket');

    const duration = 880;
    const startTime = performance.now();
    let prevX = sx, prevY = sy;
    const points = [];
    const rainbow = ['#ff2a85', '#fde047', '#00e5ff', '#4ade80', '#a855f7', '#fb923c'];

    function animateRocket(now) {
      const p = Math.min(1, (now - startTime) / duration);
      let curX, curY, angleDeg;

      if (p < 0.35) {
        const sp = p / 0.35;
        const spinAng = sp * Math.PI * 2;
        curX = sx - Math.sin(spinAng) * 8;
        curY = sy - (1 - Math.cos(spinAng)) * 7;
        angleDeg = sp * 360;
      } else {
        const fp = (p - 0.35) / 0.65;
        const ease = fp * fp * (3 - 2 * fp);
        const inv = 1 - ease;
        curX = inv * inv * sx + 2 * inv * ease * ctrlX + ease * ease * ex;
        curY = inv * inv * sy + 2 * inv * ease * ctrlY + ease * ease * ey;
        angleDeg = Math.atan2(curY - prevY, curX - prevX) * (180 / Math.PI) + 45;
      }

      sprite.style.transform = `translate(${curX - 25}px, ${curY - 25}px) rotate(${angleDeg}deg)`;

      // রকেটের ঠিক পেছনের লেজের বিন্দু সংগ্রহ
      const moveRad = (angleDeg - 45) * (Math.PI / 180);
      const tailX = curX - Math.cos(moveRad) * 18;
      const tailY = curY - Math.sin(moveRad) * 18;
      points.push({ x: tailX, y: tailY, time: now });

      // পেছনে লম্বা ও ঝলমলে রঙিন আলোর লেজ আঁকা
      ctx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
      for (let i = 1; i < points.length; i++) {
        const age = now - points[i].time;
        if (age > 420) continue; // ৪২০ms পর্যন্ত লম্বা লেজ থাকবে
        const alpha = 1 - age / 420;
        const col = rainbow[i % rainbow.length];

        ctx.beginPath();
        ctx.moveTo(points[i - 1].x, points[i - 1].y);
        ctx.lineTo(points[i].x, points[i].y);
        ctx.strokeStyle = col;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 10 * alpha;
        ctx.lineCap = 'round';
        ctx.stroke();

        // মাঝখানে উজ্জ্বল সাদা আলোর রেখা
        ctx.beginPath();
        ctx.moveTo(points[i - 1].x, points[i - 1].y);
        ctx.lineTo(points[i].x, points[i].y);
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 4 * alpha;
        ctx.stroke();
      }

      prevX = curX;
      prevY = curY;

      if (p < 1) {
        requestAnimationFrame(animateRocket);
      } else {
        sprite.remove();
        trailCanvas.remove();
        if (typeof playSound === 'function') playSound('pop', 2);
        resolve();
      }
    }

    requestAnimationFrame(animateRocket);
  });
}
function playChipsBagBlast(cellEl) {
  if (!cellEl || !boardEl) return;
  const cRect = cellEl.getBoundingClientRect();
  const bRect = boardEl.getBoundingClientRect();
  if (!cRect.width || !bRect.width) return;

  const cx = cRect.left + cRect.width / 2;
  const cy = cRect.top + cRect.height / 2;

  // লম্বালম্বি সাদা-নীল আলোর রশ্মি (Vertical Beam)
  const vBeam = document.createElement('div');
  vBeam.className = 'chips-beam-v';
  vBeam.style.left = (cx - 23) + 'px';
  vBeam.style.top = (bRect.top - 15) + 'px';
  vBeam.style.height = (bRect.height + 30) + 'px';

  // আড়াআড়ি সাদা-গোলাপি আলোর রশ্মি (Horizontal Beam)
  const hBeam = document.createElement('div');
  hBeam.className = 'chips-beam-h';
  hBeam.style.left = (bRect.left - 15) + 'px';
  hBeam.style.top = (cy - 23) + 'px';
  hBeam.style.width = (bRect.width + 30) + 'px';

  document.body.append(vBeam, hBeam);
  setTimeout(() => { vBeam.remove(); hBeam.remove(); }, 980);
}
// ব্যাক বাটনে ক্লিক করলে লোডিং পেজে না গিয়ে সরাসরি ম্যাপ পেজে যাওয়া
document.addEventListener('click', (e) => {
  const backBtn = e.target.closest('#backBtn, #back-btn, .back-btn, [onclick*="reload"]');
  if (backBtn && document.getElementById('board')?.offsetParent !== null) {
    e.preventDefault();
    e.stopImmediatePropagation();

    const gameScreen = document.getElementById('game-screen') || document.getElementById('gameScreen') || document.getElementById('game-container');
    const mapScreen = document.getElementById('map-screen') || document.getElementById('mapScreen') || document.getElementById('map-container') || document.getElementById('map');

    if (gameScreen) gameScreen.style.display = 'none';
    if (mapScreen) {
      mapScreen.style.display = 'block';
      if (typeof renderMap === 'function') renderMap();
    }
  }
}, true);
// ব্যাক বাটনে চাপলে লোডিং পেজ ছাড়াই সরাসরি ম্যাপ পেজে যাওয়া
function goToMapDirect(e) {
  if (e) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  const splash = document.getElementById('my-custom-splash');
  if (splash) splash.style.display = 'none';

  const gScr = document.getElementById('game-screen');
  const mScr = document.getElementById('map-screen');
  if (gScr) {
    gScr.classList.remove('active');
    gScr.style.display = 'none';
  }
  if (mScr) {
    mScr.classList.add('active');
    mScr.style.display = 'block';
  }
  if (typeof renderMap === 'function') renderMap();
}

// ক্যাপচার ফেজে (সবার আগে) উপরের বাম কোণার ব্যাক বাটনের ক্লিক/টাচ ধরা
['pointerdown', 'touchstart', 'click'].forEach(evtName => {
  document.addEventListener(evtName, (e) => {
    const gScr = document.getElementById('game-screen');
    if (!gScr || (!gScr.classList.contains('active') && gScr.style.display === 'none')) return;

    const btn = e.target.closest('button, a, div, img, svg');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    // গেম স্ক্রিনের উপরের বাম কোণায় (Moves-এর নিচে বামদিকে) থাকা ব্যাক বাটন
    if (r.top >= 40 && r.top <= 165 && r.left >= 0 && r.left <= 95 && r.width >= 24 && r.width <= 80) {
      goToMapDirect(e);
    }
  }, true);
});
// ব্যাকগ্রাউন্ড মিউজিক ছাড়াই গেমের সব অ্যাকশনের জন্য প্রাকৃতিক সাউন্ড ইফেক্ট ইঞ্জিন
// iPhone Safari অডিও ইঞ্জিন আনলক ও সরাসরি সাউন্ড ইফেক্ট ইঞ্জিন
const _gameSfx = new (window.AudioContext || window.webkitAudioContext)();

function unlockIphoneAudio() {
  if (_gameSfx.state === 'suspended') {
    _gameSfx.resume();
  }
  // iOS Safari হার্ডওয়্যার অডিও চ্যানেল সক্রিয় করার জন্য অতি ক্ষুদ্র নীরব পালস
  const buf = _gameSfx.createBuffer(1, 1, 22050);
  const src = _gameSfx.createBufferSource();
  src.buffer = buf;
  src.connect(_gameSfx.destination);
  src.start(0);
}

['touchstart', 'pointerdown', 'click'].forEach(ev => {
  window.addEventListener(ev, unlockIphoneAudio, { passive: true });
});

window.playSound = function(type, combo = 1) {
  const sndToggle = document.getElementById('snd-toggle');
  if (sndToggle && !sndToggle.checked) return;
  if (_gameSfx.state === 'suspended') _gameSfx.resume();

  const now = _gameSfx.currentTime;

  if (type === 'swap' || type === 'click') {
    const osc = _gameSfx.createOscillator();
    const gain = _gameSfx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain); gain.connect(_gameSfx.destination);
    osc.start(now); osc.stop(now + 0.09);

  } else if (type === 'pop') {
    const baseFreq = 440 + Math.min(combo, 8) * 65;
    const osc = _gameSfx.createOscillator();
    const gain = _gameSfx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.13);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain); gain.connect(_gameSfx.destination);
    osc.start(now); osc.stop(now + 0.14);

  } else if (type === 'rocket') {
    const osc = _gameSfx.createOscillator();
    const gain = _gameSfx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.42);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain); gain.connect(_gameSfx.destination);
    osc.start(now); osc.stop(now + 0.45);

  } else if (type === 'bomb') {
    const osc = _gameSfx.createOscillator();
    const gain = _gameSfx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.38);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain); gain.connect(_gameSfx.destination);
    osc.start(now); osc.stop(now + 0.4);

  } else if (type === 'laser') {
    const osc = _gameSfx.createOscillator();
    const gain = _gameSfx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1020, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.18);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain); gain.connect(_gameSfx.destination);
    osc.start(now); osc.stop(now + 0.19);

  } else if (type === 'star' || type === 'win') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = _gameSfx.createOscillator();
      const gain = _gameSfx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain); gain.connect(_gameSfx.destination);
      osc.start(t); osc.stop(t + 0.36);
    });
  }
};
// বোর্ডের বাইরের কোণাগুলো মসৃণভাবে গোল করার নিরাপদ কোড
function applySmoothBoardCorners() {
  const b = document.getElementById('board');
  if (!b) return;
  const cells = b.children;
  const R = typeof ROWS !== 'undefined' ? ROWS : 7;
  const C = typeof COLS !== 'undefined' ? COLS : 7;
  if (cells.length < R * C) return;

  const isPlayable = (r, c) => {
    if (r < 0 || r >= R || c < 0 || c >= C) return false;
    const el = cells[r * C + c];
    return el && !el.classList.contains('hole') && !el.classList.contains('void');
  };

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const cell = cells[r * C + c];
      if (!cell) continue;
      if (!isPlayable(r, c)) {
        cell.style.borderRadius = '0px';
        continue;
      }

      const top = isPlayable(r - 1, c);
      const bottom = isPlayable(r + 1, c);
      const left = isPlayable(r, c - 1);
      const right = isPlayable(r, c + 1);

      const tl = (!top && !left) ? '16px' : '0px';
      const tr = (!top && !right) ? '16px' : '0px';
      const br = (!bottom && !right) ? '16px' : '0px';
      const bl = (!bottom && !left) ? '16px' : '0px';

      cell.style.setProperty('border-radius', `${tl} ${tr} ${br} ${bl}`, 'important');
    }
  }
}

// বোর্ডে কোনো পরিবর্তন হলেই স্বয়ংক্রিয়ভাবে কোণাগুলো গোল হয়ে যাবে
const boardElTarget = document.getElementById('board');
if (boardElTarget) {
  new MutationObserver(applySmoothBoardCorners).observe(boardElTarget, { childList: true });
}
setInterval(applySmoothBoardCorners, 400);
// শুধুমাত্র উপরের স্কোর বারের টার্গেট ও সংখ্যা একদম স্থির রাখা (বোর্ডের ফল স্বাভাবিকভাবে বাউন্স করবে)
['target', 'mission-icon-badge'].forEach(function(id) {
  var el = document.getElementById(id);
  if (el) {
    el.animate = function() { return { finished: Promise.resolve(), cancel: function() {} }; };
    if (el.parentElement) {
      el.parentElement.animate = function() { return { finished: Promise.resolve(), cancel: function() {} }; };
    }
  }
});

setInterval(function() {
  var t = document.getElementById('target');
  if (!t || typeof frostLeft === 'undefined') return;
  var rem = String(Math.max(0, frostLeft));

  var numSpans = Array.from(t.querySelectorAll('span')).filter(function(sp) {
    return /^\d+$/.test(sp.textContent.trim());
  });

  if (numSpans.length === 0) {
    var s = document.createElement('span');
    s.textContent = rem;
    t.appendChild(s);
  } else {
    if (numSpans[0].textContent !== rem) numSpans[0].textContent = rem;
    for (var i = 1; i < numSpans.length; i++) {
      numSpans[i].remove();
    }
  }
}, 100);
// ম্যাপে ফেরার পর আবার লেভেল বাটনে চাপলে গেম স্ক্রিন সঠিকভাবে চালু করা
const _origStartLvlFix = typeof startLevel === 'function' ? startLevel : null;
if (_origStartLvlFix) {
  startLevel = function(lvl) {
    const gs = document.getElementById('game-screen');
    const ms = document.getElementById('map-screen');
    if (ms) {
      ms.classList.remove('active');
      ms.style.display = 'none';
    }
    if (gs) {
      gs.style.display = 'flex';
      gs.classList.add('active');
    }
    _origStartLvlFix.apply(this, arguments);
  };
}
// আইফোনে ০.০০১ সেকেন্ডে (কোনো লোডিং দেরি ছাড়াই) আসল MP3/WAV সাউন্ড বাজানোর ইঞ্জিন
(function() {
  const SOUND_FILES = {
    pop: 'Fruit blast.mp3',
    fruitBlast: 'Fruit blast.mp3',
    drop: 'Fruit going down.mp3',
    collectTop: 'Upore fruit:tiles collect.mp3',
    rocket: 'Roket blast.wav',
    line: 'Clear line.mp3',
    laser: 'Super blast retro (mp3cut.net).wav',
    bomb: 'Bomb blast.mp3',
    superBlast: 'Super blast retro (mp3cut.net).wav',
    click: 'Click button .mp3',
    swap: 'Click button .mp3',
    star: 'Star receiver .mp3',
    win: 'winning-218995.mp3',
    coin: 'coin-recieved-230517.mp3'
  };

  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const buffers = {};
  let bgmAudio = null;

  // প্রতিটি ইউনিক ফাইল মাত্র ১ বার র‍্যামে (RAM) লোড ও ডিকোড করা
  const uniqueUrls = [...new Set(Object.values(SOUND_FILES))];
  uniqueUrls.forEach(file => {
    fetch(encodeURI(file))
      .then(res => res.arrayBuffer())
      .then(arr => audioCtx.decodeAudioData(arr))
      .then(decoded => { buffers[file] = decoded; })
      .catch(() => {});
  });

  // ব্যাকগ্রাউন্ড মিউজিক আলাদাভাবে লোড করা যাতে ইফেক্ট সাউন্ডে কোনো দেরি না হয়
  bgmAudio = new Audio(encodeURI('Background .mp3'));
  bgmAudio.loop = true;
  bgmAudio.volume = 0.28;
  bgmAudio.preload = 'metadata';

  window.playSound = function(type) {
    if (window.sfxMuted || (typeof setSfxOn !== 'undefined' && !setSfxOn)) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const file = SOUND_FILES[type] || SOUND_FILES['pop'];
    const buf = buffers[file];
    if (!buf) return;

    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    src.buffer = buf;
    gain.gain.value = 0.9;
    src.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(0);
  };

  function syncRealBgm() {
    if (!bgmAudio) return;
    const bgmAllowed = typeof setBgmOn !== 'undefined' ? setBgmOn : true;
    if (bgmAllowed && !document.hidden) {
      if (bgmAudio.paused) bgmAudio.play().catch(() => {});
    } else {
      if (!bgmAudio.paused) bgmAudio.pause();
    }
  }

  ['touchstart', 'pointerdown', 'click'].forEach(ev => {
    window.addEventListener(ev, () => {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      syncRealBgm();
    }, { passive: true });
  });
  document.addEventListener('visibilitychange', syncRealBgm);
  setInterval(syncRealBgm, 1200);

  // টার্গেট ফল স্কোর বোর্ডে লাগার মুহূর্তে বেল সাউন্ড বাজানো
  const _origFlyReal = typeof flyToTarget === 'function' ? flyToTarget : null;
  if (_origFlyReal) {
    window.flyToTarget = function(cell, fldx, iconStr) {
      _origFlyReal.apply(this, arguments);
      setTimeout(() => {
        if (typeof playSound === 'function') playSound('collectTop');
      }, 450);
    };
  }
})();

// অটো-শাফেল (ফল মেলানোর অপশন শেষ হলে স্বয়ংক্রিয়ভাবে অদল-বদল) ও শুরুতেই নিশ্চিত মুভ তৈরি
(function() {
  let isShuffling = false;

  // বোর্ডের মুক্ত ফলগুলো সুন্দর অ্যানিমেশনসহ অদল-বদল করে নিশ্চিত ম্যাচ তৈরি করা
  window.shuffleBoard = async function() {
    if (isShuffling || typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    isShuffling = true;

    try {
      const freeCells = [];
      const freeFruits = [];

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const isLocked = (crates[r]?.[c] > 0) || (jelly[r]?.[c] > 0) || (cement[r]?.[c] > 0);
          if (grid[r][c] >= 0 && grid[r][c] < activeTypes && !isLocked && specials[r][c] === 0) {
            freeCells.push({ r, c });
            freeFruits.push(grid[r][c]);
          }
        }
      }

      if (freeCells.length < 3) return;

      // অদল-বদলের ভিজ্যুয়াল ইফেক্ট ও সাউন্ড
      if (typeof playSound === 'function') playSound('swap');
      freeCells.forEach(({ r, c }) => {
        const wrap = boardEl.children[r * COLS + c]?.firstChild;
        if (wrap) {
          wrap.style.transition = 'transform 0.25s ease';
          wrap.style.transform = 'scale(0.5) rotate(180deg)';
        }
      });

      await new Promise(res => setTimeout(res, 260));

      // যতক্ষণ না অন্তত ১টি বৈধ মুভ তৈরি হচ্ছে, ততক্ষণ ফলগুলো এলোমেলো করা (সর্বোচ্চ ৫০ বার)
      let attempt = 0;
      do {
        for (let i = freeFruits.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [freeFruits[i], freeFruits[j]] = [freeFruits[j], freeFruits[i]];
        }
        freeCells.forEach((pos, idx) => {
          grid[pos.r][pos.c] = freeFruits[idx];
        });
        attempt++;
      } while (typeof hasValidMove === 'function' && !hasValidMove() && attempt < 50);

      // যদি তবুও মুভ না মেলে, তবে পাশাপাশি থাকা মুক্ত ঘরগুলোতে জোর করে একটি ম্যাচিং সেট বসানো
      if (typeof hasValidMove === 'function' && !hasValidMove()) {
        for (let i = 0; i < freeCells.length - 2; i++) {
          const a = freeCells[i], b = freeCells[i + 1], d = freeCells[i + 2];
          if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) <= 2) {
            const fType = Math.floor(Math.random() * activeTypes);
            grid[a.r][a.c] = fType;
            grid[b.r][b.c] = fType;
            grid[d.r][d.c] = fType;
            break;
          }
        }
      }

      if (typeof drawBoard === 'function') drawBoard();
      freeCells.forEach(({ r, c }) => {
        const wrap = boardEl.children[r * COLS + c]?.firstChild;
        if (wrap) {
          wrap.style.transform = 'scale(1) rotate(0deg)';
          setTimeout(() => { wrap.style.transition = ''; }, 260);
        }
      });
    } finally {
      isShuffling = false;
    }
  };
})();

  // প্রতি ১ সেকেন্ড পরপর চেক করবে বোর্ডে মেলানোর মতো কোনো অপশন আছে কি না
  // বরফ ও বক্সের বাধা হিসাব করে সত্যিকারের খেলার মতো বৈধ মুভ যাচাই এবং নিশ্চিত অটো-শাফেল
(function() {
  // শুধুমাত্র যে ফলগুলো আসলেই সোয়াইপ করা যায়, সেগুলো দিয়ে ৩টি মিলবে কি না তা চেক করা
  window.hasValidMove = function() {
    if (typeof grid === 'undefined') return true;
    const isMovable = (r, c) => {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
      if (grid[r][c] < 0 || grid[r][c] === 88) return false;
      if (crates[r]?.[c] > 0 || cement[r]?.[c] > 0 || jelly[r]?.[c] > 0) return false;
      return true;
    };
    const isMatchable = (r, c) => {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
      if (grid[r][c] < 0 || grid[r][c] >= activeTypes) return false;
      if (crates[r]?.[c] > 0 || cement[r]?.[c] > 0) return false;
      return true;
    };

    const checkSwapCreatesMatch = (r1, c1, r2, c2) => {
      if (!isMovable(r1, c1) || !isMovable(r2, c2)) return false;
      if (specials[r1]?.[c1] > 0 || specials[r2]?.[c2] > 0) return true;

      [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
      let matched = false;

      for (let r = 0; r < ROWS && !matched; r++) {
        for (let c = 0; c < COLS && !matched; c++) {
          const v = grid[r][c];
          if (!isMatchable(r, c)) continue;
          if (c + 2 < COLS && isMatchable(r, c + 1) && isMatchable(r, c + 2) && grid[r][c + 1] === v && grid[r][c + 2] === v) {
            matched = true;
          }
          if (r + 2 < ROWS && isMatchable(r + 1, c) && isMatchable(r + 2, c) && grid[r + 1][c] === v && grid[r + 2][c] === v) {
            matched = true;
          }
        }
      }

      [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
      return matched;
    };

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (checkSwapCreatesMatch(r, c, r, c + 1) || checkSwapCreatesMatch(r, c, r + 1, c)) {
          return true;
        }
      }
    }
    return false;
  };

  // যদি লেভেল শুরুতে বা খেলার মাঝে সত্যিকারের কোনো মুভ না থাকে, তবে জোর করে পাশের মুক্ত ফল মিলিয়ে দেওয়া
  window.forceGuaranteedMove = function() {
    if (typeof grid === 'undefined') return;
    const isMovable = (r, c) => (
      r >= 0 && r < ROWS && c >= 0 && c < COLS &&
      grid[r][c] >= 0 && grid[r][c] < activeTypes &&
      !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c] && !specials[r]?.[c]
    );

    // পাশাপাশি থাকা যেকোনো ৩টি বা এল-শেপের মুক্ত ঘরে একই ফল বসিয়ে সোয়াইপের সুযোগ তৈরি করা
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS - 2; c++) {
        if (isMovable(r, c) && isMovable(r, c + 1) && isMovable(r, c + 2)) {
          const f = grid[r][c];
          grid[r][c + 1] = f;
          // মাঝের বা পরের ঘরে অন্য ফল রেখে তার পাশের মুক্ত ঘরে f বসানো যাতে সোয়াইপ করা যায়
          if (r > 0 && isMovable(r - 1, c + 2)) {
            grid[r - 1][c + 2] = f;
            grid[r][c + 2] = (f + 1) % activeTypes;
            return;
          } else if (r + 1 < ROWS && isMovable(r + 1, c + 2)) {
            grid[r + 1][c + 2] = f;
            grid[r][c + 2] = (f + 1) % activeTypes;
            return;
          }
        }
      }
    }
  };

  // প্রতি ০.৮ সেকেন্ডে চেক করবে: সত্যিকারের মুভ না থাকলে অটো-শাফেল চালাবে
  setInterval(() => {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (!isGameActive || (typeof busy !== 'undefined' && busy)) return;

    if (!window.hasValidMove()) {
      if (typeof window.shuffleBoard === 'function') {
        window.shuffleBoard().then(() => {
          if (!window.hasValidMove()) {
            window.forceGuaranteedMove();
            if (typeof drawBoard === 'function') drawBoard();
          }
        });
      } else {
        window.forceGuaranteedMove();
        if (typeof drawBoard === 'function') drawBoard();
      }
    }
  }, 800);
})();
// টাইলস (বরফ), সিমেন্ট ও কাঠের বক্স ভাঙলে ৮টি নতুন স্টিকার (💎⚽️💐🎾🦆🦄🍫🤡) বের হয়ে স্কোর বোর্ডে উড়ে যাওয়া
(function() {
  const NEW_STICKERS = ['💎', '⚽️', '💐', '🎾', '🦆', '🦄', '🍫', '🤡'];

  // লেভেল শুরুতে টাইলস (বরফ), সিমেন্ট ও কাঠের বক্সের নিচে এই স্টিকারগুলো লুকিয়ে রাখা
  const _origInitStickerHook = typeof initBoardData === 'function' ? initBoardData : null;
  if (_origInitStickerHook) {
    initBoardData = function(lvl) {
      _origInitStickerHook.apply(this, arguments);

      // লেভেল অনুযায়ী ৮টি স্টিকার থেকে একটি স্টিকার বেছে নেওয়া
      const chosenSticker = NEW_STICKERS[(lvl - 1) % NEW_STICKERS.length];
      if (typeof currentToy !== 'undefined') currentToy = chosenSticker;

      // যদি মিশন 'box', 'ice' বা 'cement' হয়, তবে সেটিকে স্টিকার কালেকশন মিশনে রূপান্তর করা
      if (typeof missionType !== 'undefined' && (missionType === 'box' || missionType === 'ice' || missionType === 'cement')) {
        let blockerCells = [];
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (crates[r]?.[c] > 0 || jelly[r]?.[c] > 0 || cement[r]?.[c] > 0) {
              blockerCells.push([r, c]);
            }
          }
        }

        if (blockerCells.length > 0) {
          missionType = 'toy';
          // সব বাধার নিচে বা নির্দিষ্ট সংখ্যক বাধার নিচে স্টিকার বসানো
          blockerCells.sort(() => Math.random() - 0.5);
          const count = Math.min(blockerCells.length, Math.max(4, Math.ceil(blockerCells.length * 0.7)));
          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              hiddenToys[r][c] = '';
            }
          }
          for (let i = 0; i < count; i++) {
            const [br, bc] = blockerCells[i];
            hiddenToys[br][bc] = chosenSticker;
          }
          frostLeft = count;
          if (typeof drawBoard === 'function') drawBoard();
          if (typeof updUI === 'function') updUI();
        }
      }
    };
  }

  // সিমেন্ট বা বরফ (টাইলস) ভাঙার সময়ও ভেতরের স্টিকার বের হয়ে উপরের স্কোর বোর্ডে উড়ে যাওয়া
  const _origDrawStickerHook = typeof drawBoard === 'function' ? drawBoard : null;
  if (_origDrawStickerHook) {
    drawBoard = function() {
      _origDrawStickerHook.apply(this, arguments);
      if (typeof grid === 'undefined' || typeof hiddenToys === 'undefined') return;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          // যদি ওই ঘরে আর কোনো বাধা (বক্স, বরফ বা সিমেন্ট) না থাকে এবং সেখানে স্টিকার লুকানো থাকে
          const noBlockerLeft = (!crates[r]?.[c] || crates[r][c] <= 0) &&
                                (!jelly[r]?.[c] || jelly[r][c] <= 0) &&
                                (!cement[r]?.[c] || cement[r][c] <= 0);
          if (noBlockerLeft && hiddenToys[r]?.[c]) {
            const stIcon = hiddenToys[r][c];
            hiddenToys[r][c] = '';
            const cellEl = boardEl?.children[r * COLS + c];

            // স্টিকারটি উড়ে গিয়ে উপরের স্কোর বোর্ডে জমা হওয়া
            if (typeof window.flyToTarget === 'function' && cellEl) {
              window.flyToTarget(cellEl, stIcon, stIcon);
            }
            if (typeof missionType !== 'undefined' && missionType === 'toy' && typeof frostLeft !== 'undefined' && frostLeft > 0) {
              frostLeft--;
              if (typeof updUI === 'function') updUI();
            }
          }
        }
      }
    };
  }

  // উপরের স্কোর বোর্ড ও উড়ে যাওয়ার অ্যানিমেশনে আসল স্টিকার ইমোজি দেখানো
  setInterval(() => {
    if (typeof missionType !== 'undefined' && missionType === 'toy' && typeof currentToy !== 'undefined') {
      const iconBadge = document.getElementById('mission-icon-badge');
      if (iconBadge && iconBadge.textContent.trim() !== currentToy) {
        iconBadge.innerHTML = `<span style="font-size:30px;line-height:1;">${currentToy}</span>`;
      }
      const tEl = document.getElementById('target');
      if (tEl && !tEl.querySelector('img')) {
        const firstChild = tEl.firstElementChild;
        if (firstChild && !/^\d+$/.test(firstChild.textContent.trim()) && firstChild.textContent.trim() !== currentToy) {
          firstChild.textContent = currentToy;
          firstChild.style.fontSize = '28px';
        }
      }
    }
  }, 150);

  // flyToTarget ফাংশনে স্টিকার ইমোজি উড়ে যাওয়া নিশ্চিত করা
  const _origFlySticker = typeof window.flyToTarget === 'function' ? window.flyToTarget : null;
  if (_origFlySticker) {
    window.flyToTarget = function(cell, fldx, iconStr) {
      if (typeof fldx === 'string' && NEW_STICKERS.includes(fldx)) {
        const iconEl = document.getElementById('mission-icon-badge') || document.getElementById('target');
        if (!cell || !iconEl) return;
        const s = cell.getBoundingClientRect();
        const d = iconEl.getBoundingClientRect();
        const sx = s.left + s.width / 2, sy = s.top + s.height / 2;
        const ex = d.left + d.width / 2, ey = d.top + d.height / 2;

        const fly = document.createElement('div');
        fly.textContent = fldx;
        fly.style.cssText = `position:fixed;left:${sx}px;top:${sy}px;font-size:32px;z-index:10010;pointer-events:none;transform:translate(-50%,-50%);`;
        document.body.appendChild(fly);

        fly.animate([
          { transform: 'translate(-50%, -50%) scale(0.8)', offset: 0 },
          { transform: 'translate(-50%, calc(-50% - 20px)) scale(1.3)', offset: 0.3 },
          { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(0.9)`, offset: 1 }
        ], { duration: 750, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).onfinish = () => {
          fly.remove();
          if (typeof playSound === 'function') playSound('collectTop');
        };
        return;
      }
      _origFlySticker.apply(this, arguments);
    };
  }
})();
// ১. যেসব ঘরে স্টিকার (💎⚽️💐🎾🦆🦄🍫🤡) আছে সেখানে ফল লুকিয়ে শুধু স্টিকার দেখানো
// ২. লেভেল ১৪-এর মতো বোর্ডে সবসময় খেলার মতো বৈধ মুভ নিশ্চিত করা
(function() {
  const cleanStickerCells = () => {
    if (typeof boardEl === 'undefined' || !boardEl || typeof hiddenToys === 'undefined') return;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (hiddenToys[r]?.[c]) {
          const cell = boardEl.children[r * COLS + c];
          if (!cell) continue;
          // ফলের ছবিটি লুকিয়ে রাখা যাতে ফলের ভেতর স্টিকার না দেখায়, শুধু স্টিকার দেখা যায়
          const fImg = cell.querySelector('.fruit-img');
          if (fImg) fImg.style.opacity = '0';

          // স্টিকারটি সেলের একদম মাঝখানে বড় ও স্পষ্ট করে দেখানো
          Array.from(cell.querySelectorAll('div, span')).forEach(el => {
            if (el.textContent.trim() === hiddenToys[r][c]) {
              el.style.cssText = 'position:absolute !important;inset:0 !important;display:flex !important;align-items:center !important;justify-content:center !important;font-size:28px !important;z-index:6 !important;pointer-events:none !important;';
            }
          });
        }
      }
    }
  };

  // বোর্ড আঁকার সাথে সাথেই ফলের ছবি লুকিয়ে শুধু স্টিকার দেখাবে
  const _origDrawClean = typeof drawBoard === 'function' ? drawBoard : null;
  if (_origDrawClean) {
    drawBoard = function() {
      _origDrawClean.apply(this, arguments);
      cleanStickerCells();
    };
  }
  setInterval(cleanStickerCells, 150);

  // লেভেল ১৪-এর মতো বোর্ডে মুক্ত ফলগুলো দিয়ে যেন অবশ্যই ম্যাচ করা যায় তা নিশ্চিত করা
  const ensurePlayableOpenFruits = () => {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    if (typeof window.hasValidMove === 'function' && window.hasValidMove()) return;

    const openCells = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] >= 0 && grid[r][c] < activeTypes && !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c]) {
          openCells.push({ r, c });
        }
      }
    }

    // যদি মুক্ত ঘর খুব কম থাকে (যেমন হার্ট শেপের বাইরে মাত্র কয়েকটি ঘর), তবে মাঝের ২টি বরফ খুলে জায়গা করে দেওয়া
    if (openCells.length < 4) {
      for (let r = 1; r < ROWS - 1 && openCells.length < 5; r++) {
        for (let c = 1; c < COLS - 1 && openCells.length < 5; c++) {
          if (jelly[r]?.[c] > 0 && !hiddenToys[r]?.[c]) {
            jelly[r][c] = 0;
            openCells.push({ r, c });
          }
        }
      }
    }

    // পাশাপাশি থাকা মুক্ত ঘরগুলোতে জোর করে ১টি সোয়াইপ করার মতো ম্যাচ বানিয়ে দেওয়া
    for (let i = 0; i < openCells.length; i++) {
      const { r, c } = openCells[i];
      const f = grid[r][c];
      // ডানদিকে বা নিচে ৩টি মুক্ত ঘর থাকলে সেখানে সোয়াইপ প্যাটার্ন বসানো
      const right1 = openCells.find(p => p.r === r && p.c === c + 1);
      const right2 = openCells.find(p => p.r === r && p.c === c + 2);
      const diag = openCells.find(p => (p.r === r - 1 || p.r === r + 1) && p.c === c + 2);
      if (right1 && right2 && diag) {
        grid[right1.r][right1.c] = f;
        grid[diag.r][diag.c] = f;
        grid[right2.r][right2.c] = (f + 1) % activeTypes;
        if (typeof drawBoard === 'function') drawBoard();
        return;
      }
      const down1 = openCells.find(p => p.r === r + 1 && p.c === c);
      const down2 = openCells.find(p => p.r === r + 2 && p.c === c);
      const side = openCells.find(p => p.r === r + 2 && (p.c === c - 1 || p.c === c + 1));
      if (down1 && down2 && side) {
        grid[down1.r][down1.c] = f;
        grid[side.r][side.c] = f;
        grid[down2.r][down2.c] = (f + 1) % activeTypes;
        if (typeof drawBoard === 'function') drawBoard();
        return;
      }
    }
  };

  setInterval(() => {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (isGameActive && (typeof busy === 'undefined' || !busy)) {
      ensurePlayableOpenFruits();
    }
  }, 900);
})();
// ১. সব বরফ/টাইলস/বক্সে স্টিকার নিশ্চিত করা (কোনোটি খালি থাকবে না)
// ২. লেভেল ১২-এর মতো বক্সে ঘেরা বোর্ডে লাফানো বন্ধ করে নিশ্চিত মুভ তৈরি করা
(function() {
  const NEW_STICKERS = ['💎', '⚽️', '💐', '🎾', '🦆', '🦄', '🍫', '🤡'];

  // সব বাধা (বরফ, বক্স, সিমেন্ট) ঘরে স্টিকার বসানো যাতে কোনোটি ফাঁকা না থাকে
  const fillAllBlockersWithStickers = () => {
    if (typeof missionType === 'undefined' || missionType !== 'toy') return;
    const sticker = (typeof currentToy !== 'undefined' && NEW_STICKERS.includes(currentToy))
      ? currentToy
      : NEW_STICKERS[((typeof selLvl !== 'undefined' ? selLvl : 1) - 1) % NEW_STICKERS.length];

    let totalStickers = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const hasBlocker = (crates[r]?.[c] > 0) || (jelly[r]?.[c] > 0) || (cement[r]?.[c] > 0);
        if (hasBlocker) {
          if (!hiddenToys[r][c]) hiddenToys[r][c] = sticker;
          totalStickers++;
        }
      }
    }
    if (totalStickers > 0 && typeof frostLeft !== 'undefined' && frostLeft > totalStickers) {
      frostLeft = totalStickers;
      if (typeof updUI === 'function') updUI();
    }
  };

  // বক্সে ঘেরা বোর্ডে (যেমন লেভেল ১২) লাফানো বন্ধ করে ৩টি পাশাপাশি খেলার জায়গা তৈরি করা
  const ensureRealPlayableSpace = () => {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    if (typeof window.hasValidMove === 'function' && window.hasValidMove()) return;

    // পাশাপাশি থাকা ৩টি ঘর খুঁজব (যার মধ্যে বক্স থাকলেও ১-২টি সরিয়ে জায়গা করে দেওয়া হবে)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS - 2; c++) {
        if (grid[r][c] >= 0 && grid[r][c + 1] >= 0 && grid[r][c + 2] >= 0) {
          // ওপরে বা নিচে সোয়াইপ করার জন্য ১টি ঘর আছে কি না দেখা
          const rSwap = (r > 0 && grid[r - 1][c + 2] >= 0) ? r - 1 :
                        (r + 1 < ROWS && grid[r + 1][c + 2] >= 0) ? r + 1 : -1;

          if (rSwap !== -1) {
            const cellsToOpen = [[r, c], [r, c + 1], [r, c + 2], [rSwap, c + 2]];
            let removedBlockers = 0;

            cellsToOpen.forEach(([rr, cc]) => {
              if (crates[rr]?.[cc] > 0) { crates[rr][cc] = 0; removedBlockers++; }
              if (cement[rr]?.[cc] > 0) { cement[rr][cc] = 0; removedBlockers++; }
              if (jelly[rr]?.[cc] > 0) { jelly[rr][cc] = 0; removedBlockers++; }
              if (hiddenToys[rr]?.[cc]) { hiddenToys[rr][cc] = ''; }
            });

            if (removedBlockers > 0 && typeof frostLeft !== 'undefined') {
              frostLeft = Math.max(1, frostLeft - removedBlockers);
            }

            // নিশ্চিত ১টি ম্যাচিং সেট বসিয়ে দেওয়া যাতে কোনোভাবেই আর না লাফায়
            const f = Math.floor(Math.random() * activeTypes);
            grid[r][c] = f;
            grid[r][c + 1] = f;
            grid[rSwap][c + 2] = f;
            grid[r][c + 2] = (f + 1) % activeTypes;

            if (typeof drawBoard === 'function') drawBoard();
            if (typeof updUI === 'function') updUI();
            return;
          }
        }
      }
    }
  };

  // প্রতি ০.৫ সেকেন্ডে চেক করে সব বরফে স্টিকার রাখবে এবং মুভ না থাকলে জায়গা খুলে দেবে
  setInterval(() => {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (!isGameActive || (typeof busy !== 'undefined' && busy)) return;

    fillAllBlockersWithStickers();
    ensureRealPlayableSpace();
  }, 500);
})();
// হার্ট শেপ বা যেকোনো আকৃতির বোর্ডে ১০০% খেলার মতো সোয়াইপ মুভ তৈরি করার চূড়ান্ত সমাধান
(function() {
  function guaranteeHeartOrAnyMove() {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    if (typeof window.hasValidMove === 'function' && window.hasValidMove()) return;

    const isFree = (r, c) => (
      r >= 0 && r < ROWS && c >= 0 && c < COLS &&
      grid[r][c] >= 0 && grid[r][c] < activeTypes &&
      !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c]
    );

    // ১. বোর্ডের যেকোনো জায়গায় পাশাপাশি বা উপর-নিচে ৪টি মুক্ত ঘর খুঁজে সরাসরি ১টি ম্যাচ বানানো
    const patterns = [
      [[0,0], [0,1], [0,2], [1,2]],   // অনুভূমিক + নিচ থেকে সোয়াইপ
      [[0,0], [0,1], [0,2], [-1,2]],  // অনুভূমিক + উপর থেকে সোয়াইপ
      [[0,0], [0,1], [0,2], [1,0]],   // অনুভূমিক + বাম নিচ থেকে সোয়াইপ
      [[0,0], [1,0], [2,0], [2,1]],   // উল্লম্ব + ডান থেকে সোয়াইপ
      [[0,0], [1,0], [2,0], [2,-1]],  // উল্লম্ব + বাম থেকে সোয়াইপ
      [[0,0], [1,0], [2,0], [0,1]]    // উল্লম্ব + উপর ডান থেকে সোয়াইপ
    ];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        for (let p of patterns) {
          const coords = p.map(([dr, dc]) => [r + dr, c + dc]);
          if (coords.every(([rr, cc]) => isFree(rr, cc))) {
            const f = Math.floor(Math.random() * activeTypes);
            const [a, b, targetPos, swapPos] = coords;
            grid[a[0]][a[1]] = f;
            grid[b[0]][b[1]] = f;
            grid[swapPos[0]][swapPos[1]] = f;
            grid[targetPos[0]][targetPos[1]] = (f + 1) % activeTypes;
            if (typeof drawBoard === 'function') drawBoard();
            return;
          }
        }
      }
    }
  }

  setInterval(() => {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (isGameActive && (typeof busy === 'undefined' || !busy)) {
      guaranteeHeartOrAnyMove();
    }
  }, 600);
})();
// ১. বাধা (বরফ, বক্স, সিমেন্ট) ভাঙার সাথে সাথেই স্টিকার সংগ্রহ ও ফলের ওপর থেকে স্টিকার মোছা
// ২. বোর্ডে যতগুলো স্টিকার থাকবে, উপরের টার্গেট সংখ্যাও ঠিক ততগুলোই রাখা
(function() {
  const NEW_STICKERS = ['💎', '⚽️', '💐', '🎾', '🦆', '🦄', '🍫', '🤡'];

  // কোনো ঘরে আসলেই বাধা (বরফ, কাঠের বক্স বা সিমেন্ট) আছে কি না তা নিখুঁতভাবে চেক করা
  function cellHasRealBlocker(r, c) {
    const hasCrate = typeof crates !== 'undefined' && crates[r] && crates[r][c] > 0;
    const hasJelly = typeof jelly !== 'undefined' && jelly[r] && jelly[r][c] > 0;
    const hasCement = typeof cement !== 'undefined' && cement[r] && cement[r][c] > 0;
    return Boolean(hasCrate || hasJelly || hasCement);
  }

  // প্রতি ০.১5 সেকেন্ডে বোর্ড ও উপরের টার্গেট সংখ্যা সিঙ্ক করা
  setInterval(function() {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    if (typeof missionType === 'undefined' || missionType !== 'toy') return;

    const sticker = (typeof currentToy !== 'undefined' && NEW_STICKERS.includes(currentToy))
      ? currentToy
      : NEW_STICKERS[((typeof selLvl !== 'undefined' ? selLvl : 1) - 1) % NEW_STICKERS.length];

    let activeStickerCount = 0;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = boardEl.children[r * COLS + c];
        if (!cell) continue;

        const hasBlocker = cellHasRealBlocker(r, c);

        if (hasBlocker) {
          // বাধার নিচে স্টিকার নিশ্চিত করা
          if (!hiddenToys[r][c]) hiddenToys[r][c] = sticker;
          activeStickerCount++;

          // বাধার ভেতরে থাকা ফলের ছবি লুকিয়ে রাখা যাতে শুধু স্টিকার দেখা যায়
          const fImg = cell.querySelector('.fruit-img');
          if (fImg) fImg.style.setProperty('opacity', '0', 'important');
        } else {
          // যদি বাধা (বক্স, বরফ বা সিমেন্ট) ভেঙে গিয়ে থাকে, তবে স্টিকার সংগ্রহ করে ফলের ছবি স্বাভাবিক করা
          if (hiddenToys[r] && hiddenToys[r][c]) {
            const collectedIcon = hiddenToys[r][c];
            hiddenToys[r][c] = '';

            // স্টিকারটি উড়ে গিয়ে উপরের স্কোর বোর্ডে জমা হওয়া
            if (typeof window.flyToTarget === 'function') {
              window.flyToTarget(cell, collectedIcon, collectedIcon);
            }
          }

          // মুক্ত ফলের ওপর থেকে যেকোনো স্টিকার চিহ্ন মুছে ফলের ছবি পরিষ্কার দেখানো
          const fImg = cell.querySelector('.fruit-img');
          if (fImg) fImg.style.setProperty('opacity', '1', 'important');

          Array.from(cell.querySelectorAll('div, span')).forEach(el => {
            if (NEW_STICKERS.includes(el.textContent.trim())) {
              el.remove();
            }
          });
        }
      }
    }

    // বোর্ডে যতগুলো স্টিকার বাকি আছে, উপরের স্কোর বোর্ডেও ঠিক সেই সংখ্যাই দেখানো
    if (typeof frostLeft !== 'undefined' && frostLeft !== activeStickerCount) {
      frostLeft = activeStickerCount;
      if (typeof updUI === 'function') updUI();
    }
  }, 150);
})();
// ১. সিমেন্ট বা খালি ঘরে সোয়াইপ করলে 'cell.firstChild.dataset' এরর বন্ধ করা
// ২. লেভেল ১৪-এর মতো হার্ট শেপের বোর্ডে স্বয়ংক্রিয়ভাবে জায়গা খুলে নিশ্চিত মুভ তৈরি করা
(function() {
  // যেকোনো সেলে firstChild না থাকলেও যেন এরর না আসে তার সুরক্ষা
  const fixNullFirstChild = () => {
    if (typeof boardEl === 'undefined' || !boardEl) return;
    Array.from(boardEl.children).forEach(cell => {
      if (!cell.firstChild) {
        const dummy = document.createElement('div');
        dummy.className = 'fruit-wrap';
        dummy.style.pointerEvents = 'none';
        cell.appendChild(dummy);
      }
    });
  };

  const _origDrawSafe = typeof drawBoard === 'function' ? drawBoard : null;
  if (_origDrawSafe) {
    drawBoard = function() {
      _origDrawSafe.apply(this, arguments);
      fixNullFirstChild();
    };
  }
  setInterval(fixNullFirstChild, 200);

  // লেভেল ১৪-এর মতো বোর্ডে মুক্ত ঘর কম থাকলে মাঝের কয়েকটি বরফ খুলে নিশ্চিত ম্যাচ বানানো
  function unlockAndGuaranteeMove() {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    if (typeof window.hasValidMove === 'function' && window.hasValidMove()) return;

    // মাঝের সারির (যেমন ৩য় বা ৪র্থ সারি) স্টিকারবিহীন বা কম স্টিকারযুক্ত বরফ খুলে রাস্তা তৈরি করা
    for (let r = 1; r < ROWS - 1; r++) {
      let rowCells = [];
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] >= 0 && !crates[r]?.[c] && !cement[r]?.[c]) {
          rowCells.push({ r, c });
        }
      }
      // যদি কোনো সারিতে পাশাপাশি অন্তত ৪টি খেলার ঘর থাকে, তবে সেখানে বরফ সরিয়ে ১টি ম্যাচ বানানো
      if (rowCells.length >= 4) {
        const base = rowCells.slice(0, 3);
        const swapTarget = (r > 0 && grid[r - 1][base[2].c] >= 0 && !crates[r - 1]?.[base[2].c] && !cement[r - 1]?.[base[2].c])
          ? { r: r - 1, c: base[2].c }
          : (r + 1 < ROWS && grid[r + 1][base[2].c] >= 0 && !crates[r + 1]?.[base[2].c] && !cement[r + 1]?.[base[2].c])
          ? { r: r + 1, c: base[2].c }
          : null;

        if (swapTarget) {
          const allFour = [...base, swapTarget];
          allFour.forEach(pos => {
            if (jelly[pos.r]?.[pos.c] > 0) jelly[pos.r][pos.c] = 0;
            if (hiddenToys[pos.r]?.[pos.c]) hiddenToys[pos.r][pos.c] = '';
          });

          const f = Math.floor(Math.random() * activeTypes);
          grid[base[0].r][base[0].c] = f;
          grid[base[1].r][base[1].c] = f;
          grid[swapTarget.r][swapTarget.c] = f;
          grid[base[2].r][base[2].c] = (f + 1) % activeTypes;

          if (typeof drawBoard === 'function') drawBoard();
          if (typeof updUI === 'function') updUI();
          return;
        }
      }
    }
  }

  setInterval(() => {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (isGameActive && (typeof busy === 'undefined' || !busy)) {
      unlockAndGuaranteeMove();
    }
  }, 700);
})();
// ১. লেভেল শুরু হওয়ার সাথে সাথেই (সোয়াইপ করার আগেই) সব বরফ/বক্সে স্টিকার বসানো
// ২. ফল ফাটার পর খালি ঘরে সাথে সাথেই নতুন ফল নামানো ও cell.firstChild.dataset এরর বন্ধ করা
(function() {
  const STICKER_LIST = ['💎', '⚽️', '💐', '🎾', '🦆', '🦄', '🍫', '🤡'];

  // লেভেল শুরু হওয়ার সাথে সাথেই সব বরফে স্টিকার দেখানো
  const _origStartImmediate = typeof startLevel === 'function' ? startLevel : null;
  if (_origStartImmediate) {
    startLevel = function(lvl) {
      _origStartImmediate.apply(this, arguments);
      setTimeout(() => {
        if (typeof missionType !== 'undefined' && missionType === 'toy') {
          const st = (typeof currentToy !== 'undefined' && STICKER_LIST.includes(currentToy))
            ? currentToy
            : STICKER_LIST[(lvl - 1) % STICKER_LIST.length];
          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              if ((crates[r]?.[c] > 0 || jelly[r]?.[c] > 0 || cement[r]?.[c] > 0) && !hiddenToys[r][c]) {
                hiddenToys[r][c] = st;
              }
            }
          }
          if (typeof drawBoard === 'function') drawBoard();
          if (typeof updUI === 'function') updUI();
        }
      }, 60);
    };
  }

  // খালি হয়ে যাওয়া ঘরে সাথে সাথেই নতুন ফল ভরা এবং প্রতিটি সেলে firstChild.dataset সুরক্ষিত রাখা
  setInterval(() => {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;

    let needRedraw = false;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = boardEl.children[r * COLS + c];
        if (!cell) continue;

        const isVoid = cell.classList.contains('void') || cell.classList.contains('hole') || grid[r][c] === -2;
        if (isVoid) continue;

        // যদি ফল ফাটার পর ঘরটি খালি (-1) পড়ে থাকে এবং গেম ব্যস্ত না থাকে, তবে নতুন ফল দেওয়া
                if ((typeof busy === 'undefined' || !busy) && (typeof frostLeft === 'undefined' || frostLeft > 0) && grid[r][c] < 0 && !crates[r]?.[c] && !cement[r]?.[c]) {
          grid[r][c] = Math.floor(Math.random() * activeTypes);
          needRedraw = true;
        }

        // প্রতিটি খেলার সেলে যেন অবশ্যই firstChild থাকে (যাতে swap-এ null এরর না আসে)
        if (!cell.firstChild) {
          const wrap = document.createElement('div');
          wrap.className = 'fruit-wrap';
          wrap.dataset.r = r;
          wrap.dataset.c = c;
          cell.appendChild(wrap);
        }
      }
    }

    if (needRedraw && typeof drawBoard === 'function') {
      drawBoard();
    }
  }, 200);
})();
// হার্ট বোর্ডের (Level 14 ও অন্যান্য বাঁকা বোর্ডের) বাইরের মুক্ত ফল দিয়ে সবসময় ফল ফাটানোর অপশন তৈরি রাখা
(function() {
  function fixHeartBoardMoves() {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    if (typeof window.hasValidMove === 'function' && window.hasValidMove()) return;

    const isFreeFruit = (r, c) => (
      r >= 0 && r < ROWS && c >= 0 && c < COLS &&
      grid[r][c] >= 0 && grid[r][c] < activeTypes &&
      !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c]
    );

    // হার্ট শেপের বাম বা ডান পাশের খাড়া (Vertical) বা কোণাকুণি মুক্ত ঘরগুলোতে সরাসরি সোয়াইপ ম্যাচ বানানো
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS - 2; r++) {
        // খাড়া ৩টি মুক্ত ঘর থাকলে (যেমন হার্টের বাম ও ডান কিনারায় থাকে)
        if (isFreeFruit(r, c) && isFreeFruit(r + 1, c) && isFreeFruit(r + 2, c)) {
          // ওপরে বা নিচে বা পাশে সোয়াইপ করার জন্য ১টি মুক্ত ঘর খোঁজা
          const swapNeighbors = [
            [r - 1, c], [r + 3, c],
            [r, c - 1], [r, c + 1],
            [r + 2, c - 1], [r + 2, c + 1]
          ];
          for (let [sr, sc] of swapNeighbors) {
            if (isFreeFruit(sr, sc)) {
              const f = Math.floor(Math.random() * activeTypes);
              if (sr === r - 1 || sr === r || sr === r + 1) {
                grid[r + 1][c] = f;
                grid[r + 2][c] = f;
                grid[sr][sc] = f;
                grid[r][c] = (f + 1) % activeTypes;
              } else {
                grid[r][c] = f;
                grid[r + 1][c] = f;
                grid[sr][sc] = f;
                grid[r + 2][c] = (f + 1) % activeTypes;
              }
              if (typeof drawBoard === 'function') drawBoard();
              return;
            }
          }
        }
      }
    }

    // যদি হার্টের কিনারায় খাড়া ৩টি মুক্ত ঘরও না থাকে, তবে মাঝের স্টিকারবিহীন ২টি বরফ খুলে রাস্তা করে দেওয়া
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (jelly[r]?.[c] > 0) {
          jelly[r][c] = 0;
          if (hiddenToys[r]?.[c]) hiddenToys[r][c] = '';
          if (typeof frostLeft !== 'undefined' && frostLeft > 1) frostLeft--;
          if (typeof drawBoard === 'function') drawBoard();
          if (typeof updUI === 'function') updUI();
          return;
        }
      }
    }
  }

  setInterval(() => {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (isGameActive && (typeof busy === 'undefined' || !busy)) {
      fixHeartBoardMoves();
    }
  }, 500);
})();
// হার্ট বা যেকোনো বোর্ডের নিচের দিকের বাড়তি বরফ (Ice bar) কমিয়ে খেলার জায়গা তৈরি করা
(function() {
  function reduceBottomIceBars() {
    if (typeof grid === 'undefined' || typeof jelly === 'undefined') return;

    let changed = false;
    // বোর্ডের নিচের অর্ধেক অংশের (৪, ৫ ও ৬ নম্বর সারির) বরফ কমিয়ে মুক্ত ফল রাখা
    for (let r = 3; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (jelly[r]?.[c] > 0) {
          jelly[r][c] = 0;
          if (hiddenToys[r]?.[c]) hiddenToys[r][c] = '';
          changed = true;
        }
      }
    }

    if (changed) {
      // নিচের মুক্ত ঘরগুলোতে যেন অবশ্যই মেলানোর মতো ফল থাকে তা নিশ্চিত করা
      for (let r = 3; r < ROWS; r++) {
        for (let c = 0; c < COLS - 2; c++) {
          if (grid[r][c] >= 0 && grid[r][c + 1] >= 0 && grid[r][c + 2] >= 0 &&
              !crates[r]?.[c] && !crates[r]?.[c + 1] && !crates[r]?.[c + 2]) {
            const f = grid[r][c];
            grid[r][c + 1] = f;
            if (r + 1 < ROWS && grid[r + 1][c + 2] >= 0) {
              grid[r + 1][c + 2] = f;
              grid[r][c + 2] = (f + 1) % activeTypes;
            }
            break;
          }
        }
      }

      // বাকি থাকা বরফ/স্টিকার গুনে উপরের টার্গেট সংখ্যা আপডেট করা
      let remaining = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (crates[r]?.[c] > 0 || jelly[r]?.[c] > 0 || cement[r]?.[c] > 0) remaining++;
        }
      }
      if (remaining > 0 && typeof frostLeft !== 'undefined') frostLeft = remaining;
      if (typeof drawBoard === 'function') drawBoard();
      if (typeof updUI === 'function') updUI();
    }
  }

  // লেভেল শুরু হওয়ার সাথে সাথেই নিচের বরফ কমিয়ে দেওয়া
  const _origStartIceFix = typeof startLevel === 'function' ? startLevel : null;
  if (_origStartIceFix) {
    startLevel = function(lvl) {
      _origStartIceFix.apply(this, arguments);
      setTimeout(reduceBottomIceBars, 120);
    };
  }
  setTimeout(reduceBottomIceBars, 300);
})();
// ১. খালি ঘরে সোয়াইপ করলে cell.firstChild.dataset এরর চিরতরে বন্ধ করা (drawBoard ও swap সুরক্ষিত করা)
// ২. মাঝপথে স্টিকার আইকন যেন ❄️ (বরফ)-এ বদলে না যায় তা নিশ্চিত করা
(function() {
  // drawBoard চলার সাথে সাথেই প্রতিটি খেলার সেলে firstChild.dataset নিশ্চিত করা (কোনো ০.২ সেকেন্ড অপেক্ষা ছাড়াই)
  const _origDrawInstantSafe = typeof drawBoard === 'function' ? drawBoard : null;
  if (_origDrawInstantSafe) {
    drawBoard = function() {
      _origDrawInstantSafe.apply(this, arguments);
      if (typeof boardEl === 'undefined' || !boardEl) return;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = boardEl.children[r * COLS + c];
          if (cell && !cell.firstChild) {
            const w = document.createElement('div');
            w.className = 'fruit-wrap';
            w.dataset.r = r;
            w.dataset.c = c;
            cell.appendChild(w);
          }
        }
      }
    };
  }

  // খালি ঘরে টাচ বা সোয়াইপ শুরু হওয়ার আগেই তা ব্লক করে এরর আটকানো
  document.addEventListener('pointerdown', function(e) {
    const cell = e.target.closest('.cell');
    if (cell && (!cell.firstChild || !cell.querySelector('.fruit-img'))) {
      e.stopImmediatePropagation();
    }
  }, true);

  // লেভেল চলাকালীন কখনোই যেন স্টিকার মিশন ❄️-এ বদলে না যায়
  setInterval(() => {
    if (typeof currentToy !== 'undefined' && currentToy && typeof missionType !== 'undefined') {
      const hasAnySticker = typeof hiddenToys !== 'undefined' && hiddenToys.some(row => row && row.some(v => v));
      if (hasAnySticker && missionType !== 'toy') {
        missionType = 'toy';
        if (typeof updUI === 'function') updUI();
      }
    }
  }, 150);
})();
// বম্ব বা খালি সেলে dataset নিশ্চিত করা এবং 'Error in swap' পপ-আপ চিরতরে বন্ধ করা
window.alert = function(msg) {
  if (String(msg).indexOf('Error in swap') !== -1) return;
};

setInterval(function() {
  if (typeof boardEl === 'undefined' || !boardEl) return;
  for (var r = 0; r < ROWS; r++) {
    for (var c = 0; c < COLS; c++) {
      var cell = boardEl.children[r * COLS + c];
      if (!cell) continue;
      if (!cell.firstChild) {
        var d = document.createElement('div');
        d.className = 'fruit-wrap';
        cell.appendChild(d);
      }
      if (cell.firstChild && cell.firstChild.dataset) {
        cell.firstChild.dataset.r = r;
        cell.firstChild.dataset.c = c;
      }
    }
  }
}, 100);
// বোনাস বুস্টার চলার সময় বা লেভেল জিতে যাওয়ার পর (frostLeft === 0) বোর্ডে আর নতুন ফল না বসানো
(function() {
  const _origMathRandom = Math.random;
  // যখন টার্গেট ০ হয়ে যাবে বা বোনাস রকেট/বম্ব ঘুরবে, তখন সব ফাটার পর বোর্ড পরিষ্কার রাখা
  setInterval(function() {
    const bonusActive = (typeof isBonusRunning !== 'undefined' && isBonusRunning) ||
                        (typeof frostLeft !== 'undefined' && frostLeft <= 0 && typeof moves !== 'undefined' && moves === 0);
    if (bonusActive && typeof grid !== 'undefined' && typeof boardEl !== 'undefined' && boardEl) {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c] === -1) {
            const cell = boardEl.children[r * COLS + c];
            if (cell) {
              const img = cell.querySelector('.fruit-img');
              if (img) img.remove();
            }
          }
        }
      }
    }
  }, 80);

  // লেভেল জেতার পর বোনাস বুস্টার শেষ হলে সব ফল পরিষ্কার করে উইন স্ক্রিন দেখানো
  const _origBonusCheck = typeof runRemainingMovesBonus === 'function' ? runRemainingMovesBonus : null;
  if (_origBonusCheck) {
    runRemainingMovesBonus = async function() {
      await _origBonusCheck.apply(this, arguments);
      if (typeof boardEl !== 'undefined' && boardEl) {
        boardEl.querySelectorAll('.fruit-img, .booster-img').forEach(el => el.remove());
      }
    };
  }
})();
// টার্গেট ০ হয়ে গেলে (লেভেল জেতার পর বোনাস চলার সময়) বোর্ডে আর নতুন ফল না বসানো
(function() {
  const _origDrawBonusStop = typeof drawBoard === 'function' ? drawBoard : null;
  if (_origDrawBonusStop) {
    drawBoard = function() {
      // যদি টার্গেট ০ হয়ে যায়, তবে ফাটা ঘরগুলোতে (-1) নতুন ফল আঁকা বন্ধ রাখা
      if (typeof frostLeft !== 'undefined' && frostLeft <= 0 && typeof grid !== 'undefined') {
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (grid[r][c] === -1) {
              const cell = boardEl?.children[r * COLS + c];
              if (cell) {
                cell.querySelectorAll('.fruit-img, .booster-img').forEach(el => el.remove());
              }
            }
          }
        }
      }
      _origDrawBonusStop.apply(this, arguments);
      if (typeof frostLeft !== 'undefined' && frostLeft <= 0 && typeof grid !== 'undefined') {
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (grid[r][c] === -1) {
              const cell = boardEl?.children[r * COLS + c];
              if (cell) {
                cell.querySelectorAll('.fruit-img, .booster-img').forEach(el => el.remove());
              }
            }
          }
        }
      }
    };
  }

  // খালি ঘর ভরার পুরোনো লুপকে টার্গেট ০ হওয়ার পর থামিয়ে দেওয়া
  setInterval(function() {
    if (typeof frostLeft !== 'undefined' && frostLeft <= 0 && typeof grid !== 'undefined' && typeof boardEl !== 'undefined' && boardEl) {
      // যে ঘরগুলোতে বোনাস বুস্টার আঘাত করেছে বা ফাটিয়েছে, সেগুলো খালি রাখা
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = boardEl.children[r * COLS + c];
          if (cell && cell.dataset.busted === '1') {
            grid[r][c] = -1;
            cell.querySelectorAll('.fruit-img, .booster-img').forEach(el => el.remove());
          }
        }
      }
    }
  }, 50);

  // বোনাস বুস্টার ঘোরার সময় যে ফলের উপর দিয়ে যাবে সেটিকে busted চিহ্নিত করা
  const _origCheckWin = typeof checkWinLose === 'function' ? checkWinLose : null;
  if (_origCheckWin) {
    checkWinLose = function() {
      if (typeof frostLeft !== 'undefined' && frostLeft <= 0 && typeof boardEl !== 'undefined' && boardEl) {
        Array.from(boardEl.children).forEach(c => {
          if (!c.querySelector('.fruit-img')) c.dataset.busted = '1';
        });
      }
      return _origCheckWin.apply(this, arguments);
    };
  }
})();
// কাঠের বক্স বা বরফের নিচে ফল আটকে গিয়ে ঘর খালি থাকলে সাথে সাথেই নতুন ফল ভরে দেওয়া
(function() {
  setInterval(function() {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    if (typeof busy !== 'undefined' && busy) return;
    if (typeof frostLeft !== 'undefined' && frostLeft <= 0) return;

    let filledAny = false;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = boardEl.children[r * COLS + c];
        if (!cell) continue;

        const isVoid = cell.classList.contains('void') || cell.classList.contains('hole') || grid[r][c] === -2;
        const isBlocker = (crates[r]?.[c] > 0) || (cement[r]?.[c] > 0);

        // খেলার ঘর হওয়া সত্ত্বেও যদি ভেতরে কোনো ফল বা ফলের ছবি না থাকে
        if (!isVoid && !isBlocker && (grid[r][c] < 0 || !cell.querySelector('.fruit-img'))) {
          grid[r][c] = Math.floor(Math.random() * activeTypes);
          filledAny = true;
        }
      }
    }

    if (filledAny && typeof drawBoard === 'function') {
      drawBoard();
    }
  }, 150);
})();
// স্কোর বোর্ডে কখনোই ❄️ (বরফ) না দেখিয়ে সবসময় বর্তমান লেভেলের স্টিকার ধরে রাখা
(function() {
  const STICKER_SET = ['💎', '⚽️', '💐', '🎾', '🦆', '🦄', '🍫', '🤡'];

  setInterval(function() {
    const tEl = document.getElementById('target');
    if (!tEl) return;

    // স্কোর বোর্ডে ❄️ দেখা গেলে সাথে সাথেই বর্তমান লেভেলের স্টিকার দিয়ে বদলে দেওয়া
    if (tEl.innerHTML.includes('❄️')) {
      const lvl = typeof selLvl !== 'undefined' ? selLvl : 1;
      const activeSticker = (typeof currentToy !== 'undefined' && STICKER_SET.includes(currentToy))
        ? currentToy
        : STICKER_SET[(lvl - 1) % STICKER_SET.length];

      const rem = typeof frostLeft !== 'undefined' ? Math.max(0, frostLeft) : 0;
      tEl.innerHTML = `<span style="font-size:28px;line-height:1;">${activeSticker}</span> <span>${rem}</span>`;
    }
  }, 80);
})();
// updUI চলার সাথে সাথেই (০ মিলিসেকেন্ডে) ❄️ সরিয়ে স্টিকার বসানো যাতে এক ঝলকও বরফ না দেখায়
(function() {
  const STICKERS = ['💎', '⚽️', '💐', '🎾', '🦆', '🦄', '🍫', '🤡'];

  const forceStickerInTarget = () => {
    const tEl = document.getElementById('target');
    if (!tEl) return;
    if (tEl.innerHTML.includes('❄️')) {
      const lvl = typeof selLvl !== 'undefined' ? selLvl : 1;
      const st = (typeof currentToy !== 'undefined' && STICKERS.includes(currentToy))
        ? currentToy
        : STICKERS[(lvl - 1) % STICKERS.length];
      const rem = typeof frostLeft !== 'undefined' ? Math.max(0, frostLeft) : 0;
      tEl.innerHTML = `<span style="font-size:28px;line-height:1;">${st}</span> <span>${rem}</span>`;
    }
  };

  // মূল updUI ফাংশনকে র‍্যাপ করা যাতে বরফ দেখানোর কোনো সুযোগই না পায়
  const _origUpdNoIce = typeof updUI === 'function' ? updUI : null;
  if (_origUpdNoIce) {
    updUI = function() {
      _origUpdNoIce.apply(this, arguments);
      forceStickerInTarget();
    };
  }

  // MutationObserver দিয়ে নিশ্চিত করা যে DOM-এ ❄️ ঢোকার আগেই তা স্টিকারে বদলে যাবে
  const tBox = document.getElementById('target');
  if (tBox) {
    new MutationObserver(forceStickerInTarget).observe(tBox, { childList: true, subtree: true, characterData: true });
  }
})();
// জুসের গ্লাস (.juice-item / grid===88) যেন ফল দিয়ে মুছে না যায় এবং গ্লাস লেভেলে গ্লাস নিশ্চিত করা
(function() {
  // পুরোনো খালি ঘর ভরার লুপকে গ্লাস লেভেলের গ্লাস মোছা থেকে বিরত রাখা
  const _origDrawJuiceKeep = typeof drawBoard === 'function' ? drawBoard : null;
  if (_origDrawJuiceKeep) {
    drawBoard = function() {
      _origDrawJuiceKeep.apply(this, arguments);
      if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c] === 88 || grid[r][c] === 99) {
            const cell = boardEl.children[r * COLS + c];
            if (cell && !cell.querySelector('.juice-item')) {
              cell.innerHTML = '<div class="juice-item">🍹</div>';
            }
          }
        }
      }
    };
  }

  // গ্লাস লেভেলে (missionType === 'juice') বোর্ডে কোনো গ্লাস না থাকলে ওপরে গ্লাস নামানো
  setInterval(function() {
    if (typeof missionType === 'undefined' || missionType !== 'juice') return;
    if (typeof frostLeft === 'undefined' || frostLeft <= 0) return;
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;

    let glassOnBoard = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] === 88 || grid[r][c] === 99) {
          glassOnBoard++;
          const cell = boardEl.children[r * COLS + c];
          // যদি পুরোনো কোড গ্লাসের উপর ফল বসিয়ে দেয়, তবে ফল সরিয়ে গ্লাস ফিরিয়ে আনা
          if (cell && cell.querySelector('.fruit-img')) {
            cell.innerHTML = '<div class="juice-item">🍹</div>';
          }
        }
      }
    }

    // বোর্ডে কোনো গ্লাস না থাকলে উপরের সারির যেকোনো খেলার ঘরে ১টি গ্লাস বসানো
    if (glassOnBoard === 0 && (typeof busy === 'undefined' || !busy)) {
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < 2; r++) {
          if (grid[r][c] >= 0 && grid[r][c] < activeTypes && !crates[r]?.[c] && !cement[r]?.[c]) {
            grid[r][c] = 88;
            if (typeof drawBoard === 'function') drawBoard();
            return;
          }
        }
      }
    }
  }, 120);
})();
// পাশাপাশি ৩টি একই রঙের ফল মিলে থাকলে স্বয়ংক্রিয়ভাবে ফাটিয়ে দেওয়া (Auto-Cascade Fix)
(function() {
  function hasExistingThreeMatch() {
    if (typeof grid === 'undefined') return false;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = grid[r][c];
        if (v < 0 || v >= activeTypes || crates[r]?.[c] > 0 || cement[r]?.[c] > 0) continue;
        if (c + 2 < COLS && grid[r][c + 1] === v && grid[r][c + 2] === v && !crates[r]?.[c + 1] && !crates[r]?.[c + 2]) return true;
        if (r + 2 < ROWS && grid[r + 1][c] === v && grid[r + 2][c] === v && !crates[r + 1]?.[c] && !crates[r + 2]?.[c]) return true;
      }
    }
    return false;
  }

  setInterval(function() {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (!isGameActive || (typeof busy !== 'undefined' && busy)) return;
    if (typeof frostLeft !== 'undefined' && frostLeft <= 0) return;

    if (hasExistingThreeMatch()) {
      if (typeof resolveMatches === 'function') resolveMatches();
      else if (typeof processMatches === 'function') processMatches();
      else if (typeof handleMatches === 'function') handleMatches();
      else if (typeof checkMatches === 'function') checkMatches();
    }
  }, 350);
})();
// ফলগুলো চোখের পলকে না এসে আসল গেমের মতো ওপর থেকে সুন্দরভাবে নিচে নামার অ্যানিমেশন
(function() {
  let prevGridSnap = [];

  function saveGridSnapshot() {
    if (typeof grid === 'undefined') return;
    prevGridSnap = grid.map(row => [...row]);
  }

  const _origDrawSmoothDrop = typeof drawBoard === 'function' ? drawBoard : null;
  if (_origDrawSmoothDrop) {
    drawBoard = function() {
      const oldSnap = prevGridSnap;
      _origDrawSmoothDrop.apply(this, arguments);

      if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const curVal = grid[r][c];
          const oldVal = oldSnap[r]?.[c];

          // যদি এই ঘরে নতুন কোনো ফল এসে থাকে বা ওপর থেকে নিচে নেমে থাকে
          if (curVal >= 0 && curVal < activeTypes && curVal !== oldVal) {
            const cell = boardEl.children[r * COLS + c];
            const wrap = cell?.querySelector('.fruit-wrap');
            if (wrap) {
              // কতটা ওপর থেকে নামবে (উপরের সারির জন্য বেশি, নিচের জন্য মসৃণ গতি)
              const dropDist = Math.min(180, (r + 1) * 42);
              const dropTime = 260 + (r * 35); // চোখে দেখার মতো আরামদায়ক গতি

              wrap.animate([
                { transform: `translateY(-${dropDist}px) scale(0.92)`, opacity: 0.75 },
                { transform: 'translateY(5px) scale(1.03)', opacity: 1, offset: 0.8 },
                { transform: 'translateY(0px) scale(1)', opacity: 1 }
              ], {
                duration: dropTime,
                easing: 'cubic-bezier(0.25, 0.9, 0.35, 1)',
                fill: 'both'
              });
            }
          }
        }
      }
      saveGridSnapshot();
    };
  }
})();
// ১. বোনাস বুস্টার গায়েব হওয়ার পর বোর্ডে অবশিষ্ট সব ফল সম্পূর্ণ পরিষ্কার করা
// ২. পাশাপাশি ৩টি একই রঙের ফল মিলে থাকলে স্বয়ংক্রিয়ভাবে ফাটিয়ে দেওয়া
(function() {
  // যখন লেভেল জিতে যাবেন (frostLeft <= 0 এবং moves === 0), তখন অবশিষ্ট সব ফল মুছে ফেলা
  setInterval(function() {
    if (typeof frostLeft !== 'undefined' && frostLeft <= 0 && typeof moves !== 'undefined' && moves <= 0) {
      if (typeof grid !== 'undefined' && typeof boardEl !== 'undefined' && boardEl) {
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (grid[r][c] >= 0) {
              grid[r][c] = -1;
            }
            const cell = boardEl.children[r * COLS + c];
            if (cell) {
              cell.querySelectorAll('.fruit-img, .booster-img').forEach(el => el.remove());
            }
          }
        }
      }
    }
  }, 300);

  // পাশাপাশি ৩টি একই ফল মিলে থাকলে স্বয়ংক্রিয়ভাবে ফাটিয়ে কম্বো চালানো
  setInterval(function() {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (!isGameActive || (typeof busy !== 'undefined' && busy)) return;
    if (typeof frostLeft !== 'undefined' && frostLeft <= 0) return;
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;

    let matchedCoords = new Set();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = grid[r][c];
        if (v < 0 || v >= activeTypes || crates[r]?.[c] > 0 || cement[r]?.[c] > 0) continue;

        if (c + 2 < COLS && grid[r][c + 1] === v && grid[r][c + 2] === v && !crates[r]?.[c + 1] && !crates[r]?.[c + 2]) {
          matchedCoords.add(`${r},${c}`);
          matchedCoords.add(`${r},${c + 1}`);
          matchedCoords.add(`${r},${c + 2}`);
        }
        if (r + 2 < ROWS && grid[r + 1][c] === v && grid[r + 2][c] === v && !crates[r + 1]?.[c] && !crates[r + 2]?.[c]) {
          matchedCoords.add(`${r},${c}`);
          matchedCoords.add(`${r + 1},${c}`);
          matchedCoords.add(`${r + 2},${c}`);
        }
      }
    }

    if (matchedCoords.size >= 3) {
      // গেমের নিজস্ব ম্যাচ ফাংশন থাকলে সেটি চালাবে, নাহলে সরাসরি ফাটিয়ে নতুন ফল নামাবে
      const fn = window.resolveMatches || window.processMatches || window.checkMatches || window.handleMatches;
      if (typeof fn === 'function') {
        fn();
      } else {
        if (typeof playSound === 'function') playSound('pop');
        matchedCoords.forEach(key => {
          const [rr, cc] = key.split(',').map(Number);
          grid[rr][cc] = -1;
          if (jelly[rr]?.[cc] > 0) jelly[rr][cc]--;
        });
        if (typeof drawBoard === 'function') drawBoard();
      }
    }
  }, 450);
})();
// ১. গ্লাস নিচে নামলেই সংগ্রহ হওয়া (ডায়মন্ড বা যেকোনো শেপে)
// ২. বুস্টারের ঘূর্ণন ধীরে ও স্পষ্টভাবে দেখানো
(function() {
  let vortexDone = false;

  setInterval(function() {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;

    // গ্লাস লেভেলে (missionType === 'juice') বোর্ডের যেকোনো নিচের প্রান্তে গ্লাস এলেই সংগ্রহ করা
    if (typeof missionType !== 'undefined' && missionType === 'juice' && typeof frostLeft !== 'undefined' && frostLeft > 0) {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c] === 88 || grid[r][c] === 99) {
            const isBottomEdge = (r === ROWS - 1) || (grid[r + 1]?.[c] === -2);
            if (isBottomEdge && (typeof busy === 'undefined' || !busy)) {
              const cell = boardEl.children[r * COLS + c];
              if (cell && typeof window.flyToTarget === 'function') {
                window.flyToTarget(cell, '🍹', '🍹');
              }
              grid[r][c] = -1;
              frostLeft = Math.max(0, frostLeft - 1);
              if (typeof updUI === 'function') updUI();
              if (typeof drawBoard === 'function') drawBoard();
            }
          }
        }
      }
    }

    // লেভেল জেতার পর বুস্টারের ঘূর্ণন ধীরে (1.4 সেকেন্ড) এবং স্পষ্টভাবে চালানো
    const curMoves = typeof moves !== 'undefined' ? moves : 0;
    const curFrost = typeof frostLeft !== 'undefined' ? frostLeft : 1;

    if (curMoves > 0 || curFrost > 0) {
      vortexDone = false;
    } else if (curMoves <= 0 && curFrost <= 0 && !vortexDone) {
      vortexDone = true;
      const bRect = boardEl.getBoundingClientRect();
      const cx = bRect.left + bRect.width / 2;
      const cy = bRect.top + bRect.height / 2;

      const items = boardEl.querySelectorAll('.fruit-img, .booster-img');
      items.forEach((img, idx) => {
        const rect = img.getBoundingClientRect();
        const dx = cx - (rect.left + rect.width / 2);
        const dy = cy - (rect.top + rect.height / 2);

        img.style.zIndex = '9999';
        const anim = img.animate([
          { transform: 'translate(0px, 0px) rotate(0deg) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.4}px, ${dy * 0.4}px) rotate(360deg) scale(0.95)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx * 0.85}px, ${dy * 0.85}px) rotate(720deg) scale(0.65)`, opacity: 0.9, offset: 0.85 },
          { transform: `translate(${dx}px, ${dy}px) rotate(900deg) scale(0.15)`, opacity: 0 }
        ], {
          duration: 1350 + (idx % 6) * 80,
          easing: 'ease-in-out',
          fill: 'forwards'
        });
        anim.onfinish = () => img.remove();
      });
    }
  }, 220);
})();
// একই ঘরে গ্লাস ও ফলের বদলাবদলি (লাফানো) চিরতরে বন্ধ করা
(function() {
  setInterval(function() {
    if (typeof boardEl === 'undefined' || !boardEl) return;

    Array.from(boardEl.children).forEach(cell => {
      // যে ঘরে জুসের গ্লাস (🍹) থাকবে, সেখান থেকে ফলের ছবি সরিয়ে শুধু গ্লাসটি স্থির রাখা
      if (cell.textContent.includes('🍹')) {
        cell.querySelectorAll('.fruit-img, .booster-img').forEach(img => img.remove());
        Array.from(cell.children).forEach(el => {
          if (el.textContent.includes('🍹')) {
            el.style.cssText = 'font-size:36px !important;width:100% !important;height:100% !important;display:flex !important;align-items:center !important;justify-content:center !important;line-height:1 !important;';
          }
        });
      }
    });
  }, 100);
})();

// === গ্লাস লেভেল ফিক্স (লাফালাফি ও কোণার ভুল ঘর বন্ধ) ===
(function() {
  const GLASS_SVG = `
    <div class="juice-item svg-glass-wrap" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:none;transform:none;">
      <svg viewBox="0 0 64 64" width="82%" height="82%" style="filter:drop-shadow(0 3px 4px rgba(0,0,0,0.45));overflow:visible;">
        <path d="M36 18 L46 4 L50 6 L40 20 Z" fill="#ff2a85"/>
        <path d="M16 18 L48 18 L43 56 C42.5 59 40 60 37 60 L27 60 C24 60 21.5 59 21 56 Z" fill="rgba(255,255,255,0.35)" stroke="#ffffff" stroke-width="2.5"/>
        <path d="M18.5 28 L45.5 28 L41.5 54 C41 56.5 39.5 57.5 37 57.5 L27 57.5 C24.5 57.5 23 56.5 22.5 54 Z" fill="#ff9f1c"/>
        <ellipse cx="32" cy="28" rx="13.5" ry="3.5" fill="#ffbf69"/>
        <circle cx="24" cy="18" r="8" fill="#ff9f1c" stroke="#fff" stroke-width="1.5"/>
        <rect x="25" y="33" width="8" height="8" rx="2" fill="rgba(255,255,255,0.65)" transform="rotate(15 29 37)"/>
      </svg>
    </div>
  `;

  const isPlayableCell = (r, c, cell) => {
    if (!cell || grid[r]?.[c] === -2) return false;
    if (cell.classList.contains('void') || cell.classList.contains('hole')) return false;
    if (getComputedStyle(cell).backgroundColor === 'rgba(0, 0, 0, 0)') return false;
    return true;
  };

  // লেভেল শুরুতে শুধু খেলার যোগ্য উপরের ঘরগুলোতে গ্লাস বসানো
  const _origInitGlassClean = typeof initBoardData === 'function' ? initBoardData : null;
  if (_origInitGlassClean) {
    initBoardData = function(lvl) {
      _origInitGlassClean.apply(this, arguments);
      if (missionType === 'juice') {
        setTimeout(() => {
          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              if (grid[r][c] === 88 || grid[r][c] === 99) {
                grid[r][c] = Math.floor(Math.random() * activeTypes);
              }
            }
          }
          let placed = 0;
          [1, 3, 5].forEach(c => {
            const cell = boardEl?.children[c];
            if (isPlayableCell(0, c, cell)) {
              grid[0][c] = 88;
              crates[0][c] = 0; jelly[0][c] = 0; cement[0][c] = 0;
              placed++;
            }
          });
          frostLeft = placed;
          if (typeof drawBoard === 'function') drawBoard();
          if (typeof updUI === 'function') updUI();
        }, 50);
      }
    };
  }

  // গ্লাস স্থির রাখা (যাতে একদমই না লাফায়)
  setInterval(function() {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = boardEl.children[r * COLS + c];
        if (!cell) continue;

        // ফাঁকা বা কাটা কোণার ঘরে ভুল করে গ্লাস চলে গেলে তা সরিয়ে দেওয়া
        if (!isPlayableCell(r, c, cell)) {
          if (grid[r][c] === 88 || grid[r][c] === 99) grid[r][c] = -2;
          if (cell.querySelector('.svg-glass-wrap, .juice-item, .glass-item')) {
            cell.innerHTML = '';
          }
          continue;
        }

        if (grid[r][c] === 88) {
          // যদি ইতিমধ্যেই আমাদের SVG গ্লাস বসানো থাকে, তবে আর স্পর্শ করবে না (লাফানো বন্ধ হবে)
          if (!cell.querySelector('.svg-glass-wrap')) {
            cell.innerHTML = `<div class="cell-inner">${GLASS_SVG}</div>`;
          }
        } else if (cell.querySelector('.svg-glass-wrap')) {
          cell.innerHTML = '<div class="cell-inner"></div>';
          if (typeof drawBoard === 'function') drawBoard();
        }
      }
    }
  }, 80);
})();
