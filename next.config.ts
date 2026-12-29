import type { NextConfig } from "next";

import { headersSeguranca } from "./src/helpers/security-headers-helper";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: headersSeguranca(),
      },
    ];
  },
};

export default nextConfig;
