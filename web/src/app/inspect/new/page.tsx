"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useApp } from "@/components/app-providers";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  SearchInput,
  Spinner,
  inputClass,
} from "@/components/ui";
import { putDraft } from "@/lib/offline/db";
import { matchesQuery, uid } from "@/lib/utils";
import type { InspectionDraft } from "@/lib/types";

export default function NewInspectionPage() {
  const router = useRouter();
  const { bootstrap, user, ready } = useApp();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("Toate");
  const [starting, setStarting] = useState<string | null>(null);
  const [siteId, setSiteId] = useState<string>("");

  const templates = bootstrap?.templates ?? [];
  const sites = bootstrap?.sites ?? [];

  const categories = useMemo(
    () => ["Toate", ...Array.from(new Set(templates.map((t) => t.category))).sort()],
    [templates],
  );

  const filtered = useMemo(
    () =>
      templates.filter((t) => {
        if (category !== "Toate" && t.category !== category) return false;
        return matchesQuery(query, t.title, t.description, t.category);
      }),
    [templates, query, category],
  );

  async function start(templateId: string) {
    const template = templates.find((t) => t.id === templateId);
    if (!template || !user) return;
    setStarting(templateId);

    const site = sites.find((s) => s.id === siteId);
    const draft: InspectionDraft = {
      id: uid(),
      templateId: template.id,
      templateVersionId: template.versionId,
      templateTitle: template.title,
      templateCategory: template.category,
      // Freeze the body into the draft: the inspection stays answerable even if
      // the template is edited (or the device never reconnects).
      body: template.body,
      siteId: site?.id,
      siteName: site?.name ?? "",
      inspectorId: user.id,
      inspectorName: user.name,
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      answers: {},
      signatures: {},
      syncState: "draft",
      attempts: 0,
    };

    // Best-effort location stamp; never block starting on a permission prompt.
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void putDraft({
            ...draft,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        () => undefined,
        { timeout: 4000, maximumAge: 60_000 },
      );
    }

    await putDraft(draft);
    router.push(`/inspect/${draft.id}`);
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-3xl px-4 pb-16 pt-4">
      <div className="mb-5 flex items-center gap-3">
        <Link href="/" aria-label="Înapoi">
          <Button variant="ghost" size="sm">
            <ArrowLeft size={18} />
          </Button>
        </Link>
        <h1 className="text-xl font-bold">Începe o inspecție</h1>
      </div>

      <div className="mb-4 space-y-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Caută șabloane"
          label="Caută șabloane"
        />

        <select
          value={siteId}
          onChange={(e) => setSiteId(e.target.value)}
          aria-label="Locație"
          className={inputClass}
        >
          <option value="">Alege o locație (opțional)</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.code ? ` · ${s.code}` : ""}
            </option>
          ))}
        </select>

        <div className="scroll-x -mx-4 flex gap-2 px-4 pb-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`min-h-[38px] shrink-0 rounded-full px-3.5 text-sm font-medium transition-colors ${
                c === category
                  ? "bg-brand-700 text-white"
                  : "border border-[var(--border)] hover:bg-[var(--surface-2)]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {!ready ? (
        <Card className="flex items-center gap-2 p-5 text-sm">
          <Spinner /> Se încarcă șabloanele…
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Niciun șablon găsit"
          body={
            templates.length === 0
              ? "Încă nu există șabloane salvate pe acest dispozitiv. Conectează-te o dată pentru a le descărca."
              : "Încearcă altă căutare sau altă categorie."
          }
        />
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((t) => {
            const questionCount = t.body.sections.reduce(
              (n, s) => n + s.questions.length,
              0,
            );
            return (
              <li key={t.id}>
                <button
                  onClick={() => start(t.id)}
                  disabled={starting !== null}
                  className="w-full text-left"
                >
                  <Card className="p-4 transition-colors hover:bg-[var(--surface-2)]">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-semibold">{t.title}</h2>
                          <Badge tone="blue">{t.category}</Badge>
                          <Badge tone="slate">v{t.version}</Badge>
                        </div>
                        <p className="muted mt-1 text-sm">{t.description}</p>
                        <p className="muted mt-2 text-xs">
                          {t.body.sections.length}{" "}
                          {t.body.sections.length === 1 ? "secțiune" : "secțiuni"} ·{" "}
                          {questionCount}{" "}
                          {questionCount === 1 ? "întrebare" : "întrebări"}
                          {t.body.scoring.enabled
                            ? ` · prag de conformitate ${t.body.scoring.passThreshold}%`
                            : " · fără punctaj"}
                        </p>
                      </div>
                      {starting === t.id && <Spinner className="mt-1" />}
                    </div>
                  </Card>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
