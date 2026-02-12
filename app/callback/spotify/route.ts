// This route exists to match the Spotify redirect URI registered at
// http://127.0.0.1:8888/callback/spotify
// It reuses the same logic as /api/spotify/callback.
export { GET } from "@/app/api/spotify/callback/route";
