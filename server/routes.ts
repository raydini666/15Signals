import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  connectLinkedinAccount, 
  getLinkedinProfile,
  getLinkedinPosts,
  listLinkedinAccounts, 
  disconnectLinkedinAccount,
  calculateStrategicFit,
  detectDISCProfile,
  createHostedAuthLink,
  getAccountStatus,
  getOwnLinkedInProfile,
  getMyLinkedInPosts,
  getLinkedInConnections,
  getLinkedInFeed,
  getLinkedInHomeFeed,
  searchLinkedInPosts,
  getLinkedInFollowers,
  getLinkedInFollowing,
  getLinkedInUserComments,
  getLinkedInPendingInvitations,
  getLinkedInPostComments,
  getLinkedInCompanyProfile,
  getProfileViewers,
  getPostReactions,
  sendConnectionInvitation,
  postLinkedInComment,
  UNIPILE_DSN,
  UNIPILE_API_KEY
} from "./unipile";
import { runFullSync, getSyncStatus, syncConnections, syncFollowers } from "./linkedin-sync";
import { startEngagementAnalysis, getAnalysisProgress } from "./engagement-analysis";
import { trackApiUsage, getUsageSummary, getHistoricalUsage, checkLimitBeforeAction } from "./usage-tracking";
import { getAllLimits } from "./provider-limits";
import { trackLLMGeneration } from "./posthog";
import { 
  insertLinkedinAccountSchema, 
  insertPodRequestSchema, 
  insertPodEngagementSchema,
  linkedinConnections,
  linkedinFollowers,
  userBusinessProfiles,
  authorityDnaSuggestions,
  profileCompletenessScores
} from "@shared/schema";
import { db } from "./db";
import { eq, sql, desc } from "drizzle-orm";
import bcrypt from "bcrypt";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, name, password } = req.body;
      
      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ email, name, password: hashedPassword });
      
      await storage.createUserPerformance({
        userId: user.id,
        totalXp: 0,
        level: 1,
        badges: [],
        postsAnalyzed: 0,
        engagementsGiven: 0,
        engagementsReceived: 0,
        currentStreak: 0,
        longestStreak: 0,
      });

      res.json({ user: { id: user.id, email: user.email, name: user.name } });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      const user = await storage.getUserByEmail(email);
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      res.json({ user: { id: user.id, email: user.email, name: user.name } });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/linkedin/connect", async (req, res) => {
    try {
      const { userId, username, password } = req.body;
      
      // First, connect to Unipile (if this fails, user keeps existing account)
      const result = await connectLinkedinAccount({ username, password });
      
      // Use upsert to atomically update or create the account (one per user)
      const { account: linkedinAccount, replaced } = await storage.upsertLinkedinAccount({
        userId,
        unipileAccountId: result.account_id,
        linkedinUsername: username,
        status: result.status || "OK",
      });
      
      // If we replaced an old account, disconnect it from Unipile (non-critical)
      if (replaced && replaced.unipileAccountId !== result.account_id) {
        try {
          await disconnectLinkedinAccount(replaced.unipileAccountId);
          console.log('Disconnected replaced LinkedIn account for user:', userId);
        } catch (e) {
          console.log('Failed to disconnect old Unipile account (non-critical):', e);
        }
      }

      res.json(linkedinAccount);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/accounts/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      res.json(accounts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/linkedin/accounts/:accountId", async (req, res) => {
    try {
      const accountId = parseInt(req.params.accountId);
      const { unipileAccountId } = req.body;
      
      await disconnectLinkedinAccount(unipileAccountId);
      
      await storage.deleteLinkedinAccount(accountId);
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/linkedin/hosted-auth", async (req, res) => {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      
      const result = await createHostedAuthLink({
        userId,
        successRedirectUrl: `${baseUrl}/settings?linkedin=connected`,
        failureRedirectUrl: `${baseUrl}/settings?linkedin=failed`,
        notifyUrl: `${baseUrl}/api/linkedin/webhook`,
      });

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/linkedin/webhook", async (req, res) => {
    try {
      const { account_id, name, provider, status } = req.body;
      
      console.log('LinkedIn webhook received:', { account_id, name, provider, status });
      
      if (status === 'OK' && account_id && name) {
        const userId = parseInt(name);
        
        if (!isNaN(userId)) {
          // Check if this exact Unipile account already exists in our DB
          const existingAccount = await storage.getLinkedinAccountByUnipileId(account_id);
          if (existingAccount) {
            console.log('LinkedIn account already exists for Unipile ID:', account_id);
            return res.json({ received: true, skipped: true });
          }

          const user = await storage.getUser(userId);
          if (!user) {
            console.log('User not found:', userId);
            return res.status(400).json({ error: 'Invalid user' });
          }

          // Use upsert to atomically update or create (one account per user)
          let replaced: any = null;
          try {
            const profile = await getOwnLinkedInProfile(account_id);
            
            const result = await storage.upsertLinkedinAccount({
              userId,
              unipileAccountId: account_id,
              linkedinUsername: profile?.public_identifier || profile?.first_name || 'linkedin_user',
              profileUrl: profile?.linkedin_url || null,
              avatar: profile?.profile_picture_url || null,
              status: 'OK',
            });
            replaced = result.replaced;
            console.log('LinkedIn account upserted for user:', userId);
          } catch (profileError: any) {
            const result = await storage.upsertLinkedinAccount({
              userId,
              unipileAccountId: account_id,
              linkedinUsername: 'linkedin_user',
              status: 'OK',
            });
            replaced = result.replaced;
            console.log('LinkedIn account upserted without profile for user:', userId);
          }
          
          // If we replaced an old account, disconnect it from Unipile (non-critical)
          if (replaced && replaced.unipileAccountId !== account_id) {
            try {
              await disconnectLinkedinAccount(replaced.unipileAccountId);
              console.log('Disconnected replaced Unipile account via webhook:', replaced.unipileAccountId);
            } catch (e) {
              console.log('Failed to disconnect old Unipile account in webhook (non-critical):', e);
            }
          }
        }
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/status/:accountId", async (req, res) => {
    try {
      const { accountId } = req.params;
      const status = await getAccountStatus(accountId);
      res.json(status);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/linkedin/sync/:accountId", async (req, res) => {
    try {
      const { accountId } = req.params;
      
      const dbAccount = await storage.getLinkedinAccountByUnipileId(accountId);
      if (!dbAccount) {
        return res.status(404).json({ error: "LinkedIn account not found" });
      }

      const profile = await getOwnLinkedInProfile(accountId);
      
      res.json({ 
        synced: true, 
        profile: {
          name: `${profile.first_name || ''} ${profile.last_name || ''}`.trim(),
          headline: profile.headline,
          profilePicture: profile.profile_picture_url,
          publicIdentifier: profile.public_identifier,
        }
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/posts/monitored/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const posts = await storage.getMonitoredPostsByUserId(userId, limit);
      res.json(posts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/posts/analyze", async (req, res) => {
    try {
      const { userId, linkedinAccountId, postUrl, content, authorName, authorTitle, userExpertise } = req.body;
      
      const strategicFit = calculateStrategicFit({ text: content }, userExpertise || []);
      const discProfile = detectDISCProfile(content);
      
      const post = await storage.createMonitoredPost({
        userId,
        linkedinAccountId,
        postUrl,
        authorName,
        authorTitle: authorTitle || '',
        content,
        strategicFit,
        discProfile,
        topics: [],
        postedAt: new Date(),
      });

      await storage.addXp(userId, 10);

      res.json(post);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/pod/members", async (req, res) => {
    try {
      const members = await storage.getPodMembers();
      res.json(members);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/pod/members", async (req, res) => {
    try {
      const member = await storage.createPodMember(req.body);
      res.json(member);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/pod/requests", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const requests = await storage.getPodRequests(limit);
      res.json(requests);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/pod/requests", async (req, res) => {
    try {
      const validatedData = insertPodRequestSchema.parse(req.body);
      const request = await storage.createPodRequest(validatedData);
      res.json(request);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/pod/engage", async (req, res) => {
    try {
      const { requestId, memberId, engagementType } = req.body;
      
      const engagement = await storage.createPodEngagement({
        requestId,
        memberId,
        engagementType,
        xpEarned: 50,
      });

      await storage.incrementPodRequestEngagement(requestId);
      await storage.updatePodMemberScore(memberId, 50);
      
      const member = await storage.getPodMembers();
      const engagedMember = member.find(m => m.id === memberId);
      if (engagedMember && engagedMember.userId) {
        await storage.addXp(engagedMember.userId, 50);
      }

      res.json(engagement);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/performance/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      let performance = await storage.getUserPerformance(userId);
      
      if (!performance) {
        performance = await storage.createUserPerformance({
          userId,
          totalXp: 0,
          level: 1,
          badges: [],
          postsAnalyzed: 0,
          engagementsGiven: 0,
          engagementsReceived: 0,
          currentStreak: 0,
          longestStreak: 0,
        });
      }

      res.json(performance);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/performance/:userId/xp", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { xp } = req.body;
      
      await storage.addXp(userId, xp);
      const performance = await storage.getUserPerformance(userId);
      
      res.json(performance);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/my-posts/:userId/:unipileAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const account = userAccounts.find(a => a.unipileAccountId === unipileAccountId);
      if (!account) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const posts = await getMyLinkedInPosts(unipileAccountId, limit);
      await trackApiUsage(account.id, 'post_retrieval', 1);
      res.json(posts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/connections/:userId/:unipileAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const cursor = req.query.cursor as string | undefined;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const account = userAccounts.find(a => a.unipileAccountId === unipileAccountId);
      if (!account) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const connections = await getLinkedInConnections(unipileAccountId, limit, cursor);
      await trackApiUsage(account.id, 'relations_sync', 1);
      res.json(connections);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/feed/:userId/:unipileAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.unipileAccountId === unipileAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const feed = await getLinkedInFeed(unipileAccountId, limit);
      res.json(feed);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/followers/:userId/:unipileAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const cursor = req.query.cursor as string | undefined;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const account = userAccounts.find(a => a.unipileAccountId === unipileAccountId);
      if (!account) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const followers = await getLinkedInFollowers(unipileAccountId, limit, cursor);
      await trackApiUsage(account.id, 'relations_sync', 1);
      res.json(followers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/following/:userId/:unipileAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const cursor = req.query.cursor as string | undefined;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.unipileAccountId === unipileAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const following = await getLinkedInFollowing(unipileAccountId, limit, cursor);
      res.json(following);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/comments/:userId/:unipileAccountId/:identifier", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId, identifier } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const cursor = req.query.cursor as string | undefined;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.unipileAccountId === unipileAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const comments = await getLinkedInUserComments(unipileAccountId, identifier, limit, cursor);
      res.json(comments);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/profile/:userId/:unipileAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId } = req.params;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.unipileAccountId === unipileAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const profile = await getOwnLinkedInProfile(unipileAccountId);
      res.json(profile);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/invitations/:userId/:unipileAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId } = req.params;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.unipileAccountId === unipileAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const invitations = await getLinkedInPendingInvitations(unipileAccountId);
      res.json(invitations);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Send connection invitation
  app.post("/api/linkedin/invite", async (req, res) => {
    try {
      const { userId, unipileAccountId, publicIdentifier, message } = req.body;
      
      if (!userId || !unipileAccountId || !publicIdentifier) {
        return res.status(400).json({ error: "userId, unipileAccountId, and publicIdentifier are required" });
      }

      // Verify account ownership
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.unipileAccountId === unipileAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }

      // Step 1: Get the provider_id from the public identifier
      const profile = await getLinkedinProfile(unipileAccountId, publicIdentifier);
      if (!profile || !profile.provider_id) {
        return res.status(404).json({ error: "Could not find profile or provider ID" });
      }

      // Step 2: Send the invitation
      const result = await sendConnectionInvitation(unipileAccountId, profile.provider_id, message);
      
      // Track API usage
      await trackApiUsage(userAccounts[0].id, 'invite');

      res.json({ 
        success: true, 
        message: "Connection invitation sent",
        result 
      });
    } catch (error: any) {
      console.error('Send invitation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Post a comment on a LinkedIn post
  app.post("/api/linkedin/comment", async (req, res) => {
    try {
      const { userId, unipileAccountId, postSocialId, text, replyToCommentId, mentions } = req.body;
      
      if (!userId || !unipileAccountId || !postSocialId || !text) {
        return res.status(400).json({ error: "userId, unipileAccountId, postSocialId, and text are required" });
      }

      if (text.length > 1250) {
        return res.status(400).json({ error: "Comment text cannot exceed 1250 characters" });
      }

      // Verify account ownership
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.unipileAccountId === unipileAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }

      // Post the comment
      const result = await postLinkedInComment(unipileAccountId, postSocialId, text, replyToCommentId, mentions);
      
      // Track API usage
      await trackApiUsage(userAccounts[0].id, 'comment');

      res.json({ 
        success: true, 
        message: "Comment posted successfully",
        result 
      });
    } catch (error: any) {
      console.error('Post comment error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/post-comments/:userId/:unipileAccountId/:postId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId, postId } = req.params;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const account = userAccounts.find(a => a.unipileAccountId === unipileAccountId);
      if (!account) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const comments = await getLinkedInPostComments(unipileAccountId, postId);
      
      const enrichedItems = await Promise.all((comments?.items || []).map(async (comment: any) => {
        const memberUrn = comment.author?.member_urn || comment.author?.provider_id || '';
        const publicIdentifier = comment.author?.public_identifier || '';
        
        let relationship: 'connection' | 'follower' | 'none' = 'none';
        
        if (memberUrn || publicIdentifier) {
          const isConnection = await storage.isConnection(account.id, memberUrn, publicIdentifier);
          if (isConnection) {
            relationship = 'connection';
          } else {
            const isFollower = await storage.isFollower(account.id, memberUrn);
            if (isFollower) {
              relationship = 'follower';
            }
          }
        }
        
        return {
          ...comment,
          relationship,
          author: {
            ...comment.author,
            relationship,
          }
        };
      }));
      
      res.json({ ...comments, items: enrichedItems });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/company/:userId/:unipileAccountId/:identifier", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { unipileAccountId, identifier } = req.params;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.unipileAccountId === unipileAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }
      
      const company = await getLinkedInCompanyProfile(unipileAccountId, identifier);
      res.json(company);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/linkedin/sync-accounts/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const existingAccounts = await storage.getLinkedinAccountsByUserId(userId);
      
      // If user already has a LinkedIn account, don't sync more (one account per user)
      if (existingAccounts.length > 0) {
        return res.json({ 
          synced: true, 
          newAccountsCount: 0,
          totalAccounts: existingAccounts.length,
          accounts: existingAccounts,
          message: "User already has a LinkedIn account connected"
        });
      }
      
      let userAccountsFromUnipile = await listLinkedinAccounts(userId);
      
      if (userAccountsFromUnipile.length === 0) {
        console.log('No accounts with userId match found, syncing first available LinkedIn account for testing...');
        const allLinkedInAccounts = await listLinkedinAccounts(undefined, true);
        if (allLinkedInAccounts.length > 0) {
          userAccountsFromUnipile = [allLinkedInAccounts[0]];
        }
      }
      
      // Only sync the first account (one per user)
      const accountToSync = userAccountsFromUnipile[0];
      let newAccount = null;
      
      if (accountToSync) {
        try {
          const profile = await getOwnLinkedInProfile(accountToSync.id);
          
          newAccount = await storage.createLinkedinAccount({
            userId,
            unipileAccountId: accountToSync.id,
            linkedinUsername: profile?.public_identifier || profile?.first_name || 'linkedin_user',
            profileUrl: profile?.linkedin_url || null,
            avatar: profile?.profile_picture_url || null,
            status: accountToSync.connection_params?.status || 'OK',
          });
        } catch (profileError: any) {
          newAccount = await storage.createLinkedinAccount({
            userId,
            unipileAccountId: accountToSync.id,
            linkedinUsername: 'linkedin_user',
            status: accountToSync.connection_params?.status || 'OK',
          });
        }
      }

      const allAccounts = await storage.getLinkedinAccountsByUserId(userId);
      
      res.json({ 
        synced: true, 
        newAccountsCount: newAccount ? 1 : 0,
        totalAccounts: allAccounts.length,
        accounts: allAccounts
      });
    } catch (error: any) {
      console.error('Sync accounts error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Sync endpoints for caching connections/followers locally
  app.post("/api/linkedin/sync-relationships/:userId/:linkedinAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const account = userAccounts.find(a => a.id === linkedinAccountId);
      if (!account) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }

      const result = await runFullSync(linkedinAccountId, account.unipileAccountId);
      
      res.json({
        success: true,
        connections: result.connections,
        followers: result.followers,
        durationMs: result.duration,
      });
    } catch (error: any) {
      console.error('Sync relationships error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/linkedin/sync-status/:userId/:linkedinAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.id === linkedinAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }

      const status = await getSyncStatus(linkedinAccountId);
      res.json(status);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Cached connections endpoint (reads from local database)
  app.get("/api/linkedin/cached-connections/:userId/:linkedinAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.id === linkedinAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }

      const [connections, total] = await Promise.all([
        storage.getConnectionsByAccountId(linkedinAccountId, limit, offset),
        storage.getConnectionsCount(linkedinAccountId),
      ]);

      res.json({
        items: connections,
        total,
        limit,
        offset,
        hasMore: offset + connections.length < total,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update connection funnel stage
  app.patch("/api/linkedin/connection/:connectionId/stage", async (req, res) => {
    try {
      const connectionId = parseInt(req.params.connectionId);
      const { funnelStage } = req.body;
      
      const validStages = ['cold', 'engaged', 'warm', 'hot', 'converted'];
      if (!validStages.includes(funnelStage)) {
        return res.status(400).json({ error: "Invalid funnel stage" });
      }

      await db.update(linkedinConnections)
        .set({ 
          funnelStage, 
          updatedAt: new Date() 
        })
        .where(eq(linkedinConnections.id, connectionId));

      res.json({ success: true, funnelStage });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Cached followers endpoint (reads from local database)
  app.get("/api/linkedin/cached-followers/:userId/:linkedinAccountId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      
      const userAccounts = await storage.getLinkedinAccountsByUserId(userId);
      const accountBelongsToUser = userAccounts.some(a => a.id === linkedinAccountId);
      if (!accountBelongsToUser) {
        return res.status(403).json({ error: "Account does not belong to this user" });
      }

      const [followers, total] = await Promise.all([
        storage.getFollowersByAccountId(linkedinAccountId, limit, offset),
        storage.getFollowersCount(linkedinAccountId),
      ]);

      res.json({
        items: followers,
        total,
        limit,
        offset,
        hasMore: offset + followers.length < total,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update follower funnel stage
  app.patch("/api/linkedin/follower/:followerId/stage", async (req, res) => {
    try {
      const followerId = parseInt(req.params.followerId);
      const { funnelStage } = req.body;
      
      const validStages = ['cold', 'engaged', 'warm', 'hot', 'converted'];
      if (!validStages.includes(funnelStage)) {
        return res.status(400).json({ error: "Invalid funnel stage" });
      }

      await db.update(linkedinFollowers)
        .set({ 
          funnelStage, 
          updatedAt: new Date() 
        })
        .where(eq(linkedinFollowers.id, followerId));

      res.json({ success: true, funnelStage });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // === Profile Enrichment Routes ===

  // Get enrichment usage for current month
  app.get("/api/enrichment/usage/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const result = await db.execute(sql`
        SELECT COUNT(*) as count 
        FROM profile_enrichments 
        WHERE user_id = ${userId} 
        AND enriched_at >= ${startOfMonth}
        AND status = 'completed'
      `);
      
      const count = parseInt(result.rows[0]?.count as string || '0');
      const limit = 500;
      
      res.json({
        used: count,
        limit,
        remaining: Math.max(0, limit - count),
        periodStart: startOfMonth.toISOString(),
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Enrich a profile using Unipile
  app.post("/api/enrichment/enrich", async (req, res) => {
    try {
      const { userId, linkedinAccountId, publicIdentifier, memberUrn, targetName, force } = req.body;
      
      if (!userId || !linkedinAccountId || (!publicIdentifier && !memberUrn)) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Security: Verify the LinkedIn account belongs to the requesting user
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const account = accounts.find(a => a.id === linkedinAccountId);
      
      if (!account) {
        return res.status(403).json({ error: "LinkedIn account does not belong to this user" });
      }

      // Check monthly limit (only for new enrichments, not re-enriching for timeline)
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const usageResult = await db.execute(sql`
        SELECT COUNT(*) as count 
        FROM profile_enrichments 
        WHERE user_id = ${userId} 
        AND enriched_at >= ${startOfMonth}
        AND status = 'completed'
      `);
      
      const usedCount = parseInt(usageResult.rows[0]?.count as string || '0');
      
      if (!account?.unipileAccountId) {
        return res.status(400).json({ error: "LinkedIn account not connected to Unipile" });
      }

      // Check if already enriched
      const targetUrn = memberUrn || `urn:li:member:${publicIdentifier}`;
      const existingResult = await db.execute(sql`
        SELECT * FROM profile_enrichments 
        WHERE linkedin_account_id = ${linkedinAccountId} 
        AND target_member_urn = ${targetUrn}
        AND status = 'completed'
      `);
      
      // If already enriched and not forcing re-enrichment, check if timeline exists
      if (existingResult.rows.length > 0 && !force) {
        const existing = existingResult.rows[0] as any;
        const existingTimeline = existing.engagement_timeline ? JSON.parse(existing.engagement_timeline as string) : [];
        
        return res.json({
          alreadyEnriched: true,
          data: existing.enriched_data ? JSON.parse(existing.enriched_data as string) : null,
          engagementTimeline: existingTimeline,
          enrichedAt: existing.enriched_at,
          hasTimeline: existingTimeline.length > 0,
        });
      }
      
      // Check quota for new enrichments (not re-enriching)
      if (!existingResult.rows.length && usedCount >= 500) {
        return res.status(429).json({ 
          error: "Monthly enrichment limit reached (500/month)",
          used: usedCount,
          limit: 500
        });
      }

      // Fetch profile from Unipile
      const identifier = publicIdentifier || memberUrn;
      const profile = await getLinkedinProfile(account.unipileAccountId, identifier);
      
      if (!profile) {
        return res.status(404).json({ error: "Could not fetch profile" });
      }

      // Also fetch engagement timeline from Apify (reactions they've given)
      let engagementTimeline: any[] = [];
      const apifyToken = process.env.APIFY_API_TOKEN;
      
      if (apifyToken && publicIdentifier) {
        try {
          const profileUrl = `https://www.linkedin.com/in/${publicIdentifier}/`;
          const apifyUrl = `https://api.apify.com/v2/acts/apimaestro~linkedin-profile-reactions/run-sync-get-dataset-items?token=${apifyToken}`;
          
          const apifyResponse = await fetch(apifyUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: profileUrl }),
          });

          if (apifyResponse.ok) {
            const apifyData = await apifyResponse.json() as any[];
            // Extract relevant engagement data - map various possible field names from Apify
            engagementTimeline = apifyData.slice(0, 50).map((item: any) => {
              // Try multiple possible field names for author
              const author = item.postAuthor || item.post_author || item.author_name || 
                item.author?.name || item.postAuthorName || item.post_author_name ||
                item.actorName || item.actor_name || item.name || item.authorFullName ||
                item.author_full_name || item.fullName || item.full_name || null;
              
              return {
                reactionType: item.reactionType || item.reaction_type || item.type || 'like',
                postAuthor: author,
                postAuthorUrl: item.postAuthorUrl || item.post_author_url || item.author_profile_url || item.authorUrl || item.author?.url,
                postContent: (item.postContent || item.post_content || item.text || item.postText || item.post_text || item.content || '').substring(0, 200),
                postUrl: item.postUrl || item.post_url || item.share_url || item.url || item.link,
                date: item.date || item.created_at || item.timestamp || item.reactionDate || item.reaction_date,
              };
            });
          }
        } catch (apifyError) {
          console.error('Apify engagement timeline error (non-fatal):', apifyError);
          // Continue without engagement data - don't fail the whole enrichment
        }
      }

      // Store enrichment record with engagement timeline
      const profileAny = profile as any;
      const profileName = targetName || `${profileAny.first_name || ''} ${profileAny.last_name || ''}`.trim() || 'Unknown';
      await db.execute(sql`
        INSERT INTO profile_enrichments (user_id, linkedin_account_id, target_member_urn, target_name, enriched_data, engagement_timeline, status, enriched_at)
        VALUES (${userId}, ${linkedinAccountId}, ${targetUrn}, ${profileName}, ${JSON.stringify(profile)}, ${JSON.stringify(engagementTimeline)}, 'completed', NOW())
        ON CONFLICT (linkedin_account_id, target_member_urn) 
        DO UPDATE SET enriched_data = ${JSON.stringify(profile)}, engagement_timeline = ${JSON.stringify(engagementTimeline)}, status = 'completed', enriched_at = NOW()
      `);

      // Track API usage
      await trackApiUsage(linkedinAccountId, 'profile_view');

      res.json({
        success: true,
        data: profile,
        engagementTimeline,
        used: usedCount + 1,
        limit: 500,
        remaining: 500 - usedCount - 1,
      });
    } catch (error: any) {
      console.error('Enrichment error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Bulk profile enrichment endpoint
  app.post("/api/enrichment/bulk", async (req, res) => {
    try {
      const { userId, linkedinAccountId, profiles } = req.body;
      
      if (!userId || !linkedinAccountId || !profiles || !Array.isArray(profiles)) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Validate account ownership
      const account = await db.execute(sql`
        SELECT * FROM linkedin_accounts WHERE id = ${linkedinAccountId} AND user_id = ${userId}
      `);
      
      if (!account.rows.length) {
        return res.status(403).json({ error: "LinkedIn account does not belong to this user" });
      }
      
      const linkedinAccount = account.rows[0] as any;
      if (!linkedinAccount?.unipile_account_id) {
        return res.status(400).json({ error: "LinkedIn account not connected to Unipile" });
      }

      // Check monthly limit
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const usageResult = await db.execute(sql`
        SELECT COUNT(*) as count 
        FROM profile_enrichments 
        WHERE user_id = ${userId} 
        AND enriched_at >= ${startOfMonth}
        AND status = 'completed'
      `);
      
      const usedCount = parseInt(usageResult.rows[0]?.count as string || '0');
      const remaining = 500 - usedCount;
      
      if (remaining <= 0) {
        return res.status(429).json({ 
          error: "Monthly enrichment limit reached (500/month)",
          used: usedCount,
          limit: 500
        });
      }

      // Limit batch size to remaining quota
      const profilesToProcess = profiles.slice(0, Math.min(profiles.length, remaining, 50)); // Max 50 per batch
      
      const results: Array<{
        memberUrn: string;
        publicIdentifier?: string;
        status: 'success' | 'already_enriched' | 'error';
        data?: any;
        error?: string;
      }> = [];

      // Process profiles sequentially to respect rate limits
      for (const profile of profilesToProcess) {
        const { memberUrn, publicIdentifier, targetName } = profile;
        const targetUrn = memberUrn || `urn:li:member:${publicIdentifier}`;
        
        try {
          // Check if already enriched
          const existingResult = await db.execute(sql`
            SELECT enriched_data FROM profile_enrichments 
            WHERE linkedin_account_id = ${linkedinAccountId} 
            AND target_member_urn = ${targetUrn}
            AND status = 'completed'
          `);
          
          if (existingResult.rows.length > 0) {
            const existing = existingResult.rows[0];
            results.push({
              memberUrn: targetUrn,
              publicIdentifier,
              status: 'already_enriched',
              data: existing.enriched_data ? JSON.parse(existing.enriched_data as string) : null,
            });
            continue;
          }

          // Fetch profile from Unipile
          const identifier = publicIdentifier || memberUrn;
          const profileData = await getLinkedinProfile(linkedinAccount.unipile_account_id, identifier);
          
          if (!profileData) {
            results.push({
              memberUrn: targetUrn,
              publicIdentifier,
              status: 'error',
              error: 'Could not fetch profile',
            });
            continue;
          }

          // Store enrichment record
          const profileAny = profileData as any;
          const profileName = targetName || `${profileAny.first_name || ''} ${profileAny.last_name || ''}`.trim() || 'Unknown';
          await db.execute(sql`
            INSERT INTO profile_enrichments (user_id, linkedin_account_id, target_member_urn, target_name, enriched_data, status, enriched_at)
            VALUES (${userId}, ${linkedinAccountId}, ${targetUrn}, ${profileName}, ${JSON.stringify(profileData)}, 'completed', NOW())
            ON CONFLICT (linkedin_account_id, target_member_urn) 
            DO UPDATE SET enriched_data = ${JSON.stringify(profileData)}, status = 'completed', enriched_at = NOW()
          `);

          // Track API usage
          await trackApiUsage(linkedinAccountId, 'profile_view');

          results.push({
            memberUrn: targetUrn,
            publicIdentifier,
            status: 'success',
            data: profileData,
          });

          // Small delay between requests to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error: any) {
          results.push({
            memberUrn: targetUrn,
            publicIdentifier,
            status: 'error',
            error: error.message,
          });
        }
      }

      const successCount = results.filter(r => r.status === 'success').length;
      const alreadyEnrichedCount = results.filter(r => r.status === 'already_enriched').length;
      const errorCount = results.filter(r => r.status === 'error').length;

      res.json({
        success: true,
        results,
        summary: {
          total: profilesToProcess.length,
          success: successCount,
          alreadyEnriched: alreadyEnrichedCount,
          errors: errorCount,
          skipped: profiles.length - profilesToProcess.length,
        },
        quota: {
          used: usedCount + successCount,
          limit: 500,
          remaining: remaining - successCount,
        },
      });
    } catch (error: any) {
      console.error('Bulk enrichment error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get all enrichments for a LinkedIn account
  app.get("/api/enrichment/all/:linkedinAccountId", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      
      const result = await db.execute(sql`
        SELECT target_member_urn, target_name, enriched_data, engagement_timeline, status, enriched_at 
        FROM profile_enrichments 
        WHERE linkedin_account_id = ${linkedinAccountId}
        AND status = 'completed'
      `);
      
      const enrichments = result.rows.map((row: any) => ({
        memberUrn: row.target_member_urn,
        targetName: row.target_name,
        data: row.enriched_data ? JSON.parse(row.enriched_data) : null,
        engagementTimeline: row.engagement_timeline ? JSON.parse(row.engagement_timeline) : [],
        status: row.status,
        enrichedAt: row.enriched_at,
      }));
      
      res.json({ enrichments });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get enrichment data for a profile
  app.get("/api/enrichment/:linkedinAccountId/:memberUrn", async (req, res) => {
    try {
      const { linkedinAccountId, memberUrn } = req.params;
      
      const result = await db.execute(sql`
        SELECT * FROM profile_enrichments 
        WHERE linkedin_account_id = ${parseInt(linkedinAccountId)} 
        AND target_member_urn = ${decodeURIComponent(memberUrn)}
        AND status = 'completed'
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Enrichment not found" });
      }
      
      const enrichment = result.rows[0] as any;
      res.json({
        data: enrichment.enriched_data ? JSON.parse(enrichment.enriched_data) : null,
        enrichedAt: enrichment.enriched_at,
        targetName: enrichment.target_name,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Analyze engagement patterns - who does this profile interact with most
  app.post("/api/enrichment/engagement-analysis", async (req, res) => {
    try {
      const { linkedinAccountId, profileUrl } = req.body;
      
      if (!linkedinAccountId || !profileUrl) {
        return res.status(400).json({ error: "linkedinAccountId and profileUrl are required" });
      }

      const apifyToken = process.env.APIFY_API_TOKEN;
      if (!apifyToken) {
        return res.status(500).json({ error: "APIFY_API_TOKEN not configured" });
      }

      // Verify account ownership
      const account = await storage.getLinkedInAccountById(linkedinAccountId);
      if (!account || account.userId !== DEMO_USER_ID) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      // Extract profile identifier from URL
      const profileIdentifier = profileUrl.includes('/in/') 
        ? profileUrl.split('/in/')[1]?.replace(/\/$/, '') 
        : profileUrl;

      // Log the operation
      const logEntry = await storage.createAutomationLog({
        userId: DEMO_USER_ID,
        linkedinAccountId,
        provider: 'apify',
        taskType: 'engagement_analysis',
        status: 'running',
        query: profileIdentifier,
        parameters: { profileUrl },
      });

      const startTime = Date.now();

      // Call the Apify actor
      const apifyUrl = `https://api.apify.com/v2/acts/apimaestro~linkedin-profile-posts/run-sync-get-dataset-items?token=${apifyToken}`;
      
      const response = await fetch(apifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: profileUrl }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        await storage.updateAutomationLog(logEntry.id, {
          status: 'failed',
          error: errorText,
          durationMs: Date.now() - startTime,
        });
        return res.status(response.status).json({ error: `Apify error: ${errorText}` });
      }

      const data = await response.json() as any[];
      
      // Process the data to extract engagement patterns
      const engagementMap = new Map<string, { 
        name: string; 
        profileUrl: string; 
        reactions: number; 
        comments: number;
        totalEngagements: number;
      }>();

      let totalReactions = 0;
      let totalComments = 0;

      for (const post of data) {
        // Count reactions this profile gave
        if (post.reactions) {
          for (const reaction of post.reactions) {
            if (reaction.profile_url) {
              const existing = engagementMap.get(reaction.profile_url) || {
                name: reaction.name || 'Unknown',
                profileUrl: reaction.profile_url,
                reactions: 0,
                comments: 0,
                totalEngagements: 0,
              };
              existing.reactions++;
              existing.totalEngagements++;
              engagementMap.set(reaction.profile_url, existing);
              totalReactions++;
            }
          }
        }
        
        // Count comments this profile gave
        if (post.comments) {
          for (const comment of post.comments) {
            if (comment.profile_url) {
              const existing = engagementMap.get(comment.profile_url) || {
                name: comment.name || 'Unknown',
                profileUrl: comment.profile_url,
                reactions: 0,
                comments: 0,
                totalEngagements: 0,
              };
              existing.comments++;
              existing.totalEngagements++;
              engagementMap.set(comment.profile_url, existing);
              totalComments++;
            }
          }
        }
      }

      // Sort by total engagements and get top engagers
      const topEngagers = Array.from(engagementMap.values())
        .sort((a, b) => b.totalEngagements - a.totalEngagements)
        .slice(0, 20);

      // Store the analysis result
      await db.execute(sql`
        INSERT INTO engagement_analysis (
          linkedin_account_id, profile_identifier, profile_name, 
          engaged_with, total_reactions, total_comments, top_engagers, raw_data, analyzed_at
        ) VALUES (
          ${linkedinAccountId}, ${profileIdentifier}, ${profileIdentifier},
          ${JSON.stringify(Array.from(engagementMap.values()))}::jsonb,
          ${totalReactions}, ${totalComments},
          ${JSON.stringify(topEngagers)}::jsonb,
          ${JSON.stringify(data)}::jsonb,
          NOW()
        )
        ON CONFLICT (linkedin_account_id, profile_identifier) 
        DO UPDATE SET
          engaged_with = EXCLUDED.engaged_with,
          total_reactions = EXCLUDED.total_reactions,
          total_comments = EXCLUDED.total_comments,
          top_engagers = EXCLUDED.top_engagers,
          raw_data = EXCLUDED.raw_data,
          analyzed_at = NOW()
      `);

      // Update automation log
      await storage.updateAutomationLog(logEntry.id, {
        status: 'completed',
        itemsFound: topEngagers.length,
        durationMs: Date.now() - startTime,
      });

      res.json({
        success: true,
        profileIdentifier,
        totalReactions,
        totalComments,
        topEngagers,
        postsAnalyzed: data.length,
      });
    } catch (error: any) {
      console.error('Engagement analysis error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get engagement analysis for a profile
  app.get("/api/enrichment/engagement-analysis/:linkedinAccountId/:profileIdentifier", async (req, res) => {
    try {
      const { linkedinAccountId, profileIdentifier } = req.params;
      
      const result = await db.execute(sql`
        SELECT * FROM engagement_analysis 
        WHERE linkedin_account_id = ${parseInt(linkedinAccountId)} 
        AND profile_identifier = ${decodeURIComponent(profileIdentifier)}
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      
      const analysis = result.rows[0] as any;
      res.json({
        profileIdentifier: analysis.profile_identifier,
        totalReactions: analysis.total_reactions,
        totalComments: analysis.total_comments,
        topEngagers: analysis.top_engagers,
        engagedWith: analysis.engaged_with,
        analyzedAt: analysis.analyzed_at,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // === AI Sidekick Training Routes ===

  // Topics
  app.get("/api/sidekick/topics/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const topics = await storage.getTopicsByUserId(userId);
      res.json(topics);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/sidekick/topics", async (req, res) => {
    try {
      const { userId, name, keywords, description, priority } = req.body;
      const topic = await storage.createTopic({
        userId,
        name,
        keywords: keywords || [],
        description,
        priority: priority || 1,
        isActive: true,
      });
      res.json(topic);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch("/api/sidekick/topics/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.updateTopic(id, req.body);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/sidekick/topics/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteTopic(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Profile Criteria
  app.get("/api/sidekick/profile-criteria/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const criteria = await storage.getProfileCriteriaByUserId(userId);
      res.json(criteria);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/sidekick/profile-criteria", async (req, res) => {
    try {
      const { userId, name, titleKeywords, industryKeywords, companyKeywords, headlineKeywords, excludeKeywords, weight } = req.body;
      const criteria = await storage.createProfileCriteria({
        userId,
        name,
        titleKeywords: titleKeywords || [],
        industryKeywords: industryKeywords || [],
        companyKeywords: companyKeywords || [],
        headlineKeywords: headlineKeywords || [],
        excludeKeywords: excludeKeywords || [],
        weight: weight || 1,
        isActive: true,
      });
      res.json(criteria);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch("/api/sidekick/profile-criteria/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.updateProfileCriteria(id, req.body);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/sidekick/profile-criteria/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProfileCriteria(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Profile Examples
  app.get("/api/sidekick/profile-examples/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const examples = await storage.getProfileExamplesByUserId(userId);
      res.json(examples);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/sidekick/profile-examples", async (req, res) => {
    try {
      const { userId, memberUrn, name, headline, isPositive, reason } = req.body;
      const example = await storage.createProfileExample({
        userId,
        memberUrn,
        name,
        headline,
        isPositive,
        reason,
      });
      res.json(example);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/sidekick/profile-examples/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProfileExample(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Post Examples
  app.get("/api/sidekick/post-examples/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const examples = await storage.getPostExamplesByUserId(userId);
      res.json(examples);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/sidekick/post-examples", async (req, res) => {
    try {
      const { userId, postUrl, content, authorName, isPositive, reason } = req.body;
      const example = await storage.createPostExample({
        userId,
        postUrl,
        content,
        authorName,
        isPositive,
        reason,
      });
      res.json(example);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/sidekick/post-examples/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePostExample(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Engagement Analysis Routes
  app.post("/api/engagement/analyze", async (req, res) => {
    try {
      const { linkedinAccountId, unipileAccountId, batchSize } = req.body;
      
      if (!linkedinAccountId || !unipileAccountId) {
        return res.status(400).json({ error: "linkedinAccountId and unipileAccountId required" });
      }

      const progress = await startEngagementAnalysis(
        linkedinAccountId,
        unipileAccountId,
        batchSize || 20
      );
      
      res.json(progress);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/engagement/progress/:linkedinAccountId", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const progress = getAnalysisProgress(linkedinAccountId);
      res.json(progress || { status: "idle", totalConnections: 0, processedConnections: 0, failedConnections: 0 });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/engagement/patterns/:linkedinAccountId", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const limit = parseInt(req.query.limit as string) || 50;
      
      const patterns = await storage.getEngagementPatterns(linkedinAccountId, limit);
      res.json(patterns);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/engagement/pattern/:linkedinAccountId/:memberUrn", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const memberUrn = decodeURIComponent(req.params.memberUrn);
      
      const pattern = await storage.getEngagementPattern(linkedinAccountId, memberUrn);
      if (!pattern) {
        return res.status(404).json({ error: "Pattern not found" });
      }
      res.json(pattern);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/engagement/comments/:linkedinAccountId/:memberUrn", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const memberUrn = decodeURIComponent(req.params.memberUrn);
      
      const comments = await storage.getConnectionComments(linkedinAccountId, memberUrn);
      res.json(comments);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/engagement/latest-run/:linkedinAccountId", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const run = await storage.getLatestAnalysisRun(linkedinAccountId);
      res.json(run || null);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Link Preview - Fetch Open Graph metadata from URL
  app.get("/api/link-preview", async (req, res) => {
    try {
      const url = req.query.url as string;
      if (!url) {
        return res.status(400).json({ error: "URL is required" });
      }

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LinkPreview/1.0)',
          'Accept': 'text/html,application/xhtml+xml',
        },
        redirect: 'follow',
      });

      if (!response.ok) {
        return res.status(response.status).json({ error: "Failed to fetch URL" });
      }

      const html = await response.text();
      
      const getMetaContent = (property: string): string | null => {
        const patterns = [
          new RegExp(`<meta[^>]*property=["']${property}["'][^>]*content=["']([^"']+)["']`, 'i'),
          new RegExp(`<meta[^>]*content=["']([^"']+)["'][^>]*property=["']${property}["']`, 'i'),
          new RegExp(`<meta[^>]*name=["']${property}["'][^>]*content=["']([^"']+)["']`, 'i'),
          new RegExp(`<meta[^>]*content=["']([^"']+)["'][^>]*name=["']${property}["']`, 'i'),
        ];
        for (const pattern of patterns) {
          const match = html.match(pattern);
          if (match) return match[1];
        }
        return null;
      };

      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const title = getMetaContent('og:title') || getMetaContent('twitter:title') || (titleMatch ? titleMatch[1] : null);
      const description = getMetaContent('og:description') || getMetaContent('twitter:description') || getMetaContent('description');
      const image = getMetaContent('og:image') || getMetaContent('twitter:image');
      const siteName = getMetaContent('og:site_name');
      
      const urlObj = new URL(url);
      const domain = urlObj.hostname.replace(/^www\./, '');

      res.json({
        url,
        title: title || domain,
        description,
        image,
        siteName: siteName || domain,
        domain,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Topic Discovery - Get feed posts matching user's sidekick topics
  app.get("/api/discover/posts/:userId", async (req, res) => {
    const startTime = Date.now();
    let logId: number | undefined;
    
    try {
      const userId = parseInt(req.params.userId);
      const limit = parseInt(req.query.limit as string) || 50;
      
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      const topics = await storage.getTopicsByUserId(userId);
      const activeTopics = topics.filter(t => t.isActive);
      
      if (activeTopics.length === 0) {
        return res.json({ items: [], topics: [], message: "No active topics defined. Add topics in the Training section." });
      }
      
      // Build search query with quoted multi-word phrases for better matching
      const allKeywords = activeTopics.flatMap(t => t.keywords || []);
      const formattedKeywords = allKeywords.slice(0, 5).map(kw => 
        kw.includes(' ') ? `"${kw}"` : kw
      );
      const searchQuery = formattedKeywords.join(" OR ");
      
      // Log the automation run
      const log = await storage.createAutomationLog({
        userId,
        linkedinAccountId: connectedAccount.id,
        provider: 'linkedin',
        taskType: 'search',
        status: 'running',
        query: searchQuery,
        parameters: { limit, topics: activeTopics.map(t => t.name) },
      });
      logId = log.id;
      
      // Fetch both home feed AND search results in parallel, then filter locally
      const [homeFeedData, searchData] = await Promise.all([
        getLinkedInHomeFeed(connectedAccount.unipileAccountId, limit).catch(err => {
          console.error('Home feed fetch failed:', err.message);
          return { items: [] };
        }),
        searchLinkedInPosts(connectedAccount.unipileAccountId, searchQuery, limit).catch(err => {
          console.error('Search fetch failed:', err.message);
          return { items: [] };
        }),
      ]);
      await trackApiUsage(connectedAccount.id, 'search', 1);
      
      // Combine and deduplicate posts from both sources
      const allPosts = [...(homeFeedData?.items || []), ...(searchData?.items || [])];
      const seenIds = new Set<string>();
      const posts = allPosts.filter(post => {
        const id = post.social_id || post.id || '';
        if (seenIds.has(id)) return false;
        seenIds.add(id);
        return true;
      });
      
      console.log(`Discovery: ${homeFeedData?.items?.length || 0} home feed + ${searchData?.items?.length || 0} search = ${posts.length} unique posts`);
      
      const scoredPosts = posts.map((post: any) => {
        const text = (post.text || '').toLowerCase();
        const title = (post.title || '').toLowerCase();
        const content = text + ' ' + title;
        
        const matchedTopics: string[] = [];
        const matchedKeywords: string[] = [];
        let keywordScore = 0;
        
        for (const topic of activeTopics) {
          const topicKeywords = topic.keywords || [];
          let topicMatches = 0;
          
          for (const keyword of topicKeywords) {
            if (content.includes(keyword.toLowerCase())) {
              topicMatches++;
              matchedKeywords.push(keyword);
            }
          }
          
          if (topicMatches > 0) {
            matchedTopics.push(topic.name);
            keywordScore += topicMatches * topic.priority;
          }
        }
        
        // Only boost engagement score if post actually matches keywords
        let relevanceScore = keywordScore;
        if (keywordScore > 0) {
          if (post.reaction_counter > 50) relevanceScore += 5;
          if (post.reaction_counter > 200) relevanceScore += 10;
          if (post.comment_counter > 10) relevanceScore += 5;
          if (post.comment_counter > 50) relevanceScore += 10;
        }
        
        return {
          ...post,
          matchedTopics,
          matchedKeywords: Array.from(new Set(matchedKeywords)),
          relevanceScore,
          platform: 'LinkedIn',
        };
      });
      
      const relevantPosts = scoredPosts
        .filter((p: any) => p.relevanceScore > 0)
        .sort((a: any, b: any) => b.relevanceScore - a.relevanceScore);
      
      // Update automation log with completion
      if (logId) {
        await storage.updateAutomationLog(logId, {
          status: 'completed',
          itemsFound: relevantPosts.length,
          durationMs: Date.now() - startTime,
          completedAt: new Date(),
        });
      }
      
      // Cache LinkedIn posts for future requests
      if (relevantPosts.length > 0) {
        const extractThumbnail = (post: any) => {
          if (post.attachments && Array.isArray(post.attachments)) {
            for (const att of post.attachments) {
              if (att.image_url) return att.image_url;
              if (att.thumbnail) return att.thumbnail;
            }
          }
          return null;
        };
        
        const cacheItems = relevantPosts.map((post: any) => ({
          userId,
          externalId: `linkedin-${post.social_id || post.id}`,
          platform: 'linkedin',
          title: post.text?.substring(0, 500) || '',
          content: post.text || '',
          authorName: post.author?.name || '',
          authorHeadline: post.author?.headline || '',
          sourceUrl: post.share_url || '',
          thumbnailUrl: extractThumbnail(post),
          reactionCount: post.reaction_counter || 0,
          commentCount: post.comment_counter || 0,
          publishedAt: post.parsed_datetime ? new Date(post.parsed_datetime) : null,
          matchedTopics: post.matchedTopics || [],
          matchedKeywords: post.matchedKeywords || [],
          relevanceScore: post.relevanceScore || 0,
        }));
        
        storage.upsertDiscoveryItems(cacheItems).catch(err => 
          console.error('Failed to cache LinkedIn items:', err.message)
        );
      }
      
      res.json({
        items: relevantPosts,
        topics: activeTopics.map(t => ({ id: t.id, name: t.name, keywords: t.keywords })),
        totalFeedPosts: posts.length,
        matchedPosts: relevantPosts.length,
      });
    } catch (error: any) {
      // Update automation log with error
      if (logId) {
        await storage.updateAutomationLog(logId, {
          status: 'failed',
          error: error.message,
          durationMs: Date.now() - startTime,
          completedAt: new Date(),
        });
      }
      console.error("Error discovering posts:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Search posts by custom topic/keyword
  app.get("/api/discover/search/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const topic = (req.query.topic as string || '').trim();
      const limit = parseInt(req.query.limit as string) || 50;
      
      if (!topic) {
        return res.status(400).json({ error: "Topic is required" });
      }
      
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      const feedData = await searchLinkedInPosts(connectedAccount.unipileAccountId, topic, limit);
      await trackApiUsage(connectedAccount.id, 'search', 1);
      const posts = feedData?.items || [];
      
      // Split topic into keywords for matching
      const keywords = topic.toLowerCase().split(/\s+/).filter(k => k.length > 2);
      
      const scoredPosts = posts.map((post: any) => {
        const text = (post.text || '').toLowerCase();
        const title = (post.title || '').toLowerCase();
        const content = text + ' ' + title;
        
        const matchedKeywords: string[] = [];
        let relevanceScore = 0;
        
        for (const keyword of keywords) {
          if (content.includes(keyword)) {
            matchedKeywords.push(keyword);
            relevanceScore += 10;
          }
        }
        
        // Boost by engagement
        if (post.reaction_counter > 50) relevanceScore += 5;
        if (post.reaction_counter > 200) relevanceScore += 10;
        if (post.comment_counter > 10) relevanceScore += 5;
        if (post.comment_counter > 50) relevanceScore += 10;
        
        return {
          ...post,
          matchedTopics: relevanceScore > 0 ? [topic] : [],
          matchedKeywords: Array.from(new Set(matchedKeywords)),
          relevanceScore,
          platform: 'LinkedIn',
        };
      });
      
      const relevantPosts = scoredPosts
        .filter((p: any) => p.relevanceScore > 0)
        .sort((a: any, b: any) => b.relevanceScore - a.relevanceScore);
      
      res.json({
        items: relevantPosts,
        searchTopic: topic,
        totalFeedPosts: posts.length,
        matchedPosts: relevantPosts.length,
      });
    } catch (error: any) {
      console.error("Error searching posts:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get all feed posts (requires topic search now)
  app.get("/api/discover/feed/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const limit = parseInt(req.query.limit as string) || 30;
      const topic = (req.query.topic as string || '').trim();
      
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      if (!topic) {
        // No topic provided - return empty with message
        return res.json({ 
          items: [], 
          message: "Enter a topic to search LinkedIn posts" 
        });
      }
      
      const feedData = await searchLinkedInPosts(connectedAccount.unipileAccountId, topic, limit);
      const posts = (feedData?.items || []).map((post: any) => ({
        ...post,
        platform: 'LinkedIn',
        matchedTopics: [topic],
        matchedKeywords: [],
        relevanceScore: (post.reaction_counter || 0) + (post.comment_counter || 0),
      }));
      
      res.json({ items: posts, searchTopic: topic });
    } catch (error: any) {
      console.error("Error fetching feed:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get posts from a specific user/connection
  app.get("/api/discover/user-posts/:accountId/:identifier", async (req, res) => {
    try {
      const accountId = req.params.accountId;
      const identifier = decodeURIComponent(req.params.identifier);
      const limit = parseInt(req.query.limit as string) || 20;
      
      const url = `${UNIPILE_DSN}/api/v1/users/${identifier}/posts?account_id=${accountId}&limit=${limit}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-API-KEY': UNIPILE_API_KEY,
          'Accept': 'application/json',
        },
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`API error: ${response.status} - ${errorData}`);
      }
      
      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error("Error fetching user posts:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Quora content discovery via Apify - supports custom topic or user's saved topics
  app.get("/api/discover/quora/:userId", async (req, res) => {
    const startTime = Date.now();
    let logId: number | undefined;
    
    try {
      const userId = parseInt(req.params.userId);
      const customTopic = (req.query.topic as string || '').trim();
      
      // Get user's configured scraper settings
      const scraperSettings = await storage.getScraperSettings(userId);
      const configuredLimit = scraperSettings?.quoraLimit || 20;
      
      const apifyToken = process.env.APIFY_API_TOKEN;
      if (!apifyToken) {
        return res.status(500).json({ error: "Apify API token not configured" });
      }
      
      let searchQuery: string;
      let activeTopics: any[] = [];
      
      if (customTopic) {
        searchQuery = customTopic;
      } else {
        const topics = await storage.getTopicsByUserId(userId);
        activeTopics = topics.filter((t: { isActive: boolean }) => t.isActive);
        
        if (activeTopics.length === 0) {
          return res.json({ 
            items: [], 
            topics: [],
            message: "No active topics configured. Add topics in the Training section." 
          });
        }
        
        const allKeywords = activeTopics.flatMap((t: { keywords: string[] }) => t.keywords);
        searchQuery = allKeywords.slice(0, 5).join(" OR ");
      }
      
      // Log the automation run
      const log = await storage.createAutomationLog({
        userId,
        provider: 'quora',
        taskType: 'scrape',
        status: 'running',
        query: searchQuery,
        parameters: { configuredLimit, customTopic: customTopic || undefined, maxItemsPerQuery: configuredLimit },
      });
      logId = log.id;
      
      const apifyUrl = `https://api.apify.com/v2/acts/fatihtahta~quora-scraper/run-sync-get-dataset-items?token=${apifyToken}`;
      
      // Build queries array - if custom topic, use it; otherwise use individual keywords
      const queries = customTopic 
        ? [customTopic]
        : activeTopics.flatMap((t: { keywords: string[] }) => t.keywords).slice(0, 5);
      
      const apifyResponse = await fetch(apifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxItemsPerQuery: configuredLimit,
          queries: queries,
        }),
      });
      
      if (!apifyResponse.ok) {
        const errorText = await apifyResponse.text();
        console.error("Apify error:", errorText);
        throw new Error(`Apify API error: ${apifyResponse.status}`);
      }
      
      const quoraData = await apifyResponse.json();
      const searchKeywords = customTopic ? customTopic.toLowerCase().split(/\s+/).filter((k: string) => k.length > 2) : [];
      
      const items = (quoraData || []).map((item: any, index: number) => {
        const text = item.question || item.title || '';
        const answer = item.answer || item.answerText || '';
        const fullText = `${text} ${answer}`.toLowerCase();
        
        const matchedTopics: string[] = customTopic ? [customTopic] : [];
        const matchedKeywords: string[] = [];
        
        if (customTopic) {
          for (const kw of searchKeywords) {
            if (fullText.includes(kw) && !matchedKeywords.includes(kw)) {
              matchedKeywords.push(kw);
            }
          }
        } else {
          for (const topic of activeTopics) {
            for (const keyword of topic.keywords) {
              if (fullText.includes(keyword.toLowerCase())) {
                if (!matchedTopics.includes(topic.name)) matchedTopics.push(topic.name);
                if (!matchedKeywords.includes(keyword)) matchedKeywords.push(keyword);
              }
            }
          }
        }
        
        const relevanceScore = matchedKeywords.length * 10 + (item.answerCount || 0) + (item.viewCount ? Math.floor(item.viewCount / 100) : 0);
        
        return {
          id: `quora-${index}-${Date.now()}`,
          text,
          answer,
          share_url: item.url || item.questionUrl,
          author: { name: item.authorName || item.askedBy || 'Quora User', headline: item.authorCredentials || '' },
          reaction_counter: item.upvotes || item.likes || 0,
          comment_counter: item.answerCount || 0,
          view_count: item.viewCount || 0,
          matchedTopics,
          matchedKeywords,
          relevanceScore,
          platform: 'quora',
          date: item.dateAsked || item.createdAt,
        };
      });
      
      items.sort((a: any, b: any) => b.relevanceScore - a.relevanceScore);
      
      // Update automation log with completion
      if (logId) {
        await storage.updateAutomationLog(logId, {
          status: 'completed',
          itemsFound: items.length,
          durationMs: Date.now() - startTime,
          completedAt: new Date(),
        });
      }
      
      res.json({
        items,
        topics: activeTopics.map((t: { id: number; name: string; keywords: string[] }) => ({ id: t.id, name: t.name, keywords: t.keywords })),
        totalResults: items.length,
        searchQuery,
        searchTopic: customTopic || null,
      });
    } catch (error: any) {
      // Update automation log with error
      if (logId) {
        await storage.updateAutomationLog(logId, {
          status: 'failed',
          error: error.message,
          durationMs: Date.now() - startTime,
          completedAt: new Date(),
        });
      }
      console.error("Error discovering Quora content:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Reddit content discovery - FREE using public JSON endpoints (no API key required)
  // Uses database caching to avoid repeated API calls
  app.get("/api/discover/reddit/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const limit = parseInt(req.query.limit as string) || 20;
      const customTopic = (req.query.topic as string || '').trim();
      const forceRefresh = req.query.refresh === 'true';
      
      const topics = await storage.getTopicsByUserId(userId);
      const activeTopics = topics.filter((t: { isActive: boolean }) => t.isActive);
      
      // Check cache freshness (10 minute TTL)
      const CACHE_TTL_MS = 10 * 60 * 1000;
      const lastFetched = await storage.getDiscoveryItemsFreshness(userId, 'reddit');
      const isCacheFresh = lastFetched && (Date.now() - lastFetched.getTime()) < CACHE_TTL_MS;
      
      // Return cached data if fresh and not forcing refresh
      if (isCacheFresh && !forceRefresh && !customTopic) {
        const cachedItems = await storage.getDiscoveryItems(userId, 'reddit', limit);
        const items = cachedItems.map(item => ({
          id: item.externalId,
          text: item.title,
          body: item.content,
          share_url: item.sourceUrl,
          subreddit: '',
          author: { name: item.authorName || '', headline: item.authorHeadline || '' },
          reaction_counter: item.reactionCount || 0,
          comment_counter: item.commentCount || 0,
          matchedTopics: item.matchedTopics || [],
          matchedKeywords: item.matchedKeywords || [],
          relevanceScore: item.relevanceScore || 0,
          platform: 'reddit',
          date: item.publishedAt?.toISOString() || '',
          thumbnail: item.thumbnailUrl,
          fromCache: true,
        }));
        
        return res.json({
          items,
          topics: activeTopics.map((t: { id: number; name: string; keywords: string[] }) => ({ id: t.id, name: t.name, keywords: t.keywords })),
          totalResults: items.length,
          searchQuery: '',
          searchTopic: null,
          fromCache: true,
        });
      }
      
      const { searchRedditPosts, calculateRedditRelevance } = await import("./reddit-scraper");
      
      let searchQuery: string;
      let allKeywords: string[] = [];
      
      if (customTopic) {
        searchQuery = customTopic;
        allKeywords = customTopic.toLowerCase().split(/\s+/).filter((k: string) => k.length > 2);
      } else {
        if (activeTopics.length === 0) {
          return res.json({ 
            items: [], 
            topics: [],
            message: "No active topics configured. Add topics in the Training section." 
          });
        }
        
        allKeywords = activeTopics.flatMap((t: { keywords: string[] }) => t.keywords);
        searchQuery = allKeywords.slice(0, 3).join(" ");
      }
      
      const result = await searchRedditPosts(searchQuery, {
        sort: 'relevance',
        time: 'week',
        limit: Math.min(limit, 50),
      });
      
      const items = result.posts.map((post, index) => {
        const fullText = `${post.title} ${post.selftext}`.toLowerCase();
        
        const matchedTopics: string[] = customTopic ? [customTopic] : [];
        const matchedKeywords: string[] = [];
        
        if (customTopic) {
          for (const kw of allKeywords) {
            if (fullText.includes(kw) && !matchedKeywords.includes(kw)) {
              matchedKeywords.push(kw);
            }
          }
        } else {
          for (const topic of activeTopics) {
            for (const keyword of topic.keywords) {
              if (fullText.includes(keyword.toLowerCase())) {
                if (!matchedTopics.includes(topic.name)) matchedTopics.push(topic.name);
                if (!matchedKeywords.includes(keyword)) matchedKeywords.push(keyword);
              }
            }
          }
        }
        
        const relevanceScore = calculateRedditRelevance(post, allKeywords);
        
        return {
          id: `reddit-${post.id}-${index}`,
          text: post.title,
          body: post.selftext,
          share_url: post.permalink,
          subreddit: post.subreddit,
          author: { name: post.author, headline: `r/${post.subreddit}` },
          reaction_counter: post.score,
          comment_counter: post.num_comments,
          matchedTopics,
          matchedKeywords,
          relevanceScore,
          platform: 'reddit',
          date: new Date(post.created_utc * 1000).toISOString(),
          thumbnail: post.thumbnail,
        };
      });
      
      items.sort((a: any, b: any) => b.relevanceScore - a.relevanceScore);
      
      // Cache items for future requests (don't cache custom topic searches)
      if (!customTopic && items.length > 0) {
        const cacheItems = items.map((item: any) => ({
          userId,
          externalId: item.id,
          platform: 'reddit',
          title: item.text,
          content: item.body,
          authorName: item.author?.name,
          authorHeadline: item.author?.headline,
          sourceUrl: item.share_url,
          thumbnailUrl: item.thumbnail,
          reactionCount: item.reaction_counter,
          commentCount: item.comment_counter,
          publishedAt: item.date ? new Date(item.date) : null,
          matchedTopics: item.matchedTopics,
          matchedKeywords: item.matchedKeywords,
          relevanceScore: item.relevanceScore,
        }));
        
        // Cache asynchronously, don't block response
        storage.upsertDiscoveryItems(cacheItems).catch(err => 
          console.error('Failed to cache Reddit items:', err.message)
        );
      }
      
      res.json({
        items,
        topics: activeTopics.map((t: { id: number; name: string; keywords: string[] }) => ({ id: t.id, name: t.name, keywords: t.keywords })),
        totalResults: items.length,
        searchQuery,
        searchTopic: customTopic || null,
      });
    } catch (error: any) {
      console.error("Error discovering Reddit content:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // AI Analysis of connection posts - identify themes and topics
  app.post("/api/discover/analyze-posts", async (req, res) => {
    try {
      const { posts, personName } = req.body;
      
      if (!posts || !Array.isArray(posts) || posts.length === 0) {
        return res.status(400).json({ error: "Posts array is required" });
      }
      
      const openaiBaseUrl = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
      const openaiApiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
      
      if (!openaiBaseUrl || !openaiApiKey) {
        return res.status(500).json({ error: "AI integration not configured" });
      }
      
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        baseURL: openaiBaseUrl,
        apiKey: openaiApiKey,
      });
      
      const postTexts = posts
        .slice(0, 15)
        .map((p: any) => p.text || p.title || '')
        .filter((t: string) => t.length > 20)
        .join('\n\n---\n\n');
      
      if (postTexts.length < 50) {
        return res.json({
          topics: [],
          industries: [],
          contentStyle: "unknown",
          themes: [],
          summary: "Not enough content to analyze",
          expertise: [],
          bestTimesToEngage: [],
        });
      }
      
      const analyzeStartTime = Date.now();
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You analyze LinkedIn posts to understand what topics and themes someone writes about.
Return a JSON object with:
- topics: array of 3-7 main topics/themes they write about
- industries: array of 1-3 industries they focus on
- contentStyle: one of "thought leadership", "educational", "promotional", "personal stories", "news commentary", "mixed"
- themes: array of recurring themes or messages in their content
- expertise: array of areas where they demonstrate knowledge/expertise
- summary: 2-3 sentence summary of their content focus and style
- engagementOpportunities: array of 2-3 suggestions for how to engage with their content strategically`
          },
          {
            role: "user",
            content: `Analyze these ${posts.length} LinkedIn posts from ${personName || 'a connection'}:

${postTexts}`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });
      
      trackLLMGeneration({
        distinctId: "system",
        model: "gpt-4o-mini",
        provider: "openai",
        input: postTexts.slice(0, 500),
        output: response.choices[0]?.message?.content?.slice(0, 500),
        inputTokens: response.usage?.prompt_tokens,
        outputTokens: response.usage?.completion_tokens,
        totalTokens: response.usage?.total_tokens,
        latencyMs: Date.now() - analyzeStartTime,
        success: true,
        metadata: { feature: "analyze_posts", personName },
      });

      const result = JSON.parse(response.choices[0]?.message?.content || "{}");
      res.json(result);
    } catch (error: any) {
      console.error("Error analyzing posts:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Generate AI-powered Content Kit from a discovered topic/post
  app.post("/api/discover/generate-content-kit", async (req, res) => {
    try {
      const { userId, postText, platform, authorName, topicContext } = req.body;
      
      if (!postText) {
        return res.status(400).json({ error: "Post text is required" });
      }
      
      const openaiBaseUrl = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
      const openaiApiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
      
      if (!openaiBaseUrl || !openaiApiKey) {
        return res.status(500).json({ error: "AI integration not configured" });
      }
      
      // Get user's Sidekick topics for personalization
      let userTopics: string[] = [];
      if (userId) {
        const topics = await storage.getSidekickTopics(userId);
        userTopics = topics.map((t: any) => t.name);
      }
      
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        baseURL: openaiBaseUrl,
        apiKey: openaiApiKey,
      });
      
      const contentKitStartTime = Date.now();
      const contentKitInput = postText.substring(0, 1500);
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a LinkedIn thought leadership content strategist. Given a trending topic or post, generate a "Content Kit" - a complete package for creating an engaging LinkedIn post.

Return a JSON object with:
- headlines: array of 3 compelling post headline/hook options (first 1-2 lines that grab attention)
- talkingPoints: array of 4-5 key points to cover in the post
- contrarianTake: a thought-provoking contrarian perspective on this topic (start with "Most people think X, but...")
- callToAction: a suggested call-to-action or question to end the post
- hashtags: array of 5-7 relevant hashtags
- estimatedReadTime: estimated time to read the full post in minutes
- difficulty: "easy" | "medium" | "hard" based on topic complexity
- suggestedFormat: one of "story", "listicle", "how-to", "opinion", "case-study"

Make the content kit actionable and ready to use. Be specific, not generic.`
          },
          {
            role: "user",
            content: `Generate a content kit based on this ${platform || 'LinkedIn'} post${authorName ? ` by ${authorName}` : ''}:

"${contentKitInput}"

${topicContext ? `Topic context: ${topicContext}` : ''}
${userTopics.length > 0 ? `User's expertise areas: ${userTopics.join(', ')}` : ''}

Create a content kit that helps the user write their own post inspired by or responding to this topic.`
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });
      
      trackLLMGeneration({
        distinctId: String(userId || "anonymous"),
        model: "gpt-4o-mini",
        provider: "openai",
        input: contentKitInput.slice(0, 500),
        output: response.choices[0]?.message?.content?.slice(0, 500),
        inputTokens: response.usage?.prompt_tokens,
        outputTokens: response.usage?.completion_tokens,
        totalTokens: response.usage?.total_tokens,
        latencyMs: Date.now() - contentKitStartTime,
        success: true,
        metadata: { feature: "content_kit", platform },
      });

      const result = JSON.parse(response.choices[0]?.message?.content || "{}");
      res.json({
        ...result,
        sourcePlatform: platform || 'linkedin',
        generatedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error("Error generating content kit:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/usage/limits", async (_req, res) => {
    try {
      const limits = getAllLimits();
      res.json(limits);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/usage/summary/:linkedinAccountId", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      if (isNaN(linkedinAccountId)) {
        return res.status(400).json({ error: "Invalid account ID" });
      }
      const summary = await getUsageSummary(linkedinAccountId);
      res.json(summary);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/usage/history/:linkedinAccountId", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const days = parseInt(req.query.days as string) || 7;
      if (isNaN(linkedinAccountId)) {
        return res.status(400).json({ error: "Invalid account ID" });
      }
      const history = await getHistoricalUsage(linkedinAccountId, days);
      res.json(history);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/usage/check/:linkedinAccountId/:action", async (req, res) => {
    try {
      const linkedinAccountId = parseInt(req.params.linkedinAccountId);
      const { action } = req.params;
      if (isNaN(linkedinAccountId)) {
        return res.status(400).json({ error: "Invalid account ID" });
      }
      const check = await checkLimitBeforeAction(linkedinAccountId, action);
      res.json(check);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/usage/track", async (req, res) => {
    try {
      const { linkedinAccountId, action, count } = req.body;
      if (!linkedinAccountId || !action) {
        return res.status(400).json({ error: "Missing linkedinAccountId or action" });
      }
      await trackApiUsage(linkedinAccountId, action, count || 1);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Profile Viewers - who viewed my LinkedIn profile
  app.get("/api/analytics/profile-viewers/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      const viewers = await getProfileViewers(connectedAccount.unipileAccountId);
      await trackApiUsage(connectedAccount.id, 'profile_view', 1);
      
      res.json(viewers);
    } catch (error: any) {
      console.error("Error fetching profile viewers:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Engagement Leaderboard - who engages with your content most
  app.get("/api/analytics/leaderboard/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const limit = parseInt(req.query.limit as string) || 20;
      
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      const leaderboard = await storage.getEngagementLeaderboard(connectedAccount.id, limit);
      res.json(leaderboard);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Build engagement leaderboard from post reactions and comments
  app.post("/api/analytics/build-leaderboard/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      // Get user's posts
      const postsData = await getMyLinkedInPosts(connectedAccount.unipileAccountId, 20);
      const posts = postsData?.items || [];
      
      const engagementMap = new Map<string, {
        name: string;
        headline: string;
        avatar: string;
        likes: number;
        comments: number;
        shares: number;
      }>();
      
      // Process each post to get reactions
      for (const post of posts.slice(0, 10)) {
        const postId = post.id || post.provider_id;
        if (!postId) continue;
        
        try {
          // Get comments
          const comments = await getLinkedInPostComments(connectedAccount.unipileAccountId, postId, 50);
          for (const comment of (comments?.items || [])) {
            const urn = comment.author?.provider_id || comment.author_id;
            if (!urn) continue;
            
            const existing = engagementMap.get(urn) || {
              name: comment.author?.name || 'Unknown',
              headline: comment.author?.headline || '',
              avatar: comment.author?.profile_picture_url || '',
              likes: 0,
              comments: 0,
              shares: 0,
            };
            existing.comments++;
            engagementMap.set(urn, existing);
          }
        } catch (e) {
          console.log('Error fetching post comments for leaderboard:', e);
        }
      }
      
      // Save to database
      for (const [urn, data] of engagementMap) {
        const total = data.likes + data.comments * 3 + data.shares * 5;
        await storage.upsertEngagementLeaderboard({
          linkedinAccountId: connectedAccount.id,
          connectionUrn: urn,
          connectionName: data.name,
          connectionHeadline: data.headline,
          connectionAvatar: data.avatar,
          likesGiven: data.likes,
          commentsGiven: data.comments,
          sharesGiven: data.shares,
          totalEngagements: data.likes + data.comments + data.shares,
          engagementScore: total,
          lastEngagedAt: new Date(),
        });
      }
      
      const leaderboard = await storage.getEngagementLeaderboard(connectedAccount.id, 20);
      res.json({ success: true, processed: engagementMap.size, leaderboard });
    } catch (error: any) {
      console.error("Error building leaderboard:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Growth metrics - daily snapshots
  app.get("/api/analytics/growth/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const days = parseInt(req.query.days as string) || 30;
      
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      const metrics = await storage.getGrowthMetrics(connectedAccount.id, days);
      res.json(metrics);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Post analytics - detailed stats for user's posts
  app.get("/api/analytics/posts/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const limit = parseInt(req.query.limit as string) || 20;
      
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      // Get posts with engagement data
      const postsData = await getMyLinkedInPosts(connectedAccount.unipileAccountId, limit);
      const posts = postsData?.items || [];
      
      // Calculate engagement rates and stats
      const postsWithAnalytics = posts.map((post: any) => {
        const reactions = post.reaction_counter || 0;
        const comments = post.comment_counter || 0;
        const shares = post.repost_counter || 0;
        const impressions = post.impression_counter || post.view_counter || 0;
        
        const engagementRate = impressions > 0 
          ? ((reactions + comments + shares) / impressions * 100).toFixed(2) + '%'
          : 'N/A';
        
        return {
          id: post.id || post.provider_id,
          content: post.text?.substring(0, 200) || '',
          postUrl: post.linkedin_url || `https://linkedin.com/feed/update/${post.id}`,
          postedAt: post.published_at || post.created_at,
          reactions,
          comments,
          shares,
          impressions,
          engagementRate,
          postType: post.post_type || 'text',
        };
      });
      
      // Sort by engagement
      postsWithAnalytics.sort((a: any, b: any) => 
        (b.reactions + b.comments + b.shares) - (a.reactions + a.comments + a.shares)
      );
      
      res.json({
        posts: postsWithAnalytics,
        summary: {
          totalPosts: postsWithAnalytics.length,
          totalReactions: postsWithAnalytics.reduce((sum: number, p: any) => sum + p.reactions, 0),
          totalComments: postsWithAnalytics.reduce((sum: number, p: any) => sum + p.comments, 0),
          totalShares: postsWithAnalytics.reduce((sum: number, p: any) => sum + p.shares, 0),
          avgEngagementRate: postsWithAnalytics.length > 0 
            ? (postsWithAnalytics.reduce((sum: number, p: any) => {
                const rate = parseFloat(p.engagementRate) || 0;
                return sum + rate;
              }, 0) / postsWithAnalytics.length).toFixed(2) + '%'
            : 'N/A',
        },
      });
    } catch (error: any) {
      console.error("Error fetching post analytics:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Content insights - analyze what works best
  app.get("/api/analytics/insights/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      const accounts = await storage.getLinkedinAccountsByUserId(userId);
      const connectedAccount = accounts.find(a => a.status === 'OK');
      
      if (!connectedAccount) {
        return res.status(400).json({ error: "No connected LinkedIn account" });
      }
      
      const postsData = await getMyLinkedInPosts(connectedAccount.unipileAccountId, 30);
      const posts = postsData?.items || [];
      
      // Analyze posting patterns
      const postsByHour: Record<number, { count: number; engagement: number }> = {};
      const postsByDay: Record<number, { count: number; engagement: number }> = {};
      const postTypes: Record<string, { count: number; engagement: number }> = {};
      
      for (const post of posts) {
        const date = new Date(post.published_at || post.created_at);
        const hour = date.getHours();
        const day = date.getDay();
        const type = post.post_type || 'text';
        const engagement = (post.reaction_counter || 0) + (post.comment_counter || 0) + (post.repost_counter || 0);
        
        if (!postsByHour[hour]) postsByHour[hour] = { count: 0, engagement: 0 };
        postsByHour[hour].count++;
        postsByHour[hour].engagement += engagement;
        
        if (!postsByDay[day]) postsByDay[day] = { count: 0, engagement: 0 };
        postsByDay[day].count++;
        postsByDay[day].engagement += engagement;
        
        if (!postTypes[type]) postTypes[type] = { count: 0, engagement: 0 };
        postTypes[type].count++;
        postTypes[type].engagement += engagement;
      }
      
      // Find best times
      const hourlyAvg = Object.entries(postsByHour)
        .map(([hour, data]) => ({ hour: parseInt(hour), avgEngagement: data.engagement / data.count }))
        .sort((a, b) => b.avgEngagement - a.avgEngagement);
      
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dailyAvg = Object.entries(postsByDay)
        .map(([day, data]) => ({ day: dayNames[parseInt(day)], avgEngagement: data.engagement / data.count }))
        .sort((a, b) => b.avgEngagement - a.avgEngagement);
      
      const typeAvg = Object.entries(postTypes)
        .map(([type, data]) => ({ type, count: data.count, avgEngagement: data.engagement / data.count }))
        .sort((a, b) => b.avgEngagement - a.avgEngagement);
      
      res.json({
        bestHours: hourlyAvg.slice(0, 3).map(h => `${h.hour}:00`),
        bestDays: dailyAvg.slice(0, 3).map(d => d.day),
        bestContentTypes: typeAvg,
        recommendations: [
          hourlyAvg.length > 0 ? `Post around ${hourlyAvg[0].hour}:00 for best engagement` : null,
          dailyAvg.length > 0 ? `${dailyAvg[0].day}s get the most engagement for you` : null,
          typeAvg.length > 0 ? `${typeAvg[0].type} posts perform best for your audience` : null,
        ].filter(Boolean),
        analyzedPosts: posts.length,
      });
    } catch (error: any) {
      console.error("Error generating insights:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ============= INTELLIGENCE / TRENDING TOPICS ROUTES =============
  
  // Fetch trending content from all sources (web, newsletters, social)
  app.get("/api/intelligence/trending/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const sources = req.query.sources ? (req.query.sources as string).split(",") : undefined;
      const customTopics = req.query.topics ? (req.query.topics as string).split(",") : undefined;
      const refresh = req.query.refresh === "true";
      
      // Import intelligence service dynamically
      const { fetchTrendingIntelligence, saveTrendingContent, getCachedTrendingContent } = await import("./intelligence-service");
      
      // Return cached if not refreshing
      if (!refresh) {
        const cached = await getCachedTrendingContent(userId);
        if (cached.length > 0) {
          return res.json({ items: cached, cached: true });
        }
      }
      
      // Fetch fresh content
      const items = await fetchTrendingIntelligence(userId, {
        sources,
        customTopics,
        maxResults: 50,
      });
      
      // Save to database
      await saveTrendingContent(userId, items);
      
      res.json({ items, cached: false });
    } catch (error: any) {
      console.error("Error fetching trending intelligence:", error);
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get cached trending content only
  app.get("/api/intelligence/cached/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { getCachedTrendingContent } = await import("./intelligence-service");
      const items = await getCachedTrendingContent(userId);
      res.json({ items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Mark content as read
  app.post("/api/intelligence/read/:contentId", async (req, res) => {
    try {
      const contentId = parseInt(req.params.contentId);
      const { markContentAsRead } = await import("./intelligence-service");
      await markContentAsRead(contentId);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Toggle save content
  app.post("/api/intelligence/save/:contentId", async (req, res) => {
    try {
      const contentId = parseInt(req.params.contentId);
      const { toggleSaveContent } = await import("./intelligence-service");
      const isSaved = await toggleSaveContent(contentId);
      res.json({ isSaved });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get user's topics for intelligence
  app.get("/api/intelligence/topics/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { getUserTopics } = await import("./intelligence-service");
      const topics = await getUserTopics(userId);
      res.json({ topics });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Web search only endpoint
  app.get("/api/intelligence/web-search", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }
      
      const { searchWebWithTavily } = await import("./intelligence-service");
      const results = await searchWebWithTavily(query, {
        maxResults: 15,
      });
      
      res.json({ results });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Custom site crawl with Crawl4AI - extracts content filtered by topics
  app.post("/api/intelligence/crawl", async (req, res) => {
    try {
      const { urls, topics, userId } = req.body;
      
      if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: "urls array is required" });
      }
      
      const { crawlAndExtractTrending, getUserTopics } = await import("./intelligence-service");
      
      const userTopics = topics || (userId ? await getUserTopics(userId) : []);
      const results = await crawlAndExtractTrending(userId || 1, urls, userTopics);
      
      res.json({ results, count: results.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Direct Crawl4AI endpoint for raw scraping (static sites - fast)
  app.post("/api/intelligence/crawl-raw", async (req, res) => {
    try {
      const { urls, extractionPrompt } = req.body;
      
      if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: "urls array is required" });
      }
      
      const { crawlSiteWithCrawl4AI } = await import("./intelligence-service");
      const results = await crawlSiteWithCrawl4AI(urls, { extractionPrompt });
      
      res.json({ results, count: results.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Playwright crawler for JavaScript-heavy sites (slower but handles SPAs)
  app.post("/api/intelligence/crawl-js", async (req, res) => {
    try {
      const { urls, waitForSelector, scrollToBottom } = req.body;
      
      if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: "urls array is required" });
      }
      
      const { crawlWithPlaywright } = await import("./intelligence-service");
      const results = await crawlWithPlaywright(urls, { waitForSelector, scrollToBottom });
      
      res.json({ results, count: results.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Jina Reader - Best free option, handles JS via ML, 10M free tokens with API key
  app.post("/api/intelligence/jina", async (req, res) => {
    try {
      const { urls } = req.body;
      
      if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: "urls array is required" });
      }
      
      const { crawlWithJinaReader } = await import("./intelligence-service");
      const results = await crawlWithJinaReader(urls);
      
      res.json({ results, count: results.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Jina Search - Search web and get LLM-ready results
  app.get("/api/intelligence/jina-search", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }
      
      const { searchWithJina } = await import("./intelligence-service");
      const results = await searchWithJina(query);
      
      res.json({ results, count: results.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Generate AI draft for a specific channel
  app.post("/api/intelligence/generate-draft", async (req, res) => {
    try {
      const { userId, channel, sourceContent, sourceTitle, sourceUrl } = req.body;
      
      if (!userId || !channel || !sourceContent) {
        return res.status(400).json({ error: "userId, channel, and sourceContent are required" });
      }
      
      const { generateChannelDraft } = await import("./intelligence-service");
      const draft = await generateChannelDraft(channel, sourceContent, sourceTitle);
      
      res.json({ draft, channel, sourceUrl });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Save a content draft
  app.post("/api/intelligence/drafts", async (req, res) => {
    try {
      const { userId, channel, draftContent, sourceContentId, sourceUrl, sourceTitle } = req.body;
      
      if (!userId || !channel || !draftContent) {
        return res.status(400).json({ error: "userId, channel, and draftContent are required" });
      }
      
      const draft = await storage.createDraft({
        userId: Number(userId),
        channel,
        draftContent,
        sourceContentId: sourceContentId ? Number(sourceContentId) : null,
        sourceUrl,
        sourceTitle,
      });
      
      res.json(draft);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get all drafts for a user
  app.get("/api/intelligence/drafts/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const drafts = await storage.getDraftsByUserId(userId);
      res.json(drafts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Delete a draft
  app.delete("/api/intelligence/drafts/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      await storage.deleteDraft(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ============ Sidekick Brain Routes ============

  // Get complete Sidekick insights (topic suggestions, content gaps, research recommendations)
  app.get("/api/sidekick/insights/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { getSidekickInsights } = await import("./sidekick-brain");
      const insights = await getSidekickInsights(userId);
      res.json(insights);
    } catch (error: any) {
      console.error("Sidekick insights error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get user context only (for debugging/display)
  app.get("/api/sidekick/context/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { buildUserContext } = await import("./sidekick-brain");
      const context = await buildUserContext(userId);
      res.json(context);
    } catch (error: any) {
      console.error("Sidekick context error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get topic suggestions only
  app.get("/api/sidekick/suggestions/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { buildUserContext, generateTopicSuggestions } = await import("./sidekick-brain");
      const context = await buildUserContext(userId);
      const suggestions = await generateTopicSuggestions(context);
      res.json(suggestions);
    } catch (error: any) {
      console.error("Sidekick suggestions error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get content gaps analysis
  app.get("/api/sidekick/gaps/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { buildUserContext, analyzeContentGaps } = await import("./sidekick-brain");
      const context = await buildUserContext(userId);
      const gaps = await analyzeContentGaps(context);
      res.json(gaps);
    } catch (error: any) {
      console.error("Sidekick gaps error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get research recommendations
  app.get("/api/sidekick/recommendations/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { buildUserContext, generateResearchRecommendations } = await import("./sidekick-brain");
      const context = await buildUserContext(userId);
      const recommendations = await generateResearchRecommendations(context);
      res.json(recommendations);
    } catch (error: any) {
      console.error("Sidekick recommendations error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // ============ Deep Research Agent Routes ============

  // Run deep research on user's topics
  app.post("/api/research/run/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { topics } = req.body;
      
      const { runDeepResearch, getUserTopics } = await import("./deep-research-agent");
      
      const topicsToResearch = topics && topics.length > 0 
        ? topics 
        : await getUserTopics(userId);
      
      if (topicsToResearch.length === 0) {
        return res.status(400).json({ error: "No topics configured. Add topics in your Sidekick settings." });
      }
      
      const result = await runDeepResearch(userId, topicsToResearch);
      res.json(result);
    } catch (error: any) {
      console.error("Research error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get recent research briefings
  app.get("/api/research/briefings/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const limit = Number(req.query.limit) || 10;
      
      const { getRecentBriefings } = await import("./deep-research-agent");
      const briefings = await getRecentBriefings(userId, limit);
      
      res.json(briefings);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get daily inspiration items
  app.get("/api/research/inspiration/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      
      const { getDailyInspiration } = await import("./deep-research-agent");
      const inspiration = await getDailyInspiration(userId);
      
      res.json(inspiration);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Mark inspiration as read
  app.post("/api/research/inspiration/:id/read", async (req, res) => {
    try {
      const id = Number(req.params.id);
      
      const { markInspirationRead } = await import("./deep-research-agent");
      await markInspirationRead(id);
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Save inspiration
  app.post("/api/research/inspiration/:id/save", async (req, res) => {
    try {
      const id = Number(req.params.id);
      
      const { saveInspiration } = await import("./deep-research-agent");
      await saveInspiration(id);
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Track topic engagement
  app.post("/api/research/track-topic", async (req, res) => {
    try {
      const { userId, topic, source } = req.body;
      
      if (!userId || !topic) {
        return res.status(400).json({ error: "userId and topic are required" });
      }
      
      const { trackTopicEngagement } = await import("./deep-research-agent");
      await trackTopicEngagement(Number(userId), topic, source || "click");
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get user's topics (from Sidekick or engagement history)
  app.get("/api/research/topics/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      
      const { getUserTopics } = await import("./deep-research-agent");
      const topics = await getUserTopics(userId);
      
      res.json(topics);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get research schedule for user
  app.get("/api/research/schedule/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { researchSchedules } = await import("@shared/schema");
      
      const [schedule] = await db.select()
        .from(researchSchedules)
        .where(eq(researchSchedules.userId, userId))
        .limit(1);
      
      if (!schedule) {
        return res.status(404).json({ error: "No schedule found" });
      }
      
      res.json(schedule);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create or update research schedule
  app.post("/api/research/schedule/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { enabled, scheduleTime } = req.body;
      const { researchSchedules } = await import("@shared/schema");
      const { sql } = await import("drizzle-orm");
      
      const [existing] = await db.select()
        .from(researchSchedules)
        .where(eq(researchSchedules.userId, userId))
        .limit(1);
      
      let schedule;
      if (existing) {
        [schedule] = await db.update(researchSchedules)
          .set({ 
            enabled: enabled ?? existing.enabled, 
            scheduleTime: scheduleTime ?? existing.scheduleTime,
            updatedAt: new Date()
          })
          .where(eq(researchSchedules.userId, userId))
          .returning();
      } else {
        [schedule] = await db.insert(researchSchedules)
          .values({
            userId,
            enabled: enabled ?? false,
            scheduleTime: scheduleTime ?? "07:00",
            timezone: "UTC"
          })
          .returning();
      }
      
      res.json(schedule);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get Google Trends data for user's topics
  app.get("/api/research/trends/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { getUserTopics } = await import("./deep-research-agent");
      const googleTrends = (await import("google-trends-api")).default;
      
      const topics = await getUserTopics(userId);
      if (topics.length === 0) {
        return res.json({ trends: [], relatedQueries: [], topics: [], message: "No topics configured" });
      }

      const topicsToSearch = topics.slice(0, 5);
      const trendsData: { topic: string; data: any[] }[] = [];
      const relatedQueriesData: { topic: string; queries: string[] }[] = [];

      for (const topic of topicsToSearch) {
        try {
          // Get interest over time (last 7 days)
          const interestResult = await googleTrends.interestOverTime({
            keyword: topic,
            startTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            granularTimeResolution: true,
          });

          const parsed = JSON.parse(interestResult);
          if (parsed.default?.timelineData) {
            trendsData.push({
              topic,
              data: parsed.default.timelineData.map((d: any) => ({
                time: d.formattedTime,
                value: d.value[0],
                date: new Date(d.time * 1000).toISOString()
              }))
            });
          }
        } catch (e) {
          console.error(`Trends error for ${topic}:`, e);
        }

        try {
          // Get related queries
          const relatedResult = await googleTrends.relatedQueries({ keyword: topic });
          const parsed = JSON.parse(relatedResult);
          
          const topQueries = parsed.default?.rankedList?.[0]?.rankedKeyword || [];
          const risingQueries = parsed.default?.rankedList?.[1]?.rankedKeyword || [];
          
          const queries = [
            ...topQueries.slice(0, 5).map((q: any) => q.query),
            ...risingQueries.slice(0, 5).map((q: any) => q.query)
          ].filter((q: string, i: number, arr: string[]) => arr.indexOf(q) === i);

          if (queries.length > 0) {
            relatedQueriesData.push({ topic, queries });
          }
        } catch (e) {
          console.error(`Related queries error for ${topic}:`, e);
        }

        // Small delay to avoid rate limiting
        await new Promise(r => setTimeout(r, 500));
      }

      res.json({
        trends: trendsData,
        relatedQueries: relatedQueriesData,
        topics: topicsToSearch
      });
    } catch (error: any) {
      console.error("Trends error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get top 10 headlines matching user's topics
  app.get("/api/research/headlines/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { getUserTopics } = await import("./deep-research-agent");
      
      const topics = await getUserTopics(userId);
      if (topics.length === 0) {
        return res.json({ headlines: [], message: "No topics configured" });
      }

      const headlines: { title: string; url: string; source: string; publishedAt?: string }[] = [];
      
      // Try NewsAPI first (better for headlines)
      const newsApiKey = process.env.NEWSAPI_KEY;
      if (newsApiKey) {
        const query = topics.slice(0, 3).join(" OR ");
        const url = new URL("https://newsapi.org/v2/everything");
        url.searchParams.set("q", query);
        url.searchParams.set("language", "en");
        url.searchParams.set("sortBy", "publishedAt");
        url.searchParams.set("pageSize", "10");
        url.searchParams.set("apiKey", newsApiKey);

        try {
          const response = await fetch(url.toString());
          if (response.ok) {
            const data = await response.json();
            if (data.articles) {
              for (const article of data.articles) {
                headlines.push({
                  title: article.title || "Untitled",
                  url: article.url || "",
                  source: article.source?.name || "News",
                  publishedAt: article.publishedAt
                });
              }
            }
          }
        } catch (e) {
          console.error("NewsAPI error:", e);
        }
      }

      // Fallback to Jina if NewsAPI didn't return enough
      if (headlines.length < 10) {
        const jinaApiKey = process.env.JINA_API_KEY;
        if (jinaApiKey) {
          const query = topics.slice(0, 2).join(" ");
          try {
            const response = await fetch(`https://s.jina.ai/${encodeURIComponent(query + " news")}`, {
              headers: {
                "Authorization": `Bearer ${jinaApiKey}`,
                "Accept": "application/json"
              }
            });

            if (response.ok) {
              const data = await response.json();
              if (data.data && Array.isArray(data.data)) {
                for (const item of data.data.slice(0, 10 - headlines.length)) {
                  headlines.push({
                    title: item.title || "Untitled",
                    url: item.url || "",
                    source: "Web"
                  });
                }
              }
            }
          } catch (e) {
            console.error("Jina error:", e);
          }
        }
      }

      res.json({ 
        headlines: headlines.slice(0, 10),
        topics: topics.slice(0, 3)
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Automation Logs - View recent scraper/research runs
  app.get("/api/automation/logs/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const limit = Number(req.query.limit) || 50;
      const provider = req.query.provider as string | undefined;
      const logs = await storage.getAutomationLogs(userId, limit, provider);
      res.json({ logs });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Scraper Settings - get configurable limits
  app.get("/api/settings/scraper/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const settings = await storage.getScraperSettings(userId);
      // Return defaults if no settings exist
      res.json(settings || {
        userId,
        linkedinLimit: 20,
        quoraLimit: 20,
        redditLimit: 20,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Scraper Settings - update limits
  app.put("/api/settings/scraper/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { linkedinLimit, quoraLimit, redditLimit } = req.body;
      const settings = await storage.upsertScraperSettings(userId, {
        linkedinLimit: linkedinLimit !== undefined ? Number(linkedinLimit) : undefined,
        quoraLimit: quoraLimit !== undefined ? Number(quoraLimit) : undefined,
        redditLimit: redditLimit !== undefined ? Number(redditLimit) : undefined,
      });
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // ============ Business Profile Routes ============

  // Get business profile
  app.get("/api/business-profile/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { getBusinessProfile } = await import("./website-crawler");
      const profile = await getBusinessProfile(userId);
      res.json(profile);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Crawl website and analyze
  app.post("/api/business-profile/:userId/crawl", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { websiteUrl, currentGoal } = req.body;
      
      if (!websiteUrl) {
        return res.status(400).json({ error: "Website URL is required" });
      }
      
      const { crawlAndAnalyzeWebsite } = await import("./website-crawler");
      const result = await crawlAndAnalyzeWebsite(userId, websiteUrl, currentGoal);
      res.json(result);
    } catch (error: any) {
      console.error("Website crawl error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Update business profile (goal, segments)
  app.patch("/api/business-profile/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { currentGoal, suggestedSegments, websiteUrl } = req.body;
      
      const { updateBusinessProfile } = await import("./website-crawler");
      const profile = await updateBusinessProfile(userId, {
        currentGoal,
        suggestedSegments,
        websiteUrl,
      });
      res.json(profile);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update Authority DNA fields
  app.patch("/api/sidekick/dna/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { personaTitle, voiceSignature, authorityPillars, antiPersona, targetAudience } = req.body;
      
      const updateData: Record<string, unknown> = { updatedAt: new Date() };
      if (personaTitle !== undefined) updateData.personaTitle = personaTitle;
      if (voiceSignature !== undefined) updateData.voiceSignature = voiceSignature;
      if (authorityPillars !== undefined) updateData.authorityPillars = authorityPillars;
      if (antiPersona !== undefined) updateData.antiPersona = antiPersona;
      if (targetAudience !== undefined) updateData.targetAudience = targetAudience;
      
      const profile = await db
        .update(userBusinessProfiles)
        .set(updateData)
        .where(eq(userBusinessProfiles.userId, userId))
        .returning();
      
      if (!profile.length) {
        return res.status(404).json({ error: "Business profile not found" });
      }
      
      res.json(profile[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Analyze own LinkedIn profile for Authority DNA auto-fill
  app.post("/api/sidekick/analyze-linkedin/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);

      // Get user's connected LinkedIn account
      const accounts = await listLinkedinAccounts(userId);
      if (!accounts || accounts.length === 0) {
        return res.status(400).json({ error: "Please connect your LinkedIn account first" });
      }
      const accountId = accounts[0].id;

      // Fetch own profile and posts
      const { getOwnLinkedInProfile, getMyLinkedInPosts } = await import("./unipile");
      const [profileData, postsData] = await Promise.all([
        getOwnLinkedInProfile(accountId),
        getMyLinkedInPosts(accountId, 20),
      ]);

      const posts = postsData?.items || postsData || [];

      // Analyze with AI
      const { analyzeLinkedInForAuthorityDNA } = await import("./sidekick-onboarding");
      const dnaData = await analyzeLinkedInForAuthorityDNA(profileData, posts);

      // Upsert business profile with extracted data
      const existingProfile = await db
        .select()
        .from(userBusinessProfiles)
        .where(eq(userBusinessProfiles.userId, userId));

      let profile;
      if (existingProfile.length > 0) {
        [profile] = await db
          .update(userBusinessProfiles)
          .set({
            personaTitle: dnaData.personaTitle,
            authorityPillars: dnaData.authorityPillars,
            voiceSignature: dnaData.voiceSignature,
            antiPersona: dnaData.antiPersona,
            targetAudience: dnaData.targetAudience,
            businessName: dnaData.businessName || existingProfile[0].businessName,
            businessDescription: dnaData.businessDescription || existingProfile[0].businessDescription,
            updatedAt: new Date(),
          })
          .where(eq(userBusinessProfiles.userId, userId))
          .returning();
      } else {
        [profile] = await db
          .insert(userBusinessProfiles)
          .values({
            userId,
            personaTitle: dnaData.personaTitle,
            authorityPillars: dnaData.authorityPillars,
            voiceSignature: dnaData.voiceSignature,
            antiPersona: dnaData.antiPersona,
            targetAudience: dnaData.targetAudience,
            businessName: dnaData.businessName,
            businessDescription: dnaData.businessDescription,
          })
          .returning();
      }

      res.json({ 
        success: true, 
        dna: dnaData,
        profile,
      });
    } catch (error: any) {
      console.error("LinkedIn analysis error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Enrich target segment with LinkedIn profile data via Unipile
  app.post("/api/sidekick/enrich-segment/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { linkedinUrl } = req.body;

      if (!linkedinUrl || typeof linkedinUrl !== 'string') {
        return res.status(400).json({ error: "LinkedIn URL is required" });
      }

      // Extract username from LinkedIn URL
      const usernameMatch = linkedinUrl.match(/linkedin\.com\/in\/([a-zA-Z0-9\-_]+)/);
      const username = usernameMatch ? usernameMatch[1] : null;

      if (!username || username.length < 2 || username.length > 100) {
        return res.status(400).json({ error: "Invalid LinkedIn URL format. Expected: linkedin.com/in/username" });
      }

      // Verify user's business profile exists
      const [businessProfile] = await db
        .select()
        .from(userBusinessProfiles)
        .where(eq(userBusinessProfiles.userId, userId));

      if (!businessProfile) {
        return res.status(404).json({ error: "Business profile not found" });
      }

      // Get user's connected LinkedIn account
      const accounts = await listLinkedinAccounts(userId);
      if (!accounts || accounts.length === 0) {
        return res.status(400).json({ error: "Please connect your LinkedIn account first to analyze profiles" });
      }
      const accountId = accounts[0].id;

      let profileName = username.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
      let headline = '';
      let keywords: string[] = [];
      let description = `LinkedIn profile for target audience research`;
      let postInsights: any = null;

      try {
        // Fetch the target profile via Unipile
        const targetProfile = await getLinkedinProfile(accountId, username);
        if (targetProfile) {
          profileName = targetProfile.first_name && targetProfile.last_name 
            ? `${targetProfile.first_name} ${targetProfile.last_name}`
            : profileName;
          headline = targetProfile.headline || targetProfile.occupation || '';
          
          // Extract keywords from headline
          if (headline) {
            const headlineWords = headline
              .toLowerCase()
              .replace(/[^\w\s]/g, ' ')
              .split(/\s+/)
              .filter((w: string) => w.length > 3 && !['and', 'the', 'for', 'with', 'that', 'this'].includes(w));
            keywords = [...new Set(headlineWords)].slice(0, 5) as string[];
          }

          // Fetch and analyze their recent posts (last 30 days)
          const profileId = targetProfile.provider_id || targetProfile.id;
          if (profileId) {
            try {
              const postsResponse = await getLinkedinPosts(accountId, profileId, 30);
              const posts = postsResponse?.items || postsResponse || [];
              
              if (Array.isArray(posts) && posts.length > 0) {
                const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
                const recentPosts = posts.filter((p: any) => {
                  const postDate = p.created_at || p.date || p.timestamp;
                  return postDate ? new Date(postDate).getTime() > thirtyDaysAgo : true;
                });

                // Analyze posts
                let totalLikes = 0;
                let totalComments = 0;
                const topicWords: Record<string, number> = {};

                recentPosts.forEach((post: any) => {
                  totalLikes += post.likes_count || post.reactions_count || 0;
                  totalComments += post.comments_count || 0;
                  
                  // Extract topic keywords from post content
                  const content = post.text || post.content || '';
                  const words = content
                    .toLowerCase()
                    .replace(/[^\w\s]/g, ' ')
                    .split(/\s+/)
                    .filter((w: string) => w.length > 4 && !['about', 'their', 'would', 'could', 'should', 'being', 'these', 'those', 'there', 'where', 'which', 'while'].includes(w));
                  
                  words.forEach((word: string) => {
                    topicWords[word] = (topicWords[word] || 0) + 1;
                  });
                });

                // Get top topics from posts
                const topTopics = Object.entries(topicWords)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 8)
                  .map(([word]) => word);

                keywords = [...new Set([...keywords, ...topTopics])].slice(0, 10) as string[];

                postInsights = {
                  postCount: recentPosts.length,
                  avgLikes: recentPosts.length > 0 ? Math.round(totalLikes / recentPosts.length) : 0,
                  avgComments: recentPosts.length > 0 ? Math.round(totalComments / recentPosts.length) : 0,
                  topTopics: topTopics.slice(0, 5),
                  postsPerWeek: recentPosts.length > 0 ? Math.round((recentPosts.length / 30) * 7 * 10) / 10 : 0,
                };

                description = `${headline ? headline + '. ' : ''}${recentPosts.length} posts in 30 days, avg ${postInsights.avgLikes} likes. Topics: ${topTopics.slice(0, 3).join(', ')}`;
              } else {
                description = headline || `LinkedIn profile added for research`;
              }
            } catch (postsError) {
              console.log('Could not fetch posts (may not have access):', postsError);
              description = headline || `LinkedIn profile added for research`;
            }
          }
        }
      } catch (profileError: any) {
        console.log('Profile fetch note:', profileError.message);
        // Continue with basic segment creation
      }

      // Create segment matching the SuggestedSegment interface
      const currentSegments = (businessProfile.suggestedSegments as any[]) || [];
      
      // Check for duplicates
      const existingSegment = currentSegments.find(s => s.id?.includes(username));
      if (existingSegment) {
        return res.json({ success: true, message: "Profile already added", data: existingSegment });
      }

      const newSegment = {
        id: `enriched_${username}_${Date.now()}`,
        name: profileName,
        description: description.slice(0, 200),
        keywords,
        relevanceScore: postInsights ? Math.min(95, 70 + postInsights.postCount) : 75,
        isSelected: true,
      };

      await db
        .update(userBusinessProfiles)
        .set({ 
          suggestedSegments: [...currentSegments, newSegment],
          updatedAt: new Date(),
        })
        .where(eq(userBusinessProfiles.userId, userId));

      res.json({ 
        success: true, 
        data: newSegment,
        insights: postInsights,
      });
    } catch (error: any) {
      console.error('Segment enrichment error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Toggle segment selection
  app.patch("/api/business-profile/:userId/segment/:segmentId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { segmentId } = req.params;
      const { isSelected } = req.body;
      
      const { updateSegmentSelection } = await import("./website-crawler");
      const profile = await updateSegmentSelection(userId, segmentId, isSelected);
      res.json(profile);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Sidekick Onboarding - Start or get current session
  app.post("/api/sidekick/onboarding/:userId/start", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { startOnboardingSession } = await import("./sidekick-onboarding");
      const session = await startOnboardingSession(userId);
      res.json(session);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get current onboarding session
  app.get("/api/sidekick/onboarding/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { getOnboardingSession } = await import("./sidekick-onboarding");
      const session = await getOnboardingSession(userId);
      res.json(session);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Submit an answer to the current question
  app.post("/api/sidekick/onboarding/:userId/answer", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { questionId, answer } = req.body;
      
      if (!questionId || !answer) {
        return res.status(400).json({ error: "questionId and answer are required" });
      }
      
      const { submitOnboardingAnswer } = await import("./sidekick-onboarding");
      const result = await submitOnboardingAnswer(userId, questionId, answer);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Complete onboarding and generate profile
  app.post("/api/sidekick/onboarding/:userId/complete", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { currentGoal, selectedGoals, customGoals } = req.body;
      
      const { completeOnboarding } = await import("./sidekick-onboarding");
      const profile = await completeOnboarding(userId, currentGoal || "build_authority", selectedGoals, customGoals);
      res.json(profile);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Reset onboarding to start fresh
  app.post("/api/sidekick/onboarding/:userId/reset", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { resetOnboarding } = await import("./sidekick-onboarding");
      const session = await resetOnboarding(userId);
      res.json(session);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Analyze website URL to auto-populate profile
  app.post("/api/sidekick/analyze-website", async (req, res) => {
    try {
      const { url, userId } = req.body;
      
      if (!url) {
        return res.status(400).json({ error: "Website URL is required" });
      }
      
      const { analyzeAndStoreWebsite } = await import("./sidekick-onboarding");
      const result = await analyzeAndStoreWebsite(userId || 1, url);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Identity Baking - Get baking status
  app.get("/api/sidekick/baking/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { getBakingStatus } = await import("./identity-baking");
      const status = await getBakingStatus(userId);
      res.json(status);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Identity Baking - Start baking process
  app.post("/api/sidekick/baking/:userId/start", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { startIdentityBaking } = await import("./identity-baking");
      const result = await startIdentityBaking(userId);
      
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Identity Baking - Reset baking to start fresh
  app.post("/api/sidekick/baking/:userId/reset", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { resetBaking } = await import("./identity-baking");
      await resetBaking(userId);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Edit an answer (removes subsequent answers)
  app.patch("/api/sidekick/onboarding/:userId/answer", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { questionId, answer } = req.body;
      
      if (!questionId || !answer) {
        return res.status(400).json({ error: "questionId and answer are required" });
      }
      
      const { editOnboardingAnswer } = await import("./sidekick-onboarding");
      const result = await editOnboardingAnswer(userId, questionId, answer);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Smart Onboarding - Run AI-powered profile analysis with tool calling
  app.post("/api/sidekick/smart-onboarding/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { websiteUrl } = req.body;
      
      const linkedinAccounts = await storage.getLinkedinAccountsByUserId(userId);
      if (!linkedinAccounts.length) {
        return res.status(400).json({ error: "Please connect your LinkedIn account first" });
      }
      
      const { runSmartOnboarding } = await import("./sidekick-agent");
      const result = await runSmartOnboarding(userId, linkedinAccounts[0].unipileAccountId, websiteUrl);
      res.json(result);
    } catch (error: any) {
      console.error("Smart onboarding error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get DNA suggestions for a user
  app.get("/api/sidekick/dna-suggestions/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const suggestions = await db.select().from(authorityDnaSuggestions)
        .where(eq(authorityDnaSuggestions.userId, userId))
        .orderBy(desc(authorityDnaSuggestions.createdAt));
      res.json(suggestions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update DNA suggestion status (accept/dismiss)
  app.patch("/api/sidekick/dna-suggestions/:id", async (req, res) => {
    try {
      const suggestionId = Number(req.params.id);
      const { status } = req.body;
      
      if (!["accepted", "dismissed", "proposed"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      
      const [updated] = await db.update(authorityDnaSuggestions)
        .set({ status, updatedAt: new Date() })
        .where(eq(authorityDnaSuggestions.id, suggestionId))
        .returning();
      
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get profile completeness score
  app.get("/api/sidekick/profile-score/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const [score] = await db.select().from(profileCompletenessScores)
        .where(eq(profileCompletenessScores.userId, userId))
        .limit(1);
      res.json(score || null);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Deep Research - Run AI-powered company/person research
  app.post("/api/sidekick/deep-research/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { query } = req.body;
      
      if (!query) {
        return res.status(400).json({ error: "Research query is required" });
      }
      
      const { runDeepResearch } = await import("./sidekick-agent");
      const result = await runDeepResearch(userId, query);
      res.json(result);
    } catch (error: any) {
      console.error("Deep research error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Onboarding Progress - Get user's onboarding status
  app.get("/api/onboarding-progress/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const progress = await storage.createOrGetOnboardingProgress(userId);
      
      // Also check if LinkedIn is connected (auto-sync this status)
      const linkedinAccounts = await storage.getLinkedinAccountsByUserId(userId);
      if (linkedinAccounts.length > 0 && !progress.linkedInConnectedAt) {
        const updated = await storage.markOnboardingStepComplete(userId, "connect_linkedin");
        return res.json(updated);
      }
      
      res.json(progress);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Onboarding Progress - Mark a step as complete
  app.post("/api/onboarding-progress/:userId/complete/:stepId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const stepId = req.params.stepId as any;
      
      const validSteps = ["connect_linkedin", "analyze_profile", "complete_icp", "discover_content", "first_engagement"];
      if (!validSteps.includes(stepId)) {
        return res.status(400).json({ error: "Invalid step ID" });
      }
      
      const progress = await storage.markOnboardingStepComplete(userId, stepId);
      res.json(progress);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Profile Strength Analysis
  app.get("/api/profile-strength/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const linkedinAccount = await storage.getLinkedinAccountsByUserId(userId);
      
      if (!linkedinAccount || linkedinAccount.length === 0) {
        return res.status(404).json({ error: "No LinkedIn account connected" });
      }
      
      const { analyzeProfileStrength } = await import("./profile-strength");
      const result = await analyzeProfileStrength(linkedinAccount[0].unipileAccountId);
      
      // Auto-mark the analyze_profile step as complete
      await storage.markOnboardingStepComplete(userId, "analyze_profile");
      
      res.json(result);
    } catch (error: any) {
      console.error("Profile strength error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Engagement Analytics - get overview of user's engagement
  app.get("/api/engagement-analytics/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const linkedinAccount = await storage.getLinkedinAccountsByUserId(userId);
      
      if (!linkedinAccount || linkedinAccount.length === 0) {
        return res.status(404).json({ error: "No LinkedIn account connected" });
      }
      
      const accountId = linkedinAccount[0].unipileAccountId;
      
      const { getMyLinkedInPosts, getProfileViewers, getOwnLinkedInProfile } = await import("./unipile");
      
      const [posts, profileViewers, profile] = await Promise.all([
        getMyLinkedInPosts(accountId, 20).catch(() => ({ items: [] })),
        getProfileViewers(accountId).catch(() => ({ data: { result: [] } })),
        getOwnLinkedInProfile(accountId).catch(() => null),
      ]);
      
      const postsArray = (posts as any)?.items || [];
      const viewersData = (profileViewers as any)?.data?.result || [];
      
      let totalReactions = 0;
      let totalComments = 0;
      let totalShares = 0;
      
      postsArray.forEach((post: any) => {
        totalReactions += post.reactions_count || post.likes_count || 0;
        totalComments += post.comments_count || 0;
        totalShares += post.shares_count || post.reposts_count || 0;
      });
      
      const avgEngagement = postsArray.length > 0 
        ? Math.round((totalReactions + totalComments + totalShares) / postsArray.length)
        : 0;
      
      res.json({
        postsCount: postsArray.length,
        totalReactions,
        totalComments,
        totalShares,
        avgEngagement,
        profileViews: viewersData.length,
        connectionsCount: (profile as any)?.connections_count || 0,
        recentPosts: postsArray.slice(0, 5).map((p: any) => ({
          id: p.id,
          text: p.text?.substring(0, 200),
          reactions: p.reactions_count || p.likes_count || 0,
          comments: p.comments_count || 0,
          shares: p.shares_count || p.reposts_count || 0,
          createdAt: p.created_at,
        })),
      });
    } catch (error: any) {
      console.error("Engagement analytics error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  return httpServer;
}
