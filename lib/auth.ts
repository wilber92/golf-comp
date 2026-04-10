export const AUTH_COOKIE_NAME = "golf_admin_session";

export function checkPassword(password: string): boolean {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || !password) return false;
  return password === adminPassword;
}
