# SafetyLoop — aplicația mobilă

Învelișul nativ **Android și iOS** pentru [SafetyLoop](../web),
construit cu Capacitor 8. Un singur proiect, două platforme, aceeași
configurație și aceleași pluginuri.

---

## Ce este, de fapt

Aplicația web SafetyLoop este Next.js cu server components, rute API și Prisma.
**Nu poate fi exportată static**, deci nu poate fi împachetată integral într-un
APK — asta ar însemna rescrierea aplicației, nu împachetarea ei.

Ce face acest proiect: pornește un `WebView` nativ care încarcă aplicația de la
un server, și îi dă acces la capabilitățile telefonului.

### Ce câștigi față de PWA-ul din browser

| | Browser mobil | Aplicația Android |
|---|---|---|
| Cameră | `<input capture>` — trece prin selector, pierde orientarea EXIF pe unele telefoane, fără control de rezoluție | Cameră nativă, 1440px / calitate 72, orientare corectată |
| GPS | `navigator.geolocation` | Plugin nativ, cu dialogul de permisiuni Android |
| Instalare | „Adaugă pe ecranul principal", pași manuali | Din lansator, ca orice aplicație |
| Distribuție | Trimiți un link | Play Store sau APK intern |
| Feedback tactil | — | Vibrație la confirmarea răspunsului (contează cu mănuși) |
| Bară de stare / splash | Ce decide browserul | Controlate |

### Ce NU rezolvă

**Primul pornit are nevoie de server accesibil.** Nu există copie locală a
aplicației în APK. După prima încărcare, service worker-ul și IndexedDB din
aplicația web preiau partea offline — inspecțiile se completează, se
fotografiază, se semnează și se trimit fără semnal, exact ca în browser.

Dacă ai nevoie de aplicație complet funcțională **fără server la prima
pornire**, asta cere rescrierea paginilor server-rendered ca client components
plus un API separat. Este o rescriere, nu o setare.

---

> Muți proiectul pe alt calculator? Vezi [`INSTALARE.md`](./INSTALARE.md) —
> pas cu pas, inclusiv ce NU trebuie copiat și de ce folderul `android/` face
> excepție.

## Cerințe

Comune:

- **Node 20.9+**
- Serverul web SafetyLoop pornit undeva accesibil

Pentru **Android**:

- **JDK 21** — cel din Android Studio este suficient:
  `/Applications/Android Studio.app/Contents/jbr/Contents/Home`
- **Android SDK** cu platform 35 sau 36 și build-tools corespunzătoare

Pentru **iOS** (doar pe macOS):

- **Xcode 26+**
- **Platforma iOS descărcată** — Xcode 26 nu o mai include implicit.
  `xcodebuild -downloadPlatform iOS` sau *Xcode → Settings → Components*.
  Are câțiva GB; fără ea nu se poate compila nici măcar pentru simulator.
- CocoaPods **nu** este necesar: Capacitor 8 folosește Swift Package Manager.

---

## Rulare, pas cu pas

### 1. Instalează dependențele

```bash
npm install
```

### 2. Pornește aplicația web

În celălalt proiect:

```bash
cd ../web
npm run dev
```

### 3. Alege adresa serverului

Aceasta se **fixează în APK** la momentul `sync`. Dacă o schimbi, reconstruiești.

| Unde rulezi | Adresa |
|---|---|
| **Simulator iOS** | `http://localhost:3000` — simulatorul partajează rețeaua Mac-ului |
| **Emulator Android** | `http://10.0.2.2:3000` — aliasul prin care emulatorul vede localhost-ul |
| Telefon fizic (ambele) | `http://<IP-ul-calculatorului>:3000` |
| Server real | `https://safetyloop.exemplu.ro` |

Cele două emulatoare se comportă diferit: `localhost` funcționează pe iOS și
nu funcționează pe Android. `npm run sync` verifică adresa și avertizează cu
sfatul potrivit fiecărei platforme.

### 4. Construiește și instalează

