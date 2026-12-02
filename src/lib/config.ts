export const SITE = {
  name: "Gabi Rios Pastelería",
  shortName: "Gabi Rios",
  tagline: "Pastelería moderna y clásica",
  description:
    "Tortas, tartas y postres hechos a mano en San Nicolás de los Arroyos. Tortas de cumpleaños, chocotortas, desayunos y mesas dulces por encargo.",
  whatsapp: "5493364208469",
  whatsappDisplay: "+54 9 336 420-8469",
  instagram: "gabi_rios_pasteleria",
  city: "San Nicolás de los Arroyos, Buenos Aires",
  habilitacion: "P.U.P.A.N. N° 43",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://gabi-rios-pasteleria.web.app",
} as const;

export const CATEGORIES = [
  "Tortas",
  "Tortas de cumpleaños",
  "Mesas dulces",
  "Chocotortas",
  "Tartas",
  "Postres",
  "Desayunos",
  "Panadería",
] as const;

export const LIMITS = {
  images: 5,
  imageMaxSide: 1600,
  thumbMaxSide: 640,
  posterMaxSide: 960,
  videoMaxMB: 50,
  videoMaxSeconds: 90,
  trashDays: 30,
  freeStorageGB: 5,
} as const;

export const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function waLink(text: string) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function formatPrice(price: number | null) {
  if (price == null) return "Consultar";
  return "$" + price.toLocaleString("es-AR");
}
