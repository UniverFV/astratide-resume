export const limits = {
  bytes: 10 * 1024 ** 2,
  total: 64 * 1024 ** 2,
  ratio: 150,
  files: 2000,
  pages: 10,
  pixels: 16e6,
  timeout: 30000,
  parts: 5000,
  images: 16,
  xml: 4000000,
  ops: 150000,
};
export function requireSafe(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
