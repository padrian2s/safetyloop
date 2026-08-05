import { PrismaClient } from "@prisma/client";
import { SEED_TEMPLATES } from "./templates";
import { evaluateResponse, scoreInspection, visibleQuestions, visibleSections } from "../src/lib/scoring";
import { hashPassword } from "../src/lib/auth";
import { ACTION_PRIORITY_LABEL } from "../src/lib/types";
import type { ActionPriority, DraftAnswer, Question, TemplateBody } from "../src/lib/types";

const prisma = new PrismaClient();

// Deterministic PRNG so re-seeding produces the same demo dataset.
let seed = 20260805;
function rnd(): number {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rnd() * arr.length)];
}
function chance(p: number): boolean {
  return rnd() < p;
}
function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(7 + Math.floor(rnd() * 10), Math.floor(rnd() * 60), 0, 0);
  return d;
}

/**
 * Demo accounts. The first three are the simple credentials to sign in with —
 * one per role. The rest are realistic people who own checklist lines and carry
 * the 90 days of history; their password equals their username.
 *
 * These are demo passwords in a seed script, not secrets. A real deployment
 * must not ship them — see README.
 */
const USERS = [
  { name: "Administrator Demo", username: "admin", password: "admin", email: "admin@northgate.demo", role: "ADMIN", avatarColor: "#7c3aed" },
  { name: "Expert Demo", username: "expert", password: "expert", email: "expert@northgate.demo", role: "EXPERT", avatarColor: "#1d4ed8" },
  { name: "Utilizator Demo", username: "user", password: "user", email: "user@northgate.demo", role: "USER", avatarColor: "#0f766e" },

  { name: "Ioana Marinescu", username: "ioana", password: "ioana", email: "ioana@northgate.demo", role: "ADMIN", avatarColor: "#0f766e" },
  { name: "Marius Dobre", username: "marius", password: "marius", email: "marius@northgate.demo", role: "USER", avatarColor: "#b45309" },
  { name: "Dan Petrescu", username: "dan", password: "dan", email: "dan@northgate.demo", role: "EXPERT", avatarColor: "#1d4ed8" },
  { name: "Ana Vlad", username: "ana", password: "ana", email: "ana@northgate.demo", role: "EXPERT", avatarColor: "#7c3aed" },
  { name: "Sorin Ilie", username: "sorin", password: "sorin", email: "sorin@northgate.demo", role: "USER", avatarColor: "#be123c" },
  { name: "Elena Radu", username: "elena", password: "elena", email: "elena@northgate.demo", role: "USER", avatarColor: "#0369a1" },
];

const SITES = [
  { name: "Sediul central Nord", code: "SCN" },
  { name: "Șantier Riverside", code: "RSD" },
  { name: "Hub logistic Vest", code: "HLV" },
  { name: "Bucătăria centrală", code: "BC" },
  { name: "Depozit Est", code: "DPE" },
];

/** Failure rate per site — makes the dashboard's site comparison meaningful. */
const SITE_RISK: Record<string, number> = {
  SCN: 0.05,
  RSD: 0.22,
  HLV: 0.12,
  BC: 0.09,
  DPE: 0.17,
};

function answerQuestion(q: Question, failBias: number): DraftAnswer | null {
  const value = (() => {
    switch (q.type) {
      case "yesno":
      case "choice": {
        const opts = q.options ?? [];
        if (!opts.length) return null;
        const failing = opts.filter((o) => o.isFailure);
        const na = opts.filter((o) => o.isNA);
        const good = opts.filter((o) => !o.isFailure && !o.isNA);
        if (failing.length && chance(failBias)) return pick(failing).id;
        if (na.length && chance(0.04)) return pick(na).id;
        return good.length ? pick(good).id : pick(opts).id;
      }
      case "multichoice": {
        const opts = q.options ?? [];
        return opts.length ? [pick(opts).id] : [];
      }
      case "number":
        if (q.unit === "°C") return Math.round((rnd() * 10 - 2) * 10) / 10;
        if (q.unit === "km") return 40000 + Math.floor(rnd() * 90000);
        if (q.unit === "persoane") return 4 + Math.floor(rnd() * 40);
        return Math.floor(rnd() * 10);
      case "slider": {
        const max = q.max ?? 4;
        // Bias toward the middle-upper range so 5S trends look plausible.
        return Math.min(max, Math.round(rnd() * max * 0.6 + max * 0.35));
      }
      case "text":
        return pick([
          "Verificat și confirmat pe teren.",
          "Discutat cu echipa în timpul turului.",
          "Nu s-au constatat probleme la momentul inspecției.",
          "Urmărire agreată cu responsabilul de zonă.",
        ]);
      case "date":
        return daysAgo(-Math.floor(rnd() * 200)).toISOString().slice(0, 10);
      case "checkbox":
        return true;
      case "location":
        return { lat: 44.43 + rnd() * 0.1, lng: 26.09 + rnd() * 0.1 };
      case "photo":
        return [];
      default:
        return null;
    }
  })();

  if (value === null) return null;
  return {
    questionId: q.id,
    value,
    notes: chance(0.15) ? "Consemnat în timpul inspecției." : "",
    photos: [],
  };
}

