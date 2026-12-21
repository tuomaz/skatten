import React from 'react';
import Card from 'react-bootstrap/Card';
import Table from 'react-bootstrap/Table';
import Badge from 'react-bootstrap/Badge';
import type { TaxResult } from '../lib/taxEngine';
import type { Parish } from '../data/taxData2026';

interface Props {
  result2026: TaxResult;
  result2027: TaxResult;
  parish2026?: Parish;
  parish2027?: Parish;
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
  result2026,
  result2027,
  parish2026,
  parish2027,
  includeChurch,
  birthYear,
}) => {
  const netDiffMonthly = result2027.netIncome - result2026.netIncome;
  const netDiffAnnual = netDiffMonthly * 12;
  const taxDiff = result2027.totalTax - result2026.totalTax;
  const rate2026 = totalRate(parish2026, includeChurch);
  const rate2027 = totalRate(parish2027, includeChurch);
  const rateDiff = rate2027 - rate2026;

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
        <h5 className="mb-0 fw-bold">Jämförelse 2026 vs 2027</h5>
        <Badge bg={netBadgeVariant} className="fs-6 fw-medium px-3 py-2">
          Netto: {formatDiff(netDiffMonthly, '/mån')} ({formatDiff(netDiffAnnual, '/år')})
        </Badge>
      </Card.Header>
      <Card.Body className="p-0">
        {birthYear === 1959 && (
          <div className="px-3 pt-3 pb-1">
            <div className="alert alert-info py-2 mb-0 small">
              <strong>Född 1959:</strong> Under 2027 uppfyller du åldersgränsen (67 år vid årets ingång) för förhöjt grundavdrag och nedsatt arbetsgivaravgift (10,21%).
            </div>
          </div>
        )}
        {birthYear === 1960 && (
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
              <th className="text-end">2026</th>
              <th className="text-end">2027</th>
              <th className="text-end pe-3">Skillnad</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="ps-3">Total lokal skattesats</td>
              <td className="text-end">{rate2026.toFixed(3)}%</td>
              <td className="text-end">{rate2027.toFixed(3)}%</td>
              <td className={`text-end pe-3 ${Math.abs(rateDiff) < 0.0005 ? 'text-muted' : rateDiff < 0 ? 'text-success fw-medium' : 'text-danger fw-medium'}`}>
                {Math.abs(rateDiff) < 0.0005 ? '±0,000%' : `${rateDiff > 0 ? '+' : ''}${rateDiff.toFixed(3)}%`}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Grundavdrag</td>
              <td className="text-end">{formatCurrency(result2026.grundavdrag)}</td>
              <td className="text-end">{formatCurrency(result2027.grundavdrag)}</td>
              <td className={`text-end pe-3 ${diffClass(result2027.grundavdrag - result2026.grundavdrag, true)}`}>
                {formatDiff(result2027.grundavdrag - result2026.grundavdrag)}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Jobbskatteavdrag</td>
              <td className="text-end">{formatCurrency(result2026.jobbskatteavdrag)}</td>
              <td className="text-end">{formatCurrency(result2027.jobbskatteavdrag)}</td>
              <td className={`text-end pe-3 ${diffClass(result2027.jobbskatteavdrag - result2026.jobbskatteavdrag, true)}`}>
                {formatDiff(result2027.jobbskatteavdrag - result2026.jobbskatteavdrag)}
              </td>
            </tr>
            <tr>
              <td className="ps-3">Statlig skatt (20%)</td>
              <td className="text-end">{formatCurrency(result2026.stateTax)}</td>
              <td className="text-end">{formatCurrency(result2027.stateTax)}</td>
              <td className={`text-end pe-3 ${diffClass(result2027.stateTax - result2026.stateTax, false)}`}>
                {formatDiff(result2027.stateTax - result2026.stateTax)}
              </td>
            </tr>
            <tr>
              <td className="ps-3 fw-medium">Total skatt / mån</td>
              <td className="text-end fw-medium">{formatCurrency(result2026.totalTax)}</td>
              <td className="text-end fw-medium">{formatCurrency(result2027.totalTax)}</td>
              <td className={`text-end pe-3 ${diffClass(taxDiff, false)}`}>
                {formatDiff(taxDiff)}
              </td>
            </tr>
            <tr className="table-success bg-opacity-10">
              <td className="ps-3 fw-bold">Nettolön / mån</td>
              <td className="text-end fw-bold">{formatCurrency(result2026.netIncome)}</td>
              <td className="text-end fw-bold">{formatCurrency(result2027.netIncome)}</td>
              <td className={`text-end pe-3 fw-bold ${diffClass(netDiffMonthly, true)}`}>
                {formatDiff(netDiffMonthly)}
              </td>
            </tr>
            <tr className="text-muted small">
              <td className="ps-3">Nettolön / år</td>
              <td className="text-end">{formatCurrency(result2026.netIncome * 12)}</td>
              <td className="text-end">{formatCurrency(result2027.netIncome * 12)}</td>
              <td className={`text-end pe-3 ${diffClass(netDiffAnnual, true)}`}>
                {formatDiff(netDiffAnnual)}
              </td>
            </tr>
            <tr className="text-muted small">
              <td className="ps-3">Arbetsgivaravgift / mån</td>
              <td className="text-end">{formatCurrency(result2026.employerFee)}</td>
              <td className="text-end">{formatCurrency(result2027.employerFee)}</td>
              <td className={`text-end pe-3 ${diffClass(result2027.employerFee - result2026.employerFee, false)}`}>
                {formatDiff(result2027.employerFee - result2026.employerFee)}
              </td>
            </tr>
          </tbody>
        </Table>
      </Card.Body>
    </Card>
  );
};
