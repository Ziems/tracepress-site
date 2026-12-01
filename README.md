# tracepress.ai

The landing page for [TracePress](https://github.com/Ziems/tracepress). Plain HTML, CSS and a
little vanilla JS: no framework, no build step. Host the folder as is.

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
  - The strip stays hidden until at least one logo loads, and a logo whose file is missing is
    dropped, so the page never shows a broken image.
- **Case studies:** the `#case-studies` section and its nav link are `hidden`. Unhide both
  once there's a real one, using the commented-out card as the template.
