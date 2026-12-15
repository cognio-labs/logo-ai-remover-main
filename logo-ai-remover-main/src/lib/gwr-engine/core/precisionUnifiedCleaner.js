/**
 * Unified Mathematical Gemini Watermark Detector & Zero-Shadow / Zero-Outline Restorer.
 * Handles standard full frames, non-standard resized images, cropped/centered sparkles,
 * high-contrast crossing text/objects, clipped RGB channels, Lanczos/JPEG ringing halos,
 * and dark over-subtracted residual stars without external dependencies.
 */

const VALIDATION_SIZE_GRID = [32, 35, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 84, 88, 96, 104, 108, 120, 128, 144, 160];
const ALPHA_KNOTS = [0.0, 0.05, 0.14, 0.28, 0.45, 0.65, 0.82, 0.94, 1.0];

function toImageData(data, width, height) {
    const clamped = data instanceof Uint8ClampedArray ? data : new Uint8ClampedArray(data);
    if (typeof ImageData !== 'undefined') {
        return new ImageData(clamped, width, height);
    }
    return { width, height, data: clamped };
}

function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
}

function lumaAtRgb(data, idx) {
    return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
}

function percentileSorted(sortedArr, q) {
    if (!sortedArr.length) return 0;
    const pos = clamp(q, 0, 1) * (sortedArr.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(sortedArr.length - 1, lo + 1);
    const frac = pos - lo;
    return sortedArr[lo] * (1 - frac) + sortedArr[hi] * frac;
}

function medianOf(arr) {
    if (!arr.length) return 0;
    const copy = Float32Array.from(arr);
    copy.sort();
    return percentileSorted(copy, 0.5);
}

function gaussianBlurFloat2D(src, width, height, sigma) {
    if (!(sigma > 0.04) || width <= 1 || height <= 1) {
        return new Float32Array(src);
    }
    const radius = Math.max(1, Math.min(12, Math.ceil(sigma * 2.5)));
    const kernel = new Float32Array(radius * 2 + 1);
    let kSum = 0;
    const inv2s2 = 1 / (2 * sigma * sigma);
    for (let i = -radius; i <= radius; i++) {
        const w = Math.exp(-(i * i) * inv2s2);
        kernel[i + radius] = w;
        kSum += w;
    }
    for (let i = 0; i < kernel.length; i++) kernel[i] /= kSum;

    const tmp = new Float32Array(width * height);
    const out = new Float32Array(width * height);
    const taps = radius * 2 + 1;

    // Reflected source index for each tap. Interior pixels take the plain
    // x + k branch; the sums keep the original tap order, so results match
    // the straightforward per-pixel implementation exactly.
    const reflect = (pos, size) => {
        const r = pos < 0 ? -pos : pos >= size ? 2 * size - 2 - pos : pos;
        return clamp(r, 0, size - 1);
    };

    const xLo = Math.min(width, radius);
    const xHi = Math.max(xLo, width - radius);
    const xIdx = new Int32Array(taps);
    for (let y = 0; y < height; y++) {
        const row = y * width;
        for (let x = 0; x < width; x++) {
            let acc = 0;
            if (x >= xLo && x < xHi) {
                const base = row + x - radius;
                for (let t = 0; t < taps; t++) acc += src[base + t] * kernel[t];
            } else {
                for (let t = 0; t < taps; t++) xIdx[t] = reflect(x + t - radius, width);
                for (let t = 0; t < taps; t++) acc += src[row + xIdx[t]] * kernel[t];
            }
            tmp[row + x] = acc;
        }
    }

    const rowOffset = new Int32Array(taps);
    for (let y = 0; y < height; y++) {
        for (let t = 0; t < taps; t++) rowOffset[t] = reflect(y + t - radius, height) * width;
        const outRow = y * width;
        for (let x = 0; x < width; x++) {
            let acc = 0;
            for (let t = 0; t < taps; t++) acc += tmp[rowOffset[t] + x] * kernel[t];
            out[outRow + x] = acc;
        }
    }
    return out;
}

function computeSobel3x3(src, width, height) {
    const gx = new Float32Array(width * height);
    const gy = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        const ym = y > 0 ? y - 1 : 0;
        const yp = y + 1 < height ? y + 1 : height - 1;
        for (let x = 0; x < width; x++) {
            const xm = x > 0 ? x - 1 : 0;
            const xp = x + 1 < width ? x + 1 : width - 1;
            const tl = src[ym * width + xm];
            const tc = src[ym * width + x];
            const tr = src[ym * width + xp];
            const ml = src[y * width + xm];
            const mr = src[y * width + xp];
            const bl = src[yp * width + xm];
            const bc = src[yp * width + x];
            const br = src[yp * width + xp];
            gx[y * width + x] = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
            gy[y * width + x] = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
        }
    }
    return { gx, gy };
}

function resizeAlphaAreaOrLinear(baseMap, srcSize, dstSize) {
    if (srcSize === dstSize) return Float32Array.from(baseMap);
    const out = new Float32Array(dstSize * dstSize);
    if (dstSize < srcSize) {
        const scale = srcSize / dstSize;
        for (let y = 0; y < dstSize; y++) {
            const sy0 = y * scale;
            const sy1 = (y + 1) * scale;
            const iy0 = Math.floor(sy0);
            const iy1 = Math.min(srcSize - 1, Math.floor(sy1));
            for (let x = 0; x < dstSize; x++) {
                const sx0 = x * scale;
                const sx1 = (x + 1) * scale;
                const ix0 = Math.floor(sx0);
                const ix1 = Math.min(srcSize - 1, Math.floor(sx1));
                let sum = 0;
                let wSum = 0;
                for (let sy = iy0; sy <= iy1; sy++) {
                    const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
                    if (wy <= 0) continue;
                    for (let sx = ix0; sx <= ix1; sx++) {
                        const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
                        if (wx <= 0) continue;
                        const w = wx * wy;
                        sum += baseMap[sy * srcSize + sx] * w;
                        wSum += w;
                    }
                }
                out[y * dstSize + x] = wSum > 0 ? sum / wSum : 0;
            }
        }
        return out;
    }

    for (let y = 0; y < dstSize; y++) {
        const sy = (y + 0.5) * (srcSize / dstSize) - 0.5;
        const y0 = clamp(Math.floor(sy), 0, srcSize - 1);
        const y1 = clamp(y0 + 1, 0, srcSize - 1);
        const fy = clamp(sy - y0, 0, 1);
        for (let x = 0; x < dstSize; x++) {
            const sx = (x + 0.5) * (srcSize / dstSize) - 0.5;
            const x0 = clamp(Math.floor(sx), 0, srcSize - 1);
            const x1 = clamp(x0 + 1, 0, srcSize - 1);
            const fx = clamp(sx - x0, 0, 1);
            const v00 = baseMap[y0 * srcSize + x0];
            const v10 = baseMap[y0 * srcSize + x1];
            const v01 = baseMap[y1 * srcSize + x0];
            const v11 = baseMap[y1 * srcSize + x1];
            out[y * dstSize + x] = (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
        }
    }
    return out;
}

export function warpAlphaPatch(baseMap, srcSize, outW, outH, ox, oy, sw, dx = 0, dy = 0, scale = 1, blurSigma = 0) {
    const out = new Float32Array(outW * outH);
    const effSize = sw * scale;
    const xStart = ox + dx + sw * (1 - scale) * 0.5;
    const yStart = oy + dy + sw * (1 - scale) * 0.5;
    const invScale = srcSize / effSize;

    for (let y = 0; y < outH; y++) {
        const sy = (y - yStart + 0.5) * invScale - 0.5;
        if (sy < -1 || sy >= srcSize) continue;
        for (let x = 0; x < outW; x++) {
            const sx = (x - xStart + 0.5) * invScale - 0.5;
            if (sx < -1 || sx >= srcSize) continue;
            const ix0 = Math.floor(sx);
            const iy0 = Math.floor(sy);
            const fx = sx - ix0;
            const fy = sy - iy0;
            const s00 = (ix0 >= 0 && iy0 >= 0 && ix0 < srcSize && iy0 < srcSize) ? baseMap[iy0 * srcSize + ix0] : 0;
            const s10 = (ix0 + 1 >= 0 && iy0 >= 0 && ix0 + 1 < srcSize && iy0 < srcSize) ? baseMap[iy0 * srcSize + ix0 + 1] : 0;
            const s01 = (ix0 >= 0 && iy0 + 1 >= 0 && ix0 < srcSize && iy0 + 1 < srcSize) ? baseMap[(iy0 + 1) * srcSize + ix0] : 0;
            const s11 = (ix0 + 1 >= 0 && iy0 + 1 >= 0 && ix0 + 1 < srcSize && iy0 + 1 < srcSize) ? baseMap[(iy0 + 1) * srcSize + ix0 + 1] : 0;
            out[y * outW + x] = clamp(
                (s00 * (1 - fx) + s10 * fx) * (1 - fy) + (s01 * (1 - fx) + s11 * fx) * fy,
                0,
                1
            );
        }
    }

    return blurSigma > 0.04 ? gaussianBlurFloat2D(out, outW, outH, blurSigma) : out;
}

const MODULE_TMPL_CACHE_BY_DATA = new WeakMap();

function buildTemplateGradCache(alphaMaps) {
    const cacheKeyObj = alphaMaps['48']?.data || alphaMaps['96']?.data || alphaMaps['96-20260520']?.data || alphaMaps;
    let cache = MODULE_TMPL_CACHE_BY_DATA.get(cacheKeyObj);
    if (!cache) {
        cache = new Map();
        MODULE_TMPL_CACHE_BY_DATA.set(cacheKeyObj, cache);
    }
    return function getTmpl(variantKey, sw) {
        const key = `${variantKey}:${sw}`;
        if (cache.has(key)) return cache.get(key);
        const entry = alphaMaps[variantKey];
        if (!entry) return null;
        const alpha = resizeAlphaAreaOrLinear(entry.data, entry.size, sw);
        const { gx, gy } = computeSobel3x3(alpha, sw, sw);
        const amag = new Float32Array(sw * sw);
        for (let i = 0; i < amag.length; i++) {
            amag[i] = Math.hypot(gx[i], gy[i]);
        }
        const h2 = Math.floor(sw / 2);
        const w2 = Math.floor(sw / 2);
        const qNorms = [0, 0, 0, 0];
        const qBoxes = [
            [0, h2, 0, w2],
            [0, h2, w2, sw],
            [h2, sw, 0, w2],
            [h2, sw, w2, sw]
        ];
        for (let qi = 0; qi < 4; qi++) {
            const [y0, y1, x0, x1] = qBoxes[qi];
            let s = 1e-6;
            for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                    s += amag[y * sw + x];
                }
            }
            qNorms[qi] = s;
        }
        // Pre-extract non-zero gradient indices for 4x faster scoring!
        const sparse = [];
        for (let q = 0; q < 4; q++) {
            const [y0, y1, x0, x1] = qBoxes[q];
            for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                    const idx = y * sw + x;
                    if (amag[idx] > 1e-4) {
                        sparse.push(x, y, gx[idx], gy[idx], q);
                    }
                }
            }
        }
        const packed = new Float32Array(sparse);
        // Subsampled coarse template (~64 high-gradient points) for ultra-fast pyramid scanning
        const ptCount = packed.length / 5;
        const pStep = Math.max(1, Math.floor(ptCount / 64));
        const cSparse = [];
        let cNorm = 1e-6;
        for (let pi = 0; pi < packed.length; pi += pStep * 5) {
            const gxV = packed[pi + 2];
            const gyV = packed[pi + 3];
            cSparse.push(packed[pi], packed[pi + 1], gxV, gyV);
            cNorm += Math.hypot(gxV, gyV);
        }
        const obj = {
            alpha,
            gx,
            gy,
            amag,
            qNorms,
            packed,
            coarsePacked: new Float32Array(cSparse),
            coarseNorm: cNorm
        };
        cache.set(key, obj);
        return obj;
    };
}

function evalQuadrantGeoScore(ux, uy, imgW, imgH, x0, y0, sw, tmpl, prior = 0) {
    if (!tmpl || x0 < 0 || y0 < 0 || x0 + sw > imgW || y0 + sw > imgH) return -1;
    const qs = [0, 0, 0, 0];
    const p = tmpl.packed;
    for (let i = 0; i < p.length; i += 5) {
        const px = x0 + p[i];
        const py = y0 + p[i + 1];
        const idx = py * imgW + px;
        const dot = ux[idx] * p[i + 2] + uy[idx] * p[i + 3];
        qs[p[i + 4]] += dot;
    }
    for (let q = 0; q < 4; q++) {
        qs[q] /= tmpl.qNorms[q];
    }
    const qp = [...qs].sort((a, b) => a - b);
    const qn = qs.map((v) => -v).sort((a, b) => a - b);
    const usePos = (qp[1] + qp[2]) >= (qn[1] + qn[2]);
    const meanQ = (qs[0] + qs[1] + qs[2] + qs[3]) * 0.25;
    const mq = usePos ? meanQ : -meanQ;
    const q2 = usePos ? qp[1] : qn[1];
    const q1 = usePos ? qp[0] : qn[0];
    return {
        score: Math.abs(mq) * 0.55 + q2 * 0.30 + q1 * 0.15 + prior,
        geoSign: usePos ? 1 : -1
    };
}

