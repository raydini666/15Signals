import { useState, useMemo } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  PiShieldCheck, 
  PiChartBar, 
  PiChartPie, 
  PiFileText, 
  PiCheckCircle, 
  PiWarningCircle, 
  PiLightbulb, 
  PiStack, 
  PiArrowRight,
  PiMagnifyingGlass,
  PiBookOpen,
  PiMedal,
  PiArrowsClockwise
} from "react-icons/pi";
import { cn } from "@/lib/utils";

export default function AuthorityPage() {
  const [activeTab, setActiveTab] = useState("eeat");
  const [checklist, setChecklist] = useState({
    experience: {
      caseStudies: false,
      firstHandData: true,
      practicalExamples: false,
      resultsMetrics: true
    },
    expertise: {
      credentialsBio: true,
      publishedContent: true,
      speakingEngagements: false,
      industryAwards: false
    },
    authority: {
      backlinks: false,
      brandMentions: false,
      peerEndorsements: true,
      entityVerification: false
    },
    trust: {
      httpsSecured: true,
      contactInfo: true,
      privacyPolicy: true,
      transparentPricing: false
    }
  });

  const calculateCategoryScore = (category: keyof typeof checklist) => {
    const items = checklist[category];
    const total = Object.keys(items).length;
    const checked = Object.values(items).filter(Boolean).length;
    return Math.round((checked / total) * 100);
  };

  const scores = {
    experience: calculateCategoryScore('experience'),
    expertise: calculateCategoryScore('expertise'),
    authority: calculateCategoryScore('authority'),
    trust: calculateCategoryScore('trust')
  };

  const totalScore = Math.round(
    (scores.experience + scores.expertise + scores.authority + scores.trust) / 4
  );

  const toggleItem = (category: keyof typeof checklist, item: string) => {
    setChecklist(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [item as keyof typeof prev[typeof category]]: !prev[category][item as keyof typeof prev[typeof category]]
      }
    }));
  };

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary flex items-center gap-3">
              <PiShieldCheck className="w-8 h-8 text-primary" />
              Authority Lab
            </h1>
            <p className="text-muted-foreground">
              Build EEAT (Experience, Expertise, Authority, Trust) and generate original insights.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Live Authority Score</p>
              <p className="text-2xl font-bold text-primary">{totalScore}/100</p>
            </div>
            <div className="h-10 w-10 rounded-full border-4 border-primary/20 flex items-center justify-center relative">
              <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-[spin_3s_linear_infinite]" 
                   style={{ animationDuration: '0s', transform: `rotate(${totalScore * 3.6}deg)` }} />
              <span className="text-xs font-bold">{totalScore}</span>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList>
            <TabsTrigger value="eeat" className="gap-2 font-bold text-red-600"><PiShieldCheck className="w-4 h-4" /> EEAT Scorecard</TabsTrigger>
            <TabsTrigger value="research" className="gap-2 font-bold text-red-600"><PiChartPie className="w-4 h-4" /> Research Generator</TabsTrigger>
            <TabsTrigger value="frameworks" className="gap-2 font-bold text-red-600"><PiStack className="w-4 h-4" /> Framework Builder</TabsTrigger>
          </TabsList>

          {/* EEAT Scorecard Tab */}
          <TabsContent value="eeat" className="space-y-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <ScoreCard title="Experience" score={scores.experience} icon={PiBookOpen} color="text-blue-500" />
              <ScoreCard title="Expertise" score={scores.expertise} icon={PiLightbulb} color="text-yellow-500" />
              <ScoreCard title="Authority" score={scores.authority} icon={PiMedal} color="text-purple-500" warning={scores.authority < 50} />
              <ScoreCard title="Trust" score={scores.trust} icon={PiShieldCheck} color="text-green-500" />
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PiCheckCircle className="w-5 h-5 text-primary" />
                    Interactive Diagnostic
                  </CardTitle>
                  <CardDescription>Check off items to simulate how improvements impact your EEAT score.</CardDescription>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-sm uppercase tracking-wider text-blue-600 flex items-center gap-2">
                      <PiBookOpen className="w-4 h-4" /> Experience
                    </h3>
                    <div className="space-y-3">
                      <CheckItem 
                        checked={checklist.experience.caseStudies} 
                        onChange={() => toggleItem('experience', 'caseStudies')}
                        label="Published Case Studies"
                        desc="Detailed breakdown of a project with outcomes"
                      />
                      <CheckItem 
                        checked={checklist.experience.firstHandData} 
                        onChange={() => toggleItem('experience', 'firstHandData')}
                        label="First-hand Data usage"
                        desc="Using internal metrics or proprietary data"
                      />
                      <CheckItem 
                        checked={checklist.experience.practicalExamples} 
                        onChange={() => toggleItem('experience', 'practicalExamples')}
                        label="Practical Examples"
                        desc="Real-world scenarios vs theoretical concepts"
                      />
                    </div>

                    <h3 className="font-semibold text-sm uppercase tracking-wider text-purple-600 flex items-center gap-2 mt-6">
                      <PiMedal className="w-4 h-4" /> Authority
                    </h3>
                    <div className="space-y-3">
                      <CheckItem 
                        checked={checklist.authority.backlinks} 
                        onChange={() => toggleItem('authority', 'backlinks')}
                        label="High-Quality Backlinks"
                        desc="Links from reputable industry sites (DR 50+)"
                      />
                      <CheckItem 
                        checked={checklist.authority.brandMentions} 
                        onChange={() => toggleItem('authority', 'brandMentions')}
                        label="Unlinked Brand Mentions"
                        desc="Being cited as a source without a direct link"
                      />
                      <CheckItem 
                        checked={checklist.authority.entityVerification} 
                        onChange={() => toggleItem('authority', 'entityVerification')}
                        label="Entity Verification"
                        desc="Knowledge Graph presence or verified profiles"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold text-sm uppercase tracking-wider text-yellow-600 flex items-center gap-2">
                      <PiLightbulb className="w-4 h-4" /> Expertise
                    </h3>
                    <div className="space-y-3">
                      <CheckItem 
                        checked={checklist.expertise.credentialsBio} 
                        onChange={() => toggleItem('expertise', 'credentialsBio')}
                        label="Detailed Author Bio"
                        desc="Listing specific credentials and history"
                      />
                      <CheckItem 
                        checked={checklist.expertise.speakingEngagements} 
                        onChange={() => toggleItem('expertise', 'speakingEngagements')}
                        label="Speaking Engagements"
                        desc="Conference talks or webinar hosting"
                      />
                      <CheckItem 
                        checked={checklist.expertise.industryAwards} 
                        onChange={() => toggleItem('expertise', 'industryAwards')}
                        label="Industry Awards"
                        desc="Recognition from third-party organizations"
                      />
                    </div>

                    <h3 className="font-semibold text-sm uppercase tracking-wider text-green-600 flex items-center gap-2 mt-6">
                      <PiShieldCheck className="w-4 h-4" /> Trustworthiness
                    </h3>
                    <div className="space-y-3">
                      <CheckItem 
                        checked={checklist.trust.contactInfo} 
                        onChange={() => toggleItem('trust', 'contactInfo')}
                        label="Clear Contact Info"
                        desc="Physical address or verified contact methods"
                      />
                      <CheckItem 
                        checked={checklist.trust.privacyPolicy} 
                        onChange={() => toggleItem('trust', 'privacyPolicy')}
                        label="Up-to-date Policies"
                        desc="Privacy policy and Terms of Service"
                      />
                      <CheckItem 
                        checked={checklist.trust.transparentPricing} 
                        onChange={() => toggleItem('trust', 'transparentPricing')}
                        label="Transparent Business Model"
                        desc="Clear pricing or monetization disclosure"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card className="bg-primary text-primary-foreground border-none">
                   <CardHeader>
                     <CardTitle className="text-lg">AI Recommendation</CardTitle>
                   </CardHeader>
                   <CardContent>
                     <p className="text-sm opacity-90 mb-4">
                       Based on your current score of <strong>{totalScore}</strong>, your biggest opportunity is in <strong>Authority</strong>.
                     </p>
                     <Button variant="secondary" className="w-full text-primary font-bold">
                       Generate Authority Plan
                       <PiArrowRight className="w-4 h-4 ml-2" />
                     </Button>
                   </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Impact Simulator</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-xs text-muted-foreground">
                      See how specific actions would boost your score.
                    </p>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center p-2 rounded bg-muted/50 text-sm">
                        <span>Get 3 High-DR Backlinks</span>
                        <span className="text-green-600 font-bold">+12 pts</span>
                      </div>
                      <div className="flex justify-between items-center p-2 rounded bg-muted/50 text-sm">
                        <span>Publish Original Research</span>
                        <span className="text-green-600 font-bold">+18 pts</span>
                      </div>
                      <div className="flex justify-between items-center p-2 rounded bg-muted/50 text-sm">
                        <span>Verify Social Profiles</span>
                        <span className="text-green-600 font-bold">+5 pts</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Research Generator Tab */}
          <TabsContent value="research" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-8 items-start">
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Original Research Generator</h2>
                  <p className="text-muted-foreground">
                    Don't just share opinions. Create data-backed insights that drive backlinks and authority.
                  </p>
                </div>

                <Card className="border-primary/20 bg-accent/5">
                  <CardHeader>
                    <CardTitle className="text-lg">Start a New Study</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Topic or Hypothesis</label>
                      <div className="flex gap-2">
                        <input 
                          className="flex-1 h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" 
                          placeholder="e.g., The state of AI in Sales 2025..." 
                        />
                        <Button>Generate Plan</Button>
                      </div>
                    </div>
                    
                    <div className="pt-2">
                      <p className="text-xs font-medium text-muted-foreground mb-2">Popular Templates:</p>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="secondary" className="cursor-pointer hover:bg-primary/10">Industry Benchmark</Badge>
                        <Badge variant="secondary" className="cursor-pointer hover:bg-primary/10">Salary Survey</Badge>
                        <Badge variant="secondary" className="cursor-pointer hover:bg-primary/10">Tech Stack Adoption</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-3">
                  <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Your Active Studies</h3>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                        <PiChartBar className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-sm">SaaS Pricing Models 2025</h4>
                        <p className="text-xs text-muted-foreground">Data collection in progress • 45 responses</p>
                      </div>
                      <Badge>Active</Badge>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Preview of a Generated Insight */}
              <Card className="overflow-hidden">
                <div className="bg-slate-900 p-8 text-white flex flex-col items-center text-center justify-center min-h-[300px]">
                  <h3 className="text-2xl font-bold mb-6">"What is the #1 Challenge for Sales Leaders in 2025?"</h3>
                  <div className="w-full max-w-xs space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>AI Adoption</span>
                        <span>42%</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 w-[42%]" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Talent Retention</span>
                        <span>28%</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-500 w-[28%]" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Budget Cuts</span>
                        <span>15%</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full bg-pink-500 w-[15%]" />
                      </div>
                    </div>
                  </div>
                  <div className="mt-8 flex items-center gap-2 text-sm text-white/60">
                    <div className="w-6 h-6 rounded bg-primary flex items-center justify-center text-[10px] font-bold">15</div>
                    <span>15signals Original Research • N=1,240</span>
                  </div>
                </div>
                <CardFooter className="bg-muted/50 p-3 flex justify-between items-center text-xs text-muted-foreground">
                  <span>Generated Chart Preview</span>
                  <Button variant="ghost" size="sm" className="h-8">Download Asset</Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

           {/* Framework Builder Tab */}
           <TabsContent value="frameworks" className="space-y-6">
             <div className="grid md:grid-cols-3 gap-6">
                <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all">
                  <CardContent className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                      <div className="grid grid-cols-2 gap-1 w-8 h-8">
                        <div className="bg-primary/40 rounded-sm"></div>
                        <div className="bg-primary/20 rounded-sm"></div>
                        <div className="bg-primary/20 rounded-sm"></div>
                        <div className="bg-primary rounded-sm"></div>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bold">2x2 Matrix</h3>
                      <p className="text-sm text-muted-foreground mt-1">Perfect for mapping competitive landscapes or decision frameworks.</p>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all">
                  <CardContent className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                      <div className="flex flex-col items-center gap-1">
                         <div className="w-8 h-2 bg-primary rounded-sm"></div>
                         <div className="w-10 h-2 bg-primary/60 rounded-sm"></div>
                         <div className="w-12 h-2 bg-primary/30 rounded-sm"></div>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bold">The Pyramid</h3>
                      <p className="text-sm text-muted-foreground mt-1">Ideal for explaining hierarchy of needs or foundational strategies.</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all">
                  <CardContent className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                      <div className="flex items-center gap-1">
                         <div className="w-3 h-3 rounded-full bg-primary/30"></div>
                         <PiArrowRight className="w-4 h-4 text-primary" />
                         <div className="w-3 h-3 rounded-full bg-primary/60"></div>
                         <PiArrowRight className="w-4 h-4 text-primary" />
                         <div className="w-3 h-3 rounded-full bg-primary"></div>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bold">The Flywheel</h3>
                      <p className="text-sm text-muted-foreground mt-1">Show momentum and self-reinforcing loops in your strategy.</p>
                    </div>
                  </CardContent>
                </Card>
             </div>
           </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

