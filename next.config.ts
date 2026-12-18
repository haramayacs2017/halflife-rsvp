import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev({ remoteBindings: false });

const nextConfig: NextConfig = {};

export default nextConfig;
