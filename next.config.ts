import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  // Hide the "N" badge Next.js shows in the corner while developing
  devIndicators: false,
  // "preview" or "production" on Vercel, empty elsewhere; opens ELA to students on preview only (lib/ela/access.ts)
  env: { NEXT_PUBLIC_DEPLOY_ENV: process.env.VERCEL_ENV ?? '' },
  // This project's own folder is the root (a stray package-lock.json in the home folder confused Next.js)
  turbopack: { root: __dirname },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  async redirects() {
    // Old links to a standalone pricing page
    return [{ source: '/pricing', destination: '/profile#plans', permanent: false }];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          // Camera (Scan Homework) and microphone (live sessions) only for this site's own pages
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
