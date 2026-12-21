import Decimal from 'decimal.js';

export type TaxYear =
  | 2017
  | 2018
  | 2019
  | 2020
  | 2021
  | 2022
  | 2023
  | 2024
  | 2025
  | 2026
  | 2027;

export const TAX_YEARS: TaxYear[] = [
  2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017,
];

export interface TaxYearConfig {
  pbb: Decimal;
  skiktgrans: Decimal;
  /** Upper threshold for värnskatt (+5% state tax), existed through 2019 */
  varnskattSkiktgrans?: Decimal;
  /** 3% JSA phase-out above 13.54 PBB existed 2016-2024 (abolished 2025) */
  hasJsaPhaseOut?: boolean;
  seniorGACutoffYear: number;
  seniorJSACutoffYear: number;
  seniorEmployerCutoffYear: number;
}

export const TAX_YEAR_CONFIGS: Record<TaxYear, TaxYearConfig> = {
  2017: {
    pbb: new Decimal(44800),
    skiktgrans: new Decimal(438900),
    varnskattSkiktgrans: new Decimal(638500),
    hasJsaPhaseOut: true,
    seniorGACutoffYear: 1951,
    seniorJSACutoffYear: 1951,
    seniorEmployerCutoffYear: 1951,
  },
  2018: {
    pbb: new Decimal(45500),
    skiktgrans: new Decimal(455300),
    varnskattSkiktgrans: new Decimal(662300),
    hasJsaPhaseOut: true,
    seniorGACutoffYear: 1952,
    seniorJSACutoffYear: 1952,
    seniorEmployerCutoffYear: 1952,
  },
  2019: {
    pbb: new Decimal(46500),
    skiktgrans: new Decimal(490700),
    varnskattSkiktgrans: new Decimal(689300),
    hasJsaPhaseOut: true,
    seniorGACutoffYear: 1953,
    seniorJSACutoffYear: 1953,
    seniorEmployerCutoffYear: 1953,
  },
  2020: {
    pbb: new Decimal(47300),
    skiktgrans: new Decimal(509300),
    hasJsaPhaseOut: true,
    seniorGACutoffYear: 1954,
    seniorJSACutoffYear: 1954,
    seniorEmployerCutoffYear: 1954,
  },
  2021: {
    pbb: new Decimal(47600),
    skiktgrans: new Decimal(523200),
    hasJsaPhaseOut: true,
    seniorGACutoffYear: 1955,
    seniorJSACutoffYear: 1955,
    seniorEmployerCutoffYear: 1955,
  },
  2022: {
    pbb: new Decimal(48300),
    skiktgrans: new Decimal(540700),
    hasJsaPhaseOut: true,
    seniorGACutoffYear: 1956,
    seniorJSACutoffYear: 1956,
    seniorEmployerCutoffYear: 1956,
  },
  2023: {
    pbb: new Decimal(52500),
    skiktgrans: new Decimal(598500),
    hasJsaPhaseOut: true,
    seniorGACutoffYear: 1956, // Raised to 66 at start of year in 2023
    seniorJSACutoffYear: 1956,
    seniorEmployerCutoffYear: 1956,
  },
  2024: {
    pbb: new Decimal(57300),
    skiktgrans: new Decimal(598500),
    hasJsaPhaseOut: true,
    seniorGACutoffYear: 1957,
    seniorJSACutoffYear: 1957,
    seniorEmployerCutoffYear: 1957,
  },
  2025: {
    pbb: new Decimal(58800),
    skiktgrans: new Decimal(625800),
    seniorGACutoffYear: 1958,
    seniorJSACutoffYear: 1958,
    seniorEmployerCutoffYear: 1958,
  },
  2026: {
    pbb: new Decimal(59200),
    skiktgrans: new Decimal(643000),
    seniorGACutoffYear: 1958,
    seniorJSACutoffYear: 1959,
    seniorEmployerCutoffYear: 1958,
  },
  2027: {
    pbb: new Decimal(59600),
    skiktgrans: new Decimal(660300), // SFS 2026:1919
    seniorGACutoffYear: 1959,        // Turned 67 by Jan 1, 2027 (riktålder)
    seniorJSACutoffYear: 1959,       // Raised to 67 at start of year from 2027
    seniorEmployerCutoffYear: 1959,  // 10.21% pension fee for born 1938-1959
  },
};

