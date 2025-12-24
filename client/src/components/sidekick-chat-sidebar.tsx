import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
} from "@/components/ui/sheet";
import {
  Robot,
  PaperPlaneTilt,
  CircleNotch,
  X,
  Sparkle,
  Crown,
  Target,
  Lightning,
  UsersThree,
  XCircle,
  MagnifyingGlass,
  CheckCircle,
  Warning,
  Globe,
  LinkedinLogo,
  ChartLineUp,
  Fire,
  Confetti,
  ArrowsOutSimple,
  ArrowsInSimple,
} from "@phosphor-icons/react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  chips?: ChipButton[];
  component?: "profile_score" | "linkedin_input";
  scoreData?: ProfileScoreData;
}

interface ChipButton {
  label: string;
  action: string;
  variant?: "default" | "primary" | "secondary";
}

interface ProfileScoreData {
  overall: number;
  linkedin: { score: number; status: string };
  website: { score: number; status: string };
  audience: { score: number; status: string };
  dna: { score: number; status: string };
}

interface BusinessProfileData {
  personaTitle?: string | null;
  voiceSignature?: unknown;
  authorityPillars?: string[] | null;
  antiPersona?: string | null;
  targetAudience?: string | null;
  websiteUrl?: string | null;
  signatureTopics?: string[] | null;
  businessName?: string | null;
}

interface SidekickChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  profile: BusinessProfileData | null;
  editingSection?: string | null;
  onUpdateDNA: (field: string, value: string | string[]) => void;
  isUpdating?: boolean;
  linkedinConnected?: boolean;
  onEnrichSegment?: (linkedinUrl: string) => void;
}

const PERSONALITY = {
  greetings: [
    "Hey there! 👋 Ready to sharpen your authority?",
    "Welcome back! Let's make you unforgettable today.",
    "Good to see you! What shall we work on?",
    "Hey! Your Authority DNA is looking good. Want to level up?",
  ],
  celebrations: [
    "Boom! 🎯 That's going to resonate.",
    "Love it! This is pure you.",
    "Nailed it! Your positioning just got stronger.",
    "Yes! That's the kind of clarity that converts.",
    "Perfect! You're becoming impossible to ignore.",
  ],
  thinking: [
    "Let me think about that...",
    "Hmm, interesting angle...",
    "Processing that brilliance...",
    "Crafting something good for you...",
  ],
  encouragements: [
    "You're building something powerful here.",
    "Each piece makes your authority clearer.",
    "This is how thought leaders are made.",
    "Your future clients will thank you for this clarity.",
  ],
};

const randomPick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function TypingText({ text, onComplete }: { text: string; onComplete?: () => void }) {
  const [displayedText, setDisplayedText] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);
  
  useEffect(() => {
    isMountedRef.current = true;
    if (isComplete) return;
    
    let index = 0;
    const chars = text.split("");
    
    const typeNextChar = () => {
      if (!isMountedRef.current) return;
      
      if (index < chars.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
        
        const char = chars[index - 1];
        let delay = 15 + Math.random() * 25;
        
        if (char === "." || char === "!" || char === "?") {
          delay = 200 + Math.random() * 150;
        } else if (char === "," || char === ";") {
          delay = 80 + Math.random() * 60;
        } else if (char === "\n") {
          delay = 100 + Math.random() * 100;
        } else if (char === " " && Math.random() > 0.85) {
          delay = 50 + Math.random() * 100;
        }
        
        timeoutRef.current = setTimeout(typeNextChar, delay);
      } else {
        if (isMountedRef.current) {
          setIsComplete(true);
          onComplete?.();
        }
      }
    };
    
    timeoutRef.current = setTimeout(typeNextChar, 300);
    
    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [text]);
  
  return (
    <span>
      {displayedText}
      {!isComplete && <span className="inline-block w-0.5 h-4 bg-slate-400 ml-0.5 animate-pulse" />}
    </span>
  );
}

