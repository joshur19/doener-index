/** @type {import('next').NextConfig} */
const nextConfig = {
  // Plain HTML/CSS/JS in out/, so any static host (GitHub Pages) can serve it.
  output: "export",
  // GitHub project pages live under /<repo>. The deploy workflow sets this;
  // locally and on a root domain it stays empty.
  basePath: process.env.PAGES_BASE_PATH || "",
  images: {
    unoptimized: true,
  },
  eslint: {
    // No ESLint config in this project yet.
    ignoreDuringBuilds: true,
  },
  devIndicators: false,
}

export default nextConfig
