import React, { useState } from 'react';
import Card from 'react-bootstrap/Card';
import Table from 'react-bootstrap/Table';
import Badge from 'react-bootstrap/Badge';
import Form from 'react-bootstrap/Form';
import { TAX_YEARS, type TaxResult, type TaxYear } from '../lib/taxEngine';
import { getInflationFactor, KPI_INDEX } from '../lib/inflation';
import type { Parish } from '../data/taxDataTypes';

interface Props {
  yearA: TaxYear;
  yearB: TaxYear;
  onChangeYearA: (year: TaxYear) => void;
  salaryA: string;
  isCustomSalaryA: boolean;
  onChangeSalaryA: (val: string) => void;
  onResetSalaryA: () => void;
  resultA: TaxResult;
  resultB: TaxResult;
  parishA?: Parish;
  parishB?: Parish;
  includeChurch: boolean;
  birthYear: number;
}

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('sv-SE', {
    style: 'currency',
    currency: 'SEK',
    maximumFractionDigits: 0,
  }).format(val);

const formatDiff = (diff: number, suffix = '') => {
  const rounded = Math.round(diff);
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${new Intl.NumberFormat('sv-SE', {
    style: 'currency',
    currency: 'SEK',
    maximumFractionDigits: 0,
  }).format(rounded)}${suffix}`;
};

const totalRate = (parish: Parish | undefined, includeChurch: boolean) => {
  if (!parish) return 0;
  return (
    parish.municipalRate +
    parish.regionalRate +
    parish.funeralRate +
    (includeChurch ? parish.churchRate : 0)
  );
};

export const YearComparison: React.FC<Props> = ({
  yearA,
  yearB,
  onChangeYearA,
  salaryA,
  isCustomSalaryA,
  onChangeSalaryA,
  onResetSalaryA,
  resultA,
  resultB,
  parishA,
  parishB,
  includeChurch,
  birthYear,
}) => {
  const [adjustForInflation, setAdjustForInflation] = useState<boolean>(false);

  const inflationFactor = getInflationFactor(yearA, yearB);
  const inflationPercent = (inflationFactor - 1) * 100;
  const usesForecast = KPI_INDEX[yearA].isForecast || KPI_INDEX[yearB].isForecast;

  const mult = adjustForInflation ? inflationFactor : 1;
  const adjA = {
    grossIncome: resultA.grossIncome * mult,
    grundavdrag: resultA.grundavdrag * mult,
    jobbskatteavdrag: resultA.jobbskatteavdrag * mult,
    stateTax: resultA.stateTax * mult,
    totalTax: resultA.totalTax * mult,
    netIncome: resultA.netIncome * mult,
    employerFee: resultA.employerFee * mult,
  };

  const grossDiffMonthly = resultB.grossIncome - adjA.grossIncome;
  const netDiffMonthly = resultB.netIncome - adjA.netIncome;
  const netDiffAnnual = netDiffMonthly * 12;
  const taxDiff = resultB.totalTax - adjA.totalTax;
  const rateA = totalRate(parishA, includeChurch);
  const rateB = totalRate(parishB, includeChurch);
  const rateDiff = rateB - rateA;

  const netBadgeVariant =
    Math.round(netDiffMonthly) > 0
      ? 'success'
      : Math.round(netDiffMonthly) < 0
        ? 'danger'
        : 'secondary';

  const diffClass = (diff: number, higherIsBetter: boolean) => {
    const rounded = Math.round(diff);
    if (rounded === 0) return 'text-muted';
    const isGood = higherIsBetter ? rounded > 0 : rounded < 0;
    return isGood ? 'text-success fw-medium' : 'text-danger fw-medium';
  };

  const inflationSign = inflationPercent > 0 ? '+' : '';
  const equivalentNet = resultA.netIncome * inflationFactor;

  return (
    <Card className="shadow-sm border-0 mt-4">
      <Card.Header className="bg-white border-bottom py-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <h5 className="mb-0 fw-bold">Jämför</h5>
          <Form.Select
            size="sm"
            aria-label="Jämförelseår"
            style={{ width: 'auto', minWidth: '5.5rem', paddingRight: '2.25rem' }}
            value={yearA}
            onChange={(e) => onChangeYearA(Number(e.target.value) as TaxYear)}
          >
            {TAX_YEARS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </Form.Select>
          <span className="text-muted fw-medium">vs {yearB}</span>
        </div>
        <Badge bg={netBadgeVariant} className="fs-6 fw-medium px-3 py-2">
          {adjustForInflation ? 'Realt netto' : 'Netto'}: {formatDiff(netDiffMonthly, '/mån')} ({formatDiff(netDiffAnnual, '/år')})
        </Badge>
      </Card.Header>
      <Card.Body className="p-0">
        {yearA !== yearB && (
          <div className="px-3 py-2 bg-light border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div className="d-flex align-items-center flex-wrap gap-2">
              <Form.Label htmlFor="compare-salary" className="small fw-medium mb-0 text-nowrap">
                Bruttolön {yearA}:
              </Form.Label>
              <Form.Control
                id="compare-salary"
                type="number"
                size="sm"
                style={{ width: '115px' }}
                value={salaryA}
                onChange={(e) => onChangeSalaryA(e.target.value)}
              />
              {isCustomSalaryA && (
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 small text-decoration-none"
                  onClick={onResetSalaryA}
                >
                  samma som {yearB}
                </button>
              )}
            </div>
            <Form.Check
              type="switch"
              id="inflation-switch"
              className="small mb-0"
              label={`Visa ${yearA} i ${yearB} kr (KPI)`}
              checked={adjustForInflation}
              onChange={(e) => setAdjustForInflation(e.target.checked)}
            />
          </div>
        )}
        {yearA !== yearB && (
          <div className="px-3 py-2 border-bottom small text-muted bg-white">
            <strong>Inflation (KPI) {yearA} → {yearB}:</strong>{' '}
            <span className="text-dark fw-medium">
              {inflationSign}{inflationPercent.toFixed(1).replace('.', ',')}%
            </span>
            {' '}· {formatCurrency(resultA.netIncome)} netto ({yearA}) ≈{' '}
            <strong className="text-dark">{formatCurrency(equivalentNet)}</strong> ({yearB} kr)
            {usesForecast && <span className="ms-1 fst-italic">(inkl. prognos)</span>}
          </div>
        )}
        {yearA === 2026 && yearB === 2027 && birthYear === 1959 && (
          <div className="px-3 pt-3 pb-1">
            <div className="alert alert-info py-2 mb-0 small">
              <strong>Född 1959:</strong> Under 2027 uppfyller du åldersgränsen (67 år vid årets ingång) för förhöjt grundavdrag och nedsatt arbetsgivaravgift (10,21%).
            </div>
          </div>
        )}
        {yearA === 2026 && yearB === 2027 && birthYear === 1960 && (
          <div className="px-3 pt-3 pb-1">
            <div className="alert alert-warning py-2 mb-0 small">
              <strong>Född 1960:</strong> Från 2027 höjs gränsen för förhöjt jobbskatteavdrag och förhöjt grundavdrag till 67 år vid årets ingång. Du omfattas därför från inkomståret 2028.
            </div>
          </div>
        )}
        <Table hover responsive className="mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th className="ps-3">Post</th>
              <th className="text-end">
                {yearA}
                {adjustForInflation && yearA !== yearB && (
                  <span className="d-block fw-normal text-muted" style={{ fontSize: '0.75rem' }}>
                    (i {yearB} kr)
                  </span>
                )}
              </th>
              <th className="text-end">{yearB}</th>
              <th className="text-end pe-3">Skillnad</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="ps-3 fw-medium">Bruttolön / mån</td>
              <td className="text-end fw-medium">{formatCurrency(adjA.grossIncome)}</td>
              <td className="text-end fw-medium">{formatCurrency(resultB.grossIncome)}</td>
              <td className={`text-end pe-3 ${diffClass(grossDiffMonthly, true)}`}>
                {formatDiff(grossDiffMonthly)}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Total lokal skattesats</td>
              <td className="text-end">{rateA.toFixed(3)}%</td>
              <td className="text-end">{rateB.toFixed(3)}%</td>
              <td className={`text-end pe-3 ${Math.abs(rateDiff) < 0.0005 ? 'text-muted' : rateDiff < 0 ? 'text-success fw-medium' : 'text-danger fw-medium'}`}>
                {Math.abs(rateDiff) < 0.0005 ? '±0,000%' : `${rateDiff > 0 ? '+' : ''}${rateDiff.toFixed(3)}%`}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Grundavdrag</td>
              <td className="text-end">{formatCurrency(adjA.grundavdrag)}</td>
              <td className="text-end">{formatCurrency(resultB.grundavdrag)}</td>
              <td className={`text-end pe-3 ${diffClass(resultB.grundavdrag - adjA.grundavdrag, true)}`}>
                {formatDiff(resultB.grundavdrag - adjA.grundavdrag)}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Jobbskatteavdrag</td>
              <td className="text-end">{formatCurrency(adjA.jobbskatteavdrag)}</td>
              <td className="text-end">{formatCurrency(resultB.jobbskatteavdrag)}</td>
              <td className={`text-end pe-3 ${diffClass(resultB.jobbskatteavdrag - adjA.jobbskatteavdrag, true)}`}>
                {formatDiff(resultB.jobbskatteavdrag - adjA.jobbskatteavdrag)}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Statlig skatt{yearA <= 2019 || yearB <= 2019 ? ' (inkl. värnskatt)' : ' (20%)'}</td>
              <td className="text-end">{formatCurrency(adjA.stateTax)}</td>
              <td className="text-end">{formatCurrency(resultB.stateTax)}</td>
              <td className={`text-end pe-3 ${diffClass(resultB.stateTax - adjA.stateTax, false)}`}>
                {formatDiff(resultB.stateTax - adjA.stateTax)}
              </td>
            </tr>
            <tr>
              <td className="ps-3 fw-medium">Total skatt / mån</td>
              <td className="text-end fw-medium">{formatCurrency(adjA.totalTax)}</td>
              <td className="text-end fw-medium">{formatCurrency(resultB.totalTax)}</td>
              <td className={`text-end pe-3 ${diffClass(taxDiff, false)}`}>
                {formatDiff(taxDiff)}
              </td>
            </tr>
            <tr className="table-success bg-opacity-10">
              <td className="ps-3 fw-bold">Nettolön / mån</td>
              <td className="text-end fw-bold">{formatCurrency(adjA.netIncome)}</td>
              <td className="text-end fw-bold">{formatCurrency(resultB.netIncome)}</td>
              <td className={`text-end pe-3 fw-bold ${diffClass(netDiffMonthly, true)}`}>
                {formatDiff(netDiffMonthly)}
              </td>
            </tr>
            <tr className="text-muted small">
              <td className="ps-3">Nettolön / år</td>
              <td className="text-end">{formatCurrency(adjA.netIncome * 12)}</td>
              <td className="text-end">{formatCurrency(resultB.netIncome * 12)}</td>
              <td className={`text-end pe-3 ${diffClass(netDiffAnnual, true)}`}>
                {formatDiff(netDiffAnnual)}
              </td>
            </tr>
            <tr className="text-muted small">
              <td className="ps-3">Arbetsgivaravgift / mån</td>
              <td className="text-end">{formatCurrency(adjA.employerFee)}</td>
              <td className="text-end">{formatCurrency(resultB.employerFee)}</td>
              <td className={`text-end pe-3 ${diffClass(resultB.employerFee - adjA.employerFee, false)}`}>
                {formatDiff(resultB.employerFee - adjA.employerFee)}
              </td>
            </tr>
          </tbody>
        </Table>
      </Card.Body>
      <Card.Footer className="bg-white border-top text-muted small py-2">
        KPI-källa: SCB årsmedeltal (1980=100) för 2017–2025; 2026 (+0,8%) &amp; 2027 (+3,4%) enligt Riksbankens prognos (dec 2026).
      </Card.Footer>
    </Card>
  );
};
