import React, { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { FunnelStageIndicator, FunnelStageBadge, FunnelStage, PipelineStageIcons } from "./FunnelStageIndicator";
import { LinkedinLogo, UserCircle, DotsThree, CaretDown, CaretUp, Sparkle, CheckCircle, XCircle, CircleNotch, CaretRight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Connection {
  id?: number;
  memberUrn?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  headline?: string;
  profilePictureUrl?: string;
  publicIdentifier?: string;
  location?: string;
  funnelStage?: FunnelStage;
  engagementCount?: number;
  lastEngagedAt?: string;
  connectedAt?: string;
}

interface EngagementTimelineItem {
  reactionType?: string;
  postAuthor?: string;
  postAuthorUrl?: string;
  postContent?: string;
  postUrl?: string;
  date?: string;
}

export interface EnrichmentResult {
  memberUrn: string;
  status: 'pending' | 'loading' | 'success' | 'error' | 'already_enriched';
  data?: any;
  engagementTimeline?: EngagementTimelineItem[];
  error?: string;
}

interface ConnectionsTableViewProps {
  connections: Connection[];
  onUpdateStage?: (connectionId: number | string, stage: FunnelStage) => void;
  onEnrich?: (connection: Connection) => void;
  onRefreshTimeline?: (connection: Connection) => void;
  onAnalyzeEngagements?: (connection: Connection) => void;
  onInviteToConnect?: (connection: Connection) => void;
  isLoading?: boolean;
  selectionMode?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (selectedIds: Set<string>) => void;
  enrichmentResults?: Map<string, EnrichmentResult>;
}

function getDisplayName(connection: Connection): string {
  if (connection.name) return connection.name;
  if (connection.firstName || connection.lastName) {
    return `${connection.firstName || ''} ${connection.lastName || ''}`.trim();
  }
  return 'Unknown';
}

function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getConnectionId(connection: Connection): string {
  return connection.memberUrn || connection.publicIdentifier || String(connection.id) || '';
}

function EnrichedDataPanel({ data, engagementTimeline, onRefreshTimeline }: { data: any; engagementTimeline?: EngagementTimelineItem[]; onRefreshTimeline?: () => void }) {
  if (!data) return null;
  
  const getReactionEmoji = (type?: string) => {
    switch (type) {
      case 'like': return '👍';
      case 'celebrate': return '🎉';
      case 'support': return '💪';
      case 'love': return '❤️';
      case 'insightful': return '💡';
      case 'funny': return '😄';
      default: return '👍';
    }
  };
  
  return (
    <div className="bg-muted/50 rounded-lg p-4 space-y-3 text-sm">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left side - Profile Data */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Profile Data</p>
          <div className="grid grid-cols-2 gap-4">
            {data.first_name && data.last_name && (
              <div>
                <span className="text-muted-foreground">Full Name:</span>
                <p className="font-medium">{data.first_name} {data.last_name}</p>
              </div>
            )}
            {data.location && (
              <div>
                <span className="text-muted-foreground">Location:</span>
                <p className="font-medium">{data.location}</p>
              </div>
            )}
            {data.connections_count && (
              <div>
                <span className="text-muted-foreground">Connections:</span>
                <p className="font-medium">{data.connections_count.toLocaleString()}</p>
              </div>
            )}
            {data.follower_count && (
              <div>
                <span className="text-muted-foreground">Followers:</span>
                <p className="font-medium">{data.follower_count.toLocaleString()}</p>
              </div>
            )}
          </div>
          {data.headline && (
            <div>
              <span className="text-muted-foreground">Headline:</span>
              <p className="font-medium">{data.headline}</p>
            </div>
          )}
          {data.summary && (
            <div>
              <span className="text-muted-foreground">About:</span>
              <p className="mt-1 text-foreground line-clamp-3">{data.summary}</p>
            </div>
          )}
        </div>
        
        {/* Right side - Engagement Timeline */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Engagement Timeline</p>
            {(!engagementTimeline || engagementTimeline.length === 0) && onRefreshTimeline && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-6 text-xs gap-1"
                onClick={onRefreshTimeline}
                data-testid="button-refresh-timeline"
              >
                <Sparkle className="h-3 w-3" />
                Fetch Timeline
              </Button>
            )}
          </div>
          {engagementTimeline && engagementTimeline.length > 0 ? (
            <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
              {engagementTimeline.map((item, i) => (
                <div key={i} className="bg-background/50 border rounded p-2 text-xs">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">{getReactionEmoji(item.reactionType)}</span>
                    <span className="font-medium truncate flex-1">{item.postAuthor || 'Reacted to a post'}</span>
                    <span className="text-muted-foreground text-[10px]">
                      {item.date ? new Date(item.date).toLocaleDateString() : ''}
                    </span>
                  </div>
                  {item.postContent && (
                    <p className="text-muted-foreground line-clamp-2">{item.postContent}</p>
                  )}
                  {item.postUrl && (
                    <a 
                      href={item.postUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-primary hover:underline text-[10px]"
                    >
                      View post →
                    </a>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic">No engagement data available</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function ConnectionsTableView({ 
  connections, 
  onUpdateStage, 
  onEnrich,
  onRefreshTimeline,
  onAnalyzeEngagements,
  onInviteToConnect,
  isLoading,
  selectionMode = false,
  selectedIds = new Set(),
  onSelectionChange,
  enrichmentResults = new Map()
}: ConnectionsTableViewProps) {
  const [sortField, setSortField] = useState<'name' | 'stage' | 'engagement' | 'date'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const sortedConnections = [...connections].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    switch (sortField) {
      case 'name':
        return getDisplayName(a).localeCompare(getDisplayName(b)) * dir;
      case 'stage': {
        const stages: FunnelStage[] = ['cold', 'engaged', 'warm', 'hot', 'converted'];
        return (stages.indexOf(a.funnelStage || 'cold') - stages.indexOf(b.funnelStage || 'cold')) * dir;
      }
      case 'engagement':
        return ((a.engagementCount || 0) - (b.engagementCount || 0)) * dir;
      case 'date':
        return (new Date(a.connectedAt || 0).getTime() - new Date(b.connectedAt || 0).getTime()) * dir;
      default:
        return 0;
    }
  });

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return null;
    return sortDir === 'asc' ? <CaretUp className="h-3 w-3" /> : <CaretDown className="h-3 w-3" />;
  };

  const stages: FunnelStage[] = ['cold', 'engaged', 'warm', 'hot', 'converted'];

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = new Set(sortedConnections.map(c => getConnectionId(c)).filter(Boolean));
      onSelectionChange?.(allIds);
    } else {
      onSelectionChange?.(new Set());
    }
  };

  const handleSelectOne = (connectionId: string, checked: boolean) => {
    const newSelection = new Set(selectedIds);
    if (checked) {
      newSelection.add(connectionId);
    } else {
      newSelection.delete(connectionId);
    }
    onSelectionChange?.(newSelection);
  };

  const toggleRowExpanded = (connectionId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(connectionId)) {
      newExpanded.delete(connectionId);
    } else {
      newExpanded.add(connectionId);
    }
    setExpandedRows(newExpanded);
  };

  const allSelected = sortedConnections.length > 0 && 
    sortedConnections.every(c => selectedIds.has(getConnectionId(c)));
  const someSelected = sortedConnections.some(c => selectedIds.has(getConnectionId(c)));

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50/80 border-b border-slate-200">
            {selectionMode && (
              <TableHead className="w-[50px]">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                  data-testid="checkbox-select-all"
                  className={someSelected && !allSelected ? "opacity-50" : ""}
                />
              </TableHead>
            )}
            <TableHead className="w-[280px] uppercase text-[11px] tracking-wider text-slate-500 font-medium">
              <button onClick={() => toggleSort('name')} className="flex items-center gap-1 hover:text-foreground">
                Contact <SortIcon field="name" />
              </button>
            </TableHead>
            <TableHead className="w-[200px] uppercase text-[11px] tracking-wider text-slate-500 font-medium">
              <button onClick={() => toggleSort('stage')} className="flex items-center gap-1 hover:text-foreground">
                Pipeline Stage <SortIcon field="stage" />
              </button>
            </TableHead>
            <TableHead className="uppercase text-[11px] tracking-wider text-slate-500 font-medium">Status</TableHead>
            <TableHead className="uppercase text-[11px] tracking-wider text-slate-500 font-medium">
              <button onClick={() => toggleSort('date')} className="flex items-center gap-1 hover:text-foreground">
                Connected <SortIcon field="date" />
              </button>
            </TableHead>
            <TableHead className="uppercase text-[11px] tracking-wider text-slate-500 font-medium">
              <button onClick={() => toggleSort('engagement')} className="flex items-center gap-1 hover:text-foreground">
                Engagements <SortIcon field="engagement" />
              </button>
            </TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={selectionMode ? 7 : 6} className="text-center py-8 text-muted-foreground">
                Loading connections...
              </TableCell>
            </TableRow>
          ) : sortedConnections.length === 0 ? (
            <TableRow>
              <TableCell colSpan={selectionMode ? 7 : 6} className="text-center py-8 text-muted-foreground">
                No connections found
              </TableCell>
            </TableRow>
          ) : (
            sortedConnections.map((connection, idx) => {
              const displayName = getDisplayName(connection);
              const stage = connection.funnelStage || 'cold';
              const connectionId = getConnectionId(connection);
              const numericId = connection.id;
              const isSelected = selectedIds.has(connectionId);
              const enrichResult = enrichmentResults.get(connectionId);
              const isExpanded = expandedRows.has(connectionId);
              const hasEnrichedData = enrichResult?.status === 'success' || enrichResult?.status === 'already_enriched';

              return (
                <React.Fragment key={connectionId || idx}>
                    <TableRow className={cn("group", isSelected && "bg-primary/5")} data-testid={`row-connection-${idx}`}>
                      {selectionMode && (
                        <TableCell>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => handleSelectOne(connectionId, !!checked)}
                            aria-label={`Select ${displayName}`}
                            data-testid={`checkbox-connection-${idx}`}
                          />
                        </TableCell>
                      )}
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {hasEnrichedData && (
                              <button 
                                onClick={() => toggleRowExpanded(connectionId)}
                                className="p-1 hover:bg-muted rounded transition-colors"
                              >
                                <CaretRight className={cn("h-4 w-4 transition-transform", isExpanded && "rotate-90")} />
                              </button>
                          )}
                          {connection.profilePictureUrl ? (
                            <img 
                              src={connection.profilePictureUrl} 
                              alt={displayName}
                              className="w-10 h-10 rounded-full object-cover border"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                              <UserCircle className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground truncate">{displayName}</span>
                              {connection.publicIdentifier && (
                                <a 
                                  href={`https://linkedin.com/in/${connection.publicIdentifier}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <LinkedinLogo weight="fill" className="h-4 w-4 text-[#0A66C2]" />
                                </a>
                              )}
                              {enrichResult?.status === 'loading' && (
                                <CircleNotch className="h-4 w-4 text-primary animate-spin" />
                              )}
                              {enrichResult?.status === 'success' && (
                                <CheckCircle className="h-4 w-4 text-green-500" weight="fill" />
                              )}
                              {enrichResult?.status === 'already_enriched' && (
                                <Sparkle className="h-4 w-4 text-amber-500" weight="fill" />
                              )}
                              {enrichResult?.status === 'error' && (
                                <XCircle className="h-4 w-4 text-red-500" weight="fill" />
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground truncate max-w-[250px]">
                              {connection.headline || 'No headline'}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <PipelineStageIcons 
                          stage={stage} 
                          onStageChange={(newStage) => numericId && onUpdateStage?.(numericId, newStage)}
                        />
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="focus:outline-none">
                              <FunnelStageBadge stage={stage} className="cursor-pointer hover:opacity-80" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start">
                            {stages.map((s) => (
                              <DropdownMenuItem 
                                key={s}
                                onClick={() => numericId && onUpdateStage?.(numericId, s)}
                                disabled={!numericId}
                                className={cn(stage === s && "bg-muted")}
                              >
                                <FunnelStageBadge stage={s} />
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(connection.connectedAt)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-mono">
                          {connection.engagementCount || 0}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100">
                              <DotsThree className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {connection.publicIdentifier && (
                              <DropdownMenuItem asChild>
                                <a 
                                  href={`https://linkedin.com/in/${connection.publicIdentifier}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  View Profile
                                </a>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => onEnrich?.(connection)}>
                              Enrich Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAnalyzeEngagements?.(connection)}>
                              Analyze Engagements
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onInviteToConnect?.(connection)}>
                              Invite to Connect
                            </DropdownMenuItem>
                            {hasEnrichedData && (
                              <DropdownMenuItem onClick={() => toggleRowExpanded(connectionId)}>
                                {isExpanded ? 'Hide Details' : 'View Enriched Data'}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem>View Posts</DropdownMenuItem>
                            <DropdownMenuItem>Add Note</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                    {hasEnrichedData && isExpanded && (
                        <TableRow className="bg-muted/30">
                          <TableCell colSpan={selectionMode ? 7 : 6} className="p-4">
                            <EnrichedDataPanel 
                              data={enrichResult?.data} 
                              engagementTimeline={enrichResult?.engagementTimeline}
                              onRefreshTimeline={() => onRefreshTimeline?.(connection)}
                            />
                          </TableCell>
                        </TableRow>
                    )}
                </React.Fragment>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
