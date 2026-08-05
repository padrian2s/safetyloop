"use client";

/**
 * Punte către capabilitățile native, când aplicația rulează în învelișul
 * Android (Capacitor). În browser, totul aici răspunde „nu sunt disponibil"
 * și apelantul rămâne pe calea web.
 *
 * Detecția se face pe `window.Capacitor`, injectat de învelișul nativ — DELIBERAT
 * fără a importa `@capacitor/*`. Proiectul web nu capătă nicio dependență nouă
 * și nu trebuie reconstruit când se schimbă ceva în proiectul Android.
 *
 * Proiectul Android: ../mobile
 */

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: Record<string, unknown>;
}

declare global {
  interface Window {
    Capacitor?: CapacitorGlobal;
  }
}

function cap(): CapacitorGlobal | null {
  if (typeof window === "undefined") return null;
  return window.Capacitor ?? null;
}

/** True doar în APK-ul Android, nu în browserul mobil. */
export function isNative(): boolean {
  const c = cap();
  return Boolean(c?.isNativePlatform?.());
}

export function platform(): "android" | "ios" | "web" {
  const p = cap()?.getPlatform?.();
  return p === "android" || p === "ios" ? p : "web";
}

function plugin<T>(name: string): T | null {
  const p = cap()?.Plugins?.[name];
  return (p as T) ?? null;
}

// ------------------------------------------------------------------ cameră

interface CameraPlugin {
  getPhoto(options: Record<string, unknown>): Promise<{ dataUrl?: string }>;
  checkPermissions(): Promise<{ camera: string; photos: string }>;
  requestPermissions(opts?: { permissions?: string[] }): Promise<{
    camera: string;
    photos: string;
  }>;
}

export interface NativePhotoResult {
  dataUrl: string;
}

/**
 * Fotografie prin camera nativă.
 *
 * Returnează null când nu suntem în nativ — apelantul trebuie să cadă înapoi pe
 * `<input type="file" capture>`. Aruncă doar dacă utilizatorul a refuzat
 * permisiunea sau plugin-ul a eșuat, ca să putem arăta un mesaj util.
 *
 * Calitatea este 72 și latura maximă 1440, aceleași valori ca `compressImage`
 * din utils.ts — media este principalul cost de stocare (PRD §9.2) și nu are
 * rost să comprimăm de două ori.
 */
export async function takeNativePhoto(
  source: "camera" | "gallery" = "camera",
): Promise<NativePhotoResult | null> {
  const Camera = plugin<CameraPlugin>("Camera");
  if (!isNative() || !Camera) return null;

  const result = await Camera.getPhoto({
    quality: 72,
    width: 1440,
    allowEditing: false,
    resultType: "dataUrl",
    source: source === "camera" ? "CAMERA" : "PHOTOS",
    correctOrientation: true,
    // Fără asta, pozele făcute în aplicație rămân în galeria telefonului —
    // dovezi de pe amplasamente în rola foto personală a inspectorului.
    saveToGallery: false,
    promptLabelHeader: "Fotografie",
    promptLabelPhoto: "Alege din galerie",
    promptLabelPicture: "Fă o poză",
    promptLabelCancel: "Anulează",
  });

  if (!result?.dataUrl) return null;
  return { dataUrl: result.dataUrl };
}

// ------------------------------------------------------------------ locație

interface GeolocationPlugin {
  getCurrentPosition(options?: Record<string, unknown>): Promise<{
    coords: { latitude: number; longitude: number; accuracy: number };
  }>;
  requestPermissions(): Promise<{ location: string }>;
}

export interface NativePosition {
  latitude: number;
  longitude: number;
  accuracy: number;
}

/**
 * Coordonate GPS native. Returnează null în web, unde `navigator.geolocation`
 * este oricum disponibil și suficient.
 */
export async function getNativePosition(
  timeoutMs = 10_000,
): Promise<NativePosition | null> {
  const Geolocation = plugin<GeolocationPlugin>("Geolocation");
  if (!isNative() || !Geolocation) return null;

  const perm = await Geolocation.requestPermissions().catch(() => null);
  if (perm && perm.location !== "granted") {
    throw new Error("Permisiunea de localizare a fost refuzată");
  }

  const pos = await Geolocation.getCurrentPosition({
    enableHighAccuracy: true,
    timeout: timeoutMs,
    maximumAge: 60_000,
  });

  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracy: pos.coords.accuracy,
  };
}

// ------------------------------------------------------------------ haptic

interface HapticsPlugin {
  impact(options: { style: string }): Promise<void>;
}

/**
 * Vibrație scurtă la confirmarea unui răspuns. Contează mai mult decât pare:
 * cu mănuși și în zgomot de hală, feedbackul tactil este singurul care ajunge.
 * No-op în browser.
 */
export function tapFeedback(strength: "light" | "medium" = "light"): void {
  const Haptics = plugin<HapticsPlugin>("Haptics");
  if (!isNative() || !Haptics) return;
  void Haptics.impact({ style: strength === "light" ? "LIGHT" : "MEDIUM" }).catch(
    () => undefined,
  );
}
