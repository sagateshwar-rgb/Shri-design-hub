export const BRAND = {
  name: "Shri Sagateshwar India",
  tagline: "Bespoke Interior Command Centre",
  owner: "Ashok Kumar",
  phone: "+91 70384 37427",
  phoneDigits: "7038437427",
  site: "sagateshwar.in",
};

export const CATEGORIES = [
  "Acoustic Slatted TV Unit",
  "Anti-Scratch Acrylic Kitchen",
  "Fluted Glass Wardrobe",
  "Minimalist Cove False Ceiling",
  "Space-Saving Murphy Bed",
];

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
