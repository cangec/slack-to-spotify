const YOUTUBE_URL_PATTERNS = [
  /(?:youtube\.com\/watch\?.*v=)([\w-]{11})/,
  /(?:youtu\.be\/)([\w-]{11})/,
  /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  /(?:youtube\.com\/live\/)([\w-]{11})/,
];

export function extractYouTubeVideoId(text: string): string | null {
  for (const pattern of YOUTUBE_URL_PATTERNS) {
    const match = text.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export async function fetchVideoTitle(
  videoId: string
): Promise<string | null> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) throw new Error("YOUTUBE_API_KEY not set");

  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${apiKey}`;
  const res = await fetch(url);

  if (!res.ok) {
    console.error("YouTube API error:", res.status, await res.text());
    return null;
  }

  const data = await res.json();
  if (!data.items || data.items.length === 0) return null;

  return data.items[0].snippet.title;
}
