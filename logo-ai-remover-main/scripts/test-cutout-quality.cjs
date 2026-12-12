const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const sharp = require("sharp");
const ts = require("typescript");

require.extensions[".ts"] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  module._compile(outputText, filename);
};
const { validateCutout } = require("../src/lib/server/validate-cutout.ts");

const width = 100;
const height = 100;
function image(alphaAt, rgb = [170, 120, 80]) {
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      pixels.set([...rgb, alphaAt(x, y)], (y * width + x) * 4);
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();
}
const subject = (x, y) => x >= 15 && x < 85 && y >= 15 && y < 85;

test("rejects opaque, blank, uniformly faded and partly faded results", async () => {
  for (const alpha of [
    () => 255,
    () => 0,
    (x, y) => (subject(x, y) ? 130 : 0),
    (x, y) => (subject(x, y) ? (x < 48 ? 255 : 140) : 0),
  ]) {
    await assert.rejects(validateCutout(await image(alpha), width, height));
  }
});

test("restores opaque source colors and leaves semitransparent edges intact", async () => {
  const original = await image(() => 255);
  const result = await image((x, y) => (subject(x, y) ? (x === 15 ? 120 : 255) : 0), [50, 40, 30]);
  const checked = await validateCutout(result, width, height, { original });
  const rgba = await sharp(checked.png).raw().toBuffer();
  const pixel = (x, y) => [...rgba.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.deepEqual(pixel(40, 40), [170, 120, 80, 255]);
  assert.deepEqual(pixel(15, 40), [50, 40, 30, 120]);
  assert.equal(pixel(0, 0)[3], 0);
  assert.equal(checked.warning, undefined);
  await assert.rejects(validateCutout(result, width + 1, height));
  await assert.rejects(
    validateCutout(result, width, height, { original: result }),
    /original image/,
  );
});

test("flags an uncertain region and preserves authored alpha when requested", async () => {
  const result = await image((x, y) =>
    subject(x, y) ? (x >= 35 && x < 61 && y >= 35 && y < 61 ? 140 : 255) : 0,
  );
  assert.match((await validateCutout(result, width, height)).warning, /translucent/);
  const authored = await image((x) => (x < 50 ? 0 : 100));
  assert.equal(
    (await validateCutout(authored, width, height, { preserveExisting: true, original: authored }))
      .png,
    authored,
  );
  await assert.rejects(
    validateCutout(result, width, height, { preserveExisting: true, original: authored }),
  );
});
