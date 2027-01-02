/* Kg-Arabe v3.0 — 100 % API mot-à-mot Quran.com + Traduction FR + Jeux (# Kele-GN #) */
(function () {
  "use strict";
  const C = window.KGCore;
  const store = C.createStorage("kga");
  const toast = C.makeToaster("toast");
  const $ = (id) => document.getElementById(id);

  C.initCapacitor();
  C.mountComfort(store, toast);
  const nav = C.mountDrawer({
    home: "Accueil", dict: "Lexique Mot-à-Mot API", roots: "Groupes par forme",
    map: "Progression Sourates", games: "Jeux Auditifs, Visuels & Mentaux",
    compare: "Uthmani vs Sans voyelles", security: "Sécurité", settings: "Paramètres"
  });
  C.mountSecurityModule({ store, codePrefix: "KGA", appName: "Kg-Arabe", toast });

  let SURAHS = [];
  let WORDS = [];
  let currentSurah = store.get("last_surah", 1);
  let score = store.get("ag_score", 0);
  let srs = store.get("ag_srs", {});
  let wordAudio = new Audio();
  const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  function speakArabic(w) {
    if (w && w.audioUrl) { wordAudio.src = w.audioUrl; wordAudio.play().catch(() => ttsFallback(w.text)); return; }
    ttsFallback(typeof w === "string" ? w : w.text);
  }
  function ttsFallback(text) {
    const TTS = C.capPlugin("TextToSpeech");
    if (TTS && typeof TTS.speak === "function") { TTS.speak({ text, lang: "ar-SA", rate: 0.85 }).catch(() => {}); return; }
    if ("speechSynthesis" in window) { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = "ar-SA"; u.rate = 0.8; window.speechSynthesis.speak(u); }
  }

  function updateHome() {
    $("homeDictCount").textContent = String(WORDS.length);
    $("homeMastered").textContent = String(Object.values(srs).filter((x) => x.reps >= 2).length);
    $("homeScore").textContent = String(score);
    $("agScoreBadge").textContent = `${score} pts`;
    if (WORDS.length) {
      const w = WORDS[new Date().getDate() % WORDS.length];
      $("homeWordQuran").textContent = w.text;
      $("homeWordMeta").innerHTML = `<strong>${C.escapeHtml(w.tr)}</strong> • Verset ${w.verseKey}`;
      $("homeWordModern").textContent = w.en ? `Sens mot-à-mot (API) : ${w.en}` : "Cliquez pour traduire en français via API.";
      $("homeSpeakBtn").onclick = () => speakArabic(w);
    }
  }
  $("homeGoGamesBtn").addEventListener("click", () => nav.switchView("games"));

  async function loadWords(surahNum) {
    currentSurah = Number(surahNum);
    store.set("last_surah", currentSurah);
    try {
      WORDS = await C.loadWordsBySurah(currentSurah);
      renderDict();
      renderRoots();
      renderMap();
      updateHome();
    } catch (_) {
      $("dictList").innerHTML = `<div class="info-box">Connectez-vous une fois pour charger les mots coraniques depuis <code>api.quran.com</code>.</div>`;
    }
  }

  async function initCatalog() {
    try {
      SURAHS = await C.loadSurahList();
      const opts = SURAHS.map((s) => `<option value="${s.number}" ${s.number === currentSurah ? "selected" : ""}>${s.number}. ${s.name}</option>`).join("");
      $("cmpSurah").innerHTML = opts;
      $("dictCats").innerHTML = `<select id="surahWordSelect" class="select" style="max-width:260px;">${opts}</select><button id="trAllBtn" class="btn btn-sm btn-primary" type="button">Traduire en FR</button>`;
      $("surahWordSelect").addEventListener("change", () => loadWords($("surahWordSelect").value));
      $("trAllBtn").addEventListener("click", async () => {
        toast("Traduction FR via API...");
        for (let i = 0; i < Math.min(12, WORDS.length); i++) {
          if (!WORDS[i].fr) {
            try { WORDS[i].fr = await C.translateText(WORDS[i].text, "ar", "fr"); } catch (_) { break; }
          }
        }
        renderDict();
      });
    } catch (_) {}
    await loadWords(currentSurah);
    loadCompare();
  }

  function renderDict() {
    const q = ($("dictSearch").value || "").trim().toLowerCase();
    const shown = WORDS.filter((w) => !q || w.text.includes(q) || w.bare.includes(q) || w.tr.toLowerCase().includes(q) || (w.fr || "").toLowerCase().includes(q) || (w.en || "").toLowerCase().includes(q));
    $("dictList").innerHTML = shown.slice(0, 60).map((w, i) => `
      <div class="card">
        <div class="row-wrap" style="justify-content:space-between;">
          <span class="badge">${w.verseKey}</span>
          <div class="row-wrap">
            <button class="btn btn-sm" data-tridx="${i}" type="button">FR</button>
            <button class="btn btn-sm" data-spk="${i}" type="button">🔊</button>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:8px;">
          <div>
            <div style="font-weight:700;font-size:15px;" id="wfr_${i}">${C.escapeHtml(w.fr || w.en || "—")}</div>
            <div style="font-size:12px;color:var(--text-muted);">${C.escapeHtml(w.tr)} • sans voyelles : ${C.escapeHtml(w.bare)}</div>
          </div>
          <div style="font-family:var(--font-ar);font-size:30px;color:var(--gold-light);">${C.escapeHtml(w.text)}</div>
        </div>
      </div>`).join("");
    $("dictList").onclick = async (e) => {
      const spk = e.target.closest("[data-spk]"), tr = e.target.closest("[data-tridx]");
      if (spk) speakArabic(shown[Number(spk.dataset.spk)]);
      if (tr) {
        const w = shown[Number(tr.dataset.tridx)];
        const el = document.getElementById(`wfr_${tr.dataset.tridx}`);
        el.textContent = "Traduction...";
        try { w.fr = await C.translateText(w.text, "ar", "fr"); el.textContent = w.fr; } catch (err) { el.textContent = err.message; }
      }
    };
  }
  $("dictSearch").addEventListener("input", renderDict);

  function renderRoots() {
    const groups = {};
    WORDS.forEach((w) => {
      const key = w.bare.slice(0, 3);
      if (key.length >= 2) (groups[key] = groups[key] || []).push(w);
    });
    $("rootsList").innerHTML = Object.entries(groups).filter(([, ws]) => ws.length >= 2).slice(0, 20).map(([k, ws]) => `
      <div class="card" style="margin:0;">
        <div class="card-title"><span style="font-family:var(--font-ar);font-size:24px;">${C.escapeHtml(k)}</span><span class="badge">${ws.length} occurrences</span></div>
        <div class="row-wrap">${ws.slice(0, 8).map((w) => `<span class="badge" style="color:var(--text);">${C.escapeHtml(w.text)} (${C.escapeHtml(w.tr)})</span>`).join("")}</div>
      </div>`).join("") || `<div class="info-box">Sélectionnez une sourate plus longue pour regrouper davantage de mots.</div>`;
  }

  function renderMap() {
    const zones = [1, 103, 108, 110, 112, 114];
    $("mapGrid").innerHTML = zones.map((num, idx) => {
      const req = idx * 80;
      const unlocked = score >= req;
      const s = SURAHS.find((x) => x.number === num);
      return `<div class="card ${unlocked ? "card-gold" : ""}" style="margin:0;opacity:${unlocked ? "1" : "0.65"};">
        <div class="card-title"><span>Sourate ${num} ${s ? s.name : ""}</span><span class="badge ${unlocked ? "badge-ok" : ""}">${unlocked ? "Ouverte" : `${req} pts`}</span></div>
        ${unlocked ? `<button class="btn btn-sm btn-primary" data-loadsurah="${num}" type="button">Étudier les mots</button>` : ""}
      </div>`;
    }).join("");
    $("mapGrid").onclick = (e) => { const b = e.target.closest("[data-loadsurah]"); if (b) { loadWords(b.dataset.loadsurah); nav.switchView("dict"); } };
  }

  /* ---------- Jeux 100 % API ---------- */
  let agMode = "ear_root", agTimerId = null;
  function loadAgRound() {
    clearInterval(agTimerId); $("agFeedback").textContent = ""; $("agTimer").textContent = "—";
    if (WORDS.length < 4) { $("agBody").innerHTML = `<div class="info-box">Chargez une sourate via API pour lancer les jeux.</div>`; return; }
    const target = pick(WORDS);
    const others = shuffle(WORDS.filter((w) => w.bare !== target.bare)).slice(0, 3);
    const opts = shuffle([target, ...others]);

    if (agMode === "ear_root") {
      $("agTag").className = "badge tag-audio"; $("agTag").textContent = "Auditif • Audio Mot-à-Mot API";
      $("agBody").innerHTML = `<div style="text-align:center;margin-bottom:10px;"><button id="agSpeakBtn" class="btn btn-primary" type="button">🔊 Écouter le mot</button></div><div class="grid-2">${opts.map((o) => `<button class="game-opt-btn ar-font" data-ans="${C.escapeHtml(o.text)}" type="button">${C.escapeHtml(o.text)}</button>`).join("")}</div>`;
      $("agSpeakBtn").addEventListener("click", () => speakArabic(target));
    } else if (agMode === "no_vowels") {
      $("agTag").className = "badge tag-visual"; $("agTag").textContent = "Visuel • Sans voyelles";
      $("agBody").innerHTML = `<div class="register-quran" style="font-size:36px;margin-bottom:10px;">${C.escapeHtml(target.bare)}</div><div class="grid-2">${opts.map((o) => `<button class="game-opt-btn" data-ans="${C.escapeHtml(o.text)}" type="button">${C.escapeHtml(o.tr)}<br><small style="color:var(--text-muted)">${C.escapeHtml(o.en)}</small></button>`).join("")}</div>`;
    } else {
      $("agTag").className = "badge tag-mental"; $("agTag").textContent = "Mental • Sens & Translittération";
      $("agBody").innerHTML = `<div class="register-quran" style="font-size:36px;margin-bottom:10px;">${C.escapeHtml(target.text)}</div><div class="grid-2">${opts.map((o) => `<button class="game-opt-btn" data-ans="${C.escapeHtml(o.text)}" type="button">${C.escapeHtml(o.en || o.tr)}</button>`).join("")}</div>`;
    }
    $("agBody").querySelectorAll("[data-ans]").forEach((btn) => btn.addEventListener("click", () => {
      const ok = btn.dataset.ans === target.text;
      btn.classList.add(ok ? "correct" : "wrong");
      if (ok) { score += 90; store.set("ag_score", score); srs[target.text] = C.nextSrs(srs[target.text], 5); C.haptic("light"); $("agFeedback").innerHTML = `<span style="color:var(--ok);">Exact ! +90 pts</span> (${target.tr})`; }
      else { srs[target.text] = C.nextSrs(srs[target.text], 1); $("agFeedback").innerHTML = `<span style="color:#fca5a5;">Attendu : ${target.text} (${target.tr})</span>`; }
      store.set("ag_srs", srs); updateHome(); renderMap();
    }));
  }
  $("agTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-ag]"); if (b) { agMode = b.dataset.ag; document.querySelectorAll("#agTabs .pill").forEach((x) => x.classList.toggle("active", x === b)); loadAgRound(); } });
  $("agNextBtn").addEventListener("click", loadAgRound);

  async function loadCompare() {
    const s = Number($("cmpSurah").value) || 1;
    const a = Math.max(1, Number($("cmpAyah").value) || 1);
    try {
      const { verses } = await C.loadSurah(s);
      const v = verses[Math.min(verses.length - 1, a - 1)];
      $("cmpUthmani").textContent = v.ar;
      $("cmpSimple").textContent = C.stripTashkil(v.ar);
      $("cmpFr").textContent = v.fr;
    } catch (_) { toast("API hors-ligne."); }
  }
  $("cmpLoadBtn").addEventListener("click", loadCompare);

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

  initCatalog();
})();
