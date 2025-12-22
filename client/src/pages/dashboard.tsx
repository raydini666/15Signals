import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Star, 
  ArrowRight,
  Lightbulb,
  FileText,
  Upload,
  Megaphone,
  TrendUp,
  UserPlus,
  ChatCircle,
  EnvelopeSimple,
  CaretRight
} from "@phosphor-icons/react";
import { Link } from "wouter";

export default function DashboardPage() {
  const workflowCards = [
    {
      title: "Ideate",
      description: "AI-Suggested Hook: Future of Fintech",
      action: "Draft Now",
      href: "/sidekick",
      icon: Lightbulb
    },
    {
      title: "Draft",
      description: "Draft New Article on Fintech",
      action: "Continue Writing",
      href: "/sidekick",
      icon: FileText
    },
    {
      title: "Publish",
      description: "Schedule Post: Fintech Trends",
      action: "Schedule",
      href: "/sidekick",
      icon: Upload
    },
    {
      title: "Amplify",
      description: "Engage with Key Leaders: Sarah L., David K.",
      action: "Start Engaging",
      href: "/connections",
      icon: Megaphone
    }
  ];

  const scorecards = [
    { label: "Content Reach", value: "8,500", change: "Up 12%", progress: 75, color: "bg-emerald-500" },
    { label: "Industry Voice", value: "Top 10%", change: "Up 5%", progress: 45, color: "bg-rose-500" },
    { label: "Engagement Quality", value: "4.5/5", change: "Up 0.5", progress: 85, color: "bg-emerald-500" }
  ];

  const leveragePoints = [
    {
      name: "Sarah L.",
      title: "VP of Engineering",
      action: "Comment on her recent post about AI Ethics",
      icon: ChatCircle,
      color: "bg-emerald-100 text-emerald-600"
    },
    {
      name: "David K.",
      title: 'Mentioned "future of product development"',
      action: "Send personalized message",
      icon: EnvelopeSimple,
      color: "bg-emerald-100 text-emerald-600"
    },
    {
      name: "Emily R.",
      title: "Accepted request",
      action: "Schedule virtual coffee",
      icon: UserPlus,
      color: "bg-rose-100 text-rose-600"
    }
  ];

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-1" data-testid="page-title">
              Growth-Oriented Thought Leader
            </h1>
            <p className="text-slate-500 text-sm md:text-base">
              Your daily engine for proactive content and network amplification.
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

        <section className="relative w-full rounded-2xl overflow-hidden bg-gradient-to-r from-rose-600 via-rose-700 to-slate-900 shadow-lg mb-10 p-8 md:p-10 text-white flex flex-col justify-between min-h-[220px]">
          <div className="relative z-10 max-w-2xl">
            <div className="flex items-center gap-2 mb-3 text-yellow-300 text-xs font-bold tracking-widest uppercase">
              <Star weight="fill" className="h-4 w-4" />
              Executive Growth Summary
            </div>
            <h2 className="text-3xl md:text-4xl font-bold leading-tight mb-2">
              AI-Suggested Hook: "The future of Fintech leadership is here."
            </h2>
            <p className="text-rose-100 text-base md:text-lg opacity-90">
              Consider sharing insights on this to boost engagement.
            </p>
          </div>
          <div className="relative z-10 self-end mt-6 md:mt-0">
            <Button 
              className="bg-white text-slate-900 hover:bg-slate-100 font-semibold py-2 px-6 rounded-full gap-2 shadow-md"
              data-testid="button-boost-reach"
            >
              Boost Reach
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="absolute top-0 right-0 w-64 h-full bg-blue-900/30 blur-3xl pointer-events-none"></div>
        </section>

        <section className="mb-10">
          <h3 className="text-lg font-bold text-slate-900 mb-5">Content Creation & Distribution Workflow</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {workflowCards.map((card) => (
              <Card 
                key={card.title} 
                className="relative overflow-hidden group hover:shadow-md transition-shadow"
                data-testid={`card-workflow-${card.title.toLowerCase()}`}
              >
                <CardContent className="p-6">
                  <card.icon 
                    className="absolute -top-4 -right-4 h-32 w-32 text-slate-100 rotate-12 pointer-events-none" 
                    weight="thin" 
                  />
                  <h4 className="text-lg font-bold text-slate-900 mb-2 relative z-10">{card.title}</h4>
                  <p className="text-sm text-slate-600 mb-4 relative z-10 h-10 line-clamp-2">
                    {card.description}
                  </p>
                  <Link 
                    href={card.href}
                    className="text-rose-600 font-semibold text-sm hover:underline flex items-center relative z-10"
                  >
                    {card.action}
                    <ArrowRight className="ml-1 h-3 w-3" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-8">
          <div className="flex flex-col gap-5">
            <h3 className="text-lg font-bold text-slate-900">Influence Scorecards</h3>
            {scorecards.map((scorecard) => (
              <Card key={scorecard.label} data-testid={`scorecard-${scorecard.label.toLowerCase().replace(' ', '-')}`}>
                <CardContent className="p-5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-slate-800">
                      {scorecard.label}: {scorecard.value}
                    </span>
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded flex items-center gap-1">
                      <TrendUp className="h-3 w-3" />
                      {scorecard.change}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div 
                      className={`${scorecard.color} h-2.5 rounded-full transition-all`} 
                      style={{ width: `${scorecard.progress}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex flex-col gap-5">
            <h3 className="text-lg font-bold text-slate-900">Network Leverage Points</h3>
            {leveragePoints.map((point, idx) => (
              <Card 
                key={idx} 
                className="hover:bg-slate-50 cursor-pointer transition-colors group"
                data-testid={`leverage-point-${idx}`}
              >
                <CardContent className="p-5">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 mt-1">
                      <div className={`w-10 h-10 rounded ${point.color} flex items-center justify-center`}>
                        <point.icon className="h-5 w-5" />
                      </div>
                    </div>
                    <div className="ml-4 flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-slate-900">
                            Engage with {point.name} ({point.title})
                          </p>
                          <p className="text-sm text-slate-500 mt-0.5">{point.action}</p>
                        </div>
                        <CaretRight className="h-5 w-5 text-slate-400 group-hover:text-slate-600 transition-colors" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
