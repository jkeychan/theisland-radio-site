import { test, expect, type Page } from "@playwright/test";

// Below 640px the header links live in a collapsible menu; open it first.
async function openNavIfMobile(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole("button", { name: "Open menu" }).click();
  }
}

test.describe("Navigation", () => {
  test("should navigate to all main pages", async ({ page, isMobile }) => {
    await page.goto("/");

    const nav = page.getByRole("navigation", { name: "Primary navigation" });

    // Test Playlists / Recordings link
    await openNavIfMobile(page, isMobile);
    await nav.getByRole("link", { name: "Playlists / Recordings" }).click();
    await expect(page).toHaveURL(/.*playlists/);

    // Test Subscribe link
    await openNavIfMobile(page, isMobile);
    await nav.getByRole("link", { name: "Subscribe" }).click();
    await expect(page).toHaveURL(/.*subscribe/);

    // Test Contact link
    await openNavIfMobile(page, isMobile);
    await nav.getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL(/.*contact/);
  });

  test("should highlight active page in navigation", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/playlists/");
    await openNavIfMobile(page, isMobile);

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

  test("mobile menu toggles and closes", async ({ page, isMobile }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: /menu/ });

    if (!isMobile) {
      await expect(toggle).toBeHidden();
      return;
    }

    const menu = page.locator("#mobile-menu");
    await expect(menu).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await toggle.click();
    await expect(menu).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(
      menu.getByRole("link", { name: "WART 95.5 FM" }),
    ).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();

    await toggle.click();
    await menu.getByRole("link", { name: "Subscribe" }).click();
    await expect(page).toHaveURL(/.*subscribe/);
    await expect(menu).toBeHidden();
  });
});
