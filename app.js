const STORAGE_VOCAB_KEY = 'mandarin_vocab_top2000_v1';
const STORAGE_CONFIG_KEY = 'mandarin_quiz_config_v1';
const VOCAB_SOURCE_URL = 'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.json';

// Eingebauter Starter-Datensatz (damit die App sofort offline funktioniert)
const STARTER_VOCAB = [
  { rank: 1, hanzi: '的', pinyin: 'de', translation: 'Possessivpartikel, von' },
  { rank: 2, hanzi: '一', pinyin: 'yī', translation: 'eins' },
  { rank: 3, hanzi: '是', pinyin: 'shì', translation: 'sein' },
  { rank: 4, hanzi: '不', pinyin: 'bù', translation: 'nicht, nein' },
  { rank: 5, hanzi: '了', pinyin: 'le', translation: 'Partikel für abgeschlossene Handlung' },
  { rank: 6, hanzi: '在', pinyin: 'zài', translation: 'in, an, sich befinden' },
  { rank: 7, hanzi: '人', pinyin: 'rén', translation: 'Mensch, Person' },
  { rank: 8, hanzi: '有', pinyin: 'yǒu', translation: 'haben, es gibt' },
  { rank: 9, hanzi: '我', pinyin: 'wǒ', translation: 'ich' },
  { rank: 10, hanzi: '他', pinyin: 'tā', translation: 'er' },
  { rank: 11, hanzi: '这', pinyin: 'zhè', translation: 'dieser, diese, dieses' },
  { rank: 12, hanzi: '中', pinyin: 'zhōng', translation: 'Mitte, in' },
  { rank: 13, hanzi: '大', pinyin: 'dà', translation: 'groß' },
  { rank: 14, hanzi: '来', pinyin: 'lái', translation: 'kommen' },
  { rank: 15, hanzi: '上', pinyin: 'shàng', translation: 'oben, auf, hinaufgehen' },
  { rank: 16, hanzi: '国', pinyin: 'guó', translation: 'Land, Staat' },
  { rank: 17, hanzi: '个', pinyin: 'gè', translation: 'allgemeines Zählwort' },
  { rank: 18, hanzi: '到', pinyin: 'dào', translation: 'ankommen, bis' },
  { rank: 19, hanzi: '说', pinyin: 'shuō', translation: 'sprechen, sagen' },
  { rank: 20, hanzi: '们', pinyin: 'men', translation: 'Pluralpartikel' }
];

const LABELS = {
  hanzi: 'Mandarin Schriftzeichen',
  pinyin: 'Pinyin',
  translation: 'Übersetzung'
};

let vocabList = [];
let quizState = {
  from: 'hanzi',
  to: 'translation',
  items: [],
  index: 0,
  correct: 0
};

// Service Worker registrieren
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// DOM Elemente
const screens = {
  start: document.getElementById('screen-start'),
  config: document.getElementById('screen-config'),
  quiz: document.getElementById('screen-quiz'),
  summary: document.getElementById('screen-summary')
};
const headerTitle = document.getElementById('header-title');
const btnBack = document.getElementById('btn-back');
const vocabStatusText = document.getElementById('vocab-status-text');
const btnDownloadVocab = document.getElementById('btn-download-vocab');
const downloadFeedback = document.getElementById('download-feedback');

const selectFrom = document.getElementById('select-from');
const selectTo = document.getElementById('select-to');
const configError = document.getElementById('config-error');
const inputStart = document.getElementById('input-start');
const inputCount = document.getElementById('input-count');
const rangeHint = document.getElementById('range-hint');
const btnStartQuiz = document.getElementById('btn-start-quiz');

const progressBar = document.getElementById('progress-bar');
const quizCounter = document.getElementById('quiz-counter');
const quizRank = document.getElementById('quiz-rank');
const quizScore = document.getElementById('quiz-score');
const promptLabel = document.getElementById('prompt-label');
const promptValue = document.getElementById('prompt-value');
const quizForm = document.getElementById('quiz-form');
const answerLabel = document.getElementById('answer-label');
const answerInput = document.getElementById('answer-input');
const resultBox = document.getElementById('result-box');
const resultStatus = document.getElementById('result-status');
const resultDetails = document.getElementById('result-details');
const btnNext = document.getElementById('btn-next');

const summaryScore = document.getElementById('summary-score');
const summaryPercent = document.getElementById('summary-percent');
const btnRestart = document.getElementById('btn-restart');

let currentScreen = 'start';

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove('active'));
  screens[name].classList.add('active');
  currentScreen = name;

  if (name === 'start') {
    headerTitle.textContent = 'Lern-Themen';
    btnBack.classList.add('hidden');
  } else if (name === 'config') {
    headerTitle.textContent = 'Chinesisch – Einstellungen';
    btnBack.classList.remove('hidden');
    updateRangeHint();
  } else if (name === 'quiz') {
    headerTitle.textContent = 'Abfrage';
    btnBack.classList.remove('hidden');
  } else if (name === 'summary') {
    headerTitle.textContent = 'Ergebnis';
    btnBack.classList.remove('hidden');
  }
}

btnBack.addEventListener('click', () => {
  if (currentScreen === 'config') showScreen('start');
  else if (currentScreen === 'quiz' || currentScreen === 'summary') showScreen('config');
});

// Vokabeln aus localStorage laden
function loadVocab() {
  try {
    const raw = localStorage.getItem(STORAGE_VOCAB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        vocabList = parsed;
      } else {
        vocabList = STARTER_VOCAB;
      }
    } else {
      vocabList = STARTER_VOCAB;
    }
  } catch {
    vocabList = STARTER_VOCAB;
  }
  updateVocabStatus();
}

