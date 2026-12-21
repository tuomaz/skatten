import fs from 'fs';

const years = process.argv.slice(2).length > 0 ? process.argv.slice(2) : ['2026', '2027'];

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

    // Skip header (first line)
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Split by tab
        const parts = line.split('\t');
        if (parts.length < 10) continue;

        // Columns based on header:
        // 0: År
        // 1: Församlings-kod
        // 2: Kommun
        // 3: Församling
        // 4: Summa inkl
        // 5: Summa exkl
        // 6: Kommunal-skatt
        // 7: Landstings-skatt
        // 8: Begravnings-avgift
        // 9: Kyrkoavgift

        const code = parts[1].trim();
        const municipalName = parts[2].trim();
        const parishName = parts[3].trim();
        const municipalRate = parseFloat(parts[6].replace(',', '.'));
        const regionalRate = parseFloat(parts[7].replace(',', '.'));
        const funeralRate = parseFloat(parts[8].replace(',', '.'));
        const churchRate = parseFloat(parts[9].replace(',', '.'));

        if (!municipalities[municipalName]) {
            municipalities[municipalName] = [];
        }

        municipalities[municipalName].push({
            id: `${code}-${parishName}`,
            name: parishName,
            municipalRate,
            regionalRate,
            funeralRate,
            churchRate
        });
        count++;
    }

    const tsContent = `export interface Parish {
  id: string;
  name: string;
  municipalRate: number;
  regionalRate: number;
  funeralRate: number;
  churchRate: number;
}

export interface MunicipalityData {
  name: string;
  parishes: Parish[];
}

export const taxData: Record<string, Parish[]> = ${JSON.stringify(municipalities, null, 2)};
`;

    fs.writeFileSync(outputFile, tsContent);
    console.log(`Successfully wrote ${outputFile} (${Object.keys(municipalities).length} municipalities, ${count} parishes)`);
}

for (const year of years) {
    convertYear(year);
}
