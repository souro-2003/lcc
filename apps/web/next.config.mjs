/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  compress: true,
  images: { unoptimized: true },
  // Images uploaded in admin are shown at /media/... by src/app/media/[id]/route.ts
  // Room for image uploads from the admin panel (the API takes up to 15 MB and compresses each image)
  experimental: { serverActions: { bodySizeLimit: "16mb" } },
};
export default nextConfig;
