import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Sparkle, 
  ArrowRight,
  TrendUp,
  TrendDown,
  UserPlus,
  Lightning,
  Eye,
  ChatCircle,
  ArrowUpRight,
  CheckCircle,
  Circle,
  LinkedinLogo,
  Robot,
  Globe,
  ChatCenteredDots
} from "@phosphor-icons/react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

const DEMO_USER_ID = 1;

export default function DashboardPage() {
  const { data: linkedInAccounts, isLoading: loadingLinkedIn, isError: linkedInError } = useQuery({
    queryKey: ["linkedin-accounts", DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/linkedin/accounts/${DEMO_USER_ID}`);
      if (!res.ok) {
        throw new Error("Failed to fetch LinkedIn accounts");
      }
      return res.json();
    },
    retry: 1,
  });

  const { data: businessProfile, isLoading: loadingProfile, isError: profileError } = useQuery({
    queryKey: ["business-profile", DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/business-profile/${DEMO_USER_ID}`);
      if (!res.ok) {
        // 404 means no profile yet, which is valid
        if (res.status === 404) return null;
        throw new Error("Failed to fetch profile");
      }
      return res.json();
    },
    retry: 1,
  });

  const isChecklistLoading = loadingLinkedIn || loadingProfile;
  const hasChecklistError = linkedInError || profileError;
  const hasLinkedInConnected = Array.isArray(linkedInAccounts) && linkedInAccounts.length > 0;
  const hasSetupICP = businessProfile?.icpSource && businessProfile.icpSource !== "none";
  // Note: Discovery and engagement tracking will be implemented when those features are fully built
  const hasUsedDiscovery = false;
  const hasEngaged = false;

  const gettingStartedSteps = [
    {
      id: "connect_linkedin",
      label: "Connect your LinkedIn account",
      description: "Link your account to start building your personal brand",
      completed: hasLinkedInConnected,
      href: "/settings",
      icon: LinkedinLogo,
    },
    {
      id: "setup_icp",
      label: "Set up your Ideal Client Profile",
      description: "Answer a few questions so The Sidekick knows your audience",
      completed: hasSetupICP,
      href: "/sidekick",
      icon: Robot,
    },
    {
      id: "discover_content",
      label: "Discover trending content",
      description: "Find relevant posts and questions to engage with",
      completed: hasUsedDiscovery,
      href: "/discovery",
      icon: Globe,
    },
    {
      id: "engage",
      label: "Make your first strategic engagement",
      description: "Comment on a post to start building authority",
      completed: hasEngaged,
      href: "/discovery",
      icon: ChatCenteredDots,
    },
  ];

  const completedSteps = gettingStartedSteps.filter(s => s.completed).length;
  const progressPercent = (completedSteps / gettingStartedSteps.length) * 100;
  const allCompleted = completedSteps === gettingStartedSteps.length;

  const activityFeed = [
    {
      icon: UserPlus,
      iconBg: "bg-emerald-100 text-emerald-600",
      title: "New connection: Sarah L.",
      description: "VP of Engineering @ Stripe connected with you.",
      time: "10 min ago"
    },
    {
      icon: Lightning,
      iconBg: "bg-rose-100 text-rose-600",
      title: "Engagement Spike!",
      description: "Your latest post on AI Ethics received 20+ likes and comments.",
      time: "30 min ago"
    },
    {
      icon: ChatCircle,
      iconBg: "bg-slate-100 text-slate-600",
      title: "Conversation prompt with David K.",
      description: 'David mentioned "future of product development" in your last chat. Follow up!',
      time: "1 hour ago"
    },
    {
      icon: Eye,
      iconBg: "bg-rose-100 text-rose-600",
      title: "Your profile was viewed",
      description: "by a Senior Analyst at Goldman Sachs.",
      time: "2 hours ago"
    },
    {
      icon: UserPlus,
      iconBg: "bg-emerald-100 text-emerald-600",
      title: "Connection request accepted by Emily R.",
      description: "Founder @ TechFlow is now in your network.",
      time: "3 hours ago"
    }
  ];

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-1" data-testid="page-title">
              Personalized Action Hub
            </h1>
            <p className="text-slate-500 text-sm md:text-base">
              Your daily digest for proactive networking and growth.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="inline-flex rounded-lg shadow-sm border border-slate-200 bg-white overflow-hidden">
              <button className="px-4 py-1.5 text-sm font-semibold text-rose-600 bg-rose-50 border-r border-slate-200 hover:bg-rose-100">
                Today
              </button>
              <button className="px-4 py-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 border-r border-slate-200 hover:bg-slate-50">
                7D
              </button>
              <button className="px-4 py-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50">
                30D
              </button>
            </div>
            <Button variant="outline" className="gap-2" data-testid="button-new-goal">
              <span className="text-sm">New Goal</span>
            </Button>
          </div>
        </header>

        <section className="relative w-full rounded-2xl overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 shadow-lg mb-6 p-8 md:p-10 text-white">
          <div className="relative z-10 max-w-3xl">
            <div className="flex items-center gap-2 mb-3 text-rose-400 text-xs font-bold tracking-widest uppercase">
              <Sparkle weight="fill" className="h-4 w-4" />
              Daily Briefing
            </div>
            <h2 className="text-2xl md:text-3xl font-bold leading-tight mb-3">
              Engagement with Fintech leaders is up{" "}
              <span className="text-emerald-400">+15%</span>.
            </h2>
            <p className="text-slate-300 text-base md:text-lg leading-relaxed">
              However, conversion from 'View' to 'Chat' has dropped slightly. Consider 
              personalizing your connection requests with industry-specific insights to boost 
              response rates.
            </p>
          </div>
          <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden lg:block">
            <Button 
              variant="outline"
              className="border-slate-600 text-white hover:bg-slate-700 font-semibold gap-2"
              data-testid="button-view-recommendations"
            >
              View Recommendations
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="lg:hidden mt-6">
            <Button 
              variant="outline"
              className="border-slate-600 text-white hover:bg-slate-700 font-semibold gap-2"
            >
              View Recommendations
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>

        {/* Getting Started Checklist */}
        {!allCompleted && (
          <Card className="shadow-sm mb-6 border-rose-100" data-testid="getting-started-checklist">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Getting Started</h3>
                  <p className="text-slate-500 text-sm">
                    {hasChecklistError ? "Unable to load status" : isChecklistLoading ? "Loading..." : `${completedSteps} of ${gettingStartedSteps.length} steps complete`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-rose-500 rounded-full transition-all duration-500 ${isChecklistLoading ? 'animate-pulse' : ''}`}
                      style={{ width: isChecklistLoading ? '30%' : `${progressPercent}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-slate-600">
                    {isChecklistLoading ? "..." : `${Math.round(progressPercent)}%`}
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                {gettingStartedSteps.map((step) => (
                  <Link 
                    key={step.id} 
                    href={step.href}
                    className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors group"
                    data-testid={`step-${step.id}`}
                  >
                    <div className="shrink-0 mt-0.5">
                      {isChecklistLoading || hasChecklistError ? (
                        <Circle className={`h-5 w-5 ${isChecklistLoading ? 'text-slate-200 animate-pulse' : 'text-slate-300'}`} />
                      ) : step.completed ? (
                        <CheckCircle className="h-5 w-5 text-emerald-500" weight="fill" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300 group-hover:text-rose-400 transition-colors" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isChecklistLoading || hasChecklistError ? 'text-slate-400' : step.completed ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                        {step.label}
                      </p>
                      <p className="text-xs text-slate-500">{step.description}</p>
                    </div>
                    <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${isChecklistLoading || hasChecklistError || step.completed ? 'bg-slate-100' : 'bg-rose-50'}`}>
                      <step.icon className={`h-4 w-4 ${isChecklistLoading || hasChecklistError || step.completed ? 'text-slate-400' : 'text-rose-500'}`} weight="fill" />
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-3">
                <p className="text-slate-500 text-sm font-medium">New Connections</p>
                <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                  <UserPlus className="h-5 w-5 text-emerald-500" />
                </div>
              </div>
              <p className="text-slate-900 text-3xl font-bold mb-1">124</p>
              <div className="flex items-center gap-1 mb-3">
                <TrendUp className="h-4 w-4 text-emerald-600" />
                <p className="text-emerald-600 text-xs font-medium">+15% this week</p>
              </div>
              <Link 
                href="/connections"
                className="text-rose-600 font-semibold text-sm hover:underline flex items-center gap-1"
              >
                Connect <ArrowUpRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-3">
                <p className="text-slate-500 text-sm font-medium">Engagement Rate Goal</p>
                <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                  <TrendUp className="h-5 w-5 text-emerald-500" />
                </div>
              </div>
              <p className="text-slate-900 text-3xl font-bold mb-1">
                4.2%<span className="text-slate-400 text-lg font-normal"> / 5%</span>
              </p>
              <div className="flex items-center gap-1 mb-3">
                <TrendUp className="h-4 w-4 text-emerald-600" />
                <p className="text-emerald-600 text-xs font-medium">+0.5% vs last week</p>
              </div>
              <Link 
                href="/analytics"
                className="text-rose-600 font-semibold text-sm hover:underline flex items-center gap-1"
              >
                Boost Now <ArrowUpRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-3">
                <p className="text-slate-500 text-sm font-medium">Profile Views Goal</p>
                <div className="relative w-16 h-16">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-100"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path
                      className="text-rose-500"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeDasharray="75, 100"
                      strokeWidth="3"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold text-slate-900">75%</span>
                  </div>
                </div>
              </div>
              <p className="text-slate-500 text-xs mb-3">903 / 1200 views</p>
              <Link 
                href="/analytics"
                className="text-rose-600 font-semibold text-sm hover:underline flex items-center gap-1"
              >
                Optimize Profile <ArrowUpRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>

          <Card className="shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-3">
                <p className="text-slate-500 text-sm font-medium">Chat Response Rate</p>
                <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center">
                  <ChatCircle className="h-5 w-5 text-rose-500" />
                </div>
              </div>
              <p className="text-slate-900 text-3xl font-bold mb-1">18%</p>
              <div className="flex items-center gap-1 mb-3">
                <TrendDown className="h-4 w-4 text-rose-500" />
                <p className="text-rose-500 text-xs font-medium">-2% needs attention</p>
              </div>
              <Link 
                href="/connections"
                className="text-rose-600 font-semibold text-sm hover:underline flex items-center gap-1"
              >
                Follow Up <ArrowUpRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-sm">
          <CardContent className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-900">Recent Activity Feed</h3>
              <button className="text-rose-600 text-sm font-bold hover:underline">View All</button>
            </div>
            <div className="flex flex-col divide-y divide-slate-100">
              {activityFeed.map((activity, idx) => (
                <div 
                  key={idx} 
                  className="flex items-start gap-4 py-4 first:pt-0 last:pb-0"
                  data-testid={`activity-${idx}`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${activity.iconBg}`}>
                    <activity.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-900 font-semibold text-sm">{activity.title}</p>
                    <p className="text-slate-500 text-sm truncate">{activity.description}</p>
                  </div>
                  <span className="text-slate-400 text-xs whitespace-nowrap">{activity.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
