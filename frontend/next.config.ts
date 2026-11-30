import type { NextConfig } from 'next';
import { fileURLToPath } from 'node:url';

// STATIC_EXPORT=1 (npm run build:static) builds a plain HTML/JS folder (out/) for S3 + CloudFront.
// A static host cannot send response headers from Next, so they are set in the CDN instead (docs/DEPLOY.md).
const staticExport = process.env.STATIC_EXPORT === '1';

const nextConfig: NextConfig = {
  // distDir 'site' keeps the export away from out/ (the demo video pipeline writes out/video)
  ...(staticExport ? { output: 'export' as const, distDir: '../site', trailingSlash: false, images: { unoptimized: true } } : {}),
  // The shared code (lib/, data/) sits next to frontend/, so the bundler root is the repository.
  turbopack: { root: fileURLToPath(new URL('..', import.meta.url)) },
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // ssh2 and the AWS SDK only run on the server; never bundle them for the browser.
  serverExternalPackages: ['ssh2', '@aws-sdk/client-bedrock-runtime'],
  ...(staticExport ? {} : { async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  } }),
};

export default nextConfig;
