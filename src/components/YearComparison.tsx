import React from 'react';
import Card from 'react-bootstrap/Card';
import Table from 'react-bootstrap/Table';
import Badge from 'react-bootstrap/Badge';
import Form from 'react-bootstrap/Form';
import { TAX_YEARS, type TaxResult, type TaxYear } from '../lib/taxEngine';
import type { Parish } from '../data/taxDataTypes';

interface Props {
  yearA: TaxYear;
  yearB: TaxYear;
  onChangeYearA: (year: TaxYear) => void;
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
  resultA,
  resultB,
  parishA,
  parishB,
  includeChurch,
  birthYear,
}) => {
  const netDiffMonthly = resultB.netIncome - resultA.netIncome;
  const netDiffAnnual = netDiffMonthly * 12;
  const taxDiff = resultB.totalTax - resultA.totalTax;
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
          Netto: {formatDiff(netDiffMonthly, '/mån')} ({formatDiff(netDiffAnnual, '/år')})
        </Badge>
      </Card.Header>
      <Card.Body className="p-0">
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
              <th className="text-end">{yearA}</th>
              <th className="text-end">{yearB}</th>
              <th className="text-end pe-3">Skillnad</th>
            </tr>
          </thead>
          <tbody>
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
              <td className="text-end">{formatCurrency(resultA.grundavdrag)}</td>
              <td className="text-end">{formatCurrency(resultB.grundavdrag)}</td>
              <td className={`text-end pe-3 ${diffClass(resultB.grundavdrag - resultA.grundavdrag, true)}`}>
                {formatDiff(resultB.grundavdrag - resultA.grundavdrag)}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Jobbskatteavdrag</td>
              <td className="text-end">{formatCurrency(resultA.jobbskatteavdrag)}</td>
              <td className="text-end">{formatCurrency(resultB.jobbskatteavdrag)}</td>
              <td className={`text-end pe-3 ${diffClass(resultB.jobbskatteavdrag - resultA.jobbskatteavdrag, true)}`}>
                {formatDiff(resultB.jobbskatteavdrag - resultA.jobbskatteavdrag)}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Statlig skatt{yearA <= 2019 || yearB <= 2019 ? ' (inkl. värnskatt)' : ' (20%)'}</td>
              <td className="text-end">{formatCurrency(resultA.stateTax)}</td>
              <td className="text-end">{formatCurrency(resultB.stateTax)}</td>
              <td className={`text-end pe-3 ${diffClass(resultB.stateTax - resultA.stateTax, false)}`}>
                {formatDiff(resultB.stateTax - resultA.stateTax)}
              </td>
            </tr>
            <tr>
              <td className="ps-3 fw-medium">Total skatt / mån</td>
              <td className="text-end fw-medium">{formatCurrency(resultA.totalTax)}</td>
              <td className="text-end fw-medium">{formatCurrency(resultB.totalTax)}</td>
              <td className={`text-end pe-3 ${diffClass(taxDiff, false)}`}>
                {formatDiff(taxDiff)}
              </td>
            </tr>
            <tr className="table-success bg-opacity-10">
              <td className="ps-3 fw-bold">Nettolön / mån</td>
              <td className="text-end fw-bold">{formatCurrency(resultA.netIncome)}</td>
              <td className="text-end fw-bold">{formatCurrency(resultB.netIncome)}</td>
              <td className={`text-end pe-3 fw-bold ${diffClass(netDiffMonthly, true)}`}>
                {formatDiff(netDiffMonthly)}
              </td>
            </tr>
            <tr className="text-muted small">
              <td className="ps-3">Nettolön / år</td>
              <td className="text-end">{formatCurrency(resultA.netIncome * 12)}</td>
              <td className="text-end">{formatCurrency(resultB.netIncome * 12)}</td>
              <td className={`text-end pe-3 ${diffClass(netDiffAnnual, true)}`}>
                {formatDiff(netDiffAnnual)}
              </td>
            </tr>
            <tr className="text-muted small">
              <td className="ps-3">Arbetsgivaravgift / mån</td>
              <td className="text-end">{formatCurrency(resultA.employerFee)}</td>
              <td className="text-end">{formatCurrency(resultB.employerFee)}</td>
              <td className={`text-end pe-3 ${diffClass(resultB.employerFee - resultA.employerFee, false)}`}>
                {formatDiff(resultB.employerFee - resultA.employerFee)}
              </td>
            </tr>
          </tbody>
        </Table>
      </Card.Body>
    </Card>
  );
};
