/**
 * Headings for the gallery cards, keyed by file name without its leading number and extension.
 * A file with no entry here is titled from its name.
 */
export const GALLERY_COPY: Record<string, { tag: string; title: string; text: string }> = {
  "a-hillside-house-at-dusk": {
    tag: "Architecture",
    title: "Golden hour on the hillside",
    text: "Warm windows, still water, and a pool edge that runs cleanly through the corner.",
  },
  "sunlight-in-a-tall-living-room": {
    tag: "Interiors",
    title: "Morning light, spotless floor",
    text: "The sunlit herringbone wood carries on with no trace of the sparkle.",
  },
  "a-family-walk-down-a-country-lane": {
    tag: "Family",
    title: "A walk down the old lane",
    text: "Stone walls, a happy collie, and a grassy verge left looking natural.",
  },
  "lambs-and-smiles-at-the-farm-gate": {
    tag: "Farm life",
    title: "Smiles at the farm gate",
    text: "A new lamb in small arms, and the grass by the gatepost fully restored.",
  },
  "fox-cubs-at-play": {
    tag: "Wildlife",
    title: "Little foxes, big mischief",
    text: "Moss, twigs and forest floor stay crisp where the mark used to sit.",
  },
  "looking-out-over-the-wild-coast": {
    tag: "Travel",
    title: "Where the land meets the sea",
    text: "A wide Atlantic view with the clifftop grass clean to the very edge.",
  },
  "supper-by-a-warm-fireside": {
    tag: "Home",
    title: "Supper by the fireside",
    text: "Soft firelight and dark flagstones, with the shadows left just as they were.",
  },
  "a-family-hike-in-the-green-hills": {
    tag: "Outdoors",
    title: "Little legs, big hills",
    text: "Rolling green fields and rough hill grass, free of the corner mark.",
  },
  "three-generations-on-a-stone-wall-lane": {
    tag: "Family",
    title: "Three generations, one road",
    text: "From grandparents to little ones, with grass and gravel blended smoothly.",
  },
  "a-backyard-cricket-argument": {
    tag: "Cartoon",
    title: "Out or not out?",
    text: "The great backyard debate, now with a clean lawn behind it.",
  },
  "tug-of-war-over-the-bat": {
    tag: "Cartoon",
    title: "My turn to bat!",
    text: "Helmet grille, kit bag and turf all survive the cleanup.",
  },
  "a-diving-catch-in-street-cricket": {
    tag: "Cartoon",
    title: "What a catch!",
    text: "Flying dust and street-pitch grass, with nothing stamped on top.",
  },
  "howzat-in-the-garden": {
    tag: "Cartoon",
    title: "Howzat in the garden",
    text: "Even the puzzled dog gets a clear, mark-free evening sky and lawn.",
  },
  "fast-bowler-against-the-batter": {
    tag: "Cartoon",
    title: "Full pace, steady nerves",
    text: "The crease line stays straight where the sparkle once covered it.",
  },
  "a-glass-network-sculpture": {
    tag: "Abstract",
    title: "A web of glass and light",
    text: "A deep, dark backdrop stays perfectly smooth after cleaning.",
  },
  "light-running-across-a-silicon-wafer": {
    tag: "Technology",
    title: "Light across silicon",
    text: "Fine slate texture returns right up to the corner.",
  },
};

export function galleryCopy(file: string) {
  return GALLERY_COPY[file.replace(/\.[^.]+$/, "").replace(/^\d+[-_ ]+/, "")];
}
