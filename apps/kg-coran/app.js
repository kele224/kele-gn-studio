/* # Kele-GN # — Application KG Coran (API vérifiées + cache local + repli mémoire sandbox) */
(() => {
  'use strict';

  // --- 1. STOCKAGE SÛR (localStorage/sessionStorage avec repli mémoire pour iframe srcdoc) ---
  function createSafeStorage(kind) {
    const mem = new Map();
    let backend = null;
    try {
      const candidate = window[kind];
      const testKey = '__kelegn_test__';
      candidate.setItem(testKey, '1');
      candidate.removeItem(testKey);
      backend = candidate;
    } catch {
      backend = null;
    }
    return {
      isPersistent: () => backend !== null,
      get(key, fallback = null) {
        try {
          const raw = backend ? backend.getItem(key) : mem.get(key);
          return raw == null ? fallback : JSON.parse(raw);
        } catch {
          return fallback;
        }
      },
      set(key, value) {
        const serialized = JSON.stringify(value);
        try {
          if (backend) backend.setItem(key, serialized);
          else mem.set(key, serialized);
        } catch {
          mem.set(key, serialized);
        }
      }
    };
  }

  const store = createSafeStorage('localStorage');

  // --- 2. ENDPOINTS API VÉRIFIÉS (zéro texte Coran/Hadith codé en dur) ---
  const API = {
    surahList: 'https://api.alquran.cloud/v1/surah',
    surahBoth: (s) => `https://api.alquran.cloud/v1/surah/${s}/editions/quran-uthmani,fr.hamidullah`,
    frAudioEditions: 'https://api.alquran.cloud/v1/edition?format=audio&language=fr&type=versebyverse',
    surahAudioEdition: (s, ed) => `https://api.alquran.cloud/v1/surah/${s}/${ed}`,
    everyAyah: (folder, s, a) =>
      `https://everyayah.com/data/${folder}/${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`,
    hadeethCats: 'https://hadeethenc.com/api/v1/categories/roots/?language=fr',
    hadeethList: (catId) => `https://hadeethenc.com/api/v1/hadeeths/list/?language=fr&category_id=${catId}&page=1&per_page=20`,
    hadeethOne: (id) => `https://hadeethenc.com/api/v1/hadeeths/one/?id=${encodeURIComponent(id)}&language=fr`,
    prayerCalendar: (y, m, lat, lng, method) =>
      `https://api.aladhan.com/v1/calendar/${y}/${m}?latitude=${lat}&longitude=${lng}&method=${method}`,
    qibla: (lat, lng) => `https://api.aladhan.com/v1/qibla/${lat}/${lng}`
  };

  // --- 3. ÉTAT GLOBAL ---
  const state = {
    surahs: [],
    currentSurah: 1,
    ayahs: [],
    frAudioMap: {},
    mode: 'hifz',
    showFr: true,
    masked: false,
    arabicSize: store.get('kg_font_rem', 1.6),
    queue: [],
    stepIndex: -1,
    playing: false,
    audio: new Audio(),
    preloadAudio: new Audio(),
    pauseTimer: null,
    notes: store.get('kg_notes', [{ id: 'p1', title: 'Page 1', ref: '', content: '' }]),
    activeNoteId: store.get('kg_active_note', 'p1'),
    flashcards: store.get('kg_flashcards', []),
    puzzleTarget: [],
    puzzlePicked: [],
    qiblaBearing: 0
  };

  // --- 4. OUTILS ---
  const $ = (id) => document.getElementById(id);

  function setStatus(msg) {
    $('statusLine').textContent = `# Kele-GN # • ${msg}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function fetchJson(url, timeoutMs = 15000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function applyArabicFont() {
    document.documentElement.style.setProperty('--arabic-size', `${state.arabicSize.toFixed(2)}rem`);
    store.set('kg_font_rem', state.arabicSize);
  }

  // --- 5. CHARGEMENT SOURATES & VERSETS (API → CACHE) ---
  async function loadSurahList() {
    const cached = store.get('kg_surahs');
    if (Array.isArray(cached) && cached.length === 114) {
      state.surahs = cached;
      renderSurahSelect();
    }
    try {
      const json = await fetchJson(API.surahList);
      if (Array.isArray(json.data) && json.data.length) {
        state.surahs = json.data.map((s) => ({
          number: s.number,
          name: s.name,
          englishName: s.englishName,
          numberOfAyahs: s.numberOfAyahs
        }));
        store.set('kg_surahs', state.surahs);
        renderSurahSelect();
      }
    } catch {
      if (!state.surahs.length) {
        // Fallback minimal numérique sans aucun texte coranique codé en dur
        state.surahs = Array.from({ length: 114 }, (_, i) => ({
          number: i + 1,
          name: '',
          englishName: `Sourate ${i + 1}`,
          numberOfAyahs: 286
        }));
        renderSurahSelect();
        setStatus('Mode hors ligne');
      }
    }
  }

  function renderSurahSelect() {
    const sel = $('surahSelect');
    sel.innerHTML = state.surahs
      .map((s) => `<option value="${s.number}">${s.number}. ${escapeHtml(s.englishName)} ${s.name ? '— ' + escapeHtml(s.name) : ''}</option>`)
      .join('');
    sel.value = String(state.currentSurah);
  }

  async function loadSurah(surahNum) {
    state.currentSurah = Number(surahNum) || 1;
    const cacheKey = `kg_surah_${state.currentSurah}`;
    const cached = store.get(cacheKey);
    setStatus(`Chargement sourate ${state.currentSurah}...`);

    if (cached && Array.isArray(cached.ayahs) && cached.ayahs.length) {
      state.ayahs = cached.ayahs;
      renderAyahs();
      syncRangeInputs();
      setStatus(`Sourate ${state.currentSurah} (cache)`);
    }

    try {
      const json = await fetchJson(API.surahBoth(state.currentSurah));
      const editions = json.data || [];
      if (editions.length < 2) throw new Error('Réponse incomplète');
      const ar = editions[0].ayahs || [];
      const fr = editions[1].ayahs || [];
      state.ayahs = ar.map((a, idx) => ({
        numberInSurah: a.numberInSurah,
        textAr: a.text,
        textFr: fr[idx] ? fr[idx].text : ''
      }));
      store.set(cacheKey, { ayahs: state.ayahs, savedAt: Date.now() });
      renderAyahs();
      syncRangeInputs();
      setStatus(`Sourate ${state.currentSurah} (${state.ayahs.length} versets)`);
      // Récupération asynchrone de l'audio FR (si disponible)
      loadFrAudioForSurah(state.currentSurah);
    } catch (err) {
      if (!state.ayahs.length) {
        $('ayahList').innerHTML = `<div class="card"><p class="hint">Impossible de charger la sourate (réseau requis au 1er chargement) : ${escapeHtml(err.message)}</p></div>`;
      }
      setStatus('Hors ligne (cache)');
    }
  }

  async function loadFrAudioForSurah(surahNum) {
    const cacheKey = `kg_fraudio_${surahNum}`;
    const cached = store.get(cacheKey);
    if (cached) {
      state.frAudioMap = cached;
      $('frAudioNote').textContent = 'Piste audio FR prête (cache).';
      return;
    }
    try {
      let edId = store.get('kg_fr_audio_edition');
      if (!edId) {
        const edJson = await fetchJson(API.frAudioEditions, 10000);
        const list = edJson.data || [];
        if (list.length) {
          edId = list[0].identifier;
          store.set('kg_fr_audio_edition', edId);
        }
      }
      if (!edId) {
        state.frAudioMap = {};
        $('frAudioNote').textContent = 'Audio FR indisponible sur cet endpoint — pause mentale active.';
        return;
      }
      const audJson = await fetchJson(API.surahAudioEdition(surahNum, edId), 12000);
      const map = {};
      for (const item of audJson.data?.ayahs || []) {
        if (item.audio) map[item.numberInSurah] = item.audio;
      }
      state.frAudioMap = map;
      store.set(cacheKey, map);
      $('frAudioNote').textContent = `Audio FR prêt (${edId}) — texte écrit: fr.hamidullah.`;
    } catch {
      state.frAudioMap = {};
      $('frAudioNote').textContent = 'Audio FR non chargé (mode hors ligne ou source indisponible).';
    }
  }

  function syncRangeInputs() {
    const max = state.ayahs.length || 1;
    $('startAyah').max = max;
    $('endAyah').max = max;
    if (Number($('endAyah').value) > max || Number($('endAyah').value) < 1) {
      $('endAyah').value = Math.min(7, max);
    }
    $('startAyah').value = Math.min(Math.max(1, Number($('startAyah').value) || 1), max);
    $('endAyah').value = Math.min(Math.max(Number($('startAyah').value), Number($('endAyah').value) || max), max);
  }

  function renderAyahs(activeNum = null) {
    const box = $('ayahList');
    box.classList.toggle('masked', state.masked);
    box.innerHTML = state.ayahs
      .map((a) => {
        const isActive = a.numberInSurah === activeNum;
        return `
          <article class="ayah-card ${isActive ? 'active' : ''}" id="ayah-${a.numberInSurah}">
            <div class="ayah-head">
              <span class="ayah-num">${state.currentSurah}:${a.numberInSurah}</span>
              <button class="btn small secondary" data-add-card="${a.numberInSurah}">+ Carte</button>
            </div>
            <p class="ayah-ar">${escapeHtml(a.textAr)}</p>
            ${state.showFr ? `<p class="ayah-fr">${escapeHtml(a.textFr)}</p>` : ''}
          </article>
        `;
      })
      .join('');

    box.querySelectorAll('[data-add-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const num = Number(btn.getAttribute('data-add-card'));
        addFlashcardFromAyah(num);
      });
    });
  }

  function highlightAyah(ayahNum) {
    document.querySelectorAll('.ayah-card.active').forEach((el) => el.classList.remove('active'));
    const target = $(`ayah-${ayahNum}`);
    if (target) {
      target.classList.add('active');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // --- 6. MOTEUR DE RÉPÉTITION (Hifz cumulatif / Murājaʿah / Simulation du sens) ---
  function buildQueue() {
    const max = state.ayahs.length || 1;
    const start = Math.max(1, Math.min(max, Number($('startAyah').value) || 1));
    const end = Math.max(start, Math.min(max, Number($('endAyah').value) || start));
    const nv = Math.max(1, Number($('verseRepeats').value) || 1);
    const nb = Math.max(1, Number($('blockRepeats').value) || 1);
    const chunk = Math.max(1, Number($('chunkSize').value) || 5);
    const pauseSec = Math.max(0, Number($('pauseSec').value) || 0);
    const q = [];

    if (state.mode === 'hifz') {
      for (let cur = start; cur <= end; cur++) {
        for (let r = 1; r <= nv; r++) {
          q.push({ surah: state.currentSurah, ayah: cur, type: 'ar', label: `Verset ${cur} (${r}/${nv})` });
        }
        if (cur > start) {
          for (let b = 1; b <= nb; b++) {
            for (let k = start; k <= cur; k++) {
              q.push({ surah: state.currentSurah, ayah: k, type: 'ar', label: `Cumul ${start}–${cur} → ${k} (${b}/${nb})` });
            }
          }
        }
      }
    } else if (state.mode === 'murajaah') {
      for (let bs = start; bs <= end; bs += chunk) {
        const be = Math.min(end, bs + chunk - 1);
        for (let b = 1; b <= nb; b++) {
          for (let k = bs; k <= be; k++) {
            q.push({ surah: state.currentSurah, ayah: k, type: 'ar', label: `Révision ${bs}–${be} → ${k} (${b}/${nb})` });
          }
        }
      }
    } else {
      for (let cur = start; cur <= end; cur++) {
        for (let r = 1; r <= nv; r++) {
          q.push({ surah: state.currentSurah, ayah: cur, type: 'ar', label: `Arabe ${cur} (${r}/${nv})` });
          if (state.frAudioMap[cur]) {
            q.push({ surah: state.currentSurah, ayah: cur, type: 'fr', label: `Sens FR ${cur}` });
          }
          if (pauseSec > 0) {
            q.push({ surah: state.currentSurah, ayah: cur, type: 'pause', sec: pauseSec, label: `Pause restitution (${pauseSec}s) — v.${cur}` });
          }
        }
      }
    }
    return q;
  }

  function updatePlayerUI(step) {
    const total = state.queue.length;
    const idx = state.stepIndex + 1;
    $('nowPlayingLabel').textContent = step ? step.label : 'Aucune session lancée';
    $('queueProgress').textContent = `${Math.max(0, idx)} / ${total}`;
    $('progressFill').style.width = total ? `${(Math.max(0, idx) / total) * 100}%` : '0%';

    if ('mediaSession' in navigator && step) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: step.label,
          artist: $('reciterSelect').value.replace(/_/g, ' '),
          album: `KG Coran • Sourate ${step.surah}`
        });
      } catch {}
    }
  }

  function preloadNext(idx) {
    const next = state.queue[idx + 1];
    if (!next || next.type === 'pause') return;
    const url = next.type === 'fr'
      ? state.frAudioMap[next.ayah]
      : API.everyAyah($('reciterSelect').value, next.surah, next.ayah);
    if (url) {
      state.preloadAudio.src = url;
      state.preloadAudio.load();
    }
  }

  function stopPlayback() {
    state.playing = false;
    clearTimeout(state.pauseTimer);
    state.audio.pause();
    state.audio.removeAttribute('src');
    setStatus('Session arrêtée');
  }

  function playStep(idx) {
    clearTimeout(state.pauseTimer);
    if (idx < 0 || idx >= state.queue.length) {
      state.playing = false;
      $('nowPlayingLabel').textContent = 'Session terminée ✓';
      setStatus('Terminé');
      return;
    }

    state.stepIndex = idx;
    state.playing = true;
    const step = state.queue[idx];
    updatePlayerUI(step);
    highlightAyah(step.ayah);
    preloadNext(idx);

    if (step.type === 'pause') {
      state.audio.pause();
      state.pauseTimer = setTimeout(() => {
        if (state.playing) playStep(state.stepIndex + 1);
      }, step.sec * 1000);
      return;
    }

    const src = step.type === 'fr'
      ? state.frAudioMap[step.ayah]
      : API.everyAyah($('reciterSelect').value, step.surah, step.ayah);

    if (!src) {
      playStep(idx + 1);
      return;
    }

    state.audio.src = src;
    state.audio.playbackRate = Number($('speedSelect').value) || 1;
    state.audio.play().catch((err) => {
      state.playing = false;
      setStatus('Lecture bloquée (appuyez sur Play)');
      $('nowPlayingLabel').textContent = `Audio en attente : ${err.message}`;
    });
  }

  state.audio.addEventListener('ended', () => {
    if (state.playing) playStep(state.stepIndex + 1);
  });

  state.audio.addEventListener('error', () => {
    if (state.playing) {
      setStatus('Piste introuvable, passage au suivant');
      playStep(state.stepIndex + 1);
    }
  });

  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', () => {
        if (state.queue.length) { state.playing = true; state.audio.play().catch(() => {}); }
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        state.playing = false; state.audio.pause(); clearTimeout(state.pauseTimer);
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => playStep(state.stepIndex + 1));
      navigator.mediaSession.setActionHandler('previoustrack', () => playStep(state.stepIndex - 1));
    } catch {}
  }

  // --- 7. HADITH DU JOUR (HadeethEnc API v1) ---
  function renderHadith(h) {
    if (!h) {
      $('hadithBox').innerHTML = '<p class="hint">Aucun hadith en cache. Vérifiez votre connexion.</p>';
      return;
    }
    $('hadithBox').innerHTML = `
      <strong>${escapeHtml(h.title)}</strong>
      <p class="hadith-text mt-6">${escapeHtml(h.hadeeth)}</p>
      <p class="hadith-meta">${escapeHtml(h.attribution || '')} ${h.grade ? '• ' + escapeHtml(h.grade) : ''} — Source : HadeethEnc.com API v1</p>
      ${h.explanation ? `<p class="hint mt-6"><strong>Explication :</strong> ${escapeHtml(h.explanation)}</p>` : ''}
    `;
  }

  async function loadHadithOfDay(force = false) {
    const today = new Date().toISOString().slice(0, 10);
    const cached = store.get('kg_hadith_today');
    if (!force && cached && cached.date === today) {
      renderHadith(cached.data);
      return;
    }
    $('hadithBox').innerHTML = '<p class="hint">Chargement depuis HadeethEnc...</p>';
    try {
      const cats = await fetchJson(API.hadeethCats);
      if (!Array.isArray(cats) || !cats.length) throw new Error('Catégories vides');
      const catId = cats[new Date().getDate() % cats.length].id;
      const listJson = await fetchJson(API.hadeethList(catId));
      const items = listJson.data || [];
      if (!items.length) throw new Error('Liste vide');
      const pick = items[(new Date().getDate() + new Date().getMonth()) % items.length];
      const detail = await fetchJson(API.hadeethOne(pick.id));
      store.set('kg_hadith_today', { date: today, data: detail });
      renderHadith(detail);
    } catch {
      renderHadith(cached ? cached.data : null);
    }
  }

  // --- 8. JEU « MAÎTRE DES MOTS » (basé dynamiquement sur un verset chargé) ---
  function startNewPuzzle() {
    if (!state.ayahs.length) {
      $('puzzleFeedback').textContent = 'Chargez d’abord une sourate dans l’onglet Hifz.';
      return;
    }
    const candidates = state.ayahs.filter((a) => {
      const wc = a.textAr.trim().split(/\s+/).length;
      return wc >= 3 && wc <= 12;
    });
    const pool = candidates.length ? candidates : state.ayahs;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    state.puzzleTarget = picked.textAr.trim().split(/\s+/);
    state.puzzlePicked = [];
    $('puzzleTranslation').textContent = `Sourate ${state.currentSurah}:${picked.numberInSurah} — ${picked.textFr}`;
    $('puzzleFeedback').textContent = '';
    renderPuzzleChips();
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  let puzzleShuffled = [];
  function renderPuzzleChips() {
    if (!state.puzzlePicked.length) {
      puzzleShuffled = shuffle(state.puzzleTarget.map((word, idx) => ({ word, idx })));
    }
    const chosenSet = new Set(state.puzzlePicked.map((x) => x.idx));
    $('puzzleAnswer').innerHTML = state.puzzlePicked
      .map((item, pos) => `<button class="word-chip selected" data-unpick="${pos}">${escapeHtml(item.word)}</button>`)
      .join('');
    $('puzzlePool').innerHTML = puzzleShuffled
      .filter((item) => !chosenSet.has(item.idx))
      .map((item) => `<button class="word-chip" data-pick="${item.idx}">${escapeHtml(item.word)}</button>`)
      .join('');

    $('puzzlePool').querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-pick'));
        const obj = puzzleShuffled.find((x) => x.idx === idx);
        if (obj) { state.puzzlePicked.push(obj); renderPuzzleChips(); }
      });
    });
    $('puzzleAnswer').querySelectorAll('[data-unpick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pos = Number(btn.getAttribute('data-unpick'));
        state.puzzlePicked.splice(pos, 1);
        renderPuzzleChips();
      });
    });
  }

  // --- 9. FLASHCARDS ---
  function addFlashcardFromAyah(num) {
    const ayah = state.ayahs.find((a) => a.numberInSurah === num);
    if (!ayah) return;
    const ref = `${state.currentSurah}:${num}`;
    if (!state.flashcards.some((c) => c.ref === ref)) {
      state.flashcards.unshift({ ref, ar: ayah.textAr, fr: ayah.textFr, revealed: false });
      store.set('kg_flashcards', state.flashcards);
      renderFlashcards();
      setStatus(`Carte ajoutée (${ref})`);
    }
  }

  function renderFlashcards() {
    $('flashCount').textContent = String(state.flashcards.length);
    const area = $('flashcardArea');
    if (!state.flashcards.length) {
      area.innerHTML = '<p class="hint">Aucune carte enregistrée pour le moment.</p>';
      return;
    }
    area.innerHTML = state.flashcards
      .map((c, i) => `
        <div class="flashcard">
          <div class="row-between">
            <span class="ayah-num">${escapeHtml(c.ref)}</span>
            <button class="btn small danger" data-del-card="${i}">×</button>
          </div>
          <p class="flashcard-ar mt-6">${escapeHtml(c.ar)}</p>
          ${c.revealed ? `<p class="ayah-fr">${escapeHtml(c.fr)}</p>` : `<button class="btn small secondary" data-reveal-card="${i}">Afficher le sens</button>`}
        </div>
      `).join('');

    area.querySelectorAll('[data-reveal-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-reveal-card'));
        state.flashcards[i].revealed = true;
        renderFlashcards();
      });
    });
    area.querySelectorAll('[data-del-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.getAttribute('data-del-card'));
        state.flashcards.splice(i, 1);
        store.set('kg_flashcards', state.flashcards);
        renderFlashcards();
      });
    });
  }

  // --- 10. BLOC-NOTES MULTI-PAGES ---
  function renderNotes() {
    const bar = $('notePagesBar');
    bar.innerHTML = state.notes
      .map((p, idx) => `<button class="page-pill ${p.id === state.activeNoteId ? 'active' : ''}" data-note-id="${p.id}">Page ${idx + 1}</button>`)
      .join('');
    bar.querySelectorAll('[data-note-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeNoteId = btn.getAttribute('data-note-id');
        store.set('kg_active_note', state.activeNoteId);
        renderNotes();
      });
    });
    const cur = state.notes.find((p) => p.id === state.activeNoteId) || state.notes[0];
    if (!cur) return;
    state.activeNoteId = cur.id;
    $('noteTitle').value = cur.title || '';
    $('noteRef').value = cur.ref || '';
    $('noteContent').value = cur.content || '';
  }

  function saveCurrentNote() {
    const cur = state.notes.find((p) => p.id === state.activeNoteId);
    if (!cur) return;
    cur.title = $('noteTitle').value;
    cur.ref = $('noteRef').value;
    cur.content = $('noteContent').value;
    store.set('kg_notes', state.notes);
    $('noteSavedInfo').textContent = `Sauvegardé (${new Date().toLocaleTimeString('fr-FR')})`;
  }

  // --- 11. PRIÈRES, CALENDRIER HÉGIRIEN & QIBLA (AlAdhan) ---
  function computeQiblaFallback(lat, lng) {
    const kaabaLat = (21.4225 * Math.PI) / 180;
    const kaabaLng = (39.8262 * Math.PI) / 180;
    const phi = (lat * Math.PI) / 180;
    const dL = kaabaLng - (lng * Math.PI) / 180;
    const y = Math.sin(dL) * Math.cos(kaabaLat);
    const x = Math.cos(phi) * Math.sin(kaabaLat) - Math.sin(phi) * Math.cos(kaabaLat) * Math.cos(dL);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }

  function renderPrayerDay(day) {
    if (!day) return;
    $('hijriDate').textContent = day.hijri || '—';
    const items = [
      ['Fajr', day.Fajr],
      ['Chourouk', day.Sunrise],
      ['Dhuhr', day.Dhuhr],
      ['Asr', day.Asr],
      ['Maghrib', day.Maghrib],
      ['Isha', day.Isha]
    ];
    $('prayerTimesGrid').innerHTML = items
      .map(([n, t]) => `<div class="prayer-tile"><small>${n}</small><strong>${escapeHtml(String(t || '—').split(' ')[0])}</strong></div>`)
      .join('');
  }

  async function syncPrayers() {
    const lat = Number($('latInput').value) || 9.5370;
    const lng = Number($('lngInput').value) || -13.6785;
    const method = Number($('methodSelect').value) || 3;
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;

    // Fallback mathématique instantané
    state.qiblaBearing = computeQiblaFallback(lat, lng);
    $('qiblaAngle').textContent = `${state.qiblaBearing.toFixed(1)}°`;
    $('qiblaNeedle').style.transform = `translate(-50%, -100%) rotate(${state.qiblaBearing}deg)`;

    const cacheKey = `kg_prayers_${y}_${m}_${lat.toFixed(2)}_${lng.toFixed(2)}_${method}`;
    const cached = store.get(cacheKey);
    if (cached && cached[now.getDate() - 1]) {
      renderPrayerDay(cached[now.getDate() - 1]);
    }

    try {
      const [calJson, qibJson] = await Promise.all([
        fetchJson(API.prayerCalendar(y, m, lat, lng, method)),
        fetchJson(API.qibla(lat, lng))
      ]);
      const days = (calJson.data || []).map((d) => ({
        hijri: `${d.date.hijri.day} ${d.date.hijri.month.en} ${d.date.hijri.year}`,
        ...d.timings
      }));
      if (days.length) {
        store.set(cacheKey, days);
        renderPrayerDay(days[now.getDate() - 1]);
      }
      if (qibJson?.data?.direction != null) {
        state.qiblaBearing = Number(qibJson.data.direction);
        $('qiblaAngle').textContent = `${state.qiblaBearing.toFixed(1)}°`;
        $('qiblaNeedle').style.transform = `translate(-50%, -100%) rotate(${state.qiblaBearing}deg)`;
      }
      setStatus('Horaires & Qibla synchronisés');
    } catch {
      setStatus('Prières en mode cache/calcul local');
    }
  }

  function enableCompass() {
    if (!window.DeviceOrientationEvent) {
      $('qiblaHint').textContent = 'Boussole capteur non disponible sur cet appareil.';
      return;
    }
    const handler = (ev) => {
      const heading = typeof ev.webkitCompassHeading === 'number'
        ? ev.webkitCompassHeading
        : (typeof ev.alpha === 'number' ? 360 - ev.alpha : null);
      if (heading === null) return;
      const rot = (state.qiblaBearing - heading + 360) % 360;
      $('qiblaNeedle').style.transform = `translate(-50%, -100%) rotate(${rot}deg)`;
      $('qiblaHint').textContent = `Boussole active • Cap appareil : ${heading.toFixed(0)}°`;
    };
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission()
        .then((res) => {
          if (res === 'granted') window.addEventListener('deviceorientation', handler, true);
        })
        .catch(() => { $('qiblaHint').textContent = 'Permission boussole refusée.'; });
    } else {
      window.addEventListener('deviceorientationabsolute', handler, true);
      window.addEventListener('deviceorientation', handler, true);
    }
  }

  // --- 12. ÉVÉNEMENTS UI ---
  function bindEvents() {
    // Navigation basse
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        $(btn.getAttribute('data-tab')).classList.add('active');
      });
    });

    // Contrôles police & masquage
    $('btnFontMinus').addEventListener('click', () => {
      state.arabicSize = Math.max(1.1, state.arabicSize - 0.15);
      applyArabicFont();
    });
    $('btnFontPlus').addEventListener('click', () => {
      state.arabicSize = Math.min(2.8, state.arabicSize + 0.15);
      applyArabicFont();
    });
    $('btnToggleMask').addEventListener('click', () => {
      state.masked = !state.masked;
      $('ayahList').classList.toggle('masked', state.masked);
    });

    // Sélecteur de mode
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.mode = btn.getAttribute('data-mode');
      });
    });

    // Lecteur & sourate
    $('surahSelect').addEventListener('change', (e) => loadSurah(e.target.value));
    $('btnLoadSurah').addEventListener('click', () => loadSurah($('surahSelect').value));
    $('btnBuildPlay').addEventListener('click', () => {
      state.queue = buildQueue();
      if (!state.queue.length) return;
      playStep(0);
    });
    $('btnStop').addEventListener('click', stopPlayback);
    $('btnPlayPause').addEventListener('click', () => {
      if (!state.queue.length) {
        state.queue = buildQueue();
        if (state.queue.length) playStep(0);
        return;
      }
      if (state.playing) {
        state.playing = false;
        clearTimeout(state.pauseTimer);
        state.audio.pause();
      } else {
        state.playing = true;
        if (state.audio.src) state.audio.play().catch(() => {});
        else playStep(Math.max(0, state.stepIndex));
      }
    });
    $('btnPrevStep').addEventListener('click', () => playStep(Math.max(0, state.stepIndex - 1)));
    $('btnNextStep').addEventListener('click', () => playStep(state.stepIndex + 1));
    $('btnToggleFr').addEventListener('click', () => {
      state.showFr = !state.showFr;
      $('btnToggleFr').textContent = state.showFr ? 'FR: ON' : 'FR: OFF';
      renderAyahs(state.queue[state.stepIndex]?.ayah || null);
    });
    $('speedSelect').addEventListener('change', () => {
      state.audio.playbackRate = Number($('speedSelect').value) || 1;
    });

    // Étude, Hadith & jeu
    $('btnRefreshHadith').addEventListener('click', () => loadHadithOfDay(true));
    $('btnNewPuzzle').addEventListener('click', startNewPuzzle);
    $('btnResetPuzzle').addEventListener('click', () => { state.puzzlePicked = []; renderPuzzleChips(); $('puzzleFeedback').textContent = ''; });
    $('btnCheckPuzzle').addEventListener('click', () => {
      if (!state.puzzleTarget.length) return;
      const attempt = state.puzzlePicked.map((x) => x.word).join(' ');
      const target = state.puzzleTarget.join(' ');
      $('puzzleFeedback').textContent = attempt === target
        ? 'Bravo ! Ordre exact reconstitué.'
        : `Pas encore (${state.puzzlePicked.length}/${state.puzzleTarget.length} mots placés). Réessayez.`;
    });

    // Notes
    $('btnAddPage').addEventListener('click', () => {
      const id = `p${Date.now()}`;
      state.notes.push({ id, title: `Page ${state.notes.length + 1}`, ref: '', content: '' });
      state.activeNoteId = id;
      store.set('kg_notes', state.notes);
      store.set('kg_active_note', id);
      renderNotes();
    });
    $('btnDelPage').addEventListener('click', () => {
      if (state.notes.length <= 1) return;
      state.notes = state.notes.filter((p) => p.id !== state.activeNoteId);
      state.activeNoteId = state.notes[0].id;
      store.set('kg_notes', state.notes);
      store.set('kg_active_note', state.activeNoteId);
      renderNotes();
    });
    ['noteTitle', 'noteRef', 'noteContent'].forEach((id) => {
      $(id).addEventListener('input', saveCurrentNote);
    });
    $('btnExportNotes').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.notes, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kg-coran-notes.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    // Prières & Qibla
    $('btnSyncPrayer').addEventListener('click', syncPrayers);
    $('btnUseGps').addEventListener('click', () => {
      if (!navigator.geolocation) {
        setStatus('GPS indisponible');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          $('latInput').value = pos.coords.latitude.toFixed(4);
          $('lngInput').value = pos.coords.longitude.toFixed(4);
          syncPrayers();
        },
        () => setStatus('GPS refusé — saisissez vos coordonnées')
      );
    });
    $('btnStartCompass').addEventListener('click', enableCompass);
  }

  // --- 13. SERVICE WORKER (protégé pour iframe srcdoc) ---
  function registerServiceWorker() {
    try {
      if (
        'serviceWorker' in navigator &&
        (location.protocol === 'https:' || location.hostname === 'localhost')
      ) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    } catch {}
  }

  // --- 14. INITIALISATION ---
  function init() {
    applyArabicFont();
    bindEvents();
    renderNotes();
    renderFlashcards();
    $('storageModeInfo').textContent = store.isPersistent()
      ? 'Stockage local persistant actif (hors ligne prêt).'
      : 'Aperçu sandbox détecté : repli mémoire actif (persistant après déploiement/APK).';
    registerServiceWorker();
    loadSurahList();
    loadSurah(1);
    loadHadithOfDay(false);
    syncPrayers();
  }

  init();
})();