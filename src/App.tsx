import { useState, useMemo, useEffect } from 'react';
import { getCachedTaxData, loadTaxData, type TaxDataset } from './data/taxDataLoader';
import { calculateTax, TAX_YEARS, TAX_YEAR_CONFIGS, type TaxYear } from './lib/taxEngine';
import { TaxCharts } from './components/TaxCharts';
import { YearComparison } from './components/YearComparison';
import { LonevaxlingCard, LONEVAXLING_SHOW_THRESHOLD } from './components/LonevaxlingCard';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import Form from 'react-bootstrap/Form';
import Card from 'react-bootstrap/Card';
import Table from 'react-bootstrap/Table';
import ProgressBar from 'react-bootstrap/ProgressBar';
import Accordion from 'react-bootstrap/Accordion';

function App() {
  const [salary, setSalary] = useState<string>('35000');
  const [birthYear, setBirthYear] = useState<string>('1990');
  const [taxYear, setTaxYear] = useState<TaxYear>(() => {
    const saved = Number(localStorage.getItem('skatten_taxYear'));
    return TAX_YEARS.includes(saved as TaxYear) ? (saved as TaxYear) : 2027;
  });
  const [compareYear, setCompareYear] = useState<TaxYear>(() => {
    const saved = Number(localStorage.getItem('skatten_taxYear'));
    const initial = TAX_YEARS.includes(saved as TaxYear) ? (saved as TaxYear) : 2027;
    return initial > 2017 ? ((initial - 1) as TaxYear) : 2027;
  });
  const [compareSalary, setCompareSalary] = useState<string | null>(null);

  // Lazily loaded tax datasets keyed by year (2026 & 2027 are pre-cached)
  const [datasets, setDatasets] = useState<Partial<Record<TaxYear, TaxDataset>>>(() => ({
    2026: getCachedTaxData(2026),
    2027: getCachedTaxData(2027),
  }));

  useEffect(() => {
    let active = true;
    const needed: TaxYear[] = [taxYear, compareYear].filter(yr => !datasets[yr]);
    if (needed.length === 0) return;

    Promise.all(needed.map(async yr => [yr, await loadTaxData(yr)] as const)).then(entries => {
      if (!active) return;
      setDatasets(prev => {
        const next = { ...prev };
        for (const [yr, data] of entries) {
          next[yr] = data;
        }
        return next;
      });
    });

    return () => {
      active = false;
    };
  }, [taxYear, compareYear, datasets]);

  const taxData = useMemo(() => datasets[taxYear] || datasets[2027] || {}, [datasets, taxYear]);
  const compareTaxData = useMemo(
    () => datasets[compareYear] || datasets[2026] || taxData,
    [datasets, compareYear, taxData]
  );

  // Get sorted list of municipality names
  const municipalityNames = useMemo(() => Object.keys(taxData).sort(), [taxData]);
  
  const [municipalityName, setMunicipalityName] = useState<string>(() => {
    return localStorage.getItem('skatten_municipality') || 'STOCKHOLM';
  });
  const [parishId, setParishId] = useState<string>(() => {
    return localStorage.getItem('skatten_parishId') || '';
  });
  const [includeChurch, setIncludeChurch] = useState<boolean>(() => {
    const saved = localStorage.getItem('skatten_includeChurch');
    return saved === null ? true : saved === 'true';
  });

  // Persist settings to localStorage
  useEffect(() => {
    localStorage.setItem('skatten_taxYear', String(taxYear));
  }, [taxYear]);

  useEffect(() => {
    localStorage.setItem('skatten_municipality', municipalityName);
  }, [municipalityName]);

  useEffect(() => {
    localStorage.setItem('skatten_parishId', parishId);
  }, [parishId]);

  useEffect(() => {
    localStorage.setItem('skatten_includeChurch', String(includeChurch));
  }, [includeChurch]);

  // Get parishes for selected municipality across selected & compare years
  const parishes = useMemo(() => taxData[municipalityName] || [], [taxData, municipalityName]);
  const compareParishes = useMemo(
    () => compareTaxData[municipalityName] || [],
    [compareTaxData, municipalityName]
  );

  const selectedParish = useMemo(() => {
    if (parishes.length === 0) return undefined;
    return (
      parishes.find(p => p.id === parishId) ||
      parishes.find(p => p.name === parishId) ||
      parishes[0]
    );
  }, [parishes, parishId]);

  const activeParishId = selectedParish?.id || '';

  // Match equivalent parish in the comparison year
  const compareParish = useMemo(() => {
    if (!selectedParish) return compareParishes[0];
    return (
      compareParishes.find(p => p.id === selectedParish.id) ||
      compareParishes.find(p => p.name === selectedParish.name) ||
      compareParishes[0]
    );
  }, [compareParishes, selectedParish]);

  const result = useMemo(() => {
    if (!selectedParish) {
      return calculateTax(salary, 32, 0, 0, 0, false, Number(birthYear), taxYear);
    }
    return calculateTax(
      salary,
      selectedParish.municipalRate,
      selectedParish.regionalRate,
      selectedParish.funeralRate,
      selectedParish.churchRate,
      includeChurch,
      Number(birthYear),
      taxYear
    );
  }, [salary, selectedParish, includeChurch, birthYear, taxYear]);

  const effectiveCompareSalary = compareSalary ?? salary;

  const compareResult = useMemo(() => {
    if (!compareParish) {
      return calculateTax(effectiveCompareSalary, 32, 0, 0, 0, false, Number(birthYear), compareYear);
    }
    return calculateTax(
      effectiveCompareSalary,
      compareParish.municipalRate,
      compareParish.regionalRate,
      compareParish.funeralRate,
      compareParish.churchRate,
      includeChurch,
      Number(birthYear),
      compareYear
    );
  }, [effectiveCompareSalary, compareParish, includeChurch, birthYear, compareYear]);

  // "Tabellskatt" Simulator
  // Simulates the tax table lookup by rounding income down to nearest 100/200 and recalculating.
  const tableComparison = useMemo(() => {
     if (!selectedParish) return 0;
     const roundedSalary = Math.floor(Number(salary) / 100) * 100;
     const tableRes = calculateTax(
         roundedSalary, 
         selectedParish.municipalRate, 
         selectedParish.regionalRate,
         selectedParish.funeralRate,
         selectedParish.churchRate,
         includeChurch,
         Number(birthYear),
         taxYear
     );
     return Math.round(tableRes.totalTax);
  }, [salary, selectedParish, includeChurch, birthYear, taxYear]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(val);
  };

  const formatMunicipality = (name: string) =>
    name
      .toLocaleLowerCase('sv-SE')
      .replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toLocaleUpperCase('sv-SE'));

  // Find lowest-tax and highest-tax municipalities/parishes for the selected year
  const taxExtremes = useMemo(() => {
    const candidates = Object.entries(taxData).flatMap(([muni, muniParishes]) =>
      muniParishes.map(p => ({
        municipality: muni,
        parish: p,
        rate: p.municipalRate + p.regionalRate + p.funeralRate + (includeChurch ? p.churchRate : 0),
      }))
    );
    if (candidates.length === 0) return null;

    const sorted = [...candidates].sort((a, b) => a.rate - b.rate);
    const edgeCandidates = [...sorted.slice(0, 10), ...sorted.slice(-10)];

    const scored = edgeCandidates.map(c => ({
      ...c,
      netIncome: calculateTax(
        salary,
        c.parish.municipalRate,
        c.parish.regionalRate,
        c.parish.funeralRate,
        c.parish.churchRate,
        includeChurch,
        Number(birthYear),
        taxYear
      ).netIncome,
    }));

    const lowestTax = scored.reduce((best, cur) => (cur.netIncome > best.netIncome ? cur : best));
    const highestTax = scored.reduce((best, cur) => (cur.netIncome < best.netIncome ? cur : best));

    return {
      lowestTax,
      highestTax,
      gainMonthly: Math.round(lowestTax.netIncome - result.netIncome),
      lossMonthly: Math.round(result.netIncome - highestTax.netIncome),
    };
  }, [taxData, includeChurch, salary, birthYear, taxYear, result.netIncome]);

  const taxPercentage = result.grossIncome > 0 ? (result.totalTax / result.grossIncome) * 100 : 0;
  const netPercentage = 100 - taxPercentage;

  if (!selectedParish) return <div>Loading data...</div>;

  return (
    <Container className="py-4" fluid="lg">
      <div className="text-center mb-5">
        <h1 className="fw-bold text-primary display-5">Skattekollen</h1>
        <p className="lead text-muted mb-2">Beräkna din lön efter skatt (Inkomstår {taxYear})</p>
        <div className="d-inline-block px-3 py-1 rounded-pill bg-light border text-muted small">
          🔒 Ingen data sparas annat än lokalt i din webbläsare — utvecklaren av denna sajt kan inte läsa din input.
        </div>
      </div>

      <Row className="gy-4">
        {/* Left Column: Inputs */}
        <Col lg={4} md={12}>
          <Card className="h-100 shadow-sm border-0">
            <Card.Header className="bg-transparent border-bottom-0 pb-0 pt-4">
              <h5 className="mb-0 fw-bold">Dina uppgifter</h5>
            </Card.Header>
            <Card.Body>
              <Form>
                <Form.Group className="mb-4" controlId="formTaxYear">
                  <Form.Label className="fw-medium d-block">Inkomstår</Form.Label>
                  <Form.Select
                    value={taxYear}
                    onChange={(e) => {
                      const nextYear = Number(e.target.value) as TaxYear;
                      setTaxYear(nextYear);
                      if (nextYear === compareYear) {
                        setCompareYear(nextYear > 2017 ? ((nextYear - 1) as TaxYear) : 2027);
                      }
                    }}
                  >
                    {TAX_YEARS.map(yr => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Text className="text-muted d-block mt-1">
                    PBB: {TAX_YEAR_CONFIGS[taxYear].pbb.toNumber().toLocaleString()} kr | Skiktgräns: {TAX_YEAR_CONFIGS[taxYear].skiktgrans.toNumber().toLocaleString()} kr
                    {TAX_YEAR_CONFIGS[taxYear].varnskattSkiktgrans
                      ? ` | Värnskatt: ${TAX_YEAR_CONFIGS[taxYear].varnskattSkiktgrans!.toNumber().toLocaleString()} kr`
                      : ''}
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-4" controlId="formSalary">
                  <Form.Label className="fw-medium">Månadslön (brutto)</Form.Label>
                  <Form.Control 
                    type="number" 
                    value={salary} 
                    onChange={(e) => setSalary(e.target.value)} 
                    size="lg"
                    className="fw-bold text-primary"
                  />
                  <Form.Text className="text-muted">Ange din månadslön före skatt.</Form.Text>
                </Form.Group>

                <Form.Group className="mb-4" controlId="formBirthYear">
                    <Form.Label className="fw-medium">Födelseår</Form.Label>
                    <Form.Control 
                        type="number" 
                        value={birthYear} 
                        onChange={(e) => setBirthYear(e.target.value)} 
                    />
                    <Form.Text className="text-muted">Ålder vid inkomstår {taxYear}: {taxYear - Number(birthYear)} år</Form.Text>
                </Form.Group>

                <hr className="my-4 text-muted opacity-25" />

                <Form.Group className="mb-3" controlId="formMunicipality">
                  <Form.Label className="fw-medium">Kommun</Form.Label>
                  <Form.Select 
                    value={municipalityName} 
                    onChange={(e) => {
                      const nextMuni = e.target.value;
                      setMunicipalityName(nextMuni);
                      const nextParishes = taxData[nextMuni] || [];
                      setParishId(nextParishes[0]?.id || '');
                    }}
                  >
                    {municipalityNames.map(name => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3" controlId="formParish">
                  <Form.Label className="fw-medium">Församling</Form.Label>
                  <Form.Select 
                    value={activeParishId} 
                    onChange={(e) => setParishId(e.target.value)}
                  >
                    {parishes.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({(p.municipalRate + p.regionalRate + p.funeralRate + (includeChurch ? p.churchRate : 0)).toFixed(2)}%)
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3" controlId="formChurch">
                    <Form.Check 
                        type="switch"
                        id="church-switch"
                        label="Medlem i Svenska kyrkan"
                        checked={includeChurch}
                        onChange={(e) => setIncludeChurch(e.target.checked)}
                    />
                </Form.Group>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        {/* Right Column: Results */}
        <Col lg={8} md={12}>
          {/* Main Result Card */}
          <Card className="mb-4 border-0 shadow-sm bg-white">
            <Card.Body className="p-4 p-lg-5 text-center">
              <h6 className="text-uppercase tracking-wide text-muted mb-2">Din lön efter skatt</h6>
              <h1 className="display-3 text-success fw-bold mb-0">{formatCurrency(result.netIncome)}</h1>
              <p className="text-muted mt-2 mb-0">kronor per månad</p>

              {taxExtremes && result.grossIncome > 0 && (
                <div className="d-flex flex-column gap-2 mt-4 mx-auto" style={{ maxWidth: '520px' }}>
                  <div className="px-3 py-2 rounded-pill bg-success-subtle text-success-emphasis border border-success-subtle small">
                    {taxExtremes.gainMonthly > 0 ? (
                      <>
                        Om du bodde i{' '}
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 align-baseline fw-bold text-success-emphasis text-decoration-underline"
                          title={`Byt till ${formatMunicipality(taxExtremes.lowestTax.municipality)} (${taxExtremes.lowestTax.rate.toFixed(2)}%)`}
                          onClick={() => {
                            setMunicipalityName(taxExtremes.lowestTax.municipality);
                            setParishId(taxExtremes.lowestTax.parish.id);
                          }}
                        >
                          {formatMunicipality(taxExtremes.lowestTax.municipality)}
                        </button>{' '}
                        skulle du få ut <strong>{formatCurrency(taxExtremes.gainMonthly)}</strong> mer per månad.
                      </>
                    ) : (
                      <>
                        Du bor redan i kommunen med lägst skatt (<strong>{formatMunicipality(taxExtremes.lowestTax.municipality)}</strong>).
                      </>
                    )}
                  </div>
                  <div className="px-3 py-2 rounded-pill bg-danger-subtle text-danger-emphasis border border-danger-subtle small">
                    {taxExtremes.lossMonthly > 0 ? (
                      <>
                        Om du bodde i{' '}
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 align-baseline fw-bold text-danger-emphasis text-decoration-underline"
                          title={`Byt till ${formatMunicipality(taxExtremes.highestTax.municipality)} (${taxExtremes.highestTax.rate.toFixed(2)}%)`}
                          onClick={() => {
                            setMunicipalityName(taxExtremes.highestTax.municipality);
                            setParishId(taxExtremes.highestTax.parish.id);
                          }}
                        >
                          {formatMunicipality(taxExtremes.highestTax.municipality)}
                        </button>{' '}
                        skulle du få ut <strong>{formatCurrency(taxExtremes.lossMonthly)}</strong> mindre per månad.
                      </>
                    ) : (
                      <>
                        Du bor redan i kommunen med högst skatt (<strong>{formatMunicipality(taxExtremes.highestTax.municipality)}</strong>).
                      </>
                    )}
                  </div>
                </div>
              )}
            </Card.Body>
          </Card>

          {/* Detailed Table */}
          <Card className="shadow-sm border-0 mb-4">
            <Card.Header className="bg-white border-bottom py-3">
              <h5 className="mb-0 fw-bold">Skattesammanställning</h5>
            </Card.Header>
            <Card.Body>
                <div className="mb-4">
                    <div className="d-flex justify-content-between mb-1 small fw-bold">
                        <span>Netto ({netPercentage.toFixed(1)}%)</span>
                        <span>Skatt ({taxPercentage.toFixed(1)}%)</span>
                    </div>
                    <ProgressBar style={{ height: '10px' }}>
                        <ProgressBar variant="success" now={netPercentage} />
                        <ProgressBar variant="danger" now={taxPercentage} />
                    </ProgressBar>
                </div>
              <Table hover responsive className="mb-0 align-middle">
                <tbody>
                  <tr>
                    <td className="fw-medium">Bruttolön</td>
                    <td className="text-end fw-bold fs-5">{formatCurrency(result.grossIncome)}</td>
                  </tr>
                  <tr>
                    <td>Grundavdrag <span className="badge bg-light text-dark border ms-1">Avdrag</span></td>
                    <td className="text-end text-muted">-{formatCurrency(result.grundavdrag)}</td>
                  </tr>
                  <tr>
                    <td>Jobbskatteavdrag <span className="badge bg-success-subtle text-success border border-success-subtle ms-1">Reduktion</span></td>
                    <td className="text-end text-success fw-medium">+{formatCurrency(result.jobbskatteavdrag)}</td>
                  </tr>
                  
                  {/* Local Taxes */}
                  <tr>
                    <td>Kommunalskatt <span className="text-muted small">({selectedParish.municipalRate.toFixed(2)}%)</span></td>
                    <td className="text-end text-danger">-{formatCurrency(result.municipalTax)}</td>
                  </tr>
                  <tr>
                    <td>Regionskatt <span className="text-muted small">({selectedParish.regionalRate.toFixed(2)}%)</span></td>
                    <td className="text-end text-danger">-{formatCurrency(result.regionalRateAmount)}</td>
                  </tr>
                  <tr>
                    <td>Begravningsavgift <span className="text-muted small">({selectedParish.funeralRate.toFixed(2)}%)</span></td>
                    <td className="text-end text-danger">-{formatCurrency(result.funeralTax)}</td>
                  </tr>
                  {includeChurch && (
                    <tr>
                        <td>Kyrkoavgift <span className="text-muted small">({selectedParish.churchRate.toFixed(2)}%)</span></td>
                        <td className="text-end text-danger">-{formatCurrency(result.churchTax)}</td>
                    </tr>
                  )}
                  
                  {result.stateTax > 0 && (
                    <tr className="table-danger bg-opacity-10">
                      <td className="fw-bold text-danger">Statlig skatt (20%)</td>
                      <td className="text-end text-danger fw-bold">-{formatCurrency(result.stateTax)}</td>
                    </tr>
                  )}

                  <tr className="table-active border-top border-dark">
                    <td className="fw-bold">Total skatt</td>
                    <td className="text-end fw-bold">{formatCurrency(result.totalTax)} ({taxPercentage.toFixed(1)}%)</td>
                  </tr>
                  
                  {/* Comparison Row */}
                  <tr className="text-muted fst-italic small">
                     <td>Jämförelse med skattetabell (ca)</td>
                     <td className="text-end">{formatCurrency(tableComparison)}</td>
                  </tr>
                </tbody>
              </Table>
            </Card.Body>
            <Card.Footer className="bg-light text-muted small p-3">
                <div className="d-flex justify-content-between align-items-center">
                    <span>Arbetsgivaravgift ({(result.employerFee / result.grossIncome * 100).toFixed(2)}%)</span>
                    <span>{formatCurrency(result.employerFee)}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center fw-bold mt-1 text-dark">
                    <span>Total lönekostnad</span>
                    <span>{formatCurrency(result.employerTotalCost)}</span>
                </div>
            </Card.Footer>
          </Card>

          {Number(salary) > LONEVAXLING_SHOW_THRESHOLD && (
            <LonevaxlingCard
              salary={Number(salary)}
              taxYear={taxYear}
              birthYear={Number(birthYear)}
              parish={selectedParish}
              includeChurch={includeChurch}
              baseResult={result}
            />
          )}

          <TaxCharts data={result} />

          <YearComparison
            yearA={compareYear}
            yearB={taxYear}
            onChangeYearA={setCompareYear}
            salaryA={effectiveCompareSalary}
            isCustomSalaryA={compareSalary !== null}
            onChangeSalaryA={(val) => setCompareSalary(val)}
            onResetSalaryA={() => setCompareSalary(null)}
            resultA={compareResult}
            resultB={result}
            parishA={compareParish}
            parishB={selectedParish}
            includeChurch={includeChurch}
            birthYear={Number(birthYear)}
          />

          <div className="mt-4">
            <Accordion flush className="border rounded bg-white shadow-sm">
              <Accordion.Item eventKey="0">
                <Accordion.Header>Visa detaljerad steg-för-steg beräkning</Accordion.Header>
                <Accordion.Body className="bg-light">
                  <div className="p-2 font-monospace small" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    <ul className="list-unstyled mb-0">
                        {result.calculationSteps.map((step, idx) => (
                        <li key={idx} className="mb-2 border-bottom pb-1 border-light-subtle">
                            {step}
                        </li>
                        ))}
                    </ul>
                  </div>
                </Accordion.Body>
              </Accordion.Item>
            </Accordion>
          </div>

        </Col>
      </Row>
    </Container>
  );
}

export default App;