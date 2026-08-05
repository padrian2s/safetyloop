"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { Button, inputClass } from "../ui";

/**
 * Finger/stylus signature capture. Pointer events cover mouse, touch and pen in
 * one path; `touch-action: none` on the canvas stops the browser hijacking the
 * stroke as a scroll gesture.
 */
export function SignaturePad({
  role,
  required,
  value,
  onChange,
}: {
  role: string;
  required?: boolean;
  value?: { signerName: string; dataUrl: string };
  onChange: (v: { signerName: string; dataUrl: string } | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);
  const [name, setName] = useState(value?.signerName ?? "");

  const prepare = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";

    // Restore a previously captured signature after a resize or remount.
    if (value?.dataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
      img.src = value.dataUrl;
      dirty.current = true;
    }
  }, [value?.dataUrl]);

  useEffect(() => {
    prepare();
    window.addEventListener("resize", prepare);
    return () => window.removeEventListener("resize", prepare);
  }, [prepare]);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function ctxOf() {
    return canvasRef.current?.getContext("2d") ?? null;
  }

  function commit() {
    const canvas = canvasRef.current;
    if (!canvas || !dirty.current) return;
    onChange({ signerName: name, dataUrl: canvas.toDataURL("image/png") });
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = ctxOf();
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    dirty.current = false;
    onChange(null);
  }

  return (
    <div className="card p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          Semnătură — {role}
          {required && <span className="ml-1 text-rose-500">*</span>}
        </span>
        <Button size="sm" variant="ghost" onClick={clear} type="button">
          <Eraser size={15} /> Șterge
        </Button>
      </div>

      <input
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (dirty.current && canvasRef.current) {
            onChange({
              signerName: e.target.value,
              dataUrl: canvasRef.current.toDataURL("image/png"),
            });
          }
        }}
        placeholder="Nume și prenume"
        aria-label={`Nume — ${role}`}
        className={`${inputClass} mb-2.5`}
      />

      <canvas
        ref={canvasRef}
        className="canvas-sig h-40 w-full rounded-lg border border-dashed border-[var(--border)] bg-white"
        aria-label={`Zonă de semnătură ${role} — semnează cu degetul`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const ctx = ctxOf();
          if (!ctx) return;
          drawing.current = true;
          const p = pos(e);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = ctxOf();
          if (!ctx) return;
          const p = pos(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          dirty.current = true;
        }}
        onPointerUp={() => {
          drawing.current = false;
          commit();
        }}
        onPointerLeave={() => {
          if (drawing.current) {
            drawing.current = false;
            commit();
          }
        }}
      />
      <p className="muted mt-1.5 text-xs">
        Semnează mai sus cu degetul sau cu un stylus.
      </p>
    </div>
  );
}
