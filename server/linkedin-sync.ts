import { storage } from "./storage";
import { getLinkedInConnections, getLinkedInFollowers } from "./unipile";
import type { InsertLinkedinConnection, InsertLinkedinFollower } from "@shared/schema";

const BATCH_SIZE = 50;

export interface SyncProgress {
  type: "connections" | "followers";
  total: number;
  processed: number;
  status: "in_progress" | "completed" | "error";
  error?: string;
}

export interface SyncResult {
  connections: { synced: number; total: number };
  followers: { synced: number; total: number };
  duration: number;
}

export async function syncConnections(
  linkedinAccountId: number,
  unipileAccountId: string,
  onProgress?: (progress: SyncProgress) => void,
  skipStateManagement: boolean = false
): Promise<{ synced: number; total: number; allUrns: string[] }> {
  let cursor: string | undefined;
  let synced = 0;
  let allUrns: string[] = [];

  if (!skipStateManagement) {
    const existingState = await storage.getSyncState(linkedinAccountId);
    if (!existingState) {
      await storage.upsertSyncState({
        linkedinAccountId,
        syncInProgress: true,
        lastSyncStartedAt: new Date(),
      });
    } else {
      await storage.updateSyncState(linkedinAccountId, {
        syncInProgress: true,
        lastSyncStartedAt: new Date(),
      });
    }
  }

  try {
    do {
      const response = await getLinkedInConnections(unipileAccountId, BATCH_SIZE, cursor);
      const items = response.items || [];
      
      if (items.length === 0) break;

      const connectionsToUpsert: InsertLinkedinConnection[] = items.map((item: any) => {
        const memberUrn = item.provider_id || item.id || `unknown-${Date.now()}`;
        allUrns.push(memberUrn);
        
        return {
          linkedinAccountId,
          memberUrn,
          memberId: item.id,
          firstName: item.first_name || null,
          lastName: item.last_name || null,
          headline: item.headline || null,
          profilePictureUrl: item.profile_picture_url || null,
          publicIdentifier: item.public_identifier || null,
          publicProfileUrl: item.public_profile_url || null,
          location: item.location || null,
          connectionUrn: item.connection_urn || null,
          connectedAt: item.connected_at ? new Date(item.connected_at) : null,
          isActive: true,
          lastSeenAt: new Date(),
        };
      });

      await storage.upsertConnections(connectionsToUpsert);
      synced += items.length;

      onProgress?.({
        type: "connections",
        total: synced,
        processed: synced,
        status: "in_progress",
      });

      cursor = response.cursor;
    } while (cursor);

    await storage.updateSyncState(linkedinAccountId, {
      connectionsLastFullSync: new Date(),
      connectionsCount: synced,
      connectionsCursor: cursor || null,
    });

    if (allUrns.length > 0) {
      await storage.markConnectionsInactive(linkedinAccountId, allUrns);
    }

    onProgress?.({
      type: "connections",
      total: synced,
      processed: synced,
      status: "completed",
    });

    return { synced, total: synced, allUrns };
  } catch (error: any) {
    onProgress?.({
      type: "connections",
      total: synced,
      processed: synced,
      status: "error",
      error: error.message,
    });
    throw error;
  } finally {
    if (!skipStateManagement) {
      await storage.updateSyncState(linkedinAccountId, {
        syncInProgress: false,
        lastSyncCompletedAt: new Date(),
      });
    }
  }
}

