// {{APP_NAME}} — {{SIGNATURE}}
const btn = document.getElementById("btnPing");
const out = document.getElementById("statusText");
if (btn && out) {
  btn.addEventListener("click", () => {
    out.textContent = "Application prête — {{SIGNATURE}}";
    console.log("{{APP_NAME}} active");
  });
}
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
