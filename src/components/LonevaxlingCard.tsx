import React, { useState, useMemo } from 'react';
import Card from 'react-bootstrap/Card';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import Badge from 'react-bootstrap/Badge';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import { calculateTax, type TaxResult, type TaxYear } from '../lib/taxEngine';
import type { Parish } from '../data/taxDataTypes';

/** Visibility threshold requested for the bonus löneväxling card (≈ 2027 8.07 IBB / month) */
export const LONEVAXLING_SHOW_THRESHOLD = 58250;

/** Employer cost-neutral bonus factor: arbetsgivaravgift (31.42%) vs särskild löneskatt (24.26%) */
const SLP_BONUS_FACTOR = 1.3142 / 1.2426; // ≈ 1.0576 (+5.76%)

/** Official Inkomstbasbelopp (IBB) for recent/current years */
const IBB_BY_YEAR: Partial<Record<TaxYear, number>> = {
  2017: 61500,
  2018: 62500,
  2019: 64400,
  2020: 66800,
  2021: 68200,
  2022: 71000,
  2023: 74300,
  2024: 76200,
  2025: 80600,
  2026: 83400,
  2027: 86600,
};

interface Props {
  salary: number;
  taxYear: TaxYear;
  birthYear: number;
  parish: Parish;
  includeChurch: boolean;
  baseResult: TaxResult;
}

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('sv-SE', {
    style: 'currency',
    currency: 'SEK',
    maximumFractionDigits: 0,
  }).format(val);

const getDefaultRetirementAge = (birthYear: number): number => {
  if (birthYear <= 1957) return 65;
  if (birthYear <= 1959) return 66;
  if (birthYear <= 1966) return 67;
  if (birthYear <= 1979) return 68;
  return 69;
};

