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
  Robot
} from "@phosphor-icons/react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

const DEMO_USER_ID = 1;

interface OnboardingProgress {
  linkedInConnectedAt: string | null;
  profileAnalyzedAt: string | null;
  icpCompletedAt: string | null;
  contentDiscoveredAt: string | null;
  firstEngagementAt: string | null;
}

export default function DashboardPage() {
  const { data: onboardingProgress, isLoading: loadingProgress, isError: progressError } = useQuery<OnboardingProgress | null>({
    queryKey: ["onboarding-progress", DEMO_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/onboarding-progress/${DEMO_USER_ID}`);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error("Failed to fetch onboarding progress");
      }
      return res.json();
    },
    retry: 1,
  });

  const completedStepsCount = onboardingProgress ? [
    onboardingProgress.linkedInConnectedAt,
    onboardingProgress.profileAnalyzedAt,
    onboardingProgress.icpCompletedAt,
    onboardingProgress.contentDiscoveredAt,
    onboardingProgress.firstEngagementAt,
  ].filter(Boolean).length : 0;
  
  const totalSteps = 5;
  const progressPercent = (completedStepsCount / totalSteps) * 100;
  const allCompleted = completedStepsCount === totalSteps;
  const showGettingStarted = !allCompleted && !progressError;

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

        {/* Getting Started Summary Card */}
        {showGettingStarted && (
          <Link href="/sidekick" data-testid="getting-started-summary">
            <Card className="shadow-sm mb-6 border-rose-100 hover:shadow-md transition-shadow cursor-pointer group">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="shrink-0 w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center">
                  <Robot className="h-5 w-5 text-rose-500" weight="fill" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 group-hover:text-rose-600 transition-colors">
                    {loadingProgress ? "Loading..." : `${completedStepsCount} of ${totalSteps} setup tasks complete`}
                  </h3>
                  <p className="text-xs text-slate-500">Click to continue setting up your Sidekick</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-rose-500 rounded-full transition-all duration-500 ${loadingProgress ? 'animate-pulse' : ''}`}
                      style={{ width: loadingProgress ? '30%' : `${progressPercent}%` }}
                    />
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-rose-500 transition-colors" />
                </div>
              </CardContent>
            </Card>
          </Link>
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
