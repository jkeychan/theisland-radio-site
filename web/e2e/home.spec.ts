import { test, expect } from "@playwright/test";

test.describe("Home Page", () => {
  test("should load and display hero section", async ({ page }) => {
    await page.goto("/");

    // Check hero title
    await expect(
      page.getByRole("heading", { name: "The Island" }),
    ).toBeVisible();

    const main = page.getByRole("main");

    // Check station info
    await expect(
      main.getByText(/Fridays 6:30–8pm ET on WART 95\.5 FM/),
    ).toBeVisible();

    // Check DJ info
    await expect(main.getByText(/DJ Dub Tractor/)).toBeVisible();
  });

  test("should have working Listen Live button", async ({ page }) => {
    await page.goto("/");

    const listenLiveButton = page
      .getByRole("main")
      .getByRole("link", { name: "Listen Live" });
    await expect(listenLiveButton).toBeVisible();

    const href = await listenLiveButton.getAttribute("href");
    expect(href).toContain("voscast.com");
  });

  test("should have working Show Archive button", async ({ page }) => {
    await page.goto("/");

    const archiveButton = page
      .getByRole("main")
      .getByRole("link", { name: "Show Archive" });
    await expect(archiveButton).toBeVisible();

    await archiveButton.click();
    await expect(page).toHaveURL(/.*playlists/);
  });

  test("should be responsive on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");

    // Hero should still be visible
    await expect(
      page.getByRole("heading", { name: "The Island" }),
    ).toBeVisible();

    // Hero buttons should be visible and fit within the viewport
    const main = page.getByRole("main");

    for (const name of ["Listen Live", "Show Archive"]) {
      const button = main.getByRole("link", { name });
      await expect(button).toBeVisible();

      const box = await button.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(375);
    }
  });
});