export function SidekickChatSidebar({
  isOpen,
  onClose,
  profile,
  editingSection,
  onUpdateDNA,
  isUpdating,
  linkedinConnected = false,
  onEnrichSegment,
}: SidekickChatSidebarProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingText, setThinkingText] = useState("Thinking...");
  const [lastSection, setLastSection] = useState<string | null>(null);
  const [linkedinUrlInput, setLinkedinUrlInput] = useState("");
  const [pendingUpdate, setPendingUpdate] = useState<{ field: string; value: string } | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [typedMessages, setTypedMessages] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const markMessageTyped = (messageId: string) => {
    setTypedMessages(prev => new Set(prev).add(messageId));
  };

  const calculateProfileScore = (): ProfileScoreData => {
    const linkedin = linkedinConnected 
      ? { score: 25, status: "connected" }
      : { score: 0, status: "not connected" };
    
    const website = profile?.websiteUrl 
      ? { score: 25, status: "added" }
      : { score: 0, status: "missing" };
    
    const audienceScore = profile?.targetAudience ? 15 : 0;
    const segmentsScore = (profile as any)?.suggestedSegments?.length > 0 ? 10 : 0;
    const audience = { 
      score: audienceScore + segmentsScore, 
      status: audienceScore + segmentsScore > 15 ? "defined" : audienceScore > 0 ? "basic" : "missing"
    };
    
    let dnaScore = 0;
    if (profile?.personaTitle) dnaScore += 8;
    if (Array.isArray(profile?.voiceSignature) && profile.voiceSignature.length > 0) dnaScore += 7;
    if (profile?.authorityPillars && profile.authorityPillars.length >= 3) dnaScore += 8;
    else if (profile?.authorityPillars && profile.authorityPillars.length > 0) dnaScore += 4;
    if (profile?.antiPersona) dnaScore += 2;
    const dna = { 
      score: dnaScore, 
      status: dnaScore >= 20 ? "complete" : dnaScore >= 10 ? "partial" : "incomplete"
    };
    
    return {
      overall: linkedin.score + website.score + audience.score + dna.score,
      linkedin,
      website,
      audience,
      dna,
    };
  };

  useEffect(() => {
    if (isOpen) {
      if (messages.length === 0) {
        generateInitialMessage();
      }
      if (editingSection && editingSection !== lastSection) {
        setLastSection(editingSection);
        generateSectionEditMessage(editingSection);
      }
    } else {
      setMessages([]);
      setLastSection(null);
      setInput("");
      setPendingUpdate(null);
      setTypedMessages(new Set());
    }
  }, [isOpen, editingSection]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const generateInitialMessage = () => {
    const hasProfile = profile?.personaTitle || profile?.authorityPillars?.length;
    const scoreData = calculateProfileScore();
    
    let greeting = "";
    let chips: ChipButton[] = [];

    if (hasProfile && scoreData.overall >= 50) {
      greeting = `${randomPick(PERSONALITY.greetings)}\n\nYour profile strength is looking solid at ${scoreData.overall}%. ${randomPick(PERSONALITY.encouragements)}`;
      chips = [
        { label: "📊 See My Score", action: "show_score", variant: "primary" },
        { label: "✨ Refine DNA", action: "edit_persona" },
        { label: "🎯 Add Target Examples", action: "add_segment_examples" },
      ];
    } else if (hasProfile) {
      greeting = `Hey! Your Authority DNA is taking shape, but there's room to grow. You're at ${scoreData.overall}% profile strength.\n\nLet's make you impossible to ignore.`;
      chips = [
        { label: "📊 See What's Missing", action: "show_score", variant: "primary" },
        { label: "✨ Strengthen DNA", action: "edit_persona" },
      ];
    } else {
      greeting = `Welcome! I'm your Sidekick — here to help you build an authority brand that attracts the right clients.\n\nLet's start by checking your profile strength and finding gaps.`;
      chips = [
        { label: "📊 Check My Profile", action: "show_score", variant: "primary" },
        { label: "🚀 Start Building DNA", action: "start_dna" },
      ];
    }

    setMessages([{
      id: "initial",
      role: "assistant",
      content: greeting,
      chips,
    }]);
  };

  const generateSectionEditMessage = (section: string) => {
    const name = profile?.businessName || "you";
    
    const sectionMessages: Record<string, { content: string; chips?: ChipButton[] }> = {
      persona: {
        content: `Alright, let's nail your Persona Title! 🎯\n\nCurrently: "${profile?.personaTitle || 'not set yet'}"\n\nA great persona title is memorable, specific, and instantly tells people what you do. Think "The Revenue Architect" or "The SaaS Growth Whisperer".\n\nWhat title captures what ${name} does best?`,
        chips: [
          { label: "💡 Generate Ideas", action: "generate_persona", variant: "primary" },
          { label: "Keep Current", action: "keep_current" },
        ],
      },
      voice: {
        content: `Let's define your Voice Signature — how you naturally communicate. 🎙️\n\nCurrent style: ${Array.isArray(profile?.voiceSignature) && profile.voiceSignature.length > 0 ? (profile.voiceSignature as string[]).slice(0, 2).join(", ") : "not defined yet"}\n\nPick the style that feels most like the real you:`,
        chips: [
          { label: "🔥 Direct & Bold", action: "voice_direct", variant: "primary" },
          { label: "📚 Educational", action: "voice_educational" },
          { label: "📖 Storytelling", action: "voice_storytelling" },
          { label: "📊 Data-Driven", action: "voice_data" },
        ],
      },
      pillars: {
        content: `Authority Pillars are the 3-5 topics you want to OWN. 🏛️\n\nCurrent pillars: ${profile?.authorityPillars?.length ? profile.authorityPillars.join(", ") : "none yet"}\n\nThese should be topics where you have deep expertise and strong opinions. What do you want to be known for?`,
        chips: profile?.signatureTopics?.slice(0, 4).map(topic => ({
          label: topic,
          action: `add_pillar_${topic}`,
        })) || [{ label: "Type my own topics", action: "custom_pillars" }],
      },
      antiPersona: {
        content: `Your Anti-Persona is who you're NOT for — and that's powerful! 🚫\n\nCurrent: "${profile?.antiPersona || 'not defined'}"\n\nBeing clear about who doesn't fit attracts the right people even faster. Who should NOT work with ${name}?`,
        chips: [
          { label: "💡 Generate Ideas", action: "generate_anti", variant: "primary" },
          { label: "Type my own", action: "custom_anti" },
        ],
      },
      segments: {
        content: `Target Segments define your dream clients! 🎯\n\nCurrent: "${profile?.targetAudience || 'not defined'}"\n\nDescribe your ideal client — their role, company stage, industry. The more specific, the better your content will resonate.\n\nYou can also add LinkedIn URLs of 2-3 ideal clients and I'll analyze their profiles to build a data-driven picture of your audience.`,
        chips: [
          { label: "📝 Describe My ICP", action: "describe_icp", variant: "primary" },
          { label: "🔗 Add LinkedIn Examples", action: "add_segment_examples" },
        ],
      },
      chat: {
        content: `I'm here to help you refine any part of your Authority DNA. What would you like to work on?\n\n${randomPick(PERSONALITY.encouragements)}`,
        chips: [
          { label: "✨ Persona Title", action: "edit_persona" },
          { label: "🎙️ Voice Style", action: "edit_voice" },
          { label: "🏛️ Authority Pillars", action: "edit_pillars" },
          { label: "🎯 Target Segments", action: "edit_segments" },
        ],
      },
      onboarding: {
        content: `Hey there! I'm your Sidekick — here to help you build an authority brand that attracts the right clients.\n\nLet's create your Authority DNA together. First question:\n\n**Who do you help?** Describe your ideal client — their role, company type, and industry.`,
        chips: [
          { label: "SaaS Founders", action: "onboarding_chip_saas_founders" },
          { label: "Sales Leaders", action: "onboarding_chip_sales_leaders" },
          { label: "Marketing Heads", action: "onboarding_chip_marketing_heads" },
          { label: "Agency Owners", action: "onboarding_chip_agency_owners" },
        ],
      },
    };

    const sectionData = sectionMessages[section];
    if (sectionData) {
      setMessages(prev => [...prev, {
        id: `edit_${section}_${Date.now()}`,
        role: "assistant",
        content: sectionData.content,
        chips: sectionData.chips,
      }]);
    }
  };

  const handleChipClick = (action: string) => {
    setMessages(prev => [...prev, {
      id: `user_${Date.now()}`,
      role: "user",
      content: action.replace(/_/g, " ").replace(/^edit /, "").replace(/^show /, ""),
    }]);

    setIsThinking(true);
    setThinkingText(randomPick(PERSONALITY.thinking));
    
    setTimeout(() => {
      let response = "";
      let chips: ChipButton[] = [];
      let component: "profile_score" | "linkedin_input" | undefined;
      let scoreData: ProfileScoreData | undefined;

      if (action === "show_score") {
        scoreData = calculateProfileScore();
        response = getScoreAnalysis(scoreData);
        component = "profile_score";
        chips = getScoreActionChips(scoreData);
      } else if (action.startsWith("edit_")) {
        const section = action.replace("edit_", "");
        generateSectionEditMessage(section);
        setIsThinking(false);
        return;
      } else if (action === "add_segment_examples") {
        response = "Great choice! 🔍 Paste LinkedIn profile URLs of 1-3 ideal clients below.\n\nI'll analyze their profiles to understand patterns — job titles, industries, company sizes, and topics they engage with.\n\nThis creates a data-driven picture of your target audience.";
        component = "linkedin_input";
      } else if (action === "start_dna" || action === "describe_icp") {
        response = "Perfect! Let's start with your target audience — they're the foundation of everything.\n\nDescribe your ideal client: their job title, company type, industry, and the problems they face. Be specific!";
        chips = [
          { label: "SaaS Founders", action: "icp_saas" },
          { label: "Sales Leaders", action: "icp_sales" },
          { label: "Agency Owners", action: "icp_agency" },
          { label: "Type my own", action: "custom_icp" },
        ];
      } else if (action === "generate_persona") {
        const pillars = profile?.authorityPillars?.join(" & ") || "your expertise";
        response = `Here are some persona ideas based on ${pillars}:\n\n• **The ${pillars.split(" ")[0] || "Growth"} Architect** — For strategic builders\n• **The Revenue Systems Engineer** — For process-oriented leaders\n• **The ${profile?.businessName || "B2B"} Growth Catalyst** — For transformation specialists\n\nWhich resonates? Or tell me your own idea!`;
        chips = [
          { label: "The Growth Architect", action: "set_persona_The Growth Architect" },
          { label: "Revenue Systems Engineer", action: "set_persona_The Revenue Systems Engineer" },
          { label: "✏️ Type my own", action: "custom_persona" },
        ];
      } else if (action.startsWith("set_persona_")) {
        const title = action.replace("set_persona_", "");
        onUpdateDNA("personaTitle", title);
        response = `${randomPick(PERSONALITY.celebrations)}\n\nYour persona title is now: "${title}"\n\n${randomPick(PERSONALITY.encouragements)}`;
        chips = [
          { label: "✨ Work on Voice Style", action: "edit_voice" },
          { label: "📊 Check Score", action: "show_score" },
        ];
      } else if (action === "custom_persona") {
        response = "I love a custom approach! 🎨\n\nType your persona title below. Think about:\n• What transformation you create\n• What makes your method unique\n• What clients call you after working together";
        setPendingUpdate({ field: "personaTitle", value: "" });
      } else if (action.startsWith("voice_")) {
        const styles: Record<string, string[]> = {
          voice_direct: ["Direct and no-nonsense", "Opens with bold statements", "Short punchy sentences", "Clear calls to action"],
          voice_educational: ["Explains concepts clearly", "Uses examples and analogies", "Provides actionable takeaways", "Structured and organized"],
          voice_storytelling: ["Opens with hooks or stories", "Uses narrative structure", "Shares personal experiences", "Ends with lessons learned"],
          voice_data: ["Leads with stats and data", "Uses proof points", "Cites sources and research", "Focuses on evidence"],
        };
        const selected = styles[action] || [];
        onUpdateDNA("voiceSignature", selected);
        response = `${randomPick(PERSONALITY.celebrations)}\n\nYour voice signature is now:\n${selected.map(s => `• ${s}`).join("\n")}\n\nThis will guide how I suggest content for you.`;
        chips = [
          { label: "🏛️ Set Authority Pillars", action: "edit_pillars" },
          { label: "📊 Check Score", action: "show_score" },
        ];
      } else if (action.startsWith("add_pillar_")) {
        const pillar = action.replace("add_pillar_", "");
        const currentPillars = Array.isArray(profile?.authorityPillars) ? [...profile.authorityPillars] : [];
        if (!currentPillars.includes(pillar)) {
          currentPillars.push(pillar);
          onUpdateDNA("authorityPillars", currentPillars);
          response = `${randomPick(PERSONALITY.celebrations)}\n\nAdded "${pillar}" to your pillars! You now have ${currentPillars.length}.\n\n${currentPillars.length >= 3 ? "Looking solid! You can add more or move on." : "Try to get 3-5 pillars for a complete picture."}`;
          const remaining = profile?.signatureTopics?.filter(t => !currentPillars.includes(t)).slice(0, 3) || [];
          chips = remaining.map(topic => ({ label: topic, action: `add_pillar_${topic}` }));
          if (currentPillars.length >= 3) {
            chips.push({ label: "✅ That's enough", action: "done_pillars", variant: "primary" });
          }
        } else {
          response = `"${pillar}" is already in your pillars! Pick another:`;
        }
      } else if (action === "done_pillars") {
        response = `${randomPick(PERSONALITY.celebrations)}\n\nYour Authority Pillars are locked in! 🔒\n\nThese topics will guide your content discovery and engagement strategy.`;
        chips = [
          { label: "🚫 Define Anti-Persona", action: "edit_antiPersona" },
          { label: "📊 Check Score", action: "show_score" },
        ];
      } else if (action === "generate_anti") {
        response = `Based on your profile, here are some anti-persona ideas:\n\n• "Not for tire-kickers looking for quick fixes"\n• "Not for those who need hand-holding on basics"\n• "Not for budget-constrained early stages"\n\nWhich resonates? Or describe your own.`;
        chips = [
          { label: "Tire-kickers", action: "set_anti_Not for tire-kickers looking for quick fixes" },
          { label: "Hand-holders", action: "set_anti_Not for those who need hand-holding on basics" },
          { label: "✏️ Type my own", action: "custom_anti" },
        ];
      } else if (action.startsWith("set_anti_")) {
        const antiPersona = action.replace("set_anti_", "");
        onUpdateDNA("antiPersona", antiPersona);
        response = `${randomPick(PERSONALITY.celebrations)}\n\nAnti-Persona set: "${antiPersona}"\n\nThis sharp positioning will attract your ideal clients and repel time-wasters.`;
        chips = [
          { label: "📊 Check My Score", action: "show_score", variant: "primary" },
        ];
      } else if (action.startsWith("icp_") || action.startsWith("onboarding_chip_")) {
        const icpMap: Record<string, string> = {
          icp_saas: "B2B SaaS founders at Series A-B looking to scale revenue",
          icp_sales: "VP/Director of Sales at growth-stage tech companies",
          icp_agency: "Digital agency owners doing $1-10M ARR seeking operational excellence",
          onboarding_chip_saas_founders: "B2B SaaS founders at Series A-B looking to scale revenue",
          onboarding_chip_sales_leaders: "VP/Director of Sales at growth-stage tech companies",
          onboarding_chip_marketing_heads: "CMO/VP Marketing at tech companies seeking growth",
          onboarding_chip_agency_owners: "Digital agency owners doing $1-10M ARR seeking operational excellence",
        };
        const audience = icpMap[action];
        if (audience) {
          onUpdateDNA("targetAudience", audience);
          response = `Great choice! 🎯 I've set your target audience to:\n\n"${audience}"\n\nNow, **what's the #1 problem you solve for them?** What pain point keeps them up at night?`;
          chips = [
            { label: "Scaling challenges", action: "problem_scaling" },
            { label: "Revenue growth", action: "problem_revenue" },
            { label: "Hiring struggles", action: "problem_hiring" },
            { label: "Type my own", action: "custom_problem" },
          ];
        }
      } else if (action.startsWith("problem_")) {
        const problemMap: Record<string, string> = {
          problem_scaling: "Scaling operations and processes while maintaining quality",
          problem_revenue: "Achieving predictable revenue growth and pipeline",
          problem_hiring: "Building and retaining high-performing teams",
        };
        const problem = problemMap[action];
        if (problem) {
          onUpdateDNA("valueProposition", problem);
          response = `Perfect! Now I understand the pain you solve. 💪\n\nNext: **What makes your approach different?** Why do clients choose you over alternatives?`;
          chips = [
            { label: "Data-driven", action: "approach_data" },
            { label: "Hands-on coaching", action: "approach_coaching" },
            { label: "Proven frameworks", action: "approach_frameworks" },
            { label: "Type my own", action: "custom_approach" },
          ];
        }
      } else if (action.startsWith("approach_")) {
        const approachMap: Record<string, string[]> = {
          approach_data: ["Data-driven methodology", "Uses metrics and analytics", "Evidence-based decisions"],
          approach_coaching: ["Hands-on coaching", "Works alongside clients", "Personalized guidance"],
          approach_frameworks: ["Proven frameworks", "Repeatable systems", "Step-by-step processes"],
        };
        const approach = approachMap[action];
        if (approach) {
          onUpdateDNA("voiceSignature", approach);
          response = `Love it! Your unique angle is set. ✨\n\nNow let's define your **Authority Pillars** — the 3-5 topics you want to OWN. What do you want to be known for?`;
          chips = [
            { label: "Sales strategy", action: "add_pillar_Sales strategy" },
            { label: "Leadership", action: "add_pillar_Leadership" },
            { label: "GTM playbooks", action: "add_pillar_GTM playbooks" },
            { label: "Growth tactics", action: "add_pillar_Growth tactics" },
          ];
        }
      } else if (action === "keep_current") {
        response = `No changes made. ${randomPick(PERSONALITY.encouragements)}\n\nWhat else would you like to work on?`;
        chips = [
          { label: "🎙️ Voice Style", action: "edit_voice" },
          { label: "🏛️ Authority Pillars", action: "edit_pillars" },
          { label: "📊 Check Score", action: "show_score" },
        ];
      } else {
        response = `I'm here to help you build an irresistible authority brand. ${randomPick(PERSONALITY.encouragements)}\n\nWhat would you like to work on?`;
        chips = [
          { label: "📊 Check My Score", action: "show_score", variant: "primary" },
          { label: "✨ Refine DNA", action: "edit_persona" },
          { label: "🎯 Target Segments", action: "edit_segments" },
        ];
      }

      setMessages(prev => [...prev, {
        id: `assistant_${Date.now()}`,
        role: "assistant",
        content: response,
        chips,
        component,
        scoreData,
      }]);
      setIsThinking(false);
    }, 800 + Math.random() * 400);
  };

  const getScoreAnalysis = (score: ProfileScoreData): string => {
    let analysis = `📊 **Profile Strength: ${score.overall}%**\n\n`;
    
    if (score.overall >= 75) {
      analysis += "🔥 You're in great shape! Your authority foundation is solid.\n\n";
    } else if (score.overall >= 50) {
      analysis += "📈 Good progress! A few more pieces will make you unstoppable.\n\n";
    } else {
      analysis += "🚀 Let's build this up! Each piece strengthens your positioning.\n\n";
    }

    const items = [
      { name: "LinkedIn", ...score.linkedin, icon: "🔗", max: 25 },
      { name: "Website", ...score.website, icon: "🌐", max: 25 },
      { name: "Target Audience", ...score.audience, icon: "🎯", max: 25 },
      { name: "Authority DNA", ...score.dna, icon: "✨", max: 25 },
    ];

    items.forEach(item => {
      const pct = Math.round((item.score / item.max) * 100);
      const bar = pct >= 80 ? "██████" : pct >= 50 ? "████░░" : pct > 0 ? "██░░░░" : "░░░░░░";
      analysis += `${item.icon} ${item.name}: ${bar} ${item.score}/${item.max}\n`;
    });

    return analysis;
  };

  const getScoreActionChips = (score: ProfileScoreData): ChipButton[] => {
    const chips: ChipButton[] = [];
    
    if (score.linkedin.score === 0) {
      chips.push({ label: "🔗 Connect LinkedIn", action: "connect_linkedin", variant: "primary" });
    }
    if (score.website.score === 0) {
      chips.push({ label: "🌐 Add Website", action: "add_website" });
    }
    if (score.audience.score < 20) {
      chips.push({ label: "🎯 Define Audience", action: "edit_segments" });
    }
    if (score.dna.score < 20) {
      chips.push({ label: "✨ Build DNA", action: "edit_persona" });
    }
    
    if (chips.length === 0) {
      chips.push({ label: "🎉 Looking great!", action: "celebrate" });
    }
    
    return chips;
  };

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setMessages(prev => [...prev, {
      id: `user_${Date.now()}`,
      role: "user",
      content: userMessage,
    }]);
    setInput("");
    setIsThinking(true);
    setThinkingText(randomPick(PERSONALITY.thinking));

    setTimeout(() => {
      let response = "";
      let chips: ChipButton[] = [];

      if (pendingUpdate) {
        onUpdateDNA(pendingUpdate.field, userMessage);
        response = `${randomPick(PERSONALITY.celebrations)}\n\nUpdated your ${pendingUpdate.field.replace(/([A-Z])/g, ' $1').toLowerCase()} to:\n"${userMessage}"\n\n${randomPick(PERSONALITY.encouragements)}`;
        setPendingUpdate(null);
        chips = [
          { label: "📊 Check Score", action: "show_score", variant: "primary" },
          { label: "✨ Keep Refining", action: "edit_persona" },
        ];
      } else if (userMessage.toLowerCase().includes("linkedin.com")) {
        response = `Got it! I'll analyze that LinkedIn profile to understand your target audience better. 🔍\n\nThis helps me find patterns in your ideal clients — job titles, industries, topics they care about.`;
        if (onEnrichSegment) {
          onEnrichSegment(userMessage);
        }
        chips = [
          { label: "🔗 Add Another", action: "add_segment_examples" },
          { label: "📊 Check Score", action: "show_score" },
        ];
      } else {
        response = `Interesting! "${userMessage}"\n\nWould you like me to use this to update your Authority DNA?`;
        chips = [
          { label: "✅ Update DNA", action: "confirm_update", variant: "primary" },
          { label: "💬 Just noting it", action: "just_noting" },
        ];
      }

      setMessages(prev => [...prev, {
        id: `assistant_${Date.now()}`,
        role: "assistant",
        content: response,
        chips,
      }]);
      setIsThinking(false);
    }, 800 + Math.random() * 400);
  };

  const handleLinkedinSubmit = () => {
    if (!linkedinUrlInput.trim()) return;
    
    setMessages(prev => [...prev, {
      id: `user_${Date.now()}`,
      role: "user",
      content: linkedinUrlInput,
    }]);
    
    if (onEnrichSegment) {
      onEnrichSegment(linkedinUrlInput);
    }
    
    setLinkedinUrlInput("");
    setIsThinking(true);
    
    const thinkingSteps = [
      "Hold on, checking that profile...",
      "Fetching their recent activity...",
      "Analyzing engagement patterns...",
      "Extracting key insights...",
    ];
    
    let stepIndex = 0;
    setThinkingText(thinkingSteps[0]);
    
    const stepInterval = setInterval(() => {
      stepIndex++;
      if (stepIndex < thinkingSteps.length) {
        setThinkingText(thinkingSteps[stepIndex]);
      }
    }, 800);
    
    setTimeout(() => {
      clearInterval(stepInterval);
      setMessages(prev => [...prev, {
        id: `assistant_${Date.now()}`,
        role: "assistant",
        content: `Done! Here's what I found:\n\n📊 Extracted their profile data\n📝 Analyzed recent posts & topics\n🎯 Identified engagement patterns\n👥 Found who they interact with\n\nThis enriches your target segment. The more examples you add, the better I understand your ideal audience.`,
        chips: [
          { label: "🔗 Add Another Profile", action: "add_segment_examples" },
          { label: "📊 Check My Score", action: "show_score" },
        ],
      }]);
      setIsThinking(false);
    }, 3500);
  };

  const handleClose = () => {
    setIsExpanded(false);
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <SheetContent 
        side="right" 
        className={`p-0 flex flex-col transition-all duration-300 ${
          isExpanded ? 'w-full sm:max-w-full' : 'w-[420px] sm:max-w-[420px]'
        }`}
        data-testid="sidekick-chat-sidebar"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-gradient-to-r from-rose-500 to-rose-600">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Robot className="h-5 w-5 text-white" weight="fill" />
            </div>
            <div>
              <h3 className="font-semibold text-white flex items-center gap-2">
                {isExpanded ? "Strategy Lab" : "The Sidekick"}
                <Sparkle className="h-4 w-4" weight="fill" />
              </h3>
              <p className="text-xs text-rose-100">
                {isExpanded ? "Deep-dive mode for focused work" : "Your authority-building partner"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-white hover:bg-white/20"
              title={isExpanded ? "Minimize" : "Expand to Strategy Lab"}
            >
              {isExpanded ? (
                <ArrowsInSimple className="h-4 w-4" />
              ) : (
                <ArrowsOutSimple className="h-4 w-4" />
              )}
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleClose}
              className="text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl p-4 ${
                  message.role === "user"
                    ? "bg-rose-500 text-white rounded-br-md"
                    : "bg-slate-100 text-slate-800 rounded-bl-md"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                  {message.role === "assistant" && !typedMessages.has(message.id) ? (
                    <TypingText 
                      text={message.content} 
                      onComplete={() => markMessageTyped(message.id)} 
                    />
                  ) : (
                    message.content
                  )}
                </p>
                
                {message.component === "profile_score" && message.scoreData && (
                  <div className="mt-4 p-3 bg-white rounded-lg border border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-slate-600">Overall Score</span>
                      <span className="text-lg font-bold text-rose-600">{message.scoreData.overall}%</span>
                    </div>
                    <Progress value={message.scoreData.overall} className="h-2" />
                  </div>
                )}

                {message.component === "linkedin_input" && (
                  <div className="mt-4 space-y-2">
                    <div className="flex gap-2">
                      <Input
                        value={linkedinUrlInput}
                        onChange={(e) => setLinkedinUrlInput(e.target.value)}
                        placeholder="linkedin.com/in/username"
                        className="flex-1 text-sm bg-white"
                      />
                      <Button
                        size="sm"
                        onClick={handleLinkedinSubmit}
                        disabled={!linkedinUrlInput.trim()}
                        className="bg-rose-500 hover:bg-rose-600"
                      >
                        <LinkedinLogo className="h-4 w-4" weight="fill" />
                      </Button>
                    </div>
                  </div>
                )}
                
                {message.chips && message.chips.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {message.chips.map((chip, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleChipClick(chip.action)}
                        className={`px-3 py-2 text-xs rounded-full transition-all font-medium ${
                          chip.variant === "primary"
                            ? "bg-rose-500 text-white hover:bg-rose-600 shadow-sm"
                            : "bg-white border border-slate-200 text-slate-700 hover:border-rose-300 hover:text-rose-600 hover:bg-rose-50"
                        }`}
                        data-testid={`chip-${chip.action}`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {isThinking && (
            <div className="flex justify-start">
              <div className="bg-slate-100 rounded-2xl rounded-bl-md p-4 min-w-[200px]">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-slate-600">
                    <CircleNotch className="h-4 w-4 animate-spin text-rose-500" />
                    <span className="text-sm font-medium">{thinkingText}</span>
                  </div>
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-rose-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-rose-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-rose-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-white"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={isThinking}
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isThinking}
              className="bg-rose-500 hover:bg-rose-600"
            >
              <PaperPlaneTilt className="h-4 w-4" weight="fill" />
            </Button>
          </div>
          <p className="text-xs text-slate-400 text-center mt-2">Press Enter to send</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
