const STORAGE_VOCAB_KEY = 'mandarin_vocab_top2000_v1';
const STORAGE_DONE_KEY = 'lerntrainer_completed_packets_v1';
const VOCAB_SOURCE_URL = 'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.json';
const PACKET_SIZE = 16;

const STARTER_VOCAB = [
  { rank: 1, hanzi: '的', pinyin: 'de', translation: 'von, Possessivpartikel' },
  { rank: 2, hanzi: '一', pinyin: 'yī', translation: 'eins' },
  { rank: 3, hanzi: '是', pinyin: 'shì', translation: 'sein' },
  { rank: 4, hanzi: '不', pinyin: 'bù', translation: 'nicht, nein' },
  { rank: 5, hanzi: '了', pinyin: 'le', translation: 'Partikel, fertig' },
  { rank: 6, hanzi: '在', pinyin: 'zài', translation: 'in, an' },
  { rank: 7, hanzi: '人', pinyin: 'rén', translation: 'Mensch, Person' },
  { rank: 8, hanzi: '有', pinyin: 'yǒu', translation: 'haben' },
  { rank: 9, hanzi: '我', pinyin: 'wǒ', translation: 'ich' },
  { rank: 10, hanzi: '他', pinyin: 'tā', translation: 'er' },
  { rank: 11, hanzi: '这', pinyin: 'zhè', translation: 'dieser, dies' },
  { rank: 12, hanzi: '中', pinyin: 'zhōng', translation: 'Mitte, in' },
  { rank: 13, hanzi: '大', pinyin: 'dà', translation: 'groß' },
  { rank: 14, hanzi: '来', pinyin: 'lái', translation: 'kommen' },
  { rank: 15, hanzi: '上', pinyin: 'shàng', translation: 'oben, auf' },
  { rank: 16, hanzi: '国', pinyin: 'guó', translation: 'Land, Staat' }
];

const HISTORY_DATA = [
  // Paket 1: Antike bis Frühe Neuzeit
  { rank: 1, event: 'Gründung Roms (Mythos)', year: '-753' },
  { rank: 2, event: 'Tod Alexanders d. Gr.', year: '-323' },
  { rank: 3, event: 'Ermordung Caesars', year: '-44' },
  { rank: 4, event: 'Varusschlacht', year: '9' },
  { rank: 5, event: 'Untergang Westroms', year: '476' },
  { rank: 6, event: 'Kaiserkrönung Karls d. Gr.', year: '800' },
  { rank: 7, event: 'Schlacht bei Hastings', year: '1066' },
  { rank: 8, event: 'Magna Carta', year: '1215' },
  { rank: 9, event: 'Buchdruck (Gutenberg)', year: '1450' },
  { rank: 10, event: 'Eroberung Konstantinopels', year: '1453' },
  { rank: 11, event: 'Kolumbus erreicht Amerika', year: '1492' },
  { rank: 12, event: 'Luthers 95 Thesen', year: '1517' },
  { rank: 13, event: 'Beginn 30-jähriger Krieg', year: '1618' },
  { rank: 14, event: 'Westfälischer Frieden', year: '1648' },
  { rank: 15, event: 'US-Unabhängigkeitserklärung', year: '1776' },
  { rank: 16, event: 'Französische Revolution', year: '1789' },
  // Paket 2: 19. & 20. Jahrhundert
  { rank: 17, event: 'Wiener Kongress', year: '1815' },
  { rank: 18, event: 'Märzrevolution', year: '1848' },
  { rank: 19, event: 'Reichsgründung (DE)', year: '1871' },
  { rank: 20, event: 'Beginn 1. Weltkrieg', year: '1914' },
  { rank: 21, event: 'Oktoberrevolution', year: '1917' },
  { rank: 22, event: 'Ende 1. Weltkrieg', year: '1918' },
  { rank: 23, event: 'Schwarzer Freitag', year: '1929' },
  { rank: 24, event: 'Machtergreifung Hitlers', year: '1933' },
  { rank: 25, event: 'Beginn 2. Weltkrieg', year: '1939' },
  { rank: 26, event: 'Ende 2. Weltkrieg', year: '1945' },
  { rank: 27, event: 'Gründung BRD & DDR', year: '1949' },
  { rank: 28, event: 'Bau der Berliner Mauer', year: '1961' },
  { rank: 29, event: 'Erste Mondlandung', year: '1969' },
  { rank: 30, event: 'Fall der Berliner Mauer', year: '1989' },
  { rank: 31, event: 'Deutsche Wiedervereinigung', year: '1990' },
  { rank: 32, event: 'Euro-Bargeldeinführung', year: '2002' }
];

