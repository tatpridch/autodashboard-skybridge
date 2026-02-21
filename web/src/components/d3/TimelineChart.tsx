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

export function TimelineChart({ data, xField, yField, title, isDark }: Props) {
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

    const parseDate = (v: unknown): Date => {
      if (v instanceof Date) return v;
      const d = new Date(String(v));
      return isNaN(d.getTime()) ? new Date() : d;
    };

    const dates = data.map((d) => parseDate(d[xField]));
    const values = data.map((d) => Number(d[yField] ?? 0));

    const x = d3.scaleTime()
      .domain(d3.extent(dates) as [Date, Date])
      .range([0, width]);

    const y = d3.scaleLinear()
      .domain([0, (d3.max(values) ?? 0) * 1.1])
      .range([height, 0]);

    const axisColor = isDark ? "#555" : "#ddd";
    const textColor = isDark ? "#aaa" : "#666";
    const lineColor = isDark ? "#60a5fa" : "#3b82f6";
    const areaColor = isDark ? "rgba(96,165,250,0.1)" : "rgba(59,130,246,0.08)";

    svg.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x).ticks(5))
      .call((g) => g.select(".domain").attr("stroke", axisColor))
      .selectAll("text")
      .attr("fill", textColor)
      .attr("font-size", "10px");

    svg.append("g")
      .call(d3.axisLeft(y).ticks(5))
      .call((g) => g.select(".domain").attr("stroke", axisColor))
      .selectAll("text")
      .attr("fill", textColor)
      .attr("font-size", "10px");

    // Area
    const area = d3.area<number>()
      .x((_, i) => x(dates[i]))
      .y0(height)
      .y1((_, i) => y(values[i]))
      .curve(d3.curveMonotoneX);

    svg.append("path")
      .datum(d3.range(data.length))
      .attr("fill", areaColor)
      .attr("d", area);

    // Line
    const line = d3.line<number>()
      .x((_, i) => x(dates[i]))
      .y((_, i) => y(values[i]))
      .curve(d3.curveMonotoneX);

    const path = svg.append("path")
      .datum(d3.range(data.length))
      .attr("fill", "none")
      .attr("stroke", lineColor)
      .attr("stroke-width", 2.5)
      .attr("d", line);

    // Animated line drawing
    const totalLength = (path.node() as SVGPathElement)?.getTotalLength() ?? 0;
    path
      .attr("stroke-dasharray", `${totalLength} ${totalLength}`)
      .attr("stroke-dashoffset", totalLength)
      .transition()
      .duration(1000)
      .ease(d3.easeQuadOut)
      .attr("stroke-dashoffset", 0);

    // Dots
    svg.selectAll(".dot")
      .data(data)
      .join("circle")
      .attr("class", "dot")
      .attr("cx", (_, i) => x(dates[i]))
      .attr("cy", (_, i) => y(values[i]))
      .attr("r", 3.5)
      .attr("fill", lineColor)
      .attr("stroke", isDark ? "#1a1a2e" : "#fff")
      .attr("stroke-width", 2)
      .attr("opacity", 0)
      .on("mouseenter", function (event, d) {
        d3.select(this).attr("r", 6).attr("opacity", 1);
        const rect = container.getBoundingClientRect();
        show(event.clientX - rect.left + 10, event.clientY - rect.top - 10, `${d[xField]}: ${d[yField]}`);
      })
      .on("mouseleave", function () {
        d3.select(this).attr("r", 3.5).attr("opacity", 0.8);
        hide();
      })
      .transition()
      .delay(1000)
      .duration(300)
      .attr("opacity", 0.8);
  }, [data, xField, yField, isDark]);

  return (
    <div className="ad-chart-card" data-llm={`Timeline: ${title} — ${data.length} points`}>
      <div className="ad-chart-title">{title}</div>
      <div ref={containerRef} className="ad-chart-container" />
      <Tooltip data={tooltip} />
    </div>
  );
}
