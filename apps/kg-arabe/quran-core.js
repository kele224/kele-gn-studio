/* =====================================================================
   KGCore — Noyau partagé des 3 applications Kg (# Kele-GN #)
   - 114 sourates / 6 236 versets exacts + sourates intégrées hors-ligne
   - API AlQuran Cloud + CDN audio Tajwid + cache local TTL
   - Normalisation arabe, distance de Levenshtein, similarité Mutashabihat
   - Planificateur SRS (répétition espacée)
   - Sécurité biométrie NativeBiometric + code de réinitialisation UNIQUE
   - Pont natif Capacitor 6 avec repli Web sans erreur
   ===================================================================== */
(function (global) {
  "use strict";

  const APP_SIGNATURE = "# Kele-GN #";

  const SURAHS = [
    [1,"Al-Fatiha","الفاتحة","M",7],[2,"Al-Baqara","البقرة","D",286],[3,"Al-Imran","آل عمران","D",200],[4,"An-Nisa","النساء","D",176],
    [5,"Al-Ma'ida","المائدة","D",120],[6,"Al-An'am","الأنعام","M",165],[7,"Al-A'raf","الأعراف","M",206],[8,"Al-Anfal","الأنفال","D",75],
    [9,"At-Tawba","التوبة","D",129],[10,"Yunus","يونس","M",109],[11,"Hud","هود","M",123],[12,"Yusuf","يوسف","M",111],
    [13,"Ar-Ra'd","الرعد","D",43],[14,"Ibrahim","إبراهيم","M",52],[15,"Al-Hijr","الحجر","M",99],[16,"An-Nahl","النحل","M",128],
    [17,"Al-Isra","الإسراء","M",111],[18,"Al-Kahf","الكهف","M",110],[19,"Maryam","مريم","M",98],[20,"Ta-Ha","طه","M",135],
    [21,"Al-Anbiya","الأنبياء","M",112],[22,"Al-Hajj","الحج","D",78],[23,"Al-Mu'minun","المؤمنون","M",118],[24,"An-Nur","النور","D",64],
    [25,"Al-Furqan","الفرقان","M",77],[26,"Ash-Shu'ara","الشعراء","M",227],[27,"An-Naml","النمل","M",93],[28,"Al-Qasas","القصص","M",88],
    [29,"Al-Ankabut","العنكبوت","M",69],[30,"Ar-Rum","الروم","M",60],[31,"Luqman","لقمان","M",34],[32,"As-Sajda","السجدة","M",30],
    [33,"Al-Ahzab","الأحزاب","D",73],[34,"Saba","سبأ","M",54],[35,"Fatir","فاطر","M",45],[36,"Ya-Sin","يس","M",83],
    [37,"As-Saffat","الصافات","M",182],[38,"Sad","ص","M",88],[39,"Az-Zumar","الزمر","M",75],[40,"Ghafir","غافر","M",85],
    [41,"Fussilat","فصلت","M",54],[42,"Ash-Shura","الشورى","M",53],[43,"Az-Zukhruf","الزخرف","M",89],[44,"Ad-Dukhan","الدخان","M",59],
    [45,"Al-Jathiya","الجاثية","M",37],[46,"Al-Ahqaf","الأحقاف","M",35],[47,"Muhammad","محمد","D",38],[48,"Al-Fath","الفتح","D",29],
    [49,"Al-Hujurat","الحجرات","D",18],[50,"Qaf","ق","M",45],[51,"Adh-Dhariyat","الذاريات","M",60],[52,"At-Tur","الطور","M",49],
    [53,"An-Najm","النجم","M",62],[54,"Al-Qamar","القمر","M",55],[55,"Ar-Rahman","الرحمن","D",78],[56,"Al-Waqi'a","الواقعة","M",96],
    [57,"Al-Hadid","الحديد","D",29],[58,"Al-Mujadila","المجادلة","D",22],[59,"Al-Hashr","الحشر","D",24],[60,"Al-Mumtahana","الممتحنة","D",13],
    [61,"As-Saff","الصف","D",14],[62,"Al-Jumu'a","الجمعة","D",11],[63,"Al-Munafiqun","المنافقون","D",11],[64,"At-Taghabun","التغابن","D",18],
    [65,"At-Talaq","الطلاق","D",12],[66,"At-Tahrim","التحريم","D",12],[67,"Al-Mulk","الملك","M",30],[68,"Al-Qalam","القلم","M",52],
    [69,"Al-Haqqa","الحاقة","M",52],[70,"Al-Ma'arij","المعارج","M",44],[71,"Nuh","نوح","M",28],[72,"Al-Jinn","الجن","M",28],
    [73,"Al-Muzzammil","المزمل","M",20],[74,"Al-Muddathir","المدثر","M",56],[75,"Al-Qiyama","القيامة","M",40],[76,"Al-Insan","الإنسان","D",31],
    [77,"Al-Mursalat","المرسلات","M",50],[78,"An-Naba","النبأ","M",40],[79,"An-Nazi'at","النازعات","M",46],[80,"Abasa","عبس","M",42],
    [81,"At-Takwir","التكوير","M",29],[82,"Al-Infitar","الانفطار","M",19],[83,"Al-Mutaffifin","المطففين","M",36],[84,"Al-Inshiqaq","الانشقاق","M",25],
    [85,"Al-Buruj","البروج","M",22],[86,"At-Tariq","الطارق","M",17],[87,"Al-A'la","الأعلى","M",19],[88,"Al-Ghashiya","الغاشية","M",26],
    [89,"Al-Fajr","الفجر","M",30],[90,"Al-Balad","البلد","M",20],[91,"Ash-Shams","الشمس","M",15],[92,"Al-Layl","الليل","M",21],
    [93,"Ad-Duha","الضحى","M",11],[94,"Ash-Sharh","الشرح","M",8],[95,"At-Tin","التين","M",8],[96,"Al-Alaq","العلق","M",19],
    [97,"Al-Qadr","القدر","M",5],[98,"Al-Bayyina","البينة","D",8],[99,"Az-Zalzala","الزلزلة","D",8],[100,"Al-Adiyat","العاديات","M",11],
    [101,"Al-Qari'a","القارعة","M",11],[102,"At-Takathur","التكاثر","M",8],[103,"Al-Asr","العصر","M",3],[104,"Al-Humaza","الهمزة","M",9],
    [105,"Al-Fil","الفيل","M",5],[106,"Quraysh","قريش","M",4],[107,"Al-Ma'un","الماعون","M",7],[108,"Al-Kawthar","الكوثر","M",3],
    [109,"Al-Kafirun","الكافرون","M",6],[110,"An-Nasr","النصر","D",3],[111,"Al-Masad","المسد","M",5],[112,"Al-Ikhlas","الإخلاص","M",4],
    [113,"Al-Falaq","الفلق","M",5],[114,"An-Nas","الناس","M",6]
  ].map((s) => ({
    number: s[0], name: s[1], arabic: s[2],
    revelation: s[3] === "M" ? "Mecquoise" : "Médinoise",
    ayahs: s[4]
  }));

  const RECITERS = [
    { id: "ar.alafasy", name: "Mishary Rashid Alafasy (Murattal)", kbps: 128 },
    { id: "ar.husary", name: "Mahmoud Khalil Al-Husary (Tajwid)", kbps: 128 },
    { id: "ar.minshawi", name: "Muhammad Siddiq Al-Minshawi", kbps: 128 },
    { id: "ar.minshawimujawwad", name: "Al-Minshawi (Mujawwad — Tajwid)", kbps: 64 },
    { id: "ar.sudais", name: "Abdur-Rahman As-Sudais", kbps: 192 },
    { id: "ar.shuraim", name: "Saud Al-Shuraim", kbps: 128 },
    { id: "ar.abdulbasit", name: "Abdul Basit (Murattal)", kbps: 192 },
    { id: "ar.abdulbasitmujawwad", name: "Abdul Basit (Mujawwad — Tajwid)", kbps: 192 },
    { id: "ar.hudhaify", name: "Ali Al-Hudhaify", kbps: 128 },
    { id: "ar.ajamy", name: "Ahmed ibn Ali Al-Ajamy", kbps: 128 }
  ];

  /* Corpus pré-embarqué pour fonctionnement 100 % hors-ligne immédiat */
  const BUILTIN_SURAHS = {
    1: [
      ["بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux."],
      ["الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", "Louange à Allah, Seigneur de l'univers."],
      ["الرَّحْمَٰنِ الرَّحِيمِ", "Le Tout Miséricordieux, le Très Miséricordieux,"],
      ["مَالِكِ يَوْمِ الدِّينِ", "Maître du Jour de la rétribution."],
      ["إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "C'est Toi seul que nous adorons, et c'est Toi seul dont nous implorons secours."],
      ["اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ", "Guide-nous dans le droit chemin,"],
      ["صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ", "le chemin de ceux que Tu as comblés de faveurs, non pas de ceux qui ont encouru Ta colère, ni des égarés."]
    ],
    103: [
      ["وَالْعَصْرِ", "Par le Temps !"],
      ["إِنَّ الْإِنسَانَ لَفِي خُسْرٍ", "L'homme est certes en perdition,"],
      ["إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ", "sauf ceux qui croient et accomplissent les bonnes œuvres, s'enjoignent la vérité et l'endurance."]
    ],
    108: [
      ["إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ", "Nous t'avons certes accordé l'Abondance (Al-Kawthar)."],
      ["فَصَلِّ لِرَبِّكَ وَانْحَرْ", "Accomplis la Salat pour ton Seigneur et sacrifie."],
      ["إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ", "Celui qui te hait sera certes sans postérité."]
    ],
    109: [
      ["قُلْ يَا أَيُّهَا الْكَافِرُونَ", "Dis : Ô vous les infidèles !"],
      ["لَا أَعْبُدُ مَا تَعْبُدُونَ", "Je n'adore pas ce que vous adorez,"],
      ["وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ", "et vous n'êtes pas adorateurs de ce que j'adore."],
      ["وَلَا أَنَا عَابِدٌ مَّا عَبَدتُّمْ", "Je ne suis pas adorateur de ce que vous adorez,"],
      ["وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ", "et vous n'êtes pas adorateurs de ce que j'adore."],
      ["لَكُمْ دِينُكُمْ وَلِيَ دِينِ", "À vous votre religion, et à moi ma religion."]
    ],
    110: [
      ["إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ", "Lorsque vient le secours d'Allah ainsi que la victoire,"],
      ["وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا", "et que tu vois les gens entrer en foule dans la religion d'Allah,"],
      ["فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ ۚ إِنَّهُ كَانَ تَوَّابًا", "célèbre la gloire de ton Seigneur et implore Son pardon."]
    ],
    111: [
      ["تَبَّتْ يَدَا أَبِي لَهَبٍ وَتَبَّ", "Que périssent les deux mains d'Abu Lahab et que lui-même périsse."],
      ["مَا أَغْنَىٰ عَنْهُ مَالُهُ وَمَا كَسَبَ", "Sa fortune ne lui sert à rien, ni ce qu'il a acquis."],
      ["سَيَصْلَىٰ نَارًا ذَاتَ لَهَبٍ", "Il sera brûlé dans un Feu plein de flammes,"],
      ["وَامْرَأَتُهُ حَمَّالَةَ الْحَطَبِ", "de même que sa femme, la porteuse de bois,"],
      ["فِي جِيدِهَا حَبْلٌ مِّن مَّسَدٍ", "à son cou, une corde de fibres."]
    ],
    112: [
      ["قُلْ هُوَ اللَّهُ أَحَدٌ", "Dis : Il est Allah, Unique."],
      ["اللَّهُ الصَّمَدُ", "Allah, Le Seul à être imploré."],
      ["لَمْ يَلِدْ وَلَمْ يُولَدْ", "Il n'a jamais engendré, n'a pas été engendré non plus."],
      ["وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", "Et nul n'est égal à Lui."]
    ],
    113: [
      ["قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", "Dis : Je cherche protection auprès du Seigneur de l'aube naissante,"],
      ["مِن شَرِّ مَا خَلَقَ", "contre le mal des êtres qu'Il a créés,"],
      ["وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ", "contre le mal de l'obscurité quand elle s'approfondit,"],
      ["وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ", "contre le mal de celles qui soufflent sur les nœuds,"],
      ["وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", "et contre le mal de l'envieux quand il envie."]
    ],
    114: [
      ["قُلْ أَعُوذُ بِرَبِّ النَّاسِ", "Dis : Je cherche protection auprès du Seigneur des hommes,"],
      ["مَلِكِ النَّاسِ", "Le Souverain des hommes,"],
      ["إِلَٰهِ النَّاسِ", "Dieu des hommes,"],
      ["مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ", "contre le mal du mauvais conseiller, furtif,"],
      ["الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ", "qui souffle le mal dans les poitrines des hommes,"],
      ["مِنَ الْجِنَّةِ وَالنَّاسِ", "qu'il soit un djinn ou un être humain."]
    ]
  };

  /* Stockage sécurisé (aucune erreur en iframe sandboxée) */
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

  /* Normalisation arabe pour scoring (sans altérer l'affichage canonique) */
  function stripTashkil(text) {
    return String(text || "")
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
      .replace(/\u0640/g, "");
  }

  function normalizeArabic(text, strictTashkil = false) {
    let s = String(text || "").trim();
    if (!strictTashkil) s = stripTashkil(s);
    return s
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/[^\u0600-\u06FF\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* Distance de Levenshtein & similarité normalisée [0..1] */
  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function textSimilarity(a, b) {
    const na = normalizeArabic(a);
    const nb = normalizeArabic(b);
    if (!na && !nb) return 1;
    if (!na || !nb) return 0;
    const maxLen = Math.max(na.length, nb.length);
    return Math.max(0, 1 - levenshtein(na, nb) / maxLen);
  }

  /* Planificateur SRS simplifié (SM-2) */
  function nextSrs(entry, quality) {
    const cur = entry || { ease: 2.5, intervalDays: 1, reps: 0, misses: 0 };
    if (quality < 3) {
      return { ease: Math.max(1.3, +(cur.ease - 0.2).toFixed(2)), intervalDays: 1, reps: 0, misses: (cur.misses || 0) + 1, nextAt: Date.now() + 86400000 };
    }
    const reps = (cur.reps || 0) + 1;
    const intervalDays = reps === 1 ? 1 : reps === 2 ? 3 : Math.round((cur.intervalDays || 1) * cur.ease);
    const ease = Math.max(1.3, +(cur.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2));
    return { ease, intervalDays, reps, misses: cur.misses || 0, nextAt: Date.now() + intervalDays * 86400000 };
  }

  /* API Coran & Audio */
  function getGlobalAyah(surahNum, ayahNum) {
    let g = 0;
    for (let i = 0; i < surahNum - 1; i++) g += SURAHS[i].ayahs;
    return g + ayahNum;
  }

  function getSurahAudioUrl(num, reciterId) {
    const rec = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
    return `https://cdn.islamic.network/quran/audio-surah/${rec.kbps}/${rec.id}/${num}.mp3`;
  }

  function getAyahAudioUrl(surahNum, ayahNum, reciterId) {
    const rec = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
    return `https://cdn.islamic.network/quran/audio/${rec.kbps}/${rec.id}/${getGlobalAyah(surahNum, ayahNum)}.mp3`;
  }

  async function fetchSurah(num, store, forceNet = false) {
    const cacheMap = store.get("offline_surahs", {});
    if (!forceNet && cacheMap[num]) return cacheMap[num];
    if (!forceNet && BUILTIN_SURAHS[num]) return BUILTIN_SURAHS[num];
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${num}/editions/quran-uthmani,fr.hamidullah`);
      if (!res.ok) throw new Error("API error");
      const json = await res.json();
      const ar = json.data[0].ayahs;
      const fr = json.data[1].ayahs;
      const verses = ar.map((a, i) => [a.text, fr[i] ? fr[i].text : ""]);
      cacheMap[num] = verses;
      store.set("offline_surahs", cacheMap);
      return verses;
    } catch (e) {
      if (cacheMap[num]) return cacheMap[num];
      if (BUILTIN_SURAHS[num]) return BUILTIN_SURAHS[num];
      throw e;
    }
  }

  /* Utilitaires UI */
  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function makeToaster(elId) {
    let t = null;
    return (msg) => {
      const el = document.getElementById(elId);
      if (!el) return;
      el.textContent = msg;
      el.classList.remove("hidden");
      clearTimeout(t);
      t = setTimeout(() => el.classList.add("hidden"), 2500);
    };
  }

  /* Pont natif Capacitor 6 */
  function capPlugin(name) {
    try {
      const c = global.Capacitor;
      return c && c.Plugins && c.Plugins[name] ? c.Plugins[name] : null;
    } catch (_) { return null; }
  }

  function haptic(level = "light") {
    const H = capPlugin("Haptics");
    if (H && typeof H.impact === "function") {
      H.impact({ style: level === "heavy" ? "HEAVY" : level === "medium" ? "MEDIUM" : "LIGHT" }).catch(() => {});
      return;
    }
    if (navigator.vibrate) navigator.vibrate(level === "heavy" ? 45 : level === "medium" ? 24 : 14);
  }

  function scheduleNativeAlarm(id, title, body, atDate, repeats = false) {
    const LN = capPlugin("LocalNotifications");
    if (!LN || typeof LN.schedule !== "function") return;
    const schedule = repeats
      ? { on: { hour: atDate.getHours(), minute: atDate.getMinutes() }, allowWhileIdle: true }
      : { at: atDate, allowWhileIdle: true };
    LN.schedule({ notifications: [{ id: Number(id) || Math.floor(Math.random() * 1e6), title, body, schedule }] }).catch(() => {});
  }

  function cancelNativeAlarm(id) {
    const LN = capPlugin("LocalNotifications");
    if (!LN || typeof LN.cancel !== "function") return;
    LN.cancel({ notifications: [{ id: Number(id) }] }).catch(() => {});
  }

  function initCapacitor() {
    const Splash = capPlugin("SplashScreen");
    if (Splash && typeof Splash.hide === "function") Splash.hide().catch(() => {});
    const LN = capPlugin("LocalNotifications");
    if (LN && typeof LN.requestPermissions === "function") LN.requestPermissions().catch(() => {});
  }

  /* Sécurité & Verrouillage (code de réinitialisation UNIQUE par application) */
  async function sha256(text) {
    if (global.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    // Fallback simple si WebCrypto indisponible
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
    }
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

    function syncUI() {
      if (!$("secStatusBadge")) return;
      $("secStatusBadge").textContent = cfg.enabled ? "Activé" : "Désactivé";
      $("secStatusBadge").className = "badge " + (cfg.enabled ? "badge-ok" : "");
      $("secLockNowBtn").classList.toggle("hidden", !cfg.enabled);
      $("secDisableBtn").classList.toggle("hidden", !cfg.enabled);
      $("unlockBioBtn").classList.toggle("hidden", !(cfg.enabled && cfg.mode === "biometric"));
    }

    $("secEnableBtn").addEventListener("click", async () => {
      const pin = $("secPinInput").value.trim();
      if (pin.length < 4) return toast("Mot de passe : minimum 4 caractères.");
      const resetCode = generateUniqueResetCode(codePrefix);
      cfg = {
        enabled: true,
        mode: $("secModeSelect").value,
        pinHash: await sha256(pin),
        resetHash: await sha256(resetCode)
      };
      store.set("security", cfg);
      $("secPinInput").value = "";
      syncUI();
      $("resetCodeValue").textContent = resetCode;
      $("confirmResetCodeCheck").checked = false;
      $("closeResetCodeModalBtn").disabled = true;
      $("resetCodeModal").classList.remove("hidden");
    });

    $("confirmResetCodeCheck").addEventListener("change", (e) => {
      $("closeResetCodeModalBtn").disabled = !e.target.checked;
    });
    $("copyResetCodeBtn").addEventListener("click", () => {
      const c = $("resetCodeValue").textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(c).catch(() => {});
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
      store.set("security", cfg);
      syncUI();
      toast("Verrouillage désactivé.");
    });
    $("unlockBtn").addEventListener("click", async () => {
      if ((await sha256($("unlockPinInput").value.trim())) === cfg.pinHash) {
        $("lockOverlay").classList.add("hidden");
        $("unlockPinInput").value = "";
        $("unlockError").textContent = "";
      } else {
        $("unlockError").textContent = "Mot de passe incorrect.";
      }
    });
    $("forgotPinBtn").addEventListener("click", () => {
      $("resetRecoveryBox").classList.toggle("hidden");
      $("unlockError").textContent = "";
    });
    $("confirmRecoveryBtn").addEventListener("click", async () => {
      const code = $("unlockResetCodeInput").value.trim().toUpperCase();
      if ((await sha256(code)) === cfg.resetHash) {
        cfg.enabled = false;
        store.set("security", cfg);
        $("lockOverlay").classList.add("hidden");
        $("resetRecoveryBox").classList.add("hidden");
        $("unlockResetCodeInput").value = "";
        syncUI();
        toast("Accès réinitialisé via votre code unique ✓");
      } else {
        $("unlockError").textContent = "Code de réinitialisation invalide.";
      }
    });
    $("unlockBioBtn").addEventListener("click", async () => {
      const Bio = capPlugin("NativeBiometric");
      if (!Bio || typeof Bio.verifyIdentity !== "function") {
        $("unlockError").textContent = "Empreinte native disponible dans l'APK Android (NativeBiometric). Utilisez votre mot de passe ici.";
        return;
      }
      try {
        const av = await Bio.isAvailable();
        if (!av || !av.isAvailable) {
          $("unlockError").textContent = "Aucune empreinte configurée sur l'appareil.";
          return;
        }
        await Bio.verifyIdentity({ reason: `Déverrouiller ${appName}`, title: "Biométrie", subtitle: APP_SIGNATURE });
        $("lockOverlay").classList.add("hidden");
        $("unlockPinInput").value = "";
        $("unlockError").textContent = "";
      } catch (_) {
        $("unlockError").textContent = "Authentification biométrique annulée ou échouée.";
      }
    });

    syncUI();
    if (cfg.enabled) $("lockOverlay").classList.remove("hidden");
  }

  /* Confort de lecture : thème & taille arabe */
  function mountComfort(store, toast) {
    let size = Math.min(44, Math.max(18, Number(store.get("ar_size", 27)) || 27));
    let theme = store.get("theme", "emerald");
    function apply() {
      document.documentElement.style.setProperty("--arabic-size", `${size}px`);
      document.body.dataset.theme = theme;
      document.querySelectorAll("[data-theme-opt]").forEach((b) => b.classList.toggle("active", b.dataset.themeOpt === theme));
    }
    document.querySelectorAll("[data-font-minus]").forEach((b) => b.addEventListener("click", () => {
      size = Math.max(18, size - 2); store.set("ar_size", size); apply(); toast(`Taille arabe : ${size}px`);
    }));
    document.querySelectorAll("[data-font-plus]").forEach((b) => b.addEventListener("click", () => {
      size = Math.min(44, size + 2); store.set("ar_size", size); apply(); toast(`Taille arabe : ${size}px`);
    }));
    document.querySelectorAll("[data-theme-opt]").forEach((b) => b.addEventListener("click", () => {
      theme = b.dataset.themeOpt; store.set("theme", theme); apply();
    }));
    apply();
  }

  /* Tiroir & navigation */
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
      close();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    document.getElementById("menuOpenBtn").addEventListener("click", open);
    const homeOpen = document.getElementById("homeOpenMenuBtn");
    if (homeOpen) homeOpen.addEventListener("click", open);
    document.getElementById("menuCloseBtn").addEventListener("click", close);
    backdrop.addEventListener("click", close);
    document.getElementById("drawerNav").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-view]");
      if (btn) switchView(btn.dataset.view);
    });
    return { switchView, open, close };
  }

  global.KGCore = {
    APP_SIGNATURE, SURAHS, RECITERS, BUILTIN_SURAHS,
    createStorage, stripTashkil, normalizeArabic, levenshtein, textSimilarity, nextSrs,
    getGlobalAyah, getSurahAudioUrl, getAyahAudioUrl, fetchSurah,
    escapeHtml, makeToaster, capPlugin, haptic, scheduleNativeAlarm, cancelNativeAlarm, initCapacitor,
    mountSecurityModule, mountComfort, mountDrawer
  };
})(window);
