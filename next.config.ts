import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    imgOptConcurrency: 1,
    imgOptOperationCache: false,
    imgOptMaxInputPixels: 16_000_000,
    imgOptSequentialRead: true,
    imgOptTimeoutInSeconds: 10,
  },
  images: {
    remotePatterns: [{
      protocol: 'https',
      hostname: 'items-images-production.s3.us-west-2.amazonaws.com',
      pathname: '/files/*/original.*',
      search: '',
    }],
    maximumRedirects: 0,
  },
  async redirects() {
    return [
      // Keep old seasonal links useful while Thanksgiving preorders are closed.
      { source: '/thanksgiving', destination: '/holiday-platters', permanent: false },
      { source: '/admin/:path*', destination: 'https://chunki-chip-operations.onrender.com/admin/:path*', permanent: false },
    ];
  },
};

export default nextConfig;
