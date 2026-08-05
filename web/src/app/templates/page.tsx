"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, LayoutTemplate, Plus } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ResultCount,
  SearchInput,
  Spinner,
} from "@/components/ui";
import { matchesQuery, relativeTime } from "@/lib/utils";

interface TemplateRow {
  id: string;
  title: string;
  description: string;
  category: string;
  archived: boolean;
  version: number;
  versionCount: number;
  updatedAt: string;
}

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/templates", { cache: "no-store" });
      if (!res.ok) throw new Error("Șabloanele nu au putut fi încărcate");
      setTemplates(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Șabloanele nu au putut fi încărcate");
      setTemplates([]);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(
    () =>
      (templates ?? []).filter((t) =>
        matchesQuery(query, t.title, t.category, t.description),
      ),
    [templates, query],
  );

  async function create(cloneFrom?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cloneFrom ? { cloneFrom } : {}),
      });
      const created = await res.json();
      router.push(`/templates/${created.id}/edit`);
    } catch {
      setError("Șablonul nu a putut fi creat");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Șabloane</h1>
          <p className="muted text-sm">
            Editarea unui șablon creează o versiune nouă. Inspecțiile deja trimise
            păstrează versiunea pe care au fost completate.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => create()} disabled={busy}>
          {busy ? <Spinner /> : <Plus size={16} />} Șablon nou
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Caută după titlu, categorie, descriere…"
          label="Caută șabloane"
          className="w-full max-w-md"
        />
        {(templates ?? []).length > 0 && (
          <ResultCount
            shown={filtered.length}
            total={(templates ?? []).length}
            noun="șablon"
            nounPlural="șabloane"
          />
        )}
      </div>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      {templates === null ? (
        <Card className="flex items-center gap-2 p-5 text-sm">
          <Spinner /> Se încarcă…
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate size={26} />}
          title={query ? "Niciun rezultat" : "Niciun șablon"}
          body={
            query
              ? `Niciun șablon nu corespunde căutării „${query}”.`
              : "Creează unul sau clonează un șablon din bibliotecă."
          }
        />
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {filtered.map((t) => (
            <li key={t.id}>
              <Card className="flex h-full flex-col p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{t.title}</h2>
                  <Badge tone="blue">{t.category}</Badge>
                  {t.archived && <Badge tone="slate">Arhivat</Badge>}
                </div>
                <p className="muted mt-1 flex-1 text-sm">{t.description}</p>
                <p className="muted mt-2 text-xs">
                  v{t.version} · {t.versionCount}{" "}
                  {t.versionCount === 1 ? "versiune" : "versiuni"} · actualizat{" "}
                  {relativeTime(t.updatedAt)}
                </p>
                <div className="mt-3 flex gap-2">
                  <Link href={`/templates/${t.id}/edit`} className="flex-1">
                    <Button size="sm" block>
                      Editează
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    onClick={() => create(t.id)}
                    disabled={busy}
                    aria-label={`Duplică ${t.title}`}
                  >
                    <Copy size={15} />
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
