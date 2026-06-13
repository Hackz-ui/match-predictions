import { useParams, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import {
  useListCategories,
  useGetActiveCycle,
  useGetMyAccess,
  useListPredictions,
  useInitializePayment,
  useVerifyPayment,
  type Prediction,
  type PaymentInitInputCountry,
} from "@workspace/api-client-react";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";

declare global {
  interface Window {
    PaystackPop: {
      setup: (config: {
        key: string;
        email: string;
        amount: number;
        currency: string;
        ref: string;
        onSuccess: (transaction: { reference: string }) => void;
        onCancel: () => void;
      }) => { openIframe: () => void };
    };
  }
}

function ResultBadge({ result }: { result?: string | null }) {
  if (result === "won") return <span className="text-xs font-semibold text-[#22c55e] bg-[#14532d]/60 px-2 py-0.5 rounded-full">✅ Won</span>;
  if (result === "lost") return <span className="text-xs font-semibold text-[#ef4444] bg-[#7f1d1d]/60 px-2 py-0.5 rounded-full">❌ Lost</span>;
  return <span className="text-xs font-semibold text-[#888] bg-white/5 px-2 py-0.5 rounded-full">⏳ Pending</span>;
}

export default function VipDetail() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const catId = parseInt(categoryId ?? "0", 10);
  const { user, token } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const paystackLoaded = useRef(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const { data: categories, isLoading: catLoading } = useListCategories();
  const category = categories?.find((c) => c.id === catId);
  const { data: activeCycle } = useGetActiveCycle();
  const { data: myAccess } = useGetMyAccess({ query: { enabled: !!token } });
  const { data: predictions, isLoading: predsLoading, refetch: refetchPreds } = useListPredictions(
    { categoryId: catId, cycleId: activeCycle?.id },
    { query: { enabled: !!catId && !!activeCycle } }
  );

  const { mutateAsync: initPayment } = useInitializePayment();
  const { mutateAsync: verifyPay } = useVerifyPayment();

  const hasAccess = myAccess?.some(
    (a) => a.categoryId === catId && a.cycleId === activeCycle?.id
  );

  useEffect(() => {
    if (!paystackLoaded.current) {
      const script = document.createElement("script");
      script.src = "https://js.paystack.co/v1/inline.js";
      script.async = true;
      document.body.appendChild(script);
      paystackLoaded.current = true;
    }
  }, []);

  const getPrice = () => {
    if (!category) return { amount: 0, label: "—", currency: "GHS", country: "GH" as PaymentInitInputCountry };
    const ghsPrice = parseFloat(String(category.priceGhs));
    const ngnPrice = parseFloat(String(category.priceNgn));
    if (user?.country === "NG") {
      return { amount: Math.round(ngnPrice * 100), label: `₦${ngnPrice.toLocaleString()}`, currency: "NGN", country: "NG" as PaymentInitInputCountry };
    }
    return { amount: Math.round(ghsPrice * 100), label: `GH₵${ghsPrice.toLocaleString()}`, currency: "GHS", country: "GH" as PaymentInitInputCountry };
  };

  const handlePurchase = async () => {
    if (!user || !token) { navigate("/login"); return; }
    if (!category || !activeCycle) return;

    setPaymentLoading(true);
    try {
      const price = getPrice();
      const res = await initPayment({
        data: { categoryId: catId, cycleId: activeCycle.id, country: price.country },
      });

      if (!window.PaystackPop) {
        toast({ title: "Payment Error", description: "Paystack failed to load. Please refresh and try again.", variant: "destructive" });
        setPaymentLoading(false);
        return;
      }

      const handler = window.PaystackPop.setup({
        key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY ?? "",
        email: user.email,
        amount: price.amount,
        currency: price.currency,
        ref: res.reference,
        onSuccess: async (transaction) => {
          try {
            await verifyPay({ data: { reference: transaction.reference } });
            toast({ title: "🎉 Payment Successful!", description: `You now have access to ${category.name}.` });
            queryClient.invalidateQueries({ queryKey: ["getMyAccess"] });
            refetchPreds();
          } catch {
            toast({ title: "Verification Error", description: "Payment received but verification failed. Contact support.", variant: "destructive" });
          }
          setPaymentLoading(false);
        },
        onCancel: () => {
          toast({ title: "Payment Cancelled", description: "You can try again anytime." });
          setPaymentLoading(false);
        },
      });

      handler.openIframe();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to initialize payment";
      toast({ title: "Payment Error", description: msg, variant: "destructive" });
      setPaymentLoading(false);
    }
  };

  if (catLoading) {
    return (
      <div className="flex flex-col animate-pulse p-4 gap-4">
        <div className="h-8 bg-[#1a1a1a] rounded-lg w-2/3" />
        <div className="h-32 bg-[#141414] rounded-xl border border-white/8" />
        <div className="h-24 bg-[#141414] rounded-xl border border-white/8" />
      </div>
    );
  }

  if (!category) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
        <p className="text-4xl mb-4">🔍</p>
        <p className="text-white font-semibold mb-4">Category not found</p>
        <Link href="/vip" className="text-sm font-semibold text-black bg-[#f5a623] px-4 py-2 rounded-lg">
          Back to VIP
        </Link>
      </div>
    );
  }

  const price = getPrice();

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/8">
        <button onClick={() => navigate("/vip")} className="text-[#888] hover:text-white transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
        </button>
        <div className="w-10 h-10 rounded-full bg-[#1e3a1e] flex items-center justify-center text-xl">
          {category.icon}
        </div>
        <div className="flex-1">
          <p className="font-bold text-white text-base leading-tight">{category.name}</p>
          {activeCycle && (
            <p className="text-xs text-[#666]">{activeCycle.title}</p>
          )}
        </div>
        {hasAccess ? (
          <span className="text-xs text-[#22c55e] font-semibold bg-[#14532d]/60 px-2 py-1 rounded-full">✅ Unlocked</span>
        ) : (
          <span className="text-xs text-[#888] font-semibold bg-white/5 px-2 py-1 rounded-full">🔒 Locked</span>
        )}
      </div>

      {!hasAccess && (
        <div className="mx-4 mt-4 rounded-xl border border-[#f5a623]/30 bg-[#f5a623]/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-white text-sm mb-1">Unlock {category.name}</p>
              <p className="text-xs text-[#888]">One-time payment · Current cycle only</p>
            </div>
            <span className="text-2xl font-bold text-[#f5a623] shrink-0">{price.label}</span>
          </div>
          {!activeCycle ? (
            <p className="text-xs text-[#888] mt-3 text-center">No active cycle — check back soon</p>
          ) : !user ? (
            <Link
              href="/login"
              className="block w-full mt-3 bg-[#f5a623] text-black font-bold text-sm py-3 rounded-xl text-center"
            >
              Login to Purchase
            </Link>
          ) : (
            <button
              onClick={handlePurchase}
              disabled={paymentLoading}
              className="w-full mt-3 bg-[#f5a623] text-black font-bold text-sm py-3 rounded-xl disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              {paymentLoading ? "Processing…" : `Pay ${price.label}`}
            </button>
          )}
        </div>
      )}

      {hasAccess ? (
        predsLoading ? (
          <div className="flex flex-col gap-3 p-4 mt-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-28 bg-[#141414] rounded-xl border border-white/8 animate-pulse" />
            ))}
          </div>
        ) : predictions && predictions.filter((p: Prediction) => !p.isFree).length > 0 ? (
          <div className="flex flex-col mt-2">
            <p className="text-xs text-[#888] uppercase tracking-wider font-semibold px-4 py-3">Predictions</p>
            {predictions.filter((p: Prediction) => !p.isFree).map((pred: Prediction) => (
              <div key={pred.id} className="px-4 py-4 border-b border-white/8">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-semibold text-white text-base">{pred.match ?? pred.title}</p>
                  <ResultBadge result={pred.result} />
                </div>
                {pred.content && <p className="text-sm text-[#888] mb-3 leading-relaxed">{pred.content}</p>}
                <div className="flex gap-3">
                  <div className="bg-[#141414] border border-white/8 rounded-lg px-3 py-1.5 flex-1">
                    <p className="text-[10px] text-[#666] uppercase tracking-wider mb-0.5">Tip</p>
                    <p className="text-sm font-bold text-white">{pred.tip ?? "—"}</p>
                  </div>
                  <div className="bg-[#141414] border border-white/8 rounded-lg px-3 py-1.5 flex-1">
                    <p className="text-[10px] text-[#666] uppercase tracking-wider mb-0.5">Odds</p>
                    <p className="text-sm font-bold text-[#f5a623]">{pred.odds ?? "—"}</p>
                  </div>
                </div>
                {pred.scheduledAt && (
                  <p className="text-xs text-[#555] mt-2">🕐 {format(new Date(pred.scheduledAt), "MMM d, h:mm a")}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mx-4 mt-4 rounded-xl border border-white/8 bg-[#141414] px-4 py-10 text-center">
            <p className="text-2xl mb-2">🏆</p>
            <p className="text-white font-medium text-sm mb-1">No predictions yet</p>
            <p className="text-[#555] text-xs">Predictions for this cycle will appear here soon.</p>
          </div>
        )
      ) : (
        <div className="mx-4 mt-4 rounded-xl border border-white/8 bg-[#141414] px-4 py-10 text-center">
          <p className="text-2xl mb-2">🔒</p>
          <p className="text-white font-medium text-sm mb-1">Predictions are locked</p>
          <p className="text-[#555] text-xs">Purchase access above to reveal all predictions.</p>
        </div>
      )}

      <p className="text-center text-xs text-[#555] px-4 py-6">
        Predictions are for informational purposes. Bet responsibly.
      </p>
    </div>
  );
}
