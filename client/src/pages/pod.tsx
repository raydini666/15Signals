import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkle, TrendingUp, Handshake, ShieldCheck, UserPlus, ArrowRight } from "lucide-react";

const barHeights = [4, 8, 6, 10, 8, 12, 10, 16, 12, 8, 6, 4];
const barOpacities = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1, 0.8, 0.7, 0.6, 0.5];

export default function PodPage() {
  return (
    <Layout>
      <style>{`
        @keyframes barPulse {
          0%, 100% { 
            transform: scaleY(1);
            opacity: 1;
          }
          50% { 
            transform: scaleY(0.7);
            opacity: 0.7;
          }
        }
        .animate-bar {
          animation: barPulse 2s ease-in-out infinite;
          transform-origin: bottom;
        }
        @keyframes glowPulse {
          0%, 100% { 
            opacity: 0.5;
            transform: translateX(-50%) scaleX(1);
          }
          50% { 
            opacity: 0.8;
            transform: translateX(-50%) scaleX(1.2);
          }
        }
        .animate-glow {
          animation: glowPulse 2s ease-in-out infinite;
        }
      `}</style>
      <div className="flex-1 flex items-center justify-center p-8 relative overflow-hidden">
        {/* Background pattern overlay */}
        <div className="absolute inset-0 opacity-5 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%239C92AC%22 fill-opacity=%220.4%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')]" />
        
        <div className="relative w-full max-w-2xl">
          {/* Glowing background orbs */}
          <div className="absolute -top-10 -left-10 w-32 h-32 bg-primary/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '0.7s' }} />
          
          <Card className="relative bg-card rounded-2xl shadow-xl border overflow-hidden">
            <CardContent className="p-10 md:p-14 text-center space-y-8">
              {/* Animated bar chart visualization */}
              <div className="flex justify-center mb-8">
                <div className="relative">
                  <div className="flex items-end gap-1.5 h-16">
                    {barHeights.map((height, index) => (
                      <div
                        key={index}
                        className="w-2 rounded-t-sm animate-bar"
                        style={{
                          height: `${height * 4}px`,
                          backgroundColor: `hsl(var(--primary) / ${barOpacities[index]})`,
                          animationDelay: `${index * 0.1}s`,
                          boxShadow: index === 7 ? '0 0 15px rgba(244, 63, 94, 0.5)' : 'none',
                        }}
                      />
                    ))}
                  </div>
                  {/* Animated glow line under bars */}
                  <div 
                    className="absolute -bottom-4 left-1/2 w-32 h-1 bg-gradient-to-r from-transparent via-primary to-transparent blur-sm animate-glow" 
                  />
                </div>
              </div>
              
              {/* Coming Soon badge */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-900/20 text-primary text-xs font-semibold tracking-wide uppercase border border-red-100 dark:border-red-900/30">
                <Sparkle className="h-3.5 w-3.5" />
                Coming Soon
              </div>
              
              {/* Title */}
              <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
                Engagement Pods
              </h1>
              
              {/* Subtitle */}
              <h2 className="text-lg md:text-xl font-medium text-primary flex items-center justify-center gap-2">
                <UserPlus className="h-5 w-5" />
                Engage with like-minded professionals
              </h2>
              
              {/* Description */}
              <p className="text-muted-foreground text-base md:text-lg leading-relaxed max-w-lg mx-auto">
                Join curated pods of trusted peers in your niche. Boost your reach through authentic engagement and build lasting professional relationships that matter.
              </p>
              
              {/* Feature tags */}
              <div className="flex flex-wrap justify-center gap-3">
                <div className="px-4 py-2 rounded-lg bg-muted/50 border text-sm font-medium flex items-center gap-2 shadow-sm">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Collaborative growth
                </div>
                <div className="px-4 py-2 rounded-lg bg-muted/50 border text-sm font-medium flex items-center gap-2 shadow-sm">
                  <Handshake className="h-4 w-4 text-primary" />
                  Mutual support
                </div>
                <div className="px-4 py-2 rounded-lg bg-muted/50 border text-sm font-medium flex items-center gap-2 shadow-sm">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Authentic engagement
                </div>
              </div>
              
              {/* CTA Button */}
              <div className="max-w-xs mx-auto pt-4">
                <Button 
                  className="w-full py-6 text-base font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200"
                  data-testid="button-get-notified"
                >
                  Get Notified on Launch
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
                <p className="text-xs text-muted-foreground mt-3">
                  No spam. Unsubscribe anytime.
                </p>
              </div>
            </CardContent>
            
            {/* Bottom gradient line */}
            <div className="absolute bottom-0 left-10 right-10 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
          </Card>
        </div>
      </div>
    </Layout>
  );
}
