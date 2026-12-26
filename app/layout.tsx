import type React from "react"
import type { Metadata, Viewport } from "next"
import { Bagel_Fat_One, Figtree } from "next/font/google"
import "./globals.css"

const display = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-display" })
const body = Figtree({ subsets: ["latin"], variable: "--font-body" })

const title = "Der Dönerpreis-Index"
const description = "Was kostet ein Döner in Deutschland? 16 Städte auf einer interaktiven Karte."

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, locale: "de_DE", type: "website" },
}

export const viewport: Viewport = {
  themeColor: "#23101f",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="de" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  )
}