function verifyCandidateRestoration(imageData, luma, x0, y0, sw, baseEntry, baseGeoScore, geoSign = 1) {
    const { width: W, height: H, data } = imageData;
    const minEdgeGuard = Math.max(W, H) <= 160 ? 0 : 2;
    if (y0 < minEdgeGuard || x0 < minEdgeGuard || x0 + sw > W - minEdgeGuard || y0 + sw > H - minEdgeGuard) {
        return { score: -1, polarity: 'reject' };
    }
    const pad = Math.max(4, Math.floor(sw / 6));
    const px0 = Math.max(0, x0 - pad);
    const py0 = Math.max(0, y0 - pad);
    const px1 = Math.min(W, x0 + sw + pad);
    const py1 = Math.min(H, y0 + sw + pad);
    const pW = px1 - px0;
    const pH = py1 - py0;
    const ox = x0 - px0;
    const oy = y0 - py0;

    let maxA = 0;
    for (let i = 0; i < baseEntry.data.length; i++) {
        if (baseEntry.data[i] > maxA) maxA = baseEntry.data[i];
    }
    const aNormRaw = warpAlphaPatch(baseEntry.data, baseEntry.size, pW, pH, ox, oy, sw);
    const aNorm = new Float32Array(pW * pH);
    const normFactor = 1 / Math.max(0.1, maxA);
    let coreCount = 0;
    for (let i = 0; i < aNorm.length; i++) {
        aNorm[i] = clamp(aNormRaw[i] * normFactor, 0, 1);
        if (aNorm[i] > 0.65) coreCount++;
    }
    if (coreCount < 12) return { score: -1, polarity: 'none' };

    const posDiffs = [];
    const hPosDiffs = [];
    const vPosDiffs = [];
    const negDiffs = [];
    const whiteAlphas = [];
    let dipRows = 0;

    // 45-degree rotated template check inside [x0..x0+sw, y0..y0+sw] rejects circular radial blobs/lanterns
    let dot0 = 0;
    let norm0 = 1e-6;
    let dot45 = 0;
    let norm45 = 1e-6;
    const halfSw = (sw - 1) * 0.5;
    const baseSz = baseEntry.size;
    const a45Patch = new Float32Array(sw * sw);
    for (let y = 0; y < sw; y++) {
        for (let x = 0; x < sw; x++) {
            const dx = x - halfSw;
            const dy = y - halfSw;
            const rx = (dx - dy) * Math.SQRT1_2 + halfSw;
            const ry = (dx + dy) * Math.SQRT1_2 + halfSw;
            const ru = Math.round(((rx + 0.5) / sw) * baseSz - 0.5);
            const rv = Math.round(((ry + 0.5) / sw) * baseSz - 0.5);
            if (ru >= 0 && ru < baseSz && rv >= 0 && rv < baseSz) {
                a45Patch[y * sw + x] = baseEntry.data[rv * baseSz + ru] * normFactor;
            }
        }
    }
    for (let y = 1; y < sw - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
            const py = py0 + oy + y;
            const px = px0 + ox + x;
            if (py <= 0 || py >= H - 1 || px <= 0 || px >= W - 1) continue;
            const lgx = (luma[py * W + (px + 1)] - luma[py * W + (px - 1)]) * 0.5;
            const lgy = (luma[(py + 1) * W + px] - luma[(py - 1) * W + px]) * 0.5;
            const ld = Math.hypot(lgx, lgy) + 2.0;
            const pi = (oy + y) * pW + (ox + x);
            const agx0 = (aNorm[pi + 1] - aNorm[pi - 1]) * 0.5;
            const agy0 = (aNorm[pi + pW] - aNorm[pi - pW]) * 0.5;
            const si = y * sw + x;
            const agx4 = (a45Patch[si + 1] - a45Patch[si - 1]) * 0.5;
            const agy4 = (a45Patch[si + sw] - a45Patch[si - sw]) * 0.5;
            dot0 += (lgx / ld) * agx0 + (lgy / ld) * agy0;
            norm0 += Math.hypot(agx0, agy0);
            dot45 += (lgx / ld) * agx4 + (lgy / ld) * agy4;
            norm45 += Math.hypot(agx4, agy4);
        }
    }
    const g0 = Math.abs(dot0) / norm0;
    const g45 = Math.abs(dot45) / norm45;
    if ((g45 / Math.max(0.05, g0)) > 0.38) {
        return { score: baseGeoScore - 0.55, polarity: 'reject' };
    }

    for (let y = 0; y < pH; y++) {
        let csFirst = -1;
        let csLast = -1;
        let csSum = 0;
        let csN = 0;
        for (let x = 0; x < pW; x++) {
            if (aNorm[y * pW + x] > 0.65) {
                if (csFirst === -1) csFirst = x;
                csLast = x;
                csSum += luma[(py0 + y) * W + (px0 + x)];
                csN++;
            }
        }
        if (csN < 3) continue;
        const leftVals = [];
        for (let x = csFirst - 1; x >= Math.max(0, csFirst - 6); x--) {
            if (aNorm[y * pW + x] < 0.01) leftVals.push(luma[(py0 + y) * W + (px0 + x)]);
            if (leftVals.length >= 3) break;
        }
        const rightVals = [];
        for (let x = csLast + 1; x < Math.min(pW, csLast + 7); x++) {
            if (aNorm[y * pW + x] < 0.01) rightVals.push(luma[(py0 + y) * W + (px0 + x)]);
            if (rightVals.length >= 3) break;
        }
        if (!leftVals.length || !rightVals.length) continue;
        const vl = medianOf(leftVals);
        const vr = medianOf(rightVals);
        const mc = csSum / csN;
        if (mc < Math.min(vl, vr) - 10) {
            dipRows++;
        }
        if (Math.abs(vl - vr) > 38) continue;
        const bgY = 0.5 * (vl + vr);
        const dY = mc - bgY;
        if (dY > 1.5 && (255 - bgY) > 12) {
            posDiffs.push(dY);
            hPosDiffs.push(dY);
            whiteAlphas.push(dY / (255 - bgY));
        } else if (dY < -3.8 && bgY > 40) {
            negDiffs.push(dY);
        }
    }

    for (let x = 0; x < pW; x++) {
        let csFirst = -1;
        let csLast = -1;
        let csSum = 0;
        let csN = 0;
        for (let y = 0; y < pH; y++) {
            if (aNorm[y * pW + x] > 0.65) {
                if (csFirst === -1) csFirst = y;
                csLast = y;
                csSum += luma[(py0 + y) * W + (px0 + x)];
                csN++;
            }
        }
        if (csN < 3) continue;
        const topVals = [];
        for (let y = csFirst - 1; y >= Math.max(0, csFirst - 6); y--) {
            if (aNorm[y * pW + x] < 0.01) topVals.push(luma[(py0 + y) * W + (px0 + x)]);
            if (topVals.length >= 3) break;
        }
        const botVals = [];
        for (let y = csLast + 1; y < Math.min(pH, csLast + 7); y++) {
            if (aNorm[y * pW + x] < 0.01) botVals.push(luma[(py0 + y) * W + (px0 + x)]);
            if (botVals.length >= 3) break;
        }
        if (!topVals.length || !botVals.length) continue;
        const vt = medianOf(topVals);
        const vb = medianOf(botVals);
        const mc = csSum / csN;
        if (Math.abs(vt - vb) > 38) continue;
        const bgX = 0.5 * (vt + vb);
        const dX = mc - bgX;
        if (dX > 1.5 && (255 - bgX) > 12) {
            posDiffs.push(dX);
            vPosDiffs.push(dX);
            whiteAlphas.push(dX / (255 - bgX));
        } else if (dX < -3.8 && bgX > 40) {
            negDiffs.push(dX);
        }
    }

    if (posDiffs.length >= Math.max(5, negDiffs.length) && hPosDiffs.length >= 1 && vPosDiffs.length >= 1) {
        const wa = whiteAlphas.filter((v) => v > 0.01 && v < 0.88);
        if (wa.length >= 3) {
            const medA = medianOf(wa);
            const devs = wa.map((v) => Math.abs(v - medA));
            const madA = medianOf(devs);
            const consistentCount = wa.filter((v) => v > medA * 0.5 && v < medA * 1.6 + 0.05).length;
            const consistency = consistentCount / wa.length;
            return {
                score: baseGeoScore + 0.25 * consistency - 0.15 * Math.min(1, madA * 3),
                polarity: 'white'
            };
        }
        return { score: baseGeoScore + 0.04, polarity: 'white' };
    }
    if (dipRows >= 2 || (negDiffs.length >= 4 && negDiffs.length > posDiffs.length * 1.5)) {
        // Reject crisp high-contrast black-ink letters/objects on bright paper
        let inkPixels = 0;
        let brightPixels = 0;
        for (let i = 0; i < pW * pH; i++) {
            if (aNorm[i] <= 0.45) continue;
            const px = px0 + (i % pW);
            const py = py0 + Math.floor(i / pW);
            const lv = luma[py * W + px];
            if (lv < 20) inkPixels++;
            if (lv > 195) brightPixels++;
        }
        const bimodalTextLike = inkPixels >= coreCount * 0.04 && brightPixels >= coreCount * 0.25;
        if (bimodalTextLike || baseGeoScore < 0.38) {
            return { score: baseGeoScore - 0.45, polarity: 'reject' };
        }
        // Dark over-subtracted residual stars [11] have moderate bonus, never beating clean white detections on weak geoScore
        return { score: baseGeoScore + 0.08 + Math.min(0.06, dipRows * 0.02), polarity: 'dark' };
    }
    return { score: baseGeoScore - 0.38, polarity: 'reject' };
}

function downsampleUnitGrad(src, W, H, ds) {
    if (ds <= 1) return { data: src, width: W, height: H };
    const w = Math.max(1, Math.floor(W / ds));
    const h = Math.max(1, Math.floor(H / ds));
    const out = new Float32Array(w * h);
    const inv = 1 / (ds * ds);
    for (let y = 0; y < h; y++) {
        const sy0 = y * ds;
        for (let x = 0; x < w; x++) {
            const sx0 = x * ds;
            let s = 0;
            for (let dy = 0; dy < ds; dy++) {
                for (let dx = 0; dx < ds; dx++) {
                    s += src[(sy0 + dy) * W + (sx0 + dx)];
                }
            }
            out[y * w + x] = s * inv;
        }
    }
    return { data: out, width: w, height: h };
}

