import React from 'react';
import { Chart } from "react-google-charts";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import type { TaxResult } from '../lib/taxEngine';
import Card from 'react-bootstrap/Card';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';

interface Props {
  data: TaxResult;
}

export const TaxCharts: React.FC<Props> = ({ data }) => {
  // --- Pie Chart Data ---
  const pieData = [
    { name: 'Netto', value: data.netIncome, color: '#28a745' }, // Green
    { name: 'Kommunal', value: data.municipalTax, color: '#17a2b8' }, // Cyan
    { name: 'Region', value: data.regionalRateAmount, color: '#ffc107' }, // Yellow
    { name: 'Begravning', value: data.funeralTax, color: '#6610f2' }, // Purple
  ];

  if (data.churchTax > 0) {
      pieData.push({ name: 'Kyrkoavgift', value: data.churchTax, color: '#fd7e14' }); // Orange
  }

  if (data.stateTax > 0) {
    pieData.push({ name: 'Statlig', value: data.stateTax, color: '#dc3545' }); // Red
  }

  // --- Sankey Data ---
  // Format: [From, To, Weight]
  // We need a header row for Google Charts
  const sankeyData: (string | number)[][] = [
    ['Från', 'Till', 'Belopp (SEK)'],
  ];

  // Level 1: Total Cost -> Fees + Gross
  sankeyData.push(['Total Kostnad', 'Arbetsgivaravgift', Math.round(data.employerFee)]);
  sankeyData.push(['Total Kostnad', 'Bruttolön', Math.round(data.grossIncome)]);

  // Level 2: Gross -> Net + Tax
  sankeyData.push(['Bruttolön', 'Netto', Math.round(data.netIncome)]);
  sankeyData.push(['Bruttolön', 'Skatt', Math.round(data.totalTax)]);

  // Level 3: Tax -> Breakdown
  // Only add if > 0 to avoid empty lines
  if (data.municipalTax > 0) 
    sankeyData.push(['Skatt', 'Kommunal', Math.round(data.municipalTax)]);
  
  if (data.regionalRateAmount > 0)
    sankeyData.push(['Skatt', 'Region', Math.round(data.regionalRateAmount)]);

  if (data.funeralTax > 0)
    sankeyData.push(['Skatt', 'Begravning', Math.round(data.funeralTax)]);

  if (data.churchTax > 0)
    sankeyData.push(['Skatt', 'Kyrkoavgift', Math.round(data.churchTax)]);

  if (data.stateTax > 0)
    sankeyData.push(['Skatt', 'Statlig', Math.round(data.stateTax)]);


  const sankeyOptions = {
    sankey: {
      node: {
        label: { 
            fontName: 'Segoe UI, Roboto, Helvetica, Arial, sans-serif',
            fontSize: 14,
            bold: true,
        },
        nodePadding: 40,
        width: 10,
        colors: ['#6c757d', '#dc3545', '#0d6efd', '#198754', '#ffc107', '#17a2b8', '#fd7e14', '#20c997'], 
      },
      link: {
        colorMode: 'gradient',
      },
    },
    tooltip: { isHtml: true },
  };

  return (
    <div className="mt-4">
      <Row>
        {/* Pie Chart */}
        <Col md={12} lg={6} className="mb-4">
            <Card className="h-100 shadow-sm">
                <Card.Header>Fördelning av din lön</Card.Header>
                <Card.Body style={{ minHeight: '300px' }}>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={pieData}
                                cx="50%"
                                cy="50%"
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                                label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                            >
                                {pieData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <RechartsTooltip formatter={(value: number | undefined) => {
                                if (value === undefined) return '';
                                return new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }).format(value);
                            }} />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </Card.Body>
            </Card>
        </Col>

        {/* Sankey Diagram */}
        <Col md={12} lg={6} className="mb-4">
            <Card className="h-100 shadow-sm">
                <Card.Header>Pengaflöde (Sankey)</Card.Header>
                <Card.Body className="p-0 overflow-hidden">
                   <div style={{ width: '100%', height: '300px', padding: '10px' }}>
                     <Chart
                        chartType="Sankey"
                        width="100%"
                        height="100%"
                        data={sankeyData}
                        options={sankeyOptions}
                      />
                   </div>
                   <div className="text-center pb-2 text-muted small">
                     <small>Visar flödet från total lönekostnad till plånbok.</small>
                   </div>
                </Card.Body>
            </Card>
        </Col>
      </Row>
    </div>
  );
};