# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

YouSearch is a Next.js 15 application that syncs YouTube videos (Watch Later, Liked Videos, or custom playlists) to a local MySQL database and provides full-text search across titles, descriptions, and transcripts.

**Tech Stack:**
- Frontend: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- Backend: Next.js API Routes, Prisma ORM
- Database: MySQL 8.0+
- External APIs: YouTube Data API v3, youtube-transcript package

## Common Commands

### Development
```bash
npm run dev              # Start development server on localhost:3000
npm run build           # Build for production
npm run start           # Start production server
npm run lint            # Run ESLint
```

### Database
```bash
# Database setup and migrations
npx prisma generate                                                      # Generate Prisma client after schema changes
npx prisma db push                                                       # Push schema changes to database
npx prisma studio                                                        # Open Prisma Studio GUI at localhost:5555

# Direct database access
DATABASE_URL="mysql://root:Zpasswd4U@localhost:3306/yousearch" npx prisma db push
mysql -h localhost -u root -pZpasswd4U yousearch -e "SHOW TABLES;"      # Check database tables
```

## Architecture

### Core Data Flow

1. **Video Sync Flow**: User triggers sync → API fetches from YouTube → Batch processing → Prisma upserts to MySQL
2. **Search Flow**: User searches → API queries MySQL FULLTEXT indexes → Results with highlighted snippets returned
3. **Authentication**: OAuth 2.0 tokens stored in env vars (single-user mode) or database (multi-user mode)

### Key Files

**API Routes** (`app/api/`)
- `videos/sync/route.ts` - POST: Sync YouTube videos to database; GET: Fetch sync history
- `videos/sync-all/route.ts` - Batch sync multiple playlists
- `videos/search/route.ts` - Full-text search with LIKE fallback
- `auth/callback/route.ts` - OAuth callback handler

**Libraries** (`lib/`)
- `youtube.ts` - YouTubeAPI class for all YouTube Data API interactions
  - `getPlaylistVideos()` - Fetches videos from playlists with pagination
  - `getVideoDetails()` - Batch fetches video details (max 50 per request)
  - `getWatchLaterPlaylistId()`, `getLikedVideosPlaylistId()` - OAuth-only endpoints
  - `getVideoTranscript()` - Uses youtube-transcript package (unofficial API)
- `prisma.ts` - Singleton Prisma client instance
- `types.ts` - TypeScript type definitions

**Components** (`components/`)
- `SearchInterface.tsx` - Main search UI with results display
- `SyncButton.tsx` - Single playlist sync trigger
- `SyncAllButton.tsx` - Batch sync multiple playlists

### Database Schema

**Core Models:**
- `Video` - Main video storage with FULLTEXT indexes on title, description, transcript
- `Playlist` - Optional playlist tracking
- `PlaylistVideo` - Many-to-many join table
- `SyncLog` - Audit trail for sync operations

**Important Indexes:**
- FULLTEXT composite index on `[title, description, transcript]` for search
- FULLTEXT individual indexes on each text field
- B-tree indexes on `publishedAt` and `channelTitle` for filtering/sorting

### YouTube API Integration

**Authentication Methods:**
1. **API Key** (`.env.YOUTUBE_API_KEY`) - Public playlists only, simpler setup
2. **OAuth 2.0** (`.env.GOOGLE_CLIENT_ID/SECRET`, `YOUTUBE_ACCESS_TOKEN/REFRESH_TOKEN`) - Required for Watch Later/Liked Videos

**Rate Limits:**
- Default quota: 10,000 units/day
- Video details batch: Max 50 video IDs per request
- Playlist items: Max 50 results per page

**Transcript Fetching:**
- Uses unofficial `youtube-transcript` package (not part of official API)
- May fail for videos without captions or with restricted access
- Can be disabled via `fetchTranscripts: false` in sync requests

### Search Implementation

**FULLTEXT Search (Primary):**
- Uses MySQL BOOLEAN MODE for keyword matching
- Requires minimum 3 characters by default (MySQL setting)
- Combined index searches across title + description + transcript simultaneously

**LIKE Fallback:**
- Activated when FULLTEXT fails or for short queries
- Uses `WHERE title LIKE %query% OR description LIKE %query% OR transcript LIKE %query%`
- Slower but more flexible than FULLTEXT

**Snippet Generation:**
- Extracts 150 characters around matched keywords
- Highlights matches with markdown bold (`**keyword**`)
- Shows context from title, description, and transcript

## Environment Setup

Required variables in `.env`:
```env
DATABASE_URL="mysql://user:password@localhost:3306/yousearch"

# Choose one authentication method:
YOUTUBE_API_KEY="..."                    # For public playlists
# OR
GOOGLE_CLIENT_ID="..."                   # For OAuth
GOOGLE_CLIENT_SECRET="..."
YOUTUBE_ACCESS_TOKEN="..."
YOUTUBE_REFRESH_TOKEN="..."
```

## Development Patterns

**Error Handling:**
- Sync operations continue on individual video failures, collecting errors in array
- SyncLog tracks success/partial/error status with error messages
- API routes return detailed error messages with HTTP status codes

**Async Operations:**
- Transcript fetching is non-blocking; failures logged but don't stop sync
- Batch processing for video details (50 per request to respect API limits)
- Pagination for large playlists using YouTube's `nextPageToken`

**Type Safety:**
- All YouTube API responses typed in `lib/types.ts`
- Prisma generates type-safe database client
- API request/response bodies typed with interfaces

**Prisma Upsert Logic:**
- `findUnique()` checks for existing video by `youtubeId`
- If exists and `updateExisting: true`: update metadata, preserve transcript if new fetch fails
- If new: create with all fetched data
