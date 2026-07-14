import { useAuth } from "@/hooks/use-auth";
import {
  useGetMyAccess,
  useGetActiveCycle,
  useListPredictions,
  getGetMyAccessQueryKey,
  getListPredictionsQueryKey,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import type { Prediction } from "@workspace/api-client-react";

function ResultBadge({ result }: { result?: string | null }) {
  if (result === "won") return (
    <span className="text-xs font-semibold text-[#22c55e] bg-[#14532d]/60 px-2 py-0.5 rounded-full">✅ Won</span>
  );
  if (result === "lost") return (
    <span className="text-xs font-semibold text-[#ef4444] bg-[#7f1d1d]/60 px-2 py-0.5 rounded-full">❌ Lost</span>
  );
  return (
    <span className="text-xs font-semibold text-[#888] bg-white/5 px-2 py-0.5 rounded-full">⏳ Pending</span>
  );
}

function PredCard({ pred }: { pred: Prediction }) {
  return (
    <div className="rounded-xl border border-white/8 bg-[#141414] px-4 py-3">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm leading-snug">{pred.match ?? pred.title}</p>
          {pred.categoryName && (
            <p className="text-xs text-[#555] mt-0.5">{pred.categoryName}</p>
          )}
        </div>
        <ResultBadge result={pred.result} />
      </div>
      {(pred.tip || pred.odds) && (
        <div className="flex gap-2 mt-2">
          {pred.tip && (
            <div className="bg-[#0d0d0d] border border-white/8 rounded-lg px-3 py-1.5">
              <p className="text-[10px] text-[#555] uppercase tracking-wider mb-0.5">Tip</p>
              <p className="text-xs font-bold text-white">{pred.tip}</p>
            </div>
          )}
          {pred.odds && (
            <div className="bg-[#0d0d0d] border border-white/8 rounded-lg px-3 py-1.5">
              <p className="text-[10px] text-[#555] uppercase tracking-wider mb-0.5">Odds</p>
              <p className="text-xs font-bold text-[#f5a623]">{pred.odds}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function History() {
  const { user, token } = useAuth();
  const { data: myAccess, isLoading: accessLoading } = useGetMyAccess({ query: { queryKey: getGetMyAccessQueryKey(), enabled: !!token } });
  const { data: activeCycle } = useGetActiveCycle();

  // Fetch all predictions (free + VIP) for the active cycle
  const { data: allPredictions, isLoading: predsLoading } = useListPredictions(
    { cycleId: activeCycle?.id },
    { query: { queryKey: getListPredictionsQueryKey({ cycleId: activeCycle?.id }), enabled: !!activeCycle } }
  );

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <p className="text-4xl mb-4">🔒</p>
        <p className="text-white font-semibold text-lg mb-2">Sign In Required</p>
        <p className="text-[#666] text-sm mb-6">Log in to view your prediction history.</p>
        <Link href="/login" className="bg-[#f5a623] text-black font-semibold px-6 py-2.5 rounded-lg text-sm">Login</Link>
      </div>
    );
  }

  const isLoading = accessLoading || predsLoading;

  // Free predictions — always visible to all users
  const freePredictions = allPredictions?.filter((p: Prediction) => p.isFree) ?? [];

  // VIP predictions — only for categories the user has access to
  const accessibleCategoryIds = new Set((myAccess ?? []).map(a => a.categoryId));
  const vipPredictions = (allPredictions ?? []).filter(
    (p: Prediction) => !p.isFree && accessibleCategoryIds.has(p.categoryId)
  );

  return (
    <div className="flex flex-col">
      {/* Header banner */}
      <div className="mx-4 mt-4 mb-3 rounded-xl bg-gradient-to-r from-[#1a2a4a] to-[#1e3a6e] flex items-center justify-center gap-3 py-4">
        <span className="text-xl">📋</span>
        <span className="text-white font-bold text-lg tracking-widest uppercase">My History</span>
      </div>

      {activeCycle && (
        <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-[#f5a623]/8 border border-[#f5a623]/20 flex items-center gap-2">
          <span className="text-xs">⚡</span>
          <p className="text-xs text-[#f5a623] font-medium">Active cycle: {activeCycle.title}</p>
        </div>
      )}

      {/* VIP Access Summary */}
      <div className="px-4 mt-3 mb-1">
        <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-2">My VIP Access</p>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2].map(i => <div key={i} className="h-14 bg-[#141414] rounded-xl border border-white/8 animate-pulse" />)}
          </div>
        ) : myAccess && myAccess.length > 0 ? (
          <div className="flex flex-col gap-2">
            {myAccess.map((access) => {
              const isCurrent = access.cycleId === activeCycle?.id;
              return (
                <div key={access.id} className={`flex items-center justify-between px-4 py-3 rounded-xl border ${isCurrent ? "border-[#f5a623]/30 bg-[#f5a623]/5" : "border-white/8 bg-[#141414]"}`}>
                  <div>
                    <p className="font-semibold text-white text-sm">{access.categoryName ?? `Category #${access.categoryId}`}</p>
                    <p className="text-xs text-[#555] mt-0.5">{access.cycleTitle ?? `Cycle #${access.cycleId}`}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isCurrent && <span className="text-xs text-[#f5a623] font-semibold bg-[#f5a623]/10 px-2 py-0.5 rounded-full">Active</span>}
                    {isCurrent && (
                      <Link href={`/vip/${access.categoryId}`} className="text-xs font-semibold text-black bg-[#f5a623] px-3 py-1.5 rounded-lg">
                        View
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-white/8 bg-[#141414] px-4 py-6 text-center">
            <p className="text-xl mb-1">👑</p>
            <p className="text-white font-medium text-sm mb-1">No VIP access yet</p>
            <p className="text-[#555] text-xs mb-3">Unlock a category to get started.</p>
            <Link href="/vip" className="text-xs font-semibold text-black bg-[#f5a623] px-4 py-2 rounded-lg">Browse VIP</Link>
          </div>
        )}
      </div>

      {/* VIP Predictions History */}
      {vipPredictions.length > 0 && (
        <div className="px-4 mt-5">
          <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-3">
            👑 VIP Game Results
          </p>
          <div className="flex flex-col gap-2">
            {vipPredictions.map(pred => <PredCard key={pred.id} pred={pred} />)}
          </div>
        </div>
      )}

      {/* Free Predictions History */}
      <div className="px-4 mt-5 mb-2">
        <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-3">
          🆓 Free Game Results
        </p>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <div key={i} className="h-20 bg-[#141414] rounded-xl border border-white/8 animate-pulse" />)}
          </div>
        ) : freePredictions.length > 0 ? (
          <div className="flex flex-col gap-2">
            {freePredictions.map(pred => <PredCard key={pred.id} pred={pred} />)}
          </div>
        ) : (
          <div className="rounded-xl border border-white/8 bg-[#141414] px-4 py-8 text-center">
            <p className="text-xl mb-1">📋</p>
            <p className="text-white font-medium text-sm mb-1">No free game results yet</p>
            <p className="text-[#555] text-xs">Results will appear here once admin confirms them.</p>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-[#555] px-4 py-6">
        Results are confirmed by admin. Contact:{" "}
        <a href="mailto:predictionsmulti@gmail.com" className="text-[#f5a623]">
          predictionsmulti@gmail.com
        </a>
      </p>
    </div>
  );
}
