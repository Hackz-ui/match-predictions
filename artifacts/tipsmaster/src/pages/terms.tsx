import { Link } from "wouter";

export default function Terms() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-6">
        <Link href="/vip" className="text-[#888] text-sm hover:text-white transition-colors">← Back</Link>
      </div>
      <h1 className="text-2xl font-bold text-white mb-2">Terms & Conditions</h1>
      <p className="text-[#666] text-sm mb-8">Last updated: June 2026</p>

      <div className="space-y-6 text-sm text-[#a0a0a0] leading-relaxed">
        {[
          ["1. Service Description", "TipsMaster provides sports prediction content for informational and entertainment purposes only. We do not operate a betting service."],
          ["2. Payment & Access", "Users pay for access to prediction content within specific game cycles. Payments unlock only the purchased categories for the active cycle. Access does not carry over to future cycles."],
          ["3. No Guaranteed Outcomes", "Predictions are informational and are not guaranteed outcomes. Past performance does not guarantee future results. You are solely responsible for your own betting decisions."],
          ["4. No Duplicate Unlocks", "Each category can only be purchased once per cycle. Duplicate purchases are blocked automatically."],
          ["5. Refund Policy", "Refund requests are handled on a case-by-case basis by our support team. Contact predictionsmulti@gmail.com within 24 hours of purchase. We do not guarantee refunds once content has been viewed."],
          ["6. Account Conduct", "Accounts found to be sharing access credentials, abusing the platform, or engaging in fraud may be permanently banned without refund."],
          ["7. User Responsibility", "You are responsible for your own financial decisions. TipsMaster does not accept liability for any losses incurred from following our predictions."],
          ["8. VIP Access Revocation", "VIP access may be revoked if terms are violated. Access is automatically revoked at cycle end."],
          ["9. Payment Verification", "VIP access is only granted after successful payment verification by Paystack. Unverified payments do not unlock content."],
          ["10. Updates to Terms", "These terms may be updated from time to time. Continued use of the platform constitutes acceptance of the updated terms."],
        ].map(([title, body]) => (
          <div key={title as string}>
            <h3 className="text-white font-semibold mb-2">{title}</h3>
            <p>{body}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 pt-6 border-t border-white/10 text-center">
        <p className="text-[#555] text-xs">Questions? Contact <a href="mailto:predictionsmulti@gmail.com" className="text-[#f5a623]">predictionsmulti@gmail.com</a></p>
      </div>
    </div>
  );
}
