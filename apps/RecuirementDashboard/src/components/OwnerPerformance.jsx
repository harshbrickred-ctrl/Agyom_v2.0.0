import { useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts';

import { IconBar, IconUsers } from './Icons';
import DownloadExcelButton from './DownloadExcelButton';
import InfoTip from './InfoTip';
import './css/OwnerPerformance.css';

const OWNER_SLOT = 150;

function cssVar(name, fallback = '#888') {
  if (typeof window === 'undefined') return fallback;

  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim() || fallback
  );
}

function reduceMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function oneDecimal(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return '0.0';
  return number.toFixed(1);
}

function barLabel(value) {
  return value ? value : '';
}

const TOOLTIP_GAP = 14;
const TOOLTIP_EST_WIDTH = 210;

/**
 * Recharts renders a portalled tooltip but does not position it, so we place
 * it ourselves with `position: fixed` from the hovered bar's coordinate. This
 * keeps it above the horizontally scrolling chart (which would otherwise clip
 * it) and flips it to the left near the right edge of the viewport.
 */
function ChartTooltip({ active, payload, label, coordinate, containerRef }) {
  if (!active || !payload?.length) return null;

  const chart = containerRef?.current?.querySelector('.recharts-wrapper');
  const box = chart?.getBoundingClientRect();
  let style;

  if (box && coordinate) {
    const x = box.left + coordinate.x;
    const y = box.top + coordinate.y;
    const flip = x + TOOLTIP_GAP + TOOLTIP_EST_WIDTH > window.innerWidth - 8;

    style = {
      position: 'fixed',
      top: Math.max(8, y - 48),
      ...(flip
        ? { right: Math.max(8, window.innerWidth - x + TOOLTIP_GAP) }
        : { left: x + TOOLTIP_GAP }),
    };
  }

  return (
    <div className="op-tooltip" style={style}>
      <strong>{label}</strong>

      {payload.map((item) => (
        <div className="op-tooltip-row" key={item.dataKey}>
          <span
            className="op-tooltip-dot"
            style={{ backgroundColor: item.color || item.payload?.fill }}
          />

          <span>{item.name}</span>

          <strong>{item.value ?? 0}</strong>
        </div>
      ))}
    </div>
  );
}

/**
 * Fixed legend rendered outside the horizontally scrolling chart so it is
 * always centred under the card, no matter how wide the packed chart is.
 */
function ChartLegend({ series }) {
  return (
    <ul className="op-legend" aria-label="Chart legend">
      {series.map((item) => (
        <li className="op-legend-item" key={item.key}>
          <span
            className="op-legend-dot"
            style={{ backgroundColor: item.fill }}
          />
          <span>{item.name}</span>
        </li>
      ))}
    </ul>
  );
}

