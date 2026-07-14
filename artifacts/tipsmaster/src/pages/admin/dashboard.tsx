import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  useGetDashboardStats,
  useListCycles,
  useCreateCycle,
  useCloseCycle,
  useGetActiveCycle,
  useListPredictions,
  useCreatePrediction,
  useSetPredictionResult,
  useSetPredictionVisibility,
  useDeletePrediction,
  useListUsers,
  useBanUser,
  useUnbanUser,
  useDeleteUser,
  useListPayments,
  useGetCategoryStats,
  useListCategories,
  useGrantAccess,
  getListPredictionsQueryKey,
  type PredictionInput,
  type GameCycleInput,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

// ── Icons ──────────────────────────────────────────────────────────
const I = {
  home: "🏠", pred: "⚽", vip: "👑", pay: "💳", users: "👥",
  analytics: "📊", settings: "⚙️", logout: "🚪", plus: "➕",
  eye: "👁", eyeOff: "🙈", won: "✅", lost: "❌", pending: "⏳",
  ban: "🚫", trash: "🗑️", grant: "🔓", revoke: "🔒", shield: "🛡️",
  back: "←",
};

type AdminTab = "overview" | "predictions" | "vip" | "payments" | "users" | "settings";

// ── Helpers ────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub }: { icon: string; label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-[#111] border border-white/8 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl">{icon}</span>
        {sub && <span className="text-xs text-[#f5a623] font-semibold bg-[#f5a623]/10 px-2 py-0.5 rounded-full">{sub}</span>}
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-[#666] mt-1">{label}</p>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-bold text-white mb-4">{children}</h2>;
}

