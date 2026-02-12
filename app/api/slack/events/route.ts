import { NextRequest, NextResponse } from "next/server";
import { verifySlackSignature, postSlackMessage } from "@/lib/slack";
import { extractYouTubeVideoId, fetchVideoTitle } from "@/lib/youtube";
import { searchTrack, addTrackToPlaylist } from "@/lib/spotify";
import { cleanYouTubeTitle, parseArtistAndTrack } from "@/lib/utils";

// In-memory dedup map: event_id -> timestamp
const processedEvents = new Map<string, number>();
const DEDUP_TTL_MS = 5 * 60 * 1000; // 5 minutes

function cleanupProcessedEvents() {
  const now = Date.now();
  for (const [key, ts] of processedEvents) {
    if (now - ts > DEDUP_TTL_MS) {
      processedEvents.delete(key);
    }
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  // Verify Slack signature
  const signingSecret = process.env.SLACK_SIGNING_SECRET;
  if (!signingSecret) {
    return NextResponse.json(
      { error: "Server misconfigured" },
      { status: 500 }
    );
  }

  const timestamp = req.headers.get("x-slack-request-timestamp") ?? "";
  const signature = req.headers.get("x-slack-signature") ?? "";

  if (!verifySlackSignature(signingSecret, timestamp, rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const body = JSON.parse(rawBody);

  // Handle URL verification challenge
  if (body.type === "url_verification") {
    return NextResponse.json({ challenge: body.challenge });
  }

  // Ignore retries
  const retryNum = req.headers.get("x-slack-retry-num");
  if (retryNum) {
    return NextResponse.json({ ok: true });
  }

  // Dedup by event_id
  const eventId = body.event_id;
  if (eventId) {
    cleanupProcessedEvents();
    if (processedEvents.has(eventId)) {
      return NextResponse.json({ ok: true });
    }
    processedEvents.set(eventId, Date.now());
  }

  const event = body.event;
  if (!event) {
    return NextResponse.json({ ok: true });
  }

  // Only process plain messages (no subtype, no bot, correct channel)
  if (
    event.type !== "message" ||
    event.subtype ||
    event.bot_id ||
    event.channel !== process.env.SLACK_CHANNEL_ID
  ) {
    return NextResponse.json({ ok: true });
  }

  const text: string = event.text ?? "";
  const videoId = extractYouTubeVideoId(text);
  if (!videoId) {
    return NextResponse.json({ ok: true });
  }

  // Process: YouTube -> Spotify
  try {
    const title = await fetchVideoTitle(videoId);
    if (!title) {
      console.error("Could not fetch YouTube title for", videoId);
      return NextResponse.json({ ok: true });
    }

    const cleaned = cleanYouTubeTitle(title);
    const parsed = parseArtistAndTrack(cleaned);

    let artist: string | null = null;
    let track: string | null = null;
    let fallbackQuery = cleaned;

    if ("artist" in parsed) {
      artist = parsed.artist;
      track = parsed.track;
    }

    const result = await searchTrack(artist, track, fallbackQuery);

    if (result) {
      const added = await addTrackToPlaylist(result.uri);

      if (
        added &&
        process.env.SLACK_POST_CONFIRMATION === "true"
      ) {
        await postSlackMessage(
          event.channel,
          `Added: ${result.artist} \u2014 ${result.name}`
        );
      }
    } else {
      if (process.env.SLACK_POST_CONFIRMATION === "true") {
        await postSlackMessage(
          event.channel,
          `No Spotify match for: ${title}`
        );
      }
    }
  } catch (err) {
    console.error("Error processing YouTube link:", err);
  }

  return NextResponse.json({ ok: true });
}