export function detectUniversalGeminiWatermark(imageData, alphaMaps = {}) {
    const { width: W, height: H, data } = imageData;
    if (!W || !H || W < 16 || H < 16) {
        return {
            detected: false,
            code: 'UNSUPPORTED_DIMENSIONS',
            reason: 'image-too-small',
            bestScore: 0,
            threshold: 0.34
        };
    }

    const candMap = new Map();
    const addCand = (x, y, sw, k, prior = 0) => {
        if (!alphaMaps[k]) return;
        const ix = Math.round(x);
        const iy = Math.round(y);
        if (ix < 0 || iy < 0 || ix + sw > W || iy + sw > H) return;
        const key = `${ix},${iy},${sw},${k}`;
        const prev = candMap.get(key);
        if (prev === undefined || prior > prev) candMap.set(key, prior);
    };

    const catalogSpecs = [
        [48, 32, '48'],
        [48, 96, '48'],
        [96, 64, '96'],
        [96, 192, '96-20260520'],
        [48, 73, '48']
    ];
    for (const [s, m, k] of catalogSpecs) {
        addCand(W - m - s, H - m - s, s, k, 0.08);
    }
    const refFrames = [
        [1408, 768],
        [768, 1408],
        [1024, 1024],
        [1376, 768],
        [768, 1376]
    ];
    for (const [rw, rh] of refFrames) {
        const sc = Math.min(W / rw, H / rh);
        if (sc >= 0.45 && sc <= 1.5 && Math.abs(sc - 1) > 0.04) {
            const bs = Math.min(rw, rh) > 1024 ? 96 : 48;
            const ms = bs === 96 ? [64, 192] : [32, 73, 96];
            for (const bm of ms) {
                const s = Math.max(24, Math.round(bs * sc));
                const m = Math.max(8, Math.round(bm * sc));
                addCand(W - m - s, H - m - s, s, bs === 96 ? '96' : '48', 0.05);
            }
        }
    }

    const searchFull = Math.max(H, W) <= 400;
    let minCandX = searchFull ? 0 : Math.floor(W * 0.45);
    let minCandY = searchFull ? 0 : Math.floor(H * 0.45);
    if (!searchFull) {
        for (const key of candMap.keys()) {
            const [cx, cy] = key.split(',').map(Number);
            if (cx < minCandX) minCandX = cx;
            if (cy < minCandY) minCandY = cy;
        }
    }
    const gradX0 = searchFull ? 0 : Math.max(0, minCandX - 4);
    const gradY0 = searchFull ? 0 : Math.max(0, minCandY - 4);

    const luma = new Float32Array(W * H);
    for (let y = gradY0; y < H; y++) {
        const row = y * W;
        for (let x = gradX0; x < W; x++) {
            const i = row + x;
            const idx = i * 4;
            // Include minimum channel weight so highlights saturated in R/G (like cream [14]) retain blue-channel signal!
            luma[i] = 0.25 * data[idx] + 0.45 * data[idx + 1] + 0.30 * data[idx + 2];
        }
    }
    const ux = new Float32Array(W * H);
    const uy = new Float32Array(W * H);
    const gxStart = Math.max(gradX0, 0);
    const gyStart = Math.max(gradY0, 0);
    for (let y = gyStart; y < H; y++) {
        const ym = y > 0 ? y - 1 : 0;
        const yp = y + 1 < H ? y + 1 : H - 1;
        for (let x = gxStart; x < W; x++) {
            const xm = x > 0 ? x - 1 : 0;
            const xp = x + 1 < W ? x + 1 : W - 1;
            const tl = luma[ym * W + xm];
            const tc = luma[ym * W + x];
            const tr = luma[ym * W + xp];
            const ml = luma[y * W + xm];
            const mr = luma[y * W + xp];
            const bl = luma[yp * W + xm];
            const bc = luma[yp * W + x];
            const br = luma[yp * W + xp];
            const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
            const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
            const d = Math.hypot(gx, gy) + 8.0;
            const i = y * W + x;
            ux[i] = gx / d;
            uy[i] = gy / d;
        }
    }

    const getTmpl = buildTemplateGradCache(alphaMaps);
    const pool = [];
    for (const [key, prior] of candMap.entries()) {
        const [x, y, sw, k] = key.split(',').map((v, i) => (i < 3 ? Number(v) : v));
        const res = evalQuadrantGeoScore(ux, uy, W, H, x, y, sw, getTmpl(k, sw), prior);
        if (res && res.score > 0) pool.push({ sc: res.score, geoSign: res.geoSign, x, y, sw, k });
    }
    pool.sort((a, b) => b.sc - a.sc);

    const shortDim = Math.min(W, H);
    const tinySizes = shortDim <= 200 ? [18, 20, 24, 28] : [];
    const relSizes = shortDim > 1800
        ? [0.046875, 0.0625, 0.0703, 0.088].map((r) => Math.max(96, Math.round(shortDim * r)))
        : [];
    const dynamicSizes = Array.from(new Set([...tinySizes, ...VALIDATION_SIZE_GRID, ...relSizes]))
        .filter((s) => s >= 14 && s <= shortDim)
        .sort((a, b) => a - b);

    if (!pool.length || pool[0].sc < 0.72) {
        const rx0 = searchFull ? 0 : Math.max(0, Math.floor(W * 0.45));
        const ry0 = searchFull ? 0 : Math.max(0, Math.floor(H * 0.45));
        const rW = W - rx0;
        const rH = H - ry0;
        const ds = Math.max(rW, rH) > 180 ? Math.max(2, Math.round(Math.max(rW, rH) / 160)) : 1;

        const roiUxFull = new Float32Array(rW * rH);
        const roiUyFull = new Float32Array(rW * rH);
        for (let y = 0; y < rH; y++) {
            const srcRow = (ry0 + y) * W + rx0;
            const dstRow = y * rW;
            roiUxFull.set(ux.subarray(srcRow, srcRow + rW), dstRow);
            roiUyFull.set(uy.subarray(srcRow, srcRow + rW), dstRow);
        }
        const { data: uxR, width: sW, height: sH } = downsampleUnitGrad(roiUxFull, rW, rH, ds);
        const { data: uyR } = downsampleUnitGrad(roiUyFull, rW, rH, ds);

        for (const sw of dynamicSizes) {
            if (sw > rW || sw > rH) continue;
            const k = (sw >= 56 && alphaMaps['96']) ? '96' : '48';
            const tmplFull = getTmpl(k, sw);
            if (!tmplFull) continue;

            if (searchFull) {
                const cxC = Math.max(0, Math.floor((W - sw) / 2));
                const cyC = Math.max(0, Math.floor((H - sw) / 2));
                if (cxC + sw <= W && cyC + sw <= H) {
                    const cRes = evalQuadrantGeoScore(ux, uy, W, H, cxC, cyC, sw, tmplFull, 0.05);
                    if (cRes && cRes.score > 0.15) pool.push({ sc: cRes.score, geoSign: cRes.geoSign, x: cxC, y: cyC, sw, k });
                }
                if (Math.min(H, W) >= 200 && (sw === 36 || sw === 48)) {
                    const mx = W - 96 - sw;
                    const my = H - 96 - sw;
                    const mRes = evalQuadrantGeoScore(ux, uy, W, H, mx, my, sw, tmplFull, 0.05);
                    if (mRes && mRes.score > 0.15) pool.push({ sc: mRes.score, geoSign: mRes.geoSign, x: mx, y: my, sw, k });
                }
            }

            const swD = Math.max(10, Math.floor(sw / ds));
            if (swD >= sW || swD >= sH) continue;
            const tmplD = getTmpl(k, swD);
            if (!tmplD) continue;
            const outW = sW - swD + 1;
            const outH = sH - swD + 1;
            const scMap = new Float32Array(outW * outH);
            const normD = tmplD.coarseNorm;
            const packed = tmplD.coarsePacked;
            const step = outW > 48 ? 2 : 1;

            for (let oy = 0; oy < outH; oy += step) {
                for (let ox = 0; ox < outW; ox += step) {
                    let dot = 0;
                    for (let i = 0; i < packed.length; i += 4) {
                        const idx = (oy + packed[i + 1]) * sW + (ox + packed[i]);
                        dot += uxR[idx] * packed[i + 2] + uyR[idx] * packed[i + 3];
                    }
                    scMap[oy * outW + ox] = Math.abs(dot) / normD;
                }
            }

            const peaks = [];
            for (let pIdx = 0; pIdx < 4; pIdx++) {
                let bestV = 0.20;
                let bestLx = -1;
                let bestLy = -1;
                for (let oy = 0; oy < outH; oy += step) {
                    for (let ox = 0; ox < outW; ox += step) {
                        const v = scMap[oy * outW + ox];
                        if (v > bestV) {
                            bestV = v;
                            bestLx = ox;
                            bestLy = oy;
                        }
                    }
                }
                if (bestLx < 0) break;
                peaks.push([bestLx, bestLy]);
                const zRad = Math.max(2, Math.floor(swD / 2));
                for (let zy = Math.max(0, bestLy - zRad); zy < Math.min(outH, bestLy + zRad + 1); zy++) {
                    for (let zx = Math.max(0, bestLx - zRad); zx < Math.min(outW, bestLx + zRad + 1); zx++) {
                        scMap[zy * outW + zx] = 0;
                    }
                }
            }

            for (const [lx, ly] of peaks) {
                const fx = rx0 + lx * ds;
                const fy = ry0 + ly * ds;
                let bestLoc = -1;
                let bestSign = 1;
                let bx = fx;
                let by = fy;
                const rad = Math.max(2, Math.ceil(ds * step * 0.6));
                for (let dy = -rad; dy <= rad; dy++) {
                    for (let dx = -rad; dx <= rad; dx++) {
                        const lRes = evalQuadrantGeoScore(ux, uy, W, H, fx + dx, fy + dy, sw, tmplFull, 0);
                        if (lRes && lRes.score > bestLoc) {
                            bestLoc = lRes.score;
                            bestSign = lRes.geoSign;
                            bx = fx + dx;
                            by = fy + dy;
                        }
                    }
                }
                if (bestLoc > 0.22) {
                    pool.push({ sc: bestLoc, geoSign: bestSign, x: bx, y: by, sw, k });
                }
            }
        }
    }

    // Smoothed-Sobel + HP-NCC rescue on small/medium noisy/low-contrast crops (<= 640px)
    pool.sort((a, b) => b.sc - a.sc);
    if (searchFull && (!pool.length || pool[0].sc < 0.62)) {
        const smLuma = gaussianBlurFloat2D(luma, W, H, 1.0);
        const { gx: sgx, gy: sgy } = computeSobel3x3(smLuma, W, H);
        const sux = new Float32Array(W * H);
        const suy = new Float32Array(W * H);
        for (let i = 0; i < luma.length; i++) {
            const d = Math.hypot(sgx[i], sgy[i]) + 2.2;
            sux[i] = sgx[i] / d;
            suy[i] = sgy[i] / d;
        }
        const dsS = Math.max(W, H) > 260 ? 2 : 1;
        const { data: suxR, width: sW, height: sH } = downsampleUnitGrad(sux, W, H, dsS);
        const { data: suyR } = downsampleUnitGrad(suy, W, H, dsS);
        const hpImg = new Float32Array(W * H);
        const hpBlur = gaussianBlurFloat2D(luma, W, H, 8.0);
        for (let i = 0; i < luma.length; i++) hpImg[i] = luma[i] - hpBlur[i];

        for (const sw of [36, 44, 48, 56, 64, 88, 96, 104]) {
            if (sw > shortDim) continue;
            const k = (sw >= 56 && alphaMaps['96']) ? '96' : '48';
            const tmplFull = getTmpl(k, sw);
            const swD = Math.max(12, Math.floor(sw / dsS));
            if (swD >= sW || swD >= sH) continue;
            const tmplD = getTmpl(k, swD);
            if (!tmplFull || !tmplD) continue;
            const outW = sW - swD + 1;
            const outH = sH - swD + 1;
            const stepS = outW > 56 ? 2 : 1;
            const normD = tmplD.qNorms[0] + tmplD.qNorms[1] + tmplD.qNorms[2] + tmplD.qNorms[3];
            const packed = tmplD.packed;
            let bestSm = 0.34;
            let bSx = -1;
            let bSy = -1;
            for (let oy = 0; oy < outH; oy += stepS) {
                for (let ox = 0; ox < outW; ox += stepS) {
                    let dot = 0;
                    for (let i = 0; i < packed.length; i += 5) {
                        const idx = (oy + packed[i + 1]) * sW + (ox + packed[i]);
                        dot += suxR[idx] * packed[i + 2] + suyR[idx] * packed[i + 3];
                    }
                    const v = Math.abs(dot) / normD;
                    if (v > bestSm) {
                        bestSm = v;
                        bSx = ox;
                        bSy = oy;
                    }
                }
            }
            if (bSx >= 0) {
                const fx = bSx * dsS;
                const fy = bSy * dsS;
                let bestLoc = -1;
                let bestSign = 1;
                let bx = fx;
                let by = fy;
                for (let dy = -3; dy <= 3; dy++) {
                    for (let dx = -3; dx <= 3; dx++) {
                        const lRes = evalQuadrantGeoScore(sux, suy, W, H, fx + dx, fy + dy, sw, tmplFull, 0);
                        if (lRes && lRes.score > bestLoc) {
                            bestLoc = lRes.score;
                            bestSign = lRes.geoSign;
                            bx = fx + dx;
                            by = fy + dy;
                        }
                    }
                }
                if (bestLoc >= 0.36) {
                    pool.push({ sc: bestLoc, geoSign: bestSign, x: bx, y: by, sw, k });
                }
            }

            // Fast exact Pearson HP-NCC scan for subtle bokeh stars [02] / tight 48px crops
            if (sw >= 44) {
                const ta = tmplFull.alpha;
                const stH = sw >= 72 ? 4 : 2;
                let nSample = 0;
                let tsSum = 0;
                let tsSq = 0;
                for (let py = 0; py < sw; py += 2) {
                    const tOff = py * sw;
                    for (let px = 0; px < sw; px += 2) {
                        const tv = ta[tOff + px];
                        tsSum += tv;
                        tsSq += tv * tv;
                        nSample++;
                    }
                }
                const tVar = Math.max(1e-4, tsSq - (tsSum * tsSum) / Math.max(1, nSample));
                const peaksHp = [];
                for (let y = 0; y <= H - sw; y += stH) {
                    for (let x = 0; x <= W - sw; x += stH) {
                        let sDot = 0;
                        let pSq = 0;
                        let pSum = 0;
                        for (let py = 0; py < sw; py += 2) {
                            const rowOff = (y + py) * W + x;
                            const tOff = py * sw;
                            for (let px = 0; px < sw; px += 2) {
                                const hv = hpImg[rowOff + px];
                                sDot += hv * ta[tOff + px];
                                pSq += hv * hv;
                                pSum += hv;
                            }
                        }
                        const pVar = Math.max(1e-4, pSq - (pSum * pSum) / nSample);
                        const ncc = (sDot - (pSum * tsSum) / nSample) / Math.sqrt(pVar * tVar);
                        const ancc = Math.abs(ncc);
                        if (ancc >= 0.36) {
                            peaksHp.push({ ancc, x, y, sgn: ncc < 0 ? -1 : 1 });
                        }
                    }
                }
                peaksHp.sort((a, b) => b.ancc - a.ancc);
                const keptHp = [];
                for (const pk of peaksHp) {
                    if (keptHp.some((k0) => Math.abs(k0.x - pk.x) < 24 && Math.abs(k0.y - pk.y) < 24)) continue;
                    let refBest = pk.ancc;
                    let rx = pk.x;
                    let ry = pk.y;
                    let rs = pk.sgn;
                    for (let dy = -2; dy <= 2; dy++) {
                        for (let dx = -2; dx <= 2; dx++) {
                            const cx = pk.x + dx;
                            const cy = pk.y + dy;
                            if (cx < 0 || cy < 0 || cx + sw > W || cy + sw > H) continue;
                            let sDot = 0;
                            let pSq = 0;
                            let pSum = 0;
                            for (let py = 0; py < sw; py += 2) {
                                const rowOff = (cy + py) * W + cx;
                                const tOff = py * sw;
                                for (let px = 0; px < sw; px += 2) {
                                    const hv = hpImg[rowOff + px];
                                    sDot += hv * ta[tOff + px];
                                    pSq += hv * hv;
                                    pSum += hv;
                                }
                            }
                            const pVar = Math.max(1e-4, pSq - (pSum * pSum) / nSample);
                            const ncc = (sDot - (pSum * tsSum) / nSample) / Math.sqrt(pVar * tVar);
                            if (Math.abs(ncc) > refBest) {
                                refBest = Math.abs(ncc);
                                rx = cx;
                                ry = cy;
                                rs = ncc < 0 ? -1 : 1;
                            }
                        }
                    }
                    keptHp.push({ x: rx, y: ry });
                    pool.push({ sc: Math.min(0.85, refBest + 0.14), geoSign: rs, x: rx, y: ry, sw, k });
                    if (keptHp.length >= 3) break;
                }
            }
        }
        pool.sort((a, b) => b.sc - a.sc);
    }

    if (!pool.length) {
        return {
            detected: false,
            code: 'NO_WATERMARK_FOUND',
            reason: 'no-watermark-found',
            bestScore: 0,
            threshold: 0.34
        };
    }

    if (pool[0].sc >= 0.72) {
        const top = pool[0];
        const ver = verifyCandidateRestoration(imageData, luma, top.x, top.y, top.sw, alphaMaps[top.k], top.sc, top.geoSign);
        if (ver.polarity !== 'reject') {
            const chk = passesGradientCancellation(imageData, luma, top, ver, alphaMaps);
            if (chk.ok) {
                return buildDetectionResult(top, ver, chk.restored, imageData.data);
            }
        }
    }

    const distinct = [];
    for (const item of pool) {
        const dup = distinct.some((d) =>
            Math.abs(item.x - d.x) < Math.max(12, Math.floor(item.sw / 3)) &&
            Math.abs(item.y - d.y) < Math.max(12, Math.floor(item.sw / 3)) &&
            Math.abs(item.sw - d.sw) < 4
        );
        if (!dup) {
            distinct.push(item);
            if (distinct.length >= 10) break;
        }
    }

    const verifiedCands = [];
    const isSmallCrop = Math.max(W, H) <= 400;
    let maxVerifiedScore = 0;
    let sawRejection = false;
    for (const item of distinct) {
        const ver = verifyCandidateRestoration(imageData, luma, item.x, item.y, item.sw, alphaMaps[item.k], item.sc, item.geoSign);
        if (ver.score > maxVerifiedScore) maxVerifiedScore = ver.score;
        if (ver.polarity !== 'reject') {
            const isBottomRight = item.x >= W * 0.45 && item.y >= H * 0.45;
            const isCenteredSq =
                Math.abs(item.x * 2 + item.sw - W) <= 4 &&
                Math.abs(item.y * 2 + item.sw - H) <= 4;
            if (!isSmallCrop && !isBottomRight && !isCenteredSq && item.sc < 0.72) {
                continue;
            }
            const minAcc = isCenteredSq ? 0.24 : 0.34;
            if (ver.score >= minAcc) {
                verifiedCands.push({ score: ver.score, cand: item, ver });
            }
        } else {
            sawRejection = true;
        }
    }
    verifiedCands.sort((a, b) => b.score - a.score);
    for (const entry of verifiedCands) {
        const chk = passesGradientCancellation(imageData, luma, entry.cand, entry.ver, alphaMaps);
        if (chk.ok) {
            return buildDetectionResult(entry.cand, entry.ver, chk.restored, imageData.data);
        }
        sawRejection = true;
    }
    const peakGeo = pool[0]?.sc || 0;
    const isLowConf = maxVerifiedScore >= 0.16 || peakGeo >= 0.45;
    return {
        detected: false,
        code: isLowConf ? 'LOW_CONFIDENCE_DETECTION' : sawRejection ? 'CANDIDATE_REJECTED' : 'NO_WATERMARK_FOUND',
        reason: isLowConf ? 'low-confidence' : 'no-watermark-found',
        bestScore: Number(Math.max(peakGeo, maxVerifiedScore).toFixed(4)),
        threshold: 0.34
    };
}

