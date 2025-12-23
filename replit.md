# 15signals - Strategic Authority Engagement Platform

## Overview

15signals is a LinkedIn personal branding and thought leadership platform designed for founders, B2B professionals, and consultants. Its primary purpose is to help users build authority through strategic engagement, focusing on personal branding and thought leadership rather than sales.

Key capabilities include:
- LinkedIn account connection and management.
- Tracking and analyzing engagement on user posts.
- Managing LinkedIn connections, followers, and invitations.
- Providing analytics on engagement trends and top-performing content.
- AI-powered tools for optimized engagement, including comment drafting and post analysis.
- Content discovery across multiple platforms (LinkedIn, Quora, Reddit, web search) based on user-defined topics.
- Gamification elements to encourage consistent engagement.
- Advanced analytics dashboard for insights and recommendations.
- System for training an AI Sidekick to identify engagement opportunities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **Framework**: React with TypeScript.
- **Routing**: Wouter for lightweight client-side routing.
- **State Management**: TanStack React Query for server state and caching.
- **UI Components**: shadcn/ui (v4 compatible) built on Radix UI, styled with Tailwind CSS v4.
- **Icons**: Phosphor Icons and Lucide React.
- **Fonts**: Inter, Outfit, and JetBrains Mono from Google Fonts.
- **Design System**: See `DESIGN_SYSTEM.md` for color palette, typography, component patterns, and usage guidelines.

### Technical Implementations
- **Backend**: Node.js with Express.js, TypeScript.
- **API Design**: RESTful endpoints.
- **Session Management**: Express sessions with `connect-pg-simple` for PostgreSQL.
- **Authentication**: Custom email/password with bcrypt hashing.
- **Data Caching**: PostgreSQL-based caching for LinkedIn connections and followers to improve performance.
- **Content Discovery**: Integrates multiple sources (LinkedIn, Quora, Reddit, web search) with AI-powered topic clustering and relevance scoring.
- **Scraping**: Utilizes Jina Reader for LLM-ready web scraping and custom crawlers (Cheerio, Playwright) for site-specific content extraction.
- **AI Integration**: Leverages OpenAI (gpt-4o-mini) for comment drafting, post analysis, topic clustering, and AI Sidekick training.

### Feature Specifications
- **LinkedIn Integration**: Account connection, post engagement metrics, connection management, direct comment posting, and invitation sending.
- **Engagement Analysis**: Identifies top engagers, analyzes post themes, and provides insights into optimal posting strategies.
- **Profile Enrichment with Engagement Timeline**: Enriching a profile fetches both Unipile profile data AND Apify engagement timeline (who they interact with, reaction types, dates, post snippets). Displayed in expandable card view with profile data on left, scrollable engagement timeline on right.
- **Content Discovery**: Finds trending content and relevant posts/questions across various platforms based on user topics.
- **AI Sidekick Training**: Allows users to define topics and provide examples to train an AI for identifying engagement opportunities.
- **Personalized Sidekick**: Users can configure their Sidekick through a conversational onboarding chat that asks targeted questions about their ideal clients, problems they solve, unique approach, expertise topics, and communication style. The AI analyzes responses to generate a business profile, audience segments, and topic recommendations. Users can also add their website URL in Settings for quick-start analysis. The Sidekick displays a profile blurb, goal tabs (Build Authority, Generate Leads, Grow Network, Thought Leadership), and AI-suggested audience segments that can be toggled on/off to pre-populate research topics.
- **Analytics Dashboard**: Comprehensive view of post performance, engagement leaderboards, and AI-powered recommendations.
- **API Usage Tracking**: Monitors LinkedIn API limits and provides usage insights.
- **Automation Logging**: Tracks all scraper and research operations for monitoring.

### System Design Choices
- **Monolithic Architecture**: Frontend and backend are tightly integrated within the same repository.
- **Database-centric**: PostgreSQL serves as the primary data store, managed with Drizzle ORM.
- **Scalable Scraping**: Utilizes external APIs (Apify, Jina) and custom open-source solutions (Cheerio, Playwright) for content retrieval.
- **Modular Development**: Clear separation of concerns between frontend components, backend services, and API routes.

## External Dependencies

- **Unipile API**: For LinkedIn account connection, profile data retrieval, and interactions (commenting, inviting). Requires `UNIPILE_DSN` and `UNIPILE_API_KEY`.
- **PostgreSQL**: Primary database for all application data. Requires `DATABASE_URL`.
- **Drizzle ORM**: Used for database interaction with PostgreSQL.
- **OpenAI API**: For AI functionalities like comment drafting, post analysis, and topic clustering. Integrated via Replit AI Integrations.
- **Apify Actors**:
    - `apimaestro~linkedin-profile-posts`: For fetching LinkedIn profile reactions/comments for engagement pattern analysis.
    - `apimaestro~linkedin-profile-reactions`: For fetching who a profile engages with (reactions they've given). Used during profile enrichment to build engagement timeline.
    - `fatihtahta~quora-scraper`: For Quora content discovery.
    - `trudax/reddit-scraper-lite`: For Reddit content discovery.
    - Requires `APIFY_API_TOKEN`.
- **Tavily API**: For web search in trending content discovery. Requires `TAVILY_API_KEY`.
- **Jina Reader API**: For LLM-ready web scraping of URLs. Requires `JINA_API_KEY` for higher rate limits.
- **PostHog**: For analytics, user behavior tracking, and LLM observability. Requires `VITE_PUBLIC_POSTHOG_KEY` and `VITE_PUBLIC_POSTHOG_HOST`. Dashboard at us.posthog.com. Tracks OpenAI calls with token usage, latency, and costs.
- **Google Fonts**: For Inter, Outfit, and JetBrains Mono fonts.
- **Vite Plugins**: `cartographer`, `dev-banner`, `runtime-error-modal`, and custom meta images plugin for build process and Replit integration.