/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Disable double rendering in development
  transpilePackages: ['reown'],
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
      crypto: require.resolve('crypto-browserify'),
    };

    return config;
  },
};

module.exports = nextConfig;
