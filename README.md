# Kele-GN Apps — `# Kele-GN #`

Dépôt GitHub unique (`kele224/kele-gn-studio`, branche `main`) destiné à héberger et compiler toutes les applications créées avec **Kele-GN Studio** (qui reste installé en local sur smartphone Android et envoie uniquement le code ici).

> Signature obligatoire : **`# Kele-GN #`**

## Structure du dépôt

```text
kele224/kele-gn-studio/
├── README.md
├── .gitignore
├── .github/
│   └── workflows/
│       ├── build-capacitor.yml   # HTML / CSS / JS → APK Android (Capacitor)
│       └── build-flutter.yml     # Dart / Flutter → APK Android
└── apps/
    ├── kg-coran/                 # Application 1
    └── <autre-application>/      # Une nouvelle app = un nouveau dossier
