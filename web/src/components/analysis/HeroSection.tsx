import { useEffect, useRef } from "react";
import type { Metric } from "./types";

interface Props {
  title: string;
  domain: string;
  summary: string;
  metrics: Metric[];
}

function AnimatedCounter({ value, unit }: { value: number; unit?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const duration = 800;
    const start = performance.now();
    const end = value;

    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const current = Math.round(eased * end);

      if (end >= 1000000) {
        el.textContent = `${(current / 1000000).toFixed(1)}M`;
      } else if (end >= 1000) {
        el.textContent = `${(current / 1000).toFixed(1)}k`;
      } else {
        el.textContent = current.toLocaleString();
      }

      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }, [value]);

  return (
    <span className="ad-hero-counter">
      {unit && unit !== "%" && <span className="ad-hero-unit">{unit}</span>}
      <span ref={ref}>0</span>
      {unit === "%" && <span className="ad-hero-unit">%</span>}
    </span>
  );
}

export function HeroSection({ title, domain, summary, metrics }: Props) {
  return (
    <div className="ad-hero">
      <div className="ad-hero-header">
        <h1 className="ad-hero-title">{title}</h1>
        <span className="ad-hero-badge">{domain}</span>
      </div>
      <p className="ad-hero-summary">{summary}</p>
      {metrics.length > 0 && (
        <div className="ad-hero-counters" data-llm={`Key metrics: ${metrics.map((m) => `${m.label}=${m.value}${m.unit || ""}`).join(", ")}`}>
          {metrics.slice(0, 4).map((m, i) => (
            <div key={i} className="ad-hero-counter-item">
              <AnimatedCounter value={m.value} unit={m.unit} />
              <span className="ad-hero-counter-label">{m.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