export const LonevaxlingCard: React.FC<Props> = ({
  salary,
  taxYear,
  birthYear,
  parish,
  includeChurch,
  baseResult,
}) => {
  const [exchangeStr, setExchangeStr] = useState<string>('');
  const [retirementAgeOverride, setRetirementAgeOverride] = useState<number | null>(null);
  const [annualReturnPct, setAnnualReturnPct] = useState<number>(5);

  const safeBirthYear = Number.isFinite(birthYear) ? Math.trunc(birthYear) : 1990;
  const retirementAge = retirementAgeOverride ?? getDefaultRetirementAge(safeBirthYear);
  const currentAge = taxYear - safeBirthYear;
  const yearsToRetirement = Math.max(0, retirementAge - currentAge);

  const ibb = IBB_BY_YEAR[taxYear] ?? 86600;
  const safeFloorMonthly = Math.ceil((ibb * 8.07) / 12);
  const maxRecommended = Math.max(0, Math.floor(salary - safeFloorMonthly));

  const parsedExchange = Number(exchangeStr);
  const exchangeAmount =
    Number.isFinite(parsedExchange) && parsedExchange > 0
      ? Math.min(parsedExchange, salary)
      : 0;

  const newSalary = salary - exchangeAmount;
  const isBelowFloor = exchangeAmount > 0 && newSalary < safeFloorMonthly;

  const newResult = useMemo(() => {
    if (exchangeAmount <= 0) return null;
    return calculateTax(
      newSalary,
      parish.municipalRate,
      parish.regionalRate,
      parish.funeralRate,
      parish.churchRate,
      includeChurch,
      birthYear,
      taxYear
    );
  }, [exchangeAmount, newSalary, parish, includeChurch, birthYear, taxYear]);

  const netDropMonthly = newResult ? baseResult.netIncome - newResult.netIncome : 0;
  const pensionContribution = exchangeAmount * SLP_BONUS_FACTOR;
  const bonusAmount = pensionContribution - exchangeAmount;
  const leverage = netDropMonthly > 0 ? pensionContribution / netDropMonthly : 0;

  // Compound growth projection until retirement age (monthly compounding)
  const monthsLeft = yearsToRetirement * 12;
  const monthlyRate = annualReturnPct / 100 / 12;
  const totalContributed = pensionContribution * monthsLeft;
  const totalNetSacrificed = netDropMonthly * monthsLeft;
  const projectedPot =
    monthsLeft <= 0
      ? 0
      : monthlyRate > 0
        ? pensionContribution * ((Math.pow(1 + monthlyRate, monthsLeft) - 1) / monthlyRate)
        : totalContributed;
  const projectedGrowth = Math.max(0, projectedPot - totalContributed);
  const estimatedMonthlyPayout = projectedPot / 240; // ~20-year payout, pre-tax

  return (
    <Card className="shadow-sm border-0 mt-4 border-start border-4 border-primary">
      <Card.Header className="bg-white border-bottom py-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <h5 className="mb-0 fw-bold">Löneväxling</h5>
          <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle">
            Bonus
          </Badge>
        </div>
        <span className="small text-muted">
          8,07 IBB-golv {taxYear}: <strong>{formatCurrency(safeFloorMonthly)}/mån</strong>
        </span>
      </Card.Header>
      <Card.Body>
        <p className="small text-muted mb-3">
          Din lön överstiger <strong>{formatCurrency(LONEVAXLING_SHOW_THRESHOLD)}/mån</strong>. Testa att växla del av bruttolönen mot extra tjänstepension (med ca <strong>+5,76%</strong> i arbetsgivaravgiftsbonus via lägre särskild löneskatt).
        </p>

        <div className="d-flex align-items-end flex-wrap gap-2 mb-3">
          <Form.Group controlId="formLonevaxling" style={{ minWidth: '180px' }}>
            <Form.Label className="small fw-medium mb-1">Belopp att löneväxla (kr/mån)</Form.Label>
            <Form.Control
              type="number"
              min={0}
              max={salary}
              placeholder="t.ex. 2000"
              value={exchangeStr}
              onChange={(e) => setExchangeStr(e.target.value)}
            />
          </Form.Group>
          {maxRecommended > 0 && (
            <Button
              variant="outline-primary"
              size="sm"
              className="mb-1"
              onClick={() => setExchangeStr(String(maxRecommended))}
            >
              Max till 8,07 IBB ({formatCurrency(maxRecommended)})
            </Button>
          )}
          {exchangeAmount > 0 && (
            <Button
              variant="outline-secondary"
              size="sm"
              className="mb-1"
              onClick={() => setExchangeStr('')}
            >
              Nollställ
            </Button>
          )}
        </div>

        {isBelowFloor && (
          <div className="alert alert-warning py-2 small mb-3">
            <strong>Varning:</strong> Din lön efter löneväxling (<strong>{formatCurrency(newSalary)}/mån</strong>) hamnar under 8,07 IBB-gränsen ({formatCurrency(safeFloorMonthly)}/mån för {taxYear}). Det kan sänka din allmänna pension samt SGI (sjuk- och föräldrapenning).
          </div>
        )}

        {exchangeAmount > 0 && newResult && (
          <>
            <Row className="g-2 mb-3">
              <Col xs={6} md={3}>
                <div className="p-2 rounded bg-light border text-center h-100">
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>Ny bruttolön</div>
                  <div className="fw-bold">{formatCurrency(newSalary)}</div>
                </div>
              </Col>
              <Col xs={6} md={3}>
                <div className="p-2 rounded bg-danger-subtle border border-danger-subtle text-center h-100">
                  <div className="text-danger-emphasis" style={{ fontSize: '0.75rem' }}>Mindre netto / mån</div>
                  <div className="fw-bold text-danger-emphasis">-{formatCurrency(netDropMonthly)}</div>
                </div>
              </Col>
              <Col xs={6} md={3}>
                <div className="p-2 rounded bg-success-subtle border border-success-subtle text-center h-100">
                  <div className="text-success-emphasis" style={{ fontSize: '0.75rem' }}>Till pension / mån</div>
                  <div className="fw-bold text-success-emphasis">+{formatCurrency(pensionContribution)}</div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>varav +{formatCurrency(bonusAmount)} bonus</div>
                </div>
              </Col>
              <Col xs={6} md={3}>
                <div className="p-2 rounded bg-primary-subtle border border-primary-subtle text-center h-100">
                  <div className="text-primary-emphasis" style={{ fontSize: '0.75rem' }}>Hävstång</div>
                  <div className="fw-bold text-primary-emphasis">{leverage.toFixed(2).replace('.', ',')}×</div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>per nettokrona</div>
                </div>
              </Col>
            </Row>
            <div className="p-3 rounded bg-light border mb-3">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                <div className="fw-bold small">
                  Prognos fram till pension ({yearsToRetirement > 0 ? `${yearsToRetirement} år kvar` : 'pensionsålder uppnådd'})
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <Form.Label htmlFor="lv-retire-age" className="small text-muted mb-0">
                    Ålder:
                  </Form.Label>
                  <Form.Select
                    id="lv-retire-age"
                    size="sm"
                    style={{ width: 'auto', minWidth: '4.75rem', paddingRight: '2.1rem' }}
                    value={retirementAge}
                    onChange={(e) => setRetirementAgeOverride(Number(e.target.value))}
                  >
                    {[63, 64, 65, 66, 67, 68, 69, 70].map((age) => (
                      <option key={age} value={age}>
                        {age} år
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Label htmlFor="lv-return" className="small text-muted mb-0">
                    Avkastning:
                  </Form.Label>
                  <Form.Select
                    id="lv-return"
                    size="sm"
                    style={{ width: 'auto', minWidth: '5.5rem', paddingRight: '2.1rem' }}
                    value={annualReturnPct}
                    onChange={(e) => setAnnualReturnPct(Number(e.target.value))}
                  >
                    {[0, 3, 5, 7].map((pct) => (
                      <option key={pct} value={pct}>
                        {pct}%/år
                      </option>
                    ))}
                  </Form.Select>
                </div>
              </div>

              {yearsToRetirement > 0 ? (
                <>
                  <Row className="g-2 mb-2">
                    <Col xs={6} md={4}>
                      <div className="p-2 rounded bg-white border text-center h-100">
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>Beräknat pensionskapital</div>
                        <div className="fw-bold text-success fs-6">{formatCurrency(projectedPot)}</div>
                        <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                          varav +{formatCurrency(projectedGrowth)} avkastning
                        </div>
                      </div>
                    </Col>
                    <Col xs={6} md={4}>
                      <div className="p-2 rounded bg-white border text-center h-100">
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>Egen nettoinsats totalt</div>
                        <div className="fw-bold fs-6">{formatCurrency(totalNetSacrificed)}</div>
                        <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                          inbetalt brutto: {formatCurrency(totalContributed)}
                        </div>
                      </div>
                    </Col>
                    <Col xs={12} md={4}>
                      <div className="p-2 rounded bg-white border text-center h-100">
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>Uppskattat tillägg / mån</div>
                        <div className="fw-bold text-primary fs-6">+{formatCurrency(estimatedMonthlyPayout)}</div>
                        <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                          vid 20 års uttag, före skatt
                        </div>
                      </div>
                    </Col>
                  </Row>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    Förenklad beräkning med månadsvis ränta-på-ränta (real avkastning, före fondavgifter och framtida inkomstskatt). Förvald pensionsålder utgår från ungefärlig riktålder för födelseår {safeBirthYear}.
                  </div>
                </>
              ) : (
                <div className="small text-muted">
                  Du har redan uppnått vald pensionsålder ({retirementAge} år) under inkomstår {taxYear}. Justera åldern ovan för att se prognos för fortsatt sparande.
                </div>
              )}
            </div>

            <div className="small text-muted">
              Tips: Säkerställ att ordinarie tjänstepension beräknas på lönen <em>före</em> löneväxling, att avgifterna är låga, och pausa växlingen inför föräldraledighet eller längre sjukfrånvaro.
            </div>
          </>
        )}
      </Card.Body>
    </Card>
  );
};
