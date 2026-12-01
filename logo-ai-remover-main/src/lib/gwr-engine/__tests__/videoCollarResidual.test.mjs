import test from 'node:test';
import assert from 'node:assert/strict';

import { getEmbeddedAlphaMap } from '../core/embeddedAlphaMaps.js';
import { restoreRoiWithCollarPrecision } from '../core/precisionUnifiedCleaner.js';
import { processVideoWatermarkFrame } from '../video/videoExport.js';

function makeMockCtx(width, height, fillFn) {
    const buf = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const [r, g, b] = fillFn(x, y);
            const i = (y * width + x) * 4;
            buf[i] = r;
            buf[i + 1] = g;
            buf[i + 2] = b;
            buf[i + 3] = 255;
        }
    }
    return {
        canvas: { width, height },
        getImageData(x, y, w, h) {
            const out = new Uint8ClampedArray(w * h * 4);
            for (let row = 0; row < h; row++) {
                const sy = Math.max(0, Math.min(height - 1, y + row));
                for (let col = 0; col < w; col++) {
                    const sx = Math.max(0, Math.min(width - 1, x + col));
                    const si = (sy * width + sx) * 4;
                    const di = (row * w + col) * 4;
                    out[di] = buf[si];
                    out[di + 1] = buf[si + 1];
                    out[di + 2] = buf[si + 2];
                    out[di + 3] = buf[si + 3];
                }
            }
            return { width: w, height: h, data: out };
        },
        putImageData(img, x, y) {
            for (let row = 0; row < img.height; row++) {
                const dy = y + row;
                if (dy < 0 || dy >= height) continue;
                for (let col = 0; col < img.width; col++) {
                    const dx = x + col;
                    if (dx < 0 || dx >= width) continue;
                    const si = (row * img.width + col) * 4;
                    const di = (dy * width + dx) * 4;
                    buf[di] = img.data[si];
                    buf[di + 1] = img.data[si + 1];
                    buf[di + 2] = img.data[si + 2];
                    buf[di + 3] = img.data[si + 3];
                }
            }
        }
    };
}

function normalizeMap(arr) {
    let maxV = 0;
    for (let i = 0; i < arr.length; i++) maxV = Math.max(maxV, Math.abs(arr[i] || 0));
    const out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i++) out[i] = (arr[i] || 0) / Math.max(1e-4, maxV);
    return out;
}

test('restoreRoiWithCollarPrecision eliminates dark over-subtracted and bright under-subtracted ghosts to < 1.5 luma MAE', () => {
    const W = 80;
    const H = 80;
    const sw = 48;
    const rx = 16;
    const ry = 16;
    const e48 = getEmbeddedAlphaMap(48);
    const aNorm = normalizeMap(e48);
    const candidates = {
        48: { size: 48, data: e48 },
        '96-20260520': { size: 96, data: getEmbeddedAlphaMap('96-20260520') }
    };

    const orig = new Float32Array(W * H * 3);
    const darkGhost = new Float32Array(W * H * 3);
    const brightGhost = new Float32Array(W * H * 3);

    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const bgR = 38 + 0.1 * x + 0.08 * y + ((x * 7 + y * 13) % 5) - 2;
            const bgG = 42 + 0.1 * x + 0.08 * y + ((x * 5 + y * 11) % 5) - 2;
            const bgB = 39 + 0.1 * x + 0.08 * y + ((x * 3 + y * 17) % 5) - 2;
            const i = (y * W + x) * 3;
            orig[i] = bgR;
            orig[i + 1] = bgG;
            orig[i + 2] = bgB;

            const inR = x >= rx && x < rx + sw && y >= ry && y < ry + sw;
            const a = inR ? aNorm[(y - ry) * sw + (x - rx)] : 0;
            darkGhost[i] = bgR * (1 - 0.25 * a);
            darkGhost[i + 1] = bgG * (1 - 0.25 * a);
            darkGhost[i + 2] = bgB * (1 - 0.25 * a);

            brightGhost[i] = bgR * (1 - 0.045 * a) + 255 * 0.045 * a;
            brightGhost[i + 1] = bgG * (1 - 0.045 * a) + 255 * 0.045 * a;
            brightGhost[i + 2] = bgB * (1 - 0.045 * a) + 255 * 0.045 * a;
        }
    }

    const resDark = restoreRoiWithCollarPrecision({
        patchRgb: darkGhost,
        patchWidth: W,
        patchHeight: H,
        roiX: rx,
        roiY: ry,
        roiWidth: sw,
        roiHeight: sw,
        alphaMap: e48,
        candidateAlphaMaps: candidates,
        polarity: 'auto'
    });
    const resBright = restoreRoiWithCollarPrecision({
        patchRgb: brightGhost,
        patchWidth: W,
        patchHeight: H,
        roiX: rx,
        roiY: ry,
        roiWidth: sw,
        roiHeight: sw,
        alphaMap: e48,
        candidateAlphaMaps: candidates,
        polarity: 'auto'
    });

    assert.equal(resDark.polarity, 'dark');
    assert.equal(resBright.polarity, 'light');

    let darkErr = 0;
    let brightErr = 0;
    let n = 0;
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const inR = x >= rx && x < rx + sw && y >= ry && y < ry + sw;
            const a = inR ? aNorm[(y - ry) * sw + (x - rx)] : 0;
            if (a > 0.15) {
                const idx = (y * W + x) * 3;
                darkErr += Math.abs(resDark.rgb[idx + 1] - orig[idx + 1]);
                brightErr += Math.abs(resBright.rgb[idx + 1] - orig[idx + 1]);
                n++;
            }
        }
    }
    assert.ok(darkErr / n < 1.5, `dark ghost MAE ${darkErr / n} exceeded 1.5`);
    assert.ok(brightErr / n < 1.5, `bright ghost MAE ${brightErr / n} exceeded 1.5`);
});

