import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Robot, Sparkle, Brain, Lightbulb, ArrowRight } from "@phosphor-icons/react";

export default function SidekickPage() {
  return (
    <Layout>
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)] p-4">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8 md:p-12 max-w-xl w-full text-center">
          <div className="w-20 h-20 rounded-2xl bg-rose-50 flex items-center justify-center mx-auto mb-6">
            <Robot className="h-10 w-10 text-rose-500" weight="fill" />
          </div>
          
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-rose-50 text-rose-500 rounded-full text-sm font-medium mb-4">
            <Sparkle className="h-4 w-4" weight="fill" />
            COMING SOON
          </div>
          
          <h1 className="text-3xl font-bold text-slate-900 mb-3" data-testid="page-title">
            The Sidekick
          </h1>
          
          <div className="flex items-center justify-center gap-2 text-rose-500 font-semibold mb-6">
            <Robot className="h-5 w-5" weight="fill" />
            Your AI Brain Assistant
          </div>
          
          <p className="text-slate-600 mb-8 leading-relaxed">
            Experience the power of our new intelligent assistant. The Sidekick analyzes trends, provides AI-driven topic briefings, and offers personalized suggestions to help you craft the perfect content strategy.
          </p>
          
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700">
              <Brain className="h-4 w-4 text-slate-500" />
              AI Topic Briefings
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700">
              <Lightbulb className="h-4 w-4 text-rose-500" weight="fill" />
              Smart Suggestions
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700">
              <Robot className="h-4 w-4 text-rose-500" weight="fill" />
              Intelligent Assistant
            </div>
          </div>
          
          <Button 
            className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-6 text-base rounded-lg gap-2"
            data-testid="button-notify-launch"
          >
            Get Notified on Launch
            <ArrowRight className="h-4 w-4" />
          </Button>
          
          <p className="text-slate-400 text-sm mt-4">
            No spam. Unsubscribe anytime.
          </p>
        </div>
      </div>
    </Layout>
  );
}
