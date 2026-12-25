export const siteConfig = {
  name: "DigiSkye",
  tagline: "Connect without limits.",
  description:
    "DigiSkye replaces publicly shared phone numbers with a cryptographic Digiprint. You decide who can reach you and how — messages, voice, video, and files stay denied until you allow them.",
  locale: "en_US",
} as const;

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (explicit) return explicit;

  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (productionHost) return `https://${productionHost}`;

  const vercelHost = process.env.VERCEL_URL;
  if (vercelHost) return `https://${vercelHost}`;

  return "http://localhost:3001";
}

export const navItems = [
  { href: "/#product", label: "Product" },
  { href: "/#preview", label: "Preview" },
  { href: "/security", label: "Security" },
  { href: "/#roadmap", label: "Roadmap" },
  { href: "/#early-access", label: "Early access" },
] as const;
