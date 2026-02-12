# Slack → YouTube → Spotify Playlist Bot (Vercel Deployment)

## 🎯 Goal

Build a Next.js (TypeScript) app deployable to **Vercel** that listens
to a specific Slack channel.\
When someone pastes a YouTube link, the app:

1.  Fetches the YouTube video title via YouTube Data API (`videos.list`)
2.  Cleans/parses the title into a reasonable "artist + track" query
3.  Searches Spotify for the best match
4.  Adds the track to a specific Spotify playlist
5.  Optionally replies in Slack with:
    -   ✅ "Added: ..."
    -   ⚠️ "Couldn't find a match"

------------------------------------------------------------------------

# 🏗 Tech Stack & Constraints

-   Next.js 14+ (App Router)
-   TypeScript
-   Deployed on Vercel
-   Slack Events API (NOT Socket Mode)
-   Spotify Authorization Code Flow (with refresh token)
-   YouTube Data API v3
-   Stateless serverless functions

------------------------------------------------------------------------

# 📁 Required API Routes

## 1️⃣ `POST /api/slack/events`

Slack event receiver.

Responsibilities: - Verify Slack request signature - Handle Slack URL
verification - Process message events - Extract YouTube link - Trigger
Spotify add

------------------------------------------------------------------------

## 2️⃣ `GET /api/spotify/login`

Redirects user to Spotify authorization screen.

Scopes required:

    playlist-modify-public
    playlist-modify-private

------------------------------------------------------------------------

## 3️⃣ `GET /api/spotify/callback`

Handles Spotify OAuth callback.

Responsibilities: - Exchange code for access + refresh token - Display
refresh token (only in development) - In production: log minimal info

------------------------------------------------------------------------

# 🔐 Environment Variables

Set these in Vercel:

    SLACK_SIGNING_SECRET=
    SLACK_BOT_TOKEN=
    SLACK_CHANNEL_ID=
    YOUTUBE_API_KEY=
    SPOTIFY_CLIENT_ID=
    SPOTIFY_CLIENT_SECRET=
    SPOTIFY_REDIRECT_URI=
    SPOTIFY_REFRESH_TOKEN=
    SPOTIFY_PLAYLIST_ID=
    SLACK_POST_CONFIRMATION=true

------------------------------------------------------------------------

# 🔎 Slack Requirements

## Event Subscription

Subscribe to:

    message.channels

Bot scopes:

    channels:history
    channels:read
    chat:write

------------------------------------------------------------------------

## Request Verification

Verify Slack signature:

1.  Base string:

```{=html}
<!-- -->
```
    v0:{timestamp}:{raw_body}

2.  HMAC SHA256 using `SLACK_SIGNING_SECRET`
3.  Compare to `x-slack-signature`
4.  Reject if timestamp \> 5 minutes old

------------------------------------------------------------------------

## URL Verification

If payload contains:

``` json
{
  "type": "url_verification",
  "challenge": "abc"
}
```

Return:

``` json
{
  "challenge": "abc"
}
```

------------------------------------------------------------------------

## Event Handling Rules

Process only when:

-   `event.type === "message"`
-   No `subtype`
-   No `bot_id`
-   `event.channel === SLACK_CHANNEL_ID`

Ignore everything else.

------------------------------------------------------------------------

## Idempotency Handling

Slack may retry events.

Implement: - Check for `X-Slack-Retry-Num` header → ignore if present -
Maintain in-memory Map of `event_id` with short TTL

------------------------------------------------------------------------

# 🎥 YouTube Integration

## Extract Video ID From URLs

Support:

-   `youtube.com/watch?v=`
-   `youtu.be/`
-   `youtube.com/shorts/`
-   `youtube.com/live/`

------------------------------------------------------------------------

## Fetch Video Metadata

Call:

    GET https://www.googleapis.com/youtube/v3/videos
      ?part=snippet
      &id={videoId}
      &key={YOUTUBE_API_KEY}

Extract: - `snippet.title`

------------------------------------------------------------------------

## Clean Title Heuristics

Remove:

-   (Official Video)
-   (Lyrics)
-   \[HD\]
-   Official Music Video
-   Audio
-   Emojis
-   Extra brackets

If title contains `" - "`:

Split into:

    artist - track

Else: Search Spotify using full cleaned title.

------------------------------------------------------------------------

# 🎵 Spotify Integration

## OAuth Flow

1.  `/api/spotify/login` → Redirect to:

```{=html}
<!-- -->
```
    https://accounts.spotify.com/authorize

2.  `/api/spotify/callback`
    -   Exchange code for tokens
    -   Capture refresh token
    -   Store manually in env var

------------------------------------------------------------------------

## Runtime Token Refresh

Use refresh token to obtain access token:

    POST https://accounts.spotify.com/api/token

------------------------------------------------------------------------

## Search Track

    GET https://api.spotify.com/v1/search
      ?type=track
      &limit=5
      &q=track:{track} artist:{artist}

Fallback: Search full cleaned title.

------------------------------------------------------------------------

## Add Track to Playlist

    POST https://api.spotify.com/v1/playlists/{playlist_id}/tracks

Body:

``` json
{
  "uris": ["spotify:track:TRACK_ID"]
}
```

------------------------------------------------------------------------

# 💬 Optional Slack Confirmation

If `SLACK_POST_CONFIRMATION=true`:

Call:

    chat.postMessage

Responses:

Success:

    ✅ Added: Artist — Track

Failure:

    ⚠️ No Spotify match for: {YouTube Title}

------------------------------------------------------------------------

# 🧠 Folder Structure Example

    /app
      /api
        /slack
          events/route.ts
        /spotify
          login/route.ts
          callback/route.ts
    /lib
      slack.ts
      spotify.ts
      youtube.ts
      utils.ts

------------------------------------------------------------------------

# 🧪 Acceptance Criteria

✅ Slack Event URL verification works\
✅ Pasting YouTube link adds track to Spotify playlist\
✅ Ignores messages in other channels\
✅ Ignores bot messages\
✅ Duplicate retries do not duplicate tracks

------------------------------------------------------------------------

# 🖥 Local Development

1.  Run Next.js locally
2.  Use ngrok to expose endpoint:

```{=html}
<!-- -->
```
    ngrok http 3000

3.  Set Slack Event URL to:

```{=html}
<!-- -->
```
    https://your-ngrok-url/api/slack/events

------------------------------------------------------------------------

# 🚀 Deployment

1.  Push to GitHub
2.  Connect repo to Vercel
3.  Set environment variables
4.  Update Slack Event URL to:

```{=html}
<!-- -->
```
    https://your-app.vercel.app/api/slack/events

------------------------------------------------------------------------

# 📌 Homepage

Add a simple `GET /` page:

-   "Slack → Spotify Bot Running"
-   Button: "Connect Spotify" → `/api/spotify/login`

------------------------------------------------------------------------

# 🎯 Final Expected Behavior

Slack channel\
→ User pastes YouTube link\
→ Vercel receives event\
→ YouTube API fetches metadata\
→ Spotify search finds best match\
→ Track added to playlist\
→ Office playlist updates live

------------------------------------------------------------------------

End of specification.
