import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Search,
  Filter,
  Monitor,
  Smartphone,
  Tablet,
  ChevronLeft,
  ChevronRight,
  Eye,
  Trash2,
  FileSpreadsheet,
  FileJson,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function exportToCSV(data: Array<Record<string, unknown>>) {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((h) => {
      const val = row[h];
      if (val === null || val === undefined) return "";
      const str = String(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `victims_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportToJSON(data: Array<Record<string, unknown>>) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `victims_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function VictimsPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [deviceFilter, setDeviceFilter] = useState<"" | "desktop" | "mobile" | "tablet">("");
  const [selectedVictim, setSelectedVictim] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, refetch } = trpc.victim.list.useQuery({
    page,
    limit,
    search: search || undefined,
    deviceType: deviceFilter || undefined,
  });

  const { data: victimDetail } = trpc.victim.getById.useQuery(
    { id: selectedVictim! },
    { enabled: selectedVictim !== null }
  );

  const deleteMutation = trpc.victim.delete.useMutation({
    onSuccess: () => refetch(),
  });

  const victims = data?.data || [];
  const totalPages = data?.totalPages || 1;

  const handleExportCSV = () => exportToCSV(victims as Array<Record<string, unknown>>);
  const handleExportJSON = () => exportToJSON(victims as Array<Record<string, unknown>>);

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Victims</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {data?.total?.toLocaleString() || 0} total submissions
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#151B2B] border border-[#2A3350] text-sm text-slate-300 hover:text-white hover:border-[#3A4360] transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              CSV
            </button>
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#151B2B] border border-[#2A3350] text-sm text-slate-300 hover:text-white hover:border-[#3A4360] transition-colors"
            >
              <FileJson className="w-4 h-4" />
              JSON
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="relative flex-1 w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, company..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#151B2B] border border-[#2A3350] text-sm text-slate-300 placeholder:text-slate-600 outline-none focus:border-[#00D4AA]/50 transition-colors"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#151B2B] border border-[#2A3350] text-sm text-slate-400 hover:text-white transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-[#151B2B] border border-[#2A3350]">
            <select
              value={deviceFilter}
              onChange={(e) => { setDeviceFilter(e.target.value as any); setPage(1); }}
              className="px-3 py-1.5 rounded-lg bg-[#0B0F1A] border border-[#2A3350] text-sm text-slate-300 outline-none"
            >
              <option value="">All Devices</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="tablet">Tablet</option>
            </select>
            <button
              onClick={() => { setDeviceFilter(""); setSearch(""); setPage(1); }}
              className="text-xs text-slate-500 hover:text-slate-300"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Table */}
        <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2A3350]">
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">ID</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Email</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Company</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Location</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Device</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Time</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="border-b border-[#2A3350]/50">
                      {[...Array(8)].map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-slate-700 rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : victims.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                      No victims found
                    </td>
                  </tr>
                ) : (
                  victims.map((v) => (
                    <tr key={v.id} className="border-b border-[#2A3350]/50 hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">#{v.id}</td>
                      <td className="px-4 py-3 font-medium">{v.fullName}</td>
                      <td className="px-4 py-3 text-slate-400">{v.email}</td>
                      <td className="px-4 py-3 text-slate-400">{v.company}</td>
                      <td className="px-4 py-3 text-slate-400">{v.cityGeo || v.city}, {v.country}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1.5">
                          {v.deviceType === "desktop" ? <Monitor className="w-3.5 h-3.5 text-slate-500" /> :
                           v.deviceType === "mobile" ? <Smartphone className="w-3.5 h-3.5 text-slate-500" /> :
                           <Tablet className="w-3.5 h-3.5 text-slate-500" />}
                          <span className="text-slate-400 capitalize">{v.deviceType}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">{v.timeOnPage}s</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setSelectedVictim(v.id)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#00D4AA] hover:bg-[#00D4AA]/10 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => { if (confirm("Delete this victim?")) deleteMutation.mutate({ id: v.id }); }}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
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

        {/* Detail Modal */}
        <Dialog open={selectedVictim !== null} onOpenChange={() => setSelectedVictim(null)}>
          <DialogContent className="max-w-2xl bg-[#151B2B] border-[#2A3350] text-[#F1F5F9]">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Victim Details</DialogTitle>
            </DialogHeader>
            {victimDetail && (
              <div className="space-y-4 mt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Full Name</p>
                    <p className="text-sm font-medium">{victimDetail.fullName}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Email</p>
                    <p className="text-sm font-medium">{victimDetail.email}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Phone</p>
                    <p className="text-sm font-medium">{victimDetail.phone}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Company</p>
                    <p className="text-sm font-medium">{victimDetail.company}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">City</p>
                    <p className="text-sm font-medium">{victimDetail.city}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Country</p>
                    <p className="text-sm font-medium">{victimDetail.country}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">IP Address</p>
                    <p className="text-sm font-mono">{victimDetail.ipAddress}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Device</p>
                    <p className="text-sm font-medium capitalize">{victimDetail.deviceType} / {victimDetail.os} / {victimDetail.browser}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Screen</p>
                    <p className="text-sm font-mono">{victimDetail.screenResolution}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Time on Page</p>
                    <p className="text-sm font-medium">{victimDetail.timeOnPage}s</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Scroll Depth</p>
                    <p className="text-sm font-medium">{victimDetail.scrollDepth}%</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5">
                    <p className="text-xs text-slate-500 mb-1">Clicks</p>
                    <p className="text-sm font-medium">{victimDetail.clickCount}</p>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <p className="text-xs text-red-400 font-medium mb-1">Password Hash (SHA-256)</p>
                  <p className="text-xs font-mono text-red-300/70 break-all">{victimDetail.passwordHash}</p>
                </div>
                <div className="p-3 rounded-lg bg-white/5">
                  <p className="text-xs text-slate-500 mb-1">Referer</p>
                  <p className="text-xs text-slate-400 break-all">{victimDetail.referer || "Direct"}</p>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
