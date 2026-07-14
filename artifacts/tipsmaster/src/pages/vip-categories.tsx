import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useListCategories, useGetActiveCycle, useGetMyAccess, getGetMyAccessQueryKey } from "@workspace/api-client-react";
import { useEffect, useRef } from "react";

export default function VipCategories() {
  const { user, token } = useAuth();
  const { data: categories, isLoading } = useListCategories();
  const { data: activeCycle } = useGetActiveCycle();
  const { data: myAccess } = useGetMyAccess({ query: { queryKey: getGetMyAccessQueryKey(), enabled: !!token } });

  const formatPrice = (ghs: number | string, ngn: number | string) => {
    const g = parseFloat(String(ghs));
    const n = parseFloat(String(ngn));
    if (user?.country === "NG") return `₦${n.toLocaleString()}`;
    return `GH₵${g.toLocaleString()}`;
  };

  const hasAccess = (categoryId: number) => {
    if (!activeCycle || !myAccess) return false;
    return myAccess.some(a => a.categoryId === categoryId && a.cycleId === activeCycle.id);
  };

  return (
    <div className="flex flex-col">
      <div className="mx-4 mt-4 mb-3 rounded-xl bg-gradient-to-r from-[#c0392b] to-[#e74c3c] flex items-center justify-center gap-3 py-4">
        <span className="text-xl">👑</span>
        <span className="text-white font-bold text-lg tracking-widest uppercase">VIP Predictions</span>
      </div>

      <div className="mx-4 mb-3 rounded-lg border border-white/10 bg-[#141414] px-4 py-3 text-center text-sm text-[#888]">
        {activeCycle
          ? <span className="text-[#a0a0a0]">Active: <span className="text-white font-medium">{activeCycle.title}</span></span>
          : "No active game cycle — check back soon"}
      </div>

      {isLoading ? (
        <div className="flex flex-col">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-4 border-b border-white/8 animate-pulse">
              <div className="w-12 h-12 rounded-full bg-[#1e3a1e]" />
              <div className="flex-1">
                <div className="h-4 bg-[#222] rounded w-2/3 mb-2" />
                <div className="h-3 bg-[#1a1a1a] rounded w-1/3" />
              </div>
              <div className="w-12 h-12 rounded-full bg-[#1e3a1e]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col">
          {categories?.map((cat) => {
            const unlocked = hasAccess(cat.id);
            return (
              <Link
                key={cat.id}
                href={`/vip/${cat.id}`}
                className="flex items-center gap-4 px-4 py-4 border-b border-white/8 active:bg-white/5 transition-colors"
              >
                <div className="w-12 h-12 rounded-full bg-[#1e3a1e] flex items-center justify-center text-2xl shrink-0">
                  {cat.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-base leading-tight">{cat.name}</p>
                  {unlocked ? (
                    <p className="text-[#22c55e] text-sm mt-0.5">✅ Unlocked — Tap to view</p>
                  ) : activeCycle ? (
                    <p className="text-[#888] text-sm mt-0.5">🔒 {formatPrice(cat.priceGhs, cat.priceNgn)} — Tap to unlock</p>
                  ) : (
                    <p className="text-[#888] text-sm mt-0.5">🔒 Locked</p>
                  )}
                </div>

                <div className="w-12 h-12 rounded-full bg-[#1e3a1e] flex items-center justify-center text-2xl shrink-0">
                  {cat.icon}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <p className="text-center text-xs text-[#555] px-4 py-6">
        Predictions are for informational purposes only. Bet responsibly.
      </p>
    </div>
  );
}
