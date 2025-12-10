import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import SetupPage from "@/pages/setup";
import MonitorPage from "@/pages/monitor";
import AnalysisPage from "@/pages/analysis";

function Router() {
  return (
    <Switch>
      <Route path="/setup" component={SetupPage} />
      <Route path="/monitor" component={MonitorPage} />
      <Route path="/post/:id" component={AnalysisPage} />
      
      {/* Default redirect to setup for the prototype flow */}
      <Route path="/">
        <Redirect to="/setup" />
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
