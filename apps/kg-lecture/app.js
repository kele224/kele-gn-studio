/* Kg-Lecture v3.0 — 100 % API, Audio Hors-ligne & Empreinte Hybride (# Kele-GN #) */
(function () {
  "use strict";
  const C = window.KGCore;
  const store = C.createStorage("kgl");
  const toast = C.makeToaster("toast");
  const $ = (id) => document.getElementById(id);

  C.initCapacitor();
  C.mountComfort(store, toast);
  const nav = C.mountDrawer({
    home: "Accueil", quran: "Coran & Audio Tajwid", games: "Jeux Lecture & Oreille",
    pitch: "Ton, Rythme & Gamme", azkar: "Azkar API", prayer: "Prières & Qibla",
    alarms: "Alarmes & Chapelet", security: "Sécurité", settings: "Paramètres"
  });
  C.mountSecurityModule({ store, codePrefix: "KGL", appName: "Kg-Lecture", toast });

  let SURAHS = [];
  let RECITERS = [];
  let offlineTexts = [];
  let offlineAudios = [];
  let azkarApiData = [];
  let customAzkar = store.get("custom_azkar", []);
  let azkarCounts = store.get("azkar_counts", {});
  let azkarCatIdx = 0;
  let showAzkarTr = store.get("azkar_show_tr", true);
  let qFilter = "all", readMode = "both";
  let favs = store.get("fav_surahs", []);
  let currentSurah = store.get("last_surah", 1);
  let loadedVerses = [];
  let repeatState = null;
  const audioEl = $("audioEl");
  const gameAudio = $("gameAudioEl");

  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);

  /* ---------- Dates & Verset du jour (API) ---------- */
  async function renderHome() {
    const now = new Date();
    const greg = now.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
    let hijri = "—";
    try { hijri = new Intl.DateTimeFormat("fr-FR-u-ca-islamic", { day: "numeric", month: "long", year: "numeric" }).format(now); } catch (_) {}
    $("homeGregDate").textContent = greg;
    $("homeHijriDate").textContent = hijri;
    $("prayerGregDate").textContent = greg;
    $("prayerHijriDate").textContent = hijri;

    offlineTexts = await C.getOfflineSurahIndex();
    offlineAudios = await C.getOfflineAudioIndex();
    $("offlineCount").textContent = `${offlineTexts.length} textes / ${offlineAudios.length} audios hors-ligne`;

    try {
      const sNum = ((now.getDate() * 3) % 30) + 85;
      const { verses } = await C.loadSurah(sNum);
      const v = verses[now.getHours() % verses.length];
      $("dailyVerseRef").textContent = `${sNum}:${v.num}`;
      $("dailyVerseAr").textContent = v.ar;
      $("dailyVerseFr").textContent = v.fr;
    } catch (_) {
      $("dailyVerseRef").textContent = "Hors-ligne";
      $("dailyVerseAr").textContent = "";
      $("dailyVerseFr").textContent = "Connectez-vous une fois pour mettre les sourates en cache hors-ligne.";
    }
  }

  /* ---------- Chargement catalogue Sourates & Récitateurs (API) ---------- */
  async function bootstrapCatalog() {
    try {
      SURAHS = await C.loadSurahList();
      renderSurahList();
    } catch (_) {
      $("surahCountLabel").textContent = "Catalogue hors-ligne indisponible — connectez-vous une fois.";
    }
    try {
      RECITERS = await C.loadReciters();
      const saved = store.get("reciter", RECITERS[0]?.id || "ar.alafasy");
      $("reciterSelect").innerHTML = RECITERS.map((r) => `<option value="${r.id}" ${r.id === saved ? "selected" : ""}>${C.escapeHtml(r.name)}</option>`).join("");
    } catch (_) {
      $("reciterSelect").innerHTML = `<option value="ar.alafasy">API récitateurs indisponible</option>`;
    }
  }
  $("reciterSelect").addEventListener("change", () => store.set("reciter", $("reciterSelect").value));

  function isSurahTextOffline(n) { return offlineTexts.includes(Number(n)); }
  function isSurahAudioOffline(n) {
    const rec = $("reciterSelect").value;
    return offlineAudios.includes(`${rec}:${n}`);
  }

  function renderSurahList() {
    const q = ($("quranSearch").value || "").trim().toLowerCase();
    const items = SURAHS.filter((s) => {
      if (qFilter === "Mecquoise" && s.revelation !== "Mecquoise") return false;
      if (qFilter === "Médinoise" && s.revelation !== "Médinoise") return false;
      if (qFilter === "fav" && !favs.includes(s.number)) return false;
      if (qFilter === "offline" && !isSurahTextOffline(s.number) && !isSurahAudioOffline(s.number)) return false;
      if (q) return s.name.toLowerCase().includes(q) || s.arabic.includes(q) || String(s.number) === q;
      return true;
    });
    $("surahCountLabel").textContent = `${items.length} / ${SURAHS.length} sourates`;
    $("surahList").innerHTML = items.map((s) => `
      <div class="surah-item" data-open="${s.number}">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <div class="surah-num">${s.number}</div>
          <div style="min-width:0;">
            <div style="font-weight:700;font-size:14px;">${C.escapeHtml(s.name)} ${favs.includes(s.number) ? "★" : ""}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${s.revelation} • ${s.ayahs} versets ${isSurahTextOffline(s.number) ? '• <span style="color:var(--ok);">Texte ✓</span>' : ""} ${isSurahAudioOffline(s.number) ? '<span style="color:var(--gold-light);">Audio ✓</span>' : ""}</div>
          </div>
        </div>
        <div class="surah-ar">${s.arabic}</div>
      </div>`).join("");
  }

  async function openSurah(num) {
    currentSurah = Number(num);
    store.set("last_surah", currentSurah);
    const meta = SURAHS.find((s) => s.number === currentSurah);
    $("quranListPanel").classList.add("hidden");
    $("quranReaderPanel").classList.remove("hidden");
    $("quranBackToList").classList.remove("hidden");
    $("readerTitle").textContent = meta ? `${meta.number}. ${meta.name} — ${meta.arabic}` : `Sourate ${currentSurah}`;
    $("readerMeta").textContent = meta ? `${meta.revelation} • ${meta.ayahs} versets` : "";
    $("readerFavBtn").textContent = favs.includes(currentSurah) ? "★ Favori" : "☆ Favori";
    $("readerStatus").classList.remove("hidden");
    $("readerStatus").textContent = "Chargement via API Coran...";
    $("readerVerses").innerHTML = "";
    try {
      const { verses, fromCache } = await C.loadSurah(currentSurah);
      loadedVerses = verses;
      $("repStart").value = 1; $("repEnd").value = Math.min(7, verses.length);
      $("readerStatus").textContent = fromCache ? "Ouvert depuis le cache hors-ligne ✓" : "Chargé depuis l'API & mis en cache ✓";
      $("readerVerses").innerHTML = verses.map((v) => `
        <div class="ayah-card" data-ayah="${v.num}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="badge">${currentSurah}:${v.num}</span>
            <button class="btn btn-sm" data-playayah="${v.num}" type="button">▶</button>
          </div>
          <div class="ayah-ar ${readMode === "memo" ? "masked" : ""}">${C.escapeHtml(v.ar)}</div>
          ${readMode === "ar" ? "" : `<p class="ayah-fr">${C.escapeHtml(v.fr)}</p>`}
        </div>`).join("");
      offlineTexts = await C.getOfflineSurahIndex();
      renderSurahList();
      loadLgRound();
    } catch (_) {
      $("readerStatus").textContent = "Hors-ligne : téléchargez cette sourate une fois connecté.";
    }
  }

  $("surahList").addEventListener("click", (e) => { const it = e.target.closest("[data-open]"); if (it) openSurah(it.dataset.open); });
  $("quranSearch").addEventListener("input", renderSurahList);
  document.querySelectorAll("[data-qfilter]").forEach((b) => b.addEventListener("click", () => {
    qFilter = b.dataset.qfilter;
    document.querySelectorAll("[data-qfilter]").forEach((x) => x.classList.toggle("active", x === b));
    renderSurahList();
  }));
  $("quranBackToList").addEventListener("click", () => {
    $("quranReaderPanel").classList.add("hidden");
    $("quranListPanel").classList.remove("hidden");
    $("quranBackToList").classList.add("hidden");
  });
  $("homeResumeBtn").addEventListener("click", () => { nav.switchView("quran"); openSurah(currentSurah); });
  $("readerFavBtn").addEventListener("click", () => {
    favs = favs.includes(currentSurah) ? favs.filter((x) => x !== currentSurah) : [...favs, currentSurah];
    store.set("fav_surahs", favs);
    $("readerFavBtn").textContent = favs.includes(currentSurah) ? "★ Favori" : "☆ Favori";
    renderSurahList();
  });
  document.querySelectorAll("[data-readmode]").forEach((b) => b.addEventListener("click", () => {
    readMode = b.dataset.readmode;
    document.querySelectorAll("[data-readmode]").forEach((x) => x.classList.toggle("active", x === b));
    openSurah(currentSurah);
  }));
  $("readerVerses").addEventListener("click", (e) => {
    const ar = e.target.closest(".ayah-ar.masked");
    if (ar) { ar.classList.remove("masked"); return; }
    const play = e.target.closest("[data-playayah]");
    if (play) startRepeat(currentSurah, Number(play.dataset.playayah), Number(play.dataset.playayah), 1, 1);
  });

  /* ---------- Audio persistant + Hors-ligne (Cache API) ---------- */
  function setMediaSession(title, artist) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album: "Kg-Lecture — # Kele-GN #" });
    navigator.mediaSession.setActionHandler("play", () => audioEl.play().catch(() => {}));
    navigator.mediaSession.setActionHandler("pause", () => audioEl.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => playSurah(Math.max(1, currentSurah - 1)));
    navigator.mediaSession.setActionHandler("nexttrack", () => playSurah(Math.min(114, currentSurah + 1)));
  }

  async function playSurah(num) {
    repeatState = null; currentSurah = num;
    const rec = $("reciterSelect").value || "ar.alafasy";
    const meta = SURAHS.find((s) => s.number === num);
    const rawUrl = C.API.surahAudio(128, rec, num);
    audioEl.src = await C.getPlayableAudioUrl(rawUrl);
    audioEl.playbackRate = Number($("audioSpeedSelect").value) || 1;
    $("audioBar").classList.remove("hidden"); document.body.classList.add("has-audio");
    $("audioTitle").textContent = meta ? `${meta.number}. ${meta.name}` : `Sourate ${num}`;
    $("audioSub").textContent = (isSurahAudioOffline(num) ? "Hors-ligne ✓ • " : "") + rec;
    setMediaSession($("audioTitle").textContent, rec);
    audioEl.play().then(() => { $("audioPlayPauseBtn").textContent = "⏸"; }).catch(() => toast("Audio indisponible (téléchargez-le pour l'écoute hors-ligne)."));
  }

  async function playRepeatStep() {
    if (!repeatState) return;
    const { s, cur, aRep, each, lRep, loops, rec, verses } = repeatState;
    const vObj = verses.find((x) => x.num === cur);
    if (!vObj) { repeatState = null; return; }
    audioEl.src = await C.getPlayableAudioUrl(C.API.ayahAudio(128, rec, vObj.globalNum));
    audioEl.playbackRate = Number($("audioSpeedSelect").value) || 1;
    $("audioBar").classList.remove("hidden"); document.body.classList.add("has-audio");
    $("audioTitle").textContent = `Sourate ${s}:${cur} (${aRep}/${each})`;
    $("audioSub").textContent = `Boucle ${lRep}/${loops}`;
    document.querySelectorAll("#readerVerses .ayah-card.playing").forEach((el) => el.classList.remove("playing"));
    const card = document.querySelector(`#readerVerses .ayah-card[data-ayah="${cur}"]`);
    if (card) card.classList.add("playing");
    audioEl.play().then(() => { $("audioPlayPauseBtn").textContent = "⏸"; }).catch(() => toast("Audio verset indisponible."));
  }

  async function startRepeat(s, start, end, each, loops) {
    const verses = s === currentSurah && loadedVerses.length ? loadedVerses : (await C.loadSurah(s)).verses;
    const a = Math.max(1, Math.min(verses.length, start));
    const b = Math.max(a, Math.min(verses.length, end));
    repeatState = { s, start: a, end: b, cur: a, aRep: 1, each: Math.max(1, each), lRep: 1, loops: Math.max(1, loops), rec: $("reciterSelect").value || "ar.alafasy", verses };
    playRepeatStep();
  }

  audioEl.addEventListener("ended", () => {
    if (!repeatState) return;
    if (repeatState.aRep < repeatState.each) { repeatState.aRep++; return playRepeatStep(); }
    if (repeatState.cur < repeatState.end) { repeatState.cur++; repeatState.aRep = 1; return playRepeatStep(); }
    if (repeatState.lRep < repeatState.loops) { repeatState.lRep++; repeatState.cur = repeatState.start; repeatState.aRep = 1; return playRepeatStep(); }
    repeatState = null; toast("Répétition terminée ✓");
  });
  audioEl.addEventListener("timeupdate", () => {
    if (!audioEl.duration) return;
    $("audioSeek").value = Math.round((audioEl.currentTime / audioEl.duration) * 100);
    $("audioTimeLabel").textContent = `${String(Math.floor(audioEl.currentTime / 60)).padStart(2, "0")}:${String(Math.floor(audioEl.currentTime % 60)).padStart(2, "0")}`;
  });
  $("audioSeek").addEventListener("input", () => { if (audioEl.duration) audioEl.currentTime = (Number($("audioSeek").value) / 100) * audioEl.duration; });
  $("audioSpeedSelect").addEventListener("change", () => { audioEl.playbackRate = Number($("audioSpeedSelect").value) || 1; });
  $("audioPlayPauseBtn").addEventListener("click", () => { if (audioEl.paused) { audioEl.play().catch(() => {}); $("audioPlayPauseBtn").textContent = "⏸"; } else { audioEl.pause(); $("audioPlayPauseBtn").textContent = "▶"; } });
  $("audioPrevBtn").addEventListener("click", () => playSurah(Math.max(1, currentSurah - 1)));
  $("audioNextBtn").addEventListener("click", () => playSurah(Math.min(114, currentSurah + 1)));
  $("audioLoopBtn").addEventListener("click", () => { audioEl.loop = !audioEl.loop; toast(audioEl.loop ? "Boucle activée" : "Boucle désactivée"); });
  $("audioCloseBtn").addEventListener("click", () => { audioEl.pause(); $("audioBar").classList.add("hidden"); document.body.classList.remove("has-audio"); });
  $("readerPlayBtn").addEventListener("click", () => playSurah(currentSurah));
  $("readerPlayRepeatBtn").addEventListener("click", () => startRepeat(currentSurah, Number($("repStart").value), Number($("repEnd").value), Number($("repEach").value), Number($("repLoop").value)));

  $("readerDownloadTextBtn").addEventListener("click", async () => {
    try { await C.loadSurah(currentSurah, true); offlineTexts = await C.getOfflineSurahIndex(); renderSurahList(); renderHome(); toast("Texte sauvegardé hors-ligne ✓"); }
    catch (_) { toast("Connexion requise."); }
  });
  $("readerDownloadAudioBtn").addEventListener("click", async () => {
    const rec = $("reciterSelect").value || "ar.alafasy";
    toast("Téléchargement audio en cours...");
    try {
      await C.downloadSurahAudioOffline(currentSurah, rec, 128, (p) => { $("readerStatus").classList.remove("hidden"); $("readerStatus").textContent = `Téléchargement audio : ${p}%`; });
      offlineAudios = await C.getOfflineAudioIndex();
      renderSurahList(); renderHome();
      toast("Audio disponible hors-ligne ✓");
    } catch (_) { toast("Impossible de télécharger cet audio (vérifiez le réseau ou le récitateur)."); }
  });

  /* ---------- Jeux 100 % API ---------- */
  let lgMode = "echo", lgScore = store.get("lg_score", 0), lgStreak = 0, lgPlays = 0, lgCur = null, lgLocked = false;
  function updateLgStats() { $("lgScoreBadge").textContent = `Score : ${lgScore}`; $("lgStreakBadge").textContent = `Série : ${lgStreak}`; }

  async function loadLgRound() {
    lgLocked = false; lgPlays = 0; $("lgFeedback").textContent = "";
    $("lgPlaysLeft").textContent = "2 écoutes gratuites";
    $("lgAudioControls").classList.add("hidden");
    try {
      const sNum = loadedVerses.length ? currentSurah : Math.floor(Math.random() * 15) + 100;
      const verses = loadedVerses.length ? loadedVerses : (await C.loadSurah(sNum)).verses;
      const rec = $("reciterSelect").value || "ar.alafasy";
      if (lgMode === "echo") {
        $("lgTypeTag").className = "badge tag-audio"; $("lgTypeTag").textContent = "Auditif • API";
        const idx = Math.floor(Math.random() * Math.max(1, verses.length - 1));
        const target = verses[idx], next = verses[idx + 1] || verses[0];
        const opts = shuffle([next, ...shuffle(verses.filter((x) => x.num !== next.num)).slice(0, 3)]);
        lgCur = { answer: next.ar, audioUrl: C.API.ayahAudio(128, rec, target.globalNum), ref: `${sNum}:${next.num}`, correctText: next.ar };
        $("lgPrompt").innerHTML = `<div class="register-modern">Écoutez le verset (${sNum}:${target.num}) puis choisissez le <strong>verset suivant</strong> :</div>`;
        $("lgAudioControls").classList.remove("hidden");
        $("lgOptions").innerHTML = opts.map((o) => `<button class="game-opt-btn ar-font" data-ans="${C.escapeHtml(o.ar)}" type="button">${C.escapeHtml(o.ar)}</button>`).join("");
      } else if (lgMode === "ear") {
        $("lgTypeTag").className = "badge tag-audio"; $("lgTypeTag").textContent = "Auditif • API";
        const list = SURAHS.length ? SURAHS : await C.loadSurahList();
        const chosen = pick(list.slice(-20));
        const vData = (await C.loadSurah(chosen.number)).verses;
        const v = pick(vData);
        const opts = shuffle([chosen, ...shuffle(list.filter((x) => x.number !== chosen.number)).slice(0, 3)]);
        lgCur = { answer: chosen.name, audioUrl: C.API.ayahAudio(128, rec, v.globalNum), ref: `${chosen.name} (${chosen.revelation})`, correctText: chosen.name };
        $("lgPrompt").innerHTML = `<div class="register-modern">Écoutez cet extrait audio et identifiez la <strong>sourate</strong> :</div>`;
        $("lgAudioControls").classList.remove("hidden");
        $("lgOptions").innerHTML = opts.map((s) => `<button class="game-opt-btn" data-ans="${C.escapeHtml(s.name)}" type="button">${s.name}<br><small style="color:var(--text-muted)">${s.arabic} • ${s.revelation}</small></button>`).join("");
      } else if (lgMode === "silhouette") {
        $("lgTypeTag").className = "badge tag-visual"; $("lgTypeTag").textContent = "Visuel • Sans voyelles";
        const v = pick(verses.filter((x) => C.stripTashkil(x.ar).split(" ").length >= 3));
        const ws = C.stripTashkil(v.ar).split(" ");
        const hi = Math.floor(Math.random() * ws.length);
        const word = ws[hi];
        const masked = ws.map((w, i) => (i === hi ? "〔 ؟؟ 〕" : w)).join(" ");
        const pool = [...new Set(verses.flatMap((x) => C.stripTashkil(x.ar).split(" ")).filter((w) => w.length >= 2 && w !== word))];
        const opts = shuffle([word, ...shuffle(pool).slice(0, 3)]);
        lgCur = { answer: word, ref: `${sNum}:${v.num}`, correctText: v.ar };
        $("lgPrompt").innerHTML = `<div class="register-quran">${C.escapeHtml(masked)}</div><div class="register-modern" style="margin-top:8px;">Complétez le mot manquant :</div>`;
        $("lgOptions").innerHTML = opts.map((w) => `<button class="game-opt-btn ar-font" data-ans="${C.escapeHtml(w)}" type="button">${C.escapeHtml(w)}</button>`).join("");
      } else {
        $("lgTypeTag").className = "badge tag-mental"; $("lgTypeTag").textContent = "Mental • Qafiyah";
        const v = pick(verses);
        const last = C.normalizeArabic(v.ar).replace(/\s/g, "").slice(-1);
        const matches = verses.filter((x) => x.num !== v.num && C.normalizeArabic(x.ar).startsWith(last));
        const valid = matches.length ? pick(matches) : pick(verses.filter((x) => x.num !== v.num));
        const opts = shuffle([valid, ...shuffle(verses.filter((x) => x.num !== valid.num && x.num !== v.num)).slice(0, 3)]);
        lgCur = { answer: valid.ar, ref: `Lettre « ${last} »`, correctText: valid.ar };
        $("lgPrompt").innerHTML = `<div class="register-quran">${C.escapeHtml(v.ar)}</div><div class="register-modern" style="margin-top:8px;">Prolongez la chaîne (dernière lettre : <strong>${last}</strong>) :</div>`;
        $("lgOptions").innerHTML = opts.map((o) => `<button class="game-opt-btn ar-font" data-ans="${C.escapeHtml(o.ar)}" type="button">${C.escapeHtml(o.ar)}</button>`).join("");
      }
    } catch (_) {
      $("lgPrompt").innerHTML = `<div class="info-box">Connectez-vous une fois ou téléchargez une sourate pour lancer les jeux (100 % API).</div>`;
      $("lgOptions").innerHTML = "";
    }
  }
  function playGameAudio(rate) {
    if (!lgCur || !lgCur.audioUrl) return;
    lgPlays += 1;
    $("lgPlaysLeft").textContent = lgPlays <= 2 ? `${2 - lgPlays} gratuite(s)` : `${lgPlays} écoutes (−10 pts/sup.)`;
    gameAudio.src = lgCur.audioUrl; gameAudio.playbackRate = rate;
    gameAudio.play().catch(() => toast("Audio indisponible hors-ligne."));
  }
  $("lgPlayBtn").addEventListener("click", () => playGameAudio(1));
  $("lgSlowBtn").addEventListener("click", () => playGameAudio(0.75));
  $("lgGameTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-lgmode]"); if (!b) return;
    lgMode = b.dataset.lgmode;
    document.querySelectorAll("#lgGameTabs .pill").forEach((x) => x.classList.toggle("active", x === b));
    loadLgRound();
  });
  $("lgOptions").addEventListener("click", (e) => {
    if (lgLocked || !lgCur) return;
    const btn = e.target.closest("[data-ans]"); if (!btn) return;
    lgLocked = true;
    const ok = btn.dataset.ans === lgCur.answer;
    if (ok) {
      lgStreak += 1;
      const pts = Math.max(10, Math.round(100 * Math.min(1.5, 1 + lgStreak * 0.1)) - (lgPlays > 2 ? (lgPlays - 2) * 10 : 0));
      lgScore += pts; btn.classList.add("correct");
      $("lgFeedback").innerHTML = `<span style="color:var(--ok);">Exact ! +${pts} pts</span> (${lgCur.ref})`;
      C.haptic("light");
    } else {
      lgStreak = 0; btn.classList.add("wrong");
      $("lgFeedback").innerHTML = `<span style="color:#fca5a5;">Attendu :</span> ${C.escapeHtml(lgCur.correctText)}`;
    }
    store.set("lg_score", lgScore); updateLgStats();
  });
  $("lgNextBtn").addEventListener("click", loadLgRound);

  /* ---------- Ton, Rythme & Gamme ---------- */
  let pitchStream = null, pitchRaf = null, audioCtx = null;
  const NOTES = ["Do", "Do#", "Ré", "Ré#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
  function autoCorrelate(buf, rate) {
    let rms = 0; for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length); if (rms < 0.015) return { hz: -1, rms };
    const c = new Array(buf.length).fill(0);
    for (let i = 0; i < buf.length; i++) for (let j = 0; j < buf.length - i; j++) c[i] += buf[j] * buf[j + i];
    let d = 0; while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < buf.length; i++) if (c[i] > maxval) { maxval = c[i]; maxpos = i; }
    return { hz: maxpos > 0 ? rate / maxpos : -1, rms };
  }
  $("pitchStartBtn").addEventListener("click", async () => {
    try {
      pitchStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioCtx.createAnalyser(); analyser.fftSize = 2048;
      audioCtx.createMediaStreamSource(pitchStream).connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      const canvas = $("pitchCanvas"), ctx = canvas.getContext("2d");
      $("pitchStartBtn").classList.add("hidden"); $("pitchStopBtn").classList.remove("hidden");
      const loop = () => {
        analyser.getFloatTimeDomainData(buf);
        const { hz, rms } = autoCorrelate(buf, audioCtx.sampleRate);
        ctx.fillStyle = "#030e0a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = "#18b57d"; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i < buf.length; i += 4) { const x = (i / buf.length) * canvas.width; const y = canvas.height / 2 + buf[i] * canvas.height * 1.6; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
        if (hz > 50 && hz < 1000) { const midi = Math.round(12 * (Math.log(hz / 440) / Math.log(2))) + 69; $("pitchHz").textContent = `${Math.round(hz)} Hz`; $("pitchNote").textContent = `${NOTES[midi % 12]}${Math.floor(midi / 12) - 1}`; }
        $("pitchLevel").textContent = `${Math.min(100, Math.round(rms * 400))}%`;
        pitchRaf = requestAnimationFrame(loop);
      };
      loop();
    } catch (_) { $("pitchStatus").textContent = "Microphone refusé ou indisponible."; }
  });
  $("pitchStopBtn").addEventListener("click", () => {
    cancelAnimationFrame(pitchRaf);
    if (pitchStream) pitchStream.getTracks().forEach((t) => t.stop());
    if (audioCtx) audioCtx.close().catch(() => {});
    $("pitchStartBtn").classList.remove("hidden"); $("pitchStopBtn").classList.add("hidden");
  });

  /* ---------- Azkar 100 % API (rn0x/Adhkar-json + traduction à la volée) ---------- */
  async function loadAzkarUI() {
    try {
      azkarApiData = await C.loadAdhkar();
      renderAzkar();
    } catch (_) {
      $("azkarList").innerHTML = `<div class="info-box">Connectez-vous une fois pour charger les 132 catégories d'Azkar depuis l'API.</div>`;
    }
  }
  function getCurAzkarItems() {
    if (azkarCatIdx === -1) return customAzkar;
    const cat = azkarApiData[azkarCatIdx];
    return cat ? cat.array.map((x, i) => ({ id: `api_${azkarCatIdx}_${i}`, ar: x.text, target: Number(x.count) || 1, fr: x.fr || "" })) : [];
  }
  function renderAzkar() {
    const keyCats = [0, 1, 2, 26, 106].filter((i) => azkarApiData[i]);
    $("azkarTabs").innerHTML =
      keyCats.map((i) => `<button class="pill ${azkarCatIdx === i ? "active" : ""}" data-azidx="${i}" type="button">${C.escapeHtml(azkarApiData[i].category)}</button>`).join("") +
      `<button class="pill ${azkarCatIdx === -1 ? "active" : ""}" data-azidx="-1" type="button">Personnalisés (${customAzkar.length})</button>`;
    const items = getCurAzkarItems();
    const done = items.filter((a) => (azkarCounts[a.id] || 0) >= a.target).length;
    $("azkarProgressBadge").textContent = `${done} / ${items.length} complétés`;
    $("azkarList").innerHTML = items.map((a) => {
      const cnt = azkarCounts[a.id] || 0;
      return `<div class="card">
        <div class="card-title"><span class="badge ${cnt >= a.target ? "badge-ok" : ""}">${cnt} / ${a.target}</span>
          <button class="btn btn-sm" data-aztr="${a.id}" type="button">Traduction FR</button></div>
        <div class="daily-verse-ar" style="font-size:21px;">${C.escapeHtml(a.ar)}</div>
        <p id="azfr_${a.id}" class="daily-verse-fr ${showAzkarTr ? "" : "hidden"}">${C.escapeHtml(a.fr || "")}</p>
        <div class="row-wrap" style="justify-content:center;margin-top:8px;">
          <button class="btn btn-primary btn-sm" data-azinc="${a.id}" type="button">+1</button>
          <button class="btn btn-sm" data-azrst="${a.id}" type="button">↺</button>
        </div>
      </div>`;
    }).join("");
    $("mandatoryAzkarSelect").innerHTML = items.slice(0, 20).map((a, i) => `<option value="${a.id}">Azkar #${i + 1} (${a.target}×)</option>`).join("");
  }
  $("azkarTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-azidx]"); if (b) { azkarCatIdx = Number(b.dataset.azidx); renderAzkar(); } });
  $("azkarList").addEventListener("click", async (e) => {
    const inc = e.target.closest("[data-azinc]"), rst = e.target.closest("[data-azrst]"), tr = e.target.closest("[data-aztr]");
    if (inc) { const id = inc.dataset.azinc; azkarCounts[id] = (azkarCounts[id] || 0) + 1; store.set("azkar_counts", azkarCounts); C.haptic("light"); renderAzkar(); }
    if (rst) { azkarCounts[rst.dataset.azrst] = 0; store.set("azkar_counts", azkarCounts); renderAzkar(); }
    if (tr) {
      const id = tr.dataset.aztr;
      const item = getCurAzkarItems().find((x) => x.id === id);
      const el = document.getElementById(`azfr_${id}`);
      if (!item || !el) return;
      el.classList.remove("hidden"); el.textContent = "Traduction via API...";
      try { el.textContent = await C.translateText(item.ar.slice(0, 450), "ar", "fr"); }
      catch (err) { el.textContent = err.message; }
    }
  });
  $("resetAzkarBtn").addEventListener("click", () => { getCurAzkarItems().forEach((a) => { azkarCounts[a.id] = 0; }); store.set("azkar_counts", azkarCounts); renderAzkar(); });
  $("toggleAddAzkarBtn").addEventListener("click", () => $("addAzkarPanel").classList.toggle("hidden"));
  $("saveAzkarBtn").addEventListener("click", () => {
    const ar = $("newAzkarAr").value.trim() || $("newAzkarTitle").value.trim();
    if (!ar) return toast("Ajoutez un texte.");
    customAzkar.push({ id: "c" + Date.now(), ar, fr: $("newAzkarFr").value.trim(), target: Math.max(1, Number($("newAzkarTarget").value) || 33) });
    store.set("custom_azkar", customAzkar); azkarCatIdx = -1; $("addAzkarPanel").classList.add("hidden"); renderAzkar(); toast("Azkar ajouté ✓");
  });

  /* ---------- Prières (API AlAdhan) & Qibla ---------- */
  const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  let pCfg = store.get("prayer_cfg", { mode: "auto", lat: 9.537, lon: -13.677, manual: { Fajr: "05:45", Dhuhr: "12:55", Asr: "16:15", Maghrib: "18:45", Isha: "19:55" } });
  function calcQibla(lat, lon) {
    const kLat = 21.4225 * Math.PI / 180, kLon = 39.8262 * Math.PI / 180;
    const uLat = lat * Math.PI / 180, dLon = kLon - lon * Math.PI / 180;
    return (Math.atan2(Math.sin(dLon), Math.cos(uLat) * Math.tan(kLat) - Math.sin(uLat) * Math.cos(dLon)) * 180 / Math.PI + 360) % 360;
  }
  async function renderPrayers() {
    let times = pCfg.manual;
    if (pCfg.mode === "auto") {
      try { const data = await C.loadPrayers(pCfg.lat, pCfg.lon); times = data.timings; }
      catch (_) {}
    }
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    let nextP = "Fajr", nextDiff = 1440;
    PRAYER_NAMES.forEach((p) => {
      const [h, m] = String(times[p] || "00:00").split(":").map(Number);
      const diff = h * 60 + m - nowMin;
      if (diff > 0 && diff < nextDiff) { nextDiff = diff; nextP = p; }
    });
    $("homeNextPrayerName").textContent = nextP;
    $("homeNextPrayerTime").textContent = String(times[nextP] || "--:--").slice(0, 5);
    $("homeNextPrayerCountdown").textContent = nextDiff < 1440 ? `dans ${Math.floor(nextDiff / 60)}h ${nextDiff % 60}min` : "demain";
    $("prayerAutoControls").classList.toggle("hidden", pCfg.mode === "manual");
    $("prayerList").innerHTML = PRAYER_NAMES.map((p) => `
      <div class="prayer-row ${p === nextP ? "next" : ""}">
        <strong>${p}</strong>
        ${pCfg.mode === "manual" ? `<input class="input" style="width:110px;padding:6px;" type="time" data-mp="${p}" value="${String(times[p]).slice(0, 5)}">` : `<span style="font-weight:700;color:var(--gold-light);">${String(times[p]).slice(0, 5)}</span>`}
      </div>`).join("");
    const qDeg = Math.round(calcQibla(pCfg.lat, pCfg.lon));
    $("qiblaAngleBadge").textContent = `${qDeg}°`;
    $("qiblaNeedle").setAttribute("transform", `rotate(${qDeg} 110 110)`);
  }
  $("prayerModeAuto").addEventListener("click", () => { pCfg.mode = "auto"; store.set("prayer_cfg", pCfg); renderPrayers(); });
  $("prayerModeManual").addEventListener("click", () => { pCfg.mode = "manual"; store.set("prayer_cfg", pCfg); renderPrayers(); });
  $("cityPresetSelect").addEventListener("change", () => { const [la, lo] = $("cityPresetSelect").value.split(",").map(Number); pCfg.lat = la; pCfg.lon = lo; store.set("prayer_cfg", pCfg); renderPrayers(); });
  $("prayerList").addEventListener("change", (e) => { const inp = e.target.closest("[data-mp]"); if (inp) { pCfg.manual[inp.dataset.mp] = inp.value; store.set("prayer_cfg", pCfg); renderPrayers(); } });
  $("gpsLocateBtn").addEventListener("click", () => {
    if (!navigator.geolocation) return toast("GPS indisponible.");
    navigator.geolocation.getCurrentPosition((pos) => { pCfg.lat = pos.coords.latitude; pCfg.lon = pos.coords.longitude; store.set("prayer_cfg", pCfg); renderPrayers(); toast("Position mise à jour ✓"); });
  });
  $("enableCompassBtn").addEventListener("click", () => {
    const base = calcQibla(pCfg.lat, pCfg.lon);
    window.addEventListener("deviceorientation", (ev) => {
      if (typeof ev.alpha === "number") { $("qiblaNeedle").setAttribute("transform", `rotate(${(base - ev.alpha + 360) % 360} 110 110)`); $("qiblaStatus").textContent = "Boussole active ✓"; }
    });
  });

  /* ---------- Alarmes & Chapelet (redirige aussi vers Kg-Réveil) ---------- */
  let sleepState = store.get("sleep_alarm", { sleepAt: null, wakeTime: null, target: 33 });
  let alarms = store.get("alarms", []), ringTimer = null, ringAudio = null, tasbihState = null;
  function populateTones() {
    $("sleepToneSelect").innerHTML = `<option value="builtin:chime">Carillon doux</option><option value="surah:1">Sourate 1 (API/cache)</option><option value="surah:67">Sourate 67 (API/cache)</option>`;
    $("newAlarmTone").innerHTML = $("sleepToneSelect").innerHTML;
  }
  async function startRing(t) {
    stopRing();
    if (String(t).startsWith("surah:")) {
      const url = await C.getPlayableAudioUrl(C.API.surahAudio(128, $("reciterSelect").value || "ar.alafasy", Number(t.split(":")[1])));
      ringAudio = new Audio(url); ringAudio.loop = true; ringAudio.play().catch(() => {});
    } else {
      const beep = () => { try { const ctx = new (window.AudioContext || window.webkitAudioContext)(); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 520; g.gain.value = 0.25; o.connect(g); g.connect(ctx.destination); o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 350); } catch (_) {} };
      beep(); ringTimer = setInterval(beep, 1200);
    }
  }
  function stopRing() { clearInterval(ringTimer); ringTimer = null; if (ringAudio) { ringAudio.pause(); ringAudio = null; } }
  function triggerTasbih(title, azId, target, tone, mandatory) {
    const az = getCurAzkarItems().find((x) => x.id === azId) || getCurAzkarItems()[0];
    tasbihState = { count: 0, target: Math.max(1, target) };
    $("tasbihTitle").textContent = title;
    $("tasbihAr").textContent = az ? az.ar : "";
    $("tasbihFr").textContent = az && az.fr ? az.fr : "";
    $("tasbihCount").textContent = "0"; $("tasbihTarget").textContent = `/ ${tasbihState.target}`;
    $("tasbihStopSimpleBtn").classList.toggle("hidden", mandatory);
    $("tasbihOverlay").classList.remove("hidden");
    startRing(tone);
  }
  $("tasbihTapBtn").addEventListener("click", () => {
    if (!tasbihState) return;
    tasbihState.count += 1; $("tasbihCount").textContent = String(tasbihState.count); C.haptic("medium");
    if (tasbihState.count >= tasbihState.target) { stopRing(); $("tasbihOverlay").classList.add("hidden"); tasbihState = null; toast("Alarme coupée après Azkar ✓"); }
  });
  $("tasbihStopSimpleBtn").addEventListener("click", () => { stopRing(); $("tasbihOverlay").classList.add("hidden"); tasbihState = null; });
  $("startSleepBtn").addEventListener("click", () => {
    const mins = Math.max(1, Number($("sleepMinutes").value) || 30);
    sleepState = { sleepAt: Date.now() + mins * 60000, wakeTime: sleepState.wakeTime, target: Number($("mandatoryCountInput").value) || 33 };
    store.set("sleep_alarm", sleepState);
    C.scheduleNativeAlarm(2001, "Kg-Lecture — Sommeil", `Azkar obligatoire (${sleepState.target}×)`, new Date(sleepState.sleepAt), false);
    toast(`Compte à rebours : ${mins} min`);
  });
  $("armWakeBtn").addEventListener("click", () => {
    sleepState.wakeTime = $("wakeTimeInput").value; sleepState.target = Number($("mandatoryCountInput").value) || 33;
    store.set("sleep_alarm", sleepState);
    toast(`Réveil armé à ${sleepState.wakeTime}`);
  });
  $("testTasbihBtn").addEventListener("click", () => triggerTasbih("Test Chapelet", $("mandatoryAzkarSelect").value, Number($("mandatoryCountInput").value) || 5, $("sleepToneSelect").value, true));
  $("addAlarmBtn").addEventListener("click", () => {
    alarms.push({ id: String(Date.now()), label: $("newAlarmLabel").value.trim() || "Rappel Coran", time: $("newAlarmTime").value || "21:00", toneId: $("newAlarmTone").value });
    store.set("alarms", alarms);
    $("alarmsList").innerHTML = alarms.map((a) => `<div class="prayer-row"><strong>${C.escapeHtml(a.label)}</strong><span>${a.time}</span></div>`).join("");
    toast("Alarme ajoutée ✓");
  });

  /* ---------- Téléchargement Hors-ligne (Textes + Audios!) ---------- */
  async function downloadPack(nums, label, withAudio = false) {
    let ok = 0;
    const rec = $("reciterSelect").value || "ar.alafasy";
    for (let i = 0; i < nums.length; i++) {
      try {
        await C.loadSurah(nums[i]);
        if (withAudio) await C.downloadSurahAudioOffline(nums[i], rec, 128);
        ok++;
      } catch (_) {}
      $("dlBar").style.width = `${Math.round(((i + 1) / nums.length) * 100)}%`;
      $("dlStatus").textContent = `${label} : ${ok}/${nums.length} prêtes...`;
    }
    offlineTexts = await C.getOfflineSurahIndex();
    offlineAudios = await C.getOfflineAudioIndex();
    renderHome(); renderSurahList();
    toast(`Pack hors-ligne prêt (${ok}/${nums.length}) ✓`);
  }
  $("dlEssentialBtn").addEventListener("click", () => downloadPack([1, ...Array.from({ length: 37 }, (_, i) => i + 78)], "Essentiel (texte)", false));
  $("dlAllBtn").addEventListener("click", () => downloadPack(Array.from({ length: 114 }, (_, i) => i + 1), "Coran complet (texte)", false));
  $("clearCacheBtn").addEventListener("click", async () => {
    await C.db.set("offline_surah_index", []);
    if ("caches" in window) await caches.delete(C.AUDIO_CACHE).catch(() => {});
    await C.db.set("offline_audio_index", []);
    renderHome(); renderSurahList(); toast("Caches vidés.");
  });

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

  populateTones();
  renderHome();
  bootstrapCatalog();
  loadAzkarUI();
  renderPrayers();
  updateLgStats();
})();