function passesGradientCancellation(imageData, luma, cand, ver, alphaMaps) {
    const detObj = {
        detected: true,
        x: cand.x,
        y: cand.y,
        size: cand.sw,
        variantKey: cand.k,
        polarity: ver.polarity,
        score: ver.score,
        geoScore: cand.sc
    };
    const restored = restoreUniversalGeminiWatermark(imageData, detObj, alphaMaps);
    if (!restored) return { ok: false, restored: null };

    const { width: W, height: H, data: resData } = restored.imageData;
    const { x: x0, y: y0, width: sw } = restored.position;
    const entry = alphaMaps[restored.variantKey] || alphaMaps[cand.k];
    if (!entry) return { ok: false, restored: null };
    const bsz = entry.size;
    let maxB = 0;
    for (let i = 0; i < entry.data.length; i++) {
        if (entry.data[i] > maxB) maxB = entry.data[i];
    }
    const normFac = 1 / Math.max(0.1, maxB);

    const pad = 2;
    const px0 = Math.max(0, x0 - pad);
    const py0 = Math.max(0, y0 - pad);
    const px1 = Math.min(W, x0 + sw + pad);
    const py1 = Math.min(H, y0 + sw + pad);
    const pW = px1 - px0;
    const pH = py1 - py0;
    const resL = new Float32Array(pW * pH);
    const aN = new Float32Array(pW * pH);
    for (let y = 0; y < pH; y++) {
        for (let x = 0; x < pW; x++) {
            const gi = ((py0 + y) * W + (px0 + x)) * 4;
            resL[y * pW + x] = 0.25 * resData[gi] + 0.45 * resData[gi + 1] + 0.30 * resData[gi + 2];
            const lx = px0 + x - x0;
            const ly = py0 + y - y0;
            if (lx >= 0 && lx < sw && ly >= 0 && ly < sw) {
                const u = clamp(Math.round(((lx + 0.5) / sw) * bsz - 0.5), 0, bsz - 1);
                const v = clamp(Math.round(((ly + 0.5) / sw) * bsz - 0.5), 0, bsz - 1);
                aN[y * pW + x] = entry.data[v * bsz + u] * normFac;
            }
        }
    }

    let gBef = 0;
    let gAft = 0;
    let gNorm = 1e-6;
    for (let y = 1; y < pH - 1; y++) {
        for (let x = 1; x < pW - 1; x++) {
            const lx = px0 + x - x0;
            const ly = py0 + y - y0;
            if (lx < 0 || lx >= sw || ly < 0 || ly >= sw) continue;
            const i = y * pW + x;
            const agx = (aN[i + 1] - aN[i - 1]) * 0.5;
            const agy = (aN[i + pW] - aN[i - pW]) * 0.5;
            const am = Math.hypot(agx, agy);
            if (am <= 1e-4) continue;
            const gy0 = py0 + y;
            const gx0 = px0 + x;
            if (gx0 <= 0 || gx0 >= W - 1 || gy0 <= 0 || gy0 >= H - 1) continue;
            const ogx = (luma[gy0 * W + (gx0 + 1)] - luma[gy0 * W + (gx0 - 1)]) * 0.5;
            const ogy = (luma[(gy0 + 1) * W + gx0] - luma[(gy0 - 1) * W + gx0]) * 0.5;
            const od = Math.hypot(ogx, ogy) + 4.0;
            const rgx = (resL[i + 1] - resL[i - 1]) * 0.5;
            const rgy = (resL[i + pW] - resL[i - pW]) * 0.5;
            const rd = Math.hypot(rgx, rgy) + 4.0;
            gBef += (ogx / od) * agx + (ogy / od) * agy;
            gAft += (rgx / rd) * agx + (rgy / rd) * agy;
            gNorm += am;
        }
    }
    const bef = gBef / gNorm;
    const aft = gAft / gNorm;
    const denom = Math.max(0.08, Math.abs(bef));
    const signedRatio = (bef >= 0 ? aft : -aft) / denom;
    if (signedRatio < -0.26 || Math.abs(aft) / Math.max(0.10, Math.abs(bef)) > 0.38) {
        return { ok: false, restored: null };
    }
    return { ok: true, restored };
}

function buildDetectionResult(cand, ver, restored, srcData) {
    const out = {
        detected: true,
        x: cand.x,
        y: cand.y,
        size: cand.sw,
        variantKey: cand.k,
        polarity: ver.polarity,
        score: ver.score,
        geoScore: cand.sc
    };
    if (restored) {
        Object.defineProperty(out, '_cachedRestored', { value: { srcData, restored }, enumerable: false });
    }
    return out;
}

function solveCollarBackground(patchRgb, pW, pH, aNorm, preferDarkFloor = false) {
    const nPix = pW * pH;
    const outer = new Uint8Array(nPix);
    const outerF = new Float32Array(nPix);
    for (let i = 0; i < nPix; i++) {
        if (aNorm[i] <= 0.008) {
            outer[i] = 1;
            outerF[i] = 1;
        }
    }

    // Smooth isotropic neighbor fallback + Telea-like harmonic push from outer pixels
    const sigIso = Math.max(2.0, Math.min(pW, pH) * 0.12);
    const denIso = gaussianBlurFloat2D(outerF, pW, pH, sigIso);
    const bgIso = new Float32Array(nPix * 3);
    for (let c = 0; c < 3; c++) {
        const ch = new Float32Array(nPix);
        for (let i = 0; i < nPix; i++) ch[i] = outerF[i] * patchRgb[i * 3 + c];
        const num = gaussianBlurFloat2D(ch, pW, pH, sigIso);
        for (let i = 0; i < nPix; i++) {
            bgIso[i * 3 + c] = denIso[i] > 1e-4 ? num[i] / denIso[i] : patchRgb[i * 3 + c];
        }
    }

    // Edge-preserving inward morphological/Telea propagation from exact clean outer boundary
    // Stops high-contrast top/right edges (like [03]/[05] desk trim) from bleeding into uniform dark wood!
    const patchLumaArr = new Float32Array(nPix);
    for (let i = 0; i < nPix; i++) patchLumaArr[i] = lumaAtRgb(patchRgb, i * 3);
    const { gx: pgx, gy: pgy } = computeSobel3x3(patchLumaArr, pW, pH);
    const patchGrad = new Float32Array(nPix);
    const edgeTrust = new Float32Array(nPix);
    for (let i = 0; i < nPix; i++) {
        patchGrad[i] = Math.hypot(pgx[i], pgy[i]) * 0.25;
        edgeTrust[i] = outer[i] ? (1 / (1 + (patchGrad[i] / 9) ** 2)) : 0;
    }

    const bgProp = Float32Array.from(patchRgb);
    const known = Uint8Array.from(outer);
    const front = new Uint8Array(nPix);
    const nextFront = new Uint8Array(nPix);
    for (let y = 1; y < pH - 1; y++) {
        for (let x = 1; x < pW - 1; x++) {
            const idx = y * pW + x;
            if (!known[idx] && (known[idx - 1] || known[idx + 1] || known[idx - pW] || known[idx + pW])) {
                front[idx] = 1;
            }
        }
    }
    let hasFront = true;
    let passCount = 0;
    while (hasFront && passCount < pW + pH) {
        hasFront = false;
        let deferredCount = 0;
        passCount++;
        nextFront.fill(0);
        for (let y = 0; y < pH; y++) {
            for (let x = 0; x < pW; x++) {
                const idx = y * pW + x;
                if (!front[idx]) continue;
                const pL = patchLumaArr[idx];
                let s0 = 0, s1 = 0, s2 = 0, wSum = 0, tSum = 0;
                let s0All = 0, s1All = 0, s2All = 0, wAll = 0, tAll = 0;
                for (let dy = -1; dy <= 1; dy++) {
                    const yy = y + dy;
                    if (yy < 0 || yy >= pH) continue;
                    for (let dx = -1; dx <= 1; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        const xx = x + dx;
                        if (xx < 0 || xx >= pW) continue;
                        const ni = yy * pW + xx;
                        if (!known[ni]) continue;
                        const distW = ((dx === 0 || dy === 0) ? 1.0 : 0.707) * (0.015 + edgeTrust[ni]);
                        s0All += bgProp[ni * 3] * distW;
                        s1All += bgProp[ni * 3 + 1] * distW;
                        s2All += bgProp[ni * 3 + 2] * distW;
                        tAll += edgeTrust[ni] * distW;
                        wAll += distW;
                        if (!preferDarkFloor || (lumaAtRgb(bgProp, ni * 3) <= pL + 4 && edgeTrust[ni] > 0.12)) {
                            s0 += bgProp[ni * 3] * distW;
                            s1 += bgProp[ni * 3 + 1] * distW;
                            s2 += bgProp[ni * 3 + 2] * distW;
                            tSum += edgeTrust[ni] * distW;
                            wSum += distW;
                        }
                    }
                }
                // Defer if only impossible bright or seam-crossing neighbors exist on early passes
                if (wSum <= 0 && passCount < Math.max(pW, pH) && wAll > 0) {
                    nextFront[idx] = 1;
                    deferredCount++;
                    continue;
                }
                const useW = wSum > 0 ? wSum : wAll;
                const u0 = wSum > 0 ? s0 : s0All;
                const u1 = wSum > 0 ? s1 : s1All;
                const u2 = wSum > 0 ? s2 : s2All;
                const uT = wSum > 0 ? tSum : tAll;
                if (useW > 0) {
                    bgProp[idx * 3] = u0 / useW;
                    bgProp[idx * 3 + 1] = u1 / useW;
                    bgProp[idx * 3 + 2] = u2 / useW;
                    edgeTrust[idx] = clamp(uT / useW, 0, 1);
                    known[idx] = 1;
                    hasFront = true;
                    for (let dy = -1; dy <= 1; dy++) {
                        const yy = y + dy;
                        if (yy < 0 || yy >= pH) continue;
                        for (let dx = -1; dx <= 1; dx++) {
                            if (Math.abs(dx) + Math.abs(dy) !== 1) continue;
                            const xx = x + dx;
                            if (xx >= 0 && xx < pW && !known[yy * pW + xx]) {
                                nextFront[yy * pW + xx] = 1;
                                hasFront = true;
                            }
                        }
                    }
                }
            }
        }
        if (!hasFront && deferredCount > 0) {
            preferDarkFloor = false;
            // Relax seam strictness on any truly isolated island pixels only after clean flood finishes
            for (let i = 0; i < nPix; i++) {
                if (known[i] && edgeTrust[i] < 0.14) edgeTrust[i] = 0.14;
            }
            hasFront = true;
        }
        front.set(nextFront);
    }
    // Gentle 4-pass isotropic smooth inside masked pixels ONLY weighted against source known edges
    const tmpProp = new Float32Array(nPix * 3);
    const invTwoSig2 = 1 / (2 * 22 * 22);
    for (let it = 0; it < 4; it++) {
        tmpProp.set(bgProp);
        for (let y = 1; y < pH - 1; y++) {
            for (let x = 1; x < pW - 1; x++) {
                const idx = y * pW + x;
                if (outer[idx]) continue;
                const c0 = tmpProp[idx * 3], c1 = tmpProp[idx * 3 + 1], c2 = tmpProp[idx * 3 + 2];
                let s0 = 0, s1 = 0, s2 = 0, wTot = 0;
                const nbrs = [idx - 1, idx + 1, idx - pW, idx + pW];
                for (const ni of nbrs) {
                    const n0 = tmpProp[ni * 3], n1 = tmpProp[ni * 3 + 1], n2 = tmpProp[ni * 3 + 2];
                    const d2 = ((n0 - c0) ** 2 + (n1 - c1) ** 2 + (n2 - c2) ** 2) / 3;
                    const w = Math.exp(-d2 * invTwoSig2);
                    s0 += n0 * w; s1 += n1 * w; s2 += n2 * w; wTot += w;
                }
                if (wTot > 1e-5) {
                    bgProp[idx * 3] = s0 / wTot;
                    bgProp[idx * 3 + 1] = s1 / wTot;
                    bgProp[idx * 3 + 2] = s2 / wTot;
                }
            }
        }
    }

    // Tight 1D row and column collar linear interpolation (protects horizontal stripes & vertical seams!)
    const rowBg = Float32Array.from(bgProp);
    const rowWt = new Float32Array(nPix);
    for (let y = 0; y < pH; y++) {
        let inMin = -1;
        let inMax = -1;
        for (let x = 0; x < pW; x++) {
            if (!outer[y * pW + x]) {
                if (inMin === -1) inMin = x;
                inMax = x;
            }
        }
        if (inMin === -1) continue;
        const oxL = [];
        for (let x = Math.max(0, inMin - 7); x < inMin; x++) {
            if (outer[y * pW + x]) oxL.push(x);
        }
        const oxR = [];
        for (let x = inMax + 1; x < Math.min(pW, inMax + 8); x++) {
            if (outer[y * pW + x]) oxR.push(x);
        }
        if (oxL.length >= 2 && oxR.length >= 2) {
            const xLAnchor = oxL[oxL.length - 1];
            const xRAnchor = oxR[0];
            const span = Math.max(1, xRAnchor - xLAnchor);
            const medL = [
                medianOf(oxL.map((x) => patchRgb[(y * pW + x) * 3])),
                medianOf(oxL.map((x) => patchRgb[(y * pW + x) * 3 + 1])),
                medianOf(oxL.map((x) => patchRgb[(y * pW + x) * 3 + 2]))
            ];
            const medR = [
                medianOf(oxR.map((x) => patchRgb[(y * pW + x) * 3])),
                medianOf(oxR.map((x) => patchRgb[(y * pW + x) * 3 + 1])),
                medianOf(oxR.map((x) => patchRgb[(y * pW + x) * 3 + 2]))
            ];
            for (let x = xLAnchor + 1; x < xRAnchor; x++) {
                const t = (x - xLAnchor) / span;
                for (let c = 0; c < 3; c++) {
                    rowBg[(y * pW + x) * 3 + c] = medL[c] * (1 - t) + medR[c] * t;
                }
            }
            const diff = Math.hypot(medL[0] - medR[0], medL[1] - medR[1], medL[2] - medR[2]);
            let lMean = 0;
            const both = oxL.concat(oxR);
            for (const x of both) lMean += lumaAtRgb(patchRgb, (y * pW + x) * 3);
            lMean /= both.length;
            let segVar = 0;
            for (const x of both) {
                const d = lumaAtRgb(patchRgb, (y * pW + x) * 3) - lMean;
                segVar += d * d;
            }
            const segStd = Math.sqrt(segVar / both.length);
            const w = 1 / (1 + (diff / 12) ** 2 + (segStd / 10) ** 2);
            const w2 = w * w;
            for (let x = 0; x < pW; x++) rowWt[y * pW + x] = w2;
        }
    }

    const colBg = Float32Array.from(bgProp);
    const colWt = new Float32Array(nPix);
    for (let x = 0; x < pW; x++) {
        let inMin = -1;
        let inMax = -1;
        for (let y = 0; y < pH; y++) {
            if (!outer[y * pW + x]) {
                if (inMin === -1) inMin = y;
                inMax = y;
            }
        }
        if (inMin === -1) continue;
        const oyT = [];
        for (let y = Math.max(0, inMin - 7); y < inMin; y++) {
            if (outer[y * pW + x]) oyT.push(y);
        }
        const oyB = [];
        for (let y = inMax + 1; y < Math.min(pH, inMax + 8); y++) {
            if (outer[y * pW + x]) oyB.push(y);
        }
        if (oyT.length >= 2 && oyB.length >= 2) {
            const yTAnchor = oyT[oyT.length - 1];
            const yBAnchor = oyB[0];
            const span = Math.max(1, yBAnchor - yTAnchor);
            const medT = [
                medianOf(oyT.map((y) => patchRgb[(y * pW + x) * 3])),
                medianOf(oyT.map((y) => patchRgb[(y * pW + x) * 3 + 1])),
                medianOf(oyT.map((y) => patchRgb[(y * pW + x) * 3 + 2]))
            ];
            const medB = [
                medianOf(oyB.map((y) => patchRgb[(y * pW + x) * 3])),
                medianOf(oyB.map((y) => patchRgb[(y * pW + x) * 3 + 1])),
                medianOf(oyB.map((y) => patchRgb[(y * pW + x) * 3 + 2]))
            ];
            for (let y = yTAnchor + 1; y < yBAnchor; y++) {
                const t = (y - yTAnchor) / span;
                for (let c = 0; c < 3; c++) {
                    colBg[(y * pW + x) * 3 + c] = medT[c] * (1 - t) + medB[c] * t;
                }
            }
            const diff = Math.hypot(medT[0] - medB[0], medT[1] - medB[1], medT[2] - medB[2]);
            let lMean = 0;
            const both = oyT.concat(oyB);
            for (const y of both) lMean += lumaAtRgb(patchRgb, (y * pW + x) * 3);
            lMean /= both.length;
            let segVar = 0;
            for (const y of both) {
                const d = lumaAtRgb(patchRgb, (y * pW + x) * 3) - lMean;
                segVar += d * d;
            }
            const segStd = Math.sqrt(segVar / both.length);
            const w = 1 / (1 + (diff / 12) ** 2 + (segStd / 10) ** 2);
            const w2 = w * w;
            for (let y = 0; y < pH; y++) colWt[y * pW + x] = w2;
        }
    }

    const bg = new Float32Array(nPix * 3);
    const conf = new Float32Array(nPix);
    for (let i = 0; i < nPix; i++) {
        const rw = rowWt[i];
        const cw = colWt[i];
        const pw = 0.04 + 0.35 * edgeTrust[i];
        const tot = rw + cw + pw;
        for (let c = 0; c < 3; c++) {
            bg[i * 3 + c] = (rowBg[i * 3 + c] * rw + colBg[i * 3 + c] * cw + bgProp[i * 3 + c] * pw) / tot;
        }
        conf[i] = Math.max(0.08, clamp(Math.max(rw, cw, edgeTrust[i] * 0.72), 0, 1));
    }
    return { bg, conf, rowBg, rowWt };
}

