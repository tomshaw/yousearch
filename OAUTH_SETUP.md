# OAuth Setup Guide

## Step 1: Configure Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project or create a new one
3. Enable **YouTube Data API v3**:
   - Go to "APIs & Services" → "Library"
   - Search for "YouTube Data API v3"
   - Click "Enable"

4. Configure OAuth Consent Screen:
   - Go to "APIs & Services" → "OAuth consent screen"
   - User Type: **External**
   - App name: YouSearch (or your choice)
   - User support email: Your email
   - Developer contact: Your email
   - Scopes: Add `https://www.googleapis.com/auth/youtube.readonly`
   - Test users: Add your Google account email
   - Save and continue

5. Create OAuth 2.0 Client ID:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth 2.0 Client ID"
   - Application type: **Web application**
   - Name: YouSearch
   - **Authorized redirect URIs**: Add **exactly** this:
     ```
     http://localhost:3000/auth
     ```
   - Click "Create"
   - Copy the Client ID and Client Secret

## Step 2: Update .env File

Your `.env` should have these values (replace with your actual credentials):

```env
GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-client-secret"
GOOGLE_REDIRECT_URI="http://localhost:3000/auth"
NEXT_PUBLIC_GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
```

## Step 3: Get OAuth Tokens

1. Make sure dev server is running:
   ```bash
   npm run dev
   ```

2. Visit: http://localhost:3000/auth

3. Click "Authorize with Google"

4. Sign in with your Google account

5. Grant permissions to access YouTube

6. Copy the tokens from the success page

7. Update `.env`:
   ```env
   YOUTUBE_ACCESS_TOKEN="ya29.a0..."
   YOUTUBE_REFRESH_TOKEN="1//0f..."
   ```

8. Restart dev server

## Troubleshooting

### Error: "invalid_grant" or "Bad Request"

**Cause**: Redirect URI mismatch or authorization code already used

**Solution**:
1. Double-check the redirect URI in Google Cloud Console is EXACTLY:
   ```
   http://localhost:3000/auth
   ```
   (no trailing slash, no extra parameters)

2. Clear your browser cookies/cache for Google accounts

3. Try the OAuth flow again (each authorization code can only be used once)

### Error: "redirect_uri_mismatch"

**Cause**: The redirect URI doesn't match what's registered

**Solution**:
- Verify Google Cloud Console has `http://localhost:3000/auth` in authorized redirect URIs
- Make sure there are no typos (http vs https, trailing slashes, etc.)

### Already have tokens but still getting errors?

If you already have valid tokens in your `.env` file, you don't need to visit `/auth` again. Just:
1. Restart your dev server
2. Go to http://localhost:3000
3. Click "Sync Videos"

## Current Token Status

Based on your `.env`, you already have tokens! They just need to be loaded:

✓ YOUTUBE_ACCESS_TOKEN is set
✓ YOUTUBE_REFRESH_TOKEN is set

**Just restart your dev server and try syncing!**
