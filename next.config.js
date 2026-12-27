/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // Static export for free Railway CDN hosting
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

module.exports = nextConfig;
