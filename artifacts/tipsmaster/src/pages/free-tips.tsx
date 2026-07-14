import { useGetActiveCycle, useListPredictions, getListPredictionsQueryKey, type Prediction } from "@workspace/api-client-react";
import { format } from "date-fns";

export default function FreeTips() {
  const { data: activeCycle, isLoading: isCycleLoading } = useGetActiveCycle();
  const { data: predictions, isLoading: isPredictionsLoading } = useListPredictions(
    undefined,
    { query: { queryKey: getListPredictionsQueryKey(), enabled: !!activeCycle?.id } }
  );

  const freePredictions = predictions?.filter((p: Prediction) => p.isFree) ?? [];
  const isLoading = isCycleLoading || isPredictionsLoading;

  return (
    <div className="flex flex-col">
      <div className="mx-4 mt-4 mb-3 rounded-xl bg-gradient-to-r from-[#1a4731] to-[#166534] flex items-center justify-center gap-3 py-4">
        <span className="text-xl">⚡</span>
        <span className="text-white font-bold text-lg tracking-widest uppercase">Free Tips</span>
      </div>

      <div className="mx-4 mb-3 rounded-lg border border-white/10 bg-[#141414] px-4 py-3 text-center text-sm">
        {activeCycle
          ? <span className="text-[#a0a0a0]">Active: <span className="text-white font-medium">{activeCycle.title}</span></span>
          : <span className="text-[#888]">No active game cycle — check back soon</span>}
      </div>

      {isLoading ? (
        <div className="flex flex-col px-4 gap-3 mt-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-xl bg-[#141414] border border-white/8 h-28 animate-pulse" />
          ))}
        </div>
      ) : freePredictions.length > 0 ? (
        <div className="flex flex-col">
          {freePredictions.map((pred: Prediction) => (
            <FreePredictionRow key={pred.id} pred={pred} />
          ))}
        </div>
      ) : (
        <div className="mx-4 mt-4 rounded-xl border border-white/10 bg-[#141414] px-6 py-10 text-center">
          <p className="text-2xl mb-2">⏳</p>
          <p className="text-white font-semibold mb-1">No Free Tips Yet</p>
          <p className="text-[#666] text-sm">Our analysts are preparing today's free picks. Check back soon.</p>
        </div>
      )}

      <p className="text-center text-xs text-[#555] px-4 py-6">
        Predictions are for informational purposes only. Bet responsibly.
      </p>
    </div>
  );
}

function ResultBadge({ result }: { result?: string | null }) {
  if (result === "won") return <span className="text-xs font-semibold text-[#22c55e] bg-[#14532d]/60 px-2 py-0.5 rounded-full">✅ Won</span>;
  if (result === "lost") return <span className="text-xs font-semibold text-[#ef4444] bg-[#7f1d1d]/60 px-2 py-0.5 rounded-full">❌ Lost</span>;
  return <span className="text-xs font-semibold text-[#888] bg-white/5 px-2 py-0.5 rounded-full">⏳ Pending</span>;
}

function FreePredictionRow({ pred }: { pred: Prediction }) {
  return (
    <div className="px-4 py-4 border-b border-white/8">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">{pred.categoryIcon ?? "⚽"}</span>
          <span className="text-xs text-[#888] font-medium">{pred.categoryName}</span>
        </div>
        <ResultBadge result={pred.result} />
      </div>
      <p className="font-semibold text-white text-base mb-2">{pred.match ?? pred.title}</p>
      <div className="flex gap-3 mb-2">
        <div className="bg-[#141414] border border-white/8 rounded-lg px-3 py-1.5 flex-1">
          <p className="text-[10px] text-[#666] uppercase tracking-wider mb-0.5">Tip</p>
          <p className="text-sm font-bold text-white">{pred.tip ?? "—"}</p>
        </div>
        <div className="bg-[#141414] border border-white/8 rounded-lg px-3 py-1.5 flex-1">
          <p className="text-[10px] text-[#666] uppercase tracking-wider mb-0.5">Odds</p>
          <p className="text-sm font-bold text-[#f5a623]">{pred.odds ?? "—"}</p>
        </div>
      </div>
      {pred.content && <p className="text-sm text-[#888] leading-relaxed">{pred.content}</p>}
      {pred.scheduledAt && (
        <p className="text-xs text-[#555] mt-2">
          🕐 {format(new Date(pred.scheduledAt), "MMM d, h:mm a")}
        </p>
      )}
    </div>
  );
}
