const RAW_FRUITS = [
  'Board fruit 1.PNG',
  'Board fruit 2.PNG',
  'Board fruit 3.PNG',
  'Board fruit 4.PNG'
];

const SVG_FRUITS = RAW_FRUITS.map(src => `<div class="fruit-wrap"><img src="${src}" class="fruit-img"></div>`);

const SP_IMGS = {
  1: 'Chips blast.PNG',
  2: 'Bomb blast.PNG',
  3: 'Super blast.PNG',
  4: 'Roket blast.PNG'
};

const HUES = ['0deg', '215deg', '105deg', '275deg', '28deg'];

function getSpImg(kind, idx) {
  if (kind === 2 || kind === 3) {
    return `<img src="${SP_IMGS[kind]}" class="fruit-img booster-img">`;
  }
  const degs = ['0deg', '32deg', '110deg', '215deg', '275deg'];
  const deg = degs[idx] || '0deg';
  return `<img src="${SP_IMGS[kind]}" class="fruit-img booster-img" style="filter:hue-rotate(${deg}) !important;">`;
}

  function zap(elA, elB) {
  if (!elA || !elB) return;
  const p1 = elA.getBoundingClientRect(), p2 = elB.getBoundingClientRect();
  const ray = document.createElement('div');
  const len = Math.hypot(p2.left - p1.left, p2.top - p1.top);
  const deg = Math.atan2(p2.top - p1.top, p2.left - p1.left) * 180 / Math.PI;
  ray.style.cssText = `position:fixed;left:${p1.left + p1.width/2}px;top:${p1.top + p1.height/2}px;width:${len}px;height:4px;background:#fff;transform-origin:0 50%;transform:rotate(${deg}deg);z-index:999;pointer-events:none;`;
  document.body.appendChild(ray);
  setTimeout(() => ray.remove(), 220);
}  

