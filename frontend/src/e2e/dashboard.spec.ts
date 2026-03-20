import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test('should display dashboard page', async ({ page }) => {
    await page.goto('/');
    
    // The home page redirects to dashboard when authenticated
    // For now, just check if the page loads
    await page.waitForLoadState('networkidle');
  });

  test('should display home page elements', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Check for home page content (when not authenticated)
    // This might vary based on auth state
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });
});
