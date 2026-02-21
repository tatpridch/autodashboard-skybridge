import { useState, useCallback } from "react";
import { useLayout, useDisplayMode, useSendFollowUpMessage } from "skybridge/web";
import { useToolInfo } from "../helpers";
import { LoadingScreen } from "../components/LoadingScreen";
import { DropZone } from "../components/analysis/DropZone";
import { HeroSection } from "../components/analysis/HeroSection";
import { MetricCards } from "../components/analysis/MetricCards";
import { FilterBar } from "../components/analysis/FilterBar";
import { ChartGrid } from "../components/analysis/ChartGrid";
import { ActionBar } from "../components/analysis/ActionBar";
import type { AnalysisMeta } from "../components/analysis/types";
import "../components/analysis/analysis-dashboard.css";

export default function AnalysisDashboard() {
  const { isPending, responseMetadata } = useToolInfo<"analysis-dashboard">();
  const { theme } = useLayout();
  const [, setDisplayMode] = useDisplayMode();
  const sendFollowUp = useSendFollowUpMessage();
  const [activeSegment, setActiveSegment] = useState("all");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const meta = responseMetadata as AnalysisMeta | undefined;
  const isDark = theme === "dark";

  const handleFileSubmit = useCallback(
    async (prompt: string) => {
      setIsAnalyzing(true);
      try {
        await sendFollowUp(prompt);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [sendFollowUp],
  );

  const handleDigDeeper = useCallback(
    (prompt: string) => {
      sendFollowUp(prompt);
    },
    [sendFollowUp],
  );

  const handleShare = useCallback(async (): Promise<string | null> => {
    if (!meta) return null;
    try {
      const html = document.documentElement.outerHTML;
      const res = await fetch("/api/snapshots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: meta.title, html }),
      });
      if (!res.ok) return null;
      const { url } = await res.json();
      return url ?? null;
    } catch {
      return null;
    }
  }, [meta]);

  const handleFullscreen = useCallback(() => {
    setDisplayMode("fullscreen");
  }, [setDisplayMode]);

  // Loading state while LLM processes
  if (isPending && !meta) {
    return <LoadingScreen />;
  }

  // No data yet → show drag & drop
  if (!meta) {
    return (
      <div className={`ad-container ${isDark ? "" : "light"}`}>
        <DropZone onSubmit={handleFileSubmit} isProcessing={isAnalyzing || isPending} />
      </div>
    );
  }

  // Dashboard view
  return (
    <div className={`ad-container ${isDark ? "" : "light"}`}>
      <HeroSection
        title={meta.title}
        domain={meta.domain}
        summary={meta.summary}
        metrics={meta.metrics}
      />

      <MetricCards metrics={meta.metrics} />

      <FilterBar
        segments={meta.segments}
        active={activeSegment}
        onSelect={setActiveSegment}
      />

      <ChartGrid
        datasets={meta.datasets}
        isDark={isDark}
        activeSegment={activeSegment}
      />

      <ActionBar
        digDeeperPrompts={meta.dig_deeper_prompts}
        onDigDeeper={handleDigDeeper}
        onShare={handleShare}
        onFullscreen={handleFullscreen}
      />

      <div
        data-llm={`Analysis Dashboard: "${meta.title}" (${meta.domain}) — ${meta.metrics.length} metrics, ${meta.datasets.length} charts. Summary: ${meta.summary}`}
      />
    </div>
  );
}
