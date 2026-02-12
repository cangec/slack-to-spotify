const NOISE_PATTERNS = [
  /\(official\s*(music\s*)?video\)/gi,
  /\(official\s*audio\)/gi,
  /\(lyrics?\)/gi,
  /\(lyric\s*video\)/gi,
  /\(visuali[sz]er\)/gi,
  /\(audio\)/gi,
  /\(live\)/gi,
  /\[official\s*(music\s*)?video\]/gi,
  /\[lyrics?\]/gi,
  /\[hd\]/gi,
  /\[hq\]/gi,
  /\[4k\]/gi,
  /official\s*music\s*video/gi,
  /official\s*video/gi,
  /official\s*audio/gi,
  /music\s*video/gi,
  /lyric\s*video/gi,
  /\(feat\.?[^)]*\)/gi,
  /\(ft\.?[^)]*\)/gi,
  /\[[^\]]*\]/g, // remaining brackets
  /\([^)]*\)/g, // remaining parentheses
];

const EMOJI_REGEX =
  /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{200D}\u{20E3}]/gu;

export function cleanYouTubeTitle(title: string): string {
  let cleaned = title;

  for (const pattern of NOISE_PATTERNS) {
    cleaned = cleaned.replace(pattern, "");
  }

  cleaned = cleaned.replace(EMOJI_REGEX, "");
  cleaned = cleaned.replace(/\s{2,}/g, " ").trim();

  return cleaned;
}

export function parseArtistAndTrack(
  cleanedTitle: string
): { artist: string; track: string } | { query: string } {
  if (cleanedTitle.includes(" - ")) {
    const [artist, ...rest] = cleanedTitle.split(" - ");
    return {
      artist: artist.trim(),
      track: rest.join(" - ").trim(),
    };
  }

  return { query: cleanedTitle };
}
