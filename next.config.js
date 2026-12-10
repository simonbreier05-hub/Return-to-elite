/** @type {import('next').NextConfig} */
const nextConfig = {
  // Prisma needs to stay external in server bundles
  serverExternalPackages: ["@prisma/client", "prisma"],
  // T1: gemeinsame Verträge (packages/shared) liegen als TypeScript-Quelle vor
  transpilePackages: ["@stayclean/shared"],
  async redirects() {
    // Der alte Planer ist entfernt: Zuteilen und Anpassen gibt es nur noch im Grundriss.
    return [{ source: "/supervisor/planning", destination: "/floor-plan", permanent: false }];
  },
};

module.exports = nextConfig;
