// Interactive TracePress pipeline composer: pick any source, processing mode, and sink.
const SOURCES = [
  {
    id: "harbor",
    label: "Harbor",
    code: "tp.read.harbor()",
    sub: "Benchmark jobs & trials",
    level: "trial",
    sampleId: "trial_04",
    sampleId2: "trial_09",
    live: false,
    snippet: () => [
      `# 1. Load trace source`,
      `src = tp.read.harbor("jobs/my-job")`,
    ].join("\n"),
  },
  {
    id: "claude_code",
    label: "Claude Code",
    code: "tp.read.claude_code()",
    sub: "Local coding-agent sessions",
    level: "session",
    sampleId: "sess_81f2",
    sampleId2: "sess_94c0",
    live: false,
    snippet: () => [
      `# 1. Load trace source`,
      `src = tp.read.claude_code(limit=200)`,
    ].join("\n"),
  },
  {
    id: "codex",
    label: "Codex",
    code: "tp.read.codex()",
    sub: "Local Codex CLI sessions",
    level: "session",
    sampleId: "codex_18a",
    sampleId2: "codex_24b",
    live: false,
    snippet: () => [
      `# 1. Load trace source`,
      `src = tp.read.codex(limit=200)`,
    ].join("\n"),
  },
  {
    id: "otlp",
    label: "OpenTelemetry",
    code: "tp.watch.otlp()",
    sub: "Live traces from any SDK",
    level: "trace",
    sampleId: "4f8a…c21e",
    sampleId2: "9b10…7d4a",
    live: true,
    snippet: () => [
      `# 1. Receive live traces over OTLP`,
      `src = tp.watch.otlp(port=4318)`,
    ].join("\n"),
  },
  {
    id: "pandas",
    label: "pandas",
    code: "tp.from_pandas()",
    sub: "Any DataFrame or custom log",
    level: "run",
    sampleId: "run_102",
    sampleId2: "run_108",
    live: false,
    snippet: () => [
      `# 1. Load trace source`,
      `src = tp.from_pandas(df, levels=["run", "step"])`,
    ].join("\n"),
  },
];

const MODES = [
  {
    id: "per_trace",
    label: "Per trace",
    code: "lm_map → lm_reduce",
    sub: "Summarize each individual trace",
    varName: "per_run",
    otlpFields: { label: "failure_mode", explanation: "summary" },
    note: "Summarizes every step in parallel, then rolls each trace up into a single summary and failure mode.",
    docPath: "/guides/operators",
    docLabel: "Operators & joins →",
    snippet: (src) => [
      `# 2. Summarize each individual ${src.level}`,
      `notes = src.steps.lm_map(`,
      `    "source, message, tool_calls, observation "`,
      `    "-> what_happened, is_mistake: bool",`,
      `)`,
      `per_run = notes.group_by("${src.level}").lm_reduce(`,
      `    "what_happened, is_mistake -> summary, failure_mode",`,
      `)`,
    ].join("\n"),
  },
  {
    id: "all_traces",
    label: "All traces",
    code: "group_by().lm_reduce",
    sub: "Synthesize patterns across all traces",
    varName: "report",
    otlpFields: { label: "top_pattern", explanation: "report" },
    note: "Reduces steps per trace and then reduces across the whole table — turning gigabytes of runs into one report.",
    docPath: "/cookbooks/failure-modes",
    docLabel: "Failure modes cookbook →",
    snippet: (src) => [
      `# 2. Roll up each ${src.level}, then synthesize across all traces`,
      `per_run = src.steps.lm_map(`,
      `    "source, message, tool_calls, observation "`,
      `    "-> what_happened, is_mistake: bool",`,
      `).group_by("${src.level}").lm_reduce(`,
      `    "what_happened, is_mistake -> summary, failure_mode",`,
      `)`,
      `report = per_run.group_by().lm_reduce(`,
      `    "summary, failure_mode -> top_pattern, report",`,
      `)`,
    ].join("\n"),
  },
  {
    id: "fold",
    label: "Live fold",
    code: 'lm_fold(emit="update")',
    sub: "Process traces in real time & spot stuck runs",
    varName: "monitor",
    otlpFields: { label: "stuck", explanation: "concern" },
    note: "Maintains a running note per trace as each step arrives so you can flag stuck agents immediately.",
    docPath: "/guides/live",
    docLabel: "Live pipelines →",
    snippet: (src) => {
      const stream = src.live ? "src.steps" : "tp.replay(src).steps";
      const comment = src.live
        ? `# 2. Maintain running state per ${src.level} as steps arrive`
        : `# 2. Replay recorded traces and update running state step by step`;
      return [
        comment,
        `monitor = ${stream}.group_by("${src.level}").lm_fold(`,
        `    "progress, source, message, tool_calls, observation "`,
        `    "-> progress, stuck: bool, concern",`,
        `    emit="update",`,
        `)`,
      ].join("\n");
    },
  },
  {
    id: "filter",
    label: "Filter mistakes",
    code: "lm_filter()",
    sub: "Isolate failing or frustrated steps",
    varName: "mistakes",
    otlpFields: { label: "is_mistake", explanation: "message" },
    note: "Keeps only the steps where the model returns True — cheap pre-filtering before deeper analysis.",
    docPath: "/guides/operators",
    docLabel: "Filter & extract →",
    snippet: () => [
      `# 2. Keep only steps where the agent made a mistake`,
      `mistakes = src.steps.lm_filter(`,
      `    "source, message, tool_calls, observation "`,
      `    "-> is_mistake: bool",`,
      `    instructions="True if the agent repeated a failed command.",`,
      `)`,
    ].join("\n"),
  },
];

