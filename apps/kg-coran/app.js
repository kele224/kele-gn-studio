/* KG Coran — # Kele-GN # */
const SURAHS = [
  { num: 1, name: "Al-Fatiha", ar: "الفاتحة", ayahs: 7 },
  { num: 36, name: "Ya-Sin", ar: "يس", ayahs: 83 },
  { num: 67, name: "Al-Mulk", ar: "الملك", ayahs: 30 },
  { num: 112, name: "Al-Ikhlas", ar: "الإخلاص", ayahs: 4 },
  { num: 113, name: "Al-Falaq", ar: "الفلق", ayahs: 5 },
  { num: 114, name: "An-Nas", ar: "الناس", ayahs: 6 }
];

const listEl = document.getElementById("surahList");
const searchEl = document.getElementById("searchInput");

function loadCount() {
  try { return Number(localStorage.getItem("kg_reads") || 0); } catch (e) { return 0; }
}

function render(q = "") {
  const query = q.trim().toLowerCase();
  const rows = SURAHS.filter(s => s.name.toLowerCase().includes(query) || s.ar.includes(query));
  listEl.innerHTML = rows.map(s =>
    '<div class="surah-card" data-name="' + s.name + '">' +
      '<div><strong>' + s.num + '. ' + s.name + '</strong><div class="surah-meta">' + s.ayahs + ' versets</div></div>' +
      '<div class="surah-ar">' + s.ar + '</div>' +
    '</div>'
  ).join("");
}

listEl.addEventListener("click", (e) => {
  const card = e.target.closest(".surah-card");
  if (!card) return;
  const reads = loadCount() + 1;
  try { localStorage.setItem("kg_reads", String(reads)); } catch (err) {}
  console.log("Sourate ouverte :", card.dataset.name, "(lectures:", reads, ")", "# Kele-GN #");
});

searchEl.addEventListener("input", (e) => render(e.target.value));
console.log("KG Coran initialisé — # Kele-GN #");
render();