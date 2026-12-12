/// <reference types="node" />
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import type { ReactElement } from "react";

import tokens from "@/styles/tokens.json";

import Root from "../../app/+html";

// react-dom ships no types here, and the app code never renders to a string.
const { renderToStaticMarkup } = jest.requireActual<{
  renderToStaticMarkup(element: ReactElement): string;
}>("react-dom/server");
const root = join(__dirname, "../../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const json = (path: string) =>
  existsSync(join(root, path)) ? JSON.parse(read(path)) : {};

function sources(directory: string): string[] {
  if (!existsSync(join(root, directory))) return [];
  return readdirSync(join(root, directory)).flatMap((name) => {
    const path = `${directory}/${name}`;
    if (name === "__tests__") return [];
    return statSync(join(root, path)).isDirectory() ? sources(path) : [path];
  });
}

const html = () => renderToStaticMarkup(<Root>content</Root>);

describe("installable web app", () => {
  it("declares a desktop-only mobile frame that fits the web viewport", () => {
    const markup = html();
    expect(markup).toMatch(/@media\s*\(min-width:\s*\d+px\)/);
    expect(markup).toMatch(/(?:max-)?width:\s*(?:41\d|42\d|430)px/);
    expect(markup).toMatch(/(?:max-)?height:\s*[^;}]*dvh/);
  });

  it("declares its identity and standalone display", () => {
    expect(json("public/manifest.json")).toMatchObject({
      name: expect.stringContaining("DistriLux"),
      short_name: "DistriLux",
      display: "standalone",
      start_url: "/",
      theme_color: tokens.colors.primary,
    });
  });

  it.each([192, 512])("ships a %i pixel icon", (size) => {
    const icon = (json("public/manifest.json").icons ?? []).find(
      (candidate: { sizes: string }) => candidate.sizes === `${size}x${size}`,
    );
    expect(icon).toMatchObject({ type: "image/png" });

    const image = readFileSync(join(root, "public", icon.src));
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([
      size,
      size,
    ]);
  });

  it.each([
    ["the manifest", 'rel="manifest" href="/manifest.json"'],
    ["the iPhone icon", 'rel="apple-touch-icon"'],
    ["iPhone standalone use", 'name="apple-mobile-web-app-capable"'],
    ["the safe area viewport", "viewport-fit=cover"],
    ["the theme color", `content="${tokens.colors.primary}"`],
  ])("declares %s in the document", (_case, tag) => {
    expect(html()).toContain(tag);
  });

  it("adds no script and registers no service worker", () => {
    expect(html()).not.toContain("<script");
    for (const path of [...sources("src"), ...sources("public")]) {
      if (path.endsWith(".png") || path.endsWith(".ttf")) continue;
      expect(read(path)).not.toMatch(/serviceWorker/);
    }
  });

  it("keeps every destination reachable after a reload on Vercel", () => {
    expect(json("vercel.json")).toMatchObject({
      buildCommand: "pnpm expo export -p web",
      outputDirectory: "dist",
      cleanUrls: true,
      rewrites: [{ source: "/(.*)", destination: "/" }],
    });
  });
});
