#!/usr/bin/env node
/**
 * Repară versiunea platformei iOS din Package.swift după `cap sync`.
 *
 * PROBLEMA
 * Capacitor generează `ios/App/CapApp-SPM/Package.swift` din
 * IPHONEOS_DEPLOYMENT_TARGET și scrie `.iOS(.vNN)`. Pentru ținta noastră,
 * iOS 26, asta devine `.iOS(.v26)` — dar simbolul `.v26` **nu există** în
 * SwiftPM din Xcode 26 (enumerarea se oprește la `.v18`). Apple a trecut la
 * numerotarea după an mai repede decât a fost extinsă enumerarea, iar build-ul
 * eșuează cu „'v26' is unavailable".
 *
 * SOLUȚIA
 * SwiftPM acceptă și forma cu șir: `.iOS("26.0")`. Aceasta funcționează pentru
 * orice versiune, inclusiv cele fără simbol propriu. Scriptul rescrie fișierul
 * după fiecare sync.
 *
 * Fișierul poartă „DO NOT MODIFY — managed by Capacitor CLI", de aceea
 * corectăm automat în loc să edităm manual: orice `cap sync` l-ar suprascrie.
 *
 * De verificat la fiecare actualizare de Capacitor sau Xcode — când SwiftPM
 * capătă `.v26`, scriptul devine inutil și poate fi șters.
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";

const PACKAGE_SWIFT = "ios/App/CapApp-SPM/Package.swift";

if (!existsSync(PACKAGE_SWIFT)) {
  // Platforma iOS nu este adăugată; nimic de făcut.
  process.exit(0);
}

const original = readFileSync(PACKAGE_SWIFT, "utf8");

// `.iOS(.v26)` -> `.iOS("26.0")`, dar numai peste pragul la care simbolurile
// chiar lipsesc. Sub v19 lăsăm forma cu simbol, care este cea idiomatică.
const patched = original.replace(
  /\.iOS\(\.v(\d+)\)/g,
  (match, version) => (Number(version) >= 19 ? `.iOS("${version}.0")` : match),
);

if (patched === original) {
  process.exit(0);
}

writeFileSync(PACKAGE_SWIFT, patched, "utf8");

const before = original.match(/\.iOS\([^)]*\)/)?.[0] ?? "?";
const after = patched.match(/\.iOS\([^)]*\)/)?.[0] ?? "?";
console.log(
  `\x1b[32m✓\x1b[0m Package.swift: ${before} → ${after}` +
    `\x1b[2m\n  (SwiftPM nu are simbolul .v26; forma cu șir este echivalentă)\x1b[0m`,
);
