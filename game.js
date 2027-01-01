// ============================================================
// PART 1: সেভ ডেটা, MP3 সাউন্ড ইঞ্জিন ও লেভেল নেভিগেশন
// ============================================================

const wait = ms => new Promise(r => setTimeout(r, ms));

// ১. গেমের সেভ ডেটা ও ভেরিয়েবল
let unlockedLvl = parseInt(localStorage.getItem('fc_lvl')) || 1;
let coins = parseInt(localStorage.getItem('fc_coins')) || 500;
let gold = parseInt(localStorage.getItem('candy_gold')) || coins;
let lives = parseInt(localStorage.getItem('fc_lives')) || 5;
let setBgmOn = localStorage.getItem('candy_set_bgm') !== 'false';
let setSfxOn = localStorage.getItem('candy_set_sfx') !== 'false';
let setPushOn = localStorage.getItem('candy_set_push') !== 'false';
let setHapticOn = localStorage.getItem('candy_set_haptic') !== 'false';
let tools = JSON.parse(localStorage.getItem('fc_tools')) || { spoon: 3, rocket: 3, bomb: 3, shuffle: 3 };
let levelStars = JSON.parse(localStorage.getItem('fc_stars')) || {};

function saveGame() {
  localStorage.setItem('fc_lvl', unlockedLvl);
  localStorage.setItem('fc_coins', coins);
  localStorage.setItem('candy_gold', gold);
  localStorage.setItem('fc_lives', lives);
  localStorage.setItem('fc_tools', JSON.stringify(tools));
  localStorage.setItem('fc_stars', JSON.stringify(levelStars));
}

// ২. ফাস্ট MP3/WAV সাউন্ড এবং ব্যাকগ্রাউন্ড মিউজিক ইঞ্জিন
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

const _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const _soundBuffers = {};
const _lastSfxTime = {};

[...new Set(Object.values(SOUND_FILES))].forEach(file => {
  fetch(encodeURI(file))
    .then(res => res.arrayBuffer())
    .then(arr => _audioCtx.decodeAudioData(arr))
    .then(decoded => { _soundBuffers[file] = decoded; })
    .catch(() => {});
});

const bgmAudio = new Audio(encodeURI('Background .mp3'));
bgmAudio.loop = true;
bgmAudio.volume = 0.28;
bgmAudio.preload = 'metadata';

function playSound(type) {
  if (!setSfxOn) return;
  if (_audioCtx.state === 'suspended') _audioCtx.resume();
  const now = performance.now();
  if (_lastSfxTime[type] && now - _lastSfxTime[type] < 70) return;
  _lastSfxTime[type] = now;

  const file = SOUND_FILES[type] || SOUND_FILES.pop;
  const buf = _soundBuffers[file];
  if (!buf) return;

  const src = _audioCtx.createBufferSource();
  const gain = _audioCtx.createGain();
  src.buffer = buf;
  gain.gain.value = (type === 'collectTop' || type === 'coin') ? 0.55 : 0.85;
  src.connect(gain);
  gain.connect(_audioCtx.destination);
  src.start(0);
}

function syncBgmState() {
  if (!bgmAudio) return;
  if (setBgmOn && !document.hidden && !document.getElementById('my-custom-splash')) {
    if (bgmAudio.paused) bgmAudio.play().catch(() => {});
  } else {
    if (!bgmAudio.paused) bgmAudio.pause();
  }
}

['touchstart', 'pointerdown', 'click'].forEach(ev => {
  window.addEventListener(ev, () => {
    if (_audioCtx.state === 'suspended') _audioCtx.resume();
    syncBgmState();
  }, { passive: true });
});
document.addEventListener('visibilitychange', syncBgmState);
window.addEventListener('blur', () => { if (!bgmAudio.paused) bgmAudio.pause(); });
window.addEventListener('focus', syncBgmState);

// ৩. স্প্ল্যাশ স্ক্রিন ও লোডিং বার
let loadPct = 0;
const loadTimer = setInterval(() => {
  loadPct += 8;
  if (loadPct > 100) loadPct = 100;
  const fill = document.getElementById('l-fill');
  const txt = document.getElementById('l-txt');
  if (fill) fill.style.width = loadPct + '%';
  if (txt) txt.innerText = 'Loading.. (' + loadPct + '%)';
  if (loadPct >= 100) {
    clearInterval(loadTimer);
    setTimeout(() => {
      const sp = document.getElementById('my-custom-splash');
      if (sp) { sp.style.opacity = '0'; setTimeout(() => sp.remove(), 350); }
    }, 150);
  }
}, 60);

// ৪. লেভেল পপ-আপ, শুরু এবং ম্যাপে ফেরার নেভিগেশন
function openPop(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function closeAllPops() {
  document.querySelectorAll('.overlay').forEach(o => o.classList.remove('active'));
}

function goScreen(id) {
  closeAllPops();
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
    s.style.display = 'none';
  });
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active');
    target.style.display = 'flex';
  }
}

function askLevel(lvl) {
  selLvl = lvl;
  const titleEl = document.getElementById('ask-title');
  if (titleEl) titleEl.innerText = 'Level ' + lvl;
  const playBtn = document.getElementById('ask-play-btn');
  if (playBtn) playBtn.onclick = () => startLevel(lvl);
  if (document.getElementById('ask-pop')) openPop('ask-pop');
  else startLevel(lvl);
}

function startLevel(lvl) {
  selLvl = lvl || selLvl || 1;
  goScreen('game-screen');
  if (typeof initBoardData === 'function') initBoardData(selLvl);
}

function startGame() { startLevel(selLvl || 1); }
function playSelectedLevel() { startLevel(selLvl || 1); }

function goHome() {
  if (typeof isBonusRunning !== 'undefined' && isBonusRunning) return;
  goScreen('map-screen');
  if (typeof buildSnakeMap === 'function') buildSnakeMap();
}

// ম্যাপের লেভেল বাটন ও ব্যাক বাটন ক্লিক হ্যান্ডলার
document.addEventListener('click', function(e) {
  const node = e.target.closest('.orchard-node, .lvl-node, [data-lvl]');
  if (node) {
    if (node.classList.contains('locked')) return;
    const lvlNum = parseInt(node.dataset.lvl || node.innerText.replace(/[^0-9]/g, '')) || 1;
    playSound('click');
    startLevel(lvlNum);
    return;
  }
  const btn = e.target.closest('#ask-pop button, #ask-pop .play-btn, #ask-play-btn');
  if (btn && !btn.classList.contains('close-x') && !btn.innerText.includes('✕')) {
    playSound('click');
    startLevel(selLvl || 1);
  }
});

function ensureTopLeftBackBtn() {
  const gameScreen = document.getElementById('game-screen');
  if (!gameScreen || document.getElementById('top-left-exit-btn')) return;
  const btn = document.createElement('button');
  btn.id = 'top-left-exit-btn';
  btn.innerHTML = '↩️';
  btn.title = 'Back to Map';
  btn.style.cssText = 'position:absolute;top:108px;left:14px;width:42px;height:42px;border-radius:50%;background:linear-gradient(180deg,#ff7b54 0%,#d9381e 100%);border:2.5px solid #ffd584;color:#fff;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 #7f1d1d,0 5px 10px rgba(0,0,0,0.45);cursor:pointer;z-index:9500;';
  btn.onclick = function(e) {
    e.stopPropagation();
    playSound('click');
    goHome();
  };
  gameScreen.appendChild(btn);
}
setInterval(ensureTopLeftBackBtn, 500);
// ============================================================
// PART 2: বোর্ড ইঞ্জিন, গ্লাস লেভেল, স্টিকার, ম্যাচ ও সোয়াইপ লজিক
// ============================================================

const ROWS = 7, COLS = 7;

const RAW_FRUITS = [
  'Board fruit 1.PNG', // স্ট্রবেরি
  'Board fruit 2.PNG', // কমলা
  'Board fruit 3.PNG', // ব্লুবেরি
  'Board fruit 4.PNG'  // সবুজ আপেল
];

const SP_IMGS = {
  1: 'Chips blast.PNG',
  2: 'Bomb blast.PNG',
  3: 'Super blast.PNG',
  4: 'Roket blast.PNG'
};

const SVG_FRUITS = RAW_FRUITS.map(src => `<div class="fruit-wrap"><img src="${src}" class="fruit-img"></div>`);
function getSpImg(kind) {
  return `<div class="fruit-wrap"><img src="${SP_IMGS[kind]}" class="fruit-img booster-img"></div>`;
}

const GLASS_SVG_INNER = `
  <svg viewBox="0 0 64 64" width="100%" height="100%" style="filter:drop-shadow(0 3px 4px rgba(0,0,0,0.45));overflow:visible;display:block;">
    <path d="M36 18 L46 4 L50 6 L40 20 Z" fill="#ff2a85"/>
    <path d="M16 18 L48 18 L43 56 C42.5 59 40 60 37 60 L27 60 C24 60 21.5 59 21 56 Z" fill="rgba(255,255,255,0.35)" stroke="#ffffff" stroke-width="2.5"/>
    <path d="M18.5 28 L45.5 28 L41.5 54 C41 56.5 39.5 57.5 37 57.5 L27 57.5 C24.5 57.5 23 56.5 22.5 54 Z" fill="#ff9f1c"/>
    <ellipse cx="32" cy="28" rx="13.5" ry="3.5" fill="#ffbf69"/>
    <circle cx="24" cy="18" r="8" fill="#ff9f1c" stroke="#fff" stroke-width="1.5"/>
    <rect x="25" y="33" width="8" height="8" rx="2" fill="rgba(255,255,255,0.65)" transform="rotate(15 29 37)"/>
  </svg>
`;

const BOARD_GLASS_HTML = `
  <div class="juice-item svg-glass-wrap" style="width:82%;height:82%;margin:auto;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:none;transform:none;">
    ${GLASS_SVG_INNER}
  </div>
`;

const SHAPES = [
  [[-2,-2,1,1,1,-2,-2], [-2,1,2,1,2,1,-2], [1,2,1,2,1,2,1], [1,1,2,2,2,1,1], [1,2,1,2,1,2,1], [-2,1,2,1,2,1,-2], [-2,-2,1,1,1,-2,-2]],
  [[-2,1,1,-2,1,1,-2], [1,2,2,1,2,2,1], [1,2,1,2,1,2,1], [1,1,2,2,2,1,1], [-2,1,2,2,2,1,-2], [-2,-2,1,2,1,-2,-2], [-2,-2,-2,1,-2,-2,-2]],
  [[-2,-2,1,2,1,-2,-2], [-2,-2,1,2,1,-2,-2], [1,1,2,1,2,1,1], [2,2,1,2,1,2,2], [1,1,2,1,2,1,1], [-2,-2,1,2,1,-2,-2], [-2,-2,1,2,1,-2,-2]],
  [[1,2,2,1,2,2,1], [1,2,2,1,2,2,1], [-2,2,2,1,2,2,-2], [-2,-2,2,-2,2,-2,-2], [-2,2,2,1,2,2,-2], [1,2,2,1,2,2,1], [1,2,2,1,2,2,1]],
  [[-2,1,1,1,1,1,-2], [1,2,2,2,2,2,1], [1,2,-2,-2,-2,2,1], [1,2,-2,-2,-2,2,1], [1,2,-2,-2,-2,2,1], [1,2,2,2,2,2,1], [-2,1,1,1,1,1,-2]],
  [[-2,1,-2,1,-2,1,-2], [1,2,1,2,1,2,1], [-2,1,2,2,2,1,-2], [1,2,2,1,2,2,1], [-2,1,2,2,2,1,-2], [1,2,1,2,1,2,1], [-2,1,-2,1,-2,1,-2]],
  [[-2,-2,-2,1,-2,-2,-2], [-2,-2,1,2,1,-2,-2], [-2,1,2,1,2,1,-2], [1,2,1,2,1,2,1], [1,1,2,2,2,1,1], [1,2,2,1,2,2,1], [1,1,1,1,1,1,1]],
  [[1,2,1,-2,1,2,1], [1,2,1,-2,1,2,1], [1,2,1,1,1,2,1], [1,2,2,2,2,2,1], [1,2,1,1,1,2,1], [1,2,1,-2,1,2,1], [1,2,1,-2,1,2,1]],
  [[1,1,-2,-2,-2,1,1], [1,2,1,-2,1,2,1], [-2,1,2,1,2,1,-2], [-2,-2,1,2,1,-2,-2], [-2,1,2,1,2,1,-2], [1,2,1,-2,1,2,1], [1,1,-2,-2,-2,1,1]],
  [[-2,1,1,1,1,1,-2], [1,1,2,1,2,1,1], [1,2,1,2,1,2,1], [1,1,2,2,2,1,1], [1,2,1,2,1,2,1], [1,1,2,1,2,1,1], [-2,1,1,1,1,1,-2]],
  [[1,2,1,-2,1,2,1], [2,2,1,1,1,2,2], [1,1,2,2,2,1,1], [-2,1,2,1,2,1,-2], [1,1,2,2,2,1,1], [2,2,1,1,1,2,2], [1,2,1,-2,1,2,1]],
  [[1,1,2,1,2,1,1], [1,2,2,1,2,2,1], [2,2,1,2,1,2,2], [1,1,2,2,2,1,1], [2,2,1,2,1,2,2], [1,2,2,1,2,2,1], [1,1,2,1,2,1,1]]
];

const NEW_STICKERS = ['💎', '⚽', '💐', '🎾', '🦆', '🦄', '🍫', '🤡'];

let activeTypes = 4, grid = [], specials = [], jelly = [], crates = [], cement = [], hiddenToys = [];
let score = 0, moves = 25, frostLeft = 15, selLvl = 1, busy = false;
let missionType = 'box', targetFruitId = 0, targetFruits = [], currentToy = '💎';
let dragStart = null, activeTool = null, isBonusRunning = false;
const boardEl = document.getElementById('board');

// ১. স্কোরবোর্ড UI আপডেট
function updUI() {
  const mEl = document.getElementById('moves');
  if (mEl) mEl.innerText = Math.max(0, moves);
  const sEl = document.getElementById('score');
  if (sEl) sEl.innerText = score.toLocaleString();
  const lvlEl = document.getElementById('lvl-badge');
  if (lvlEl) lvlEl.innerText = 'LEVEL ' + selLvl;

  const tEl = document.getElementById('target');
  const badge = document.getElementById('mission-icon-badge');
  const rem = Math.max(0, frostLeft);

  if (missionType === 'fruit' && RAW_FRUITS[targetFruitId]) {
    if (badge) badge.innerHTML = `<img src="${RAW_FRUITS[targetFruitId]}">`;
    if (tEl) tEl.innerHTML = `<img src="${RAW_FRUITS[targetFruitId]}" style="width:36px;height:36px;object-fit:contain;"> <span>${rem}</span>`;
  } else if (missionType === 'juice') {
    if (badge) badge.innerHTML = `<div style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;">${GLASS_SVG_INNER}</div>`;
    if (tEl) tEl.innerHTML = `<div style="width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;">${GLASS_SVG_INNER}</div> <span>${rem}</span>`;
  } else {
    if (badge) badge.innerHTML = `<span style="font-size:30px;line-height:1;">${currentToy}</span>`;
    if (tEl) tEl.innerHTML = `<span style="font-size:28px;line-height:1;">${currentToy}</span> <span>${rem}</span>`;
  }
}

// ২. বৈধ মুভ যাচাই ও নিশ্চিত করা
function hasValidMove() {
  if (!grid || !grid.length) return true;
  const isMovable = (r, c) => (
    r >= 0 && r < ROWS && c >= 0 && c < COLS &&
    grid[r][c] >= 0 && grid[r][c] !== 88 &&
    !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c]
  );
  const isMatchable = (r, c) => (
    r >= 0 && r < ROWS && c >= 0 && c < COLS &&
    grid[r][c] >= 0 && grid[r][c] < activeTypes &&
    !crates[r]?.[c] && !cement[r]?.[c]
  );

  const checkSwap = (r1, c1, r2, c2) => {
    if (!isMovable(r1, c1) || !isMovable(r2, c2)) return false;
    if (specials[r1]?.[c1] > 0 || specials[r2]?.[c2] > 0) return true;
    [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
    let ok = false;
    for (let r = 0; r < ROWS && !ok; r++) {
      for (let c = 0; c < COLS && !ok; c++) {
        const v = grid[r][c];
        if (!isMatchable(r, c)) continue;
        if (c + 2 < COLS && isMatchable(r, c + 1) && isMatchable(r, c + 2) && grid[r][c + 1] === v && grid[r][c + 2] === v) ok = true;
        if (r + 2 < ROWS && isMatchable(r + 1, c) && isMatchable(r + 2, c) && grid[r + 1][c] === v && grid[r + 2][c] === v) ok = true;
      }
    }
    [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
    return ok;
  };

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (checkSwap(r, c, r, c + 1) || checkSwap(r, c, r + 1, c)) return true;
    }
  }
  return false;
}

function ensureValidMove() {
  let tries = 0;
  while (!hasValidMove() && tries++ < 80) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] >= 0 && grid[r][c] < activeTypes && !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c] && !specials[r]?.[c]) {
          let f;
          do { f = Math.floor(Math.random() * activeTypes); }
          while ((c >= 2 && grid[r][c - 1] === f && grid[r][c - 2] === f) || (r >= 2 && grid[r - 1][c] === f && grid[r - 2][c] === f));
          grid[r][c] = f;
        }
      }
    }
  }
  // তবুও মুভ না থাকলে জোর করে ১টি সোয়াইপ ম্যাচ বসানো
  if (!hasValidMove()) {
    const patterns = [[[0,0],[0,1],[0,2],[1,2]], [[0,0],[0,1],[0,2],[-1,2]], [[0,0],[1,0],[2,0],[2,1]], [[0,0],[1,0],[2,0],[2,-1]]];
    const isFree = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] >= 0 && grid[r][c] < activeTypes && !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c];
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
            return;
          }
        }
      }
    }
  }
}

