import { useEffect, useRef, useState } from 'react'

export function useSectionMotion() {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [enabled, setEnabled] = useState(true)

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
