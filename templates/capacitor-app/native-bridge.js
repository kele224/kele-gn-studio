/**
 * Kele-GN Native Bridge v2.0 — # Kele-GN #
 * Wrapper universel pour Capacitor 6 avec repli Web propre sans erreur.
 */
(function (global) {
  "use strict";

  function plugin(name) {
    try {
      const cap = global.Capacitor;
      if (cap && cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
    } catch (_) {}
    return null;
  }

  function isNative() {
    try {
      return Boolean(global.Capacitor && typeof global.Capacitor.isNativePlatform === "function" && global.Capacitor.isNativePlatform());
    } catch (_) {
      return false;
    }
  }

  const KGNative = {
    isNative,
    plugin,

    listLoadedPlugins() {
      try {
        const cap = global.Capacitor;
        return cap && cap.Plugins ? Object.keys(cap.Plugins).sort() : [];
      } catch (_) {
        return [];
      }
    },

    async haptic(level = "light") {
      const Haptics = plugin("Haptics");
      if (Haptics && typeof Haptics.impact === "function") {
        const style = level === "heavy" ? "HEAVY" : level === "medium" ? "MEDIUM" : "LIGHT";
        return Haptics.impact({ style });
      }
      if (navigator.vibrate) navigator.vibrate(level === "heavy" ? 45 : level === "medium" ? 25 : 16);
    },

    async toast(text) {
      const Toast = plugin("Toast");
      if (Toast && typeof Toast.show === "function") return Toast.show({ text, duration: "short" });
      console.log("[Toast]", text);
    },

    async share({ title, text, url }) {
      const Share = plugin("Share");
      if (Share && typeof Share.share === "function") return Share.share({ title, text, url });
      if (navigator.share) return navigator.share({ title, text, url });
      if (navigator.clipboard && (url || text)) return navigator.clipboard.writeText(url || text);
    },

    async copy(string) {
      const Clipboard = plugin("Clipboard");
      if (Clipboard && typeof Clipboard.write === "function") return Clipboard.write({ string });
      if (navigator.clipboard) return navigator.clipboard.writeText(string);
    },

    async notify({ id, title, body, atDate, repeats = false }) {
      const LN = plugin("LocalNotifications");
      if (LN && typeof LN.schedule === "function") {
        if (typeof LN.requestPermissions === "function") {
          await LN.requestPermissions().catch(() => {});
        }
        const schedule = atDate
          ? repeats
            ? { on: { hour: atDate.getHours(), minute: atDate.getMinutes() }, allowWhileIdle: true }
            : { at: atDate, allowWhileIdle: true }
          : { at: new Date(Date.now() + 1000) };
        return LN.schedule({
          notifications: [{ id: Number(id) || Math.floor(Math.random() * 100000), title, body, schedule }]
        });
      }
      if ("Notification" in global) {
        if (Notification.permission === "default") await Notification.requestPermission();
        if (Notification.permission === "granted") new Notification(title, { body });
      }
    },

    async cancelNotification(id) {
      const LN = plugin("LocalNotifications");
      if (LN && typeof LN.cancel === "function") {
        return LN.cancel({ notifications: [{ id: Number(id) }] });
      }
    },

    async verifyBiometric({ reason = "Déverrouiller l'application", title = "Authentification" } = {}) {
      const Bio = plugin("NativeBiometric");
      if (!Bio || typeof Bio.verifyIdentity !== "function") {
        return { available: false, verified: false, message: "Biométrie native indisponible sur navigateur." };
      }
      const avail = await Bio.isAvailable();
      if (!avail || !avail.isAvailable) {
        return { available: false, verified: false, message: "Aucune empreinte/biométrie configurée sur l'appareil." };
      }
      await Bio.verifyIdentity({ reason, title, subtitle: "# Kele-GN #" });
      return { available: true, verified: true, message: "OK" };
    },

    async getPosition() {
      const Geo = plugin("Geolocation");
      if (Geo && typeof Geo.getCurrentPosition === "function") {
        return Geo.getCurrentPosition({ enableHighAccuracy: true });
      }
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error("Géolocalisation indisponible"));
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true });
      });
    },

    async takePhoto() {
      const Camera = plugin("Camera");
      if (!Camera || typeof Camera.getPhoto !== "function") {
        throw new Error("Plugin Camera disponible dans l'APK Android.");
      }
      return Camera.getPhoto({ quality: 85, allowEditing: false, resultType: "dataUrl" });
    },

    async getNetworkStatus() {
      const Net = plugin("Network");
      if (Net && typeof Net.getStatus === "function") return Net.getStatus();
      return { connected: navigator.onLine, connectionType: navigator.onLine ? "web" : "none" };
    },

    async getDeviceInfo() {
      const Device = plugin("Device");
      if (Device && typeof Device.getInfo === "function") return Device.getInfo();
      return { platform: "web", model: navigator.userAgent.slice(0, 60) };
    },

    async setPref(key, value) {
      const Prefs = plugin("Preferences");
      const str = JSON.stringify(value);
      if (Prefs && typeof Prefs.set === "function") return Prefs.set({ key, value: str });
      localStorage.setItem(key, str);
    },

    async getPref(key, fallback = null) {
      const Prefs = plugin("Preferences");
      let raw = null;
      if (Prefs && typeof Prefs.get === "function") {
        const res = await Prefs.get({ key });
        raw = res ? res.value : null;
      } else {
        raw = localStorage.getItem(key);
      }
      try {
        return raw === null ? fallback : JSON.parse(raw);
      } catch (_) {
        return fallback;
      }
    },

    async keepAwake(enabled = true) {
      const KA = plugin("KeepAwake");
      if (!KA) return;
      return enabled ? KA.keepAwake() : KA.allowSleep();
    },

    async speak(text, lang = "fr-FR") {
      const TTS = plugin("TextToSpeech");
      if (TTS && typeof TTS.speak === "function") return TTS.speak({ text, lang });
      if ("speechSynthesis" in global) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        global.speechSynthesis.speak(u);
      }
    }
  };

  global.KGNative = KGNative;
})(window);
