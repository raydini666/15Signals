import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FunnelStageIndicator, FunnelStageBadge, FunnelStage } from "./FunnelStageIndicator";
import { LinkedinLogo, UserCircle, DotsThree, CaretDown, CaretUp } from "@phosphor-icons/react";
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

interface ConnectionsTableViewProps {
  connections: Connection[];
  onUpdateStage?: (connectionId: number | string, stage: FunnelStage) => void;
  onEnrich?: (connection: Connection) => void;
  isLoading?: boolean;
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

export function ConnectionsTableView({ connections, onUpdateStage, onEnrich, isLoading }: ConnectionsTableViewProps) {
  const [sortField, setSortField] = useState<'name' | 'stage' | 'engagement' | 'date'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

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

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[300px]">
              <button onClick={() => toggleSort('name')} className="flex items-center gap-1 hover:text-foreground">
                Contact <SortIcon field="name" />
              </button>
            </TableHead>
            <TableHead className="w-[200px]">
              <button onClick={() => toggleSort('stage')} className="flex items-center gap-1 hover:text-foreground">
                Pipeline Stage <SortIcon field="stage" />
              </button>
            </TableHead>
            <TableHead>Status</TableHead>
            <TableHead>
              <button onClick={() => toggleSort('date')} className="flex items-center gap-1 hover:text-foreground">
                Connected <SortIcon field="date" />
              </button>
            </TableHead>
            <TableHead>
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
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                Loading connections...
              </TableCell>
            </TableRow>
          ) : sortedConnections.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                No connections found
              </TableCell>
            </TableRow>
          ) : (
            sortedConnections.map((connection, idx) => {
              const displayName = getDisplayName(connection);
              const stage = connection.funnelStage || 'cold';
              const connectionKey = connection.id || connection.memberUrn || idx;
              const numericId = connection.id;

              return (
                <TableRow key={connectionKey} className="group" data-testid={`row-connection-${idx}`}>
                  <TableCell>
                    <div className="flex items-center gap-3">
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
                        </div>
                        <p className="text-sm text-muted-foreground truncate max-w-[250px]">
                          {connection.headline || 'No headline'}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <FunnelStageIndicator stage={stage} size="sm" />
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
                        <DropdownMenuItem>View Posts</DropdownMenuItem>
                        <DropdownMenuItem>Add Note</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
