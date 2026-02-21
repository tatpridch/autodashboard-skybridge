import { useRef, useEffect } from "react";
import * as d3 from "d3";
import { useTooltip, Tooltip } from "./Tooltip";

interface Props {
  data: Record<string, unknown>[];
  xField: string;
  yField: string;
  title: string;
  isDark: boolean;
}

export function TreemapChart({ data, xField, yField, title, isDark }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { tooltip, show, hide } = useTooltip();

  useEffect(() => {
    if (!containerRef.current || !data.length) return;

    const container = containerRef.current;
    d3.select(container).select("svg").remove();

    const width = container.clientWidth;
    const height = 300;

    const svg = d3
      .select(container)
      .append("svg")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("preserveAspectRatio", "xMidYMid meet");

    const colors = isDark
      ? ["#60a5fa", "#a78bfa", "#34d399", "#fbbf24", "#f87171", "#38bdf8", "#c084fc", "#4ade80"]
      : ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9", "#a855f7", "#22c55e"];

    const root = d3
      .hierarchy<any>({ children: data.map((d) => ({ name: String(d[xField] ?? ""), value: Math.abs(Number(d[yField] ?? 0)) })) })
      .sum((d) => d.value ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    d3.treemap<any>()
      .size([width, height])
      .paddingInner(2)
      .paddingOuter(3)
      .round(true)(root);

    const cells = svg
      .selectAll("g")
      .data(root.leaves())
      .join("g")
      .attr("transform", (d: any) => `translate(${d.x0},${d.y0})`);

    cells
      .append("rect")
      .attr("width", (d: any) => Math.max(0, d.x1 - d.x0))
      .attr("height", (d: any) => Math.max(0, d.y1 - d.y0))
      .attr("fill", (_, i) => colors[i % colors.length])
      .attr("rx", 4)
      .attr("opacity", 0)
      .on("mouseenter", function (event, d: any) {
        d3.select(this).attr("opacity", 1).attr("filter", "drop-shadow(0 0 6px rgba(59,130,246,0.4))");
        const rect = container.getBoundingClientRect();
        show(event.clientX - rect.left + 10, event.clientY - rect.top - 10, `${d.data.name}: ${d.data.value}`);
      })
      .on("mouseleave", function () {
        d3.select(this).attr("opacity", 0.85).attr("filter", "none");
        hide();
      })
      .transition()
      .duration(600)
      .delay((_, i) => i * 30)
      .attr("opacity", 0.85);

    // Labels for cells large enough
    cells
      .append("text")
      .attr("x", 6)
      .attr("y", 16)
      .attr("fill", "#fff")
      .attr("font-size", "11px")
      .attr("font-weight", "600")
      .text((d: any) => {
        const w = d.x1 - d.x0;
        const name = d.data.name;
        return w > 60 ? (name.length > w / 8 ? name.slice(0, Math.floor(w / 8)) + "…" : name) : "";
      });

    cells
      .append("text")
      .attr("x", 6)
      .attr("y", 30)
      .attr("fill", "rgba(255,255,255,0.7)")
      .attr("font-size", "10px")
      .text((d: any) => {
        const w = d.x1 - d.x0;
        return w > 50 ? d.data.value : "";
      });
  }, [data, xField, yField, isDark]);

  return (
    <div className="ad-chart-card" data-llm={`Treemap: ${title} — ${data.length} cells`}>
      <div className="ad-chart-title">{title}</div>
      <div ref={containerRef} className="ad-chart-container" />
      <Tooltip data={tooltip} />
    </div>
  );
}
