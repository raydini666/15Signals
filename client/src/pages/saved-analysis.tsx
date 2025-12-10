import { Link } from "wouter";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, ArrowUpRight, BarChart2, MoreHorizontal } from "lucide-react";

export default function SavedAnalysisPage() {
  const savedAnalyses = [
    {
      id: "1",
      title: "Attribution Models & Privacy",
      target: "VP Sales @ TechFlow",
      date: "Today, 10:23 AM",
      score: 94,
      status: "Drafted",
    },
    {
      id: "2",
      title: "SDR KPIs & Relevance",
      target: "CEO @ ScaleUp",
      date: "Yesterday, 2:45 PM",
      score: 88,
      status: "Engaged",
    },
    {
      id: "3",
      title: "Q3 Planning Challenges",
      target: "Head of Growth @ DataMind",
      date: "Dec 8, 2025",
      score: 76,
      status: "Monitored",
    }
  ];

  return (
    <Layout>
      <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-foreground">Saved Analysis</h1>
            <p className="text-muted-foreground">Review your past strategic assessments and drafts.</p>
          </div>
          <Button variant="outline" className="gap-2">
            <BarChart2 className="w-4 h-4" />
            Export Report
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedAnalyses.map((analysis) => (
            <Card key={analysis.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <Badge variant={analysis.status === "Engaged" ? "default" : "secondary"} className="mb-2">
                    {analysis.status}
                  </Badge>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>
                <CardTitle className="text-lg leading-tight">{analysis.title}</CardTitle>
                <CardDescription>{analysis.target}</CardDescription>
              </CardHeader>
              <CardContent className="pb-3">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {analysis.date}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-3 border-t bg-muted/20 flex justify-between items-center">
                <div className="font-bold text-lg text-primary">
                  {analysis.score}<span className="text-xs text-muted-foreground font-normal ml-1">/100</span>
                </div>
                <Link href={`/post/${analysis.id}`}>
                  <Button size="sm" variant="ghost" className="hover:text-primary hover:bg-primary/10">
                    View Analysis <ArrowUpRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
