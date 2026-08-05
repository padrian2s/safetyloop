// Șabloane de conformitate SSM și PSI.
//
// Spre deosebire de celelalte, acestea sunt audituri **documentare**: verifică
// dacă organizația are hârtiile și procesele cerute de lege, nu starea fizică a
// unui utilaj. Sunt cele pe care le cere un inspector ITM sau ISU.
//
// Orientativ: Legea 319/2006 și HG 1425/2006 pentru SSM; Legea 307/2006 și
// Ordinul 163/2007 pentru apărarea împotriva incendiilor.
//
// ATENȚIE: referințele legislative sunt orientative și trebuie confirmate de
// responsabilul SSM/PSI al organizației înainte de utilizare în audituri reale.

import { q, section, tbody, type SeedTemplate } from "./templates-helpers";

// ---------------------------------------------------------------------------

export const ssmCompliance: SeedTemplate = {
  title: "Audit conformitate SSM",
  description:
    "Verificarea documentației și organizării activității de securitate și sănătate în muncă. Este auditul pe care îl replică un control ITM.",
  category: "SSM",
  icon: "clipboard-check",
  body: tbody(
    [
      section("Organizarea activității", [
        q("Este desemnat lucrător cu atribuții SSM sau există serviciu intern/extern", {
          autoActionPriority: "CRITICAL",
        }),
        q("Deciziile de numire sunt emise și la zi"),
        q("Există Comitet de Securitate și Sănătate în Muncă (unde e obligatoriu)", {
          helpText: "Obligatoriu de la un anumit număr de lucrători — verifică pragul aplicabil.",
        }),
        q("Procesele-verbale ale ședințelor CSSM sunt întocmite"),
        q("Există regulament intern care cuprinde prevederi SSM"),
      ]),
      section("Evaluarea riscurilor", [
        q("Evaluarea riscurilor este întocmită pentru toate posturile de lucru", {
          autoActionPriority: "CRITICAL",
        }),
        q("Evaluarea este actualizată după modificări de proces sau echipamente", {
          autoActionPriority: "HIGH",
        }),
        q("Există plan de prevenire și protecție cu termene și responsabili", {
          autoActionPriority: "CRITICAL",
        }),
        q("Măsurile din planul de prevenire sunt realizate la termen", {
          autoActionPriority: "HIGH",
        }),
        q("Sunt identificate posturile cu condiții deosebite / speciale"),
      ]),
      section("Instruirea lucrătorilor", [
        q("Instruirea introductiv-generală se face la angajare", {
          autoActionPriority: "CRITICAL",
        }),
        q("Instruirea la locul de muncă este efectuată și consemnată", {
          autoActionPriority: "CRITICAL",
        }),
        q("Instruirea periodică se face la intervalele stabilite", {
          autoActionPriority: "HIGH",
        }),
        q("Fișele individuale de instruire sunt completate și semnate", {
          autoActionPriority: "HIGH",
          helpText:
            "Fișa nesemnată este, în practică, instruire care nu a avut loc.",
        }),
        q("Tematicile de instruire sunt aprobate și adaptate riscurilor reale"),
        q("Lucrătorii externi și vizitatorii sunt instruiți la intrare"),
      ]),
      section("Supraveghere medicală", [
        q("Există contract cu medicina muncii", {
          autoActionPriority: "CRITICAL",
        }),
        q("Fișele de aptitudine sunt valabile pentru toți lucrătorii", {
          autoActionPriority: "CRITICAL",
        }),
        q("Examenele medicale periodice sunt efectuate la termen"),
        q("Se respectă restricțiile medicale la repartizarea pe post", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Echipament individual de protecție", [
        q("Există lista internă de dotare cu EIP, pe posturi"),
        q("EIP-ul este acordat gratuit și pe bază de semnătură"),
        q("EIP-ul este înlocuit la termen sau la deteriorare"),
        q("Se verifică efectiv purtarea EIP la posturile de lucru", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Evenimente și prim ajutor", [
        q("Există procedură de comunicare și cercetare a evenimentelor"),
        q("Registrul de accidente / incidente este ținut la zi"),
        q("Sunt desemnați și instruiți lucrători pentru prim ajutor", {
          autoActionPriority: "HIGH",
        }),
        q("Trusele de prim ajutor sunt complete și în termen"),
        q("Numerele de urgență sunt afișate vizibil"),
      ]),
      section("Semnalizare și condiții de muncă", [
        q("Semnalizarea de securitate este montată conform riscurilor"),
        q("Se efectuează determinări de noxe / zgomot / iluminat unde e cazul"),
        q("Grupurile sanitare și vestiarele corespund numărului de lucrători"),
        q("Observații generale ale auditorului", {
          type: "text",
          required: false,
        }),
      ]),
    ],
    { threshold: 90, signatures: ["Auditor", "Reprezentant angajator"] },
  ),
};

// ---------------------------------------------------------------------------

export const psiCompliance: SeedTemplate = {
  title: "Audit PSI — conformitate generală",
  description:
    "Verificarea organizării apărării împotriva incendiilor: documente, mijloace de stingere, căi de evacuare și instruire. Replică un control ISU.",
  category: "PSI",
  icon: "flame",
  body: tbody(
    [
      section("Documentație", [
        q("Există decizie de numire a cadrului tehnic PSI / persoanei responsabile", {
          autoActionPriority: "CRITICAL",
        }),
        q("Există autorizație de securitate la incendiu (unde este obligatorie)", {
          autoActionPriority: "CRITICAL",
        }),
        q("Scenariul de securitate la incendiu este întocmit și actualizat"),
        q("Sunt emise instrucțiuni proprii de apărare împotriva incendiilor"),
        q("Există organizarea intervenției în caz de incendiu, pe schimburi", {
          autoActionPriority: "HIGH",
        }),
        q("Registrul de control PSI este completat la zi"),
      ]),
      section("Căi de evacuare", [
        q("Căile de evacuare sunt libere pe toată lungimea", {
          autoActionPriority: "CRITICAL",
        }),
        q("Ușile de evacuare se deschid în sensul evacuării și fără cheie", {
          autoActionPriority: "CRITICAL",
          helpText:
            "O ușă de evacuare încuiată transformă un incendiu într-o catastrofă. Se verifică fizic, prin deschidere.",
        }),
        q("Indicatoarele de evacuare sunt montate și vizibile"),
        q("Iluminatul de siguranță funcționează și este verificat periodic", {
          autoActionPriority: "HIGH",
        }),
        q("Planurile de evacuare sunt afișate pe fiecare nivel"),
        q("Locul de adunare este stabilit, marcat și cunoscut"),
      ]),
      section("Mijloace de stingere", [
        q("Stingătoarele sunt în număr suficient și amplasate corect", {
          autoActionPriority: "HIGH",
        }),
        q("Toate stingătoarele sunt în termen de verificare", {
          autoActionPriority: "HIGH",
        }),
        q("Hidranții interiori sunt echipați complet și accesibili", {
          autoActionPriority: "CRITICAL",
        }),
        q("Hidranții exteriori sunt marcați și au acces liber"),
        q("Instalația de detecție și alarmare funcționează", {
          autoActionPriority: "CRITICAL",
        }),
        q("Instalația de stingere automată este verificată periodic"),
        q("Butoanele manuale de alarmare sunt accesibile și semnalizate"),
      ]),
      section("Riscuri specifice", [
        q("Materialele combustibile sunt depozitate corespunzător"),
        q("Instalația electrică nu prezintă improvizații", {
          autoActionPriority: "CRITICAL",
        }),
        q("Se respectă interdicția de fumat în zonele stabilite"),
        q("Lucrul cu foc deschis se face doar pe bază de permis", {
          autoActionPriority: "CRITICAL",
        }),
        q("Coșurile de fum și instalațiile de încălzire sunt verificate"),
        q("Golurile de trecere prin pereți antifoc sunt etanșate"),
      ]),
      section("Instruire și exerciții", [
        q("Instruirea PSI este efectuată și consemnată", {
          autoActionPriority: "HIGH",
        }),
        q("Exercițiul de evacuare a fost efectuat în ultimul an", {
          autoActionPriority: "HIGH",
        }),
        q("Există proces-verbal al ultimului exercițiu de evacuare"),
        q("Personalul cunoaște modul de alarmare și de utilizare a stingătoarelor"),
        q("Data ultimului exercițiu de evacuare", {
          type: "date",
          required: false,
          allowPhotos: false,
        }),
      ]),
    ],
    { threshold: 92, signatures: ["Auditor", "Cadru tehnic PSI"] },
  ),
};

// ---------------------------------------------------------------------------

export const hydrantCheck: SeedTemplate = {
  title: "Verificare hidranți și instalații de stingere",
  description:
    "Verificarea periodică a hidranților interiori și exteriori, a pompelor și a rezervei de apă pentru incendiu.",
  category: "PSI",
  icon: "droplets",
  body: tbody(
    [
      section("Identificare", [
        q("Numărul / codul hidrantului", {
          type: "text",
          allowPhotos: false,
        }),
        q("Tipul", {
          type: "choice",
          options: [
            { id: "interior", label: "Hidrant interior" },
            { id: "exterior", label: "Hidrant exterior" },
            { id: "sprinkler", label: "Instalație sprinklere" },
            { id: "drencer", label: "Instalație drencere" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
        q("Amplasament", { type: "text", allowPhotos: false }),
      ]),
      section("Stare și accesibilitate", [
        q("Accesul la hidrant este liber și neobstrucționat", {
          autoActionPriority: "CRITICAL",
        }),
        q("Cutia hidrantului este intactă și se deschide ușor"),
        q("Indicatorul de semnalizare este montat și vizibil"),
        q("Furtunul este prezent, întreg și corect rulat", {
          autoActionPriority: "HIGH",
        }),
        q("Țeava de refulare și racordurile sunt prezente și în stare bună", {
          autoActionPriority: "HIGH",
        }),
        q("Robinetul se manevrează fără blocaje"),
      ]),
      section("Presiune și debit", [
        q("Presiunea statică măsurată", {
          type: "number",
          unit: "bar",
          min: 0,
          max: 20,
          allowPhotos: false,
        }),
        q("Presiunea se încadrează în valorile din proiect", {
          autoActionPriority: "CRITICAL",
        }),
        q("Nu există pierderi sau scurgeri la racorduri"),
        q("Proba de funcționare a fost efectuată"),
      ]),
      section("Sursa de apă și pompe", [
        q("Rezerva de apă pentru incendiu este la nivelul cerut", {
          autoActionPriority: "CRITICAL",
        }),
        q("Pompele de incendiu pornesc automat la test", {
          autoActionPriority: "CRITICAL",
        }),
        q("Pompa de rezervă / sursa de alimentare de siguranță funcționează", {
          autoActionPriority: "CRITICAL",
        }),
        q("Grupul de pompare este protejat împotriva înghețului"),
      ]),
      section("Evidență", [
        q("Data următoarei verificări", {
          type: "date",
          required: false,
          allowPhotos: false,
        }),
        q("Registrul de verificări este completat"),
        q("Fotografie a hidrantului", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100, signatures: ["Verificator"] },
  ),
};

// ---------------------------------------------------------------------------

export const workAtHeight: SeedTemplate = {
  title: "Audit lucru la înălțime",
  description:
    "Verificarea sistemelor de protecție împotriva căderii: protecție colectivă, echipament individual, puncte de ancorare și plan de salvare.",
  category: "SSM",
  icon: "arrow-up-from-line",
  body: tbody(
    [
      section("Contextul lucrării", [
        q("Descrierea lucrării la înălțime", {
          type: "text",
          allowPhotos: false,
        }),
        q("Înălțimea de lucru", {
          type: "number",
          unit: "m",
          min: 0,
          max: 300,
          allowPhotos: false,
        }),
        q("S-a evaluat dacă lucrarea poate fi evitată sau făcută de la sol", {
          autoActionPriority: "HIGH",
          helpText:
            "Ierarhia măsurilor: elimină lucrul la înălțime, apoi protecție colectivă, abia la final echipament individual.",
        }),
      ]),
      section("Protecție colectivă", [
        q("Există balustrade, plase sau platforme acolo unde este posibil", {
          autoActionPriority: "CRITICAL",
        }),
        q("Golurile în planșee sunt acoperite și fixate", {
          autoActionPriority: "CRITICAL",
        }),
        q("Capacele golurilor sunt marcate și nu se pot deplasa accidental"),
        q("Marginile neprotejate sunt semnalizate și delimitate"),
      ]),
      section("Echipament individual", [
        q("Hamurile sunt verificate și în termen de valabilitate", {
          autoActionPriority: "CRITICAL",
        }),
        q("Absorbitorul de energie este prezent și nedeclanșat", {
          autoActionPriority: "CRITICAL",
        }),
        q("Lungimea coardei este calculată pentru a evita impactul cu solul", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Trebuie luată în calcul distanța de oprire: lungimea coardei, extinderea absorbitorului, înălțimea persoanei și o marjă de siguranță.",
        }),
        q("Punctele de ancorare sunt certificate și verificate", {
          autoActionPriority: "CRITICAL",
        }),
        q("Ancorarea se face deasupra nivelului de lucru unde este posibil"),
        q("Echipamentul deteriorat este retras efectiv din uz"),
      ]),
      section("Salvare", [
        q("Există plan de salvare în caz de suspendare în ham", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Suspendarea inertă în ham devine periculoasă în câteva minute. Apelul la 112 nu este un plan de salvare.",
        }),
        q("Echipamentul de salvare este disponibil la locul lucrării"),
        q("Personalul este instruit pentru procedura de salvare"),
        q("Nu se lucrează la înălțime în izolare, fără supraveghere", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Condiții și autorizare", [
        q("Lucrătorii sunt instruiți și apți medical pentru lucrul la înălțime", {
          autoActionPriority: "CRITICAL",
        }),
        q("Condițiile meteo permit desfășurarea lucrării în siguranță"),
        q("Zona de sub lucrare este delimitată împotriva căderii de obiecte", {
          autoActionPriority: "HIGH",
        }),
        q("Sculele sunt asigurate împotriva căderii"),
        q("Fotografie a sistemului de ancorare", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100, signatures: ["Auditor", "Șef lucrare"] },
  ),
};

export const SSM_PSI_TEMPLATES: SeedTemplate[] = [
  ssmCompliance,
  psiCompliance,
  hydrantCheck,
  workAtHeight,
];
