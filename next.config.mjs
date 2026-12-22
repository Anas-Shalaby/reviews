/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ['better-sqlite3', 'exceljs'],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
