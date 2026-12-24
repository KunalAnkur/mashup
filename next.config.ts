import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

/**
 * True only when `@movmash/arcade-client` is linked to a checkout outside this app —
 * i.e. `link:../arcade/packages/client`, used while developing a game.
 *
 * Turbopack will not resolve outside its inferred root, so that setup needs the root
 * widened to the parent. Installed from the registry it is an ordinary folder inside
 * node_modules and the override would be wrong — on Vercel actively so, since the
 * parent directory there is not this monorepo.
 *
 * Detected rather than toggled by hand: this and the dependency line have to agree,
 * and a mismatch fails as "module not found", which does not name its cause.
 */
function arcadeIsLinkedOutside(): boolean {
  const pkg = path.join(__dirname, "node_modules", "@movmash", "arcade-client");
  try {
    // pnpm symlinks even a registry install (into `node_modules/.pnpm/…`), so being
    // a symlink proves nothing on its own — where it *lands* is the question.
    if (!fs.lstatSync(pkg).isSymbolicLink()) return false;

    // Both sides must be resolved before comparing. Resolving only the target is a
    // real bug on any machine where the project path itself contains a symlink —
    // macOS `/var` -> `/private/var`, a symlinked home, a container mount — because
    // the prefixes then never match and a registry install looks "linked outside".
    const here = fs.realpathSync(__dirname);
    return !fs.realpathSync(pkg).startsWith(path.join(here, path.sep));
  } catch {
    // Not installed yet, or no node_modules — nothing to widen the root for.
    return false;
  }
}

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },

  /**
   * Arcade's published output is already compiled, but it still carries "use client"
   * directives and imports its games' i18n JSON, so it goes through the same pipeline
   * as the rest of the app.
   *
   * One entry, and it stays one entry: individual games are resolved inside
   * arcade-client by relative path, so adding a game never touches this file.
   */
  transpilePackages: ["@movmash/arcade-client"],

  // Applied only when arcade is linked to a sibling checkout — see above. With a
  // registry install this is absent, which is what Vercel needs.
  ...(arcadeIsLinkedOutside()
    ? { turbopack: { root: path.join(__dirname, "..") } }
    : {}),

  /*
   * The note below is kept because it explains the trade-off. `turbopack.root` is now
   * applied conditionally rather than deleted:
   * would follow the symlink into the sibling `arcade/` repo. Removed with the move to
   * the registry: arcade is now an ordinary package inside node_modules, and on Vercel
   * the parent directory is not this monorepo, so the override would be wrong there.
   *
   * If you switch a local checkout back to `link:` for arcade development, you need it
   * again — see ACTIVITIES_DEPLOYMENT_PLAN.md.
   */

  /*  experimental: {
    serverActions: {
      bodySizeLimit: "100MB",
    },
  }, */
  images: {
    /**
     * An optimized image is re-validated by the browser as often as its source says to, and
     * Next's floor for that is a minute. Files under /public answer `max-age=0`, so the
     * optimizer passed that on and every <Image> came back to the CDN on each page view.
     *
     * A week is safe for all of these: /public changes only on a deploy, and the remote hosts
     * below serve fixed URLs.
     */
    minimumCacheTTL: 604800,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.pixabay.com",
      },
      {
        protocol: "https",
        hostname: "img.freepik.com",
      },
      {
        protocol: "https",
        hostname: "png.pngtree.com",
      },
      {
        protocol: "https",
        hostname: "pngtree.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "asset.movmash.com",
      },
    ],
  },

  /**
   * Next serves everything under /public with `Cache-Control: public, max-age=0,
   * must-revalidate`, so the browser re-asks for each of these on every page view. They are
   * referenced from <head> and from constants/assets.ts, which made them a per-page-view cost
   * for every visitor: in one 12h window on Vercel, /assets/logo-512.png accounted for 247
   * requests, /android-chrome-512x512.png for 200 and /favicon.ico for 173, against ~5,700 for
   * the whole app. The two PNGs are 276 KB each.
   *
   * /vad is in here for the same reason and a larger one: it is a vendored copy of the voice
   * activity detection runtime, an 11 MB .wasm and a 2.2 MB model, which change only when that
   * library is upgraded.
   *
   * A week of freshness with a month of stale-while-revalidate: new artwork ships on a deploy
   * and reaches everyone within a week. /_next/static is left alone — Next already sends
   * `immutable` there, because those filenames carry a content hash.
   */
  /**
   * While Our space is switched off (NEXT_PUBLIC_OUR_SPACE_ENABLED, see constants/common.ts),
   * its URLs go to a path that can't exist (App Router never routes `_` folders), so the router
   * answers a real 404. notFound() in the page can't do that here: AuthGuard reads search
   * params outside a Suspense boundary, so every page renders in the browser after a 200.
   */
  async rewrites() {
    if (process.env.NEXT_PUBLIC_OUR_SPACE_ENABLED === "true") return [];
    return {
      beforeFiles: [
        { source: "/our-space", destination: "/_our-space-off" },
        { source: "/our-space/:path*", destination: "/_our-space-off" },
        { source: "/link", destination: "/_our-space-off" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },

  async headers() {
    const cache = [
      {
        key: "Cache-Control",
        value: "public, max-age=604800, stale-while-revalidate=2592000",
      },
    ];

    return [
      {
        source:
          "/:icon(favicon.ico|favicon-16x16.png|favicon-32x32.png|apple-touch-icon.png|android-chrome-192x192.png|android-chrome-512x512.png)",
        headers: cache,
      },
      { source: "/assets/:path*", headers: cache },
      { source: "/vad/:path*", headers: cache },
    ];
  },
};

export default nextConfig;
