import type { NextConfig } from 'next';

// Static export: the whole site is pre-rendered to plain HTML/CSS/JS in `out/`,
// so it can be served from any CDN edge (Vercel, Cloudflare Pages, Netlify, S3+CloudFront)
// and scales to heavy traffic without a running Node server.
const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  // PREVIEW=1 builds with relative asset paths so the export can be opened from any sub-folder (used for the hosted preview).
  ...(process.env.PREVIEW ? { assetPrefix: '.' } : {}),
};

export default nextConfig;
