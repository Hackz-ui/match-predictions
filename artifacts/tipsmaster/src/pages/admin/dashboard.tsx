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
  useListUsers,
  useListPayments,
  useGetCategoryStats,
  useListCategories,
  type PredictionInput,
  type GameCycleInput,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Users,
  CreditCard,
  TrendingUp,
  Trophy,
  Plus,
  Lock,
  BarChart2,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  EyeOff,
  RefreshCw,
  Shield,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const TABS = ["Overview", "Cycles", "Predictions", "Users", "Payments"] as const;
type Tab = (typeof TABS)[number];

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
}) {
  return (
    <Card className="bg-card border-border/50">
      <CardContent className="p-5 flex items-start gap-4">
        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ResultBadge({ result }: { result?: string | null }) {
  if (!result || result === "pending")
    return (
      <Badge variant="outline" className="gap-1 text-muted-foreground">
        <Clock className="w-3 h-3" />Pending
      </Badge>
    );
  if (result === "won")
    return (
      <Badge className="bg-green-500/20 text-green-400 border-green-500/30 gap-1">
        <CheckCircle className="w-3 h-3" />Won
      </Badge>
    );
  return (
    <Badge className="bg-red-500/20 text-red-400 border-red-500/30 gap-1">
      <XCircle className="w-3 h-3" />Lost
    </Badge>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [predCategoryId, setPredCategoryId] = useState<string>("");
  const [predCycleId, setPredCycleId] = useState<string>("");
  const [newCycleForm, setNewCycleForm] = useState({ title: "", startDate: "", endDate: "" });
  const [newPredForm, setNewPredForm] = useState<Partial<PredictionInput>>({ isFree: false });
  const [cycleDialogOpen, setCycleDialogOpen] = useState(false);
  const [predDialogOpen, setPredDialogOpen] = useState(false);

  const { data: stats } = useGetDashboardStats();
  const { data: cycles, refetch: refetchCycles } = useListCycles();
  const { data: activeCycle } = useGetActiveCycle();
  const { data: categories } = useListCategories();
  const { data: predictions, refetch: refetchPreds } = useListPredictions(
    {
      categoryId: predCategoryId ? parseInt(predCategoryId) : undefined,
      cycleId: predCycleId ? parseInt(predCycleId) : activeCycle?.id,
    },
    { query: { enabled: true } }
  );
  const { data: users } = useListUsers();
  const { data: payments } = useListPayments();
  const { data: catStats } = useGetCategoryStats();

  const { mutateAsync: createCycle, isPending: creatingCycle } = useCreateCycle();
  const { mutateAsync: closeCycle } = useCloseCycle();
  const { mutateAsync: createPrediction, isPending: creatingPred } = useCreatePrediction();
  const { mutateAsync: setResult } = useSetPredictionResult();
  const { mutateAsync: setVisibility } = useSetPredictionVisibility();

  if (!user?.isAdmin) {
    return (
      <div className="container mx-auto px-4 py-20 text-center max-w-lg">
        <Shield className="w-12 h-12 text-primary mx-auto mb-4 opacity-50" />
        <h2 className="text-2xl font-bold text-white mb-2">Admin Access Only</h2>
        <p className="text-muted-foreground mb-6">You don't have permission to view this page.</p>
        <Button asChild><Link href="/">Go Home</Link></Button>
      </div>
    );
  }

  const handleCreateCycle = async () => {
    try {
      await createCycle({
        data: {
          title: newCycleForm.title,
          startDate: newCycleForm.startDate,
          endDate: newCycleForm.endDate || undefined,
        } as GameCycleInput,
      });
      toast({ title: "Cycle created!" });
      setCycleDialogOpen(false);
      setNewCycleForm({ title: "", startDate: "", endDate: "" });
      refetchCycles();
      queryClient.invalidateQueries({ queryKey: ["getActiveCycle"] });
    } catch (err: unknown) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      });
    }
  };

  const handleCloseCycle = async (id: number) => {
    try {
      await closeCycle({ cycleId: id });
      toast({ title: "Cycle closed" });
      refetchCycles();
      queryClient.invalidateQueries({ queryKey: ["getActiveCycle"] });
    } catch (err: unknown) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      });
    }
  };

  const handleCreatePrediction = async () => {
    if (!newPredForm.title || !newPredForm.content || !newPredForm.categoryId) return;
    try {
      await createPrediction({
        data: {
          title: newPredForm.title,
          content: newPredForm.content,
          tip: newPredForm.tip,
          odds: newPredForm.odds,
          match: newPredForm.match,
          categoryId: newPredForm.categoryId,
          cycleId: newPredForm.cycleId ?? activeCycle?.id ?? null,
          isFree: newPredForm.isFree ?? false,
          isVisible: true,
          isPublished: true,
        } as PredictionInput,
      });
      toast({ title: "Prediction added!" });
      setPredDialogOpen(false);
      setNewPredForm({ isFree: false });
      refetchPreds();
    } catch (err: unknown) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      });
    }
  };

  const handleSetResult = async (predId: number, result: "won" | "lost") => {
    try {
      await setResult({ predictionId: predId, data: { result } });
      toast({ title: `Marked as ${result}` });
      refetchPreds();
    } catch {
      toast({ title: "Error setting result", variant: "destructive" });
    }
  };

  const handleToggleVisibility = async (predId: number, isVisible: boolean) => {
    try {
      await setVisibility({ predictionId: predId, data: { isVisible: !isVisible } });
      refetchPreds();
    } catch {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Admin Dashboard</h1>
          <p className="text-muted-foreground text-sm">Logged in as {user.email}</p>
        </div>
        {activeCycle && (
          <Badge className="bg-primary/20 text-primary border-primary/30 text-sm px-3 py-1">
            Active: {activeCycle.title}
          </Badge>
        )}
      </div>

      <div className="flex gap-1 mb-8 bg-card border border-border/50 rounded-lg p-1 w-fit flex-wrap">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === tab
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-white"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? "—"} />
            <StatCard
              icon={CreditCard}
              label="Total Revenue"
              value={stats?.totalRevenue ? `GH₵${stats.totalRevenue.toLocaleString()}` : "—"}
            />
            <StatCard icon={Trophy} label="VIP Users" value={stats?.totalVipUsers ?? "—"} />
            <StatCard icon={TrendingUp} label="Active Predictions" value={stats?.activePredictions ?? "—"} />
          </div>

          {catStats && catStats.length > 0 && (
            <Card className="bg-card border-border/50">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-primary" />Category Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border/50">
                        <TableHead className="text-muted-foreground">Category</TableHead>
                        <TableHead className="text-muted-foreground">Purchases</TableHead>
                        <TableHead className="text-muted-foreground">Revenue</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {catStats.map((cs) => (
                        <TableRow key={cs.categoryId} className="border-border/50">
                          <TableCell className="text-white font-medium">{cs.categoryName}</TableCell>
                          <TableCell className="text-muted-foreground">{cs.purchases}</TableCell>
                          <TableCell className="text-muted-foreground">
                            GH₵{cs.revenue.toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === "Cycles" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-white">Game Cycles</h2>
            <Dialog open={cycleDialogOpen} onOpenChange={setCycleDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="w-4 h-4 mr-1" />New Cycle</Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border">
                <DialogHeader>
                  <DialogTitle className="text-white">Create Game Cycle</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <div>
                    <Label className="text-muted-foreground">Title</Label>
                    <Input
                      className="mt-1"
                      placeholder="e.g. Day 2 — June 14, 2026"
                      value={newCycleForm.title}
                      onChange={(e) => setNewCycleForm((p) => ({ ...p, title: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Start Date</Label>
                    <Input
                      className="mt-1"
                      type="date"
                      value={newCycleForm.startDate}
                      onChange={(e) => setNewCycleForm((p) => ({ ...p, startDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label className="text-muted-foreground">End Date (optional)</Label>
                    <Input
                      className="mt-1"
                      type="date"
                      value={newCycleForm.endDate}
                      onChange={(e) => setNewCycleForm((p) => ({ ...p, endDate: e.target.value }))}
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleCreateCycle}
                    disabled={creatingCycle || !newCycleForm.title || !newCycleForm.startDate}
                  >
                    {creatingCycle ? "Creating..." : "Create Cycle"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-3">
            {cycles?.map((cycle) => (
              <Card key={cycle.id} className={`bg-card border-border/50 ${cycle.isActive ? "border-primary/40" : ""}`}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-white">{cycle.title}</p>
                      {cycle.isActive && (
                        <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">Active</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(cycle.startDate).toLocaleDateString()} —{" "}
                      {cycle.endDate ? new Date(cycle.endDate).toLocaleDateString() : "Ongoing"}
                    </p>
                  </div>
                  {cycle.isActive && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-destructive/50 text-destructive hover:bg-destructive/10"
                      onClick={() => handleCloseCycle(cycle.id)}
                    >
                      <Lock className="w-3 h-3 mr-1" />Close
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === "Predictions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex gap-2 flex-wrap">
              <Select value={predCategoryId} onValueChange={setPredCategoryId}>
                <SelectTrigger className="w-44 bg-card border-border/50">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All categories</SelectItem>
                  {categories?.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={predCycleId} onValueChange={setPredCycleId}>
                <SelectTrigger className="w-44 bg-card border-border/50">
                  <SelectValue placeholder="Active cycle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Active cycle</SelectItem>
                  {cycles?.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" variant="ghost" onClick={() => refetchPreds()}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>

            <Dialog open={predDialogOpen} onOpenChange={setPredDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="w-4 h-4 mr-1" />Add Prediction</Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border max-w-lg max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-white">Add Prediction</DialogTitle>
                </DialogHeader>
                <div className="space-y-3 pt-2">
                  <div>
                    <Label className="text-muted-foreground">Title *</Label>
                    <Input
                      className="mt-1"
                      placeholder="e.g. Saturday Premier League Tips"
                      value={newPredForm.title ?? ""}
                      onChange={(e) => setNewPredForm((p) => ({ ...p, title: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Description / Content *</Label>
                    <Textarea
                      className="mt-1"
                      placeholder="Full prediction details and analysis..."
                      value={newPredForm.content ?? ""}
                      onChange={(e) => setNewPredForm((p) => ({ ...p, content: e.target.value }))}
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-muted-foreground">Category *</Label>
                      <Select
                        value={String(newPredForm.categoryId ?? "")}
                        onValueChange={(v) => setNewPredForm((p) => ({ ...p, categoryId: parseInt(v) }))}
                      >
                        <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          {categories?.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Cycle</Label>
                      <Select
                        value={String(newPredForm.cycleId ?? activeCycle?.id ?? "")}
                        onValueChange={(v) => setNewPredForm((p) => ({ ...p, cycleId: parseInt(v) }))}
                      >
                        <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>
                          {cycles?.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>{c.title}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Match</Label>
                    <Input
                      className="mt-1"
                      placeholder="e.g. Man City vs Arsenal"
                      value={newPredForm.match ?? ""}
                      onChange={(e) => setNewPredForm((p) => ({ ...p, match: e.target.value }))}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-muted-foreground">Tip</Label>
                      <Input
                        className="mt-1"
                        placeholder="e.g. Over 2.5"
                        value={newPredForm.tip ?? ""}
                        onChange={(e) => setNewPredForm((p) => ({ ...p, tip: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Odds</Label>
                      <Input
                        className="mt-1"
                        placeholder="e.g. 1.85"
                        value={newPredForm.odds ?? ""}
                        onChange={(e) => setNewPredForm((p) => ({ ...p, odds: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Scheduled At</Label>
                    <Input
                      className="mt-1"
                      type="datetime-local"
                      value={newPredForm.scheduledAt ?? ""}
                      onChange={(e) => setNewPredForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <Label className="text-muted-foreground">Type:</Label>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={!newPredForm.isFree ? "default" : "outline"}
                        onClick={() => setNewPredForm((p) => ({ ...p, isFree: false }))}
                      >
                        VIP
                      </Button>
                      <Button
                        size="sm"
                        variant={newPredForm.isFree ? "default" : "outline"}
                        onClick={() => setNewPredForm((p) => ({ ...p, isFree: true }))}
                      >
                        Free
                      </Button>
                    </div>
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleCreatePrediction}
                    disabled={creatingPred || !newPredForm.title || !newPredForm.content || !newPredForm.categoryId}
                  >
                    {creatingPred ? "Adding..." : "Add Prediction"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead className="text-muted-foreground">Title / Match</TableHead>
                  <TableHead className="text-muted-foreground">Tip</TableHead>
                  <TableHead className="text-muted-foreground">Odds</TableHead>
                  <TableHead className="text-muted-foreground">Type</TableHead>
                  <TableHead className="text-muted-foreground">Result</TableHead>
                  <TableHead className="text-muted-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!predictions || predictions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      No predictions found
                    </TableCell>
                  </TableRow>
                ) : (
                  predictions.map((pred) => (
                    <TableRow key={pred.id} className="border-border/50">
                      <TableCell>
                        <p className="text-white font-medium text-sm">{pred.match ?? pred.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{pred.title}</p>
                      </TableCell>
                      <TableCell className="text-primary font-medium">{pred.tip ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{pred.odds ?? "—"}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={!pred.isFree ? "text-primary border-primary/30" : "text-muted-foreground"}
                        >
                          {pred.isFree ? "Free" : "VIP"}
                        </Badge>
                      </TableCell>
                      <TableCell><ResultBadge result={pred.result} /></TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {!pred.result && (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs text-green-400 hover:bg-green-500/10"
                                onClick={() => handleSetResult(pred.id, "won")}
                              >
                                Won
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs text-red-400 hover:bg-red-500/10"
                                onClick={() => handleSetResult(pred.id, "lost")}
                              >
                                Lost
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            onClick={() => handleToggleVisibility(pred.id, pred.isVisible)}
                          >
                            {pred.isVisible
                              ? <Eye className="w-3 h-3" />
                              : <EyeOff className="w-3 h-3 text-muted-foreground" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {activeTab === "Users" && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50">
                <TableHead className="text-muted-foreground">Name</TableHead>
                <TableHead className="text-muted-foreground">Email</TableHead>
                <TableHead className="text-muted-foreground">Country</TableHead>
                <TableHead className="text-muted-foreground">Role</TableHead>
                <TableHead className="text-muted-foreground">Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!users || users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No users yet
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id} className="border-border/50">
                    <TableCell className="text-white font-medium">{u.name}</TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell className="text-muted-foreground">{u.country ?? "—"}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={u.isAdmin ? "text-primary border-primary/30" : "text-muted-foreground border-border/50"}
                      >
                        {u.isAdmin ? "Admin" : "User"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {activeTab === "Payments" && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50">
                <TableHead className="text-muted-foreground">Reference</TableHead>
                <TableHead className="text-muted-foreground">User</TableHead>
                <TableHead className="text-muted-foreground">Category</TableHead>
                <TableHead className="text-muted-foreground">Amount</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-muted-foreground">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!payments || payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    No payments yet
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((p) => (
                  <TableRow key={p.id} className="border-border/50">
                    <TableCell className="text-muted-foreground font-mono text-xs">{p.reference}</TableCell>
                    <TableCell className="text-white">{p.userEmail}</TableCell>
                    <TableCell className="text-muted-foreground">{p.categoryName}</TableCell>
                    <TableCell className="text-white font-medium">
                      {p.currency} {p.amount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {p.status === "success" ? (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Paid</Badge>
                      ) : p.status === "pending" ? (
                        <Badge variant="outline" className="text-muted-foreground">Pending</Badge>
                      ) : (
                        <Badge className="bg-red-500/20 text-red-400 border-red-500/30">{p.status}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(p.createdAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
