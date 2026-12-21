import fs from 'fs';

const DEFAULT_YEARS = [
    '2017', '2018', '2019', '2020', '2021',
    '2022', '2023', '2024', '2025', '2026', '2027',
];
const years = process.argv.slice(2).length > 0 ? process.argv.slice(2) : DEFAULT_YEARS;

function parseTabLine(line) {
    const parts = line.split('\t');
    if (parts.length < 10) return null;

    const code = parts[1].trim();
    const municipalName = parts[2].trim();
    const parishName = parts[3].trim();
    const municipalRate = parseFloat(parts[6].replace(',', '.'));
    const regionalRate = parseFloat(parts[7].replace(',', '.'));
    const funeralRate = parseFloat(parts[8].replace(',', '.'));
    const churchRate = parseFloat(parts[9].replace(',', '.'));

    if ([municipalRate, regionalRate, funeralRate, churchRate].some(Number.isNaN)) {
        return null;
    }

    return {
        id: `${code}-${parishName}`,
        municipalName,
        name: parishName,
        municipalRate,
        regionalRate,
        funeralRate,
        churchRate,
    };
}

function parseFixedWidthLine(line) {
    // 2017-2021 format:
    // "17 01 14  01 UPPLANDS VÄSBY  EDS FÖRSAMLING     32.731 31.846 19.52 12.08 0.246 0.885 01 41"
    const m = line.match(
        /^\d{2}\s+(\d{2}\s+\d{2})\s+(?:\d{2}\s+)?(.+?)\s{2,}(.+?)\s+(\d+[.,]\d+)\s+(\d+[.,]\d+)\s+(\d+[.,]\d+)\s+(\d+[.,]\d+)\s+(\d+[.,]\d+)\s+(\d+[.,]\d+)/
    );
    if (!m) return null;

    const code = m[1].trim();
    const municipalName = m[2].trim();
    const parishName = m[3].trim();
    const municipalRate = parseFloat(m[6].replace(',', '.'));
    const regionalRate = parseFloat(m[7].replace(',', '.'));
    const funeralRate = parseFloat(m[8].replace(',', '.'));
    const churchRate = parseFloat(m[9].replace(',', '.'));

    if ([municipalRate, regionalRate, funeralRate, churchRate].some(Number.isNaN)) {
        return null;
    }

    return {
        id: `${code}-${parishName}`,
        municipalName,
        name: parishName,
        municipalRate,
        regionalRate,
        funeralRate,
        churchRate,
    };
}

function convertYear(year) {
    const inputFile = `skattesatser-${year}.txt`;
    const outputFile = `src/data/taxData${year}.ts`;

    if (!fs.existsSync(inputFile)) {
        console.warn(`Skipping ${year}: ${inputFile} not found`);
        return;
    }

    const rawData = fs.readFileSync(inputFile, 'utf-8');
    const lines = rawData.split(/\r?\n/);

    const municipalities = {};
    let count = 0;
    let skipped = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trimEnd();
        if (!line.trim()) continue;
        // Skip header line if present (2023 has no header line)
        if (i === 0 && !/^\d/.test(line.trim())) continue;

        const parsed = line.includes('\t') ? parseTabLine(line) : parseFixedWidthLine(line);
        if (!parsed) {
            skipped++;
            console.warn(`[${year}] Could not parse line ${i + 1}: ${line}`);
            continue;
        }

        const { municipalName, ...parish } = parsed;
        if (!municipalities[municipalName]) {
            municipalities[municipalName] = [];
        }
        municipalities[municipalName].push(parish);
        count++;
    }

    const tsContent = `import type { Parish } from './taxDataTypes';

export type { Parish, MunicipalityData } from './taxDataTypes';

export const taxData: Record<string, Parish[]> = ${JSON.stringify(municipalities, null, 2)};
`;

    fs.writeFileSync(outputFile, tsContent);
    console.log(
        `Successfully wrote ${outputFile} (${Object.keys(municipalities).length} municipalities, ${count} parishes${skipped ? `, ${skipped} skipped` : ''})`
    );
}

for (const year of years) {
    convertYear(year);
}
