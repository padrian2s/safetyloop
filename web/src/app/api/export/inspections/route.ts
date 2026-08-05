import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { forbidden, isResponse, requireApiUser } from "@/lib/api-auth";
import { can } from "@/lib/types";

export const dynamic = "force-dynamic";

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * One row per response (PRD RP-5). Response-level granularity is what makes the
 * export useful in a spreadsheet — an inspection-level row loses the detail
 * people actually pivot on.
 */
export async function GET(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!can.exportData(user.role))
    return forbidden("Doar administratorii și experții pot exporta datele");
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit") ?? 5000), 20000);

  const responses = await prisma.response.findMany({
    where: { inspection: { orgId: user.orgId } },
    orderBy: [{ inspection: { submittedAt: "desc" } }, { order: "asc" }],
    take: limit,
    include: {
      inspection: {
        select: {
          id: true,
          templateTitle: true,
          templateCategory: true,
          siteName: true,
          inspectorName: true,
          submittedAt: true,
          scorePercent: true,
          passed: true,
        },
      },
      _count: { select: { media: true } },
      action: { select: { id: true, priority: true, status: true } },
    },
  });

  const header = [
    "id_inspectie",
    "sablon",
    "categorie",
    "locatie",
    "inspector",
    "data_trimiterii",
    "scor_procent",
    "rezultat",
    "sectiune",
    "intrebare",
    "tip_intrebare",
    "raspuns",
    "neconformitate",
    "neaplicabil",
    "punctaj",
    "punctaj_maxim",
    "note",
    "fotografii",
    "id_actiune",
    "prioritate_actiune",
    "stare_actiune",
  ];

  const rows = responses.map((r) =>
    [
      r.inspection.id,
      r.inspection.templateTitle,
      r.inspection.templateCategory,
      r.inspection.siteName,
      r.inspection.inspectorName,
      r.inspection.submittedAt.toISOString(),
      r.inspection.scorePercent?.toFixed(1) ?? "",
      r.inspection.passed === null ? "" : r.inspection.passed ? "CONFORM" : "NECONFORM",
      r.sectionTitle,
      r.questionText,
      r.questionType,
      r.label,
      r.isFailure ? "da" : "nu",
      r.isNA ? "da" : "nu",
      r.score ?? "",
      r.maxScore ?? "",
      r.notes,
      r._count.media,
      r.action?.id ?? "",
      r.action?.priority ?? "",
      r.action?.status ?? "",
    ]
      .map(csvCell)
      .join(","),
  );

  const csv = [header.join(","), ...rows].join("\n");
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inspectii-${stamp}.csv"`,
    },
  });
}
