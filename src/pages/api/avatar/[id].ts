import type { APIRoute } from "astro";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

const DATA_URL_RE = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/;

export const GET: APIRoute = async ({ params }) => {
  const userId = params.id;
  if (!userId) return new Response(null, { status: 400 });

  const [row] = await db
    .select({ avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!row?.avatarUrl) {
    return new Response(null, { status: 404 });
  }

  if (row.avatarUrl.startsWith("https://")) {
    return Response.redirect(row.avatarUrl, 302);
  }

  const match = DATA_URL_RE.exec(row.avatarUrl);
  if (!match) {
    return new Response(null, { status: 404 });
  }

  const [, mimeType, base64Data] = match;
  const buffer = Buffer.from(base64Data, "base64");

  return new Response(buffer, {
    status: 200,
    headers: {
      "Content-Type": mimeType,
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
