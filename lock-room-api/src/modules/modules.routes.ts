import { Elysia } from "elysia";
import { authRoutes } from "@/modules/auth/auth.routes";
import { vaultRoutes } from "@/modules/vault/vault.routes";
import { recoveryRoutes } from "@/modules/recovery/recovery.routes";
import { opaqueRoutes } from "@/modules/opaque/opaque.routes";
import { twoFactorRoutes } from "@/modules/two-factor/two-factor.routes";
import {
  extensionConnectionRoutes,
  extensionRoutes,
} from "@/modules/extension/extension.routes";

export const modulesRoutes = new Elysia()
  .use(authRoutes)
  .use(vaultRoutes)
  .use(recoveryRoutes)
  .use(opaqueRoutes)
  .use(twoFactorRoutes)
  .use(extensionRoutes)
  .use(extensionConnectionRoutes);
