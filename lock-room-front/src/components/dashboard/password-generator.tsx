import { useId, useState } from 'react'
import { Dices } from 'lucide-react'
import { GeneratorPanel } from '@/components/generator/generator-panel'

export function PasswordGenerator({
  onGenerate,
}: {
  onGenerate: (password: string) => void
}) {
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
        <Dices /> Password generator
      </button>
      {open && (
        <div id={panel}>
          <GeneratorPanel
            compact
            useLabel="Use password"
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