const TOPIC_FIELDS = {
  chinese: [
    { value: 'hanzi', label: 'Schriftzeichen (Hanzi)' },
    { value: 'pinyin', label: 'Pinyin' },
    { value: 'translation', label: 'Übersetzung' }
  ],
  history: [
    { value: 'event', label: 'Ereignis' },
    { value: 'year', label: 'Jahr' }
  ]
};

let vocabList = [];
let completedPackets = {};
let activeTopic = 'chinese';
let currentScreen = 'start';

let quizState = {
  topic: 'chinese',
  packetIndex: 0,
  from: 'hanzi',
  to: 'translation',
  items: [],
  solvedIndices: new Set(),
  givenUp: false
};

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// DOM
const screens = {
  start: document.getElementById('screen-start'),
  config: document.getElementById('screen-config'),
  quiz: document.getElementById('screen-quiz')
};
const headerTitle = document.getElementById('header-title');
const btnBack = document.getElementById('btn-back');
const vocabStatusText = document.getElementById('vocab-status-text');
const syncCard = document.getElementById('sync-card');
const btnDownloadVocab = document.getElementById('btn-download-vocab');
const downloadFeedback = document.getElementById('download-feedback');

const selectFrom = document.getElementById('select-from');
const selectTo = document.getElementById('select-to');
const configError = document.getElementById('config-error');
const selectPacket = document.getElementById('select-packet');
const packetHint = document.getElementById('packet-hint');
const btnStartQuiz = document.getElementById('btn-start-quiz');

const progressCorrect = document.getElementById('progress-correct');
const progressWrong = document.getElementById('progress-wrong');
const quizPacketLabel = document.getElementById('quiz-packet-label');
const quizCorrectCount = document.getElementById('quiz-correct-count');
const quizWrongCount = document.getElementById('quiz-wrong-count');
const quizGrid = document.getElementById('quiz-grid');
const quizForm = document.getElementById('quiz-form');
const answerInput = document.getElementById('answer-input');
const btnGiveUp = document.getElementById('btn-give-up');
const btnNextPacket = document.getElementById('btn-next-packet');

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove('active'));
  screens[name].classList.add('active');
  currentScreen = name;

  if (name === 'quiz') {
    document.body.classList.add('no-scroll');
    syncViewportHeight();
  } else {
    document.body.classList.remove('no-scroll');
    syncViewportHeight();
  }

  if (name === 'start') {
    headerTitle.textContent = 'Lern-Themen';
    btnBack.classList.add('hidden');
  } else if (name === 'config') {
    headerTitle.textContent = activeTopic === 'chinese' ? 'Chinesisch – Pakete' : 'Geschichte – Pakete';
    btnBack.classList.remove('hidden');
  } else if (name === 'quiz') {
    headerTitle.textContent = `${activeTopic === 'chinese' ? 'Chinesisch' : 'Geschichte'} · Paket ${quizState.packetIndex + 1}`;
    btnBack.classList.remove('hidden');
  }
}

const appEl = document.getElementById('app');

function syncViewportHeight() {
  if (currentScreen === 'quiz' && window.visualViewport) {
    appEl.style.height = `${window.visualViewport.height}px`;
    appEl.style.top = `${window.visualViewport.offsetTop}px`;
    window.scrollTo(0, 0);
  } else {
    appEl.style.height = '';
    appEl.style.top = '';
  }
}

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncViewportHeight);
  window.visualViewport.addEventListener('scroll', syncViewportHeight);
}

document.addEventListener(
  'touchmove',
  (e) => {
    if (currentScreen === 'quiz' && !e.target.closest('.quiz-grid-wrap')) {
      e.preventDefault();
    }
  },
  { passive: false }
);

btnBack.addEventListener('click', () => {
  if (currentScreen === 'config') showScreen('start');
  else if (currentScreen === 'quiz') {
    populatePacketSelect();
    showScreen('config');
  }
});

function loadStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_VOCAB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      vocabList = Array.isArray(parsed) && parsed.length > 0 ? parsed : STARTER_VOCAB;
    } else {
      vocabList = STARTER_VOCAB;
    }
  } catch {
    vocabList = STARTER_VOCAB;
  }

  try {
    completedPackets = JSON.parse(localStorage.getItem(STORAGE_DONE_KEY)) || {};
  } catch {
    completedPackets = {};
  }

  updateVocabStatus();
}

