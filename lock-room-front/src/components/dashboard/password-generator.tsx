import { useId, useState } from 'react'
import { Dices } from 'lucide-react'
import { GeneratorPanel } from '@/components/generator/generator-panel'
import { useI18n } from '@/lib/i18n'

export function PasswordGenerator({
  onGenerate,
  rememberOptions,
}: {
  rememberOptions?: boolean
  onGenerate: (password: string) => void
}) {
  const { t } = useI18n()
  const panel = useId()
  const [open, setOpen] = useState(false)
  return (
    <div className="generator">
      <button
        type="button"
        className="ghost"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((value) => !value)}
      >
        <Dices /> {t('generator.inlineButton')}
      </button>
      {open && (
        <div id={panel}>
          <GeneratorPanel
            rememberOptions={rememberOptions}
            compact
            useLabel={t('generator.usePassword')}
            onUse={(password) => {
              onGenerate(password)
              setOpen(false)
            }}
          />
        </div>
      )}
    </div>
  )
}
