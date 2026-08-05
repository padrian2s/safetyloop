import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Configurația învelișului Android.
 *
 * ARHITECTURĂ — de citit înainte de a modifica ceva aici.
 *
 * Aplicația web SafetyLoop este Next.js cu server components, rute API și
 * Prisma. Nu poate fi exportată static, deci nu poate fi împachetată integral
 * în APK. Învelișul încarcă aplicația de la un server, prin `server.url`.
 *
 * Ce câștigi față de PWA-ul din browser:
 *   - cameră nativă (rezoluție și control reale, nu <input capture>)
 *   - GPS nativ, cu permisiuni Android proprii
 *   - prezență în lansatorul de aplicații și distribuție prin Play Store
 *   - bara de stare și splash screen controlate
 *   - bază pentru notificări push native (neimplementat încă)
 *
 * Ce NU rezolvă: primul pornit are nevoie de server accesibil. După aceea,
 * service worker-ul și IndexedDB din aplicația web preiau partea offline —
 * inspecțiile se completează și se trimit fără semnal, exact ca în browser.
 *
 * `server.url` se fixează la momentul `cap sync`, din variabila de mediu
 * SAFETYLOOP_SERVER_URL. Vezi scripts/configure.mjs și README.
 */

const DEFAULT_URL = "http://10.0.2.2:3000";
const serverUrl = process.env.SAFETYLOOP_SERVER_URL?.trim() || DEFAULT_URL;
const isHttp = serverUrl.startsWith("http://");

const config: CapacitorConfig = {
  appId: "com.safetyloop.app",
  appName: "SafetyLoop",

  // Shell local, folosit ca pagină de eroare când serverul nu răspunde.
  webDir: "www",

  server: {
    url: serverUrl,

    // Când serverul nu răspunde, WebView-ul ar afișa pagina de eroare a
    // browserului („net::ERR_CONNECTION_REFUSED"), care nu spune nimic unui
    // inspector din teren. O înlocuim cu shell-ul local din www/.
    errorPath: "index.html",

    // Necesar doar pentru http:// (dezvoltare). Pe https rămâne fals, altfel
    // permitem trafic necriptat degeaba.
    cleartext: isHttp,

    // Origini către care WebView-ul are voie să navigheze. Fără ele, un link
    // extern încearcă să se deschidă în WebView și eșuează.
    allowNavigation: [serverUrl.replace(/^https?:\/\//, "").split("/")[0]],
  },

  android: {
    // Trafic mixt doar în dezvoltare, din același motiv ca `cleartext`.
    allowMixedContent: isHttp,

    // Fără asta, WebView-ul nu deschide selectorul de fișiere/cameră.
    webContentsDebuggingEnabled: isHttp,
  },

  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#0f766e",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#0f766e",
    },
  },
};

export default config;
