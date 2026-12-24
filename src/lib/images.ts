// Pictures: child profile photos and the setting's logo.

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** PNG, JPEG or WebP, judged by the file's first bytes. */
export function detectImage(b: Uint8Array): string | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export const isHexColor = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/.test(v);

type Rgb = [number, number, number];
const hexToRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (c: Rgb) => "#" + c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0")).join("");

function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslToRgb(h: number, s: number, l: number): Rgb {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}
function luminance([r, g, b]: Rgb) {
  const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export const contrastWithWhite = (c: Rgb) => 1.05 / (luminance(c) + 0.05);

/**
 * Builds the app's accent shades from one colour. Shade 600 (buttons with white text)
 * is darkened until white text on it meets WCAG AA (4.5:1); darker shades follow.
 */
export function paletteFrom(hex: string): Record<string, string> {
  const [h, s0, l0] = rgbToHsl(hexToRgb(hex));
  const s = Math.max(s0, 0.35);
  let l600 = Math.min(l0, 0.55);
  while (contrastWithWhite(hslToRgb(h, s, l600)) < 4.6 && l600 > 0.05) l600 -= 0.01;
  const shades: Record<string, number> = { 50: 0.97, 100: 0.93, 200: 0.86, 300: 0.77, 400: 0.68, 500: Math.min(0.6, l600 + 0.1), 600: l600, 700: l600 - 0.07, 800: l600 - 0.13, 900: l600 - 0.19, 950: l600 - 0.25 };
  return Object.fromEntries(Object.entries(shades).map(([k, l]) => [k, toHex(hslToRgb(h, k === "50" || k === "100" ? Math.min(s, 0.8) : s, Math.max(0.04, l)))]));
}

/** CSS that swaps the app's accent colour (Tailwind's violet scale) for the setting's own. */
export function themeCss(hex: string | null | undefined) {
  if (!isHexColor(hex)) return "";
  const p = paletteFrom(hex);
  return `:root{${Object.entries(p).map(([k, v]) => `--color-violet-${k}:${v};`).join("")}}`;
}