**Android:**

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export SAFETYLOOP_SERVER_URL="http://10.0.2.2:3000"
npm run run:android
```

**iOS:**

```bash
export SAFETYLOOP_SERVER_URL="http://localhost:3000"
npm run run:ios
```

Doar artefactul, fără instalare:

```bash
npm run build:debug      # APK Android
npm run build:ios        # .app pentru simulator
```

Sau deschide în IDE:

```bash
npm run open:android     # Android Studio
npm run open:ios         # Xcode
```

---

## Pentru telefon fizic

1. Află IP-ul calculatorului:
   ```bash
   ipconfig getifaddr en0        # macOS
   ```
2. Pornește serverul web **ascultând pe toate interfețele**, nu doar localhost:
   ```bash
   cd ../web && npx next dev -H 0.0.0.0
   ```
3. Construiește cu acel IP:
   ```bash
   export SAFETYLOOP_SERVER_URL="http://192.168.1.42:3000"
   npm run run:device
   ```
4. Telefonul trebuie să fie pe aceeași rețea Wi-Fi, cu depanarea USB activată.

### Atenție la HTTP vs HTTPS

Camera și GPS-ul **funcționează** pe http, pentru că în învelișul nativ sunt
permisiuni Android, nu API-uri web.

Dar **service worker-ul nu se înregistrează în context nesecurizat**. Pe `http://`
pierzi exact partea offline a aplicației web. Pentru testarea offline reală,
serverul trebuie să fie pe https:

```bash
cd ../web && npm run dev:https
export SAFETYLOOP_SERVER_URL="https://192.168.1.42:3000"
```

---

## Specific iOS

### Ținta minimă: iOS 26

Setată în `ios/App/App.xcodeproj` (`IPHONEOS_DEPLOYMENT_TARGET = 26.0`) și în
`ios/App/CapApp-SPM/Package.swift`.

**Ce excluzi cu asta:** iOS 26 rulează pe iPhone 11 și mai nou. iPhone X, XR,
XS și tot ce e mai vechi nu pot instala aplicația. Pentru o aplicație de teren,
unde firmele țin telefoane vechi ani buni, merită verificat ce au oamenii în
mână înainte de a fixa pragul aici. Se coboară schimbând ambele locuri.

### Corecția automată `.v26`

Capacitor generează `Package.swift` din ținta Xcode și scrie `.iOS(.v26)`. Acel
simbol **nu există** în SwiftPM din Xcode 26 — enumerarea se oprește la `.v18`,
pentru că Apple a trecut la numerotarea după an mai repede decât a fost extinsă.
Build-ul eșuează cu `'v26' is unavailable`.

`scripts/fix-spm-platform.mjs` rescrie automat în `.iOS("26.0")`, forma cu șir
pe care SwiftPM o acceptă. Rulează ca `postsync`, deci după fiecare `cap sync`.
Când SwiftPM capătă `.v26`, scriptul poate fi șters.

### Doar iPhone, doar portret

`TARGETED_DEVICE_FAMILY = 1` și o singură orientare în `Info.plist`. Ecranul de
captură este proiectat pentru o mână, cu acțiunile în zona degetului mare.

### Textele de permisiune

Sunt în `Info.plist` și **se afișează literal** în dialogurile iOS. Apple
respinge formulările vagi de tipul „aplicația are nevoie de cameră" — trebuie
spus la ce anume se folosește. Cele scrise explică rolul în inspecție.

`CFBundleDevelopmentRegion` este `ro`, deci și dialogurile de sistem apar în
română.

### `NSAllowsLocalNetworking`

Prezent în `Info.plist` ca să meargă serverul pe `http://` în dezvoltare.
**Șterge blocul `NSAppTransportSecurity` înainte de a trimite în App Store** —
Apple cere justificare pentru excepțiile ATS.

---

## Cum se leagă de aplicația web

Codul nativ este apelat prin `src/lib/native.ts` **din proiectul web**. Acel
modul detectează `window.Capacitor` la runtime și, dacă lipsește, totul cade
înapoi pe calea din browser.

Deliberat **nu importă `@capacitor/*`**: proiectul web nu capătă nicio
dependență nouă și nu trebuie reconstruit când se schimbă ceva aici.

Ce este conectat:

| Funcție | Fișier în proiectul web |
|---|---|
| `takeNativePhoto()` | `src/components/capture/photo-input.tsx` |
| `getNativePosition()` | `src/components/capture/question-card.tsx` |
| `tapFeedback()` | disponibil, încă neconectat |

---

## Structura proiectului

```
capacitor.config.ts      configurația; citește SAFETYLOOP_SERVER_URL
scripts/configure.mjs    verifică adresa înainte de sync, explică greșelile
www/index.html           shell local — pagina afișată când serverul nu răspunde
assets/                  sursele SVG pentru iconițe și splash
scripts/fix-spm-platform.mjs  corectează .v26 -> "26.0" după fiecare sync
android/                 proiectul nativ Android (Android Studio)
  app/src/main/AndroidManifest.xml    permisiuni — editat manual
  app/src/main/res/                   iconițe și splash generate din assets/
ios/                     proiectul nativ iOS (Xcode)
  App/App/Info.plist                  permisiuni și orientare — editat manual
  App/App/Assets.xcassets/            iconiță și splash generate din assets/
  App/CapApp-SPM/Package.swift        dependențele native (SPM, nu CocoaPods)
```

