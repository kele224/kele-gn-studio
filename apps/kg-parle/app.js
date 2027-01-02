/* Kg-Parle — Apprendre l'arabe aux francophones (API + Unicode) (# Kele-GN #) */
(function () {
  "use strict";
  const C = window.KGCore;
  const store = C.createStorage("kgp");
  const toast = C.makeToaster("toast");
  const $ = (id) => document.getElementById(id);

  C.initCapacitor();
  C.mountComfort(store, toast);
  const nav = C.mountDrawer({
    home: "Accueil", translate: "Traducteur FR ↔ AR", alphabet: "Alphabet Arabe",
    harakat: "Voyelles (Harakat)", notebook: "Carnet SRS",
    games: "Jeux FR ↔ AR", voice: "Prononciation", security: "Sécurité", settings: "Paramètres"
  });
  C.mountSecurityModule({ store, codePrefix: "KGP", appName: "Kg-Parle", toast });

  /* Alphabet généré par codepoints Unicode (zéro table de mots en dur) */
  const LETTER_CODES = [0x0627,0x0628,0x062A,0x062B,0x062C,0x062D,0x062E,0x062F,0x0630,0x0631,0x0632,0x0633,0x0634,0x0635,0x0636,0x0637,0x0638,0x0639,0x063A,0x0641,0x0642,0x0643,0x0644,0x0645,0x0646,0x0647,0x0648,0x064A];
  const LETTERS = LETTER_CODES.map((cp) => String.fromCodePoint(cp));
  const NON_JOINING = new Set(["ا","د","ذ","ر","ز","و"]);
  const HARAKAT_MARKS = [
    ["\u064E", "Fatha (a)"], ["\u064F", "Damma (u)"], ["\u0650", "Kasra (i)"],
    ["\u0652", "Sukun"], ["\u0651\u064E", "Shadda + Fatha"],
    ["\u064B", "Tanwin (an)"], ["\u064C", "Tanwin (un)"], ["\u064D", "Tanwin (in)"]
  ];

  let dir = "fr-ar";
  let lastPair = null;
  let notebook = store.get("notebook", []);
  let score = store.get("pg_score", 0);
  const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  function speakAr(text, rate = 0.85) {
    const TTS = C.capPlugin("TextToSpeech");
    if (TTS && typeof TTS.speak === "function") { TTS.speak({ text, lang: "ar-SA", rate }).catch(() => {}); return; }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = "ar-SA"; u.rate = rate;
      window.speechSynthesis.speak(u);
    } else toast("TTS indisponible.");
  }

  function updateHome() {
    $("homeSavedCount").textContent = String(notebook.length);
    $("homeScore").textContent = String(score);
    $("homeLetterCount").textContent = String(LETTERS.length);
    $("pgScoreBadge").textContent = `${score} pts`;
  }
  $("homeStartBtn").addEventListener("click", () => nav.switchView("translate"));

  /* ---------- Traducteur FR ↔ AR (API) ---------- */
  $("dirFrArBtn").addEventListener("click", () => { dir = "fr-ar"; $("dirFrArBtn").classList.add("active"); $("dirArFrBtn").classList.remove("active"); $("trInput").dir = "ltr"; });
  $("dirArFrBtn").addEventListener("click", () => { dir = "ar-fr"; $("dirArFrBtn").classList.add("active"); $("dirFrArBtn").classList.remove("active"); $("trInput").dir = "rtl"; });
  $("trGoBtn").addEventListener("click", async () => {
    const txt = $("trInput").value.trim(); if (!txt) return;
    $("trOutput").textContent = "Traduction via API...";
    try {
      const [sl, tl] = dir === "fr-ar" ? ["fr", "ar"] : ["ar", "fr"];
      const res = await C.translateText(txt, sl, tl);
      $("trOutput").dir = tl === "ar" ? "rtl" : "ltr";
      $("trOutput").textContent = res;
      lastPair = dir === "fr-ar" ? { fr: txt, ar: res } : { fr: res, ar: txt };
    } catch (e) {
      $("trOutput").textContent = e.message;
    }
  });
  $("trSpeakBtn").addEventListener("click", () => lastPair && speakAr(lastPair.ar, 0.9));
  $("trSlowBtn").addEventListener("click", () => lastPair && speakAr(lastPair.ar, 0.55));
  $("trSaveBtn").addEventListener("click", () => {
    if (!lastPair) return toast("Traduisez d'abord un mot ou une phrase.");
    notebook.unshift({ id: "c" + Date.now(), fr: lastPair.fr, ar: lastPair.ar, reps: 0 });
    store.set("notebook", notebook); updateHome(); renderNotebook(); toast("Ajouté au carnet SRS ✓");
  });

  /* ---------- Alphabet & Formes contextuelles (ZWJ Unicode) ---------- */
  function letterForms(ch) {
    const T = "\u0640";
    const initial = NON_JOINING.has(ch) ? ch : ch + T;
    const medial = NON_JOINING.has(ch) ? T + ch : T + ch + T;
    const final = T + ch;
    return { isolated: ch, initial, medial, final };
  }
  function renderAlphabet() {
    $("alphaGrid").innerHTML = LETTERS.map((ch) => `
      <button class="game-opt-btn ar-font" data-lch="${ch}" style="font-size:32px;padding:10px;" type="button">${ch}</button>`).join("");
    $("harLetterSelect").innerHTML = LETTERS.map((ch) => `<option value="${ch}">${ch}</option>`).join("");
  }
  $("alphaGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-lch]"); if (!b) return;
    const ch = b.dataset.lch, f = letterForms(ch);
    $("alphaDetail").classList.remove("hidden");
    $("alphaDetail").innerHTML = `
      <div class="card-title"><span style="font-family:var(--font-ar);font-size:36px;">${ch}</span><button class="btn btn-sm btn-primary" id="alphaSpeakOne" type="button">🔊 Écouter</button></div>
      <div class="grid-2" style="text-align:center;">
        <div class="stat-box"><div style="font-family:var(--font-ar);font-size:34px;">${f.isolated}</div><div class="stat-lbl">Isolée</div></div>
        <div class="stat-box"><div style="font-family:var(--font-ar);font-size:34px;">${f.initial}</div><div class="stat-lbl">Initiale</div></div>
        <div class="stat-box"><div style="font-family:var(--font-ar);font-size:34px;">${f.medial}</div><div class="stat-lbl">Médiane</div></div>
        <div class="stat-box"><div style="font-family:var(--font-ar);font-size:34px;">${f.final}</div><div class="stat-lbl">Finale</div></div>
      </div>`;
    $("alphaSpeakOne").onclick = () => speakAr(ch, 0.75);
    speakAr(ch, 0.75);
  });

  function renderHarakat() {
    const ch = $("harLetterSelect").value || LETTERS[1];
    $("harCombos").innerHTML = HARAKAT_MARKS.map(([mk, label]) => `
      <button class="game-opt-btn" data-hspk="${ch + mk}" type="button">
        <div style="font-family:var(--font-ar);font-size:34px;">${ch + mk}</div>
        <div style="font-size:11.5px;color:var(--text-muted);">${label}</div>
      </button>`).join("");
  }
  $("harLetterSelect").addEventListener("change", renderHarakat);
  $("harCombos").addEventListener("click", (e) => { const b = e.target.closest("[data-hspk]"); if (b) speakAr(b.dataset.hspk, 0.7); });

  /* ---------- Carnet SRS ---------- */
  function renderNotebook() {
    $("notebookList").innerHTML = notebook.length ? notebook.map((n) => `
      <div class="card" style="margin:0;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div><strong>${C.escapeHtml(n.fr)}</strong><div style="font-family:var(--font-ar);font-size:24px;color:var(--gold-light);">${C.escapeHtml(n.ar)}</div></div>
          <div class="row-wrap">
            <button class="btn btn-sm" data-nspk="${C.escapeHtml(n.ar)}" type="button">🔊</button>
            <button class="btn btn-danger btn-sm" data-ndel="${n.id}" type="button">✕</button>
          </div>
        </div>
      </div>`).join("") : `<div class="info-box">Votre carnet est vide. Utilisez le <strong>Traducteur FR ↔ AR</strong> puis cliquez <strong>+ Carnet SRS</strong>.</div>`;
  }
  $("notebookList").addEventListener("click", (e) => {
    const spk = e.target.closest("[data-nspk]"), del = e.target.closest("[data-ndel]");
    if (spk) speakAr(spk.dataset.nspk);
    if (del) { notebook = notebook.filter((x) => x.id !== del.dataset.ndel); store.set("notebook", notebook); renderNotebook(); updateHome(); }
  });

  /* ---------- 4 Jeux ---------- */
  let pgMode = "ear_letter";
  function loadPgRound() {
    $("pgFeedback").textContent = "";
    if (pgMode === "ear_letter") {
      $("pgTag").className = "badge tag-audio"; $("pgTag").textContent = "Auditif • Lettre";
      const target = pick(LETTERS);
      const opts = shuffle([target, ...shuffle(LETTERS.filter((x) => x !== target)).slice(0, 3)]);
      $("pgBody").innerHTML = `<div style="text-align:center;margin-bottom:10px;"><button id="pgPlayLet" class="btn btn-primary" type="button">🔊 Écouter la lettre</button></div><div class="grid-2">${opts.map((l) => `<button class="game-opt-btn ar-font" style="font-size:32px;" data-ans="${l}" type="button">${l}</button>`).join("")}</div>`;
      $("pgPlayLet").onclick = () => speakAr(target, 0.7);
      $("pgBody").querySelectorAll("[data-ans]").forEach((b) => b.onclick = () => {
        const ok = b.dataset.ans === target; b.classList.add(ok ? "correct" : "wrong");
        if (ok) { score += 50; store.set("pg_score", score); updateHome(); $("pgFeedback").innerHTML = `<span style="color:var(--ok);">Exact ! +50 pts</span>`; }
        else $("pgFeedback").innerHTML = `<span style="color:#fca5a5;">C'était : ${target}</span>`;
      });
    } else if (pgMode === "form_match") {
      $("pgTag").className = "badge tag-visual"; $("pgTag").textContent = "Visuel • Formes";
      const target = pick(LETTERS), forms = letterForms(target);
      const opts = shuffle([target, ...shuffle(LETTERS.filter((x) => x !== target)).slice(0, 3)]);
      $("pgBody").innerHTML = `<div class="register-quran" style="font-size:44px;margin-bottom:10px;">${forms.medial}</div><div class="register-modern" style="margin-bottom:10px;">Quelle lettre isolée correspond à cette forme médiane ?</div><div class="grid-2">${opts.map((l) => `<button class="game-opt-btn ar-font" style="font-size:32px;" data-ans="${l}" type="button">${l}</button>`).join("")}</div>`;
      $("pgBody").querySelectorAll("[data-ans]").forEach((b) => b.onclick = () => {
        const ok = b.dataset.ans === target; b.classList.add(ok ? "correct" : "wrong");
        if (ok) { score += 60; store.set("pg_score", score); updateHome(); $("pgFeedback").innerHTML = `<span style="color:var(--ok);">Exact ! +60 pts</span>`; }
        else $("pgFeedback").innerHTML = `<span style="color:#fca5a5;">C'était : ${target}</span>`;
      });
    } else if (pgMode === "srs_quiz") {
      $("pgTag").className = "badge tag-mental"; $("pgTag").textContent = "Mental • Carnet FR↔AR";
      if (notebook.length < 2) { $("pgBody").innerHTML = `<div class="info-box">Ajoutez au moins 2 traductions dans votre <strong>Carnet SRS</strong> pour débloquer ce quiz personnalisé !</div>`; return; }
      const target = pick(notebook);
      const opts = shuffle([target, ...shuffle(notebook.filter((x) => x.id !== target.id)).slice(0, 3)]);
      $("pgBody").innerHTML = `<div class="register-quran" style="margin-bottom:10px;">${C.escapeHtml(target.ar)}</div><div class="grid-2">${opts.map((o) => `<button class="game-opt-btn" data-ans="${o.id}" type="button">${C.escapeHtml(o.fr)}</button>`).join("")}</div>`;
      $("pgBody").querySelectorAll("[data-ans]").forEach((b) => b.onclick = () => {
        const ok = b.dataset.ans === target.id; b.classList.add(ok ? "correct" : "wrong");
        if (ok) { score += 80; store.set("pg_score", score); updateHome(); $("pgFeedback").innerHTML = `<span style="color:var(--ok);">Bravo ! +80 pts</span>`; }
        else $("pgFeedback").innerHTML = `<span style="color:#fca5a5;">Réponse : ${C.escapeHtml(target.fr)}</span>`;
      });
    } else {
      $("pgTag").className = "badge tag-mental"; $("pgTag").textContent = "Mental • Puzzle de lettres";
      const src = notebook.length ? pick(notebook).ar : pick(LETTERS) + pick(LETTERS) + pick(LETTERS);
      const chars = C.stripTashkil(src).replace(/\s+/g, "").split("").slice(0, 6);
      const mixed = shuffle(chars.map((c, i) => ({ c, i }))); let chosen = [];
      const draw = () => {
        $("pgBody").innerHTML = `<div class="info-box" style="font-family:var(--font-ar);font-size:28px;direction:rtl;margin-bottom:10px;">${chosen.map((x) => x.c).join("") || "..."}</div><div class="row-wrap" style="justify-content:center;">${mixed.map((m) => `<button class="btn" style="font-family:var(--font-ar);font-size:24px;" data-ch="${m.i}" ${chosen.includes(m) ? "disabled" : ""} type="button">${m.c}</button>`).join("")}</div>`;
        $("pgBody").querySelectorAll("[data-ch]").forEach((b) => b.onclick = () => {
          chosen.push(mixed.find((x) => x.i === Number(b.dataset.ch)));
          if (chosen.length === chars.length) {
            const ok = chosen.every((x, i) => x.c === chars[i]);
            if (ok) { score += 90; store.set("pg_score", score); updateHome(); $("pgFeedback").innerHTML = `<span style="color:var(--ok);">Mot reconstitué ! +90 pts</span>`; }
            else $("pgFeedback").innerHTML = `<span style="color:#fca5a5;">Attendu : ${chars.join("")}</span>`;
          }
          draw();
        });
      };
      draw();
    }
  }
  $("pgTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-pg]"); if (b) { pgMode = b.dataset.pg; document.querySelectorAll("#pgTabs .pill").forEach((x) => x.classList.toggle("active", x === b)); loadPgRound(); } });
  $("pgNextBtn").addEventListener("click", loadPgRound);

  /* ---------- Atelier Prononciation ---------- */
  $("voiceModelBtn").addEventListener("click", () => { const t = $("voiceTarget").value.trim(); if (t) speakAr(t, 0.75); });
  $("voiceListenBtn").addEventListener("click", () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { $("voiceResult").textContent = "Reconnaissance vocale non disponible sur ce navigateur (disponible sur Chrome Android / APK)."; return; }
    const rec = new SR(); rec.lang = "ar-SA"; rec.interimResults = false;
    $("voiceResult").textContent = "Écoute en cours... parlez en arabe.";
    rec.onresult = (ev) => {
      const heard = ev.results[0][0].transcript;
      const target = $("voiceTarget").value.trim();
      const sim = target ? Math.round(C.textSimilarity(heard, target) * 100) : null;
      $("voiceResult").innerHTML = `Entendu : <strong style="font-family:var(--font-ar);font-size:22px;">${C.escapeHtml(heard)}</strong>${sim !== null ? ` • Précision : <strong>${sim}%</strong>` : ""}`;
    };
    rec.onerror = () => { $("voiceResult").textContent = "Erreur micro ou autorisation refusée."; };
    rec.start();
  });

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

  updateHome();
  renderAlphabet();
  renderHarakat();
  renderNotebook();
  loadPgRound();
})();
