export async function getAccessToken(): Promise<string> {
  const clientId = process.env.SPOTIFY_CLIENT_ID!;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET!;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN!;

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization:
        "Basic " +
        Buffer.from(`${clientId}:${clientSecret}`).toString("base64"),
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Spotify token refresh failed: ${res.status} ${text}`);
  }

  const data = await res.json();
  return data.access_token;
}

export async function searchTrack(
  artist: string | null,
  track: string | null,
  fallbackQuery: string
): Promise<{ uri: string; name: string; artist: string } | null> {
  const token = await getAccessToken();

  const query =
    artist && track
      ? `track:${track} artist:${artist}`
      : fallbackQuery;

  const url = `https://api.spotify.com/v1/search?type=track&limit=5&q=${encodeURIComponent(query)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    console.error("Spotify search error:", res.status, await res.text());
    return null;
  }

  const data = await res.json();
  const items = data.tracks?.items;
  if (!items || items.length === 0) {
    // If structured query failed, try fallback
    if (artist && track) {
      return searchTrack(null, null, fallbackQuery);
    }
    return null;
  }

  const best = items[0];
  return {
    uri: best.uri,
    name: best.name,
    artist: best.artists[0]?.name ?? "Unknown",
  };
}

export async function addTrackToPlaylist(trackUri: string): Promise<boolean> {
  const token = await getAccessToken();
  const playlistId = process.env.SPOTIFY_PLAYLIST_ID!;

  const res = await fetch(
    `https://api.spotify.com/v1/playlists/${playlistId}/tracks`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ uris: [trackUri] }),
    }
  );

  if (!res.ok) {
    console.error(
      "Spotify add track error:",
      res.status,
      await res.text()
    );
    return false;
  }

  return true;
}
