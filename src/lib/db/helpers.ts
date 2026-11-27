import { sql } from "drizzle-orm";
import { users } from "./schema";

/**
 * Proyecta avatarUrl evitando arrastrar data URLs base64 en queries de perfil/listados.
 * Cuando es base64, devuelve la ruta cacheable /api/avatar/:id?v=<epoch>.
 */
export function avatarUrlSql() {
  return sql<string | null>`CASE
    WHEN ${users.avatarUrl} LIKE 'data:%' THEN
      '/api/avatar/' || ${users.id} || '?v=' || COALESCE(EXTRACT(EPOCH FROM ${users.updatedAt})::bigint::text, '1')
    ELSE ${users.avatarUrl}
  END`;
}