function old_flyRkt(c1, c2, fr) {
  playSound('rocket');
  return new Promise(ok => {
    if (!c1 || !c2) return ok();
    const a = c1.getBoundingClientRect(), b = c2.getBoundingClientRect();
    const rk = document.createElement('img');
    rk.src = SP_IMGS[4];
    const ang = Math.atan2(b.top - a.top, b.left - a.left) * 180 / Math.PI + 45;
    rk.style.cssText = `position:fixed;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;z-index:999;pointer-events:none;transform:rotate(${ang}deg);transition:transform 0.28s ease-in;`;
    document.body.appendChild(rk);
    requestAnimationFrame(() => {
      rk.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) rotate(${ang}deg) scale(1.15)`;
    });
    setTimeout(() => { rk.remove(); ok(); }, 290);
  });
}
function old_flyToTarget(cell, fIdx, iconStr = '') {
  const targetBox = document.getElementById('target');
  if (!cell || !targetBox) return;
  const s = cell.getBoundingClientRect();
  const d = targetBox.getBoundingClientRect();
  const fly = document.createElement('div');
  fly.style.cssText = `position:fixed;left:${s.left + 4}px;top:${s.top + 4}px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:26px;z-index:9999;pointer-events:none;transition:transform 0.45s cubic-bezier(0.25, 1.4, 0.4, 1), opacity 0.45s;`;
  
  if (iconStr) fly.textContent = iconStr;
  else if (fIdx >= 0 && fIdx < RAW_FRUITS.length) fly.innerHTML = `<img src="${RAW_FRUITS[fIdx]}" style="width:100%;height:100%;object-fit:contain;">`;
  
  document.body.appendChild(fly);
  requestAnimationFrame(() => {
    fly.style.transform = `translate(${d.left - s.left}px, ${d.top - s.top}px) scale(0.55)`;
    fly.style.opacity = '0.3';
  });
  setTimeout(() => {
    fly.remove();
    const box = targetBox.parentElement || targetBox;
    box.style.transform = 'scale(1.1)';
    setTimeout(() => { box.style.transform = 'scale(1)'; }, 120);
  }, 450);
}
 
const MAX_LEVELS = 2000;
let crates = Array.from({ length: 8 }, () => Array(8).fill(0));
let missionType = 'jelly'; // 'jelly', 'fruit', 'box', 'juice'
let targetFruitId = 0;

function setupLevelMission(lvl) {
  crates = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  const modes = ['jelly', 'fruit', 'box', 'juice'];
  missionType = lvl === 1 ? 'jelly' : modes[(lvl - 1) % modes.length];
  targetFruitId = lvl % activeTypes;

  // ১. আলাদা আকৃতির বোর্ড (Diamond, Cross, Donut, Small)
  const shapeIdx = lvl % 5;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (shapeIdx === 1 && (Math.abs(r - 3.5) + Math.abs(c - 3.5) > 4.5)) grid[r][c] = -2;
      else if (shapeIdx === 2 && ((r < 2 || r > 5) && (c < 2 || c > 5))) grid[r][c] = -2;
      else if (shapeIdx === 3 && (r >= 3 && r <= 4 && c >= 3 && c <= 4)) grid[r][c] = -2;
      else if (shapeIdx === 4 && (r === 0 || r === 7 || c === 0 || c === 7)) grid[r][c] = -2;
    }
  }
}
function populateMissionItems(lvl) {
  setupLevelMission(lvl);
  let count = 0;

  if (missionType === 'jelly') {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (grid[r][c] >= 0 && (r + c + lvl) % 3 === 0) { jelly[r][c] = 1; count++; }
    }
    totalFrost = frostLeft = Math.max(4, count);
  } else if (missionType === 'box') {
    for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < COLS - 1; c++) {
      if (grid[r][c] >= 0 && (r * c + lvl) % 3 === 0) {
        crates[r][c] = (lvl > 5 && (r + c) % 2 === 0) ? 2 : 1;
        count += crates[r][c];
      }
    }
    totalFrost = frostLeft = Math.max(4, count);
  } else if (missionType === 'fruit') {
    totalFrost = frostLeft = 18 + (lvl % 8) * 3;
  } else if (missionType === 'juice') {
    const glasses = lvl > 10 ? 3 : 2;
    for (let i = 0; i < glasses; i++) {
      const col = (i * 2 + 1) % COLS;
      if (grid[0][col] !== -2) { grid[0][col] = 88; count++; }
    }
    totalFrost = frostLeft = Math.max(1, count);
  }
  updateTargetIconUI();
}

function updateTargetIconUI() {
  const tBox = document.getElementById('target');
  if (!tBox || !tBox.parentElement) return;
  let iconEl = document.getElementById('mission-icon-badge');
  if (!iconEl) {
    iconEl = document.createElement('span');
    iconEl.id = 'mission-icon-badge';
    iconEl.style.cssText = 'display:inline-flex;align-items:center;margin-right:5px;font-size:18px;';
    tBox.parentElement.insertBefore(iconEl, tBox);
  }
  if (missionType === 'fruit') iconEl.innerHTML = `<img src="${RAW_FRUITS[targetFruitId]}" style="width:22px;height:22px;object-fit:contain;">`;
  else if (missionType === 'box') iconEl.innerHTML = '📦';
  else if (missionType === 'juice') iconEl.innerHTML = '🍹';
  else iconEl.innerHTML = '❄️';
}

 let unlockedLvl = parseInt(localStorage.getItem('fruit_lvl') || '1');
let selLvl = unlockedLvl, gold = 0, score = 0, activeTypes = 4, grid = [], jelly = [], specials = [], moves = 28, frostLeft = 10, totalFrost = 10, sel = null, busy = false, sx = 0, sy = 0, tCell = null;
const ROWS = 8, COLS = 8, boardEl = document.getElementById('board');
const FRUIT_COLORS = ['#ffd100', '#ff0a54', '#70e000', '#ff7b00', '#3a86ff'];
let aCtx = null, gTimer = null, step = 0;
const getAc = () => (aCtx = aCtx || new (window.AudioContext || window.webkitAudioContext)(), aCtx.state === 'suspended' && aCtx.resume(), aCtx);
function tone(f1, f2, d, tp = 'sine', v = 0.35, dl = 0) {
  if (!document.getElementById('snd-toggle')?.checked) return;
  try {
    const c = getAc(), t = c.currentTime + dl, o = c.createOscillator(), g = c.createGain();
    o.type = tp; o.frequency.setValueAtTime(f1, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.01, t); g.gain.linearRampToValueAtTime(v, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
}
const SFX = {
  bg: new Audio('Background .mp3'),
  bomb: new Audio('Bomb blast.mp3'),
  line: new Audio('Clear line.mp3'),
  click: new Audio('Click button .mp3'),
  fruitBlast: new Audio('Fruit blast.mp3'),
  drop: new Audio('Fruit going down.mp3'),
  rocket: new Audio('Roket blast.wav'),
  star: new Audio('Star receiver .mp3'),
  superBlast: new Audio('Super blast retro (mp3cut.net).wav'),
  collectTop: new Audio('Upore fruit:tiles collect.mp3'),
  coin: new Audio('coin-recieved-230517.mp3')
};

SFX.bg.loop = true;
// সব সাউন্ড আগে থেকেই মেমোরিতে লোড করে রাখা (যাতে একদম দেরি না হয়)
Object.values(SFX).forEach(a => { a.preload = 'auto'; a.load(); });
 SFX.bg.volume = 0.32;

const lastSfxTime = {};

function playSound(k) {
    const a = SFX[k];
    if (!a || (typeof muted !== 'undefined' && muted) || window.sfxMuted) return;
    if (k === 'bg') {
        if (!document.hidden && a.paused) a.play().catch(() => {});
        return;
    }

    // স্প্যাম প্রোটেকশন: একই সাউন্ড ৭৫ মিলিসেকেন্ডের মধ্যে বারবার বেজে বিকট শব্দ করবে না
    const now = performance.now();
    if (lastSfxTime[k] && now - lastSfxTime[k] < 75) return;
    lastSfxTime[k] = now;

    a.pause();
    a.currentTime = 0;

    // রকেট ও লাইন ক্লিয়ারের পিচ সামান্য ভিন্ন হবে যাতে একঘেয়ে না শোনায়
    if (k === 'rocket' || k === 'line' || k === 'superBlast') {
        a.playbackRate = 1.25 + (Math.random() * 0.15);
        a.volume = 0.72;
    } else if (k === 'bomb') {
        a.playbackRate = 1.0;
        a.volume = 0.85;
    } else if (k === 'collectTop' || k === 'coin' || k === 'fruitBlast') {
        a.playbackRate = 1.05 + (Math.random() * 0.1);
        a.volume = 0.45; // পয়েন্ট ও ফল ফাটার শব্দ ব্যাকগ্রাউন্ডে মিষ্টি ও হালকা থাকবে
    } else {
        a.playbackRate = 1.0;
        a.volume = 0.80;
    }

    a.play().catch(() => {});
}

const playSwipe = () => playSound('drop');
function playBlast(cb = 1, sp = false) {
  playSound(sp ? 'bomb' : 'fruitBlast');
}
const playWin = () => playSound('star');
function runGameBgm() { playSound('bg'); }

document.addEventListener('pointerdown', (e) => {
  runGameBgm();
  if (e.target.closest('button, .btn, .level-node, .b-item')) playSound('click');
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) SFX.bg.pause();
  else playSound('bg');
});
window.addEventListener('pagehide', () => SFX.bg.pause());

function spawnFloatScore(cell, pts) {
  const rect = cell.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-score';
  el.innerText = pts;
  el.style.left = (rect.left + rect.width / 2 - 15) + 'px';
  el.style.top = (rect.top + rect.height / 2 - 15) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 850);
}

function triggerLaserBeam(cell, isHorizontal) {
  if (!cell) return;
  const rect = cell.getBoundingClientRect();
  const beam = document.createElement('div');
  beam.className = isHorizontal ? 'flash-streak-h' : 'flash-streak-v';
  if (isHorizontal) beam.style.top = (rect.top + rect.height / 2 - 17) + 'px';
  else beam.style.left = (rect.left + rect.width / 2 - 17) + 'px';
  document.body.appendChild(beam);
  setTimeout(() => beam.remove(), 440);
}
let activeBits = 0;
function blastFX(cell, fruitIdx, pts = 10) {
  if (!cell) return;
  if (typeof spawnFloatScore === 'function') spawnFloatScore(cell, pts);
  if (cell.firstElementChild) cell.firstElementChild.classList.add('instant-pop');
}

 async function old_superLightningBlast(srcCell, targetCells) {
  if (!srcCell || !targetCells.length) return;
  targetCells.forEach((cell, i) => {
    setTimeout(() => {
      zap(srcCell, cell);
      if (cell.firstElementChild) cell.firstElementChild.classList.add('target-shock');
    }, i * 25);
  });
  await wait(Math.min(450, targetCells.length * 25 + 150));
}

function goScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
function openPop(id) { document.getElementById(id).style.display = 'flex'; }
function closePop(id) { document.getElementById(id).style.display = 'none'; }

function askLevel(l) {
  selLvl = l;
  const isHard = (l % 10 === 0);
  document.getElementById('pop-lvl').innerHTML = isHard ? 'Level ' + l + ' <span style="display:block;font-size:14px;color:#ff0a54;margin-top:4px;">🔥 HARD LEVEL</span>' : 'Level ' + l;
  openPop('level-pop');
}

function startLevel() {
  playBlast(2);
  closePop('level-pop');
  const tipEl = document.getElementById('level-tip-screen');
  const visEl = document.getElementById('tip-visual');
  if (visEl) {
    visEl.innerHTML = '<div style="width:44px;height:44px;">' + SVG_FRUITS[0] + '</div><div style="width:44px;height:44px;">' + SVG_FRUITS[0] + '</div><div style="width:44px;height:44px;">' + SVG_FRUITS[0] + '</div><div style="width:44px;height:44px;">' + SVG_FRUITS[0] + '</div><span style="font-weight:900;">=</span><div style="width:48px;height:48px;">' + getSpImg(1, 0) + '</div>';
  }
  if (tipEl) tipEl.style.display = 'flex';

  setTimeout(() => {
    if (tipEl) tipEl.style.display = 'none';
    const isHard = (selLvl % 10 === 0);
    moves = isHard ? 18 : (selLvl <= 10 ? 28 : 24);
    activeTypes = selLvl <= 15 ? 4 : 5;
    score = 0;
    document.getElementById('lvl-badge').innerText = 'LEVEL ' + selLvl;
    goScreen('game-screen');
    initGame();
  }, 1400);
}

function initGame() {
  boardEl.innerHTML = ''; grid = []; jelly = []; specials = []; frostLeft = 0;
  const isHard = (selLvl % 10 === 0);
  const pat = selLvl % 4;
  for (let r = 0; r < ROWS; r++) {
    grid[r] = []; jelly[r] = []; specials[r] = [];
    for (let c = 0; c < COLS; c++) {
      specials[r][c] = 0; jelly[r][c] = 0;
      let isVoid = false;
      if ((r === 0 || r === 7) && (c === 0 || c === 7)) isVoid = true;
      else if (pat === 1 && (r === 0 || r === 7) && (c === 1 || c === 6)) isVoid = true;

      if (isVoid) {
        grid[r][c] = -2;
      } else {
        let t;
        do { t = Math.floor(Math.random() * activeTypes); }
        while ((c >= 2 && grid[r][c-1] === t && grid[r][c-2] === t) || (r >= 2 && grid[r-1][c] === t && grid[r-2][c] === t));
        grid[r][c] = t;

        if (!isHard && selLvl <= 5) {
          if (r >= 3 && r <= 4 && c >= 3 && c <= 4) { jelly[r][c] = 1; frostLeft++; }
        } else if (isHard) {
          if (r >= 2 && r <= 5 && c >= 2 && c <= 5 && (r + c) % 2 === 0) { jelly[r][c] = 1; frostLeft++; }
        } else {
          if ((r === 2 || r === 5) && c >= 2 && c <= 5) { jelly[r][c] = 1; frostLeft++; }
        }
      }

      const cell = document.createElement('div');
      cell.className = grid[r][c] === -2 ? 'cell void' : 'cell';
      cell.dataset.r = r; cell.dataset.c = c;
      cell.appendChild(document.createElement('div'));
      cell.addEventListener('touchstart', tStart, {passive: false});
      cell.addEventListener('touchend', tEnd, {passive: false});
      cell.addEventListener('mousedown', () => tapCell(r, c));
      boardEl.appendChild(cell);
    }
  }
    populateMissionItems(selLvl);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (grid[r][c] === -2 && boardEl.children[r * COLS + c]) {
      boardEl.children[r * COLS + c].className = 'cell void';
    }
  }
  drawBoard(); updUI();
}
 function showTutorialHint() {
  const hand = document.getElementById('guide-hand');
  if (!hand || selLvl > 2) { if (hand) hand.style.display = 'none'; return; }
  const cells = boardEl.children;
  if (cells && cells[27]) {
    const rect = cells[27].getBoundingClientRect();
    hand.style.left = (rect.left + 10) + 'px';
    hand.style.top = (rect.top + 15) + 'px';
    hand.style.display = 'block';
  }
}

function shuffleBoard() {
  if (busy) return; playBlast(3);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] >= 0 && grid[r][c] < activeTypes) grid[r][c] = Math.floor(Math.random() * activeTypes);
  drawBoard();
}

function drawBoard() {
  const cells = boardEl.children;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = cells[r * COLS + c], v = grid[r][c], sp = specials[r][c], hasJelly = jelly[r][c] === 1;
      cell.classList.toggle('selected', sel && sel.r === r && sel.c === c);
      cell.classList.toggle('bomb', sp === 2 || sp === 4);
      cell.classList.toggle('rainbow', sp === 3);
      if (v === -2) continue;

      const wrap = cell.firstChild;
      wrap.className = 'fruit-wrap';
      wrap.style.opacity = '1';
      wrap.style.transform = 'scale(1)';

             const crateVal = (crates[r] && crates[r][c]) ? crates[r][c] : 0;
      const curKey = v + '_' + sp + '_' + (hasJelly ? 1 : 0) + '_' + crateVal;
      if (wrap.dataset.k !== curKey) {
        wrap.dataset.k = curKey;
        let inner = v === 88 ? '<div class="juice-item">🍹</div>' : (sp > 0 ? getSpImg(sp, v) : (SVG_FRUITS[v] || ''));
        if (hasJelly) inner += '<div class="jelly-bag"></div>';
        if (crateVal === 1) inner += '<div class="wood-box"></div>';
        else if (crateVal === 2) inner += '<div class="wood-box wood-double"></div>';
        wrap.innerHTML = inner;
      }
    }
   }
        for (let c = 0; c < COLS; c++) {
    let lastValid = null;
    for (let r = 0; r < ROWS; r++) {
      const cell = boardEl.children[r * COLS + c];
      if (cell) {
        cell.classList.remove('exit-bottom');
        if (!cell.classList.contains('void')) lastValid = cell;
      }
    }
    if (missionType === 'juice' && lastValid) {
      lastValid.classList.add('exit-bottom');
    }
  }
  showTutorialHint();
    for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = boardEl.children[r * COLS + c];
      if (!cell || cell.classList.contains('void')) continue;
      const isVoid = (rr, cc) => rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || boardEl.children[rr * COLS + cc].classList.contains('void');
      const t = isVoid(r - 1, c);
      const b = isVoid(r + 1, c);
      const l = isVoid(r, c - 1);
      const rt = isVoid(r, c + 1);
      cell.style.setProperty('border-radius', (t && l ? '14px ' : '0px ') + (t && rt ? '14px ' : '0px ') + (b && rt ? '14px ' : '0px ') + (b && l ? '14px' : '0px'), 'important');
    }
  }
}

function tStart(e) {
  e.preventDefault();
  const hand = document.getElementById('guide-hand');
  if (hand) hand.style.display = 'none';
  if (busy) return;
  sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  tCell = {r: +this.dataset.r, c: +this.dataset.c};
}
function tEnd(e) {
  e.preventDefault(); if (busy || !tCell) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  if (Math.abs(dx) < 15 && Math.abs(dy) < 15) { tapCell(tCell.r, tCell.c); return; }
  let nr = tCell.r, nc = tCell.c;
  if (Math.abs(dx) > Math.abs(dy)) nc += dx > 0 ? 1 : -1; else nr += dy > 0 ? 1 : -1;
  if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) { sel = null; swapTry(tCell.r, tCell.c, nr, nc); }
  tCell = null;
}
function tapCell(r, c) {
  const hand = document.getElementById('guide-hand');
  if (hand) hand.style.display = 'none';
  if (busy || grid[r][c] < 0) return;
  if (!sel) { sel = {r, c}; drawBoard(); return; }
  if (Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) { const r1 = sel.r, c1 = sel.c; sel = null; swapTry(r1, c1, r, c); }
  else { sel = {r, c}; drawBoard(); }
}

async function swapTry(r1, c1, r2, c2) {
  if (grid[r1][c1] === -2 || grid[r2][c2] === -2) return;
  busy = true;
  playSwipe();
  const f1 = grid[r1][c1], f2 = grid[r2][c2], s1 = specials[r1][c1], s2 = specials[r2][c2];
  grid[r1][c1] = f2; grid[r2][c2] = f1;
  specials[r1][c1] = s2; specials[r2][c2] = s1;
  drawBoard(); await wait(180);

    let rbPos = null, targetFruit = -1;
  if (specials[r1][c1] === 3 && grid[r2][c2] >= 0) { rbPos = {r: r1, c: c1}; targetFruit = grid[r2][c2]; }
  else if (specials[r2][c2] === 3 && grid[r1][c1] >= 0) { rbPos = {r: r2, c: c2}; targetFruit = grid[r1][c1]; }

    if (rbPos) {
    try {
      moves--; updUI();
      const cells = boardEl.children, srcCell = cells[rbPos.r * COLS + rbPos.c];
      const pick = (targetFruit >= 0 && targetFruit < 5) ? targetFruit : Math.floor(Math.random() * 5);
      let zapMatches = [{r: rbPos.r, c: rbPos.c}];
      let targetCells = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c] === pick && !(r === rbPos.r && c === rbPos.c)) {
            zapMatches.push({r, c});
            if (cells[r * COLS + c]) targetCells.push(cells[r * COLS + c]);
          }
        }
      }
      specials[rbPos.r][rbPos.c] = 0;
       playSound('superBlast');
      await superLightningBlast(srcCell, targetCells);
      await runM({ matches: zapMatches, newSpecials: [] });
      checkEnd();
    } finally {
      busy = false;
    }
    return;
  }

  if (s1 > 0 && s2 > 0) {
    try {
      moves--; updUI();
      await runM({ matches: [{r: r1, c: c1}, {r: r2, c: c2}], newSpecials: [] }, 2);
      checkEnd();
    } finally {
      busy = false;
    }
    return;
  }

    let res = findM();

  // যদি সাধারণ ৩টি না মিলে, তবে চেক করবে সোয়াপ করা ঘরের কোনোটিতে বুস্টার (sp: 1, 2, 4) আছে কি না
  if (!res.matches.length) {
    const checkCells = [{ r: r1, c: c1 }, { r: r2, c: c2 }];
    for (let i = 0; i < checkCells.length; i++) {
      const p = checkCells[i];
      const sp = specials[p.r][p.c];
      const col = grid[p.r][p.c];
      if (sp > 0 && sp !== 3 && col >= 0) {
        const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        const found = [p];
        for (let d = 0; d < dirs.length; d++) {
          const nr = p.r + dirs[d][0];
          const nc = p.c + dirs[d][1];
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc] === col) {
            found.push({ r: nr, c: nc });
          }
        }
        // বুস্টারের সাথে ওই কালারের অন্তত ১টি ফল পাশাপাশি থাকলেই ফাটবে!
        if (found.length >= 2) {
          res = { matches: found, newSpecials: [] };
          break;
        }
      }
    }
  }

  // যদি এরপরও ম্যাচ না হয়, তবে আগের জায়গায় ফিরে যাবে
  if (!res.matches.length) {
    grid[r1][c1] = f1; grid[r2][c2] = f2;
    specials[r1][c1] = s1; specials[r2][c2] = s2;
    drawBoard(); await wait(100); busy = false; return;
  }

  moves--; updUI(); await runM(res, 1); checkEnd(); busy = false;
}
      

function findM() {
  let hSet = new Set(), vSet = new Set(), sqSet = new Set();
  let newSpecials = [];

  // ১. ২x২ বর্গাকারে ৪টি একই ফল মিললে -> বোম্ব (type: 2)
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      let t = grid[r][c];
      if (t >= 0 && t < activeTypes && grid[r][c+1] === t && grid[r+1][c] === t && grid[r+1][c+1] === t) {
        const keys = [r+','+c, r+','+(c+1), (r+1)+','+c, (r+1)+','+(c+1)];
        if (!keys.some(k => sqSet.has(k))) {
          keys.forEach(k => sqSet.add(k));
          newSpecials.push({ r: r, c: c, type: 2, fruit: t });
        }
      }
    }
  }

  // ২. পাশাপাশি (Horizontal) ৩, ৪ বা ৫টি একই ফল মিললে
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      let t = grid[r][c];
      if (t >= 0 && t < activeTypes) {
        let len = 1;
        while (c + len < COLS && grid[r][c + len] === t) len++;
        if (len >= 3) {
          for (let i = 0; i < len; i++) hSet.add(r + ',' + (c + i));
          if (len === 4) newSpecials.push({ r: r, c: c + 1, type: 4, fruit: t });
          else if (len >= 5) newSpecials.push({ r: r, c: c + 2, type: 3, fruit: t });
        }
        c += len;
      } else c++;
    }
  }

  // ৩. উপর-নিচ (Vertical) এবং L বা T শেপে মিললে -> চিপসের প্যাকেট (type: 1)
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      let t = grid[r][c];
      if (t >= 0 && t < activeTypes) {
        let len = 1;
        while (r + len < ROWS && grid[r + len][c] === t) len++;
        if (len >= 3) {
          let isLT = false;
          for (let i = 0; i < len; i++) {
            const key = (r + i) + ',' + c;
            if (hSet.has(key) && !isLT) {
              isLT = true;
              newSpecials = newSpecials.filter(sp => !(sp.r === r + i && sp.c === c));
              newSpecials.push({ r: r + i, c: c, type: 1, fruit: t });
            }
            vSet.add(key);
          }
          if (!isLT) {
            if (len === 4) newSpecials.push({ r: r + 1, c: c, type: 4, fruit: t });
            else if (len >= 5) newSpecials.push({ r: r + 2, c: c, type: 3, fruit: t });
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
// --- নতুন সুপার-ফাস্ট প্রফেশনাল ব্লাস্ট ও গ্র্যাভিটি ইঞ্জিন ---
function proBlastLight(cell, isCross = false) {
  if (!cell) return;
  const r = cell.getBoundingClientRect();
  if (!r.width) return;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;

  const glow = document.createElement('div');
  glow.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#ffffff 0%,rgba(255,180,240,0.95) 35%,rgba(74,222,128,0.5) 65%,transparent 80%);mix-blend-mode:screen;transform:translate(-50%,-50%) scale(0.3);pointer-events:none;z-index:99999;transition:transform 0.34s ease-out,opacity 0.34s ease-out;`;
  document.body.appendChild(glow);

  const lh = document.createElement('div');
  lh.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:100vw;height:16px;background:linear-gradient(90deg,transparent,#4ade80,#ffffff,#4ade80,transparent);box-shadow:0 0 18px #ffffff,0 0 28px #4ade80;mix-blend-mode:screen;transform:translate(-50%,-50%) scaleX(0.2);pointer-events:none;z-index:99999;transition:transform 0.28s ease-out,opacity 0.28s ease-out;`;
  document.body.appendChild(lh);

  let lv = null;
  if (isCross) {
    lv = document.createElement('div');
    lv.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:16px;height:100vh;background:linear-gradient(180deg,transparent,#4ade80,#ffffff,#4ade80,transparent);box-shadow:0 0 18px #ffffff,0 0 28px #4ade80;mix-blend-mode:screen;transform:translate(-50%,-50%) scaleY(0.2);pointer-events:none;z-index:99999;transition:transform 0.28s ease-out,opacity 0.28s ease-out;`;
    document.body.appendChild(lv);
  }

  requestAnimationFrame(() => {
    glow.style.transform = 'translate(-50%,-50%) scale(2.2)';
    glow.style.opacity = '0';
    lh.style.transform = 'translate(-50%,-50%) scaleX(1)';
    lh.style.opacity = '0';
    if (lv) {
      lv.style.transform = 'translate(-50%,-50%) scaleY(1)';
      lv.style.opacity = '0';
    }
  });

  setTimeout(() => {
    glow.remove();
    lh.remove();
    if (lv) lv.remove();
  }, 350);
}

async function runM(res, combo = 1) {
  const cells = boardEl.children;
  let toClear = new Set(res.matches.map(m => `${m.r},${m.c}`));
  let hasSpecialBlast = false;
  let rkts = [];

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
        // চিপসের প্যাকেট: প্লাস (+) ক্রস লেজার ও সারি-কলাম ব্লাস্ট
        proBlastLight(srcCell, true);
        for (let i = 0; i < COLS; i++) if (grid[r][i] !== -2) toClear.add(`${r},${i}`);
        for (let i = 0; i < ROWS; i++) if (grid[i][c] !== -2) toClear.add(`${i},${c}`);
      } else if (sp === 2) {
        // বম্ব: ৩x৩ এরিয়া ব্লাস্ট ও উজ্জ্বল আলো
        proBlastLight(srcCell, true);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc] !== -2) {
              toClear.add(`${nr},${nc}`);
            }
          }
        }
      } else if (sp === 3) {
        // ৫-কালার সুপার বম্ব: একই রঙের সব ফল ফাটবে
        proBlastLight(srcCell, true);
        const tf = (grid[r][c] >= 0 && grid[r][c] < activeTypes) ? grid[r][c] : Math.floor(Math.random() * activeTypes);
        for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            if (grid[rr][cc] === tf) {
              toClear.add(`${rr},${cc}`);
              if (typeof zap === 'function') zap(srcCell, cells[rr * COLS + cc]);
            }
          }
        }
      } else if (sp === 4) {
        // রকেট: আলোর ঝলকানি সহ টার্গেটে উড়ে গিয়ে আঘাত করবে
        proBlastLight(srcCell, false);
        let tg = [];
        for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            if (jelly[rr][cc] === 1 && !toClear.has(`${rr},${cc}`)) tg.push({ r: rr, c: cc });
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
          rkts.push({ from: srcCell, to: cells[p.r * COLS + p.c], fruit: grid[r][c] });
        }
      }
    });
  }

  if (hasSpecialBlast) playSound('bomb');
  else playSound('pop', combo);

  // রকেটগুলো বাঁকা হয়ে উড়ে টার্গেটে আঘাত করবে
  if (rkts.length && typeof flyRkt === 'function') {
    await Promise.all(rkts.map(x => flyRkt(x.from, x.to, x.fruit)));
  }

  // সব ফাটা ফলের ওপর ব্লাস্ট ইফেক্ট, স্কোর ও ঘর ফাঁকা করা
  toClear.forEach(key => {
    const [r, c] = key.split(',').map(Number);
    const cell = cells[r * COLS + c];
    const fVal = grid[r][c];
    const pts = (specials[r][c] > 0 ? 150 : 50) * combo;
    score += pts;

    if (typeof blastFX === 'function') blastFX(cell, fVal, pts);

    if (missionType === 'fruit' && fVal === targetFruitId) {
      frostLeft--;
      if (typeof flyToTarget === 'function') flyToTarget(cell, fVal);
    }
    if (jelly[r][c] === 1) {
      jelly[r][c] = 0;
      if (missionType === 'ice') {
        frostLeft--;
        if (typeof flyToTarget === 'function') flyToTarget(cell, 'ice');
      }
    }
    if (crates[r] && crates[r][c] > 0) {
      crates[r][c]--;
      if (crates[r][c] === 0 && missionType === 'box') {
        frostLeft--;
        if (typeof flyToTarget === 'function') flyToTarget(cell, 'box');
      }
    }

    grid[r][c] = -1;
    specials[r][c] = 0;
    if (cell && cell.firstChild) {
      cell.firstChild.innerHTML = '';
      cell.firstChild.dataset.k = '';
    }
  });

  // নতুন স্পেশাল বুস্টার তৈরি হলে বসানো
  res.newSpecials.forEach(ns => {
    const spType = ns.type || ns.sp;
    const fId = (typeof ns.fruit === 'number') ? ns.fruit : Math.floor(Math.random() * activeTypes);
    grid[ns.r][ns.c] = (spType === 3) ? 99 : fId;
    specials[ns.r][ns.c] = spType;
  });

  updUI();
  // ফল ফাটার পর বোর্ডে ফাঁকা জায়গা স্পষ্ট দেখার জন্য সংক্ষিপ্ত বিরতি
  await wait(115);

  // মসৃণ স্লাইড গ্র্যাভিটি: উপর থেকে একটার পর একটা ফল নিচে নামবে
  for (let c = 0; c < COLS; c++) {
    let colItems = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][c] !== -2 && grid[r][c] !== -1) {
        colItems.push({ f: grid[r][c], sp: specials[r][c], oldR: r });
      }
    }
    let idx = 0;
    let newSpawnCount = 0;
    let glassOnBoard = 0;
    for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) if (grid[rr][cc] === 88) glassOnBoard++;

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
          if (missionType === 'juice' && glassOnBoard < 2 && Math.random() < 0.08) {
            grid[r][c] = 88;
            glassOnBoard++;
          } else {
            grid[r][c] = Math.floor(Math.random() * activeTypes);
          }
          specials[r][c] = 0;
        }

        if (dropDistance > 0) {
          const targetCell = boardEl.children[r * COLS + c];
          if (targetCell && targetCell.firstChild) {
            const hasJelly = jelly[r][c] === 1;
            const crateVal = (crates[r] && crates[r][c]) ? crates[r][c] : 0;
            const v = grid[r][c];
            const sp = specials[r][c];

            let inner = v === 88 ? '<div class="juice-item">🍹</div>' : (sp > 0 ? getSpImg(sp, v) : (SVG_FRUITS[v] || ''));
            if (hasJelly) inner += '<div class="jelly-bag"></div>';
            if (crateVal === 1) inner += '<div class="wood-box"></div>';
            else if (crateVal === 2) inner += '<div class="wood-box wood-double"></div>';

            const delayMs = ((ROWS - 1 - r) * 24) + ((c % 3) * 14);
            targetCell.firstChild.innerHTML = inner;
            targetCell.firstChild.dataset.k = v + '_' + sp + '_' + (hasJelly ? 1 : 0) + '_' + crateVal;

            const animEl = targetCell.firstChild.firstElementChild;
            if (animEl) {
              animEl.style.setProperty('--drop-y', `-${dropDistance * 100}%`);
              animEl.style.animationDelay = delayMs + 'ms';
              animEl.classList.add('gravity-slide');
            }
          }
        }
      }
    }
  }

  playSound('drop');
  drawBoard();
  await wait(140);

  // জুস গ্লাস একদম নিচে নামলে সংগ্রহ হবে
  if (missionType === 'juice') {
    let collected = false;
    for (let c = 0; c < COLS; c++) {
      for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r][c] === -2) continue;
        if (grid[r][c] === 88) {
          const cell = boardEl.children[r * COLS + c];
          if (typeof flyToTarget === 'function') flyToTarget(cell, 88);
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
  if (nxt.matches.length) await runM(nxt, combo + 1);
}