function sampleBilinearRgb(rgb, w, h, x, y) {
    const cx = clamp(x, 0, w - 1);
    const cy = clamp(y, 0, h - 1);
    const x0 = Math.floor(cx);
    const y0 = Math.floor(cy);
    const x1 = Math.min(w - 1, x0 + 1);
    const y1 = Math.min(h - 1, y0 + 1);
    const fx = cx - x0;
    const fy = cy - y0;
    const i00 = (y0 * w + x0) * 3;
    const i10 = (y0 * w + x1) * 3;
    const i01 = (y1 * w + x0) * 3;
    const i11 = (y1 * w + x1) * 3;
    return [
        (rgb[i00] * (1 - fx) + rgb[i10] * fx) * (1 - fy) + (rgb[i01] * (1 - fx) + rgb[i11] * fx) * fy,
        (rgb[i00 + 1] * (1 - fx) + rgb[i10 + 1] * fx) * (1 - fy) + (rgb[i01 + 1] * (1 - fx) + rgb[i11 + 1] * fx) * fy,
        (rgb[i00 + 2] * (1 - fx) + rgb[i10 + 2] * fx) * (1 - fy) + (rgb[i01 + 2] * (1 - fx) + rgb[i11 + 2] * fx) * fy
    ];
}

export function applyNormalDipoleContourPolish(cleanedRgb, pW, pH, aNorm, outerDilate = 1, origRgb = null) {
    const { gx: agx, gy: agy } = computeSobel3x3(aNorm, pW, pH);
    const seam = new Float32Array(pW * pH);
    const band = new Uint8Array(pW * pH);
    const maxCoreBand = outerDilate >= 2 ? 0.85 : 0.72;
    for (let i = 0; i < pW * pH; i++) {
        const am = Math.hypot(agx[i], agy[i]);
        if (am > 0.018 || (aNorm[i] > 0.004 && aNorm[i] < maxCoreBand)) {
            seam[i] = 1;
            band[i] = 1;
        }
    }
    const dRad = outerDilate >= 2 ? 2 : 1;
    for (let y = 0; y < pH; y++) {
        for (let x = 0; x < pW; x++) {
            if (aNorm[y * pW + x] <= 0.005) continue;
            for (let dy = -dRad; dy <= dRad; dy++) {
                const yy = y + dy;
                if (yy < 0 || yy >= pH) continue;
                for (let dx = -dRad; dx <= dRad; dx++) {
                    const xx = x + dx;
                    if (xx >= 0 && xx < pW) band[yy * pW + xx] = 1;
                }
            }
        }
    }

    let origLuma = null;
    let ogx = null;
    let ogy = null;
    if (origRgb) {
        origLuma = new Float32Array(pW * pH);
        for (let i = 0; i < pW * pH; i++) origLuma[i] = lumaAtRgb(origRgb, i * 3);
        const og = computeSobel3x3(origLuma, pW, pH);
        ogx = og.gx;
        ogy = og.gy;
    }

    const negGx = agx.map((v) => -v);
    const negGy = agy.map((v) => -v);
    const nx = gaussianBlurFloat2D(negGx, pW, pH, 1.2);
    const ny = gaussianBlurFloat2D(negGy, pW, pH, 1.2);
    const bandW = gaussianBlurFloat2D(seam, pW, pH, outerDilate >= 2 ? 1.05 : 0.7);
    const out = Float32Array.from(cleanedRgb);
    const sampleOutDist = outerDilate >= 2 ? 2.8 : 3.0;
    const sampleInDist = outerDilate >= 2 ? 5.0 : 3.0;

    for (let y = 0; y < pH; y++) {
        for (let x = 0; x < pW; x++) {
            const idx = y * pW + x;
            if (!band[idx]) continue;
            const nMag = Math.hypot(nx[idx], ny[idx]);
            const ux = nMag > 1e-4 ? nx[idx] / nMag : 0;
            const uy = nMag > 1e-4 ? ny[idx] / nMag : 0;
            const bOut = sampleBilinearRgb(cleanedRgb, pW, pH, x + ux * sampleOutDist, y + uy * sampleOutDist);
            const bIn = sampleBilinearRgb(cleanedRgb, pW, pH, x - ux * sampleInDist, y - uy * sampleInDist);
            const outL = 0.25 * bOut[0] + 0.45 * bOut[1] + 0.30 * bOut[2];
            const inL = 0.25 * bIn[0] + 0.45 * bIn[1] + 0.30 * bIn[2];
            const cur = [cleanedRgb[idx * 3], cleanedRgb[idx * 3 + 1], cleanedRgb[idx * 3 + 2]];
            const curL = 0.25 * cur[0] + 0.45 * cur[1] + 0.30 * cur[2];

            // Protect thin dark scene strokes / text / comic ink lines crossing the contour
            if (origRgb && curL < Math.min(outL, inL) - 18) {
                const oOut = sampleBilinearRgb(origRgb, pW, pH, x + ux * sampleOutDist, y + uy * sampleOutDist);
                const oIn = sampleBilinearRgb(origRgb, pW, pH, x - ux * sampleInDist, y - uy * sampleInDist);
                const oOutL = 0.25 * oOut[0] + 0.45 * oOut[1] + 0.30 * oOut[2];
                const oInL = 0.25 * oIn[0] + 0.45 * oIn[1] + 0.30 * oIn[2];
                if (origLuma[idx] < Math.min(oOutL, oInL) - 12) continue;
            }

            const mid = [
                0.5 * (bOut[0] + bIn[0]),
                0.5 * (bOut[1] + bIn[1]),
                0.5 * (bOut[2] + bIn[2])
            ];
            const normalGap = Math.hypot(bOut[0] - bIn[0], bOut[1] - bIn[1], bOut[2] - bIn[2]);

            let ovSq = 0;
            let devSq = 0;
            const clamped = [0, 0, 0];
            for (let c = 0; c < 3; c++) {
                const lo = Math.min(bOut[c], bIn[c]);
                const hi = Math.max(bOut[c], bIn[c]);
                const ov = Math.max(0, cur[c] - hi) + Math.max(0, lo - cur[c]);
                ovSq += ov * ov;
                const d = cur[c] - mid[c];
                devSq += d * d;
                clamped[c] = clamp(cur[c], lo, hi);
            }
            const ovMag = Math.sqrt(ovSq);
            const devMid = Math.sqrt(devSq);
            if (normalGap > 42) continue;
            let crossGuard = 1.0;
            if (ogx && nMag > 1e-4) {
                const crossGrad = Math.abs(ogx[idx] * uy - ogy[idx] * ux) * 0.25;
                crossGuard = Math.exp(-((Math.max(0, crossGrad - 11) / 13) ** 2));
            }
            const smoothW = Math.exp(-((Math.max(0, normalGap - 14) / 14) ** 2));
            const spikeW = clamp((ovMag - 3) / 10, 0, 1) * Math.exp(-((Math.max(0, normalGap - 26) / 16) ** 2));
            const w = clamp(Math.max(smoothW, spikeW) * bandW[idx] * crossGuard, 0, 0.92);
            if (w <= 0.01) continue;
            const useClamped = ovMag > devMid * 0.5;
            for (let c = 0; c < 3; c++) {
                const target = useClamped ? (clamped[c] * 0.35 + mid[c] * 0.65) : mid[c];
                out[idx * 3 + c] = clamp(cur[c] * (1 - w) + target * w, 0, 255);
            }
        }
    }
    return out;
}

function applyHighAlphaNoisePolish(cleanedRgb, origRgb, pW, pH, aNorm, coreAlpha) {
    if (coreAlpha < 0.42) return cleanedRgb;
    const origLuma = new Float32Array(pW * pH);
    for (let i = 0; i < origLuma.length; i++) origLuma[i] = lumaAtRgb(origRgb, i * 3);
    const { gx, gy } = computeSobel3x3(origLuma, pW, pH);
    const { gx: agx, gy: agy } = computeSobel3x3(aNorm, pW, pH);
    const out = Float32Array.from(cleanedRgb);
    const strength = clamp((coreAlpha - 0.36) * 1.6, 0, 0.85);

    for (let y = 2; y < pH - 2; y++) {
        for (let x = 2; x < pW - 2; x++) {
            const idx = y * pW + x;
            const a = aNorm[idx];
            if (a < 0.25 && Math.hypot(agx[idx], agy[idx]) < 0.03) continue;
            const edgeGuard = Math.exp(-((Math.max(0, Math.hypot(gx[idx], gy[idx]) - 36) / 28) ** 2));
            const wBase = clamp(a * 0.55 + Math.hypot(agx[idx], agy[idx]) * 1.2, 0, 0.8) * edgeGuard * strength;
            if (wBase <= 0.02) continue;

            const cR = cleanedRgb[idx * 3];
            const cG = cleanedRgb[idx * 3 + 1];
            const cB = cleanedRgb[idx * 3 + 2];
            let sR = 0;
            let sG = 0;
            let sB = 0;
            let wSum = 0;
            for (let dy = -2; dy <= 2; dy++) {
                for (let dx = -2; dx <= 2; dx++) {
                    const j = (y + dy) * pW + (x + dx);
                    const nR = cleanedRgb[j * 3];
                    const nG = cleanedRgb[j * 3 + 1];
                    const nB = cleanedRgb[j * 3 + 2];
                    const dc2 = ((nR - cR) ** 2 + (nG - cG) ** 2 + (nB - cB) ** 2) / 3;
                    const wb = Math.exp(-(dx * dx + dy * dy) / 3.5) * Math.exp(-dc2 / (2 * 24 * 24));
                    sR += nR * wb;
                    sG += nG * wb;
                    sB += nB * wb;
                    wSum += wb;
                }
            }
            if (wSum > 1e-4) {
                out[idx * 3] = clamp(cR * (1 - wBase) + (sR / wSum) * wBase, 0, 255);
                out[idx * 3 + 1] = clamp(cG * (1 - wBase) + (sG / wSum) * wBase, 0, 255);
                out[idx * 3 + 2] = clamp(cB * (1 - wBase) + (sB / wSum) * wBase, 0, 255);
            }
        }
    }
    return out;
}

