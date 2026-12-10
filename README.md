# Milšped — Interne transakcije

Web platforma za interne zahteve/ponude/odobrenja transakcija između sektora i kompanija Milšped grupe, i mesečni izveštaj koji zamenjuje ručno vođenu Excel tabelu.

## Stack
- **apps/api** — NestJS + Prisma + PostgreSQL
- **apps/web** — React + Vite + TypeScript + Tailwind + TanStack Query
- **packages/shared** — zajednički TypeScript tipovi/enumi

Autentifikacija je namerno pojednostavljena za sada: postoji lista korisnika i "Prijava kao" ekran (bez lozinke), koja šalje `x-user-id` header. Prava pristupa (koji sektor/kompaniju korisnik predstavlja) već postoje kroz `SectorAssignment` model, tako da se kasnije može ubaciti prava autentifikacija bez menjanja šeme.

## Pokretanje (lokalno)

```bash
# 1) baza
docker compose up -d db

# 2) instaliraj zavisnosti (pnpm workspace)
pnpm install

# 3) env fajl za API
cp apps/api/.env.example apps/api/.env

# 4) migracija + generisanje Prisma klijenta
pnpm db:migrate

# 5) seed referentnih podataka (kompanije, sektori, odgovorne osobe)
pnpm db:seed

# 6) (opciono) uvoz istorijskih iznosa iz Excel fajla za 2026.
#    kopiraj radnu svesku u data/ (gitignored) pa pokreni import:
cp ~/Downloads/"Interne transakcije - Milsped grupa 2026.xlsx" data/
pnpm db:import-legacy

# 7) pokreni API i web u odvojenim terminalima
pnpm dev:api    # http://localhost:3001/api
pnpm dev:web    # http://localhost:5173
```

Otvori http://localhost:5173, izaberi korisnika na login ekranu (npr. "Igor Kovačević" — odgovoran za carinski sektor) i kreni.

## Tok rada (workflow)

1. Sektor A (npr. Brodski transport Srbija) kreira **zahtev** ka sektoru B (npr. Carinski Srbija) sa detaljima usluge — bez cene.
2. Sektor B vidi zahtev na svom dashboardu pod "Čeka moju ponudu cene" i **predlaže iznos**.
3. Sektor A vidi predlog pod "Čeka moje odobrenje" i **odobrava** (kreira se stavka u knjizi transakcija koja ulazi u mesečni izveštaj) ili **odbija** (zahtev se zatvara, ništa se ne knjiži).

## Struktura

- `apps/api/prisma/schema.prisma` — model podataka
- `apps/api/prisma/seed.ts` — referentni podaci (kompanije, sektori, odgovorne osobe)
- `apps/api/prisma/import-legacy.ts` — uvoz istorijskih iznosa iz JAN–DEC listova originalne Excel tabele
- `apps/web/src/pages` — Početna, Dashboard, Novi zahtev, Detalji zahteva, Mesečni izveštaj