function updUI() {
  document.getElementById('moves').innerText = moves;
  document.getElementById('target').innerText = Math.max(0, frostLeft);
  document.getElementById('score-val').innerText = score.toLocaleString();
  document.getElementById('progress').style.width = Math.min(100, ((totalFrost - frostLeft) / totalFrost) * 100) + '%';
  playSound('collectTop');
}

let isBonusRunning = false;

async function checkEnd() {
  const hand = document.getElementById('guide-hand');
  if (hand) hand.style.display = 'none';

  if (frostLeft <= 0) {
    if (isBonusRunning) return;
    isBonusRunning = true; busy = true;
     document.body.classList.add('hide-guide');
    let skip = false, skipUi = null;

    try {
      // ১. Level Complete ব্যানার
      const ban = document.createElement('div');
      ban.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:10020;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;';
      ban.innerHTML = '<div style="font-size:64px;">⭐</div><div style="font-size:38px;font-weight:900;color:#fde047;text-align:center;text-shadow:0 4px 0 #92400e;">Level<br>Complete!</div>';
      document.body.appendChild(ban);
      playSound('star');
      await wait(1500);
      ban.remove();

      // ২. অবশিষ্ট Moves থাকলে বুস্টার বোর্ডে বসা
      if (moves > 0) {
        skipUi = document.createElement('div');
        skipUi.style.cssText = 'position:fixed;inset:0;z-index:10025;display:flex;align-items:flex-end;justify-content:center;padding-bottom:105px;cursor:pointer;color:#fff;font-size:22px;font-weight:900;text-shadow:0 3px 6px #000;';
        skipUi.innerText = 'Tap To Skip';
        skipUi.onclick = () => skip = true;
        document.body.appendChild(skipUi);

        const sRect = document.querySelector('#game-screen .moves-badge').getBoundingClientRect();
        const sx = sRect.left + 28, sy = sRect.top + 28;
        const cells = Array.from(document.querySelectorAll('#board .cell:not(.void)'));
        const landed = [];
                for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            if (specials[rr] && specials[rr][cc] > 0) {
              const existingCell = boardEl.children[rr * COLS + cc];
              if (existingCell) {
                landed.push({
                  r: rr,
                  c: cc,
                  cell: existingCell,
                  isRkt: specials[rr][cc] === 4
                });
                specials[rr][cc] = 0;
              }
            }
          }
        }
        const used = new Set();

        while (moves > 0 && cells.length) {
          moves--; document.getElementById('moves').innerText = moves;
          if (skip) { score += 250; continue; }

          let pool = cells.filter(c => !used.has(c));
          if (!pool.length) { used.clear(); pool = cells; }
          const cell = pool[Math.floor(Math.random() * pool.length)];
          used.add(cell);

          const isRkt = Math.random() > 0.5;
          const src = isRkt ? SP_IMGS[4] : SP_IMGS[2];
          const eRect = cell.getBoundingClientRect();

          const fly = document.createElement('img');
          fly.src = src;
          fly.style.cssText = `position:fixed;left:${sx}px;top:${sy}px;width:38px;height:38px;z-index:10015;pointer-events:none;transition:all 0.11s ease-out;`;
          document.body.appendChild(fly);
          requestAnimationFrame(() => { fly.style.left = (eRect.left + 5) + 'px'; fly.style.top = (eRect.top + 5) + 'px'; });
          setTimeout(() => fly.remove(), 120);

          if (cell.firstChild) {
            cell.firstChild.dataset.k = ''; // ক্যাশ রিসেট যাতে পরে ছবি আটকে না থাকে
            cell.firstChild.innerHTML = `<img src="${src}" class="fruit-img booster-img">`;
          }
          landed.push({ r: +cell.dataset.r, c: +cell.dataset.c, cell, isRkt });
          playSound('click');
          await wait(500);
        }

                // ৩. স্পষ্টভাবে ফল ফাটা, রঙিন আলো ও ফাঁকা বোর্ড দেখানোর ১০০% কার্যকরী কোড
        if (!skip && landed.length) {
          const gHand = document.getElementById('guide-hand');
          if (gHand) gHand.remove();
          await wait(700);

          for (const b of landed) {
            if (skip) { score += 250; continue; }
            score += 250;

            const bRect = b.cell.getBoundingClientRect();
            const cx = bRect.left + bRect.width / 2;
            const cy = bRect.top + bRect.height / 2;

            // ক) সরাসরি উজ্জ্বল সাদা-গোলাপি আলো ও সবুজ ক্রস লেজার জ্বালানো (CSS ছাড়াই কাজ করবে)
            const glow = document.createElement('div');
            glow.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:160px;height:160px;border-radius:50%;background:radial-gradient(circle,#ffffff 0%,rgba(255,180,240,0.95) 35%,rgba(74,222,128,0.5) 65%,transparent 80%);transform:translate(-50%,-50%) scale(0.3);pointer-events:none;z-index:99999;transition:transform 0.35s ease-out,opacity 0.35s ease-out;`;
            document.body.appendChild(glow);

            const laserH = document.createElement('div');
            laserH.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:100vw;height:18px;background:linear-gradient(90deg,transparent,#4ade80,#ffffff,#4ade80,transparent);box-shadow:0 0 20px #ffffff,0 0 30px #4ade80;transform:translate(-50%,-50%) scaleX(0.2);pointer-events:none;z-index:99999;transition:transform 0.3s ease-out,opacity 0.3s ease-out;`;
            document.body.appendChild(laserH);

            const laserV = document.createElement('div');
            laserV.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:18px;height:100vh;background:linear-gradient(180deg,transparent,#4ade80,#ffffff,#4ade80,transparent);box-shadow:0 0 20px #ffffff,0 0 30px #4ade80;transform:translate(-50%,-50%) scaleY(0.2);pointer-events:none;z-index:99999;transition:transform 0.3s ease-out,opacity 0.3s ease-out;`;
            document.body.appendChild(laserV);

            requestAnimationFrame(() => {
              glow.style.transform = 'translate(-50%,-50%) scale(2.2)';
              glow.style.opacity = '0';
              laserH.style.transform = 'translate(-50%,-50%) scaleX(1)';
              laserH.style.opacity = '0';
              laserV.style.transform = 'translate(-50%,-50%) scaleY(1)';
              laserV.style.opacity = '0';
            });
            setTimeout(() => { glow.remove(); laserH.remove(); laserV.remove(); }, 360);

            if (b.isRkt) playSound('rocket'); else playSound('bomb');

            // খ) কোন কোন ফল ফাটবে তা বের করা
            let hitCells = [{ r: b.r, c: b.c }];
            if (b.isRkt) {
              const horiz = Math.random() > 0.5;
              for (let i = 0; i < 8; i++) {
                if (horiz && grid[b.r][i] !== -2) hitCells.push({ r: b.r, c: i });
                if (!horiz && grid[i][b.c] !== -2) hitCells.push({ r: i, c: b.c });
              }
            } else {
              for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                  const nr = b.r + dr, nc = b.c + dc;
                  if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && grid[nr][nc] !== -2) {
                    hitCells.push({ r: nr, c: nc });
                  }
                }
              }
            }

            // গ) ফলগুলো ভেঙে টুকরো উড়িয়ে দেওয়া এবং ঘরগুলো স্পষ্টভাবে ফাঁকা দেখানো
            hitCells.forEach(pt => {
              const targetCell = boardEl.children[pt.r * COLS + pt.c];
              if (targetCell) {
                const fVal = (grid[pt.r] && grid[pt.r][pt.c] >= 0) ? grid[pt.r][pt.c] : 0;
                blastFX(targetCell, fVal, 60);
                // ফলের ছবিটি অদৃশ্য করে ঘর ফাঁকা দেখানো
                if (targetCell.firstChild) {
                  targetCell.firstChild.style.opacity = '0';
                }
              }
              if (grid[pt.r] && grid[pt.r][pt.c] !== -2) {
                grid[pt.r][pt.c] = -1;
                specials[pt.r][pt.c] = 0;
                score += 60;
              }
            });

            // ঘ) পুরো ৩২০ মিলিসেকেন্ড বোর্ড ফাঁকা থাকবে (ফল ফাটা স্পষ্ট বোঝা যাবে)
            await wait(500);

            // ঙ) গ্র্যাভিটি: উপরের ফল নিচে নামানো ও নতুন ফল বসানো
            for (let c = 0; c < COLS; c++) {
              let colItems = [];
              for (let r = ROWS - 1; r >= 0; r--) {
                if (grid[r][c] !== -2 && grid[r][c] !== -1) {
                  colItems.push({ f: grid[r][c], sp: specials[r][c] });
                }
              }
              let idx = 0;
              for (let r = ROWS - 1; r >= 0; r--) {
                if (grid[r][c] !== -2) {
                  if (idx < colItems.length) {
                    grid[r][c] = colItems[idx].f;
                    specials[r][c] = colItems[idx].sp;
                    idx++;
                  } else {
                    grid[r][c] = Math.floor(Math.random() * activeTypes);
                    specials[r][c] = 0;
                  }
                }
              }
            }

            // ফাঁকা করা ঘরগুলোর opacity আবার ১ করে নতুন ফল দেখানো
            for (let i = 0; i < boardEl.children.length; i++) {
              if (boardEl.children[i].firstChild) {
                boardEl.children[i].firstChild.style.opacity = '1';
              }
            }

            playSound('drop');
            drawBoard();
            updUI();

            // যেসব বোনাস বুস্টার এখনো ফাটেনি সেগুলো বোর্ডে দেখানো
            landed.forEach(rem => {
              if (rem !== b && grid[rem.r][rem.c] >= 0 && rem.cell.firstChild) {
                rem.cell.firstChild.innerHTML = `<img src="${rem.isRkt ? SP_IMGS[4] : SP_IMGS[1]}" class="fruit-img">`;
              }
            });

            await wait(500);
          }
          await wait(700);
        }

        // স্কিপ চাপলেও যেন কোনো বুস্টার বোর্ডে আটকে না থাকে
        landed.forEach(b => { if (b.cell.firstChild) b.cell.firstChild.dataset.k = ''; });
        drawBoard();
        updUI();
      }

      // ৪. ফাইনাল স্টার কার্ড ওপেন
      document.getElementById('win-score').innerText = score.toLocaleString();
      document.getElementById('win-head').innerHTML = 'Level ' + selLvl + ' Complete!<div class="win-stars">⭐⭐⭐</div>';
      openPop('win-pop');
      playSound('star');
      setTimeout(() => playSound('coin'), 450);

    } finally {
      if (skipUi) skipUi.remove();
      isBonusRunning = false; busy = false;
    document.body.classList.remove('hide-guide');
    }
  } else if (moves <= 0) {
    askLevel(selLvl);
  }
}

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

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
    const iconEl = document.getElementById('mission-icon-badge') || document.getElementById('target');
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

    async function runRemainingMovesBonus() {
        if (isBonusRunning) return;
        const tEl = document.getElementById('target');
        const mEl = document.getElementById('moves');
        if (!tEl || !mEl) return;

        const remTarget = parseInt(tEl.textContent.replace(/[^0-9]/g, ''), 10);
        let remMoves = (typeof moves !== 'undefined') ? moves : parseInt(mEl.textContent.replace(/[^0-9]/g, ''), 10);

        if (remTarget === 0) {
            isBonusRunning = true;
            if (typeof busy !== 'undefined') busy = true;
            try {
                await showLevelCompleteBanner();

                if (remMoves > 0) {
                    const moveBox = mEl.parentElement || mEl;
                    const sRect = moveBox.getBoundingClientRect();
                    const sx = sRect.left + sRect.width / 2;
                    const sy = sRect.top + sRect.height / 2;

                    const boosterPool = [
                        { type: 'rocket', src: (typeof SP_IMGS !== 'undefined' && SP_IMGS[4]) ? SP_IMGS[4] : 'Roket blast.PNG' },
                        { type: 'bomb', src: (typeof SP_IMGS !== 'undefined' && SP_IMGS[2]) ? SP_IMGS[2] : 'Bomb blast.PNG' }
                    ];

                    const landedBoosters = [];
                    const usedCells = new Set();

                    while (remMoves > 0) {
                        remMoves--;
                        if (typeof moves !== 'undefined') moves = remMoves;
                        mEl.textContent = remMoves;

                        const allValid = Array.from(document.querySelectorAll('#board .cell:not(.void)')).filter(c => {
                            const r = c.getBoundingClientRect();
                            return r.width > 10 && r.height > 10;
                        });
                        if (!allValid.length) break;

                        let available = allValid.filter(c => !usedCells.has(c));
                        if (!available.length) { usedCells.clear(); available = allValid; }

                        const targetCell = available[Math.floor(Math.random() * available.length)];
                        usedCells.add(targetCell);
                        const chosen = boosterPool[Math.floor(Math.random() * boosterPool.length)];

                        const eRect = targetCell.getBoundingClientRect();
                        const ex = eRect.left + eRect.width / 2;
                        const ey = eRect.top + eRect.height / 2;

                        const proj = document.createElement('div');
                        proj.style.cssText = `position:fixed;left:${sx}px;top:${sy}px;width:44px;height:44px;z-index:10015;pointer-events:none;display:flex;align-items:center;justify-content:center;`;
                        proj.innerHTML = `<img src="${chosen.src}" style="width:100%;height:100%;object-fit:contain;">`;
                        document.body.appendChild(proj);

                        await new Promise(res => {
                            proj.animate([
                                { transform: 'translate(-50%, -50%) scale(0.6) rotate(0deg)', offset: 0 },
                                { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(1.25) rotate(360deg)`, offset: 1 }
                            ], { duration: 150, easing: 'ease-out' }).onfinish = () => { proj.remove(); res(); };
                        });

                        const cellImg = targetCell.querySelector('img');
                        if (cellImg) cellImg.src = chosen.src;
                        landedBoosters.push({ cell: targetCell, booster: chosen });
                        if (typeof playSound === 'function') playSound('click');
                        await new Promise(res => setTimeout(res, 55));
                    }

                    await new Promise(res => setTimeout(res, 180));

                    for (let i = 0; i < landedBoosters.length; i++) {
                        const { cell, booster } = landedBoosters[i];
                        const r = parseInt(cell.dataset.r, 10);
                        const c = parseInt(cell.dataset.c, 10);
                        let blastMatches = [];

                        if (booster.type === 'rocket') {
                            const isHoriz = Math.random() > 0.5;
                            if (typeof playSound === 'function') playSound('rocket');
                            if (typeof triggerLaserBeam === 'function') triggerLaserBeam(cell, isHoriz);
                            if (isHoriz && typeof COLS !== 'undefined') {
                                for (let cc = 0; cc < COLS; cc++) if (grid[r][cc] !== -2) blastMatches.push({ r, c: cc });
                            } else if (typeof ROWS !== 'undefined') {
                                for (let rr = 0; rr < ROWS; rr++) if (grid[rr][c] !== -2) blastMatches.push({ r: rr, c });
                            }
                        } else {
                            if (typeof playSound === 'function') playSound('bomb');
                            for (let rr = Math.max(0, r - 1); rr <= Math.min((ROWS || 8) - 1, r + 1); rr++) {
                                for (let cc = Math.max(0, c - 1); cc <= Math.min((COLS || 8) - 1, c + 1); cc++) {
                                    if (grid[rr][cc] !== -2) blastMatches.push({ r: rr, c: cc });
                                }
                            }
                        }

                        blastMatches.forEach(m => {
                            const targetEl = boardEl.children[m.r * COLS + m.c];
                            if (targetEl && grid[m.r][m.c] >= 0) {
                                if (typeof blastFX === 'function') blastFX(targetEl, grid[m.r][m.c], 50);
                                score += 50;
                                grid[m.r][m.c] = Math.floor(Math.random() * activeTypes);
                                specials[m.r][m.c] = 0;
                            }
                        });

                        if (typeof drawBoard === 'function') drawBoard();
                        if (typeof updUI === 'function') updUI();

                        setTimeout(() => {
                            if (typeof playSound === 'function') playSound('coin');
                        }, 80);

                        await new Promise(res => setTimeout(res, 90));
                    }
                }
            } finally {
                isBonusRunning = false;
                if (typeof busy !== 'undefined') busy = false;
            }
        }
    }

    const _origCheckEnd = window.checkEnd;
    window.checkEnd = async function() {
        await runRemainingMovesBonus();
        if (_origCheckEnd) return _origCheckEnd.apply(this, arguments);
    };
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
// --- খেলার মাঝখানে রকেট, বম্ব ও সুপার ব্লাস্টে ভিডিওর মতো রঙিন ক্রস আলো (Zero Lag) ---
(function upgradeGameplayLights() {
  let lastGlowTime = 0;

  // ১. রকেট ও বম্ব ফাটলে উজ্জ্বল সাদা-গোলাপি আলো ও সবুজ ক্রস লেজার জ্বালানো
  function triggerProLight(cell, isCross) {
    if (!cell) return;
    const now = Date.now();
    // একসাথে অনেকগুলো ফাটলে যেন ফোন গরম না হয় তাই ৫০ms কুলডাউন
    if (now - lastGlowTime < 50) return;
    lastGlowTime = now;

    const r = cell.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    // মাঝখানে উজ্জ্বল সাদা-গোলাপি ও সবুজ আলোর গোলা
    const glow = document.createElement('div');
    glow.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#ffffff 0%,rgba(255,180,240,0.95) 35%,rgba(74,222,128,0.55) 65%,transparent 80%);mix-blend-mode:screen;transform:translate(-50%,-50%) scale(0.3);pointer-events:none;z-index:99999;transition:transform 0.34s ease-out,opacity 0.34s ease-out;`;
    document.body.appendChild(glow);

    // আড়াআড়ি উজ্জ্বল লেজার রশ্মি
    const lh = document.createElement('div');
    lh.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:100vw;height:16px;background:linear-gradient(90deg,transparent,#4ade80,#ffffff,#4ade80,transparent);box-shadow:0 0 18px #ffffff,0 0 28px #4ade80;mix-blend-mode:screen;transform:translate(-50%,-50%) scaleX(0.2);pointer-events:none;z-index:99999;transition:transform 0.28s ease-out,opacity 0.28s ease-out;`;
    document.body.appendChild(lh);

    // লম্বালম্বি উজ্জ্বল লেজার রশ্মি (বম্ব বা ক্রস ব্লাস্ট হলে)
    let lv = null;
    if (isCross) {
      lv = document.createElement('div');
      lv.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:16px;height:100vh;background:linear-gradient(180deg,transparent,#4ade80,#ffffff,#4ade80,transparent);box-shadow:0 0 18px #ffffff,0 0 28px #4ade80;mix-blend-mode:screen;transform:translate(-50%,-50%) scaleY(0.2);pointer-events:none;z-index:99999;transition:transform 0.28s ease-out,opacity 0.28s ease-out;`;
      document.body.appendChild(lv);
    }

    requestAnimationFrame(() => {
      glow.style.transform = 'translate(-50%,-50%) scale(2.2)';
      glow.style.opacity = '0';
      lh.style.transform = 'translate(-50%,-50%) scaleX(1)';
      lh.style.opacity = '0';
      if (lv) {
        lv.style.transform = 'translate(-50%,-50%) scaleY(1)';
        lv.style.opacity = '0';
      }
    });

    setTimeout(() => {
      glow.remove();
      lh.remove();
      if (lv) lv.remove();
    }, 350);
  }

  // ২. মূল blastFX-এর সাথে এই আলোটি নিরাপদে যুক্ত করা
  const _prevBlast = window.blastFX;
  window.blastFX = function(cell, fIdx, pts) {
    if (typeof _prevBlast === 'function') _prevBlast(cell, fIdx, pts);
    // রকেট, বম্ব বা বড় কম্বো (pts >= 150) ফাটলেই খেলার মাঝখানে আলো জ্বলবে
    if (pts >= 150) {
      triggerProLight(cell, pts >= 200);
    }
  };
})();
