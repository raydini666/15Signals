import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import SetupPage from "@/pages/setup";
import MonitorPage from "@/pages/monitor";
import AnalysisPage from "@/pages/analysis";
import SavedAnalysisPage from "@/pages/saved-analysis";
import SettingsPage from "@/pages/settings";
import TrendingPage from "@/pages/trending";
import EngagePage from "@/pages/engage";
import SidekickPage from "@/pages/sidekick";
import PerformancePage from "@/pages/performance";
import PodPage from "@/pages/pod";
import MyPostsPage from "@/pages/my-posts";
import ConnectionsPage from "@/pages/connections";
import NetworkAnalyticsPage from "@/pages/network-analytics";
import EngagementAnalysisPage from "@/pages/engagement-analysis";
import DiscoveryPage from "@/pages/discovery";
import DashboardPage from "@/pages/dashboard";
import ProfileInsightsPage from "@/pages/profile-insights";
import KnowledgeBriefingPage from "@/pages/knowledge-briefing";

function Router() {
  return (
    <Switch>
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/setup" component={SetupPage} />
      <Route path="/monitor" component={MonitorPage} />
      <Route path="/trending" component={TrendingPage} />
      <Route path="/engage" component={EngagePage} />
      <Route path="/pod" component={PodPage} />
      <Route path="/sidekick" component={SidekickPage} />
      <Route path="/performance" component={PerformancePage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/my-posts" component={MyPostsPage} />
      <Route path="/connections" component={ConnectionsPage} />
      <Route path="/analytics" component={NetworkAnalyticsPage} />
      <Route path="/engagement-analysis" component={EngagementAnalysisPage} />
      <Route path="/discovery" component={DiscoveryPage} />
      <Route path="/profile-insights" component={ProfileInsightsPage} />
      <Route path="/knowledge-briefing" component={KnowledgeBriefingPage} />
      <Route path="/post/:id" component={AnalysisPage} />
      
      {/* Default redirect to dashboard */}
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <Router />
    </QueryClientProvider>
  );
}

export default App;
