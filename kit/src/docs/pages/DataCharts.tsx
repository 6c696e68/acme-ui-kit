import { Card } from '../../components/Card';
import { BarChart, BarList, DonutChart, LineChart, Sparkline } from '../../components/Charts';
import { Grid } from '../../components/Primitives';
import { formatCompact, formatCurrency } from '../../lib/format';
import { DocPage, Example, Section } from '../Demo';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REVENUE = [1820000, 1940000, 2210000, 2080000, 2460000, 2730000, 2690000, 2910000, 3180000, 3050000, 3620000, 3940000];
const money = (value: number) => formatCurrency(value);

export function DataCharts() {
  return (
    <DocPage title="Charts" lead="Lines for change, bars for amounts, a ring for a few parts of a whole. Point at a chart, or focus it and use the arrow keys, to read the figures.">
      <Section title="Line" note="One axis, always. A missing value leaves a gap instead of a guess.">
        <Example layout="block" code={`<LineChart label="Revenue by month" categories={months} series={[{ label: 'Revenue', values }]} format={money} area />`}>
          <LineChart label="Revenue by month" categories={MONTHS} series={[{ label: 'Revenue', values: REVENUE }]} format={money} area />
        </Example>
        <Example layout="block">
          <LineChart
            label="Active people by plan"
            categories={MONTHS}
            series={[
              { label: 'Free', values: [420, 460, 510, 540, 600, 640, 700, 730, 790, 850, 910, 980] },
              { label: 'Team', values: [210, 230, 260, null, null, 330, 360, 410, 430, 470, 520, 560] },
              { label: 'Business', values: [80, 84, 92, 110, 118, 126, 140, 155, 171, 190, 204, 226] },
            ]}
          />
        </Example>
      </Section>
      <Section title="Bars" note="Side by side to compare, stacked when the parts add up. Values below zero hang from the line.">
        <Example layout="block" code={`<BarChart stacked label="Orders by channel" categories={months} series={series} />`}>
          <BarChart
            stacked
            label="Orders by channel"
            categories={MONTHS}
            series={[
              { label: 'Web', values: [320, 340, 380, 360, 420, 460, 450, 490, 530, 510, 640, 700] },
              { label: 'App', values: [120, 140, 170, 180, 220, 250, 280, 300, 340, 360, 420, 480] },
              { label: 'Retail', values: [90, 84, 88, 80, 76, 82, 70, 74, 68, 72, 90, 110] },
            ]}
          />
        </Example>
        <Example layout="block">
          <Grid min={280} gap={24}>
            <BarChart
              label="New and returning customers"
              height={200}
              categories={['Q1', 'Q2', 'Q3', 'Q4']}
              series={[
                { label: 'New', values: [140, 180, 210, 260] },
                { label: 'Returning', values: [220, 240, 290, 340] },
              ]}
            />
            <BarChart label="Net seats by month" height={200} categories={MONTHS.slice(0, 6)} series={[{ label: 'Net seats', values: [24, 12, -8, 18, -14, 31] }]} />
          </Grid>
        </Example>
      </Section>
      <Section title="Parts and rankings" note="A ring holds six parts at most; the rest is added up as Other. Long names go in a ranking.">
        <Grid min={300} gap={16}>
          <Card title="Sales by channel">
            <DonutChart
              label="Sales by channel"
              format={formatCompact}
              items={[
                { label: 'Web', value: 5600 },
                { label: 'App', value: 3260 },
                { label: 'Retail', value: 984 },
                { label: 'Wholesale', value: 720 },
              ]}
            />
          </Card>
          <Card title="Top pages">
            <BarList
              label="Top pages"
              items={[
                { label: 'Autumn collection', value: 18240 },
                { label: 'Gift cards', value: 12110 },
                { label: 'Shipping and returns', value: 7420 },
                { label: 'Store locations', value: 3180 },
              ]}
            />
          </Card>
        </Grid>
      </Section>
      <Section title="Sparkline" note="The shape of a trend, without a scale. It never stands alone: the figure is beside it.">
        <Example layout="row">
          <Sparkline label="Orders, rising" values={[4, 6, 5, 8, 9, 8, 12, 14]} tone="positive" />
          <Sparkline label="Refunds, falling" values={[9, 8, 8, 6, 7, 5, 4, 3]} tone="danger" />
          <Sparkline label="Visits, steady" values={[5, 5, 6, 5, 6, 5, 5, 6]} tone="neutral" />
        </Example>
        <Example layout="block">
          <LineChart label="Returns this week" categories={[]} series={[]} />
        </Example>
      </Section>
    </DocPage>
  );
}
