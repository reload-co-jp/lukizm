/** @type {import('next').NextConfig} */

const basePath = process.env.NODE_ENV === "production" ? "/lukizm" : ""

const nextConfig = {
  output: "export",
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
}

export default nextConfig
