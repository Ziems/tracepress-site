# tracepress.ai

The landing page for [TracePress](https://github.com/Ziems/tracepress). Plain HTML, CSS and a
little vanilla JS: no framework, no build step. GitHub Pages serves `main` at
https://tracepress.ai (set by `CNAME`), so a push to `main` is a deploy.

## Preview locally

```bash
python3 -m http.server 8768
```

Then open http://localhost:8768.

## Things you'll change

- **Docs URL:** `DOCS_BASE` at the top of `site.js`. Links to the docs use `data-docs="/path"`.
- **Logos:** put the file in `logos/` and add a line to the list in `index.html` (the
  `data-logos` section under the hero). Only add a company that has given permission.
  - Prefer SVG; PNG works too. Logos are shown 30px tall.
  - If the logo has a version for dark backgrounds, use a `<picture>`:
    ```html
    <li><picture>
      <source srcset="logos/acme-dark.svg" media="(prefers-color-scheme: dark)">
      <img src="logos/acme.svg" alt="Acme" height="30">
    </picture></li>
    ```
    Without one, add `class="on-light"` to the `<img>` so it sits on a light chip in dark mode.
  - A lockup whose wordmark is small beside a tall emblem looks tiny at 30px:
    add `class="tall"` to show it 48px tall.
  - The strip stays hidden until at least one logo loads, and a logo whose file is missing is
    dropped, so the page never shows a broken image.
- **Case studies:** `case-studies/index.html` lists them, newest first; copy the
  commented-out card for a new one. The homepage's Case studies section shows the latest one,
  so update it there too.
- **Analytics:** PostHog, set up in `analytics.js` (key and host at the top). It stores the
  visitor id in a cookie on `.tracepress.ai`, shared with the docs (Mintlify's PostHog
  integration uses the same key), so a visitor who moves from the landing page to the docs stays
  one person. It only runs on tracepress.ai.
  Besides page views and PostHog's automatic click capture, it sends `outbound_link_clicked`
  (with the link, its text and the page section), `install_command_copied` and
  `use_case_tab_viewed`.
- **Laude credit:** the "BY LAUDE" mark (`logos/by-laude-logo.svg`) sits beside the brand in the
  nav and footer, linking to laude.org. It's drawn as a CSS mask so it takes the theme's text color;
  the nav hides it below 600px wide, where the footer still shows it.
- **Trace formats:** the `#formats` section lists each source as a tile. Add a `<li class="format">`
  for a new adapter; a planned one gets `class="format planned"` and a "Planned" badge.
- **Made-up data:** the coding-agents chart and the report excerpt in the use-case tabs use
  invented numbers and text, with no label on the page. Swap in real results when you have them.
- **FAQ:** each answer is an "Answer coming soon." placeholder, with the previous answer kept in
  an HTML comment beside it. Replace the placeholder `<p>` with your answer.
- **Shared header and footer:** with no build step, `index.html` and `case-studies/index.html`
  each carry their own nav and footer. Change both.
