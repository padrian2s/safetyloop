#!/usr/bin/env node
/**
 * Verifică adresa serverului înainte de `cap sync` și explică greșelile
 * frecvente în loc să le lase să producă un ecran alb pe telefon.
 *
 * Regulile diferă pe platforme, de aceea nu respinge nimic categoric:
 *   - simulatorul iOS partajează rețeaua Mac-ului, deci `localhost` FUNCȚIONEAZĂ
 *   - emulatorul Android nu, și are nevoie de aliasul 10.0.2.2
 *   - niciun dispozitiv fizic nu funcționează cu `localhost`
 *
 * Rulează automat prin `npm run sync`.
 */

import { networkInterfaces } from "node:os";

const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const GREEN = "\x1b[32m";
const DIM = "\x1b[2m";
const RESET = "\x1b[0m";

const DEFAULT_URL = "http://10.0.2.2:3000";
const url = (process.env.SAFETYLOOP_SERVER_URL || "").trim();
const effective = url || DEFAULT_URL;

function localIPs() {
  const out = [];
  for (const [name, addrs] of Object.entries(networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family === "IPv4" && !a.internal) out.push({ name, address: a.address });
    }
  }
  return out;
}

function fail(message, hint) {
  console.error(`\n${RED}✗ ${message}${RESET}`);
  if (hint) console.error(`${DIM}${hint}${RESET}\n`);
  process.exit(1);
}

if (!url) {
  console.log(
    `\n${YELLOW}⚠ SAFETYLOOP_SERVER_URL nu este setat.${RESET}\n` +
      `${DIM}Se folosește implicit ${DEFAULT_URL} — adresa prin care EMULATORUL Android\n` +
      `vede localhost-ul calculatorului. Pentru iOS folosește http://localhost:3000.${RESET}`,
  );
}

let parsed;
try {
  parsed = new URL(effective);
} catch {
  fail(
    `SAFETYLOOP_SERVER_URL nu este o adresă validă: "${effective}"`,
    'Exemplu: SAFETYLOOP_SERVER_URL="http://192.168.1.42:3000" npm run sync',
  );
}

if (!/^https?:$/.test(parsed.protocol)) {
  fail(`Protocol nesuportat: ${parsed.protocol}`, "Folosește http:// sau https://.");
}

const port = parsed.port || "3000";
const ips = localIPs();
const warnings = [];

// `localhost` este corect pe simulatorul iOS și greșit peste tot în rest.
// Nu îl respingem — doar spunem clar unde funcționează.
if (["localhost", "127.0.0.1", "::1"].includes(parsed.hostname)) {
  warnings.push(
    `"${parsed.hostname}" funcționează DOAR pe simulatorul iOS, care partajează\n` +
      "  rețeaua Mac-ului.\n" +
      `    • emulator Android: http://10.0.2.2:${port}\n` +
      `    • telefon fizic:    http://<IP-ul-calculatorului>:${port}` +
      (ips.length
        ? "\n\n  IP-uri detectate:\n" +
          ips.map((i) => `      ${i.address}   ${DIM}(${i.name})${RESET}`).join("\n")
        : ""),
  );
}

if (parsed.hostname === "10.0.2.2") {
  warnings.push(
    "10.0.2.2 este valabil DOAR pe emulatorul Android. Pe simulatorul iOS\n" +
      `  folosește http://localhost:${port}, pe telefon fizic IP-ul din rețea.`,
  );
}

if (parsed.protocol === "http:") {
  warnings.push(
    "Server pe HTTP. Camera și geolocația native funcționează (sunt permisiuni\n" +
      "  de sistem, nu API-uri web), dar aplicația web rulează în context\n" +
      "  nesecurizat: service worker-ul NU se înregistrează, deci partea offline\n" +
      "  dispare. Pentru testarea offline reală folosește https.",
  );
}

for (const w of warnings) {
  console.log(`\n${YELLOW}⚠${RESET} ${w}`);
}

console.log(
  `\n${GREEN}✓${RESET} Aplicația se va conecta la ${GREEN}${effective}${RESET}` +
    `${DIM}\n  (fixat în aplicație la acest sync — reconstruiește dacă schimbi adresa)${RESET}\n`,
);
