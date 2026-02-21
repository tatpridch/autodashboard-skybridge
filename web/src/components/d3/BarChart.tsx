import { useRef, useEffect } from "react";
import * as d3 from "d3";
import { useTooltip, Tooltip } from "./Tooltip";

interface Props {
  data: Record<string, unknown>[];
  xField: string;
  yField: string;
  title: string;
  horizontal?: boolean;
  isDark: boolean;
}

export function BarChart({ data, xField, yField, title, horizontal, isDark }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { tooltip, show, hide } = useTooltip();

  useEffect(() => {
    if (!containerRef.current || !data.length) return;

    const container = containerRef.current;
    d3.select(container).select("svg").remove();

    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 260 - margin.top - margin.bottom;

    const svg = d3
      .select(container)
      .append("svg")
      .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const labels = data.map((d) => String(d[xField] ?? ""));
    const values = data.map((d) => Number(d[yField] ?? 0));
    const maxVal = d3.max(values) ?? 0;

    const colors = isDark
      ? ["#60a5fa", "#a78bfa", "#34d399", "#fbbf24", "#f87171", "#38bdf8"]
      : ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9"];

    const axisColor = isDark ? "#555" : "#ddd";
    const textColor = isDark ? "#aaa" : "#666";

    if (horizontal) {
      const y = d3.scaleBand().domain(labels).range([0, height]).padding(0.3);
      const x = d3.scaleLinear().domain([0, maxVal * 1.1]).range([0, width]);

      svg.append("g")
        .call(d3.axisLeft(y).tickSize(0))
        .call((g) => g.select(".domain").attr("stroke", axisColor))
        .selectAll("text")
        .attr("fill", textColor)
        .attr("font-size", "11px");

      svg.append("g")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x).ticks(5))
        .call((g) => g.select(".domain").attr("stroke", axisColor))
        .selectAll("text")
        .attr("fill", textColor)
        .attr("font-size", "10px");

      svg.selectAll(".bar")
        .data(data)
        .join("rect")
        .attr("class", "bar")
        .attr("y", (_, i) => y(labels[i]) ?? 0)
        .attr("height", y.bandwidth())
        .attr("x", 0)
        .attr("width", 0)
        .attr("rx", 4)
        .attr("fill", (_, i) => colors[i % colors.length])
        .attr("opacity", 0.85)
        .on("mouseenter", function (event, d) {
          d3.select(this).attr("opacity", 1).attr("filter", "drop-shadow(0 0 6px rgba(59,130,246,0.5))");
          const rect = container.getBoundingClientRect();
          show(event.clientX - rect.left + 10, event.clientY - rect.top - 10, `${d[xField]}: ${d[yField]}`);
        })
        .on("mouseleave", function () {
          d3.select(this).attr("opacity", 0.85).attr("filter", "none");
          hide();
        })
        .transition()
        .duration(600)
        .delay((_, i) => i * 50)
        .attr("width", (_, i) => x(values[i]));
    } else {
      const x = d3.scaleBand().domain(labels).range([0, width]).padding(0.3);
      const y = d3.scaleLinear().domain([0, maxVal * 1.1]).range([height, 0]);

      svg.append("g")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x).tickSize(0))
        .call((g) => g.select(".domain").attr("stroke", axisColor))
        .selectAll("text")
        .attr("fill", textColor)
        .attr("font-size", "10px")
        .attr("transform", labels.length > 6 ? "rotate(-30)" : "")
        .style("text-anchor", labels.length > 6 ? "end" : "middle");

      svg.append("g")
        .call(d3.axisLeft(y).ticks(5))
        .call((g) => g.select(".domain").attr("stroke", axisColor))
        .selectAll("text")
        .attr("fill", textColor)
        .attr("font-size", "10px");

      svg.selectAll(".bar")
        .data(data)
        .join("rect")
        .attr("class", "bar")
        .attr("x", (_, i) => x(labels[i]) ?? 0)
        .attr("width", x.bandwidth())
        .attr("y", height)
        .attr("height", 0)
        .attr("rx", 4)
        .attr("fill", (_, i) => colors[i % colors.length])
        .attr("opacity", 0.85)
        .on("mouseenter", function (event, d) {
          d3.select(this).attr("opacity", 1).attr("filter", "drop-shadow(0 0 6px rgba(59,130,246,0.5))");
          const rect = container.getBoundingClientRect();
          show(event.clientX - rect.left + 10, event.clientY - rect.top - 10, `${d[xField]}: ${d[yField]}`);
        })
        .on("mouseleave", function () {
          d3.select(this).attr("opacity", 0.85).attr("filter", "none");
          hide();
        })
        .transition()
        .duration(600)
        .delay((_, i) => i * 50)
        .attr("y", (_, i) => y(values[i]))
        .attr("height", (_, i) => height - y(values[i]));
    }
  }, [data, xField, yField, horizontal, isDark]);

  return (
    <div className="ad-chart-card" data-llm={`Bar chart: ${title} — ${data.length} data points`}>
      <div className="ad-chart-title">{title}</div>
      <div ref={containerRef} className="ad-chart-container" />
      <Tooltip data={tooltip} />
    </div>
  );
}
