import { useAuth } from "@/hooks/use-auth";
import { useGetMyAccess, useGetActiveCycle, useListPayments } from "@workspace/api-client-react";
import { Link } from "wouter";

export default function History() {
  const { user, token } = useAuth();
  const { data: myAccess, isLoading: accessLoading } = useGetMyAccess({ query: { enabled: !!token } });
  const { data: activeCycle } = useGetActiveCycle();
  const { data: payments, isLoading: paymentsLoading } = useListPayments({ query: { enabled: !!token } });

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <p className="text-4xl mb-4">🔒</p>
        <p className="text-white font-semibold text-lg mb-2">Sign In Required</p>
        <p className="text-[#666] text-sm mb-6">Log in to view your purchase history and VIP access.</p>
        <Link
          href="/login"
          className="bg-[#f5a623] text-black font-semibold px-6 py-2.5 rounded-lg text-sm"
        >
          Login
        </Link>
      </div>
    );
  }

  const isLoading = accessLoading || paymentsLoading;

  return (
    <div className="flex flex-col">
      <div className="mx-4 mt-4 mb-3 rounded-xl bg-gradient-to-r from-[#1a2a4a] to-[#1e3a6e] flex items-center justify-center gap-3 py-4">
        <span className="text-xl">📋</span>
        <span className="text-white font-bold text-lg tracking-widest uppercase">My History</span>
      </div>

      <div className="px-4 mt-2 mb-1">
        <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-3">VIP Access</p>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2].map(i => <div key={i} className="h-16 bg-[#141414] rounded-xl border border-white/8 animate-pulse" />)}
          </div>
        ) : myAccess && myAccess.length > 0 ? (
          <div className="flex flex-col gap-2">
            {myAccess.map((access) => {
              const isCurrent = access.cycleId === activeCycle?.id;
              return (
                <div key={access.id} className={`flex items-center justify-between px-4 py-3 rounded-xl border ${isCurrent ? "border-[#f5a623]/30 bg-[#f5a623]/5" : "border-white/8 bg-[#141414]"}`}>
                  <div>
                    <p className="font-semibold text-white text-sm">{access.categoryName ?? `Category #${access.categoryId}`}</p>
                    <p className="text-xs text-[#666] mt-0.5">
                      {access.cycleTitle ?? `Cycle #${access.cycleId}`} · {new Date(access.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isCurrent && (
                      <span className="text-xs text-[#f5a623] font-semibold bg-[#f5a623]/10 px-2 py-0.5 rounded-full">Active</span>
                    )}
                    {isCurrent && (
                      <Link
                        href={`/vip/${access.categoryId}`}
                        className="text-xs font-semibold text-black bg-[#f5a623] px-3 py-1.5 rounded-lg"
                      >
                        View
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-white/8 bg-[#141414] px-4 py-8 text-center">
            <p className="text-2xl mb-2">👑</p>
            <p className="text-white font-medium text-sm mb-1">No VIP access yet</p>
            <p className="text-[#555] text-xs mb-4">Unlock a category to get started.</p>
            <Link href="/vip" className="text-xs font-semibold text-black bg-[#f5a623] px-4 py-2 rounded-lg">
              Browse VIP
            </Link>
          </div>
        )}
      </div>

      <div className="px-4 mt-5 mb-2">
        <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-3">Payment History</p>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <div key={i} className="h-16 bg-[#141414] rounded-xl border border-white/8 animate-pulse" />)}
          </div>
        ) : payments && payments.length > 0 ? (
          <div className="flex flex-col gap-2">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-4 py-3 rounded-xl border border-white/8 bg-[#141414]">
                <div>
                  <p className="font-semibold text-white text-sm">{p.categoryName ?? `Category #${p.categoryId}`}</p>
                  <p className="text-xs text-[#666] mt-0.5">{new Date(p.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {p.status === "success" || p.status === "completed" ? (
                    <span className="text-xs text-[#22c55e] font-semibold">✅ Paid</span>
                  ) : p.status === "pending" ? (
                    <span className="text-xs text-[#f5a623] font-semibold">⏳ Pending</span>
                  ) : (
                    <span className="text-xs text-[#ef4444] font-semibold">❌ {p.status}</span>
                  )}
                  <span className="text-sm font-bold text-white">
                    {p.currency} {(p.amount / 100).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-white/8 bg-[#141414] px-4 py-8 text-center">
            <p className="text-2xl mb-2">💳</p>
            <p className="text-white font-medium text-sm mb-1">No payments yet</p>
            <p className="text-[#555] text-xs">Your payment history will appear here.</p>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-[#555] px-4 py-6">
        Contact support: multiplepredictions@gmail.com
      </p>
    </div>
  );
}
