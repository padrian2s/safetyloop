import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requireUser } from "@/lib/session";
import { roleLabel } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ForbiddenPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <ShieldAlert size={40} className="mx-auto text-amber-500" aria-hidden />
      <h1 className="mt-4 text-xl font-bold">Acces restricționat</h1>
      <p className="muted mt-2 text-sm">
        Rolul tău ({roleLabel(user.role)}) nu are acces la această secțiune. Dacă
        ai nevoie de ea, cere-i unui administrator să îți schimbe rolul.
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