export function restoreUniversalGeminiWatermark(imageData, detection, alphaMaps = {}) {
    if (!detection?.detected) return null;
    if (detection._cachedRestored && detection._cachedRestored.srcData === imageData?.data) {
        return detection._cachedRestored.restored;
    }
    const { width: W, height: H, data } = imageData;
    const { x: x0, y: y0, size: sw, variantKey: initKey, polarity } = detection;
    const pad = Math.max(10, Math.floor(sw / 5));
    const px0 = Math.max(0, x0 - pad);
    const py0 = Math.max(0, y0 - pad);
    const px1 = Math.min(W, x0 + sw + pad);
    const py1 = Math.min(H, y0 + sw + pad);
    const pW = px1 - px0;
    const pH = py1 - py0;
    const nPix = pW * pH;
    const ox = x0 - px0;
    const oy = y0 - py0;

    const patchRgb = new Float32Array(nPix * 3);
    const patchLuma = new Float32Array(nPix);
    for (let y = 0; y < pH; y++) {
        for (let x = 0; x < pW; x++) {
            const sIdx = ((py0 + y) * W + (px0 + x)) * 4;
            const dIdx = (y * pW + x) * 3;
            patchRgb[dIdx] = data[sIdx];
            patchRgb[dIdx + 1] = data[sIdx + 1];
            patchRgb[dIdx + 2] = data[sIdx + 2];
            patchLuma[y * pW + x] = lumaAtRgb(patchRgb, dIdx);
        }
    }

    const { gx: igx, gy: igy } = computeSobel3x3(patchLuma, pW, pH);
    const ux = new Float32Array(nPix);
    const uy = new Float32Array(nPix);
    for (let i = 0; i < nPix; i++) {
        const d = Math.hypot(igx[i], igy[i]) + 5;
        ux[i] = igx[i] / d;
        uy[i] = igy[i] / d;
    }

    const candKeys = sw >= 56
        ? [initKey, ...Object.keys(alphaMaps).filter((k) => k !== initKey && k !== '36-v2')]
        : ['48', ...Object.keys(alphaMaps).filter((k) => k !== '48' && k !== '36-v2' && k !== '96-20260520')];
    let bestMk = candKeys[0];
    let bestMkDot = -1;
    for (const cmk of candKeys) {
        const entry = alphaMaps[cmk];
        if (!entry) continue;
        const at = warpAlphaPatch(entry.data, entry.size, pW, pH, ox, oy, sw, 0, 0, 1);
        const { gx: agx, gy: agy } = computeSobel3x3(at, pW, pH);
        let dot = 0;
        let norm = 1e-6;
        for (let i = 0; i < nPix; i++) {
            dot += ux[i] * agx[i] + uy[i] * agy[i];
            norm += Math.hypot(agx[i], agy[i]);
        }
        const ad = Math.abs(dot) / norm;
        const thresh = bestMkDot < 0 ? 0 : (cmk === candKeys[0] ? 0 : 0.015);
        if (ad > bestMkDot + thresh) {
            bestMkDot = ad;
            bestMk = cmk;
        }
    }

    let bestAlign = { dot: bestMkDot, mk: bestMk, dx: 0, dy: 0, sc: 1 };
    const alignEntry = alphaMaps[bestMk];
    for (const dyV of [-0.5, 0, 0.5]) {
        for (const dxV of [-0.5, 0, 0.5]) {
            if (dxV === 0 && dyV === 0) continue;
            const at = warpAlphaPatch(alignEntry.data, alignEntry.size, pW, pH, ox, oy, sw, dxV, dyV, 1);
            const { gx: agx, gy: agy } = computeSobel3x3(at, pW, pH);
            let dot = 0;
            let norm = 1e-6;
            for (let i = 0; i < nPix; i++) {
                dot += ux[i] * agx[i] + uy[i] * agy[i];
                norm += Math.hypot(agx[i], agy[i]);
            }
            const ad = Math.abs(dot) / norm;
            if (ad > bestAlign.dot + 0.004) {
                bestAlign = { dot: ad, mk: bestMk, dx: dxV, dy: dyV, sc: 1 };
            }
        }
    }
    for (const scV of [0.94, 0.97, 1.03, 1.06]) {
        const at = warpAlphaPatch(alignEntry.data, alignEntry.size, pW, pH, ox, oy, sw, bestAlign.dx, bestAlign.dy, scV);
        const { gx: agx, gy: agy } = computeSobel3x3(at, pW, pH);
        let dot = 0;
        let norm = 1e-6;
        for (let i = 0; i < nPix; i++) {
            dot += ux[i] * agx[i] + uy[i] * agy[i];
            norm += Math.hypot(agx[i], agy[i]);
        }
        const ad = Math.abs(dot) / norm;
        if (ad > bestAlign.dot + 0.012) {
            bestAlign = { dot: ad, mk: bestMk, dx: bestAlign.dx, dy: bestAlign.dy, sc: scV };
        }
    }

    // Compute plateau median of base template (avoids edge-spike inflation on 96-20260520)
    const bestEntry = alphaMaps[bestAlign.mk];
    const nzVals = [];
    for (let i = 0; i < bestEntry.data.length; i++) {
        if (bestEntry.data[i] > 0.22) nzVals.push(bestEntry.data[i]);
    }
    const amaxB = nzVals.length ? medianOf(nzVals) : 0.502;
    const aInitRaw = warpAlphaPatch(bestEntry.data, bestEntry.size, pW, pH, ox, oy, sw, bestAlign.dx, bestAlign.dy, bestAlign.sc);
    const aInit = aInitRaw.map((v) => clamp(v / Math.max(0.1, amaxB), 0, 1));
    const { bg: bg0, conf: conf0, rowBg: rowBg0, rowWt: rowWt0 } = solveCollarBackground(patchRgb, pW, pH, aInit, polarity !== 'dark');

    const negRows = [];
    for (let y = 0; y < pH; y++) {
        if (rowWt0[y * pW] <= 0.20) continue;
        let rbSum = 0;
        let rpSum = 0;
        let nC = 0;
        for (let x = 0; x < pW; x++) {
            const idx = y * pW + x;
            if (aInit[idx] > 0.55) {
                rbSum += lumaAtRgb(rowBg0, idx * 3);
                rpSum += patchLuma[idx];
                nC++;
            }
        }
        if (nC > 0 && (rbSum / nC) > 55) {
            negRows.push((rpSum / nC) - (rbSum / nC));
        }
    }
    const isDarkDamaged = polarity === 'dark' || (negRows.length >= 3 && medianOf(negRows) < -18);

    let cleanedRgb = Float32Array.from(patchRgb);
    let coreAlphaOut = 0;
    let appliedMode = 'white';

    if (isDarkDamaged) {
        appliedMode = 'dark';
        const ratios = [];
        for (let y = 0; y < pH; y++) {
            for (let x = 0; x < pW; x++) {
                const idx = y * pW + x;
                if (aInit[idx] <= 0.55) continue;
                const bgL = lumaAtRgb(bg0, idx * 3);
                const rpL = patchLuma[idx];
                if (bgL > 40 && rpL < bgL - 3.5) {
                    ratios.push((bgL - rpL) / Math.max(15, bgL - 4));
                }
            }
        }
        const ad = ratios.length ? clamp(medianOf(ratios), 0.025, 0.88) : 0.45;
        coreAlphaOut = ad;
        for (let i = 0; i < nPix; i++) {
            if (aInit[i] <= 0.008) continue;
            const adPix = clamp(ad * aInit[i], 0, 0.85);
            for (let c = 0; c < 3; c++) {
                cleanedRgb[i * 3 + c] = clamp((patchRgb[i * 3 + c] - adPix * 4) / Math.max(0.15, 1 - adPix), 0, 255);
            }
        }
        cleanedRgb = applyNormalDipoleContourPolish(cleanedRgb, pW, pH, aInit, 1, patchRgb);
    } else {
        const ea0 = new Float32Array(nPix);
        const v0 = new Uint8Array(nPix);
        const cSeedVals = [];
        const fallbackSeeds = [];
        for (let i = 0; i < nPix; i++) {
            let ws = 0;
            let ns = 0;
            for (let c = 0; c < 3; c++) {
                const ch = patchRgb[i * 3 + c];
                const bc = bg0[i * 3 + c];
                const hr = 255 - bc;
                if (ch < 249.5 && ch > 2.5 && hr > 18) {
                    ws += hr * hr;
                    ns += hr * (ch - bc);
                }
            }
            if (ws > 100) {
                v0[i] = 1;
                ea0[i] = ns / ws;
                if (aInit[i] > 0.78 && conf0[i] > 0.35 && ea0[i] > 0.02 && ea0[i] < 0.96) {
                    cSeedVals.push(ea0[i]);
                } else if (aInit[i] > 0.68 && ea0[i] > 0.02 && ea0[i] < 0.96) {
                    fallbackSeeds.push(ea0[i]);
                }
            }
        }
        const caSeed = cSeedVals.length >= 10 ? medianOf(cSeedVals) : fallbackSeeds.length ? medianOf(fallbackSeeds) : 0.35;
        const bgL0 = new Float32Array(nPix);
        for (let i = 0; i < nPix; i++) bgL0[i] = lumaAtRgb(bg0, i * 3);

        // Support gate prevents gaussian blur from subtracting background pixels outside tips
        const gateRad = sw >= 48 ? 2 : 1;
        const supportMask = new Uint8Array(nPix);
        for (let y = 0; y < pH; y++) {
            for (let x = 0; x < pW; x++) {
                if (aInit[y * pW + x] <= 0.01) continue;
                for (let dy = -gateRad; dy <= gateRad; dy++) {
                    const yy = y + dy;
                    if (yy < 0 || yy >= pH) continue;
                    for (let dx = -gateRad; dx <= gateRad; dx++) {
                        const xx = x + dx;
                        if (xx >= 0 && xx < pW) supportMask[yy * pW + xx] = 1;
                    }
                }
            }
        }
        const aProbe = gaussianBlurFloat2D(aInit, pW, pH, 0.9);
        const fixedEvalIdx = [];
        for (let i = 0; i < nPix; i++) {
            if (supportMask[i] && v0[i] && conf0[i] > 0.20 && aProbe[i] > 0.03 && aProbe[i] < 0.96) {
                fixedEvalIdx.push(i);
            }
        }

        let bestLoss = Infinity;
        let bestANorm = aInit;
        const optConfigs = [
            [0, bestAlign.sc, bestAlign.dx, bestAlign.dy],
            [0.28, bestAlign.sc, bestAlign.dx, bestAlign.dy],
            [0.48, bestAlign.sc, bestAlign.dx, bestAlign.dy],
            [0.72, bestAlign.sc, bestAlign.dx, bestAlign.dy],
            [1.00, bestAlign.sc, bestAlign.dx, bestAlign.dy],
            [1.30, bestAlign.sc, bestAlign.dx, bestAlign.dy]
        ];
        for (const [sig, scF, dxV, dyV] of optConfigs) {
            const aT = warpAlphaPatch(bestEntry.data, bestEntry.size, pW, pH, ox, oy, sw, dxV, dyV, scF, sig)
                .map((v, idx) => (supportMask[idx] ? clamp(v / Math.max(0.1, amaxB), 0, 1) : 0));
            const evalIndices = fixedEvalIdx.length >= 18 ? fixedEvalIdx : [];
            if (!evalIndices.length) {
                for (let i = 0; i < nPix; i++) {
                    if (v0[i] && aT[i] > 0.05 && aT[i] < 0.90 && conf0[i] > 0.22) evalIndices.push(i);
                }
            }
            if (evalIndices.length < 18) continue;
            for (const gm of [caSeed * 0.90, caSeed, caSeed * 1.08]) {
                const cg = clamp(gm, 0.05, 0.90);
                const errs = new Float32Array(evalIndices.length);
                for (let k = 0; k < evalIndices.length; k++) {
                    const idx = evalIndices[k];
                    const eff = cg * aT[idx];
                    const invRaw = (patchLuma[idx] - eff * 255) / Math.max(0.10, 1 - eff);
                    const invT = clamp(invRaw, 0, 255);
                    const underBg = patchLuma[idx] > bgL0[idx] + 4 ? Math.max(0, bgL0[idx] - 10 - invRaw) : 0;
                    errs[k] = Math.abs(invT - bgL0[idx]) + 2.5 * underBg;
                }
                errs.sort();
                const loss = percentileSorted(errs, 0.45) + 0.4 * percentileSorted(errs, 0.70);
                if (loss < bestLoss) {
                    bestLoss = loss;
                    bestANorm = aT;
                }
            }
        }

        const { bg, conf } = solveCollarBackground(patchRgb, pW, pH, bestANorm, true);
        const valid = new Uint8Array(nPix);
        const empA = new Float32Array(nPix);
        const cmIndices = [];
        const cmVals = [];
        const cmFallback = [];
        for (let i = 0; i < nPix; i++) {
            let ws = 0;
            let ns = 0;
            for (let c = 0; c < 3; c++) {
                const ch = patchRgb[i * 3 + c];
                const bc = bg[i * 3 + c];
                const hr = 255 - bc;
                if (ch < 249.5 && ch > 2.5 && hr > 18) {
                    ws += hr * hr;
                    ns += hr * (ch - bc);
                }
            }
            if (ws > 100) {
                valid[i] = 1;
                empA[i] = ns / ws;
                if (bestANorm[i] > 0.86 && conf[i] > 0.35 && empA[i] > 0.01 && empA[i] < 0.96) {
                    cmIndices.push(i);
                    cmVals.push(empA[i]);
                } else if (bestANorm[i] > 0.75 && empA[i] > 0.01 && empA[i] < 0.96) {
                    cmFallback.push(i);
                }
            }
        }

        const plateauIdx = cmIndices.length >= 12 ? cmIndices : cmFallback;
        let coreAlpha = cmVals.length ? medianOf(cmVals) : plateauIdx.length ? medianOf(plateauIdx.map((i) => empA[i])) : caSeed;

        if (plateauIdx.length > 8) {
            const caLo = Math.max(0.04, coreAlpha * 0.65);
            const caHi = Math.min(0.92, coreAlpha * 1.22);
            let bestCoreSc = Infinity;
            let bestCa = coreAlpha;
            for (let s = 0; s <= 28; s++) {
                const ca = caLo + (caHi - caLo) * (s / 28);
                const errList = [];
                let clipPen = 0;
                let clipN = 0;
                for (let k = 0; k < plateauIdx.length; k++) {
                    const idx = plateauIdx[k];
                    const eff = ca * bestANorm[idx];
                    const denom = Math.max(0.08, 1 - eff);
                    for (let c = 0; c < 3; c++) {
                        const chM = patchRgb[idx * 3 + c];
                        const bcM = bg[idx * 3 + c];
                        if (chM < 249.5 && bcM < 240) {
                            const invM = (chM - eff * 255) / denom;
                            clipPen += Math.max(0, Math.min(bcM * 0.45, 2.5) - invM);
                            clipN++;
                            errList.push(Math.abs(clamp(invM, 0, 255) - bcM));
                        }
                    }
                }
                if (errList.length) {
                    const ae = Float32Array.from(errList);
                    ae.sort();
                    const scE = percentileSorted(ae, 0.42) + 0.40 * percentileSorted(ae, 0.62) + (clipPen / Math.max(1, clipN)) * 5.0;
                    if (scE < bestCoreSc) {
                        bestCoreSc = scE;
                        bestCa = ca;
                    }
                }
            }
            coreAlpha = bestCa;
        }
        coreAlphaOut = coreAlpha;

        const fKnots = ALPHA_KNOTS.map((k) => k * coreAlpha);
        for (let ki = 1; ki < ALPHA_KNOTS.length - 1; ki++) {
            const lo = 0.5 * (ALPHA_KNOTS[ki - 1] + ALPHA_KNOTS[ki]);
            const hi = 0.5 * (ALPHA_KNOTS[ki] + ALPHA_KNOTS[ki + 1]);
            const binVals = [];
            for (let i = 0; i < nPix; i++) {
                if (valid[i] && bestANorm[i] >= lo && bestANorm[i] <= hi && conf[i] > 0.18) {
                    binVals.push(empA[i]);
                }
            }
            if (binVals.length >= 14) {
                const med = medianOf(binVals);
                const prior = ALPHA_KNOTS[ki] * coreAlpha;
                fKnots[ki] = clamp(med, Math.max(fKnots[ki - 1], prior * 0.55), Math.min(coreAlpha, prior * 1.35 + 0.02));
            } else if (fKnots[ki] < fKnots[ki - 1]) {
                fKnots[ki] = fKnots[ki - 1];
            }
        }
        fKnots[fKnots.length - 1] = coreAlpha;

        for (let i = 0; i < nPix; i++) {
            const an = bestANorm[i];
            if (an <= 0.005) continue;
            let aEff = coreAlpha;
            for (let ki = 1; ki < ALPHA_KNOTS.length; ki++) {
                if (an <= ALPHA_KNOTS[ki]) {
                    const t = (an - ALPHA_KNOTS[ki - 1]) / (ALPHA_KNOTS[ki] - ALPHA_KNOTS[ki - 1]);
                    aEff = fKnots[ki - 1] * (1 - t) + fKnots[ki] * t;
                    break;
                }
            }
            aEff = clamp(aEff, 0, 0.93);
            const denom = Math.max(0.07, 1 - aEff);
            const r = patchRgb[i * 3];
            const g = patchRgb[i * 3 + 1];
            const b = patchRgb[i * 3 + 2];
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const isColoredSat = maxC >= 250.5 && minC < 235;
            for (let c = 0; c < 3; c++) {
                const ch = patchRgb[i * 3 + c];
                const bc = bg[i * 3 + c];
                let inv = clamp((ch - aEff * 255) / denom, 0, 255);
                if (ch >= 249.5 && aEff > 0.01 && (isColoredSat || bc >= 225)) {
                    inv = Math.max(ch, Math.min(255, bc));
                } else if (ch >= 248 && aEff > 0.40 && !isColoredSat && bc < 225) {
                    const satW = clamp((ch - 245) / 10, 0, 1) * clamp((aEff - 0.40) / 0.35, 0, 1);
                    inv = inv * (1 - satW) + bc * satW;
                }
                if (an > 0.02 && an < 0.85 && bc < 185 && ch >= bc - 4 && inv < bc - 10) {
                    inv = Math.max(inv, Math.max(0, bc - 8));
                }
                cleanedRgb[i * 3 + c] = inv;
            }
        }

        cleanedRgb = applyNormalDipoleContourPolish(cleanedRgb, pW, pH, bestANorm, coreAlpha >= 0.48 ? 2 : 1, patchRgb);
        cleanedRgb = applyHighAlphaNoisePolish(cleanedRgb, patchRgb, pW, pH, bestANorm, coreAlpha);
    }

    const outData = new Uint8ClampedArray(data);
    for (let y = 0; y < pH; y++) {
        for (let x = 0; x < pW; x++) {
            const dIdx = ((py0 + y) * W + (px0 + x)) * 4;
            const sIdx = (y * pW + x) * 3;
            outData[dIdx] = Math.round(clamp(cleanedRgb[sIdx], 0, 255));
            outData[dIdx + 1] = Math.round(clamp(cleanedRgb[sIdx + 1], 0, 255));
            outData[dIdx + 2] = Math.round(clamp(cleanedRgb[sIdx + 2], 0, 255));
        }
    }

    return {
        imageData: toImageData(outData, W, H),
        position: { x: x0, y: y0, width: sw, height: sw },
        variantKey: bestAlign.mk,
        polarity: appliedMode,
        coreAlpha: coreAlphaOut,
        score: detection.score
    };
}

