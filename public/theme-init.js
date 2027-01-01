// Runs before paint so the saved theme applies without a flash.
const colorMeta = document.querySelector('meta[name="color-scheme"]');

try {
  const saved = localStorage.getItem("color-scheme");
  if (saved) colorMeta.content = saved;
} catch {}

if (new URLSearchParams(location.search).get("theme") === "dark") {
  colorMeta.content = "dark";
  if (/\/(?:ar\/)?cv\/?$/.test(location.pathname)) {
    document.documentElement.classList.add("print-dark");
  }
}
