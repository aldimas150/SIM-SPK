/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['172.20.10.4'],
  poweredByHeader: false,
  devIndicators: false,
  serverExternalPackages: ['pg', 'xlsx', 'bcryptjs'],
  turbopack: { root: process.cwd() },
};

export default nextConfig;

