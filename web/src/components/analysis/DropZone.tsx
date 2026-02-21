import { useState, useRef, useCallback } from "react";
import { parseFile, buildAnalysisPrompt, type ParsedFile } from "./file-parser";

interface Props {
  onSubmit: (prompt: string) => void;
  isProcessing: boolean;
}

const ACCEPTED_EXTENSIONS = [
  ".csv", ".tsv", ".json", ".jsonl",
  ".xlsx", ".xls", ".xlsb", ".ods",
  ".html", ".htm", ".xml",
  ".txt", ".log", ".md",
  ".yaml", ".yml", ".toml",
];

export function DropZone({ onSubmit, isProcessing }: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<ParsedFile[]>([]);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (fileList: FileList | File[]) => {
    setError(null);
    setParsing(true);

    try {
      const parsed: ParsedFile[] = [];
      for (const file of Array.from(fileList)) {
        const result = await parseFile(file);
        parsed.push(result);
      }
      setFiles((prev) => [...prev, ...parsed]);
    } catch (e) {
      setError(`Failed to parse: ${e instanceof Error ? e.message : "unknown error"}`);
    } finally {
      setParsing(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (e.dataTransfer.files.length > 0) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles],
  );

  const handleAnalyze = () => {
    if (files.length === 0) return;
    const prompt = buildAnalysisPrompt(files);
    onSubmit(prompt);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="ad-dropzone-wrapper">
      <div className="ad-dropzone-hero">
        <h1 className="ad-dropzone-title">Data Analysis</h1>
        <p className="ad-dropzone-subtitle">
          Drop any data file — CSV, Excel, JSON, HTML, logs — and get instant interactive visualizations
        </p>
      </div>

      <div
        className={`ad-dropzone ${isDragging ? "dragging" : ""} ${files.length > 0 ? "has-files" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS.join(",")}
          style={{ display: "none" }}
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />

        {parsing ? (
          <div className="ad-dropzone-parsing">
            <div className="loading-spinner" />
            <span>Parsing files…</span>
          </div>
        ) : files.length === 0 ? (
          <div className="ad-dropzone-empty">
            <div className="ad-dropzone-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <span className="ad-dropzone-label">Drop files here or click to browse</span>
            <span className="ad-dropzone-formats">
              CSV, Excel, JSON, HTML, TSV, XML, logs, plain text
            </span>
          </div>
        ) : (
          <div className="ad-dropzone-files" onClick={(e) => e.stopPropagation()}>
            {files.map((f, i) => (
              <div key={i} className="ad-dropzone-file">
                <span className="ad-dropzone-file-icon">{getFileIcon(f.type)}</span>
                <div className="ad-dropzone-file-info">
                  <span className="ad-dropzone-file-name">{f.name}</span>
                  <span className="ad-dropzone-file-meta">
                    {f.type} &middot; ~{f.rowCount} rows
                  </span>
                </div>
                <button
                  className="ad-dropzone-file-remove"
                  onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                >
                  &times;
                </button>
              </div>
            ))}
            <button
              className="ad-dropzone-add-more"
              onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
            >
              + Add more files
            </button>
          </div>
        )}
      </div>

      {error && <div className="ad-dropzone-error">{error}</div>}

      {files.length > 0 && (
        <button
          className="ad-analyze-btn"
          onClick={handleAnalyze}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <>
              <div className="loading-spinner ad-btn-spinner" />
              Analyzing…
            </>
          ) : (
            <>Analyze {files.length} file{files.length > 1 ? "s" : ""}</>
          )}
        </button>
      )}
    </div>
  );
}

function getFileIcon(type: string): string {
  switch (type) {
    case "csv":
    case "tsv":
      return "📊";
    case "json":
      return "{ }";
    case "spreadsheet":
      return "📗";
    case "html":
      return "🌐";
    case "text":
    case "log":
      return "📝";
    default:
      return "📄";
  }
}
