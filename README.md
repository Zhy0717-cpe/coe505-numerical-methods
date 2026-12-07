# Numerical Methods — COE505 / COE506 lecture deck

A presentation-first teaching app that replaces PowerPoint for live lectures, styled in a soft **neumorphic** design (light and dark) with LPU maroon accents. It opens on a landing page (`#home`); the 14-week roadmap is at `#syllabus`.

**Flow:** Syllabus (14-week roadmap) → Week overview → for every topic five slides:
1. **Concept** — an everyday example first ("Start simple"), then the idea in plain words, one key formula, two reasons why, and where engineers use it.
2. **Watch it work** — the animation with a narration card that explains every step in plain language. Press → (or the clicker) to advance one step; the explanation updates.
3. **Method & Examples** — short numbered steps plus 2–3 worked examples, easiest first, revealed one step at a time.
4. **Solve Together** — Excel-style sheet; reveal the solution row by row, then "Check solution".
5. **Your Turn** — seatwork prompt, timer, hint, answer & iteration table, and "Verify in Python".

Exam weeks (5, 9, 14) contain the review workbench, coverage map and project builder.

## Run it
Double-click `index.html` (Chrome or Edge recommended). Nothing to install, no server needed.
React, KaTeX and Tailwind are bundled in `vendor/`, so everything works offline except the
Python engine (Pyodide is loaded from the jsDelivr CDN). When Pyodide is offline or still
loading, **Run Python** shows instant JS-engine output of the same algorithm.

Optional local server: `python3 -m http.server` in this folder, then open http://localhost:8000.

## Classroom controls (works with a presentation clicker)
| Key | Action |
|---|---|
| → / PgDn | next animation step / worked-example step / spreadsheet row; when everything is shown, next slide |
| ← / PgUp | hide the last build, then previous slide |
| Space | play / pause the animation on a Watch-it-work slide |
| P | Projector mode (larger text) |
| T | light / dark theme |
| H or Esc | back to the syllabus |

Deep links: `index.html#w=7&s=3` opens slide 3 of Week 7's deck; add `&t=dark` for dark theme.

## Spreadsheets
* Yellow cells are inputs; every other cell is a live formula (click one to see it, and its referenced cells light up).
* **Copy for Excel (formulas)**: paste into cell A1 of a blank Excel sheet and it recalculates there too.
* **Copy Table / CSV** copies the values.

## Structure
```
index.html            entry page (script order matters)
css/app.css           theme tokens, projector mode, grid/editor styles
js/core/formula.js    Excel-syntax expression engine (+ Python / LaTeX translators)
js/core/numerics.js   algorithm library (roots, linear algebra, eigen, regression, splines, quadrature, ODE, FFT)
js/core/sheet.js      spreadsheet model + recalculation
js/core/ui.js         Plot (SVG), Heatmap, stepper/player, controls, KaTeX
js/core/views.js      Excel view (with row reveal), Python lab (Pyodide), exam workbench
js/core/deck.js       syllabus, week overview, the four topic slides, drawer, timer
js/content/*.js       slide content per topic (content-simple.js = plain-language text, easy examples and the step-by-step animation narration)
js/weeks/wNN.js       lessons per week: presets + View + sheet() + python()
js/weeks/reviews.js   Weeks 5, 9, 14 review workbenches + project notebook builder
js/app.js             top lecture bar, routing, shortcuts
```
To add a topic: add a lesson `{ id, title, presets, defaults, View, sheet(params), python(params) }` to a week,
then add `NM.content[id] = { what, formula, why, app, method, ex, prob, walk, seat, hint }` in `js/content/`.
`walk(params)` returns the worked-solution steps computed from the parameters, so slides, sheet and Python always agree.
