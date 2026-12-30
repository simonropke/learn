# LernTrainer PWA (Modulare Architektur)

## Projektstruktur
- `index.html` & `style.css` – App-Oberfläche (optimiert für iPhone 16 Pro)
- `js/engine.js` – Generische Lern-Engine (Matching, Gelb→Grün-Logik, Wikipedia-Fotos, `localStorage`)
- `js/ui.js` – Dynamische UI (rendert alle Themen & Kategorien automatisch aus JSON)
- `data/topics.json` – Zentrale Themen-Liste für den Startscreen
- `data/*.json` – Einzelne Datendateien pro Thema (`chinese.json`, `history.json`, `nature.json`, `politics.json`)

## Neue Daten hinzufügen
Öffne einfach die passende Datei in `data/` (z. B. `data/nature.json`) und füge neue Einträge oder eine neue Kategorie hinzu.

## Komplett neues Thema hinzufügen (ohne JavaScript!)
1. Erstelle eine neue Datei `data/geographie.json` im gleichen Format wie `data/nature.json`.
2. Füge in `data/topics.json` einen neuen Eintrag mit `id`, `title`, `subtitle`, `icon` und `"dataFile": "data/geographie.json"` hinzu.
3. Optional: Trage `./data/geographie.json` in `sw.js` ein und erhöhe `CACHE_NAME` (z. B. auf `v9`) für Offline-Caching.