function Badge({ children, color = "gray" }: { children: React.ReactNode; color?: "green" | "red" | "gold" | "gray" }) {
  const cls = {
    green: "bg-green-500/15 text-green-400 border border-green-500/30",
    red: "bg-red-500/15 text-red-400 border border-red-500/30",
    gold: "bg-[#f5a623]/15 text-[#f5a623] border border-[#f5a623]/30",
    gray: "bg-white/5 text-[#888] border border-white/10",
  }[color];
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cls}`}>{children}</span>;
}

// ── Main Component ─────────────────────────────────────────────────
export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user?.isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 py-20 text-center bg-[#080808]">
        <span className="text-5xl mb-4">🛡️</span>
        <h2 className="text-2xl font-bold text-white mb-2">Admin Access Only</h2>
        <p className="text-[#666] mb-6 text-sm">You don't have permission to view this page.</p>
        <Link href="/vip" className="text-sm font-semibold text-black bg-[#f5a623] px-5 py-2.5 rounded-xl">Go Back</Link>
      </div>
    );
  }

  const navItems: { id: AdminTab; icon: string; label: string }[] = [
    { id: "overview", icon: I.home, label: "Overview" },
    { id: "predictions", icon: I.pred, label: "Predictions" },
    { id: "vip", icon: I.vip, label: "VIP Manager" },
    { id: "payments", icon: I.pay, label: "Payments" },
    { id: "users", icon: I.users, label: "Users" },
    { id: "settings", icon: I.settings, label: "Settings" },
  ];

  return (
    <div className="flex min-h-screen bg-[#080808]">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-60 bg-[#0d0d0d] border-r border-white/8 flex flex-col transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 lg:static lg:flex`}>
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/8">
          <div className="w-8 h-8 rounded-lg bg-[#f5a623] flex items-center justify-center text-black text-sm font-bold">🏆</div>
          <div>
            <p className="text-white font-bold text-sm">TipsMaster</p>
            <p className="text-[#555] text-xs">Admin Panel</p>
          </div>
        </div>
        <nav className="flex-1 p-3">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => { setTab(item.id); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors mb-1 ${
                tab === item.id
                  ? "bg-[#f5a623]/10 text-[#f5a623] border border-[#f5a623]/20"
                  : "text-[#666] hover:text-white hover:bg-white/5"
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/8">
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-[#666] hover:text-red-400 hover:bg-red-500/5 transition-colors"
          >
            <span>{I.logout}</span>Logout
          </button>
        </div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="sticky top-0 z-30 bg-[#0a0a0a] border-b border-white/8 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-[#888] hover:text-white p-1">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div>
              <p className="font-semibold text-white text-sm">{navItems.find(n => n.id === tab)?.label}</p>
              <p className="text-xs text-[#555]">{user.email}</p>
            </div>
          </div>
          <Link href="/vip" className="text-xs text-[#666] hover:text-white transition-colors">← Back to site</Link>
        </div>

        {/* Page content */}
        <div className="flex-1 p-4 lg:p-6 overflow-auto">
          {tab === "overview" && <OverviewTab toast={toast} />}
          {tab === "predictions" && <PredictionsTab toast={toast} qc={qc} />}
          {tab === "vip" && <VipTab toast={toast} qc={qc} />}
          {tab === "payments" && <PaymentsTab />}
          {tab === "users" && <UsersTab toast={toast} qc={qc} />}
          {tab === "settings" && <SettingsTab toast={toast} qc={qc} />}
        </div>
      </div>
    </div>
  );
}

// ── Overview Tab ───────────────────────────────────────────────────
function OverviewTab({ toast }: { toast: any }) {
  const { data: stats } = useGetDashboardStats();
  const { data: catStats } = useGetCategoryStats();
  const { data: activeCycle } = useGetActiveCycle();

  return (
    <div className="space-y-6 max-w-5xl">
      {activeCycle && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#f5a623]/8 border border-[#f5a623]/20">
          <span>⚡</span>
          <p className="text-sm text-white">Active Cycle: <span className="text-[#f5a623] font-semibold">{activeCycle.title}</span></p>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon="👥" label="Total Users" value={stats?.totalUsers ?? "—"} />
        <StatCard icon="👑" label="VIP Users" value={stats?.totalVipUsers ?? "—"} />
        <StatCard icon="💰" label="Total Revenue" value={stats?.totalRevenue ? `GH₵${stats.totalRevenue.toLocaleString()}` : "—"} />
        <StatCard icon="⚽" label="Active Predictions" value={stats?.activePredictions ?? "—"} sub="live" />
      </div>

      {catStats && catStats.length > 0 && (
        <div>
          <SectionTitle>Category Performance</SectionTitle>
          <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
            {catStats.map((cs, i) => (
              <div key={cs.categoryId} className={`flex items-center justify-between px-5 py-4 ${i < catStats.length - 1 ? "border-b border-white/5" : ""}`}>
                <p className="text-white font-medium text-sm">{cs.categoryName}</p>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-[#666]">{cs.purchases} purchases</span>
                  <span className="text-sm font-bold text-[#f5a623]">GH₵{cs.revenue.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Predictions Tab ────────────────────────────────────────────────
function PredictionsTab({ toast, qc }: { toast: any; qc: any }) {
  const [showForm, setShowForm] = useState(false);
  const [filterCat, setFilterCat] = useState("");
  const [form, setForm] = useState<Partial<PredictionInput>>({ isFree: false, isPublished: true, isVisible: true });

  const { data: categories } = useListCategories();
  const { data: cycles } = useListCycles();
  const { data: activeCycle } = useGetActiveCycle();
  const { data: predictions, refetch } = useListPredictions(
    { categoryId: filterCat ? parseInt(filterCat) : undefined, cycleId: activeCycle?.id },
    { query: { queryKey: getListPredictionsQueryKey({ categoryId: filterCat ? parseInt(filterCat) : undefined, cycleId: activeCycle?.id }), enabled: true } }
  );
  const { mutateAsync: createPred, isPending: creating } = useCreatePrediction();
  const { mutateAsync: setResult } = useSetPredictionResult();
  const { mutateAsync: setVis } = useSetPredictionVisibility();
  const { mutateAsync: deletePred } = useDeletePrediction();

  const handleCreate = async () => {
    if (!form.title || !form.content || !form.categoryId) {
      toast({ title: "Fill all required fields", variant: "destructive" });
      return;
    }
    try {
      await createPred({
        data: {
          title: form.title,
          content: form.content,
          tip: form.tip,
          odds: form.odds,
          match: form.match,
          categoryId: form.categoryId,
          cycleId: form.cycleId ?? activeCycle?.id ?? null,
          isFree: form.isFree ?? false,
          isVisible: true,
          isPublished: true,
          scheduledAt: form.scheduledAt,
        } as PredictionInput,
      });
      toast({ title: "✅ Prediction added!" });
      setShowForm(false);
      setForm({ isFree: false, isPublished: true, isVisible: true });
      refetch();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this prediction?")) return;
    try {
      await deletePred({ id });
      toast({ title: "Deleted" });
      refetch();
    } catch {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex items-center gap-2">
          <select
            value={filterCat}
            onChange={e => setFilterCat(e.target.value)}
            className="bg-[#111] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories?.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
          </select>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-[#f5a623] text-black font-bold text-sm px-4 py-2.5 rounded-xl"
        >
          <span>➕</span> Add Prediction
        </button>
      </div>

      {showForm && (
        <div className="bg-[#111] border border-white/10 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-white">New Prediction</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Title *" value={form.title ?? ""} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50" />
            <input placeholder="Match (e.g. Man City vs Arsenal)" value={form.match ?? ""} onChange={e => setForm(p => ({ ...p, match: e.target.value }))}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50" />
          </div>
          <textarea placeholder="Content / Analysis *" value={form.content ?? ""} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} rows={3}
            className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50 resize-none" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input placeholder="Tip (e.g. Over 2.5)" value={form.tip ?? ""} onChange={e => setForm(p => ({ ...p, tip: e.target.value }))}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50" />
            <input placeholder="Odds (e.g. 1.85)" value={form.odds ?? ""} onChange={e => setForm(p => ({ ...p, odds: e.target.value }))}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50" />
            <select value={String(form.categoryId ?? "")} onChange={e => setForm(p => ({ ...p, categoryId: parseInt(e.target.value) || undefined }))}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none">
              <option value="">Category *</option>
              {categories?.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
            </select>
            <select value={String(form.cycleId ?? activeCycle?.id ?? "")} onChange={e => setForm(p => ({ ...p, cycleId: parseInt(e.target.value) || undefined }))}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none">
              <option value="">Cycle</option>
              {cycles?.map(c => <option key={c.id} value={String(c.id)}>{c.title}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-[#888]">Type:</span>
            {["VIP", "Free"].map(t => (
              <button key={t} onClick={() => setForm(p => ({ ...p, isFree: t === "Free" }))}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                  (t === "Free") === form.isFree
                    ? "bg-[#f5a623] text-black border-transparent"
                    : "border-white/10 text-[#888] hover:text-white"
                }`}>{t}</button>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={handleCreate} disabled={creating}
              className="bg-[#f5a623] text-black font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-60">
              {creating ? "Adding…" : "Add Prediction"}
            </button>
            <button onClick={() => setShowForm(false)} className="border border-white/10 text-[#888] px-5 py-2.5 rounded-xl text-sm hover:text-white">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
        {!predictions || predictions.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-3xl mb-2">⚽</p>
            <p className="text-[#555] text-sm">No predictions yet</p>
          </div>
        ) : (
          predictions.map((pred, i) => (
            <div key={pred.id} className={`px-5 py-4 flex items-start justify-between gap-3 ${i < predictions.length - 1 ? "border-b border-white/5" : ""}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <p className="text-white font-semibold text-sm">{pred.match ?? pred.title}</p>
                  <Badge color={pred.isFree ? "gray" : "gold"}>{pred.isFree ? "Free" : "VIP"}</Badge>
                  {pred.result === "won" && <Badge color="green">✅ Won</Badge>}
                  {pred.result === "lost" && <Badge color="red">❌ Lost</Badge>}
                  {!pred.result && <Badge color="gray">⏳ Pending</Badge>}
                </div>
                <p className="text-xs text-[#666]">{pred.categoryName} · Tip: <span className="text-[#f5a623]">{pred.tip ?? "—"}</span> · Odds: {pred.odds ?? "—"}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!pred.result && (
                  <>
                    <button onClick={() => setResult({ id: pred.id, data: { result: "won" } }).then(() => refetch())}
                      className="text-xs text-green-400 hover:bg-green-500/10 px-2 py-1 rounded-lg transition-colors">Won</button>
                    <button onClick={() => setResult({ id: pred.id, data: { result: "lost" } }).then(() => refetch())}
                      className="text-xs text-red-400 hover:bg-red-500/10 px-2 py-1 rounded-lg transition-colors">Lost</button>
                  </>
                )}
                <button onClick={() => setVis({ id: pred.id, data: { isVisible: !pred.isVisible } }).then(() => refetch())}
                  className="text-[#555] hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors" title={pred.isVisible ? "Hide" : "Show"}>
                  {pred.isVisible ? "👁" : "🙈"}
                </button>
                <button onClick={() => handleDelete(pred.id)}
                  className="text-[#555] hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/5 transition-colors">🗑️</button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── VIP Manager Tab ─────────────────────────────────────────────────
function VipTab({ toast, qc }: { toast: any; qc: any }) {
  const { data: users } = useListUsers();
  const { data: categories } = useListCategories();
  const { data: activeCycle } = useGetActiveCycle();
  const { mutateAsync: grantAccess } = useGrantAccess();

  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [selectedCats, setSelectedCats] = useState<Set<number>>(new Set());
  const [granting, setGranting] = useState(false);
  const [search, setSearch] = useState("");
  const [userAccesses, setUserAccesses] = useState<any[]>([]);
  const [loadingAccess, setLoadingAccess] = useState(false);

  const filteredUsers = users?.filter(u =>
    !u.isAdmin && (u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
  );

  const loadUserAccess = async (userId: number) => {
    setLoadingAccess(true);
    try {
      const res = await fetch(`/api/access/user/${userId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("tipsmaster_token")}` },
      });
      const data = await res.json();
      setUserAccesses(data);
    } catch {
      setUserAccesses([]);
    } finally {
      setLoadingAccess(false);
    }
  };

  const handleSelectUser = (uid: number) => {
    setSelectedUser(uid);
    setSelectedCats(new Set());
    loadUserAccess(uid);
  };

  const toggleCat = (catId: number) => {
    setSelectedCats(prev => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const handleGrant = async () => {
    if (!selectedUser || selectedCats.size === 0 || !activeCycle) {
      toast({ title: "Select a user, categories, and ensure a cycle is active", variant: "destructive" });
      return;
    }
    setGranting(true);
    let count = 0;
    try {
      for (const catId of selectedCats) {
        try {
          await grantAccess({ data: { userId: selectedUser, categoryId: catId, cycleId: activeCycle.id } });
          count++;
        } catch { /* already granted */ }
      }
      toast({ title: `✅ Granted access to ${count} category${count !== 1 ? "ies" : "y"}` });
      setSelectedCats(new Set());
      loadUserAccess(selectedUser);
      qc.invalidateQueries({ queryKey: ["getMyAccess"] });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setGranting(false);
    }
  };

  const handleRevoke = async (accessId: number) => {
    if (!confirm("Revoke this access?")) return;
    try {
      await fetch(`/api/access/${accessId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("tipsmaster_token")}` },
      });
      toast({ title: "Access revoked" });
      if (selectedUser) loadUserAccess(selectedUser);
      qc.invalidateQueries({ queryKey: ["getMyAccess"] });
    } catch {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      {!activeCycle && (
        <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
          ⚠️ No active game cycle. Create one before granting VIP access.
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        {/* User list */}
        <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/8">
            <input
              placeholder="Search users…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-[#444] focus:outline-none"
            />
          </div>
          <div className="max-h-80 overflow-y-auto">
            {filteredUsers?.map(u => (
              <button
                key={u.id}
                onClick={() => handleSelectUser(u.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 border-b border-white/5 last:border-0 transition-colors text-left ${selectedUser === u.id ? "bg-[#f5a623]/8 border-l-2 border-l-[#f5a623]" : "hover:bg-white/3"}`}
              >
                <div className="w-9 h-9 rounded-full bg-[#1a1a1a] border border-white/10 flex items-center justify-center text-sm font-bold text-[#f5a623] shrink-0">
                  {u.name[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{u.name}</p>
                  <p className="text-[#555] text-xs truncate">{u.email}</p>
                </div>
                {u.country && <span className="text-xs text-[#444]">{u.country}</span>}
              </button>
            ))}
            {filteredUsers?.length === 0 && (
              <p className="text-center text-[#555] text-sm py-8">No users found</p>
            )}
          </div>
        </div>

        {/* Category selector + access */}
        <div className="space-y-3">
          {selectedUser ? (
            <>
              <div className="bg-[#111] border border-white/8 rounded-2xl p-4">
                <p className="text-sm font-semibold text-white mb-3">
                  Grant Categories to <span className="text-[#f5a623]">{users?.find(u => u.id === selectedUser)?.name}</span>
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {categories?.map(cat => {
                    const alreadyGranted = userAccesses.some(a => a.categoryId === cat.id && a.cycleId === activeCycle?.id);
                    const checked = selectedCats.has(cat.id);
                    return (
                      <label key={cat.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${alreadyGranted ? "opacity-50 cursor-not-allowed" : "hover:bg-white/3"}`}>
                        <input
                          type="checkbox"
                          checked={checked || alreadyGranted}
                          disabled={alreadyGranted}
                          onChange={() => !alreadyGranted && toggleCat(cat.id)}
                          className="accent-[#f5a623] w-4 h-4 shrink-0"
                        />
                        <span className="text-lg">{cat.icon}</span>
                        <span className="text-sm text-white flex-1">{cat.name}</span>
                        {alreadyGranted && <span className="text-xs text-green-400">✅ Granted</span>}
                      </label>
                    );
                  })}
                </div>
                <button
                  onClick={handleGrant}
                  disabled={granting || selectedCats.size === 0 || !activeCycle}
                  className="w-full mt-4 bg-[#f5a623] text-black font-bold py-3 rounded-xl text-sm disabled:opacity-50"
                >
                  {granting ? "Granting…" : `Grant ${selectedCats.size} Category${selectedCats.size !== 1 ? "ies" : "y"}`}
                </button>
              </div>

              {/* Current accesses */}
              {userAccesses.length > 0 && (
                <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
                  <p className="text-xs text-[#888] uppercase tracking-wider font-semibold px-4 py-3 border-b border-white/5">Current Access</p>
                  {loadingAccess ? (
                    <p className="text-center text-[#555] text-sm py-4">Loading…</p>
                  ) : (
                    userAccesses.map(a => (
                      <div key={a.id} className="flex items-center justify-between px-4 py-3 border-b border-white/5 last:border-0">
                        <div>
                          <p className="text-sm text-white">{a.categoryName}</p>
                          <p className="text-xs text-[#555]">{a.cycleTitle}</p>
                        </div>
                        <button onClick={() => handleRevoke(a.id)} className="text-xs text-red-400 hover:bg-red-500/10 px-2 py-1 rounded-lg transition-colors">Revoke</button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="bg-[#111] border border-white/8 rounded-2xl p-8 text-center">
              <p className="text-3xl mb-2">👈</p>
              <p className="text-[#555] text-sm">Select a user to manage their VIP access</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Payments Tab ───────────────────────────────────────────────────
function PaymentsTab() {
  const { data: payments } = useListPayments();
  const [search, setSearch] = useState("");

  const filtered = payments?.filter(p =>
    !search || p.reference.toLowerCase().includes(search.toLowerCase()) ||
    p.userEmail?.toLowerCase().includes(search.toLowerCase()) ||
    p.categoryName?.toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = payments?.filter(p => p.status === "success").reduce((s, p) => s + p.amount, 0) ?? 0;

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard icon="💰" label="Total Revenue" value={`GH₵${totalRevenue.toLocaleString()}`} />
        <StatCard icon="✅" label="Successful" value={payments?.filter(p => p.status === "success").length ?? 0} />
        <StatCard icon="⏳" label="Pending" value={payments?.filter(p => p.status === "pending").length ?? 0} />
      </div>

      <input
        placeholder="Search by reference, email, or category…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full bg-[#111] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-[#444] focus:outline-none"
      />

      <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
        {!filtered || filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-3xl mb-2">💳</p>
            <p className="text-[#555] text-sm">No payments yet</p>
          </div>
        ) : (
          filtered.map((p, i) => (
            <div key={p.id} className={`flex items-center justify-between px-5 py-4 gap-3 ${i < filtered.length - 1 ? "border-b border-white/5" : ""}`}>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium">{p.userEmail ?? "Unknown"}</p>
                <p className="text-xs text-[#555] truncate font-mono">{p.reference}</p>
              </div>
              <div className="text-center hidden sm:block">
                <p className="text-xs text-[#666]">{p.categoryName}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-white">{p.currency} {p.amount.toLocaleString()}</p>
                {p.status === "success"
                  ? <Badge color="green">✅ Paid</Badge>
                  : p.status === "pending"
                  ? <Badge color="gray">⏳ Pending</Badge>
                  : <Badge color="red">❌ {p.status}</Badge>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── Users Tab ──────────────────────────────────────────────────────
function UsersTab({ toast, qc }: { toast: any; qc: any }) {
  const { data: users, refetch } = useListUsers();
  const { mutateAsync: ban } = useBanUser();
  const { mutateAsync: unban } = useUnbanUser();
  const { mutateAsync: del } = useDeleteUser();
  const [search, setSearch] = useState("");

  const filtered = users?.filter(u =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleBan = async (id: number, isBanned: boolean) => {
    try {
      if (isBanned) await unban({ id });
      else await ban({ id });
      toast({ title: isBanned ? "User unbanned" : "User banned" });
      refetch();
    } catch {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete user permanently? This cannot be undone.")) return;
    try {
      await del({ id });
      toast({ title: "User deleted" });
      refetch();
    } catch {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon="👥" label="Total Users" value={users?.length ?? 0} />
        <StatCard icon="🚫" label="Banned" value={users?.filter(u => u.isBanned).length ?? 0} />
      </div>

      <input
        placeholder="Search users by name or email…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full bg-[#111] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-[#444] focus:outline-none"
      />

      <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
        {!filtered || filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-3xl mb-2">👥</p>
            <p className="text-[#555] text-sm">No users found</p>
          </div>
        ) : (
          filtered.map((u, i) => (
            <div key={u.id} className={`flex items-center gap-3 px-5 py-4 ${i < filtered.length - 1 ? "border-b border-white/5" : ""}`}>
              <div className="w-10 h-10 rounded-full bg-[#1a1a1a] border border-white/10 flex items-center justify-center text-sm font-bold text-[#f5a623] shrink-0">
                {u.name[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-white text-sm font-medium">{u.name}</p>
                  {u.isAdmin && <Badge color="gold">Admin</Badge>}
                  {u.isBanned && <Badge color="red">Banned</Badge>}
                </div>
                <p className="text-xs text-[#555] truncate">{u.email} · {u.country}</p>
              </div>
              <div className="text-xs text-[#555] hidden sm:block">{new Date(u.createdAt).toLocaleDateString()}</div>
              {!u.isAdmin && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleBan(u.id, u.isBanned)}
                    className={`text-xs px-2 py-1 rounded-lg transition-colors ${u.isBanned ? "text-green-400 hover:bg-green-500/10" : "text-yellow-400 hover:bg-yellow-500/10"}`}
                  >
                    {u.isBanned ? "Unban" : "Ban"}
                  </button>
                  <button onClick={() => handleDelete(u.id)} className="text-[#555] hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/5 transition-colors">🗑️</button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── Settings Tab ───────────────────────────────────────────────────
function SettingsTab({ toast, qc }: { toast: any; qc: any }) {
  const { data: categories, refetch } = useListCategories();
  const [prices, setPrices] = useState<Record<number, { ghs: string; ngn: string }>>({});
  const [saving, setSaving] = useState<number | null>(null);

  const getPrice = (catId: number, field: "ghs" | "ngn", fallback: number) =>
    prices[catId]?.[field] ?? String(fallback);

  const handleSavePrice = async (catId: number) => {
    const p = prices[catId];
    if (!p) return;
    setSaving(catId);
    try {
      const res = await fetch(`/api/categories/${catId}/price`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("tipsmaster_token")}`,
        },
        body: JSON.stringify({ priceGhs: parseFloat(p.ghs), priceNgn: parseFloat(p.ngn) }),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast({ title: "✅ Price updated!" });
      refetch();
      qc.invalidateQueries({ queryKey: ["listCategories"] });
      setPrices(prev => { const n = { ...prev }; delete n[catId]; return n; });
    } catch (e: any) {
      toast({ title: "Error saving price", description: e.message, variant: "destructive" });
    } finally {
      setSaving(null);
    }
  };

  // Paystack URL info
  const domain = window.location.host;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <SectionTitle>💳 VIP Category Prices</SectionTitle>
        <p className="text-xs text-[#666] mb-4">Update prices for each category. Changes apply immediately to new purchases.</p>
        <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
          {categories?.map((cat, i) => (
            <div key={cat.id} className={`px-5 py-4 ${i < (categories.length - 1) ? "border-b border-white/5" : ""}`}>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xl">{cat.icon}</span>
                <p className="text-white font-medium text-sm">{cat.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#666] mb-1 block">🇬🇭 Ghana (GHS)</label>
                  <input
                    type="number"
                    value={getPrice(cat.id, "ghs", cat.priceGhs)}
                    onChange={e => setPrices(prev => ({ ...prev, [cat.id]: { ...prev[cat.id], ghs: e.target.value, ngn: prev[cat.id]?.ngn ?? String(cat.priceNgn) } }))}
                    className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#f5a623]/50"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#666] mb-1 block">🇳🇬 Nigeria (NGN)</label>
                  <input
                    type="number"
                    value={getPrice(cat.id, "ngn", cat.priceNgn)}
                    onChange={e => setPrices(prev => ({ ...prev, [cat.id]: { ...prev[cat.id], ghs: prev[cat.id]?.ghs ?? String(cat.priceGhs), ngn: e.target.value } }))}
                    className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#f5a623]/50"
                  />
                </div>
              </div>
              {prices[cat.id] && (
                <button
                  onClick={() => handleSavePrice(cat.id)}
                  disabled={saving === cat.id}
                  className="mt-3 bg-[#f5a623] text-black font-bold text-xs px-4 py-2 rounded-xl disabled:opacity-60"
                >
                  {saving === cat.id ? "Saving…" : "Save Price"}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <SectionTitle>🔗 Paystack Configuration</SectionTitle>
        <div className="bg-[#111] border border-white/8 rounded-2xl p-5 space-y-4">
          <p className="text-xs text-[#888] leading-relaxed">Add these URLs to your Paystack dashboard under <span className="text-white">Settings → API Keys & Webhooks</span>:</p>
          {[
            { label: "Webhook URL", url: `https://${domain}/api/payments/webhook` },
            { label: "Callback URL", url: `https://${domain}/api/payments/callback` },
          ].map(item => (
            <div key={item.label}>
              <p className="text-xs text-[#666] mb-1">{item.label}</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-[#f5a623] font-mono overflow-x-auto whitespace-nowrap">
                  {item.url}
                </code>
                <button
                  onClick={() => { navigator.clipboard.writeText(item.url); toast({ title: "Copied!" }); }}
                  className="text-xs text-[#888] hover:text-white border border-white/10 px-3 py-2 rounded-xl hover:bg-white/5 transition-colors shrink-0"
                >
                  Copy
                </button>
              </div>
            </div>
          ))}
          <p className="text-xs text-[#555]">Set PAYSTACK_PUBLIC_KEY and PAYSTACK_SECRET_KEY as environment variables in Replit Secrets.</p>
        </div>
      </div>

      <div>
        <SectionTitle>🎮 Game Cycle Management</SectionTitle>
        <CyclesPanel toast={toast} qc={qc} />
      </div>
    </div>
  );
}

// ── Cycles Panel (inline in Settings) ──────────────────────────────
function CyclesPanel({ toast, qc }: { toast: any; qc: any }) {
  const { data: cycles, refetch } = useListCycles();
  const { mutateAsync: createCycle, isPending } = useCreateCycle();
  const { mutateAsync: closeCycle } = useCloseCycle();
  const [form, setForm] = useState({ title: "", startDate: "", endDate: "" });
  const [showForm, setShowForm] = useState(false);

  const handleCreate = async () => {
    if (!form.title || !form.startDate) return;
    try {
      await createCycle({ data: { title: form.title, startDate: form.startDate, endDate: form.endDate || undefined } as GameCycleInput });
      toast({ title: "✅ Cycle created!" });
      setShowForm(false);
      setForm({ title: "", startDate: "", endDate: "" });
      refetch();
      qc.invalidateQueries({ queryKey: ["getActiveCycle"] });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-3">
      <button onClick={() => setShowForm(!showForm)}
        className="flex items-center gap-2 bg-[#f5a623] text-black font-bold text-sm px-4 py-2.5 rounded-xl">
        ➕ New Cycle
      </button>
      {showForm && (
        <div className="bg-[#111] border border-white/10 rounded-2xl p-4 space-y-3">
          <input placeholder="Cycle title (e.g. Day 2 — June 14)" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-[#444] focus:outline-none" />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={form.startDate} onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none" />
            <input type="date" placeholder="End (optional)" value={form.endDate} onChange={e => setForm(p => ({ ...p, endDate: e.target.value }))}
              className="bg-[#0d0d0d] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none" />
          </div>
          <button onClick={handleCreate} disabled={isPending || !form.title || !form.startDate}
            className="bg-[#f5a623] text-black font-bold px-4 py-2.5 rounded-xl text-sm w-full disabled:opacity-60">
            {isPending ? "Creating…" : "Create Cycle"}
          </button>
        </div>
      )}
      <div className="bg-[#111] border border-white/8 rounded-2xl overflow-hidden">
        {cycles?.map((c, i) => (
          <div key={c.id} className={`flex items-center justify-between px-5 py-4 ${i < (cycles.length - 1) ? "border-b border-white/5" : ""}`}>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-white text-sm font-medium">{c.title}</p>
                {c.status === "active" && <Badge color="green">Active</Badge>}
              </div>
              <p className="text-xs text-[#555] mt-0.5">{new Date(c.startDate).toLocaleDateString()} — {c.endDate ? new Date(c.endDate).toLocaleDateString() : "Ongoing"}</p>
            </div>
            {c.status === "active" && (
              <button onClick={() => closeCycle({ id: c.id }).then(() => { refetch(); qc.invalidateQueries({ queryKey: ["getActiveCycle"] }); })}
                className="text-xs text-red-400 hover:bg-red-500/10 px-3 py-1.5 rounded-xl border border-red-500/20 transition-colors">
                Close
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
