(() => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  LearnEngine.initStorage();

  const appEl = document.getElementById('app');
  const screens = {
    start: document.getElementById('screen-start'),
    config: document.getElementById('screen-config'),
    quiz: document.getElementById('screen-quiz')
  };
  const headerTitle = document.getElementById('header-title');
  const btnBack = document.getElementById('btn-back');
  const topicGrid = document.getElementById('topic-grid');
  const settingsSlot = document.getElementById('settings-slot');
  const categoryList = document.getElementById('category-list');

  const progressCorrect = document.getElementById('progress-correct');
  const progressPartial = document.getElementById('progress-partial');
  const progressWrong = document.getElementById('progress-wrong');
  const quizCatLabel = document.getElementById('quiz-cat-label');
  const quizGreenCount = document.getElementById('quiz-green-count');
  const quizYellowCount = document.getElementById('quiz-yellow-count');
  const quizRedCount = document.getElementById('quiz-red-count');
  const quizGridWrap = document.getElementById('quiz-grid-wrap');
  const quizGrid = document.getElementById('quiz-grid');
  const quizForm = document.getElementById('quiz-form');
  const answerInput = document.getElementById('answer-input');
  const btnGiveUp = document.getElementById('btn-give-up');
  const btnBackCats = document.getElementById('btn-back-cats');

  let topicsRegistry = [];
  let topicDataCache = {};
  let activeTopicMeta = null;
  let activeSession = null;
  let currentScreen = 'start';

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

  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove('active'));
    screens[name].classList.add('active');
    currentScreen = name;

    document.body.classList.toggle('no-scroll', name === 'quiz');
    syncViewportHeight();

    if (name === 'start') {
      headerTitle.textContent = 'Lern-Themen';
      btnBack.classList.add('hidden');
    } else if (name === 'config') {
      headerTitle.textContent = `${activeTopicMeta.title} – Kategorien`;
      btnBack.classList.remove('hidden');
      renderCategoryList();
    } else if (name === 'quiz') {
      headerTitle.textContent = activeSession.state.config.title;
      btnBack.classList.remove('hidden');
    }
  }

  btnBack.addEventListener('click', () => {
    if (currentScreen === 'config') showScreen('start');
    else if (currentScreen === 'quiz') showScreen('config');
  });
  btnBackCats.addEventListener('click', () => showScreen('config'));

  async function boot() {
    try {
      topicsRegistry = await LearnEngine.loadJSON('./data/topics.json');
      renderStartScreen();
    } catch (err) {
      topicGrid.innerHTML = `<p class="error-text">Fehler beim Laden von topics.json: ${err.message}</p>`;
    }
  }

  function renderStartScreen() {
    topicGrid.innerHTML = '';
    topicsRegistry.forEach((topic) => {
      const btn = document.createElement('button');
      btn.className = 'topic-card';
      btn.innerHTML = `
        <span class="topic-icon">${topic.icon || '📚'}</span>
        <div class="topic-info">
          <h2>${topic.title}</h2>
          <p>${topic.subtitle || ''}</p>
        </div>
        <span class="chevron">›</span>
      `;
      btn.addEventListener('click', () => openTopic(topic));
      topicGrid.appendChild(btn);
    });
  }

  async function openTopic(topicMeta) {
    activeTopicMeta = topicMeta;
    if (!topicDataCache[topicMeta.id]) {
      topicDataCache[topicMeta.id] = await LearnEngine.loadJSON('./' + topicMeta.dataFile);
    }
    renderSettings(topicMeta.settings);
    showScreen('config');
  }

  function renderSettings(settings) {
    settingsSlot.innerHTML = '';
    if (!settings) return;
    const prefs = LearnEngine.getPrefs();
    const card = document.createElement('div');
    card.className = 'card';

    if (settings.type === 'pinyin_tones') {
      card.innerHTML = `
        <h3>Pinyin-Eingabe</h3>
        <div class="segmented-control">
          <button type="button" id="set-forgiving" class="seg-btn ${!prefs.requireTones ? 'active' : ''}">Ohne Töne</button>
          <button type="button" id="set-tones" class="seg-btn ${prefs.requireTones ? 'active' : ''}">Mit Tönen (ni3)</button>
        </div>
        <p class="small-text">${settings.hint || ''}</p>
      `;
      settingsSlot.appendChild(card);
      card.querySelector('#set-forgiving').addEventListener('click', () => {
        LearnEngine.updatePrefs({ requireTones: false });
        renderSettings(settings);
      });
      card.querySelector('#set-tones').addEventListener('click', () => {
        LearnEngine.updatePrefs({ requireTones: true });
        renderSettings(settings);
      });
    } else if (settings.type === 'event_direction') {
      card.innerHTML = `
        <h3>Richtung (für Ereignis-Kategorien)</h3>
        <div class="segmented-control">
          <button type="button" id="set-ey" class="seg-btn ${prefs.historyDir === 'event_to_year' ? 'active' : ''}">Ereignis → Jahr</button>
          <button type="button" id="set-ye" class="seg-btn ${prefs.historyDir === 'year_to_event' ? 'active' : ''}">Jahr → Ereignis</button>
        </div>
      `;
      settingsSlot.appendChild(card);
      card.querySelector('#set-ey').addEventListener('click', () => {
        LearnEngine.updatePrefs({ historyDir: 'event_to_year' });
        renderSettings(settings);
      });
      card.querySelector('#set-ye').addEventListener('click', () => {
        LearnEngine.updatePrefs({ historyDir: 'year_to_event' });
        renderSettings(settings);
      });
    } else if (settings.type === 'politics_mode') {
      const showOpts = settings.showOptions.map((o) => `<option value="${o.value}" ${prefs.polShow === o.value ? 'selected' : ''}>${o.label}</option>`).join('');
      const askOpts = settings.askOptions.map((o) => `<option value="${o.value}" ${prefs.polAsk === o.value ? 'selected' : ''}>${o.label}</option>`).join('');
      card.innerHTML = `
        <h3>Abfrage-Modus</h3>
        <div class="form-row">
          <div class="form-group">
            <label for="pol-show">Anzeige:</label>
            <select id="pol-show">${showOpts}</select>
          </div>
          <div class="form-group">
            <label for="pol-ask">Gesucht:</label>
            <select id="pol-ask">${askOpts}</select>
          </div>
        </div>
        <p id="pol-error" class="error-text ${prefs.polShow === prefs.polAsk ? '' : 'hidden'}">Anzeige und Gesucht dürfen nicht identisch sein.</p>
      `;
      settingsSlot.appendChild(card);
      const selShow = card.querySelector('#pol-show');
      const selAsk = card.querySelector('#pol-ask');
      const errEl = card.querySelector('#pol-error');
      const onChange = () => {
        LearnEngine.updatePrefs({ polShow: selShow.value, polAsk: selAsk.value });
        errEl.classList.toggle('hidden', selShow.value !== selAsk.value);
      };
      selShow.addEventListener('change', onChange);
      selAsk.addEventListener('change', onChange);
    }
  }

  function renderCategoryList() {
    categoryList.innerHTML = '';
    const data = topicDataCache[activeTopicMeta.id];
    data.categories.forEach((cat) => {
      const isDone = LearnEngine.isCategoryDone(activeTopicMeta.id, cat.id);
      const btn = document.createElement('button');
      btn.className = 'cat-card' + (isDone ? ' done' : '');
      btn.innerHTML = `
        <div class="cat-info">
          <h2>${cat.title}</h2>
          <p>${cat.items.length} Einträge</p>
        </div>
        ${isDone ? '<span class="cat-badge">✓ Gelöst</span>' : ''}
        <span class="chevron">›</span>
      `;
      btn.addEventListener('click', () => startCategory(cat));
      categoryList.appendChild(btn);
    });
  }

  function startCategory(cat) {
    const prefs = LearnEngine.getPrefs();
    if (cat.dynamicMode === 'politics_mode' && prefs.polShow === prefs.polAsk) return;

    activeSession = LearnEngine.createSession(activeTopicMeta.id, cat);
    const cfg = activeSession.state.config;

    quizCatLabel.textContent = cfg.title;
    answerInput.placeholder = cfg.placeholder || 'Antwort eintippen…';
    answerInput.value = '';
    answerInput.disabled = false;
    btnGiveUp.classList.remove('hidden');
    btnBackCats.classList.add('hidden');

    showScreen('quiz');
    renderQuizGrid();
    updateProgressUI();
    quizGridWrap.scrollTop = 0;
    answerInput.focus({ preventScroll: true });
  }

  function renderQuizGrid() {
    const { config, items } = activeSession.state;
    quizGrid.innerHTML = '';
    quizGrid.className = 'quiz-grid';
    if (config.layout === 'photo-3') quizGrid.classList.add('photo-grid');
    else if (config.layout === 'wide-2') quizGrid.classList.add('war-grid');

    items.forEach((item, idx) => {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.index = idx;

      if (config.prompt === 'photo') {
        tile.innerHTML = `
          <div class="tile-photo-placeholder">${config.photoIcon || '🖼️'}</div>
          <img class="tile-photo hidden" alt="Foto" />
        `;
        LearnEngine.loadWikiPhoto(item.wiki, tile.querySelector('img'), tile.querySelector('.tile-photo-placeholder'));
      } else {
        const promptVal = String(item[config.prompt] || '').split(',')[0];
        const cls = config.promptLarge ? 'tile-prompt' : 'tile-prompt text-sm';
        tile.innerHTML = `<div class="${cls}">${promptVal}</div>`;
      }

      config.targets.forEach((t, tIdx) => {
        const rawVal = String(item[t.field] || '');
        const displayVal = t.maxShow
          ? rawVal.split(',').slice(0, t.maxShow).join(', ')
          : rawVal.split(',')[0];
        const sub = document.createElement('div');
        sub.className = `tile-sub ${t.style || ''} hidden`;
        sub.dataset.targetIdx = tIdx;
        sub.textContent = (t.prefix || '') + displayVal;
        tile.appendChild(sub);
      });

      quizGrid.appendChild(tile);
    });
  }

  function updateTileUI(idx) {
    const tile = quizGrid.querySelector(`.tile[data-index="${idx}"]`);
    if (!tile) return;
    const st = activeSession.getTileStatus(idx);
    const flags = activeSession.state.progress[idx];
    const givenUp = activeSession.state.givenUp;

    tile.classList.remove('partial', 'solved', 'missed');
    if (st === 'solved') tile.classList.add('solved');
    else if (givenUp) tile.classList.add('missed');
    else if (st === 'partial') tile.classList.add('partial');

    flags.forEach((solved, tIdx) => {
      const el = tile.querySelector(`.tile-sub[data-target-idx="${tIdx}"]`);
      if (el && (solved || givenUp)) el.classList.remove('hidden');
    });
  }

  function updateProgressUI() {
    const { total, green, yellow, red } = activeSession.getStats();
    progressCorrect.style.width = `${(green / total) * 100}%`;
    progressPartial.style.width = `${(yellow / total) * 100}%`;
    progressWrong.style.width = `${(red / total) * 100}%`;

    quizGreenCount.textContent = `✓ ${green}/${total}`;
    quizYellowCount.textContent = `◐ ${yellow}`;
    quizYellowCount.classList.toggle('hidden', yellow === 0);
    quizRedCount.textContent = `✕ ${red}`;
    quizRedCount.classList.toggle('hidden', red === 0);
  }

  function handleInput() {
    if (!activeSession) return;
    const { matchedIndices, allSolved } = activeSession.checkInput(answerInput.value);
    if (matchedIndices.length > 0) {
      matchedIndices.forEach(updateTileUI);
      answerInput.value = '';
      updateProgressUI();
      if (allSolved) finishRound();
    }
  }

  answerInput.addEventListener('input', handleInput);
  quizForm.addEventListener('submit', (e) => { e.preventDefault(); handleInput(); });

  function finishRound() {
    answerInput.disabled = true;
    btnGiveUp.classList.add('hidden');
    btnBackCats.classList.remove('hidden');
  }

  btnGiveUp.addEventListener('click', () => {
    activeSession.giveUp();
    activeSession.state.items.forEach((_, idx) => updateTileUI(idx));
    updateProgressUI();
    finishRound();
  });

  boot();
})();
