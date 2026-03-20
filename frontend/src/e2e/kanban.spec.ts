import { test, expect } from '@playwright/test';

test.describe('Kanban Board', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to kanban page
    await page.goto('/kanban/project-1');
  });

  test('should display kanban columns', async ({ page }) => {
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Check for column headers
    const columns = page.locator('.kanban-column');
    await expect(columns).toHaveCount(5); // todo, in_progress, in_review, done, blocked
  });

  test('should display column titles', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    await expect(page.getByText('To Do')).toBeVisible();
    await expect(page.getByText('In Progress')).toBeVisible();
    await expect(page.getByText('In Review')).toBeVisible();
    await expect(page.getByText('Done')).toBeVisible();
    await expect(page.getByText('Blocked')).toBeVisible();
  });

  test('should have add task buttons', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Check for add task buttons in each column
    const addButtons = page.locator('.kanban-column-add');
    await expect(addButtons).toHaveCount(5);
  });

  test('should show empty state for columns with no tasks', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Check for "No tasks" message
    await expect(page.getByText('No tasks')).toBeVisible();
  });
});
