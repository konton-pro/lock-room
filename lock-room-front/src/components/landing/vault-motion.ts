import { HEIGHT, WIDTH, createGlyphRenderer } from './glyph-renderer'
import { makeCloud } from './vault-geometry'
import type { Particle, Shape } from './vault-geometry'

const { cos, sin, min, max } = Math

// Rotate the object around its local Y and X axes, then tilt it into the
// composition. Project into one reusable vertex buffer for both renderers.
function project(
  cloud: Particle[],
  out: Float32Array,
  shape: Shape,
  time: number,
  cursor: { x: number; y: number; weight: number },
) {
  const key = shape === 'key'
  const question = shape === 'question'
  const keypad = shape === 'keypad'
  const { x, y, weight } = cursor
  const phase = time * 0.52
  const turn = phase - (0.75 * sin(2 * phase)) / 2
  // Keep the hook and keypad readable even with the pointer at the canvas edge.
  const yaw = question
    ? 0.64 * sin(time * 0.76 + 0.75) + weight * x * 0.0008
    : keypad
      ? -0.28 + 0.48 * sin(time * 0.72) + weight * x * 0.0014
      : (key ? -0.35 - turn : 0.6 * sin(time * 0.94)) + weight * x * 0.003
  const pitch = question
    ? 0.18 + 0.1 * sin(time * 0.86) - weight * y * 0.00065
    : keypad
      ? 0.14 + 0.11 * sin(time * 0.84) - weight * y * 0.0011
      : 0.16 * sin(time * 0.92) - weight * y * 0.002
  const roll = (key ? 0.67 : keypad ? -0.07 : 0) + 0.045 * sin(time * 0.58)
  const cy = cos(yaw),
    sy = sin(yaw),
    cx = cos(pitch),
    sx = sin(pitch),
    cr = cos(roll),
    sr = sin(roll)
  const lift = sin(time * 1.1) * 4
  const scale = key ? 0.87 : keypad ? 0.94 : 1
  const drift = 0.1 * sin(phase)
  let i = 0
  for (const p of cloud) {
    let u, v, z
    let alpha = p.opacity
    if (p.nx === 0 && p.ny === 0 && p.nz === 0) {
      u = p.x + p.z * drift
      v = p.y + lift * p.z * 0.025
      z = p.z
    } else {
      const facing = (p.nz * cy - p.nx * sy) * cx + p.ny * sx
      if (facing < -0.08) continue
      const rx = p.x * cy + p.z * sy
      const rz = p.z * cy - p.x * sy
      const ry = p.y * cx - rz * sx
      z = rz * cx + p.y * sx
      u = (rx * cr - ry * sr) * scale
      v = (ry * cr + rx * sr) * scale + lift
      const highlight = 0.5 + 0.5 * (p.nx * cy + p.nz * sy)
      alpha *=
        key || question || keypad
          ? 0.32 + 0.35 * facing + 0.55 * highlight + 0.17 * (1 - facing) ** 4
          : 0.68 + 0.28 * facing + 0.24 * highlight
    }
    const perspective = 1150 / (1150 - z)
    u *= perspective
    v *= perspective
    const dx = u - x,
      dy = v - y
    const distance2 = dx * dx + dy * dy
    if (weight > 0.01 && distance2 < 8100) {
      const distance = Math.sqrt(distance2)
      const force = weight * (1 - distance / 90) ** 2 * 38
      u += (dx * force) / (distance + 1)
      v += (dy * force) / (distance + 1)
      alpha += force * 0.012
    }
    out[i++] = u
    out[i++] = v
    out[i++] = p.size * perspective * 1.28
    out[i++] = min(1, alpha)
    out[i++] = p.glyph
  }
  return i / 5
}

export function animateVault(host: HTMLDivElement, shape: Shape) {
  const cloud = makeCloud(shape)
  const { canvas, points, gpu, render, dispose } = createGlyphRenderer(
    host,
    cloud.length,
  )
  const cursor = { x: 0, y: 0, weight: 0 }
  let paused = true,
    visible = false,
    frame = 0,
    last = 0,
    time = 0,
    targetX = 0,
    targetY = 0,
    hover = false
  function draw() {
    render(project(cloud, points, shape, time, cursor))
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    const elapsed = now - last
    // Limit fill rate for smaller screens and software rendering.
    const fps = gpu ? (canvas.width < 650 ? 24 : 40) : 20
    if (elapsed < 1000 / fps - 1) return
    const dt = min(0.06, elapsed / 1000)
    last = now
    time += dt
    const ease = 1 - Math.exp(-dt * 10)
    cursor.x += (targetX - cursor.x) * ease
    cursor.y += (targetY - cursor.y) * ease
    cursor.weight += ((hover ? 1 : 0) - cursor.weight) * ease
    draw()
  }
  function play() {
    cancelAnimationFrame(frame)
    if (visible && !document.hidden && !paused) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function resize() {
    const width = canvas.getBoundingClientRect().width
    const resolution = min(
      1600,
      Math.round(width * min(2.5, max(1.8, window.devicePixelRatio))),
    )
    if (!resolution) return
    canvas.width = resolution
    canvas.height = Math.round((resolution * HEIGHT) / WIDTH)
    draw()
  }
  function move(event: PointerEvent) {
    if (paused || event.pointerType === 'touch') return
    const rect = canvas.getBoundingClientRect()
    targetX = ((event.clientX - rect.left) / rect.width - 0.5) * WIDTH
    targetY = ((event.clientY - rect.top) / rect.height - 0.5) * HEIGHT
    hover = true
  }
  const leave = () => {
    hover = false
  }
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    play()
  })
  const dimensions = new ResizeObserver(resize)
  dimensions.observe(canvas)
  intersection.observe(host)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerleave', leave)
  document.addEventListener('visibilitychange', play)
  canvas.addEventListener('webglcontextrestored', draw)
  function destroy() {
    cancelAnimationFrame(frame)
    intersection.disconnect()
    dimensions.disconnect()
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerleave', leave)
    document.removeEventListener('visibilitychange', play)
    canvas.removeEventListener('webglcontextrestored', draw)
    dispose()
    canvas.remove()
  }
  return {
    destroy,
    setPaused(value: boolean) {
      paused = value
      play()
    },
  }
}
