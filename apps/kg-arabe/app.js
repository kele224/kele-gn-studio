/* Kg-Arabe — Dictionnaire, Racines, Arabe Coranique ↔ Moderne (# Kele-GN #) */
(function () {
  "use strict";
  const C = window.KGCore;
  const store = C.createStorage("kga");
  const toast = C.makeToaster("toast");
  const $ = (id) => document.getElementById(id);

  C.initCapacitor();
  C.mountComfort(store, toast);
  const nav = C.mountDrawer({
    home: "Accueil", dict: "Dictionnaire coranique", roots: "Explorateur de racines",
    map: "Champs lexicaux", games: "6 Jeux Arabe Coranique",
    compare: "Uthmani vs Sans voyelles", security: "Sécurité", settings: "Paramètres"
  });
  C.mountSecurityModule({ store, codePrefix: "KGA", appName: "Kg-Arabe", toast });

  /* Lexique coranique enrichi : [ar, tr, fr, root, cat, wazn, ref, modern, falseFriend] */
  const WORDS = [
    ["رَحْمَة","Raḥma","Miséricorde, grâce","ر-ح-م","Attributs","فَعْلَة","33:43","رحمة الطبيعة / رحمة الله — en moderne : compassion, clémence.","Colère"],
    ["رَحِيم","Raḥīm","Très Miséricordieux","ر-ح-م","Attributs","فَعِيل","1:3","شخص رحيم — une personne compatissante.","Sévère"],
    ["مَرْحَمَة","Marḥama","Compassion mutuelle","ر-ح-م","Actions","مَفْعَلَة","90:17","المرحمة بين الناس — entraide et empathie.","Mépris"],
    ["عِلْم","'Ilm","Savoir, science","ع-ل-م","Guidance","فِعْل","20:114","علم الحاسوب — science / savoir en arabe courant.","Ignorance"],
    ["عَلِيم","'Alīm","Omniscient","ع-ل-م","Attributs","فَعِيل","2:32","خبير / عليم — fin connaisseur.","Oublieux"],
    ["مُعَلِّم","Mu'allim","Enseignant","ع-ل-م","Guidance","مُفَعِّل","44:14","المعلّم في المدرسة — professeur à l'école.","Élève"],
    ["صَبْر","Ṣabr","Patience, endurance","ص-ب-ر","Actions","فَعْل","2:153","اصبر قليلاً — patiente un peu.","Colère"],
    ["صَابِر","Ṣābir","Patient, constant","ص-ب-ر","Actions","فَاعِل","8:66","مريض صابر — quelqu'un d'endurant.","Pressé"],
    ["قَلْب","Qalb","Cœur, siège de la foi","ق-ل-ب","Cœur","فَعْل","26:89","قلب المدينة — cœur (organe ou centre).","Main"],
    ["مُتَقَلِّب","Mutaqallib","En perpétuel mouvement","ق-ل-ب","Cœur","مُتَفَعِّل","47:19","طقس متقلب — météo changeante.","Immobile"],
    ["هُدًى","Hudā","Guidance, bonne direction","ه-د-ي","Guidance","فُعَل","2:2","هداية — orientation, mise sur la voie.","Égarement"],
    ["هَادِي","Hādī","Guide","ه-د-ي","Guidance","فَاعِل","22:54","هادي الطريق — guide de route.","Ennemi"],
    ["نُور","Nūr","Lumière","ن-و-ر","Guidance","فُعْل","24:35","نور الشمس — lumière du soleil.","Ténèbres"],
    ["مُنِير","Munīr","Lumineux, éclairant","ن-و-ر","Guidance","مُفْعِل","33:46","مصباح منير — lampe brillante.","Éteint"],
    ["إِيمَان","Īmān","Foi, confiance profonde","أ-م-ن","Foi","إِفْعَال","13:28","إيمان بالمشروع — conviction forte.","Doute"],
    ["أَمَانَة","Amāna","Dépôt, loyauté","أ-م-ن","Foi","فَعَالَة","33:72","أمانة في العمل — honnêteté professionnelle.","Trahison"],
    ["أَمِين","Amīn","Digne de confiance","أ-م-ن","Foi","فَعِيل","26:107","أمين الصندوق — trésorier fidèle.","Menteur"],
    ["ذِكْر","Dhikr","Rappel, évocation","ذ-ك-ر","Actions","فِعْل","13:28","ذكر الاسم — mentionner le nom.","Oubli"],
    ["ذَكَّرَ","Dhakkara","Rappeler","ذ-ك-ر","Actions","فَعَّلَ","87:9","ذكّرني بالموعد — rappelle-moi le rendez-vous.","Cacher"],
    ["شُكْر","Shukr","Gratitude","ش-ك-ر","Actions","فُعْل","14:7","شكراً لك — merci à toi.","Ingratitude"],
    ["شَاكِر","Shākir","Reconnaissant","ش-ك-ر","Actions","فَاعِل","2:158","أنا شاكر لك — je te suis reconnaissant.","Plaintif"],
    ["تَوْبَة","Tawba","Repentir, retour vers Allah","ت-و-ب","Actions","فَعْلَة","2:222","التوبة الصادقة — regret sincère et réforme.","Orgueil"],
    ["تَوَّاب","Tawwāb","Grand Accueillant au repentir","ت-و-ب","Attributs","فَعَّال","110:3","صيغة مبالغة — forme intensive.","Dur"],
    ["سَلَام","Salām","Paix, intégrité","س-ل-م","Attributs","فَعَال","36:58","السلام عليكم — paix et salut.","Guerre"],
    ["مُسْلِم","Muslim","Soumis à Allah","س-ل-م","Foi","مُفْعِل","2:128","إنسان مسلم — musulman.","Rebelle"],
    ["حِكْمَة","Ḥikma","Sagesse","ح-ك-م","Guidance","فِعْلَة","2:269","حكمة القول — parole sage.","Folie"],
    ["حَكِيم","Ḥakīm","Sage, précis","ح-ك-م","Attributs","فَعِيل","2:32","رجل حكيم — homme avisé.","Impulsif"],
    ["حُكْم","Ḥukm","Jugement, décision","ح-ك-م","Actions","فُعْل","5:50","حكم المحكمة — décision du tribunal.","Hasard"],
    ["مَغْفِرَة","Maghfira","Pardon divin","غ-ف-ر","Attributs","مَفْعِلَة","2:268","طلب المغفرة — demande de pardon.","Vengeance"],
    ["غَفُور","Ghafūr","Très Pardonneur","غ-ف-ر","Attributs","فَعُول","39:53","كثير المغفرة — qui pardonne sans cesse.","Rancunier"],
    ["تَقْوَى","Taqwā","Piété, conscience d'Allah","و-ق-ي","Foi","فَعْلَى","2:197","وقاية — protection / prévention en moderne.","Insouciance"],
    ["يَقِين","Yaqīn","Certitude absolue","ي-ق-ن","Foi","فَعِيل","15:99","على يقين — j'en suis certain.","Hésitation"],
    ["فِتْنَة","Fitna","Épreuve, tentation","ف-ت-ن","Foi","فِعْلَة","2:191","فتنة ≠ seulement « charme » : en coranique, épreuve morale.","Repos"],
    ["قَدَر","Qadar","Mesure exacte, décret","ق-د-ر","Attributs","فَعَل","54:49","قَدَر / تَقدير — estimation ou destin.","Chance"],
    ["سَمَاء","Samā'","Ciel","س-م-و","Nature","فَعَاء","55:7","السماء الصافية — le ciel clair.","Sous-sol"],
    ["أَرْض","Arḍ","Terre","أ-ر-ض","Nature","فَعْل","67:15","قطعة أرض — terrain / planète Terre.","Océan"],
    ["كِتَاب","Kitāb","Livre, prescription","ك-ت-ب","Guidance","فِعَال","2:2","كتاب مدرسي — livre / écrit.","Voix"],
    ["كَتَبَ","Kataba","Écrire, prescrire","ك-ت-ب","Actions","فَعَلَ","2:183","أكتب رسالة — j'écris un message.","Effacer"],
    ["مَكْتُوب","Maktūb","Écrit, prescrit","ك-ت-ب","Actions","مَفْعُول","7:157","رسالة مكتوبة — lettre écrite.","Oral"],
    ["حَقّ","Ḥaqq","Vérité, droit","ح-ق-ق","Guidance","فَعْل","17:81","حقوق الإنسان — droits / vérité.","Illusion"],
    ["صِدْق","Ṣidq","Véracité, sincérité","ص-د-ق","Actions","فِعْل","19:54","بصدق — sincèrement.","Mensonge"],
    ["صَدَقَة","Ṣadaqa","Aumône, preuve de foi","ص-د-ق","Actions","فَعَلَة","2:264","تبرّع / صدقة — don charitable.","Avarice"],
    ["رَبّ","Rabb","Seigneur, Éducateur","ر-ب-ب","Attributs","فَعْل","1:2","ربّ الأسرة — chef de famille (éducateur).","Serviteur"],
    ["مَلِك","Malik","Souverain, Roi","م-ل-ك","Attributs","فَعِل","114:2","ملك البلاد — roi du pays.","Vassal"],
    ["مَال","Māl","Richesse, biens","م-و-ل","Nature","فَعْل","104:2","رأس المال — capital financier.","Pauvreté"],
    ["نَفْس","Nafs","Âme, soi-même","ن-ف-س","Cœur","فَعْل","89:27","النفس البشرية — l'être / psyché.","Pierre"],
    ["بَحْر","Baḥr","Mer","ب-ح-ر","Nature","فَعْل","18:60","شاطئ البحر — bord de mer.","Désert"],
    ["شَمْس","Shams","Soleil","ش-م-س","Nature","فَعْل","91:1","شروق الشمس — lever du soleil.","Lune"]
  ].map((w, i) => ({ id: "w" + i, ar: w[0], bare: C.stripTashkil(w[0]), tr: w[1], fr: w[2], root: w[3], cat: w[4], wazn: w[5], ref: w[6], modern: w[7], wrong: w[8] }));

  let score = store.get("ag_score", 0);
  let srs = store.get("ag_srs", {});
  let dictCat = "all";
  let retryQueue = [];

  function speakArabic(text) {
    const TTS = C.capPlugin("TextToSpeech");
    if (TTS && typeof TTS.speak === "function") { TTS.speak({ text, lang: "ar-SA", rate: 0.85 }).catch(() => {}); return; }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = "ar-SA"; u.rate = 0.8;
      window.speechSynthesis.speak(u);
    } else toast("Synthèse vocale indisponible.");
  }
  function updateHome() {
    $("homeDictCount").textContent = String(WORDS.length);
    const mastered = Object.values(srs).filter((x) => x.reps >= 2).length;
    $("homeMastered").textContent = String(mastered);
    $("homeScore").textContent = String(score);
    $("agScoreBadge").textContent = `${score} pts`;
    const daily = WORDS[new Date().getDate() % WORDS.length];
    $("homeWordQuran").textContent = daily.ar;
    $("homeWordMeta").innerHTML = `<strong>${daily.tr}</strong> — ${daily.fr} • <span class="badge">${daily.root}</span>`;
    $("homeWordModern").innerHTML = `<strong>Pont arabe moderne :</strong> ${C.escapeHtml(daily.modern)}`;
    $("homeSpeakBtn").onclick = () => speakArabic(daily.ar);
  }
  $("homeGoGamesBtn").addEventListener("click", () => nav.switchView("games"));

  /* ---------- Dictionnaire ---------- */
  const CATS = ["all", "Foi", "Guidance", "Attributs", "Actions", "Nature", "Cœur"];
  function renderDict() {
    $("dictCats").innerHTML = CATS.map((c) => `<button class="pill ${dictCat === c ? "active" : ""}" data-dcat="${c}" type="button">${c === "all" ? "Tous" : c}</button>`).join("");
    const q = ($("dictSearch").value || "").trim().toLowerCase();
    const list = WORDS.filter((w) => {
      if (dictCat !== "all" && w.cat !== dictCat) return false;
      if (q) return w.fr.toLowerCase().includes(q) || w.tr.toLowerCase().includes(q) || w.ar.includes(q) || w.bare.includes(q) || w.root.includes(q);
      return true;
    });
    $("dictList").innerHTML = list.map((w) => `
      <div class="card">
        <div class="row-wrap" style="justify-content:space-between;">
          <span class="badge">${w.cat} • ${w.root}</span>
          <button class="btn btn-sm" data-speak="${C.escapeHtml(w.ar)}" type="button">🔊</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin:8px 0;">
          <div><div style="font-weight:700;font-size:16px;">${C.escapeHtml(w.fr)}</div><div style="font-size:12px;color:var(--text-muted);">${w.tr} • schème ${w.wazn} • ${w.ref}</div></div>
          <div style="font-family:var(--font-ar);font-size:30px;color:var(--gold-light);">${w.ar}</div>
        </div>
        <div class="register-modern">${C.escapeHtml(w.modern)}</div>
      </div>`).join("");
  }
  $("dictSearch").addEventListener("input", renderDict);
  $("dictCats").addEventListener("click", (e) => { const b = e.target.closest("[data-dcat]"); if (b) { dictCat = b.dataset.dcat; renderDict(); } });
  $("dictList").addEventListener("click", (e) => { const s = e.target.closest("[data-speak]"); if (s) speakArabic(s.dataset.speak); });

  /* ---------- Explorateur de Racines ---------- */
  function renderRoots() {
    const groups = {};
    WORDS.forEach((w) => { (groups[w.root] = groups[w.root] || []).push(w); });
    $("rootsList").innerHTML = Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([root, ws]) => `
      <div class="card" style="margin:0;">
        <div class="card-title"><span style="font-family:var(--font-ar);font-size:24px;">${root}</span><span class="badge">${ws.length} dérivé(s)</span></div>
        <div class="row-wrap">${ws.map((w) => `<span class="badge" style="color:var(--text);">${w.ar} — ${w.fr}</span>`).join("")}</div>
      </div>`).join("");
  }

  /* ---------- Carte des Champs Lexicaux ---------- */
  function renderMap() {
    const zones = [
      { cat: "Foi", req: 0, icon: "✨" }, { cat: "Guidance", req: 100, icon: "🧭" },
      { cat: "Attributs", req: 220, icon: "🌟" }, { cat: "Actions", req: 350, icon: "🌱" },
      { cat: "Nature", req: 500, icon: "🌍" }, { cat: "Cœur", req: 650, icon: "💚" }
    ];
    $("mapGrid").innerHTML = zones.map((z) => {
      const unlocked = score >= z.req;
      const count = WORDS.filter((w) => w.cat === z.cat).length;
      return `<div class="card ${unlocked ? "card-gold" : ""}" style="margin:0;opacity:${unlocked ? "1" : "0.62"};">
        <div class="card-title"><span>${z.icon} ${z.cat}</span><span class="badge ${unlocked ? "badge-ok" : ""}">${unlocked ? "Débloquée" : `${z.req} pts`}</span></div>
        <p style="font-size:12.5px;color:var(--text-muted);margin:0;">${count} mots clés coraniques à explorer.</p>
      </div>`;
    }).join("");
  }

  /* ---------- 6 Jeux Auditifs, Visuels & Mentaux ---------- */
  let agMode = "ear_root", agTimerId = null;
  function shuffle(a) { return [...a].sort(() => Math.random() - 0.5); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function stopAgTimer() { clearInterval(agTimerId); agTimerId = null; }
  function recordResult(word, ok, pts) {
    if (ok) {
      score += pts; store.set("ag_score", score);
      if (word) srs[word.id] = C.nextSrs(srs[word.id], 5);
      C.haptic("light");
    } else if (word) {
      srs[word.id] = C.nextSrs(srs[word.id], 1);
      retryQueue.push(word);
    }
    store.set("ag_srs", srs);
    updateHome(); renderMap();
  }

  function loadAgRound() {
    stopAgTimer(); $("agFeedback").textContent = ""; $("agTimer").textContent = "—";
    const target = retryQueue.length && Math.random() < 0.35 ? retryQueue.shift() : pick(WORDS);

    if (agMode === "ear_root") {
      $("agTag").className = "badge tag-audio"; $("agTag").textContent = "Auditif • Prononciation";
      const allRoots = [...new Set(WORDS.map((w) => w.root).filter((r) => r !== target.root))];
      const opts = shuffle([target.root, ...shuffle(allRoots).slice(0, 3)]);
      $("agBody").innerHTML = `
        <div class="register-modern" style="text-align:center;margin-bottom:12px;">Écoutez le mot arabe sans le voir, puis choisissez sa <strong>racine trilitère</strong> :</div>
        <div style="text-align:center;margin-bottom:12px;"><button id="agSpeakBtn" class="btn btn-primary" type="button">🔊 Écouter le mot</button></div>
        <div class="grid-2">${opts.map((r) => `<button class="game-opt-btn ar-font" data-opt="${r}" type="button">${r}</button>`).join("")}</div>`;
      $("agSpeakBtn").addEventListener("click", () => speakArabic(target.ar));
      $("agBody").querySelectorAll("[data-opt]").forEach((btn) => btn.addEventListener("click", () => {
        const ok = btn.dataset.opt === target.root;
        btn.classList.add(ok ? "correct" : "wrong");
        recordResult(target, ok, 90);
        $("agFeedback").innerHTML = ok ? `<span style="color:var(--ok);">Exact ! +90 pts</span> — ${target.ar} (${target.fr})` : `<span style="color:#fca5a5;">C'était ${target.root}</span> — ${target.ar} (${target.fr})`;
      }));
    } else if (agMode === "no_vowels") {
      $("agTag").className = "badge tag-visual"; $("agTag").textContent = "Visuel • Sans voyelles";
      const opts = shuffle([target, ...shuffle(WORDS.filter((w) => w.id !== target.id)).slice(0, 3)]);
      $("agBody").innerHTML = `
        <div class="register-quran" style="margin-bottom:10px;font-size:36px;">${target.bare}</div>
        <div class="register-modern" style="margin-bottom:12px;">Sans voyelles (<em>harakat</em>) : quel est le sens coranique exact de ce mot ?</div>
        <div class="grid-2 stack-sm">${opts.map((o) => `<button class="game-opt-btn" data-opt="${o.id}" type="button">${C.escapeHtml(o.fr)}<br><small style="color:var(--text-muted)">${o.tr}</small></button>`).join("")}</div>`;
      $("agBody").querySelectorAll("[data-opt]").forEach((btn) => btn.addEventListener("click", () => {
        const ok = btn.dataset.opt === target.id;
        btn.classList.add(ok ? "correct" : "wrong");
        recordResult(target, ok, 85);
        $("agFeedback").innerHTML = ok ? `<span style="color:var(--ok);">Bravo ! +85 pts</span> — ${target.ar} (${target.root})` : `<span style="color:#fca5a5;">Réponse : ${target.ar} — ${target.fr}</span>`;
      }));
    } else if (agMode === "enigma") {
      $("agTag").className = "badge tag-visual"; $("agTag").textContent = "Enquête • 3 Indices";
      const sn = pick(Object.keys(C.BUILTIN_SURAHS).map(Number));
      const sur = C.SURAHS[sn - 1];
      const [ar, fr] = pick(C.BUILTIN_SURAHS[sn]);
      const kw = C.stripTashkil(ar).split(" ")[0];
      const others = shuffle(Object.keys(C.BUILTIN_SURAHS).map(Number).filter((n) => n !== sn)).slice(0, 3);
      const opts = shuffle([sn, ...others]).map((n) => C.SURAHS[n - 1]);
      $("agBody").innerHTML = `
        <div class="info-box" style="margin-bottom:10px;">
          <div><strong>Indice 1 (Type) :</strong> Sourate ${sur.revelation} (${sur.ayahs} versets)</div>
          <div><strong>Indice 2 (Mot-clé) :</strong> <span style="font-family:var(--font-ar);font-size:22px;color:var(--gold-light);">${C.escapeHtml(kw)}</span></div>
          <div><strong>Indice 3 (Sens partiel) :</strong> « ${C.escapeHtml(fr.slice(0, 38))}… »</div>
        </div>
        <div class="grid-2">${opts.map((s) => `<button class="game-opt-btn" data-opt="${s.number}" type="button">${s.name}<br><small style="color:var(--text-muted)">${s.arabic}</small></button>`).join("")}</div>`;
      $("agBody").querySelectorAll("[data-opt]").forEach((btn) => btn.addEventListener("click", () => {
        const ok = Number(btn.dataset.opt) === sn;
        btn.classList.add(ok ? "correct" : "wrong");
        recordResult(null, ok, 100);
        $("agFeedback").innerHTML = ok ? `<span style="color:var(--ok);">Énigme résolue ! +100 pts</span>` : `<span style="color:#fca5a5;">C'était sourate ${sur.name}</span>`;
      }));
    } else if (agMode === "root_hunt") {
      $("agTag").className = "badge tag-mental"; $("agTag").textContent = "Mental • Chrono 60s";
      const rootsWithMulti = [...new Set(WORDS.map((w) => w.root))].filter((r) => WORDS.filter((w) => w.root === r).length >= 2);
      const root = pick(rootsWithMulti);
      const matches = WORDS.filter((w) => w.root === root);
      const pool = shuffle([...matches, ...shuffle(WORDS.filter((w) => w.root !== root)).slice(0, 5)]);
      let found = 0, sec = 60;
      $("agTimer").textContent = `${sec}s`;
      agTimerId = setInterval(() => { sec -= 1; $("agTimer").textContent = `${Math.max(0, sec)}s`; if (sec <= 0) stopAgTimer(); }, 1000);
      $("agBody").innerHTML = `
        <div class="register-modern" style="margin-bottom:10px;">Sélectionnez les <strong>${matches.length} mots</strong> dérivés de la racine <strong style="font-family:var(--font-ar);font-size:22px;color:var(--gold-light);">${root}</strong> :</div>
        <div class="grid-2">${pool.map((w) => `<button class="game-opt-btn ar-font" data-rh="${w.id}" type="button">${w.ar}<br><small style="font-family:var(--font-ui);font-size:11px;color:var(--text-muted);">${w.tr}</small></button>`).join("")}</div>`;
      $("agBody").querySelectorAll("[data-rh]").forEach((btn) => btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const w = pool.find((x) => x.id === btn.dataset.rh);
        btn.disabled = true;
        if (w.root === root) {
          btn.classList.add("correct"); found += 1; recordResult(w, true, 40);
          if (found === matches.length) { stopAgTimer(); $("agFeedback").innerHTML = `<span style="color:var(--ok);">Racine complétée ! Bravo 🎉</span>`; }
        } else { btn.classList.add("wrong"); recordResult(w, false, 0); }
      }));
    } else if (agMode === "tafsir_tf") {
      $("agTag").className = "badge tag-mental"; $("agTag").textContent = "Mental • Faux-amis";
      const alt = pick(WORDS.filter((w) => w.id !== target.id));
      const opts = shuffle([target.fr, target.wrong, alt.fr]);
      $("agBody").innerHTML = `
        <div class="register-quran" style="margin-bottom:8px;font-size:34px;">${target.ar}</div>
        <div class="register-modern" style="margin-bottom:12px;">Choisissez le vrai sens coranique (attention au piège) :</div>
        <div style="display:grid;gap:8px;">${opts.map((o) => `<button class="game-opt-btn" data-opt="${C.escapeHtml(o)}" type="button">${C.escapeHtml(o)}</button>`).join("")}</div>`;
      $("agBody").querySelectorAll("[data-opt]").forEach((btn) => btn.addEventListener("click", () => {
        const ok = btn.dataset.opt === target.fr;
        btn.classList.add(ok ? "correct" : "wrong");
        recordResult(target, ok, 80);
        $("agFeedback").innerHTML = ok ? `<span style="color:var(--ok);">Exact ! +80 pts</span> — ${C.escapeHtml(target.modern)}` : `<span style="color:#fca5a5;">Sens exact : ${target.fr}</span>`;
      }));
    } else {
      $("agTag").className = "badge tag-mental"; $("agTag").textContent = "Mental • Sarf (Schème)";
      const wazns = [...new Set(WORDS.map((w) => w.wazn).filter((z) => z !== target.wazn))];
      const opts = shuffle([target.wazn, ...shuffle(wazns).slice(0, 3)]);
      $("agBody").innerHTML = `
        <div class="register-quran" style="margin-bottom:8px;font-size:34px;">${target.ar}</div>
        <div class="register-modern" style="margin-bottom:12px;">Quel est le <strong>schème morphologique (wazn)</strong> de <em>${target.tr}</em> (racine ${target.root}) ?</div>
        <div class="grid-2">${opts.map((z) => `<button class="game-opt-btn ar-font" data-opt="${z}" type="button">${z}</button>`).join("")}</div>`;
      $("agBody").querySelectorAll("[data-opt]").forEach((btn) => btn.addEventListener("click", () => {
        const ok = btn.dataset.opt === target.wazn;
        btn.classList.add(ok ? "correct" : "wrong");
        recordResult(target, ok, 100);
        $("agFeedback").innerHTML = ok ? `<span style="color:var(--ok);">Parfait ! +100 pts</span> — ${target.wazn}` : `<span style="color:#fca5a5;">Le schème était ${target.wazn}</span>`;
      }));
    }
  }
  $("agTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ag]"); if (!b) return;
    agMode = b.dataset.ag;
    document.querySelectorAll("#agTabs .pill").forEach((x) => x.classList.toggle("active", x === b));
    loadAgRound();
  });
  $("agNextBtn").addEventListener("click", loadAgRound);

  /* ---------- Comparateur API Uthmani vs Sans voyelles ---------- */
  $("cmpSurah").innerHTML = C.SURAHS.map((s) => `<option value="${s.number}">${s.number}. ${s.name}</option>`).join("");
  async function loadCompare() {
    const s = Number($("cmpSurah").value);
    const a = Math.max(1, Number($("cmpAyah").value) || 1);
    try {
      const verses = await C.fetchSurah(s, store);
      const idx = Math.min(verses.length - 1, a - 1);
      $("cmpUthmani").textContent = verses[idx][0];
      $("cmpSimple").textContent = C.stripTashkil(verses[idx][0]);
      $("cmpFr").textContent = verses[idx][1];
    } catch (_) {
      toast("Hors-ligne : choisissez une sourate intégrée (1, 103, 108–114).");
    }
  }
  $("cmpLoadBtn").addEventListener("click", loadCompare);

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

  updateHome();
  renderDict();
  renderRoots();
  renderMap();
  loadAgRound();
  loadCompare();
})();
