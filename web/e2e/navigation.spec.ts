import { test, expect } from "@playwright/test";

test.describe("Navigation", () => {
  // The header nav links are hidden below 640px, so link tests only run on desktop viewports.
  test("should navigate to all main pages", async ({ page, isMobile }) => {
    test.skip(isMobile, "Header nav links are hidden on mobile viewports");
    await page.goto("/");

    const nav = page.getByRole("navigation", { name: "Primary navigation" });

    // Test Playlists / Recordings link
    await nav.getByRole("link", { name: "Playlists / Recordings" }).click();
    await expect(page).toHaveURL(/.*playlists/);

    // Test Subscribe link
    await nav.getByRole("link", { name: "Subscribe" }).click();
    await expect(page).toHaveURL(/.*subscribe/);

    // Test Contact link
    await nav.getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL(/.*contact/);
  });

  test("should highlight active page in navigation", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Header nav links are hidden on mobile viewports");
    await page.goto("/playlists/");

    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(
      nav.getByRole("link", { name: "Playlists / Recordings" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      nav.getByRole("link", { name: "Contact" }),
    ).not.toHaveAttribute("aria-current", "page");
  });

  test("should have accessible navigation", async ({ page }) => {
    await page.goto("/");

    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(nav).toBeVisible();

    // All links should be keyboard accessible
    const links = nav.locator("a");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
  });
});
