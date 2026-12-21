import type { TaxYear } from '../lib/taxEngine';
import type { Parish } from './taxDataTypes';
import { taxData as taxData2027 } from './taxData2027';
import { taxData as taxData2026 } from './taxData2026';

export type TaxDataset = Record<string, Parish[]>;

// Pre-cache the two latest years for instant initial render; older years are lazy-loaded.
const cache: Partial<Record<TaxYear, TaxDataset>> = {
  2026: taxData2026,
  2027: taxData2027,
};

const loaders: Record<TaxYear, () => Promise<{ taxData: TaxDataset }>> = {
  2017: () => import('./taxData2017'),
  2018: () => import('./taxData2018'),
  2019: () => import('./taxData2019'),
  2020: () => import('./taxData2020'),
  2021: () => import('./taxData2021'),
  2022: () => import('./taxData2022'),
  2023: () => import('./taxData2023'),
  2024: () => import('./taxData2024'),
  2025: () => import('./taxData2025'),
  2026: () => import('./taxData2026'),
  2027: () => import('./taxData2027'),
};

export function getCachedTaxData(year: TaxYear): TaxDataset | undefined {
  return cache[year];
}

export async function loadTaxData(year: TaxYear): Promise<TaxDataset> {
  const existing = cache[year];
  if (existing) return existing;
  const mod = await loaders[year]();
  cache[year] = mod.taxData;
  return mod.taxData;
}
