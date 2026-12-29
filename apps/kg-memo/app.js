/* Kg-Mémo — Mémorisation, Dictée Audio API & Mutashabihat (# Kele-GN #) */
(function () {
  "use strict";
  const C = window.KGCore;
  const store = C.createStorage("kgm");
  const toast = C.makeToaster("toast");
  const $ = (id) => document.getElementById(id);

  C.initCapacitor();
  C.mountComfort(store, toast);
  const nav = C.mountDrawer({
    home: "Accueil", memo20: "Méthode 20 min & 30 Juz", quiz: "Révision sans répétition",
    dictation: "Dictée Audio API", mutashabihat: "Radar Mutashabihat",
    mental: "Puzzle, Flash & Vrai/Faux", journal: "Journal", security: "Sécurité", settings: "Paramètres"
  });
  C.mountSecurityModule({ store, codePrefix: "KGM", appName: "Kg-Mémo", toast });

  let totalPoints = store.get("total_points", 0);
  let srsMap = store.get("srs_map", {});
  let memoCompleted = store.get("memo_completed", 0);
  let juzProgress = store.get("juz_progress", {});
  let jFilter = "all";

  function addPoints(p) {
    totalPoints = Math.max(0, totalPoints + p);
    store.set("total_points", totalPoints);
    updateHome();
  }
  function updateHome() {
    $("homePages").textContent = String(memoCompleted);
    const jMemo = Object.values(juzProgress).filter((j) => j && j.memo).length;
    $("homeJuz").textContent = `${jMemo} / 30`;
    $("homeScore").textContent = String(totalPoints);
    $("srsCount").textContent = String(Object.keys(srsMap).length);
    $("offlineCount").textContent = `${Object.keys(store.get("offline_surahs", {})).length} / 114`;
  }
  function shuffle(a) { return [...a].sort(() => Math.random() - 0.5); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- Méthode 20 min / page ---------- */
  const STEPS = [
    ["Étape 1 : Écoute & compréhension (5 min)", 300],
    ["Étape 2 : Répétition verset par verset (7 min)", 420],
    ["Étape 3 : Récitation sans regarder (5 min)", 300],
    ["Étape 4 : Consolidation finale (3 min)", 180]
  ];
  let memoSec = 1200, memoTimer = null;
  function renderMemo() {
    const elapsed = 1200 - memoSec;
    const m = Math.floor(memoSec / 60), s = memoSec % 60;
    $("memoTimerDisplay").textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    $("memoProgressFill").style.width = `${Math.round((elapsed / 1200) * 100)}%`;
    $("memoCountBadge").textContent = `${memoCompleted} page${memoCompleted > 1 ? "s" : ""}`;
    let acc = 0, activeIdx = 0;
    STEPS.forEach(([, dur], i) => { if (elapsed >= acc) activeIdx = i; acc += dur; });
    $("memoStepTitle").textContent = STEPS[activeIdx][0];
    $("memoStepsList").innerHTML = STEPS.map(([lbl], i) => `<div class="info-box" style="margin:0;${i === activeIdx ? "border-color:var(--gold);color:var(--gold-light);" : ""}">${i < activeIdx ? "✓ " : ""}${lbl}</div>`).join("");
  }
  $("homeStartMemoBtn").addEventListener("click", () => nav.switchView("memo20"));
  $("memoStartBtn").addEventListener("click", () => {
    if (memoTimer) return;
    memoTimer = setInterval(() => {
      if (memoSec <= 1) {
        clearInterval(memoTimer); memoTimer = null; memoSec = 0;
        memoCompleted += 1; store.set("memo_completed", memoCompleted);
        addPoints(150); renderMemo(); C.haptic("heavy"); toast("Page terminée ! +150 pts 🎉");
      } else { memoSec -= 1; renderMemo(); }
    }, 1000);
  });
  $("memoPauseBtn").addEventListener("click", () => { clearInterval(memoTimer); memoTimer = null; });
  $("memoResetBtn").addEventListener("click", () => { clearInterval(memoTimer); memoTimer = null; memoSec = 1200; renderMemo(); });

  const JUZ_LIST = Array.from({ length: 30 }, (_, i) => ({ juz: i + 1, label: `Juz ${i + 1}` }));
  function renderJuz() {
    const readC = JUZ_LIST.filter((j) => juzProgress[j.juz]?.read).length;
    const memoC = JUZ_LIST.filter((j) => juzProgress[j.juz]?.memo).length;
    $("juzBadge").textContent = `${readC} lus • ${memoC} mém.`;
    const shown = JUZ_LIST.filter((j) => {
      const st = juzProgress[j.juz] || {};
      if (jFilter === "memo") return Boolean(st.memo);
      if (jFilter === "todo") return !st.memo;
      return true;
    });
    $("juzList").innerHTML = shown.map((j) => {
      const st = juzProgress[j.juz] || {};
      return `<div class="prayer-row" style="padding:8px;">
        <strong>${j.label}</strong>
        <div class="row-wrap" style="gap:6px;">
          <button class="pill ${st.read ? "active" : ""}" data-jread="${j.juz}" type="button">Lu</button>
          <button class="pill ${st.memo ? "active" : ""}" data-jmemo="${j.juz}" type="button">Mém.</button>
        </div>
      </div>`;
    }).join("");
    updateHome();
  }
  document.querySelectorAll("[data-jfilter]").forEach((b) => b.addEventListener("click", () => {
    jFilter = b.dataset.jfilter;
    document.querySelectorAll("[data-jfilter]").forEach((x) => x.classList.toggle("active", x === b));
    renderJuz();
  }));
  $("juzList").addEventListener("click", (e) => {
    const r = e.target.closest("[data-jread]"), m = e.target.closest("[data-jmemo]");
    if (r) { const id = r.dataset.jread; juzProgress[id] = { ...(juzProgress[id] || {}), read: !juzProgress[id]?.read }; }
    if (m) { const id = m.dataset.jmemo; juzProgress[id] = { ...(juzProgress[id] || {}), memo: !juzProgress[id]?.memo }; }
    if (r || m) { store.set("juz_progress", juzProgress); renderJuz(); }
  });
  $("juzResetBtn").addEventListener("click", () => { juzProgress = {}; store.set("juz_progress", juzProgress); renderJuz(); });

  /* ---------- Révision & Quiz aléatoire sans répétition ---------- */
  const surahOpts = C.SURAHS.map((s) => `<option value="${s.number}">${s.number}. ${s.name}</option>`).join("");
  $("revStartSurah").innerHTML = surahOpts;
  $("revEndSurah").innerHTML = surahOpts;
  $("revStartSurah").value = "1"; $("revEndSurah").value = "1";
  let revPool = store.get("rev_pool", []), revDrawn = store.get("rev_drawn", []), revLast = null;

  function updateRevBadge() {
    $("revRemainBadge").textContent = `${revPool.length} restante${revPool.length > 1 ? "s" : ""}`;
    $("revHistory").textContent = revDrawn.length ? `Déjà tirées : ${revDrawn.slice(-10).map((x) => `${C.SURAHS[x.s - 1].name} ${x.s}:${x.a}`).join(" • ")}` : "";
  }
  $("revBuildBtn").addEventListener("click", () => {
    let ss = Number($("revStartSurah").value), sa = Math.max(1, Number($("revStartAyah").value) || 1);
    let es = Number($("revEndSurah").value), ea = Math.max(1, Number($("revEndAyah").value) || 1);
    if (ss > es || (ss === es && sa > ea)) { [ss, es] = [es, ss]; [sa, ea] = [ea, sa]; }
    const pool = [];
    for (let s = ss; s <= es; s++) {
      const maxA = C.SURAHS[s - 1].ayahs;
      const from = s === ss ? Math.min(sa, maxA) : 1;
      const to = s === es ? Math.min(ea, maxA) : maxA;
      for (let a = from; a <= to; a++) pool.push({ s, a });
    }
    revPool = pool; revDrawn = []; store.set("rev_pool", revPool); store.set("rev_drawn", revDrawn);
    $("revPeekBox").classList.add("hidden"); $("revPeekBtn").classList.add("hidden");
    updateRevBadge(); toast(`Session prête : ${pool.length} questions uniques.`);
  });
  $("revDrawBtn").addEventListener("click", () => {
    if (!revPool.length) return toast("Pool terminé ! Générez une nouvelle session.");
    const idx = Math.floor(Math.random() * revPool.length);
    const q = revPool.splice(idx, 1)[0];
    revDrawn.push(q); revLast = q;
    store.set("rev_pool", revPool); store.set("rev_drawn", revDrawn);
    const meta = C.SURAHS[q.s - 1];
    const targetEnd = Math.min(meta.ayahs, q.a + 2);
    $("revQuestionBox").innerHTML = `Récitez à partir de <strong>${meta.name} (${q.s}:${q.a})</strong> jusqu'au verset <strong>${targetEnd}</strong>.`;
    $("revPeekBtn").classList.remove("hidden"); $("revPeekBox").classList.add("hidden");
    updateRevBadge();
  });
  $("revPeekBtn").addEventListener("click", async () => {
    if (!revLast) return;
    $("revPeekBox").classList.remove("hidden");
    try {
      const vs = await C.fetchSurah(revLast.s, store);
      $("revPeekBox").textContent = vs[revLast.a - 1]?.[0] || "Indisponible";
    } catch (_) { $("revPeekBox").textContent = "Connectez-vous une fois pour charger ce verset."; }
  });

  /* ---------- Dictée Audio Synchronisée (State Machine complète) ---------- */
  $("dictScopeSelect").innerHTML = C.SURAHS.map((s) => `<option value="${s.number}" ${s.number === 112 ? "selected" : ""}>${s.number}. ${s.name} ${C.BUILTIN_SURAHS[s.number] ? "(hors-ligne)" : "(API)"}</option>`).join("");
  const dictAudio = $("dictAudioEl");
  let dict = { state: "IDLE", rounds: [], roundIdx: 0, score: 0, streak: 0, plays: 0, hintsUsed: 0, audioEndAt: 0, retryQueue: [] };

  function setDictState(st) {
    dict.state = st;
    $("dictStateBadge").textContent = st;
  }
  function updateDictHud() {
    $("dictScoreBadge").textContent = `${dict.score} pts`;
    $("dictStreakBadge").textContent = `×${Math.min(1.5, 1 + dict.streak * 0.1).toFixed(1)}`;
  }

  $("dictStartBtn").addEventListener("click", async () => {
    setDictState("LOADING_ROUND");
    const sNum = Number($("dictScopeSelect").value);
    const mode = $("dictModeSelect").value;
    let verses;
    try { verses = await C.fetchSurah(sNum, store); }
    catch (_) {
      setDictState("OFFLINE_FALLBACK");
      toast("API indisponible : repli sur Al-Ikhlas (hors-ligne).");
      verses = C.BUILTIN_SURAHS[112];
      $("dictScopeSelect").value = "112";
    }
    const effectiveSurah = Number($("dictScopeSelect").value);
    const maxStart = Math.max(1, mode === "suite_ayah" ? verses.length - 1 : verses.length);
    const indices = shuffle(Array.from({ length: maxStart }, (_, i) => i)).slice(0, Math.min(5, maxStart));
    dict = { state: "LOADING_ROUND", sNum: effectiveSurah, verses, mode, rounds: indices.map((i) => ({ idx: i, retry: false })), roundIdx: 0, score: 0, streak: 0, plays: 0, hintsUsed: 0, audioEndAt: 0, retryQueue: [] };
    updateDictHud();
    presentDictRound();
  });

  function currentDictRound() { return dict.rounds[dict.roundIdx]; }
  function presentDictRound() {
    const r = currentDictRound();
    if (!r) return showDictSummary();
    dict.plays = 0; dict.hintsUsed = 0; dict.audioEndAt = Date.now();
    $("dictFeedback").innerHTML = "";
    $("dictHintBox").classList.add("hidden");
    $("dictNextWrap").classList.add("hidden");
    $("dictAudioBar").classList.remove("hidden");
    $("dictPlaysMeta").textContent = "2 écoutes gratuites";

    const ayahNum = r.idx + 1;
    const promptVerse = dict.verses[r.idx];
    const targetVerse = dict.mode === "suite_ayah" ? dict.verses[r.idx + 1] : promptVerse;
    r.audioUrl = C.getAyahAudioUrl(dict.sNum, ayahNum, "ar.alafasy");
    r.targetText = targetVerse[0];
    r.targetRef = `${C.SURAHS[dict.sNum - 1].name} ${dict.sNum}:${dict.mode === "suite_ayah" ? ayahNum + 1 : ayahNum}`;
    $("dictPrompt").innerHTML = `<strong>Manche ${dict.roundIdx + 1}/${dict.rounds.length}${r.retry ? " (Réinjection SRS)" : ""}</strong> — ${dict.mode === "suite_ayah" ? "Écoutez le verset et donnez le <strong>verset suivant</strong>." : "Écoutez le verset et identifiez/écrivez son texte exact."}`;

    setDictState("INPUT_ACTIVE");
    if (dict.mode === "saisie_arabe") {
      $("dictOptions").innerHTML = "";
      $("dictInputWrap").classList.remove("hidden");
      $("dictAnswerInput").value = "";
    } else {
      $("dictInputWrap").classList.add("hidden");
      const allPool = dict.verses.map((v) => v[0]).filter((t) => t !== r.targetText);
      const extraPool = Object.values(C.BUILTIN_SURAHS).flat().map((v) => v[0]).filter((t) => t !== r.targetText);
      const distractors = shuffle([...new Set([...allPool, ...extraPool])]).slice(0, 3);
      const opts = shuffle([r.targetText, ...distractors]);
      $("dictOptions").innerHTML = opts.map((t) => `<button class="game-opt-btn ar-font" data-dans="${C.escapeHtml(t)}" type="button">${C.escapeHtml(t)}</button>`).join("");
    }
  }

  function playDictAudio(rate) {
    const r = currentDictRound(); if (!r) return;
    dict.plays += 1;
    setDictState("AUDIO_PLAYING");
    $("dictPlaysMeta").textContent = dict.plays <= 2 ? `${2 - dict.plays} gratuite(s)` : `${dict.plays} écoutes (−10 pts/sup.)`;
    dictAudio.src = r.audioUrl; dictAudio.playbackRate = rate;
    dictAudio.onended = () => { dict.audioEndAt = Date.now(); setDictState("INPUT_ACTIVE"); };
    dictAudio.play().catch(() => { toast("Audio hors-ligne indisponible."); setDictState("INPUT_ACTIVE"); });
  }
  $("dictPlayBtn").addEventListener("click", () => playDictAudio(1));
  $("dictSlowBtn").addEventListener("click", () => playDictAudio(0.75));
  $("dictHintBtn").addEventListener("click", () => {
    const r = currentDictRound(); if (!r) return;
    dict.hintsUsed = Math.min(2, dict.hintsUsed + 1);
    const words = C.stripTashkil(r.targetText).split(" ");
    $("dictHintBox").classList.remove("hidden");
    $("dictHintBox").textContent = dict.hintsUsed === 1 ? `Indice 1 (−25 pts) : ${r.targetRef} (${words.length} mots)` : `Indice 2 (−50 pts) : commence par « ${words[0]} »`;
  });

  function evaluateDict(rawAnswer, isTextMode) {
    const r = currentDictRound(); if (!r || dict.state === "FEEDBACK") return;
    setDictState("EVALUATING");
    const sim = C.textSimilarity(rawAnswer, r.targetText);
    const exact = isTextMode ? sim >= 0.92 : rawAnswer === r.targetText;
    const close = isTextMode && !exact && sim >= 0.8;
    const base = exact ? 100 : close ? 60 : 0;
    const multMode = dict.mode === "saisie_arabe" ? 1.6 : dict.mode === "suite_ayah" ? 1.3 : 1.0;
    const multStreak = Math.min(1.5, 1 + dict.streak * 0.1);
    const latency = Date.now() - dict.audioEndAt;
    const speedBonus = exact && dict.plays <= 2 && latency < 8000 ? 25 : 0;
    const replayPen = dict.plays > 2 ? (dict.plays - 2) * 10 : 0;
    const hintPen = dict.hintsUsed === 1 ? 25 : dict.hintsUsed >= 2 ? 50 : 0;

    let pts = 0;
    if (base > 0) {
      pts = Math.max(0, Math.round(base * multMode * multStreak) + speedBonus - replayPen - hintPen);
      if (r.retry) pts = Math.min(40, pts);
      dict.streak += 1;
      srsMap[r.targetRef] = C.nextSrs(srsMap[r.targetRef], exact ? 5 : 3);
      addPoints(pts);
    } else {
      dict.streak = 0;
      srsMap[r.targetRef] = C.nextSrs(srsMap[r.targetRef], 1);
      if (!r.retry) dict.rounds.push({ idx: r.idx, retry: true });
    }
    store.set("srs_map", srsMap);
    dict.score = Math.max(0, dict.score + pts);
    updateDictHud();
    setDictState("FEEDBACK");

    $("dictFeedback").innerHTML = `
      <div class="info-box" style="border-color:${base > 0 ? "var(--ok)" : "var(--danger)"};">
        <strong style="color:${base > 0 ? "var(--ok)" : "#fca5a5"};">${exact ? "Exact" : close ? `Proche (${Math.round(sim * 100)}%)` : "Incorrect"} — +${pts} pts</strong> (${r.targetRef})
        <div class="register-quran" style="margin-top:8px;font-size:22px;">${C.escapeHtml(r.targetText)}</div>
      </div>`;
    $("dictNextWrap").classList.remove("hidden");
  }
  $("dictOptions").addEventListener("click", (e) => {
    const b = e.target.closest("[data-dans]");
    if (b) evaluateDict(b.dataset.dans, false);
  });
  $("dictSubmitBtn").addEventListener("click", () => evaluateDict($("dictAnswerInput").value, true));
  $("dictNextBtn").addEventListener("click", () => { dict.roundIdx += 1; presentDictRound(); });
  function showDictSummary() {
    setDictState("ROUND_SUMMARY");
    $("dictAudioBar").classList.add("hidden");
    $("dictOptions").innerHTML = "";
    $("dictInputWrap").classList.add("hidden");
    $("dictNextWrap").classList.add("hidden");
    $("dictPrompt").innerHTML = `<strong>Bilan de session</strong> — Score total : <strong>${dict.score} pts</strong> • Versets en suivi SRS : <strong>${Object.keys(srsMap).length}</strong>.`;
  }

  /* ---------- Radar Mutashabihat (QCM API + Similarité) ---------- */
  const MUT_POOL = [];
  Object.entries(C.BUILTIN_SURAHS).forEach(([sn, list]) => {
    list.forEach(([ar], i) => MUT_POOL.push({ s: Number(sn), a: i + 1, ar }));
  });
  let mutScore = store.get("mut_score", 0), mutCur = null, mutLocked = false;
  $("mutScoreBadge").textContent = `${mutScore} pts`;

  function buildMutQuestion() {
    mutLocked = false;
    $("mutFeedback").innerHTML = "";
    const diff = $("mutDiffSelect").value;
    const variant = $("mutVariantSelect").value;
    const candidates = variant === "suite_mutashabih" ? MUT_POOL.filter((x) => x.a < C.BUILTIN_SURAHS[x.s].length) : MUT_POOL;
    const target = pick(candidates);
    const correctObj = variant === "suite_mutashabih"
      ? MUT_POOL.find((x) => x.s === target.s && x.a === target.a + 1)
      : target;
    const scored = MUT_POOL.filter((x) => C.normalizeArabic(x.ar) !== C.normalizeArabic(correctObj.ar)).map((x) => {
      const sim = C.textSimilarity(x.ar, correctObj.ar);
      const tWords = C.normalizeArabic(correctObj.ar).split(" ");
      const xWords = C.normalizeArabic(x.ar).split(" ");
      const trap = xWords[0] === tWords[0] ? "prefix_shift" : xWords[xWords.length - 1] === tWords[tWords.length - 1] ? "ending_variant" : sim >= 0.45 ? "root_neighbor" : "particle_swap";
      return { ...x, sim, trap };
    });
    const sorted = diff === "expert"
      ? scored.sort((a, b) => b.sim - a.sim)
      : diff === "facile"
        ? scored.sort((a, b) => a.sim - b.sim)
        : scored.sort((a, b) => Math.abs(a.sim - 0.5) - Math.abs(b.sim - 0.5));
    const distractors = sorted.slice(0, 3);
    const opts = shuffle([{ ...correctObj, isCorrect: true, sim: 0, trap: null }, ...distractors.map((d) => ({ ...d, isCorrect: false }))]);
    const hasHardTrap = distractors.some((d) => d.sim >= 0.65);
    mutCur = { target, correctObj, opts, hasHardTrap, used5050: false };

    $("mut5050Btn").classList.remove("hidden");
    $("mutPrompt").innerHTML = variant === "suite_mutashabih"
      ? `<div class="register-quran">${C.escapeHtml(target.ar)}</div><div style="margin-top:8px;">Quelle est la <strong>suite exacte</strong> sans confusion ?</div>`
      : `<div class="register-modern">Repérez le verset correspondant à la sourate <strong>${C.SURAHS[target.s - 1].name}</strong> (${target.s}:${target.a}) parmi ces proches :</div>`;
    renderMutOptions();
  }
  function renderMutOptions() {
    $("mutOptions").innerHTML = mutCur.opts.map((o, i) => `
      <button class="game-opt-btn ar-font ${o.eliminated ? "hidden" : ""}" data-midx="${i}" type="button">${C.escapeHtml(o.ar)}</button>`).join("");
  }
  $("mutStartBtn").addEventListener("click", buildMutQuestion);
  $("mut5050Btn").addEventListener("click", () => {
    if (!mutCur || mutCur.used5050 || mutLocked) return;
    const wrong = mutCur.opts.filter((o) => !o.isCorrect && !o.eliminated).sort((a, b) => a.sim - b.sim)[0];
    if (wrong) { wrong.eliminated = true; mutCur.used5050 = true; renderMutOptions(); toast("1 distracteur retiré (−30 pts)"); }
  });
  $("mutOptions").addEventListener("click", (e) => {
    if (!mutCur || mutLocked) return;
    const b = e.target.closest("[data-midx]"); if (!b) return;
    mutLocked = true;
    const chosen = mutCur.opts[Number(b.dataset.midx)];
    const ref = `${C.SURAHS[mutCur.correctObj.s - 1].name} ${mutCur.correctObj.s}:${mutCur.correctObj.a}`;
    if (chosen.isCorrect) {
      const pts = Math.max(0, 80 + (mutCur.hasHardTrap ? 25 : 0) - (mutCur.used5050 ? 30 : 0));
      mutScore += pts; store.set("mut_score", mutScore); addPoints(pts);
      $("mutScoreBadge").textContent = `${mutScore} pts`;
      b.classList.add("correct");
      $("mutFeedback").innerHTML = `<div class="info-box" style="border-color:var(--ok);"><strong style="color:var(--ok);">Exact ! +${pts} pts</strong>${mutCur.hasHardTrap ? " (Piège déjoué +25 !)" : ""} — ${ref}</div>`;
    } else {
      b.classList.add("wrong");
      const cWords = new Set(C.normalizeArabic(mutCur.correctObj.ar).split(" "));
      const diffHtml = C.stripTashkil(chosen.ar).split(" ").map((w) => `<span class="${cWords.has(C.normalizeArabic(w)) ? "diff-hit" : "diff-miss"}">${C.escapeHtml(w)}</span>`).join(" ");
      $("mutFeedback").innerHTML = `<div class="info-box" style="border-color:var(--danger);"><strong style="color:#fca5a5;">Piège détecté (${chosen.trap}, sim ${(chosen.sim * 100).toFixed(0)}%)</strong><br>Différence : <span style="font-family:var(--font-ar);font-size:20px;direction:rtl;display:inline-block;">${diffHtml}</span><br>Référence : <strong>${ref}</strong></div>`;
    }
  });

  /* ---------- Jeux Mentaux : Puzzle, Flash Hifz & Vrai/Faux ---------- */
  let mgMode = "puzzle", mgScore = store.get("mg_score", 0), mgTimerId = null;
  $("mGameScoreBadge").textContent = `${mgScore} pts`;
  function stopMgTimer() { clearInterval(mgTimerId); mgTimerId = null; }

  function loadMgRound() {
    stopMgTimer(); $("mgFeedback").textContent = ""; $("mgTimer").textContent = "—";
    if (mgMode === "puzzle") {
      $("mgTag").className = "badge tag-mental"; $("mgTag").textContent = "Mental • Ordre";
      const sn = pick([1, 109, 111, 112, 113, 114]);
      const verses = C.BUILTIN_SURAHS[sn].slice(0, 4).map(([ar], i) => ({ idx: i, ar }));
      const mixed = shuffle(verses);
      let picked = [];
      let sec = 45;
      $("mgTimer").textContent = `${sec}s`;
      mgTimerId = setInterval(() => { sec -= 1; $("mgTimer").textContent = `${Math.max(0, sec)}s`; if (sec <= 0) stopMgTimer(); }, 1000);
      const draw = () => {
        $("mgBody").innerHTML = `
          <div class="register-modern" style="margin-bottom:8px;">Remettez ces 4 versets de <strong>${C.SURAHS[sn - 1].name}</strong> dans l'ordre exact :</div>
          <div id="pzPicked" class="info-box" style="margin-bottom:10px;min-height:46px;font-family:var(--font-ar);font-size:20px;direction:rtl;">${picked.map((p, i) => `${i + 1}. ${C.escapeHtml(p.ar)}`).join(" — ") || "Cliquez les cartes dans l'ordre..."}</div>
          <div class="grid-2 stack-sm">${mixed.map((m) => `<button class="game-opt-btn ar-font" data-pz="${m.idx}" ${picked.includes(m) ? "disabled" : ""} type="button">${C.escapeHtml(m.ar)}</button>`).join("")}</div>`;
        $("mgBody").querySelectorAll("[data-pz]").forEach((btn) => btn.addEventListener("click", () => {
          const item = mixed.find((x) => x.idx === Number(btn.dataset.pz));
          picked.push(item);
          if (picked.length === verses.length) {
            stopMgTimer();
            const ok = picked.every((p, i) => p.idx === i);
            if (ok) { mgScore += 100; store.set("mg_score", mgScore); addPoints(100); $("mGameScoreBadge").textContent = `${mgScore} pts`; $("mgFeedback").innerHTML = `<span style="color:var(--ok);">Ordre parfait ! +100 pts 🎉</span>`; }
            else { $("mgFeedback").innerHTML = `<span style="color:#fca5a5;">Pas tout à fait — réessayez le défi.</span>`; }
          }
          draw();
        }));
      };
      draw();
    } else if (mgMode === "flash") {
      $("mgTag").className = "badge tag-visual"; $("mgTag").textContent = "Visuel • Mémoire Éclair";
      const verse = pick(MUT_POOL.filter((x) => C.stripTashkil(x.ar).split(" ").length >= 3 && C.stripTashkil(x.ar).split(" ").length <= 6));
      const words = C.stripTashkil(verse.ar).split(" ");
      let left = 4;
      $("mgTimer").textContent = `Mémorise : ${left}s`;
      $("mgBody").innerHTML = `<div class="register-quran">${C.escapeHtml(verse.ar)}</div>`;
      mgTimerId = setInterval(() => {
        left -= 1;
        if (left > 0) { $("mgTimer").textContent = `Mémorise : ${left}s`; return; }
        stopMgTimer(); $("mgTimer").textContent = "Reconstitue !";
        let chosen = [];
        const mixed = shuffle(words.map((w, i) => ({ w, i })));
        const draw = () => {
          $("mgBody").innerHTML = `
            <div class="info-box" style="margin-bottom:10px;font-family:var(--font-ar);font-size:22px;direction:rtl;min-height:46px;">${chosen.map((c) => C.escapeHtml(c.w)).join(" ") || "..."}</div>
            <div class="row-wrap" style="justify-content:center;">${mixed.map((m) => `<button class="btn btn-sm" style="font-family:var(--font-ar);font-size:20px;" data-fl="${m.i}" ${chosen.includes(m) ? "disabled" : ""} type="button">${C.escapeHtml(m.w)}</button>`).join("")}</div>`;
          $("mgBody").querySelectorAll("[data-fl]").forEach((btn) => btn.addEventListener("click", () => {
            chosen.push(mixed.find((x) => x.i === Number(btn.dataset.fl)));
            if (chosen.length === words.length) {
              const ok = chosen.every((c, i) => c.w === words[i]);
              if (ok) { mgScore += 90; store.set("mg_score", mgScore); addPoints(90); $("mGameScoreBadge").textContent = `${mgScore} pts`; $("mgFeedback").innerHTML = `<span style="color:var(--ok);">Mémoire éclair exacte ! +90 pts ✓</span>`; }
              else { $("mgFeedback").innerHTML = `<span style="color:#fca5a5;">Attendu : ${C.escapeHtml(words.join(" "))}</span>`; }
            }
            draw();
          }));
        };
        draw();
      }, 1000);
    } else {
      $("mgTag").className = "badge tag-audio"; $("mgTag").textContent = "Vigilance • Vrai / Faux";
      const v = pick(MUT_POOL.filter((x) => C.stripTashkil(x.ar).split(" ").length >= 3));
      const isReal = Math.random() > 0.45;
      let displayed = v.ar;
      if (!isReal) {
        const ws = v.ar.split(" ");
        [ws[0], ws[1]] = [ws[1], ws[0]];
        displayed = ws.join(" ");
      }
      $("mgBody").innerHTML = `
        <div class="register-quran" style="margin-bottom:10px;">${C.escapeHtml(displayed)}</div>
        <div class="register-modern" style="margin-bottom:12px;">Ce verset de <strong>${C.SURAHS[v.s - 1].name}</strong> est-il exact ou altéré (inversion de mots) ?</div>
        <div class="grid-2"><button class="btn btn-primary" data-tf="true" type="button">✓ Exact</button><button class="btn btn-danger" data-tf="false" type="button">✕ Altéré</button></div>`;
      $("mgBody").querySelectorAll("[data-tf]").forEach((btn) => btn.addEventListener("click", () => {
        const ok = (btn.dataset.tf === "true") === isReal;
        if (ok) { mgScore += 60; store.set("mg_score", mgScore); addPoints(60); $("mGameScoreBadge").textContent = `${mgScore} pts`; $("mgFeedback").innerHTML = `<span style="color:var(--ok);">Bien vu ! +60 pts</span>`; }
        else { $("mgFeedback").innerHTML = `<span style="color:#fca5a5;">Texte exact : ${C.escapeHtml(v.ar)}</span>`; }
      }));
    }
  }
  $("mGameTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mgmode]"); if (!b) return;
    mgMode = b.dataset.mgmode;
    document.querySelectorAll("#mGameTabs .pill").forEach((x) => x.classList.toggle("active", x === b));
    loadMgRound();
  });
  $("mgNextBtn").addEventListener("click", loadMgRound);

  /* ---------- Journal / Bloc-notes ---------- */
  let notes = store.get("notes", [{ id: "n1", title: "Mon plan Hifz", body: "Objectif : 1 page/jour avec la méthode 20 min.\n# Kele-GN #", updated: new Date().toLocaleString("fr-FR") }]);
  let activeNote = notes[0].id;
  function renderNotes() {
    $("noteSelect").innerHTML = notes.map((n) => `<option value="${n.id}">${C.escapeHtml(n.title)}</option>`).join("");
    const cur = notes.find((n) => n.id === activeNote) || notes[0];
    if (!cur) return;
    activeNote = cur.id;
    $("noteSelect").value = cur.id;
    $("noteTitleInput").value = cur.title;
    $("noteBodyInput").value = cur.body;
    $("noteMeta").textContent = `Dernière sauvegarde : ${cur.updated}`;
  }
  $("noteSelect").addEventListener("change", () => { activeNote = $("noteSelect").value; renderNotes(); });
  $("newNoteBtn").addEventListener("click", () => { const id = "n" + Date.now(); notes.push({ id, title: "Chapitre " + (notes.length + 1), body: "", updated: new Date().toLocaleString("fr-FR") }); activeNote = id; store.set("notes", notes); renderNotes(); });
  $("saveNoteBtn").addEventListener("click", () => {
    const cur = notes.find((n) => n.id === activeNote); if (!cur) return;
    cur.title = $("noteTitleInput").value.trim() || "Sans titre";
    cur.body = $("noteBodyInput").value;
    cur.updated = new Date().toLocaleString("fr-FR");
    store.set("notes", notes); renderNotes(); toast("Page sauvegardée ✓");
  });
  $("deleteNoteBtn").addEventListener("click", () => {
    if (notes.length <= 1) return toast("Conservez au moins une page.");
    notes = notes.filter((n) => n.id !== activeNote); activeNote = notes[0].id; store.set("notes", notes); renderNotes();
  });
  $("exportNoteBtn").addEventListener("click", () => {
    const cur = notes.find((n) => n.id === activeNote); if (!cur) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`${cur.title}\n\n${cur.body}\n\n— Kg-Mémo ${C.APP_SIGNATURE}`], { type: "text/plain;charset=utf-8" }));
    a.download = "kg-memo-note.txt"; a.click();
  });

  /* ---------- Pack hors-ligne ---------- */
  async function downloadPack(nums, label) {
    let ok = 0;
    for (let i = 0; i < nums.length; i++) {
      try { await C.fetchSurah(nums[i], store); ok++; } catch (_) {}
      $("dlBar").style.width = `${Math.round(((i + 1) / nums.length) * 100)}%`;
      $("dlStatus").textContent = `${label} : ${ok}/${nums.length}...`;
    }
    updateHome(); toast(`Pack prêt (${ok}/${nums.length})`);
  }
  $("dlEssentialBtn").addEventListener("click", () => downloadPack([1, ...Array.from({ length: 37 }, (_, i) => i + 78)], "Juz 'Amma"));
  $("dlAllBtn").addEventListener("click", () => downloadPack(Array.from({ length: 114 }, (_, i) => i + 1), "Coran complet"));

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

  updateHome();
  renderMemo();
  renderJuz();
  updateRevBadge();
  loadMgRound();
  renderNotes();
})();
