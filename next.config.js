/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  // Removed static export so we can use API routes + Postgres
};

module.exports = nextConfig;