export interface TaxResult {
  grossIncome: number;
  netIncome: number;
  municipalTax: number;
  regionalRateAmount: number;
  funeralTax: number;
  churchTax: number;
  stateTax: number;
  totalTax: number;
  jobbskatteavdrag: number;
  grundavdrag: number;
  employerFee: number; // Arbetsgivaravgift (estimated)
  employerTotalCost: number;
  calculationSteps: string[];
}

export const calculateTax = (
  monthlyIncomeStr: string | number,
  municipalRatePercent: number,
  regionalRatePercent: number,
  funeralRatePercent: number,
  churchRatePercent: number,
  includeChurchTax: boolean,
  birthYear: number,
  taxYear: TaxYear = 2027
): TaxResult => {
  const steps: string[] = [];
  const log = (msg: string) => steps.push(msg);

  const config = TAX_YEAR_CONFIGS[taxYear] || TAX_YEAR_CONFIGS[2027];
  const parsedMonthly = Number(monthlyIncomeStr);
  const monthlyIncome = new Decimal(
    Number.isFinite(parsedMonthly) && parsedMonthly > 0 ? parsedMonthly : 0
  );
  const safeBirthYear = Number.isFinite(birthYear) ? Math.trunc(birthYear) : 1990;
  const annualIncome = monthlyIncome.times(12);
  const isSeniorGA = safeBirthYear <= config.seniorGACutoffYear;

  log(`Beräkning för inkomstår ${taxYear}. Födelseår: ${safeBirthYear}.`);
  log(`Månadslön: ${monthlyIncome.toNumber().toLocaleString()} kr -> Årsinkomst: ${annualIncome.toNumber().toLocaleString()} kr.`);
  log(`Prisbasbelopp (PBB) ${taxYear}: ${config.pbb.toNumber().toLocaleString()} kr.`);

  // 1. Grundavdrag (Basic Deduction)
  // Logic based on Inkomstskattelag (1999:1229) 63 kap.
  // Variables are relative to PBB.
  let grundavdrag = new Decimal(0);
  const pbb = config.pbb;
  const i = annualIncome;
  
  log(`--- 1. Grundavdrag ---`);
  if (isSeniorGA) {
    log(`Senior (född <= ${config.seniorGACutoffYear}). Använder förhöjt grundavdrag.`);
    // Senior Grundavdrag (Förhöjt)
    
    if (i.lte(pbb.times(0.99))) {
        // Very low income: GA = Income
        grundavdrag = i;
        log(`Låg inkomst (<= 0.99 PBB). Grundavdrag = Inkomst = ${grundavdrag.toNumber()} kr.`);
    } else if (i.lte(pbb.times(3.0))) {
         // Ramp up to Peak
         // Mid-income approximation:
         grundavdrag = pbb.times(3.025);
         if (grundavdrag.gt(i)) grundavdrag = i;
         log(`Medelinkomst (<= 3.0 PBB). Grundavdrag (maximerat) = ${grundavdrag.toNumber()} kr.`);
    } else {
        // High Income: Drop to Floor
        grundavdrag = pbb.times(1.984);
        log(`Hög inkomst (> 3.0 PBB). Grundavdrag (golv) = ${grundavdrag.toNumber()} kr.`);
    }
  } else {
    log(`Standard (född >= ${config.seniorGACutoffYear + 1}).`);
    // Standard Grundavdrag (Young < 66)
    if (i.lte(pbb.times(0.99))) {
    // Up to 0.99 PBB: 0.423 PBB
    // Special rule: If income is very low (< 0.423 PBB), GA = Income (no tax).
    const basicLevel = pbb.times(0.423);
    if (i.lt(basicLevel)) {
        grundavdrag = i;
        log(`Låg inkomst (< 0.423 PBB). Grundavdrag = Inkomst = ${grundavdrag.toNumber()} kr.`);
    } else {
        grundavdrag = basicLevel;
        log(`Låg inkomst (<= 0.99 PBB). Grundavdrag (basnivå) = ${grundavdrag.toNumber()} kr.`);
    }
  } else if (i.lte(pbb.times(2.72))) {
    // 0.99 - 2.72: 0.423 PBB + 0.2 * (I - 0.99 PBB)
    grundavdrag = pbb.times(0.423).plus(i.minus(pbb.times(0.99)).times(0.2));
    log(`Inkomstnivå 0.99-2.72 PBB. Upptrappning.`);
  } else if (i.lte(pbb.times(3.11))) {
    // 2.72 - 3.11: 0.77 PBB
    grundavdrag = pbb.times(0.77);
    log(`Inkomstnivå 2.72-3.11 PBB. Maxnivå (0.77 PBB).`);
  } else if (i.lte(pbb.times(7.88))) {
    // 3.11 - 7.88: 0.77 PBB - 0.1 * (I - 3.11 PBB)
    grundavdrag = pbb.times(0.77).minus(i.minus(pbb.times(3.11)).times(0.1));
    log(`Inkomstnivå 3.11-7.88 PBB. Avtrappning.`);
  } else {
    // > 7.88: 0.293 PBB
    grundavdrag = pbb.times(0.293);
    log(`Hög inkomst (> 7.88 PBB). Lägsta nivå (0.293 PBB).`);
  }
  } // End of isSenior check

  // Floor GA at 0
  if (grundavdrag.lt(0)) grundavdrag = new Decimal(0);
  // GA cannot exceed income
  if (grundavdrag.gt(i)) grundavdrag = i;

  // Round up to nearest 100 (standard Skatteverket rounding for GA often varies, usually rounded up to nearest 100 SEK for the deduction amount in tables, but mathematically it's exact. Let's floor/ceil strictly. Usually GA is rounded UP to nearest 100 SEK).
  // Actually, Inkomstskattelag says: "Grundavdraget ska avrundas uppåt till närmaste hundratal kronor."
  grundavdrag = grundavdrag.div(100).ceil().times(100);
  log(`Grundavdrag (avrundat uppåt): ${grundavdrag.toNumber().toLocaleString()} kr.`);

  // 2. Taxable Income (Beskattningsbar förvärvsinkomst)
  const taxableIncome = i.minus(grundavdrag); // Can be negative theoretically if GA > I, but handled above.
  log(`Beskattningsbar inkomst = ${i.toNumber().toLocaleString()} - ${grundavdrag.toNumber().toLocaleString()} = ${taxableIncome.toNumber().toLocaleString()} kr.`);

  // 3. Municipal & Regional Tax
  // The rate applies to Taxable Income.
  const applicableChurchRate = includeChurchTax ? churchRatePercent : 0;

  // JSA reduces only municipal + regional tax (not funeral or church fees)
  const muniRegRate = new Decimal(municipalRatePercent)
    .plus(regionalRatePercent)
    .div(100);
  const totalLocalRate = new Decimal(municipalRatePercent)
    .plus(regionalRatePercent)
    .plus(funeralRatePercent)
    .plus(applicableChurchRate)
    .div(100);

  log(`--- 2. Kommunal skatt ---`);
  log(`Skattesats totalt: ${totalLocalRate.times(100).toNumber()}% (Kommun: ${municipalRatePercent}%, Region: ${regionalRatePercent}%, Begravning: ${funeralRatePercent}%, Kyrka: ${applicableChurchRate}%).`);

  const rawMuniRegTax = taxableIncome.times(muniRegRate);
  const rawFuneralTax = taxableIncome.times(new Decimal(funeralRatePercent).div(100));
  const rawChurchTax = taxableIncome.times(new Decimal(applicableChurchRate).div(100));
  const rawTotalLocalTax = rawMuniRegTax.plus(rawFuneralTax).plus(rawChurchTax);
  log(`Brutto kommunalskatt = ${taxableIncome.toNumber().toLocaleString()} * ${totalLocalRate.times(100).toNumber()}% = ${rawTotalLocalTax.toFixed(2)} kr.`);

  // 4. Jobbskatteavdrag (Job Tax Deduction)
  // This is a reduction of the *Municipal Tax* (Kommunal + Regional).
  
  let jsa = new Decimal(0);
  
  // Senior JSA: Born <= seniorJSACutoffYear (66 at start of year in 2026, 67 from 2027)
  const isSeniorJSA = safeBirthYear <= config.seniorJSACutoffYear;

  log(`--- 3. Jobbskatteavdrag (JSA) ---`);
  if (isSeniorJSA) {
      log(`Senior JSA (född <= ${config.seniorJSACutoffYear}).`);
      // Senior JSA Exact Formula
      // Level 1: AI <= 1.75 PBB -> 0.22 * AI
      // Level 2: 1.75 PBB < AI <= 5.24 PBB -> 0.2635 * PBB + 0.07 * AI
      // Level 3: AI > 5.24 PBB -> 0.6293 * PBB (Cap)

      const limit1 = pbb.times(1.75);
      const limit2 = pbb.times(5.24);

      if (i.lte(limit1)) {
          jsa = i.times(0.22);
          log(`Inkomst <= 1.75 PBB. JSA = 22% av inkomst.`);
      } else if (i.lte(limit2)) {
          // 0.2635 * PBB + 0.07 * AI
          jsa = pbb.times(0.2635).plus(i.times(0.07));
          log(`Inkomst 1.75-5.24 PBB. JSA = Bas + 7% av inkomst.`);
      } else {
          // Cap: 0.6293 * PBB
          jsa = pbb.times(0.6293);
          log(`Inkomst > 5.24 PBB. JSA tak (0.6293 PBB).`);
      }
  } else {
    log(`Standard JSA (född >= ${config.seniorJSACutoffYear + 1}). 67 kap. 7 § IL.`);
    // Standard JSA Logic (2025-2027 rules, 67 kap. 7 § IL)
    // AI = Annual Income, KI = municipal + regional tax rate
    if (i.lte(pbb.times(0.91))) {
      // Level 1: (AI - GA) * KI
      jsa = i.minus(grundavdrag).times(muniRegRate);
      log(`Nivå 1. JSA = (Inkomst - GA) * Kommun+Region-skattesats.`);
    } else if (i.lte(pbb.times(3.24))) {
      // Level 2: (0.91 PBB + 0.3874 * (AI - 0.91 PBB) - GA) * KI
      const base = pbb.times(0.91).plus(i.minus(pbb.times(0.91)).times(0.3874));
      jsa = base.minus(grundavdrag).times(muniRegRate);
      log(`Nivå 2 (0.91–3.24 PBB). Upptrappning.`);
    } else if (i.lte(pbb.times(8.08))) {
      // Level 3: (1.813 PBB + 0.251 * (AI - 3.24 PBB) - GA) * KI
      const base = pbb.times(1.813).plus(i.minus(pbb.times(3.24)).times(0.251));
      jsa = base.minus(grundavdrag).times(muniRegRate);
      log(`Nivå 3 (3.24–8.08 PBB). Upptrappning.`);
    } else {
      // Level 4 (Plateau): AI > 8.08 PBB -> (3.027 PBB - GA) * KI
      const base = pbb.times(3.027);
      jsa = base.minus(grundavdrag).times(muniRegRate);
      log(`Nivå 4 (> 8.08 PBB). Maxnivå.`);
    }
  } // End of isSenior JSA check

  // Historical JSA phase-out (avtrappning): 3% of income above 13.54 PBB (2016-2024)
  if (!isSeniorJSA && config.hasJsaPhaseOut && i.gt(pbb.times(13.54))) {
    const phaseOut = i.minus(pbb.times(13.54)).times(0.03);
    jsa = jsa.minus(phaseOut);
    log(`Avtrappning av JSA (2016–2024): -3% över 13.54 PBB (-${phaseOut.toFixed(0)} kr).`);
  }

  if (jsa.lt(0)) jsa = new Decimal(0);

  // Cap JSA at Municipal + Regional Tax
  if (jsa.gt(rawMuniRegTax)) {
    jsa = rawMuniRegTax;
    log(`JSA begränsat till kommunal- och regionskatt.`);
  }
  log(`JSA = ${jsa.toNumber().toLocaleString()} kr.`);

  // 5. State Tax (Statlig inkomstskatt)
  // 20% on Taxable Income above Skiktgräns (+ 5% värnskatt for 2017-2019)
  let stateTax = new Decimal(0);
  log(`--- 4. Statlig skatt ---`);
  if (taxableIncome.gt(config.skiktgrans)) {
    stateTax = taxableIncome.minus(config.skiktgrans).times(0.20);
    log(`Beskattningsbar inkomst överstiger skiktgräns (${config.skiktgrans.toNumber().toLocaleString()} kr).`);
    log(`Statlig skatt = 20% av (${taxableIncome.toNumber().toLocaleString()} - ${config.skiktgrans.toNumber().toLocaleString()}) = ${stateTax.toNumber().toLocaleString()} kr.`);
    if (config.varnskattSkiktgrans && taxableIncome.gt(config.varnskattSkiktgrans)) {
      const varnskatt = taxableIncome.minus(config.varnskattSkiktgrans).times(0.05);
      stateTax = stateTax.plus(varnskatt);
      log(`Värnskatt (t.o.m. 2019) = 5% över ${config.varnskattSkiktgrans.toNumber().toLocaleString()} kr = ${varnskatt.toNumber().toLocaleString()} kr.`);
    }
  } else {
    log(`Beskattningsbar inkomst under skiktgräns (${config.skiktgrans.toNumber().toLocaleString()} kr). Ingen statlig skatt.`);
  }

  // 6. Final Tax Calculation
  // Total Tax = (LocalTax - JSA) + StateTax
  // We need to split the reduction proportionally or just subtract from total local? 
  // Usually JSA reduces Kommunal and Regional proportionally.
  
  // Effective Municipal + Regional Tax after JSA (funeral & church fees are unaffected)
  const netMuniRegTax = rawMuniRegTax.minus(jsa);

  let finalMunicipalTax = new Decimal(0);
  let finalRegionalTax = new Decimal(0);
  const finalFuneralTax = rawFuneralTax;
  const finalChurchTax = rawChurchTax;

  if (rawMuniRegTax.gt(0)) {
    const muniRegTotal = new Decimal(municipalRatePercent).plus(regionalRatePercent);
    const muniRatio = new Decimal(municipalRatePercent).div(muniRegTotal);
    const regRatio = new Decimal(regionalRatePercent).div(muniRegTotal);

    finalMunicipalTax = netMuniRegTax.times(muniRatio);
    finalRegionalTax = netMuniRegTax.times(regRatio);
  }

  const netLocalTax = netMuniRegTax.plus(finalFuneralTax).plus(finalChurchTax);
  const totalTax = netLocalTax.plus(stateTax);
  const netIncome = i.minus(totalTax);

  // Employer Fee (Arbetsgivaravgift)
  // Rules:
  // Senior (Pension tax only): 10.21%
  // Standard: 31.42% (Ignoring Youth reduction for simplicity)
  let employerRate = 0.3142;
  if (safeBirthYear <= config.seniorEmployerCutoffYear) {
      employerRate = 0.1021;
  }
  const employerFee = i.times(employerRate);
  const employerTotalCost = i.plus(employerFee);

  return {
    grossIncome: i.div(12).toNumber(),
    netIncome: netIncome.div(12).toNumber(),
    municipalTax: finalMunicipalTax.div(12).toNumber(),
    regionalRateAmount: finalRegionalTax.div(12).toNumber(),
    funeralTax: finalFuneralTax.div(12).toNumber(),
    churchTax: finalChurchTax.div(12).toNumber(),
    stateTax: stateTax.div(12).toNumber(),
    totalTax: totalTax.div(12).toNumber(),
    jobbskatteavdrag: jsa.div(12).toNumber(),
    grundavdrag: grundavdrag.div(12).toNumber(),
    employerFee: employerFee.div(12).toNumber(),
    employerTotalCost: employerTotalCost.div(12).toNumber(),
    calculationSteps: steps,
  };
};
