import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Slack Spotify Bot",
  description: "Adds YouTube links from Slack to a Spotify playlist",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
