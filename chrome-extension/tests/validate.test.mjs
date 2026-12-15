import test from "node:test";
import assert from "node:assert/strict";
import { checkFile, validateFile, sniffKind, checkImageDimensions, outputName, LIMITS } from "../src/validate.js";

const f = (bytes, name, type) => new File([new Uint8Array(bytes)], name, { type });
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const MP4 = [0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d];

test("accepts a real PNG and MP4", async () => {
  assert.equal((await validateFile(f(PNG, "a.png", "image/png"))).kind, "image");
  assert.equal((await validateFile(f(MP4, "a.mp4", "video/mp4"))).kind, "video");
});
test("rejects renamed / spoofed files by signature", async () => {
  assert.equal((await validateFile(f([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], "evil.png", "image/png"))).ok, false);
  assert.equal((await validateFile(f(PNG, "x.mp4", "video/mp4"))).ok, false);
});
test("rejects unsupported types and empty files", () => {
  assert.equal(checkFile(f([1], "a.exe", "application/x-msdownload")).ok, false);
  assert.equal(checkFile(f([], "a.png", "image/png")).ok, false);
  assert.equal(checkFile(f([1], "a.svg", "image/svg+xml")).ok, false);
});
test("enforces size limits", () => {
  const big = { size: LIMITS.imageBytes + 1, name: "a.png", type: "image/png" };
  assert.equal(checkFile(big).ok, false);
  assert.equal(checkFile({ size: LIMITS.videoBytes + 1, name: "a.mp4", type: "video/mp4" }).ok, false);
  assert.equal(checkFile({ size: LIMITS.videoBytes, name: "a.mp4", type: "video/mp4" }).ok, true);
});
test("dimension limits", () => {
  assert.equal(checkImageDimensions(4000, 4000).ok, true);
  assert.equal(checkImageDimensions(20000, 10).ok, false);
  assert.equal(checkImageDimensions(0, 5).ok, false);
});
test("sniff + safe output names", () => {
  assert.equal(sniffKind(new Uint8Array(PNG)), "png");
  assert.equal(outputName("..\\..\\a:b?.jpg", "-clean", ".png"), "ab-clean.png");
  assert.equal(outputName("", "-clean", ".mp4"), "bellix-clean.mp4");
});
