import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import Layout from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { api, LinkedinAccount } from "@/lib/api";
import { 
  CheckCircle, 
  XCircle, 
  Spinner, 
  LinkedinLogo, 
  ArrowSquareOut,
  Trash,
  Warning,
  ArrowsClockwise,
  Brain,
  Clock,
  Play,
  Globe,
  Buildings,
  Target,
  MagicWand
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { UsageDashboard } from "@/components/UsageDashboard";
import { automationApi, AutomationLog, scraperSettingsApi, ScraperSettings } from "@/lib/api";
import { Slider } from "@/components/ui/slider";

interface BusinessProfile {
  id: number;
  userId: number;
  websiteUrl: string | null;
  businessName: string | null;
  businessDescription: string | null;
  industry: string | null;
  targetAudience: string | null;
  valueProposition: string | null;
  keyProducts: string[] | null;
  suggestedSegments: SuggestedSegment[] | null;
  currentGoal: string | null;
  crawlStatus: string | null;
  lastCrawledAt: string | null;
}

interface SuggestedSegment {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  relevanceScore: number;
  isSelected: boolean;
}

const DEMO_USER_ID = 1;

interface ResearchSchedule {
  id: number;
  userId: number;
  enabled: boolean;
  scheduleTime: string;
  timezone: string;
  lastRunAt: string | null;
  nextRunAt: string | null;
}

export default function SettingsPage() {
  const [location] = useLocation();
  const queryClient = useQueryClient();
  const [isConnecting, setIsConnecting] = useState(false);
  const [scheduleTime, setScheduleTime] = useState("07:00");
  const [isRunningResearch, setIsRunningResearch] = useState(false);

  const { data: linkedinAccounts = [], isLoading } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });

  const connectMutation = useMutation({
    mutationFn: () => api.linkedin.getHostedAuthLink(DEMO_USER_ID),
    onSuccess: (data) => {
      window.open(data.url, '_blank');
      setIsConnecting(true);
      toast.info("LinkedIn authorization opened in a new tab. Complete the process there.");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to start LinkedIn connection");
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: ({ accountId, unipileAccountId }: { accountId: number; unipileAccountId: string }) => 
      api.linkedin.disconnect(accountId, unipileAccountId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['linkedin-accounts'] });
      toast.success("LinkedIn account disconnected");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to disconnect account");
    },
  });

  const syncMutation = useMutation({
    mutationFn: () => api.linkedin.syncAccounts(DEMO_USER_ID),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['linkedin-accounts'] });
      if (data.newAccountsCount > 0) {
        toast.success(`Found and imported ${data.newAccountsCount} LinkedIn account(s)!`);
        setIsConnecting(false);
      } else if (data.totalAccounts > 0) {
        toast.info("Your accounts are already synced.");
      } else {
        toast.info("No connected accounts found. Complete the LinkedIn authorization first.");
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to sync accounts");
    },
  });

  const { data: researchSchedule } = useQuery<ResearchSchedule | null>({
    queryKey: ['research-schedule', DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/research/schedule/${DEMO_USER_ID}`);
      if (!res.ok) return null;
      return res.json();
    },
  });

  const updateScheduleMutation = useMutation({
    mutationFn: async (data: { enabled: boolean; scheduleTime: string }) => {
      const res = await fetch(`/api/research/schedule/${DEMO_USER_ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update schedule');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['research-schedule', DEMO_USER_ID] });
      toast.success("Research schedule updated!");
    },
    onError: () => {
      toast.error("Failed to update schedule");
    },
  });

  const runResearchNow = async () => {
    setIsRunningResearch(true);
    try {
      const res = await fetch(`/api/research/run/${DEMO_USER_ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error('Research failed');
      const result = await res.json();
      toast.success(`Research complete! Found ${result.sources?.length || 0} sources and generated ${result.contentIdeas?.length || 0} content ideas.`);
      queryClient.invalidateQueries({ queryKey: ['research-schedule', DEMO_USER_ID] });
    } catch (error) {
      toast.error("Failed to run research. Check your Sidekick topics.");
    } finally {
      setIsRunningResearch(false);
    }
  };

  useEffect(() => {
    if (researchSchedule?.scheduleTime) {
      setScheduleTime(researchSchedule.scheduleTime);
    }
  }, [researchSchedule]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkedinStatus = params.get('linkedin');
    
    if (linkedinStatus === 'connected') {
      toast.success("LinkedIn account connected successfully!");
      queryClient.invalidateQueries({ queryKey: ['linkedin-accounts'] });
      window.history.replaceState({}, '', '/settings');
      setIsConnecting(false);
    } else if (linkedinStatus === 'failed') {
      toast.error("Failed to connect LinkedIn account. Please try again.");
      window.history.replaceState({}, '', '/settings');
      setIsConnecting(false);
    }
  }, [location, queryClient]);

  const hasConnectedAccount = linkedinAccounts.length > 0;

  return (
    <Layout>
      <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
        <div>
          <h1 className="text-3xl font-heading font-bold text-foreground" data-testid="text-page-title">Settings</h1>
          <p className="text-muted-foreground">Manage your preferences and integrations.</p>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile Settings</CardTitle>
              <CardDescription>Update your personal information and authority profile.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Display Name</Label>
                <Input id="name" defaultValue="Dr. Alex Rivera" data-testid="input-name" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" defaultValue="alex@15signals.com" data-testid="input-email" />
              </div>
            </CardContent>
          </Card>

          <BusinessProfileSection userId={DEMO_USER_ID} />

          <Card>
            <CardHeader>
              <CardTitle>LinkedIn Integration</CardTitle>
              <CardDescription>Connect your LinkedIn account to enable post monitoring and engagement tracking.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Spinner className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : hasConnectedAccount ? (
                <div className="space-y-4">
                  {linkedinAccounts.map((account: LinkedinAccount) => (
                    <div 
                      key={account.id} 
                      className="flex items-center justify-between p-4 border rounded-lg bg-card"
                      data-testid={`card-linkedin-account-${account.id}`}
                    >
                      <div className="flex items-center gap-4">
                        {account.avatar ? (
                          <img 
                            src={account.avatar} 
                            alt={account.linkedinUsername}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-[#0077b5] rounded-full flex items-center justify-center text-white">
                            <LinkedinLogo weight="fill" size={24} />
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{account.linkedinUsername}</h4>
                            <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                              <CheckCircle weight="fill" className="mr-1 h-3 w-3" />
                              Connected
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Connected on {new Date(account.connectedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {account.profileUrl && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => window.open(account.profileUrl!, '_blank')}
                            data-testid={`button-view-profile-${account.id}`}
                          >
                            <ArrowSquareOut className="h-4 w-4" />
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => disconnectMutation.mutate({ 
                            accountId: account.id, 
                            unipileAccountId: account.unipileAccountId 
                          })}
                          disabled={disconnectMutation.isPending}
                          data-testid={`button-disconnect-${account.id}`}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg bg-muted/30">
                  <div className="w-16 h-16 bg-[#0077b5] rounded-full flex items-center justify-center text-white mb-4">
                    <LinkedinLogo weight="fill" size={32} />
                  </div>
                  <h4 className="font-medium text-lg mb-2">Connect Your LinkedIn Account</h4>
                  <p className="text-sm text-muted-foreground text-center mb-4 max-w-md">
                    Link your LinkedIn account to start monitoring posts, tracking engagement opportunities, 
                    and building your personal brand strategically.
                  </p>
                  <Button 
                    onClick={() => connectMutation.mutate()}
                    disabled={connectMutation.isPending || isConnecting}
                    className="gap-2"
                    data-testid="button-connect-linkedin"
                  >
                    {(connectMutation.isPending || isConnecting) ? (
                      <>
                        <Spinner className="h-4 w-4 animate-spin" />
                        {isConnecting ? 'Waiting for connection...' : 'Connecting...'}
                      </>
                    ) : (
                      <>
                        <LinkedinLogo weight="fill" className="h-4 w-4" />
                        Connect LinkedIn
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-3">
                    Secured by Unipile. Your credentials are never stored.
                  </p>
                </div>
              )}

              {isConnecting && !hasConnectedAccount && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
                  <div className="flex items-center gap-2">
                    <Warning weight="fill" className="h-4 w-4" />
                    <span className="text-sm">
                      Complete the LinkedIn authorization in the new tab, then click Sync.
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => syncMutation.mutate()}
                    disabled={syncMutation.isPending}
                    className="gap-2 border-amber-300 hover:bg-amber-100"
                    data-testid="button-sync-accounts"
                  >
                    {syncMutation.isPending ? (
                      <Spinner className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowsClockwise className="h-4 w-4" />
                    )}
                    Sync Accounts
                  </Button>
                </div>
              )}

              {!hasConnectedAccount && !isConnecting && (
                <div className="flex justify-center pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => syncMutation.mutate()}
                    disabled={syncMutation.isPending}
                    className="gap-2 text-muted-foreground"
                    data-testid="button-manual-sync"
                  >
                    {syncMutation.isPending ? (
                      <Spinner className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowsClockwise className="h-4 w-4" />
                    )}
                    Already authorized? Click to sync
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Configure how you want to be alerted for new opportunities.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Email Alerts</Label>
                  <p className="text-sm text-muted-foreground">Receive daily summaries of high-fit prospects.</p>
                </div>
                <Switch defaultChecked data-testid="switch-email-alerts" />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Real-time Slack Pings</Label>
                  <p className="text-sm text-muted-foreground">Get notified instantly for 90+ score matches.</p>
                </div>
                <Switch data-testid="switch-slack-alerts" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-primary" />
                <CardTitle>Deep Research Agent</CardTitle>
              </div>
              <CardDescription>
                Automatically research your topics and fill your Discovery feed with fresh inspiration.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Enable Automatic Research</Label>
                  <p className="text-sm text-muted-foreground">
                    AI will research your Sidekick topics daily and generate content ideas.
                  </p>
                </div>
                <Switch 
                  checked={researchSchedule?.enabled || false}
                  onCheckedChange={(enabled) => {
                    updateScheduleMutation.mutate({ enabled, scheduleTime });
                  }}
                  disabled={updateScheduleMutation.isPending}
                  data-testid="switch-research-enabled"
                />
              </div>
              
              <Separator />
              
              <div className="space-y-3">
                <Label className="text-base">Research Time</Label>
                <div className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <Input 
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    onBlur={() => {
                      if (researchSchedule?.enabled) {
                        updateScheduleMutation.mutate({ enabled: true, scheduleTime });
                      }
                    }}
                    className="w-32"
                    data-testid="input-research-time"
                  />
                  <span className="text-sm text-muted-foreground">Daily</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Research will run at this time using your configured Sidekick topics.
                </p>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Run Research Now</Label>
                  <p className="text-sm text-muted-foreground">
                    Manually trigger a deep research session on your topics.
                  </p>
                </div>
                <Button 
                  onClick={runResearchNow}
                  disabled={isRunningResearch}
                  className="gap-2"
                  data-testid="button-run-research"
                >
                  {isRunningResearch ? (
                    <>
                      <Spinner className="h-4 w-4 animate-spin" />
                      Researching...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Run Now
                    </>
                  )}
                </Button>
              </div>

              {researchSchedule?.lastRunAt && (
                <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg">
                  Last research: {new Date(researchSchedule.lastRunAt).toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>

          {linkedinAccounts.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-heading font-semibold">API Usage & Limits</h2>
              <UsageDashboard linkedinAccountId={linkedinAccounts[0].id} />
            </div>
          )}

          <ScraperLimitsSection userId={DEMO_USER_ID} />

          <AutomationLogsSection userId={DEMO_USER_ID} />

          <div className="flex justify-end gap-4">
            <Button variant="outline" data-testid="button-cancel">Cancel</Button>
            <Button data-testid="button-save">Save Changes</Button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

// Automation Logs Section Component
function AutomationLogsSection({ userId }: { userId: number }) {
  const [providerFilter, setProviderFilter] = useState<string>('all');
  
  const { data: logsData, isLoading } = useQuery({
    queryKey: ['automation-logs', userId, providerFilter],
    queryFn: () => automationApi.getLogs(userId, 20, providerFilter === 'all' ? undefined : providerFilter),
    refetchInterval: 30000,
  });

  const logs = logsData?.logs || [];
  
  const providers = [
    { value: 'all', label: 'All Platforms' },
    { value: 'linkedin', label: 'LinkedIn' },
    { value: 'quora', label: 'Quora' },
    { value: 'reddit', label: 'Reddit' },
    { value: 'sidekick', label: 'Sidekick' },
    { value: 'apify', label: 'Apify' },
    { value: 'research', label: 'Research' },
  ];

  const formatDuration = (ms?: number) => {
    if (!ms) return '-';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500/20 text-green-600">Completed</Badge>;
      case 'running':
        return <Badge className="bg-blue-500/20 text-blue-600">Running</Badge>;
      case 'failed':
        return <Badge className="bg-red-500/20 text-red-600">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getProviderBadge = (provider: string) => {
    switch (provider) {
      case 'linkedin':
        return <Badge variant="outline" className="text-blue-600 border-blue-300">LinkedIn</Badge>;
      case 'quora':
        return <Badge variant="outline" className="text-orange-600 border-orange-300">Quora</Badge>;
      case 'reddit':
        return <Badge variant="outline" className="text-red-600 border-red-300">Reddit</Badge>;
      case 'research':
        return <Badge variant="outline" className="text-purple-600 border-purple-300">Research</Badge>;
      case 'sidekick':
        return <Badge variant="outline" className="text-rose-600 border-rose-300">Sidekick</Badge>;
      case 'apify':
        return <Badge variant="outline" className="text-green-600 border-green-300">Apify</Badge>;
      default:
        return <Badge variant="outline">{provider}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-heading font-semibold">Automation Logs</h2>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Recent Activity
              </CardTitle>
              <CardDescription>
                Track all scraper and research runs with query details and results
              </CardDescription>
            </div>
            <select
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
              className="px-3 py-1.5 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              data-testid="select-automation-provider"
            >
              {providers.map(p => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-12 bg-muted animate-pulse rounded" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No automation runs yet</p>
              <p className="text-sm">Run a search in the Discovery page to see logs</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {logs.map(log => (
                <div 
                  key={log.id} 
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  data-testid={`automation-log-${log.id}`}
                >
                  <div className="flex items-center gap-3">
                    {getProviderBadge(log.provider)}
                    <div>
                      <div className="text-sm font-medium">
                        {log.taskType} {log.query && <span className="text-muted-foreground">• "{log.query?.slice(0, 40)}{log.query && log.query.length > 40 ? '...' : ''}"</span>}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(log.startedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-muted-foreground">{formatDuration(log.durationMs)}</span>
                    {log.itemsFound !== undefined && log.itemsFound !== null && (
                      <span className="font-medium text-red-600">{log.itemsFound} items</span>
                    )}
                    {getStatusBadge(log.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Scraper Limits Section Component
function ScraperLimitsSection({ userId }: { userId: number }) {
  const queryClient = useQueryClient();
  
  const { data: settings, isLoading } = useQuery({
    queryKey: ['scraper-settings', userId],
    queryFn: () => scraperSettingsApi.get(userId),
  });

  const updateMutation = useMutation({
    mutationFn: (updates: Partial<ScraperSettings>) => 
      scraperSettingsApi.update(userId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scraper-settings', userId] });
      toast.success('Scraper limits updated');
    },
    onError: () => {
      toast.error('Failed to update limits');
    },
  });

  const handleSliderChange = (key: 'linkedinLimit' | 'quoraLimit' | 'redditLimit', value: number[]) => {
    updateMutation.mutate({ [key]: value[0] });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-heading font-semibold">Scraper Limits</h2>
        <Card>
          <CardContent className="pt-6">
            <div className="h-32 bg-muted animate-pulse rounded" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-heading font-semibold">Scraper Limits</h2>
      <Card>
        <CardHeader>
          <CardTitle>Content Discovery Limits</CardTitle>
          <CardDescription>
            Configure how many posts to fetch from each platform
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Badge variant="outline" className="text-blue-600 border-blue-300">LinkedIn</Badge>
                Posts per search
              </Label>
              <span className="font-medium text-lg" data-testid="linkedin-limit-value">
                {settings?.linkedinLimit || 20}
              </span>
            </div>
            <Slider
              value={[settings?.linkedinLimit || 20]}
              onValueCommit={(value) => handleSliderChange('linkedinLimit', value)}
              min={5}
              max={100}
              step={5}
              data-testid="slider-linkedin-limit"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Badge variant="outline" className="text-orange-600 border-orange-300">Quora</Badge>
                Questions per search
              </Label>
              <span className="font-medium text-lg" data-testid="quora-limit-value">
                {settings?.quoraLimit || 20}
              </span>
            </div>
            <Slider
              value={[settings?.quoraLimit || 20]}
              onValueCommit={(value) => handleSliderChange('quoraLimit', value)}
              min={5}
              max={100}
              step={5}
              data-testid="slider-quora-limit"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Badge variant="outline" className="text-red-600 border-red-300">Reddit</Badge>
                Posts per search
              </Label>
              <span className="font-medium text-lg" data-testid="reddit-limit-value">
                {settings?.redditLimit || 20}
              </span>
            </div>
            <Slider
              value={[settings?.redditLimit || 20]}
              onValueCommit={(value) => handleSliderChange('redditLimit', value)}
              min={5}
              max={100}
              step={5}
              data-testid="slider-reddit-limit"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Higher limits fetch more content but may take longer and use more API credits.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

// Business Profile Section Component
function BusinessProfileSection({ userId }: { userId: number }) {
  const queryClient = useQueryClient();
  const [websiteUrl, setWebsiteUrl] = useState("");
  
  const { data: profile, isLoading } = useQuery<BusinessProfile | null>({
    queryKey: ['business-profile', userId],
    queryFn: async () => {
      const res = await fetch(`/api/business-profile/${userId}`);
      if (!res.ok) return null;
      return res.json();
    },
  });
  
  const crawlMutation = useMutation({
    mutationFn: async (data: { websiteUrl: string; currentGoal?: string }) => {
      const res = await fetch(`/api/business-profile/${userId}/crawl`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to crawl website');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-profile', userId] });
      toast.success("Website analyzed! Your business profile is ready.");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
  
  useEffect(() => {
    if (profile?.websiteUrl) {
      setWebsiteUrl(profile.websiteUrl);
    }
  }, [profile]);
  
  const handleCrawl = () => {
    if (!websiteUrl.trim()) {
      toast.error("Please enter a website URL");
      return;
    }
    
    let url = websiteUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    
    crawlMutation.mutate({ websiteUrl: url });
  };
  
  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="h-32 bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-rose-500" />
          <CardTitle>Business Profile</CardTitle>
        </div>
        <CardDescription>
          Help your Sidekick understand your business by adding your website. We'll analyze it to suggest the best audience segments for your goals.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <Label>Website URL</Label>
          <div className="flex gap-2">
            <Input
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://yourwebsite.com"
              className="flex-1"
              data-testid="input-website-url"
            />
            <Button
              onClick={handleCrawl}
              disabled={crawlMutation.isPending || !websiteUrl.trim()}
              className="gap-2"
              data-testid="button-crawl-website"
            >
              {crawlMutation.isPending ? (
                <>
                  <Spinner className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <MagicWand className="h-4 w-4" />
                  Analyze
                </>
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            We'll crawl your website to understand your business, products, and target audience.
          </p>
        </div>
        
        {profile && profile.crawlStatus === 'completed' && (
          <>
            <Separator />
            
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Buildings className="h-4 w-4 text-muted-foreground" />
                <h4 className="font-medium">Extracted Profile</h4>
                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 text-xs">
                  <CheckCircle weight="fill" className="mr-1 h-3 w-3" />
                  Analyzed
                </Badge>
              </div>
              
              <div className="grid gap-3 p-4 bg-slate-50 rounded-lg">
                {profile.businessName && (
                  <div>
                    <span className="text-xs text-muted-foreground">Business Name</span>
                    <p className="font-medium">{profile.businessName}</p>
                  </div>
                )}
                {profile.industry && (
                  <div>
                    <span className="text-xs text-muted-foreground">Industry</span>
                    <p className="text-sm">{profile.industry}</p>
                  </div>
                )}
                {profile.businessDescription && (
                  <div>
                    <span className="text-xs text-muted-foreground">About</span>
                    <p className="text-sm">{profile.businessDescription}</p>
                  </div>
                )}
                {profile.valueProposition && (
                  <div>
                    <span className="text-xs text-muted-foreground">Value Proposition</span>
                    <p className="text-sm">{profile.valueProposition}</p>
                  </div>
                )}
                {profile.targetAudience && (
                  <div>
                    <span className="text-xs text-muted-foreground">Target Audience</span>
                    <p className="text-sm">{profile.targetAudience}</p>
                  </div>
                )}
              </div>
              
              {profile.lastCrawledAt && (
                <p className="text-xs text-muted-foreground">
                  Last analyzed: {new Date(profile.lastCrawledAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </>
        )}
        
        {profile && profile.crawlStatus === 'crawling' && (
          <div className="flex items-center gap-2 p-4 bg-blue-50 rounded-lg">
            <Spinner className="h-4 w-4 animate-spin text-blue-600" />
            <span className="text-sm text-blue-700">Analyzing your website...</span>
          </div>
        )}
        
        {profile && profile.crawlStatus === 'failed' && (
          <div className="flex items-center gap-2 p-4 bg-red-50 rounded-lg">
            <XCircle className="h-4 w-4 text-red-600" />
            <span className="text-sm text-red-700">Failed to analyze website. Please try again.</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
