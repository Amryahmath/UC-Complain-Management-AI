import {
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { STATUS_LABELS, PRIORITY_LABELS } from '@uc/shared';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';

// Chart colours are fixed hexes, not CSS variables: Recharts renders to SVG
// attributes that cannot resolve var() reliably across themes.
export const CHART_COLORS = ['#2563eb', '#10b981', '#f97316', '#8b5cf6', '#ec4899', '#06b6d4', '#eab308', '#64748b'];

const STATUS_COLORS = {
  SUBMITTED: '#64748b',
  ASSIGNED: '#2563eb',
  IN_PROGRESS: '#f97316',
  RESOLVED: '#10b981',
  CLOSED: '#334155',
  REJECTED: '#ef4444',
};

const PRIORITY_COLORS = {
  LOW: '#64748b',
  MEDIUM: '#2563eb',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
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