function updateVocabStatus() {
  vocabStatusText.textContent = `${vocabList.length} Vokabeln im lokalen Speicher`;
  inputStart.max = vocabList.length;
  updateRangeHint();
}

function updateRangeHint() {
  const start = Math.max(1, parseInt(inputStart.value, 10) || 1);
  const count = Math.max(1, parseInt(inputCount.value, 10) || 1);
  const end = Math.min(vocabList.length, start + count - 1);
  rangeHint.textContent = `Abfrage von Rang #${start} bis #${end} (verfügbar: ${vocabList.length} Vokabeln).`;
}

// Top 2000 Vokabeln von GitHub (complete-hsk-vocabulary) laden und im localStorage speichern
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
    downloadFeedback.textContent = `Erfolgreich! ${cleaned.length} Vokabeln lokal gespeichert.`;
  } catch (err) {
    downloadFeedback.textContent = `Fehler beim Laden (${err.message}). Prüfe deine Internetverbindung.`;
  } finally {
    btnDownloadVocab.disabled = false;
  }
}

btnDownloadVocab.addEventListener('click', downloadTop2000);

// Thema wählen
document.querySelector('.topic-card').addEventListener('click', () => {
  showScreen('config');
});

// Einstellungen speichern & laden
function loadConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_CONFIG_KEY));
    if (saved) {
      selectFrom.value = saved.from || 'hanzi';
      selectTo.value = saved.to || 'translation';
      inputStart.value = saved.start || 1;
      inputCount.value = saved.count || 20;
    }
  } catch {}
}

function saveConfig() {
  localStorage.setItem(
    STORAGE_CONFIG_KEY,
    JSON.stringify({
      from: selectFrom.value,
      to: selectTo.value,
      start: parseInt(inputStart.value, 10) || 1,
      count: parseInt(inputCount.value, 10) || 20
    })
  );
}

[selectFrom, selectTo, inputStart, inputCount].forEach((el) => {
  el.addEventListener('change', () => {
    configError.classList.add('hidden');
    updateRangeHint();
    saveConfig();
  });
});

// Abfrage starten
btnStartQuiz.addEventListener('click', () => {
  const from = selectFrom.value;
  const to = selectTo.value;

  if (from === to) {
    configError.classList.remove('hidden');
    return;
  }

  const start = Math.max(1, Math.min(vocabList.length, parseInt(inputStart.value, 10) || 1));
  const count = Math.max(1, parseInt(inputCount.value, 10) || 10);
  const slice = vocabList.slice(start - 1, start - 1 + count);

  quizState = {
    from,
    to,
    items: slice,
    index: 0,
    correct: 0
  };

  saveConfig();
  showScreen('quiz');
  renderQuestion();
});

function renderQuestion() {
  const item = quizState.items[quizState.index];
  const total = quizState.items.length;

  progressBar.style.width = `${(quizState.index / total) * 100}%`;
  quizCounter.textContent = `${quizState.index + 1} / ${total}`;
  quizRank.textContent = `Rang #${item.rank}`;
  quizScore.textContent = `Richtig: ${quizState.correct}`;

  promptLabel.textContent = LABELS[quizState.from];
  promptValue.textContent = item[quizState.from];

  answerLabel.textContent = `Eingabe (${LABELS[quizState.to]}):`;
  answerInput.value = '';
  answerInput.disabled = false;
  quizForm.classList.remove('hidden');
  resultBox.classList.add('hidden');
  answerInput.focus();
}

// Normalisierung für faire Pinyin- und Text-Prüfung (ohne Tonzeichen akzeptiert)
function normalize(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff]/g, '')
    .trim();
}

function checkAnswer(userInput, targetValue, fieldType) {
  const normUser = normalize(userInput);
  if (!normUser) return false;

  if (fieldType === 'translation') {
    const parts = targetValue.split(/[,;/]/).map((p) => normalize(p)).filter(Boolean);
    return parts.some((p) => p === normUser || (normUser.length >= 3 && p.includes(normUser)));
  }

  return normUser === normalize(targetValue);
}

quizForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const item = quizState.items[quizState.index];
  const isCorrect = checkAnswer(answerInput.value, item[quizState.to], quizState.to);

  if (isCorrect) {
    quizState.correct++;
    resultStatus.textContent = '✓ Richtig!';
    resultStatus.className = 'result-status ok';
  } else {
    resultStatus.textContent = '✕ Leider falsch';
    resultStatus.className = 'result-status bad';
  }

  resultDetails.innerHTML = `
    <strong>Hanzi:</strong> ${item.hanzi}<br/>
    <strong>Pinyin:</strong> ${item.pinyin}<br/>
    <strong>Übersetzung:</strong> ${item.translation}
  `;

  quizForm.classList.add('hidden');
  resultBox.classList.remove('hidden');
  quizScore.textContent = `Richtig: ${quizState.correct}`;
});

btnNext.addEventListener('click', () => {
  quizState.index++;
  if (quizState.index >= quizState.items.length) {
    progressBar.style.width = '100%';
    const total = quizState.items.length;
    const pct = Math.round((quizState.correct / total) * 100);
    summaryScore.textContent = `${quizState.correct} / ${total}`;
    summaryPercent.textContent = `Trefferquote: ${pct}%`;
    showScreen('summary');
  } else {
    renderQuestion();
  }
});

btnRestart.addEventListener('click', () => {
  showScreen('config');
});

// Initialisierung
loadVocab();
loadConfig();
