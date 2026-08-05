import Link from "next/link";
import { CloudOff } from "lucide-react";

export const metadata = { title: "Fără conexiune — SafetyLoop" };

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <CloudOff size={40} className="muted mx-auto" aria-hidden />
      <h1 className="mt-4 text-xl font-bold">Ești fără conexiune</h1>
      <p className="muted mt-2 text-sm">
        Această pagină nu a fost încă salvată pe dispozitivul tău. Inspecțiile
        începute deja rămân disponibile și pot fi completate integral — totul se
        sincronizează când revine semnalul.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[48px] items-center rounded-xl bg-brand-700 px-5 font-medium text-white"
      >
        Înapoi acasă
      </Link>
    </div>
  );
}
