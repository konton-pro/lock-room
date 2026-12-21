type LegacyUpgrade = { password: string; vaultKeyHex: string }

let pending: LegacyUpgrade | null = null

export const legacyUpgradeStore = {
  get: (): LegacyUpgrade | null => pending,
  set: (upgrade: LegacyUpgrade): void => {
    pending = upgrade
  },
  clear: (): void => {
    pending = null
  },
}
