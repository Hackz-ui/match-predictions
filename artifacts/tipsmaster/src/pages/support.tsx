import { useState } from "react";
import { Link } from "wouter";

const TOPICS = [
  { icon: "💳", label: "Payment Issue", subject: "Payment Issue" },
  { icon: "👑", label: "VIP Access Problem", subject: "VIP Access Problem" },
  { icon: "🔐", label: "Account / Login", subject: "Account Login Issue" },
  { icon: "↩️", label: "Refund Request", subject: "Refund Request" },
  { icon: "📋", label: "Other", subject: "General Inquiry" },
];

export default function Support() {
  const [selectedTopic, setSelectedTopic] = useState(TOPICS[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`;
    const mailto = `mailto:predictionsmulti@gmail.com?subject=${encodeURIComponent(selectedTopic.subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    setSubmitted(true);
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="mb-6">
        <Link href="/vip" className="text-[#888] text-sm hover:text-white transition-colors">← Back</Link>
      </div>

      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-[#f5a623]/10 border border-[#f5a623]/30 flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">🎧</span>
        </div>
        <h1 className="text-2xl font-bold text-white mb-1">Help & Support</h1>
        <p className="text-[#666] text-sm">We typically reply within 24 hours</p>
      </div>

      <div className="flex flex-col gap-2 mb-8">
        <a
          href="mailto:predictionsmulti@gmail.com"
          className="flex items-center gap-4 px-4 py-3.5 rounded-xl border border-[#f5a623]/30 bg-[#f5a623]/5 hover:bg-[#f5a623]/10 transition-colors"
        >
          <span className="text-xl">📧</span>
          <div>
            <p className="text-white font-semibold text-sm">Email Support</p>
            <p className="text-[#888] text-xs">predictionsmulti@gmail.com</p>
          </div>
        </a>
      </div>

      <div className="mb-6">
        <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-3">Common Issues</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: "💳", title: "Payment Failed", desc: "Check your card details and try again." },
            { icon: "👑", title: "VIP Not Unlocked", desc: "Wait 1 min after payment, then refresh." },
            { icon: "🔐", title: "Can't Log In", desc: "Try resetting your password via email." },
            { icon: "↩️", title: "Refund", desc: "Email us within 24hrs of purchase." },
          ].map(faq => (
            <div key={faq.title} className="bg-[#141414] border border-white/8 rounded-xl p-3">
              <p className="text-lg mb-1">{faq.icon}</p>
              <p className="text-white font-semibold text-xs mb-1">{faq.title}</p>
              <p className="text-[#666] text-xs">{faq.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {submitted ? (
        <div className="text-center py-10">
          <p className="text-3xl mb-3">✅</p>
          <p className="text-white font-semibold mb-1">Email app opened!</p>
          <p className="text-[#666] text-sm">Send the email to complete your support request.</p>
        </div>
      ) : (
        <div>
          <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-3">Send a Message</p>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {TOPICS.map(t => (
              <button
                key={t.label}
                onClick={() => setSelectedTopic(t)}
                className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border text-xs font-medium transition-colors ${
                  selectedTopic.label === t.label
                    ? "border-[#f5a623]/50 bg-[#f5a623]/10 text-[#f5a623]"
                    : "border-white/8 bg-[#141414] text-[#888]"
                }`}
              >
                <span className="text-base">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <input
              type="text"
              required
              placeholder="Your name"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50"
            />
            <input
              type="email"
              required
              placeholder="Your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50"
            />
            <textarea
              required
              placeholder="Describe your issue..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={4}
              className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50 resize-none"
            />
            <button
              type="submit"
              className="w-full bg-[#f5a623] text-black font-bold py-3.5 rounded-xl text-sm"
            >
              Open Email App
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
