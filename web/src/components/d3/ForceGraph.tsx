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

interface Node extends d3.SimulationNodeDatum {
  id: string;
  group: number;
  radius: number;
}

interface Link extends d3.SimulationLinkDatum<Node> {
  value: number;
}

export function ForceGraph({ data, xField, yField, title, isDark }: Props) {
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

    // Extract nodes and links from data
    const nodeMap = new Map<string, Node>();
    const links: Link[] = [];

    data.forEach((d) => {
      const source = String(d[xField] ?? "");
      const target = String(d[yField] ?? "");
      const value = Number(d["value"] ?? d["weight"] ?? 1);

      if (!nodeMap.has(source)) {
        nodeMap.set(source, { id: source, group: 0, radius: 6 });
      }
      if (!nodeMap.has(target)) {
        nodeMap.set(target, { id: target, group: 1, radius: 6 });
      }

      const srcNode = nodeMap.get(source)!;
      srcNode.radius = Math.min(srcNode.radius + 1, 20);
      const tgtNode = nodeMap.get(target)!;
      tgtNode.radius = Math.min(tgtNode.radius + 1, 20);

      links.push({ source, target, value });
    });

    const nodes = Array.from(nodeMap.values());

    const colors = isDark
      ? ["#60a5fa", "#a78bfa", "#34d399", "#fbbf24"]
      : ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b"];

    const simulation = d3
      .forceSimulation<Node>(nodes)
      .force("link", d3.forceLink<Node, Link>(links).id((d) => d.id).distance(60))
      .force("charge", d3.forceManyBody().strength(-120))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide<Node>().radius((d) => d.radius + 4));

    const link = svg
      .append("g")
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke", isDark ? "#444" : "#ccc")
      .attr("stroke-width", (d) => Math.sqrt(d.value))
      .attr("stroke-opacity", 0.6);

    const node = svg
      .append("g")
      .selectAll<SVGCircleElement, Node>("circle")
      .data(nodes)
      .join("circle")
      .attr("r", (d) => d.radius)
      .attr("fill", (d) => colors[d.group % colors.length])
      .attr("stroke", isDark ? "#1a1a2e" : "#fff")
      .attr("stroke-width", 2)
      .attr("opacity", 0.9)
      .on("mouseenter", function (event, d) {
        d3.select(this).attr("opacity", 1).attr("r", d.radius + 3);
        const rect = container.getBoundingClientRect();
        show(event.clientX - rect.left + 10, event.clientY - rect.top - 10, d.id);
      })
      .on("mouseleave", function (_, d) {
        d3.select(this).attr("opacity", 0.9).attr("r", d.radius);
        hide();
      })
      .call(
        d3.drag<SVGCircleElement, Node>()
          .on("start", (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on("drag", (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on("end", (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          }),
      );

    // Labels for larger nodes
    svg
      .append("g")
      .selectAll("text")
      .data(nodes.filter((n) => n.radius > 8))
      .join("text")
      .attr("text-anchor", "middle")
      .attr("dy", (d) => -d.radius - 4)
      .attr("fill", isDark ? "#aaa" : "#666")
      .attr("font-size", "10px")
      .text((d) => d.id);

    simulation.on("tick", () => {
      link
        .attr("x1", (d) => (d.source as Node).x ?? 0)
        .attr("y1", (d) => (d.source as Node).y ?? 0)
        .attr("x2", (d) => (d.target as Node).x ?? 0)
        .attr("y2", (d) => (d.target as Node).y ?? 0);

      node.attr("cx", (d) => d.x ?? 0).attr("cy", (d) => d.y ?? 0);

      svg
        .selectAll<SVGTextElement, Node>("text")
        .attr("x", (d) => d.x ?? 0)
        .attr("y", (d) => (d.y ?? 0) - d.radius - 4);
    });

    return () => {
      simulation.stop();
    };
  }, [data, xField, yField, isDark]);

  return (
    <div className="ad-chart-card" data-llm={`Force graph: ${title} — ${data.length} connections`}>
      <div className="ad-chart-title">{title}</div>
      <div ref={containerRef} className="ad-chart-container" />
      <Tooltip data={tooltip} />
    </div>
  );
}
