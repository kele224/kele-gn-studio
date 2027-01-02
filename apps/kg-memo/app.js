/* Kg-Mémo v3.0 — 100 % API, Dictée Audio, Mutashabihat & Hors-ligne (# Kele-GN #) */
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

  let SURAHS = [];
  let totalPoints = store.get("total_points", 0);
  let srsMap = store.get("srs_map", {});
  let memoCompleted = store.get("memo_completed", 0);
  let juzProgress = store.get("juz_progress", {});
  let jFilter = "all";

  const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  function addPoints(p) { totalPoints = Math.max(0, totalPoints + p); store.set("total_points", totalPoints); updateHome(); }
  async function updateHome() {
    $("homePages").textContent = String(memoCompleted);
    $("homeJuz").textContent = `${Object.values(juzProgress).filter((j) => j && j.memo).length} / 30`;
    $("homeScore").textContent = String(totalPoints);
    $("srsCount").textContent = String(Object.keys(srsMap).length);
    const off = await C.getOfflineSurahIndex();
    $("offlineCount").textContent = `${off.length} / 114`;
  }

  async function initSurahs() {
    try {
      SURAHS = await C.loadSurahList();
      const opts = SURAHS.map((s) => `<option value="${s.number}">${s.number}. ${s.name}</option>`).join("");
      $("revStartSurah").innerHTML = opts;
      $("revEndSurah").innerHTML = opts;
      $("dictScopeSelect").innerHTML = SURAHS.map((s) => `<option value="${s.number}" ${s.number === 112 ? "selected" : ""}>${s.number}. ${s.name}</option>`).join("");
    } catch (_) {
      toast("Connectez-vous une fois pour charger la liste des 114 sourates.");
    }
  }

  /* ---------- Méthode 20 min / page & 30 Juz ---------- */
  const STEPS = [
    ["Étape 1 : Écoute & compréhension (5 min)", 300],
    ["Étape 2 : Répétition verset par verset (7 min)", 420],
    ["Étape 3 : Récitation sans regarder (5 min)", 300],
    ["Étape 4 : Consolidation finale (3 min)", 180]
  ];
  let memoSec = 1200, memoTimer = null;
  function renderMemo() {
    const elapsed = 1200 - memoSec;
    $("memoTimerDisplay").textContent = `${String(Math.floor(memoSec / 60)).padStart(2, "0")}:${String(memoSec % 60).padStart(2, "0")}`;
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
      if (memoSec <= 1) { clearInterval(memoTimer); memoTimer = null; memoSec = 0; memoCompleted += 1; store.set("memo_completed", memoCompleted); addPoints(150); renderMemo(); C.haptic("heavy"); toast("Page terminée ! +150 pts"); }
      else { memoSec -= 1; renderMemo(); }
    }, 1000);
  });
  $("memoPauseBtn").addEventListener("click", () => { clearInterval(memoTimer); memoTimer = null; });
  $("memoResetBtn").addEventListener("click", () => { clearInterval(memoTimer); memoTimer = null; memoSec = 1200; renderMemo(); });

  const JUZ = Array.from({ length: 30 }, (_, i) => i + 1);
  function renderJuz() {
    $("juzBadge").textContent = `${JUZ.filter((j) => juzProgress[j]?.read).length} lus • ${JUZ.filter((j) => juzProgress[j]?.memo).length} mém.`;
    const shown = JUZ.filter((j) => jFilter === "memo" ? Boolean(juzProgress[j]?.memo) : jFilter === "todo" ? !juzProgress[j]?.memo : true);
    $("juzList").innerHTML = shown.map((j) => {
      const st = juzProgress[j] || {};
      return `<div class="prayer-row" style="padding:8px;"><strong>Juz ${j}</strong><div class="row-wrap"><button class="pill ${st.read ? "active" : ""}" data-jread="${j}" type="button">Lu</button><button class="pill ${st.memo ? "active" : ""}" data-jmemo="${j}" type="button">Mém.</button></div></div>`;
    }).join("");
    updateHome();
  }
  document.querySelectorAll("[data-jfilter]").forEach((b) => b.addEventListener("click", () => { jFilter = b.dataset.jfilter; document.querySelectorAll("[data-jfilter]").forEach((x) => x.classList.toggle("active", x === b)); renderJuz(); }));
  $("juzList").addEventListener("click", (e) => {
    const r = e.target.closest("[data-jread]"), m = e.target.closest("[data-jmemo]");
    if (r) { const id = r.dataset.jread; juzProgress[id] = { ...(juzProgress[id] || {}), read: !juzProgress[id]?.read }; }
    if (m) { const id = m.dataset.jmemo; juzProgress[id] = { ...(juzProgress[id] || {}), memo: !juzProgress[id]?.memo }; }
    if (r || m) { store.set("juz_progress", juzProgress); renderJuz(); }
  });
  $("juzResetBtn").addEventListener("click", () => { juzProgress = {}; store.set("juz_progress", juzProgress); renderJuz(); });

  /* ---------- Révision & Quiz aléatoire sans répétition ---------- */
  let revPool = store.get("rev_pool", []), revDrawn = store.get("rev_drawn", []), revLast = null;
  function updateRevBadge() {
    $("revRemainBadge").textContent = `${revPool.length} restante${revPool.length > 1 ? "s" : ""}`;
    $("revHistory").textContent = revDrawn.length ? `Déjà tirées : ${revDrawn.slice(-10).map((x) => `${x.s}:${x.a}`).join(" • ")}` : "";
  }
  $("revBuildBtn").addEventListener("click", () => {
    if (!SURAHS.length) return toast("Liste des sourates non chargée.");
    let ss = Number($("revStartSurah").value), sa = Math.max(1, Number($("revStartAyah").value) || 1);
    let es = Number($("revEndSurah").value), ea = Math.max(1, Number($("revEndAyah").value) || 1);
    if (ss > es || (ss === es && sa > ea)) { [ss, es] = [es, ss]; [sa, ea] = [ea, sa]; }
    const pool = [];
    for (let s = ss; s <= es; s++) {
      const maxA = (SURAHS[s - 1] || {}).ayahs || 7;
      for (let a = (s === ss ? Math.min(sa, maxA) : 1); a <= (s === es ? Math.min(ea, maxA) : maxA); a++) pool.push({ s, a });
    }
    revPool = pool; revDrawn = []; store.set("rev_pool", revPool); store.set("rev_drawn", revDrawn);
    $("revPeekBox").classList.add("hidden"); $("revPeekBtn").classList.add("hidden");
    updateRevBadge(); toast(`Session prête : ${pool.length} questions uniques.`);
  });
  $("revDrawBtn").addEventListener("click", () => {
    if (!revPool.length) return toast("Pool terminé ! Générez une nouvelle session.");
    const q = revPool.splice(Math.floor(Math.random() * revPool.length), 1)[0];
    revDrawn.push(q); revLast = q; store.set("rev_pool", revPool); store.set("rev_drawn", revDrawn);
    const meta = SURAHS[q.s - 1];
    $("revQuestionBox").innerHTML = `Récitez à partir de <strong>${meta ? meta.name : `Sourate ${q.s}`} (${q.s}:${q.a})</strong> jusqu'au verset <strong>${Math.min(meta ? meta.ayahs : q.a + 2, q.a + 2)}</strong>.`;
    $("revPeekBtn").classList.remove("hidden"); $("revPeekBox").classList.add("hidden");
    updateRevBadge();
  });
  $("revPeekBtn").addEventListener("click", async () => {
    if (!revLast) return;
    $("revPeekBox").classList.remove("hidden");
    try { const { verses } = await C.loadSurah(revLast.s); $("revPeekBox").textContent = verses[revLast.a - 1]?.ar || ""; }
    catch (_) { $("revPeekBox").textContent = "Connectez-vous une fois pour charger ce verset."; }
  });

  /* ---------- Dictée Audio Synchronisée (100 % API State Machine) ---------- */
  const dictAudio = $("dictAudioEl");
  let dict = { state: "IDLE", rounds: [], roundIdx: 0, score: 0, streak: 0, plays: 0, hintsUsed: 0, audioEndAt: 0 };
  const setDictState = (st) => { dict.state = st; $("dictStateBadge").textContent = st; };

  $("dictStartBtn").addEventListener("click", async () => {
    setDictState("LOADING_ROUND");
    const sNum = Number($("dictScopeSelect").value) || 112;
    const mode = $("dictModeSelect").value;
    try {
      const { verses } = await C.loadSurah(sNum);
      const maxStart = Math.max(1, mode === "suite_ayah" ? verses.length - 1 : verses.length);
      const indices = shuffle(Array.from({ length: maxStart }, (_, i) => i)).slice(0, Math.min(5, maxStart));
      dict = { state: "LOADING_ROUND", sNum, verses, mode, rounds: indices.map((i) => ({ idx: i, retry: false })), roundIdx: 0, score: 0, streak: 0, plays: 0, hintsUsed: 0, audioEndAt: 0 };
      $("dictScoreBadge").textContent = "0 pts"; $("dictStreakBadge").textContent = "×1.0";
      presentDictRound();
    } catch (_) {
      setDictState("OFFLINE_FALLBACK");
      toast("Hors-ligne : téléchargez cette sourate dans Paramètres.");
    }
  });

  function presentDictRound() {
    const r = dict.rounds[dict.roundIdx];
    if (!r) { setDictState("ROUND_SUMMARY"); $("dictPrompt").innerHTML = `<strong>Bilan</strong> : ${dict.score} pts • Versets SRS : ${Object.keys(srsMap).length}`; $("dictAudioBar").classList.add("hidden"); $("dictOptions").innerHTML = ""; $("dictInputWrap").classList.add("hidden"); $("dictNextWrap").classList.add("hidden"); return; }
    dict.plays = 0; dict.hintsUsed = 0; dict.audioEndAt = Date.now();
    $("dictFeedback").innerHTML = ""; $("dictHintBox").classList.add("hidden"); $("dictNextWrap").classList.add("hidden");
    $("dictAudioBar").classList.remove("hidden"); $("dictPlaysMeta").textContent = "2 gratuites";
    const promptV = dict.verses[r.idx];
    const targetV = dict.mode === "suite_ayah" ? dict.verses[r.idx + 1] : promptV;
    r.audioUrl = C.API.ayahAudio(128, "ar.alafasy", promptV.globalNum);
    r.targetText = targetV.ar; r.targetRef = `${dict.sNum}:${targetV.num}`;
    $("dictPrompt").innerHTML = `<strong>Manche ${dict.roundIdx + 1}/${dict.rounds.length}${r.retry ? " (SRS)" : ""}</strong> — ${dict.mode === "suite_ayah" ? "Donnez le <strong>verset suivant</strong> :" : "Identifiez le verset entendu :"}`;
    setDictState("INPUT_ACTIVE");
    if (dict.mode === "saisie_arabe") {
      $("dictOptions").innerHTML = ""; $("dictInputWrap").classList.remove("hidden"); $("dictAnswerInput").value = "";
    } else {
      $("dictInputWrap").classList.add("hidden");
      const opts = shuffle([r.targetText, ...shuffle(dict.verses.map((v) => v.ar).filter((t) => t !== r.targetText)).slice(0, 3)]);
      $("dictOptions").innerHTML = opts.map((t) => `<button class="game-opt-btn ar-font" data-dans="${C.escapeHtml(t)}" type="button">${C.escapeHtml(t)}</button>`).join("");
    }
  }
  async function playDict(rate) {
    const r = dict.rounds[dict.roundIdx]; if (!r) return;
    dict.plays += 1; setDictState("AUDIO_PLAYING");
    $("dictPlaysMeta").textContent = dict.plays <= 2 ? `${2 - dict.plays} gratuite(s)` : `${dict.plays} écoutes (−10 pts/sup.)`;
    dictAudio.src = await C.getPlayableAudioUrl(r.audioUrl); dictAudio.playbackRate = rate;
    dictAudio.onended = () => { dict.audioEndAt = Date.now(); setDictState("INPUT_ACTIVE"); };
    dictAudio.play().catch(() => { toast("Audio hors-ligne indisponible."); setDictState("INPUT_ACTIVE"); });
  }
  $("dictPlayBtn").addEventListener("click", () => playDict(1));
  $("dictSlowBtn").addEventListener("click", () => playDict(0.75));
  $("dictHintBtn").addEventListener("click", () => {
    const r = dict.rounds[dict.roundIdx]; if (!r) return;
    dict.hintsUsed = Math.min(2, dict.hintsUsed + 1);
    const ws = C.stripTashkil(r.targetText).split(" ");
    $("dictHintBox").classList.remove("hidden");
    $("dictHintBox").textContent = dict.hintsUsed === 1 ? `Indice 1 (−25 pts) : ${r.targetRef} (${ws.length} mots)` : `Indice 2 (−50 pts) : commence par « ${ws[0]} »`;
  });
  function evalDict(raw, isText) {
    const r = dict.rounds[dict.roundIdx]; if (!r || dict.state === "FEEDBACK") return;
    setDictState("EVALUATING");
    const sim = C.textSimilarity(raw, r.targetText);
    const exact = isText ? sim >= 0.92 : raw === r.targetText;
    const close = isText && !exact && sim >= 0.8;
    const base = exact ? 100 : close ? 60 : 0;
    const multMode = dict.mode === "saisie_arabe" ? 1.6 : dict.mode === "suite_ayah" ? 1.3 : 1.0;
    let pts = 0;
    if (base > 0) {
      pts = Math.max(0, Math.round(base * multMode * Math.min(1.5, 1 + dict.streak * 0.1)) + (exact && dict.plays <= 2 && Date.now() - dict.audioEndAt < 8000 ? 25 : 0) - (dict.plays > 2 ? (dict.plays - 2) * 10 : 0) - (dict.hintsUsed === 1 ? 25 : dict.hintsUsed >= 2 ? 50 : 0));
      if (r.retry) pts = Math.min(40, pts);
      dict.streak += 1; srsMap[r.targetRef] = C.nextSrs(srsMap[r.targetRef], exact ? 5 : 3); addPoints(pts);
    } else {
      dict.streak = 0; srsMap[r.targetRef] = C.nextSrs(srsMap[r.targetRef], 1);
      if (!r.retry) dict.rounds.push({ idx: r.idx, retry: true });
    }
    store.set("srs_map", srsMap); dict.score = Math.max(0, dict.score + pts);
    $("dictScoreBadge").textContent = `${dict.score} pts`; $("dictStreakBadge").textContent = `×${Math.min(1.5, 1 + dict.streak * 0.1).toFixed(1)}`;
    setDictState("FEEDBACK");
    $("dictFeedback").innerHTML = `<div class="info-box" style="border-color:${base > 0 ? "var(--ok)" : "var(--danger)"};"><strong style="color:${base > 0 ? "var(--ok)" : "#fca5a5"};">${exact ? "Exact" : close ? "Proche" : "Incorrect"} +${pts} pts</strong> (${r.targetRef})<div class="register-quran" style="margin-top:8px;font-size:21px;">${C.escapeHtml(r.targetText)}</div></div>`;
    $("dictNextWrap").classList.remove("hidden");
  }
  $("dictOptions").addEventListener("click", (e) => { const b = e.target.closest("[data-dans]"); if (b) evalDict(b.dataset.dans, false); });
  $("dictSubmitBtn").addEventListener("click", () => evalDict($("dictAnswerInput").value, true));
  $("dictNextBtn").addEventListener("click", () => { dict.roundIdx += 1; presentDictRound(); });

  /* ---------- Radar Mutashabihat (100 % API + similarité) ---------- */
  let mutScore = store.get("mut_score", 0), mutCur = null, mutLocked = false;
  $("mutScoreBadge").textContent = `${mutScore} pts`;
  $("mutStartBtn").addEventListener("click", async () => {
    mutLocked = false; $("mutFeedback").innerHTML = "";
    try {
      const sPool = [1, 2, 109, 112, 113, 114];
      const loaded = await Promise.all(sPool.map((n) => C.loadSurah(n).then((r) => r.verses.map((v) => ({ s: n, a: v.num, ar: v.ar })))));
      const pool = loaded.flat();
      const diff = $("mutDiffSelect").value, variant = $("mutVariantSelect").value;
      const target = pick(pool.filter((x) => variant === "suite_mutashabih" ? pool.some((y) => y.s === x.s && y.a === x.a + 1) : true));
      const correctObj = variant === "suite_mutashabih" ? pool.find((y) => y.s === target.s && y.a === target.a + 1) : target;
      const scored = pool.filter((x) => C.normalizeArabic(x.ar) !== C.normalizeArabic(correctObj.ar)).map((x) => {
        const sim = C.textSimilarity(x.ar, correctObj.ar);
        const tw = C.normalizeArabic(correctObj.ar).split(" "), xw = C.normalizeArabic(x.ar).split(" ");
        return { ...x, sim, trap: xw[0] === tw[0] ? "prefix_shift" : xw[xw.length - 1] === tw[tw.length - 1] ? "ending_variant" : sim >= 0.45 ? "root_neighbor" : "particle_swap" };
      });
      const distractors = (diff === "expert" ? scored.sort((a, b) => b.sim - a.sim) : diff === "facile" ? scored.sort((a, b) => a.sim - b.sim) : scored.sort((a, b) => Math.abs(a.sim - 0.5) - Math.abs(b.sim - 0.5))).slice(0, 3);
      mutCur = { correctObj, opts: shuffle([{ ...correctObj, isCorrect: true, sim: 0 }, ...distractors.map((d) => ({ ...d, isCorrect: false }))]), hasHard: distractors.some((d) => d.sim >= 0.65), used5050: false };
      $("mut5050Btn").classList.remove("hidden");
      $("mutPrompt").innerHTML = variant === "suite_mutashabih" ? `<div class="register-quran">${C.escapeHtml(target.ar)}</div><div style="margin-top:8px;">Quelle est la <strong>suite exacte</strong> ?</div>` : `<div class="register-modern">Repérez le verset <strong>${target.s}:${target.a}</strong> parmi ces proches :</div>`;
      $("mutOptions").innerHTML = mutCur.opts.map((o, i) => `<button class="game-opt-btn ar-font" data-midx="${i}" type="button">${C.escapeHtml(o.ar)}</button>`).join("");
    } catch (_) { toast("Connexion requise pour charger les versets API."); }
  });
  $("mut5050Btn").addEventListener("click", () => {
    if (!mutCur || mutCur.used5050 || mutLocked) return;
    const idx = mutCur.opts.findIndex((o) => !o.isCorrect);
    if (idx >= 0) { mutCur.used5050 = true; const btn = $("mutOptions").querySelector(`[data-midx="${idx}"]`); if (btn) btn.classList.add("hidden"); }
  });
  $("mutOptions").addEventListener("click", (e) => {
    if (!mutCur || mutLocked) return;
    const b = e.target.closest("[data-midx]"); if (!b) return;
    mutLocked = true; const chosen = mutCur.opts[Number(b.dataset.midx)];
    if (chosen.isCorrect) {
      const pts = Math.max(0, 80 + (mutCur.hasHard ? 25 : 0) - (mutCur.used5050 ? 30 : 0));
      mutScore += pts; store.set("mut_score", mutScore); addPoints(pts); $("mutScoreBadge").textContent = `${mutScore} pts`;
      b.classList.add("correct"); $("mutFeedback").innerHTML = `<div class="info-box" style="border-color:var(--ok);">Exact ! +${pts} pts (${mutCur.correctObj.s}:${mutCur.correctObj.a})</div>`;
    } else {
      b.classList.add("wrong");
      const cWords = new Set(C.normalizeArabic(mutCur.correctObj.ar).split(" "));
      const diffHtml = C.stripTashkil(chosen.ar).split(" ").map((w) => `<span class="${cWords.has(C.normalizeArabic(w)) ? "diff-hit" : "diff-miss"}">${C.escapeHtml(w)}</span>`).join(" ");
      $("mutFeedback").innerHTML = `<div class="info-box" style="border-color:var(--danger);">Piège (${chosen.trap}, sim ${(chosen.sim * 100).toFixed(0)}%) : <span style="font-family:var(--font-ar);direction:rtl;">${diffHtml}</span></div>`;
    }
  });

  /* ---------- Jeux Mentaux (100 % API) ---------- */
  let mgMode = "puzzle", mgScore = store.get("mg_score", 0), mgTimerId = null;
  $("mGameScoreBadge").textContent = `${mgScore} pts`;
  async function loadMgRound() {
    clearInterval(mgTimerId); $("mgFeedback").textContent = ""; $("mgTimer").textContent = "—";
    try {
      const sNum = pick([1, 109, 111, 112, 113, 114]);
      const { verses } = await C.loadSurah(sNum);
      if (mgMode === "puzzle") {
        $("mgTag").textContent = "Mental • Ordre";
        const sub = verses.slice(0, 4).map((v, i) => ({ idx: i, ar: v.ar }));
        const mixed = shuffle(sub); let chosen = [];
        const draw = () => {
          $("mgBody").innerHTML = `<div class="register-modern" style="margin-bottom:8px;">Ordre exact — Sourate ${sNum} :</div><div class="info-box" style="font-family:var(--font-ar);font-size:20px;direction:rtl;margin-bottom:8px;">${chosen.map((c, i) => `${i + 1}. ${C.escapeHtml(c.ar)}`).join(" — ") || "..."}</div><div class="grid-2 stack-sm">${mixed.map((m) => `<button class="game-opt-btn ar-font" data-pz="${m.idx}" ${chosen.includes(m) ? "disabled" : ""} type="button">${C.escapeHtml(m.ar)}</button>`).join("")}</div>`;
          $("mgBody").querySelectorAll("[data-pz]").forEach((btn) => btn.addEventListener("click", () => {
            chosen.push(mixed.find((x) => x.idx === Number(btn.dataset.pz)));
            if (chosen.length === sub.length) {
              const ok = chosen.every((c, i) => c.idx === i);
              if (ok) { mgScore += 100; store.set("mg_score", mgScore); addPoints(100); $("mGameScoreBadge").textContent = `${mgScore} pts`; $("mgFeedback").innerHTML = `<span style="color:var(--ok);">Ordre parfait ! +100 pts</span>`; }
              else $("mgFeedback").innerHTML = `<span style="color:#fca5a5;">Incorrect — réessayez.</span>`;
            }
            draw();
          }));
        };
        draw();
      } else if (mgMode === "flash") {
        $("mgTag").textContent = "Visuel • Mémoire Éclair";
        const v = pick(verses.filter((x) => C.stripTashkil(x.ar).split(" ").length >= 3));
        const ws = C.stripTashkil(v.ar).split(" ");
        let left = 4; $("mgTimer").textContent = `Mémorise : ${left}s`; $("mgBody").innerHTML = `<div class="register-quran">${C.escapeHtml(v.ar)}</div>`;
        mgTimerId = setInterval(() => {
          left -= 1; if (left > 0) { $("mgTimer").textContent = `Mémorise : ${left}s`; return; }
          clearInterval(mgTimerId); $("mgTimer").textContent = "Reconstitue !";
          const mixed = shuffle(ws.map((w, i) => ({ w, i }))); let chosen = [];
          const draw = () => {
            $("mgBody").innerHTML = `<div class="info-box" style="font-family:var(--font-ar);font-size:22px;direction:rtl;margin-bottom:8px;">${chosen.map((c) => C.escapeHtml(c.w)).join(" ") || "..."}</div><div class="row-wrap" style="justify-content:center;">${mixed.map((m) => `<button class="btn btn-sm" style="font-family:var(--font-ar);font-size:20px;" data-fl="${m.i}" ${chosen.includes(m) ? "disabled" : ""} type="button">${C.escapeHtml(m.w)}</button>`).join("")}</div>`;
            $("mgBody").querySelectorAll("[data-fl]").forEach((btn) => btn.addEventListener("click", () => {
              chosen.push(mixed.find((x) => x.i === Number(btn.dataset.fl)));
              if (chosen.length === ws.length) {
                const ok = chosen.every((c, i) => c.w === ws[i]);
                if (ok) { mgScore += 90; store.set("mg_score", mgScore); addPoints(90); $("mGameScoreBadge").textContent = `${mgScore} pts`; $("mgFeedback").innerHTML = `<span style="color:var(--ok);">Parfait ! +90 pts</span>`; }
                else $("mgFeedback").innerHTML = `<span style="color:#fca5a5;">Attendu : ${C.escapeHtml(ws.join(" "))}</span>`;
              }
              draw();
            }));
          };
          draw();
        }, 1000);
      } else {
        $("mgTag").textContent = "Vigilance • Vrai / Faux";
        const v = pick(verses.filter((x) => C.stripTashkil(x.ar).split(" ").length >= 3));
        const isReal = Math.random() > 0.45;
        let shown = v.ar;
        if (!isReal) { const ws = v.ar.split(" "); [ws[0], ws[1]] = [ws[1], ws[0]]; shown = ws.join(" "); }
        $("mgBody").innerHTML = `<div class="register-quran" style="margin-bottom:10px;">${C.escapeHtml(shown)}</div><div class="grid-2"><button class="btn btn-primary" data-tf="true" type="button">✓ Exact</button><button class="btn btn-danger" data-tf="false" type="button">✕ Altéré</button></div>`;
        $("mgBody").querySelectorAll("[data-tf]").forEach((btn) => btn.addEventListener("click", () => {
          const ok = (btn.dataset.tf === "true") === isReal;
          if (ok) { mgScore += 60; store.set("mg_score", mgScore); addPoints(60); $("mGameScoreBadge").textContent = `${mgScore} pts`; $("mgFeedback").innerHTML = `<span style="color:var(--ok);">Exact ! +60 pts</span>`; }
          else $("mgFeedback").innerHTML = `<span style="color:#fca5a5;">Texte exact : ${C.escapeHtml(v.ar)}</span>`;
        }));
      }
    } catch (_) { $("mgBody").innerHTML = `<div class="info-box">Connectez-vous une fois pour charger les versets via API.</div>`; }
  }
  $("mGameTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-mgmode]"); if (b) { mgMode = b.dataset.mgmode; document.querySelectorAll("#mGameTabs .pill").forEach((x) => x.classList.toggle("active", x === b)); loadMgRound(); } });
  $("mgNextBtn").addEventListener("click", loadMgRound);

  /* ---------- Journal / Bloc-notes ---------- */
  let notes = store.get("notes", [{ id: "n1", title: "Mon journal Hifz", body: "", updated: new Date().toLocaleString("fr-FR") }]);
  let activeNote = notes[0].id;
  function renderNotes() {
    $("noteSelect").innerHTML = notes.map((n) => `<option value="${n.id}">${C.escapeHtml(n.title)}</option>`).join("");
    const cur = notes.find((n) => n.id === activeNote) || notes[0];
    if (!cur) return; activeNote = cur.id;
    $("noteSelect").value = cur.id; $("noteTitleInput").value = cur.title; $("noteBodyInput").value = cur.body;
    $("noteMeta").textContent = `Dernière sauvegarde : ${cur.updated}`;
  }
  $("noteSelect").addEventListener("change", () => { activeNote = $("noteSelect").value; renderNotes(); });
  $("newNoteBtn").addEventListener("click", () => { const id = "n" + Date.now(); notes.push({ id, title: "Page " + (notes.length + 1), body: "", updated: new Date().toLocaleString("fr-FR") }); activeNote = id; store.set("notes", notes); renderNotes(); });
  $("saveNoteBtn").addEventListener("click", () => { const c = notes.find((n) => n.id === activeNote); if (!c) return; c.title = $("noteTitleInput").value.trim() || "Sans titre"; c.body = $("noteBodyInput").value; c.updated = new Date().toLocaleString("fr-FR"); store.set("notes", notes); renderNotes(); toast("Sauvegardé ✓"); });
  $("deleteNoteBtn").addEventListener("click", () => { if (notes.length <= 1) return toast("Conservez une page."); notes = notes.filter((n) => n.id !== activeNote); activeNote = notes[0].id; store.set("notes", notes); renderNotes(); });
  $("exportNoteBtn").addEventListener("click", () => { const c = notes.find((n) => n.id === activeNote); if (!c) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([`${c.title}\n\n${c.body}\n\n— Kg-Mémo ${C.APP_SIGNATURE}`], { type: "text/plain;charset=utf-8" })); a.download = "kg-memo-note.txt"; a.click(); });

  /* ---------- Téléchargement Hors-ligne ---------- */
  async function downloadPack(nums, label) {
    let ok = 0;
    for (let i = 0; i < nums.length; i++) {
      try { await C.loadSurah(nums[i]); ok++; } catch (_) {}
      $("dlBar").style.width = `${Math.round(((i + 1) / nums.length) * 100)}%`;
      $("dlStatus").textContent = `${label} : ${ok}/${nums.length}...`;
    }
    updateHome(); toast(`Pack hors-ligne prêt (${ok}/${nums.length})`);
  }
  $("dlEssentialBtn").addEventListener("click", () => downloadPack([1, ...Array.from({ length: 37 }, (_, i) => i + 78)], "Juz 'Amma"));
  $("dlAllBtn").addEventListener("click", () => downloadPack(Array.from({ length: 114 }, (_, i) => i + 1), "Coran complet"));

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

  initSurahs();
  updateHome();
  renderMemo();
  renderJuz();
  updateRevBadge();
  renderNotes();
})();
