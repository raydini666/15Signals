import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Star, 
  ArrowRight,
  Users,
  Lightning,
  Eye,
  ChatCircle,
  TrendUp,
  TrendDown,
  DownloadSimple,
  CaretRight
} from "@phosphor-icons/react";

export default function NetworkAnalyticsPage() {
  const stats = [
    { 
      label: "Total Connections", 
      value: "2,845", 
      change: "+124 this week", 
      trend: "up",
      icon: Users 
    },
    { 
      label: "Engagement Rate", 
      value: "4.2%", 
      change: "+0.5% vs last week", 
      trend: "up",
      icon: Lightning 
    },
    { 
      label: "Profile Views", 
      value: "1,204", 
      change: "+15% spike", 
      trend: "up",
      icon: Eye 
    },
    { 
      label: "Chat Response", 
      value: "18%", 
      change: "-2% needs attention", 
      trend: "down",
      icon: ChatCircle 
    }
  ];

  const funnelStages = [
    { label: "Followers", value: "5,420", percentage: 100, conversionRate: "32%" },
    { label: "Connected", value: "1,734", percentage: 75, conversionRate: "68%" },
    { label: "Viewed", value: "1,180", percentage: 50, conversionRate: "24%" },
    { label: "Engaged", value: "283", percentage: 30, conversionRate: "15%" },
    { label: "Chat", value: "42", percentage: 10, isLast: true }
  ];

  const topEngagers = [
    { name: "Sarah L.", title: "VP of Engineering @ Stripe", score: "+24" },
    { name: "David K.", title: "Product Lead @ Meta", score: "+18" },
    { name: "Emily R.", title: "Founder @ TechFlow", score: "+12" },
    { name: "Michael T.", title: "Sr. Recruiter @ Amazon", score: "+5", muted: true }
  ];

  const industries = [
    { name: "Fintech", percentage: 45, color: "bg-rose-600" },
    { name: "SaaS / Enterprise", percentage: 30, color: "bg-slate-600" },
    { name: "Healthcare", percentage: 15, color: "bg-slate-400" }
  ];

  const jobRoles = [
    { name: "Founders / C-Suite", percentage: 40, color: "bg-rose-600" },
    { name: "VPs / Directors", percentage: 30, color: "bg-slate-600" },
    { name: "IC / Manager", percentage: 20, color: "bg-slate-400" }
  ];

  return (
    <Layout>
      <div className="flex flex-col h-full">
        <header className="flex-shrink-0 px-6 py-5 border-b bg-white/95 backdrop-blur z-10">
          <div className="flex flex-wrap justify-between items-end gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-slate-900 text-3xl font-black leading-tight tracking-tight" data-testid="page-title">
                Network Analytics
              </h1>
              <p className="text-slate-500 text-base">Track your networking performance and health.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex bg-slate-100 border border-slate-200 rounded-lg p-1">
                <button className="px-4 py-1.5 rounded bg-white text-rose-600 text-sm font-bold shadow-sm ring-1 ring-black/5">7D</button>
                <button className="px-4 py-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-white/50 text-sm font-medium transition-colors">30D</button>
                <button className="px-4 py-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-white/50 text-sm font-medium transition-colors">3M</button>
                <button className="px-4 py-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-white/50 text-sm font-medium transition-colors">YTD</button>
              </div>
              <Button variant="outline" className="gap-2" data-testid="button-export">
                <DownloadSimple className="h-5 w-5" />
                <span className="hidden sm:inline">Export Report</span>
              </Button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-[1200px] mx-auto flex flex-col gap-6 pb-10">
            
            <div className="w-full rounded-xl overflow-hidden relative shadow-lg group">
              <div className="absolute inset-0 bg-gradient-to-r from-rose-600/95 to-slate-900 opacity-95"></div>
              <div className="relative p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start sm:items-end justify-between">
                <div className="flex flex-col gap-3 max-w-2xl">
                  <div className="flex items-center gap-2 text-white/90">
                    <Star weight="fill" className="h-5 w-5 text-yellow-300" />
                    <span className="text-sm font-bold uppercase tracking-wider">AI Executive Summary</span>
                  </div>
                  <h3 className="text-white text-2xl sm:text-3xl font-bold leading-tight">
                    Engagement with Fintech leaders is up <span className="text-white bg-white/20 px-1 rounded">+15%</span>.
                  </h3>
                  <p className="text-white/90 text-base leading-relaxed font-medium">
                    However, conversion from 'View' to 'Chat' has dropped slightly. Consider personalizing your connection requests with industry-specific insights to boost response rates.
                  </p>
                </div>
                <Button 
                  className="flex-shrink-0 bg-white text-rose-600 hover:bg-slate-50 font-bold shadow-md gap-2"
                  data-testid="button-view-recommendations"
                >
                  View Recommendations
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((stat) => (
                <Card 
                  key={stat.label} 
                  className="hover:border-rose-500/50 transition-colors shadow-sm"
                  data-testid={`stat-${stat.label.toLowerCase().replace(' ', '-')}`}
                >
                  <CardContent className="p-5 flex flex-col justify-between h-32">
                    <div className="flex justify-between items-start">
                      <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
                      <stat.icon className="h-5 w-5 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-slate-900 text-3xl font-bold">{stat.value}</p>
                      <div className="flex items-center gap-1 mt-1">
                        {stat.trend === "up" ? (
                          <>
                            <TrendUp className="h-4 w-4 text-emerald-600" />
                            <p className="text-emerald-600 text-xs font-bold">{stat.change}</p>
                          </>
                        ) : (
                          <>
                            <TrendDown className="h-4 w-4 text-orange-500" />
                            <p className="text-orange-500 text-xs font-bold">{stat.change}</p>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="shadow-sm">
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-slate-900 text-lg font-bold">Network Pipeline Funnel</h3>
                  <button className="text-rose-600 text-sm font-bold hover:underline">View Details</button>
                </div>
                <div className="flex flex-col md:flex-row gap-2 w-full overflow-x-auto pb-2">
                  {funnelStages.map((stage, idx) => (
                    <div key={stage.label} className="flex-1 flex items-center">
                      <div className="flex-1 min-w-[140px] flex flex-col gap-2 group cursor-pointer">
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-rose-600 rounded-full transition-all" 
                            style={{ width: `${stage.percentage}%` }}
                          />
                        </div>
                        <div className={`p-3 rounded-lg border transition-all ${
                          stage.isLast 
                            ? "bg-rose-50/50 border-rose-500 border-dashed" 
                            : "bg-slate-50 border-slate-200 group-hover:border-rose-500/50"
                        }`}>
                          <p className={`text-xs uppercase font-bold tracking-wider mb-1 ${
                            stage.isLast ? "text-rose-600" : "text-slate-500"
                          }`}>{stage.label}</p>
                          <p className="text-slate-900 text-xl font-bold">{stage.value}</p>
                        </div>
                      </div>
                      {!stage.isLast && (
                        <div className="hidden md:flex flex-col items-center justify-center w-8 shrink-0 relative top-3">
                          <span className="text-slate-500 text-[10px] font-mono mb-1">{stage.conversionRate}</span>
                          <CaretRight className="h-4 w-4 text-slate-300" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 shadow-sm">
                <CardContent className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-slate-900 text-lg font-bold">Connection Growth</h3>
                      <p className="text-slate-500 text-sm">Net new connections over last 30 days</p>
                    </div>
                    <div className="bg-slate-100 p-1 rounded-lg flex text-xs font-bold border border-slate-200">
                      <button className="px-3 py-1 bg-white text-slate-900 rounded shadow-sm border border-slate-200">Total</button>
                      <button className="px-3 py-1 text-slate-500 hover:text-slate-900">New</button>
                    </div>
                  </div>
                  <div className="w-full h-64 relative">
                    <div className="absolute inset-0 flex flex-col justify-between text-slate-400 text-xs">
                      <div className="flex items-center w-full border-b border-slate-200 h-0"><span className="-ml-8 w-6 text-right">3k</span></div>
                      <div className="flex items-center w-full border-b border-slate-200 h-0"><span className="-ml-8 w-6 text-right">2k</span></div>
                      <div className="flex items-center w-full border-b border-slate-200 h-0"><span className="-ml-8 w-6 text-right">1k</span></div>
                      <div className="flex items-center w-full border-b border-slate-200 h-0"><span className="-ml-8 w-6 text-right">0</span></div>
                    </div>
                    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                      <defs>
                        <linearGradient id="gradient" x1="0%" x2="0%" y1="0%" y2="100%">
                          <stop offset="0%" style={{ stopColor: "#DC2626", stopOpacity: 0.2 }} />
                          <stop offset="100%" style={{ stopColor: "#DC2626", stopOpacity: 0 }} />
                        </linearGradient>
                      </defs>
                      <path d="M0,80 C10,75 20,78 30,65 C40,55 50,60 60,45 C70,35 80,40 90,20 L100,15 L100,100 L0,100 Z" fill="url(#gradient)" />
                      <path d="M0,80 C10,75 20,78 30,65 C40,55 50,60 60,45 C70,35 80,40 90,20 L100,15" fill="none" stroke="#DC2626" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                      <circle cx="60" cy="45" r="3" fill="white" stroke="#DC2626" strokeWidth="2" />
                    </svg>
                    <div className="absolute top-[35%] left-[58%] bg-slate-900 text-white text-xs px-2 py-1 rounded shadow-xl z-20">
                      2,140
                    </div>
                  </div>
                  <div className="flex justify-between text-slate-500 text-xs mt-2 px-2">
                    <span>Nov 1</span>
                    <span>Nov 8</span>
                    <span>Nov 15</span>
                    <span>Nov 22</span>
                    <span>Nov 29</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardContent className="p-6 flex flex-col h-full">
                  <h3 className="text-slate-900 text-lg font-bold mb-4">Top Engagers</h3>
                  <div className="flex flex-col gap-4 overflow-y-auto max-h-[300px] pr-1">
                    {topEngagers.map((engager, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-slate-100"
                        data-testid={`engager-${idx}`}
                      >
                        <div className="w-10 h-10 rounded-full bg-slate-200 shrink-0 border border-slate-200 flex items-center justify-center text-sm font-bold text-slate-600">
                          {engager.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-slate-900 text-sm font-bold truncate">{engager.name}</p>
                          <p className="text-slate-500 text-xs truncate">{engager.title}</p>
                        </div>
                        <div className={`font-bold text-sm px-2 py-0.5 rounded-full ${
                          engager.muted 
                            ? "text-slate-500 bg-slate-50" 
                            : "text-emerald-600 bg-emerald-50"
                        }`}>{engager.score}</div>
                      </div>
                    ))}
                  </div>
                  <button className="w-full mt-auto pt-4 text-rose-600 text-sm font-bold hover:text-rose-800 transition-colors">
                    View All Connections
                  </button>
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-sm">
              <CardContent className="p-6">
                <h3 className="text-slate-900 text-lg font-bold mb-6">Demographic Alignment</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="flex flex-col gap-4">
                    <h4 className="text-slate-500 text-sm font-bold uppercase tracking-wide">Top Industries</h4>
                    {industries.map((industry) => (
                      <div key={industry.name} className="flex flex-col gap-1">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-900 font-medium">{industry.name}</span>
                          <span className="text-slate-900 font-bold">{industry.percentage}%</span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${industry.color}`} 
                            style={{ width: `${industry.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-4">
                    <h4 className="text-slate-500 text-sm font-bold uppercase tracking-wide">Job Roles</h4>
                    <div className="flex items-center gap-6">
                      <div className="relative w-32 h-32 shrink-0">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-slate-100"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3.8"
                          />
                          <path
                            className="text-rose-600"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeDasharray="40, 100"
                            strokeWidth="3.8"
                          />
                          <path
                            className="text-slate-600"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeDasharray="30, 100"
                            strokeDashoffset="-40"
                            strokeWidth="3.8"
                          />
                          <path
                            className="text-slate-400"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            fill="none"
                            stroke="currentColor"
                            strokeDasharray="20, 100"
                            strokeDashoffset="-70"
                            strokeWidth="3.8"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center flex-col">
                          <span className="text-2xl font-bold text-slate-900">2.8k</span>
                          <span className="text-[10px] text-slate-500 uppercase">Total</span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        {jobRoles.map((role) => (
                          <div key={role.name} className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${role.color}`}></div>
                            <p className="text-sm text-slate-900">{role.name} ({role.percentage}%)</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </Layout>
  );
}
