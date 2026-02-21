interface Props {
  segments: string[];
  active: string;
  onSelect: (segment: string) => void;
}

export function FilterBar({ segments, active, onSelect }: Props) {
  if (!segments.length) return null;

  return (
    <div className="ad-filter-bar" data-llm={`Segments: ${["all", ...segments].join(", ")}. Active: ${active}`}>
      <button
        className={`ad-filter-pill ${active === "all" ? "active" : ""}`}
        onClick={() => onSelect("all")}
      >
        All
      </button>
      {segments.map((seg) => (
        <button
          key={seg}
          className={`ad-filter-pill ${active === seg ? "active" : ""}`}
          onClick={() => onSelect(seg)}
        >
          {seg}
        </button>
      ))}
    </div>
  );
}