test('processVideoWatermarkFrame aligns mismatched catalog 96-20260520 template onto 48px star without A-rim halo', async () => {
    const W = 128;
    const H = 128;
    const sw = 48;
    const pos = { x: 48, y: 48, width: sw, height: sw };
    const e48 = getEmbeddedAlphaMap(48);
    const aNorm48 = normalizeMap(e48);
    const a96New = getEmbeddedAlphaMap('96-20260520');

    // Downsample 96-20260520 -> 48x48 to mimic catalog detector mismatch
    const wrong48 = new Float32Array(sw * sw);
    for (let y = 0; y < sw; y++) {
        for (let x = 0; x < sw; x++) {
            wrong48[y * sw + x] = a96New[(y * 2) * 96 + (x * 2)];
        }
    }

    const bgFn = (x, y) => [
        Math.round(135 + 0.15 * x - 0.1 * y),
        Math.round(92 + 0.12 * y),
        Math.round(44 + 0.08 * x)
    ];

    const ctx = makeMockCtx(W, H, (x, y) => {
        const [br, bg, bb] = bgFn(x, y);
        const rx = x - pos.x;
        const ry = y - pos.y;
        const a = (rx >= 0 && rx < sw && ry >= 0 && ry < sw) ? aNorm48[ry * sw + rx] * 0.30 : 0;
        return [
            Math.round(br * (1 - a) + 255 * a),
            Math.round(bg * (1 - a) + 255 * a),
            Math.round(bb * (1 - a) + 255 * a)
        ];
    });

    const detection = {
        watermarkKind: 'diamond',
        isConfident: true,
        confidence: 0.85,
        position: pos,
        alphaMap: wrong48,
        candidate: { id: 'test-48', size: 48, x: pos.x, y: pos.y },
        alphaSeed: { seedGain: 0.65 }
    };

    const result = await processVideoWatermarkFrame(ctx, detection, new Map(), {
        adaptiveAlpha: true,
        residualCleanupStrength: 0.25,
        edgeDenoiseStrength: 1,
        denoiseBackend: 'canvas-footprint-polish'
    });
    assert.equal(result.skipped, false);

    const cleanedRoi = ctx.getImageData(pos.x, pos.y, sw, sw);
    let maxRimErr = 0;
    let sumErr = 0;
    for (let y = 0; y < sw; y++) {
        for (let x = 0; x < sw; x++) {
            const [br, bg, bb] = bgFn(pos.x + x, pos.y + y);
            const i = (y * sw + x) * 4;
            const err = (
                Math.abs(cleanedRoi.data[i] - br) +
                Math.abs(cleanedRoi.data[i + 1] - bg) +
                Math.abs(cleanedRoi.data[i + 2] - bb)
            ) / 3;
            sumErr += err;
            if (aNorm48[y * sw + x] > 0.05) {
                maxRimErr = Math.max(maxRimErr, err);
            }
        }
    }
    const meanErr = sumErr / (sw * sw);
    assert.ok(meanErr < 1.8, `mean ROI error ${meanErr.toFixed(2)} exceeded 1.8`);
    assert.ok(maxRimErr < 9.0, `max rim spike ${maxRimErr.toFixed(2)} exceeded 9.0`);
});
