/* =====================================================================
   KGCore v3.0 — Noyau 100 % API, IndexedDB, Audio Hors-ligne,
   Biométrie Hybride (NativeBiometric APK + WebAuthn PWA),
   Amplificateur Volume Max & Notifications Android (# Kele-GN #)
   ZERO mot, ZERO verset, ZERO hadith et ZERO azkar en dur dans le code.
   ===================================================================== */
(function (global) {
  "use strict";

  const APP_SIGNATURE = "# Kele-GN #";
  const AUDIO_CACHE = "kg-offline-audio-v1";
  const DB_NAME = "kg-suite-db-v1";

  const API = {
    surahList: "https://api.alquran.cloud/v1/surah",
    chaptersFr: "https://api.quran.com/api/v4/chapters?language=fr",
    surahEditions: (n) => `https://api.alquran.cloud/v1/surah/${n}/editions/quran-uthmani,fr.hamidullah`,
    wordByWord: (n) => `https://api.quran.com/api/v4/verses/by_chapter/${n}?language=fr&words=true&word_fields=text_uthmani,transliteration,translation`,
    reciters: "https://api.alquran.cloud/v1/edition/format/audio",
    surahAudio: (kbps, id, num) => `https://cdn.islamic.network/quran/audio-surah/${kbps}/${id}/${num}.mp3`,
    ayahAudio: (kbps, id, gNum) => `https://cdn.islamic.network/quran/audio/${kbps}/${id}/${gNum}.mp3`,
    wbwAudio: (rel) => `https://audio.qurancdn.com/${rel}`,
    hadithEditions: "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions.json",
    hadith: (lang, col) => `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${lang}-${col}.min.json`,
    adhkar: "https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json",
    prayers: (lat, lon, method = 3) => `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=${method}`,
    translate: (q, sl, tl) => `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(q)}`
  };

  /* ---------------- IndexedDB persistant (données + fichiers audio téléphone) ---------------- */
  let _dbPromise = null;
  function openDB() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve, reject) => {
      if (!global.indexedDB) return reject(new Error("IndexedDB indisponible"));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
        if (!db.objectStoreNames.contains("audio_blobs")) db.createObjectStore("audio_blobs");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return _dbPromise;
  }

  const db = {
    async get(key, storeName = "kv") {
      try {
        const d = await openDB();
        return new Promise((res, rej) => {
          const tx = d.transaction(storeName, "readonly").objectStore(storeName).get(key);
          tx.onsuccess = () => res(tx.result === undefined ? null : tx.result);
          tx.onerror = () => rej(tx.error);
        });
      } catch (_) { return null; }
    },
    async set(key, value, storeName = "kv") {
      try {
        const d = await openDB();
        return new Promise((res, rej) => {
          const tx = d.transaction(storeName, "readwrite").objectStore(storeName).put(value, key);
          tx.onsuccess = () => res(true);
          tx.onerror = () => rej(tx.error);
        });
      } catch (_) { return false; }
    },
    async del(key, storeName = "kv") {
      try {
        const d = await openDB();
        return new Promise((res) => {
          const tx = d.transaction(storeName, "readwrite").objectStore(storeName).delete(key);
          tx.onsuccess = () => res(true);
          tx.onerror = () => res(false);
        });
      } catch (_) { return false; }
    },
    async keys(storeName = "kv") {
      try {
        const d = await openDB();
        return new Promise((res) => {
          const tx = d.transaction(storeName, "readonly").objectStore(storeName).getAllKeys();
          tx.onsuccess = () => res(tx.result || []);
          tx.onerror = () => res([]);
        });
      } catch (_) { return []; }
    }
  };

  /* Stockage léger synchrone (réglages, scores, favoris) */
  function createStorage(prefix) {
    const mem = new Map();
    const k = (key) => `${prefix}_${key}`;
    return {
      get(key, fallback = null) {
        try {
          const raw = global.localStorage.getItem(k(key));
          return raw === null ? fallback : JSON.parse(raw);
        } catch (_) {
          return mem.has(k(key)) ? mem.get(k(key)) : fallback;
        }
      },
      set(key, val) {
        try { global.localStorage.setItem(k(key), JSON.stringify(val)); }
        catch (_) { mem.set(k(key), val); }
      },
      remove(key) {
        try { global.localStorage.removeItem(k(key)); }
        catch (_) { mem.delete(k(key)); }
      }
    };
  }

  /* ---------------- Fetch JSON avec cache IndexedDB automatique ---------------- */
  async function fetchCachedJson(cacheKey, url, { force = false, ttlMs = 0 } = {}) {
    if (!force) {
      const cached = await db.get(cacheKey);
      if (cached && (!ttlMs || Date.now() - (cached.ts || 0) < ttlMs)) {
        return { data: cached.data, fromCache: true };
      }
    }
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      await db.set(cacheKey, { ts: Date.now(), data });
      return { data, fromCache: false };
    } catch (err) {
      const fallback = await db.get(cacheKey);
      if (fallback) return { data: fallback.data, fromCache: true, stale: true };
      throw err;
    }
  }

  /* ---------------- Couche 100 % API ---------------- */
  async function loadSurahList(force = false) {
    const { data } = await fetchCachedJson("api_surah_list", API.surahList, { force, ttlMs: 30 * 86400000 });
    const raw = (data && data.data) || [];
    return raw.map((s) => ({
      number: s.number,
      name: s.englishName,
      arabic: s.name,
      revelation: s.revelationType === "Meccan" ? "Mecquoise" : "Médinoise",
      ayahs: s.numberOfAyahs
    }));
  }

  async function loadSurah(num, force = false) {
    const { data, fromCache } = await fetchCachedJson(`api_surah_${num}`, API.surahEditions(num), { force });
    const ar = data.data[0].ayahs;
    const fr = data.data[1].ayahs;
    const verses = ar.map((a, i) => ({
      num: a.numberInSurah,
      globalNum: a.number,
      ar: a.text,
      fr: fr[i] ? fr[i].text : ""
    }));
    // Enregistrer dans la liste des sourates disponibles hors-ligne
    const idx = (await db.get("offline_surah_index")) || [];
    if (!idx.includes(Number(num))) { idx.push(Number(num)); idx.sort((a, b) => a - b); await db.set("offline_surah_index", idx); }
    return { verses, meta: data.data[0], fromCache };
  }

  async function getOfflineSurahIndex() {
    return (await db.get("offline_surah_index")) || [];
  }

  async function loadWordsBySurah(num, force = false) {
    const { data } = await fetchCachedJson(`api_wbw_${num}`, API.wordByWord(num), { force });
    const out = [];
    for (const v of (data.verses || [])) {
      for (const w of (v.words || [])) {
        if (w.char_type_name !== "word") continue;
        out.push({
          verseKey: v.verse_key,
          surah: Number(num),
          text: w.text_uthmani || w.text,
          bare: stripTashkil(w.text_uthmani || w.text),
          tr: w.transliteration ? w.transliteration.text : "",
          en: w.translation ? w.translation.text : "",
          audioUrl: w.audio_url ? API.wbwAudio(w.audio_url) : ""
        });
      }
    }
    return out;
  }

  async function loadReciters(force = false) {
    const { data } = await fetchCachedJson("api_reciters", API.reciters, { force, ttlMs: 30 * 86400000 });
    const raw = ((data && data.data) || []).filter((e) => e.language === "ar" && e.type === "versebyverse");
    const seen = new Set();
    const unique = [];
    for (const e of raw) {
      const name = e.englishName || e.name;
      const key = `${name}`.toLowerCase();
      if (seen.has(key) || seen.has(e.identifier)) continue;
      seen.add(key); seen.add(e.identifier);
      unique.push({ id: e.identifier, name, kbps: 128 });
    }
    return unique;
  }

  async function loadHadithCollections(force = false) {
    const { data } = await fetchCachedJson("api_hadith_editions", API.hadithEditions, { force, ttlMs: 30 * 86400000 });
    return Object.entries(data || {})
      .filter(([, v]) => (v.collection || []).some((e) => e.language === "French") && (v.collection || []).some((e) => e.language === "Arabic"))
      .map(([key, v]) => ({ key, name: v.name || key }));
  }

  async function loadHadiths(collection = "nawawi", force = false) {
    const [frRes, arRes] = await Promise.all([
      fetchCachedJson(`api_hadith_fra_${collection}`, API.hadith("fra", collection), { force, ttlMs: 30 * 86400000 }),
      fetchCachedJson(`api_hadith_ara_${collection}`, API.hadith("ara", collection), { force, ttlMs: 30 * 86400000 })
    ]);
    const arMap = new Map();
    for (const h of (arRes.data.hadiths || [])) arMap.set(h.hadithnumber, h.text || "");
    const list = (frRes.data.hadiths || []).map((h) => ({
      num: h.hadithnumber,
      fr: h.text || "",
      ar: arMap.get(h.hadithnumber) || "",
      collection
    }));
    return { list, meta: frRes.data.metadata || {} };
  }

  async function loadAdhkar(force = false) {
    const { data } = await fetchCachedJson("api_adhkar_all", API.adhkar, { force, ttlMs: 30 * 86400000 });
    return Array.isArray(data) ? data : [];
  }

  async function translateText(text, sl = "fr", tl = "ar") {
    const clean = String(text || "").trim();
    if (!clean) return "";
    const key = `tr_${sl}_${tl}_${clean}`;
    const cached = await db.get(key);
    if (cached) return cached;
    try {
      const res = await fetch(API.translate(clean, sl, tl));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const out = (json && json[0] ? json[0].map((part) => part[0]).join("") : "") || "";
      if (out) await db.set(key, out);
      return out;
    } catch (_) {
      throw new Error("Traduction API indisponible (hors-ligne ou limite atteinte).");
    }
  }

  async function loadPrayers(lat, lon, method = 3) {
    const dayKey = new Date().toISOString().slice(0, 10);
    const { data } = await fetchCachedJson(`api_prayers_${dayKey}_${lat.toFixed(2)}_${lon.toFixed(2)}`, API.prayers(lat, lon, method), { ttlMs: 8 * 3600000 });
    return data.data;
  }

  /* ---------------- Téléchargement Audio Hors-Ligne (Cache API) ---------------- */
  async function downloadSurahAudioOffline(surahNum, reciterId = "ar.alafasy", kbps = 128, onProgress) {
    const url = API.surahAudio(kbps, reciterId, surahNum);
    if (!("caches" in global)) throw new Error("Cache API non supportée.");
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const total = Number(res.headers.get("content-length")) || 0;
    const reader = res.body && res.body.getReader ? res.body.getReader() : null;
    let blob;
    if (reader && total) {
      const chunks = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (onProgress) onProgress(Math.min(99, Math.round((received / total) * 100)));
      }
      blob = new Blob(chunks, { type: "audio/mpeg" });
    } else {
      blob = await res.blob();
    }
    const cache = await caches.open(AUDIO_CACHE);
    await cache.put(url, new Response(blob, { headers: { "Content-Type": "audio/mpeg" } }));
    const idx = (await db.get("offline_audio_index")) || [];
    const entry = `${reciterId}:${surahNum}`;
    if (!idx.includes(entry)) { idx.push(entry); await db.set("offline_audio_index", idx); }
    if (onProgress) onProgress(100);
    return url;
  }

  async function getOfflineAudioIndex() {
    return (await db.get("offline_audio_index")) || [];
  }

  async function getPlayableAudioUrl(url) {
    if ("caches" in global) {
      try {
        const cache = await caches.open(AUDIO_CACHE);
        const hit = await cache.match(url);
        if (hit) {
          const b = await hit.blob();
          return URL.createObjectURL(b);
        }
      } catch (_) {}
    }
    return url;
  }

  /* ---------------- Normalisation arabe, Levenshtein & SRS ---------------- */
  function stripTashkil(text) {
    return String(text || "").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").replace(/\u0640/g, "");
  }
  function normalizeArabic(text, strict = false) {
    let s = String(text || "").trim();
    if (!strict) s = stripTashkil(s);
    return s.replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[^\u0600-\u06FF\s]/g, "").replace(/\s+/g, " ").trim();
  }
  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return dp[m][n];
  }
  function textSimilarity(a, b) {
    const na = normalizeArabic(a), nb = normalizeArabic(b);
    if (!na && !nb) return 1;
    if (!na || !nb) return 0;
    return Math.max(0, 1 - levenshtein(na, nb) / Math.max(na.length, nb.length));
  }
  function nextSrs(entry, quality) {
    const cur = entry || { ease: 2.5, intervalDays: 1, reps: 0, misses: 0 };
    if (quality < 3) return { ease: Math.max(1.3, +(cur.ease - 0.2).toFixed(2)), intervalDays: 1, reps: 0, misses: (cur.misses || 0) + 1, nextAt: Date.now() + 86400000 };
    const reps = (cur.reps || 0) + 1;
    const intervalDays = reps === 1 ? 1 : reps === 2 ? 3 : Math.round((cur.intervalDays || 1) * cur.ease);
    return { ease: Math.max(1.3, +(cur.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2)), intervalDays, reps, misses: cur.misses || 0, nextAt: Date.now() + intervalDays * 86400000 };
  }

  /* ---------------- Audio Boost Engine (GainNode 100% → 250% + Limiter) ---------------- */
  let _boostCtx = null, _boostGain = null, _boostNodes = new WeakMap();
  function attachVolumeBoost(audioEl, boostPct = 100) {
    try {
      if (!_boostCtx) _boostCtx = new (global.AudioContext || global.webkitAudioContext)();
      if (_boostCtx.state === "suspended") _boostCtx.resume().catch(() => {});
      let pair = _boostNodes.get(audioEl);
      if (!pair) {
        const src = _boostCtx.createMediaElementSource(audioEl);
        const gain = _boostCtx.createGain();
        const comp = _boostCtx.createDynamicsCompressor();
        comp.threshold.value = -3; comp.knee.value = 12; comp.ratio.value = 12;
        src.connect(gain); gain.connect(comp); comp.connect(_boostCtx.destination);
        pair = { gain, comp };
        _boostNodes.set(audioEl, pair);
      }
      _boostGain = pair.gain;
      pair.gain.gain.value = Math.max(0, Math.min(3, boostPct / 100));
      audioEl.volume = 1;
      return true;
    } catch (_) {
      audioEl.volume = Math.min(1, boostPct / 100);
      return false;
    }
  }

  /* ---------------- Pont natif Capacitor 6 & Notifications ---------------- */
  function capPlugin(name) {
    try {
      const c = global.Capacitor;
      if (c && c.Plugins && c.Plugins[name]) return c.Plugins[name];
      if (c && c[name]) return c[name];
    } catch (_) {}
    return null;
  }

  function haptic(level = "light") {
    const H = capPlugin("Haptics");
    if (H && typeof H.impact === "function") {
      H.impact({ style: level === "heavy" ? "HEAVY" : level === "medium" ? "MEDIUM" : "LIGHT" }).catch(() => {});
      return;
    }
    if (navigator.vibrate) navigator.vibrate(level === "heavy" ? 50 : level === "medium" ? 26 : 14);
  }

  async function ensureNotificationPermission() {
    const LN = capPlugin("LocalNotifications");
    if (LN && typeof LN.requestPermissions === "function") {
      try {
        const res = await LN.requestPermissions();
        if (typeof LN.createChannel === "function") {
          await LN.createChannel({
            id: "kg-alarms-max",
            name: "Alarmes & Rappels Kg (Priorité Maximale)",
            description: "Alarmes Sommeil/Réveil avec Azkar et rappels de prière",
            importance: 5,
            visibility: 1,
            vibration: true,
            lights: true
          }).catch(() => {});
        }
        return res.display === "granted";
      } catch (_) {}
    }
    if ("Notification" in global) {
      if (Notification.permission === "granted") return true;
      if (Notification.permission !== "denied") {
        const p = await Notification.requestPermission();
        return p === "granted";
      }
    }
    return false;
  }

  async function sendImmediateNotification(title, body) {
    const LN = capPlugin("LocalNotifications");
    if (LN && typeof LN.schedule === "function") {
      await LN.schedule({
        notifications: [{ id: Math.floor(Date.now() % 2e9), title, body, channelId: "kg-alarms-max", schedule: { at: new Date(Date.now() + 500), allowWhileIdle: true } }]
      }).catch(() => {});
      return true;
    }
    if ("Notification" in global && Notification.permission === "granted") {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        const reg = await navigator.serviceWorker.ready.catch(() => null);
        if (reg && reg.showNotification) {
          reg.showNotification(title, { body, icon: "./icon.png", badge: "./icon.png", vibrate: [300, 150, 300], requireInteraction: true, tag: "kg-alert" });
          return true;
        }
      }
      new Notification(title, { body, icon: "./icon.png" });
      return true;
    }
    return false;
  }

  function scheduleNativeAlarm(id, title, body, atDate, repeats = false, extra = {}) {
    const LN = capPlugin("LocalNotifications");
    if (!LN || typeof LN.schedule !== "function") return;
    const schedule = repeats
      ? { on: { hour: atDate.getHours(), minute: atDate.getMinutes() }, allowWhileIdle: true }
      : { at: atDate, allowWhileIdle: true };
    LN.schedule({
      notifications: [{ id: Number(id) || Math.floor(Math.random() * 1e6), title, body, channelId: "kg-alarms-max", schedule, extra }]
    }).catch(() => {});
  }

  function cancelNativeAlarm(id) {
    const LN = capPlugin("LocalNotifications");
    if (!LN || typeof LN.cancel !== "function") return;
    LN.cancel({ notifications: [{ id: Number(id) }] }).catch(() => {});
  }

  async function keepScreenAwake(enabled = true) {
    const KA = capPlugin("KeepAwake");
    if (KA) {
      try { if (enabled) await KA.keepAwake(); else await KA.allowSleep(); return true; } catch (_) {}
    }
    if ("wakeLock" in navigator && enabled) {
      try { await navigator.wakeLock.request("screen"); return true; } catch (_) {}
    }
    return false;
  }

  function initCapacitor() {
    const Splash = capPlugin("SplashScreen");
    if (Splash && typeof Splash.hide === "function") Splash.hide().catch(() => {});
    ensureNotificationPermission().catch(() => {});
  }

  /* ---------------- Biométrie Hybride v3 (NativeBiometric APK + WebAuthn PWA) ---------------- */
  async function detectBiometricCapability() {
    const NativeBio = capPlugin("NativeBiometric");
    if (NativeBio && typeof NativeBio.verifyIdentity === "function") {
      try {
        const av = await NativeBio.isAvailable();
        if (av && av.isAvailable) return { type: "native", label: "APK NativeBiometric (Empreinte active ✓)", plugin: NativeBio };
        return { type: "none", label: "NativeBiometric détecté mais aucune empreinte enregistrée sur l'appareil." };
      } catch (e) {
        return { type: "none", label: `Erreur NativeBiometric : ${e && e.message ? e.message : "indisponible"}` };
      }
    }
    if (global.PublicKeyCredential && typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === "function" && global.isSecureContext) {
      try {
        const ok = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (ok) return { type: "webauthn", label: "WebAuthn Navigateur (Empreinte / Biométrie locale ✓)" };
      } catch (_) {}
    }
    return { type: "none", label: global.isSecureContext ? "Capteur biométrique indisponible sur cet appareil (code PIN actif)." : "Contexte non HTTPS : ouvrez en HTTPS ou APK Android pour l'empreinte." };
  }

  function bufToB64(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))); }
  function b64ToBuf(str) { return Uint8Array.from(atob(str), (c) => c.charCodeAt(0)); }

  async function registerWebAuthn(appName, store) {
    const challenge = new Uint8Array(32); crypto.getRandomValues(challenge);
    const userId = new Uint8Array(16); crypto.getRandomValues(userId);
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: appName },
        user: { id: userId, name: `${appName.toLowerCase()}@kelegn`, displayName: appName },
        pubKeyCredParams: [{ alg: -7, type: "public-key" }, { alg: -257, type: "public-key" }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
        timeout: 60000
      }
    });
    if (cred && cred.rawId) {
      store.set("webauthn_cred_id", bufToB64(cred.rawId));
      return true;
    }
    return false;
  }

  async function verifyWebAuthn(store) {
    const credId = store.get("webauthn_cred_id", null);
    if (!credId) throw new Error("Aucune empreinte enregistrée — cliquez sur Tester/Enregistrer.");
    const challenge = new Uint8Array(32); crypto.getRandomValues(challenge);
    await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [{ id: b64ToBuf(credId), type: "public-key" }],
        userVerification: "required",
        timeout: 60000
      }
    });
    return true;
  }

  async function verifyBiometricNow({ store, appName }) {
    const cap = await detectBiometricCapability();
    if (cap.type === "native") {
      await cap.plugin.verifyIdentity({
        reason: `Déverrouiller ${appName}`,
        title: "Empreinte digitale",
        subtitle: APP_SIGNATURE,
        description: "Confirmez votre identité pour accéder à l'application",
        useFallback: true,
        maxAttempts: 5
      });
      return { ok: true, mode: "native" };
    }
    if (cap.type === "webauthn") {
      if (!store.get("webauthn_cred_id")) await registerWebAuthn(appName, store);
      else await verifyWebAuthn(store);
      return { ok: true, mode: "webauthn" };
    }
    throw new Error(cap.label);
  }

  async function sha256(text) {
    if (global.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24); }
    return ("00000000" + (h >>> 0).toString(16)).slice(-8);
  }

  function generateUniqueResetCode(prefix = "KG") {
    const bytes = new Uint8Array(6);
    if (global.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
    const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    return `${prefix}-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
  }

  function mountSecurityModule({ store, codePrefix, appName, toast }) {
    let cfg = store.get("security", { enabled: false, mode: "pin", pinHash: "", resetHash: "" });
    const $ = (id) => document.getElementById(id);

    async function refreshDiag() {
      const diag = $("bioDiagLabel");
      if (!diag) return;
      const cap = await detectBiometricCapability();
      diag.textContent = cap.label;
      diag.style.color = cap.type === "none" ? "var(--warn)" : "var(--ok)";
    }

    function syncUI() {
      if (!$("secStatusBadge")) return;
      $("secStatusBadge").textContent = cfg.enabled ? "Activé" : "Désactivé";
      $("secStatusBadge").className = "badge " + (cfg.enabled ? "badge-ok" : "");
      $("secLockNowBtn").classList.toggle("hidden", !cfg.enabled);
      $("secDisableBtn").classList.toggle("hidden", !cfg.enabled);
      $("unlockBioBtn").classList.toggle("hidden", !(cfg.enabled && cfg.mode === "biometric"));
      refreshDiag();
    }

    $("secEnableBtn").addEventListener("click", async () => {
      const pin = $("secPinInput").value.trim();
      if (pin.length < 4) return toast("Mot de passe : minimum 4 caractères.");
      const mode = $("secModeSelect").value;
      if (mode === "biometric") {
        const cap = await detectBiometricCapability();
        if (cap.type === "webauthn") {
          try { await registerWebAuthn(appName, store); toast("Empreinte WebAuthn enregistrée ✓"); }
          catch (e) { toast(`Empreinte non enregistrée (${e.message}) — code PIN actif.`); }
        } else if (cap.type === "none") {
          toast(cap.label);
        }
      }
      const resetCode = generateUniqueResetCode(codePrefix);
      cfg = { enabled: true, mode, pinHash: await sha256(pin), resetHash: await sha256(resetCode) };
      store.set("security", cfg);
      $("secPinInput").value = "";
      syncUI();
      $("resetCodeValue").textContent = resetCode;
      $("confirmResetCodeCheck").checked = false;
      $("closeResetCodeModalBtn").disabled = true;
      $("resetCodeModal").classList.remove("hidden");
    });

    const testBtn = $("secTestBioBtn");
    if (testBtn) {
      testBtn.addEventListener("click", async () => {
        try {
          const r = await verifyBiometricNow({ store, appName });
          toast(`Empreinte vérifiée avec succès (${r.mode}) ✓`);
        } catch (e) {
          toast(`Échec empreinte : ${e.message || "annulé"}`);
        }
      });
    }

    $("confirmResetCodeCheck").addEventListener("change", (e) => { $("closeResetCodeModalBtn").disabled = !e.target.checked; });
    $("copyResetCodeBtn").addEventListener("click", () => {
      if (navigator.clipboard) navigator.clipboard.writeText($("resetCodeValue").textContent).catch(() => {});
      toast("Code unique copié ✓");
    });
    $("closeResetCodeModalBtn").addEventListener("click", () => {
      $("resetCodeModal").classList.add("hidden");
      $("resetCodeValue").textContent = "";
      toast("Protection activée ✓");
    });
    $("secLockNowBtn").addEventListener("click", () => $("lockOverlay").classList.remove("hidden"));
    $("secDisableBtn").addEventListener("click", () => {
      cfg = { enabled: false, mode: "pin", pinHash: "", resetHash: "" };
      store.set("security", cfg); syncUI(); toast("Verrouillage désactivé.");
    });
    $("unlockBtn").addEventListener("click", async () => {
      if ((await sha256($("unlockPinInput").value.trim())) === cfg.pinHash) {
        $("lockOverlay").classList.add("hidden"); $("unlockPinInput").value = ""; $("unlockError").textContent = "";
      } else $("unlockError").textContent = "Mot de passe incorrect.";
    });
    $("forgotPinBtn").addEventListener("click", () => { $("resetRecoveryBox").classList.toggle("hidden"); $("unlockError").textContent = ""; });
    $("confirmRecoveryBtn").addEventListener("click", async () => {
      const code = $("unlockResetCodeInput").value.trim().toUpperCase();
      if ((await sha256(code)) === cfg.resetHash) {
        cfg.enabled = false; store.set("security", cfg);
        $("lockOverlay").classList.add("hidden"); $("resetRecoveryBox").classList.add("hidden");
        $("unlockResetCodeInput").value = ""; syncUI(); toast("Accès réinitialisé ✓");
      } else $("unlockError").textContent = "Code unique invalide.";
    });
    $("unlockBioBtn").addEventListener("click", async () => {
      try {
        await verifyBiometricNow({ store, appName });
        $("lockOverlay").classList.add("hidden"); $("unlockPinInput").value = ""; $("unlockError").textContent = "";
      } catch (e) {
        $("unlockError").textContent = e.message || "Empreinte non reconnue.";
      }
    });

    syncUI();
    if (cfg.enabled) $("lockOverlay").classList.remove("hidden");
  }

  /* ---------------- UI Helpers ---------------- */
  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function makeToaster(elId) {
    let t = null;
    return (msg) => {
      const el = document.getElementById(elId);
      if (!el) return;
      el.textContent = msg; el.classList.remove("hidden");
      clearTimeout(t); t = setTimeout(() => el.classList.add("hidden"), 2700);
    };
  }
  function mountComfort(store, toast) {
    let size = Math.min(44, Math.max(18, Number(store.get("ar_size", 27)) || 27));
    let theme = store.get("theme", "emerald");
    function apply() {
      document.documentElement.style.setProperty("--arabic-size", `${size}px`);
      document.body.dataset.theme = theme;
      document.querySelectorAll("[data-theme-opt]").forEach((b) => b.classList.toggle("active", b.dataset.themeOpt === theme));
    }
    document.querySelectorAll("[data-font-minus]").forEach((b) => b.addEventListener("click", () => { size = Math.max(18, size - 2); store.set("ar_size", size); apply(); toast(`Taille arabe : ${size}px`); }));
    document.querySelectorAll("[data-font-plus]").forEach((b) => b.addEventListener("click", () => { size = Math.min(44, size + 2); store.set("ar_size", size); apply(); toast(`Taille arabe : ${size}px`); }));
    document.querySelectorAll("[data-theme-opt]").forEach((b) => b.addEventListener("click", () => { theme = b.dataset.themeOpt; store.set("theme", theme); apply(); }));
    apply();
  }
  function mountDrawer(titles) {
    const drawer = document.getElementById("drawer");
    const backdrop = document.getElementById("drawerBackdrop");
    const open = () => { drawer.classList.add("open"); backdrop.classList.remove("hidden"); };
    const close = () => { drawer.classList.remove("open"); backdrop.classList.add("hidden"); };
    function switchView(view) {
      document.querySelectorAll(".view").forEach((v) => v.classList.toggle("hidden", v.id !== `view-${view}`));
      document.querySelectorAll("#drawerNav .nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
      const sub = document.getElementById("headerSubtitle");
      if (sub && titles[view]) sub.textContent = titles[view];
      close(); window.scrollTo({ top: 0, behavior: "smooth" });
    }
    document.getElementById("menuOpenBtn").addEventListener("click", open);
    const ho = document.getElementById("homeOpenMenuBtn"); if (ho) ho.addEventListener("click", open);
    document.getElementById("menuCloseBtn").addEventListener("click", close);
    backdrop.addEventListener("click", close);
    document.getElementById("drawerNav").addEventListener("click", (e) => { const b = e.target.closest("[data-view]"); if (b) switchView(b.dataset.view); });
    return { switchView, open, close };
  }

  /* Export / Import JSON complet d'une app */
  function exportJsonFile(filename, data) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  global.KGCore = {
    APP_SIGNATURE, AUDIO_CACHE, API, db, createStorage,
    fetchCachedJson, loadSurahList, loadSurah, getOfflineSurahIndex,
    loadWordsBySurah, loadReciters, loadHadithCollections, loadHadiths,
    loadAdhkar, translateText, loadPrayers,
    downloadSurahAudioOffline, getOfflineAudioIndex, getPlayableAudioUrl,
    stripTashkil, normalizeArabic, levenshtein, textSimilarity, nextSrs,
    attachVolumeBoost, capPlugin, haptic, ensureNotificationPermission,
    sendImmediateNotification, scheduleNativeAlarm, cancelNativeAlarm,
    keepScreenAwake, initCapacitor, detectBiometricCapability,
    verifyBiometricNow, mountSecurityModule, escapeHtml, makeToaster,
    mountComfort, mountDrawer, exportJsonFile
  };
})(window);
