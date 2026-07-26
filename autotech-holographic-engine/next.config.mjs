/**
 * Next.js configuration for the AutoTech Holographic Engine.
 *
 * - `transpilePackages` ensures the Three.js ecosystem (which ships untranspiled
 *   ESM) is processed by Next's compiler.
 * - GLSL shader files are handled inline as TypeScript template strings, so no
 *   custom webpack loader is required, keeping the Turbopack dev path fast.
 * - `reactStrictMode` is enabled; R3F is compatible with double-invocation.
 *
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    'three',
    '@react-three/fiber',
    '@react-three/drei',
    '@react-three/postprocessing',
    'postprocessing',
  ],
  experimental: {
    optimizePackageImports: ['@react-three/drei', 'framer-motion'],
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
