import { useState } from "react";

interface Props {
  digDeeperPrompts: string[];
  onDigDeeper: (prompt: string) => void;
  onShare: () => Promise<string | null>;
  onFullscreen: () => void;
}

export function ActionBar({ digDeeperPrompts, onDigDeeper, onShare, onFullscreen }: Props) {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  async function handleShare() {
    setIsSharing(true);
    try {
      const url = await onShare();
      if (url) setShareUrl(url);
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <div className="ad-action-bar">
      <div className="ad-action-buttons">
        {digDeeperPrompts.length > 0 && (
          <div className="ad-dig-deeper">
            <span className="ad-action-label">Dig Deeper</span>
            <div className="ad-dig-prompts">
              {digDeeperPrompts.map((prompt, i) => (
                <button key={i} className="ad-dig-btn" onClick={() => onDigDeeper(prompt)}>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="ad-action-right">
          <button className="ad-share-btn" onClick={handleShare} disabled={isSharing}>
            {isSharing ? "Sharing…" : "Share"}
          </button>
          <button className="ad-fullscreen-btn" onClick={onFullscreen}>
            ⛶
          </button>
        </div>
      </div>

      {shareUrl && (
        <div className="ad-share-result">
          <span>Shared: </span>
          <a href={shareUrl} target="_blank" rel="noopener noreferrer">
            {shareUrl}
          </a>
        </div>
      )}
    </div>
  );
}
