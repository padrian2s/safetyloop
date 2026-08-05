/**
 * Deliberately dependency-free inline SVG charts. A charting library would add
 * ~120KB to a bundle that has a 200KB budget (PRD §7.4), and these three shapes
 * are all the dashboard needs.
 */

export function Sparkline({
  points,
  height = 56,
  label,
}: {
  points: { x: string; y: number }[];
  height?: number;
  label: string;
}) {
  if (points.length < 2) {
    return <p className="muted text-sm">Date insuficiente încă</p>;
  }

  const values = points.map((p) => p.y);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 100;

  const coords = points.map((p, i) => ({
    x: (i / (points.length - 1)) * width,
    y: height - ((p.y - min) / range) * (height - 8) - 4,
  }));

  const path = coords
    .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(2)},${c.y.toFixed(2)}`)
    .join(" ");
  const area = `${path} L${width},${height} L0,${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="h-14 w-full"
      role="img"
      aria-label={`${label}: de la ${values[0].toFixed(0)} la ${values[values.length - 1].toFixed(0)}`}
    >
      <path d={area} fill="var(--color-brand-500)" opacity="0.14" />
      <path
        d={path}
        fill="none"
        stroke="var(--color-brand-600)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BarRow({
  label,
  value,
  max,
  tone = "brand",
  suffix,
}: {
  label: string;
  value: number;
  max: number;
  tone?: "brand" | "rose" | "amber";
  suffix?: string;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  const colors = {
    brand: "var(--color-brand-600)",
    rose: "#e11d48",
    amber: "#f59e0b",
  };
  return (
    <div className="flex items-center gap-3">
      <span className="w-0 flex-1 truncate text-sm" title={label}>
        {label}
      </span>
      <span className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-[var(--surface-2)] sm:w-40">
        <span
          className="block h-full rounded-full"
          style={{ width: `${Math.max(pct, 2)}%`, background: colors[tone] }}
        />
      </span>
      <span className="w-12 shrink-0 text-right text-sm font-semibold tabular-nums">
        {value}
        {suffix}
      </span>
    </div>
  );
}

export function ColumnChart({
  data,
  label,
}: {
  data: { label: string; value: number }[];
  label: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div
      className="flex h-32 items-end gap-1"
      role="img"
      aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}
    >
      {data.map((d, i) => (
        <div key={i} className="flex h-full flex-1 flex-col justify-end gap-1">
          <div
            className="w-full rounded-t bg-brand-600/80"
            style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 3 : 0 }}
            title={`${d.label}: ${d.value}`}
          />
          <span className="muted truncate text-center text-[10px]">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
