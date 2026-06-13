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
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock, Crown, ArrowLeft, CheckCircle, XCircle, Clock, Trophy, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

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
  if (!result || result === "pending") return (
    <Badge variant="outline" className="text-muted-foreground border-border/50 gap-1">
      <Clock className="w-3 h-3" /> Pending
    </Badge>
  );
  if (result === "won") return (
    <Badge className="bg-green-500/20 text-green-400 border-green-500/30 gap-1">
      <CheckCircle className="w-3 h-3" /> Won
    </Badge>
  );
  return (
    <Badge className="bg-red-500/20 text-red-400 border-red-500/30 gap-1">
      <XCircle className="w-3 h-3" /> Lost
    </Badge>
  );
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
        data: {
          categoryId: catId,
          cycleId: activeCycle.id,
          country: price.country,
        },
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
            toast({ title: "Payment Successful!", description: `You now have access to ${category.name} for this cycle.` });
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
      <div className="container mx-auto px-4 py-16 max-w-4xl animate-pulse">
        <div className="h-8 bg-card rounded w-1/3 mb-8" />
        <div className="h-64 bg-card rounded mb-6" />
      </div>
    );
  }

  if (!category) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Category not found.</p>
        <Button asChild className="mt-4"><Link href="/vip">Back to VIP</Link></Button>
      </div>
    );
  }

  const price = getPrice();

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <Link href="/vip" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Categories
      </Link>

      <div className="flex items-start gap-4 mb-8">
        <div className="h-14 w-14 rounded-xl bg-background border border-border flex items-center justify-center text-3xl shrink-0">
          {category.icon}
        </div>
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold text-white">{category.name}</h1>
            {hasAccess ? (
              <Badge className="bg-primary/20 text-primary border-primary/30">
                <Crown className="w-3 h-3 mr-1" /> Unlocked
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground border-border/50">
                <Lock className="w-3 h-3 mr-1" /> Locked
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground">{category.description}</p>
          {activeCycle && (
            <p className="text-sm text-muted-foreground mt-1">
              Cycle: <span className="text-white font-medium">{activeCycle.title}</span>
            </p>
          )}
        </div>
      </div>

      {!hasAccess && (
        <Card className="bg-card border-primary/30 shadow-[0_0_20px_rgba(245,158,11,0.08)] mb-8">
          <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="text-white font-semibold text-lg mb-1">Unlock {category.name} Predictions</p>
              <p className="text-muted-foreground text-sm">Get full access for the current cycle. One-time payment.</p>
            </div>
            <div className="flex flex-col items-center sm:items-end gap-2">
              <span className="text-3xl font-bold text-primary">{price.label}</span>
              {!user ? (
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link href="/login">Login to Purchase</Link>
                </Button>
              ) : (
                <Button size="lg" onClick={handlePurchase} disabled={paymentLoading} className="w-full sm:w-auto">
                  {paymentLoading ? "Processing..." : "Purchase Access"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {hasAccess ? (
        predsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="bg-card border-border/50 animate-pulse h-24" />
            ))}
          </div>
        ) : predictions && predictions.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" /> Current Predictions
            </h2>
            {predictions.filter((p: Prediction) => !p.isFree).map((pred: Prediction) => (
              <Card key={pred.id} className="bg-card border-border/50 hover:border-border transition-colors">
                <CardContent className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <p className="font-semibold text-white">{pred.match ?? pred.title}</p>
                        <ResultBadge result={pred.result} />
                      </div>
                      <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{pred.content}</p>
                      <div className="flex flex-wrap gap-4 text-sm">
                        {pred.tip && (
                          <span className="text-muted-foreground">
                            Tip: <span className="text-primary font-semibold">{pred.tip}</span>
                          </span>
                        )}
                        {pred.odds && (
                          <span className="text-muted-foreground">
                            Odds: <span className="text-white font-medium">{pred.odds}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    {pred.scheduledAt && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                        <Clock className="w-3 h-3" />
                        {new Date(pred.scheduledAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-card border-border/50">
            <CardContent className="p-8 text-center">
              <Trophy className="w-12 h-12 text-primary mx-auto mb-4 opacity-50" />
              <p className="text-white font-medium mb-1">No predictions yet</p>
              <p className="text-muted-foreground text-sm">Predictions for this cycle will appear here soon. Check back shortly!</p>
            </CardContent>
          </Card>
        )
      ) : (
        <Card className="bg-card border-border/50">
          <CardContent className="p-8 text-center">
            <Lock className="w-12 h-12 text-primary mx-auto mb-4 opacity-50" />
            <p className="text-white font-medium mb-1">Predictions are locked</p>
            <p className="text-muted-foreground text-sm">Purchase access above to reveal all predictions for this category.</p>
          </CardContent>
        </Card>
      )}

      <div className="mt-8 flex items-start gap-3 p-4 rounded-lg bg-card border border-border/50 text-sm text-muted-foreground">
        <AlertTriangle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <p>Predictions are for informational purposes only. Outcomes are not guaranteed — please bet responsibly.</p>
      </div>
    </div>
  );
}
