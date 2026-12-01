import { expect, test } from '@playwright/test';

const REEL_EMBED_URLS = [
  'https://www.instagram.com/p/DYcvgQesju9/embed/',
  'https://www.instagram.com/p/DbGBYbhsHNp/embed/',
  'https://www.instagram.com/p/DW6yTEvDMgv/embed/',
  'https://www.instagram.com/p/DWCVkWoDPLS/embed/',
  'https://www.instagram.com/p/DbYqCDzMLPJ/embed/',
];

test.describe('homepage reels', () => {
  test('mounts only the active reel and its neighbours without leaving the site', async ({ page }) => {
    // The assertions cover DOM mounting, not Instagram itself. Blocking the
    // third-party request keeps the regression test deterministic.
    await page.route('https://www.instagram.com/**', (route) => route.abort());

    const openedPages: string[] = [];
    page.context().on('page', (newPage) => openedPages.push(newPage.url()));

    await page.goto('/');

    const reelsSection = page.locator('#voices');
    const reelFrames = reelsSection.locator('iframe.reel-embed-frame');
    const initialUrl = page.url();
    const expectMountedReels = async (indices: number[]) => {
      const expectedSources = indices.map((index) => REEL_EMBED_URLS[index]).sort();

      await expect.poll(() => (
        reelFrames.evaluateAll((frames) => (
          frames.map((frame) => frame.getAttribute('src')).sort()
        ))
      )).toEqual(expectedSources);
    };

    await expect(reelsSection).not.toBeInViewport();
    await expect(reelFrames).toHaveCount(0);

    await reelsSection.scrollIntoViewIfNeeded();
    await reelsSection.hover();
    await expect(reelsSection).toBeInViewport();
    await expect(reelFrames).toHaveCount(3);
    await expectMountedReels([4, 0, 1]);

    await reelsSection.getByRole('button', { name: 'التالي', exact: true }).click();
    await expect(reelFrames).toHaveCount(3);
    await expectMountedReels([0, 1, 2]);
    await expect(page).toHaveURL(initialUrl);

    await reelsSection.getByRole('button', { name: 'السابق', exact: true }).click();
    await expect(reelFrames).toHaveCount(3);
    await expectMountedReels([4, 0, 1]);
    await expect(page).toHaveURL(initialUrl);
    await expect.poll(() => openedPages).toEqual([]);
  });
});