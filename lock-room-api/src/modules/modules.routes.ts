import { Elysia } from "elysia";
import { authRoutes } from "@/modules/auth/auth.routes";
import { vaultRoutes } from "@/modules/vault/vault.routes";
import { recoveryRoutes } from "@/modules/recovery/recovery.routes";
import { opaqueRoutes } from "@/modules/opaque/opaque.routes";

export const modulesRoutes = new Elysia()
  .use(authRoutes)
  .use(vaultRoutes)
  .use(recoveryRoutes)
  .use(opaqueRoutes);
