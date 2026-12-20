import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { vaultMutations, vaultQueries } from '@/queries/vault'
import { importRawKey } from '@/lib/crypto/keys'
import { encryptVaultField } from '@/lib/crypto/vault-crypto'
import { encryptHeader } from '@/lib/vault-header'
import type { VaultHeader } from '@/lib/vault-header'
import { vaultKeyStore } from '@/stores/vault-key-store'

export const useNewEntry = (onClose: () => void) => {
  const client = useQueryClient()
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle')
  const { mutateAsync } = useMutation(vaultMutations.create())

  // Only encrypted values should enter the mutation cache.
  const submit = async ({
    title,
    icon,
    body,
  }: VaultHeader & { body: string }) => {
    setState('saving')
    try {
      const key = await importRawKey(vaultKeyStore.getKey() ?? '')
      const header = await encryptHeader({ title, icon }, key)
      const content = await encryptVaultField(body, key)
      await mutateAsync({
        ...header,
        encryptedBody: content.ciphertext,
        clientIv: content.iv,
      })
      void client.invalidateQueries({ queryKey: vaultQueries.list().queryKey })
      onClose()
    } catch {
      setState('error')
    }
  }
  return { submit, isPending: state === 'saving', isError: state === 'error' }
}
