import { app } from "@/index";
import type { UserFactoryResult } from "@tests/factories/user/user-factory.types";

// Independent login fixtures share the vault tests' /24, but not an IP rate bucket.
let host = 50;

export const authHelper = {
  async getSessionCookie(
    user: UserFactoryResult,
    options: { ip?: string; userAgent?: string } = {},
  ): Promise<string> {
    const res = await app.handle(
      new Request("http://localhost/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": options.ip ?? `203.0.113.${host++}`,
          "user-agent": options.userAgent ?? "lock-room-tests/1.0",
        },
        body: JSON.stringify({ email: user.email, password: user.password }),
      }),
    );

    const setCookie = res.headers.get("set-cookie") ?? "";
    return setCookie.split(";")[0] ?? "";
  },
};
