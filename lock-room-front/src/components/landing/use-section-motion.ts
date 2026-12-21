import { useEffect, useRef, useState } from 'react'

export function useSectionMotion(initial: 'system' | 'on' = 'system') {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [enabled, setEnabled] = useState(initial === 'on')

  useEffect(() => {
    if (initial !== 'system') return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setEnabled(!preference.matches)
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [initial])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])

  return {
    ref,
    enabled,
    running: enabled && visible,
    toggle: () => setEnabled((value) => !value),
  }
}