function ScoreCard({ title, score, icon: Icon, color, warning }: any) {
  return (
    <Card className="transition-all duration-300 hover:shadow-md">
      <CardContent className="p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <div className="flex items-center gap-2">
            <span className="text-3xl font-bold transition-all duration-500 ease-out">{score}</span>
            {warning && <PiWarningCircle className="w-4 h-4 text-yellow-500 animate-pulse" />}
          </div>
        </div>
        <div className={cn("w-12 h-12 rounded-full flex items-center justify-center bg-opacity-10 transition-colors", color.replace('text-', 'bg-'))}>
          <Icon className={cn("w-6 h-6", color)} />
        </div>
      </CardContent>
      <div className="h-1 w-full bg-muted overflow-hidden">
        <div 
          className={cn("h-full transition-all duration-500 ease-out", color.replace('text-', 'bg-'))} 
          style={{ width: `${score}%` }} 
        />
      </div>
    </Card>
  );
}

function CheckItem({ checked, onChange, label, desc }: any) {
  return (
    <div className="flex items-start space-x-3 p-2 rounded hover:bg-muted/40 transition-colors">
      <Checkbox id={label} checked={checked} onCheckedChange={onChange} className="mt-1" />
      <div className="grid gap-1.5 leading-none">
        <label
          htmlFor={label}
          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
        >
          {label}
        </label>
        <p className="text-xs text-muted-foreground">
          {desc}
        </p>
      </div>
    </div>
  );
}
