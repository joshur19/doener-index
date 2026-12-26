import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

const title = "Der Dönerpreis-Index 📈"
const description = "Erkunde Deutschlands Dönerpreise in einer interaktiven Karte!"

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, locale: "de_DE", type: "website" },
}

export const viewport: Viewport = {
  themeColor: "#f3f4f6",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="de">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
