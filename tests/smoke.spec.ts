import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENS_DIR = path.join(process.cwd(), 'test-results', 'screens');

test.describe('TerraForge 3D Mobile Smoke & Visual Regression', () => {
  test('renders without errors, updates HUD/hash across tabs, and captures screenshots', async ({
    page,
  }) => {
    fs.mkdirSync(SCREENS_DIR, { recursive: true });

    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto('/');
    await page.waitForSelector('canvas');
    await page.waitForTimeout(800);

    // Verify state hook exists
    const initialState = await page.evaluate(() => window.__TERRAFORGE_STATE__);
    expect(initialState).toBeTruthy();
    expect(initialState?.style).toBe('pbr');
    const initialHash = initialState?.hash;

    // 1. Capture PBR default
    await page.screenshot({ path: path.join(SCREENS_DIR, 'pbr.png') });

    // 2. Styles tab -> Retro PSX & Synthwave
    await page.getByTestId('mobile-tab-styles').click();
    await page.getByTestId('style-psx').click();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__TERRAFORGE_STATE__?.style)).toBe('psx');
    await page.screenshot({ path: path.join(SCREENS_DIR, 'psx.png') });

    await page.getByTestId('style-synthwave').click();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__TERRAFORGE_STATE__?.style)).toBe('synthwave');
    await page.screenshot({ path: path.join(SCREENS_DIR, 'synthwave.png') });

    // Restore PBR
    await page.getByTestId('style-pbr').click();
    await page.waitForTimeout(300);

    // 3. Layers tab -> toggle Normal Mapping & Emissive Bloom
    await page.getByTestId('mobile-tab-layers').click();
    await page.getByTestId('layer-normalMapping').click();
    await page.waitForTimeout(250);
    const layersAfter = await page.evaluate(() => window.__TERRAFORGE_STATE__?.layers);
    expect(layersAfter?.normalMapping).toBe(false);

    // 4. Biomes tab -> Asphalt, Desert Dunes & Snowy Pass
    await page.getByTestId('mobile-tab-biomes').click();
    await page.getByTestId('biome-asphalt').click();
    await page.waitForTimeout(450);
    await expect(page.getByTestId('hud-terrain-badge')).toContainText('ASPHALT HIGHWAY');
    await page.screenshot({ path: path.join(SCREENS_DIR, 'asphalt.png') });

    await page.getByTestId('biome-desert').click();
    await page.waitForTimeout(450);
    await expect(page.getByTestId('hud-terrain-badge')).toContainText('DESERT DUNES');
    await page.screenshot({ path: path.join(SCREENS_DIR, 'desert.png') });

    await page.getByTestId('biome-snow').click();
    await page.waitForTimeout(400);
    await expect(page.getByTestId('hud-terrain-badge')).toContainText('SNOWY / ICY PASS');

    // 5. Camera tab -> Cockpit View
    await page.getByTestId('mobile-tab-camera').click();
    await page.getByTestId('camera-cockpit').click();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__TERRAFORGE_STATE__?.camera)).toBe('cockpit');
    await page.getByTestId('camera-chase').click();

    // 6. Debug tab -> Normal Map Pass
    await page.getByTestId('mobile-tab-debug').click();
    await page.getByTestId('debug-normalMapPass').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'normal-pass.png') });
    await page.getByTestId('debug-normalMapPass').click();

    // 7. Compare Wipe toggle
    await page.getByTestId('compare-wipe-toggle').click();
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__TERRAFORGE_STATE__?.compareWipe)).toBe(true);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'compare-wipe.png') });

    // Verify #cfg= hash changed from initial
    const finalHash = await page.evaluate(() => window.location.hash);
    expect(finalHash).toMatch(/^#cfg=/);
    expect(finalHash).not.toBe(initialHash);

    expect(errors).toEqual([]);
  });
});
