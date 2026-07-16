import {
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { STATUS_LABELS, PRIORITY_LABELS } from '@uc/shared';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';

// Chart colours are fixed hexes, not CSS variables: Recharts renders to SVG
// attributes that cannot resolve var() reliably across themes.
// Lagoon → palm → laterite, with mineral greys between. Ordered so adjacent
// categories stay distinguishable rather than cycling through a rainbow.
export const CHART_COLORS = ['#0a5450', '#497a2e', '#c0492b', '#2e8580', '#97c47c', '#e09a7c', '#74827c', '#052624'];

const STATUS_COLORS = {
  SUBMITTED: '#9aa6a0',
  ASSIGNED: '#2e8580',
  IN_PROGRESS: '#0a5450',
  RESOLVED: '#497a2e',
  CLOSED: '#3c4640',
  REJECTED: '#c0492b',
};

const PRIORITY_COLORS = {
  LOW: '#9aa6a0',
  MEDIUM: '#2e8580',
  HIGH: '#e09a7c',
  CRITICAL: '#c0492b',
};

const tooltipStyle = {
  contentStyle: {
    borderRadius: 12,
    border: '1px solid var(--border-subtle)',
    background: 'var(--surface-raised)',
    color: 'var(--text-strong)',
    fontSize: 12,
  },
};

const axisProps = {
  tick: { fontSize: 11, fill: 'var(--text-muted)' },
  stroke: 'var(--border-subtle)',
};

/** Wraps a chart so an empty dataset reads as "no data" instead of a blank box. */
function ChartCard({ title, data, children, height = 260 }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {!data?.length ? (
          <EmptyState title="No data yet" description="This chart fills in as complaints come in." />
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            {children}
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function StatusChart({ data = [] }) {
  const rows = data.map((d) => ({ ...d, label: STATUS_LABELS[d.name] || d.name }));
  return (
    <ChartCard title="Complaints by status" data={rows}>
      <PieChart>
        <Pie data={rows} dataKey="value" nameKey="label" innerRadius={55} outerRadius={90} paddingAngle={2}>
          {rows.map((row) => (
            <Cell key={row.name} fill={STATUS_COLORS[row.name] || '#64748b'} />
          ))}
        </Pie>
        <Tooltip {...tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ChartCard>
  );
}

export function PriorityChart({ data = [] }) {
  const rows = data.map((d) => ({ ...d, label: PRIORITY_LABELS[d.name] || d.name }));
  return (
    <ChartCard title="Priority distribution" data={rows}>
      <BarChart data={rows}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis allowDecimals={false} {...axisProps} />
        <Tooltip {...tooltipStyle} cursor={{ fill: 'var(--surface-muted)' }} />
        <Bar dataKey="value" name="Complaints" radius={[8, 8, 0, 0]}>
          {rows.map((row) => (
            <Cell key={row.name} fill={PRIORITY_COLORS[row.name] || '#2563eb'} />
          ))}
        </Bar>
      </BarChart>
    </ChartCard>
  );
}

export function DepartmentChart({ data = [] }) {
  return (
    <ChartCard title="Complaints by department" data={data} height={300}>
      <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
        <XAxis type="number" allowDecimals={false} {...axisProps} />
        <YAxis type="category" dataKey="name" width={110} {...axisProps} />
        <Tooltip {...tooltipStyle} cursor={{ fill: 'var(--surface-muted)' }} />
        <Bar dataKey="value" name="Complaints" fill="#2563eb" radius={[0, 8, 8, 0]} />
      </BarChart>
    </ChartCard>
  );
}

export function CategoryChart({ data = [] }) {
  return (
    <ChartCard title="Complaints by category" data={data}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" outerRadius={90}>
          {data.map((row, i) => (
            <Cell key={row.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip {...tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ChartCard>
  );
}

export function MonthlyChart({ data = [] }) {
  return (
    <ChartCard title="Monthly complaints" data={data} height={280}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
        <XAxis dataKey="month" {...axisProps} />
        <YAxis allowDecimals={false} {...axisProps} />
        <Tooltip {...tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="total" name="Received" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ChartCard>
  );
}
