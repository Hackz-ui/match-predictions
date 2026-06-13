import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useListCategories, useGetActiveCycle, useGetMyAccess } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShieldAlert, Lock, Unlock, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function VipCategories() {
  const { user, token } = useAuth();
  const { data: categories, isLoading: isCategoriesLoading } = useListCategories();
  const { data: activeCycle } = useGetActiveCycle();
  const { data: myAccess } = useGetMyAccess({
    query: {
      enabled: !!token,
    }
  });

  const isLoading = isCategoriesLoading;
  
  // Format price based on user's country or default to GH if no user
  const formatPrice = (ghs: number, ngn: number) => {
    if (user?.country === "NG") {
      return `₦${ngn.toLocaleString()}`;
    }
    return `GH₵${ghs.toLocaleString()}`;
  };

  const hasAccess = (categoryId: number) => {
    if (!activeCycle || !myAccess) return false;
    return myAccess.some(a => a.categoryId === categoryId && a.cycleId === activeCycle.id);
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl">
      <div className="mb-12 text-center">
        <Badge variant="outline" className="mb-4 text-primary border-primary/50 bg-primary/10 px-3 py-1">
          <Crown className="w-4 h-4 mr-2" />
          VIP Lounge
        </Badge>
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">Premium Categories</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Unlock our most confident predictions. Choose your category, complete payment, and get instant access to the current cycle's tips.
        </p>
        
        {activeCycle && (
          <div className="mt-6 inline-flex items-center gap-2 bg-card border border-border rounded-full px-4 py-2">
            <span className="text-sm text-muted-foreground">Current Cycle:</span>
            <span className="text-sm font-semibold text-white">{activeCycle.title}</span>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="bg-card border-border/50 animate-pulse h-64" />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {categories?.map((category) => {
            const unlocked = hasAccess(category.id);
            return (
              <Card key={category.id} className={`bg-card transition-all ${unlocked ? 'border-primary shadow-[0_0_15px_rgba(245,158,11,0.1)]' : 'border-border/50 hover:border-border'}`}>
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="h-10 w-10 rounded-lg bg-background border border-border flex items-center justify-center text-xl">
                      {category.icon}
                    </div>
                    {unlocked ? (
                      <Badge className="bg-primary/20 text-primary border-primary/30"><Unlock className="w-3 h-3 mr-1"/> Unlocked</Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground border-border/50"><Lock className="w-3 h-3 mr-1"/> Locked</Badge>
                    )}
                  </div>
                  <CardTitle className="text-xl text-white">{category.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px]">
                    {category.description}
                  </p>
                  
                  {!unlocked && (
                    <div className="mt-6 flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-white">{formatPrice(category.priceGhs, category.priceNgn)}</span>
                      <span className="text-sm text-muted-foreground">/ cycle</span>
                    </div>
                  )}
                </CardContent>
                <CardFooter>
                  {unlocked ? (
                    <Button className="w-full" asChild>
                      <Link href={`/vip/${category.id}`}>View Tips</Link>
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full border-primary/50 text-primary hover:bg-primary/10 hover:text-primary" asChild>
                      <Link href={`/vip/${category.id}`}>Purchase Access</Link>
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <div className="bg-card border border-border/50 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 text-sm text-muted-foreground">
        <ShieldAlert className="w-8 h-8 text-primary shrink-0" />
        <p>
          <strong className="text-white block mb-1">Disclaimer</strong>
          Predictions are for informational purposes. Outcomes are not guaranteed — always make your own decisions. Play responsibly.
        </p>
      </div>
    </div>
  );
}
