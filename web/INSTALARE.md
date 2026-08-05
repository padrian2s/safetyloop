# Rulare pe alt calculator — pas cu pas

Ghid pentru a muta proiectul și a-l porni de la zero.

---

## 0. Ce trebuie instalat pe calculatorul nou

**Node.js versiunea 20.9 sau mai nouă.** Verifică ce ai:

```bash
node -v
npm -v
```

Dacă lipsește sau e prea vechi, ia-l de pe [nodejs.org](https://nodejs.org) —
versiunea LTS. Pe macOS merge și `brew install node`, pe Windows recomand
[nvm-windows](https://github.com/coreybutler/nvm-windows) ca să poți schimba
versiunile ușor.

Nu îți trebuie altceva. Fără Docker, fără server de baze de date, fără
PostgreSQL — baza este SQLite, adică un singur fișier pe disc.

---

## 1. Ce copiezi și ce NU copiezi

### Copiază

Tot proiectul, **cu excepția** folderelor de mai jos. Dacă folosești git, sunt
deja excluse prin `.gitignore` și nu trebuie să faci nimic special.

### NU copia

| Folder / fișier | De ce |
|---|---|
| `node_modules/` | Sute de MB, conține binare compilate pentru sistemul de operare curent. Se reinstalează în pasul 3. Copiat între macOS și Windows, **strică instalarea**. |
| `.next/` | Cache de build. Se regenerează singur. |
| `prisma/dev.db` | Baza de date cu datele demo. Se regenerează în pasul 4. |
| `.env` | Vezi pasul 2 — se creează la destinație. |

Dacă muți pe stick sau prin arhivă, cel mai simplu este:

```bash
# în folderul proiectului, pe calculatorul vechi
rm -rf node_modules .next
cd ..
zip -r safetyloop.zip dragos-prj -x "*/node_modules/*" "*/.next/*" "*/dev.db"
```

Arhiva rezultată are câțiva MB, nu sute.

---

## 2. Creează fișierul `.env`

Proiectul are nevoie de un fișier `.env` care îi spune unde e baza de date.
Nu este inclus în repository (ca să nu ajungă secrete acolo), dar există un
model.

```bash
cp .env.example .env
```

Pe Windows, în PowerShell:

```powershell
Copy-Item .env.example .env
```

Atât. Conținutul implicit este suficient pentru rulare locală — nu trebuie să
modifici nimic.

---

## 3. Instalează dependențele

Din folderul proiectului:

```bash
npm install
```

Durează 1–2 minute prima dată. Descarcă tot ce e în `package.json` și creează
`node_modules/`.

---

## 4. Creează și populează baza de date

```bash
npm run setup
```

Comanda face trei lucruri, în ordine:

1. **`prisma generate`** — construiește clientul de acces la baza de date,
   pornind de la `prisma/schema.prisma`.
2. **`prisma db push`** — creează fișierul `prisma/dev.db` cu toate tabelele.
3. **`npm run db:seed`** — îl umple cu date demo.

La final vezi ceva de forma:

```
Gata. 22 șabloane, 139 inspecții, 295 acțiuni, 117 notificări, 9 utilizatori, 5 locații.

Conturi de autentificare:
  admin    / admin     ADMIN   Administrator Demo
  expert   / expert    EXPERT  Expert Demo
  user     / user      USER    Utilizator Demo
  ...
```

Dacă vezi lista de conturi, totul e în regulă.

---

## 5. Pornește aplicația

```bash
npm run dev
```

Deschide **http://localhost:3000** în browser. Vei fi trimis la ecranul de
autentificare. Intră cu `admin` / `admin`.

Ca să oprești serverul: `Ctrl + C` în terminal.

---

## Rezumat — toate comenzile

```bash
cp .env.example .env     # o singură dată
npm install              # o singură dată
npm run setup            # o singură dată
npm run dev              # de fiecare dată când vrei să pornești
```

---

## Testarea pe telefon real

Aplicația e gândită pentru telefon, dar sunt două capcane.

### Telefonul trebuie să fie pe aceeași rețea Wi-Fi

Află IP-ul calculatorului:

```bash
# macOS / Linux
ipconfig getifaddr en0    # sau: hostname -I

# Windows
ipconfig
```

Apoi deschide pe telefon `http://192.168.x.x:3000` (cu IP-ul tău).

### Camera și instalarea ca aplicație NU merg pe HTTP

Browserele permit accesul la cameră doar în „context securizat": `localhost`
sau HTTPS. Pe `http://192.168.x.x:3000` fotografiile nu vor funcționa, și nici
instalarea pe ecranul principal.

Soluția — pornește cu certificat local:

```bash
npm run dev:https
```

Next.js generează un certificat auto-semnat. Deschide pe telefon
`https://192.168.x.x:3000` și acceptă avertismentul de securitate (e normal
pentru un certificat auto-semnat, pe rețeaua ta locală).

---

## Probleme frecvente

### „Nu ești autentificat" sau „Sesiunea a expirat" imediat după pornire

Browserul are un cookie de la o instalare anterioară, iar sesiunea nu mai
există în baza nouă. Apasă butonul **„Mergi la autentificare"** și intră din nou.

### `Error: P2021 The table ... does not exist`

Baza de date nu a fost creată. Rulează `npm run setup`.

Dacă apare **după** ce ai rulat `npm run db:reset` cât timp serverul mergea:
oprește serverul (`Ctrl + C`) și pornește-l din nou. Resetarea șterge fișierul
bazei, iar serverul rămâne agățat de cel vechi.

### Portul 3000 e ocupat

```bash
PORT=3001 npm run dev
```

Sau eliberează portul:

```bash
# macOS / Linux
lsof -ti :3000 | xargs kill -9

# Windows PowerShell
Get-NetTCPConnection -LocalPort 3000 | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }
```

### Toate paginile dau eroare, iar în consolă apar 404 pe `_next/static/...`

Ai rulat `npm run build` în timp ce `npm run dev` era pornit. Cele două
folosesc același folder `.next`. Oprește tot, apoi:

```bash
rm -rf .next
npm run dev
```

### `npm install` eșuează cu erori de compilare

Cel mai probabil ai copiat `node_modules/` de pe celălalt calculator. Șterge-l
și reinstalează:

```bash
rm -rf node_modules package-lock.json
npm install
```

### Vreau datele demo de la zero

```bash
npm run db:reset
```

Șterge baza, o recreează și o repopulează. **Oprește serverul înainte**, apoi
pornește-l din nou după.

---

## Comenzi utile

| Comandă | Ce face |
|---|---|
| `npm run dev` | Pornește serverul de dezvoltare |
| `npm run dev:https` | Idem, cu HTTPS (pentru testare pe telefon) |
| `npm run db:reset` | Șterge și repopulează datele demo |
| `npm run db:studio` | Deschide o interfață vizuală peste baza de date |
| `npm run typecheck` | Verifică erorile de tip |
| `npm run build` | Build de producție (**nu** în paralel cu `dev`) |
| `npm run start` | Rulează build-ul de producție |

---

## Dacă vrei să-l pui pe un server, nu pe laptop

Ce e mai sus e pentru rulare locală. Pentru un server real, trei lucruri se
schimbă obligatoriu:

1. **Schimbă parolele demo.** `admin/admin` este în `prisma/seed.ts` și în
   documentație.
2. **Treci pe PostgreSQL.** SQLite acceptă un singur scriitor simultan.
   Schimbă `provider` în `prisma/schema.prisma` și `DATABASE_URL` în `.env`.
3. **Servește prin HTTPS.** Cookie-ul de sesiune este marcat `secure` în
   producție, deci pe HTTP autentificarea nu va funcționa deloc.

Restul avertismentelor sunt în secțiunea *Before this goes near a customer* din
[`README.md`](./README.md).
