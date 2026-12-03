import type { User } from "firebase/auth";

/**
 * Daftar email admin. Samakan dengan `isAdmin()` di firestore.rules: penjaga di aplikasi ini hanya
 * mengatur tampilan, sedangkan yang benar-benar melindungi data adalah aturan Firestore.
 */
export const ADMIN_EMAILS = ["lintararyadwi@gmail.com", "nadiawancen124@gmail.com"] as const;

export const ADMIN_EMAIL = ADMIN_EMAILS[0];

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (ADMIN_EMAILS as readonly string[]).includes(email.toLowerCase());
}

/** Akun admin harus masuk lewat Google dan emailnya terverifikasi, persis seperti syarat di aturan Firestore. */
export function isAdminUser(user: Pick<User, "email" | "emailVerified" | "providerData"> | null): boolean {
  if (!user || !user.emailVerified) return false;
  if (!isAdminEmail(user.email)) return false;
  return user.providerData.some((provider) => provider.providerId === "google.com");
}
