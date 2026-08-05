// Șabloane pentru șantiere de construcții.
//
// Acoperă cele patru cauze care produc majoritatea deceselor pe șantier:
// căderea de la înălțime, surparea malurilor, căderea sarcinilor suspendate și
// electrocutarea. Orientativ: HG 300/2006 privind șantierele temporare și mobile.
//
// ATENȚIE: referințele legislative sunt orientative și trebuie confirmate de
// responsabilul SSM al organizației înainte de utilizare în audituri reale.

import { q, section, tbody, type SeedTemplate } from "./templates-helpers";

// ---------------------------------------------------------------------------

export const scaffoldAudit: SeedTemplate = {
  title: "Audit schelă — recepție și verificare periodică",
  description:
    "Verificarea schelelor de fațadă și a turnurilor mobile la montaj, după intemperii și săptămânal. Căderea de la înălțime rămâne principala cauză de deces pe șantier.",
  category: "Construcții",
  icon: "construction",
  body: tbody(
    [
      section("Identificare", [
        q("Amplasamentul schelei", {
          type: "text",
          allowPhotos: false,
          placeholder: "ex. Fațada nord, tronson 1",
        }),
        q("Tipul schelei", {
          type: "choice",
          options: [
            { id: "fatada", label: "Schelă de fațadă" },
            { id: "mobila", label: "Turn mobil" },
            { id: "suspendata", label: "Schelă suspendată" },
            { id: "consola", label: "Schelă în consolă" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
        q("Motivul verificării", {
          type: "choice",
          options: [
            { id: "receptie", label: "Recepție după montaj" },
            { id: "periodica", label: "Verificare periodică" },
            { id: "intemperii", label: "După intemperii" },
            { id: "modificare", label: "După modificare" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
        q("Înălțimea maximă", {
          type: "number",
          unit: "m",
          min: 0,
          max: 200,
          allowPhotos: false,
        }),
      ]),
      section("Fundație și stabilitate", [
        q("Terenul de sub tălpi este stabil și portant", {
          autoActionPriority: "CRITICAL",
        }),
        q("Tălpile de repartiție sunt montate sub fiecare picior", {
          autoActionPriority: "CRITICAL",
        }),
        q("Schela este verticală, fără abateri vizibile"),
        q("Ancorajele la structură sunt montate conform proiectului", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Ancorajele lipsă sunt cauza clasică a prăbușirii schelelor de fațadă la vânt.",
        }),
        q("Contravântuirile sunt complete pe ambele direcții", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Platforme și protecții", [
        q("Podinele sunt complete, fixate și fără goluri", {
          autoActionPriority: "CRITICAL",
        }),
        q("Podinele nu prezintă fisuri, putrezire sau deformări"),
        q("Balustrada este montată la înălțimea corectă (mână curentă + intermediar)", {
          autoActionPriority: "CRITICAL",
        }),
        q("Bordura de picior este montată pe tot conturul", {
          autoActionPriority: "HIGH",
          helpText: "Împiedică scule și materiale să cadă peste cei de dedesubt.",
        }),
        q("Accesul pe schelă se face pe scări interioare, nu pe elemente structurale", {
          autoActionPriority: "HIGH",
        }),
        q("Plasa de protecție este montată și întreagă (unde e cazul)"),
      ]),
      section("Utilizare", [
        q("Fișa de verificare (eticheta verde/roșie) este afișată la acces", {
          autoActionPriority: "HIGH",
        }),
        q("Sarcina pe podină nu depășește limita admisă"),
        q("Materialele nu sunt stivuite dezordonat pe platformă"),
        q("Zona de sub schelă este delimitată și semnalizată"),
        q("Distanța față de liniile electrice aeriene este respectată", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Turn mobil (dacă e cazul)", [
        q("Roțile sunt blocate în timpul utilizării", {
          autoActionPriority: "CRITICAL",
        }),
        q("Turnul nu este deplasat cu personal sau materiale pe el", {
          autoActionPriority: "CRITICAL",
        }),
        q("Stabilizatorii sunt extinși și sprijiniți"),
      ]),
      section("Concluzie", [
        q("Verdictul verificării", {
          type: "choice",
          options: [
            { id: "apta", label: "Aptă pentru utilizare", score: 1, color: "green" },
            {
              id: "blocata",
              label: "Blocată — interzis accesul",
              score: 0,
              isFailure: true,
              color: "red",
            },
          ],
          autoAction: true,
          autoActionPriority: "CRITICAL",
        }),
        q("Fotografie de ansamblu", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100, signatures: ["Verificator", "Șef de șantier"] },
  ),
};

// ---------------------------------------------------------------------------

export const excavationAudit: SeedTemplate = {
  title: "Audit excavații și lucrări de terasament",
  description:
    "Verificarea sprijinirilor, taluzurilor și accesului la excavații. O surpare de un metru cub de pământ cântărește peste o tonă și ucide în secunde.",
  category: "Construcții",
  icon: "shovel",
  body: tbody(
    [
      section("Date excavație", [
        q("Amplasament", { type: "text", allowPhotos: false }),
        q("Adâncimea maximă", {
          type: "number",
          unit: "m",
          min: 0,
          max: 50,
          allowPhotos: false,
        }),
        q("Tipul terenului", {
          type: "choice",
          options: [
            { id: "stancos", label: "Stâncos / coeziv tare" },
            { id: "coeziv", label: "Coeziv" },
            { id: "necoeziv", label: "Necoeziv / nisipos" },
            { id: "umplutura", label: "Umplutură" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
      ]),
      section("Înainte de săpare", [
        q("Rețelele subterane au fost identificate și marcate", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Cabluri electrice, conducte de gaz, apă, canalizare. Se cer avize de la deținători înainte de orice săpătură.",
        }),
        q("Există aviz și plan de rețele de la deținători", {
          autoActionPriority: "CRITICAL",
        }),
        q("Săpătura manuală este folosită în apropierea rețelelor", {
          autoActionPriority: "HIGH",
        }),
        q("Există proiect de sprijinire pentru adâncimi peste limita admisă", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Stabilitatea pereților", [
        q("Pereții sunt sprijiniți sau taluzați corespunzător", {
          autoActionPriority: "CRITICAL",
        }),
        q("Sprijinirile sunt complete, fără elemente lipsă sau slăbite", {
          autoActionPriority: "CRITICAL",
        }),
        q("Nu există fisuri, desprinderi sau infiltrații pe pereți", {
          autoActionPriority: "CRITICAL",
        }),
        q("Pământul excavat este depozitat la minim 1 m de marginea săpăturii", {
          autoActionPriority: "HIGH",
        }),
        q("Utilajele grele nu circulă în apropierea marginii", {
          autoActionPriority: "HIGH",
        }),
        q("Excavația este verificată zilnic și după ploaie", {
          autoActionPriority: "HIGH",
        }),
      ]),
      section("Acces și protecție", [
        q("Există scări de acces la maxim 8 m distanță de orice punct", {
          autoActionPriority: "HIGH",
        }),
        q("Marginile sunt împrejmuite și semnalizate", {
          autoActionPriority: "CRITICAL",
        }),
        q("Există iluminat și semnalizare pe timp de noapte"),
        q("Se controlează acumularea de apă în săpătură"),
        q("Atmosfera este verificată dacă excavația este adâncă sau lângă canalizare"),
      ]),
      section("Personal", [
        q("Lucrătorii sunt instruiți privind riscul de surpare"),
        q("Nimeni nu lucrează sub sarcini suspendate sau utilaje în funcțiune", {
          autoActionPriority: "CRITICAL",
        }),
        q("Se poartă EIP complet, inclusiv vestă reflectorizantă"),
        q("Fotografie a sprijinirii", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100, signatures: ["Verificator", "Șef de șantier"] },
  ),
};

// ---------------------------------------------------------------------------

export const liftingOperations: SeedTemplate = {
  title: "Audit ridicare sarcini și macarale",
  description:
    "Verificarea macaralelor, dispozitivelor de prindere și a planului de ridicare. Se aplică la macarale turn, automacarale și ridicări cu utilaje.",
  category: "Construcții",
  icon: "crane",
  body: tbody(
    [
      section("Echipament", [
        q("Tipul echipamentului de ridicat", {
          type: "choice",
          options: [
            { id: "turn", label: "Macara turn" },
            { id: "auto", label: "Automacara" },
            { id: "telescopic", label: "Manipulator telescopic" },
            { id: "pod", label: "Pod rulant" },
          ],
          autoAction: false,
          allowPhotos: false,
        }),
        q("Număr de identificare / ISCIR", {
          type: "text",
          allowPhotos: false,
        }),
        q("Verificarea tehnică periodică ISCIR este în termen", {
          autoActionPriority: "CRITICAL",
        }),
        q("Cartea utilajului este disponibilă pe șantier"),
      ]),
      section("Amplasare și stabilitate", [
        q("Terenul de sub utilaj este stabil și nivelat", {
          autoActionPriority: "CRITICAL",
        }),
        q("Calajele sunt montate corect și complet", {
          autoActionPriority: "CRITICAL",
        }),
        q("Distanța față de liniile electrice aeriene este respectată", {
          autoActionPriority: "CRITICAL",
          helpText:
            "Electrocutarea prin apropierea brațului de LEA este o cauză frecventă de deces la ridicări.",
        }),
        q("Distanța față de excavații și taluzuri este sigură"),
        q("Zona de manevră este delimitată și interzisă accesului", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Dispozitive de prindere", [
        q("Cablurile, lanțurile și chingile sunt verificate și marcate", {
          autoActionPriority: "CRITICAL",
        }),
        q("Nu există fire rupte, deformări sau uzură excesivă", {
          autoActionPriority: "CRITICAL",
        }),
        q("Sarcina maximă a dispozitivelor este marcată și respectată", {
          autoActionPriority: "CRITICAL",
        }),
        q("Cârligele au siguranță funcțională", {
          autoActionPriority: "HIGH",
        }),
        q("Dispozitivele scoase din uz sunt retrase efectiv de pe șantier"),
      ]),
      section("Operarea", [
        q("Există plan de ridicare pentru operațiunile complexe", {
          autoActionPriority: "HIGH",
        }),
        q("Macaragiul deține autorizație valabilă", {
          autoActionPriority: "CRITICAL",
        }),
        q("Legătorul de sarcină este instruit și desemnat", {
          autoActionPriority: "HIGH",
        }),
        q("Semnalizarea între legător și macaragiu este stabilită și respectată"),
        q("Nu se ridică sarcini peste personal", {
          autoActionPriority: "CRITICAL",
        }),
        q("Sarcina este ghidată cu frânghii, nu cu mâna", {
          autoActionPriority: "HIGH",
        }),
        q("Limitatoarele de sarcină și de cursă funcționează"),
        q("Operarea este oprită la vânt peste limita admisă", {
          autoActionPriority: "CRITICAL",
        }),
      ]),
      section("Observații", [
        q("Viteza vântului măsurată", {
          type: "number",
          unit: "m/s",
          min: 0,
          max: 50,
          required: false,
          allowPhotos: false,
        }),
        q("Fotografie a zonei de ridicare", { type: "photo", required: false }),
      ]),
    ],
    { threshold: 100, signatures: ["Verificator", "Macaragiu", "Șef de șantier"] },
  ),
};

export const CONSTRUCTII_TEMPLATES: SeedTemplate[] = [
  scaffoldAudit,
  excavationAudit,
  liftingOperations,
];
