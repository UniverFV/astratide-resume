import { create } from "zustand";
import { pref, remember } from "./diag";
import "./theme.css";
const theme = create(() => pref("theme") || "system");
const media = matchMedia("(prefers-color-scheme:dark)");
function apply() {
  const v = theme.getState();
  document.documentElement.dataset.theme =
    v === "system" ? (media.matches ? "dark" : "light") : v;
}
theme.subscribe(apply);
if (media.addEventListener) media.addEventListener("change", apply);
else media.addListener(apply);
apply();
export function Theme() {
  return (
    <select
      className="themeMode"
      aria-label="应用主题"
      value={theme()}
      onChange={(e) => {
        remember("theme", e.target.value);
        theme.setState(e.target.value);
      }}
    >
      <option value="system">跟随系统</option>
      <option value="light">浅色模式</option>
      <option value="dark">深色模式</option>
    </select>
  );
}
