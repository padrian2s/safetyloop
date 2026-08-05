# SafetyLoop

Platformă de inspecții, audituri și raportare HSEQ, gândită mobile-first.
Construiești liste de verificare, le completezi pe telefon **fără semnal**,
colectezi dovezi foto și semnături, generezi automat acțiuni corective și le
urmărești până la închidere.

Interfața este în **română**. Codul și comentariile sunt în engleză.

---

## Ce conține

| Folder | Ce este |
|---|---|
| **[`web/`](./web)** | Aplicația — Next.js 15, Prisma, SQLite. Serverul, baza de date, toată logica. |
| **[`mobile/`](./mobile)** | Învelișul nativ Android + iOS (Capacitor 8). Deschide aplicația web într-un WebView, cu acces la cameră și GPS. |

`mobile/` **nu conține aplicația** — o încarcă de la un server. Fără `web/`
pornit undeva, aplicația mobilă arată doar „Nu pot contacta serverul".

---

## Pornire rapidă

```bash
cd web
cp .env.example .env
npm install
npm run setup          # creează baza de date + date demo
npm run dev            # http://localhost:3000
```

Conturi demo:

| Utilizator | Parolă | Rol |
|---|---|---|
| `admin` | `admin` | Administrator — tot, inclusiv gestionarea conturilor |
| `expert` | `expert` | Expert — șabloane, panou, verificarea acțiunilor |
| `user` | `user` | Utilizator — inspecții și acțiunile proprii |

> ⚠️ **Acestea sunt parole demo dintr-un script de populare, nu secrete.**
> Nu porni asta pe un server accesibil public fără să le schimbi. Lista completă
> a ce trebuie făcut înainte de producție este în
> [`web/README.md`](./web/README.md#before-this-goes-near-a-customer).

Pentru aplicația mobilă, vezi [`mobile/README.md`](./mobile/README.md).

---

## Ce face, concret

- **22 de șabloane de audit** livrate din start: producție (LOTO, protecția
  utilajelor, spații închise, trafic intern, substanțe periculoase), construcții
  (schele, excavații, ridicări), SSM și PSI (conformitate, permis de lucru cu
  foc, hidranți), plus verificări generale.
- **Offline real.** Baza de date de pe dispozitiv este sursa de adevăr în timpul
  inspecției. Fiecare răspuns se scrie imediat în IndexedDB; o ciornă se șterge
  local **doar** după ce serverul confirmă primirea.
- **Responsabili pe punct de checklist.** Când un punct pică la audit, acțiunea
  corectivă îi este alocată automat persoanei responsabile, care primește
  notificare.
- **Șabloane versionate.** Editarea unui șablon creează o versiune nouă;
  inspecțiile deja trimise rămân legate de versiunea pe care au fost completate.
- **Rapoarte** care se pot tipări direct în PDF, cu fotografii, semnături și
  acțiunile generate.

---

## Documentație

| Document | Despre ce |
|---|---|
| [`web/PRD.md`](./web/PRD.md) | Specificația de produs: problemă, utilizatori, cerințe, riscuri |
| [`web/README.md`](./web/README.md) | Arhitectura aplicației web și deciziile din spate |
| [`web/INSTALARE.md`](./web/INSTALARE.md) | Rulare pe alt calculator, pas cu pas |
| [`mobile/README.md`](./mobile/README.md) | Cum funcționează învelișul nativ, ce câștigi și ce nu |
| [`mobile/INSTALARE.md`](./mobile/INSTALARE.md) | Mutare pe alt Mac, testare pe telefon fizic |

---

## Stadiu

Implementează **faza 1** din PRD: bucla completă șablon → inspecție offline →
raport → acțiune corectivă → închidere, plus autentificare cu roluri.

**Nu este gata de producție.** Ce lipsește este documentat onest în
[`web/README.md`](./web/README.md): livrarea e-mailurilor, planificarea
recurentă a inspecțiilor, limitarea încercărilor de autentificare, stocarea
fotografiilor în object storage, și suite de teste.
