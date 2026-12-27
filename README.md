# MS Domino – Rechnungsverwaltung

Web-Applikation für Rechnungen und Offerten.

## Lokale Entwicklung

**Backend:**
```bash
cd backend
cp .env.example .env
npm install
npm run dev      # startet auf http://localhost:3001
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev      # startet auf http://localhost:5173 (Proxy → 3001)
```

Standard-Login: `admin` / `admin123` → nach erstem Start Passwort ändern!

---

## Deployment auf Hostinger (Docker)

```bash
# 1. Image bauen und starten
docker compose up -d --build

# 2. App läuft auf Port 3001
# 3. In Hostinger: Port 3001 auf 80/443 mappen
```

Die SQLite-Datenbank liegt in `./data/mira.db` (Volume, bleibt bei Updates erhalten).

**JWT_SECRET in docker-compose.yml unbedingt ändern!**

---

## Features

- Login mit JWT (7 Tage)
- Dashboard mit Statistiken (Umsatz, offene Rechnungen)
- Rechnungen & Offerten erstellen, bearbeiten, löschen
- Automatische Rechnungsnummerierung (RG-2026-0001)
- Kundenverwaltung
- Drucken / PDF via Browser-Druck
- Einstellungen: Firmenangaben, IBAN, MwSt-Nr.
- Passwort ändern
- Status-Tracking: Entwurf → Gesendet → Bezahlt

## Technologie

- Backend: Node.js 24 + Express + SQLite (node:sqlite, kein natives Modul)
- Frontend: React 18 + Vite + Tailwind CSS
- Auth: JWT + bcrypt
- Container: Docker (single container)
