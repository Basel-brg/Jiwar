import { describe, expect, it } from "vitest";
import {
  resolvePageGuardRedirect,
  resolvePostAuthRedirect,
  roleHome,
} from "@/features/auth/server/guard-logic";

describe("roleHome", () => {
  it("maps each role to its dedicated portal", () => {
    expect(roleHome("ADMIN")).toBe("/admin");
    expect(roleHome("SUPPLIER")).toBe("/supplier");
    expect(roleHome("USER")).toBe("/suppliers");
  });
});

describe("resolvePageGuardRedirect", () => {
  it("redirects signed-out users to /login with encoded redirect path", () => {
    expect(
      resolvePageGuardRedirect(null, { allowedRoles: ["ADMIN"], redirectPath: "/admin" })
    ).toBe("/login?redirect=%2Fadmin");
    expect(
      resolvePageGuardRedirect(null, { redirectPath: "/my-orders" })
    ).toBe("/login?redirect=%2Fmy-orders");
  });

  it("rejects unsafe redirectPath and falls back to /login", () => {
    expect(
      resolvePageGuardRedirect(null, { redirectPath: "//evil.com" })
    ).toBe("/login");
  });

  it("rejects USER and SUPPLIER from /admin by redirecting to their role home", () => {
    expect(
      resolvePageGuardRedirect({ role: "USER" }, { allowedRoles: ["ADMIN"], redirectPath: "/admin" })
    ).toBe("/suppliers");
    expect(
      resolvePageGuardRedirect(
        { role: "SUPPLIER" },
        { allowedRoles: ["ADMIN"], redirectPath: "/admin" }
      )
    ).toBe("/supplier");
  });

  it("allows ADMIN on /admin", () => {
    expect(
      resolvePageGuardRedirect(
        { role: "ADMIN" },
        { allowedRoles: ["ADMIN"], redirectPath: "/admin" }
      )
    ).toBeNull();
  });

  it("redirects ADMIN and USER away from /supplier", () => {
    expect(
      resolvePageGuardRedirect(
        { role: "ADMIN" },
        { allowedRoles: ["SUPPLIER"], redirectPath: "/supplier" }
      )
    ).toBe("/admin");
    expect(
      resolvePageGuardRedirect(
        { role: "USER" },
        { allowedRoles: ["SUPPLIER"], redirectPath: "/supplier" }
      )
    ).toBe("/suppliers");
  });

  it("redirects ADMIN and SUPPLIER away from /account", () => {
    expect(
      resolvePageGuardRedirect(
        { role: "ADMIN" },
        { allowedRoles: ["USER"], redirectPath: "/account" }
      )
    ).toBe("/admin");
    expect(
      resolvePageGuardRedirect(
        { role: "SUPPLIER" },
        { allowedRoles: ["USER"], redirectPath: "/account" }
      )
    ).toBe("/supplier");
  });

  it("allows any authenticated role when allowedRoles is omitted", () => {
    expect(resolvePageGuardRedirect({ role: "USER" }, { redirectPath: "/create" })).toBeNull();
    expect(resolvePageGuardRedirect({ role: "SUPPLIER" }, { redirectPath: "/create" })).toBeNull();
    expect(resolvePageGuardRedirect({ role: "ADMIN" }, { redirectPath: "/create" })).toBeNull();
  });
});

describe("resolvePostAuthRedirect", () => {
  it("prevents USER from redirecting to /admin or /supplier", () => {
    expect(resolvePostAuthRedirect("USER", "/admin")).toBe("/suppliers");
    expect(resolvePostAuthRedirect("USER", "/admin/pools")).toBe("/suppliers");
    expect(resolvePostAuthRedirect("USER", "/supplier")).toBe("/suppliers");
    expect(resolvePostAuthRedirect("USER", "/create")).toBe("/create");
  });

  it("prevents cross-portal redirects between ADMIN and SUPPLIER", () => {
    expect(resolvePostAuthRedirect("ADMIN", "/supplier")).toBe("/admin");
    expect(resolvePostAuthRedirect("SUPPLIER", "/admin")).toBe("/supplier");
    expect(resolvePostAuthRedirect("ADMIN", "/admin")).toBe("/admin");
  });

  it("ignores protocol-relative or external redirect targets", () => {
    expect(resolvePostAuthRedirect("USER", "//evil.com")).toBe("/suppliers");
    expect(resolvePostAuthRedirect("ADMIN", "https://evil.com")).toBe("/admin");
  });
});
