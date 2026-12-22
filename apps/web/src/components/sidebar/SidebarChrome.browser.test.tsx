import { RegistryContext } from "@effect/atom-react";
import type { EnvironmentCatalogState } from "@t3tools/client-runtime/state/connections";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts";
import * as Cause from "effect/Cause";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import { environmentCatalog } from "../../connection/catalog";
import { connectionAtomRuntime } from "../../connection/runtime";
import { __setClientSettingsForTests, getClientSettings } from "../../hooks/useSettings";
import { AboutVersionTitle } from "../settings/AboutVersionTitle";
import { ConveneMark } from "../ConveneMark";
import { T3Wordmark } from "../T3Wordmark";
import { SharedTooltipProvider } from "../ui/shared-tooltip";
import { SidebarProvider } from "../ui/sidebar";
import { StandalonePageHeader } from "../ui/standalone-page";
import { SidebarChromeHeader } from "./SidebarChrome";

const OFFLINE_TEST_RUNTIME = AsyncResult.failure<never>(
  Cause.die(new Error("Offline test registry has no live environment connection.")),
);

function createOfflineRegistry() {
  const catalog: EnvironmentCatalogState = { isReady: true, entries: new Map() };
  const initialValues = [
    Atom.initialValue(connectionAtomRuntime, OFFLINE_TEST_RUNTIME, { skipInitialRun: true }),
    Atom.initialValue(environmentCatalog.catalogAtom, AsyncResult.success(catalog)),
  ];
  const registry = AtomRegistry.make({ initialValues });
  registry.mount(connectionAtomRuntime);
  registry.mount(environmentCatalog.catalogAtom);
  return registry;
}

describe("SidebarChromeHeader Spire brand lockup", () => {
  it("renders the 20x20 Spire icon with Convene label, Beta badge, and no T3 Code text", async () => {
    await page.viewport(1280, 800);
    using stack = new DisposableStack();
    const previousSettings = getClientSettings();
    stack.defer(() => __setClientSettingsForTests(previousSettings));
    __setClientSettingsForTests({
      ...DEFAULT_CLIENT_SETTINGS,
      environmentIdentificationMode: "none",
    });
    const wasDark = document.documentElement.classList.contains("dark");
    document.documentElement.classList.remove("dark");
    stack.defer(() => document.documentElement.classList.toggle("dark", wasDark));

    const registry = createOfflineRegistry();
    await using screen = await render(
      <RegistryContext.Provider value={registry}>
        <SharedTooltipProvider>
          <SidebarProvider>
            <SidebarChromeHeader isElectron={false} />
          </SidebarProvider>
        </SharedTooltipProvider>
      </RegistryContext.Provider>,
    );

    const lockup = screen.container.querySelector<HTMLElement>(
      '[data-slot="sidebar-brand-lockup"]',
    );
    expect(lockup).not.toBeNull();
    expect(lockup!.textContent).toBe("ConveneBeta");
    const badge = lockup!.querySelector<HTMLElement>('[data-slot="sidebar-brand-stage-badge"]');
    expect(badge).not.toBeNull();
    expect(badge!.textContent).toBe("Beta");
    expect(screen.container.textContent).not.toContain("T3 Code");
    expect(screen.container.textContent).not.toContain("Code");

    const icon = lockup!.querySelector<SVGSVGElement>("svg");
    expect(icon).not.toBeNull();
    expect(icon!.getAttribute("viewBox")).toBe("0 0 128 128");
    expect(icon!.querySelector("rect")?.getAttribute("rx")).toBe("28");
    expect(icon!.querySelectorAll("path")).toHaveLength(2);
    expect(icon!.querySelector("circle")).toBeNull();

    const iconRect = icon!.getBoundingClientRect();
    expect(Math.round(iconRect.width)).toBe(20);
    expect(Math.round(iconRect.height)).toBe(20);

    const lockupStyle = getComputedStyle(lockup!);
    expect(lockupStyle.columnGap).toBe("6px");
    expect(lockupStyle.fontSize).toBe("14px");
    expect(lockupStyle.fontWeight).toBe("700");
    expect(lockupStyle.color).toBe("rgb(38, 38, 63)");

    document.documentElement.classList.add("dark");
    expect(getComputedStyle(lockup!).color).not.toBe("rgb(38, 38, 63)");
  });
});

describe("Convene monochrome inline mark", () => {
  it("renders Spire geometry via currentColor for ConveneMark and T3Wordmark", async () => {
    await using screen = await render(
      <div>
        <ConveneMark data-testid="convene-mark" className="size-4" aria-hidden />
        <T3Wordmark data-testid="wordmark-alias" className="size-4" aria-hidden />
      </div>,
    );

    for (const testId of ["convene-mark", "wordmark-alias"]) {
      const svg = screen.container.querySelector<SVGSVGElement>(`[data-testid="${testId}"]`);
      expect(svg).not.toBeNull();
      expect(svg!.getAttribute("viewBox")).toBe("0 0 64 64");
      expect(svg!.querySelector("rect")).toBeNull();
      const paths = [...svg!.querySelectorAll("path")];
      expect(paths).toHaveLength(2);
      for (const path of paths) {
        expect(path.getAttribute("fill")).toBe("currentColor");
      }
      expect(svg!.querySelector("circle")).toBeNull();
    }
  });

  it("renders monochrome Spire mark, Convene label, and Beta badge in StandalonePageHeader", async () => {
    await using screen = await render(
      <StandalonePageHeader title="Pairing" description="Confirm this environment." />,
    );

    const svg = screen.container.querySelector<SVGSVGElement>("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 64 64");
    expect(screen.container.textContent).toContain("Convene");
    expect(
      screen.container.querySelector<HTMLElement>('[data-slot="standalone-brand-stage-badge"]')
        ?.textContent,
    ).toBe("Beta");
    expect(screen.container.textContent).not.toContain("T3 Code");
  });

  it("renders Convene Beta with version copy control in AboutVersionTitle", async () => {
    await using screen = await render(
      <SharedTooltipProvider>
        <AboutVersionTitle />
      </SharedTooltipProvider>,
    );

    expect(screen.container.textContent).toContain("Convene");
    expect(
      screen.container.querySelector<HTMLElement>('[data-slot="about-brand-stage-badge"]')
        ?.textContent,
    ).toBe("Beta");
    expect(screen.container.querySelector("code")?.textContent?.trim().length).toBeGreaterThan(0);
  });
});
