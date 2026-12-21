/**
 * Width and height read from an image's header, without decoding it. Used to refuse
 * "decompression bombs": a small file that claims a huge picture and freezes the phones that open it.
 * Returns null when the header can't be read (the upload is then refused too).
 */
export function imageSize(buf: Buffer): { w: number; h: number } | null {
  try {
    // PNG: IHDR is always the first chunk.
    if (buf.length >= 24 && buf[0] === 0x89 && buf.toString("ascii", 12, 16) === "IHDR")
      return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
    // JPEG: walk the markers to the first start-of-frame.
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const m = buf[i + 1]!;
        if (m === 0xff) { i++; continue; }
        if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
        const len = buf.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc)
          return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
        if (len < 2) return null;
        i += 2 + len;
      }
      return null;
    }
    // WebP: lossy (VP8), lossless (VP8L) or extended (VP8X).
    if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
      const chunk = buf.toString("ascii", 12, 16);
      if (chunk === "VP8 " && buf.length >= 30) return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
      if (chunk === "VP8L" && buf.length >= 25) {
        const b = buf.readUInt32LE(21);
        return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
      }
      if (chunk === "VP8X" && buf.length >= 30) return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
    }
  } catch {
    return null;
  }
  return null;
}

/** Largest side we accept. Phone cameras go to about 8000 px; the site shrinks photos in the browser first. */
export const MAX_SIDE = 10000;
export const MAX_PIXELS = 50_000_000;
