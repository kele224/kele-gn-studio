// KG Coran — # Kele-GN #
const SURAHS = [
  {
    id: 1,
    name: "Al-Fatihah",
    arabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ • الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
    verses: 7,
    type: "Mecquoise",
    note: "L'Ouverture — première sourate du Saint Coran."
  },
  {
    id: 112,
    name: "Al-Ikhlas",
    arabic: "قُلْ هُوَ اللَّهُ أَحَدٌ • اللَّهُ الصَّمَدُ",
    verses: 4,
    type: "Mecquoise",
    note: "Le Monothéisme pur."
  },
  {
    id: 113,
    name: "Al-Falaq",
    arabic: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ",
    verses: 5,
    type: "Mecquoise",
    note: "L'Aube naissante."
  },
  {
    id: 114,
    name: "An-Nas",
    arabic: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ",
    verses: 6,
    type: "Mecquoise",
    note: "Les Hommes."
  }
];

const FAV_KEY = "kg_coran_favs_v1";
let favs = [];
let activeSurah = null;

try {
  favs = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
} catch (err) {
  console.warn("Impossible de lire les favoris:", err.message);
  favs = [];
}

const listEl = document.getElementById("surahList");
const searchEl = document.getElementById("searchInput");
const readerEl = document.getElementById("readerModal");
const readerTitle = document.getElementById("readerTitle");
const readerArabic = document.getElementById("readerArabic");
const readerNote = document.getElementById("readerNote");
const favBtn = document.getElementById("favBtn");
const closeBtn = document.getElementById("closeReader");

function saveFavs() {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  } catch (err) {
    console.warn("Sauvegarde indisponible:", err.message);
  }
}

function renderList(filter = "") {
  const q = filter.trim().toLowerCase();
  const rows = SURAHS.filter(s =>
    s.name.toLowerCase().includes(q) || String(s.id).includes(q)
  );

  listEl.innerHTML = "";
  rows.forEach(s => {
    const isFav = favs.includes(s.id);
    const btn = document.createElement("button");
    btn.className = "surah-item";
    btn.type = "button";
    btn.innerHTML = `
      <div class="surah-left">
        <span class="surah-num">${s.id}</span>
        <div>
          <strong>${s.name}</strong>
          <div class="surah-meta">${s.type} • ${s.verses} versets</div>
        </div>
      </div>
      <span>${isFav ? "★" : "☆"}</span>
    `;
    btn.addEventListener("click", () => openReader(s));
    listEl.appendChild(btn);
  });
}

function openReader(s) {
  activeSurah = s;
  readerTitle.textContent = `${s.id}. ${s.name}`;
  readerArabic.textContent = s.arabic;
  readerNote.textContent = s.note;
  favBtn.textContent = favs.includes(s.id) ? "★ Favori" : "☆ Favori";
  readerEl.classList.remove("hidden");
  console.log("Sourate ouverte:", s.name);
}

favBtn.addEventListener("click", () => {
  if (!activeSurah) return;
  const idx = favs.indexOf(activeSurah.id);
  if (idx >= 0) {
    favs.splice(idx, 1);
  } else {
    favs.push(activeSurah.id);
  }
  saveFavs();
  favBtn.textContent = favs.includes(activeSurah.id) ? "★ Favori" : "☆ Favori";
  renderList(searchEl.value);
});

closeBtn.addEventListener("click", () => {
  readerEl.classList.add("hidden");
});

searchEl.addEventListener("input", e => renderList(e.target.value));

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

renderList();
console.log("KG Coran prêt — # Kele-GN #");
