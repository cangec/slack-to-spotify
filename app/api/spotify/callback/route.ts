import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  if (!code) {
    return NextResponse.json(
      { error: "No authorization code provided" },
      { status: 400 }
    );
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID!;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET!;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI!;

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization:
        "Basic " +
        Buffer.from(`${clientId}:${clientSecret}`).toString("base64"),
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    return NextResponse.json(
      { error: "Token exchange failed", details: text },
      { status: 500 }
    );
  }

  const data = await res.json();

  if (process.env.NODE_ENV === "development") {
    return new NextResponse(
      `<html>
        <body style="font-family: monospace; padding: 2rem;">
          <h2>Spotify Connected</h2>
          <p><strong>Refresh Token:</strong></p>
          <pre style="background: #f0f0f0; padding: 1rem; word-break: break-all;">${data.refresh_token}</pre>
          <p>Copy this refresh token and set it as <code>SPOTIFY_REFRESH_TOKEN</code> in your environment variables.</p>
        </body>
      </html>`,
      {
        headers: { "Content-Type": "text/html" },
      }
    );
  }

  return NextResponse.json({
    message: "Spotify connected successfully",
    hasRefreshToken: !!data.refresh_token,
  });
}
