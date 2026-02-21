import { useState, useCallback } from "react";

export interface TooltipData {
  x: number;
  y: number;
  content: string;
}

export function useTooltip() {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  const show = useCallback((x: number, y: number, content: string) => {
    setTooltip({ x, y, content });
  }, []);

  const hide = useCallback(() => {
    setTooltip(null);
  }, []);

  return { tooltip, show, hide };
}

export function Tooltip({ data }: { data: TooltipData | null }) {
  if (!data) return null;

  return (
    <div
      className="ad-tooltip"
      style={{
        left: data.x,
        top: data.y,
      }}
    >
      {data.content}
    </div>
  );
}
