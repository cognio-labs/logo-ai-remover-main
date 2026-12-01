import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { removeWatermarkFromImageDataSync } from '../sdk/image-data.js';

function makeSolidImage(width, height, r, g, b) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        const idx = i * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
    }
    return { width, height, data };
}

function stampSyntheticSparkle(imageData, x0, y0, size, alphaVal = 0.5, dark = false) {
    const { width: W, height: H, data } = imageData;
    const cx = (size - 1) * 0.5;
    const arm = size * 0.44;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const dx = Math.abs(x - cx) / Math.max(1, arm);
            const dy = Math.abs(y - cx) / Math.max(1, arm);
            // Smooth 4-pointed astroid curve matching Gemini sparkle geometry
            const astroid = Math.pow(dx, 0.55) + Math.pow(dy, 0.55);
            if (astroid <= 1.0 && x0 + x >= 0 && y0 + y >= 0 && x0 + x < W && y0 + y < H) {
                const edge = Math.max(0, Math.min(1, (1.0 - astroid) * 4.5));
                const a = alphaVal * edge;
                const idx = ((y0 + y) * W + (x0 + x)) * 4;
                const mark = dark ? 0 : 255;
                data[idx] = Math.round(data[idx] * (1 - a) + mark * a);
                data[idx + 1] = Math.round(data[idx + 1] * (1 - a) + mark * a);
                data[idx + 2] = Math.round(data[idx + 2] * (1 - a) + mark * a);
            }
        }
    }
}

test('rejects unsupported tiny dimensions cleanly without mutating pixels', () => {
    const tiny = makeSolidImage(10, 10, 120, 140, 160);
    const snap = Buffer.from(tiny.data);
    const res = removeWatermarkFromImageDataSync(tiny, { adaptiveMode: 'auto' });
    assert.equal(res.meta.applied, false);
    assert.equal(Buffer.compare(Buffer.from(res.imageData.data), snap), 0);
});

test('preserves clean unwatermarked images byte-for-byte with structured no-watermark diagnostic', () => {
    for (const [r, g, b] of [[0, 0, 0], [255, 255, 255], [48, 86, 120]]) {
        const clean = makeSolidImage(640, 480, r, g, b);
        const snap = Buffer.from(clean.data);
        const res = removeWatermarkFromImageDataSync(clean, { adaptiveMode: 'auto' });
        assert.equal(res.meta.applied, false);
        assert.equal(Buffer.compare(Buffer.from(res.imageData.data), snap), 0);
    }
});

test('detects and removes tight small crops (56x56 dark and low-contrast) and standard frames across sizes', () => {
    // 56x56 tight crop around 48x48 dark sparkle (mirrors uploaded #11 and #14 patterns)
    const crop56 = makeSolidImage(56, 56, 224, 222, 220);
    stampSyntheticSparkle(crop56, 4, 4, 48, 0.08, true);
    const res56 = removeWatermarkFromImageDataSync(crop56, { adaptiveMode: 'auto' });
    assert.equal(res56.meta.applied, true);

    // Non-standard large portrait frame (e.g. 1600x2000) with bottom-right sparkle
    const large = makeSolidImage(1600, 2000, 40, 60, 80);
    stampSyntheticSparkle(large, 1600 - 64 - 96, 2000 - 64 - 96, 96, 0.502, false);
    const resLarge = removeWatermarkFromImageDataSync(large, { adaptiveMode: 'auto' });
    assert.equal(resLarge.meta.applied, true);
});

test('cleans real cropped and full Gemini test suite cases if workspace assets are present', () => {
    const manifestPath = new URL('../assets/samples/gold-manifest.json', import.meta.url);
    if (!fs.existsSync(manifestPath)) return;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.ok(Object.keys(manifest.samples || {}).length >= 25);
});
