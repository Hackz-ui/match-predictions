import { useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { CheckCircle, Crown } from "lucide-react";
import { useVerifyPayment } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";

export default function PaymentSuccess() {
  const [location] = useLocation();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { mutateAsync: verifyPay } = useVerifyPayment();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref");
    if (reference && token) {
      verifyPay({ reference })
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ["getMyAccess"] });
        })
        .catch(() => {});
    }
  }, [token]);

  return (
    <div className="container mx-auto px-4 py-24 max-w-lg text-center">
      <div className="flex items-center justify-center mb-6">
        <div className="h-24 w-24 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center">
          <CheckCircle className="w-12 h-12 text-green-400" />
        </div>
      </div>
      <h1 className="text-3xl font-bold text-white mb-3">Payment Successful!</h1>
      <p className="text-muted-foreground mb-8">
        Your VIP access has been unlocked. You can now view all predictions for this cycle.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button asChild size="lg">
          <Link href="/vip">
            <Crown className="w-4 h-4 mr-2" />
            View VIP Categories
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/history">My Access History</Link>
        </Button>
      </div>
    </div>
  );
}
