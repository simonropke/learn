# Mandarin VokabelTrainer (PWA für iPhone 16 Pro)

## Dateien
- `index.html` – App-Struktur inkl. iOS-PWA-Meta-Tags (`apple-mobile-web-app-capable`, Safe-Area-Support)
- `style.css` – Mobiles Dark-Mode-Design für iPhone 16 Pro
- `app.js` – Logik für Startscreen, Konfiguration, Abfrage & `localStorage`-Speicherung
- `manifest.json` – Web App Manifest (`display: standalone`)
- `sw.js` – Service Worker für Offline-Nutzung

## Auf dem iPhone 16 Pro als App installieren
1. Lade den Ordner kostenlos auf **GitHub Pages**, **Netlify** oder **Vercel** hoch (HTTPS ist für Service Worker nötig).
2. Öffne die URL in **Safari** auf deinem iPhone 16 Pro.
3. Tippe unten auf **Teilen** -> **Zum Home-Bildschirm** (Option „Als Web-App öffnen“ aktiviert lassen).
4. Öffne die App vom Home-Bildschirm und tippe einmal auf **„2000 Vokabeln herunterladen“** – danach sind alle 2.000 Vokabeln offline im `localStorage` gespeichert.
