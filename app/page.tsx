export default function Home() {
  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        fontFamily: "system-ui, sans-serif",
        gap: "1.5rem",
      }}
    >
      <h1 style={{ fontSize: "1.5rem", fontWeight: 600 }}>
        Slack &rarr; Spotify Bot Running
      </h1>
      <a
        href="/api/spotify/login"
        style={{
          padding: "0.75rem 1.5rem",
          background: "#1DB954",
          color: "white",
          borderRadius: "2rem",
          textDecoration: "none",
          fontWeight: 500,
        }}
      >
        Connect Spotify
      </a>
    </main>
  );
}
