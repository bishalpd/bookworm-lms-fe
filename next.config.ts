import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  distDir:
    process.env.BOOKWORM_TEST_SERVER === "1" ? ".next-playwright" : ".next",
};
export default config;
