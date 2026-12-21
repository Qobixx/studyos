import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Suspense } from "react"
import { ThemeProvider } from "next-themes"
import { AppShell } from "@/components/layout/app-shell"
import "katex/dist/katex.min.css"
import "./globals.css"

// iOS shows these while the home-screen app starts. [width, height, pixel ratio] in device pixels.
const SPLASH_SIZES: [number, number, number][] = [
  [1320, 2868, 3], [1206, 2622, 3], [1290, 2796, 3], [1179, 2556, 3], [1284, 2778, 3], [1170, 2532, 3],
  [1080, 2340, 3], [1125, 2436, 3], [1242, 2688, 3], [828, 1792, 2], [1242, 2208, 3], [750, 1334, 2], [640, 1136, 2],
]
const SPLASH_SCREENS = SPLASH_SIZES.map(([w, h, r]) => ({
  url: `/splash/${w}x${h}.png`,
  media: `(device-width: ${w / r}px) and (device-height: ${h / r}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
}))

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "StudyOS",
  description: "Dein Betriebssystem für das Informatikstudium",
  applicationName: "StudyOS",
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    title: "StudyOS",
    statusBarStyle: "black-translucent",
    startupImage: SPLASH_SCREENS,
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = { themeColor: "#0b0d12", viewportFit: "cover" }

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="h-full">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
          <Suspense>
            <AppShell>{children}</AppShell>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  )
}
