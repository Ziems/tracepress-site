// The one place to change the docs URL. Links use data-docs="/path".
const DOCS_BASE = "https://docs.tracepress.ai";

document.querySelectorAll("[data-docs]").forEach((a) => {
  const path = a.dataset.docs;
  a.href = DOCS_BASE.replace(/\/$/, "") + (path === "/" ? "" : path);
});

// Logo strip: drop logos whose file is missing, and show the strip only once
// MIN_LOGOS of them have loaded (one or two logos look thin).
const MIN_LOGOS = 4;
document.querySelectorAll("[data-logos]").forEach((strip) => {
  let loaded = 0;
  strip.querySelectorAll("img").forEach((img) => {
    const item = img.closest("li");
    const shown = () => { if (++loaded >= MIN_LOGOS) strip.hidden = false; };
    const missing = () => {
      item.remove();
      if (!strip.querySelector("img")) strip.remove();
    };
    if (img.complete) (img.naturalWidth ? shown : missing)();
    else {
      img.addEventListener("load", shown, { once: true });
      img.addEventListener("error", missing, { once: true });
    }
  });
});

// Copy buttons
document.querySelectorAll("[data-copy], [data-copy-from]").forEach((btn) => {
  const label = btn.querySelector(".copy-label");
  const idle = label?.textContent;
  const status = btn.parentElement.querySelector("[role=status]");
  let timer;
  btn.addEventListener("click", async () => {
    // data-copy holds the text, or data-copy-from points at a <template> holding it.
    const text = btn.dataset.copy ?? document.querySelector(btn.dataset.copyFrom).content.textContent.trim();
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove();
    }
    btn.classList.toggle("copied", ok);
    window.tpTrack?.("install_command_copied", { command: btn.dataset.copyName || text, ok });
    if (label) label.textContent = ok ? "Copied" : "Press ⌘C";
    if (status) status.textContent = ok ? "Copied to clipboard" : "";
    clearTimeout(timer);
    timer = setTimeout(() => {
      btn.classList.remove("copied");
      if (label) label.textContent = idle;
      if (status) status.textContent = "";
    }, 1800);
  });
});

// Tabs (WAI-ARIA tabs pattern, automatic activation)
document.querySelectorAll("[role=tablist]").forEach((list) => {
  const tabs = [...list.querySelectorAll("[role=tab]")];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
    window.tpTrack?.("use_case_tab_viewed", { tab: tab.textContent.trim() });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab, false));
    tab.addEventListener("keydown", (e) => {
      const n = tabs.length;
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(tabs[(next + n) % n], true);
    });
  });
});

// Minimal Python highlighting for code.py blocks.
const KW = new Set("from import as async for in await def return lambda if else and or not with class None True False".split(" "));
const TOKEN = /(#[^\n]*)|([rbfu]?("""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)/g;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
document.querySelectorAll("code.py").forEach((el) => {
  const src = el.textContent;
  let out = "", last = 0, m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(src))) {
    out += esc(src.slice(last, m.index));
    const [t] = m;
    let cls = null;
    if (m[1]) cls = "c";
    else if (m[2]) cls = "s";
    else if (m[4]) cls = "n";
    else if (m[5]) cls = KW.has(t) ? "k" : "f";
    else if (m[6] && KW.has(t)) cls = "k";
    out += cls ? `<span class="t-${cls}">${esc(t)}</span>` : esc(t);
    last = TOKEN.lastIndex;
  }
  el.innerHTML = out + esc(src.slice(last));
});
