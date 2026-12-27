import type { DocumentCategory } from "@prisma/client";

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export const CATEGORIES: { value: DocumentCategory; label: string }[] = [
  { value: "POLICY", label: "Policies and procedures" },
  { value: "FORM", label: "Forms and templates" },
  { value: "CERTIFICATE", label: "Certificates" },
  { value: "OTHER", label: "Other" },
];
export const categoryLabel = (c: DocumentCategory) => CATEGORIES.find((x) => x.value === c)?.label ?? "Other";
export const parseCategory = (v: FormDataEntryValue | null): DocumentCategory =>
  CATEGORIES.some((c) => c.value === v) ? (v as DocumentCategory) : "OTHER";

export type FileKind = { mime: string; label: string; viewable: boolean };

const startsWith = (b: Uint8Array, sig: number[]) => sig.every((x, i) => b[i] === x);

/**
 * Works out what a file really is from its first bytes, not from its name or the
 * browser's claim. Only these kinds are accepted, and none can run in the browser.
 */
export function detectFileKind(bytes: Uint8Array, fileName: string): FileKind | null {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { mime: "application/pdf", label: "PDF", viewable: true };
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", label: "Image", viewable: true };
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", label: "Image", viewable: true };
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    if (ext === "docx") return { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", label: "Word", viewable: false };
    if (ext === "xlsx") return { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", label: "Excel", viewable: false };
    return null;
  }
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) {
    if (ext === "doc") return { mime: "application/msword", label: "Word", viewable: false };
    if (ext === "xls") return { mime: "application/vnd.ms-excel", label: "Excel", viewable: false };
    return null;
  }
  return null;
}

export const isViewable = (mime: string) => mime === "application/pdf" || mime === "image/png" || mime === "image/jpeg";

export function kindLabel(mime: string) {
  if (mime === "application/pdf") return "PDF";
  if (mime.startsWith("image/")) return "Image";
  if (mime.includes("word")) return "Word";
  return "Excel";
}

/** A plain file name: no folders, no control characters, sensible length. */
export function cleanFileName(name: string) {
  const base = name.split(/[\\/]/).pop() ?? "document";
  const cleaned = base.replace(/[\u0000-\u001f\u007f"]/g, "").trim().slice(-120);
  return cleaned || "document";
}

export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const PRINT_COLOURS = [
  { value: "ANY", label: "Colour or black and white" },
  { value: "COLOUR", label: "Colour" },
  { value: "BLACK_WHITE", label: "Black and white" },
] as const;
export type PrintColourValue = (typeof PRINT_COLOURS)[number]["value"];
export const MAX_COPIES = 99;

/** Reads the printing instructions fields of a form, or an error. */
export function parsePrintInstructions(formData: FormData) {
  const copies = Number(String(formData.get("copies") ?? "1").trim() || "1");
  if (!Number.isInteger(copies) || copies < 1 || copies > MAX_COPIES) return { error: `Copies must be a whole number from 1 to ${MAX_COPIES}.` } as const;
  const c = String(formData.get("printColour") ?? "ANY");
  const printColour = (PRINT_COLOURS.some((x) => x.value === c) ? c : "ANY") as PrintColourValue;
  const printNotes = String(formData.get("printNotes") ?? "").trim();
  if (printNotes.length > 200) return { error: "Keep the printing notes under 200 characters." } as const;
  return { data: { copies, printColour, doubleSided: formData.get("doubleSided") === "on", printNotes } } as const;
}

/** e.g. "2 copies · Colour · Double-sided · Staple top left" */
export function printSummary(d: { copies: number; printColour: string; doubleSided: boolean; printNotes: string }) {
  return [
    `${d.copies} ${d.copies === 1 ? "copy" : "copies"}`,
    d.printColour === "COLOUR" ? "Colour" : d.printColour === "BLACK_WHITE" ? "Black and white" : "",
    d.doubleSided ? "Double-sided" : "Single-sided",
    d.printNotes,
  ].filter(Boolean).join(" · ");
}
