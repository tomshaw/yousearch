# YouSearch - Quick Start Guide

Get up and running with YouSearch in 5 minutes.

## Prerequisites Checklist

- [ ] Node.js 18+ installed
- [ ] MySQL 8.0+ running locally or remotely
- [ ] YouTube API credentials (get from [Google Cloud Console](https://console.cloud.google.com/))

## Step-by-Step Setup

### 1. Install Dependencies

```bash
npm install
```

This installs:
- Next.js 16, React 19, TypeScript
- Prisma ORM with MySQL support
- YouTube transcript fetcher
- Lucide React icons
- Tailwind CSS

### 2. Set Up MySQL Database

**Option A: Local MySQL**

```bash
# macOS (using Homebrew)
brew install mysql
brew services start mysql
mysql -u root -p

# Create database
CREATE DATABASE yousearch CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

**Option B: Docker**

```bash
docker run --name yousearch-mysql \
  -e MYSQL_ROOT_PASSWORD=yourpassword \
  -e MYSQL_DATABASE=yousearch \
  -p 3306:3306 \
  -d mysql:8.0
```

**Option C: Cloud MySQL** (PlanetScale, Railway, etc.)

Use the connection string provided by your cloud provider.

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

**Edit `.env`:**

```env
# Database - Update with your credentials
DATABASE_URL="mysql://root:password@localhost:3306/yousearch"

# YouTube API Key - Get from Google Cloud Console
YOUTUBE_API_KEY="AIza...your_api_key_here"
```

### 4. Get YouTube API Key

1. Visit [Google Cloud Console](https://console.cloud.google.com/)
2. Create new project or select existing
3. Go to **APIs & Services** → **Library**
4. Search for "YouTube Data API v3" and enable it
5. Go to **Credentials** → **Create Credentials** → **API Key**
6. Copy the key to your `.env` file

**For Watch Later/Liked Videos:**

If you need access to private playlists, follow the OAuth setup in the main README.

### 5. Initialize Database

```bash
# Generate Prisma client
npx prisma generate

# Create database tables
npx prisma db push
```

Verify with Prisma Studio:

```bash
npx prisma studio
```

### 6. Start the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 7. Sync Your First Videos

1. Click **"Sync Videos"** button (top-right)
2. The app will fetch videos from your YouTube account
3. Wait for sync to complete (may take 1-2 minutes)
4. Check the success notification

**Note:** With API key only, you can sync public playlists. For Watch Later, set up OAuth (see main README).

### 8. Search Your Videos

1. Type keywords in the search box (e.g., "typescript", "tutorial")
2. Press Enter or click **Search**
3. Results appear with video details and links to YouTube
4. Click video titles to open on YouTube

## Troubleshooting Quick Fixes

### "Can't connect to database"

Check your `DATABASE_URL` in `.env`:

```bash
# Test MySQL connection
mysql -h localhost -u root -p yousearch
```

### "YouTube API error"

1. Verify API key is correct in `.env`
2. Check YouTube Data API v3 is enabled in Google Cloud Console
3. Check for quota limits in Google Cloud Console

### "No videos found after sync"

1. Check sync completed successfully (look for green notification)
2. Open Prisma Studio to verify videos in database:
   ```bash
   npx prisma studio
   ```
3. Try syncing a specific public playlist first

### "Prisma errors"

```bash
# Regenerate Prisma client
npx prisma generate

# Reset database (WARNING: deletes all data)
npx prisma db push --force-reset
```

## Default Configuration

The app is pre-configured with sensible defaults:

- **Sync source**: Watch Later playlist (requires OAuth) or specify playlist ID
- **Max videos**: 100 per sync
- **Transcripts**: Enabled (can be slow)
- **Search mode**: FULLTEXT search with LIKE fallback
- **Results per page**: 20

## Customizing Sync

Edit `components/SyncButton.tsx` to change sync behavior:

```typescript
{
  source: 'playlist',           // 'watchLater', 'liked', or 'playlist'
  playlistId: 'PLxxxxxx',       // Your playlist ID from YouTube URL
  fetchTranscripts: false,      // Disable for faster sync
  maxVideos: 50,                // Limit videos
  updateExisting: true          // Update already-synced videos
}
```

## What's Next?

- **Add more playlists**: Modify sync request to include different playlists
- **Improve search**: Try different keywords, use channel filters
- **View sync history**: Check the console logs or add a UI for sync logs
- **Deploy**: Follow deployment guide in main README

## Need Help?

- Full documentation: See `README.md`
- YouTube API docs: https://developers.google.com/youtube/v3
- Prisma docs: https://www.prisma.io/docs
- Next.js docs: https://nextjs.org/docs

## Common Use Cases

### Sync a specific public playlist

Get the playlist ID from YouTube URL:
`https://www.youtube.com/playlist?list=PLxxxxxxxxxxxxxx`

Update `.env`:
```env
YOUTUBE_API_KEY="your_key"
```

Modify sync request to use `playlistId: 'PLxxxxxxxxxxxxxx'`

### Disable transcripts for faster sync

In `components/SyncButton.tsx`, set:
```typescript
fetchTranscripts: false
```

### Search only video titles

The current implementation searches title + description + transcript. To search only titles, modify the search API in `app/api/videos/search/route.ts`.

---

You're all set! Start searching your YouTube videos locally.
