import { useEffect, useState } from "react";
import { useVerifyPayment } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";

export default function PaymentSuccess() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { mutateAsync: verifyPay } = useVerifyPayment();
  const [status, setStatus] = useState<"verifying" | "success" | "failed" | "no-ref">("verifying");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("ref") || params.get("reference") || params.get("trxref");
    if (!reference) { setStatus("no-ref"); return; }
    if (!token) { setStatus("verifying"); return; }

    verifyPay({ data: { reference } })
      .then((res: any) => {
        if (res?.success) {
          setStatus("success");
          queryClient.invalidateQueries({ queryKey: ["getMyAccess"] });
        } else {
          setStatus("failed");
        }
      })
      .catch(() => setStatus("failed"));
  }, [token]);

  if (status === "verifying") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        <div className="w-16 h-16 rounded-full border-2 border-[#f5a623]/30 border-t-[#f5a623] animate-spin mb-6" />
        <p className="text-white font-semibold text-lg mb-1">Verifying Payment…</p>
        <p className="text-[#666] text-sm">Please wait while we confirm your transaction.</p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        <div className="w-20 h-20 rounded-full bg-[#14532d]/40 border border-[#22c55e]/30 flex items-center justify-center mb-6">
          <span className="text-4xl">✅</span>
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Payment Successful!</h1>
        <p className="text-[#888] text-sm mb-8 max-w-xs">
          Your VIP access has been unlocked. You can now view all predictions for this cycle.
        </p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <Link href="/vip" className="block w-full bg-[#f5a623] text-black font-bold py-3.5 rounded-xl text-sm text-center">
            👑 View VIP Predictions
          </Link>
          <Link href="/history" className="block w-full border border-white/10 text-[#888] font-medium py-3.5 rounded-xl text-sm text-center hover:text-white transition-colors">
            My History
          </Link>
        </div>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
        <div className="w-20 h-20 rounded-full bg-[#7f1d1d]/40 border border-[#ef4444]/30 flex items-center justify-center mb-6">
          <span className="text-4xl">❌</span>
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Verification Failed</h1>
        <p className="text-[#888] text-sm mb-2 max-w-xs">
          We couldn't verify your payment. If you were charged, your access will be unlocked automatically via webhook within a few minutes.
        </p>
        <p className="text-xs text-[#555] mb-8">
          Need help? Contact{" "}
          <a href="mailto:predictionsmulti@gmail.com" className="text-[#f5a623]">predictionsmulti@gmail.com</a>
        </p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <Link href="/history" className="block w-full bg-[#f5a623] text-black font-bold py-3.5 rounded-xl text-sm text-center">
            Check My Access
          </Link>
          <Link href="/vip" className="block w-full border border-white/10 text-[#888] font-medium py-3.5 rounded-xl text-sm text-center hover:text-white transition-colors">
            Back to VIP
          </Link>
        </div>
      </div>
    );
  }

  // No reference in URL
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
      <div className="w-20 h-20 rounded-full bg-[#f5a623]/10 border border-[#f5a623]/20 flex items-center justify-center mb-6">
        <span className="text-4xl">💳</span>
      </div>
      <h1 className="text-2xl font-bold text-white mb-2">Payment Page</h1>
      <p className="text-[#888] text-sm mb-8">Go to VIP to start a new payment.</p>
      <Link href="/vip" className="block w-full max-w-xs bg-[#f5a623] text-black font-bold py-3.5 rounded-xl text-sm text-center">
        Browse VIP Categories
      </Link>
    </div>
  );
}
