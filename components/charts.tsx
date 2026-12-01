import { cn } from "@/lib/utils";

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  segments,
  centerLabel = "columns",
  size = 168,
}: {
  segments: DonutSegment[];
  centerLabel?: string;
  size?: number;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <svg
      viewBox="0 0 160 160"
      role="img"
      aria-label={`${total} total ${centerLabel}`}
      style={{ height: size, width: size }}
      className="shrink-0"
    >
      <circle cx="80" cy="80" r={radius} fill="none" stroke="currentColor" strokeWidth="18" className="text-subtle" />
      {total > 0 &&
        segments.map((segment) => {
          const length = (segment.value / total) * circumference;
          const dashOffset = -offset;
          offset += length;
          return (
            <circle
              key={segment.label}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth="18"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 80 80)"
              strokeLinecap="butt"
            >
              <title>{`${segment.label}: ${segment.value}`}</title>
            </circle>
          );
        })}
      <text x="80" y="76" textAnchor="middle" className="fill-ink" style={{ fontSize: 24, fontWeight: 800 }}>
        {total}
      </text>
      <text x="80" y="94" textAnchor="middle" className="fill-muted" style={{ fontSize: 9, fontWeight: 600 }}>
        {centerLabel}
      </text>
    </svg>
  );
}

export function HistogramChart({
  values,
  title,
  unit = "values",
}: {
  values: number[];
  title?: string;
  unit?: string;
}) {
  if (values.length === 0) {
    return (
      <div className="grid h-44 place-items-center rounded-xl border border-dashed border-line bg-subtle text-xs text-muted">
        No numeric preview values available.
      </div>
    );
  }

  const width = 360;
  const height = 176;
  const padding = { top: 12, right: 10, bottom: 28, left: 32 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const binCount = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(values.length))));
  const span = max - min || 1;
  const bins = Array.from({ length: binCount }, (_, index) => ({
    start: min + (span / binCount) * index,
    end: min + (span / binCount) * (index + 1),
    count: 0,
  }));
  for (const value of values) {
    const index = Math.min(binCount - 1, Math.max(0, Math.floor(((value - min) / span) * binCount)));
    bins[index].count += 1;
  }
  const maxCount = Math.max(1, ...bins.map((bin) => bin.count));
  const barGap = 4;
  const barWidth = Math.max(3, (plotWidth - barGap * (binCount - 1)) / binCount);

  return (
    <div>
      {title && <p className="mb-2 text-xs font-semibold text-muted">{title}</p>}
      <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full" role="img" aria-label="Numeric distribution histogram">
        {[0, 0.5, 1].map((ratio) => {
          const y = padding.top + plotHeight - plotHeight * ratio;
          return (
            <line
              key={ratio}
              x1={padding.left}
              x2={width - padding.right}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeDasharray={ratio === 0 ? "0" : "3 4"}
              className="text-line"
            />
          );
        })}
        {bins.map((bin, index) => {
          const barHeight = (bin.count / maxCount) * plotHeight;
          const x = padding.left + index * (barWidth + barGap);
          const y = padding.top + plotHeight - barHeight;
          return (
            <g key={`${bin.start}-${bin.end}`}>
              <rect x={x} y={y} width={barWidth} height={barHeight} rx="4" className="fill-brand" opacity={0.86}>
                <title>{`${bin.count} ${unit} between ${bin.start.toFixed(2)} and ${bin.end.toFixed(2)}`}</title>
              </rect>
              {bin.count > 0 && (
                <text x={x + barWidth / 2} y={Math.max(10, y - 4)} textAnchor="middle" className="fill-muted" style={{ fontSize: 8 }}>
                  {bin.count}
                </text>
              )}
            </g>
          );
        })}
        <text x={padding.left} y={height - 7} className="fill-muted" style={{ fontSize: 8 }}>
          {min.toFixed(2)}
        </text>
        <text x={width - padding.right} y={height - 7} textAnchor="end" className="fill-muted" style={{ fontSize: 8 }}>
          {max.toFixed(2)}
        </text>
      </svg>
    </div>
  );
}

