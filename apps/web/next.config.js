/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build standalone (server.js + node_modules podados) para la imagen Docker de
  // producción — ver apps/web/Dockerfile. Sin impacto en `next dev`.
  output: 'standalone',
};

module.exports = nextConfig;
