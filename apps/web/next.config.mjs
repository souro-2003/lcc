const api = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  compress: true,
  images: { unoptimized: true },
  // Images uploaded in admin are kept by the API and shown at /media/...
  async rewrites() {
    return [{ source: "/media/:id", destination: `${api}/public/media/:id` }];
  },
  // Room for image uploads from the admin panel (the API takes up to 15 MB and compresses each image)
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
};
export default nextConfig;
