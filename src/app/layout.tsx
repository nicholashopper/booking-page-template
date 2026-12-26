import type { Metadata, Viewport } from "next";
import { config } from "@/booking.config";
import { LookProvider } from "@/components/Look";
import { BASE_PATH } from "@/lib/site";
import { fontsUrl, type Theme, themes, themeStyle } from "@/themes/themes";
import "./globals.css";

const theme: Theme = themes[config.theme];

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: `Book ${config.meeting.title} with ${config.name}`, template: `%s | ${config.name}` },
  description: config.meeting.description,
  icons: theme.art.favicon ?? `${BASE_PATH}/icon.svg`,
};
export const viewport: Viewport = { themeColor: theme.colors.page };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-layout={theme.layout} style={themeStyle(theme)}>
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={fontsUrl(theme)} />
      </head>
      <body>
        {/* eslint-disable-next-line @next/next/no-img-element -- ready-sized art, nothing to optimise */}
        <img src={theme.art.scene} alt="" fetchPriority="high" className="scene" />
        <main className="stage">
          <LookProvider look={{ art: theme.art, days: theme.days }}>{children}</LookProvider>
        </main>
      </body>
    </html>
  );
}
