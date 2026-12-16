// Firmaoplysninger. Sættes som miljøvariabler på serveren, så intet opfindes i koden.
// Felter uden værdi vises ikke på sitet.
export const site = {
  name: "EMKA Danmark",
  url: process.env.SITE_URL ?? "http://localhost:3000",
  company: process.env.NEXT_PUBLIC_COMPANY_NAME ?? "",
  cvr: process.env.NEXT_PUBLIC_COMPANY_CVR ?? "",
  phone: process.env.NEXT_PUBLIC_COMPANY_PHONE ?? "",
  email: process.env.NEXT_PUBLIC_COMPANY_EMAIL ?? "",
  address: process.env.NEXT_PUBLIC_COMPANY_ADDRESS ?? "",
};
