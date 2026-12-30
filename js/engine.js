const LearnEngine = (() => {
  const STORAGE_DONE_KEY = 'lerntrainer_done_modular_v1';
  const STORAGE_PREFS_KEY = 'lerntrainer_prefs_modular_v1';
  const STORAGE_IMG_CACHE_KEY = 'lerntrainer_wiki_imgs_v1';

  const TONE_MAP = {
    'ā': ['a', 1], 'á': ['a', 2], 'ǎ': ['a', 3], 'à': ['a', 4],
    'ē': ['e', 1], 'é': ['e', 2], 'ě': ['e', 3], 'è': ['e', 4],
    'ī': ['i', 1], 'í': ['i', 2], 'ǐ': ['i', 3], 'ì': ['i', 4],
    'ō': ['o', 1], 'ó': ['o', 2], 'ǒ': ['o', 3], 'ò': ['o', 4],
    'ū': ['u', 1], 'ú': ['u', 2], 'ǔ': ['u', 3], 'ù': ['u', 4],
    'ǖ': ['v', 1], 'ǘ': ['v', 2], 'ǚ': ['v', 3], 'ǜ': ['v', 4], 'ü': ['v', 0]
  };

  let completed = {};
  let imgCache = {};
  let prefs = {
    requireTones: false,
    historyDir: 'event_to_year',
    polShow: 'photo',
    polAsk: 'name'
  };

  function initStorage() {
    try { completed = JSON.parse(localStorage.getItem(STORAGE_DONE_KEY)) || {}; } catch {}
    try { imgCache = JSON.parse(localStorage.getItem(STORAGE_IMG_CACHE_KEY)) || {}; } catch {}
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PREFS_KEY));
      if (saved) prefs = { ...prefs, ...saved };
    } catch {}
  }

  function getPrefs() { return prefs; }
  function updatePrefs(patch) {
    prefs = { ...prefs, ...patch };
    localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
  }

  function isCategoryDone(topicId, catId) {
    return (completed[topicId] || []).includes(catId);
  }

  function markCategoryDone(topicId, catId) {
    if (!completed[topicId]) completed[topicId] = [];
    if (!completed[topicId].includes(catId)) {
      completed[topicId].push(catId);
      localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(completed));
    }
  }

  async function loadJSON(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Konnte ${path} nicht laden (${res.status})`);
    return res.json();
  }

  async function loadWikiPhoto(wikiTitle, imgEl, placeholderEl) {
    if (!wikiTitle) return;
    if (imgCache[wikiTitle]) {
      imgEl.src = imgCache[wikiTitle];
      imgEl.classList.remove('hidden');
      placeholderEl.classList.add('hidden');
      return;
    }
    try {
      const res = await fetch(`https://de.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`);
      if (!res.ok) return;
      const data = await res.json();
      const url = data.thumbnail?.source;
      if (url) {
        imgCache[wikiTitle] = url;
        try { localStorage.setItem(STORAGE_IMG_CACHE_KEY, JSON.stringify(imgCache)); } catch {}
        imgEl.src = url;
        imgEl.classList.remove('hidden');
        placeholderEl.classList.add('hidden');
      }
    } catch {}
  }

  function normPlain(str) {
    return String(str)
      .toLowerCase()
      .replace(/ü/g, 'v')
      .replace(/ä/g, 'a')
      .replace(/ö/g, 'o')
      .replace(/ß/g, 'ss')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\u4e00-\u9fff-]/g, '')
      .trim();
  }

  function pinyinToNumbered(pinyin) {
    return String(pinyin)
      .toLowerCase()
      .split(/[\s']+/)
      .filter(Boolean)
      .map((syl) => {
        let tone = '', out = '';
        for (const ch of syl) {
          if (TONE_MAP[ch]) {
            out += TONE_MAP[ch][0];
            if (TONE_MAP[ch][1] > 0) tone = String(TONE_MAP[ch][1]);
          } else if (/[a-z0-9]/.test(ch)) {
            out += ch;
          }
        }
        return out + tone;
      })
      .join('');
  }

  function matchField(userInput, targetValue, matchType) {
    if (matchType === 'pinyin') {
      if (!prefs.requireTones) {
        const u = normPlain(userInput);
        return u.length > 0 && u === normPlain(targetValue);
      }
      const uNum = pinyinToNumbered(userInput);
      return uNum.length > 0 && uNum === pinyinToNumbered(targetValue);
    }
    const u = normPlain(userInput);
    if (!u) return false;
    const parts = String(targetValue).split(/[,;/]/).map((p) => normPlain(p)).filter(Boolean);
    return parts.some((p) => p === u);
  }

  function resolveCategoryConfig(cat) {
    const resolved = { ...cat, targets: [...cat.targets] };

    if (cat.dynamicMode === 'event_direction') {
      if (prefs.historyDir === 'year_to_event') {
        resolved.prompt = 'year';
        resolved.targets = [{ field: 'event', match: 'list' }];
        resolved.placeholder = 'Ereignis eintippen…';
      } else {
        resolved.prompt = 'event';
        resolved.targets = [{ field: 'year', match: 'list' }];
        resolved.placeholder = 'Jahreszahl eintippen…';
      }
    } else if (cat.dynamicMode === 'politics_mode') {
      resolved.prompt = prefs.polShow;
      resolved.layout = prefs.polShow === 'photo' ? 'photo-3' : 'grid-4';
      resolved.targets = [{ field: prefs.polAsk, match: 'list' }];
      resolved.placeholder = prefs.polAsk === 'name' ? 'Name eintippen…' : 'Ressort eintippen…';
    } else if (cat.targets.some((t) => t.match === 'pinyin')) {
      resolved.placeholder = prefs.requireTones
        ? 'Pinyin mit Ton (ni3) oder Deutsch…'
        : 'Pinyin oder Deutsch eintippen…';
    }

    return resolved;
  }

  function createSession(topicId, rawCategory) {
    const config = resolveCategoryConfig(rawCategory);
    const state = {
      topicId,
      config,
      items: config.items,
      progress: config.items.map(() => config.targets.map(() => false)),
      givenUp: false
    };

    function getTileStatus(idx) {
      const flags = state.progress[idx];
      if (flags.every(Boolean)) return 'solved';
      if (flags.some(Boolean)) return 'partial';
      return 'none';
    }

    function checkInput(rawValue) {
      if (state.givenUp) return { matchedIndices: [], allSolved: false };
      const matchedIndices = [];

      state.items.forEach((item, idx) => {
        let changed = false;
        config.targets.forEach((t, tIdx) => {
          if (!state.progress[idx][tIdx] && matchField(rawValue, item[t.field], t.match)) {
            state.progress[idx][tIdx] = true;
            changed = true;
          }
        });
        if (changed) matchedIndices.push(idx);
      });

      const allSolved = state.items.every((_, idx) => getTileStatus(idx) === 'solved');
      if (allSolved) markCategoryDone(topicId, config.id);
      return { matchedIndices, allSolved };
    }

    function giveUp() { state.givenUp = true; }

    function getStats() {
      const total = state.items.length || 1;
      let green = 0, yellow = 0, red = 0;
      state.items.forEach((_, idx) => {
        const st = getTileStatus(idx);
        if (st === 'solved') green++;
        else if (state.givenUp) red++;
        else if (st === 'partial') yellow++;
      });
      return { total, green, yellow, red };
    }

    return { state, getTileStatus, checkInput, giveUp, getStats };
  }

  return {
    initStorage, getPrefs, updatePrefs, isCategoryDone,
    loadJSON, loadWikiPhoto, createSession
  };
})();
