import { useGetActiveCycle, useListPredictions, type Prediction } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Clock, CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";

export default function FreeTips() {
  const { data: activeCycle, isLoading: isCycleLoading } = useGetActiveCycle();
  const { data: predictions, isLoading: isPredictionsLoading } = useListPredictions({
    query: {
      enabled: !!activeCycle?.id,
    }
  });

  const freePredictions = predictions?.filter(p => p.isFree) || [];
  const isLoading = isCycleLoading || isPredictionsLoading;

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <div className="mb-10 text-center">
        <h1 className="text-4xl font-bold text-white mb-4">Free Daily Tips</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Sample our expertise with these free predictions. Upgrade to VIP for our most confident, high-value selections.
        </p>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="bg-card border-border/50 animate-pulse h-48" />
          ))}
        </div>
      ) : activeCycle ? (
        <>
          <div className="mb-6 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" />
              Active Cycle: {activeCycle.title}
            </h2>
            <Badge variant="outline" className="border-primary text-primary">
              {freePredictions.length} Tips Available
            </Badge>
          </div>

          {freePredictions.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-6">
              {freePredictions.map((prediction) => (
                <PredictionCard key={prediction.id} prediction={prediction} />
              ))}
            </div>
          ) : (
            <Card className="bg-card border-border/50 p-12 text-center">
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-medium text-white mb-2">No Free Tips Yet</h3>
              <p className="text-muted-foreground">Our analysts are still working on today's free selections. Check back later.</p>
            </Card>
          )}
        </>
      ) : (
        <Card className="bg-card border-border/50 p-12 text-center">
          <h3 className="text-xl font-medium text-white mb-2">No Active Cycle</h3>
          <p className="text-muted-foreground">There are currently no active prediction cycles.</p>
        </Card>
      )}
    </div>
  );
}

function PredictionCard({ prediction }: { prediction: Prediction }) {
  const getStatusBadge = () => {
    if (prediction.result === "won") {
      return <Badge className="bg-green-500/20 text-green-500 border-green-500/50 hover:bg-green-500/30"><CheckCircle className="w-3 h-3 mr-1"/> Won</Badge>;
    }
    if (prediction.result === "lost") {
      return <Badge className="bg-red-500/20 text-red-500 border-red-500/50 hover:bg-red-500/30"><XCircle className="w-3 h-3 mr-1"/> Lost</Badge>;
    }
    return <Badge variant="outline" className="text-muted-foreground border-muted-foreground/50">Pending</Badge>;
  };

  return (
    <Card className="bg-card border-border/50 hover:border-primary/50 transition-colors relative overflow-hidden group">
      <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
      <CardHeader className="pb-3 border-b border-border/50">
        <div className="flex justify-between items-start gap-4">
          <div>
            <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
              <span className="font-mono">{prediction.categoryIcon}</span>
              {prediction.categoryName}
            </div>
            <CardTitle className="text-lg font-bold text-white">{prediction.match || prediction.title}</CardTitle>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-background rounded-md p-3 border border-border">
            <div className="text-xs text-muted-foreground mb-1">Tip</div>
            <div className="font-semibold text-white">{prediction.tip || "-"}</div>
          </div>
          <div className="bg-background rounded-md p-3 border border-border">
            <div className="text-xs text-muted-foreground mb-1">Odds</div>
            <div className="font-semibold text-primary">{prediction.odds || "-"}</div>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{prediction.content}</p>
        {prediction.scheduledAt && (
          <div className="mt-4 text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Match Time: {format(new Date(prediction.scheduledAt), "MMM d, h:mm a")}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
