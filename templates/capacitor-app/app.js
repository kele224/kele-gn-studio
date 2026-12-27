// {{APP_NAME}} (Capacitor 6) — {{SIGNATURE}}
const envEl = document.getElementById("envInfo");
const isNative = Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
if (envEl) {
  envEl.textContent = isNative ? "Exécution native Android (Capacitor 6)" : "Mode Aperçu Web / PWA";
}
console.log("{{APP_NAME}} prêt — {{SIGNATURE}}", { isNative });
