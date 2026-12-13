# INFLUENZA

## Interactive influenza calendar

_An interactive spiral timeline of influenza seasons across six countries_

[![Project preview showing six colored series around a twelve-month calendar](docs/preview.png)](https://neu-blush.vercel.app/)

## Overview

When do flu seasons line up? INFLUENZA explores that question with monthly observations from [WHO FluNet](https://www.who.int/tools/flunet/). Follow one color around the spiral to see a country's seasonal rhythm, or look across the colors to find months when several countries recorded their annual highs.

The project started in 2024 in Programmiertes Entwerfen 2 at HfG Schwäbisch Gmünd. I continue to revisit its data, design and interactions. The original radial calendar and six country colors remain at the center of the project.

## Creator

**[Jonas Wienberg](https://jonaswienberg.me)** · [Portfolio and project process](https://jonaswienberg.me/influenza-1)

## Nations Tracked

| Country | Color | Months with detections reported, including zeros | Months with test positivity |
| --- | --- | ---: | ---: |
| 🇩🇪 Germany | Yellow | 214 | 213 |
| 🇮🇸 Iceland | Violet | 175 | 175 |
| 🇮🇷 Iran | Orange | 215 | 210 |
| 🇯🇵 Japan | Red | 215 | 20 |
| 🇰🇵 North Korea | Turquoise | 80 | 80 |
| 🇦🇪 United Arab Emirates | Blue | 84 | 84 |

The snapshot retrieved 13 December 2026 covers January 2009 through November 2026. A month can have just one reporting week. Japan has broad coverage for detections but relatively few reports with usable test totals. North Korea's latest usable detection month in this snapshot is April 2026.

## Features

### 🌀 Spiral Timeline

- Each 30° slice represents a month. January starts at twelve o’clock.
- Time moves clockwise and outward, one full turn per year.
- Each country has a fixed position within every slice. Open dots represent reported zeros. Gaps represent unavailable observations.
- The opening shows only the colored dots on white. Click or tap anywhere to reveal the months, country legend and intensity of each observation. Select **Compare** to bring up the four views and timeline.

### 📊 Data Views

| View | What it shows |
| --- | --- |
| Seasonal intensity | Monthly detections relative to the country's highest reported month across the entire dataset. Filtering leaves this scale fixed. |
| Annual peaks | Each country's largest positive monthly count in each calendar year. Tied months are included. |
| Shared peaks | Two or more countries with an annual peak in the same month and year. |
| Test positivity | The share of processed specimens with influenza detections in eligible reports. |

For both peak views, a country needs at least eight months of detection reports in a year. This is a project design choice. Missing weeks, incomplete years and changes in testing can move the apparent peak. A calendar year can include parts of two flu seasons.

### 🔍 Country Analysis Tools

Select countries to compare them directly. In Shared peaks, selecting two or more countries limits the comparison to that group. Selecting just one shows its overlaps with any of the other five.

Choose **Compare**, then **Shared peaks** and **Show on chart**. In January 2017, Japan, North Korea, Germany and Iceland each recorded their highest monthly detection count of that year. The arrow cycles through other examples calculated from the data.

## Technical Architecture

### Core Components

The project uses HTML, CSS, native JavaScript modules and SVG. It runs as a static site without a bundler or runtime library. The original prototype used jQuery and gmynd.js.

The browser loads a compact monthly JSON extract. A separate Python script handles the WHO download and aggregation. The SVG keeps the same dots mounted during filtering, so the calendar stays in place. Transitions respect reduced motion.

### Design System

[Design notes](docs/design.md) cover the radial grid, country palette, mobile layouts and interaction sequence.

[Geist](https://vercel.com/font) is served locally. The six colors retain the identities of the original university presentation. After the first click, dot opacity uses a square-root curve to distinguish low values. View data gives the exact counts and percentages behind the marks.

## Live Demo

[Open INFLUENZA on Vercel](https://neu-blush.vercel.app/) · The public demo follows the production branch.

## Development

- Course · Programmiertes Entwerfen 2
- Version control · Git
- Deployment · Vercel

Serve the repository over HTTP to load the modules and data.

```sh
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). Run the tests with Python 3 and Node.js 26. The Node version in `package.json` also selects the Vercel deployment runtime. The site has no build step or runtime dependencies.

```sh
python3 -m unittest discover -s tests
node --test tests/*.mjs
```

For browser checks, serve the site on port 8000 and run the following with Playwright, Chrome and the Playwright WebKit browser installed. The optional argument can point to another preview URL.

```sh
node tests/browser.cjs http://127.0.0.1:8000/
```

## Function Documentation

| Function | Responsibility |
| --- | --- |
| `aggregate()` | Validate weekly source rows and build monthly totals for the six countries. |
| `calendar()` | Build country-month records, reporting coverage, intensities and shared peaks. |
| `position()` | Place dots inside the correct month and annual turn. |
| `render()` | Update the chart, inspector, filters and active range. |
| `inspect()` | Create the accessible monthly comparison table for the selection. |

## Usage Instructions

1. Click anywhere or focus the opening button and press Enter. Hover over a dot or tap it to see its value in the center. The legend shows the other countries for that month.
2. Select a month label to isolate the same month across years. Select the center or **View data** for exact figures and reporting coverage.
3. Open **Compare**. Select a year, drag across multiple years or extend a selection with Shift and the arrow keys.
4. Choose **COVID-19** to read the surveillance context and compare 2019–2023.
5. Press Escape to release a pinned observation. **Reset** restores all countries, years and the default view. The × returns to the unlabeled spiral.

### On a phone

Tap anywhere to start. Tap a dot to pin it, or tap a month label and then the centre to browse that month across years. Scroll through the observations vertically. Tap **Compare** to open the timeline, then tap a year or drag across years. Turn the phone sideways to put the controls beside the spiral on most phones.

## Data Sources & Methodology

### WHO FluNet Integration

The source is the [WHO FluNet weekly CSV](https://xmart-api-public.who.int/FLUMART/VIW_FNT?$format=csv). See the [WHO data dictionary](https://www.who.int/tools/flunet/) for field definitions. The original monthly 2024 export remains in `data/influenza_six.js` for reference. It uses different definitions and is kept separate from the new series.

To refresh the snapshot, run the command below and review the reported coverage, tests and README counts before publishing.

```sh
python3 scripts/refresh.py
```

An optional local FluNet CSV path uses the file's modification date as the retrieval date. The app displays the latest usable month from the data. There is no update on page load.

- Assign each reporting week to the calendar month of its ISO Monday. Four and five-week months can differ in volume.
- Sum `INF_ALL` from the rows flagged by `PSOURCE_SUBTYPE_INF` for the detection series. This is a project choice for the detection series.
- For positivity, use `PSOURCE_PPOS_INF`. Divide summed detections by summed processed specimens (`SPEC_PROCESSED_NB`) from paired rows. Skip missing pairs, nonpositive denominators and counts above the number processed. Processing and collection may occur in different weeks.
- For either series, use `NOTDEFINED` rows only when the corresponding preferred flag is absent for that country-week. When several sources are preferred, their counts contribute to the total and the week is counted once.
- Missing observations remain missing. Test positivity and the detection series can use different reports. Testing volume and surveillance practices differ substantially between countries.

### COVID-19 and interpretation

The 2020–2022 marker gives context for the pandemic. Testing priorities, care-seeking behavior and influenza transmission changed during this period. See [WHO influenza update 408](https://cdn.who.int/media/docs/default-source/influenza/influenza-updates/2021/2021_12_06_surveillance_update_408.pdf).

These are laboratory surveillance figures. They cannot establish population illness rates, transmission between countries or how often COVID-19 was mistaken for influenza. No COVID-19 counts are added or subtracted.

## File Structure

- `index.html` and `css/styles.css` — layout, controls and responsive styling
- `js/model.js` and `js/script.js` — calendar math and interactions
- `data/monthly.json` — current snapshot
- `scripts/refresh.py` — repeatable WHO import
- `tests/` — aggregation, geography of the dots and peak logic

## Browser Compatibility

Use a current browser with SVG, JavaScript modules, CSS container queries and native dialogs. The calendar supports pointer, keyboard and touch input.

## Credits, License & Attribution

- **Creator** · Jonas Wienberg
- **Data** · [WHO FluNet](https://www.who.int/tools/flunet/)
- **Typography** · [Geist by Vercel](https://vercel.com/font), [SIL Open Font License](fonts/OFL.txt)
- **Hosting** · Vercel

© 2026 Jonas Wienberg. All rights reserved for the original project. Third-party resources retain their respective terms.