export function MissingValuesChart({
  headers,
  rows,
}: {
  headers: string[];
  rows: Record<string, string | number | null>[];
}) {
  const counts = headers.map((header) => ({
    header,
    count: rows.filter((row) => row[header] === null || row[header] === undefined || row[header] === "").length,
  }));
  const visible = counts.filter((item) => item.count > 0).sort((a, b) => b.count - a.count).slice(0, 8);
  const max = Math.max(1, ...visible.map((item) => item.count));

  if (rows.length === 0) {
    return <p className="text-sm text-muted">No preview rows are available.</p>;
  }

  if (visible.length === 0) {
    return (
      <div className="rounded-xl border border-success/20 bg-success/5 p-4 text-sm text-success">
        No missing values were found in the {rows.length} preview rows.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {visible.map((item) => (
        <div key={item.header} className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-3">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold" title={item.header}>{item.header}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-subtle">
              <div className="h-full rounded-full bg-warning" style={{ width: `${Math.max(5, (item.count / max) * 100)}%` }} />
            </div>
          </div>
          <span className="text-right font-mono text-xs font-bold text-warning">{item.count}</span>
        </div>
      ))}
      <p className="pt-1 text-[11px] text-muted">Counts are from the {rows.length} preview rows.</p>
    </div>
  );
}

export function MetricBars({
  items,
}: {
  items: { label: string; value: number; color?: string }[];
}) {
  return (
    <div className="space-y-4">
      {items.map((item) => {
        const percent = Math.max(0, Math.min(100, item.value * 100));
        return (
          <div key={item.label}>
            <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-muted">{item.label}</span>
              <span className="font-mono font-bold text-ink">{percent.toFixed(1)}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-subtle">
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(2, percent)}%`, backgroundColor: item.color ?? "#6c4cf1" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ScoreComparisonChart({
  candidates,
  scoreLabel = "Held-out score",
}: {
  candidates: { name: string; cvScore?: number; f1: number; selected?: boolean }[];
  scoreLabel?: string;
}) {
  if (candidates.length === 0) {
    return <p className="text-sm text-muted">No candidate metrics are available.</p>;
  }

  const width = 760;
  const rowHeight = 64;
  const padding = { top: 16, right: 26, bottom: 10, left: 220 };
  const height = padding.top + padding.bottom + candidates.length * rowHeight;
  const plotWidth = width - padding.left - padding.right;
  const barHeight = 10;
  const maxScore = Math.max(1, ...candidates.flatMap((candidate) => [Math.abs(candidate.f1), Math.abs(candidate.cvScore ?? 0)]));

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4 text-xs font-semibold text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-brand" /> {scoreLabel}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#a78bfa]" /> Mean CV</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Candidate model score comparison">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const x = padding.left + plotWidth * ratio;
          return (
            <g key={ratio}>
              <line x1={x} x2={x} y1={padding.top} y2={height - padding.bottom} stroke="currentColor" strokeDasharray={ratio === 0 ? "0" : "3 4"} className="text-line" />
              <text x={x} y={10} textAnchor="middle" className="fill-muted" style={{ fontSize: 8 }}>{Math.round(ratio * 100)}%</text>
            </g>
          );
        })}
        {candidates.map((candidate, index) => {
          const centerY = padding.top + index * rowHeight;
          const heldOutWidth = (Math.min(1, Math.abs(candidate.f1)) / maxScore) * plotWidth;
          const cvWidth = (Math.min(1, Math.abs(candidate.cvScore ?? 0)) / maxScore) * plotWidth;
          return (
            <g key={candidate.name}>
              <text x={0} y={centerY + 21} className={cn("fill-ink", candidate.selected && "fill-brand")} style={{ fontSize: 10, fontWeight: candidate.selected ? 700 : 600 }}>
                {candidate.name.length > 29 ? `${candidate.name.slice(0, 28)}…` : candidate.name}
              </text>
              {candidate.selected && (
                <text x={0} y={centerY + 35} className="fill-brand" style={{ fontSize: 8, fontWeight: 700 }}>
                  SELECTED
                </text>
              )}
              <rect x={padding.left} y={centerY + 11} width={plotWidth} height={barHeight} rx="4" className="fill-subtle" />
              <rect x={padding.left} y={centerY + 11} width={heldOutWidth} height={barHeight} rx="4" className="fill-brand" opacity={candidate.selected ? 1 : 0.72}>
                <title>{`${candidate.name} ${scoreLabel}: ${candidate.f1.toFixed(3)}`}</title>
              </rect>
              <rect x={padding.left} y={centerY + 25} width={plotWidth} height={barHeight} rx="4" className="fill-subtle" />
              <rect x={padding.left} y={centerY + 25} width={cvWidth} height={barHeight} rx="4" fill="#a78bfa" opacity={candidate.selected ? 1 : 0.72}>
                <title>{`${candidate.name} mean CV: ${(candidate.cvScore ?? 0).toFixed(3)}`}</title>
              </rect>
              <text x={padding.left + Math.max(heldOutWidth, cvWidth) + 6} y={centerY + 22} className="fill-muted" style={{ fontSize: 8 }}>
                {candidate.f1.toFixed(3)} / {(candidate.cvScore ?? 0).toFixed(3)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
