# Project: Skatten (Swedish Tax Calculator 2026 & 2027)

## Overview
**Skatten** is a comprehensive Single Page Application (SPA) built with **React 19** and **TypeScript** (Vite) that calculates detailed Swedish income tax for income years **2026** and **2027**. It provides precise calculations for Net Salary, Municipal/Regional Tax, State Tax, Funeral Fee, Church Fee, and Employer Contributions based on official rules and rates.

## Tech Stack
- **Framework:** React 19 + TypeScript (Vite)
- **Styling:** Bootstrap 5 (React-Bootstrap) + Custom CSS (Modern Nordic Blue/Grey Theme)
- **Math:** `decimal.js` for financial precision
- **Charts:** `recharts` (Pie Chart), `react-google-charts` (Sankey Diagram)
- **Persistence:** `localStorage` for user preferences (Tax Year, Municipality, Parish, Church Membership)

## Key Features

### 1. Tax Calculation Engine (`src/lib/taxEngine.ts`)
- **Years Supported:** 2026 & 2027 (selectable via UI toggle)
- **Constants:**
  - **2026:**
    - **Prisbasbelopp (PBB):** 59,200 SEK
    - **Skiktgräns (State Tax):** 643,000 SEK
  - **2027:**
    - **Prisbasbelopp (PBB):** 59,600 SEK
    - **Skiktgräns (State Tax):** 660,300 SEK (SFS 2026:1919)
- **Grundavdrag (Basic Deduction):**
  - **Standard:** 7-level income bracket curve based on PBB.
  - **Senior (Born ≤ 1958 for 2026, Born ≤ 1959 for 2027):** "Förhöjt grundavdrag" indexed to PBB.
- **Jobbskatteavdrag (JSA):**
  - **Standard:** Calculated using current **67 kap. 7 § IL** formula (`0.3874`, `1.813`, `0.251`, `3.027` PBB), applied strictly to municipal + regional tax (not funeral or church fees).
  - **Senior (Born ≤ 1959 for 2026, Born ≤ 1959 for 2027):** Exact formula implemented (Level 1: 22%, Level 2: Base + 7%, Level 3: Capped at 0.6293 * PBB). Age threshold increased from 66 to 67 at start of year starting 2027.
- **Employer Fees (Arbetsgivaravgifter):**
  - **Standard:** 31.42%
  - **Senior (Born ≤ 1958 for 2026, Born ≤ 1959 for 2027):** 10.21% (Pension tax only)
- **Breakdown:** Calculates specific Municipal, Regional, Funeral, and Church tax components proportionally after JSA reduction.
- **Traceability:** Returns a detailed log (`calculationSteps`) of every logic decision and intermediate value used in the calculation.

### 2. Data Source
- **Origin:** Official Skatteverket raw data (`skattesatser-2026.txt` and `skattesatser-2027.txt`, converted to UTF-8).
- **Structure:** Parsed into `src/data/taxData2026.ts` and `src/data/taxData2027.ts`, each containing all **290 Municipalities** and **~1,260 Parishes** (Församlingar).
- **Details:** Includes specific rates for:
  - *Kommunalskatt*
  - *Regionskatt*
  - *Begravningsavgift*
  - *Kyrkoavgift* (Optional)

### 3. User Interface
- **Layout:** Responsive 2-column design (Inputs Left, Results Right on desktop).
- **Inputs:**
  - **Tax Year:** Toggle switch between 2026 and 2027.
  - **Salary & Birth Year:** Text-based inputs for smooth editing.
  - **Location:** Municipality and Parish selectors (sorted alphabetically).
  - **Church:** Toggle switch for Church Membership.
- **Persistence:** Automatically saves selected Tax Year, Municipality, Parish, and Church status to `localStorage`.
- **Visualization:**
  - **Pie Chart:** Net vs Taxes breakdown (including Church/Funeral fees).
  - **Sankey Diagram:** Flow from "Total Employer Cost" -> "Wallet".
  - **Year Comparison (`src/components/YearComparison.tsx`):** Side-by-side 2026 vs 2027 breakdown with delta badges and senior age-threshold callouts (for born 1959/1960).
- **Verification Tools:**
  - **"Tabellskatt" Simulator:** Rounds income down to nearest 100 SEK to simulate official tax table lookups for validation.
  - **Detailed Trace:** Foldable "Step-by-step" accordion showing exactly how deductions and taxes were calculated.

## Specific Logic Rules
- **Senior Age Cutoffs:**
  - **Jobbskatteavdrag:** Born ≤ 1959 in 2026; Born ≤ 1959 in 2027 (threshold raised to 67 at start of year from Jan 1, 2027).
  - **Grundavdrag/Employer Fee:** Applies if filled 66 at start of 2026 (Born ≤ 1958) or 67 at start of 2027 (Born ≤ 1959).
- **State Tax:** 20% on taxable income exceeding skiktgräns (643,000 SEK in 2026; 660,300 SEK in 2027).

## Folder Structure
```
/src
  /components   # TaxCharts.tsx
  /data         # taxData2026.ts (Generated full dataset)
  /lib          # taxEngine.ts (Core Logic with logging)
  App.tsx       # Main UI & State
  main.tsx      # Entry point
  index.css     # Global styles (Theming)
  App.css       # Component styles
/scripts        # convertTaxData.js (ETL script for raw tax file)
```

## How to Run
```bash
npm run dev
```
(Listens on all network interfaces `0.0.0.0`)