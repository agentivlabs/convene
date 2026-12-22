#!/usr/bin/env node
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

const demoDir = import.meta.dirname;
const distDir = NodePath.resolve(demoDir, "dist");
const inputHtmlPath = NodePath.resolve(distDir, "index.html");
const outputHtmlPath = NodePath.resolve(distDir, "Convene-workspace-light-providers-logo.html");

if (!NodeFS.existsSync(inputHtmlPath)) {
  console.error(`Missing built HTML at ${inputHtmlPath}. Run Vite build first.`);
  process.exit(1);
}

const assetsDir = NodePath.resolve(distDir, "assets");
if (NodeFS.existsSync(assetsDir)) {
  const assetFiles = NodeFS.readdirSync(assetsDir);
  const jsFiles = assetFiles.filter((file) => file.endsWith(".js") || file.endsWith(".mjs"));
  if (jsFiles.length !== 1) {
    console.error(
      `Expected exactly 1 JS bundle in ${assetsDir} for file:// compatibility, found ${jsFiles.length}: ${jsFiles.join(", ")}`,
    );
    process.exit(1);
  }
  const unexpectedFiles = assetFiles.filter(
    (file) => !file.endsWith(".js") && !file.endsWith(".css"),
  );
  if (unexpectedFiles.length > 0) {
    console.error(
      `Found un-inlined external assets in ${assetsDir} that may break file:// loading: ${unexpectedFiles.join(", ")}`,
    );
    process.exit(1);
  }
}

function resolveDistAsset(href) {
  const cleaned = href.replace(/^\.\//u, "").replace(/^\//u, "");
  return NodePath.resolve(distDir, cleaned);
}

function escapeStyleContent(css) {
  return css.replace(/<\/(style)/giu, "<\\/$1");
}

function escapeScriptContent(js) {
  return js.replace(/<\/(script)/giu, "<\\/$1");
}

let html = NodeFS.readFileSync(inputHtmlPath, "utf8");

html = html.replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*>\s*/giu, "");

let inlinedStylesheets = 0;
html = html.replace(/<link\b[^>]*>/giu, (tag) => {
  if (!/\brel=["']stylesheet["']/iu.test(tag)) return tag;
  const hrefMatch = /\bhref=["']([^"']+)["']/iu.exec(tag);
  if (!hrefMatch) return tag;
  const assetPath = resolveDistAsset(hrefMatch[1]);
  const css = NodeFS.readFileSync(assetPath, "utf8");
  inlinedStylesheets += 1;
  return `<style>\n${escapeStyleContent(css)}\n</style>`;
});

let inlinedScripts = 0;
html = html.replace(/<script\b[^>]*><\/script>/giu, (tag) => {
  if (!/\btype=["']module["']/iu.test(tag)) return tag;
  const srcMatch = /\bsrc=["']([^"']+)["']/iu.exec(tag);
  if (!srcMatch) return tag;
  const assetPath = resolveDistAsset(srcMatch[1]);
  const js = NodeFS.readFileSync(assetPath, "utf8");
  inlinedScripts += 1;
  return `<script type="module">\n${escapeScriptContent(js)}\n</script>`;
});

if (inlinedStylesheets === 0) {
  console.error("Expected at least one built stylesheet to inline, found 0.");
  process.exit(1);
}
if (inlinedScripts !== 1) {
  console.error(`Expected exactly 1 module script to inline, found ${inlinedScripts}.`);
  process.exit(1);
}

const forbiddenPatterns = [
  { label: "external script tag", pattern: /<script\b[^>]*\bsrc=/iu },
  { label: "external stylesheet link", pattern: /<link\b[^>]*rel=["']stylesheet["']/iu },
  { label: "modulepreload link", pattern: /<link\b[^>]*rel=["']modulepreload["']/iu },
  { label: "remote @import url", pattern: /@import\s+url\(\s*["']?https?:/iu },
];

for (const check of forbiddenPatterns) {
  if (check.pattern.test(html)) {
    console.error(`Offline check failed: output still contains ${check.label}.`);
    process.exit(1);
  }
}

NodeFS.writeFileSync(outputHtmlPath, html, "utf8");
const sizeKb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
console.log(
  `Wrote self-contained offline workspace preview (${inlinedStylesheets} CSS, ${inlinedScripts} JS, ${sizeKb} KB): ${outputHtmlPath}`,
);
