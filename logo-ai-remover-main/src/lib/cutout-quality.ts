// A structural check, not a semantic assessment of which subjects were kept.
export function inspectCutout(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): { error?: string; warning?: string } {
  const columns = Math.min(width, 240);
  const rows = Math.min(height, 240);
  const grid = new Uint8Array(columns * rows);
  let clear = 0;
  let solid = 0;
  let visible = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const source =
        Math.floor(((y + 0.5) * height) / rows) * width + Math.floor(((x + 0.5) * width) / columns);
      const alpha = rgba[source * 4 + 3];
      grid[y * columns + x] = alpha;
      if (alpha <= 4) clear++;
      if (alpha >= 245) solid++;
      if (alpha >= 32) visible++;
    }
  }
  if (!clear || !visible)
    return { error: "The result has no usable foreground or transparent background." };
  if (solid < Math.max(1, visible * 0.08)) {
    return { error: "Almost the entire visible cutout is translucent." };
  }

  // Ignore the silhouette boundary. Broad soft regions well inside the
  // cutout are different from individual hair strands and antialiased edges.
  const radius = Math.max(2, Math.round(Math.min(columns, rows) * 0.02));
  let softInterior = 0;
  for (let y = radius; y < rows - radius; y++) {
    for (let x = radius; x < columns - radius; x++) {
      const i = y * columns + x;
      if (grid[i] < 32 || grid[i] >= 235) continue;
      if (
        [i - radius, i + radius, i - radius * columns, i + radius * columns].every(
          (neighbor) => grid[neighbor] >= 32,
        )
      )
        softInterior++;
    }
  }
  const fraction = softInterior / visible;
  if (fraction >= 0.25) return { error: "A large interior area of the cutout became translucent." };
  if (fraction >= 0.08)
    return {
      warning:
        "Some interior areas are translucent. Compare the result with the original, especially for people, glass, or thin fabric.",
    };
  return {};
}
