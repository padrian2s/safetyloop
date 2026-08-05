// Biblioteca de șabloane livrate din start (PRD TB-8). Sunt șabloanele pe care
// le primește o organizație nouă în prima zi — cel mai rapid drum spre valoare
// este să alegi unul de aici, nu să construiești de la zero.
//
// Șabloanele specifice pe domenii stau în fișiere separate; acest fișier le
// reunește.

import type { Question } from "../src/lib/types";
import { q, section, tbody, type SeedTemplate } from "./templates-helpers";
import { PRODUCTIE_TEMPLATES } from "./templates-productie";
import { CONSTRUCTII_TEMPLATES } from "./templates-constructii";
import { SSM_PSI_TEMPLATES } from "./templates-ssm-psi";

export { q, section, tbody };
export type { SeedTemplate };

// ---------------------------------------------------------------------------

const siteSafetyWalk: SeedTemplate = {
  title: "Inspecție SSM pe șantier",
  description:
    "Tur general de șantier: acces, organizare de șantier, utilaje și lucrări cu risc ridicat.",
  category: "Construcții",
  icon: "hard-hat",
  body: tbody(
    [
      section("Date generale", [
        q("Condiții meteo", {
          type: "choice",
          options: [
            { id: "dry", label: "Uscat" },
            { id: "wet", label: "Ploaie" },
            { id: "windy", label: "Vânt puternic" },
            { id: "icy", label: "Polei / zăpadă" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
        q("Număr aproximativ de muncitori pe șantier", {
          type: "number",
          min: 0,
          max: 500,
          autoAction: false,
          allowPhotos: false,
          unit: "persoane",
        }),
      ]),
      section("Acces și căi de evacuare", [
        q("Perimetrul șantierului este securizat și semnalizat"),
        q("Căile pietonale sunt separate de cele auto", {
          autoActionPriority: "HIGH",
        }),
        q("Căile de evacuare sunt libere și neobstrucționate", {
          autoActionPriority: "HIGH",
        }),
        q("Iluminatul este adecvat pentru lucrările desfășurate"),
      ]),
      section("Organizare de șantier", [
        q("Grupurile sanitare sunt curate, aprovizionate și funcționale"),
        q("Există apă potabilă la dispoziția lucrătorilor"),
        q("Vestiarele și spațiul de servire a mesei sunt corespunzătoare"),
        q("Trusa de prim ajutor există și este în termen"),
      ]),
      section("Lucru la înălțime", [
        q("Se lucrează la înălțime astăzi?", {
          type: "yesno",
          options: [
            { id: "yes", label: "Da" },
            { id: "no", label: "Nu" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
      ]),
      section(
        "Măsuri pentru lucrul la înălțime",
        [
          q("Schela are fișă de verificare valabilă și la zi", {
            autoActionPriority: "CRITICAL",
          }),
          q("Balustradele de protecție sunt montate și complete", {
            autoActionPriority: "CRITICAL",
          }),
          q("Scările sunt fixate și utilizate corespunzător"),
          q("Operatorii de nacele dețin autorizări valabile"),
        ],
        // Secțiunea apare doar dacă s-a răspuns „Da” la lucrul la înălțime
        { whenQuestionId: "", whenValues: [] },
      ),
      section("Utilaje și echipamente", [
        q("Utilajele sunt în stare bună, fără defecte vizibile"),
        q("Operatorii dețin permise de lucru valabile"),
        q("Zonele de excludere din jurul utilajelor sunt delimitate", {
          autoActionPriority: "HIGH",
        }),
        q("Fișele zilnice de verificare a utilajelor sunt completate"),
      ]),
      section("Ordine, curățenie și mediu", [
        q("Zonele de lucru sunt libere de pericole de alunecare și împiedicare"),
        q("Deșeurile sunt sortate, iar containerele nu sunt supraîncărcate"),
        q("Combustibilii și substanțele chimice sunt depozitate în cuve de retenție"),
        q("Nu s-au observat emisii necontrolate de praf sau zgomot"),
      ]),
      section("Echipament individual de protecție", [
        q("Toate persoanele poartă cască, vestă reflectorizantă și bocanci", {
          autoActionPriority: "HIGH",
        }),
        q("Se folosește EIP specific sarcinii (mănuși, ochelari, antifoane)"),
      ]),
      section("Observații", [
        q("Observații pozitive / bune practici constatate", {
          type: "text",
          required: false,
          placeholder: "Ce a mers bine?",
        }),
        q("Fotografie de ansamblu a șantierului", {
          type: "photo",
          required: false,
        }),
      ]),
    ],
    { threshold: 85, signatures: ["Inspector", "Șef de șantier"] },
  ),
};

// Legăm secțiunea condiționată de întrebarea declanșatoare după atribuirea id-urilor.
{
  const trigger = siteSafetyWalk.body.sections.find(
    (s) => s.title === "Lucru la înălțime",
  )!.questions[0];
  const conditional = siteSafetyWalk.body.sections.find(
    (s) => s.title === "Măsuri pentru lucrul la înălțime",
  )!;
  conditional.whenQuestionId = trigger.id;
  conditional.whenValues = ["yes"];
}

const vehicleCheck: SeedTemplate = {
  title: "Verificare zilnică autovehicul",
  description:
    "Verificarea de către conducătorul auto înainte de prima utilizare: stare tehnică, dotări de siguranță și defecte.",
  category: "Parc auto",
  icon: "truck",
  body: tbody(
    [
      section("Identificare vehicul", [
        q("Numărul de înmatriculare", {
          type: "text",
          allowPhotos: false,
          placeholder: "ex. B 123 ABC",
        }),
        q("Indicație kilometraj", {
          type: "number",
          unit: "km",
          allowPhotos: false,
        }),
      ]),
      section("Verificare exterioară", [
        q("Anvelopele au profil suficient și presiune corectă", {
          autoActionPriority: "HIGH",
        }),
        q("Nu există avarii vizibile de la ultima verificare"),
        q("Toate luminile și semnalizatoarele funcționează", {
          autoActionPriority: "HIGH",
        }),
        q("Oglinzile sunt curate, intacte și corect reglate"),
        q("Plăcuțele de înmatriculare sunt curate și lizibile"),
      ]),
      section("Compartiment motor", [
        q("Nivelul uleiului de motor este în limite"),
        q("Nivelul lichidului de răcire este în limite"),
        q("Rezervorul de lichid de parbriz este completat"),
        q("Nu există scurgeri vizibile de fluide", { autoActionPriority: "HIGH" }),
      ]),
      section("Habitaclu și comenzi", [
        q("Frânele răspund normal, fără martori de avarie aprinși", {
          autoActionPriority: "CRITICAL",
        }),
        q("Direcția nu are joc excesiv", { autoActionPriority: "CRITICAL" }),
        q("Claxonul funcționează"),
        q("Ștergătoarele și spălătorul de parbriz sunt eficiente"),
        q("Centurile de siguranță sunt funcționale și nedeteriorate", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Dotări de siguranță", [
        q("Trusa medicală este prezentă și în termen de valabilitate"),
        q("Stingătorul este prezent și în termen de verificare"),
        q("Triunghiurile reflectorizante și vesta sunt la bord"),
        q("Kitul antipoluare este prezent (dacă se transportă fluide)"),
      ]),
      section("Defecte", [
        q("Există defecte de raportat?", {
          type: "text",
          required: false,
          placeholder: "Descrie defectul constatat",
        }),
        q("Fotografia defectului", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100, signatures: ["Conducător auto"] },
  ),
};

const fireExtinguisher: SeedTemplate = {
  title: "Verificare lunară stingătoare",
  description:
    "Inspecție vizuală lunară a stingătoarelor de incendiu și a semnalizării aferente.",
  category: "Securitate la incendiu",
  icon: "flame",
  body: tbody(
    [
      section("Identificare", [
        q("Cod / număr de inventar al stingătorului", {
          type: "text",
          allowPhotos: false,
        }),
        q("Descrierea amplasamentului", {
          type: "text",
          allowPhotos: false,
          placeholder: "ex. Parter, holul de est",
        }),
        q("Tipul stingătorului", {
          type: "choice",
          options: [
            { id: "water", label: "Apă" },
            { id: "foam", label: "Spumă" },
            { id: "co2", label: "CO₂" },
            { id: "powder", label: "Pulbere" },
            { id: "wet", label: "Chimic umed" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
      ]),
      section("Inspecție vizuală", [
        q("Stingătorul se află la locul desemnat", {
          autoActionPriority: "HIGH",
        }),
        q("Accesul este liber și neobstrucționat", { autoActionPriority: "HIGH" }),
        q("Manometrul indică în zona verde", {
          autoActionPriority: "CRITICAL",
        }),
        q("Siguranța și sigiliul sunt intacte"),
        q("Corpul nu prezintă lovituri, rugină sau deteriorări"),
        q("Furtunul și duza sunt libere și nedeteriorate"),
        q("Eticheta de service este prezentă și în termen", {
          autoActionPriority: "HIGH",
        }),
        q("Indicatorul de semnalizare este prezent și vizibil"),
      ]),
      section("Înregistrare", [
        q("Următorul termen de service", { type: "date", allowPhotos: false }),
        q("Fotografia stingătorului", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100 },
  ),
};

const foodSafety: SeedTemplate = {
  title: "Verificare zilnică siguranța alimentelor",
  description:
    "Verificări de deschidere conform HACCP: temperaturi, igienă și gestionarea alergenilor.",
  category: "Siguranța alimentelor",
  icon: "utensils",
  body: tbody(
    [
      section("Controlul temperaturii", [
        q("Temperatura frigiderului 1", {
          type: "number",
          unit: "°C",
          min: -30,
          max: 30,
          allowPhotos: false,
        }),
        q("Temperatura congelatorului 1", {
          type: "number",
          unit: "°C",
          min: -40,
          max: 10,
          allowPhotos: false,
        }),
        q("Toate agregatele se încadrează în intervalul de temperatură țintă", {
          autoActionPriority: "CRITICAL",
        }),
        q("Termometrul cu sondă este curat și etalonat"),
      ]),
      section("Igiena personalului", [
        q("Toți lucrătorii sunt apți de muncă (fără afecțiuni raportate)", {
          autoActionPriority: "CRITICAL",
        }),
        q("Se poartă echipament curat și bonete de protecție"),
        q("Punctele de spălare a mâinilor au săpun și prosoape de hârtie", {
          autoActionPriority: "HIGH",
        }),
        q("Lucrătorii nu poartă bijuterii sau unghii false"),
      ]),
      section("Curățenie și combaterea dăunătorilor", [
        q("Programul de curățenie din ziua anterioară a fost efectuat și semnat"),
        q("Suprafețele de contact cu alimentele sunt curate și dezinfectate", {
          autoActionPriority: "HIGH",
        }),
        q("Nu există urme de activitate a dăunătorilor", {
          autoActionPriority: "CRITICAL",
        }),
        q("Recipientele de deșeuri sunt acoperite și golite"),
      ]),
      section("Stocuri și alergeni", [
        q("Nu se folosesc produse cu termen de valabilitate depășit", {
          autoActionPriority: "CRITICAL",
        }),
        q("Se respectă rotația stocurilor (primul intrat, primul ieșit)"),
        q("Matricea alergenilor este actualizată și accesibilă", {
          autoActionPriority: "HIGH",
        }),
        q("Produsele desfăcute sunt etichetate cu termen de consum"),
      ]),
    ],
    { threshold: 100, signatures: ["Responsabil de tură"] },
  ),
};

const ppeCheck: SeedTemplate = {
  title: "Control EIP prin sondaj",
  description:
    "Verificare rapidă a disponibilității, stării și utilizării echipamentului individual de protecție.",
  category: "Sănătate și securitate",
  icon: "shield",
  body: tbody(
    [
      section("Disponibilitate", [
        q("Există stoc de EIP pentru toate categoriile necesare"),
        q("Există mărimi corespunzătoare pentru toți lucrătorii"),
        q("Procedura de înlocuire este cunoscută de echipă"),
      ]),
      section("Stare", [
        q("EIP-ul aflat în uz este curat și nedeteriorat"),
        q("Căștile de protecție sunt în termen de valabilitate"),
        q("Măștile de protecție respiratorie au test de etanșeitate efectuat", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Utilizare", [
        q("EIP-ul este purtat corect de toți lucrătorii observați", {
          autoActionPriority: "HIGH",
        }),
        q("Semnalizarea privind EIP obligatoriu este afișată"),
        q("Număr de neconformități observate", {
          type: "number",
          min: 0,
          allowPhotos: false,
        }),
      ]),
    ],
    { threshold: 90 },
  ),
};

const fiveS: SeedTemplate = {
  title: "Audit 5S la locul de muncă",
  description:
    "Audit 5S notat de la 0 la 4 pe fiecare criteriu: Sortare, Ordonare, Curățare, Standardizare și Disciplină.",
  category: "Calitate",
  icon: "layout-grid",
  body: tbody(
    [
      section("1. Sortare (Seiri)", [
        q("Obiectele inutile au fost eliminate din zona de lucru", {
          type: "slider",
          ...scale(),
        }),
        q("Este prezentă doar producția în curs", { type: "slider", ...scale() }),
        q("Zona de carantină este gestionată și eliberată periodic", {
          type: "slider",
          ...scale(),
        }),
      ]),
      section("2. Ordonare (Seiton)", [
        q("Fiecare obiect are un loc desemnat și etichetat", {
          type: "slider",
          ...scale(),
        }),
        q("Marcajele de pe pardoseală sunt clare și respectate", {
          type: "slider",
          ...scale(),
        }),
        q("Sculele și materialele sunt la îndemână", { type: "slider", ...scale() }),
      ]),
      section("3. Curățare (Seiso)", [
        q("Zona de lucru este curată în momentul inspecției", {
          type: "slider",
          ...scale(),
        }),
        q("Echipamentele sunt curate și fără scurgeri", { type: "slider", ...scale() }),
        q("Materialele de curățenie sunt disponibile și depozitate corect", {
          type: "slider",
          ...scale(),
        }),
      ]),
      section("4. Standardizare (Seiketsu)", [
        q("Standardele vizuale sunt afișate la locul de muncă", {
          type: "slider",
          ...scale(),
        }),
        q("Responsabilitățile sunt alocate și vizibile", {
          type: "slider",
          ...scale(),
        }),
      ]),
      section("5. Disciplină (Shitsuke)", [
        q("Acțiunile din auditul anterior au fost închise", {
          type: "slider",
          ...scale(),
        }),
        q("Echipa poate explica standardul 5S pentru zona proprie", {
          type: "slider",
          ...scale(),
        }),
      ]),
    ],
    // Întrebările de tip cursor nu au punctaje pe variante, deci scoringul e
    // dezactivat; valoarea stă în evoluția notelor individuale.
    { scoring: false },
  ),
};

function scale(): Partial<Question> {
  return {
    min: 0,
    max: 4,
    step: 1,
    required: true,
    allowNotes: true,
    allowPhotos: true,
    helpText: "0 = neînceput · 2 = parțial implementat · 4 = complet consolidat",
  };
}

const ladderInspection: SeedTemplate = {
  title: "Inspecție scări și scări duble",
  description:
    "Verificare înainte de utilizare a scărilor portabile, conform cerințelor pentru lucrul la înălțime.",
  category: "Sănătate și securitate",
  icon: "triangle-alert",
  body: tbody(
    [
      section("Identificare", [
        q("Cod / număr de inventar al scării", {
          type: "text",
          allowPhotos: false,
        }),
        q("Tipul scării", {
          type: "choice",
          options: [
            { id: "step", label: "Scară dublă" },
            { id: "ext", label: "Scară extensibilă" },
            { id: "pod", label: "Podium" },
            { id: "tower", label: "Schelă mobilă" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
      ]),
      section("Stare tehnică", [
        q("Montanții nu prezintă îndoituri, fisuri sau crăpături", {
          autoActionPriority: "CRITICAL",
        }),
        q("Toate treptele sunt prezente, fixe și curate", {
          autoActionPriority: "CRITICAL",
        }),
        q("Tălpile sunt prezente, nedeteriorate și aderente", {
          autoActionPriority: "HIGH",
        }),
        q("Mecanismele de blocare funcționează corect"),
        q("Cablurile, balamalele și sistemele de reținere sunt intacte"),
        q("Nu există vopsea sau murdărie care să ascundă defecte"),
      ]),
      section("Utilizare", [
        q("Scara este potrivită pentru sarcină și are portanța corectă"),
        q("Este amplasată pe teren stabil, plan și la unghiul corect"),
        q("Este fixată sau asigurată acolo unde este necesar", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Rezultat", [
        q("Rezultatul inspecției", {
          type: "choice",
          options: [
            { id: "pass", label: "Admis — poate fi utilizată", score: 1, color: "green" },
            {
              id: "quarantine",
              label: "Carantină — se scoate din uz",
              score: 0,
              isFailure: true,
              color: "red",
            },
          ],
          autoAction: true,
          autoActionPriority: "CRITICAL",
        }),
      ]),
    ],
    { threshold: 100 },
  ),
};

const nearMiss: SeedTemplate = {
  title: "Raportare incident fără vătămare / pericol",
  description:
    "Formular scurt pentru raportarea din teren a unei situații periculoase sau a unui incident fără vătămare.",
  category: "Sănătate și securitate",
  icon: "octagon-alert",
  body: tbody(
    [
      section("Ce s-a întâmplat", [
        q("Tipul raportării", {
          type: "choice",
          options: [
            { id: "nearmiss", label: "Incident fără vătămare" },
            { id: "hazard", label: "Situație periculoasă" },
            { id: "unsafe_act", label: "Acțiune periculoasă" },
            { id: "damage", label: "Daună materială" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
        q("Data și ora producerii", {
          type: "date",
          allowPhotos: false,
        }),
        q("Descrie ce s-a întâmplat", {
          type: "text",
          placeholder: "Fii factual. Ce ai observat?",
        }),
        q("Fotografia pericolului", { type: "photo", required: false }),
        q("Locația pe amplasament", {
          type: "location",
          required: false,
          allowPhotos: false,
        }),
      ]),
      section("Risc", [
        q("Gravitatea potențială dacă lucrurile ar fi evoluat nefavorabil", {
          type: "choice",
          options: [
            { id: "minor", label: "Minoră — prim ajutor", color: "green" },
            { id: "serious", label: "Serioasă — incapacitate temporară", color: "amber" },
            {
              id: "major",
              label: "Majoră — invaliditate sau deces",
              isFailure: true,
              color: "red",
            },
          ],
          autoAction: true,
          autoActionPriority: "CRITICAL",
          allowPhotos: false,
        }),
        q("Riscul imediat a fost eliminat?", {
          autoActionPriority: "CRITICAL",
        }),
        q("Ce măsură imediată ai luat?", {
          type: "text",
          required: false,
        }),
      ]),
    ],
    { scoring: false, signatures: ["Raportor"] },
  ),
};

const monthlyBuilding: SeedTemplate = {
  title: "Inspecție lunară a clădirii",
  description:
    "Tur de administrare a clădirii: securitate la incendiu, instalații electrice, sisteme de urgență și stare generală.",
  category: "Administrare clădiri",
  icon: "building",
  body: tbody(
    [
      section("Securitate la incendiu", [
        q("Ieșirile de urgență sunt libere și se deschid fără efort", {
          autoActionPriority: "CRITICAL",
        }),
        q("Ușile antifoc se închid complet și nu sunt blocate deschise", {
          autoActionPriority: "HIGH",
        }),
        q("Butoanele de alarmare sunt accesibile și neobstrucționate"),
        q("Testul iluminatului de siguranță este la zi"),
        q("Planul de evacuare este afișat și actualizat"),
      ]),
      section("Instalații electrice", [
        q("Nu există prize, ștechere sau cabluri deteriorate", {
          autoActionPriority: "HIGH",
        }),
        q("Tablourile electrice sunt încuiate și neobstrucționate"),
        q("Etichetele de verificare PRAM sunt în termen"),
      ]),
      section("Stare generală", [
        q("Pardoselile sunt în stare bună, fără pericol de împiedicare"),
        q("Nivelul de iluminare este adecvat peste tot"),
        q("Scările și balustradele sunt sigure"),
        q("Semnalizarea este prezentă, lizibilă și corectă"),
        q("Verificările de temperatură a apei și pentru legionella sunt înregistrate"),
      ]),
      section("Securitate și control acces", [
        q("Ușile și ferestrele exterioare se închid corect"),
        q("Sistemul de control al accesului funcționează"),
        q("Sistemul de supraveghere video este operațional (unde există)"),
      ]),
    ],
    { threshold: 90, signatures: ["Inspector", "Administrator clădire"] },
  ),
};

/**
 * The starter library, grouped by the domain it serves. Imported at the bottom
 * so the per-domain files can import the `q`/`section`/`tbody` helpers from here
 * without a circular-initialisation problem.
 */
const GENERAL_TEMPLATES: SeedTemplate[] = [
  siteSafetyWalk,
  vehicleCheck,
  fireExtinguisher,
  foodSafety,
  ppeCheck,
  fiveS,
  ladderInspection,
  nearMiss,
  monthlyBuilding,
];

export const SEED_TEMPLATES: SeedTemplate[] = [
  ...GENERAL_TEMPLATES,
  ...PRODUCTIE_TEMPLATES,
  ...CONSTRUCTII_TEMPLATES,
  ...SSM_PSI_TEMPLATES,
];
