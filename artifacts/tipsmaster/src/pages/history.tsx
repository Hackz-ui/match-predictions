import { useAuth } from "@/hooks/use-auth";
import { useGetMyAccess, useGetActiveCycle, useListPayments } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Crown, CreditCard, CheckCircle, Clock, XCircle, Lock } from "lucide-react";

function PaymentStatusBadge({ status }: { status: string }) {
  if (status === "success" || status === "completed")
    return <Badge className="bg-green-500/20 text-green-400 border-green-500/30 gap-1"><CheckCircle className="w-3 h-3" /> Paid</Badge>;
  if (status === "pending")
    return <Badge variant="outline" className="text-muted-foreground gap-1"><Clock className="w-3 h-3" /> Pending</Badge>;
  return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 gap-1"><XCircle className="w-3 h-3" /> {status}</Badge>;
}

export default function History() {
  const { user, token } = useAuth();
  const { data: myAccess, isLoading: accessLoading } = useGetMyAccess({ query: { enabled: !!token } });
  const { data: activeCycle } = useGetActiveCycle();
  const { data: payments, isLoading: paymentsLoading } = useListPayments({ query: { enabled: !!token } });

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-20 text-center max-w-lg">
        <Lock className="w-12 h-12 text-primary mx-auto mb-4 opacity-50" />
        <h2 className="text-2xl font-bold text-white mb-2">Sign In Required</h2>
        <p className="text-muted-foreground mb-6">You need to be logged in to view your access history.</p>
        <Button asChild><Link href="/login">Login</Link></Button>
      </div>
    );
  }

  const isLoading = accessLoading || paymentsLoading;

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-white mb-2">My Access & History</h1>
        <p className="text-muted-foreground">Your current VIP access and payment records.</p>
      </div>

      <div className="mb-10">
        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
          <Crown className="w-5 h-5 text-primary" /> Active VIP Access
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => <Card key={i} className="bg-card border-border/50 animate-pulse h-20" />)}
          </div>
        ) : myAccess && myAccess.length > 0 ? (
          <div className="space-y-3">
            {myAccess.map((access) => {
              const isCurrent = access.cycleId === activeCycle?.id;
              return (
                <Card key={access.id} className={`bg-card border-border/50 ${isCurrent ? 'border-primary/30' : ''}`}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-white">{access.categoryName ?? `Category #${access.categoryId}`}</p>
                        {isCurrent && (
                          <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">Current Cycle</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Cycle: {access.cycleTitle ?? `#${access.cycleId}`} &bull; Granted {new Date(access.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {isCurrent && (
                      <Button size="sm" variant="outline" asChild className="border-primary/50 text-primary hover:bg-primary/10">
                        <Link href={`/vip/${access.categoryId}`}>View Tips</Link>
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="bg-card border-border/50">
            <CardContent className="p-6 text-center">
              <Crown className="w-10 h-10 text-primary mx-auto mb-3 opacity-40" />
              <p className="text-white font-medium mb-1">No VIP access yet</p>
              <p className="text-muted-foreground text-sm mb-4">Unlock a premium category to get started.</p>
              <Button asChild size="sm"><Link href="/vip">Browse VIP Categories</Link></Button>
            </CardContent>
          </Card>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-primary" /> Payment History
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Card key={i} className="bg-card border-border/50 animate-pulse h-20" />)}
          </div>
        ) : payments && payments.length > 0 ? (
          <div className="space-y-3">
            {payments.map((payment) => (
              <Card key={payment.id} className="bg-card border-border/50">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white mb-1">
                      {payment.categoryName ?? `Category #${payment.categoryId}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Ref: {payment.reference} &bull; {new Date(payment.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <PaymentStatusBadge status={payment.status} />
                    <span className="text-sm font-semibold text-white">
                      {payment.currency} {(payment.amount / 100).toLocaleString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-card border-border/50">
            <CardContent className="p-6 text-center">
              <CreditCard className="w-10 h-10 text-primary mx-auto mb-3 opacity-40" />
              <p className="text-white font-medium mb-1">No payments yet</p>
              <p className="text-muted-foreground text-sm">Your payment history will appear here.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
