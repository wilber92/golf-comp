export const COMPETITION_COOKIE_NAME = "selected_competition";

export function getCompetitionId(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp("(?:^|; )" + COMPETITION_COOKIE_NAME + "=([^;]*)")
  );
  return match ? decodeURIComponent(match[1]) : null;
}

export function setCompetitionId(id: string): void {
  document.cookie = `${COMPETITION_COOKIE_NAME}=${encodeURIComponent(id)}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}
