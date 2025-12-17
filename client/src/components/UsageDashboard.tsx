import { useQuery } from "@tanstack/react-query";
import { usageApi, type UsageSummary, type ProviderLimits } from "@/lib/api";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Warning, Info, CaretDown, CheckCircle, Lightning } from "@phosphor-icons/react";
import { useState } from "react";

interface UsageDashboardProps {
  linkedinAccountId: number;
  compact?: boolean;
}

const ACTION_LABELS: Record<string, string> = {
  connection_request: "Connection Requests",
  profile_view: "Profile Views",
  search: "Search Results",
  message: "Messages",
  comment: "Comments",
  reaction: "Reactions",
  post_retrieval: "Post Retrievals",
  company_profile: "Company Profiles",
  inmail: "InMails",
  relations_sync: "Network Syncs",
};

function getStatusColor(percentage: number): string {
  if (percentage >= 100) return "bg-red-500";
  if (percentage >= 80) return "bg-yellow-500";
  if (percentage >= 50) return "bg-blue-500";
  return "bg-green-500";
}

function getTextColor(percentage: number): string {
  if (percentage >= 100) return "text-red-600";
  if (percentage >= 80) return "text-yellow-600";
  return "text-muted-foreground";
}

export function UsageDashboard({ linkedinAccountId, compact = false }: UsageDashboardProps) {
  const [showTips, setShowTips] = useState(false);

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ["usage-summary", linkedinAccountId],
    queryFn: () => usageApi.getSummary(linkedinAccountId),
    refetchInterval: 60000,
  });

  const { data: limits } = useQuery({
    queryKey: ["usage-limits"],
    queryFn: () => usageApi.getLimits(),
    staleTime: 1000 * 60 * 60,
  });

  if (loadingSummary) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/4"></div>
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!summary) return null;

  const hasWarnings = summary.actionsApproachingLimit.length > 0 || summary.actionsAtLimit.length > 0;
  const activeUsage = summary.usage.filter(u => u.count > 0);

  if (compact) {
    return (
      <Card data-testid="usage-dashboard-compact">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">API Usage Today</CardTitle>
            {hasWarnings && (
              <Badge variant="destructive" className="text-xs">
                <Warning className="w-3 h-3 mr-1" />
                {summary.actionsAtLimit.length > 0 ? "Limit Reached" : "Near Limit"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted-foreground">{summary.totalActionsToday} actions</span>
            {activeUsage.length > 0 && (
              <div className="flex gap-1">
                {activeUsage.slice(0, 3).map((u) => (
                  <div
                    key={u.action}
                    className={`w-2 h-2 rounded-full ${getStatusColor(u.percentage)}`}
                    title={`${ACTION_LABELS[u.action] || u.action}: ${u.count}/${u.limit}`}
                  />
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4" data-testid="usage-dashboard">
      {summary.actionsAtLimit.length > 0 && (
        <Alert variant="destructive" data-testid="alert-limit-reached">
          <Warning className="h-4 w-4" />
          <AlertTitle>Daily Limits Reached</AlertTitle>
          <AlertDescription>
            You've reached the daily limit for: {summary.actionsAtLimit.map(a => ACTION_LABELS[a] || a).join(", ")}. 
            Wait until tomorrow to continue these actions.
          </AlertDescription>
        </Alert>
      )}

      {summary.actionsApproachingLimit.length > 0 && summary.actionsAtLimit.length === 0 && (
        <Alert data-testid="alert-approaching-limit">
          <Info className="h-4 w-4" />
          <AlertTitle>Approaching Limits</AlertTitle>
          <AlertDescription>
            You're close to the daily limit for: {summary.actionsApproachingLimit.map(a => ACTION_LABELS[a] || a).join(", ")}. 
            Consider spacing out your remaining actions.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Lightning className="w-5 h-5 text-primary" />
                LinkedIn API Usage
              </CardTitle>
              <CardDescription>
                Daily usage limits to keep your account safe. Updated: {limits?.lastUpdated || "Dec 2024"}
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">
              {summary.totalActionsToday} total actions today
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {summary.usage.map((item) => (
            <div key={item.action} className="space-y-1" data-testid={`usage-item-${item.action}`}>
              <div className="flex justify-between text-sm">
                <span className="font-medium">{ACTION_LABELS[item.action] || item.action}</span>
                <span className={getTextColor(item.percentage)}>
                  {item.count} / {item.limit}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Progress value={item.percentage} className="h-2 flex-1" />
                <span className="text-xs text-muted-foreground w-10 text-right">{item.percentage}%</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {summary.recommendations.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="space-y-2 text-sm text-muted-foreground">
              {summary.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  {rec}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Collapsible open={showTips} onOpenChange={setShowTips}>
        <Card>
          <CollapsibleTrigger className="w-full">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">General Tips for Safe Usage</CardTitle>
                <CaretDown className={`w-4 h-4 transition-transform ${showTips ? "rotate-180" : ""}`} />
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="pt-0">
              <ul className="space-y-2 text-sm text-muted-foreground">
                {summary.generalTips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}
