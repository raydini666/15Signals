import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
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
} from "@phosphor-icons/react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  chips?: ChipButton[];
}

interface ChipButton {
  label: string;
  action: string;
  variant?: "default" | "primary" | "secondary";
}

interface BusinessProfileData {
  personaTitle?: string | null;
  voiceSignature?: unknown;
  authorityPillars?: string[] | null;
  antiPersona?: string | null;
  targetAudience?: string | null;
  websiteUrl?: string | null;
  signatureTopics?: string[] | null;
}

interface SidekickChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  profile: BusinessProfileData | null;
  editingSection?: string | null;
  onUpdateDNA: (field: string, value: string | string[]) => void;
  isUpdating?: boolean;
}

export function SidekickChatSidebar({
  isOpen,
  onClose,
  profile,
  editingSection,
  onUpdateDNA,
  isUpdating,
}: SidekickChatSidebarProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [lastSection, setLastSection] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (messages.length === 0 || !editingSection) {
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
    }
  }, [isOpen, editingSection]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const generateInitialMessage = () => {
    const hasProfile = profile?.personaTitle || profile?.authorityPillars?.length;
    const hasWebsite = profile?.websiteUrl;
    
    let greeting = "";
    let chips: ChipButton[] = [];

    if (hasProfile) {
      greeting = `I see you already have your Authority DNA set up. Your persona is "${profile?.personaTitle || 'not yet defined'}". What would you like to refine today?`;
      chips = [
        { label: "Refine my Persona", action: "edit_persona", variant: "primary" },
        { label: "Update Voice Style", action: "edit_voice" },
        { label: "Add Authority Pillars", action: "edit_pillars" },
        { label: "Define Anti-Persona", action: "edit_antiPersona" },
      ];
    } else if (hasWebsite) {
      greeting = `I found ${profile?.websiteUrl} in your profile. Want me to analyze it to build your Authority DNA, or would you prefer to define it manually?`;
      chips = [
        { label: "Analyze my Website", action: "analyze_website", variant: "primary" },
        { label: "Define Manually", action: "start_manual" },
        { label: "Skip to Research", action: "skip_to_research" },
      ];
    } else {
      greeting = "Let's build your Authority DNA! This is your professional identity blueprint. Where would you like to start?";
      chips = [
        { label: "Define Target Audience", action: "edit_segments", variant: "primary" },
        { label: "Set My Persona Title", action: "edit_persona" },
        { label: "Add Topics I Own", action: "edit_pillars" },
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
    const sectionMessages: Record<string, { content: string; chips?: ChipButton[] }> = {
      persona: {
        content: `Let's refine your Persona Title. Currently it's "${profile?.personaTitle || 'not set'}". A great persona title is memorable, specific, and instantly communicates your unique value. What would you like it to be?`,
        chips: [
          { label: "Generate Options", action: "generate_persona", variant: "primary" },
          { label: "Keep Current", action: "keep_persona" },
        ],
      },
      voice: {
        content: `Your Voice Signature defines how you communicate. Current rules: ${Array.isArray(profile?.voiceSignature) && profile.voiceSignature.length > 0 ? (profile.voiceSignature as string[]).join(", ") : "none set"}. What style best represents you?`,
        chips: [
          { label: "Direct & Bold", action: "voice_direct" },
          { label: "Educational & Helpful", action: "voice_educational" },
          { label: "Storytelling", action: "voice_storytelling" },
          { label: "Data-Driven", action: "voice_data" },
        ],
      },
      pillars: {
        content: `Authority Pillars are the 3-5 topics you want to own. Current pillars: ${profile?.authorityPillars?.length ? profile.authorityPillars.join(", ") : "none set"}. What topics do you want to be known for?`,
        chips: profile?.signatureTopics?.slice(0, 4).map(topic => ({
          label: topic,
          action: `add_pillar_${topic}`,
        })) || [],
      },
      antiPersona: {
        content: `Your Anti-Persona defines who you're NOT for. This sharpens your positioning. Current: "${profile?.antiPersona || 'not set'}". Who should NOT work with you?`,
        chips: [
          { label: "Generate Suggestions", action: "generate_anti", variant: "primary" },
        ],
      },
      segments: {
        content: `Target Segments define your ideal clients. Current: "${profile?.targetAudience || 'not set'}". Describe your ideal client - their role, company type, and industry.`,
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
      content: action.replace(/_/g, " ").replace(/^edit /, ""),
    }]);

    setIsThinking(true);
    
    setTimeout(() => {
      let response = "";
      let chips: ChipButton[] = [];

      if (action.startsWith("edit_")) {
        const section = action.replace("edit_", "");
        generateSectionEditMessage(section);
        setIsThinking(false);
        return;
      }

      if (action === "generate_persona") {
        response = "Here are some persona title ideas based on your profile:\n\n• **The GTM Architect** - For building go-to-market strategies\n• **The Revenue Systems Builder** - For optimizing sales processes\n• **The Startup Scaling Strategist** - For growth-stage expertise\n\nWhich resonates most, or type your own?";
        chips = [
          { label: "The GTM Architect", action: "set_persona_The GTM Architect" },
          { label: "The Revenue Systems Builder", action: "set_persona_The Revenue Systems Builder" },
          { label: "Type my own", action: "custom_persona" },
        ];
      } else if (action.startsWith("set_persona_")) {
        const title = action.replace("set_persona_", "");
        onUpdateDNA("personaTitle", title);
        response = `Perfect! I've updated your persona title to "${title}". Your identity is shaping up nicely!`;
      } else if (action.startsWith("voice_")) {
        const styles: Record<string, string[]> = {
          voice_direct: ["Direct and no-nonsense", "Opens with a bold statement", "Uses short punchy sentences", "Ends with a call to action"],
          voice_educational: ["Explains concepts clearly", "Uses examples and analogies", "Provides actionable takeaways", "Structured with headers/bullets"],
          voice_storytelling: ["Opens with a hook or story", "Uses narrative structure", "Shares personal experiences", "Ends with a lesson learned"],
          voice_data: ["Leads with stats and data", "Uses charts and visuals", "Cites sources and research", "Focuses on proof points"],
        };
        const selected = styles[action] || [];
        onUpdateDNA("voiceSignature", selected);
        response = `Perfect! I've updated your voice signature to: ${selected.join(", ")}. This will guide all your content creation.`;
      } else if (action.startsWith("add_pillar_")) {
        const pillar = action.replace("add_pillar_", "");
        const currentPillars = Array.isArray(profile?.authorityPillars) ? [...profile.authorityPillars] : [];
        if (!currentPillars.includes(pillar)) {
          currentPillars.push(pillar);
          onUpdateDNA("authorityPillars", currentPillars);
          response = `Added "${pillar}" to your Authority Pillars! You now have ${currentPillars.length} pillars. Want to add more?`;
          chips = profile?.signatureTopics?.filter(t => !currentPillars.includes(t)).slice(0, 3).map(topic => ({
            label: topic,
            action: `add_pillar_${topic}`,
          })) || [];
          if (chips.length > 0) {
            chips.push({ label: "That's enough", action: "done_pillars" });
          }
        } else {
          response = `"${pillar}" is already in your Authority Pillars.`;
        }
      } else if (action === "done_pillars") {
        response = "Great! Your Authority Pillars are set. These will guide your content discovery and engagement strategy.";
      } else if (action === "generate_anti") {
        response = "Based on your profile, here are some anti-persona suggestions:\n\n• Not for solopreneurs without budget for professional services\n• Not for enterprises seeking agency-level handholding\n• Not for those looking for quick hacks instead of systems\n\nWhich resonates, or describe your own?";
        chips = [
          { label: "Set first option", action: "set_anti_Not for solopreneurs without budget for professional services" },
          { label: "Type my own", action: "custom_anti" },
        ];
      } else if (action.startsWith("set_anti_")) {
        const antiPersona = action.replace("set_anti_", "");
        onUpdateDNA("antiPersona", antiPersona);
        response = `Perfect! I've set your Anti-Persona to: "${antiPersona}". This will help you attract the right clients.`;
      } else if (action === "skip_to_research") {
        response = "Alright! You can always refine your DNA later. Head to the Research tab to discover content opportunities.";
      } else {
        response = "I'm here to help you refine your Authority DNA. What would you like to work on?";
        chips = [
          { label: "Refine Persona", action: "edit_persona" },
          { label: "Update Voice", action: "edit_voice" },
          { label: "Add Pillars", action: "edit_pillars" },
        ];
      }

      setMessages(prev => [...prev, {
        id: `assistant_${Date.now()}`,
        role: "assistant",
        content: response,
        chips,
      }]);
      setIsThinking(false);
    }, 1000);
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

    setTimeout(() => {
      setMessages(prev => [...prev, {
        id: `assistant_${Date.now()}`,
        role: "assistant",
        content: `I've noted: "${userMessage}". Would you like me to update your DNA with this, or refine it further?`,
        chips: [
          { label: "Update DNA", action: "confirm_update", variant: "primary" },
          { label: "Refine More", action: "refine_more" },
        ],
      }]);
      setIsThinking(false);
    }, 800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white border-l border-slate-200 shadow-xl z-50 flex flex-col" data-testid="sidekick-chat-sidebar">
      <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-gradient-to-r from-rose-500 to-rose-600">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <Robot className="h-4 w-4 text-white" weight="fill" />
          </div>
          <div>
            <h3 className="font-semibold text-white">The Sidekick</h3>
            <p className="text-xs text-rose-100">Refine your Authority DNA</p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onClose}
          className="text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-lg p-3 ${
                  message.role === "user"
                    ? "bg-rose-500 text-white"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                {message.chips && message.chips.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {message.chips.map((chip, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleChipClick(chip.action)}
                        className={`px-3 py-1.5 text-xs rounded-full transition-all ${
                          chip.variant === "primary"
                            ? "bg-rose-500 text-white hover:bg-rose-600"
                            : "bg-white border border-slate-200 text-slate-700 hover:border-rose-300 hover:text-rose-600"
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
              <div className="bg-slate-100 rounded-lg p-3">
                <div className="flex items-center gap-2 text-slate-500">
                  <CircleNotch className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Thinking...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-slate-200">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type to refine your DNA..."
            className="flex-1"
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
      </div>
    </div>
  );
}