// ৩. বোর্ড ইনিশিয়ালাইজ ও রেন্ডারিং
function initBoardData(lvl) {
  selLvl = lvl; activeTypes = 4;
  crates = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  specials = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  jelly = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  cement = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  hiddenToys = Array.from({ length: ROWS }, () => Array(COLS).fill(''));
  moves = Math.max(20, 30 - Math.floor(lvl / 15));
  score = 0; frostLeft = 0;

  const modes = ['box', 'ice', 'fruit', 'juice', 'cement', 'toy'];
  missionType = modes[(lvl - 1) % modes.length];
  targetFruitId = lvl % 4;
  targetFruits = (lvl % 2 === 0) ? [targetFruitId, (targetFruitId + 1) % 4] : [targetFruitId];
  currentToy = NEW_STICKERS[(lvl - 1) % NEW_STICKERS.length];

  const map = SHAPES[(lvl - 1) % SHAPES.length];
  let blockerCells = [];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (map[r][c] === -2) { grid[r][c] = -2; continue; }
      let f;
      do { f = Math.floor(Math.random() * activeTypes); }
      while ((c >= 2 && grid[r][c - 1] === f && grid[r][c - 2] === f) || (r >= 2 && grid[r - 1][c] === f && grid[r - 2][c] === f));
      grid[r][c] = f;

      if (map[r][c] === 2) {
        if (missionType === 'box' || missionType === 'toy') {
          crates[r][c] = 1; blockerCells.push([r, c]);
        } else if (missionType === 'ice') {
          jelly[r][c] = 1; blockerCells.push([r, c]);
        } else if (missionType === 'cement') {
          cement[r][c] = 3; blockerCells.push([r, c]);
        }
      }
    }
  }

  // box, ice, cement, toy মিশনে বাধার নিচে স্টিকার বসানো
  if (['box', 'ice', 'cement', 'toy'].includes(missionType) && blockerCells.length > 0) {
    missionType = 'toy';
    blockerCells.forEach(([br, bc]) => {
      hiddenToys[br][bc] = currentToy;
    });
    frostLeft = blockerCells.length;
  } else if (missionType === 'fruit') {
    frostLeft = targetFruits.length === 2 ? 24 : 15;
  } else if (missionType === 'juice') {
    const openTopCols = [];
    for (let c = 0; c < COLS; c++) {
      if (grid[0][c] !== -2) openTopCols.push(c);
    }
    let placed = 0;
    openTopCols.slice(0, 3).forEach(c => {
      grid[0][c] = 88;
      crates[0][c] = 0; jelly[0][c] = 0; cement[0][c] = 0;
      placed++;
    });
    frostLeft = placed;
  }

  ensureValidMove();
  buildBoardDOM();
  drawBoard();
  updUI();
}

function buildBoardDOM() {
  if (!boardEl) return;
  boardEl.innerHTML = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell' + (grid[r][c] === -2 ? ' hole' : '');
      cell.dataset.r = r;
      cell.dataset.c = c;
      cell.onpointerdown = e => onCellDown(r, c, e);
      const inner = document.createElement('div');
      inner.className = 'cell-inner';
      inner.dataset.r = r;
      inner.dataset.c = c;
      cell.appendChild(inner);
      boardEl.appendChild(cell);
    }
  }
  applySmoothBoardCorners();
}

function applySmoothBoardCorners() {
  if (!boardEl) return;
  const cells = boardEl.children;
  const isPlayable = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r]?.[c] !== -2;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = cells[r * COLS + c];
      if (!cell) continue;
      if (!isPlayable(r, c)) { cell.style.borderRadius = '0px'; continue; }
      const top = isPlayable(r - 1, c), bottom = isPlayable(r + 1, c);
      const left = isPlayable(r, c - 1), right = isPlayable(r, c + 1);
      cell.style.setProperty('border-radius', `${(!top && !left) ? '16px' : '0px'} ${(!top && !right) ? '16px' : '0px'} ${(!bottom && !right) ? '16px' : '0px'} ${(!bottom && !left) ? '16px' : '0px'}`, 'important');
    }
  }
}

function drawBoard() {
  if (!boardEl) return;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = boardEl.children[r * COLS + c];
      if (!cell) continue;
      if (grid[r][c] === -2) {
        cell.className = 'cell hole';
        if (cell.firstChild) cell.firstChild.innerHTML = '';
        continue;
      }

      cell.className = 'cell' + ((r + 1 < ROWS && grid[r + 1][c] === -2) ? ' glow-edge' : '');
      if (!cell.firstChild) {
        const w = document.createElement('div');
        w.className = 'cell-inner';
        cell.appendChild(w);
      }

      const v = grid[r][c], sp = specials[r][c], cr = crates[r][c], cm = cement[r][c], jl = jelly[r][c], ty = hiddenToys[r][c];
      const key = `${v}_${sp}_${cr}_${cm}_${jl}_${ty}`;

      if (cell.firstChild.dataset.k !== key) {
        cell.firstChild.dataset.k = key;
        let html = '';
        if (v === 88) {
          html = BOARD_GLASS_HTML;
        } else if (sp > 0) {
          html = getSpImg(sp);
        } else if (!ty) {
          html = SVG_FRUITS[v] || '';
        }

        if (jl === 1) html += '<div class="ice-tile"></div>';
        if (ty) html += `<div class="hidden-toy" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:28px;z-index:6;pointer-events:none;">${ty}</div>`;
        if (cr > 0) html += '<div class="wood-box"></div>';
        if (cm > 0) html += `<div class="cement-layer cement-${cm}"></div>`;
        cell.firstChild.innerHTML = html;
      }
    }
  }
}

// ৪. সোয়াইপ ও ডাবল ট্যাপ কন্ট্রোল
function onCellDown(r, c, e) {
  if (busy || grid[r][c] === -2) return;
  if (specials[r][c] > 0 && dragStart && dragStart.r === r && dragStart.c === c) {
    dragStart = null;
    triggerSingleBooster(r, c);
    return;
  }
  const pt = e.touches ? e.touches[0] : e;
  dragStart = { r, c, x: pt.clientX, y: pt.clientY };
}

function handleSwipeMove(clientX, clientY) {
  if (!dragStart || busy) return;
  const dx = clientX - dragStart.x;
  const dy = clientY - dragStart.y;
  if (Math.abs(dx) > 22 || Math.abs(dy) > 22) {
    const s = dragStart;
    dragStart = null;
    let nr = s.r, nc = s.c;
    if (Math.abs(dx) > Math.abs(dy)) nc += dx > 0 ? 1 : -1;
    else nr += dy > 0 ? 1 : -1;

    if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc] !== -2) {
      swapTry(s.r, s.c, nr, nc);
    }
  }
}

window.addEventListener('pointermove', e => handleSwipeMove(e.clientX, e.clientY), { passive: true });
window.addEventListener('touchmove', e => { if (e.touches?.[0]) handleSwipeMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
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
    [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
    [specials[r1][c1], specials[r2][c2]] = [specials[r2][c2], specials[r1][c1]];
    drawBoard();
    await wait(140);

    // রেইনবো সুপার ব্লাস্ট সোয়াইপ
    if (specials[r1][c1] === 3 || specials[r2][c2] === 3) {
      const sbR = specials[r1][c1] === 3 ? r1 : r2;
      const sbC = specials[r1][c1] === 3 ? c1 : c2;
      const otherF = specials[r1][c1] === 3 ? grid[r2][c2] : grid[r1][c1];
      grid[sbR][sbC] = (otherF >= 0 && otherF < activeTypes) ? otherF : 0;
      moves--; updUI();
      await runM({ matches: [{ r: r1, c: c1 }, { r: r2, c: c2 }], newSpecials: [] }, 1);
      checkEnd();
      return;
    }

    // স্পেশাল বুস্টার সোয়াইপ
    if (specials[r1][c1] > 0 || specials[r2][c2] > 0) {
      const res = findM();
      moves--; updUI();
      await runM({ matches: [{ r: r1, c: c1 }, { r: r2, c: c2 }, ...res.matches], newSpecials: res.newSpecials }, 1);
      checkEnd();
      return;
    }

    const res = findM();
    if (res.matches.length > 0) {
      moves--; updUI();
      await runM(res, 1);
      checkEnd();
    } else {
      playSound('swap');
      [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
      [specials[r1][c1], specials[r2][c2]] = [specials[r2][c2], specials[r1][c1]];
      drawBoard();
    }
  } finally {
    busy = false;
  }
}

// ৫. ম্যাচ খোঁজা ও ৪টি বুস্টার তৈরি
function findM() {
  let hSet = new Set(), vSet = new Set(), sqSet = new Set(), newSpecials = [];
  const locked = (r, c) => (crates[r]?.[c] > 0 || jelly[r]?.[c] > 0 || cement[r]?.[c] > 0);

  // ২x২ স্কয়ার -> চিপস প্যাকেট (1)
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

  // পাশাপাশি (Horizontal)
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

  let matches = Array.from(new Set([...hSet, ...vSet, ...sqSet])).map(k => {
    const [r, c] = k.split(',').map(Number);
    return { r, c };
  });
  return { matches, newSpecials };
}

// ৬. ব্লাস্ট, গ্র্যাভিটি এবং একদম নিচ দিয়ে গ্লাস বের হওয়া
async function runM(res, combo = 1) {
  const cells = boardEl.children;
  let toClear = new Set(res.matches.map(m => `${m.r},${m.c}`));
  let hasSpecialBlast = false, rkts = [], laserWait = 0;
  let doneSp = new Set(), added = true, loopGuard = 0;

  while (added && loopGuard < 25) {
    loopGuard++; added = false;
    Array.from(toClear).forEach(key => {
      if (doneSp.has(key)) return;
      doneSp.add(key);
      const [r, c] = key.split(',').map(Number);
      const sp = specials[r][c];
      if (!sp) return;
      hasSpecialBlast = true; added = true;
      const srcCell = cells[r * COLS + c];

      if (sp === 1) {
        if (typeof playChipsBagBlast === 'function') playChipsBagBlast(srcCell);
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
        const originCell = cells[r * COLS + c];
        let targetsList = [];
        for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            if (grid[rr][cc] === tf && !crates[rr]?.[cc] && !cement[rr]?.[cc]) {
              const targetCell = cells[rr * COLS + cc];
              if (originCell && targetCell) targetsList.push({ rr, cc, targetCell });
            }
          }
        }
        let activeRays = [];
        targetsList.forEach((item, idx) => {
          setTimeout(() => {
            playSound('click');
            const ray = typeof drawLaserRay === 'function' ? drawLaserRay(originCell, item.targetCell) : null;
            activeRays.push({ ...item, ray });
          }, idx * 90);
        });
        const holdDoneTime = targetsList.length * 90 + 200;
        targetsList.forEach((item, idx) => {
          setTimeout(() => {
            if (activeRays[idx]?.ray) activeRays[idx].ray.extinguish();
            const fv = grid[item.rr][item.cc];
            if (fv >= 0 && fv < activeTypes) {
              playSound('laser');
              score += 50;
              if (typeof blastFX === 'function') blastFX(item.targetCell, fv, 50);
              if (missionType === 'fruit' && targetFruits.includes(fv) && frostLeft > 0) {
                frostLeft--; updUI();
                if (typeof flyToTarget === 'function') flyToTarget(item.targetCell, fv);
              }
              grid[item.rr][item.cc] = -1; specials[item.rr][item.cc] = 0;
              if (item.targetCell.firstChild) { item.targetCell.firstChild.innerHTML = ''; item.targetCell.firstChild.dataset.k = ''; }
              updUI();
            }
          }, holdDoneTime + idx * 100);
        });
        laserWait = holdDoneTime + targetsList.length * 100 + 150;
      } else if (sp === 4) {
        let tg = [];
        for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            if ((crates[rr]?.[cc] > 0 || jelly[rr]?.[cc] === 1 || cement[rr]?.[cc] > 0) && !toClear.has(`${rr},${cc}`)) tg.push({ r: rr, c: cc });
          }
        }
        if (!tg.length) {
          for (let rr = 0; rr < ROWS; rr++) {
            for (let cc = 0; cc < COLS; cc++) {
              if (grid[rr][cc] >= 0 && grid[rr][cc] < activeTypes && !toClear.has(`${rr},${cc}`)) tg.push({ r: rr, c: cc });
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

  playSound(hasSpecialBlast ? 'bomb' : 'pop');
  if (rkts.length && typeof flyRkt === 'function') await Promise.all(rkts.map(x => flyRkt(x.from, x.to)));
  if (laserWait > 0) await wait(laserWait);

  // পাশের বাধা (বক্স, বরফ, সিমেন্ট) ভাঙার তালিকায় যোগ করা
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

    if (cement[r]?.[c] > 0) {
      cement[r][c]--;
      if (typeof blastFX === 'function') blastFX(cell, -1, 30);
      if (cement[r][c] === 0 && hiddenToys[r]?.[c]) {
        if (frostLeft > 0) frostLeft--;
        if (typeof flyToTarget === 'function') flyToTarget(cell, hiddenToys[r][c]);
        hiddenToys[r][c] = ''; updUI();
      }
      return;
    }
    if (jelly[r]?.[c] === 1) {
      jelly[r][c] = 0;
      if (typeof blastFX === 'function') blastFX(cell, -1, 30);
      if (hiddenToys[r]?.[c]) {
        if (frostLeft > 0) frostLeft--;
        if (typeof flyToTarget === 'function') flyToTarget(cell, hiddenToys[r][c]);
        hiddenToys[r][c] = ''; updUI();
      }
      return;
    }
    if (crates[r]?.[c] > 0) {
      crates[r][c]--;
      if (typeof blastFX === 'function') blastFX(cell, -1, 40);
      if (crates[r][c] === 0 && hiddenToys[r]?.[c]) {
        if (frostLeft > 0) frostLeft--;
        if (typeof flyToTarget === 'function') flyToTarget(cell, hiddenToys[r][c]);
        hiddenToys[r][c] = ''; updUI();
      }
      return;
    }

    const pts = specials[r][c] > 0 ? 150 : 50;
    score += pts;
    if (typeof blastFX === 'function') blastFX(cell, fVal, pts);
    if (missionType === 'fruit' && targetFruits.includes(fVal) && frostLeft > 0) {
      frostLeft--; updUI();
      if (typeof flyToTarget === 'function') flyToTarget(cell, fVal);
    }
    grid[r][c] = -1; specials[r][c] = 0;
    if (cell?.firstChild) { cell.firstChild.innerHTML = ''; cell.firstChild.dataset.k = ''; }
  });

  res.newSpecials.forEach(ns => {
    const spType = ns.type || ns.sp;
    const fld = (typeof ns.fruit === 'number') ? ns.fruit : Math.floor(Math.random() * activeTypes);
    grid[ns.r][ns.c] = (spType === 3) ? 99 : fld;
    specials[ns.r][ns.c] = spType;
  });

  updUI();
  await wait(110);

  // গ্র্যাভিটি: উপর থেকে ফল ও গ্লাস নিচে নামা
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
          if (targetCell?.firstChild) {
            targetCell.firstChild.style.setProperty('--drop-y', `-${dropDistance * 100}%`);
            targetCell.firstChild.style.animationDelay = (((ROWS - 1 - r) * 22) + ((c % 3) * 12)) + 'ms';
            targetCell.firstChild.classList.add('gravity-slide');
          }
        }
      }
    }
  }

  playSound('drop');
  drawBoard();
  await wait(140);

  // শুধুমাত্র বোর্ডের একদম নিচের সারি (r === ROWS - 1) থেকে গ্লাস বের হয়ে স্কোরবোর্ডে যাওয়া
  if (missionType === 'juice') {
    let collectedAny = false;
    for (let c = 0; c < COLS; c++) {
      if (grid[ROWS - 1][c] === 88) {
        const cell = boardEl.children[(ROWS - 1) * COLS + c];
        if (typeof flyToTarget === 'function') flyToTarget(cell, 88);
        grid[ROWS - 1][c] = Math.floor(Math.random() * activeTypes);
        if (frostLeft > 0) frostLeft--;
        score += 200;
        collectedAny = true;
      }
    }
    if (collectedAny) {
      drawBoard();
      updUI();
      await wait(120);
      await runM({ matches: [], newSpecials: [] }, combo);
      return;
    }
  }

  const nxt = findM();
  if (nxt.matches.length > 0) {
    await runM(nxt, combo + 1);
  } else if (!hasValidMove()) {
    ensureValidMove();
    drawBoard();
  }
}
// ============================================================
// PART 3: ভিজ্যুয়াল ইফেক্ট, রকেট/লেজার, বুস্টার, উইন-লুজ, ম্যাপ ও শপ
// ============================================================

