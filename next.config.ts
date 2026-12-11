import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
      { source: '/admin/:path*', destination: 'https://chunki-chip-operations.onrender.com/admin/:path*', permanent: false },
    ];
  },
};

export default nextConfig;
