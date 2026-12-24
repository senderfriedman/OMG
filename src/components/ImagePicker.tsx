"use client";
import { useRef, useState } from "react";

/**
 * A file input for pictures. With JavaScript it shrinks the picture before upload
 * (smaller files, faster pages) and, for a logo, suggests its main colour.
 * Without JavaScript the original file is uploaded and checked on the server.
 */
export function ImagePicker({ id, name, label, hint, maxSide, keepTransparency = false, onColour, required }: {
  id: string; name: string; label: string; hint?: string; maxSide: number; keepTransparency?: boolean;
  onColour?: (hex: string | null) => void; required?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  async function onChange() {
    const file = input.current?.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      if (onColour) onColour(mainColour(bitmap));
      const type = keepTransparency ? "image/png" : "image/jpeg";
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.85));
      if (!blob || !input.current) return;
      const small = new File([blob], file.name.replace(/\.[^.]+$/, "") + (keepTransparency ? ".png" : ".jpg"), { type });
      const dt = new DataTransfer();
      dt.items.add(small.size < file.size ? small : file);
      input.current.files = dt.files;
      setPreview((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(dt.files[0]); });
    } catch {
      // Fall back to uploading the original; the server checks it.
    }
  }

  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {hint && <p id={`${id}-hint`} className="mb-1 text-sm text-gray-600">{hint}</p>}
      <input ref={input} className="input" id={id} name={name} type="file" accept="image/png,image/jpeg,image/webp" required={required}
        aria-describedby={hint ? `${id}-hint` : undefined} onChange={onChange} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview} alt="Preview of the chosen picture" className="mt-2 max-h-32 rounded-xl border-2 border-[#f0e6d6] bg-white object-contain p-1" />}
    </div>
  );
}

// The strongest colour in a picture, ignoring white, black and greys.
function mainColour(bitmap: ImageBitmap): string | null {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, 64, 64);
  const px = ctx.getImageData(0, 0, 64, 64).data;
  const bins = Array.from({ length: 36 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue;
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) continue;
    const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (s < 0.3 || l < 0.12 || l > 0.9) continue;
    const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const bin = bins[Math.floor(h * 6) % 36];
    bin.w += s; bin.r += px[i] * s; bin.g += px[i + 1] * s; bin.b += px[i + 2] * s;
  }
  const best = bins.reduce((a, b) => (b.w > a.w ? b : a));
  if (best.w < 20) return null;
  return "#" + [best.r, best.g, best.b].map((v) => Math.round(v / best.w).toString(16).padStart(2, "0")).join("");
}