export async function syncFollowers(
  linkedinAccountId: number,
  unipileAccountId: string,
  onProgress?: (progress: SyncProgress) => void,
  skipStateManagement: boolean = false
): Promise<{ synced: number; total: number; allUrns: string[] }> {
  let cursor: string | undefined;
  let synced = 0;
  let allUrns: string[] = [];

  if (!skipStateManagement) {
    const existingState = await storage.getSyncState(linkedinAccountId);
    if (!existingState) {
      await storage.upsertSyncState({
        linkedinAccountId,
        syncInProgress: true,
        lastSyncStartedAt: new Date(),
      });
    } else {
      await storage.updateSyncState(linkedinAccountId, {
        syncInProgress: true,
        lastSyncStartedAt: new Date(),
      });
    }
  }

  try {
    do {
      const response = await getLinkedInFollowers(unipileAccountId, BATCH_SIZE, cursor);
      const items = response.items || [];
      
      if (items.length === 0) break;

      const followersToUpsert: InsertLinkedinFollower[] = items.map((item: any) => {
        const memberUrn = item.provider_id || item.id || `unknown-${Date.now()}`;
        allUrns.push(memberUrn);
        
        return {
          linkedinAccountId,
          memberUrn,
          memberId: item.id,
          name: item.name || [item.first_name, item.last_name].filter(Boolean).join(" ") || null,
          headline: item.headline || null,
          profilePictureUrl: item.profile_picture_url || null,
          profileUrl: item.public_profile_url || null,
          isActive: true,
          lastSeenAt: new Date(),
        };
      });

      await storage.upsertFollowers(followersToUpsert);
      synced += items.length;

      onProgress?.({
        type: "followers",
        total: synced,
        processed: synced,
        status: "in_progress",
      });

      cursor = response.cursor;
    } while (cursor);

    await storage.updateSyncState(linkedinAccountId, {
      followersLastFullSync: new Date(),
      followersCount: synced,
      followersCursor: cursor || null,
    });

    if (allUrns.length > 0) {
      await storage.markFollowersInactive(linkedinAccountId, allUrns);
    }

    onProgress?.({
      type: "followers",
      total: synced,
      processed: synced,
      status: "completed",
    });

    return { synced, total: synced, allUrns };
  } catch (error: any) {
    onProgress?.({
      type: "followers",
      total: synced,
      processed: synced,
      status: "error",
      error: error.message,
    });
    throw error;
  } finally {
    if (!skipStateManagement) {
      await storage.updateSyncState(linkedinAccountId, {
        syncInProgress: false,
        lastSyncCompletedAt: new Date(),
      });
    }
  }
}

export async function runFullSync(
  linkedinAccountId: number,
  unipileAccountId: string,
  onProgress?: (progress: SyncProgress) => void
): Promise<SyncResult> {
  const startTime = Date.now();

  const existingSyncState = await storage.getSyncState(linkedinAccountId);
  if (!existingSyncState) {
    await storage.upsertSyncState({
      linkedinAccountId,
      syncInProgress: true,
      lastSyncStartedAt: new Date(),
    });
  } else {
    await storage.updateSyncState(linkedinAccountId, {
      syncInProgress: true,
      lastSyncStartedAt: new Date(),
    });
  }

  try {
    const [connectionsResult, followersResult] = await Promise.all([
      syncConnections(linkedinAccountId, unipileAccountId, onProgress, true),
      syncFollowers(linkedinAccountId, unipileAccountId, onProgress, true),
    ]);

    await storage.updateSyncState(linkedinAccountId, {
      syncInProgress: false,
      lastSyncCompletedAt: new Date(),
    });

    return {
      connections: { synced: connectionsResult.synced, total: connectionsResult.total },
      followers: { synced: followersResult.synced, total: followersResult.total },
      duration: Date.now() - startTime,
    };
  } catch (error) {
    await storage.updateSyncState(linkedinAccountId, {
      syncInProgress: false,
    });
    throw error;
  }
}

export async function getSyncStatus(linkedinAccountId: number) {
  const syncState = await storage.getSyncState(linkedinAccountId);
  const connectionsCount = await storage.getConnectionsCount(linkedinAccountId);
  const followersCount = await storage.getFollowersCount(linkedinAccountId);

  return {
    hasSyncedBefore: !!(syncState?.connectionsLastFullSync || syncState?.followersLastFullSync),
    syncInProgress: syncState?.syncInProgress || false,
    lastSyncStartedAt: syncState?.lastSyncStartedAt || null,
    lastSyncCompletedAt: syncState?.lastSyncCompletedAt || null,
    connectionsLastSync: syncState?.connectionsLastFullSync || null,
    followersLastSync: syncState?.followersLastFullSync || null,
    connectionsCount,
    followersCount,
    cachedConnections: syncState?.connectionsCount || 0,
    cachedFollowers: syncState?.followersCount || 0,
  };
}
