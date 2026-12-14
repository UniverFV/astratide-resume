import { build } from "./build";
self.onmessage = (e) => {
  const ir = e.data;
  try {
    const model = build(ir);
    self.postMessage({ model, issues: ir.issues });
  } catch {
    self.postMessage(null);
  }
};
