# Mutarea proiectului mobil pe alt calculator — pas cu pas

Sunt **două proiecte** care merg împreună:

| | |
|---|---|
| `web/` | aplicația web — serverul, baza de date, toată logica |
| `mobile/` | învelișul Android **și iOS** — deschide aplicația web într-un WebView nativ |

Învelișul **nu conține aplicația**. Fără serverul web pornit undeva, APK-ul arată
doar ecranul „Nu pot contacta serverul". Mută-le pe amândouă.

Pentru proiectul web există un ghid separat: [`../web/INSTALARE.md`](../web/INSTALARE.md).

---

## 0. Ce trebuie instalat pe calculatorul nou

| | De unde | Verifică |
|---|---|---|
| **Node 20.9+** | [nodejs.org](https://nodejs.org) | `node -v` |
| **Android Studio** | [developer.android.com/studio](https://developer.android.com/studio) | aduce și JDK 21, și SDK-ul |
| **Xcode 26+** *(doar pentru iOS)* | App Store, doar pe macOS | `xcodebuild -version` |

Android Studio este cea mai simplă cale: instalează într-un pas JDK-ul,
SDK-ul și emulatorul. Nu trebuie să-l folosești ca editor.

La prima pornire, din *SDK Manager* instalează:

- **Android SDK Platform 35** (sau 36)
- **Android SDK Build-Tools 35** (sau 36)
- **Android SDK Platform-Tools** (conține `adb`)
- **Android Emulator** — doar dacă vrei să testezi fără telefon fizic

---

## 1. Ce copiezi și ce NU copiezi

### NU copia

| Folder | De ce |
|---|---|
| `node_modules/` | binare compilate pentru sistemul curent |
| `android/app/build/`, `android/build/` | rezultatul build-ului |
| `android/.gradle/` | cache Gradle, câteva sute de MB |
| `android/local.properties` | conține calea SDK-ului **de pe calculatorul vechi** |
| `*.apk`, `*.keystore` | rezultate și chei |

Toate sunt deja în `.gitignore`.

### DA, copiază `android/` și `ios/`

Aici e o diferență față de multe proiecte Capacitor: folderul `android/`
**conține modificări făcute manual** și nu poate fi regenerat cu
`npx cap add android`:

- `AndroidManifest.xml` — permisiunile pentru cameră, locație și galerie
- `res/mipmap-*/` — iconițele SafetyLoop
- `res/drawable-*/splash.png` — ecranul de pornire
- `res/values/ic_launcher_background.xml` — culoarea de brand

La fel și `ios/`:

- `Info.plist` — textele de permisiune în română, orientarea, ATS
- `Assets.xcassets/` — iconița și splash-ul
- `App.xcodeproj` — ținta iOS 26 și restrângerea la iPhone

Dacă le ștergi și regenerezi, **pierzi toate acestea**: pe Android rămâi cu doar
`INTERNET` și iconițele Capacitor, pe iOS cu ținta implicită iOS 15 și fără
texte de permisiune (Apple respinge trimiterea).

### Arhivare rapidă

```bash
cd /calea/catre/safetyloop-mobile
rm -rf node_modules android/app/build android/build android/.gradle
rm -f android/local.properties
rm -rf ios/App/build ios/App/App.xcodeproj/project.xcworkspace/xcuserdata
rm -rf ios/App/CapApp-SPM/.build
cd ..
zip -r safetyloop-mobile.zip safetyloop-mobile
```

Rezultă câțiva MB în loc de peste un GB.

---

## 2. Instalează dependențele

```bash
cd mobile
npm install
```

---

## 3. Spune-i unde sunt JDK-ul și SDK-ul

Gradle are nevoie de amândouă. Nu copia `local.properties` — se rezolvă din
variabile de mediu:

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
```

Pe Windows (PowerShell):

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
```

Ca să nu le scrii de fiecare dată, pune-le în `~/.zshrc` (macOS) sau în
variabilele de sistem (Windows).

Verifică:

```bash
java -version              # trebuie 21
ls "$ANDROID_HOME/platforms"   # trebuie să existe android-35 sau android-36
```

---

## 3b. Doar pentru iOS: descarcă platforma

Xcode 26 **nu mai include platforma iOS** la instalare. Fără ea nu se poate
compila nici măcar pentru simulator — `xcodebuild` răspunde
„Found no destinations for the scheme 'App'".

```bash
xcodebuild -downloadPlatform iOS
```

Sau din *Xcode → Settings → Components*. Are câțiva GB și îți trebuie spațiu
liber și pentru dezarhivare — verifică întâi cu `df -h /`.

CocoaPods **nu** este necesar. Capacitor 8 folosește Swift Package Manager;
dependențele se descarcă la primul build.

---

## 4. Pornește aplicația web

Învelișul nu face nimic fără ea.

```bash
cd ../web
npm install && npm run setup     # dacă e prima dată pe acest calculator
npm run dev
```

---

## 5. Alege adresa serverului

Aceasta se **fixează în APK** la build. O schimbi → reconstruiești.

| Unde testezi | Adresa |
|---|---|
| Simulator iOS | `http://localhost:3000` |
| Emulator Android | `http://10.0.2.2:3000` |
| Telefon fizic (ambele) | `http://<IP-ul-calculatorului>:3000` |
| Server real | `https://safetyloop.exemplu.ro` |

Cele două emulatoare diferă: simulatorul iOS partajează rețeaua Mac-ului, deci
`localhost` merge. Emulatorul Android are nevoie de aliasul `10.0.2.2`. Pe
telefon fizic, niciunul — `localhost` acolo înseamnă telefonul însuși.

Pentru telefon, află IP-ul:

```bash
ipconfig getifaddr en0      # macOS
ipconfig                    # Windows
```

...și pornește serverul web ascultând pe toate interfețele, nu doar localhost:

```bash
cd ../web && npx next dev -H 0.0.0.0
```

---

## 6. Construiește și instalează

Cu un emulator pornit sau un telefon conectat prin USB (cu depanare USB activată):

```bash
# Android
export SAFETYLOOP_SERVER_URL="http://10.0.2.2:3000"
npm run run:android

# iOS
export SAFETYLOOP_SERVER_URL="http://localhost:3000"
npm run run:ios
```

Sau doar artefactul:

```bash
npm run build:debug      # android/app/build/outputs/apk/debug/app-debug.apk
npm run build:ios        # .app pentru simulator
```

Primul build durează 3–10 minute — Gradle descarcă dependențele. Următoarele
sunt sub un minut.

---

## Rezumat — toate comenzile

```bash
# o singură dată pe calculatorul nou
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
npm install

# de fiecare dată
cd ../web && npm run dev &          # serverul web
cd ../mobile
export SAFETYLOOP_SERVER_URL="http://10.0.2.2:3000"   # localhost:3000 pentru iOS
npm run run:android                                    # sau run:ios
```

---

## Cum pornești un emulator Android

Dacă nu ai niciunul, creează-l din Android Studio: *Device Manager* → *Add a
device* → alege un Pixel → alege o imagine de sistem cu **Google Play** și
arhitectura potrivită calculatorului (`arm64-v8a` pe Mac cu Apple Silicon,
`x86_64` pe Intel/AMD).

Din linia de comandă:

```bash
"$ANDROID_HOME/emulator/emulator" -list-avds
"$ANDROID_HOME/emulator/emulator" -avd NUMELE_AVD &

# așteaptă pornirea completă
adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 1; done'
```

> **Atenție la arhitectură.** Un AVD configurat pentru `arm` pe 32 de biți nu
> mai pornește pe emulatoarele recente — dă `CPU Architecture 'arm' is not
> supported`. Recreează-l cu `arm64-v8a` sau `x86_64`.

---

## Cum pornești un simulator iOS

După ce ai descărcat platforma (pasul 3b), Xcode creează singur câteva
simulatoare. Verifică:

```bash
xcrun simctl list devices available | grep iPhone
```

Dacă lista e goală, creează unul:

```bash
xcrun simctl list runtimes                    # vezi ce versiune ai
xcrun simctl create "iPhone 17" \
  com.apple.CoreSimulator.SimDeviceType.iPhone-17 \
  com.apple.CoreSimulator.SimRuntime.iOS-26-0
```

Pornire:

```bash
open -a Simulator
xcrun simctl boot "iPhone 17"     # sau lasă Simulator să pornească ultimul folosit
```

Apoi `npm run run:ios` alege simulatorul pornit.

> **Simulatorul nu are cameră reală.** Butonul „Adaugă foto" va deschide
> selectorul de poze, nu camera. Ca să testezi fluxul complet cu camera, ai
> nevoie de un iPhone fizic — vezi secțiunea următoare.

---

## Testarea pe un iPhone fizic

Aici e partea care diferă cel mai mult de Android. Pe Android ajunge să
activezi depanarea USB; pe iOS, orice aplicație trebuie **semnată**, chiar și
pentru testare pe telefonul tău.

### 1. Ai nevoie de un cont Apple

Un **Apple ID obișnuit este suficient** pentru testare — nu trebuie contul
plătit de 99 $/an. Diferențele:

| | Apple ID gratuit | Apple Developer Program (99 $/an) |
|---|---|---|
| Instalare pe propriul iPhone | ✅ | ✅ |
| Valabilitate | **7 zile**, apoi aplicația nu mai pornește | 1 an |
| Număr de aplicații | max. 3 active | nelimitat |
| TestFlight / App Store | ❌ | ✅ |

Pentru „vreau doar să văd cum arată pe telefon", contul gratuit e suficient —
dar ține minte că peste 7 zile trebuie reinstalată.

### 2. Adaugă contul în Xcode

*Xcode → Settings → Accounts → +* → Apple ID.

### 3. Configurează semnarea

```bash
npm run open:ios
```

În Xcode: selectează proiectul **App** în stânga → tab-ul **Signing &
Capabilities** →

- bifează **Automatically manage signing**
- la **Team**, alege contul tău (apare ca „Numele Tău (Personal Team)")

### 4. Schimbă Bundle Identifier

Aceasta este greșeala care blochează cel mai des. `com.safetyloop.app` este un
identificator pe care îl folosește proiectul; cu un cont gratuit, Apple îți dă
eroarea *„failed to register bundle identifier"* dacă cineva l-a înregistrat
deja.

Schimbă-l în ceva unic pentru tine, în același tab **Signing & Capabilities**:

```
com.numeletau.safetyloop
```

> Dacă îl schimbi, schimbă-l și în `capacitor.config.ts` (`appId`), altfel cele
> două vor diverge la următorul `cap sync`.

### 5. Conectează iPhone-ul și rulează

1. Conectează telefonul prin cablu, deblochează-l, apasă **Trust / Ai încredere**
2. Pe iPhone: *Setări → Confidențialitate și securitate → Mod dezvoltator* →
   activează (iOS 16+). Telefonul repornește.
3. În Xcode, alege telefonul din lista de dispozitive, sus.
4. Apasă ▶︎ sau, din terminal:

```bash
export SAFETYLOOP_SERVER_URL="http://192.168.1.42:3000"   # IP-ul Mac-ului
npm run run:ios
```

### 6. Acceptă certificatul pe telefon

La prima instalare, aplicația **nu pornește** și primești
*„Untrusted Developer"*. Este normal cu un cont gratuit.

Pe iPhone: *Setări → General → VPN și gestionare dispozitiv* → alege contul tău
→ **Ai încredere**.

După asta aplicația pornește.

### 7. Serverul trebuie să fie vizibil din rețea

Ca și pe Android: telefonul și Mac-ul pe aceeași rețea Wi-Fi, iar serverul web
pornit cu `-H 0.0.0.0`:

```bash
cd ../web && npx next dev -H 0.0.0.0
```

`localhost` funcționează doar pe simulator, nu pe telefon.

---

## Probleme frecvente

### `SDK location not found`

`ANDROID_HOME` nu e setat sau arată greșit. Verifică:

```bash
ls "$ANDROID_HOME/platforms"
```

Dacă e gol, SDK-ul e în altă parte — caută-l în Android Studio: *Settings →
Languages & Frameworks → Android SDK*, câmpul *Android SDK Location*.

### `Unsupported class file major version` sau erori de Java

Gradle rulează pe alt JDK. Capacitor 8 cere **JDK 21**:

```bash
java -version
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
```

JDK 17 sau 11 nu sunt suficiente.

### Ecran alb sau „Nu pot contacta serverul"

Cel mai frecvent: serverul web nu rulează, sau adresa e greșită.

```bash
curl http://localhost:3000/login          # de pe calculator
adb shell curl http://10.0.2.2:3000/login # din emulator
```

Pe telefon fizic verifică și că e pe aceeași rețea Wi-Fi și că firewall-ul
calculatorului nu blochează portul 3000.

### Am schimbat adresa, dar aplicația merge la cea veche

`server.url` se fixează la `cap sync`. Rulează din nou cu variabila nouă:

```bash
export SAFETYLOOP_SERVER_URL="http://192.168.1.42:3000"
npm run run:device
```

### `INSTALL_FAILED_UPDATE_INCOMPATIBLE`

Există o versiune instalată, semnată cu altă cheie (de exemplu de pe celălalt
calculator). Dezinstaleaz-o:

```bash
adb uninstall com.safetyloop.app
```

### Iconițele arată ca cele Capacitor, nu SafetyLoop

Ai regenerat `android/` cu `npx cap add android`. Recuperează folderul din
arhivă sau regenerează iconițele — comanda e în [`README.md`](./README.md).

### iOS: `'v26' is unavailable`

`Package.swift` a fost regenerat de `cap sync` cu `.iOS(.v26)`, simbol care nu
există în SwiftPM. Rulează `npm run postsync` — sau folosește `npm run sync:ios`,
care îl aplică automat.

### iOS: `Found no destinations for the scheme 'App'`

Platforma iOS nu este descărcată. Vezi pasul 3b.

### iOS: aplicația nu se instalează pe iPhone-ul meu

Ținta minimă este iOS 26, deci iPhone 11 și mai nou. Pe modele mai vechi nu
apare deloc ca instalabilă. Se coboară pragul în `App.xcodeproj` și în
`CapApp-SPM/Package.swift`.

### iOS: `Failed to register bundle identifier`

`com.safetyloop.app` este deja înregistrat de altcineva. Schimbă-l cu ceva
unic în *Signing & Capabilities* și în `capacitor.config.ts`.

### iOS: `Untrusted Developer` la pornirea aplicației

Normal cu un cont Apple gratuit. Pe iPhone: *Setări → General → VPN și
gestionare dispozitiv* → contul tău → **Ai încredere**.

### iOS: aplicația a mers, iar acum nu mai pornește

Profilul unui cont gratuit expiră după **7 zile**. Reinstaleaz-o cu
`npm run run:ios`. Ca să scapi de asta, îți trebuie Apple Developer Program.

### iOS: `Signing for "App" requires a development team`

Nu ai ales echipa. *Xcode → App → Signing & Capabilities → Team*.

### iOS: telefonul nu apare în Xcode

Deblochează-l, apasă *Trust* la dialogul de pe telefon, și activează *Mod
dezvoltator* din *Setări → Confidențialitate și securitate* (iOS 16+).

### Gradle nu descarcă nimic / eroare de rețea

Ești probabil în spatele unui proxy. Pune-l în `~/.gradle/gradle.properties`:

```properties
systemProp.http.proxyHost=proxy.firma.ro
systemProp.http.proxyPort=8080
systemProp.https.proxyHost=proxy.firma.ro
systemProp.https.proxyPort=8080
```

---

## Dacă muți un proiect deja publicat în magazine

Aici nu contează codul — el se copiază oricum. Contează **identitatea de
semnare**, care nu este în repository și nu trebuie să fie.

### Android — Play Store

Fișierul `.keystore` cu care ai semnat prima versiune. Dacă îl pierzi, nu mai
poți publica actualizări pentru aplicația respectivă — **niciodată**. Google nu
are cum să te ajute.

Copiază-l separat, criptat, împreună cu parolele lui. Ține o copie de rezervă
în altă parte decât laptopul.

> Excepție: dacă ai activat *Play App Signing*, Google păstrează cheia finală,
> iar tu deții doar cheia de upload — care **poate** fi resetată prin suport.
> Verifică în Play Console ce ai activat, înainte să presupui că ești pierdut.

### iOS — App Store

Nu ai un fișier echivalent de mutat manual. Certificatele și profilurile sunt
legate de contul Apple Developer, iar pe Mac-ul nou:

1. Adaugi același Apple ID în *Xcode → Settings → Accounts*
2. *Download Manual Profiles*, sau lași **Automatically manage signing** să
   regenereze ce trebuie

Dacă ai exportat certificatul de distribuție ca `.p12`, îl imporți în
*Keychain Access*. Dacă nu îl mai ai, îl poți revoca și recrea din
[developer.apple.com](https://developer.apple.com) — spre deosebire de Android,
aici nu pierzi aplicația.

**Bundle Identifier-ul, în schimb, este definitiv.** Odată publicată o
aplicație cu `com.exemplu.safetyloop`, identificatorul nu se mai poate schimba.
