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

export function DonutChart({ data, xField, yField, title, isDark }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { tooltip, show, hide } = useTooltip();

  useEffect(() => {
    if (!containerRef.current || !data.length) return;

    const container = containerRef.current;
    d3.select(container).select("svg").remove();

    const size = Math.min(container.clientWidth, 280);
    const radius = size / 2;
    const innerRadius = radius * 0.55;

    const svg = d3
      .select(container)
      .append("svg")
      .attr("viewBox", `0 0 ${size} ${size}`)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .append("g")
      .attr("transform", `translate(${radius},${radius})`);

    const colors = isDark
      ? ["#60a5fa", "#a78bfa", "#34d399", "#fbbf24", "#f87171", "#38bdf8", "#c084fc", "#4ade80"]
      : ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9", "#a855f7", "#22c55e"];

    const values = data.map((d) => Math.abs(Number(d[yField] ?? 0)));
    const labels = data.map((d) => String(d[xField] ?? ""));
    const total = d3.sum(values);

    const pie = d3.pie<number>().sort(null).padAngle(0.02);
    const arc = d3.arc<d3.PieArcDatum<number>>().innerRadius(innerRadius).outerRadius(radius - 4);
    const arcHover = d3.arc<d3.PieArcDatum<number>>().innerRadius(innerRadius).outerRadius(radius);

    const arcs = svg
      .selectAll(".arc")
      .data(pie(values))
      .join("path")
      .attr("class", "arc")
      .attr("fill", (_, i) => colors[i % colors.length])
      .attr("opacity", 0.85)
      .attr("stroke", isDark ? "#1a1a2e" : "#fff")
      .attr("stroke-width", 2)
      .on("mouseenter", function (event, d) {
        d3.select(this).attr("opacity", 1).transition().duration(150).attr("d", arcHover as any);
        const rect = container.getBoundingClientRect();
        const pct = ((d.data / total) * 100).toFixed(1);
        show(event.clientX - rect.left + 10, event.clientY - rect.top - 10, `${labels[d.index]}: ${d.data} (${pct}%)`);
      })
      .on("mouseleave", function () {
        d3.select(this).attr("opacity", 0.85).transition().duration(150).attr("d", arc as any);
        hide();
      });

    // Arc tween animation
    arcs
      .transition()
      .duration(800)
      .attrTween("d", function (d) {
        const interpolate = d3.interpolate({ startAngle: 0, endAngle: 0 }, d);
        return (t: number) => arc(interpolate(t) as any) ?? "";
      });

    // Center total
    svg.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "-0.1em")
      .attr("fill", isDark ? "#e5e5e5" : "#1a1a1a")
      .attr("font-size", "20px")
      .attr("font-weight", "700")
      .text(total >= 1000 ? `${(total / 1000).toFixed(1)}k` : total.toLocaleString());

    svg.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "1.4em")
      .attr("fill", isDark ? "#888" : "#999")
      .attr("font-size", "11px")
      .text("Total");
  }, [data, xField, yField, isDark]);

  return (
    <div className="ad-chart-card" data-llm={`Donut chart: ${title} — ${data.length} segments`}>
      <div className="ad-chart-title">{title}</div>
      <div ref={containerRef} className="ad-chart-container ad-chart-container--centered" />
      <Tooltip data={tooltip} />
    </div>
  );
}
