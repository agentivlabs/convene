import { expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import license from "../../../../../LICENSE?raw";
import { render } from "../../../test/render";
import { SharedTooltipProvider } from "../ui/shared-tooltip";
import { OpenSourceLicensesPanel, OpenSourceLicensesRow } from "./OpenSourceLicenses";

it("explains Convene's relationship to T3 Code in About", async () => {
  await using screen = await render(<OpenSourceLicensesRow />);
  await expect
    .element(
      screen.getByText(
        "Convene is an unofficial fork of T3 Code. T3 Tools, Inc. is unaffiliated with Convene and does not endorse or maintain it.",
      ),
    )
    .toBeVisible();
  await expect
    .element(screen.getByRole("link", { name: "View licenses" }))
    .toHaveAttribute("href", "/settings/open-source-licenses");
});

it("finds the full T3 Code notice without a project link", async () => {
  const entry = {
    kind: "custom",
    bundles: ["web"],
    license: "MIT",
    name: "T3 Code",
    noticeText: license,
    version: null,
    sourceUrl: null,
  };
  using fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      schemaVersion: 1,
      entries: [entry, { ...entry, name: "Another project", sourceUrl: "https://example.com" }],
    }),
  );
  await using screen = await render(
    <SharedTooltipProvider>
      <OpenSourceLicensesPanel />
    </SharedTooltipProvider>,
  );
  await expect.element(screen.getByText("Another project")).toBeVisible();
  await screen.getByRole("button", { name: "Search open-source licenses" }).click();
  await userEvent.fill(screen.getByPlaceholder("Search licenses"), "t3 code");
  await expect.element(screen.getByText("Another project")).not.toBeInTheDocument();
  await screen.getByText("T3 Code").click();
  await expect.element(screen.getByRole("link")).not.toBeInTheDocument();
  expect(screen.container.querySelector("pre")?.textContent).toBe(license);
  expect(fetch).toHaveBeenCalled();
});