const SINKS = [
  {
    id: "grafana",
    label: "Grafana",
    code: "tp.sinks.grafana()",
    sub: "Grafana Cloud or local Alloy",
    snippet: (src, mode) => {
      const f = mode.otlpFields;
      return [
        `# 3. Export results to Grafana`,
        `${mode.varName}.to(`,
        `    tp.sinks.grafana(`,
        `        "https://otlp-gateway-prod-us-central-0.grafana.net/otlp",`,
        `        instance_id="123456",`,
        `        api_key="glc_...",`,
        `        label="${f.label}",`,
        `        explanation="${f.explanation}",`,
        `    )`,
        `)`,
      ].join("\n");
    },
  },
  {
    id: "datadog",
    label: "Datadog",
    code: "tp.sinks.datadog()",
    sub: "APM traces, logs & dashboards",
    snippet: (src, mode) => {
      const f = mode.otlpFields;
      return [
        `# 3. Export results to Datadog`,
        `${mode.varName}.to(`,
        `    tp.sinks.datadog(`,
        `        api_key="dd_...",`,
        `        site="datadoghq.com",`,
        `        label="${f.label}",`,
        `        explanation="${f.explanation}",`,
        `    )`,
        `)`,
      ].join("\n");
    },
  },
  {
    id: "pandas",
    label: "Python & pandas",
    code: ".to_pandas()",
    sub: "DataFrames & drill-down lineage",
    snippet: (src, mode) => [
      `# 3. Collect results into a pandas DataFrame`,
      `df = ${mode.varName}.to_pandas()`,
      `print(df.head())`,
    ].join("\n"),
  },
  {
    id: "events",
    label: "Live listeners",
    code: ".events()",
    sub: "Alerts, Slack bots & kill switches",
    snippet: (src, mode) => [
      `# 3. Stream results as they are produced`,
      `async for event in ${mode.varName}.events():`,
      `    print(event.key, event.row)`,
    ].join("\n"),
  },
  {
    id: "custom",
    label: "Custom sink",
    code: "tp.Sink",
    sub: "NeonDB, DuckDB, webhooks, anything",
    snippet: (src, mode) => [
      `# 3. Write results to your own sink`,
      `${mode.varName}.to(WebhookSink("https://hooks.slack.com/services/..."))`,
    ].join("\n"),
  },
];

