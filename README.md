# Kele-GN Studio `# Kele-GN #`

Environnement de développement **universel 100 % sur smartphone Android** (budget 0 €) permettant de créer, tester, corriger et compiler des applications **Web/PWA**, **Capacitor 6**, **Flutter/Dart**, **Kotlin/Java**, **Python/Kivy**, **TypeScript**, **React/Vite** et **Node.js** dans un **dépôt GitHub unique**.

> Signature obligatoire : **`# Kele-GN #`**

---

## Structure du dépôt

```text
kele224/kele-gn-studio/
├── README.md
├── kele-gn.config.json              ← Registre des 9 stacks/langages & 33 plugins gratuits
├── studio/
│   └── index.html                   ← Kele-GN Studio (autonome, ouvrable sur Android)
├── scripts/
│   └── create-app.mjs               ← CLI de création d'applications dans apps/<nom>/
├── templates/                       ← Templates multi-langages
│   ├── web-pwa/
│   ├── capacitor-app/
│   ├── flutter-dart/
│   ├── kotlin-android/
│   ├── java-android/
│   ├── python-kivy/
│   ├── typescript-web/
│   ├── react-vite/
│   └── node-api/
├── .github/
│   └── workflows/
│       ├── build-capacitor.yml      ← Compilation APK Android (Capacitor 6 + plugins auto)
│       ├── build-flutter.yml        ← Compilation APK Android (Flutter / Dart)
│       ├── build-kotlin.yml         ← Compilation APK Android (Kotlin / Java Gradle)
│       ├── build-python.yml         ← Compilation APK Android (Python / Kivy Buildozer)
│       └── ci-validate.yml          ← Validation automatique JSON, YAML, JS & signature
└── apps/
    ├── kg-lecture/                  ← Kg-Lecture (100 % API Coran, audio hors-ligne, prières AlAdhan, Qibla, Azkar, jeux)
    ├── kg-memo/                     ← Kg-Mémo (100 % API, 20 min/page, 30 Juz, Dictée API, Mutashabihat, Journal)
    ├── kg-arabe/                    ← Kg-Arabe (100 % API Quran.com mot-à-mot, Uthmani vs sans voyelles, jeux)
    ├── kg-parle/                    ← Kg-Parle (Apprendre l'arabe aux francophones : traducteur FR↔AR API, alphabet, SRS, voix)
    ├── kg-reveil/                   ← Kg-Réveil (Alarmes sommeil/réveil chapelet obligatoire, volume max 250%, Hadiths AR+FR API, Salawat)
    ├── kg-coran/                    ← Application exemple historique incluse
    └── <autre-application>/         ← Une nouvelle app = un nouveau dossier
```

---

## Utilisation de la CLI (`scripts/create-app.mjs`)

```bash
# Lister tous les templates et les 33 plugins
node scripts/create-app.mjs --list

# Créer une application Web/PWA avec des plugins natifs
node scripts/create-app.mjs --name "Ma App" --template web-pwa --plugins cap-haptics,cap-share,keep-awake

# Créer une application Flutter/Dart
node scripts/create-app.mjs --name "Mon App Flutter" --template flutter-dart

# Créer une application Python/Kivy
node scripts/create-app.mjs --name "Mon App Python" --template python-kivy
```

Lors du build Capacitor 6, les plugins déclarés dans `kelegn.app.json` sont **installés automatiquement** par `.github/workflows/build-capacitor.yml`.

---

## Ouvrir Kele-GN Studio sur smartphone Android

- **Localement** : ouvrez `studio/index.html` dans Chrome sur Android.
- **Via GitHub Pages** : dans `Settings → Pages`, sélectionnez branche **`main`** et dossier **`/ (root)`**, puis ouvrez :
  `https://kele224.github.io/kele-gn-studio/studio/`

---

## Les 33 plugins gratuits enregistrés (`kele-gn.config.json`)

1. `@capacitor/core` — Capacitor Core
2. `@capacitor/android` — Capacitor Android
3. `@capacitor/cli` — Capacitor CLI
4. `@capacitor/app` — App Lifecycle
5. `@capacitor/device` — Device Info
6. `@capacitor/network` — Network Status
7. `@capacitor/filesystem` — Filesystem
8. `@capacitor/preferences` — Preferences (Key-Value)
9. `@capacitor-community/sqlite` — SQLite Local DB
10. `@capacitor/camera` — Camera
11. `@capacitor/geolocation` — Geolocation GPS
12. `@capacitor/haptics` — Haptics Vibration
13. `@capacitor/keyboard` — Keyboard Control
14. `@capacitor/status-bar` — Status Bar
15. `@capacitor/splash-screen` — Splash Screen
16. `@capacitor/toast` — Native Toast
17. `@capacitor/dialog` — Native Dialog
18. `@capacitor/share` — Share Sheet
19. `@capacitor/clipboard` — Clipboard
20. `@capacitor/browser` — In-App Browser
21. `@capacitor/local-notifications` — Local Notifications
22. `@capacitor/push-notifications` — Push Notifications
23. `@capacitor/screen-orientation` — Screen Orientation
24. `@capacitor/motion` — Motion Sensors
25. `@capacitor/text-zoom` — Text Zoom
26. `@capacitor/action-sheet` — Action Sheet
27. `@capacitor-community/native-audio` — Native Audio
28. `@capacitor-community/keep-awake` — Keep Awake
29. `@capacitor-mlkit/barcode-scanning` — QR / Barcode Scanner
30. `@capacitor-community/text-to-speech` — Text-To-Speech
31. `@capgo/capacitor-native-biometric` — Biometric / Secure Auth
32. `@capacitor-community/file-opener` — File Opener
33. `@capacitor-community/contacts` — Contacts

---

## Sécurité

- Aucun token ni mot de passe n'est jamais écrit en dur dans le dépôt.
- Le PAT GitHub (`repo` + `workflow`) reste stocké exclusivement en local dans le `localStorage` du navigateur.
- Toutes les applications et tous les commits conservent la signature **`# Kele-GN #`**.
