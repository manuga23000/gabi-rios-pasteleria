import type { NextConfig } from "next";

// Exportación estática: se sube a Firebase Hosting (plan gratis), sin servidor.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
