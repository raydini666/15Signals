import { getOwnLinkedInProfile } from "./unipile";

interface ProfileStrengthResult {
  overallScore: number;
  level: "Beginner" | "Intermediate" | "Advanced" | "Expert" | "All-Star";
  categories: ProfileCategory[];
  recommendations: string[];
}

interface ProfileCategory {
  name: string;
  score: number;
  maxScore: number;
  status: "missing" | "weak" | "good" | "excellent";
  tips: string[];
}

export async function analyzeProfileStrength(accountId: string): Promise<ProfileStrengthResult> {
  const profile = await getOwnLinkedInProfile(accountId);
  
  const categories: ProfileCategory[] = [];
  let totalScore = 0;
  const maxTotalScore = 100;
  const recommendations: string[] = [];

  // 1. Profile Photo (15 points)
  const hasPhoto = !!profile.profile_picture_url;
  categories.push({
    name: "Profile Photo",
    score: hasPhoto ? 15 : 0,
    maxScore: 15,
    status: hasPhoto ? "excellent" : "missing",
    tips: hasPhoto 
      ? ["Great! You have a professional photo."]
      : ["Add a professional headshot where your face takes up ~60% of the frame", "Use good lighting and a neutral background"],
  });
  totalScore += hasPhoto ? 15 : 0;
  if (!hasPhoto) recommendations.push("Add a professional profile photo to increase visibility by 7x");

  // 2. Headline (15 points)
  const headline = (profile as any).headline || "";
  const headlineLength = headline.length;
  let headlineScore = 0;
  let headlineStatus: ProfileCategory["status"] = "missing";
  
  if (headlineLength === 0) {
    headlineScore = 0;
    headlineStatus = "missing";
  } else if (headlineLength < 50) {
    headlineScore = 5;
    headlineStatus = "weak";
  } else if (headlineLength < 100) {
    headlineScore = 10;
    headlineStatus = "good";
  } else {
    headlineScore = 15;
    headlineStatus = "excellent";
  }
  
  categories.push({
    name: "Headline",
    score: headlineScore,
    maxScore: 15,
    status: headlineStatus,
    tips: headlineStatus === "excellent"
      ? ["Your headline is compelling and keyword-rich."]
      : ["Use all 220 characters available", "Include your value proposition, not just job title", "Add relevant keywords for search optimization"],
  });
  totalScore += headlineScore;
  if (headlineStatus !== "excellent") recommendations.push("Enhance your headline to showcase your unique value");

  // 3. Summary/About Section (20 points)
  const summary = (profile as any).summary || "";
  const summaryLength = summary.length;
  let summaryScore = 0;
  let summaryStatus: ProfileCategory["status"] = "missing";
  
  if (summaryLength === 0) {
    summaryScore = 0;
    summaryStatus = "missing";
  } else if (summaryLength < 200) {
    summaryScore = 7;
    summaryStatus = "weak";
  } else if (summaryLength < 500) {
    summaryScore = 14;
    summaryStatus = "good";
  } else {
    summaryScore = 20;
    summaryStatus = "excellent";
  }
  
  categories.push({
    name: "About Section",
    score: summaryScore,
    maxScore: 20,
    status: summaryStatus,
    tips: summaryStatus === "excellent"
      ? ["Your About section tells your professional story well."]
      : ["Write 2-3 paragraphs about your expertise", "Include what you do and who you help", "Add a call-to-action"],
  });
  totalScore += summaryScore;
  if (summaryStatus !== "excellent") recommendations.push("Expand your About section to tell your professional story");

  // 4. Work Experience (20 points)
  const positions = (profile as any).positions || (profile as any).experience || [];
  const positionCount = Array.isArray(positions) ? positions.length : 0;
  let experienceScore = 0;
  let experienceStatus: ProfileCategory["status"] = "missing";
  
  if (positionCount === 0) {
    experienceScore = 0;
    experienceStatus = "missing";
  } else if (positionCount === 1) {
    experienceScore = 10;
    experienceStatus = "weak";
  } else if (positionCount < 3) {
    experienceScore = 15;
    experienceStatus = "good";
  } else {
    experienceScore = 20;
    experienceStatus = "excellent";
  }
  
  categories.push({
    name: "Work Experience",
    score: experienceScore,
    maxScore: 20,
    status: experienceStatus,
    tips: experienceStatus === "excellent"
      ? ["Your work history is comprehensive."]
      : ["Add at least 2 previous positions", "Include detailed descriptions of achievements", "Focus on results, not just responsibilities"],
  });
  totalScore += experienceScore;
  if (experienceStatus !== "excellent") recommendations.push("Add more work experience with detailed achievements");

  // 5. Skills (15 points)
  const skills = (profile as any).skills || [];
  const skillCount = Array.isArray(skills) ? skills.length : 0;
  let skillsScore = 0;
  let skillsStatus: ProfileCategory["status"] = "missing";
  
  if (skillCount === 0) {
    skillsScore = 0;
    skillsStatus = "missing";
  } else if (skillCount < 5) {
    skillsScore = 5;
    skillsStatus = "weak";
  } else if (skillCount < 10) {
    skillsScore = 10;
    skillsStatus = "good";
  } else {
    skillsScore = 15;
    skillsStatus = "excellent";
  }
  
  categories.push({
    name: "Skills",
    score: skillsScore,
    maxScore: 15,
    status: skillsStatus,
    tips: skillsStatus === "excellent"
      ? ["You have a strong skills section."]
      : ["Add at least 5-10 relevant skills", "Take LinkedIn Skill Assessments", "Get endorsements from colleagues"],
  });
  totalScore += skillsScore;
  if (skillsStatus !== "excellent") recommendations.push("Add more skills and take skill assessments");

  // 6. Connections (15 points)
  const connectionCount = (profile as any).connections_count || 0;
  let connectionsScore = 0;
  let connectionsStatus: ProfileCategory["status"] = "missing";
  
  if (connectionCount < 50) {
    connectionsScore = 5;
    connectionsStatus = "weak";
  } else if (connectionCount < 200) {
    connectionsScore = 10;
    connectionsStatus = "good";
  } else {
    connectionsScore = 15;
    connectionsStatus = "excellent";
  }
  
  categories.push({
    name: "Connections",
    score: connectionsScore,
    maxScore: 15,
    status: connectionsStatus,
    tips: connectionsStatus === "excellent"
      ? ["You have a strong network."]
      : ["Build meaningful professional connections", "Connect with colleagues, clients, and industry peers", "Aim for at least 50+ connections"],
  });
  totalScore += connectionsScore;
  if (connectionsStatus !== "excellent") recommendations.push("Grow your network with meaningful connections");

  // Calculate level
  let level: ProfileStrengthResult["level"];
  if (totalScore >= 85) {
    level = "All-Star";
  } else if (totalScore >= 70) {
    level = "Expert";
  } else if (totalScore >= 50) {
    level = "Advanced";
  } else if (totalScore >= 30) {
    level = "Intermediate";
  } else {
    level = "Beginner";
  }

  return {
    overallScore: totalScore,
    level,
    categories,
    recommendations: recommendations.slice(0, 5),
  };
}
