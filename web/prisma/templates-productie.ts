// Șabloane pentru unități mari de producție.
//
// Acoperă riscurile cu potențial fatal dintr-o hală industrială: energii
// periculoase, protecția utilajelor, lucrul cu foc, spații închise, trafic
// intern și substanțe periculoase. Sunt scrise generic, ca să poată fi adaptate
// de orice fabrică — nu sunt legate de nicio companie anume.
//
// ATENȚIE: referințele legislative sunt orientative și trebuie confirmate de
// responsabilul SSM al organizației înainte de utilizare în audituri reale.

import { q, section, tbody, type SeedTemplate } from "./templates-helpers";

// ---------------------------------------------------------------------------

export const lotoAudit: SeedTemplate = {
  title: "Audit LOTO — consemnarea energiilor periculoase",
  description:
    "Verificarea procedurii de blocare/etichetare (Lockout–Tagout) înainte de intervenții la echipamente. Riscul principal: pornirea accidentală în timpul mentenanței.",
  category: "Producție",
  icon: "zap-off",
  body: tbody(
    [
      section("Identificare", [
        q("Echipamentul / linia auditată", {
          type: "text",
          allowPhotos: false,
          placeholder: "ex. Linia de ambalare 3, presa hidraulică P-12",
        }),
        q("Tipul intervenției", {
          type: "choice",
          options: [
            { id: "mentenanta", label: "Mentenanță planificată" },
            { id: "avarie", label: "Remediere avarie" },
            { id: "curatare", label: "Curățare / reglaj" },
            { id: "montaj", label: "Montaj / demontaj" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
        q("Numele executantului", {
          type: "text",
          allowPhotos: false,
        }),
      ]),
      section("Procedura de consemnare", [
        q("Există procedură LOTO scrisă pentru acest echipament", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Procedura trebuie să identifice fiecare sursă de energie: electrică, pneumatică, hidraulică, termică, gravitațională, energie acumulată.",
        }),
        q("Toate sursele de energie au fost identificate și izolate", {
          autoActionPriority: "CRITICAL",
        }),
        q("Energia reziduală a fost disipată (condensatoare, acumulatori, arcuri)", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Energia acumulată ucide chiar și după deconectarea de la rețea — verifică presiunea reziduală și sarcinile suspendate.",
        }),
        q("Dispozitivele de blocare sunt aplicate fizic pe fiecare izolator", {
          autoActionPriority: "CRITICAL",
        }),
        q("Etichetele poartă numele executantului, data și motivul blocării", {
          autoActionPriority: "HIGH",
        }),
        q("Fiecare executant are lacăt propriu (blocare multiplă unde e cazul)", {
          autoActionPriority: "HIGH",
          helpText:
            "Când lucrează mai multe persoane, fiecare aplică propriul lacăt. Nimeni nu poate deconsemna în locul altcuiva.",
        }),
      ]),
      section("Verificarea izolării", [
        q("S-a efectuat testul de pornire (try-out) după blocare", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Se încearcă pornirea comenzii pentru a confirma că izolarea este reală. Comanda se readuce apoi pe poziția oprit.",
        }),
        q("S-a verificat absența tensiunii cu aparat de măsură verificat"),
        q("Manometrele indică presiune zero în circuitele izolate"),
      ]),
      section("Deconsemnare", [
        q("Zona a fost eliberată de scule, materiale și personal înainte de repornire", {
          autoActionPriority: "CRITICAL",
        }),
        q("Apărătorile și dispozitivele de protecție au fost remontate", {
          autoActionPriority: "CRITICAL",
        }),
        q("Deconsemnarea a fost făcută de aceeași persoană care a consemnat", {
          autoActionPriority: "HIGH",
        }),
        q("Repornirea a fost anunțată personalului din zonă"),
      ]),
      section("Instruire și evidență", [
        q("Executanții sunt instruiți și autorizați pentru LOTO"),
        q("Registrul de consemnare este completat la zi"),
        q("Fotografie a punctelor de blocare", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100, signatures: ["Auditor", "Responsabil mentenanță"] },
  ),
};

// ---------------------------------------------------------------------------

export const machineGuarding: SeedTemplate = {
  title: "Audit protecția echipamentelor de muncă",
  description:
    "Verificarea apărătorilor, dispozitivelor de securitate și opririlor de urgență la mașinile din producție. Orientativ: HG 1146/2006.",
  category: "Producție",
  icon: "shield-alert",
  body: tbody(
    [
      section("Identificare echipament", [
        q("Denumirea și codul echipamentului", {
          type: "text",
          allowPhotos: false,
        }),
        q("Anul punerii în funcțiune", {
          type: "number",
          min: 1950,
          max: 2100,
          allowPhotos: false,
        }),
        q("Echipamentul are marcaj CE și declarație de conformitate", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Apărători și protecții fizice", [
        q("Toate organele în mișcare sunt protejate cu apărători", {
          autoActionPriority: "CRITICAL",
        }),
        q("Apărătorile sunt fixate și nu pot fi îndepărtate fără unealtă", {
          autoActionPriority: "HIGH",
        }),
        q("Apărătorile interblocate opresc mașina la deschidere", {
          autoActionPriority: "CRITICAL",
        }),
        q("Dispozitivele de siguranță nu sunt suntate sau anulate", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Suntarea unei bariere optice sau a unui contact de ușă este cauza clasică a amputărilor. Verifică vizual și funcțional.",
        }),
        q("Barierele optice și covoarele de siguranță funcționează la test"),
      ]),
      section("Oprire de urgență", [
        q("Butoanele de oprire de urgență sunt accesibile din poziția de lucru", {
          autoActionPriority: "CRITICAL",
        }),
        q("Butoanele sunt vizibile, marcate și neobstrucționate"),
        q("Oprirea de urgență a fost testată și oprește toate mișcările", {
          autoActionPriority: "CRITICAL",
        }),
        q("Repornirea după oprirea de urgență necesită resetare manuală"),
      ]),
      section("Comenzi și semnalizare", [
        q("Comenzile sunt marcate clar și în limba română"),
        q("Pornirea accidentală este împiedicată (comandă bimanuală, protecție)"),
        q("Semnalizarea de securitate este prezentă și lizibilă"),
        q("Instrucțiunile de lucru sunt afișate la postul de lucru"),
      ]),
      section("Stare tehnică", [
        q("Nu există scurgeri de ulei sau fluide pe zona de călcare"),
        q("Cablurile și conductele sunt protejate mecanic"),
        q("Zgomotul la postul de lucru este în limite (sau se poartă antifoane)", {
          autoActionPriority: "HIGH",
        }),
        q("Fișa de mentenanță preventivă este la zi"),
        q("Fotografie a zonei periculoase", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 95, signatures: ["Auditor", "Șef secție"] },
  ),
};

// ---------------------------------------------------------------------------

export const hotWorkPermit: SeedTemplate = {
  title: "Permis de lucru cu foc deschis",
  description:
    "Autorizarea și verificarea lucrărilor cu flacără, sudură sau scântei în afara atelierelor amenajate. Orientativ: Legea 307/2006.",
  category: "PSI",
  icon: "flame",
  body: tbody(
    [
      section("Date lucrare", [
        q("Locul executării", {
          type: "text",
          allowPhotos: false,
          placeholder: "ex. Hala 2, zona rezervoare",
        }),
        q("Tipul lucrării", {
          type: "choice",
          options: [
            { id: "sudura", label: "Sudură electrică" },
            { id: "oxiacetilena", label: "Tăiere oxiacetilenică" },
            { id: "polizare", label: "Polizare / debitare" },
            { id: "lipire", label: "Lipire cu flacără" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
        q("Executant și număr autorizație", {
          type: "text",
          allowPhotos: false,
        }),
        q("Intervalul aprobat", {
          type: "text",
          allowPhotos: false,
          placeholder: "ex. 08:00 – 14:00",
        }),
      ]),
      section("Măsuri înainte de începere", [
        q("Permisul de lucru cu foc este emis și semnat", {
          autoActionPriority: "CRITICAL",
        }),
        q("Materialele combustibile au fost îndepărtate pe minim 10 m", {
          autoActionPriority: "CRITICAL",
        }),
        q("Materialele care nu pot fi mutate sunt protejate cu pături ignifuge", {
          autoActionPriority: "CRITICAL",
        }),
        q("Golurile, canalele și trecerile din apropiere sunt etanșate", {
          autoActionPriority: "HIGH",
          helpText:
            "Scânteile cad prin goluri și aprind materiale la alt nivel, uneori ore mai târziu.",
        }),
        q("S-a măsurat atmosfera explozivă acolo unde este cazul", {
          autoActionPriority: "CRITICAL",
        }),
        q("Instalațiile sub presiune sau cu produse inflamabile sunt golite și izolate", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Mijloace de intervenție", [
        q("Stingătoare corespunzătoare sunt la locul lucrării", {
          autoActionPriority: "CRITICAL",
        }),
        q("Sursa de apă / hidrantul cel mai apropiat este funcțional"),
        q("Este desemnat un observator (paznic de foc) pe durata lucrării", {
          autoActionPriority: "CRITICAL",
        }),
        q("Echipamentul de sudură este verificat, fără defecte vizibile"),
        q("Executantul poartă EIP specific (mască, șorț, mănuși, ochelari)", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("După terminarea lucrării", [
        q("Zona a fost supravegheată minim 60 de minute după terminare", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Majoritatea incendiilor de la lucrul cu foc pornesc după plecarea echipei.",
        }),
        q("Nu există focare, mocnire sau miros de ars"),
        q("Buteliile au fost închise și depozitate corespunzător"),
        q("Permisul a fost închis și predat responsabilului PSI"),
        q("Fotografie a zonei după terminarea lucrării", {
          type: "photo",
          required: false,
        }),
      ]),
    ],
    { threshold: 100, signatures: ["Executant", "Emitent permis", "Observator"] },
  ),
};

// ---------------------------------------------------------------------------

export const confinedSpace: SeedTemplate = {
  title: "Audit acces în spații închise",
  description:
    "Verificarea condițiilor de intrare în rezervoare, silozuri, cămine și alte incinte confinate. Riscuri: atmosferă deficitară în oxigen, gaze toxice, îngropare.",
  category: "Producție",
  icon: "door-closed",
  body: tbody(
    [
      section("Identificare", [
        q("Denumirea spațiului", {
          type: "text",
          allowPhotos: false,
          placeholder: "ex. Rezervor R-4, cămin canalizare CM-12",
        }),
        q("Scopul intrării", { type: "text", allowPhotos: false }),
        q("Numărul de persoane care intră", {
          type: "number",
          min: 1,
          max: 20,
          allowPhotos: false,
        }),
      ]),
      section("Autorizare", [
        q("Permisul de intrare în spațiu închis este emis și valabil", {
          autoActionPriority: "CRITICAL",
        }),
        q("S-a evaluat dacă lucrarea poate fi făcută din exterior", {
          autoActionPriority: "HIGH",
          helpText:
            "Cea mai sigură intrare este cea care nu are loc. Se intră doar dacă nu există alternativă.",
        }),
        q("Spațiul a fost izolat de conducte, agitatoare și alimentări", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Atmosferă", [
        q("Concentrația de oxigen măsurată", {
          type: "number",
          unit: "%",
          min: 0,
          max: 30,
          allowPhotos: false,
          helpText: "Interval acceptabil uzual: 19,5% – 23,5%.",
        }),
        q("Atmosfera se încadrează în limitele admise", {
          autoActionPriority: "CRITICAL",
        }),
        q("S-a măsurat prezența gazelor toxice și inflamabile", {
          autoActionPriority: "CRITICAL",
        }),
        q("Ventilația forțată funcționează pe toată durata lucrării", {
          autoActionPriority: "CRITICAL",
        }),
        q("Monitorizarea atmosferei este continuă, nu doar la intrare", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Măsuri de salvare", [
        q("Există supraveghetor permanent la exterior", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Supraveghetorul nu intră niciodată după victimă. Majoritatea deceselor în spații închise sunt salvatori improvizați.",
        }),
        q("Comunicarea cu persoana din interior este permanentă"),
        q("Echipamentul de salvare (ham, troliu, trepied) este montat", {
          autoActionPriority: "CRITICAL",
        }),
        q("Aparatul de respirat autonom este disponibil și verificat"),
        q("Procedura de alarmare și numerele de urgență sunt cunoscute"),
      ]),
      section("Instruire", [
        q("Toți participanții sunt instruiți pentru lucrul în spații închise"),
        q("Fișele de aptitudine medicală sunt valabile"),
        q("Fotografie a punctului de acces", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100, signatures: ["Auditor", "Supraveghetor", "Emitent permis"] },
  ),
};

// ---------------------------------------------------------------------------

export const internalTraffic: SeedTemplate = {
  title: "Audit trafic intern și stivuitoare",
  description:
    "Circulația vehiculelor în incintă, separarea de pietoni și starea motostivuitoarelor. Coliziunea utilaj–pieton este printre cele mai frecvente accidente grave din depozite.",
  category: "Producție",
  icon: "forklift",
  body: tbody(
    [
      section("Căi de circulație", [
        q("Căile pietonale sunt marcate și separate fizic de cele auto", {
          autoActionPriority: "CRITICAL",
        }),
        q("Marcajele la sol sunt vizibile și întregi"),
        q("Intersecțiile au oglinzi, semnalizare sau sisteme de avertizare", {
          autoActionPriority: "HIGH",
        }),
        q("Limita de viteză este afișată și respectată"),
        q("Căile de circulație sunt libere de obstacole și materiale"),
        q("Iluminatul este suficient pe toate căile de circulație"),
      ]),
      section("Stivuitoare — stare tehnică", [
        q("Verificarea zilnică a stivuitorului este completată", {
          autoActionPriority: "HIGH",
        }),
        q("Furcile nu prezintă fisuri, îndoituri sau uzură excesivă", {
          autoActionPriority: "CRITICAL",
        }),
        q("Sistemul de frânare funcționează corespunzător", {
          autoActionPriority: "CRITICAL",
        }),
        q("Avertizorul sonor și girofarul funcționează"),
        q("Centura de siguranță este funcțională și se folosește", {
          autoActionPriority: "HIGH",
        }),
        q("Cadrul de protecție al operatorului este intact"),
        q("ISCIR / verificarea tehnică periodică este în termen", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Operatori", [
        q("Operatorii dețin autorizație valabilă pentru tipul de utilaj", {
          autoActionPriority: "CRITICAL",
        }),
        q("Fișele de aptitudine medicală sunt în termen"),
        q("Se respectă regula de a nu transporta persoane pe furci", {
          autoActionPriority: "CRITICAL",
        }),
        q("Sarcinile sunt transportate cu furcile coborâte și înclinate spre spate"),
        q("Cheile sunt scoase la părăsirea utilajului"),
      ]),
      section("Încărcare și stivuire", [
        q("Sarcinile nu depășesc capacitatea indicată pe plăcuță", {
          autoActionPriority: "CRITICAL",
        }),
        q("Paleții sunt în stare bună, fără scânduri rupte"),
        q("Stivele sunt stabile și nu depășesc înălțimea admisă", {
          autoActionPriority: "HIGH",
        }),
        q("Rafturile au plăcuță cu sarcina maximă admisă"),
        q("Rafturile nu prezintă deformări sau lovituri", {
          autoActionPriority: "HIGH",
        }),
        q("Zona de încărcare / descărcare este delimitată și semnalizată"),
      ]),
      section("Observații", [
        q("Număr de comportamente nesigure observate", {
          type: "number",
          min: 0,
          allowPhotos: false,
        }),
        q("Fotografie relevantă", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 92, signatures: ["Auditor", "Șef depozit"] },
  ),
};

// ---------------------------------------------------------------------------

export const hazardousSubstances: SeedTemplate = {
  title: "Audit substanțe periculoase și fișe de securitate",
  description:
    "Depozitarea, etichetarea și manipularea substanțelor chimice, plus disponibilitatea fișelor cu date de securitate (FDS).",
  category: "Producție",
  icon: "flask-conical",
  body: tbody(
    [
      section("Inventar și documentație", [
        q("Există inventar actualizat al substanțelor periculoase", {
          autoActionPriority: "HIGH",
        }),
        q("Fișele cu date de securitate (FDS) sunt disponibile pentru fiecare substanță", {
          autoActionPriority: "CRITICAL",
        }),
        q("FDS-urile sunt în limba română și accesibile lucrătorilor", {
          autoActionPriority: "HIGH",
        }),
        q("Evaluarea riscului chimic este efectuată și actualizată"),
      ]),
      section("Etichetare", [
        q("Toate recipientele sunt etichetate conform CLP", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Inclusiv recipientele de transvazare. O sticlă neetichetată este o intoxicație care așteaptă să se întâmple.",
        }),
        q("Pictogramele de pericol sunt vizibile și necorodate"),
        q("Nu se folosesc ambalaje alimentare pentru substanțe chimice", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Depozitare", [
        q("Substanțele incompatibile sunt depozitate separat", {
          autoActionPriority: "CRITICAL",
          helpText: "ex. acizi și baze, oxidanți și materiale combustibile.",
        }),
        q("Depozitul este ventilat corespunzător"),
        q("Există cuve de retenție sub recipientele cu lichide", {
          autoActionPriority: "HIGH",
        }),
        q("Cantitățile depozitate la punctul de lucru sunt limitate la necesarul zilnic"),
        q("Depozitul este încuiat și accesul este controlat"),
      ]),
      section("Manipulare și protecție", [
        q("EIP-ul indicat în FDS este disponibil și utilizat", {
          autoActionPriority: "HIGH",
        }),
        q("Instalația de ventilație locală funcționează la posturile expuse"),
        q("Dușul de urgență și spălătorul de ochi sunt funcționale și accesibile", {
          autoActionPriority: "CRITICAL",
        }),
        q("Kitul pentru scurgeri accidentale este complet și la îndemână"),
        q("Lucrătorii sunt instruiți privind riscurile chimice specifice"),
      ]),
      section("Deșeuri", [
        q("Deșeurile periculoase sunt colectate separat și etichetate"),
        q("Evidența deșeurilor periculoase este ținută la zi"),
        q("Fotografie a zonei de depozitare", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 95, signatures: ["Auditor", "Responsabil mediu"] },
  ),
};

export const PRODUCTIE_TEMPLATES: SeedTemplate[] = [
  lotoAudit,
  machineGuarding,
  hotWorkPermit,
  confinedSpace,
  internalTraffic,
  hazardousSubstances,
];
