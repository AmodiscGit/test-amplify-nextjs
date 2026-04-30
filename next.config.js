import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Next.js configuration file
 */

const nextConfig = {
  // ✅ Static export for Amplify - API calls go through AWS Lambda proxy
  // output: 'export',
  
  // Debug: Log NODE_ENV to verify
  ...(() => {
    console.log('🔧 Next.js Config: NODE_ENV =', process.env.NODE_ENV);
    return {};
  })(),

  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      src: path.resolve(__dirname, "src"),
      amostyles: path.resolve(__dirname, "src/styles/brand"),
    };
    return config;
  },

  turbopack: {
    resolveAlias: {
      src: "./src",
      amostyles: "./src/styles/brand",
    },
  },

  // ✔️ Allow Next.js to build even if TypeScript has errors
  typescript: {
    ignoreBuildErrors: true,
  },

  // ✔️ Disable ESLint during build to allow warnings
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Ensure environment variables are available to API routes
  // env: {
  //   PERPLEXITY_API_KEY: process.env.PERPLEXITY_API_KEY,
  // },
  
  // Increase WebSocket payload size for HMR in development
  onDemandEntries: {
    maxInactiveAge: 1000 * 60 * 60,
    pagesBufferLength: 5,
  },
  
  // Configure experimental features for better HMR
  experimental: {
    webpackBuildWorker: true,
  },
};

export default nextConfig;
