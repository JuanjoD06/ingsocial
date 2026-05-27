import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Activity,
  MousePointer,
  Keyboard,
  Eye,
  Send,
  LogOut,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

const EVENT_ICONS: Record<string, React.ElementType> = {
  page_load: Eye,
  page_unload: LogOut,
  form_focus: Keyboard,
  field_entry: Keyboard,
  field_blur: Keyboard,
  click: MousePointer,
  scroll: Activity,
  submit: Send,
  submit_error: Activity,
  abandon: LogOut,
  mousemove: MousePointer,
  copy: Activity,
  paste: Activity,
  visibility_change: Eye,
};

const EVENT_COLORS: Record<string, string> = {
  page_load: "#00D4AA",
  page_unload: "#64748B",
  form_focus: "#3B82F6",
  field_entry: "#8B5CF6",
  field_blur: "#8B5CF6",
  click: "#F59E0B",
  scroll: "#EC4899",
  submit: "#EF4444",
  submit_error: "#EF4444",
  abandon: "#F97316",
  mousemove: "#06B6D4",
  copy: "#14B8A6",
  paste: "#14B8A6",
  visibility_change: "#64748B",
};

export default function EventsPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [eventType, setEventType] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);

  const { data, isLoading, refetch } = trpc.tracking.listEvents.useQuery(
    { page, limit, eventType: eventType || undefined },
    { refetchInterval: autoRefresh ? 10000 : false }
  );

  const events = data?.data || [];
  const totalPages = data?.totalPages || 1;

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Events</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {data?.total?.toLocaleString() || 0} total events tracked
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                autoRefresh
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                  : "bg-[#151B2B] border border-[#2A3350] text-slate-400 hover:text-white"
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${autoRefresh ? "animate-spin" : ""}`} />
              {autoRefresh ? "Auto" : "Manual"}
            </button>
            <button
              onClick={() => refetch()}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#151B2B] border border-[#2A3350] text-sm text-slate-400 hover:text-white transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => { setEventType(""); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              eventType === "" ? "bg-[#00D4AA]/20 text-[#00D4AA]" : "bg-[#151B2B] border border-[#2A3350] text-slate-400 hover:text-white"
            }`}
          >
            All
          </button>
          {["page_load", "click", "field_entry", "submit", "scroll", "abandon"].map((type) => (
            <button
              key={type}
              onClick={() => { setEventType(type); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                eventType === type ? "bg-[#00D4AA]/20 text-[#00D4AA]" : "bg-[#151B2B] border border-[#2A3350] text-slate-400 hover:text-white"
              }`}
            >
              {type.replace(/_/g, " ")}
            </button>
          ))}
        </div>

        {/* Event Stream */}
        <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2A3350]">
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Time</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Event</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Session</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Details</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">IP</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [...Array(10)].map((_, i) => (
                    <tr key={i} className="border-b border-[#2A3350]/50">
                      {[...Array(5)].map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-slate-700 rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : events.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                      No events found
                    </td>
                  </tr>
                ) : (
                  events.map((evt) => {
                    const Icon = EVENT_ICONS[evt.eventType] || Activity;
                    const color = EVENT_COLORS[evt.eventType] || "#64748B";
                    const eventData = (evt.eventData as Record<string, unknown>) || {};

                    return (
                      <tr
                        key={evt.id}
                        className="border-b border-[#2A3350]/50 hover:bg-white/5 transition-colors"
                      >
                        <td className="px-4 py-3 text-xs font-mono text-slate-500">
                          {new Date(evt.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-2">
                            <span
                              className="w-6 h-6 rounded-md flex items-center justify-center"
                              style={{ backgroundColor: `${color}20` }}
                            >
                              <Icon className="w-3.5 h-3.5" style={{ color }} />
                            </span>
                            <span className="text-slate-300 capitalize">{evt.eventType.replace(/_/g, " ")}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          {evt.sessionId.slice(0, 16)}...
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400">
                          <span>
                            {eventData.fieldName !== undefined ? `Field: ${String(eventData.fieldName)}` :
                             eventData.x !== undefined ? `x:${Number(eventData.x)}, y:${Number(eventData.y)}` :
                             eventData.depth !== undefined ? `Depth: ${Number(eventData.depth)}%` :
                             eventData.reason !== undefined ? `Reason: ${String(eventData.reason)}` : "-"}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          {evt.ipAddress}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-[#2A3350]">
            <p className="text-xs text-slate-500">
              Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, data?.total || 0)} of {data?.total || 0}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition-colors disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-500 px-2">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition-colors disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