function OwnerComparisonChart({ rows, series, packed = false }) {
  const containerRef = useRef(null);
  const muted = cssVar('--op-muted', '#8490a2');
  const grid = cssVar('--op-grid', '#e8edf3');
  const text = cssVar('--op-heading', '#172033');

  if (!rows.length) {
    return <div className="op-empty">No owner data found.</div>;
  }

  const chartWidth = packed
    ? Math.max(rows.length, 1) * OWNER_SLOT
    : '100%';

  return (
    <div className={`op-chart-scroll ${packed ? 'is-packed' : ''}`}>
      <div
        ref={containerRef}
        className="op-chart-inner"
        style={{
          width: chartWidth,
          minWidth: packed ? '100%' : 0,
        }}
      >
        <ResponsiveContainer width="100%" height={215}>
          <BarChart
            data={rows}
            margin={{ top: 20, right: 8, left: -18, bottom: 4 }}
            barGap={3}
            barCategoryGap="22%"
          >
            <CartesianGrid
              stroke={grid}
              strokeDasharray="3 4"
              vertical={false}
            />

            <XAxis
              dataKey="name"
              tick={{ fill: muted, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              interval={0}
              tickMargin={8}
            />

            <YAxis
              allowDecimals={false}
              tick={{ fill: muted, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={34}
            />

            {/* Portalled to <body> so the scroll container cannot clip it. */}
            <Tooltip
              content={<ChartTooltip containerRef={containerRef} />}
              cursor={{ fill: 'rgba(56, 189, 248, 0.07)' }}
              portal={typeof document !== 'undefined' ? document.body : undefined}
              wrapperStyle={{ zIndex: 1000, outline: 'none', pointerEvents: 'none' }}
              isAnimationActive={false}
            />

            {series.map((item) => (
              <Bar
                key={item.key}
                dataKey={item.key}
                name={item.name}
                fill={item.fill}
                radius={[4, 4, 0, 0]}
                maxBarSize={20}
                isAnimationActive={!reduceMotion()}
              >
                <LabelList
                  dataKey={item.key}
                  position="top"
                  formatter={barLabel}
                  fill={text}
                  fontSize={9}
                />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function OwnerChartCard({
  title,
  subtitle,
  icon,
  info,
  rows,
  positionKey,
  positionLabel,
  thirdKey,
  thirdLabel,
  thirdColorVar,
  filename,
  exportColumns,
  packed = false,
}) {
  // Re-read the CSS colour variables whenever the theme changes.
  const { theme } = useTheme();
  void theme;

  const series = [
    {
      key: positionKey,
      name: positionLabel,
      fill: cssVar('--op-position', '#38bdf8'),
    },
    {
      key: 'candidatesSourced',
      name: 'Candidates sourced',
      fill: cssVar('--op-sourced', '#e0b44a'),
    },
    {
      key: thirdKey,
      name: thirdLabel,
      fill: cssVar(thirdColorVar, '#34d399'),
    },
  ];

  return (
    <section className="op-card op-chart-card">
      <div className="op-card-header">
        <div className="op-card-title-wrap">
          <span className="op-card-icon">{icon}</span>

          <div className="op-card-title-content">
            <h3>{title}</h3>
            <p>{subtitle}</p>
          </div>
        </div>

        <InfoTip inline text={info} />
      </div>

      <div className="op-card-toolbar">
        <span className="op-owner-count">
          {rows.length} {rows.length === 1 ? 'owner' : 'owners'}
        </span>

        <DownloadExcelButton
          filename={filename}
          rows={rows}
          columns={exportColumns}
        />
      </div>

      <OwnerComparisonChart rows={rows} series={series} packed={packed} />

      {rows.length > 0 && <ChartLegend series={series} />}
    </section>
  );
}

function OwnerSummaryTable({ ta, total }) {
  if (!ta.length || !total) {
    return <div className="op-empty">No TA owner data found.</div>;
  }

  return (
    <div className="op-table-scroll">
      <table className="op-table">
        <thead>
          <tr>
            <th>TA Owner</th>
            <th>Requirements</th>
            <th>Positions Assigned</th>
            <th>Candidates Sourced</th>
            <th>Selected</th>
            <th>Sourced / Position</th>
            <th>Open Positions</th>
            <th>Joined</th>
          </tr>
        </thead>

        <tbody>
          {ta.map((row) => (
            <tr key={row.id}>
              <td>
                <span className="op-owner-name">{row.name}</span>
              </td>
              <td>{row.requirements}</td>
              <td>{row.positionsAssigned}</td>
              <td>{row.candidatesSourced}</td>
              <td>{row.selectedCandidates}</td>
              <td>{oneDecimal(row.sourcedPerPosition)}</td>
              <td>{row.openPositions}</td>
              <td>{row.joined}</td>
            </tr>
          ))}
        </tbody>

        <tfoot>
          <tr>
            <td>Total (all owners)</td>
            <td>{total.requirements}</td>
            <td>{total.positionsAssigned}</td>
            <td>{total.candidatesSourced}</td>
            <td>{total.selectedCandidates}</td>
            <td>{oneDecimal(total.sourcedPerPosition)}</td>
            <td>{total.openPositions}</td>
            <td>{total.joined}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default function OwnerPerformance({ data }) {
  const sales = Array.isArray(data?.sales) ? data.sales : [];
  const ta = Array.isArray(data?.ta) ? data.ta : [];
  const total = data?.taTotal;

  const summaryRows =
    ta.length && total
      ? [...ta, { ...total, name: 'Total (all owners)' }]
      : [];

  const salesColumns = [
    { label: 'Sales Owner', key: 'name' },
    { label: 'Positions Raised', key: 'positionsRaised' },
    { label: 'Candidates Sourced', key: 'candidatesSourced' },
    { label: 'Joined', key: 'joinedCandidates' },
  ];

  const taColumns = [
    { label: 'TA Owner', key: 'name' },
    { label: 'Positions Assigned', key: 'positionsAssigned' },
    { label: 'Candidates Sourced', key: 'candidatesSourced' },
    { label: 'Joined', key: 'joined' },
  ];

  const summaryColumns = [
    { label: 'TA Owner', key: 'name' },
    { label: 'Requirements', key: 'requirements' },
    { label: 'Positions Assigned', key: 'positionsAssigned' },
    { label: 'Candidates Sourced', key: 'candidatesSourced' },
    { label: 'Selected', key: 'selectedCandidates' },
    {
      label: 'Sourced per Position',
      value: (row) => oneDecimal(row.sourcedPerPosition),
    },
    { label: 'Open Positions', key: 'openPositions' },
    { label: 'Joined (Closed)', key: 'joined' },
  ];

  return (
    <div className="op-dashboard">
      <div className="op-chart-grid">
        <OwnerChartCard
          title="Sales Owner Performance"
          subtitle="Positions raised vs candidates sourced vs joined"
          icon={<IconBar />}
          info="Every active Sales and Sales Lead owner. Positions raised are seats on requirements they own that are not Cancelled. Candidates sourced are all candidates on those requirements. Joined are candidates on those requirements whose onboarding status is Joined."
          rows={sales}
          positionKey="positionsRaised"
          positionLabel="Positions raised"
          thirdKey="joinedCandidates"
          thirdLabel="Joined candidates"
          thirdColorVar="--op-joined"
          filename="sales-owner-performance"
          exportColumns={salesColumns}
          packed
        />

        <OwnerChartCard
          title="TA Owner Performance"
          subtitle="Positions assigned vs candidates sourced vs joined"
          icon={<IconUsers />}
          info="Every active TA and TA Lead owner. Positions assigned are counted on the primary TA of each requirement (Cancelled requirements excluded). Candidates sourced and joined are credited to the TA who sourced each candidate, or to the primary TA when no sourcer is recorded. Joined are candidates whose onboarding status is Joined."
          rows={ta}
          positionKey="positionsAssigned"
          positionLabel="Positions assigned"
          thirdKey="joined"
          thirdLabel="Joined candidates"
          thirdColorVar="--op-joined"
          filename="ta-owner-chart"
          exportColumns={taColumns}
        />
      </div>

      <section className="op-card op-summary-card">
        <div className="op-card-header">
          <div className="op-card-title-wrap">
            <span className="op-card-icon">
              <IconUsers />
            </span>

            <div className="op-card-title-content">
              <h3>TA Owner Summary</h3>
              <p>Detailed owner-wise performance and fulfilment</p>
            </div>
          </div>

          {/* <InfoTip text="The same TA owners as the chart. Sourced per position is candidates divided by assigned seats. Open positions are unfilled seats on Active and On Hold requirements. Joined is people whose onboarding status is Joined." /> */}
        </div>

        <div className="op-card-toolbar">
          <span className="op-owner-count">
            {ta.length} {ta.length === 1 ? 'TA owner' : 'TA owners'}
          </span>

          <DownloadExcelButton
            filename="ta-owner-performance"
            rows={summaryRows}
            columns={summaryColumns}
          />
        </div>

        <OwnerSummaryTable ta={ta} total={total} />
      </section>
    </div>
  );
}