export function shouldUseUnifiedPrecisionFallback(imageData, finalized) {
    if (!finalized?.meta) return true;
    const meta = finalized.meta;
    if (!meta.applied) return true;
    const det = meta.detection || {};
    const absProcS = Math.abs(Number(det.processedSpatialScore ?? 1));
    const procG = Number(det.processedGradientScore ?? 1);
    const tier = String(meta.decisionTier || '');
    const src = String(meta.source || '');
    // Trigger unified mathematical recovery whenever result has residual shadow/outline,
    // came from a risky/fallback tier, or is a small/cropped image!
    if (absProcS > 0.14 || procG > 0.08) return true;
    if (/conservative|rescue|best-effort|fallback/i.test(`${tier} ${src}`)) return true;
    if (Math.max(imageData.width, imageData.height) <= 640) return true;
    return false;
}

export function applyUnifiedPrecisionFallbackOrPolish(originalImageData, finalized, alphaMaps) {
    if (!shouldUseUnifiedPrecisionFallback(originalImageData, finalized)) {
        return finalized;
    }
    const detection = detectUniversalGeminiWatermark(originalImageData, alphaMaps);
    if (!detection.detected) {
        const meta = finalized?.meta;
        const det = meta?.detection || {};
        const origG = Number(det.originalGradientScore ?? 1);
        const absProcS = Math.abs(Number(det.processedSpatialScore ?? 0));
        const srcTier = `${meta?.source || ''} ${meta?.decisionTier || ''}`;
        if (meta?.applied && origG < 0.08 && (/located-aggressive|conservative|rescue|best-effort/i.test(srcTier) || absProcS > 0.14)) {
            return {
                ...finalized,
                imageData: toImageData(new Uint8ClampedArray(originalImageData.data), originalImageData.width, originalImageData.height),
                meta: {
                    ...meta,
                    applied: false,
                    reason: 'false-positive-reverted',
                    source: 'skipped',
                    tier: 'insufficient',
                    position: null,
                    alphaGain: 1,
                    diagnostic: {
                        category: 'low-confidence',
                        code: detection.code || 'CANDIDATE_REJECTED',
                        bestCandidateScore: detection.bestScore ?? 0,
                        threshold: detection.threshold ?? 0.34,
                        width: originalImageData.width,
                        height: originalImageData.height
                    }
                }
            };
        }
        return {
            ...finalized,
            meta: {
                ...(meta || {}),
                diagnostic: {
                    category: meta?.applied ? 'cleaned' : (detection.reason === 'low-confidence' ? 'low-confidence' : 'no-watermark'),
                    code: meta?.applied ? 'CLEANED' : (detection.code || 'NO_WATERMARK_FOUND'),
                    bestCandidateScore: detection.bestScore ?? (det.adaptiveConfidence ?? 0),
                    threshold: detection.threshold ?? 0.34,
                    width: originalImageData.width,
                    height: originalImageData.height
                }
            }
        };
    }
    const restored = restoreUniversalGeminiWatermark(originalImageData, detection, alphaMaps);
    if (!restored) return finalized;

    const prevMeta = finalized?.meta || {};
    const nextMeta = {
        ...prevMeta,
        applied: true,
        reason: 'unified-precision-recovery',
        decisionTier: 'unified-precision',
        source: `unified-${restored.polarity}-${restored.variantKey}`,
        size: restored.position.width,
        position: restored.position,
        alphaGain: Number((restored.coreAlpha / 0.502).toFixed(3)),
        config: {
            logoSize: restored.position.width,
            marginRight: Math.max(0, originalImageData.width - restored.position.x - restored.position.width),
            marginBottom: Math.max(0, originalImageData.height - restored.position.y - restored.position.height),
            alphaVariant: restored.variantKey
        },
        detection: {
            ...(prevMeta.detection || {}),
            adaptiveConfidence: detection.score,
            processedSpatialScore: 0,
            processedGradientScore: 0
        }
    };

    return {
        ...finalized,
        imageData: restored.imageData,
        meta: nextMeta
    };
}

/**
 * Spatial collar-calibrated inverse-alpha + radial ALPHA_KNOTS + normal-dipole +
 * zero-bias residual neutralizer for arbitrary rectangular/square watermark ROIs
 * inside padded patches (used by both browser video frames and edge-case crops).
 */
