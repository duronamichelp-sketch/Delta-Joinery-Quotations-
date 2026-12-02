/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // Temporarily hide Joinery Drawings while keeping saved drawings available to restore later.
    return [
      { source: '/tools/joinery-drawings', destination: '/tools', permanent: false },
      { source: '/team/tools/joinery-drawings', destination: '/team/tools', permanent: false },
    ];
  },
};

module.exports = nextConfig;
