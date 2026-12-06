/** Checks that base64 image data really is the declared type (magic bytes). */
export function imageMatchesType(base64: string, mimeType: string): boolean {
  let head: Buffer;
  try {
    head = Buffer.from(base64.slice(0, 24), "base64");
  } catch {
    return false;
  }
  const b = [...head];
  switch (mimeType) {
    case "image/jpeg":
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case "image/png":
      return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    case "image/webp":
      return head.subarray(0, 4).toString("ascii") === "RIFF" && head.subarray(8, 12).toString("ascii") === "WEBP";
    default:
      return false;
  }
}
