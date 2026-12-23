/** Everything you would change for a new brand lives in this file. */
export const site = {
  brand: {
    name: "One Take Freight",
    tagline: "Warehouse to open sea, in one take.",
    description:
      "Warehousing, container handling, road haulage and ocean freight. Scroll to drive one container from the warehouse floor to open sea.",
    /** Used for SEO and share links. On Vercel the production domain is used instead. */
    url: "http://localhost:3000",
  },

  colours: {
    accent: "#ff6a13", // safety orange, on dark backgrounds
    onAccent: "#0a1417", // text on top of the accent
    ink: "#061216", // page background
    paper: "#ffffff", // text
  },

  /** Scroll feel. */
  scroll: {
    trackVh: 600, // total scroll length across the four clips
    smoothing: 9, // higher follows your hand more tightly, lower glides more
    crossfadeMs: 200,
  },

  /** Chapter whose still becomes the social share image. */
  shareImageFrom: "road",

  /**
   * One entry per clip, in order. Files live in public/clips (see README).
   * focusX: which part of the picture phones keep when the sides are cropped, 0 (left) to 100 (right).
   */
  chapters: [
    {
      id: "warehouse",
      rail: "Warehouse",
      headline: ["We move", "what matters"],
      body: "Warehousing and pallet handling, from the first box on the rack to the last one through the container doors.",
      describe:
        "At a port at sunset, a forklift carries a pallet of boxes into an open rust-red shipping container. The doors close behind it.",
      stillAt: 1.6,
      focusX: 86,
    },
    {
      id: "port",
      rail: "Port",
      headline: ["Lifted.", "Loaded.", "Locked."],
      body: "One operator, one lift, one truck waiting underneath.",
      describe:
        "A lift truck raises the sealed container high above the quay while a white truck with an empty trailer pulls in underneath.",
      stillAt: 3.2,
      focusX: 64,
    },
    {
      id: "road",
      rail: "Road",
      headline: ["On the", "road"],
      body: "You are the throttle. Scroll faster and the truck does too.",
      describe:
        "The white truck carries the container along a road beside the sea, passing port cranes with the sun low behind them.",
      stillAt: 3,
      focusX: 72,
    },
    {
      id: "sea",
      rail: "Sea",
      headline: ["Across", "oceans"],
      body: "The same container, still sealed, on its way to the other side of the map.",
      describe:
        "Seen from the air, a loaded container ship moves away from the port cranes through calm water at sunset.",
      stillAt: 5.4,
      focusX: 47,
    },
  ],

  /** SAMPLE FIGURES. Replace with your real ones before launch. */
  stats: [
    { value: 48200, label: "Tonnes lifted" },
    { value: 1930, label: "Containers handled" },
  ],

  speedometer: { max: 120, unit: "km/h" },

  /** Labels along the route line, start to finish. */
  route: ["Terminal", "Coast road", "Quayside"],

  quote: {
    cta: "Get a freight quote",
    /** A URL that accepts a JSON POST (Formspree, your own API). Leave empty to use email. */
    endpoint: "",
    /** Without an endpoint, the form opens the visitor's email app addressed here. */
    email: "quotes@example.com",
  },
} as const;

export type Site = typeof site;
