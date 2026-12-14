import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";
import createNextIntlPlugin from "next-intl/plugin";
import { vivaciSiteBeforeFileRewrites } from "./lib/vivaci-site-rewrites";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const contentAdminRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(contentAdminRoot, "..");

const securityHeaders = [
  { key: "Content-Security-Policy", value: "base-uri 'self'; frame-ancestors 'none'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: repoRoot,
  outputFileTracingIncludes: {
    "/kampanjer/*": ["./public/partials/vivaci-bottom-cta.html"],
    "/api/treatment-pages": [
      "./content/treatment-pages/**/*",
      "./content-admin/content/treatment-pages/**/*",
      "./content-admin/public/content/treatment-pages/**/*",
    ],
    "/api/treatment-pages/[category]/[slug]": [
      "./content/treatment-pages/**/*",
      "./content-admin/content/treatment-pages/**/*",
      "./content-admin/public/content/treatment-pages/**/*",
    ],
    "/api/site-page": [
      "./content-admin/public/js/**/*",
      "./content-admin/public/content/**/*.json",
      "./content-admin/public/treatment-page.html",
      "./content-admin/public/content/treatment-pages/**/*",
      "./content-admin/public/content/locales/en/treatment-pages/**/*",
      "./content-admin/public/content/locales/en/replacements.json",
    ],
    "/api/site-shell/[...segments]": [
      "./content-admin/public/js/**/*",
      "./content-admin/public/**/*.html",
      "./content-admin/public/content/**/*.json",
    ],
    "/admin/treatment-pages": [
      "./content/treatment-pages/**/*",
      "./content-admin/content/treatment-pages/**/*",
      "./content-admin/public/content/treatment-pages/**/*",
    ],
    "/api/course-applications": ["./content-admin/public/content/utbildning/**/*", "./content/utbildning/**/*"],
    "/api/utbildning": [
      "./content/utbildning/**/*",
      "./content-admin/content/utbildning/**/*",
      "./content-admin/public/content/utbildning/**/*",
    ],
    "/api/utbildning/[slug]": [
      "./content/utbildning/**/*",
      "./content-admin/content/utbildning/**/*",
      "./content-admin/public/content/utbildning/**/*",
    ],
    "/api/nyheter": [
      "./content/nyheter/**/*",
      "./content-admin/content/nyheter/**/*",
      "./content-admin/public/content/nyheter/**/*",
    ],
    "/api/nyheter/[slug]": [
      "./content/nyheter/**/*",
      "./content-admin/content/nyheter/**/*",
      "./content-admin/public/content/nyheter/**/*",
    ],
    "/api/legal": ["./content/legal/**/*", "./content-admin/content/legal/**/*"],
    "/api/legal/[slug]": ["./content/legal/**/*", "./content-admin/content/legal/**/*"],
    "/admin/juridik": ["./content/legal/**/*", "./content-admin/content/legal/**/*"],
    "/api/site-assets/[...path]": [
      "./content-admin/public/images/**/*",
      "./public/images/**/*",
    ],
    "/api/site-images": [
      "./content-admin/public/images/**/*",
      "./public/images/**/*",
    ],
    "/api/site-assets/upload": [
      "./content-admin/public/images/**/*",
      "./public/images/**/*",
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      {
        source: "/content-admin",
        destination: "/admin/treatment-pages",
        permanent: false,
      },
      {
        source: "/content-admin/",
        destination: "/admin/treatment-pages",
        permanent: false,
      },
      {
        source: "/en/content-admin",
        destination: "/admin/treatment-pages",
        permanent: false,
      },
      {
        source: "/en/content-admin/",
        destination: "/admin/treatment-pages",
        permanent: false,
      },
      {
        source: "/treatment-pages",
        destination: "/admin/treatment-pages",
        permanent: false,
      },
      {
        source: "/treatment-pages/",
        destination: "/admin/treatment-pages",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: vivaciSiteBeforeFileRewrites,
    };
  },
};

export default withNextIntl(nextConfig);