// Render a realistic preview of what this combination produces
function renderOutput(src, mode, sink) {
  if (sink.id === "grafana" || sink.id === "datadog") {
    const target = sink.id === "datadog" ? "Datadog" : "Grafana";
    const labelVal =
      mode.id === "per_trace" ? "skipped_tests"
      : mode.id === "all_traces" ? "unverified_edits"
      : mode.id === "fold" ? "stuck: true"
      : "is_mistake: true";
    const explVal =
      mode.id === "per_trace"
        ? "Patched cosine helper but never re-ran pytest before finishing."
      : mode.id === "all_traces"
        ? "6 of 9 failed runs edited code without running the test suite."
      : mode.id === "fold"
        ? "Repeated the same failing migration command 4 times in a row."
      : "Ignored ImportError from step 6 and re-ran the unchanged script.";
    return {
      bar: `${target.toLowerCase()} · otlp evaluation`,
      html: `
        <div class="out-preview">
          <p class="out-task"><strong>gen_ai.evaluation.result</strong> <span class="pill">OTLP → ${target}</span></p>
          <dl class="out-kv">
            <div><dt>${src.level}</dt><dd><code>${src.sampleId}</code></dd></div>
            <div><dt>label</dt><dd><span class="out-badge warn">${labelVal}</span></dd></div>
            <div><dt>explanation</dt><dd>${explVal}</dd></div>
          </dl>
          <p class="out-foot">Attached directly to the agent's own trace in ${target} — or omit credentials to read env vars.</p>
        </div>`,
    };
  }

  if (sink.id === "events") {
    if (mode.id === "fold") {
      return {
        bar: "stdout · live stream",
        html: `
          <div class="out-preview">
            <ul class="out-stream">
              <li><span class="out-ver">[v1]</span><span><code>${src.sampleId}</code> · Exploring repo and reading WAL recovery tests. <em>stuck: false</em></span></li>
              <li><span class="out-ver">[v4]</span><span><code>${src.sampleId}</code> · Rewrote <code>_stage_a.py</code>; unit tests still failing on checksum. <em>stuck: false</em></span></li>
              <li class="is-alert"><span class="out-ver">[v9]</span><span><code>${src.sampleId}</code> · Re-running identical command without edits for 3rd step. <strong>stuck: true</strong></span></li>
            </ul>
            <p class="out-foot">Events arrive as each step lands — trigger a Slack alert or stop a runaway agent.</p>
          </div>`,
      };
    }
    return {
      bar: "stdout · event stream",
      html: `
        <div class="out-preview">
          <ul class="out-stream">
            <li><span class="out-ver">emit</span><span><code>${src.sampleId}</code> · <strong>${mode.id === "filter" ? "is_mistake=True" : mode.id === "all_traces" ? "top_pattern='unverified_edits'" : "failure_mode='skipped_tests'"}</strong></span></li>
            <li><span class="out-ver">emit</span><span><code>${src.sampleId2}</code> · <strong>${mode.id === "filter" ? "is_mistake=True" : mode.id === "all_traces" ? "9 runs synthesized" : "failure_mode='wrong_layer'"}</strong></span></li>
          </ul>
          <p class="out-foot">Streams rows asynchronously via <code>.events()</code> as soon as each ${src.level} finishes.</p>
        </div>`,
    };
  }

  if (sink.id === "custom") {
    return {
      bar: "webhook · #agent-alerts",
      html: `
        <div class="out-preview">
          <div class="out-slack">
            <p class="out-slack-head"><strong>TracePress Bot</strong> <span>just now</span></p>
            <p class="out-slack-body"><strong>${src.label} · ${src.sampleId}</strong> — ${
              mode.id === "fold"
                ? "Agent appears stuck after 3 retries on the same failing test."
              : mode.id === "all_traces"
                ? "Top failure across job: stopping before running verification tests (6/9 failed)."
              : mode.id === "filter"
                ? "Flagged step 11: ignored non-zero exit code from build script."
              : "Failure mode: <code>skipped_tests</code> — edited helper without verifying."
            }</p>
          </div>
          <p class="out-foot">Implement <code>tp.Sink</code> in ~10 lines to write to Slack, NeonDB, DuckDB, or S3.</p>
        </div>`,
    };
  }

  // Default: pandas DataFrame / structured report output
  if (mode.id === "all_traces") {
    return {
      bar: "output · cross-trace report",
      html: `
        <div class="out-preview">
          <p class="out-task"><strong>${src.label} summary</strong> <span class="pill">42 runs · $0.04</span></p>
          <ul class="findings">
            <li class="bad"><span class="mark" aria-label="Failure">✗</span><span><strong>Stopping before verifying.</strong> In 6 of 9 failed runs the agent wrote a plausible patch and exited without running the test suite.</span></li>
            <li class="good"><span class="mark" aria-label="Passing">✓</span><span><strong>Passing runs</strong> ran edge-case tests across zero and boundary inputs before declaring done.</span></li>
          </ul>
          <p class="out-foot">Every claim keeps its keys — call <code>row.inputs()</code> to drill down to the exact steps.</p>
        </div>`,
    };
  }

  if (mode.id === "fold") {
    return {
      bar: "df.head() · live fold",
      html: `
        <div class="out-preview">
          <table class="out-df">
            <thead><tr><th>${src.level}</th><th>stuck</th><th>progress</th></tr></thead>
            <tbody>
              <tr><td><code>${src.sampleId}</code></td><td><span class="out-badge ok">False</span></td><td>Fixed WAL checksum; running full test suite.</td></tr>
              <tr><td><code>${src.sampleId2}</code></td><td><span class="out-badge warn">True</span></td><td>Retrying same failing migration for 4th step.</td></tr>
            </tbody>
          </table>
          <p class="out-foot">One row per ${src.level} with the latest running state, ready for pandas or matplotlib.</p>
        </div>`,
    };
  }

  if (mode.id === "filter") {
    return {
      bar: "df.head() · filtered steps",
      html: `
        <div class="out-preview">
          <table class="out-df">
            <thead><tr><th>${src.level}</th><th>step</th><th>message</th></tr></thead>
            <tbody>
              <tr><td><code>${src.sampleId}</code></td><td>7</td><td>Re-ran <code>pytest</code> without fixing the SyntaxError from step 6.</td></tr>
              <tr><td><code>${src.sampleId2}</code></td><td>14</td><td>Patched wrapper function instead of underlying parser.</td></tr>
            </tbody>
          </table>
          <p class="out-foot">Kept 18 mistake steps out of 640 total rows.</p>
        </div>`,
    };
  }

  // per_trace + pandas
  return {
    bar: "df.head() · per-trace summaries",
    html: `
      <div class="out-preview">
        <table class="out-df">
          <thead><tr><th>${src.level}</th><th>failure_mode</th><th>summary</th></tr></thead>
          <tbody>
            <tr><td><code>${src.sampleId}</code></td><td><span class="out-badge warn">skipped_tests</span></td><td>Edited cosine helper and exited without verifying.</td></tr>
            <tr><td><code>${src.sampleId2}</code></td><td><span class="out-badge ok">none</span></td><td>Reproduced bug, patched parser, all tests pass.</td></tr>
          </tbody>
        </table>
        <p class="out-foot">Plain pandas DataFrame with <code>${src.level}</code> keys preserved for joins and drill-down.</p>
      </div>`,
  };
}