const ACTION_TITLES_BY_PRIORITY: Record<string, string[]> = {
  CRITICAL: ["Punere în siguranță imediată și izolarea zonei"],
  HIGH: ["Remediere înainte de tura următoare"],
  MEDIUM: ["Planificare lucrări de remediere"],
  LOW: ["De tratat la următoarea mentenanță planificată"],
};

async function main() {
  console.log("Se șterg datele existente…");
  await prisma.session.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.actionComment.deleteMany();
  await prisma.media.deleteMany();
  await prisma.action.deleteMany();
  await prisma.signature.deleteMany();
  await prisma.response.deleteMany();
  await prisma.inspection.deleteMany();
  await prisma.templateVersion.deleteMany();
  await prisma.template.deleteMany();
  await prisma.site.deleteMany();
  await prisma.user.deleteMany();
  await prisma.org.deleteMany();

  console.log("Se creează organizația…");
  const org = await prisma.org.create({
    data: { name: "Grup Northgate", logoText: "GN", primaryColor: "#0f766e" },
  });

  const users = [];
  for (const { password, ...u } of USERS) {
    users.push(
      await prisma.user.create({
        data: { ...u, orgId: org.id, passwordHash: await hashPassword(password) },
      }),
    );
  }
  // Anyone can run an inspection; sign-off belongs to ADMIN/EXPERT.
  const inspectors = users.filter((u) => u.role === "USER" || u.role === "EXPERT");
  const managers = users.filter((u) => u.role === "ADMIN" || u.role === "EXPERT");

  const sites = [];
  for (const s of SITES) {
    sites.push(await prisma.site.create({ data: { ...s, orgId: org.id } }));
  }

  console.log(`Se creează ${SEED_TEMPLATES.length} șabloane…`);
  const templates = [];
  // Owners for checklist lines. Spread deterministically across the team so the
  // demo shows several people carrying responsibility, not one dumping ground.
  const owners = users;
  let ownerCursor = 0;

  for (const t of SEED_TEMPLATES) {
    // Stamp a responsible person on each auto-action question. This is what
    // makes a failed item route to a human without anyone deciding at capture.
    for (const sec of t.body.sections) {
      for (const question of sec.questions) {
        if (!question.autoAction) continue;
        question.defaultAssigneeId = owners[ownerCursor % owners.length].id;
        ownerCursor += 1;
      }
    }
    const tpl = await prisma.template.create({
      data: {
        orgId: org.id,
        title: t.title,
        description: t.description,
        category: t.category,
        icon: t.icon,
      },
    });
    const version = await prisma.templateVersion.create({
      data: {
        templateId: tpl.id,
        version: 1,
        bodyJson: JSON.stringify(t.body),
        changeNote: "Versiunea inițială din biblioteca de start",
      },
    });
    templates.push({ tpl, version, body: t.body });
  }

  console.log("Se generează 90 de zile de istoric…");
  let inspectionCount = 0;
  let actionCount = 0;
  let notificationCount = 0;
  const openActions: { id: string; dueDate: Date | null }[] = [];

  for (let day = 89; day >= 0; day--) {
    // More activity on weekdays.
    const date = daysAgo(day);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const runs = isWeekend ? (chance(0.3) ? 1 : 0) : 1 + Math.floor(rnd() * 3);

    for (let i = 0; i < runs; i++) {
      const { tpl, version, body } = pick(templates);
      const site = pick(sites);
      const inspector = pick(inspectors);
      const failBias = (SITE_RISK[site.code ?? "SCN"] ?? 0.1) *
        // Gentle improvement over time so the trend line slopes the right way.
        (0.6 + (day / 90) * 0.8);

      const answers: Record<string, DraftAnswer> = {};
      for (const section of visibleSections(body as TemplateBody, answers)) {
        for (const q of visibleQuestions(section, answers)) {
          const a = answerQuestion(q, failBias);
          if (a) answers[q.id] = a;
        }
      }

      const scored = scoreInspection(body as TemplateBody, answers);
      const startedAt = new Date(date.getTime() - (10 + rnd() * 40) * 60000);

      const inspection = await prisma.inspection.create({
        data: {
          id: `insp_${day}_${i}_${Math.floor(rnd() * 100000)}`,
          orgId: org.id,
          templateId: tpl.id,
          templateVersionId: version.id,
          templateTitle: tpl.title,
          templateCategory: tpl.category,
          siteId: site.id,
          siteName: site.name,
          inspectorId: inspector.id,
          inspectorName: inspector.name,
          startedAt,
          submittedAt: date,
          syncedAt: date,
          score: body.scoring.enabled ? scored.score : null,
          maxScore: body.scoring.enabled ? scored.maxScore : null,
          scorePercent: body.scoring.enabled ? scored.percent : null,
          passed: body.scoring.enabled ? scored.passed : null,
          latitude: 44.43 + rnd() * 0.1,
          longitude: 26.09 + rnd() * 0.1,
          device: pick(["iPhone 14 / Safari", "Pixel 7 / Chrome", "Galaxy A54 / Chrome"]),
        },
      });
      inspectionCount++;

      let order = 0;
      for (const section of visibleSections(body as TemplateBody, answers)) {
        for (const q of visibleQuestions(section, answers)) {
          const a = answers[q.id];
          if (!a) continue;
          const ev = evaluateResponse(q, a);
          const response = await prisma.response.create({
            data: {
              inspectionId: inspection.id,
              sectionId: section.id,
              sectionTitle: section.title,
              questionId: q.id,
              questionText: q.text,
              questionType: q.type,
              order: order++,
              valueJson: JSON.stringify(a.value ?? null),
              label: ev.label,
              notes: a.notes ?? "",
              isFailure: ev.isFailure,
              isNA: ev.isNA,
              score: ev.score,
              maxScore: ev.maxScore,
            },
          });

          if (ev.isFailure && q.autoAction) {
            const priority = q.autoActionPriority ?? "MEDIUM";
            const assignee =
              users.find((u) => u.id === q.defaultAssigneeId) ?? pick(users);
            const dueOffset = priority === "CRITICAL" ? 1 : priority === "HIGH" ? 3 : 14;
            const dueDate = new Date(date.getTime() + dueOffset * 86400000);

            // Older actions are mostly closed; recent ones mostly open.
            const age = day;
            const closedProb = Math.min(0.92, 0.25 + (age / 90) * 0.75);
            const isClosed = chance(closedProb);
            const status = isClosed
              ? chance(0.8) ? "VERIFIED" : "COMPLETED"
              : chance(0.4) ? "IN_PROGRESS" : "OPEN";
            const completedAt = isClosed
              ? new Date(date.getTime() + rnd() * dueOffset * 1.4 * 86400000)
              : null;

            const action = await prisma.action.create({
              data: {
                orgId: org.id,
                title: `${pick(ACTION_TITLES_BY_PRIORITY[priority])}: ${q.text}`,
                description: `Generată automat din „${q.text}” în cadrul „${tpl.title}” la ${site.name}.`,
                priority,
                status,
                inspectionId: inspection.id,
                responseId: response.id,
                questionText: q.text,
                siteName: site.name,
                assigneeId: assignee.id,
                assigneeName: assignee.name,
                createdById: inspector.id,
                createdByName: inspector.name,
                dueDate,
                createdAt: date,
                completedAt,
                closedAt: status === "VERIFIED" ? completedAt : null,
                closureNote: isClosed ? "Remediat și verificat pe teren." : "",
              },
            });
            actionCount++;
            if (!isClosed) {
              openActions.push({ id: action.id, dueDate });
              // Mirror what the live notify() path writes on sync, so the demo
              // inbox is populated for open work.
              await prisma.notification.create({
                data: {
                  orgId: org.id,
                  userId: assignee.id,
                  type: "ACTION_ASSIGNED",
                  severity:
                    priority === "CRITICAL"
                      ? "critical"
                      : priority === "HIGH"
                        ? "warning"
                        : "info",
                  title: `Neconformitate la „${q.text}”`,
                  body:
                    `A picat la audit în „${tpl.title}” — ${site.name}. ` +
                    `Ești responsabil pentru acest punct, deci ți-a fost alocată ` +
                    `acțiunea corectivă (prioritate ${(ACTION_PRIORITY_LABEL[priority as ActionPriority] ?? priority).toLowerCase()}).`,
                  actionId: action.id,
                  inspectionId: inspection.id,
                  questionText: q.text,
                  siteName: site.name,
                  channels: "inapp",
                  createdAt: date,
                  // Older ones already seen; recent ones still unread.
                  readAt: day > 7 ? new Date(date.getTime() + 3600000) : null,
                },
              });
              notificationCount++;
            }
          }
        }
      }

      for (const sig of body.signatures) {
        const signerName =
          sig.role === "Inspector" ? inspector.name : pick(managers).name;
        await prisma.signature.create({
          data: {
            inspectionId: inspection.id,
            role: sig.role,
            signerName,
            dataUrl: signatureFor(signerName),
          },
        });
      }
    }
  }

  // A few ad-hoc actions raised outside any inspection (PRD CA-7).
  for (let i = 0; i < 6; i++) {
    const site = pick(sites);
    const raiser = pick(inspectors);
    const assignee = pick(users);
    const created = daysAgo(Math.floor(rnd() * 20));
    await prisma.action.create({
      data: {
        orgId: org.id,
        title: pick([
          "Balustradă deteriorată pe casa scării de nord",
          "Groapă în formare pe drumul de acces din curte",
          "Corp de iluminat de siguranță pâlpâie pe holul B",
          "Kitul antipoluare trebuie reaprovizionat",
          "Ieșire de incendiu blocată, semnalată de tura de noapte",
          "Jgheab de cabluri desprins deasupra liniei de ambalare",
        ]),
        description: "Ridicată ad-hoc în timpul unui tur de amplasament.",
        priority: pick(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
        status: pick(["OPEN", "IN_PROGRESS", "COMPLETED"]),
        siteName: site.name,
        assigneeId: assignee.id,
        assigneeName: assignee.name,
        createdById: raiser.id,
        createdByName: raiser.name,
        dueDate: new Date(created.getTime() + (2 + rnd() * 12) * 86400000),
        createdAt: created,
      },
    });
    actionCount++;
  }

  console.log(
    `Gata. ${templates.length} șabloane, ${inspectionCount} inspecții, ${actionCount} acțiuni, ${notificationCount} notificări, ${users.length} utilizatori, ${sites.length} locații.`,
  );
  console.log("\nConturi de autentificare:");
  for (const u of USERS) {
    console.log(`  ${u.username.padEnd(8)} / ${u.password.padEnd(8)}  ${u.role.padEnd(6)}  ${u.name}`);
  }
}

/**
 * Demo signatures. Real captures are PNGs off the signature canvas; for seeded
 * history we synthesise a plausible scribble so reports look like reports.
 */
function signatureFor(name: string): string {
  // Derive the squiggle from the name so each person signs consistently.
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 100000;
  const rand = () => ((h = (h * 1103515245 + 12345) % 2147483648) / 2147483648);

  let d = `M 14 ${58 + rand() * 10}`;
  let x = 14;
  while (x < 280) {
    const cx1 = x + 6 + rand() * 10;
    const cy1 = 18 + rand() * 54;
    const cx2 = x + 16 + rand() * 12;
    const cy2 = 18 + rand() * 54;
    x += 26 + rand() * 18;
    d += ` C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x.toFixed(1)} ${(46 + rand() * 20).toFixed(1)}`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 90" width="300" height="90"><path d="${d}" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
