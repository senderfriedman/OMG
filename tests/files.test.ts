import { test } from "node:test";
import assert from "node:assert/strict";
import { detectFileKind, cleanFileName } from "../src/lib/documents";
import { detectImage, paletteFrom, contrastWithWhite, themeCss, isHexColor } from "../src/lib/images";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

test("documents are judged by their content, not their name", () => {
  assert.equal(detectFileKind(new TextEncoder().encode("%PDF-1.7 ..."), "policy.pdf")?.mime, "application/pdf");
  assert.equal(detectFileKind(new TextEncoder().encode("<html><script>"), "evil.pdf"), null);
  assert.equal(detectFileKind(bytes(0x50, 0x4b, 0x03, 0x04), "form.docx")?.label, "Word");
  assert.equal(detectFileKind(bytes(0x50, 0x4b, 0x03, 0x04), "archive.zip"), null);
  assert.equal(cleanFileName('..\\..\\a"b\n.pdf'), "ab.pdf");
});

test("only real pictures are accepted as photos and logos", () => {
  assert.equal(detectImage(bytes(0xff, 0xd8, 0xff, 0xe0)), "image/jpeg");
  assert.equal(detectImage(bytes(0x89, 0x50, 0x4e, 0x47)), "image/png");
  assert.equal(detectImage(new TextEncoder().encode("<svg onload=alert(1)>")), null);
});

test("buttons stay readable whatever colour the logo is", () => {
  for (const hex of ["#ffee00", "#ffffff", "#00ff00", "#7c3aed", "#000000", "#ff69b4", "#87ceeb"]) {
    const p = paletteFrom(hex);
    const rgb = [1, 3, 5].map((i) => parseInt(p["600"].slice(i, i + 2), 16)) as [number, number, number];
    assert.ok(contrastWithWhite(rgb) >= 4.5, `${hex} -> ${p["600"]}`);
  }
  assert.equal(themeCss("red;}body{display:none"), "");
  assert.ok(!isHexColor("#FFF"));
});