export function restoreRoiWithCollarPrecision({
    patchRgb,
    patchWidth,
    patchHeight,
    roiX,
    roiY,
    roiWidth,
    roiHeight,
    alphaMap,
    candidateAlphaMaps = null,
    seedGain = 1.0,
    polarity = 'auto',
    trackProfile = null
}) {
    const pW = patchWidth;
    const pH = patchHeight;
    const nPix = pW * pH;

    // Fast-path for sequential video frames when watermark is stationary
    const hasCachedProfile = trackProfile &&
        trackProfile.aNorm instanceof Float32Array &&
        trackProfile.aNorm.length === nPix &&
        Number.isFinite(trackProfile.coreAlpha);

    let aNorm;
    let resolvedPol = polarity === 'dark' ? 'dark' : (polarity === 'light' ? 'light' : 'auto');
    let maxA = 0;
    const patchLuma = new Float32Array(nPix);
    for (let i = 0; i < nPix; i++) patchLuma[i] = lumaAtRgb(patchRgb, i * 3);

    if (hasCachedProfile) {
        aNorm = trackProfile.aNorm;
        resolvedPol = trackProfile.polarity || 'light';
        maxA = trackProfile.maxA || 1.0;
    } else {
        aNorm = new Float32Array(nPix);
        for (let ry = 0; ry < roiHeight; ry++) {
            const py = roiY + ry;
            if (py < 0 || py >= pH) continue;
            for (let rx = 0; rx < roiWidth; rx++) {
                const px = roiX + rx;
                if (px < 0 || px >= pW) continue;
                const av = Math.abs(alphaMap[ry * roiWidth + rx] || 0);
                aNorm[py * pW + px] = av;
                if (av > maxA) maxA = av;
            }
        }
        if (maxA <= 1e-4) {
            return { rgb: new Float32Array(patchRgb), coreAlpha: 0, polarity: 'light', collarProfile: null };
        }
        const invMaxA = 1 / maxA;
        for (let i = 0; i < nPix; i++) {
            if (aNorm[i] > 0) aNorm[i] = clamp(aNorm[i] * invMaxA, 0, 1);
        }

        // Subpixel (dx, dy, scale) and embedded variant alignment against patch Sobel normals when square diamond ROI
        let roiNorm = null;
        if (roiWidth === roiHeight && roiWidth >= 24) {
            roiNorm = new Float32Array(roiWidth * roiHeight);
            for (let i = 0; i < roiNorm.length; i++) {
                roiNorm[i] = clamp(Math.abs(alphaMap[i] || 0) * invMaxA, 0, 1);
            }
            const { gx: igx, gy: igy } = computeSobel3x3(patchLuma, pW, pH);
            const ux = new Float32Array(nPix);
            const uy = new Float32Array(nPix);
            for (let i = 0; i < nPix; i++) {
                const d = Math.hypot(igx[i], igy[i]) + 5;
                ux[i] = igx[i] / d;
                uy[i] = igy[i] / d;
            }
            const evalDot = (cand) => {
                const { gx: agx, gy: agy } = computeSobel3x3(cand, pW, pH);
                let dot = 0;
                let norm = 1e-6;
                for (let i = 0; i < nPix; i++) {
                    dot += ux[i] * agx[i] + uy[i] * agy[i];
                    norm += Math.hypot(agx[i], agy[i]);
                }
                return Math.abs(dot) / norm;
            };

            // Compare candidate embedded templates (48, 96, 36-v2, 96-20260520) against caller's alphaMap:
            let activeBaseData = roiNorm;
            let activeBaseSize = roiWidth;
            let bestDot = evalDot(aNorm);
            if (candidateAlphaMaps && typeof candidateAlphaMaps === 'object') {
                const orderedKeys = roiWidth >= 56
                    ? ['96', '48', '96-20260520', '36-v2']
                    : ['48', '96', '36-v2', '96-20260520'];
                for (const key of orderedKeys) {
                    const entry = candidateAlphaMaps[key];
                    if (!entry?.data || !entry.size) continue;
                    let eMax = 0;
                    const nz = [];
                    for (let i = 0; i < entry.data.length; i++) {
                        if (entry.data[i] > 0.22) nz.push(entry.data[i]);
                        if (entry.data[i] > eMax) eMax = entry.data[i];
                    }
                    const normScale = 1 / Math.max(0.1, nz.length ? medianOf(nz) : eMax);
                    const normArr = new Float32Array(entry.data.length);
                    for (let i = 0; i < entry.data.length; i++) {
                        normArr[i] = clamp(entry.data[i] * normScale, 0, 1);
                    }
                    const cand = warpAlphaPatch(normArr, entry.size, pW, pH, roiX, roiY, roiWidth, 0, 0, 1, 0);
                    const ad = evalDot(cand);
                    if (ad > bestDot - 0.008) {
                        bestDot = ad;
                        activeBaseData = normArr;
                        activeBaseSize = entry.size;
                        aNorm.set(cand);
                    }
                }
            }

            let bestDx = 0;
            let bestDy = 0;
            let bestSc = 1;
            for (const dyV of [-0.5, 0, 0.5]) {
                for (const dxV of [-0.5, 0, 0.5]) {
                    if (dxV === 0 && dyV === 0) continue;
                    const cand = warpAlphaPatch(activeBaseData, activeBaseSize, pW, pH, roiX, roiY, roiWidth, dxV, dyV, 1, 0);
                    const ad = evalDot(cand);
                    if (ad > bestDot + 0.004) {
                        bestDot = ad;
                        bestDx = dxV;
                        bestDy = dyV;
                        aNorm.set(cand);
                    }
                }
            }
            for (const scV of [0.94, 0.97, 1.03, 1.06]) {
                const cand = warpAlphaPatch(activeBaseData, activeBaseSize, pW, pH, roiX, roiY, roiWidth, bestDx, bestDy, scV, 0);
                const ad = evalDot(cand);
                if (ad > bestDot + 0.01) {
                    bestDot = ad;
                    bestSc = scV;
                    aNorm.set(cand);
                }
            }
            // Build strict 1px dilated support gate and select optimal compression-blur sigma
            const aAligned = Float32Array.from(aNorm);
            const supportMask = new Uint8Array(nPix);
            for (let y = 0; y < pH; y++) {
                for (let x = 0; x < pW; x++) {
                    if (aAligned[y * pW + x] <= 0.01) continue;
                    for (let dy = -1; dy <= 1; dy++) {
                        const yy = y + dy;
                        if (yy < 0 || yy >= pH) continue;
                        for (let dx = -1; dx <= 1; dx++) {
                            const xx = x + dx;
                            if (xx >= 0 && xx < pW) supportMask[yy * pW + xx] = 1;
                        }
                    }
                }
            }
            const { bg: bgPre } = solveCollarBackground(patchRgb, pW, pH, aAligned, polarity !== 'dark');
            const bgLPre = new Float32Array(nPix);
            for (let i = 0; i < nPix; i++) bgLPre[i] = lumaAtRgb(bgPre, i * 3);
            const evalIdx = [];
            for (let i = 0; i < nPix; i++) {
                const av = aAligned[i];
                if (av > 0.04 && av < 0.90 && patchLuma[i] < 249.5 && bgLPre[i] < 238) {
                    evalIdx.push(i);
                }
            }
            if (evalIdx.length >= 16) {
                const cgSeed = clamp(maxA * (Number.isFinite(seedGain) && seedGain > 0 ? seedGain : 1), 0.10, 0.85);
                let bestSigLoss = Infinity;
                for (const sig of [0, 0.28, 0.48, 0.72, 1.00, 1.28]) {
                    const blurred = sig > 0 ? gaussianBlurFloat2D(aAligned, pW, pH, sig) : aAligned;
                    for (const gm of [cgSeed * 0.88, cgSeed, cgSeed * 1.12]) {
                        const cg = clamp(gm, 0.05, 0.85);
                        const errs = new Float32Array(evalIdx.length);
                        let underPen = 0;
                        for (let k = 0; k < evalIdx.length; k++) {
                            const idx = evalIdx[k];
                            const eff = cg * clamp(blurred[idx], 0, 1);
                            const invRaw = (patchLuma[idx] - eff * 255) / Math.max(0.14, 1 - eff);
                            const invT = clamp(invRaw, 0, 255);
                            errs[k] = Math.abs(invT - bgLPre[idx]);
                            underPen += Math.max(0, Math.min(bgLPre[idx] * 0.45, 6.0) - invRaw);
                            underPen += Math.max(0, bgLPre[idx] - invT - 2.5) * 0.22;
                        }
                        errs.sort();
                        const loss = percentileSorted(errs, 0.45) + 0.4 * percentileSorted(errs, 0.70) + (underPen / evalIdx.length) * 1.4;
                        if (loss < bestSigLoss) {
                            bestSigLoss = loss;
                            for (let i = 0; i < nPix; i++) {
                                aNorm[i] = supportMask[i] ? clamp(blurred[i], 0, 1) : 0;
                            }
                        }
                    }
                }
            }
        }
    }

    // Solve edge-preserving outer-collar background estimate across padded patch
    let bg;
    let conf;
    if (hasCachedProfile) {
        const bgRes = solveCollarBackground(patchRgb, pW, pH, aNorm, resolvedPol !== 'dark');
        bg = bgRes.bg;
        conf = bgRes.conf;
    } else {
        const { bg: bgLight, conf: confLight } = solveCollarBackground(patchRgb, pW, pH, aNorm, true);
        if (polarity === 'auto') {
            const coreDiffs = [];
            let dotNum = 0;
            let dotDen = 0;
            for (let i = 0; i < nPix; i++) {
                const an = aNorm[i];
                if (an > 0.05) {
                    const diff = patchLuma[i] - lumaAtRgb(bgLight, i * 3);
                    dotNum += (an - 0.15) * diff;
                    dotDen += an * an;
                    if (an > 0.45) coreDiffs.push(diff);
                }
            }
            const medCore = coreDiffs.length ? medianOf(coreDiffs) : 0;
            const meanCorr = dotDen > 1e-4 ? dotNum / dotDen : 0;
            if (medCore < -3.0 && meanCorr < -2.0) {
                resolvedPol = 'dark';
            } else {
                resolvedPol = 'light';
            }
        }
        if (resolvedPol === 'dark') {
            const bgDarkRes = solveCollarBackground(patchRgb, pW, pH, aNorm, false);
            bg = bgDarkRes.bg;
            conf = bgDarkRes.conf;
        } else {
            bg = bgLight;
            conf = confLight;
        }
    }

    const caSeed = clamp(maxA * (Number.isFinite(seedGain) && seedGain > 0 ? seedGain : 1), 0.06, 0.86);
    let cleanedRgb = new Float32Array(patchRgb);
    let coreAlphaOut = caSeed;
    let fKnots = null;

    if (resolvedPol === 'dark') {
        const ratios = [];
        for (let i = 0; i < nPix; i++) {
            if (aNorm[i] <= 0.45) continue;
            const bgL = lumaAtRgb(bg, i * 3);
            const rpL = patchLuma[i];
            if (bgL > 18 && rpL < bgL - 2.0) {
                ratios.push((bgL - rpL) / Math.max(12, bgL - 4));
            }
        }
        const ad = ratios.length ? clamp(medianOf(ratios), 0.03, 0.86) : caSeed;
        coreAlphaOut = ad;
        for (let i = 0; i < nPix; i++) {
            if (aNorm[i] <= 0.008) continue;
            const adPix = clamp(ad * aNorm[i], 0, 0.86);
            for (let c = 0; c < 3; c++) {
                cleanedRgb[i * 3 + c] = clamp((patchRgb[i * 3 + c] - adPix * 4) / Math.max(0.14, 1 - adPix), 0, 255);
            }
        }
        if (pW >= 16 && pH >= 16) {
            cleanedRgb = applyNormalDipoleContourPolish(cleanedRgb, pW, pH, aNorm, 1, patchRgb);
        }
    } else {
        const valid = new Uint8Array(nPix);
        const empA = new Float32Array(nPix);
        const cmIndices = [];
        const cmVals = [];
        const cmFallback = [];
        for (let i = 0; i < nPix; i++) {
            let ws = 0;
            let ns = 0;
            for (let c = 0; c < 3; c++) {
                const ch = patchRgb[i * 3 + c];
                const bc = bg[i * 3 + c];
                const hr = 255 - bc;
                if (ch < 249.5 && ch > 2.5 && hr > 18) {
                    ws += hr * hr;
                    ns += hr * (ch - bc);
                }
            }
            if (ws > 100) {
                valid[i] = 1;
                empA[i] = ns / ws;
                if (aNorm[i] > 0.72 && conf[i] > 0.30 && empA[i] > 0.01 && empA[i] < 0.88) {
                    cmIndices.push(i);
                    cmVals.push(empA[i]);
                } else if (aNorm[i] > 0.55 && empA[i] > 0.01 && empA[i] < 0.88) {
                    cmFallback.push(i);
                }
            }
        }

        const plateauIdx = cmIndices.length >= 10 ? cmIndices : cmFallback;
        let coreAlpha = cmVals.length >= 6
            ? medianOf(cmVals)
            : plateauIdx.length >= 6
                ? medianOf(plateauIdx.map((i) => empA[i]))
                : caSeed;
        coreAlpha = clamp(coreAlpha, 0.04, 0.86);

        if (plateauIdx.length > 6) {
            const caLo = hasCachedProfile && Number.isFinite(trackProfile.coreAlpha)
                ? Math.max(0.04, Math.min(trackProfile.coreAlpha, coreAlpha) * 0.76)
                : Math.max(0.04, coreAlpha * 0.62);
            const caHi = hasCachedProfile && Number.isFinite(trackProfile.coreAlpha)
                ? Math.min(0.88, Math.max(trackProfile.coreAlpha, coreAlpha) * 1.18)
                : Math.min(0.88, coreAlpha * 1.18);
            const steps = hasCachedProfile ? 15 : 25;
            const caCandidates = Array.from({ length: steps }, (_, s) => caLo + (caHi - caLo) * (s / (steps - 1)));
            let bestCoreSc = Infinity;
            let bestCa = coreAlpha;
            for (const ca of caCandidates) {
                const errList = [];
                let clipPen = 0;
                let clipN = 0;
                for (let k = 0; k < plateauIdx.length; k++) {
                    const idx = plateauIdx[k];
                    const eff = ca * aNorm[idx];
                    const denom = Math.max(0.12, 1 - eff);
                    for (let c = 0; c < 3; c++) {
                        const chM = patchRgb[idx * 3 + c];
                        const bcM = bg[idx * 3 + c];
                        if (chM < 249.5 && bcM < 240) {
                            const invM = (chM - eff * 255) / denom;
                            clipPen += Math.max(0, Math.min(bcM * 0.45, 2.5) - invM);
                            clipN++;
                            errList.push(Math.abs(clamp(invM, 0, 255) - bcM));
                        }
                    }
                }
                if (errList.length) {
                    const ae = Float32Array.from(errList);
                    ae.sort();
                    const scE = percentileSorted(ae, 0.42) + 0.40 * percentileSorted(ae, 0.62) + (clipPen / Math.max(1, clipN)) * 5.0;
                    if (scE < bestCoreSc) {
                        bestCoreSc = scE;
                        bestCa = ca;
                    }
                }
            }
            coreAlpha = bestCa;
        }
        coreAlphaOut = coreAlpha;

        // Radial multi-knot calibration across ALPHA_KNOTS eliminates bright-core / dark-ring halo
        const cachedScale = (hasCachedProfile && Array.isArray(trackProfile.fKnots) && trackProfile.coreAlpha > 0.01)
            ? (coreAlpha / trackProfile.coreAlpha)
            : 1.0;
        fKnots = ALPHA_KNOTS.map((k, ki) => (
            hasCachedProfile && Array.isArray(trackProfile.fKnots)
                ? clamp(trackProfile.fKnots[ki] * cachedScale, 0, coreAlpha * 1.15)
                : k * coreAlpha
        ));
        for (let ki = 1; ki < ALPHA_KNOTS.length - 1; ki++) {
            const lo = 0.5 * (ALPHA_KNOTS[ki - 1] + ALPHA_KNOTS[ki]);
            const hi = 0.5 * (ALPHA_KNOTS[ki] + ALPHA_KNOTS[ki + 1]);
            const binVals = [];
            for (let i = 0; i < nPix; i++) {
                if (valid[i] && aNorm[i] >= lo && aNorm[i] <= hi && conf[i] > 0.16) {
                    binVals.push(empA[i]);
                }
            }
            if (binVals.length >= 10) {
                const med = medianOf(binVals);
                const prior = ALPHA_KNOTS[ki] * coreAlpha;
                const clampedMed = clamp(med, prior * 0.48, Math.min(coreAlpha * 1.15, prior * 1.42 + 0.025));
                fKnots[ki] = hasCachedProfile ? (0.45 * fKnots[ki] + 0.55 * clampedMed) : clampedMed;
            }
        }
        fKnots[0] = 0;
        fKnots[fKnots.length - 1] = coreAlpha;
        for (let ki = 1; ki < fKnots.length; ki++) {
            fKnots[ki] = Math.max(fKnots[ki - 1], fKnots[ki]);
        }

        for (let i = 0; i < nPix; i++) {
            const an = aNorm[i];
            if (an <= 0.005) continue;
            let aEff = coreAlpha;
            for (let ki = 1; ki < ALPHA_KNOTS.length; ki++) {
                if (an <= ALPHA_KNOTS[ki]) {
                    const t = (an - ALPHA_KNOTS[ki - 1]) / (ALPHA_KNOTS[ki] - ALPHA_KNOTS[ki - 1]);
                    aEff = fKnots[ki - 1] * (1 - t) + fKnots[ki] * t;
                    break;
                }
            }
            aEff = clamp(aEff, 0, 0.92);
            const denom = Math.max(0.08, 1 - aEff);
            const r = patchRgb[i * 3];
            const g = patchRgb[i * 3 + 1];
            const b = patchRgb[i * 3 + 2];
            const isColoredSat = Math.max(r, g, b) >= 250.5 && Math.min(r, g, b) < 235;
            const rimConf = (an > 0.015 && an < 0.80) ? clamp((conf[i] - 0.15) / 0.55, 0, 1) : 0;
            for (let c = 0; c < 3; c++) {
                const ch = patchRgb[i * 3 + c];
                const bc = bg[i * 3 + c];
                let inv = clamp((ch - aEff * 255) / denom, 0, 255);
                if (rimConf > 0 && bc >= 8 && ch >= bc - 2.0) {
                    const floorVal = Math.max(0, bc * 0.55 - 2.5);
                    if (inv < floorVal) {
                        inv = inv * (1 - rimConf) + floorVal * rimConf;
                    }
                }
                if (ch >= 247.0 && aEff > 0.01 && (isColoredSat || bc >= 225)) {
                    const clipBlend = clamp((ch - 247.0) / 8.0, 0, 1);
                    const whiteFill = Math.max(ch, Math.min(255, bc));
                    inv = inv * (1 - clipBlend) + whiteFill * clipBlend;
                }
                cleanedRgb[i * 3 + c] = inv;
            }
        }

        if (pW >= 16 && pH >= 16) {
            cleanedRgb = applyNormalDipoleContourPolish(cleanedRgb, pW, pH, aNorm, coreAlpha >= 0.44 ? 2 : 1, patchRgb);
            cleanedRgb = applyHighAlphaNoisePolish(cleanedRgb, patchRgb, pW, pH, aNorm, coreAlpha);

            // Despike only extreme isolated 1px codec spikes without blurring natural dark details
            let outerDarkSum = 0;
            let outerDarkN = 0;
            for (let i = 0; i < nPix; i++) {
                if (aNorm[i] < 0.008) {
                    outerDarkSum += lumaAtRgb(bg, i * 3);
                    outerDarkN++;
                }
            }
            const darkRegion = (outerDarkN > 12 && (outerDarkSum / outerDarkN) < 62) || coreAlpha >= 0.42;
            if (darkRegion) {
                const despiked = Float32Array.from(cleanedRgb);
                const w3 = new Float32Array(9);
                for (let y = 1; y < pH - 1; y++) {
                    for (let x = 1; x < pW - 1; x++) {
                        const i = y * pW + x;
                        const an = aNorm[i];
                        if (an <= 0.006 || an >= 0.55) continue;
                        for (let c = 0; c < 3; c++) {
                            let k = 0;
                            for (let dy = -1; dy <= 1; dy++) {
                                for (let dx = -1; dx <= 1; dx++) {
                                    w3[k++] = cleanedRgb[((y + dy) * pW + (x + dx)) * 3 + c];
                                }
                            }
                            w3.sort();
                            const med = w3[4];
                            const cur = cleanedRgb[i * 3 + c];
                            if (Math.abs(cur - med) > 14) {
                                despiked[i * 3 + c] = med;
                            }
                        }
                    }
                }
                cleanedRgb = despiked;
            }
        }
    }

    // Zero-bias post-inverse residual suppression across radial rings:
    // Eliminates faint +-2..16 compressed video center/rim ghosts (dark over-subtraction or bright halo)
    // while strictly rejecting real crossing scene edges via background structure confidence & Huber gate.
    const RES_KNOTS = [0.0, 0.05, 0.14, 0.30, 0.50, 0.72, 1.0];
    const biasKnots = [
        new Float32Array(RES_KNOTS.length),
        new Float32Array(RES_KNOTS.length),
        new Float32Array(RES_KNOTS.length)
    ];
    for (let ki = 1; ki < RES_KNOTS.length; ki++) {
        const lo = ki === RES_KNOTS.length - 1
            ? 0.5 * (RES_KNOTS[ki - 1] + RES_KNOTS[ki])
            : 0.5 * (RES_KNOTS[ki - 1] + RES_KNOTS[ki]);
        const hi = ki === RES_KNOTS.length - 1 ? 1.01 : 0.5 * (RES_KNOTS[ki] + RES_KNOTS[ki + 1]);
        for (let c = 0; c < 3; c++) {
            const vals = [];
            for (let i = 0; i < nPix; i++) {
                const an = aNorm[i];
                if (an < lo || an > hi || conf[i] < 0.25) continue;
                const res = cleanedRgb[i * 3 + c] - bg[i * 3 + c];
                if (Math.abs(res) <= 22) vals.push(res);
            }
            if (vals.length >= 10) {
                biasKnots[c][ki] = clamp(medianOf(vals), -16, 16);
            }
        }
    }
    for (let i = 0; i < nPix; i++) {
        const an = aNorm[i];
        if (an <= 0.01) continue;
        // Do not suppress real high-contrast scene highlights/shadows unrelated to the watermark
        const lumaDiff = Math.abs(lumaAtRgb(cleanedRgb, i * 3) - lumaAtRgb(bg, i * 3));
        const structFade = clamp(1 - (lumaDiff - 14) / 14, 0, 1);
        const trust = clamp(conf[i] * 1.4, 0.2, 1) * structFade;
        if (trust <= 0.02) continue;
        for (let c = 0; c < 3; c++) {
            let bVal = biasKnots[c][RES_KNOTS.length - 1];
            for (let ki = 1; ki < RES_KNOTS.length; ki++) {
                if (an <= RES_KNOTS[ki]) {
                    const t = (an - RES_KNOTS[ki - 1]) / (RES_KNOTS[ki] - RES_KNOTS[ki - 1]);
                    bVal = biasKnots[c][ki - 1] * (1 - t) + biasKnots[c][ki] * t;
                    break;
                }
            }
            cleanedRgb[i * 3 + c] = clamp(cleanedRgb[i * 3 + c] - bVal * trust, 0, 255);
        }
    }

    return {
        rgb: cleanedRgb,
        coreAlpha: coreAlphaOut,
        polarity: resolvedPol,
        collarProfile: {
            aNorm,
            polarity: resolvedPol,
            coreAlpha: coreAlphaOut,
            fKnots,
            maxA
        }
    };
}
