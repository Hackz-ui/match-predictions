import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";

export function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-[#0a0a0a] border-b border-white/10">
      <div className="flex items-center justify-between px-4 h-14 max-w-xl mx-auto">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-[#f5a623] flex items-center justify-center shrink-0">
            <span className="text-black text-base">🏆</span>
          </div>
          <span className="font-bold text-lg text-white tracking-tight">
            Tips<span className="text-[#f5a623]">Master</span>
          </span>
        </Link>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              {user.isAdmin && (
                <Link href="/admin" className="flex items-center gap-1.5 text-[#a0a0a0] hover:text-white transition-colors">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  <span className="text-sm font-medium">Admin</span>
                </Link>
              )}
              <button
                onClick={() => logout()}
                className="text-[#a0a0a0] hover:text-white transition-colors"
                title="Logout"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16,17 21,12 16,7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login" className="text-sm font-medium text-[#a0a0a0] hover:text-white transition-colors">
                Login
              </Link>
              <Link href="/register" className="text-sm font-semibold text-black bg-[#f5a623] hover:bg-[#e09514] px-3 py-1.5 rounded-md transition-colors">
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function TabNav() {
  const [location, navigate] = useLocation();

  const tabs = [
    { label: "FREE", href: "/free" },
    { label: "VIP", href: "/vip" },
    { label: "HISTORY", href: "/history" },
  ];

  const active = tabs.find(t => location.startsWith(t.href))?.href ?? "/vip";

  return (
    <div className="sticky top-14 z-40 bg-[#0a0a0a] border-b border-white/10">
      <div className="flex max-w-xl mx-auto">
        {tabs.map(tab => {
          const isActive = active === tab.href;
          return (
            <button
              key={tab.href}
              onClick={() => navigate(tab.href)}
              className={`flex-1 py-3.5 text-sm font-semibold tracking-wider transition-colors relative ${
                isActive ? "text-[#f5a623]" : "text-[#6b6b6b] hover:text-[#a0a0a0]"
              }`}
            >
              {tab.label}
              {isActive && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-[#f5a623] rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/8 bg-[#0a0a0a] mt-8">
      <div className="max-w-xl mx-auto px-4 py-8">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-md bg-[#f5a623] flex items-center justify-center">
            <span className="text-black text-sm">🏆</span>
          </div>
          <span className="font-bold text-white">Tips<span className="text-[#f5a623]">Master</span></span>
        </div>

        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 mb-4">
          {[
            { label: "Terms & Conditions", href: "/terms" },
            { label: "Privacy Policy", href: "/privacy" },
            { label: "Support", href: "/support" },
          ].map(link => (
            <Link key={link.href} href={link.href} className="text-xs text-[#666] hover:text-[#f5a623] transition-colors">
              {link.label}
            </Link>
          ))}
        </div>

        <p className="text-center text-xs text-[#444] mb-2">
          Contact: <a href="mailto:predictionsmulti@gmail.com" className="text-[#666] hover:text-[#f5a623] transition-colors">predictionsmulti@gmail.com</a>
        </p>
        <p className="text-center text-xs text-[#333]">
          Predictions are for informational purposes only. Outcomes are not guaranteed. Bet responsibly.
        </p>
        <p className="text-center text-xs text-[#2a2a2a] mt-2">© {new Date().getFullYear()} TipsMaster. All rights reserved.</p>
      </div>
    </footer>
  );
}

export function MainLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const showTabs = ["/free", "/vip", "/history"].some(p => location.startsWith(p)) || location === "/";
  const isAdmin = location.startsWith("/admin");

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-[#080808] text-white">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col text-white">
      <Navbar />
      {showTabs && <TabNav />}
      <main className="flex-1 flex flex-col max-w-xl mx-auto w-full">
        {children}
      </main>
      <div className="max-w-xl mx-auto w-full">
        <Footer />
      </div>
    </div>
  );
}
