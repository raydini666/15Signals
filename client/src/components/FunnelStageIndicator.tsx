import { cn } from "@/lib/utils";
import { UserPlus, Users, Eye, ThumbsUp, ChatCircle } from "@phosphor-icons/react";

export type FunnelStage = "cold" | "engaged" | "warm" | "hot" | "converted";

const FUNNEL_STAGES: { key: FunnelStage; label: string; color: string }[] = [
  { key: "cold", label: "Cold", color: "bg-slate-400" },
  { key: "engaged", label: "Engaged", color: "bg-blue-500" },
  { key: "warm", label: "Warm", color: "bg-yellow-500" },
  { key: "hot", label: "Hot", color: "bg-orange-500" },
  { key: "converted", label: "Converted", color: "bg-green-500" },
];

// Pipeline stage with circular icon buttons matching the design
interface PipelineStageIconsProps {
  stage: FunnelStage;
  onStageChange?: (stage: FunnelStage) => void;
  className?: string;
}

const stageIcons = [
  { key: "cold" as FunnelStage, icon: UserPlus, label: "Cold" },
  { key: "engaged" as FunnelStage, icon: Users, label: "Engaged" },
  { key: "warm" as FunnelStage, icon: Eye, label: "Warm" },
  { key: "hot" as FunnelStage, icon: ThumbsUp, label: "Hot" },
  { key: "converted" as FunnelStage, icon: ChatCircle, label: "Converted" },
];

export function PipelineStageIcons({ stage, onStageChange, className }: PipelineStageIconsProps) {
  const currentIndex = stageIcons.findIndex(s => s.key === stage);
  
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {stageIcons.map((s, index) => {
        const Icon = s.icon;
        const isActive = index === currentIndex;
        const isPast = index < currentIndex;
        
        return (
          <button
            key={s.key}
            onClick={() => onStageChange?.(s.key)}
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center transition-all",
              isActive 
                ? "bg-white border-2 border-rose-500 text-rose-500 shadow-sm" 
                : isPast
                  ? "bg-rose-50 text-rose-400"
                  : "bg-slate-100 text-slate-400"
            )}
            title={s.label}
          >
            <Icon className="h-4 w-4" weight={isActive ? "fill" : "regular"} />
          </button>
        );
      })}
    </div>
  );
}

interface FunnelStageIndicatorProps {
  stage: FunnelStage;
  size?: "sm" | "md" | "lg";
  showLabels?: boolean;
  showCurrentLabel?: boolean;
  className?: string;
}

export function FunnelStageIndicator({ 
  stage, 
  size = "md",
  showLabels = false,
  showCurrentLabel = true,
  className 
}: FunnelStageIndicatorProps) {
  const currentIndex = FUNNEL_STAGES.findIndex(s => s.key === stage);
  const currentStage = FUNNEL_STAGES[currentIndex];
  
  const sizeClasses = {
    sm: { circle: "w-3 h-3", line: "w-4 h-0.5", gap: "gap-0" },
    md: { circle: "w-4 h-4", line: "w-6 h-0.5", gap: "gap-0" },
    lg: { circle: "w-5 h-5", line: "w-8 h-1", gap: "gap-0" },
  };

  const sizes = sizeClasses[size];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex items-center">
        {FUNNEL_STAGES.map((s, index) => {
          const isCompleted = index <= currentIndex;
          const isCurrent = index === currentIndex;
          
          return (
            <div key={s.key} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    sizes.circle,
                    "rounded-full transition-all duration-200 flex items-center justify-center",
                    isCompleted ? s.color : "bg-muted",
                    isCurrent && "ring-2 ring-offset-1 ring-offset-background",
                    isCurrent && s.color.replace("bg-", "ring-")
                  )}
                  title={s.label}
                >
                  {isCompleted && (
                    <div className={cn(
                      "rounded-full bg-white/30",
                      size === "sm" ? "w-1 h-1" : size === "md" ? "w-1.5 h-1.5" : "w-2 h-2"
                    )} />
                  )}
                </div>
                {showLabels && (
                  <span className={cn(
                    "text-[10px] mt-1 text-muted-foreground whitespace-nowrap",
                    isCurrent && "font-medium text-foreground"
                  )}>
                    {s.label}
                  </span>
                )}
              </div>
              {index < FUNNEL_STAGES.length - 1 && (
                <div 
                  className={cn(
                    sizes.line,
                    "transition-all duration-200",
                    index < currentIndex ? FUNNEL_STAGES[index + 1].color : "bg-muted"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
      {showCurrentLabel && currentStage && (
        <span className="text-xs text-muted-foreground capitalize">
          {currentStage.label}
        </span>
      )}
    </div>
  );
}

interface FunnelStageBadgeProps {
  stage: FunnelStage;
  className?: string;
}

export function FunnelStageBadge({ stage, className }: FunnelStageBadgeProps) {
  const stageConfig = FUNNEL_STAGES.find(s => s.key === stage) || FUNNEL_STAGES[0];
  
  const badgeColors: Record<FunnelStage, string> = {
    cold: "bg-slate-100 text-slate-700 border-slate-200",
    engaged: "bg-blue-50 text-blue-700 border-blue-200",
    warm: "bg-yellow-50 text-yellow-700 border-yellow-200",
    hot: "bg-orange-50 text-orange-700 border-orange-200",
    converted: "bg-green-50 text-green-700 border-green-200",
  };

  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded-full border",
      badgeColors[stage],
      className
    )}>
      <span className={cn("w-1.5 h-1.5 rounded-full", stageConfig.color)} />
      {stageConfig.label}
    </span>
  );
}

export function getFunnelStages() {
  return FUNNEL_STAGES;
}
