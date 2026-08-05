"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Trash2, X } from "lucide-react";
import { approximateBytes, compressImage, formatBytes } from "@/lib/utils";
import { isNative, takeNativePhoto } from "@/lib/native";
import { Spinner } from "../ui";

/**
 * Photo capture. `capture="environment"` opens the rear camera directly rather
 * than a file-picker chain (PRD §7.2), and every image is downscaled before it
 * is stored so a full inspection stays a few megabytes rather than fifty.
 *
 * Inside the Android shell the native camera is used instead: the WebView's
 * file-input path goes through a chooser, loses EXIF orientation on some
 * devices, and cannot control resolution. See src/lib/native.ts.
 */
export function PhotoInput({
  photos,
  onChange,
  label = "Adaugă foto",
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  label?: string;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    try {
      const next = [...photos];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) continue;
        const { dataUrl } = await compressImage(file);
        next.push(dataUrl);
      }
      onChange(next);
    } catch {
      setError("Imaginea nu a putut fi citită. Încearcă din nou.");
    } finally {
      setBusy(false);
      if (cameraRef.current) cameraRef.current.value = "";
      if (galleryRef.current) galleryRef.current.value = "";
    }
  }

  /**
   * Native path. Returns false when it is not applicable, so the caller falls
   * back to the hidden file input rather than silently doing nothing.
   */
  async function tryNative(source: "camera" | "gallery"): Promise<boolean> {
    if (!isNative()) return false;
    setBusy(true);
    setError(null);
    try {
      const shot = await takeNativePhoto(source);
      // Already sized and compressed by the plugin — no second pass.
      if (shot) onChange([...photos, shot.dataUrl]);
      return true;
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      // Cancelling the camera is not an error worth shouting about.
      if (!/cancel|Utilizatorul a anulat/i.test(message)) {
        setError(
          /permission|denied|refuz/i.test(message)
            ? "Acces la cameră refuzat. Activează permisiunea din setările telefonului."
            : "Camera nu a putut fi pornită. Încearcă din nou.",
        );
      }
      return true;
    } finally {
      setBusy(false);
    }
  }

  const totalBytes = photos.reduce((n, p) => n + approximateBytes(p), 0);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {photos.map((src, i) => (
          <div key={i} className="relative">
            <button
              type="button"
              onClick={() => setPreview(src)}
              className="block h-20 w-20 overflow-hidden rounded-lg border border-[var(--border)]"
              aria-label={`Vezi fotografia ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
            <button
              type="button"
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              aria-label={`Șterge fotografia ${i + 1}`}
              className="absolute -right-1.5 -top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-rose-600 text-white shadow"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={async () => {
            if (await tryNative("camera")) return;
            cameraRef.current?.click();
          }}
          disabled={busy}
          className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--border)] text-xs hover:bg-[var(--surface-2)] disabled:opacity-50"
        >
          {busy ? <Spinner /> : <Camera size={20} aria-hidden />}
          {busy ? "Se salvează" : label}
        </button>

        <button
          type="button"
          onClick={async () => {
            if (await tryNative("gallery")) return;
            galleryRef.current?.click();
          }}
          disabled={busy}
          aria-label="Alege din galerie"
          className="flex h-20 w-12 items-center justify-center rounded-lg border border-dashed border-[var(--border)] hover:bg-[var(--surface-2)] disabled:opacity-50"
        >
          <ImagePlus size={18} aria-hidden />
        </button>
      </div>

      {photos.length > 0 && (
        <p className="muted mt-1.5 text-xs">
          {photos.length} {photos.length === 1 ? "fotografie" : "fotografii"} ·{" "}
          {formatBytes(totalBytes)} salvate pe acest dispozitiv
        </p>
      )}
      {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {preview && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setPreview(null)}
          role="dialog"
          aria-label="Previzualizare fotografie"
        >
          <button
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white"
            aria-label="Închide previzualizarea"
            onClick={() => setPreview(null)}
            style={{ top: "calc(1rem + var(--safe-top))" }}
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Dovadă din inspecție"
            className="max-h-full max-w-full rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  );
}
