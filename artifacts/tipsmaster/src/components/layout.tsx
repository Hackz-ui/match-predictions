import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { LogOut, Trophy, User as UserIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function Navbar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  const handleLogout = () => {
    logout();
  };

  return (
    <nav className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Trophy className="h-6 w-6 text-primary" />
          <span className="font-bold text-xl tracking-tight text-white">Tips<span className="text-primary">Master</span></span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          <Link href="/free" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/free' ? 'text-primary' : 'text-muted-foreground'}`}>
            Free Tips
          </Link>
          <Link href="/vip" className={`text-sm font-medium transition-colors hover:text-primary ${location === '/vip' ? 'text-primary' : 'text-muted-foreground'}`}>
            VIP Access
          </Link>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full border border-border">
                  <UserIcon className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex items-center justify-start gap-2 p-2">
                  <div className="flex flex-col space-y-1 leading-none">
                    <p className="font-medium text-sm text-foreground">{user.name}</p>
                    <p className="w-[200px] truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>
                <DropdownMenuItem asChild>
                  <Link href="/history" className="cursor-pointer">My Access & History</Link>
                </DropdownMenuItem>
                {user.isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin" className="cursor-pointer text-primary">Admin Dashboard</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={handleLogout} className="text-destructive cursor-pointer">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors hidden sm:block">
                Login
              </Link>
              <Button asChild size="sm">
                <Link href="/register">Join Now</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col text-foreground selection:bg-primary/30">
      <Navbar />
      <main className="flex-1 flex flex-col">
        {children}
      </main>
      <footer className="border-t border-border py-8 bg-card">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Trophy className="h-5 w-5 text-primary" />
            <span className="font-bold text-lg text-white">Tips<span className="text-primary">Master</span></span>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            Predictions are for informational purposes. Outcomes are not guaranteed — always make your own decisions.
          </p>
          <div className="flex flex-col md:flex-row justify-center items-center gap-2 text-sm text-muted-foreground">
            <span>Contact: multiplepredictions@gmail.com</span>
            <span className="hidden md:inline">•</span>
            <span>&copy; {new Date().getFullYear()} TipsMaster. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
