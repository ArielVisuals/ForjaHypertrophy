import type { APIRoute } from "astro";
import { db } from "@/lib/db";
import { exercises } from "@/lib/db/schema";
import { isNotNull, asc } from "drizzle-orm";

const SITE = "https://forja-hypertrophy.vercel.app";

export const GET: APIRoute = async () => {
  const pages = [
    { loc: `${SITE}/`, changefreq: "weekly", priority: "1.0" },
    { loc: `${SITE}/ejercicios`, changefreq: "weekly", priority: "0.9" },
    { loc: `${SITE}/privacy`, changefreq: "monthly", priority: "0.3" },
  ];

  try {
    const exerciseRows = await db
      .select({ id: exercises.id })
      .from(exercises)
      .where(isNotNull(exercises.gifUrl))
      .orderBy(asc(exercises.name))
      .limit(500);

    for (const ex of exerciseRows) {
      pages.push({
        loc: `${SITE}/ejercicios/${ex.id}`,
        changefreq: "monthly",
        priority: "0.7",
      });
    }
  } catch {
    // Fallback seguro si DB no está disponible en build/entorno local sin red
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (p) => `  <url>
    <loc>${p.loc}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
