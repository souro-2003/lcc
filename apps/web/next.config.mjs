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
  // Room for image uploads from the admin panel (the API limits each image to 5 MB)
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};
export default nextConfig;
