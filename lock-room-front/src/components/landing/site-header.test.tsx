// @vitest-environment jsdom
import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SiteHeader } from './site-header'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function setup() {
  const observers: Array<{
    report: (id: string, visible: boolean) => void
    disconnect: () => void
  }> = []
  class Observer {
    targets = new Map<string, Element>()
    constructor(
      private notify: (entries: Partial<IntersectionObserverEntry>[]) => void,
    ) {
      observers.push(this)
    }
    observe(target: Element) {
      this.targets.set(target.id, target)
    }
    report(id: string, visible: boolean) {
      act(() =>
        this.notify([
          { target: this.targets.get(id), isIntersecting: visible },
        ]),
      )
    }
    disconnect = vi.fn()
  }
  vi.stubGlobal('IntersectionObserver', Observer)
  const { unmount } = render(
    <>
      <SiteHeader />
      <section id="demo" />
      <section id="architecture" />
      <section id="faq" />
    </>,
  )
  const current = () =>
    screen
      .queryAllByRole('link', { current: 'location' })
      .map((link) => link.getAttribute('href'))
  return { current, observers, unmount }
}

describe('Landing navigation', () => {
  it('follows the visible section in both directions and clears on the hero', () => {
    const { current, observers } = setup()
    const observer = observers[0]
    expect(current()).toEqual([])
    observer.report('demo', true)
    expect(current()).toEqual(['#demo'])
    observer.report('architecture', true)
    expect(current()).toEqual(['#architecture'])
    observer.report('demo', false)
    observer.report('demo', true)
    expect(current()).toEqual(['#architecture'])
    observer.report('architecture', false)
    expect(current()).toEqual(['#demo'])
    observer.report('demo', false)
    expect(current()).toEqual([])
  })

  it('keeps the current link when opening the menu and replaces the observer on resize', () => {
    const { current, observers, unmount } = setup()
    observers[0].report('faq', true)
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(current()).toEqual(['#faq'])
    fireEvent.resize(window)
    expect(observers[0].disconnect).toHaveBeenCalledOnce()
    observers[1].report('architecture', true)
    expect(current()).toEqual(['#architecture'])
    unmount()
    expect(observers[1].disconnect).toHaveBeenCalledOnce()
    fireEvent.resize(window)
    expect(observers).toHaveLength(2)
  })
})
