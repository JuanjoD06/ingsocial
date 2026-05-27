import { trpc } from "@/providers/trpc";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Users,
  Percent,
  Clock,
  TrendingUp,
  TrendingDown,
  Monitor,
  Smartphone,
  Tablet,
  Eye,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

const CHART_COLORS = ["#00D4AA", "#3B82F6", "#F59E0B", "#8B5CF6", "#EF4444", "#EC4899"];

function KPICard({
  title,
  value,
  change,
  icon: Icon,
  color,
}: {
  title: string;
  value: string | number;
  change?: number;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5 hover:border-[#3A4360] transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center`} style={{ backgroundColor: `${color}20` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        {change !== undefined && (
          <span
            className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
              change >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
            }`}
          >
            {change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(change)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold font-mono">{value}</p>
      <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider">{title}</p>
    </div>
  );
}

export default function Dashboard() {
  const { data: overview, isLoading } = trpc.analytics.overview.useQuery({ period: "7d" });
  const { data: funnel } = trpc.analytics.funnel.useQuery();
  const { data: realtime } = trpc.analytics.realtime.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const { data: victimsData } = trpc.victim.list.useQuery({ limit: 5, page: 1 });

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5 animate-pulse">
                <div className="h-10 w-10 rounded-lg bg-slate-700 mb-3" />
                <div className="h-8 w-24 bg-slate-700 rounded mb-1" />
                <div className="h-4 w-16 bg-slate-700 rounded" />
              </div>
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5 h-80 animate-pulse" />
            <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5 h-80 animate-pulse" />
          </div>
        </div>
      </AdminLayout>
    );
  }

  const kpi = overview?.kpi;
  const deviceData = overview?.deviceBreakdown.map((d) => ({
    name: d.deviceType || "Unknown",
    value: d.count,
  })) || [];

  const dailyData = overview?.dailyTrend.map((d) => ({
    date: d.date.slice(5),
    visits: d.visits,
    submissions: Number(d.submissions),
  })) || [];

  const funnelData = funnel?.stages.map((s) => ({
    name: s.name,
    value: s.count,
    fill: CHART_COLORS[funnel.stages.indexOf(s) % CHART_COLORS.length],
  })) || [];

  const countryData = overview?.topCountries.slice(0, 5).map((c) => ({
    name: c.country || "Unknown",
    value: c.count,
  })) || [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Real-time overview of your phishing simulation campaigns
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total Visits"
            value={kpi?.totalVisits?.toLocaleString() || "0"}
            change={12}
            icon={Eye}
            color="#00D4AA"
          />
          <KPICard
            title="Victims"
            value={kpi?.totalSubmissions?.toLocaleString() || "0"}
            change={8}
            icon={Users}
            color="#3B82F6"
          />
          <KPICard
            title="Conversion Rate"
            value={`${kpi?.conversionRate || 0}%`}
            change={-2}
            icon={Percent}
            color="#F59E0B"
          />
          <KPICard
            title="Avg. Time on Page"
            value={`${kpi?.avgTimeOnPage || 0}s`}
            icon={Clock}
            color="#8B5CF6"
          />
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Daily Trend */}
          <div className="lg:col-span-2 bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Activity Trend (7 Days)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={dailyData}>
                <defs>
                  <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00D4AA" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00D4AA" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorSubs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                <Area type="monotone" dataKey="visits" stroke="#00D4AA" fillOpacity={1} fill="url(#colorVisits)" strokeWidth={2} />
                <Area type="monotone" dataKey="submissions" stroke="#3B82F6" fillOpacity={1} fill="url(#colorSubs)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Device Breakdown */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Device Breakdown</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={deviceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {deviceData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151B2B",
                    border: "1px solid #2A3350",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              {deviceData.map((d, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                  <span className="text-slate-400 capitalize">{d.name}</span>
                  <span className="text-slate-300 font-mono">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Second Row */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Conversion Funnel */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Conversion Funnel</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={funnelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3350" />
                <XAxis type="number" stroke="#64748B" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={11} width={80} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151B2B",
                    border: "1px solid #2A3350",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {funnelData.map((_, i) => (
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
                <XAxis dataKey="name" stroke="#64748B" fontSize={10} angle={-20} textAnchor="end" height={50} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#151B2B",
                    border: "1px solid #2A3350",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="value" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Browser Stats */}
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Top Browsers</h3>
            <div className="space-y-3">
              {overview?.browserBreakdown.map((b, i) => {
                const total = overview.browserBreakdown.reduce((s, x) => s + x.count, 0);
                const pct = total > 0 ? Math.round((b.count / total) * 100) : 0;
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-300">{b.browser || "Unknown"}</span>
                      <span className="text-slate-500 font-mono">{b.count} ({pct}%)</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#2A3350] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              }) || <p className="text-slate-500 text-sm">No data</p>}
            </div>
          </div>
        </div>

        {/* Recent Victims Table */}
        <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2A3350] flex items-center justify-between">
            <h3 className="text-sm font-semibold">Recent Victims</h3>
            <span className="text-xs text-slate-500">Last 5 submissions</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2A3350]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Name</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Email</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Company</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Device</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Time</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody>
                {victimsData?.data.map((v) => (
                  <tr key={v.id} className="border-b border-[#2A3350]/50 hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3 font-medium">{v.fullName}</td>
                    <td className="px-5 py-3 text-slate-400">{v.email}</td>
                    <td className="px-5 py-3 text-slate-400">{v.company}</td>
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-1.5">
                        {v.deviceType === "desktop" ? <Monitor className="w-3.5 h-3.5 text-slate-500" /> :
                         v.deviceType === "mobile" ? <Smartphone className="w-3.5 h-3.5 text-slate-500" /> :
                         <Tablet className="w-3.5 h-3.5 text-slate-500" />}
                        <span className="text-slate-400 capitalize">{v.deviceType}</span>
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-400">{v.timeOnPage}s</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400">
                        Compromised
                      </span>
                    </td>
                  </tr>
                )) || (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      No victims recorded yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Events Stream */}
        {realtime?.recentEvents && realtime.recentEvents.length > 0 && (
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-4">Recent Events</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {realtime.recentEvents.slice(0, 10).map((evt, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/5 text-xs"
                >
                  <span className={`w-2 h-2 rounded-full ${
                    evt.eventType === "submit" ? "bg-red-400" :
                    evt.eventType === "click" ? "bg-blue-400" :
                    evt.eventType === "page_load" ? "bg-emerald-400" :
                    "bg-amber-400"
                  }`} />
                  <span className="text-slate-300 font-mono shrink-0">
                    {new Date(evt.createdAt).toLocaleTimeString()}
                  </span>
                  <span className="text-slate-400 capitalize">{evt.eventType.replace(/_/g, " ")}</span>
                  <span className="text-slate-600 font-mono truncate">{evt.sessionId.slice(0, 20)}...</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
