# Kele-GN Studio — `# Kele-GN #`

Environnement de développement **100 % sur smartphone Android**, **gratuit**, et centralisé dans un **dépôt GitHub unique** (`kele224/kele-gn-studio`, branche `main`) pour créer, tester, corriger et compiler des applications **Web/PWA** et **Android (APK)**.

> Signature obligatoire : **`# Kele-GN #`**

## Structure du dépôt

```text
kele224/kele-gn-studio/
├── README.md
├── studio/
│   └── index.html              # Studio autonome (4 onglets, hors-ligne)
├── .github/
│   └── workflows/
│       ├── build-capacitor.yml # HTML / CSS / JS → APK Android (Capacitor)
│       └── build-flutter.yml   # Dart / Flutter → APK Android
└── apps/
    ├── kg-coran/               # Application exemple (PWA)
    └── <autre-application>/    # Une nouvelle app = un nouveau dossier
