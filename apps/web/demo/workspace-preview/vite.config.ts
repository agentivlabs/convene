// oxlint-disable-next-line effecttsgo/node-builtin-import -- Vite config runs in Node during build.
import * as NodePath from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite-plus";

import { generateThirdPartyLicenseManifest } from "../../../../scripts/lib/third-party-licenses";
import { tailwindPlugins } from "../../vite/tailwind";

const demoDir = import.meta.dirname;
const webDir = NodePath.resolve(demoDir, "../..");
const repoDir = NodePath.resolve(webDir, "../..");
const srcDir = NodePath.resolve(webDir, "src");
const stubsDir = NodePath.resolve(demoDir, "stubs");
const clientRuntimeSrcDir = NodePath.resolve(repoDir, "packages/client-runtime/src");

const CIP_SIDEBAR_STUBS = new Map<string, string>([
  [
    NodePath.resolve(srcDir, "components/threadSidebarWidth.ts"),
    NodePath.resolve(stubsDir, "demoSidebarWidth.ts"),
  ],
  [
    NodePath.resolve(srcDir, "components/sidebar/SidebarThreadHeader.tsx"),
    NodePath.resolve(stubsDir, "WorkspaceSidebar.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "components/sidebar/SidebarProjectFolderHeader.tsx"),
    NodePath.resolve(stubsDir, "WorkspaceSidebar.tsx"),
  ],
]);

const DEMO_STUBS = new Map<string, string>([
  [
    NodePath.resolve(clientRuntimeSrcDir, "connection/driver.ts"),
    NodePath.resolve(stubsDir, "connectionDriver.ts"),
  ],
  [
    NodePath.resolve(srcDir, "connection/storage.ts"),
    NodePath.resolve(stubsDir, "connectionStorage.ts"),
  ],
  [
    NodePath.resolve(srcDir, "environments/primary/target.ts"),
    NodePath.resolve(stubsDir, "primaryTarget.ts"),
  ],
  [
    NodePath.resolve(srcDir, "assets/projectFaviconCache.ts"),
    NodePath.resolve(stubsDir, "projectFaviconCache.ts"),
  ],
  [
    NodePath.resolve(srcDir, "lib/lucideIconByName.ts"),
    NodePath.resolve(stubsDir, "lucideIconByName.ts"),
  ],
  [
    NodePath.resolve(srcDir, "lib/imageCompression.ts"),
    NodePath.resolve(stubsDir, "imageCompression.ts"),
  ],
  [NodePath.resolve(srcDir, "lib/heicDecoder.ts"), NodePath.resolve(stubsDir, "heicDecoder.ts")],
  [
    NodePath.resolve(srcDir, "components/files/decodeImagePreview.ts"),
    NodePath.resolve(stubsDir, "decodeImagePreview.ts"),
  ],
  [
    NodePath.resolve(srcDir, "components/files/AttachmentFilePreview.tsx"),
    NodePath.resolve(stubsDir, "AttachmentFilePreview.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "components/files/PdfViewer.tsx"),
    NodePath.resolve(stubsDir, "PdfViewer.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "speech/browserPcmCapture.ts"),
    NodePath.resolve(stubsDir, "browserPcmCapture.ts"),
  ],
  [
    NodePath.resolve(srcDir, "speech/readAloudMath.ts"),
    NodePath.resolve(stubsDir, "readAloudMath.ts"),
  ],
  [
    NodePath.resolve(srcDir, "components/DiffWorkerPoolProvider.tsx"),
    NodePath.resolve(stubsDir, "DiffWorkerPoolProvider.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "components/PersistentThreadTerminals.tsx"),
    NodePath.resolve(stubsDir, "PersistentThreadTerminals.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "components/chat/RightPanelSurfaceContent.tsx"),
    NodePath.resolve(stubsDir, "RightPanelSurfaceContent.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "components/chat/rightPanelSurfacePreload.ts"),
    NodePath.resolve(stubsDir, "rightPanelSurfacePreload.ts"),
  ],
  [
    NodePath.resolve(srcDir, "components/preview/ThreadPreviewMiniPlayerHost.tsx"),
    NodePath.resolve(stubsDir, "ThreadPreviewMiniPlayerHost.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "components/chat/MermaidDiagram.tsx"),
    NodePath.resolve(stubsDir, "MermaidDiagram.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "lib/snapShotSound.ts"),
    NodePath.resolve(stubsDir, "snapShotSound.ts"),
  ],
  [
    NodePath.resolve(srcDir, "threadPopoutActions.ts"),
    NodePath.resolve(stubsDir, "threadPopoutActions.ts"),
  ],
  [
    NodePath.resolve(srcDir, "components/chat/UserMessageReviewCommentCard.tsx"),
    NodePath.resolve(stubsDir, "UserMessageReviewCommentCard.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "components/chat/ComposerAddProviderDialog.tsx"),
    NodePath.resolve(stubsDir, "ComposerAddProviderDialog.tsx"),
  ],
  [
    NodePath.resolve(srcDir, "components/chat/OpenInPicker.tsx"),
    NodePath.resolve(stubsDir, "OpenInPicker.tsx"),
  ],
]);

function demoStubsPlugin(): Plugin {
  const stubs = new Map(DEMO_STUBS);
  return {
    name: "t3code:workspace-preview-demo-stubs",
    enforce: "pre",
    configResolved({ mode }) {
      if (mode === "cip-010") {
        for (const [path, stub] of CIP_SIDEBAR_STUBS) stubs.set(path, stub);
      }
    },
    async resolveId(source, importer, options) {
      if (!importer || importer.startsWith(stubsDir)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved) return null;
      return stubs.get(resolved.id) ?? null;
    },
  };
}

export default defineConfig({
  root: demoDir,
  base: "./",
  publicDir: false,
  plugins: [demoStubsPlugin(), react({ compiler: true }), tailwindPlugins(false)],
  define: {
    __OFFLINE_LICENSES__: JSON.stringify(
      await generateThirdPartyLicenseManifest({
        configFile: NodePath.join(repoDir, "third-party-licenses.config.json"),
        packageManifests: [{ bundle: "web", path: NodePath.join(webDir, "package.json") }],
        bundleName: "web",
      }),
    ),
    "import.meta.env.VITE_WS_URL": '"ws://offline.convene.local"',
    "import.meta.env.VITE_HTTP_URL": '"http://offline.convene.local"',
    "import.meta.env.VITE_T3CODE_RELAY_URL": '""',
    "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": '""',
    "import.meta.env.VITE_CLERK_JWT_TEMPLATE": '""',
    "import.meta.env.VITE_CLERK_CLI_OAUTH_CLIENT_ID": '""',
    "import.meta.env.VITE_HOSTED_APP_URL": '""',
    "import.meta.env.VITE_HOSTED_APP_CHANNEL": '"latest"',
    "import.meta.env.VITE_RELEASE_CHANNEL": '""',
    "import.meta.env.APP_VERSION": '"1.0.0"',
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      "~": srcDir,
      "@pierre/words/core": NodePath.resolve(webDir, "node_modules/@pierre/words/dist/core"),
      "@pierre/words/wasm": NodePath.resolve(
        webDir,
        "node_modules/@pierre/words/dist/words.wasm.mjs",
      ),
    },
    dedupe: ["react", "react-dom"],
  },
  oxc: {
    target: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"],
  },
  build: {
    outDir: NodePath.resolve(demoDir, "dist"),
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    modulePreload: false,
    rolldownOptions: {
      output: {
        codeSplitting: false,
        entryFileNames: "assets/demo.js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
});
