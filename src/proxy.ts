import { NextResponse, type NextRequest } from "next/server";
import data from "../data/catalog.json";

// Med Cache Components findes `dynamicParams = false` ikke længere. Ukendte produkt-slugs
// skal svare 404 (ikke 200 med not-found-indhold), så søgemaskiner ikke indekserer dem.
const slugs = new Set((data as { slug: string }[]).map((p) => p.slug));

export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (slug && !slugs.has(slug)) {
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/produkter/:slug" };