function saveCompletedPacket(topic, packetIndex) {
  if (!completedPackets[topic]) completedPackets[topic] = [];
  if (!completedPackets[topic].includes(packetIndex)) {
    completedPackets[topic].push(packetIndex);
    localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(completedPackets));
  }
}

function getActiveDataset() {
  return activeTopic === 'chinese' ? vocabList : HISTORY_DATA;
}

function updateVocabStatus() {
  const numPackets = Math.ceil(vocabList.length / PACKET_SIZE);
  vocabStatusText.textContent = `${numPackets} Pakete (${vocabList.length} Vokabeln) lokal verfügbar`;
  if (vocabList.length >= 2000) {
    syncCard.classList.add('hidden');
  } else {
    syncCard.classList.remove('hidden');
  }
}

async function downloadTop2000() {
  btnDownloadVocab.disabled = true;
  downloadFeedback.textContent = 'Lade Datenbank herunter…';

  try {
    const res = await fetch(VOCAB_SOURCE_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const cleaned = data
      .filter((entry) => entry.simplified && entry.forms && entry.forms.length > 0)
      .sort((a, b) => (a.frequency ?? 999999) - (b.frequency ?? 999999))
      .slice(0, 2000)
      .map((entry, idx) => {
        const form = entry.forms[0];
        const pinyin = form.transcriptions?.pinyin || '';
        const meanings = Array.isArray(form.meanings) ? form.meanings.slice(0, 3).join(', ') : '';
        return {
          rank: idx + 1,
          hanzi: entry.simplified,
          pinyin: pinyin,
          translation: meanings
        };
      });

    localStorage.setItem(STORAGE_VOCAB_KEY, JSON.stringify(cleaned));
    vocabList = cleaned;
    updateVocabStatus();
  } catch (err) {
    downloadFeedback.textContent = `Fehler beim Laden (${err.message}). Prüfe deine Internetverbindung.`;
    btnDownloadVocab.disabled = false;
  }
}

btnDownloadVocab.addEventListener('click', downloadTop2000);

// Topic-Auswahl
document.querySelectorAll('.topic-card').forEach((card) => {
  card.addEventListener('click', () => {
    activeTopic = card.dataset.topic;
    setupConfigForTopic();
    showScreen('config');
  });
});

function setupConfigForTopic() {
  const fields = TOPIC_FIELDS[activeTopic];
  selectFrom.innerHTML = '';
  selectTo.innerHTML = '';

  fields.forEach((f, i) => {
    const opt1 = document.createElement('option');
    opt1.value = f.value;
    opt1.textContent = f.label;
    selectFrom.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = f.value;
    opt2.textContent = f.label;
    if (i === 1) opt2.selected = true;
    selectTo.appendChild(opt2);
  });

  configError.classList.add('hidden');
  populatePacketSelect();
}

function populatePacketSelect() {
  const data = getActiveDataset();
  const totalPackets = Math.ceil(data.length / PACKET_SIZE);
  const doneList = completedPackets[activeTopic] || [];

  selectPacket.innerHTML = '';
  for (let i = 0; i < totalPackets; i++) {
    const startRank = i * PACKET_SIZE + 1;
    const endRank = Math.min(data.length, (i + 1) * PACKET_SIZE);
    const isDone = doneList.includes(i);
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `${isDone ? '✓ ' : ''}Paket ${i + 1} (Nr. ${startRank}–${endRank})`;
    selectPacket.appendChild(opt);
  }
  updatePacketHint();
}

function updatePacketHint() {
  const idx = parseInt(selectPacket.value, 10) || 0;
  const data = getActiveDataset();
  const start = idx * PACKET_SIZE + 1;
  const end = Math.min(data.length, (idx + 1) * PACKET_SIZE);
  packetHint.textContent = `Dieses Paket enthält ${end - start + 1} Kacheln im 4×4-Raster.`;
}

selectPacket.addEventListener('change', updatePacketHint);
[selectFrom, selectTo].forEach((el) => {
  el.addEventListener('change', () => configError.classList.add('hidden'));
});

function startPacket(packetIndex) {
  const from = selectFrom.value;
  const to = selectTo.value;
  if (from === to) {
    configError.classList.remove('hidden');
    return;
  }

  const data = getActiveDataset();
  const start = packetIndex * PACKET_SIZE;
  const slice = data.slice(start, start + PACKET_SIZE);

  quizState = {
    topic: activeTopic,
    packetIndex,
    from,
    to,
    items: slice,
    solvedIndices: new Set(),
    givenUp: false
  };

  showScreen('quiz');
  renderGrid();
  updateProgress();
  answerInput.value = '';
  answerInput.disabled = false;
  btnGiveUp.classList.remove('hidden');
  btnNextPacket.classList.add('hidden');
  answerInput.focus({ preventScroll: true });
}

btnStartQuiz.addEventListener('click', () => {
  const packetIndex = parseInt(selectPacket.value, 10) || 0;
  startPacket(packetIndex);
});

function renderGrid() {
  quizGrid.innerHTML = '';
  quizPacketLabel.textContent = `Paket ${quizState.packetIndex + 1}`;

  quizState.items.forEach((item, idx) => {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.index = idx;

    const promptEl = document.createElement('div');
    promptEl.className = 'tile-prompt' + (quizState.from === 'hanzi' ? ' hanzi-lg' : '');
    promptEl.textContent = item[quizState.from];

    const answerEl = document.createElement('div');
    answerEl.className = 'tile-answer hidden';
    answerEl.textContent = item[quizState.to];

    tile.appendChild(promptEl);
    tile.appendChild(answerEl);
    quizGrid.appendChild(tile);
  });
}

function updateProgress() {
  const total = quizState.items.length || 1;
  const solved = quizState.solvedIndices.size;
  const missed = quizState.givenUp ? total - solved : 0;

  progressCorrect.style.width = `${(solved / total) * 100}%`;
  progressWrong.style.width = `${(missed / total) * 100}%`;

  quizCorrectCount.textContent = `✓ ${solved} / ${total}`;
  if (missed > 0) {
    quizWrongCount.textContent = `✕ ${missed}`;
    quizWrongCount.classList.remove('hidden');
  } else {
    quizWrongCount.classList.add('hidden');
  }
}

function normalize(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff-]/g, '')
    .trim();
}

