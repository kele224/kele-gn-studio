/* Kg-Réveil — Alarmes Chapelet Obligatoire, Azkar API, Hadiths AR+FR & Volume Max (# Kele-GN #) */
(function () {
  "use strict";
  const C = window.KGCore;
  const store = C.createStorage("kgr");
  const toast = C.makeToaster("toast");
  const $ = (id) => document.getElementById(id);

  C.initCapacitor();
  C.mountComfort(store, toast);
  C.mountDrawer({
    home: "Horloge & Sommeil/Réveil", alarms: "Mes Alarmes & Rappels",
    tones: "Sonneries & Volume Max", azkar: "Azkar API", hadiths: "Hadiths AR + FR",
    salawat: "Prière sur le Prophète ﷺ", notif: "Arrière-plan & Diagnostic", security: "Sécurité"
  });
  C.mountSecurityModule({ store, codePrefix: "KGR", appName: "Kg-Réveil", toast });

  const alarmAudio = $("alarmAudioEl");
  let boostPct = store.get("boost_pct", 150);
  let adhkarAll = [];
  let customAzkar = store.get("custom_azkar", []);
  let showTr = store.get("show_az_tr", true);
  let phoneTones = store.get("phone_tones", []);
  let offlineAudios = [];
  let reminders = store.get("reminders", []);
  let prayerNotify = store.get("prayer_notify", { Fajr: true, Dhuhr: false, Asr: false, Maghrib: true, Isha: false });
  let prayerCfg = store.get("prayer_cfg", { lat: 9.537, lon: -13.677 });
  let prayerTimes = {};
  let sleepState = store.get("sleep_state", { active: false, sleepAt: null, wakeTime: null, azId: "", count: 33, toneId: "builtin:urgent" });
  let wakeState = store.get("wake_state", { active: false, time: "05:00", azId: "", count: 33, toneId: "builtin:urgent" });
  let salawatList = [], salawatIdx = 0, salawatCount = store.get("salawat_count", 0);
  let ringInterval = null, tasbih = null;

  /* ---------- Horloge temps réel ---------- */
  function tickClock() {
    const now = new Date();
    $("liveClock").textContent = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const g = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    let h = "";
    try { h = " • " + new Intl.DateTimeFormat("fr-FR-u-ca-islamic", { day: "numeric", month: "long", year: "numeric" }).format(now); } catch (_) {}
    $("liveDate").textContent = g + h;
    updateSleepUI();
    checkTriggers(now);
  }

  /* ---------- Volume Max Haut-Parleur (GainNode 100% → 250%) ---------- */
  $("boostSlider").value = String(boostPct);
  $("boostLabel").textContent = `${boostPct}%`;
  $("boostSlider").addEventListener("input", () => {
    boostPct = Number($("boostSlider").value) || 150;
    $("boostLabel").textContent = `${boostPct}%`;
    store.set("boost_pct", boostPct);
    C.attachVolumeBoost(alarmAudio, boostPct);
  });
  function playBeep(freq = 660) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle"; o.frequency.value = freq;
      g.gain.value = Math.min(1, 0.35 * (boostPct / 100));
      o.connect(g); g.connect(ctx.destination);
      o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 380);
    } catch (_) {}
  }
  async function startAlarmSound(toneId) {
    stopAlarmSound();
    if (toneId && toneId.startsWith("idb:")) {
      const blob = await C.db.get(toneId.slice(4), "audio_blobs");
      if (blob) {
        alarmAudio.src = URL.createObjectURL(blob);
        C.attachVolumeBoost(alarmAudio, boostPct);
        alarmAudio.play().catch(() => { ringInterval = setInterval(() => playBeep(720), 900); });
        return;
      }
    } else if (toneId && toneId.startsWith("surah:")) {
      const [, rec, num] = toneId.split(":");
      alarmAudio.src = await C.getPlayableAudioUrl(C.API.surahAudio(128, rec, Number(num)));
      C.attachVolumeBoost(alarmAudio, boostPct);
      alarmAudio.play().catch(() => { ringInterval = setInterval(() => playBeep(720), 900); });
      return;
    }
    playBeep(toneId === "builtin:fajr" ? 523 : 784);
    ringInterval = setInterval(() => playBeep(toneId === "builtin:fajr" ? 523 : 784), 950);
  }
  function stopAlarmSound() {
    clearInterval(ringInterval); ringInterval = null;
    try { alarmAudio.pause(); alarmAudio.currentTime = 0; } catch (_) {}
  }
  $("testBoostBtn").addEventListener("click", () => startAlarmSound("builtin:urgent"));
  $("stopBoostBtn").addEventListener("click", stopAlarmSound);

  /* ---------- Gestionnaire Sonneries (Téléphone IndexedDB + Sourates Hors-Ligne) ---------- */
  async function refreshTones() {
    offlineAudios = await C.getOfflineAudioIndex();
    const opts = [
      `<option value="builtin:urgent">🔔 Alarme forte intégrée (Boost ${boostPct}%)</option>`,
      `<option value="builtin:fajr">🌅 Mélodie Fajr intégrée</option>`,
      ...phoneTones.map((t) => `<option value="idb:${t.id}">📱 ${C.escapeHtml(t.name)}</option>`),
      ...offlineAudios.map((entry) => { const [rec, num] = entry.split(":"); return `<option value="surah:${rec}:${num}">📖 Sourate ${num} hors-ligne (${rec})</option>`; })
    ].join("");
    ["sleepToneSelect", "wakeToneSelect", "remTone"].forEach((id) => { if ($(id)) $(id).innerHTML = opts; });
    $("storedAudioList").innerHTML = phoneTones.length ? phoneTones.map((t) => `
      <div class="prayer-row"><span>📱 ${C.escapeHtml(t.name)}</span>
        <button class="btn btn-danger btn-sm" data-deltone="${t.id}" type="button">✕</button></div>`).join("") : `<div class="info-box">Aucun audio importé pour l'instant.</div>`;
    $("offlineSurahAudioList").innerHTML = offlineAudios.length ? offlineAudios.map((e) => `<span class="badge badge-ok">Sourate ${e.split(":")[1]} (${e.split(":")[0]}) ✓</span>`).join(" ") : `<div class="info-box">Aucune sourate audio téléchargée.</div>`;
  }
  $("phoneAudioInput").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const id = "aud_" + Date.now();
    await C.db.set(id, f, "audio_blobs");
    phoneTones.push({ id, name: f.name });
    store.set("phone_tones", phoneTones);
    await refreshTones();
    toast("Audio du téléphone enregistré durablement ✓");
  });
  $("storedAudioList").addEventListener("click", async (e) => {
    const d = e.target.closest("[data-deltone]"); if (!d) return;
    await C.db.del(d.dataset.deltone, "audio_blobs");
    phoneTones = phoneTones.filter((x) => x.id !== d.dataset.deltone);
    store.set("phone_tones", phoneTones); refreshTones();
  });
  $("dlSurahAudioBtn").addEventListener("click", async () => {
    const num = Number($("dlSurahSelect").value) || 1;
    const rec = $("dlReciterSelect").value || "ar.alafasy";
    $("dlAudioProgress").textContent = "Téléchargement en cours...";
    try {
      await C.downloadSurahAudioOffline(num, rec, 128, (p) => { $("dlAudioProgress").textContent = `Téléchargement : ${p}%`; });
      await refreshTones(); toast("Sourate audio prête hors-ligne ✓");
    } catch (_) { $("dlAudioProgress").textContent = "Échec téléchargement (vérifiez la connexion)."; }
  });

  /* ---------- Azkar 100 % API + Option Traduction + Ajout ---------- */
  function allAzkarChoices() {
    const out = [...customAzkar.map((x) => ({ id: x.id, label: `★ ${x.ar.slice(0, 32)}...`, ar: x.ar, fr: x.fr || "", count: x.count || 33 }))];
    [0, 1, 2, 26, 106].forEach((ci) => {
      const cat = adhkarAll[ci]; if (!cat) return;
      cat.array.forEach((a, i) => out.push({ id: `api_${ci}_${i}`, label: `${cat.category.slice(0, 18)} #${i + 1} (${a.count}×)`, ar: a.text, fr: "", count: Number(a.count) || 1 }));
    });
    return out;
  }
  async function loadAzkar() {
    try {
      adhkarAll = await C.loadAdhkar();
      $("azkarCatSelect").innerHTML = adhkarAll.map((c, i) => `<option value="${i}">${C.escapeHtml(c.category)} (${c.array.length})</option>`).join("") + `<option value="-1">Mes Azkar personnalisés (${customAzkar.length})</option>`;
      // Salawat API (catégories 24 & 106)
      salawatList = [...(adhkarAll[24]?.array || []), ...(adhkarAll[106]?.array || [])];
      if (salawatList.length) $("salawatText").textContent = salawatList[0].text;
      populateAzkarSelectors();
      renderAzkarList();
    } catch (_) {
      $("azkarList").innerHTML = `<div class="info-box">Connectez-vous une fois pour charger les 132 catégories d'Azkar depuis l'API.</div>`;
    }
  }
  function populateAzkarSelectors() {
    const html = allAzkarChoices().map((x) => `<option value="${x.id}">${C.escapeHtml(x.label)}</option>`).join("");
    $("sleepAzkarSelect").innerHTML = html;
    $("wakeAzkarSelect").innerHTML = html;
  }
  $("toggleAzkarTrCheck").checked = showTr;
  $("toggleAzkarTrCheck").addEventListener("change", () => { showTr = $("toggleAzkarTrCheck").checked; store.set("show_az_tr", showTr); renderAzkarList(); });
  $("azkarCatSelect").addEventListener("change", renderAzkarList);
  function renderAzkarList() {
    const ci = Number($("azkarCatSelect").value || 0);
    const items = ci === -1 ? customAzkar.map((x) => ({ id: x.id, ar: x.ar, fr: x.fr, count: x.count, custom: true })) : (adhkarAll[ci]?.array || []).map((x, i) => ({ id: `az_${ci}_${i}`, ar: x.text, fr: "", count: x.count }));
    $("azkarList").innerHTML = items.map((a) => `
      <div class="card">
        <div class="card-title"><span class="badge">${a.count}×</span>
          <div class="row-wrap">
            ${showTr ? `<button class="btn btn-sm" data-aztr="${a.id}" type="button">Traduire FR</button>` : ""}
            ${a.custom ? `<button class="btn btn-danger btn-sm" data-azdel="${a.id}" type="button">✕</button>` : ""}
          </div>
        </div>
        <div class="daily-verse-ar" style="font-size:21px;">${C.escapeHtml(a.ar)}</div>
        <p id="azp_${a.id}" class="daily-verse-fr ${showTr ? "" : "hidden"}">${C.escapeHtml(a.fr || "")}</p>
      </div>`).join("");
  }
  $("azkarList").addEventListener("click", async (e) => {
    const tr = e.target.closest("[data-aztr]"), del = e.target.closest("[data-azdel]");
    if (tr) {
      const id = tr.dataset.aztr;
      const ci = Number($("azkarCatSelect").value || 0);
      const item = ci === -1 ? customAzkar.find((x) => x.id === id) : adhkarAll[ci]?.array[Number(id.split("_")[2])];
      const el = document.getElementById(`azp_${id}`);
      if (item && el) { el.classList.remove("hidden"); el.textContent = "Traduction API..."; try { el.textContent = await C.translateText((item.ar || item.text).slice(0, 450), "ar", "fr"); } catch (err) { el.textContent = err.message; } }
    }
    if (del) { customAzkar = customAzkar.filter((x) => x.id !== del.dataset.azdel); store.set("custom_azkar", customAzkar); renderAzkarList(); populateAzkarSelectors(); }
  });
  $("toggleAddAzkarBtn").addEventListener("click", () => $("addAzkarPanel").classList.toggle("hidden"));
  $("saveAzBtn").addEventListener("click", () => {
    const ar = $("newAzAr").value.trim(); if (!ar) return toast("Saisissez le texte arabe.");
    customAzkar.unshift({ id: "caz_" + Date.now(), ar, fr: $("newAzFr").value.trim(), count: Math.max(1, Number($("newAzCount").value) || 33) });
    store.set("custom_azkar", customAzkar); $("newAzAr").value = ""; $("newAzFr").value = "";
    $("addAzkarPanel").classList.add("hidden"); populateAzkarSelectors(); renderAzkarList(); toast("Azkar ajouté ✓");
  });

  /* ---------- Chapelet Tactile Obligatoire (Anneau SVG) ---------- */
  const CIRC = 2 * Math.PI * 85;
  function triggerTasbih(title, azId, count, toneId, mandatory) {
    const az = allAzkarChoices().find((x) => x.id === azId) || { ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", fr: "" };
    tasbih = { done: 0, target: Math.max(1, Number(count) || 33), mandatory };
    $("tasbihTitle").textContent = title;
    $("tasbihAr").textContent = az.ar;
    $("tasbihFr").textContent = showTr && az.fr ? az.fr : "";
    $("tasbihCount").textContent = "0";
    $("tasbihTarget").textContent = `/ ${tasbih.target}`;
    $("tasbihRing").setAttribute("stroke-dashoffset", String(CIRC));
    $("tasbihStopSimpleBtn").classList.toggle("hidden", mandatory);
    $("tasbihOverlay").classList.remove("hidden");
    C.sendImmediateNotification(title, `Comptez ${tasbih.target}× sur le chapelet pour couper l'alarme.`);
    startAlarmSound(toneId);
  }
  $("tasbihTapBtn").addEventListener("click", () => {
    if (!tasbih) return;
    tasbih.done += 1;
    $("tasbihCount").textContent = String(tasbih.done);
    $("tasbihRing").setAttribute("stroke-dashoffset", String(Math.max(0, CIRC * (1 - tasbih.done / tasbih.target))));
    C.haptic("medium");
    if (tasbih.done >= tasbih.target) {
      stopAlarmSound(); $("tasbihOverlay").classList.add("hidden"); tasbih = null; C.haptic("heavy");
      toast("Alarme coupée — Azkar complétés ✓");
    }
  });
  $("tasbihStopSimpleBtn").addEventListener("click", () => { stopAlarmSound(); $("tasbihOverlay").classList.add("hidden"); tasbih = null; });
  $("homeTestWakeBtn").addEventListener("click", () => triggerTasbih("Test Alarme Obligatoire", $("wakeAzkarSelect").value, Number($("wakeCountInput").value) || 5, $("wakeToneSelect").value, true));

  /* ---------- Armement Sommeil & Réveil ---------- */
  $("sleepMode").addEventListener("change", () => {
    const isMin = $("sleepMode").value === "countdown";
    $("sleepMinField").classList.toggle("hidden", !isMin);
    $("sleepTimeField").classList.toggle("hidden", isMin);
  });
  function updateSleepUI() {
    $("sleepActiveBadge").textContent = sleepState.active ? "Active" : "Inactive";
    $("sleepActiveBadge").className = "badge " + (sleepState.active ? "badge-ok" : "");
    $("cancelSleepBtn").classList.toggle("hidden", !sleepState.active);
    $("sleepCountdownText").classList.toggle("hidden", !sleepState.active);
    if (sleepState.active && sleepState.sleepAt) {
      const s = Math.max(0, Math.ceil((sleepState.sleepAt - Date.now()) / 1000));
      $("sleepCountdownText").textContent = `Alarme sommeil dans ${Math.floor(s / 60)}m ${s % 60}s — ${sleepState.count}× Azkar obligatoire`;
    } else if (sleepState.active && sleepState.time) {
      $("sleepCountdownText").textContent = `Coucher prévu à ${sleepState.time} — ${sleepState.count}× Azkar obligatoire`;
    }
    $("wakeActiveBadge").textContent = wakeState.active ? `Active (${wakeState.time})` : "Inactive";
    $("wakeActiveBadge").className = "badge " + (wakeState.active ? "badge-ok" : "");
    $("cancelWakeBtn").classList.toggle("hidden", !wakeState.active);
  }
  $("armSleepBtn").addEventListener("click", () => {
    const isMin = $("sleepMode").value === "countdown";
    const mins = Math.max(1, Number($("sleepMinutes").value) || 25);
    sleepState = { active: true, sleepAt: isMin ? Date.now() + mins * 60000 : null, time: isMin ? null : $("sleepExactTime").value, azId: $("sleepAzkarSelect").value, count: Number($("sleepCountInput").value) || 33, toneId: $("sleepToneSelect").value };
    store.set("sleep_state", sleepState);
    if (isMin) C.scheduleNativeAlarm(3001, "Kg-Réveil — Sommeil", `Azkar obligatoire (${sleepState.count}×)`, new Date(sleepState.sleepAt), false);
    else { const [h, m] = sleepState.time.split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); C.scheduleNativeAlarm(3001, "Kg-Réveil — Sommeil", `Azkar obligatoire (${sleepState.count}×)`, d, true); }
    updateSleepUI(); toast("Alarme sommeil activée ✓");
  });
  $("cancelSleepBtn").addEventListener("click", () => { sleepState.active = false; sleepState.sleepAt = null; store.set("sleep_state", sleepState); C.cancelNativeAlarm(3001); updateSleepUI(); });
  $("armWakeBtn").addEventListener("click", () => {
    wakeState = { active: true, time: $("wakeTimeInput").value || "05:00", azId: $("wakeAzkarSelect").value, count: Number($("wakeCountInput").value) || 33, toneId: $("wakeToneSelect").value };
    store.set("wake_state", wakeState);
    const [h, m] = wakeState.time.split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1);
    C.scheduleNativeAlarm(3002, "Kg-Réveil — Réveil", `Debout ! Azkar obligatoire (${wakeState.count}×)`, d, true);
    updateSleepUI(); toast(`Réveil armé à ${wakeState.time} ✓`);
  });
  $("cancelWakeBtn").addEventListener("click", () => { wakeState.active = false; store.set("wake_state", wakeState); C.cancelNativeAlarm(3002); updateSleepUI(); });

  /* ---------- Rappels & Prières API AlAdhan ---------- */
  function renderReminders() {
    $("remList").innerHTML = reminders.length ? reminders.map((r) => `
      <div class="prayer-row"><div><strong>${C.escapeHtml(r.label)}</strong><div style="font-size:11.5px;color:var(--text-muted);">${r.type} • ${r.time}${r.count ? ` • ${r.count}× chapelet` : ""}</div></div>
        <button class="btn btn-danger btn-sm" data-delrem="${r.id}" type="button">✕</button></div>`).join("") : `<div class="info-box">Aucun rappel programmé.</div>`;
  }
  $("addRemBtn").addEventListener("click", () => {
    const id = String(Date.now()), nativeId = Math.floor(Date.now() % 2e9);
    const r = { id, nativeId, type: $("remType").value, time: $("remTime").value || "08:00", label: $("remLabel").value.trim() || `Rappel ${$("remType").value}`, toneId: $("remTone").value, count: Number($("remCount").value) || 0 };
    reminders.push(r); store.set("reminders", reminders);
    const [h, m] = r.time.split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1);
    C.scheduleNativeAlarm(nativeId, "Kg-Réveil", r.label, d, true);
    $("remLabel").value = ""; renderReminders(); toast("Rappel programmé ✓");
  });
  $("remList").addEventListener("click", (e) => {
    const d = e.target.closest("[data-delrem]"); if (!d) return;
    const t = reminders.find((x) => x.id === d.dataset.delrem); if (t) C.cancelNativeAlarm(t.nativeId);
    reminders = reminders.filter((x) => x.id !== d.dataset.delrem); store.set("reminders", reminders); renderReminders();
  });

  async function loadPrayerAuto() {
    try {
      const data = await C.loadPrayers(prayerCfg.lat, prayerCfg.lon);
      prayerTimes = data.timings;
      $("prayerAutoList").innerHTML = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].map((p) => `
        <div class="prayer-row"><span><strong>${p}</strong> — ${String(prayerTimes[p]).slice(0, 5)}</span>
          <input type="checkbox" data-pnot="${p}" ${prayerNotify[p] ? "checked" : ""}></div>`).join("");
    } catch (_) { $("prayerAutoList").innerHTML = `<div class="info-box">Connectez-vous pour synchroniser AlAdhan API.</div>`; }
  }
  $("prayerAutoList").addEventListener("change", (e) => {
    const c = e.target.closest("[data-pnot]"); if (!c) return;
    prayerNotify[c.dataset.pnot] = c.checked; store.set("prayer_notify", prayerNotify);
  });
  $("prayerCity").addEventListener("change", () => { const [la, lo] = $("prayerCity").value.split(",").map(Number); prayerCfg = { lat: la, lon: lo }; store.set("prayer_cfg", prayerCfg); loadPrayerAuto(); });
  $("remGpsBtn").addEventListener("click", () => { if (!navigator.geolocation) return; navigator.geolocation.getCurrentPosition((p) => { prayerCfg = { lat: p.coords.latitude, lon: p.coords.longitude }; store.set("prayer_cfg", prayerCfg); loadPrayerAuto(); toast("GPS OK ✓"); }); });

  let lastTrig = "";
  function checkTriggers(now) {
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (sleepState.active && sleepState.sleepAt && Date.now() >= sleepState.sleepAt) {
      sleepState.active = false; sleepState.sleepAt = null; store.set("sleep_state", sleepState); updateSleepUI();
      triggerTasbih("Alarme Sommeil — Azkar obligatoire", sleepState.azId, sleepState.count, sleepState.toneId, true);
    }
    if (hhmm === lastTrig) return;
    if (sleepState.active && sleepState.time === hhmm) { lastTrig = hhmm; sleepState.active = false; store.set("sleep_state", sleepState); triggerTasbih("Alarme Sommeil — Azkar obligatoire", sleepState.azId, sleepState.count, sleepState.toneId, true); }
    if (wakeState.active && wakeState.time === hhmm) { lastTrig = hhmm; triggerTasbih("Alarme Réveil — Azkar obligatoire", wakeState.azId, wakeState.count, wakeState.toneId, true); }
    const rem = reminders.find((r) => r.time === hhmm);
    if (rem) { lastTrig = hhmm; triggerTasbih(rem.label, "", rem.count || 1, rem.toneId, rem.count > 0); }
    const pHit = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].find((p) => prayerNotify[p] && String(prayerTimes[p] || "").slice(0, 5) === hhmm);
    if (pHit) { lastTrig = hhmm; C.sendImmediateNotification(`Heure de prière : ${pHit}`, `${pHit} (${hhmm})`); triggerTasbih(`Prière : ${pHit}`, "", 1, "builtin:fajr", false); }
  }

  /* ---------- Hadiths Arabe + Français (API fawazahmed0/hadith-api) ---------- */
  let curHadiths = [];
  async function initHadiths() {
    try {
      const cols = await C.loadHadithCollections();
      $("hadithColSelect").innerHTML = cols.map((c) => `<option value="${c.key}" ${c.key === "nawawi" ? "selected" : ""}>${C.escapeHtml(c.name)}</option>`).join("");
      loadHadithCollection("nawawi");
    } catch (_) { $("hadithList").innerHTML = `<div class="info-box">Connectez-vous une fois pour charger les Hadiths API.</div>`; }
  }
  async function loadHadithCollection(col) {
    $("hadithMeta").textContent = "Chargement...";
    try {
      const { list } = await C.loadHadiths(col);
      curHadiths = list;
      $("hadithMeta").textContent = `${list.length} hadiths (${col})`;
      renderHadiths();
    } catch (_) { $("hadithMeta").textContent = "Échec chargement API."; }
  }
  function renderHadiths() {
    const q = ($("hadithSearch").value || "").trim().toLowerCase();
    const shown = curHadiths.filter((h) => !q || h.fr.toLowerCase().includes(q) || h.ar.includes(q));
    $("hadithList").innerHTML = shown.slice(0, 30).map((h) => `
      <div class="card">
        <div class="card-title"><span class="badge">Hadith #${h.num}</span></div>
        <div class="daily-verse-ar" style="font-size:20px;line-height:1.9;">${C.escapeHtml(h.ar)}</div>
        <p class="daily-verse-fr" style="text-align:left;margin-top:8px;">${C.escapeHtml(h.fr)}</p>
      </div>`).join("");
  }
  $("hadithLoadBtn").addEventListener("click", () => loadHadithCollection($("hadithColSelect").value));
  $("hadithSearch").addEventListener("input", renderHadiths);

  /* ---------- Salawat ---------- */
  $("salawatCount").textContent = String(salawatCount);
  $("salawatTapBtn").addEventListener("click", () => { salawatCount += 1; store.set("salawat_count", salawatCount); $("salawatCount").textContent = String(salawatCount); C.haptic("light"); });
  $("salawatResetBtn").addEventListener("click", () => { salawatCount = 0; store.set("salawat_count", 0); $("salawatCount").textContent = "0"; });
  $("salawatNextBtn").addEventListener("click", () => { if (!salawatList.length) return; salawatIdx = (salawatIdx + 1) % salawatList.length; $("salawatText").textContent = salawatList[salawatIdx].text; });

  /* ---------- Diagnostic Notifications / Arrière-plan ---------- */
  async function refreshDiag() {
    const bio = await C.detectBiometricCapability();
    const notif = "Notification" in window ? Notification.permission : "non supporté";
    $("diagBox").innerHTML = `
      <div class="prayer-row"><span>Notifications</span><strong style="color:${notif === "granted" ? "var(--ok)" : "var(--warn)"};">${notif}</strong></div>
      <div class="prayer-row"><span>Empreinte</span><strong style="color:${bio.type !== "none" ? "var(--ok)" : "var(--warn)"};">${bio.type}</strong></div>
      <div class="prayer-row"><span>Audios téléphone (IndexedDB)</span><strong>${phoneTones.length}</strong></div>
      <div class="prayer-row"><span>Sourates audio hors-ligne</span><strong>${offlineAudios.length}</strong></div>
      <div class="prayer-row"><span>Boost haut-parleur</span><strong>${boostPct}%</strong></div>`;
  }
  $("reqNotifBtn").addEventListener("click", async () => { const ok = await C.ensureNotificationPermission(); toast(ok ? "Notifications autorisées ✓" : "Permission refusée."); refreshDiag(); });
  $("testNotifBtn").addEventListener("click", async () => { const ok = await C.sendImmediateNotification("Kg-Réveil — Test", "Les rappels et alarmes sont actifs."); toast(ok ? "Notification envoyée ✓" : "Activez d'abord les notifications."); });
  $("keepAwakeBtn").addEventListener("click", async () => { const ok = await C.keepScreenAwake(true); toast(ok ? "Écran maintenu actif ✓" : "WakeLock indisponible."); });

  async function initSelects() {
    try {
      const surs = await C.loadSurahList();
      $("dlSurahSelect").innerHTML = surs.map((s) => `<option value="${s.number}">${s.number}. ${s.name}</option>`).join("");
    } catch (_) {}
    try {
      const recs = await C.loadReciters();
      $("dlReciterSelect").innerHTML = recs.map((r) => `<option value="${r.id}">${C.escapeHtml(r.name)}</option>`).join("");
    } catch (_) { $("dlReciterSelect").innerHTML = `<option value="ar.alafasy">Alafasy</option>`; }
  }

  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

  refreshTones();
  initSelects();
  loadAzkar();
  initHadiths();
  loadPrayerAuto();
  renderReminders();
  tickClock();
  setInterval(tickClock, 1000);
  refreshDiag();
})();
