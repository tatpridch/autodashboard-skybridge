import type { Metric } from "./types";

interface Props {
  metrics: Metric[];
}

function formatValue(value: number, unit?: string): string {
  let formatted: string;
  if (value >= 1000000) {
    formatted = `${(value / 1000000).toFixed(1)}M`;
  } else if (value >= 1000) {
    formatted = `${(value / 1000).toFixed(1)}k`;
  } else {
    formatted = value.toLocaleString();
  }

  if (unit === "$") return `$${formatted}`;
  if (unit === "%") return `${formatted}%`;
  if (unit) return `${formatted} ${unit}`;
  return formatted;
}

export function MetricCards({ metrics }: Props) {
  if (metrics.length <= 4) return null; // First 4 shown in hero

  const remaining = metrics.slice(4);

  return (
    <div className="ad-metric-cards" data-llm={`Additional metrics: ${remaining.map((m) => `${m.label}=${m.value}`).join(", ")}`}>
      {remaining.map((metric, i) => (
        <div key={i} className="ad-metric-card">
          <div className="ad-metric-value">{formatValue(metric.value, metric.unit)}</div>
          <div className="ad-metric-label">{metric.label}</div>
          {metric.change != null && (
            <div
              className={`ad-metric-change ${metric.change > 0 ? "positive" : metric.change < 0 ? "negative" : "neutral"}`}
            >
              {metric.change > 0 ? "↑" : metric.change < 0 ? "↓" : "—"}{" "}
              {Math.abs(metric.change).toFixed(1)}%
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
