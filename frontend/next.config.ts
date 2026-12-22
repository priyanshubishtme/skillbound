import type { NextConfig } from "next";

const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const publishing = process.env.STATIC_SITE === "1";
const config: NextConfig = {
  ...(publishing ? {output:"export" as const} : {}),
  distDir: process.env.STUDIO_DIST || ".next",
  ...(publishing ? {} : {experimental:{proxyTimeout:120000}}),
  turbopack: {root: process.cwd()},
  poweredByHeader: false,
  devIndicators: false,
  images: { unoptimized: true },
  ...(publishing ? {} : { async rewrites() {
    return [{ source: "/api/:path*", destination: "http://127.0.0.1:"+(process.env.STUDIO_API_PORT||"8123")+"/api/:path*" }];
  },
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    if (process.env.NODE_ENV === "production") {
      headers.push({ key: "Content-Security-Policy", value: policy });
    }
    return [{ source: "/:path*", headers }];
  }}),
};

export default config;
