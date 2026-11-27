/** Cierra la sesion (revoca el refresh token), limpia caches y vuelve a la landing. */
export async function signOut(): Promise<void> {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      localStorage.removeItem("forja_active_session");
    } catch {}
    window.location.href = "/";
  }
}
