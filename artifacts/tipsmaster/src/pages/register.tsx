import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useRegister, type RegisterInputCountry } from "@workspace/api-client-react";

export default function Register() {
  const { setTokenAndUser } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const registerMutation = useRegister();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState<"GH" | "NG">("GH");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await registerMutation.mutateAsync({
        data: { name, email, password, country: country as RegisterInputCountry, phone: phone || undefined },
      });
      setTokenAndUser(response.token, response.user);
      toast({ title: "Welcome to TipsMaster!", description: "Your account has been created." });
      navigate("/vip");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not create account";
      toast({ title: "Registration Failed", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-[70vh] items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#f5a623] flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🏆</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Create Account</h1>
          <p className="text-[#666] text-sm">Join the winning circle</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs text-[#888] font-semibold uppercase tracking-wider mb-2">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              minLength={2}
              placeholder="John Doe"
              className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3.5 text-white text-sm placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs text-[#888] font-semibold uppercase tracking-wider mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3.5 text-white text-sm placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs text-[#888] font-semibold uppercase tracking-wider mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="••••••••"
              className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3.5 text-white text-sm placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50 transition-colors"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#888] font-semibold uppercase tracking-wider mb-2">Country</label>
              <select
                value={country}
                onChange={e => setCountry(e.target.value as "GH" | "NG")}
                className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3.5 text-white text-sm focus:outline-none focus:border-[#f5a623]/50 transition-colors"
              >
                <option value="GH">🇬🇭 Ghana</option>
                <option value="NG">🇳🇬 Nigeria</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#888] font-semibold uppercase tracking-wider mb-2">Phone (opt.)</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+233..."
                className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3.5 text-white text-sm placeholder-[#444] focus:outline-none focus:border-[#f5a623]/50 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#f5a623] text-black font-bold py-3.5 rounded-xl text-sm mt-2 disabled:opacity-60 active:scale-[0.98] transition-transform"
          >
            {loading ? "Creating Account…" : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-[#666] mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-[#f5a623] font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
