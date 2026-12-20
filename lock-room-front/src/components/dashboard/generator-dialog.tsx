import { GeneratorPanel } from '@/components/generator/generator-panel'
import { VaultDialog } from './vault-dialog'

export function GeneratorDialog({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (password: string) => void
}) {
  return (
    <VaultDialog title="Generate a password." tag="Generator" onClose={onClose}>
      <p>Created in your browser. Nothing is sent or stored.</p>
      <GeneratorPanel onUse={onSave} useLabel="Save as entry" />
    </VaultDialog>
  )
}
