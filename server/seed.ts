import { db } from "./db";
import { podMembers, podRequests, users, userPerformance } from "@shared/schema";
import bcrypt from "bcrypt";

const DEMO_POD_MEMBERS = [
  {
    name: "Alex Rivera",
    title: "VP Sales",
    company: "SalesForce",
    score: 850,
    streak: 12,
    expertise: ["Sales", "SaaS", "Negotiation"],
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Alex",
  },
  {
    name: "Jordan Chen",
    title: "Head of Growth",
    company: "Stripe",
    score: 720,
    streak: 8,
    expertise: ["Growth", "Marketing", "B2B"],
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan",
  },
  {
    name: "Taylor Swift",
    title: "Chief Revenue Officer",
    company: "HubSpot",
    score: 680,
    streak: 5,
    expertise: ["Revenue", "Leadership", "Strategy"],
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Taylor",
  },
  {
    name: "Morgan Lee",
    title: "Enterprise Sales Director",
    company: "Zoom",
    score: 590,
    streak: 9,
    expertise: ["Enterprise", "Sales", "SaaS"],
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Morgan",
  },
  {
    name: "Casey Johnson",
    title: "SDR Manager",
    company: "Outreach",
    score: 520,
    streak: 4,
    expertise: ["Outbound", "Prospecting", "Cold Calling"],
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Casey",
  },
];

const DEMO_POD_REQUESTS = [
  {
    postUrl: "https://linkedin.com/posts/sample1",
    content: "Just closed our biggest enterprise deal of the year! Here's what I learned about selling to Fortune 500 companies: authenticity beats pitch decks every time.",
    engagementGoal: "Thoughtful Comments",
    topics: ["Sales", "Enterprise", "B2B"],
    maxEngagements: 10,
    currentEngagements: 3,
  },
  {
    postUrl: "https://linkedin.com/posts/sample2",
    content: "The best sales teams I've worked with all share one trait: they listen more than they talk. Active listening is the superpower most sellers ignore.",
    engagementGoal: "Likes & Reactions",
    topics: ["Sales", "Leadership", "Coaching"],
    maxEngagements: 15,
    currentEngagements: 7,
  },
  {
    postUrl: "https://linkedin.com/posts/sample3",
    content: "Stop optimizing for MQLs. Start optimizing for conversations. The metric that actually matters is 'meaningful dialogues with decision makers'.",
    engagementGoal: "Reposts",
    topics: ["Marketing", "B2B", "Strategy"],
    maxEngagements: 8,
    currentEngagements: 2,
  },
  {
    postUrl: "https://linkedin.com/posts/sample4",
    content: "3 negotiation tactics that helped me close $5M in revenue last quarter: 1) Never be the first to name a price 2) Build genuine rapport first 3) Know when to walk away",
    engagementGoal: "Thoughtful Comments",
    topics: ["Sales", "Negotiation", "SaaS"],
    maxEngagements: 12,
    currentEngagements: 5,
  },
];

export async function seedDatabase() {
  try {
    console.log("Starting database seed...");

    const existingMembers = await db.select().from(podMembers);
    if (existingMembers.length > 0) {
      console.log("Database already seeded. Skipping...");
      return;
    }

    const defaultUser = await db.select().from(users);
    if (defaultUser.length === 0) {
      const hashedPassword = await bcrypt.hash("demo123", 10);
      const [newUser] = await db.insert(users).values({
        email: "demo@15signals.com",
        name: "Demo User",
        password: hashedPassword,
      }).returning();
      
      await db.insert(userPerformance).values({
        userId: newUser.id,
        totalXp: 250,
        level: 1,
        badges: [],
        postsAnalyzed: 5,
        engagementsGiven: 10,
        engagementsReceived: 3,
        currentStreak: 2,
        longestStreak: 5,
      });
      
      console.log("Created demo user: demo@15signals.com / demo123");
    }

    const createdMembers = await db.insert(podMembers).values(DEMO_POD_MEMBERS).returning();
    console.log(`Created ${createdMembers.length} pod members`);

    const requestsWithAuthors = DEMO_POD_REQUESTS.map((request, index) => ({
      ...request,
      authorId: createdMembers[index % createdMembers.length].id,
    }));

    const createdRequests = await db.insert(podRequests).values(requestsWithAuthors).returning();
    console.log(`Created ${createdRequests.length} pod requests`);

    console.log("Database seeding completed successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}

seedDatabase()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
