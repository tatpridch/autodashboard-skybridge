import type { Dataset } from "./types";
import { BarChart, TimelineChart, DonutChart, ForceGraph, SankeyDiagram, TreemapChart } from "../d3";

interface Props {
  datasets: Dataset[];
  isDark: boolean;
  activeSegment: string;
}

function filterData(data: Record<string, unknown>[], segment: string): Record<string, unknown>[] {
  if (segment === "all") return data;
  return data.filter((d) =>
    Object.values(d).some((v) => String(v).toLowerCase() === segment.toLowerCase()),
  );
}

export function ChartGrid({ datasets, isDark, activeSegment }: Props) {
  if (!datasets.length) return null;

  return (
    <div className="ad-chart-grid">
      {datasets.map((dataset, i) => {
        const filtered = filterData(dataset.data, activeSegment);
        if (!filtered.length) return null;

        const x = dataset.x || Object.keys(filtered[0] || {})[0] || "x";
        const y = dataset.y || Object.keys(filtered[0] || {})[1] || "y";

        switch (dataset.viz_hint) {
          case "bar":
            return <BarChart key={i} data={filtered} xField={x} yField={y} title={dataset.name} isDark={isDark} />;
          case "bar_horizontal":
            return <BarChart key={i} data={filtered} xField={x} yField={y} title={dataset.name} horizontal isDark={isDark} />;
          case "timeline":
            return <TimelineChart key={i} data={filtered} xField={x} yField={y} title={dataset.name} isDark={isDark} />;
          case "donut":
            return <DonutChart key={i} data={filtered} xField={x} yField={y} title={dataset.name} isDark={isDark} />;
          case "force":
            return <ForceGraph key={i} data={filtered} xField={x} yField={y} title={dataset.name} isDark={isDark} />;
          case "sankey":
            return <SankeyDiagram key={i} data={filtered} xField={x} yField={y} title={dataset.name} isDark={isDark} />;
          case "treemap":
            return <TreemapChart key={i} data={filtered} xField={x} yField={y} title={dataset.name} isDark={isDark} />;
          case "table":
            return (
              <div key={i} className="ad-chart-card" data-llm={`Table: ${dataset.name} — ${filtered.length} rows`}>
                <div className="ad-chart-title">{dataset.name}</div>
                <div className="ad-table-container">
                  <table className="ad-table">
                    <thead>
                      <tr>
                        {Object.keys(filtered[0] || {}).map((col) => (
                          <th key={col}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.slice(0, 20).map((row, ri) => (
                        <tr key={ri}>
                          {Object.values(row).map((val, ci) => (
                            <td key={ci}>{String(val ?? "")}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
