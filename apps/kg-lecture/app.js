/* Kg-Lecture — Application complète (# Kele-GN #) */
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
    pitch: "Ton, Rythme & Gamme", azkar: "Azkar", prayer: "Prières & Qibla",
    alarms: "Alarmes & Chapelet", security: "Sécurité", settings: "Paramètres"
  });
  C.mountSecurityModule({ store, codePrefix: "KGL", appName: "Kg-Lecture", toast });

  /* ---------- Dates & Verset du jour ---------- */
  const DAILY_VERSES = [
    ["2:152", "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ", "Souvenez-vous de Moi donc, Je vous récompenserai. Remerciez-Moi et ne soyez pas ingrats."],
    ["94:5", "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا", "À côté de la difficulté est, certes, une facilité !"],
    ["13:28", "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", "N'est-ce pas par l'évocation d'Allah que se tranquillisent les cœurs ?"],
    ["39:53", "لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ", "Ne désespérez pas de la miséricorde d'Allah."]
  ];
  function getDates() {
    const now = new Date();
    const greg = now.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
    let hijri = "—";
    try { hijri = new Intl.DateTimeFormat("fr-FR-u-ca-islamic", { day: "numeric", month: "long", year: "numeric" }).format(now); } catch (_) {}
    return { greg, hijri };
  }
  function renderHome() {
    const { greg, hijri } = getDates();
    $("homeGregDate").textContent = greg;
    $("homeHijriDate").textContent = hijri;
    $("prayerGregDate").textContent = greg;
    $("prayerHijriDate").textContent = hijri;
    const v = DAILY_VERSES[new Date().getDate() % DAILY_VERSES.length];
    $("dailyVerseRef").textContent = v[0];
    $("dailyVerseAr").textContent = v[1];
    $("dailyVerseFr").textContent = v[2];
    const off = Object.keys(store.get("offline_surahs", {})).length;
    $("offlineCount").textContent = `${off} / 114 (dont ${Object.keys(C.BUILTIN_SURAHS).length} intégrées)`;
  }

  /* ---------- Coran (114 sourates) & Lecteur Audio Persistant ---------- */
  let qFilter = "all";
  let readMode = "both";
  let favs = store.get("fav_surahs", [1, 36, 67, 112]);
  let currentSurah = store.get("last_surah", 1);
  let repeatState = null;
  const audioEl = $("audioEl");

  function populateReciters() {
    const saved = store.get("reciter", C.RECITERS[0].id);
    $("reciterSelect").innerHTML = C.RECITERS.map((r) => `<option value="${r.id}" ${r.id === saved ? "selected" : ""}>${C.escapeHtml(r.name)}</option>`).join("");
  }
  $("reciterSelect").addEventListener("change", () => store.set("reciter", $("reciterSelect").value));

  function isOffline(num) {
    return Boolean(C.BUILTIN_SURAHS[num] || store.get("offline_surahs", {})[num]);
  }
  function renderSurahList() {
    const q = ($("quranSearch").value || "").trim().toLowerCase();
    const items = C.SURAHS.filter((s) => {
      if (qFilter === "Mecquoise" && s.revelation !== "Mecquoise") return false;
      if (qFilter === "Médinoise" && s.revelation !== "Médinoise") return false;
      if (qFilter === "fav" && !favs.includes(s.number)) return false;
      if (qFilter === "offline" && !isOffline(s.number)) return false;
      if (q) return s.name.toLowerCase().includes(q) || s.arabic.includes(q) || String(s.number) === q;
      return true;
    });
    $("surahCountLabel").textContent = `${items.length} sourate${items.length > 1 ? "s" : ""}`;
    $("surahList").innerHTML = items.map((s) => `
      <div class="surah-item" data-open="${s.number}">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <div class="surah-num">${s.number}</div>
          <div style="min-width:0;">
            <div style="font-weight:700;font-size:14px;">${C.escapeHtml(s.name)} ${favs.includes(s.number) ? "★" : ""}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">${s.revelation} • ${s.ayahs} versets ${isOffline(s.number) ? '• <span style="color:var(--ok);">Hors-ligne</span>' : ""}</div>
          </div>
        </div>
        <div class="surah-ar">${s.arabic}</div>
      </div>`).join("");
  }

  async function openSurah(num) {
    currentSurah = Number(num);
    store.set("last_surah", currentSurah);
    const meta = C.SURAHS[currentSurah - 1];
    $("quranListPanel").classList.add("hidden");
    $("quranReaderPanel").classList.remove("hidden");
    $("quranBackToList").classList.remove("hidden");
    $("readerTitle").textContent = `${meta.number}. ${meta.name} — ${meta.arabic}`;
    $("readerMeta").textContent = `${meta.revelation} • ${meta.ayahs} versets`;
    $("readerFavBtn").textContent = favs.includes(currentSurah) ? "★ Favori" : "☆ Favori";
    $("repStart").value = 1; $("repEnd").value = Math.min(7, meta.ayahs);
    $("readerStatus").classList.remove("hidden");
    $("readerStatus").textContent = "Chargement du texte...";
    $("readerVerses").innerHTML = "";
    try {
      const verses = await C.fetchSurah(currentSurah, store);
      $("readerStatus").classList.add("hidden");
      $("readerVerses").innerHTML = verses.map(([ar, fr], i) => `
        <div class="ayah-card" data-ayah="${i + 1}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="badge">${currentSurah}:${i + 1}</span>
            <button class="btn btn-sm" data-playayah="${i + 1}" type="button">▶</button>
          </div>
          <div class="ayah-ar ${readMode === "memo" ? "masked" : ""}">${C.escapeHtml(ar)}</div>
          ${readMode === "ar" ? "" : `<p class="ayah-fr">${C.escapeHtml(fr)}</p>`}
        </div>`).join("");
    } catch (_) {
      $("readerStatus").textContent = "Hors-ligne : connectez-vous une fois pour télécharger cette sourate.";
    }
  }

  $("surahList").addEventListener("click", (e) => {
    const it = e.target.closest("[data-open]");
    if (it) openSurah(it.dataset.open);
  });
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

  /* Lecteur Audio + MediaSession */
  function setMediaSession(title, artist) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album: "Kg-Lecture — # Kele-GN #" });
    navigator.mediaSession.setActionHandler("play", () => audioEl.play().catch(() => {}));
    navigator.mediaSession.setActionHandler("pause", () => audioEl.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => playSurah(Math.max(1, currentSurah - 1)));
    navigator.mediaSession.setActionHandler("nexttrack", () => playSurah(Math.min(114, currentSurah + 1)));
  }
  function playSurah(num) {
    repeatState = null;
    currentSurah = num;
    const meta = C.SURAHS[num - 1];
    const rec = $("reciterSelect").value;
    audioEl.src = C.getSurahAudioUrl(num, rec);
    audioEl.playbackRate = Number($("audioSpeedSelect").value) || 1;
    $("audioBar").classList.remove("hidden");
    document.body.classList.add("has-audio");
    $("audioTitle").textContent = `${meta.number}. ${meta.name}`;
    $("audioSub").textContent = (C.RECITERS.find((r) => r.id === rec) || C.RECITERS[0]).name;
    setMediaSession(meta.name, $("audioSub").textContent);
    audioEl.play().then(() => { $("audioPlayPauseBtn").textContent = "⏸"; }).catch(() => toast("Audio indisponible (vérifiez la connexion)."));
  }
  function playRepeatStep() {
    if (!repeatState) return;
    const { s, cur, aRep, each, lRep, loops, rec } = repeatState;
    const meta = C.SURAHS[s - 1];
    audioEl.src = C.getAyahAudioUrl(s, cur, rec);
    audioEl.playbackRate = Number($("audioSpeedSelect").value) || 1;
    $("audioBar").classList.remove("hidden");
    document.body.classList.add("has-audio");
    $("audioTitle").textContent = `${meta.name} ${s}:${cur} (${aRep}/${each})`;
    $("audioSub").textContent = `Boucle ${lRep}/${loops}`;
    document.querySelectorAll("#readerVerses .ayah-card.playing").forEach((el) => el.classList.remove("playing"));
    const card = document.querySelector(`#readerVerses .ayah-card[data-ayah="${cur}"]`);
    if (card) card.classList.add("playing");
    audioEl.play().then(() => { $("audioPlayPauseBtn").textContent = "⏸"; }).catch(() => toast("Audio verset indisponible."));
  }
  function startRepeat(s, start, end, each, loops) {
    const max = C.SURAHS[s - 1].ayahs;
    const a = Math.max(1, Math.min(max, start));
    const b = Math.max(a, Math.min(max, end));
    repeatState = { s, start: a, end: b, cur: a, aRep: 1, each: Math.max(1, each), lRep: 1, loops: Math.max(1, loops), rec: $("reciterSelect").value };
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
    const m = Math.floor(audioEl.currentTime / 60), s = Math.floor(audioEl.currentTime % 60);
    $("audioTimeLabel").textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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
    try { await C.fetchSurah(currentSurah, store, true); renderHome(); renderSurahList(); toast("Sourate sauvegardée hors-ligne ✓"); }
    catch (_) { toast("Connexion requise pour télécharger."); }
  });
  $("readerDownloadAudioBtn").addEventListener("click", () => {
    const url = C.getSurahAudioUrl(currentSurah, $("reciterSelect").value);
    const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; a.click();
  });

  /* ---------- Jeux Lecture & Oreille (4 modes) ---------- */
  let lgMode = "echo", lgScore = store.get("lg_score", 0), lgStreak = 0, lgPlays = 0, lgCur = null, lgLocked = false;
  const gameAudio = $("gameAudioEl");
  const BUILTIN_POOL = [];
  Object.entries(C.BUILTIN_SURAHS).forEach(([sn, list]) => {
    list.forEach(([ar, fr], idx) => BUILTIN_POOL.push({ s: Number(sn), a: idx + 1, ar, fr }));
  });
  function updateLgStats() {
    $("lgScoreBadge").textContent = `Score : ${lgScore}`;
    $("lgStreakBadge").textContent = `Série : ${lgStreak}`;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

  function loadLgRound() {
    lgLocked = false; lgPlays = 0; $("lgFeedback").textContent = "";
    $("lgPlaysLeft").textContent = "2 écoutes gratuites";
    $("lgAudioControls").classList.add("hidden");

    if (lgMode === "echo") {
      $("lgTypeTag").className = "badge tag-audio"; $("lgTypeTag").textContent = "Auditif";
      $("lgMetaInfo").textContent = "Écoute & complète";
      const candidates = BUILTIN_POOL.filter((x) => x.a < C.BUILTIN_SURAHS[x.s].length);
      const item = pick(candidates);
      const next = BUILTIN_POOL.find((x) => x.s === item.s && x.a === item.a + 1);
      const opts = shuffle([next, ...shuffle(BUILTIN_POOL.filter((x) => x.ar !== next.ar)).slice(0, 3)]);
      lgCur = { type: "echo", answer: next.ar, audioUrl: C.getAyahAudioUrl(item.s, item.a, $("reciterSelect").value), ref: `${C.SURAHS[item.s - 1].name} ${item.s}:${item.a}`, correctText: next.ar };
      $("lgPrompt").innerHTML = `<div class="register-modern">Écoutez le verset puis choisissez le <strong>verset suivant exact</strong> :</div>`;
      $("lgAudioControls").classList.remove("hidden");
      $("lgOptions").innerHTML = opts.map((o) => `<button class="game-opt-btn ar-font" data-ans="${C.escapeHtml(o.ar)}" type="button">${C.escapeHtml(o.ar)}</button>`).join("");
    } else if (lgMode === "ear") {
      $("lgTypeTag").className = "badge tag-audio"; $("lgTypeTag").textContent = "Auditif";
      $("lgMetaInfo").textContent = "Sourate à l'oreille";
      const item = pick(BUILTIN_POOL);
      const sur = C.SURAHS[item.s - 1];
      const others = shuffle(Object.keys(C.BUILTIN_SURAHS).map(Number).filter((n) => n !== item.s)).slice(0, 3);
      const opts = shuffle([item.s, ...others]).map((n) => C.SURAHS[n - 1]);
      lgCur = { type: "ear", answer: sur.name, audioUrl: C.getAyahAudioUrl(item.s, item.a, $("reciterSelect").value), ref: `${sur.name} (${sur.revelation})`, correctText: `${sur.name} • ${sur.revelation}` };
      $("lgPrompt").innerHTML = `<div class="register-modern">Écoutez cet extrait audio et identifiez la <strong>sourate</strong> :</div>`;
      $("lgAudioControls").classList.remove("hidden");
      $("lgOptions").innerHTML = opts.map((s) => `<button class="game-opt-btn" data-ans="${C.escapeHtml(s.name)}" type="button">${s.name}<br><small style="color:var(--text-muted)">${s.arabic} • ${s.revelation}</small></button>`).join("");
    } else if (lgMode === "silhouette") {
      $("lgTypeTag").className = "badge tag-visual"; $("lgTypeTag").textContent = "Visuel";
      $("lgMetaInfo").textContent = "Sans voyelles + mot masqué";
      const item = pick(BUILTIN_POOL.filter((x) => C.stripTashkil(x.ar).split(" ").length >= 3));
      const words = C.stripTashkil(item.ar).split(" ");
      const hideIdx = Math.floor(Math.random() * words.length);
      const targetWord = words[hideIdx];
      const masked = words.map((w, i) => (i === hideIdx ? "〔 ؟؟ 〕" : w)).join(" ");
      const poolWords = [...new Set(BUILTIN_POOL.flatMap((x) => C.stripTashkil(x.ar).split(" ")).filter((w) => w.length >= 2 && w !== targetWord))];
      const opts = shuffle([targetWord, ...shuffle(poolWords).slice(0, 3)]);
      lgCur = { type: "silhouette", answer: targetWord, ref: `${C.SURAHS[item.s - 1].name} ${item.s}:${item.a}`, correctText: item.ar };
      $("lgPrompt").innerHTML = `<div class="register-quran">${C.escapeHtml(masked)}</div><div class="register-modern" style="margin-top:8px;">Quel mot complète ce verset (sans voyelles) ?</div>`;
      $("lgOptions").innerHTML = opts.map((w) => `<button class="game-opt-btn ar-font" data-ans="${C.escapeHtml(w)}" type="button">${C.escapeHtml(w)}</button>`).join("");
    } else {
      $("lgTypeTag").className = "badge tag-mental"; $("lgTypeTag").textContent = "Mental";
      $("lgMetaInfo").textContent = "Chaîne des rimes (Qafiyah)";
      const item = pick(BUILTIN_POOL);
      const clean = C.normalizeArabic(item.ar);
      const lastLetter = clean.replace(/\s/g, "").slice(-1);
      const matches = BUILTIN_POOL.filter((x) => x.ar !== item.ar && C.normalizeArabic(x.ar).startsWith(lastLetter));
      const valid = matches.length ? pick(matches) : pick(BUILTIN_POOL.filter((x) => x.ar !== item.ar));
      const distractors = shuffle(BUILTIN_POOL.filter((x) => x.ar !== item.ar && !C.normalizeArabic(x.ar).startsWith(lastLetter))).slice(0, 3);
      const opts = shuffle([valid, ...distractors]);
      const realRule = matches.length > 0;
      lgCur = { type: "qafiyah", answer: valid.ar, ref: `Dernière lettre : « ${lastLetter} »`, correctText: valid.ar };
      $("lgPrompt").innerHTML = `<div class="register-quran">${C.escapeHtml(item.ar)}</div><div class="register-modern" style="margin-top:8px;">${realRule ? `Choisissez un verset commençant par la dernière lettre <strong>« ${lastLetter} »</strong> :` : `Choisissez la meilleure suite pour prolonger la chaîne (lettre <strong>« ${lastLetter} »</strong>) :`}</div>`;
      $("lgOptions").innerHTML = opts.map((o) => `<button class="game-opt-btn ar-font" data-ans="${C.escapeHtml(o.ar)}" type="button">${C.escapeHtml(o.ar)}</button>`).join("");
    }
  }
  function playGameAudio(rate) {
    if (!lgCur || !lgCur.audioUrl) return;
    lgPlays += 1;
    $("lgPlaysLeft").textContent = lgPlays <= 2 ? `${2 - lgPlays} écoute(s) gratuite(s)` : `${lgPlays} écoutes (−10 pts/écoute sup.)`;
    gameAudio.src = lgCur.audioUrl;
    gameAudio.playbackRate = rate;
    gameAudio.play().catch(() => toast("Audio hors-ligne indisponible."));
  }
  $("lgPlayBtn").addEventListener("click", () => playGameAudio(1));
  $("lgSlowBtn").addEventListener("click", () => playGameAudio(0.75));
  $("lgGameTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-lgmode]");
    if (!b) return;
    lgMode = b.dataset.lgmode;
    document.querySelectorAll("#lgGameTabs .pill").forEach((x) => x.classList.toggle("active", x === b));
    loadLgRound();
  });
  $("lgOptions").addEventListener("click", (e) => {
    if (lgLocked || !lgCur) return;
    const btn = e.target.closest("[data-ans]");
    if (!btn) return;
    lgLocked = true;
    const ok = btn.dataset.ans === lgCur.answer;
    const mult = Math.min(1.5, 1 + lgStreak * 0.1);
    const penalty = lgPlays > 2 ? (lgPlays - 2) * 10 : 0;
    if (ok) {
      lgStreak += 1;
      const pts = Math.max(10, Math.round(100 * mult) - penalty);
      lgScore += pts;
      btn.classList.add("correct");
      $("lgFeedback").innerHTML = `<span style="color:var(--ok);">Exact ! +${pts} pts</span> — ${C.escapeHtml(lgCur.ref)}`;
      C.haptic("light");
    } else {
      lgStreak = 0;
      btn.classList.add("wrong");
      $("lgFeedback").innerHTML = `<span style="color:#fca5a5;">Incorrect.</span> Référence : ${C.escapeHtml(lgCur.correctText)}`;
    }
    store.set("lg_score", lgScore);
    updateLgStats();
  });
  $("lgNextBtn").addEventListener("click", loadLgRound);

  /* ---------- Ton, Rythme & Gamme ---------- */
  let pitchStream = null, pitchRaf = null, audioCtx = null;
  const NOTES = ["Do", "Do#", "Ré", "Ré#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
  function autoCorrelate(buf, rate) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.015) return { hz: -1, rms };
    const size = buf.length;
    const c = new Array(size).fill(0);
    for (let i = 0; i < size; i++) for (let j = 0; j < size - i; j++) c[i] += buf[j] * buf[j + i];
    let d = 0; while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < size; i++) if (c[i] > maxval) { maxval = c[i]; maxpos = i; }
    return { hz: maxpos > 0 ? rate / maxpos : -1, rms };
  }
  function stopPitch() {
    cancelAnimationFrame(pitchRaf);
    if (pitchStream) { pitchStream.getTracks().forEach((t) => t.stop()); pitchStream = null; }
    if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
    $("pitchStartBtn").classList.remove("hidden");
    $("pitchStopBtn").classList.add("hidden");
  }
  $("pitchStartBtn").addEventListener("click", async () => {
    try {
      pitchStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      audioCtx.createMediaStreamSource(pitchStream).connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      const canvas = $("pitchCanvas"), ctx = canvas.getContext("2d");
      $("pitchStartBtn").classList.add("hidden");
      $("pitchStopBtn").classList.remove("hidden");
      const loop = () => {
        analyser.getFloatTimeDomainData(buf);
        const { hz, rms } = autoCorrelate(buf, audioCtx.sampleRate);
        ctx.fillStyle = "#030e0a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = "#18b57d"; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i < buf.length; i += 4) {
          const x = (i / buf.length) * canvas.width;
          const y = canvas.height / 2 + buf[i] * canvas.height * 1.6;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        if (hz > 50 && hz < 1000) {
          const midi = Math.round(12 * (Math.log(hz / 440) / Math.log(2))) + 69;
          $("pitchHz").textContent = `${Math.round(hz)} Hz`;
          $("pitchNote").textContent = `${NOTES[midi % 12]}${Math.floor(midi / 12) - 1}`;
        }
        $("pitchLevel").textContent = `${Math.min(100, Math.round(rms * 400))}%`;
        pitchRaf = requestAnimationFrame(loop);
      };
      loop();
    } catch (_) {
      $("pitchStatus").textContent = "Microphone refusé ou indisponible dans cet environnement.";
    }
  });
  $("pitchStopBtn").addEventListener("click", stopPitch);

  /* ---------- Azkar ---------- */
  const DEFAULT_AZKAR = [
    { id: "m1", cat: "matin", title: "SubhanAllah wa bihamdihi", ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", fr: "Gloire et louange à Allah.", target: 33 },
    { id: "m2", cat: "matin", title: "Al-Hamdulillah", ar: "الْحَمْدُ لِلَّهِ", fr: "Louange à Allah.", target: 33 },
    { id: "m3", cat: "matin", title: "Allahu Akbar", ar: "اللَّهُ أَكْبَرُ", fr: "Allah est le Plus Grand.", target: 34 },
    { id: "m4", cat: "matin", title: "Ayat al-Kursi", ar: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ", fr: "Protection du matin.", target: 1 },
    { id: "s1", cat: "soir", title: "Invocation du soir", ar: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ", fr: "Nous voici au soir, la royauté appartient à Allah.", target: 1 },
    { id: "s2", cat: "soir", title: "Al-Ikhlas (×3)", ar: "قُلْ هُوَ اللَّهُ أَحَدٌ", fr: "Protection contre tout mal.", target: 3 },
    { id: "n1", cat: "sommeil", title: "Invocation du sommeil", ar: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", fr: "C'est en Ton nom, ô Allah, que je meurs et vis.", target: 1 },
    { id: "n2", cat: "sommeil", title: "Tasbih de Fatima", ar: "سُبْحَانَ اللَّهِ", fr: "33 SubhanAllah avant de dormir.", target: 33 },
    { id: "p1", cat: "priere", title: "Astaghfirullah (×3)", ar: "أَسْتَغْفِرُ اللَّهَ", fr: "Je demande pardon à Allah.", target: 3 }
  ];
  let azkarItems = store.get("azkar_items", DEFAULT_AZKAR);
  let azkarCounts = store.get("azkar_counts", {});
  let azkarCat = "matin";
  const AZKAR_CATS = [["matin", "Matin"], ["soir", "Soir"], ["sommeil", "Avant de dormir"], ["priere", "Après prière"]];
  function renderAzkar() {
    $("azkarTabs").innerHTML = AZKAR_CATS.map(([k, lbl]) => `<button class="pill ${azkarCat === k ? "active" : ""}" data-azcat="${k}" type="button">${lbl}</button>`).join("");
    const items = azkarItems.filter((a) => a.cat === azkarCat);
    const done = items.filter((a) => (azkarCounts[a.id] || 0) >= a.target).length;
    $("azkarProgressBadge").textContent = `${done} / ${items.length} complétés`;
    $("azkarList").innerHTML = items.map((a) => {
      const cnt = azkarCounts[a.id] || 0;
      return `<div class="card">
        <div class="card-title"><span>${C.escapeHtml(a.title)}</span><span class="badge ${cnt >= a.target ? "badge-ok" : ""}">${cnt} / ${a.target}</span></div>
        <div class="daily-verse-ar" style="font-size:24px;">${C.escapeHtml(a.ar)}</div>
        <p class="daily-verse-fr" style="margin-bottom:10px;">${C.escapeHtml(a.fr)}</p>
        <div class="row-wrap" style="justify-content:center;">
          <button class="btn btn-primary btn-sm" data-azinc="${a.id}" type="button">+1 Compter</button>
          <button class="btn btn-sm" data-azrst="${a.id}" type="button">↺</button>
        </div>
      </div>`;
    }).join("");
    $("mandatoryAzkarSelect").innerHTML = azkarItems.map((a) => `<option value="${a.id}">${C.escapeHtml(a.title)}</option>`).join("");
  }
  $("azkarTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-azcat]"); if (b) { azkarCat = b.dataset.azcat; renderAzkar(); } });
  $("azkarList").addEventListener("click", (e) => {
    const inc = e.target.closest("[data-azinc]"), rst = e.target.closest("[data-azrst]");
    if (inc) { const id = inc.dataset.azinc; azkarCounts[id] = (azkarCounts[id] || 0) + 1; store.set("azkar_counts", azkarCounts); C.haptic("light"); renderAzkar(); }
    if (rst) { azkarCounts[rst.dataset.azrst] = 0; store.set("azkar_counts", azkarCounts); renderAzkar(); }
  });
  $("resetAzkarBtn").addEventListener("click", () => {
    azkarItems.filter((a) => a.cat === azkarCat).forEach((a) => { azkarCounts[a.id] = 0; });
    store.set("azkar_counts", azkarCounts); renderAzkar();
  });
  $("toggleAddAzkarBtn").addEventListener("click", () => $("addAzkarPanel").classList.toggle("hidden"));
  $("saveAzkarBtn").addEventListener("click", () => {
    const title = $("newAzkarTitle").value.trim();
    if (!title) return toast("Ajoutez un titre.");
    azkarItems.push({ id: "c" + Date.now(), cat: $("newAzkarCat").value, title, ar: $("newAzkarAr").value.trim(), fr: $("newAzkarFr").value.trim(), target: Math.max(1, Number($("newAzkarTarget").value) || 33) });
    store.set("azkar_items", azkarItems);
    $("addAzkarPanel").classList.add("hidden");
    $("newAzkarTitle").value = ""; $("newAzkarAr").value = ""; $("newAzkarFr").value = "";
    renderAzkar(); toast("Azkar ajouté ✓");
  });

  /* ---------- Prières & Qibla ---------- */
  const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  let pCfg = store.get("prayer_cfg", { mode: "auto", lat: 9.537, lon: -13.677, tz: 0, manual: { Fajr: "05:45", Dhuhr: "12:55", Asr: "16:15", Maghrib: "18:45", Isha: "19:55" } });
  function calcQibla(lat, lon) {
    const kLat = 21.4225 * Math.PI / 180, kLon = 39.8262 * Math.PI / 180;
    const uLat = lat * Math.PI / 180, dLon = kLon - lon * Math.PI / 180;
    const y = Math.sin(dLon), x = Math.cos(uLat) * Math.tan(kLat) - Math.sin(uLat) * Math.cos(dLon);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  function calcPrayers(lat, lon, tz) {
    const d = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    const rad = Math.PI / 180;
    const decl = 23.45 * Math.sin(rad * (360 / 365) * (d - 81));
    const eq = 9.87 * Math.sin(2 * rad * (360 / 365) * (d - 81)) - 7.53 * Math.cos(rad * (360 / 365) * (d - 81)) - 1.5 * Math.sin(rad * (360 / 365) * (d - 81));
    const noon = 12 + tz - lon / 15 - eq / 60;
    const ha = (alt) => {
      const cosH = (Math.sin(alt * rad) - Math.sin(lat * rad) * Math.sin(decl * rad)) / (Math.cos(lat * rad) * Math.cos(decl * rad));
      return Math.acos(Math.max(-1, Math.min(1, cosH))) / rad / 15;
    };
    const asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * rad))) / rad;
    const fmt = (h) => { const w = ((h % 24) + 24) % 24; const hh = Math.floor(w); const mm = Math.round((w - hh) * 60) % 60; return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`; };
    return { Fajr: fmt(noon - ha(-18)), Dhuhr: fmt(noon + 0.05), Asr: fmt(noon + ha(asrAlt)), Maghrib: fmt(noon + ha(-0.833)), Isha: fmt(noon + ha(-17)) };
  }
  function getActivePrayers() { return pCfg.mode === "manual" ? pCfg.manual : calcPrayers(pCfg.lat, pCfg.lon, pCfg.tz); }
  function renderPrayers() {
    const times = getActivePrayers();
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    let nextP = "Fajr", nextDiff = 1440;
    PRAYER_NAMES.forEach((p) => {
      const [h, m] = times[p].split(":").map(Number);
      const diff = h * 60 + m - nowMin;
      if (diff > 0 && diff < nextDiff) { nextDiff = diff; nextP = p; }
    });
    $("homeNextPrayerName").textContent = nextP;
    $("homeNextPrayerTime").textContent = times[nextP];
    $("homeNextPrayerCountdown").textContent = nextDiff < 1440 ? `dans ${Math.floor(nextDiff / 60)}h ${nextDiff % 60}min` : "demain";
    $("prayerAutoControls").classList.toggle("hidden", pCfg.mode === "manual");
    $("prayerList").innerHTML = PRAYER_NAMES.map((p) => `
      <div class="prayer-row ${p === nextP ? "next" : ""}">
        <strong>${p} ${p === nextP ? '<span class="badge badge-ok" style="margin-left:6px;">Prochaine</span>' : ""}</strong>
        ${pCfg.mode === "manual" ? `<input class="input" style="width:110px;padding:6px;" type="time" data-mp="${p}" value="${times[p]}">` : `<span style="font-weight:700;color:var(--gold-light);">${times[p]}</span>`}
      </div>`).join("");
    const qDeg = Math.round(calcQibla(pCfg.lat, pCfg.lon));
    $("qiblaAngleBadge").textContent = `${qDeg}°`;
    $("qiblaNeedle").setAttribute("transform", `rotate(${qDeg} 110 110)`);
  }
  $("prayerModeAuto").addEventListener("click", () => { pCfg.mode = "auto"; store.set("prayer_cfg", pCfg); $("prayerModeAuto").classList.add("active"); $("prayerModeManual").classList.remove("active"); renderPrayers(); });
  $("prayerModeManual").addEventListener("click", () => { pCfg.mode = "manual"; store.set("prayer_cfg", pCfg); $("prayerModeManual").classList.add("active"); $("prayerModeAuto").classList.remove("active"); renderPrayers(); });
  $("cityPresetSelect").addEventListener("change", () => {
    const [la, lo, tz] = $("cityPresetSelect").value.split(",").map(Number);
    pCfg.lat = la; pCfg.lon = lo; pCfg.tz = tz; store.set("prayer_cfg", pCfg); renderPrayers();
  });
  $("prayerList").addEventListener("change", (e) => {
    const inp = e.target.closest("[data-mp]");
    if (inp) { pCfg.manual[inp.dataset.mp] = inp.value; store.set("prayer_cfg", pCfg); renderPrayers(); }
  });
  $("gpsLocateBtn").addEventListener("click", () => {
    if (!navigator.geolocation) return toast("GPS indisponible.");
    navigator.geolocation.getCurrentPosition((pos) => {
      pCfg.lat = pos.coords.latitude; pCfg.lon = pos.coords.longitude; pCfg.tz = -new Date().getTimezoneOffset() / 60;
      store.set("prayer_cfg", pCfg); renderPrayers(); toast("Position GPS mise à jour ✓");
    }, () => toast("Permission GPS refusée."));
  });
  $("enableCompassBtn").addEventListener("click", () => {
    const base = calcQibla(pCfg.lat, pCfg.lon);
    window.addEventListener("deviceorientation", (ev) => {
      if (typeof ev.alpha === "number") {
        $("qiblaNeedle").setAttribute("transform", `rotate(${(base - ev.alpha + 360) % 360} 110 110)`);
        $("qiblaStatus").textContent = "Boussole capteur active ✓";
      }
    });
    toast("Boussole activée (si capteur disponible).");
  });

  /* ---------- Alarmes & Chapelet obligatoire ---------- */
  const BUILTIN_TONES = [
    { id: "builtin:chime", label: "🔔 Carillon doux (intégré)" },
    { id: "builtin:fajr", label: "🌅 Appel Fajr synthétique (intégré)" },
    { id: "surah:1", label: "📖 Sourate Al-Fatiha" },
    { id: "surah:67", label: "📖 Sourate Al-Mulk" },
    { id: "surah:112", label: "📖 Sourate Al-Ikhlas" }
  ];
  let customTones = store.get("custom_tones", []);
  let alarms = store.get("alarms", []);
  let sleepState = store.get("sleep_alarm", { sleepAt: null, wakeTime: null, azkarId: "n2", target: 33, toneId: "builtin:chime" });
  let ringTimer = null, ringAudio = null, tasbihState = null;

  function allTones() { return [...BUILTIN_TONES, ...customTones]; }
  function populateTones() {
    const html = allTones().map((t) => `<option value="${C.escapeHtml(t.id)}">${C.escapeHtml(t.label)}</option>`).join("");
    $("sleepToneSelect").innerHTML = html;
    $("newAlarmTone").innerHTML = html;
  }
  function startRing(toneId) {
    stopRing();
    if (toneId.startsWith("surah:")) {
      ringAudio = new Audio(C.getSurahAudioUrl(Number(toneId.split(":")[1]), $("reciterSelect").value));
      ringAudio.loop = true; ringAudio.play().catch(() => {});
    } else if (toneId.startsWith("url:")) {
      ringAudio = new Audio(toneId.slice(4)); ringAudio.loop = true; ringAudio.play().catch(() => {});
    } else {
      const playBeep = () => {
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.frequency.value = toneId === "builtin:fajr" ? 523.25 : 440;
          g.gain.value = 0.2; o.connect(g); g.connect(ctx.destination);
          o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 350);
        } catch (_) {}
      };
      playBeep(); ringTimer = setInterval(playBeep, 1200);
    }
  }
  function stopRing() {
    clearInterval(ringTimer); ringTimer = null;
    if (ringAudio) { ringAudio.pause(); ringAudio = null; }
  }
  function triggerTasbih(title, azkarId, target, toneId, mandatory) {
    const az = azkarItems.find((a) => a.id === azkarId) || azkarItems[0];
    tasbihState = { count: 0, target: Math.max(1, target), mandatory };
    $("tasbihTitle").textContent = title;
    $("tasbihAr").textContent = az ? az.ar : "سُبْحَانَ اللَّهِ";
    $("tasbihFr").textContent = az ? az.fr : "";
    $("tasbihCount").textContent = "0";
    $("tasbihTarget").textContent = `/ ${tasbihState.target}`;
    $("tasbihStopSimpleBtn").classList.toggle("hidden", mandatory);
    $("tasbihOverlay").classList.remove("hidden");
    startRing(toneId);
  }
  $("tasbihTapBtn").addEventListener("click", () => {
    if (!tasbihState) return;
    tasbihState.count += 1;
    $("tasbihCount").textContent = String(tasbihState.count);
    C.haptic("medium");
    if (tasbihState.count >= tasbihState.target) {
      stopRing(); $("tasbihOverlay").classList.add("hidden"); tasbihState = null; toast("Alarme coupée après Azkar ✓");
    }
  });
  $("tasbihStopSimpleBtn").addEventListener("click", () => { stopRing(); $("tasbihOverlay").classList.add("hidden"); tasbihState = null; });
  function updateSleepUI() {
    const active = Boolean(sleepState.sleepAt || sleepState.wakeTime);
    $("cancelSleepBtn").classList.toggle("hidden", !active);
    $("sleepStatus").classList.toggle("hidden", !active);
    const parts = [];
    if (sleepState.sleepAt) {
      const rem = Math.max(0, Math.ceil((sleepState.sleepAt - Date.now()) / 1000));
      parts.push(`Sommeil dans ${Math.floor(rem / 60)}m ${rem % 60}s`);
    }
    if (sleepState.wakeTime) parts.push(`Réveil à ${sleepState.wakeTime}`);
    $("sleepStatus").textContent = parts.join(" • ") + (active ? ` — ${sleepState.target}× Azkar obligatoire` : "");
  }
  $("startSleepBtn").addEventListener("click", () => {
    const mins = Math.max(1, Number($("sleepMinutes").value) || 30);
    sleepState = { ...sleepState, sleepAt: Date.now() + mins * 60000, azkarId: $("mandatoryAzkarSelect").value, target: Math.max(1, Number($("mandatoryCountInput").value) || 33), toneId: $("sleepToneSelect").value };
    store.set("sleep_alarm", sleepState);
    C.scheduleNativeAlarm(2001, "Kg-Lecture — Sommeil", `Azkar obligatoire (${sleepState.target}×)`, new Date(sleepState.sleepAt), false);
    updateSleepUI(); toast(`Compte à rebours : ${mins} min`);
  });
  $("armWakeBtn").addEventListener("click", () => {
    sleepState = { ...sleepState, wakeTime: $("wakeTimeInput").value, azkarId: $("mandatoryAzkarSelect").value, target: Math.max(1, Number($("mandatoryCountInput").value) || 33), toneId: $("sleepToneSelect").value };
    store.set("sleep_alarm", sleepState);
    const [wh, wm] = (sleepState.wakeTime || "05:00").split(":").map(Number);
    const d = new Date(); d.setHours(wh, wm, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1);
    C.scheduleNativeAlarm(2002, "Kg-Lecture — Réveil", `Debout pour Azkar (${sleepState.target}×)`, d, true);
    updateSleepUI(); toast(`Réveil armé à ${sleepState.wakeTime}`);
  });
  $("cancelSleepBtn").addEventListener("click", () => {
    sleepState.sleepAt = null; sleepState.wakeTime = null; store.set("sleep_alarm", sleepState);
    C.cancelNativeAlarm(2001); C.cancelNativeAlarm(2002); updateSleepUI();
  });
  $("testTasbihBtn").addEventListener("click", () => triggerTasbih("Test Chapelet", $("mandatoryAzkarSelect").value, Number($("mandatoryCountInput").value) || 5, $("sleepToneSelect").value, true));
  $("localAudioUpload").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    customTones.push({ id: "url:" + URL.createObjectURL(f), label: "📱 " + f.name });
    populateTones(); toast("Sonnerie ajoutée (session active).");
  });
  $("addCustomToneBtn").addEventListener("click", () => {
    const u = $("customToneUrl").value.trim(); if (!u) return;
    customTones.push({ id: "url:" + u, label: "🌐 " + u.split("/").pop().slice(0, 26) });
    store.set("custom_tones", customTones); $("customToneUrl").value = ""; populateTones(); toast("Sonnerie URL ajoutée ✓");
  });
  function renderAlarms() {
    $("alarmsList").innerHTML = alarms.length ? alarms.map((a) => `
      <div class="prayer-row">
        <div><strong>${C.escapeHtml(a.label)}</strong><div style="font-size:11.5px;color:var(--text-muted);">${a.time} • ${C.escapeHtml(a.toneLabel || a.toneId)}</div></div>
        <button class="btn btn-danger btn-sm" data-delalarm="${a.id}" type="button">✕</button>
      </div>`).join("") : '<div style="font-size:12.5px;color:var(--text-muted);">Aucune alarme.</div>';
  }
  $("addAlarmBtn").addEventListener("click", () => {
    const label = $("newAlarmLabel").value.trim() || "Rappel Coran";
    const time = $("newAlarmTime").value || "21:00";
    const toneId = $("newAlarmTone").value;
    const tone = allTones().find((t) => t.id === toneId);
    const nativeId = Math.floor(Date.now() % 2e9);
    alarms.push({ id: String(Date.now()), nativeId, label, time, toneId, toneLabel: tone ? tone.label : "" });
    store.set("alarms", alarms);
    const [h, m] = time.split(":").map(Number);
    const d = new Date(); d.setHours(h, m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1);
    C.scheduleNativeAlarm(nativeId, "Kg-Lecture", label, d, true);
    $("newAlarmLabel").value = ""; renderAlarms(); toast("Alarme ajoutée ✓");
  });
  $("alarmsList").addEventListener("click", (e) => {
    const del = e.target.closest("[data-delalarm]"); if (!del) return;
    const t = alarms.find((a) => a.id === del.dataset.delalarm);
    if (t && t.nativeId) C.cancelNativeAlarm(t.nativeId);
    alarms = alarms.filter((a) => a.id !== del.dataset.delalarm);
    store.set("alarms", alarms); renderAlarms();
  });

  let lastMin = "";
  setInterval(() => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (sleepState.sleepAt) {
      if (Date.now() >= sleepState.sleepAt) {
        sleepState.sleepAt = null; store.set("sleep_alarm", sleepState); updateSleepUI();
        triggerTasbih("Alarme Sommeil — Azkar", sleepState.azkarId, sleepState.target, sleepState.toneId, true);
      } else updateSleepUI();
    }
    if (hhmm !== lastMin) {
      if (sleepState.wakeTime === hhmm) { lastMin = hhmm; triggerTasbih("Alarme Réveil — Azkar", sleepState.azkarId, sleepState.target, sleepState.toneId, true); }
      const a = alarms.find((x) => x.time === hhmm);
      if (a) { lastMin = hhmm; triggerTasbih(a.label, "m1", 3, a.toneId, false); }
    }
  }, 1000);

  /* ---------- Packs hors-ligne ---------- */
  async function downloadPack(nums, label) {
    let ok = 0;
    for (let i = 0; i < nums.length; i++) {
      try { await C.fetchSurah(nums[i], store); ok++; } catch (_) {}
      $("dlBar").style.width = `${Math.round(((i + 1) / nums.length) * 100)}%`;
      $("dlStatus").textContent = `${label} : ${ok}/${nums.length} prêtes...`;
    }
    renderHome(); renderSurahList(); toast(`Pack terminé (${ok}/${nums.length})`);
  }
  $("dlEssentialBtn").addEventListener("click", () => downloadPack([1, ...Array.from({ length: 37 }, (_, i) => i + 78)], "Essentiel"));
  $("dlAllBtn").addEventListener("click", () => downloadPack(Array.from({ length: 114 }, (_, i) => i + 1), "Coran complet"));
  $("clearCacheBtn").addEventListener("click", () => { store.remove("offline_surahs"); renderHome(); renderSurahList(); toast("Caches vidés."); });

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

  populateReciters();
  populateTones();
  renderHome();
  renderSurahList();
  renderAzkar();
  renderPrayers();
  renderAlarms();
  updateSleepUI();
  updateLgStats();
  loadLgRound();
})();