// Same minimal Python highlighter as site.js
const KW = new Set("from import as async for in await def return lambda if else and or not with class None True False".split(" "));
const TOKEN = /(#[^\n]*)|([rbfu]?("""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)/g;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function highlightPy(src) {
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
  return out + esc(src.slice(last));
}

function mountComposer(root) {
  const state = { source: "harbor", mode: "per_trace", sink: "grafana" };
  let lastChanged = null;

  const colHtml = (stepNum, title, hint, group, items) => `
    <div class="composer-col" data-col="${group}">
      <div class="composer-col-head">
        <span class="composer-step">${stepNum}. ${title}</span>
        <span class="composer-col-hint">${hint}</span>
      </div>
      <div class="composer-list" role="group" aria-label="${title}">
        ${items
          .map(
            (it) => `
          <button type="button" class="composer-opt" data-group="${group}" data-id="${it.id}" aria-pressed="${state[group] === it.id}">
            <span class="composer-opt-title"><span>${it.label}</span><code class="composer-opt-code">${it.code}</code></span>
            <span class="composer-opt-sub">${it.sub}</span>
          </button>`,
          )
          .join("")}
      </div>
    </div>`;

  root.innerHTML = `
    <div class="composer">
      <div class="composer-flow">
        <svg class="composer-wires" aria-hidden="true"></svg>
        ${colHtml("1", "Trace source", "Any format", "source", SOURCES)}
        ${colHtml("2", "Processing", "Offline or live", "mode", MODES)}
        ${colHtml("3", "Sink / output", "Where results go", "sink", SINKS)}
      </div>
      <div class="composer-split">
        <figure class="panel composer-code-panel">
          <figcaption class="panel-bar composer-panel-bar">
            <span class="composer-bar-left">
              <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span>pipeline.py</span>
            </span>
            <span class="composer-bar-right">
              <span class="composer-pills" data-pills></span>
              <button class="copy composer-copy" type="button" data-composer-copy aria-label="Copy pipeline code">
                <svg class="i-copy" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M5 1.5A1.5 1.5 0 0 1 6.5 0h7A1.5 1.5 0 0 1 15 1.5v7A1.5 1.5 0 0 1 13.5 10h-7A1.5 1.5 0 0 1 5 8.5zm1.5 0v7h7v-7zM1 6.5A1.5 1.5 0 0 1 2.5 5H4v1.5H2.5v7h7V12H11v1.5A1.5 1.5 0 0 1 9.5 15h-7A1.5 1.5 0 0 1 1 13.5z"/></svg>
                <svg class="i-check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.75.75 0 1 1 1.06-1.06L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0z"/></svg>
                <span class="copy-label">Copy</span>
              </button>
            </span>
          </figcaption>
          <pre class="composer-pre"><code data-code></code></pre>
          <div class="composer-foot">
            <span data-note></span>
            <a data-doc href="https://docs.tracepress.ai/guides/operators">Operators &amp; joins →</a>
          </div>
        </figure>
        <figure class="panel out-panel composer-out-panel">
          <figcaption class="panel-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span data-out-bar>output</span></figcaption>
          <div data-out-body></div>
        </figure>
      </div>
    </div>`;

  const flowEl = root.querySelector(".composer-flow");
  const wiresSvg = root.querySelector(".composer-wires");
  const codeEl = root.querySelector("[data-code]");
  const pillsEl = root.querySelector("[data-pills]");
  const noteEl = root.querySelector("[data-note]");
  const docEl = root.querySelector("[data-doc]");
  const outBarEl = root.querySelector("[data-out-bar]");
  const outBodyEl = root.querySelector("[data-out-body]");
  const copyBtn = root.querySelector("[data-composer-copy]");
  let currentRawCode = "";
  let copyTimer;

  function drawWires() {
    if (getComputedStyle(wiresSvg).display === "none") return;
    const fBox = flowEl.getBoundingClientRect();
    if (!fBox.width || !fBox.height) return;

    const btnOf = (group, id) => root.querySelector(`.composer-opt[data-group="${group}"][data-id="${id}"]`);
    const ptRight = (el) => {
      const r = el.getBoundingClientRect();
      return [r.right - fBox.left + 16, r.top - fBox.top + r.height / 2];
    };
    const ptLeft = (el) => {
      const r = el.getBoundingClientRect();
      return [r.left - fBox.left - 16, r.top - fBox.top + r.height / 2];
    };
    const curve = (a, b) => {
      const cx = (a[0] + b[0]) / 2;
      return `M ${a[0].toFixed(1)} ${a[1].toFixed(1)} C ${cx.toFixed(1)} ${a[1].toFixed(1)}, ${cx.toFixed(1)} ${b[1].toFixed(1)}, ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    };

    const sBtn = btnOf("source", state.source);
    const mBtn = btnOf("mode", state.mode);
    const kBtn = btnOf("sink", state.sink);
    if (!sBtn || !mBtn || !kBtn) return;

    const p1a = ptRight(sBtn), p1b = ptLeft(mBtn);
    const p2a = ptRight(mBtn), p2b = ptLeft(kBtn);

    const bgPaths = [];
    SOURCES.forEach((s) => {
      if (s.id === state.source) return;
      bgPaths.push(`<path class="composer-wire-bg" d="${curve(ptRight(btnOf("source", s.id)), p1b)}"/>`);
    });
    SINKS.forEach((k) => {
      if (k.id === state.sink) return;
      bgPaths.push(`<path class="composer-wire-bg" d="${curve(p2a, ptLeft(btnOf("sink", k.id)))}"/>`);
    });

    const d1 = curve(p1a, p1b);
    const d2 = curve(p2a, p2b);
    wiresSvg.setAttribute("viewBox", `0 0 ${fBox.width.toFixed(1)} ${fBox.height.toFixed(1)}`);
    wiresSvg.innerHTML = [
      ...bgPaths,
      `<path class="composer-wire-active" d="${d1}"/>`,
      `<path class="composer-wire-pulse" d="${d1}"/>`,
      `<path class="composer-wire-active" d="${d2}"/>`,
      `<path class="composer-wire-pulse" d="${d2}"/>`,
      `<circle class="composer-wire-dot" cx="${p1a[0].toFixed(1)}" cy="${p1a[1].toFixed(1)}" r="3.5"/>`,
      `<circle class="composer-wire-dot" cx="${p1b[0].toFixed(1)}" cy="${p1b[1].toFixed(1)}" r="3.5"/>`,
      `<circle class="composer-wire-dot" cx="${p2a[0].toFixed(1)}" cy="${p2a[1].toFixed(1)}" r="3.5"/>`,
      `<circle class="composer-wire-dot" cx="${p2b[0].toFixed(1)}" cy="${p2b[1].toFixed(1)}" r="3.5"/>`,
    ].join("");
  }

  function render() {
    const src = SOURCES.find((s) => s.id === state.source);
    const mode = MODES.find((m) => m.id === state.mode);
    const sink = SINKS.find((k) => k.id === state.sink);

    root.querySelectorAll(".composer-opt").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(state[btn.dataset.group] === btn.dataset.id));
    });

    const header = `import tracepress as tp\ntp.configure(lm="openrouter:openai/gpt-6-luna")`;
    const srcBlock = src.snippet();
    const modeBlock = mode.snippet(src);
    const sinkBlock = sink.snippet(src, mode);

    currentRawCode = [header, srcBlock, modeBlock, sinkBlock].join("\n\n");

    const block = (id, text) =>
      `<span class="composer-block${lastChanged === id ? " flash" : ""}" data-block="${id}">${highlightPy(text)}</span>`;

    codeEl.innerHTML = [
      block("header", header),
      block("source", srcBlock),
      block("mode", modeBlock),
      block("sink", sinkBlock),
    ].join("");

    pillsEl.innerHTML = `<span class="composer-pill">${src.label}</span><span class="composer-arrow">→</span><span class="composer-pill">${mode.label}</span><span class="composer-arrow">→</span><span class="composer-pill">${sink.label}</span>`;
    noteEl.innerHTML = `<strong>${mode.label}:</strong> ${mode.note}`;
    docEl.href = "https://docs.tracepress.ai" + mode.docPath;
    docEl.textContent = mode.docLabel;

    const preview = renderOutput(src, mode, sink);
    outBarEl.textContent = preview.bar;
    outBodyEl.innerHTML = preview.html;

    if (lastChanged) {
      const flashed = codeEl.querySelector(".composer-block.flash");
      if (flashed) setTimeout(() => flashed.classList.remove("flash"), 550);
    }
    requestAnimationFrame(drawWires);
  }

  root.addEventListener("click", (e) => {
    const btn = e.target.closest(".composer-opt");
    if (!btn) return;
    const { group, id } = btn.dataset;
    if (state[group] === id) return;
    state[group] = id;
    lastChanged = group;
    render();
  });

  copyBtn.addEventListener("click", async () => {
    const label = copyBtn.querySelector(".copy-label");
    let ok = false;
    try {
      await navigator.clipboard.writeText(currentRawCode);
      ok = true;
    } catch {
      ok = false;
    }
    copyBtn.classList.toggle("copied", ok);
    if (label) label.textContent = ok ? "Copied" : "Press ⌘C";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyBtn.classList.remove("copied");
      if (label) label.textContent = "Copy";
    }, 1800);
  });

  window.addEventListener("resize", drawWires);
  render();
}

const host = document.getElementById("pipeline-composer");
if (host) mountComposer(host);
