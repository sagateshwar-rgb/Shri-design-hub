export const BRAND = {
  name: "Shri Sagateshwar India",
  tagline: "Bespoke Interior Command Centre",
  owner: "Ashok Kumar",
  phone: "+91 70384 37427",
  phoneDigits: "7038437427",
  site: "sagateshwar.in",
  googleReviewUrl: "https://g.page/r/CVkoo6X4iSbSEB0/review",
  ratingAverage: 4.9,
  ratingCount: 187,
};

export const CATEGORY_GROUPS = [
  {
    group: "Modular Kitchens",
    items: ["Parallel", "L-Shaped", "Island", "Acrylic & PU Finish"],
  },
  {
    group: "Living Room & Entertainment",
    items: ["Fluted Wood Panelling", "Floating TV Consoles", "CNC Partitions"],
  },
  {
    group: "Master Bedroom Suites",
    items: ["Fluted Bronze Glass Wardrobes", "Walk-in Closets", "Tufted Beds"],
  },
  {
    group: "Kids & Guest Bedrooms",
    items: ["Bunk Units", "Compact Study Desks", "Sliding Storage"],
  },
  {
    group: "Full Home Turnkey Interiors",
    items: [
      "2BHK Bespoke Fit-out",
      "3BHK Bespoke Fit-out",
      "False Ceiling & Cove Lighting",
    ],
  },
  {
    group: "Mandir & Prayer Units",
    items: ["Laser Cut Backlit Onyx", "Solid Teak Carving"],
  },
  {
    group: "Commercial & Office Workspaces",
    items: ["Acoustic Wall Cladding", "Executive Desks"],
  },
];

// Kept for backwards compatibility — flat list of every legal subtype.
export const CATEGORIES = CATEGORY_GROUPS.flatMap((g) =>
  g.items.map((i) => `${g.group} · ${i}`)
);

export const LOCATIONS = [
  "Wakad",
  "Hinjewadi",
  "Moshi",
  "Ravet",
  "Pimple Saudagar",
  "PCMC",
  "Chakan",
];

export const CHANNELS = [
  { id: "blogger", label: "Publish to Blogger", icon: "NotePencil" },
  { id: "gbp", label: "Update Google Business Profile", icon: "Storefront" },
  { id: "meta", label: "Post to Facebook & Instagram", icon: "InstagramLogo" },
];

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;
