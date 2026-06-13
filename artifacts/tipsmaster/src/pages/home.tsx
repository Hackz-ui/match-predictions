import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, TrendingUp, Trophy, Zap, Star, CheckCircle } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  return (
    <div className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full relative bg-background overflow-hidden border-b border-border py-24 md:py-32">
        <div className="absolute inset-0 z-0 opacity-20">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/20 to-background/5" />
        </div>
        <div className="container relative z-10 mx-auto px-4 text-center max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium mb-8">
            <Trophy className="h-4 w-4" />
            <span>The Premier Prediction Network</span>
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-white mb-6">
            Elite Sports Insights.<br/>
            <span className="text-primary">Uncompromising Accuracy.</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            Get access to highly researched, professional sports predictions curated for serious bettors in West Africa. Join the winning circle today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" className="w-full sm:w-auto px-8" asChild>
              <Link href="/register">Join TipsMaster</Link>
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto px-8" asChild>
              <Link href="/free">View Free Tips</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="w-full py-24 bg-card">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">Why Choose TipsMaster?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">We don't rely on luck. Our predictions are backed by deep statistical analysis and insider knowledge.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card className="bg-background border-border/50">
              <CardContent className="pt-6">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-6">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Verified Accuracy</h3>
                <p className="text-muted-foreground">Every tip is carefully selected. We maintain full transparency with our results history.</p>
              </CardContent>
            </Card>
            
            <Card className="bg-background border-border/50">
              <CardContent className="pt-6">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-6">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Instant Access</h3>
                <p className="text-muted-foreground">Get predictions delivered immediately to your dashboard once unlocked.</p>
              </CardContent>
            </Card>
            
            <Card className="bg-background border-border/50">
              <CardContent className="pt-6">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-6">
                  <TrendingUp className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">High Value Odds</h3>
                <p className="text-muted-foreground">We focus on value betting to maximize long-term profitability.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="w-full py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">How It Works</h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto relative">
            <div className="hidden md:block absolute top-12 left-1/6 right-1/6 h-0.5 bg-border z-0" />
            
            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="h-24 w-24 rounded-full bg-card border border-primary flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                <span className="text-3xl font-bold text-primary">1</span>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Create Account</h3>
              <p className="text-muted-foreground">Sign up in seconds and access the free dashboard.</p>
            </div>
            
            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="h-24 w-24 rounded-full bg-card border border-primary flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                <span className="text-3xl font-bold text-primary">2</span>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Unlock Categories</h3>
              <p className="text-muted-foreground">Choose from our VIP tiers and pay securely via Paystack.</p>
            </div>
            
            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="h-24 w-24 rounded-full bg-card border border-primary flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                <span className="text-3xl font-bold text-primary">3</span>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Win Together</h3>
              <p className="text-muted-foreground">Follow the tips and watch your bankroll grow.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="w-full py-24 bg-card border-t border-border">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">Ready to elevate your game?</h2>
          <p className="text-lg text-muted-foreground mb-10">Stop guessing. Start investing with precision.</p>
          <Button size="lg" className="px-10 py-6 text-lg" asChild>
            <Link href="/register">Get Started Now</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
