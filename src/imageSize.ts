// Preflight the encoded dimensions before allocating a browser bitmap.
// The decoded image still needs an independent size check.
export function imageSize(bytes: Uint8Array, limit: number) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let width = 0,
    height = 0;
  if (
    bytes.length >= 24 &&
    v.getUint32(0) === 0x89504e47 &&
    v.getUint32(4) === 0x0d0a1a0a &&
    v.getUint32(8) === 13 &&
    v.getUint32(12) === 0x49484452
  ) {
    width = v.getUint32(16);
    height = v.getUint32(20);
  } else if (bytes.length >= 4 && v.getUint16(0) === 0xffd8) {
    let pos = 2;
    while (pos + 4 < bytes.length && bytes[pos] === 255) {
      while (bytes[pos] === 255) pos++;
      const marker = bytes[pos++];
      if (pos + 2 > bytes.length || marker === 218 || marker === 217) break;
      const n = v.getUint16(pos);
      if (n < 2 || pos + n > bytes.length) break;
      if ([192, 193, 194].includes(marker) && n >= 8) {
        height = v.getUint16(pos + 3);
        width = v.getUint16(pos + 5);
        break;
      }
      pos += n;
    }
  }
  if (
    !width ||
    !height ||
    width * height > limit ||
    Math.max(width, height) > 32768
  )
    throw Error("图片格式错误或像素超限");
  return { width, height };
}
