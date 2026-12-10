/// <reference types="vitest/config" />
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { allFeatures } from "./src/features/allFeatures";
import { llmsTxtOf } from "./src/platform/agent/llmsTxtOf";
import { siteTools } from "./src/platform/agent/siteTools";
import { Site } from "./src/platform/content/Site";
import { fillStills } from "./src/platform/page/fillStills";
import { formerAddresses } from "./src/platform/page/formerAddresses";
import { renderDocument } from "./src/platform/page/renderDocument";
import { renderRedirect } from "./src/platform/page/renderRedirect";
import { stillsOf } from "./src/platform/plugin/stillsOf";
import { toolsOf } from "./src/platform/plugin/toolsOf";

const CONTENT = "content";
const ORIGIN = "https://david-rodenas.com";
const VIRTUAL_SITE = "virtual:site";

function sourcesIn(directory: string): { file: string; markdown: string }[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourcesIn(path);
    if (!entry.name.endsWith(".md")) return [];
    return [{ file: relative(CONTENT, path), markdown: readFileSync(path, "utf8") }];
  });
}

function readSite(): Site {
  return new Site(sourcesIn(CONTENT));
}

const PUBLIC = "public";
const stills = stillsOf(allFeatures);

/**
 * The document, with each program's place already holding its still. A still
 * reads the data the browser will later fetch, from where it will be served.
 */
function render(built: Site, page: Parameters<typeof renderDocument>[1], assets: Parameters<typeof renderDocument>[2]): string {
  const read = (path: string) => readFileSync(join(PUBLIC, path), "utf8");
  return fillStills(renderDocument(built, page, assets), (name, dials, source) => stills[name]?.(read, dials, source));
}

/**
 * One HTML file per markdown file, written at build time.
 *
 * The whole site is a pure function of `content/`, so the plugin only has to
 * decide when to call it: on every request in dev, and once per page in build.
 */
function site(): Plugin {
  return {
    name: "site",

    // The browser gets the same markdown the build saw, so the shell there
    // answers `ls` and `cat` from the very content the pages were made of.
    resolveId(id) {
      return id === VIRTUAL_SITE ? `\0${VIRTUAL_SITE}` : null;
    },
    load(id) {
      if (id !== `\0${VIRTUAL_SITE}`) return null;
      return `export const sources = ${JSON.stringify(sourcesIn(CONTENT))};`;
    },

    configureServer(server) {
      server.watcher.add(CONTENT);
      // Anything happening under `content/` counts: a change, a new file, a
      // removed one, a new section. The watcher reports paths relative to the
      // root, so the test is for `content/` and not `/content/` — the leading
      // slash was the whole reason nothing had ever invalidated, and a new
      // page was served while the shell still said `cd: no such directory`.
      server.watcher.on("all", (_event, path) => {
        if (!path.includes(`${CONTENT}/`)) return;
        const cached = server.moduleGraph.getModuleById(`\0${VIRTUAL_SITE}`);
        if (cached) server.moduleGraph.invalidateModule(cached);
        server.ws.send({ type: "full-reload" });
      });
      server.middlewares.use((request, response, next) => {
        const route = (request.url ?? "/").split("?")[0] ?? "/";
        if (route === "/llms.txt") {
          response.setHeader("Content-Type", "text/plain; charset=utf-8");
          return response.end(llmsTxtOf(readSite(), [...siteTools, ...toolsOf(allFeatures)], ORIGIN));
        }
        const withSlash = route.endsWith("/") ? route : `${route}/`;
        const page = readSite().at(withSlash);
        const moved = formerAddresses(readSite()).find(({ from }) => from === withSlash);
        // A link's address answers with its page; the dev server sends the reader there, as the built redirect will.
        if (moved && page?.route !== withSlash) {
          response.statusCode = 302;
          response.setHeader("Location", moved.to);
          return response.end();
        }
        if (!page) return next();

        const html = render(readSite(), page, {
          origin: ORIGIN,
          stylesheet: "/src/styles.css",
          script: "/src/main.ts",
        });
        server.transformIndexHtml(withSlash, html).then((transformed) => {
          response.setHeader("Content-Type", "text/html");
          response.end(transformed);
        }, next);
      });
    },

    // The entry is bundled first; only then are the asset names known.
    generateBundle(_options, bundle) {
      const entry = Object.values(bundle).find((file) => file.type === "chunk" && file.isEntry);
      const stylesheet = Object.keys(bundle).find((name) => name.endsWith(".css"));
      const assets = {
        origin: ORIGIN,
        script: entry ? `/${entry.fileName}` : undefined,
        stylesheet: stylesheet ? `/${stylesheet}` : undefined,
      };

      const built = readSite();
      for (const page of built.pages) {
        this.emitFile({
          type: "asset",
          fileName: `${page.route.slice(1)}index.html`,
          source: render(built, page, assets),
        });
      }

      // A page that moved leaves its new address behind at the old one.
      for (const { from, to } of formerAddresses(built)) {
        this.emitFile({ type: "asset", fileName: `${from.slice(1)}index.html`, source: renderRedirect(to, ORIGIN) });
      }

      // GitHub Pages serves this for anything it cannot find.
      const home = built.at("/");
      if (home) {
        this.emitFile({ type: "asset", fileName: "404.html", source: render(built, home, assets) });
      }

      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: sitemapOf(built.pages.map((page) => page.route)),
      });
      // For an agent with no browser: every page, and the tools one in a browser would be offered.
      this.emitFile({
        type: "asset",
        fileName: "llms.txt",
        source: llmsTxtOf(built, [...siteTools, ...toolsOf(allFeatures)], ORIGIN),
      });
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`,
      });
    },
  };
}

function sitemapOf(routes: readonly string[]): string {
  const urls = routes.map((route) => `  <url><loc>${ORIGIN}${route}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export default defineConfig({
  plugins: [site()],
  // The port the tools look for the site on. Vite's own, 5173, was another
  // project's; and a port already taken is said, not swapped for the next one
  // free, where the tools would find someone else's server, or none.
  server: { port: 5180, strictPort: true },
  build: {
    outDir: "dist",
    rollupOptions: { input: "src/main.ts" },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Line coverage, for the architecture page's view of the tests: `npm run coverage` writes the summary it reads.
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/**/*.d.ts"],
      reporter: ["text-summary", "json-summary", "json"],
      reportsDirectory: "coverage",
    },
  },
});
