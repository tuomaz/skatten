import type { TaxYear } from './taxEngine';

/**
 * Swedish Consumer Price Index (KPI, 1980 = 100), annual averages.
 * 2017–2025: Official SCB annual averages.
 * 2026–2027: Derived from Riksbanken's December 2026 forecast (+0.8% for 2026, +3.4% for 2027).
 */
export const KPI_INDEX: Record<TaxYear, { value: number; isForecast: boolean }> = {
  2017: { value: 322.11, isForecast: false },
  2018: { value: 328.40, isForecast: false },
  2019: { value: 334.26, isForecast: false },
  2020: { value: 335.92, isForecast: false },
  2021: { value: 343.19, isForecast: false },
  2022: { value: 371.91, isForecast: false },
  2023: { value: 403.70, isForecast: false },
  2024: { value: 415.15, isForecast: false },
  2025: { value: 417.98, isForecast: false },
  2026: { value: 421.32, isForecast: true },
  2027: { value: 435.65, isForecast: true },
};

/**
 * Factor to express an amount from `fromYear` in `toYear` purchasing power.
 */
export function getInflationFactor(fromYear: TaxYear, toYear: TaxYear): number {
  return KPI_INDEX[toYear].value / KPI_INDEX[fromYear].value;
}
