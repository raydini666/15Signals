import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  connectLinkedinAccount, 
  getLinkedinProfile, 
  listLinkedinAccounts, 
  disconnectLinkedinAccount,
  calculateStrategicFit,
  detectDISCProfile
} from "./unipile";
import { 
  insertLinkedinAccountSchema, 
  insertPodRequestSchema, 
  insertPodEngagementSchema 
} from "@shared/schema";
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
      
      const result = await connectLinkedinAccount({ username, password });
      
      const linkedinAccount = await storage.createLinkedinAccount({
        userId,
        unipileAccountId: result.account_id,
        linkedinUsername: username,
        status: result.status || "OK",
      });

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
      await disconnectLinkedinAccount(req.body.unipileAccountId);
      res.json({ success: true });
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

  return httpServer;
}
