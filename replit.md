# Strategic Authority Engagement Platform

## Overview

A LinkedIn authority-building platform that automates identification, scoring, and analysis of high-leverage engagement opportunities. The application helps founders, B2B sales professionals, and consultants build their personal brand through strategic commenting and engagement.

Core features include:
- LinkedIn account connection via Unipile API
- Post monitoring with strategic fit scoring
- DISC personality profile analysis for optimized engagement
- Engagement pod system for collaborative growth
- AI-powered comment drafting
- Gamification with XP, levels, and achievements

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom theme variables and CSS-in-JS via class-variance-authority
- **Icons**: Phosphor Icons and Lucide React

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Build Process**: esbuild for server bundling, Vite for client
- **API Design**: RESTful endpoints under `/api` prefix
- **Session Management**: Express sessions with connect-pg-simple for PostgreSQL storage

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` with Drizzle table definitions
- **Migrations**: Drizzle Kit with `db:push` command
- **Connection**: pg Pool with `DATABASE_URL` environment variable

### Key Data Models
- Users with authentication (bcrypt password hashing)
- LinkedIn accounts (connected via Unipile)
- Monitored posts with strategic fit scores and DISC profiles
- Pod members, requests, and engagements for collaborative features
- User performance tracking (XP, levels, badges, streaks)

### Authentication
- Custom email/password authentication with bcrypt
- No session-based auth middleware currently implemented (demo user ID hardcoded)

## External Dependencies

### Unipile Integration
- **Purpose**: LinkedIn account connection and profile scraping
- **SDK**: `unipile-node-sdk`
- **Configuration**: Requires `UNIPILE_DSN` and `UNIPILE_API_KEY` environment variables
- **Features**: Hosted auth links, profile retrieval, account status checking

### Database
- **PostgreSQL**: Primary data store
- **Required**: `DATABASE_URL` environment variable
- **ORM**: Drizzle ORM for type-safe queries

### Fonts
- Google Fonts: Inter (body), Outfit (headings), JetBrains Mono (code)

### Build Tools
- Vite plugins for Replit integration (cartographer, dev-banner, runtime-error-modal)
- Custom meta images plugin for OpenGraph tags