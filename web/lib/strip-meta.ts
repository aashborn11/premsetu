/**
 * Removes hidden metadata from an uploaded photo before it is stored: camera EXIF (which can hold the
 * GPS spot where the photo was taken, often someone's home), XMP, comments and text chunks.
 * Pixels are never touched. Photos cropped in the browser already lose this; this covers uploads
 * made without JavaScript and any app that sends the original file.
 */
export function stripMeta(buf: Buffer): Buffer {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) return stripJpeg(buf);
  if (buf.length > 8 && buf.subarray(0, 8).equals(PNG_SIG)) return stripPng(buf);
  if (buf.length > 12 && buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return stripWebp(buf);
  return buf;
}

// JPEG: drop APP1–APP15 (EXIF, XMP, maker notes, IPTC) and COM segments; keep APP0 (JFIF), APP2 ICC colour profile and the image data.
function stripJpeg(buf: Buffer): Buffer {
  const out: Buffer[] = [buf.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff) return buf; // not a marker where one should be: leave the file as it was
    const marker = buf[i + 1]!;
    if (marker === 0xda) { out.push(buf.subarray(i)); return Buffer.concat(out); } // start of scan: the rest is image data
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { out.push(buf.subarray(i, i + 2)); i += 2; continue; }
    const len = buf.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > buf.length) return buf;
    const seg = buf.subarray(i, i + 2 + len);
    const isApp = marker >= 0xe0 && marker <= 0xef;
    const isIcc = marker === 0xe2 && seg.toString("latin1", 4, 15) === "ICC_PROFILE";
    const drop = (isApp && marker !== 0xe0 && !isIcc) || marker === 0xfe;
    if (!drop) out.push(seg);
    i += 2 + len;
  }
  return buf;
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_DROP = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);

function stripPng(buf: Buffer): Buffer {
  const out: Buffer[] = [PNG_SIG];
  let i = 8;
  while (i + 12 <= buf.length) {
    const len = buf.readUInt32BE(i);
    const type = buf.toString("latin1", i + 4, i + 8);
    const end = i + 12 + len;
    if (end > buf.length) return buf;
    if (!PNG_DROP.has(type)) out.push(buf.subarray(i, end));
    i = end;
    if (type === "IEND") return Buffer.concat(out);
  }
  return buf;
}

// WebP (RIFF): drop EXIF and XMP chunks and clear their flags in the VP8X header.
function stripWebp(buf: Buffer): Buffer {
  const chunks: Buffer[] = [];
  let i = 12;
  while (i + 8 <= buf.length) {
    const type = buf.toString("latin1", i, i + 4);
    const len = buf.readUInt32LE(i + 4);
    const end = i + 8 + len + (len & 1);
    if (end > buf.length) return buf;
    if (type !== "EXIF" && type !== "XMP ") {
      const chunk = Buffer.from(buf.subarray(i, end));
      if (type === "VP8X" && chunk.length > 8) chunk[8] = chunk[8]! & ~(0x08 | 0x04); // EXIF and XMP flags
      chunks.push(chunk);
    }
    i = end;
  }
  const body = Buffer.concat(chunks);
  const head = Buffer.alloc(12);
  head.write("RIFF", 0, "latin1");
  head.writeUInt32LE(body.length + 4, 4);
  head.write("WEBP", 8, "latin1");
  return Buffer.concat([head, body]);
}
