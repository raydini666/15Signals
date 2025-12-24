import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  Crown,
  PencilSimple,
  Target,
  Lightning,
  UsersThree,
  XCircle,
  Sparkle,
  ChatCircle,
  LinkedinLogo,
  Brain,
} from "@phosphor-icons/react";

interface BusinessProfileData {
  personaTitle?: string | null;
  voiceSignature?: unknown;
  authorityPillars?: string[] | null;
  antiPersona?: string | null;
  targetAudience?: string | null;
  updatedAt?: Date | string | null;
}

interface AuthorityDNADashboardProps {
  profile: BusinessProfileData | null;
  onEditSection: (section: string) => void;
  isLoading?: boolean;
  linkedinConnected?: boolean;
  onAnalyzeLinkedIn?: () => void;
}

export function AuthorityDNADashboard({ 
  profile, 
  onEditSection,
  isLoading,
  linkedinConnected,
  onAnalyzeLinkedIn,
}: AuthorityDNADashboardProps) {
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);

  if (isLoading) {
    return (
      <Card className="border-slate-200">
        <CardContent className="p-8">
          <div className="flex items-center justify-center gap-3">
            <div className="animate-spin h-6 w-6 border-2 border-rose-500 border-t-transparent rounded-full" />
            <span className="text-slate-600">Loading your Authority DNA...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const voiceSignature = profile && Array.isArray(profile.voiceSignature) 
    ? profile.voiceSignature as string[] 
    : [];

  const completeness = profile ? calculateCompleteness(profile) : 0;

  const DNASection = ({ 
    id, 
    icon: Icon, 
    title, 
    children,
    isEmpty,
    emptyPrompt,
  }: { 
    id: string; 
    icon: typeof Crown; 
    title: string; 
    children: React.ReactNode;
    isEmpty?: boolean;
    emptyPrompt?: string;
  }) => (
    <div 
      className={`relative p-4 rounded-lg transition-all cursor-pointer ${
        isEmpty 
          ? 'bg-slate-50/50 border border-dashed border-slate-200 hover:border-rose-300 hover:bg-rose-50/30' 
          : hoveredSection === id 
            ? 'bg-rose-50 ring-2 ring-rose-200' 
            : 'bg-slate-50 hover:bg-slate-100'
      }`}
      onMouseEnter={() => setHoveredSection(id)}
      onMouseLeave={() => setHoveredSection(null)}
      onClick={() => onEditSection(id)}
      data-testid={`dna-section-${id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
            isEmpty ? 'bg-slate-200' : 'bg-rose-100'
          }`}>
            <Icon className={`h-4 w-4 ${isEmpty ? 'text-slate-400' : 'text-rose-600'}`} weight="fill" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">{title}</p>
            {isEmpty ? (
              <p className="text-sm text-slate-400 italic">{emptyPrompt || "Click to fill in..."}</p>
            ) : children}
          </div>
        </div>
        <button 
          className={`shrink-0 p-1.5 rounded-md transition-opacity ${
            hoveredSection === id ? 'opacity-100 bg-white shadow-sm' : 'opacity-0'
          }`}
          onClick={(e) => {
            e.stopPropagation();
            onEditSection(id);
          }}
        >
          <PencilSimple className="h-4 w-4 text-slate-500" />
        </button>
      </div>
    </div>
  );

  return (
    <Card className="border-slate-200 shadow-sm overflow-hidden" data-testid="authority-dna-dashboard">
      <CardHeader className="bg-gradient-to-r from-rose-500 to-rose-600 text-white pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Brain className="h-5 w-5 text-white" weight="fill" />
            </div>
            <div>
              <CardTitle className="text-lg text-white">Authority DNA</CardTitle>
              <p className="text-rose-100 text-sm">What the Sidekick knows about you</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {linkedinConnected && onAnalyzeLinkedIn && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white hover:bg-white/20"
                onClick={(e) => {
                  e.stopPropagation();
                  onAnalyzeLinkedIn();
                }}
              >
                <LinkedinLogo className="h-4 w-4 mr-2" weight="fill" />
                Auto-fill from LinkedIn
              </Button>
            )}
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-white hover:bg-white/20"
              onClick={() => onEditSection("chat")}
            >
              <ChatCircle className="h-4 w-4 mr-2" />
              Refine with AI
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-4 space-y-3">
        {/* Completeness Progress */}
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-600">DNA Completeness</span>
              <span className="text-xs font-bold text-rose-600">{completeness}%</span>
            </div>
            <Progress value={completeness} className="h-2" />
          </div>
          {completeness < 100 && (
            <Sparkle className="h-5 w-5 text-amber-500 shrink-0" weight="fill" />
          )}
        </div>

        <DNASection 
          id="persona" 
          icon={Crown} 
          title="Persona Title"
          isEmpty={!profile?.personaTitle}
          emptyPrompt="What's your professional identity? e.g., 'The GTM Architect'"
        >
          <p className="text-base font-semibold text-slate-900">{profile?.personaTitle}</p>
        </DNASection>

        <DNASection 
          id="voice" 
          icon={Lightning} 
          title="Voice Signature"
          isEmpty={voiceSignature.length === 0}
          emptyPrompt="How do you communicate? Direct, storytelling, data-driven..."
        >
          <div className="flex flex-wrap gap-1.5">
            {voiceSignature.map((rule, i) => (
              <Badge 
                key={i} 
                variant="secondary" 
                className="bg-white border border-slate-200 text-slate-700 text-xs"
              >
                {rule}
              </Badge>
            ))}
          </div>
        </DNASection>

        <DNASection 
          id="pillars" 
          icon={Target} 
          title="Authority Pillars"
          isEmpty={!profile?.authorityPillars || profile.authorityPillars.length === 0}
          emptyPrompt="Your 3-5 core topics for thought leadership"
        >
          <div className="flex flex-wrap gap-1.5">
            {profile?.authorityPillars?.map((pillar, i) => (
              <Badge 
                key={i} 
                className="bg-rose-100 text-rose-700 border border-rose-200 text-xs"
              >
                {pillar}
              </Badge>
            ))}
          </div>
        </DNASection>

        <DNASection 
          id="antiPersona" 
          icon={XCircle} 
          title="Anti-Persona"
          isEmpty={!profile?.antiPersona}
          emptyPrompt="Who you're NOT for - sharpens your positioning"
        >
          <p className="text-sm text-slate-700">{profile?.antiPersona}</p>
        </DNASection>

        <DNASection 
          id="segments" 
          icon={UsersThree} 
          title="Target Segments"
          isEmpty={!profile?.targetAudience}
          emptyPrompt="Describe your ideal clients and audience"
        >
          <p className="text-sm text-slate-700">{profile?.targetAudience}</p>
        </DNASection>

        <Separator className="my-2" />

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1">
            {!linkedinConnected && (
              <>
                <LinkedinLogo className="h-3.5 w-3.5" />
                Connect LinkedIn to auto-fill
              </>
            )}
          </span>
          <span>
            {profile?.updatedAt ? `Updated: ${new Date(profile.updatedAt).toLocaleDateString()}` : 'Not started'}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function calculateCompleteness(profile: BusinessProfileData): number {
  let filled = 0;
  let total = 5;
  
  if (profile.personaTitle) filled++;
  if (Array.isArray(profile.voiceSignature) && profile.voiceSignature.length > 0) filled++;
  if (profile.authorityPillars && profile.authorityPillars.length > 0) filled++;
  if (profile.antiPersona) filled++;
  if (profile.targetAudience) filled++;
  
  return Math.round((filled / total) * 100);
}
