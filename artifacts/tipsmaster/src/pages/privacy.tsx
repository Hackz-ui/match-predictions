import { Link } from "wouter";

export default function Privacy() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-6">
        <Link href="/vip" className="text-[#888] text-sm hover:text-white transition-colors">← Back</Link>
      </div>
      <h1 className="text-2xl font-bold text-white mb-2">Privacy Policy</h1>
      <p className="text-[#666] text-sm mb-8">Last updated: June 2026</p>

      <div className="space-y-6 text-sm text-[#a0a0a0] leading-relaxed">
        {[
          ["Information We Collect", "We collect your name, email address, phone number (optional), and country when you register. We also collect payment transaction references via Paystack."],
          ["How We Use Your Information", "Your information is used to authenticate your account, process payments, deliver VIP content, and send service-related communications."],
          ["Payment Security", "We do not store your card details. All payments are processed securely by Paystack. We only store payment references and status."],
          ["Data Sharing", "We do not sell, trade, or share your personal information with third parties except as required by law or to process your payments (Paystack)."],
          ["Cookies", "We use local storage to maintain your login session. We do not use third-party tracking cookies."],
          ["Data Retention", "Your account data is retained as long as your account is active. You may request deletion by contacting support."],
          ["Your Rights", "You have the right to access, correct, or delete your personal data. Contact predictionsmulti@gmail.com to make a request."],
          ["Security", "We use industry-standard security measures including JWT authentication and bcrypt password hashing to protect your data."],
          ["Changes", "We may update this policy from time to time. We will notify users of significant changes via email."],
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