### Regenerarea iconițelor

```bash
RES=android/app/src/main/res
for spec in "mdpi:48:108" "hdpi:72:162" "xhdpi:96:216" "xxhdpi:144:324" "xxxhdpi:192:432"; do
  D=${spec%%:*}; rest=${spec#*:}; LEG=${rest%%:*}; FG=${rest##*:}
  rsvg-convert -w $LEG -h $LEG assets/icon-legacy.svg -o "$RES/mipmap-$D/ic_launcher.png"
  rsvg-convert -w $LEG -h $LEG assets/icon-legacy.svg -o "$RES/mipmap-$D/ic_launcher_round.png"
  rsvg-convert -w $FG  -h $FG  assets/icon-foreground.svg -o "$RES/mipmap-$D/ic_launcher_foreground.png"
done
```

Necesită `rsvg-convert` (`brew install librsvg`).

---

## Permisiuni

`AndroidManifest.xml` este **editat manual** — Capacitor generează doar
`INTERNET`. Modificările sunt comentate în fișier. Rezumat:

| Permisiune | Pentru ce |
|---|---|
| `INTERNET`, `ACCESS_NETWORK_STATE` | încărcarea aplicației, starea conexiunii |
| `CAMERA` | fotografii ca dovadă la neconformități |
| `READ_MEDIA_IMAGES` (33+) / `READ_EXTERNAL_STORAGE` (≤32) | alegerea unei poze existente |
| `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` | marcarea GPS a inspecției |
| `VIBRATE` | adăugată automat de pluginul Haptics |

`android:allowBackup="false"` este intenționat: copia de rezervă Android ar
include cookie-ul de sesiune și ciornele din IndexedDB, care conțin fotografii
de pe amplasamente.

Camera și GPS-ul sunt declarate `required="false"`, ca aplicația să se instaleze
și pe tablete fără ele.

---

## Înainte de Play Store

Build-ul debug este semnat cu cheia de depanare și **nu poate fi publicat**.

1. **Generează o cheie de semnare** și păstreaz-o în siguranță — dacă o pierzi,
   nu mai poți actualiza aplicația niciodată:
   ```bash
   keytool -genkey -v -keystore safetyloop-release.keystore \
     -alias safetyloop -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Configureaz-o în `android/app/build.gradle` (`signingConfigs`), cu parolele
   în `~/.gradle/gradle.properties`, **nu** în repository.
3. Serverul trebuie să fie pe **https** cu certificat valid. Cookie-ul de
   sesiune este marcat `secure` în producție — pe http autentificarea nu
   funcționează deloc.
4. Play Store cere un App Bundle, nu APK:
   ```bash
   cd android && ./gradlew bundleRelease
   ```
5. Pregătește politica de confidențialitate: aplicația cere cameră și locație,
   iar Play Console cere declararea lor în secțiunea *Data safety*.

---

## Probleme frecvente

### Ecran alb la pornire

Serverul nu răspunde. Ar trebui să vezi shell-ul local cu adresa configurată și
cauzele posibile — dacă vezi alb, verifică `adb logcat | grep -i capacitor`.

### „net::ERR_CLEARTEXT_NOT_PERMITTED"

Adresa este http, dar build-ul s-a făcut fără `cleartext`. Reconstruiește cu
`SAFETYLOOP_SERVER_URL` setat pe http — `capacitor.config.ts` activează
`cleartext` automat pentru http.

### Camera se deschide, dar poza nu apare

Verifică permisiunea în *Setări → Aplicații → SafetyLoop → Permisiuni*. La primul
refuz, Android nu mai cere din nou.

### Am schimbat adresa serverului, dar aplicația merge tot la cea veche

`server.url` se fixează la `cap sync`. Rulează din nou `npm run sync` cu
variabila nouă și reinstalează.

### Modificările din aplicația web nu apar

Aplicația încarcă de la server, deci reîncarcă pagina (trage în jos). Dacă tot
nu apar, service worker-ul servește o versiune veche — dezinstalează și
reinstalează aplicația.

---

## Vulnerabilități raportate de `npm audit`

Trei avertismente `moderate`, toate în lanțul
`@capacitor/cli` → `xcode` → `uuid`. Este dependență **de dezvoltare**, folosită
pentru manipularea proiectelor iOS (pe care nici nu le avem), și **nu ajunge în
APK**. Nu merită urmărită; `npm audit fix --force` ar downgrada CLI-ul.
