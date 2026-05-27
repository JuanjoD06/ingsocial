import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Plus,
  Play,
  Pause,
  Trash2,
  Eye,
  Target,
  Users,
  Percent,
  Calendar,
  CheckCircle,
  Clock,
  X,
} from "lucide-react";

const STATUS_CONFIG = {
  active: { color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", icon: CheckCircle },
  paused: { color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", icon: Pause },
  draft: { color: "text-slate-400", bg: "bg-slate-500/10", border: "border-slate-500/20", icon: Clock },
  completed: { color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20", icon: CheckCircle },
};

export default function CampaignsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    landingPageTitle: "",
    landingPageSubtitle: "",
    status: "draft" as "active" | "paused" | "draft" | "completed",
  });

  const { data, isLoading, refetch } = trpc.campaign.list.useQuery();
  const { data: detail } = trpc.campaign.getById.useQuery(
    { id: detailId! },
    { enabled: detailId !== null }
  );

  const createMutation = trpc.campaign.create.useMutation({
    onSuccess: () => { refetch(); setShowCreate(false); setForm({ name: "", description: "", landingPageTitle: "", landingPageSubtitle: "", status: "draft" }); },
  });

  const updateMutation = trpc.campaign.update.useMutation({ onSuccess: () => refetch() });
  const deleteMutation = trpc.campaign.delete.useMutation({ onSuccess: () => refetch() });

  const campaignsList = data?.data || [];

  return (
    <AdminLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Campaigns</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage your phishing simulation campaigns
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00D4AA] text-[#0B0F1A] font-medium text-sm hover:bg-[#00D4AA]/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Campaign
          </button>
        </div>

        {/* Campaigns Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5 animate-pulse">
                <div className="h-5 w-32 bg-slate-700 rounded mb-3" />
                <div className="h-4 w-full bg-slate-700 rounded mb-4" />
                <div className="h-8 w-20 bg-slate-700 rounded" />
              </div>
            ))}
          </div>
        ) : campaignsList.length === 0 ? (
          <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-12 text-center">
            <Target className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-500">No campaigns yet. Create your first campaign.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {campaignsList.map((campaign) => {
              const status = STATUS_CONFIG[campaign.status];
              const StatusIcon = status.icon;

              return (
                <div
                  key={campaign.id}
                  className="bg-[#151B2B] border border-[#2A3350] rounded-xl p-5 hover:border-[#3A4360] transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-base">{campaign.name}</h3>
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${status.bg} ${status.color} ${status.border} border`}>
                      <StatusIcon className="w-3 h-3" />
                      {campaign.status}
                    </span>
                  </div>

                  <p className="text-sm text-slate-400 mb-4 line-clamp-2">{campaign.description}</p>

                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="text-center p-2 rounded-lg bg-white/5">
                      <p className="text-lg font-bold font-mono">{campaign.stats?.visits || 0}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Visits</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-white/5">
                      <p className="text-lg font-bold font-mono">{campaign.stats?.submissions || 0}</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Victims</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-white/5">
                      <p className="text-lg font-bold font-mono">{campaign.stats?.conversionRate || 0}%</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Rate</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
                    <Calendar className="w-3.5 h-3.5" />
                    {campaign.startDate ? new Date(campaign.startDate).toLocaleDateString() : "-"} - {campaign.endDate ? new Date(campaign.endDate).toLocaleDateString() : "-"}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setDetailId(campaign.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 text-xs text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Details
                    </button>
                    {campaign.status === "active" ? (
                      <button
                        onClick={() => updateMutation.mutate({ id: campaign.id, status: "paused" })}
                        className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors"
                      >
                        <Pause className="w-3.5 h-3.5" />
                      </button>
                    ) : campaign.status === "paused" ? (
                      <button
                        onClick={() => updateMutation.mutate({ id: campaign.id, status: "active" })}
                        className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                    <button
                      onClick={() => { if (confirm("Delete this campaign?")) deleteMutation.mutate({ id: campaign.id }); }}
                      className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create Modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl w-full max-w-lg mx-4 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A3350]">
                <h3 className="font-bold">Create Campaign</h3>
                <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F1A] border border-[#2A3350] text-sm text-slate-300 outline-none focus:border-[#00D4AA]/50"
                    placeholder="Campaign name"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F1A] border border-[#2A3350] text-sm text-slate-300 outline-none focus:border-[#00D4AA]/50 resize-none h-20"
                    placeholder="Campaign description"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Landing Page Title</label>
                  <input
                    type="text"
                    value={form.landingPageTitle}
                    onChange={(e) => setForm((p) => ({ ...p, landingPageTitle: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F1A] border border-[#2A3350] text-sm text-slate-300 outline-none focus:border-[#00D4AA]/50"
                    placeholder="Title shown on landing page"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as any }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F1A] border border-[#2A3350] text-sm text-slate-300 outline-none focus:border-[#00D4AA]/50"
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                  </select>
                </div>
                <button
                  onClick={() => {
                    if (!form.name) return;
                    createMutation.mutate(form);
                  }}
                  disabled={createMutation.isPending || !form.name}
                  className="w-full py-2.5 rounded-lg bg-[#00D4AA] text-[#0B0F1A] font-medium text-sm hover:bg-[#00D4AA]/90 transition-colors disabled:opacity-50"
                >
                  {createMutation.isPending ? "Creating..." : "Create Campaign"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Detail Modal */}
        {detailId && detail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-[#151B2B] border border-[#2A3350] rounded-xl w-full max-w-2xl mx-4 overflow-hidden max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A3350]">
                <h3 className="font-bold text-lg">{detail.name}</h3>
                <button onClick={() => setDetailId(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <p className="text-sm text-slate-400">{detail.description}</p>

                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-white/5 text-center">
                    <Target className="w-6 h-6 text-[#00D4AA] mx-auto mb-2" />
                    <p className="text-2xl font-bold font-mono">{detail.stats?.visits || 0}</p>
                    <p className="text-xs text-slate-500">Total Visits</p>
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 text-center">
                    <Users className="w-6 h-6 text-[#3B82F6] mx-auto mb-2" />
                    <p className="text-2xl font-bold font-mono">{detail.stats?.submissions || 0}</p>
                    <p className="text-xs text-slate-500">Victims</p>
                  </div>
                  <div className="p-4 rounded-xl bg-white/5 text-center">
                    <Percent className="w-6 h-6 text-[#F59E0B] mx-auto mb-2" />
                    <p className="text-2xl font-bold font-mono">{detail.stats?.conversionRate}%</p>
                    <p className="text-xs text-slate-500">Conversion</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white/5">
                  <h4 className="text-sm font-semibold mb-3">Device Breakdown</h4>
                  <div className="space-y-2">
                    {detail.stats?.deviceBreakdown?.map((d, i) => {
                      const total = detail.stats?.deviceBreakdown?.reduce((s, x) => s + x.count, 0) || 1;
                      const pct = Math.round((d.count / total) * 100);
                      return (
                        <div key={i} className="flex items-center gap-3">
                          <span className="text-xs text-slate-400 w-16 capitalize">{d.deviceType || "Unknown"}</span>
                          <div className="flex-1 h-2 bg-[#2A3350] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                            />
                          </div>
                          <span className="text-xs font-mono text-slate-500">{d.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{detail.startDate ? new Date(detail.startDate).toLocaleDateString() : "-"} to {detail.endDate ? new Date(detail.endDate).toLocaleDateString() : "-"}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

const CHART_COLORS = ["#00D4AA", "#3B82F6", "#F59E0B", "#8B5CF6", "#EF4444", "#EC4899"];
