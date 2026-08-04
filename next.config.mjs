/** @type {import('next').NextConfig} */
const nextConfig = {
  // Roadmap probes read capability source files that are not imported by the
  // /about/roadmap route. Without this, Vercel NFT omits them from the
  // serverless bundle and every capability falsely resolves to "planned".
  experimental: {
    outputFileTracingIncludes: {
      "/about/roadmap": [
        "./lib/**/*",
        "./app/**/*",
        "./components/**/*",
        "./prisma/migrations/**/*",
        "./scripts/**/*",
        "./middleware.ts",
      ],
    },
  },
};

export default nextConfig;