// ১. টার্গেট আইটেম (ফল, স্টিকার বা SVG গ্লাস) বাউন্স করে স্কোরবোর্ডে উড়ে যাওয়া
function flyToTarget(cell, itemVal) {
  const targetBox = document.getElementById('mission-icon-badge') || document.getElementById('target');
  if (!cell || !targetBox) return;

  const s = cell.getBoundingClientRect();
  const d = targetBox.getBoundingClientRect();
  if (!s.width || !d.width) return;

  const sx = s.left + s.width / 2, sy = s.top + s.height / 2;
  const ex = d.left + d.width / 2, ey = d.top + d.height / 2;

  const fly = document.createElement('div');
  fly.style.cssText = `position:fixed;left:${sx}px;top:${sy}px;width:40px;height:40px;z-index:10015;pointer-events:none;display:flex;align-items:center;justify-content:center;font-size:30px;transform:translate(-50%,-50%);`;

  if (itemVal === 88) {
    fly.innerHTML = GLASS_SVG_INNER;
  } else if (typeof itemVal === 'string') {
    fly.textContent = itemVal;
  } else if (RAW_FRUITS[itemVal]) {
    fly.innerHTML = `<img src="${RAW_FRUITS[itemVal]}" style="width:100%;height:100%;object-fit:contain;">`;
  }

  document.body.appendChild(fly);
  const cx = (sx + ex) / 2 + (sx > ex ? 40 : -40);
  const cy = (sy + ey) / 2;

  fly.animate([
    { transform: 'translate(-50%, -50%) scale(1)', offset: 0 },
    { transform: 'translate(-50%, calc(-50% + 28px)) scale(1.18)', offset: 0.25 },
    { transform: `translate(calc(-50% + ${cx - sx}px), calc(-50% + ${cy - sy}px)) scale(1.05)`, offset: 0.65 },
    { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(0.85)`, offset: 1 }
  ], { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).onfinish = () => {
    fly.remove();
    playSound('collectTop');
  };
}

// ২. ফল ফাটার স্প্ল্যাটার, স্টার ও ভাসমান স্কোর ইফেক্ট
function blastFX(cell, fIdx, pts = 10) {
  if (!cell) return;
  const r = cell.getBoundingClientRect();
  if (!r.width) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const cols = ['#ff2a4b', '#ffa500', '#1e90ff', '#7cfc00'];
  const col = cols[fIdx] || '#d99b66';

  for (let i = 0; i < 8; i++) {
    const p = document.createElement('div');
    const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
    const d = 24 + Math.random() * 24;
    p.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:7px;height:7px;border-radius:${fIdx >= 0 ? '50%' : '2px'};background:${col};pointer-events:none;z-index:9999;`;
    document.body.appendChild(p);
    p.animate([
      { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 14}px)) scale(0.2)`, opacity: 0 }
    ], { duration: 340, easing: 'ease-out' }).onfinish = () => p.remove();
  }

  const tx = document.createElement('div');
  tx.textContent = pts;
  tx.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;color:#fff;font-weight:900;font-size:15px;-webkit-text-stroke:1px #b91c1c;text-shadow:0 2px 3px rgba(0,0,0,0.6);pointer-events:none;z-index:10000;`;
  document.body.appendChild(tx);
  tx.animate([
    { transform: 'translate(-50%,-50%) scale(0.7)', opacity: 1 },
    { transform: 'translate(-50%,-160%) scale(1.15)', opacity: 0 }
  ], { duration: 520, easing: 'ease-out' }).onfinish = () => tx.remove();
}

// ৩. চিপস প্যাকেট ক্রস লেজার ও সুপার ব্লাস্ট বজ্রপাত রশ্মি
function playChipsBagBlast(cellEl) {
  if (!cellEl || !boardEl) return;
  const cRect = cellEl.getBoundingClientRect();
  const bRect = boardEl.getBoundingClientRect();
  if (!cRect.width || !bRect.width) return;

  const cx = cRect.left + cRect.width / 2;
  const cy = cRect.top + cRect.height / 2;

  const vBeam = document.createElement('div');
  vBeam.className = 'chips-beam-v';
  vBeam.style.left = (cx - 23) + 'px';
  vBeam.style.top = (bRect.top - 15) + 'px';
  vBeam.style.height = (bRect.height + 30) + 'px';

  const hBeam = document.createElement('div');
  hBeam.className = 'chips-beam-h';
  hBeam.style.left = (bRect.left - 15) + 'px';
  hBeam.style.top = (cy - 23) + 'px';
  hBeam.style.width = (bRect.width + 30) + 'px';

  document.body.append(vBeam, hBeam);
  setTimeout(() => { vBeam.remove(); hBeam.remove(); }, 950);
}

function triggerLaserBeam(cell, horiz) {
  if (!cell) return;
  const r = cell.getBoundingClientRect();
  const beam = document.createElement('div');
  beam.className = horiz ? 'laser-beam-h' : 'laser-beam-v';
  if (horiz) beam.style.top = (r.top + r.height / 2) + 'px';
  else beam.style.left = (r.left + r.width / 2) + 'px';
  document.body.appendChild(beam);
  setTimeout(() => beam.remove(), 350);
}

function drawLaserRay(fromEl, toEl) {
  const r1 = fromEl.getBoundingClientRect(), r2 = toEl.getBoundingClientRect();
  if (!r1.width || !r2.width) return { extinguish: () => {} };

  const x1 = r1.left + r1.width / 2, y1 = r1.top + r1.height / 2;
  const x2 = r2.left + r2.width / 2, y2 = r2.top + r2.height / 2;
  const cols = ['#38bdf8', '#a855f7', '#00e5ff', '#f472b6', '#60a5fa'];
  const col = cols[Math.floor(Math.random() * cols.length)];

  const buildTree = () => {
    let glow = '', core = '';
    const steps = 8, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    let pts = [{ x: x1, y: y1 }], drift = 0;
    for (let i = 1; i < steps; i++) {
      const t = i / steps, env = Math.sin(t * Math.PI);
      drift = drift * 0.5 + (Math.random() - 0.5) * 16;
      pts.push({ x: x1 + dx * t + nx * drift * env, y: y1 + dy * t + ny * drift * env });
    }
    pts.push({ x: x2, y: y2 });
    const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    glow += `<path d="${d}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" opacity="0.6"/>`;
    core += `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.95"/>`;
    return glow + core;
  };

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
  box.innerHTML = `<svg width="100%" height="100%" style="display:block;overflow:visible;"><g class="lt-1">${buildTree()}</g><g class="lt-2" style="display:none;">${buildTree()}</g></svg>`;
  document.body.appendChild(box);

  const g1 = box.querySelector('.lt-1'), g2 = box.querySelector('.lt-2');
  let toggle = false;
  const iv = setInterval(() => {
    toggle = !toggle;
    if (g1 && g2) { g1.style.display = toggle ? 'none' : 'inline'; g2.style.display = toggle ? 'inline' : 'none'; }
  }, 70);

  return { extinguish: () => { clearInterval(iv); box.remove(); } };
}

// ৪. রকেটের ৩৬০° চক্কর ও সাদা ধোঁয়া ছেড়ে টার্গেটে আঘাত
function flyRkt(c1, c2) {
  playSound('rocket');
  return new Promise(ok => {
    if (!c1 || !c2) return ok();
    const a = c1.getBoundingClientRect(), b = c2.getBoundingClientRect();
    const sx = a.left + a.width / 2, sy = a.top + a.height / 2;
    const ex = b.left + b.width / 2, ey = b.top + b.height / 2;

    const loopCenterX = sx + (ex > sx ? 15 : -15);
    const loopCenterY = Math.min(sy, ey) - 65;
    const radius = 38;

    const rkWrap = document.createElement('div');
    rkWrap.style.cssText = `position:fixed;left:0;top:0;width:${a.width * 1.3}px;height:${a.height * 1.3}px;z-index:10005;pointer-events:none;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 8px 14px rgba(0,0,0,0.55));`;
    const rkImg = document.createElement('img');
    rkImg.src = SP_IMGS[4] || 'Roket blast.PNG';
    rkImg.style.cssText = 'width:100%;height:100%;object-fit:contain;';
    rkWrap.appendChild(rkImg);
    document.body.appendChild(rkWrap);

    function spawnSmoke(px, py) {
      const smoke = document.createElement('div');
      const size = Math.random() * 14 + 14;
      smoke.style.cssText = `position:fixed;left:${px}px;top:${py}px;width:${size}px;height:${size}px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,0.95) 35%,rgba(240,245,255,0) 100%);z-index:10003;pointer-events:none;`;
      document.body.appendChild(smoke);
      smoke.animate([
        { transform: 'translate(-50%, -50%) scale(0.55)', opacity: 0.9 },
        { transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 16}px), calc(-50% + ${(Math.random() - 0.5) * 16}px)) scale(2.0)`, opacity: 0 }
      ], { duration: 500, easing: 'ease-out' }).onfinish = () => smoke.remove();
    }

    const totalDuration = 900, startTime = performance.now();
    let lastSmoke = 0;
    const loopStartX = loopCenterX, loopStartY = loopCenterY + radius;

    function tick(now) {
      const t = Math.min(1, (now - startTime) / totalDuration);
      let curX = sx, curY = sy, curDeg = 0, curScale = 1;

      if (t < 0.22) {
        const p = t / 0.22, ease = 1 - Math.pow(1 - p, 2);
        curX = sx + (loopStartX - sx) * ease;
        curY = sy + (loopStartY - sy) * ease;
        curDeg = Math.atan2(loopStartY - sy, loopStartX - sx) * 180 / Math.PI + 45;
        curScale = 1 + 0.3 * ease;
      } else if (t < 0.72) {
        const p = (t - 0.22) / 0.50;
        const theta = Math.PI / 2 - p * Math.PI * 2;
        curX = loopCenterX + Math.cos(theta) * radius;
        curY = loopCenterY + Math.sin(theta) * radius;
        curDeg = (theta - Math.PI / 2) * 180 / Math.PI + 45;
        curScale = 1.35;
      } else {
        const p = (t - 0.72) / 0.28, ease = p * p;
        curX = loopStartX + (ex - loopStartX) * ease;
        curY = loopStartY + (ey - loopStartY) * ease;
        curDeg = Math.atan2(ey - loopStartY, ex - loopStartX) * 180 / Math.PI + 45;
        curScale = 1.35 - 0.15 * ease;
      }

      rkWrap.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%) scale(${curScale}) rotate(${curDeg}deg)`;
      if (now - lastSmoke > 25) { spawnSmoke(curX, curY); lastSmoke = now; }

      if (t < 1) requestAnimationFrame(tick);
      else { rkWrap.remove(); ok(); }
    }
    requestAnimationFrame(tick);
  });
}

// ৫. লেভেল শেষ (Win / Out of Moves) ও বোনাস ঘূর্ণিঝড়
async function checkEnd() {
  if (frostLeft <= 0) {
    isBonusRunning = true;
    busy = true;
    try {
      await wait(280);
      const remMoves = moves;
      while (moves > 0) {
        moves--; score += 250; updUI();
        await wait(50);
      }

      if (remMoves > 0 && boardEl) {
        const core = document.createElement('div');
        core.className = 'vortex-core';
        core.innerHTML = `<img src="${SP_IMGS[3]}">`;
        boardEl.style.position = 'relative';
        boardEl.appendChild(core);
        playSound('bomb');
        await wait(300);

        const cellW = boardEl.clientWidth / COLS;
        const fSize = cellW * 0.85;

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (grid[r][c] >= 0 && grid[r][c] < activeTypes) {
              const cell = boardEl.children[r * COLS + c];
              const img = cell?.querySelector('img');
              if (img) {
                const relX = (c - 3) * cellW, relY = (r - 3) * cellW;
                const r0 = Math.hypot(relX, relY), a0 = Math.atan2(relY, relX);
                const flyer = document.createElement('img');
                flyer.src = img.src;
                flyer.style.cssText = `position:absolute;left:${(boardEl.clientWidth - fSize) / 2}px;top:${(boardEl.clientHeight - fSize) / 2}px;width:${fSize}px;height:${fSize}px;object-fit:contain;z-index:61;pointer-events:none;`;
                boardEl.appendChild(flyer);

                const frames = [];
                for (let s = 0; s <= 10; s++) {
                  const p = s / 10, curR = r0 * (1 - p), curA = a0 - p * Math.PI * 2;
                  frames.push({ transform: `translate(${Math.cos(curA) * curR}px, ${Math.sin(curA) * curR}px) rotate(${-p * 540}deg) scale(${1 - p * 0.85})`, opacity: 1 - p * 0.8 });
                }
                flyer.animate(frames, { duration: 750, easing: 'ease-in-out' }).onfinish = () => flyer.remove();
              }
              grid[r][c] = -1; specials[r][c] = 0;
              if (cell?.firstChild) { cell.firstChild.innerHTML = ''; cell.firstChild.dataset.k = ''; }
              score += 50; updUI();
              await wait(25);
            }
          }
        }
        await wait(650);
        core.classList.add('vortex-vanish');
        const star = document.createElement('div');
        star.className = 'magic-vanish-star';
        boardEl.appendChild(star);
        playSound('star');
        await wait(600);
        star.remove(); core.remove();
      }

      if (selLvl >= unlockedLvl) unlockedLvl = selLvl + 1;
      levelStars[selLvl] = 3;
      coins += 25; gold += 25;
      saveGame();
      playSound('win');

      showEndCard(true);
    } finally {
      isBonusRunning = false;
      busy = false;
    }
  } else if (moves <= 0) {
    showEndCard(false);
  }
}

function showEndCard(isWin) {
  let box = document.getElementById('custom-win-card');
  if (!box) {
    box = document.createElement('div');
    box.id = 'custom-win-card';
    box.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:99999;';
    document.body.appendChild(box);
  }
  box.style.display = 'flex';
  if (isWin) {
    box.innerHTML = `
      <div style="background:linear-gradient(180deg,#fff8e7,#f3d9a4);border:5px solid #8b5a2b;border-radius:24px;padding:26px 22px;width:82%;max-width:320px;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,0.5);">
        <h2 style="margin:0 0 8px;color:#5c3310;font-size:26px;">Level ${selLvl} Complete!</h2>
        <div style="font-size:34px;margin:8px 0;">⭐⭐⭐</div>
        <div style="font-size:18px;font-weight:bold;color:#7c4a1e;margin-bottom:18px;">Score: ${score.toLocaleString()}</div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="btn-go-map" style="flex:1;padding:12px;border:none;border-radius:14px;background:#e67e22;color:#fff;font-size:16px;font-weight:bold;box-shadow:0 4px 0 #a05212;">Map</button>
          <button id="btn-next-lvl" style="flex:1.4;padding:12px;border:none;border-radius:14px;background:#2ecc71;color:#fff;font-size:16px;font-weight:bold;box-shadow:0 4px 0 #1e8449;">Next Level ▶</button>
        </div>
      </div>`;
    document.getElementById('btn-go-map').onclick = () => { box.style.display = 'none'; goHome(); };
    document.getElementById('btn-next-lvl').onclick = () => { box.style.display = 'none'; startLevel(selLvl + 1); };
  } else {
    box.innerHTML = `
      <div style="background:linear-gradient(180deg,#fff8e7,#f3d9a4);border:5px solid #8b5a2b;border-radius:24px;padding:26px 22px;width:82%;max-width:320px;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,0.5);">
        <h2 style="margin:0 0 8px;color:#c0392b;font-size:24px;">Out of Moves!</h2>
        <p style="color:#5c3310;margin:8px 0 18px;">আবার চেষ্টা করবেন?</p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="btn-lose-map" style="flex:1;padding:12px;border:none;border-radius:14px;background:#e67e22;color:#fff;font-size:16px;font-weight:bold;">Map</button>
          <button id="btn-retry-lvl" style="flex:1.4;padding:12px;border:none;border-radius:14px;background:#3498db;color:#fff;font-size:16px;font-weight:bold;">Retry ↻</button>
        </div>
      </div>`;
    document.getElementById('btn-lose-map').onclick = () => { box.style.display = 'none'; goHome(); };
    document.getElementById('btn-retry-lvl').onclick = () => { box.style.display = 'none'; startLevel(selLvl); };
  }
}

// ৬. নিচের ৪টি বুস্টার (কাঁচি, আপ-ডাউন রকেট, লেফট-রাইট রকেট, শাফল)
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
  if (gear && !gear.dataset.fixed) {
    gear.dataset.fixed = '1';
    gear.onclick = e => { e.stopPropagation(); playSound('click'); openWoodSettings(); };
  }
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
    <div id="bst-${id}" onclick="selectBottomBooster('${id}')" style="position:relative;width:54px;height:54px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe680,#d97706);border:3px solid ${isSelected ? '#38bdf8' : '#fff'};box-shadow:${isSelected ? '0 0 14px #38bdf8,0 4px 8px rgba(0,0,0,0.5)' : '0 4px 8px rgba(0,0,0,0.45)'};display:flex;align-items:center;justify-content:center;cursor:pointer;transform:${isSelected ? 'scale(1.12)' : 'scale(1)'};transition:0.15s;">
      ${innerHtml}
      <span style="position:absolute;right:-4px;bottom:-4px;background:${count > 0 ? '#9333ea' : '#64748b'};border:1.5px solid #fff;color:#fff;font-size:12px;font-weight:900;padding:1px 6px;border-radius:10px;">${count}</span>
    </div>`;

  btnGroup.innerHTML =
    makeBtn('sc', '<span style="font-size:26px;">✂️</span>', b.sc, activeTool === 'scissors') +
    makeBtn('ud', '<img src="Arrow flash up-down.PNG" style="width:40px;height:40px;object-fit:contain;">', b.ud, activeTool === 'updown') +
    makeBtn('lr', '<img src="Arrow flash left-right.PNG" style="width:40px;height:40px;object-fit:contain;">', b.lr, activeTool === 'leftright') +
    makeBtn('rp', '<span style="font-size:26px;">🔄</span>', b.rp, false);
}
setInterval(renderBottomBoosters, 400);

window.selectBottomBooster = function(type) {
  if (busy) return;
  const b = getDailyBoosters();
  if (b[type] <= 0) { alert('⏳ আজকের জন্য এই বুস্টারটি শেষ! আগামীকাল আবার ৩টি পাবেন।'); return; }
  if (type === 'rp') {
    b.rp--; saveDailyBoosters(b);
    shuffleBoard(); activeTool = null;
    return;
  }
  const mapTool = { sc: 'scissors', ud: 'updown', lr: 'leftright' };
  activeTool = (activeTool === mapTool[type]) ? null : mapTool[type];
  renderBottomBoosters();
};

async function shuffleBoard() {
  if (busy || !grid.length) return;
  busy = true;
  try {
    const freeCells = [], freeFruits = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] >= 0 && grid[r][c] < activeTypes && !crates[r]?.[c] && !jelly[r]?.[c] && !cement[r]?.[c] && specials[r][c] === 0) {
          freeCells.push({ r, c }); freeFruits.push(grid[r][c]);
        }
      }
    }
    if (freeCells.length < 3) return;
    playSound('swap');
    for (let i = freeFruits.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [freeFruits[i], freeFruits[j]] = [freeFruits[j], freeFruits[i]];
    }
    freeCells.forEach((pos, idx) => { grid[pos.r][pos.c] = freeFruits[idx]; });
    ensureValidMove();
    drawBoard();
  } finally {
    busy = false;
  }
}

if (boardEl) {
  boardEl.addEventListener('pointerdown', async function(e) {
    if (!activeTool) return;
    const cell = e.target.closest('.cell');
    if (!cell || cell.classList.contains('hole')) return;
    e.stopImmediatePropagation(); e.preventDefault();

    const r = parseInt(cell.dataset.r, 10), c = parseInt(cell.dataset.c, 10);
    const tool = activeTool; activeTool = null;
    const b = getDailyBoosters();
    let matches = [];

    if (tool === 'scissors' && b.sc > 0) { b.sc--; matches.push({ r, c }); }
    else if (tool === 'updown' && b.ud > 0) { b.ud--; for (let rr = 0; rr < ROWS; rr++) if (grid[rr][c] !== -2) matches.push({ r: rr, c }); }
    else if (tool === 'leftright' && b.lr > 0) { b.lr--; for (let cc = 0; cc < COLS; cc++) if (grid[r][cc] !== -2) matches.push({ r, c: cc }); }

    saveDailyBoosters(b);
    if (matches.length > 0) {
      busy = true;
      try {
        if (tool === 'updown') { playSound('rocket'); triggerLaserBeam(cell, false); }
        else if (tool === 'leftright') { playSound('rocket'); triggerLaserBeam(cell, true); }
        await runM({ matches, newSpecials: [] }, 1);
        checkEnd();
      } finally { busy = false; }
    }
  }, true);
}

// ৭. স্নেক ম্যাপ, বটম ট্যাব ও সেটিংস পপ-আপ
function buildSnakeMap() {
  const box = document.getElementById('map-container');
  if (!box) return;
  box.innerHTML = '';

  const mapFiles = { 1: 'Map 1.jpg', 2: 'Map 2.jpg', 3: 'Map 3.jpg', 4: 'Map 4.jpg', 5: 'Map 5.jpg', 6: 'Map 6.jpeg', 7: 'Map 7.jpeg', 8: 'Map 8.jpeg', 9: 'Map 9.jpeg' };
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

  const blocksData = [];
  let currentLvl = 1, epIdx = 1;
  while (currentLvl <= 2000) {
    const imgNum = ((epIdx - 1) % 9) + 1;
    const pts = rawTracks[imgNum].split('|').map(s => { const p = s.split(','); return { x: +p[0], y: +p[1] }; });
    const startLvl = currentLvl, items = [];
    for (let i = 0; i < pts.length && currentLvl <= 2000; i++) {
      items.push({ lvl: currentLvl++, pt: pts[i] });
    }
    const endLvl = currentLvl - 1;
    blocksData.push({ epNum: epIdx++, startLvl, endLvl, imgFile: mapFiles[imgNum], items });
    if (unlockedLvl <= endLvl) break;
  }

  for (let b = blocksData.length - 1; b >= 0; b--) {
    const data = blocksData[b];
    const block = document.createElement('div');
    block.className = 'ep-map-block';
    block.style.backgroundImage = `url("${data.imgFile}")`;

    const sign = document.createElement('div');
    sign.style.cssText = 'position:absolute;top:14px;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,#b87c44,#6b3d17);border:2.5px solid #ffd584;color:#fff;padding:4px 18px;border-radius:16px;font-size:14px;box-shadow:0 4px 0 #3b1e06;z-index:20;white-space:nowrap;';
    sign.textContent = `EPISODE ${data.epNum} (Lv ${data.startLvl}-${data.endLvl})`;
    block.appendChild(sign);

    data.items.forEach(item => {
      const isUnlocked = item.lvl <= unlockedLvl;
      const node = document.createElement('div');
      node.className = 'orchard-node ' + (isUnlocked ? 'unlocked' : 'locked');
      node.style.left = item.pt.x + '%';
      node.style.top = item.pt.y + '%';
      node.innerHTML = (item.lvl < unlockedLvl ? '<div class="orchard-stars">⭐⭐⭐</div>' : '') + `<span>${item.lvl}</span>`;
      node.onclick = () => { if (isUnlocked) askLevel(item.lvl); };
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
    if (unlockedNodes.length > 0) unlockedNodes[unlockedNodes.length - 1].scrollIntoView({ behavior: 'auto', block: 'center' });
    else box.scrollTop = box.scrollHeight;
  }, 150);
}
buildSnakeMap();

function closeEventModal() {
  const m = document.getElementById('ev-modal-overlay');
  if (m) m.style.display = 'none';
}

function openWoodSettings() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  const greenCircle = 'width:62px;height:62px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#86efac,#16a34a);border:3px solid #dcfce7;box-shadow:0 4px 0 #14532d,0 5px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;font-size:28px;color:#fff;cursor:pointer;margin:0 auto 5px auto;position:relative;';
  const slashHtml = '<div style="position:absolute;width:44px;height:4px;background:#14532d;transform:rotate(-45deg);border-radius:2px;"></div>';

  modal.innerHTML = `
    <button class="ev-close-x" onclick="closeEventModal()">✕</button>
    <div class="ev-modal-header">Setting</div>
    <div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:16px 12px;margin:4px 0 12px 0;">
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:16px;">
        <div onclick="toggleSettingOpt('bgm')"><div style="${greenCircle}">🎵${!setBgmOn ? slashHtml : ''}</div><div style="font-size:13px;color:#5c2d00;">BGM</div></div>
        <div onclick="toggleSettingOpt('sfx')"><div style="${greenCircle}">🔊${!setSfxOn ? slashHtml : ''}</div><div style="font-size:13px;color:#5c2d00;">SFX</div></div>
        <div onclick="toggleSettingOpt('push')"><div style="${greenCircle}">🔔${!setPushOn ? slashHtml : ''}</div><div style="font-size:13px;color:#5c2d00;">PUSH</div></div>
        <div onclick="toggleSettingOpt('haptic')"><div style="${greenCircle}">📳${!setHapticOn ? slashHtml : ''}</div><div style="font-size:13px;color:#5c2d00;">HAPTIC</div></div>
      </div>
      <div style="text-align:left;padding-left:6px;"><span onclick="if(confirm('সব প্রোগ্রেস মুছে নতুন করে শুরু করবেন?')){localStorage.clear();location.reload();}" style="color:#92400e;font-size:13px;cursor:pointer;text-decoration:underline;">Reset Progress</span></div>
    </div>`;
  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function toggleSettingOpt(type) {
  if (type === 'bgm') { setBgmOn = !setBgmOn; localStorage.setItem('candy_set_bgm', setBgmOn); syncBgmState(); }
  else if (type === 'sfx') { setSfxOn = !setSfxOn; localStorage.setItem('candy_set_sfx', setSfxOn); }
  else if (type === 'push') { setPushOn = !setPushOn; localStorage.setItem('candy_set_push', setPushOn); }
  else if (type === 'haptic') { setHapticOn = !setHapticOn; localStorage.setItem('candy_set_haptic', setHapticOn); if (setHapticOn && navigator.vibrate) navigator.vibrate(40); }
  openWoodSettings();
}
// ============================================================
// PART 4: শপ, ইভেন্ট, ডেইলি রিওয়ার্ড, পিগি ব্যাংক, ফ্রি কয়েন ও সেভ পপ-আপ
// ============================================================

let shopAdCounts = JSON.parse(localStorage.getItem('candy_shop_ads') || '{}');

function watchAd(amt) {
  const AdMob = window.Capacitor?.Plugins?.AdMob;
  if (AdMob && typeof AdMob.showRewardVideoAd === 'function') {
    AdMob.showRewardVideoAd().catch(() => {});
  }
  if (amt > 0) {
    gold += amt; coins += amt;
    saveGame();
    document.querySelectorAll('.g-val').forEach(e => e.innerText = gold);
  }
}

// ১. নিচের মেনু ট্যাব পরিবর্তন (Shop, Home, Events)
function switchBottomTab(tabName) {
  const shopEl = document.getElementById('shop-screen');
  const eventsEl = document.getElementById('events-screen');
  const sideL = document.querySelector('.side-hud-left');
  const sideR = document.querySelector('.side-hud-right');
  const tabShop = document.getElementById('tab-shop');
  const tabHome = document.getElementById('tab-home');
  const tabEvents = document.getElementById('tab-events');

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

function showLockBubble(cardEl, reqLvl) {
  document.querySelectorAll('.ev-speech-bubble').forEach(b => b.remove());
  const bubble = document.createElement('div');
  bubble.className = 'ev-speech-bubble';
  bubble.innerHTML = 'Unlock at level<br><span style="font-size:17px;color:#b45309;">' + reqLvl + ' and higher</span>';
  cardEl.appendChild(bubble);
  setTimeout(() => { if (bubble) bubble.remove(); }, 2500);
}

function updateEventsStatus() {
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

// ২. Daily Reward পপ-আপ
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
  if (!modal) return;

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
      ? '<button class="btn-ev-open-grey" style="width:100%;padding:10px;font-size:18px;" onclick="alert(\'⏳ আগামীকাল পরের বক্সটি খুলবে!\')">Claimed Today</button>'
      : '<button class="btn-ev-open-green" style="width:100%;padding:10px;font-size:20px;" onclick="collectDailyBox(\'' + todayReward.name + '\')">🎁 Open Box</button>'
    );
  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function collectDailyBox(boosterName) {
  const todayStr = new Date().toDateString();
  let dayCount = parseInt(localStorage.getItem('candy_daily_day') || '1', 10);
  localStorage.setItem('candy_daily_claim', todayStr);
  localStorage.setItem('candy_daily_day', dayCount >= 6 ? 1 : dayCount + 1);
  alert('🎉 অভিনন্দন! আপনি আজকের গিফট বক্স থেকে 1x ' + boosterName + ' বুস্টার পেয়েছেন!');
  claimDailyEventReward();
}

// ৩. Fruits Day (Level 30) এবং Daily Quest (Level 50)
function openSpecialEvent(name, reqLvl) {
  const btns = document.querySelectorAll('.ev-card');
  const targetCard = reqLvl === 30 ? btns[1] : btns[2];
  if (unlockedLvl < reqLvl) {
    if (targetCard) showLockBubble(targetCard, reqLvl);
    return;
  }

  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;

  if (reqLvl === 30) {
    const fruitCount = parseInt(localStorage.getItem('candy_fruits_collected') || '0', 10);
    const todayStr = new Date().toDateString();
    const collectedToday = localStorage.getItem('candy_fruit_daily_date') === todayStr;

    modal.innerHTML =
      '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
      '<div class="ev-modal-header">Fruits Day</div>' +
      '<div style="color:#451a03;font-size:14px;margin-bottom:8px;">Collect 3 fruits daily! 100 fruits = 50 Coins</div>' +
      '<div style="background:#fffbeb;border:2.5px solid #d97706;border-radius:16px;padding:14px;margin-bottom:12px;">' +
        '<div style="display:flex;justify-content:space-around;font-size:48px;margin-bottom:8px;"><span>🍓</span><span>🍊</span><span>🍇</span></div>' +
        '<div style="font-size:18px;color:#b45309;">Collected: <span id="fruit-prog-txt">' + fruitCount + '</span> / 100 🧺</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;">' +
        (collectedToday
          ? '<button class="btn-ev-open-grey" style="flex:1;padding:11px;font-size:17px;" onclick="alert(\'⏳ আজকের ৩টি ফল সংগ্রহ করা হয়েছে! আগামীকাল আবার আসুন।\')">✅ Collected Today</button>'
          : '<button id="fruit-collect-btn" class="btn-ev-open-green" style="flex:1;padding:11px;font-size:19px;" onclick="collectThreeFruits()">🍓 Collect (+3)</button>') +
        '<button class="btn-free-blue" style="width:auto;padding:11px 16px;font-size:15px;" onclick="getFruitAdReward()">🎬 Get</button>' +
      '</div>';
  } else {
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
  if (localStorage.getItem('candy_fruit_daily_date') === todayStr) return;
  localStorage.setItem('candy_fruit_daily_date', todayStr);
  let fruitCount = parseInt(localStorage.getItem('candy_fruits_collected') || '0', 10) + 3;
  if (fruitCount >= 100) {
    fruitCount -= 100; gold += 50; coins += 50; saveGame();
    document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
    alert('🎉 অভিনন্দন! ১০০টি ফল পূর্ণ হয়েছে এবং আপনি ৫০ কয়েন পেয়েছেন!');
  } else {
    alert('🍓 আজকের ৩টি ফল সংগ্রহ হয়েছে! মোট ফল: ' + fruitCount + '/100');
  }
  localStorage.setItem('candy_fruits_collected', fruitCount);
  openSpecialEvent('Fruits Day', 30);
}

function getFruitAdReward() {
  watchAd(0);
  let fruitCount = parseInt(localStorage.getItem('candy_fruits_collected') || '0', 10) + 3;
  if (fruitCount >= 100) {
    fruitCount -= 100; gold += 50; coins += 50; saveGame();
    document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
    alert('🎉 অ্যাড দেখে ১০০টি ফল পূর্ণ হয়েছে! আপনি ৫০ কয়েন পেয়েছেন!');
  } else {
    alert('🎬 অ্যাড দেখার জন্য ধন্যবাদ! বোনাস হিসেবে আরও +3 ফল পেয়েছেন (' + fruitCount + '/100)।');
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

// ৪. Shop স্ক্রিন ও রিওয়ার্ড
function watchShopAdProgress(itemKey, targetAds, rewardCoins, label) {
  watchAd(0);
  shopAdCounts[itemKey] = (shopAdCounts[itemKey] || 0) + 1;
  if (shopAdCounts[itemKey] >= targetAds) {
    shopAdCounts[itemKey] = 0;
    localStorage.setItem('candy_shop_ads', JSON.stringify(shopAdCounts));
    gold += rewardCoins; coins += rewardCoins; saveGame();
    document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
    alert('🎉 অভিনন্দন! ' + targetAds + 'টি অ্যাড পূর্ণ হয়েছে! আপনি ' + label + ' (' + rewardCoins + ' Coins ও বুস্টার) পেয়েছেন!');
  } else {
    localStorage.setItem('candy_shop_ads', JSON.stringify(shopAdCounts));
  }
  const container = document.getElementById('shop-items-container');
  if (container) { container.innerHTML = ''; renderShopItems(); }
}

function claimShopReward(coinsAmt, label) {
  alert('💳 ' + label + ' (' + coinsAmt + ' Coins) কেনার জন্য পেমেন্ট গেটওয়ে প্রস্তুত হচ্ছে। আপাতত পাশের Free (Ads) বাটনে টার্গেট অ্যাড দেখে ফ্রিতে নিন!');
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
      '</div></div>';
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
            '<button class="btn-free-blue" style="padding:7px 12px;" onclick="watchShopAdProgress(\'' + c.key + '\', ' + c.targetAds + ', ' + c.coins + ', \'' + c.coins + ' Coins\')">🎬 Free (' + watched + '/' + c.targetAds + ')</button>') +
      '</div></div>';
  });
  container.innerHTML = html;
}

// ৫. Save Progress, Follow, Beginner Bundle, Free Coins, Piggy Bank ও Gift Box পপ-আপ
function openSaveModal() {
  const savedProvider = localStorage.getItem('candy_linked_provider') || '';
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Save your progress</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:18px;margin:6px 0 14px 0;"><img src="Save 2.png" alt="Save" style="width:84px;height:84px;object-fit:contain;"></div>' +
    '<div style="color:#ffffff;font-size:15px;line-height:1.4;text-shadow:0 2px 2px #3b1e06;margin-bottom:16px;">Sign in to save your progress and continue playing on any device!</div>' +
    (savedProvider ? '<div style="background:#16a34a;color:#fff;padding:10px;border-radius:14px;border:2px solid #bbf7d0;margin-bottom:12px;font-size:14px;">✅ Linked with ' + savedProvider + ' (Level ' + unlockedLvl + ')</div>' : '') +
    '<button onclick="linkGameAccount(\'Google\')" style="width:100%;padding:12px 16px;background:#ffffff;color:#1f2937;border:2.5px solid #e5e7eb;border-radius:28px;font-size:17px;margin-bottom:12px;font-weight:bold;">Sign in with Google</button>' +
    '<button onclick="linkGameAccount(\'Facebook\')" style="width:100%;padding:12px 16px;background:#1877F2;color:#ffffff;border:2.5px solid #93c5fd;border-radius:28px;font-size:17px;font-weight:bold;">Sign in with Facebook</button>';
  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function linkGameAccount(provider) {
  localStorage.setItem('candy_linked_provider', provider);
  saveGame();
  window.open(provider === 'Google' ? 'https://google.com' : 'https://facebook.com', '_blank');
  openSaveModal();
}

function openFollowModal() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Follow Us</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:14px;margin:6px 0 14px 0;"><img src="Follow .png" alt="Follow" style="width:78px;height:78px;object-fit:contain;"><div style="color:#5c2d00;font-size:14px;margin-top:6px;">আমাদের অফিসিয়াল চ্যানেল ও পেজে যুক্ত থাকুন!</div></div>' +
    '<a href="https://t.me" target="_blank" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:#0284c7;color:#fff;text-decoration:none;border-radius:26px;padding:12px;font-size:17px;margin-bottom:10px;">✈️ Telegram Channel</a>' +
    '<a href="https://facebook.com" target="_blank" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:#1d4ed8;color:#fff;text-decoration:none;border-radius:26px;padding:12px;font-size:17px;margin-bottom:10px;">📘 Facebook Page</a>' +
    '<a href="https://youtube.com" target="_blank" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:#dc2626;color:#fff;text-decoration:none;border-radius:26px;padding:12px;font-size:17px;">▶️ YouTube Channel</a>';
  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function openBeginnerModal() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  const watched = shopAdCounts['b_beg'] || 0;
  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div style="background:linear-gradient(180deg,#fce7f3,#f9a8d4);border:4px solid #f472b6;border-radius:20px;padding:14px 12px 16px 12px;position:relative;overflow:hidden;">' +
      '<div style="font-size:23px;color:#6b21a8;margin-bottom:6px;">Beginner\'s Bundle</div>' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:8px;"><img src="Coin.png" style="width:58px;height:58px;object-fit:contain;"><div><div style="text-decoration:line-through;color:#dc2626;font-size:16px;">70</div><div style="font-size:30px;color:#451a03;">145</div></div></div>' +
      '<div style="display:flex;gap:8px;"><button class="btn-buy-green" style="flex:1;font-size:20px;padding:10px;" onclick="claimShopReward(145, \'Beginner\\\'s Bundle\')">$1.99</button>' +
      '<button class="btn-free-blue" style="flex:1;font-size:14px;padding:10px;" onclick="watchShopAdProgress(\'b_beg\', 50, 145, \'Beginner\\\'s Bundle\'); openBeginnerModal();">🎬 Free (' + watched + '/50)</button></div>' +
    '</div>';
  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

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
      '<img src="Coin.png" style="width:110px;height:85px;object-fit:contain;"><div style="font-size:28px;color:#b45309;">+8</div>' +
      '<div style="font-size:13px;color:#5c2d00;">Receive 8 extra coins & 3 bonus boosters - 3 times a day!</div>' +
    '</div>' +
    (dailyAdData.count >= 3
      ? '<button class="btn-ev-open-grey" style="width:100%;padding:12px;font-size:18px;" onclick="alert(\'⏳ আজকের ৩টি ফ্রি অ্যাড নেওয়া শেষ!\')">✅ Watch AD (3/3)</button>'
      : '<button class="btn-free-blue" style="width:100%;padding:12px;font-size:19px;" onclick="claimDailyFreeCoinAd()">🎬 Watch AD (' + dailyAdData.count + '/3)</button>');
  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function claimDailyFreeCoinAd() {
  const todayStr = new Date().toDateString();
  let dailyAdData = JSON.parse(localStorage.getItem('candy_free_coin_ads') || '{"date":"","count":0}');
  if (dailyAdData.date !== todayStr) dailyAdData = { date: todayStr, count: 0 };
  if (dailyAdData.count >= 3) return;
  watchAd(8);
  dailyAdData.count += 1;
  localStorage.setItem('candy_free_coin_ads', JSON.stringify(dailyAdData));
  alert('🎉 অভিনন্দন! আপনি +8 Coins এবং ৩টি বোনাস বুস্টার পেয়েছেন!');
  openFreeCoinsModal();
}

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
      '<div style="display:inline-flex;align-items:center;gap:6px;background:#78350f;color:#fff;padding:4px 16px;border-radius:16px;font-size:18px;"><img src="Coin bar.PNG" style="width:22px;height:22px;"> <span>' + piggyCoins + '</span></div>' +
      '<div><img src="Piggy coin.png" style="width:125px;height:110px;object-fit:contain;"></div>' +
      '<div style="background:#78350f;border-radius:12px;padding:3px;margin:8px 0;"><div style="width:' + pct + '%;height:14px;background:linear-gradient(90deg,#84cc16,#22c55e);border-radius:8px;"></div></div>' +
      '<div style="font-size:13px;color:#5c2d00;">Watch 150 ads to break for FREE, or buy anytime!</div>' +
    '</div>' +
    '<div style="display:flex;gap:8px;"><button class="btn-buy-green" style="flex:1;font-size:20px;padding:10px;" onclick="alert(\'💳 পেমেন্ট গেটওয়ে প্রস্তুত হচ্ছে!\')">$4.99</button>' +
    '<button class="btn-free-blue" style="flex:1;font-size:14px;padding:10px;" onclick="breakPiggyWithAd()">🎬 Free (' + piggyAds + '/150)</button></div>';
  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function breakPiggyWithAd() {
  const piggyCoins = parseInt(localStorage.getItem('candy_piggy_coins') || '418', 10);
  if (piggyCoins < 200) { alert('🔒 পিগি ব্যাংক ভাঙাতে কমপক্ষে ২০০ কয়েন জমা হতে হবে!'); return; }
  watchAd(0);
  let piggyAds = parseInt(localStorage.getItem('candy_piggy_ads') || '0', 10) + 1;
  if (piggyAds >= 150) {
    localStorage.setItem('candy_piggy_ads', '0');
    localStorage.setItem('candy_piggy_coins', '0');
    gold += piggyCoins; coins += piggyCoins; saveGame();
    document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
    alert('🐷🎉 অভিনন্দন! ১৫০টি অ্যাড পূর্ণ হয়েছে এবং আপনি পিগি ব্যাংক থেকে ' + piggyCoins + ' Coins সংগ্রহ করেছেন!');
    closeEventModal();
  } else {
    localStorage.setItem('candy_piggy_ads', piggyAds);
    openPiggyModal();
  }
}

function openGiftBoxModal() {
  const modal = document.getElementById('ev-modal-content');
  if (!modal) return;
  const todayStr = new Date().toDateString();
  const claimedToday = localStorage.getItem('candy_gift_box_date') === todayStr;

  modal.innerHTML =
    '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
    '<div class="ev-modal-header">Daily Gift Box</div>' +
    '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:14px 12px;margin:6px 0 14px 0;">' +
      '<img src="Gift.png" alt="Gift" style="width:82px;height:82px;object-fit:contain;margin-bottom:6px;">' +
      '<div style="font-size:14px;color:#5c2d00;margin-bottom:10px;">Watch 1 short ad to claim 1 random Booster daily!</div>' +
    '</div>' +
    (claimedToday
      ? '<button class="btn-ev-open-grey" style="width:100%;padding:12px;font-size:18px;" onclick="alert(\'⏳ আজকের গিফট বক্স নেওয়া হয়ে গেছে!\')">✅ Claimed Today</button>'
      : '<button class="btn-ev-open-green" style="width:100%;padding:12px;font-size:20px;" onclick="claimDailyBoosterGift()">🎬 Claim (Watch Ad)</button>');
  document.getElementById('ev-modal-overlay').style.display = 'flex';
}

function claimDailyBoosterGift() {
  const todayStr = new Date().toDateString();
  if (localStorage.getItem('candy_gift_box_date') === todayStr) return;
  watchAd(0);
  const allBoosters = ['✂️ Scissors', '🚀 Rocket', '💣 Bomb', '🍟 Chips Packet', '🔄 Repeat', '🌈 5-Color Super Booster'];
  const won = allBoosters[Math.floor(Math.random() * allBoosters.length)];
  localStorage.setItem('candy_gift_box_date', todayStr);
  alert('🎁🎉 অভিনন্দন! আপনি গিফট বক্স থেকে 1x ' + won + ' জিতেছেন!');
  openGiftBoxModal();
}
// === ৪টি বুস্টারের সম্পূর্ণ ভিজ্যুয়াল ইফেক্ট (রকেট, বম্ব, ৫-কালার ও চিপস ব্লাস্ট) ===
(function() {
  // ১. বম্ব ব্লাস্ট ইফেক্ট (আগুনের ঝলক, শকওয়েভ রিং, স্ফুলিঙ্গ ও বোর্ড শেক)
  window.playBombBlast = function(cellEl) {
    if (!cellEl) return;
    const r = cellEl.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;

    // বোর্ডে হালকা কাঁপুনি (Screen Shake)
    if (boardEl) {
      boardEl.animate([
        { transform: 'translate(0, 0)' },
        { transform: 'translate(-5px, 4px)' },
        { transform: 'translate(5px, -4px)' },
        { transform: 'translate(-3px, -2px)' },
        { transform: 'translate(0, 0)' }
      ], { duration: 280 });
    }

    // কেন্দ্রের উজ্জ্বল আগুনের গোলক (Fire Flash)
    const core = document.createElement('div');
    core.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:95px;height:95px;border-radius:50%;background:radial-gradient(circle,#ffffff 15%,#fde047 45%,#f97316 75%,transparent 100%);transform:translate(-50%,-50%) scale(0.3);pointer-events:none;z-index:10008;box-shadow:0 0 25px #f97316;`;
    document.body.appendChild(core);
    core.animate([
      { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 1 },
      { transform: 'translate(-50%,-50%) scale(1.55)', opacity: 0.9, offset: 0.5 },
      { transform: 'translate(-50%,-50%) scale(1.9)', opacity: 0 }
    ], { duration: 420, easing: 'ease-out' }).onfinish = () => core.remove();

    // ছড়িয়ে পড়া শকওয়েভ রিং (Shockwave Ring)
    const ring = document.createElement('div');
    ring.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:110px;height:110px;border-radius:50%;border:5px solid #fde047;box-shadow:0 0 18px #ef4444,inset 0 0 14px #fde047;transform:translate(-50%,-50%) scale(0.2);pointer-events:none;z-index:10007;`;
    document.body.appendChild(ring);
    ring.animate([
      { transform: 'translate(-50%,-50%) scale(0.2)', opacity: 1 },
      { transform: 'translate(-50%,-50%) scale(1.7)', opacity: 0 }
    ], { duration: 450, easing: 'cubic-bezier(0.22,1,0.36,1)' }).onfinish = () => ring.remove();

    // চারদিকে ছিটকে পড়া ১২টি আগুনের স্ফুলিঙ্গ
    for (let i = 0; i < 12; i++) {
      const spk = document.createElement('div');
      const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const dist = 45 + Math.random() * 35;
      spk.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:9px;height:9px;border-radius:50%;background:${i % 2 === 0 ? '#fde047' : '#ff2a4b'};box-shadow:0 0 8px #fde047;pointer-events:none;z-index:10009;`;
      document.body.appendChild(spk);
      spk.animate([
        { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(0.2)`, opacity: 0 }
      ], { duration: 420, easing: 'ease-out' }).onfinish = () => spk.remove();
    }
  };

  // মূল blastFX কে আপগ্রেড করা (ফলের আসল টুকরো + ঝিলিমিলি তারা + বম্ব চেক)
  const _baseBlastFX = typeof blastFX === 'function' ? blastFX : null;
  window.blastFX = function(cell, fIdx, pts = 10) {
    if (!cell) return;
    const imgSrc = cell.querySelector('img')?.src || '';
    if (imgSrc.includes('Bomb')) {
      window.playBombBlast(cell);
    }
    if (_baseBlastFX) _baseBlastFX(cell, fIdx, pts);

    const rect = cell.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    for (let i = 0; i < 6; i++) {
      const star = document.createElement('div');
      star.className = 'sparkle-star';
      star.textContent = i % 2 === 0 ? '✦' : '✨';
      star.style.left = cx + 'px'; star.style.top = cy + 'px';
      star.style.fontSize = (Math.random() * 8 + 12) + 'px';
      const ang = Math.random() * Math.PI * 2, dist = Math.random() * 45 + 15;
      star.style.setProperty('--tx', (Math.cos(ang) * dist) + 'px');
      star.style.setProperty('--ty', (Math.sin(ang) * dist) + 'px');
      document.body.appendChild(star);
      setTimeout(() => star.remove(), 700);
    }
  };

  // ২. চিপস ব্লাস্ট ইফেক্ট (ক্রস আলোর রশ্মি + সাদা-গোলাপি গ্লো)
  window.playChipsBagBlast = function(cellEl) {
    if (!cellEl || !boardEl) return;
    const cRect = cellEl.getBoundingClientRect();
    const bRect = boardEl.getBoundingClientRect();
    if (!cRect.width || !bRect.width) return;

    const cx = cRect.left + cRect.width / 2, cy = cRect.top + cRect.height / 2;

    const vBeam = document.createElement('div');
    vBeam.className = 'chips-beam-v';
    vBeam.style.left = (cx - 23) + 'px';
    vBeam.style.top = (bRect.top - 15) + 'px';
    vBeam.style.height = (bRect.height + 30) + 'px';

    const hBeam = document.createElement('div');
    hBeam.className = 'chips-beam-h';
    hBeam.style.left = (bRect.left - 15) + 'px';
    hBeam.style.top = (cy - 23) + 'px';
    hBeam.style.width = (bRect.width + 30) + 'px';

    const centerFlash = document.createElement('div');
    centerFlash.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:75px;height:75px;border-radius:50%;background:radial-gradient(circle,#fff 20%,#38bdf8 60%,transparent 100%);transform:translate(-50%,-50%);pointer-events:none;z-index:10009;`;
    centerFlash.animate([
      { transform: 'translate(-50%,-50%) scale(0.4)', opacity: 1 },
      { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }
    ], { duration: 400 }).onfinish = () => centerFlash.remove();

    document.body.append(vBeam, hBeam, centerFlash);
    setTimeout(() => { vBeam.remove(); hBeam.remove(); }, 950);
  };

  // ৩. রকেট ব্লাস্ট ইফেক্ট (৩৬০° চক্কর + ঘন সাদা ধোঁয়া + টার্গেটে আছড়ে পড়ে ঝলকানি)
  window.flyRkt = function(c1, c2) {
    playSound('rocket');
    return new Promise(ok => {
      if (!c1 || !c2) return ok();
      const a = c1.getBoundingClientRect(), b = c2.getBoundingClientRect();
      const sx = a.left + a.width / 2, sy = a.top + a.height / 2;
      const ex = b.left + b.width / 2, ey = b.top + b.height / 2;

      const loopCenterX = sx + (ex > sx ? 15 : -15);
      const loopCenterY = Math.min(sy, ey) - 65;
      const radius = 38;

      const rkWrap = document.createElement('div');
      rkWrap.style.cssText = `position:fixed;left:0;top:0;width:${a.width * 1.35}px;height:${a.height * 1.35}px;z-index:10005;pointer-events:none;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 8px 14px rgba(0,0,0,0.55));`;
      const rkImg = document.createElement('img');
      rkImg.src = SP_IMGS[4] || 'Roket blast.PNG';
      rkImg.style.cssText = 'width:100%;height:100%;object-fit:contain;';
      rkWrap.appendChild(rkImg);
      document.body.appendChild(rkWrap);

      function spawnWhiteSmoke(px, py) {
        for (let i = 0; i < 2; i++) {
          const smoke = document.createElement('div');
          const size = Math.random() * 14 + 14;
          const ox = (Math.random() - 0.5) * 12, oy = (Math.random() - 0.5) * 12;
          smoke.style.cssText = `position:fixed;left:${px + ox}px;top:${py + oy}px;width:${size}px;height:${size}px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,0.98) 35%,rgba(240,245,255,0.8) 70%,rgba(255,255,255,0) 100%);box-shadow:0 0 8px rgba(255,255,255,0.9);z-index:10003;pointer-events:none;`;
          document.body.appendChild(smoke);
          smoke.animate([
            { transform: 'translate(-50%, -50%) scale(0.55)', opacity: 0.95 },
            { transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 16}px), calc(-50% + ${(Math.random() - 0.5) * 16}px)) scale(2.0)`, opacity: 0 }
          ], { duration: 550, easing: 'ease-out' }).onfinish = () => smoke.remove();
        }
      }

      const totalDuration = 950, startTime = performance.now();
      let lastSmoke = 0;
      const loopStartX = loopCenterX, loopStartY = loopCenterY + radius;

      function tick(now) {
        const t = Math.min(1, (now - startTime) / totalDuration);
        let curX = sx, curY = sy, curDeg = 0, curScale = 1;

        if (t < 0.22) {
          const p = t / 0.22, ease = 1 - Math.pow(1 - p, 2);
          curX = sx + (loopStartX - sx) * ease;
          curY = sy + (loopStartY - sy) * ease;
          curDeg = Math.atan2(loopStartY - sy, loopStartX - sx) * 180 / Math.PI + 45;
          curScale = 1 + 0.35 * ease;
        } else if (t < 0.72) {
          const p = (t - 0.22) / 0.50;
          const theta = Math.PI / 2 - p * Math.PI * 2;
          curX = loopCenterX + Math.cos(theta) * radius;
          curY = loopCenterY + Math.sin(theta) * radius;
          curDeg = (theta - Math.PI / 2) * 180 / Math.PI + 45;
          curScale = 1.4;
        } else {
          const p = (t - 0.72) / 0.28, ease = p * p;
          curX = loopStartX + (ex - loopStartX) * ease;
          curY = loopStartY + (ey - loopStartY) * ease;
          curDeg = Math.atan2(ey - loopStartY, ex - loopStartX) * 180 / Math.PI + 45;
          curScale = 1.4 - 0.15 * ease;
        }

        rkWrap.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%) scale(${curScale}) rotate(${curDeg}deg)`;
        if (now - lastSmoke > 22) { spawnWhiteSmoke(curX, curY); lastSmoke = now; }

        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          rkWrap.remove();
          // টার্গেটে আছড়ে পড়ার মুহূর্তে সাদা-সোনালি বিস্ফোরণ ঝলকানি
          for (let i = 0; i < 6; i++) {
            const burstGlow = document.createElement('div');
            const ang = (Math.PI * 2 * i) / 6;
            burstGlow.style.cssText = `position:fixed;left:${ex}px;top:${ey}px;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle,#ffffff 30%,#fde047 70%,transparent 100%);z-index:10006;pointer-events:none;`;
            document.body.appendChild(burstGlow);
            burstGlow.animate([
              { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 1 },
              { transform: `translate(calc(-50% + ${Math.cos(ang) * 32}px), calc(-50% + ${Math.sin(ang) * 32}px)) scale(1.6)`, opacity: 0 }
            ], { duration: 350, easing: 'ease-out' }).onfinish = () => burstGlow.remove();
          }
          ok();
        }
      }
      requestAnimationFrame(tick);
    });
  };

  // ৪. ৫-কালার সুপার ব্লাস্ট (শাখা-প্রশাখাসহ বজ্রপাত লেজার + টার্গেটে উজ্জ্বল স্পার্ক)
  window.drawLaserRay = function(fromEl, toEl) {
    const r1 = fromEl.getBoundingClientRect(), r2 = toEl.getBoundingClientRect();
    if (!r1.width || !r2.width) return { extinguish: () => {} };

    const srcImg = fromEl.querySelector('img');
    if (srcImg) srcImg.classList.add('booster-glow');

    const x1 = r1.left + r1.width / 2, y1 = r1.top + r1.height / 2;
    const x2 = r2.left + r2.width / 2, y2 = r2.top + r2.height / 2;
    const cols = ['#38bdf8', '#a855f7', '#00e5ff', '#f472b6', '#fde047'];
    const col = cols[Math.floor(Math.random() * cols.length)];

    const buildLightningTree = () => {
      let glowPaths = '', corePaths = '';
      const createBranch = (sx, sy, ex, ey, depth, width, displace) => {
        const steps = depth === 0 ? 10 : 5;
        let pts = [{ x: sx, y: sy }], drift = 0;
        const dx = ex - sx, dy = ey - sy, len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        for (let i = 1; i < steps; i++) {
          const t = i / steps, env = Math.sin(t * Math.PI);
          drift = drift * 0.5 + (Math.random() - 0.5) * displace;
          pts.push({ x: sx + dx * t + nx * drift * env, y: sy + dy * t + ny * drift * env });
        }
        pts.push({ x: ex, y: ey });
        const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        glowPaths += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${depth === 0 ? 10 : width * 2.4}" stroke-linecap="round" opacity="0.65"/>`;
        corePaths += `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="${width}" stroke-linecap="round" opacity="0.95"/>`;

        if (depth < 1) {
          for (let i = 2; i < pts.length - 2; i += 2) {
            if (Math.random() < 0.6) {
              const p = pts[i], baseAng = Math.atan2(dy, dx);
              const spread = (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.4);
              const bLen = len * 0.25;
              createBranch(p.x, p.y, p.x + Math.cos(baseAng + spread) * bLen, p.y + Math.sin(baseAng + spread) * bLen, depth + 1, width * 0.5, displace * 0.5);
            }
          }
        }
      };
      createBranch(x1, y1, x2, y2, 0, 2.8, 16);
      // টার্গেট ফলের ওপর উজ্জ্বল বৈদ্যুতিক গোলক
      glowPaths += `<circle cx="${x2}" cy="${y2}" r="12" fill="${col}" opacity="0.7"/>`;
      corePaths += `<circle cx="${x2}" cy="${y2}" r="5" fill="#ffffff"/>`;
      return glowPaths + corePaths;
    };

    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
    box.innerHTML = `<svg width="100%" height="100%" style="display:block;overflow:visible;"><g class="lt-1">${buildLightningTree()}</g><g class="lt-2" style="display:none;">${buildLightningTree()}</g></svg>`;
    document.body.appendChild(box);

    const g1 = box.querySelector('.lt-1'), g2 = box.querySelector('.lt-2');
    let toggle = false;
    const iv = setInterval(() => {
      toggle = !toggle;
      if (g1 && g2) { g1.style.display = toggle ? 'none' : 'inline'; g2.style.display = toggle ? 'inline' : 'none'; }
    }, 65);

    return {
      extinguish: () => {
        clearInterval(iv);
        box.remove();
        if (srcImg) srcImg.classList.remove('booster-glow');
      }
    };
  };
})();
// === নিচের ৪টি বুস্টারের উড়ে যাওয়ার অ্যানিমেশন ও ইফেক্ট ===
(function() {
  function flyBottomToolToCell(btnId, targetCell, toolType) {
    return new Promise(resolve => {
      const btn = document.getElementById('bst-' + btnId);
      if (!btn || !targetCell) return resolve();

      const s = btn.getBoundingClientRect();
      const e = targetCell.getBoundingClientRect();
      const sx = s.left + s.width / 2, sy = s.top + s.height / 2;
      const ex = e.left + e.width / 2, ey = e.top + e.height / 2;

      const flyer = document.createElement('div');
      flyer.style.cssText = `position:fixed;left:${sx}px;top:${sy}px;width:54px;height:54px;z-index:10015;pointer-events:none;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.6));`;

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
        // রকেট উড়ে গিয়ে টার্গেট ঘরের ওপর পৌঁছে ঝলকে উঠবে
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

  // শাফল (Repeat) বাটনের ঘূর্ণন অ্যানিমেশন আপগ্রেড
  const _origShuffle = typeof shuffleBoard === 'function' ? shuffleBoard : null;
  if (_origShuffle) {
    shuffleBoard = async function() {
      if (boardEl) {
        Array.from(boardEl.children).forEach(cell => {
          const wrap = cell.firstChild;
          if (wrap) {
            wrap.style.transition = 'transform 0.25s ease';
            wrap.style.transform = 'scale(0.5) rotate(180deg)';
          }
        });
        await wait(240);
      }
      await _origShuffle.apply(this, arguments);
      if (boardEl) {
        Array.from(boardEl.children).forEach(cell => {
          const wrap = cell.firstChild;
          if (wrap) {
            wrap.style.transform = 'scale(1) rotate(0deg)';
            setTimeout(() => { wrap.style.transition = ''; }, 250);
          }
        });
      }
    };
  }

  // বোর্ডে নিচের বুস্টার ট্যাপ করলে উড়ে যাওয়ার অ্যানিমেশনসহ চালানো
  if (boardEl) {
    boardEl.addEventListener('pointerdown', async function(e) {
      if (!activeTool) return;
      const cell = e.target.closest('.cell');
      if (!cell || cell.classList.contains('hole')) return;

      e.stopImmediatePropagation();
      e.preventDefault();

      const r = parseInt(cell.dataset.r, 10), c = parseInt(cell.dataset.c, 10);
      const tool = activeTool;
      activeTool = null;
      const b = getDailyBoosters();
      let matches = [], btnKey = '';

      if (tool === 'scissors' && b.sc > 0) {
        b.sc--; btnKey = 'sc';
        matches.push({ r, c });
      } else if (tool === 'updown' && b.ud > 0) {
        b.ud--; btnKey = 'ud';
        for (let rr = 0; rr < ROWS; rr++) if (grid[rr][c] !== -2) matches.push({ r: rr, c });
      } else if (tool === 'leftright' && b.lr > 0) {
        b.lr--; btnKey = 'lr';
        for (let cc = 0; cc < COLS; cc++) if (grid[r][cc] !== -2) matches.push({ r, c: cc });
      }

      saveDailyBoosters(b);
      if (matches.length > 0) {
        busy = true;
        try {
          await flyBottomToolToCell(btnKey, cell, tool);
          if (tool === 'updown') { playSound('rocket'); triggerLaserBeam(cell, false); }
          else if (tool === 'leftright') { playSound('rocket'); triggerLaserBeam(cell, true); }
          else { playSound('pop'); }

          await runM({ matches, newSpecials: [] }, 1);
          checkEnd();
        } finally {
          busy = false;
        }
      }
    }, true);
  }
})();
// === ১. বোনাস ঘূর্ণিঝড়ের সাদা বাষ্প/ধোঁয়া + ২. রকেটের রঙিন লম্বা লেজ + ৩. অটো মুভ অপশন ===
(function() {
  // ১. বোনাস বুস্টার ঘোরার সময় চারপাশে বাস্তব বাষ্পের মতো সাদা-রঙিন ধোঁয়া ওড়া
  const _origCheckEndVapor = typeof checkEnd === 'function' ? checkEnd : null;
  if (_origCheckEndVapor) {
    checkEnd = async function() {
      if (typeof frostLeft !== 'undefined' && frostLeft <= 0 && typeof moves !== 'undefined' && moves > 0 && boardEl) {
        const smoke = document.createElement('canvas');
        smoke.width = 300; smoke.height = 300;
        smoke.className = 'vortex-smoke';
        const ctx = smoke.getContext('2d');
        const tints = ['rgba(255,255,255,0.22)', 'rgba(186,230,253,0.18)', 'rgba(254,240,138,0.14)', 'rgba(244,114,182,0.13)'];
        boardEl.style.position = 'relative';
        boardEl.appendChild(smoke);

        let phase = 0;
        function renderLiveVapor() {
          if (!smoke.isConnected) return;
          ctx.clearRect(0, 0, 300, 300);
          phase -= 0.045;
          for (let step = 0; step < 520; step++) {
            const ratio = step / 520;
            const armIdx = step % 4;
            const base = (Math.PI * 2 * armIdx) / 4;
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

        setTimeout(() => {
          if (smoke.isConnected) {
            smoke.classList.add('vortex-vanish');
            setTimeout(() => smoke.remove(), 700);
          }
        }, 1600);
      }
      return _origCheckEndVapor.apply(this, arguments);
    };
  }

  // ২. রকেটের পেছন থেকে লম্বা ও ঝলমলে রঙিন আলোর লেজ (Rainbow Ribbon Trail)
  window.flyRkt = function(c1, c2) {
    playSound('rocket');
    return new Promise(ok => {
      if (!c1 || !c2) return ok();
      const a = c1.getBoundingClientRect(), b = c2.getBoundingClientRect();
      if (!a.width || !b.width) return ok();

      const sx = a.left + a.width / 2, sy = a.top + a.height / 2;
      const ex = b.left + b.width / 2, ey = b.top + b.height / 2;

      const sprite = document.createElement('img');
      sprite.src = SP_IMGS[4] || 'Roket blast.PNG';
      sprite.style.cssText = 'position:fixed;left:0px;top:0px;width:52px;height:52px;object-fit:contain;z-index:10006;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.5));';
      document.body.appendChild(sprite);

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
      const arcOffset = Math.min(65, Math.max(32, dist * 0.3)) * curveDir;
      const ctrlX = sx + dx * 0.5 + nx * arcOffset;
      const ctrlY = sy + dy * 0.5 + ny * arcOffset;

      const duration = 900, startTime = performance.now();
      let prevX = sx, prevY = sy;
      const points = [];
      const rainbow = ['#ff2a85', '#fde047', '#00e5ff', '#4ade80', '#a855f7', '#fb923c'];

      function animateRocket(now) {
        const p = Math.min(1, (now - startTime) / duration);
        let curX, curY, angleDeg;

        if (p < 0.35) {
          const sp = p / 0.35;
          const spinAng = sp * Math.PI * 2;
          curX = sx - Math.sin(spinAng) * 9;
          curY = sy - (1 - Math.cos(spinAng)) * 8;
          angleDeg = sp * 360;
        } else {
          const fp = (p - 0.35) / 0.65;
          const ease = fp * fp * (3 - 2 * fp);
          const inv = 1 - ease;
          curX = inv * inv * sx + 2 * inv * ease * ctrlX + ease * ease * ex;
          curY = inv * inv * sy + 2 * inv * ease * ctrlY + ease * ease * ey;
          angleDeg = Math.atan2(curY - prevY, curX - prevX) * (180 / Math.PI) + 45;
        }

        sprite.style.transform = `translate(${curX - 26}px, ${curY - 26}px) rotate(${angleDeg}deg)`;

        const moveRad = (angleDeg - 45) * (Math.PI / 180);
        const tailX = curX - Math.cos(moveRad) * 18;
        const tailY = curY - Math.sin(moveRad) * 18;
        points.push({ x: tailX, y: tailY, time: now });

        ctx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
        for (let i = 1; i < points.length; i++) {
          const age = now - points[i].time;
          if (age > 450) continue; // ৪৫০ms পর্যন্ত লম্বা রঙিন লেজ থাকবে
          const alpha = 1 - age / 450;
          const col = rainbow[i % rainbow.length];

          ctx.beginPath();
          ctx.moveTo(points[i - 1].x, points[i - 1].y);
          ctx.lineTo(points[i].x, points[i].y);
          ctx.strokeStyle = col;
          ctx.globalAlpha = alpha * 0.9;
          ctx.lineWidth = 11 * alpha;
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

        prevX = curX; prevY = curY;

        if (p < 1) {
          requestAnimationFrame(animateRocket);
        } else {
          sprite.remove();
          trailCanvas.remove();
          playSound('pop');
          ok();
        }
      }
      requestAnimationFrame(animateRocket);
    });
  };

  // ৩. বোর্ডে একটিও ফল ম্যাচ করার অপশন না থাকলে অটো-শাফল ও অপশন তৈরি
  setInterval(async function() {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (!isGameActive || (typeof busy !== 'undefined' && busy)) return;
    if (typeof frostLeft !== 'undefined' && frostLeft <= 0) return;
    if (typeof grid === 'undefined' || !grid.length) return;

    if (typeof hasValidMove === 'function' && !hasValidMove()) {
      if (typeof shuffleBoard === 'function') {
        await shuffleBoard();
      }
      if (!hasValidMove() && typeof ensureValidMove === 'function') {
        ensureValidMove();
        if (typeof drawBoard === 'function') drawBoard();
      }
    }
  }, 850);
})();
// === বক্স, বরফ বা সিমেন্টে ঘেরা বোর্ডে জায়গা খুলে নিশ্চিত মুভ তৈরি ===
(function() {
  function openSpaceAndGuaranteeMove() {
    if (typeof grid === 'undefined' || typeof boardEl === 'undefined' || !boardEl) return;
    if (typeof hasValidMove === 'function' && hasValidMove()) return;

    // বোর্ডে পাশাপাশি থাকা ৩টি ঘর খুঁজব (যার মধ্যে বক্স/বরফ থাকলে ২-৩টি সরিয়ে জায়গা করে দেওয়া হবে)
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS - 2; c++) {
        if (grid[r][c] >= 0 && grid[r][c + 1] >= 0 && grid[r][c + 2] >= 0) {
          // উপরে বা নিচে সোয়াইপ করার জন্য ১টি ঘর দেখা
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

            // যতগুলো বক্স/বরফ সরানো হলো, উপরের টার্গেট সংখ্যাও ঠিক ততগুলো কমিয়ে দেওয়া
            if (removedBlockers > 0 && typeof frostLeft !== 'undefined') {
              frostLeft = Math.max(1, frostLeft - removedBlockers);
            }

            // ওই খোলা জায়গায় নিশ্চিত ১টি সোয়াইপ ম্যাচ বসিয়ে দেওয়া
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
  }

  // লেভেল শুরু হওয়ার সাথে সাথেই চেক করবে
  const _origInitSpace = typeof initBoardData === 'function' ? initBoardData : null;
  if (_origInitSpace) {
    initBoardData = function(lvl) {
      _origInitSpace.apply(this, arguments);
      setTimeout(openSpaceAndGuaranteeMove, 80);
    };
  }

  // খেলার মাঝেও কখনো বক্স বা বরফে আটকে গেলে ০.৭ সেকেন্ডের মধ্যে জায়গা খুলে দেবে
  setInterval(function() {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (!isGameActive || (typeof busy !== 'undefined' && busy)) return;
    if (typeof frostLeft !== 'undefined' && frostLeft <= 0) return;

    openSpaceAndGuaranteeMove();
  }, 700);
})();

// === ভিডিওর মতো মাঝখানে রসের পানি + শুরুতে বড় টুকরো ও আস্তে আস্তে ছোট হয়ে গায়েব ===
window.blastFX = function(cell, fIdx, pts = 10) {
  if (!cell) return;

  const imgSrc = cell.querySelector('img')?.src || '';
  if (imgSrc.includes('Bomb') && typeof window.playBombBlast === 'function') {
    window.playBombBlast(cell);
  }

  const r = cell.getBoundingClientRect();
  if (!r.width) return;

  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;

  // ১. পয়েন্ট ভেসে ওঠা
  const tx = document.createElement('div');
  tx.textContent = pts;
  tx.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;color:#ffffff;font-weight:900;font-size:18px;-webkit-text-stroke:1.3px #7f1d1d;text-shadow:0 2px 4px rgba(0,0,0,0.75);pointer-events:none;z-index:10022;`;
  document.body.appendChild(tx);
  tx.animate([
    { transform: 'translate(-50%,-50%) scale(0.85)', opacity: 1 },
    { transform: 'translate(-50%,-150%) scale(1.2)', opacity: 0 }
  ], { duration: 900, easing: 'ease-out' }).onfinish = () => tx.remove();

  // ২. কাঠের বক্স ভাঙলে কাঠের টুকরো
  if (fIdx < 0) {
    for (let i = 0; i < 6; i++) {
      const plank = document.createElement('div');
      const ang = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.5;
      const dist = 34 + Math.random() * 26;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist - 10;
      const spin = (Math.random() > 0.5 ? 1 : -1) * (150 + Math.random() * 170);

      plank.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${18 + Math.random() * 10}px;height:${10 + Math.random() * 5}px;background:linear-gradient(180deg,#e09f5a,#9c5a25);border:1.5px solid #4a2508;border-radius:3px;pointer-events:none;z-index:10018;`;
      document.body.appendChild(plank);
      plank.animate([
        { transform: 'translate(-50%,-50%) scale(1.15) rotate(0deg)', opacity: 1, offset: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy}px)) scale(0.75) rotate(${spin * 0.6}deg)`, opacity: 0.9, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + 22}px)) scale(0.1) rotate(${spin}deg)`, opacity: 0, offset: 1 }
      ], { duration: 950, easing: 'ease-out' }).onfinish = () => plank.remove();
    }
    return;
  }

  // ৩. ফলের গাঢ়, উজ্জ্বল ও চকচকে রসের থিম
  const themes = [
    { main: '#ff1744', dark: '#880e4f', shine: '#ff8a80', juice: 'rgba(255, 23, 68, 0.85)' }, // 0: স্ট্রবেরি লাল রস
    { main: '#ff8f00', dark: '#bf360c', shine: '#ffe082', juice: 'rgba(255, 143, 0, 0.85)' }, // 1: কমলা রস
    { main: '#2962ff', dark: '#0d47a1', shine: '#82b1ff', juice: 'rgba(41, 98, 255, 0.85)' }, // 2: ব্লুবেরি নীল রস
    { main: '#00c853', dark: '#1b5e20', shine: '#b9f6ca', juice: 'rgba(0, 200, 83, 0.85)' }   // 3: সবুজ আপেল রস
  ];
  const th = themes[fIdx] || themes[0];

  // ৪. ধাপ ১: ফাটার ঠিক মাঝখানে রসের পানির ছিটকে পড়া (Liquid Juice Splash)
  const juiceSplash = document.createElement('div');
  const spSize = r.width * 1.3;
  juiceSplash.style.cssText = `
    position: fixed;
    left: ${cx}px;
    top: ${cy}px;
    width: ${spSize}px;
    height: ${spSize}px;
    pointer-events: none;
    z-index: 10016;
  `;
  juiceSplash.innerHTML = `
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      <path d="M50 14 C57 14, 60 27, 68 23 C76 19, 84 28, 78 36 C73 43, 88 47, 86 55 C84 63, 71 61, 74 70 C77 79, 66 86, 59 79 C53 73, 48 88, 41 85 C33 82, 37 70, 28 73 C19 76, 13 65, 21 58 C28 52, 13 46, 16 38 C19 30, 31 34, 29 25 C27 16, 43 14, 50 14 Z" fill="${th.juice}"/>
      <circle cx="50" cy="50" r="18" fill="${th.shine}" opacity="0.65"/>
      <circle cx="22" cy="20" r="4" fill="${th.main}"/><circle cx="80" cy="22" r="3.5" fill="${th.main}"/>
      <circle cx="82" cy="76" r="4.5" fill="${th.main}"/><circle cx="18" cy="75" r="3.5" fill="${th.main}"/>
    </svg>
  `;
  document.body.appendChild(juiceSplash);
  juiceSplash.animate([
    { transform: 'translate(-50%, -50%) scale(0.45)', opacity: 1, offset: 0 },
    { transform: 'translate(-50%, -50%) scale(1.15)', opacity: 0.95, offset: 0.35 },
    { transform: 'translate(-50%, -50%) scale(1.25)', opacity: 0, offset: 1 }
  ], { duration: 520, easing: 'ease-out' }).onfinish = () => juiceSplash.remove();

  // ৫. বাস্তব ফলের ঢেউখেলানো টুকরোর SVG ডিজাইন
  const organicFruitSVGs = [
    `<svg viewBox="0 0 40 40" width="100%" height="100%">
      <path d="M9 17 C7 9, 21 6, 30 12 C37 17, 34 30, 24 32 C17 33, 18 25, 12 24 C8 23, 10 20, 9 17 Z" fill="${th.main}" stroke="${th.dark}" stroke-width="1.6"/>
      <ellipse cx="21" cy="14" rx="5" ry="2.5" transform="rotate(-15 21 14)" fill="${th.shine}" opacity="0.8"/>
    </svg>`,
    `<svg viewBox="0 0 40 40" width="100%" height="100%">
      <path d="M12 11 C18 7, 29 9, 32 17 C35 25, 28 33, 19 32 C11 31, 7 24, 9 16 C10 13, 11 12, 12 11 Z" fill="${th.main}" stroke="${th.dark}" stroke-width="1.6"/>
      <ellipse cx="18" cy="15" rx="4.5" ry="2.2" transform="rotate(-25 18 15)" fill="${th.shine}" opacity="0.85"/>
    </svg>`,
    `<svg viewBox="0 0 40 40" width="100%" height="100%">
      <path d="M8 22 C8 13, 19 8, 30 11 C35 13, 33 21, 26 24 C19 27, 15 31, 10 28 C7 26, 8 24, 8 22 Z" fill="${th.main}" stroke="${th.dark}" stroke-width="1.6"/>
      <ellipse cx="20" cy="15" rx="5.5" ry="2" transform="rotate(-12 20 15)" fill="${th.shine}" opacity="0.8"/>
    </svg>`,
    `<svg viewBox="0 0 40 40" width="100%" height="100%">
      <circle cx="20" cy="20" r="11" fill="${th.main}" stroke="${th.dark}" stroke-width="1.5"/>
      <circle cx="16" cy="16" r="3.5" fill="${th.shine}" opacity="0.85"/>
    </svg>`
  ];

  // ৬. ধাপ ২ ও ৩: ফাটার শুরুতে বড় টুকরো দেখাবে -> আস্তে আস্তে ছোট হতে হতে শূন্য হয়ে গায়েব হবে
  const totalPieces = 9;
  for (let i = 0; i < totalPieces; i++) {
    const piece = document.createElement('div');
    const baseSize = 24 + Math.round(Math.random() * 6); // শুরুতে বড় টুকরো (২৪–৩০px)
    const ang = (Math.PI * 2 * i) / totalPieces + (Math.random() - 0.5) * 0.45;
    const dist = 30 + Math.random() * 28;
    const dx = Math.cos(ang) * dist;
    const dyPeak = Math.sin(ang) * dist - 12;
    const dyEnd = dyPeak + 18;
    const spin = (Math.random() > 0.5 ? 1 : -1) * (120 + Math.random() * 150);

    piece.style.cssText = `
      position: fixed;
      left: ${cx}px;
      top: ${cy}px;
      width: ${baseSize}px;
      height: ${baseSize}px;
      filter: drop-shadow(0 2px 3px rgba(0,0,0,0.45));
      pointer-events: none;
      z-index: 10018;
    `;
    piece.innerHTML = organicFruitSVGs[i % organicFruitSVGs.length];
    document.body.appendChild(piece);

    // শুরুতে বড় (scale 1.25) -> মাঝপথে মাঝারি (scale 0.75) -> শেষে ছোট (scale 0.3) -> একদম গায়েব (scale 0.05)
    piece.animate([
      { transform: 'translate(-50%, -50%) scale(1.25) rotate(0deg)', opacity: 1, offset: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${dyPeak * 0.8}px)) scale(0.95) rotate(${spin * 0.35}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(calc(-50% + ${dx * 0.85}px), calc(-50% + ${dyPeak}px)) scale(0.55) rotate(${spin * 0.7}deg)`, opacity: 0.85, offset: 0.7 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dyEnd}px)) scale(0.05) rotate(${spin}deg)`, opacity: 0, offset: 1 }
    ], {
      duration: 1050 + Math.random() * 180,
      easing: 'cubic-bezier(0.22, 0.85, 0.36, 1)'
    }).onfinish = () => piece.remove();
  }
};
// === চোখের পলকে বসা বন্ধ করে ওপর থেকে একটা একটা করে ফল পড়ার ফাইনাল কোড ===
(function() {
  const _origDrawSmooth = typeof drawBoard === 'function' ? drawBoard : null;
  if (_origDrawSmooth) {
    drawBoard = function() {
      _origDrawSmooth.apply(this, arguments);
      if (!boardEl || !boardEl.children.length) return;

      for (let c = 0; c < COLS; c++) {
        let stepInCol = 0;
        for (let r = ROWS - 1; r >= 0; r--) {
          const cell = boardEl.children[r * COLS + c];
          const inner = cell?.firstChild;
          if (!inner || grid[r]?.[c] === -2) continue;

          const rawDrop = inner.style.getPropertyValue('--drop-y');
          if (rawDrop) {
            inner.style.removeProperty('--drop-y');
            inner.classList.remove('gravity-slide');

            const rowsFallen = Math.abs(parseFloat(rawDrop)) / 100 || 1;
            const cellH = cell.offsetHeight || 52;
            const startY = -(rowsFallen * cellH);
            const delayMs = stepInCol * 65 + (c * 15);
            const durMs = Math.min(560, Math.max(340, rowsFallen * 90 + 260));
            stepInCol++;

            // ১. শুরুতে ফলটিকে একদম উপরে (বোর্ডের বাইরে) সরিয়ে রাখা
            inner.style.transition = 'none';
            inner.style.transform = `translateY(${startY}px)`;

            // ২. নির্দিষ্ট delay পর নিচে গড়িয়ে পড়া ও বাউন্স করা
            setTimeout(() => {
              if (!inner.isConnected) return;
              inner.style.transition = `transform ${durMs}ms cubic-bezier(0.25, 0.9, 0.35, 1)`;
              inner.style.transform = 'translateY(6px) scale(1.06, 0.94)';

              setTimeout(() => {
                if (!inner.isConnected) return;
                inner.style.transition = 'transform 130ms ease-out';
                inner.style.transform = 'translateY(-3px) scale(0.98, 1.02)';

                setTimeout(() => {
                  if (!inner.isConnected) return;
                  inner.style.transition = 'transform 110ms ease-in-out';
                  inner.style.transform = '';
                }, 130);
              }, durMs);
            }, 20 + delayMs);
          }
        }
      }
    };
  }
})();
// === বরফ (Ice) ও বক্সযুক্ত লেভেলে অটো মুভ অপশন তৈরির ফিক্স ===
(function() {
  // ১. বরফ (jelly) যুক্ত ঘরকে ম্যাচযোগ্য না ধরে সঠিক মুভ যাচাই করা
  window.hasValidMove = function() {
    if (!grid || !grid.length) return true;
    const isFree = (r, c) => (
      r >= 0 && r < ROWS && c >= 0 && c < COLS &&
      grid[r][c] >= 0 && grid[r][c] < activeTypes &&
      !crates[r]?.[c] && !cement[r]?.[c] && !jelly[r]?.[c] && !hiddenToys[r]?.[c]
    );

    const checkSwap = (r1, c1, r2, c2) => {
      if (!isFree(r1, c1) || !isFree(r2, c2)) return false;
      if (specials[r1]?.[c1] > 0 || specials[r2]?.[c2] > 0) return true;
      [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
      let ok = false;
      for (let r = 0; r < ROWS && !ok; r++) {
        for (let c = 0; c < COLS && !ok; c++) {
          const v = grid[r][c];
          if (!isFree(r, c)) continue;
          if (c + 2 < COLS && isFree(r, c + 1) && isFree(r, c + 2) && grid[r][c + 1] === v && grid[r][c + 2] === v) ok = true;
          if (r + 2 < ROWS && isFree(r + 1, c) && isFree(r + 2, c) && grid[r + 1][c] === v && grid[r + 2][c] === v) ok = true;
        }
      }
      [grid[r1][c1], grid[r2][c2]] = [grid[r2][c2], grid[r1][c1]];
      return ok;
    };

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (checkSwap(r, c, r, c + 1) || checkSwap(r, c, r + 1, c)) return true;
      }
    }
    return false;
  };

  // ২. মুভ না থাকলে ২-৩টি বরফ/বক্স সরিয়ে সাথে সাথে ম্যাচিং অপশন বানানো
  function forceOpenIceOrBoxMove() {
    if (typeof grid === 'undefined' || !grid.length || window.hasValidMove()) return;

    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS - 2; c++) {
        if (grid[r][c] >= 0 && grid[r][c + 1] >= 0 && grid[r][c + 2] >= 0) {
          const rSwap = (r > 0 && grid[r - 1][c + 2] >= 0) ? r - 1 :
                        (r + 1 < ROWS && grid[r + 1][c + 2] >= 0) ? r + 1 : -1;
          if (rSwap !== -1) {
            const targets = [[r, c], [r, c + 1], [r, c + 2], [rSwap, c + 2]];
            let cleared = 0;
            targets.forEach(([rr, cc]) => {
              if (crates[rr]?.[cc] > 0) { crates[rr][cc] = 0; cleared++; }
              if (cement[rr]?.[cc] > 0) { cement[rr][cc] = 0; cleared++; }
              if (jelly[rr]?.[cc] > 0) { jelly[rr][cc] = 0; cleared++; }
              if (hiddenToys[rr]?.[cc]) { hiddenToys[rr][cc] = ''; }
            });

            if (cleared > 0 && typeof frostLeft !== 'undefined') {
              frostLeft = Math.max(1, frostLeft - cleared);
            }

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
  }

  setInterval(function() {
    const gScr = document.getElementById('game-screen');
    const isGameActive = gScr && (gScr.classList.contains('active') || gScr.style.display === 'flex');
    if (!isGameActive || (typeof busy !== 'undefined' && busy)) return;
    if (typeof frostLeft !== 'undefined' && frostLeft <= 0) return;

    if (!window.hasValidMove()) {
      forceOpenIceOrBoxMove();
    }
  }, 650);
})();
// === গেমে ঢুকলে বা ব্যাক করলে শুধু বর্তমান আনলক করা লেভেলের জায়গায় ম্যাপ রাখা ===
(function() {
  function scrollToCurrentLevel() {
    const box = document.getElementById('map-container');
    if (!box) return;

    const currentLvl = parseInt(localStorage.getItem('fc_lvl') || unlockedLvl || 1, 10);
    const nodes = box.querySelectorAll('.orchard-node');
    let targetNode = null;

    nodes.forEach(n => {
      const num = parseInt(n.innerText.replace(/[^0-9]/g, ''), 10);
      if (num === currentLvl) targetNode = n;
    });

    if (!targetNode) {
      const unlocked = box.querySelectorAll('.orchard-node.unlocked');
      if (unlocked.length > 0) targetNode = unlocked[unlocked.length - 1];
    }

    if (targetNode) {
      targetNode.style.boxShadow = '0 0 0 5px rgba(250, 204, 21, 0.9), 0 4px 12px rgba(0,0,0,0.6)';
      targetNode.scrollIntoView({ behavior: 'auto', block: 'center' });
    }
  }

  // ম্যাপ তৈরি হলে বর্তমান লেভেলে যাবে
  const _origBuildMap = typeof buildSnakeMap === 'function' ? buildSnakeMap : null;
  if (_origBuildMap) {
    buildSnakeMap = function() {
      _origBuildMap.apply(this, arguments);
      setTimeout(scrollToCurrentLevel, 60);
    };
  }

  // গেম থেকে ব্যাক করে হোমে ফিরলে বর্তমান লেভেলে যাবে
  const _origGoHome = typeof goHome === 'function' ? goHome : null;
  if (_origGoHome) {
    goHome = function() {
      _origGoHome.apply(this, arguments);
      setTimeout(scrollToCurrentLevel, 100);
    };
  }

  // গেম ওপেন হলে ও স্প্ল্যাশ স্ক্রিন সরে গেলে বর্তমান লেভেলে যাবে
  setTimeout(scrollToCurrentLevel, 200);
  setTimeout(scrollToCurrentLevel, 1300);
})();
// === সিমেন্ট, বরফ ও কাঠের বক্সের জন্য আলাদা আসল ভাঙা টুকরো ===
(function() {
  const _origBlastObstacles = typeof window.blastFX === 'function' ? window.blastFX : null;
  if (_origBlastObstacles) {
    window.blastFX = function(cell, fIdx, pts = 10) {
      if (cell && fIdx < 0) {
        const r = cell.getBoundingClientRect();
        if (r.width) {
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;

          // পয়েন্ট দেখানো
          const tx = document.createElement('div');
          tx.textContent = pts;
          tx.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;color:#ffffff;font-weight:900;font-size:17px;-webkit-text-stroke:1.2px #1f2937;text-shadow:0 2px 4px rgba(0,0,0,0.75);pointer-events:none;z-index:10022;`;
          document.body.appendChild(tx);
          tx.animate([
            { transform: 'translate(-50%,-50%) scale(0.85)', opacity: 1 },
            { transform: 'translate(-50%,-150%) scale(1.2)', opacity: 0 }
          ], { duration: 850, easing: 'ease-out' }).onfinish = () => tx.remove();

          const isCement = !!cell.querySelector('.cement-layer');
          const isIce = !!cell.querySelector('.ice-tile');

          for (let i = 0; i < 6; i++) {
            const shard = document.createElement('div');
            const ang = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.5;
            const dist = 32 + Math.random() * 26;
            const dx = Math.cos(ang) * dist;
            const dy = Math.sin(ang) * dist - 10;
            const spin = (Math.random() > 0.5 ? 1 : -1) * (150 + Math.random() * 180);

            if (isCement) {
              // সিমেন্ট ভাঙলে ধূসর পাথরের টুকরো (Stone / Concrete Chunks)
              const s = 11 + Math.random() * 7;
              shard.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${s}px;height:${s * 0.8}px;background:linear-gradient(135deg,#cbd5e1,#64748b);border:1.5px solid #334155;clip-path:polygon(15% 0%,90% 10%,100% 75%,65% 100%,5% 80%);box-shadow:0 2px 4px rgba(0,0,0,0.45);pointer-events:none;z-index:10018;`;
            } else if (isIce) {
              // বরফ ভাঙলে চকচকে নীল-সাদা বরফের কুঁচি (Ice Shards)
              const s = 12 + Math.random() * 7;
              shard.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${s}px;height:${s}px;background:linear-gradient(135deg,#ffffff,#7dd3fc);border:1px solid #38bdf8;clip-path:polygon(50% 0%,100% 38%,82% 100%,18% 100%,0% 38%);box-shadow:0 0 6px #bae6fd;pointer-events:none;z-index:10018;`;
            } else {
              // কাঠের বক্স ভাঙলে বাদামি কাঠের তক্তা
              shard.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${18 + Math.random() * 10}px;height:${10 + Math.random() * 5}px;background:linear-gradient(180deg,#e09f5a,#9c5a25);border:1.5px solid #4a2508;border-radius:3px;box-shadow:0 3px 5px rgba(0,0,0,0.45);pointer-events:none;z-index:10018;`;
            }

            document.body.appendChild(shard);
            shard.animate([
              { transform: 'translate(-50%,-50%) scale(1.1) rotate(0deg)', opacity: 1, offset: 0 },
              { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy}px)) scale(0.85) rotate(${spin * 0.5}deg)`, opacity: 0.92, offset: 0.5 },
              { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + 24}px)) scale(0.25) rotate(${spin}deg)`, opacity: 0, offset: 1 }
            ], { duration: 920, easing: 'ease-out' }).onfinish = () => shard.remove();
          }
          return;
        }
      }
      return _origBlastObstacles.apply(this, arguments);
    };
  }
})();
// === আসল ভারী ও খসখসে সিমেন্ট/কংক্রিট ব্লক ভাঙার কোড (খোসার মতো পাতলা ভাব ছাড়া) ===
(function() {
  const oldStyle = document.getElementById('realistic-cement-style');
  if (oldStyle) oldStyle.remove();

  const st = document.createElement('style');
  st.id = 'realistic-cement-style';
  st.textContent = `
    /* কাগজের মতো কালো ফাটলের দাগ সম্পূর্ণ বন্ধ */
    #board .cement-layer::before,
    #board .cement-layer::after {
      display: none !important;
      content: none !important;
    }

    /* ভারী ও খসখসে ৩ডি সিমেন্ট ব্লক */
    #board .cement-layer {
      position: absolute !important;
      inset: 1px !important;
      z-index: 10 !important;
      border-radius: 9px !important;
      background-color: #7c8594 !important;
      background-image:
        radial-gradient(rgba(15, 23, 42, 0.22) 1.2px, transparent 1.2px),
        radial-gradient(rgba(255, 255, 255, 0.22) 1px, transparent 1px),
        linear-gradient(155deg, #9ca3af 0%, #6b7280 55%, #4b5563 100%) !important;
      background-size: 9px 9px, 13px 13px, 100% 100% !important;
      background-position: 0 0, 4px 5px, 0 0 !important;
      border: 2px solid #374151 !important;
      box-shadow:
        inset 0 2px 2px rgba(255, 255, 255, 0.45),
        inset 0 -4px 4px rgba(17, 24, 39, 0.65),
        0 3px 4px rgba(0, 0, 0, 0.5) !important;
      pointer-events: none !important;
    }

    /* ১ম আঘাত (cement-2): উপরের ডান কোণা অমসৃণ কংক্রিটের মতো ভেঙে যাবে ও পুরু ৩ডি প্রান্ত দেখাবে */
    #board .cement-layer.cement-2 {
      clip-path: polygon(0% 0%, 56% 0%, 52% 13%, 62% 22%, 57% 34%, 71% 41%, 79% 53%, 91% 52%, 100% 60%, 100% 100%, 0% 100%) !important;
      -webkit-clip-path: polygon(0% 0%, 56% 0%, 52% 13%, 62% 22%, 57% 34%, 71% 41%, 79% 53%, 91% 52%, 100% 60%, 100% 100%, 0% 100%) !important;
      filter: drop-shadow(3px 3px 0px #374151) drop-shadow(1px 1px 0px #1f2937) !important;
    }

    /* ২য় আঘাত (cement-1): ভারী সিমেন্টের অর্ধেক অংশ ভেঙে পড়ে পুরু ভাঙা প্রান্ত দেখাবে */
    #board .cement-layer.cement-1 {
      clip-path: polygon(0% 0%, 38% 0%, 32% 16%, 45% 29%, 36% 45%, 49% 58%, 41% 74%, 53% 88%, 48% 100%, 0% 100%) !important;
      -webkit-clip-path: polygon(0% 0%, 38% 0%, 32% 16%, 45% 29%, 36% 45%, 49% 58%, 41% 74%, 53% 88%, 48% 100%, 0% 100%) !important;
      filter: drop-shadow(3px 3px 0px #374151) drop-shadow(1px 1px 0px #1f2937) !important;
    }
  `;
  document.head.appendChild(st);

  // আঘাত লাগলে খসে পড়া ভারী সিমেন্টের খণ্ড ও ধুলোর অ্যানিমেশন
  const _prevCementBlast = typeof window.blastFX === 'function' ? window.blastFX : null;
  window.blastFX = function(cell, fIdx, pts = 10) {
    if (cell && fIdx < 0) {
      const rIdx = parseInt(cell.dataset.r, 10);
      const cIdx = parseInt(cell.dataset.c, 10);
      const isCementHit = !!cell.querySelector('.cement-layer') || (typeof cement !== 'undefined' && cement[rIdx]?.[cIdx] >= 0 && !cell.querySelector('.wood-box') && !cell.querySelector('.ice-tile'));

      if (isCementHit && typeof cement !== 'undefined' && cement[rIdx]) {
        const remLevel = cement[rIdx][cIdx];
        const rect = cell.getBoundingClientRect();
        if (rect.width) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;

          // পয়েন্ট দেখানো
          const tx = document.createElement('div');
          tx.textContent = pts;
          tx.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;color:#ffffff;font-weight:900;font-size:17px;-webkit-text-stroke:1.2px #1f2937;text-shadow:0 2px 4px rgba(0,0,0,0.75);pointer-events:none;z-index:10025;`;
          document.body.appendChild(tx);
          tx.animate([
            { transform: 'translate(-50%,-50%) scale(0.85)', opacity: 1 },
            { transform: 'translate(-50%,-150%) scale(1.2)', opacity: 0 }
          ], { duration: 850, easing: 'ease-out' }).onfinish = () => tx.remove();

          // ভেঙে খসে পড়া ভারী সিমেন্টের টুকরো (কোণা বা অর্ধেক ব্লক)
          const brokenChunk = document.createElement('div');
          let chunkClip = 'polygon(56% 0%, 100% 0%, 100% 60%, 91% 52%, 79% 53%, 71% 41%, 57% 34%, 62% 22%, 52% 13%)';
          if (remLevel === 1) {
            chunkClip = 'polygon(38% 0%, 62% 0%, 82% 55%, 100% 60%, 100% 100%, 48% 100%, 53% 88%, 41% 74%, 49% 58%, 36% 45%, 45% 29%, 32% 16%)';
          } else if (remLevel === 0) {
            chunkClip = 'polygon(0% 0%, 38% 0%, 32% 16%, 45% 29%, 36% 45%, 49% 58%, 41% 74%, 53% 88%, 48% 100%, 0% 100%)';
          }

          brokenChunk.style.cssText = `
            position: fixed;
            left: ${rect.left}px;
            top: ${rect.top}px;
            width: ${rect.width}px;
            height: ${rect.height}px;
            background: linear-gradient(155deg, #9ca3af, #4b5563);
            border: 2px solid #374151;
            border-radius: 9px;
            clip-path: ${chunkClip};
            -webkit-clip-path: ${chunkClip};
            filter: drop-shadow(2px 3px 2px rgba(0,0,0,0.55));
            pointer-events: none;
            z-index: 10020;
          `;
          document.body.appendChild(brokenChunk);

          const fallX = (remLevel === 0 ? -16 : 20) + (Math.random() - 0.5) * 12;
          const rotDeg = (remLevel === 0 ? -40 : 50);
          brokenChunk.animate([
            { transform: 'translate(0px, 0px) rotate(0deg) scale(1)', opacity: 1, offset: 0 },
            { transform: `translate(${fallX * 0.4}px, -6px) rotate(${rotDeg * 0.3}deg) scale(1.02)`, opacity: 1, offset: 0.25 },
            { transform: `translate(${fallX}px, 85px) rotate(${rotDeg}deg) scale(0.85)`, opacity: 0, offset: 1 }
          ], { duration: 720, easing: 'cubic-bezier(0.32, 0, 0.67, 0)' }).onfinish = () => brokenChunk.remove();

          // ছোট ছোট ভারী কংক্রিট পাথরের টুকরো ও সিমেন্টের ধুলো ছিটকে পড়া
          for (let i = 0; i < 6; i++) {
            const stone = document.createElement('div');
            const sz = 8 + Math.random() * 6;
            const dx = (Math.random() - 0.35) * 55;
            const dy = 45 + Math.random() * 45;
            stone.style.cssText = `position:fixed;left:${cx + 4}px;top:${cy - 2}px;width:${sz}px;height:${sz * 0.8}px;background:#6b7280;border:1.5px solid #1f2937;clip-path:polygon(15% 0%,88% 12%,100% 78%,60% 100%,4% 75%);pointer-events:none;z-index:10021;`;
            document.body.appendChild(stone);
            stone.animate([
              { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 },
              { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.45) rotate(170deg)`, opacity: 0 }
            ], { duration: 660, easing: 'ease-in' }).onfinish = () => stone.remove();
          }
          return;
        }
      }
    }
    if (_prevCementBlast) return _prevCementBlast.apply(this, arguments);
  };
})();
// === অফলাইনে গেম চালানোর জন্য Service Worker রেজিস্টার ===
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
// ============================================================
// BLOCK 1: ডলার বাটন বন্ধ রাখা এবং Auto-Save চালু (পেমেন্ট চালু করতে এই ব্লকটি মুছবেন)
// ============================================================
(function() {
  const hideDollarButtons = () => {
    document.querySelectorAll('.btn-buy-green').forEach(btn => btn.remove());
  };

  const origShop = window.renderShopItems;
  if (typeof origShop === 'function') {
    window.renderShopItems = function() {
      origShop.apply(this, arguments);
      hideDollarButtons();
    };
  }

  const origBeg = window.openBeginnerModal;
  if (typeof origBeg === 'function') {
    window.openBeginnerModal = function() {
      origBeg.apply(this, arguments);
      hideDollarButtons();
    };
  }

  const origPiggy = window.openPiggyModal;
  if (typeof origPiggy === 'function') {
    window.openPiggyModal = function() {
      origPiggy.apply(this, arguments);
      hideDollarButtons();
    };
  }

  window.claimShopReward = function() {};

  window.openSaveModal = function() {
    if (typeof saveGame === 'function') saveGame();
    const modal = document.getElementById('ev-modal-content');
    const overlay = document.getElementById('ev-modal-overlay');
    if (!modal || !overlay) return;

    const currentLvl = typeof unlockedLvl !== 'undefined' ? unlockedLvl : 1;
    const currentCoins = typeof gold !== 'undefined' ? gold : 500;

    modal.innerHTML =
      '<button class="ev-close-x" onclick="closeEventModal()">✕</button>' +
      '<div class="ev-modal-header">Game Progress</div>' +
      '<div style="background:#fffbeb;border:2.5px solid #c28549;border-radius:18px;padding:16px;margin:6px 0 14px 0;">' +
        '<img src="Save 2.png" alt="Save" style="width:78px;height:78px;object-fit:contain;margin-bottom:8px;">' +
        '<div style="background:#dcfce7;color:#166534;border:1.5px solid #86efac;border-radius:12px;padding:8px;font-size:15px;font-weight:bold;margin-bottom:10px;">✅ Auto-Save Active on Device!</div>' +
        '<div style="color:#5c2d00;font-size:14px;line-height:1.5;">Current Level: <b>' + currentLvl + '</b><br>Saved Coins: <b>' + currentCoins + '</b></div>' +
      '</div>' +
      '<button class="btn-ev-open-green" style="width:100%;padding:12px;font-size:18px;" onclick="if(typeof saveGame===\'function\')saveGame(); closeEventModal();">💾 Save Now & Close</button>';

    overlay.style.display = 'flex';
  };
})();

// ============================================================
// BLOCK 2: আসল AdMob Banner ও Strict Rewarded Ads (অ্যাড ছাড়া রিওয়ার্ড যোগ হবে না)
// ============================================================
(function() {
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

  // ১. সরাসরি কয়েন অ্যাড (উপরের + বাটন)
  window.watchAd = async function(amt) {
    const AdMob = window.Capacitor?.Plugins?.AdMob;
    if (!AdMob) {
      alert('⏳ অ্যাড এখন লোড হচ্ছে না, কিছুক্ষণ পর আবার চেষ্টা করুন।');
      return false;
    }
    try {
      if (!adReady) await AdMob.prepareRewardVideoAd({ adId: REWARD_ID });
      await AdMob.showRewardVideoAd();
      adReady = false;
      AdMob.prepareRewardVideoAd({ adId: REWARD_ID }).then(() => adReady = true).catch(() => {});

      if (amt > 0) {
        gold += amt;
        coins += amt;
        if (typeof saveGame === 'function') saveGame();
        document.querySelectorAll('.g-val').forEach(e => e.innerText = gold);
      }
      return true;
    } catch (e) {
      adReady = false;
      AdMob.prepareRewardVideoAd({ adId: REWARD_ID }).then(() => adReady = true).catch(() => {});
      alert('⏳ এই মুহূর্তে কোনো ভিডিও অ্যাড প্রস্তুত নেই, কয়েক সেকেন্ড পর আবার চেষ্টা করুন।');
      return false;
    }
  };

  // ২. শপ বান্ডেল ও কয়েন প্যাক অ্যাড (অ্যাড শেষ হলেই 1/50 কাউন্টার বাড়বে)
  window.watchShopAdProgress = async function(itemKey, targetAds, rewardCoins, label) {
    const ok = await window.watchAd(0);
    if (!ok) return;

    shopAdCounts[itemKey] = (shopAdCounts[itemKey] || 0) + 1;
    if (shopAdCounts[itemKey] >= targetAds) {
      shopAdCounts[itemKey] = 0;
      localStorage.setItem('candy_shop_ads', JSON.stringify(shopAdCounts));
      gold += rewardCoins;
      coins += rewardCoins;
      if (typeof saveGame === 'function') saveGame();
      document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
      alert('🎉 অভিনন্দন! ' + targetAds + 'টি অ্যাড পূর্ণ হয়েছে! আপনি ' + label + ' (' + rewardCoins + ' Coins) পেয়েছেন!');
    } else {
      localStorage.setItem('candy_shop_ads', JSON.stringify(shopAdCounts));
    }

    const container = document.getElementById('shop-items-container');
    if (container) {
      container.innerHTML = '';
      if (typeof renderShopItems === 'function') renderShopItems();
    }
  };

  // ৩. ডেইলি ফ্রি কয়েন (+8) ও পিগি ব্যাংক ও গিফট বক্স অ্যাড
  window.claimDailyFreeCoinAd = async function() {
    const todayStr = new Date().toDateString();
    let dailyAdData = JSON.parse(localStorage.getItem('candy_free_coin_ads') || '{"date":"","count":0}');
    if (dailyAdData.date !== todayStr) dailyAdData = { date: todayStr, count: 0 };
    if (dailyAdData.count >= 3) return;

    const ok = await window.watchAd(8);
    if (!ok) return;

    dailyAdData.count += 1;
    localStorage.setItem('candy_free_coin_ads', JSON.stringify(dailyAdData));
    alert('🎉 অভিনন্দন! আপনি +8 Coins পেয়েছেন!');
    if (typeof openFreeCoinsModal === 'function') openFreeCoinsModal();
  };

  window.breakPiggyWithAd = async function() {
    const piggyCoins = parseInt(localStorage.getItem('candy_piggy_coins') || '418', 10);
    if (piggyCoins < 200) {
      alert('🔒 পিগি ব্যাংক ভাঙাতে কমপক্ষে ২০০ কয়েন জমা হতে হবে!');
      return;
    }
    const ok = await window.watchAd(0);
    if (!ok) return;

    let piggyAds = parseInt(localStorage.getItem('candy_piggy_ads') || '0', 10) + 1;
    if (piggyAds >= 150) {
      localStorage.setItem('candy_piggy_ads', '0');
      localStorage.setItem('candy_piggy_coins', '0');
      gold += piggyCoins;
      coins += piggyCoins;
      if (typeof saveGame === 'function') saveGame();
      document.querySelectorAll('.g-val').forEach(el => el.textContent = gold);
      alert('🐷🎉 অভিনন্দন! ১৫০টি অ্যাড পূর্ণ হয়েছে এবং আপনি ' + piggyCoins + ' Coins পেয়েছেন!');
      if (typeof closeEventModal === 'function') closeEventModal();
    } else {
      localStorage.setItem('candy_piggy_ads', piggyAds);
      if (typeof openPiggyModal === 'function') openPiggyModal();
    }
  };

  window.claimDailyBoosterGift = async function() {
    const todayStr = new Date().toDateString();
    if (localStorage.getItem('candy_gift_box_date') === todayStr) return;

    const ok = await window.watchAd(0);
    if (!ok) return;

    const allBoosters = ['✂️ Scissors', '🚀 Rocket', '💣 Bomb', '🍟 Chips Packet', '🔄 Repeat', '🌈 5-Color Super Booster'];
    const won = allBoosters[Math.floor(Math.random() * allBoosters.length)];
    localStorage.setItem('candy_gift_box_date', todayStr);
    alert('🎁🎉 অভিনন্দন! আপনি গিফট বক্স থেকে 1x ' + won + ' জিতেছেন!');
    if (typeof openGiftBoxModal === 'function') openGiftBoxModal();
  };
})();
