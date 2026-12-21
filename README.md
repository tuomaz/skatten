# Skatten

A Swedish income tax calculator built with React 19, TypeScript, and Vite covering income years **2017–2027**.

**Live demo:** https://tuomaz.github.io/skatten/

## Features

- **11 years of official rates (2017–2027):** All 290 Swedish municipalities and their parishes (*församlingar*), lazy-loaded per year (`2026` and `2027` are pre-cached for fast initial load).
- **Detailed tax breakdown:** Net salary, *grundavdrag* (standard & senior *förhöjt*), *jobbskatteavdrag* (67 kap. 7 § IL formula, including historical 2016–2024 phase-out), municipal/regional tax, funeral fee, optional Church of Sweden fee, state tax (including *värnskatt* for 2017–2019), and employer contributions (*arbetsgivaravgifter*).
- **Year comparison & inflation adjustment:** Compare any two years side by side, with an optional **KPI inflation toggle** to view historical figures in target-year purchasing power.
- **Lowest vs. highest tax municipality:** Shows how much more/less you would keep per month in the lowest- and highest-tax municipality for the selected year, with clickable links to jump straight there.
- **Charts & trace:** Interactive breakdown pie chart (`recharts`), employer-cost-to-wallet Sankey diagram (`react-google-charts`), and a foldable step-by-step calculation log.
- **Privacy:** Runs entirely client-side. Only UI preferences (selected year, municipality, parish, church toggle) are saved in `localStorage` — salary and birth year are never stored or sent anywhere.

## Data Sources

All data sources used in this project are **free and public**:

- **Municipal & parish tax rates (2017–2027):** Official [Skatteverket](https://www.skatteverket.se/) open data (`skatteverket.entryscape.net`), stored in `skattesatser-YYYY.txt` and parsed into `src/data/taxDataYYYY.ts` via `scripts/convertTaxData.js`.
- **Tax thresholds & rules:** Official *prisbasbelopp* (PBB), *skiktgräns*, *värnskatt*, senior age cutoffs, and *jobbskatteavdrag* formulas from Skatteverket / SCB / Swedish law (SFS).
- **KPI inflation index:** Official [SCB](https://www.scb.se/) annual average KPI (`1980=100`) for 2017–2025; 2026–2027 estimates based on [Sveriges Riksbank](https://www.riksbank.se/)'s December 2026 forecast.

## Local Development

```bash
npm install
npm run dev
```

Build and lint:

```bash
npm run build
npm run lint
```

Regenerate tax datasets from the raw Skatteverket text files:

```bash
node scripts/convertTaxData.js
```

## Acknowledgments

Built with assistance from **Gemini** (Google DeepMind), which was involved in the development, historical tax data backfilling, calculation engine updates, and auditing of this project.

## License

[MIT](LICENSE)
