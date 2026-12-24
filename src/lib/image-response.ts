import "server-only";
import { NextResponse } from "next/server";

// Sends a stored picture. Private to signed-in users; the ?v= in the URL changes when it is replaced.
export function imageResponse(data: Uint8Array, mimeType: string) {
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(data.length),
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
