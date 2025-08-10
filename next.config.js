/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Disable double rendering in development
  transpilePackages: ['reown'],
};

module.exports = nextConfig;
