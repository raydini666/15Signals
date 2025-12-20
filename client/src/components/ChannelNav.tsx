import { cn } from "@/lib/utils";
import { Linkedin, Globe } from "lucide-react";
import { SiReddit, SiQuora } from "react-icons/si";

export type ChannelType = 'all' | 'linkedin' | 'reddit' | 'quora';

interface Channel {
  id: ChannelType;
  label: string;
  icon: React.ReactNode;
}

const channels: Channel[] = [
  { id: 'all', label: 'All', icon: <Globe className="w-4 h-4" /> },
  { id: 'linkedin', label: 'LinkedIn', icon: <Linkedin className="w-4 h-4" /> },
  { id: 'reddit', label: 'Reddit', icon: <SiReddit className="w-4 h-4" /> },
  { id: 'quora', label: 'Quora', icon: <SiQuora className="w-4 h-4" /> },
];

interface ChannelNavProps {
  activeChannel: ChannelType;
  onChannelChange: (channel: ChannelType) => void;
  className?: string;
}

export default function ChannelNav({ activeChannel, onChannelChange, className }: ChannelNavProps) {
  return (
    <nav className={cn("flex items-center gap-6 border-b border-border pb-3", className)}>
      {channels.map((channel) => (
        <button
          key={channel.id}
          onClick={() => onChannelChange(channel.id)}
          className={cn(
            "flex items-center gap-2 text-sm font-medium transition-colors pb-3 -mb-3 border-b-2",
            activeChannel === channel.id
              ? "text-foreground border-foreground"
              : "text-muted-foreground border-transparent hover:text-foreground"
          )}
          data-testid={`channel-${channel.id}`}
        >
          {channel.icon}
          <span>{channel.label}</span>
        </button>
      ))}
    </nav>
  );
}
