import * as XLSX from "xlsx";

export interface ParsedFile {
  name: string;
  type: string;
  preview: string; // first ~2000 chars for LLM
  rowCount: number;
}

/**
 * Parse any dropped file into text content suitable for LLM analysis.
 * Supports: CSV, TSV, JSON, HTML, XLSX, XLS, TXT, LOG, XML, YAML, MD
 */
export async function parseFile(file: File): Promise<ParsedFile> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  // Binary spreadsheet formats
  if (["xlsx", "xls", "xlsb", "ods"].includes(ext)) {
    return parseSpreadsheet(file);
  }

  // Everything else: read as text
  const text = await file.text();

  if (ext === "html" || ext === "htm") {
    return { name: file.name, type: "html", preview: extractTablesFromHtml(text), rowCount: countRows(text) };
  }

  if (ext === "json" || ext === "jsonl") {
    return { name: file.name, type: "json", preview: truncate(text, 4000), rowCount: countJsonRows(text) };
  }

  if (ext === "csv") {
    return { name: file.name, type: "csv", preview: truncate(text, 4000), rowCount: text.trim().split("\n").length - 1 };
  }

  if (ext === "tsv") {
    return { name: file.name, type: "tsv", preview: truncate(text, 4000), rowCount: text.trim().split("\n").length - 1 };
  }

  // Auto-detect from content
  const detected = detectFormat(text);
  return { name: file.name, type: detected, preview: truncate(text, 4000), rowCount: text.trim().split("\n").length };
}

async function parseSpreadsheet(file: File): Promise<ParsedFile> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });

  const sheets: string[] = [];
  let totalRows = 0;

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    const csv = XLSX.utils.sheet_to_csv(sheet);
    const rows = csv.trim().split("\n").length - 1;
    totalRows += rows;

    if (wb.SheetNames.length > 1) {
      sheets.push(`--- Sheet: ${sheetName} (${rows} rows) ---\n${csv}`);
    } else {
      sheets.push(csv);
    }
  }

  return {
    name: file.name,
    type: "spreadsheet",
    preview: truncate(sheets.join("\n\n"), 4000),
    rowCount: totalRows,
  };
}

function extractTablesFromHtml(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const tables = doc.querySelectorAll("table");

  if (tables.length === 0) {
    // No tables — extract text content
    return truncate(doc.body?.textContent?.trim() ?? html, 4000);
  }

  const results: string[] = [];
  tables.forEach((table, i) => {
    const rows: string[] = [];
    table.querySelectorAll("tr").forEach((tr) => {
      const cells: string[] = [];
      tr.querySelectorAll("td, th").forEach((cell) => {
        cells.push(cell.textContent?.trim() ?? "");
      });
      rows.push(cells.join("\t"));
    });
    results.push(`Table ${i + 1}:\n${rows.join("\n")}`);
  });

  return truncate(results.join("\n\n"), 4000);
}

function detectFormat(text: string): string {
  const firstLine = text.split("\n")[0] ?? "";
  if (firstLine.includes("\t")) return "tsv";
  if (firstLine.split(",").length > 2) return "csv";
  if (text.trimStart().startsWith("{") || text.trimStart().startsWith("[")) return "json";
  return "text";
}

function countRows(html: string): number {
  return (html.match(/<tr/gi) || []).length;
}

function countJsonRows(text: string): number {
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed.length;
    return Object.keys(parsed).length;
  } catch {
    // JSONL
    return text.trim().split("\n").length;
  }
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + `\n... (truncated, ${text.length} chars total)`;
}

/**
 * Build a prompt for the LLM from parsed files.
 */
export function buildAnalysisPrompt(files: ParsedFile[]): string {
  const parts = files.map((f) => {
    return `📄 File: ${f.name} (${f.type}, ~${f.rowCount} rows)\n\`\`\`\n${f.preview}\n\`\`\``;
  });

  return `Analyze this data and create a dashboard:\n\n${parts.join("\n\n")}\n\nUse the analysis-dashboard tool to render interactive visualizations. Extract key metrics, identify trends, choose the best chart types, and tell the story this data reveals.`;
}
