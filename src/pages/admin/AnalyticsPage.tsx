import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  Clock,
  MousePointer,
  ArrowDown,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";

const CHART_COLORS = ["#00D4AA", "#3B82F6", "#F59E0B", "#8B5CF6", "#EF4444", "#EC4899"];

const PERIODS = [
  { value: "24h", label: "24H" },
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
];

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<"24h" | "7d" | "30d" | "90d">("7d");

  const { data: overview, isLoading } = trpc.analytics.overview.useQuery({ period });
  trpc.analytics.funnel.useQuery();
  const { data: heatmap } = trpc.tracking.getHeatmap.useQuery();

  const deviceData = overview?.deviceBreakdown.map((d) => ({
    name: d.deviceType || "Unknown",
    value: d.count,
  })) || [];

  const browserData = overview?.browserBreakdown.map((b) => ({
    name: b.browser || "Unknown",
    value: b.count,
  })) || [];

  const hourlyData = overview?.hourlyActivity.map((h) => ({
    hour: `${h.hour}:00`,
    events: h.count,
  })) || [];

  const dailyData = overview?.dailyTrend.map((d) => ({
    date: d.date.slice(5),
    visits: d.visits,
    submissions: Number(d.submissions),
  })) || [];

  const countryData = overview?.topCountries.slice(0, 8).map((c) => ({
    name: c.country || "Unknown",
    value: c.count,
  })) || [];

  const fieldStats = overview?.fieldEntryStats.map((f) => ({
    metric: f.eventType.replace(/_/g, " "),
    count: f.count,
  })) || [];

  // Heatmap data processing
  const heatmapPoints = heatmap?.map((h) => ({
    x: Math.round((h.x / (h.viewportWidth || 1920)) * 100),
    y: Math.round((h.y / (h.viewportHeight || 1080)) * 100),
  })) || [];

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Analytics</h1>
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5 h-64 animate-pulse" />
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Analytics</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Detailed analysis of campaign performance
            </p>
          </div>
          <div className="flex items-center gap-1 bg-[#151B2B] border border-[#2A3350] rounded-lg p-1">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value as any)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  period === p.value
                    ? "bg-[#00D4AA]/20 text-[#00D4AA]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Avg Session", value: `${overview?.kpi.avgTimeOnPage || 0}s`, icon: Clock, color: "#00D4AA" },
            { label: "Avg Scroll", value: `${overview?.kpi.avgScrollDepth || 0}%`, icon: ArrowDown, color: "#3B82F6" },
            { label: "Avg Clicks", value: overview?.kpi.avgClicks || 0, icon: MousePointer, color: "#F59E0B" },
            { label: "Countries", value: overview?.topCountries.length || 0, icon: Globe, color: "#8B5CF6" },
          ].map((stat, i) => (
            <div key={i} className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
                <span className="text-xs text-slate-500">{stat.label}</span>
              </div>
              <p className="text-xl font-bold font-mono">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid lg:grid-cols-2 gap-4">
          {/* Conversion Trend */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Visits vs Submissions</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3350" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151B2B",
                    border: "1px solid #2A3350",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Line type="monotone" dataKey="visits" stroke="#00D4AA" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="submissions" stroke="#3B82F6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Hourly Activity */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Hourly Activity</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3350" />
                <XAxis dataKey="hour" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151B2B",
                    border: "1px solid #2A3350",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="events" fill="#00D4AA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Device Breakdown */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Devices</h3>
            <div className="flex items-center">
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie data={deviceData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={4} dataKey="value">
                    {deviceData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "#151B2B", border: "1px solid #2A3350", borderRadius: "8px", fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-3">
                {deviceData.map((d, i) => (
                  <div key={i} className="flex items-center gap-2">
                    {d.name === "desktop" ? <Monitor className="w-4 h-4 text-slate-500" /> :
                     d.name === "mobile" ? <Smartphone className="w-4 h-4 text-slate-500" /> :
                     <Tablet className="w-4 h-4 text-slate-500" />}
                    <span className="text-xs text-slate-400 capitalize w-14">{d.name}</span>
                    <div className="flex-1 h-1.5 bg-[#2A3350] rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (d.value / (deviceData.reduce((s, x) => s + x.value, 0) || 1)) * 100)}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    </div>
                    <span className="text-xs font-mono text-slate-500">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Browser Distribution */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Browsers</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={browserData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3350" />
                <XAxis type="number" stroke="#64748B" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={11} width={70} />
                <Tooltip contentStyle={{ backgroundColor: "#151B2B", border: "1px solid #2A3350", borderRadius: "8px", fontSize: "12px" }} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {browserData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Countries */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Top Countries</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={countryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3350" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={9} angle={-30} textAnchor="end" height={50} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: "#151B2B", border: "1px solid #2A3350", borderRadius: "8px", fontSize: "12px" }} />
                <Bar dataKey="value" fill="#00D4AA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Field Stats Radar */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Event Distribution</h3>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={fieldStats}>
                <PolarGrid stroke="#2A3350" />
                <PolarAngleAxis dataKey="metric" stroke="#94A3B8" fontSize={9} />
                <PolarRadiusAxis stroke="#64748B" fontSize={9} />
                <Radar name="Events" dataKey="count" stroke="#00D4AA" fill="#00D4AA" fillOpacity={0.3} strokeWidth={2} />
                <Tooltip contentStyle={{ backgroundColor: "#151B2B", border: "1px solid #2A3350", borderRadius: "8px", fontSize: "12px" }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heatmap */}
        {heatmapPoints.length > 0 && (
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Click Heatmap</h3>
            <div className="relative w-full aspect-[16/9] bg-[#0B0F1A] rounded-lg overflow-hidden border border-[#2A3350]">
              <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
                <defs>
                  <radialGradient id="heatGradient">
                    <stop offset="0%" stopColor="#EF4444" stopOpacity={0.8} />
                    <stop offset="50%" stopColor="#F59E0B" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#00D4AA" stopOpacity={0.2} />
                  </radialGradient>
                </defs>
                {/* Grid lines */}
                {[20, 40, 60, 80].map((n) => (
                  <g key={n}>
                    <line x1={n} y1="0" x2={n} y2="100" stroke="#2A3350" strokeWidth="0.2" />
                    <line x1="0" y1={n} x2="100" y2={n} stroke="#2A3350" strokeWidth="0.2" />
                  </g>
                ))}
                {/* Heatmap circles */}
                {heatmapPoints.map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r="2.5"
                    fill="url(#heatGradient)"
                    opacity={0.6}
                  />
                ))}
              </svg>
              <div className="absolute bottom-2 right-2 flex items-center gap-2 text-[10px] text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Low
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> Med
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500" /> High
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
