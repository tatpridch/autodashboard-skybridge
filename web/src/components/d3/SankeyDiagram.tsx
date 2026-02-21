import { useRef, useEffect } from "react";
import * as d3 from "d3";
import { sankey as d3Sankey, sankeyLinkHorizontal } from "d3-sankey";
import { useTooltip, Tooltip } from "./Tooltip";

interface Props {
  data: Record<string, unknown>[];
  xField: string;
  yField: string;
  title: string;
  isDark: boolean;
}

export function SankeyDiagram({ data, xField, yField, title, isDark }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { tooltip, show, hide } = useTooltip();

  useEffect(() => {
    if (!containerRef.current || !data.length) return;

    const container = containerRef.current;
    d3.select(container).select("svg").remove();

    const margin = { top: 10, right: 10, bottom: 10, left: 10 };
    const width = container.clientWidth - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;

    const svg = d3
      .select(container)
      .append("svg")
      .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .attr("preserveAspectRatio", "xMidYMid meet")
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Build nodes and links
    const nodeSet = new Set<string>();
    const links: { source: number; target: number; value: number }[] = [];

    data.forEach((d) => {
      nodeSet.add(String(d[xField] ?? ""));
      nodeSet.add(String(d[yField] ?? ""));
    });

    const nodeList = Array.from(nodeSet);
    const nodeIndex = new Map(nodeList.map((n, i) => [n, i]));

    data.forEach((d) => {
      const src = nodeIndex.get(String(d[xField] ?? ""))!;
      const tgt = nodeIndex.get(String(d[yField] ?? ""))!;
      if (src !== tgt) {
        links.push({
          source: src,
          target: tgt,
          value: Number(d["value"] ?? d["weight"] ?? d["count"] ?? 1),
        });
      }
    });

    const nodes: Array<{ name: string; index?: number }> = nodeList.map((name) => ({ name }));

    const colors = isDark
      ? ["#60a5fa", "#a78bfa", "#34d399", "#fbbf24", "#f87171", "#38bdf8"]
      : ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9"];

    const sankeyLayout = d3Sankey()
      .nodeWidth(14)
      .nodePadding(12)
      .extent([[0, 0], [width, height]]);

    const graph = sankeyLayout({
      nodes: nodes.map((d) => ({ ...d })),
      links: links.map((d) => ({ ...d })),
    });

    // Links with gradient
    const defs = svg.append("defs");

    svg
      .append("g")
      .selectAll("path")
      .data(graph.links)
      .join("path")
      .attr("d", sankeyLinkHorizontal())
      .attr("fill", "none")
      .attr("stroke", (_, i) => {
        const gradId = `sankey-grad-${i}`;
        const grad = defs.append("linearGradient").attr("id", gradId);
        grad.append("stop").attr("offset", "0%").attr("stop-color", colors[((_ as any).source.index ?? 0) % colors.length]);
        grad.append("stop").attr("offset", "100%").attr("stop-color", colors[((_ as any).target.index ?? 0) % colors.length]);
        return `url(#${gradId})`;
      })
      .attr("stroke-opacity", 0.4)
      .attr("stroke-width", (d: any) => Math.max(1, d.width ?? 1))
      .on("mouseenter", function (event, d: any) {
        d3.select(this).attr("stroke-opacity", 0.7);
        const rect = container.getBoundingClientRect();
        show(event.clientX - rect.left + 10, event.clientY - rect.top - 10, `${d.source.name} → ${d.target.name}: ${d.value}`);
      })
      .on("mouseleave", function () {
        d3.select(this).attr("stroke-opacity", 0.4);
        hide();
      });

    // Nodes
    svg
      .append("g")
      .selectAll("rect")
      .data(graph.nodes)
      .join("rect")
      .attr("x", (d: any) => d.x0)
      .attr("y", (d: any) => d.y0)
      .attr("width", (d: any) => d.x1 - d.x0)
      .attr("height", (d: any) => Math.max(1, d.y1 - d.y0))
      .attr("fill", (_, i) => colors[i % colors.length])
      .attr("rx", 3)
      .attr("opacity", 0.9);

    // Labels
    svg
      .append("g")
      .selectAll("text")
      .data(graph.nodes)
      .join("text")
      .attr("x", (d: any) => (d.x0 < width / 2 ? d.x1 + 6 : d.x0 - 6))
      .attr("y", (d: any) => (d.y0 + d.y1) / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", (d: any) => (d.x0 < width / 2 ? "start" : "end"))
      .attr("fill", isDark ? "#ccc" : "#333")
      .attr("font-size", "11px")
      .text((d: any) => d.name);
  }, [data, xField, yField, isDark]);

  return (
    <div className="ad-chart-card" data-llm={`Sankey: ${title} — ${data.length} flows`}>
      <div className="ad-chart-title">{title}</div>
      <div ref={containerRef} className="ad-chart-container" />
      <Tooltip data={tooltip} />
    </div>
  );
}