function isMatch(userInput, targetValue, fieldType) {
  const normUser = normalize(userInput);
  if (!normUser) return false;

  if (fieldType === 'translation' || fieldType === 'event') {
    const parts = String(targetValue).split(/[,;/]/).map((p) => normalize(p)).filter(Boolean);
    return parts.some((p) => p === normUser);
  }

  return normUser === normalize(targetValue);
}

function tryMatchInput(rawValue) {
  if (quizState.givenUp) return false;

  let matchedAny = false;
  quizState.items.forEach((item, idx) => {
    if (quizState.solvedIndices.has(idx)) return;
    if (isMatch(rawValue, item[quizState.to], quizState.to)) {
      quizState.solvedIndices.add(idx);
      const tile = quizGrid.querySelector(`.tile[data-index="${idx}"]`);
      if (tile) {
        tile.classList.add('solved');
        tile.querySelector('.tile-answer').classList.remove('hidden');
      }
      matchedAny = true;
    }
  });

  if (matchedAny) {
    answerInput.value = '';
    updateProgress();

    if (quizState.solvedIndices.size === quizState.items.length) {
      saveCompletedPacket(quizState.topic, quizState.packetIndex);
      finishRound();
    }
  }
  return matchedAny;
}

// Sofortige Erkennung beim Tippen (wie Sporcle)
answerInput.addEventListener('input', () => {
  tryMatchInput(answerInput.value);
});

quizForm.addEventListener('submit', (e) => {
  e.preventDefault();
  tryMatchInput(answerInput.value);
});

function finishRound() {
  answerInput.disabled = true;
  btnGiveUp.classList.add('hidden');

  const data = getActiveDataset();
  const totalPackets = Math.ceil(data.length / PACKET_SIZE);
  if (quizState.packetIndex + 1 < totalPackets) {
    btnNextPacket.classList.remove('hidden');
  }
}

btnGiveUp.addEventListener('click', () => {
  quizState.givenUp = true;
  quizState.items.forEach((item, idx) => {
    if (!quizState.solvedIndices.has(idx)) {
      const tile = quizGrid.querySelector(`.tile[data-index="${idx}"]`);
      if (tile) {
        tile.classList.add('missed');
        tile.querySelector('.tile-answer').classList.remove('hidden');
      }
    }
  });
  updateProgress();
  finishRound();
});

btnNextPacket.addEventListener('click', () => {
  startPacket(quizState.packetIndex + 1);
});

loadStorage();
