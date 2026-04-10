import { describe, it, expect, vi, beforeEach } from "vitest";
import { checkPassword, AUTH_COOKIE_NAME } from "@/lib/auth";

describe("checkPassword", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_PASSWORD", "secret123");
  });

  it("returns true for correct password", () => {
    expect(checkPassword("secret123")).toBe(true);
  });

  it("returns false for incorrect password", () => {
    expect(checkPassword("wrong")).toBe(false);
  });

  it("returns false for empty password", () => {
    expect(checkPassword("")).toBe(false);
  });
});

describe("AUTH_COOKIE_NAME", () => {
  it("is a string", () => {
    expect(typeof AUTH_COOKIE_NAME).toBe("string");
  });
});
