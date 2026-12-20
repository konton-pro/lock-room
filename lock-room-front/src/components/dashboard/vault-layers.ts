export function animateLayers(host: HTMLDivElement) {
  const c = document.createElement('canvas')
  c.setAttribute('aria-hidden', 'true')
  host.appendChild(c)
  const ctx = c.getContext('2d')!
  let seed = 319,
    phase = 0,
    px = 0,
    py = 0,
    tx = 0,
    ty = 0
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sprites = document.createElement('canvas'),
    s = sprites.getContext('2d')!
  const abc = '.:+x%10z#=&8@$'
  sprites.width = abc.length * 16
  sprites.height = 16
  s.font = 'bold 15px monospace'
  s.textAlign = 'center'
  s.textBaseline = 'middle'
  s.fillStyle = '#fff'
  for (let j = 0; j < abc.length; j++) s.fillText(abc[j], 8 + j * 16, 8)
  // Reuse one glyph atlas and the same point cloud across frames.
  const dust = Array.from({ length: 1500 }, () => [
    rand(),
    rand(),
    rand(),
    rand(),
  ])
  const layers: Array<Array<[number, number, number, number, number]>> = [
    [],
    [],
    [],
  ]
  for (let n = 0; n < 3; n++) {
    const layer = layers[n]
    for (let i = -23; i <= 23; i++)
      for (let j = -23; j <= 23; j++) {
        const x = i / 23,
          z = j / 23,
          corner = Math.hypot(
            Math.max(0, Math.abs(x) - 0.89),
            Math.max(0, Math.abs(z) - 0.89),
          )
        if (corner > 0.111) continue
        const u = (x - z) * 0.7071,
          v = (x + z) * 0.7071
        const hole =
          Math.hypot(u, v + 0.19) < 0.315 ||
          (v > -0.1 && v < 0.57 && Math.abs(u) < 0.115 + v * 0.124)
        if (hole && n === 2) continue
        const edge = corner > 0.101
        if (!edge && rand() < 0.08) continue
        const a = edge ? 0.98 : (0.23 + 0.76 * rand()) * (0.87 - 0.13 * v)
        layer.push([
          x,
          z,
          0,
          a,
          Math.floor(rand() * (edge ? 5 : 14)) + (edge ? 9 : 0),
        ])
        if (edge)
          for (let d = 1; d <= 4; d++)
            layer.push([
              x,
              z,
              d * 0.022,
              (0.3 + 0.68 * rand()) * (1 - d * 0.12),
              Math.floor(rand() * 12),
            ])
      }
  }
  function frame() {
    const w = c.clientWidth,
      h = c.clientHeight,
      d = 2
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
      c.width = w * d
      c.height = h * d
    }
    px += (tx - px) * 0.12
    py += (ty - py) * 0.12
    ctx.setTransform(d, 0, 0, d, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const rad = Math.min(h * 0.317, w * 0.305),
      cx = w / 2,
      cy = h * 0.502
    const tilt = 0.439 + 0.029 * Math.sin(phase * 0.87) + py * 0.048,
      rot = 0.69 + Math.sin(phase * 0.65) * 0.2 + px * 0.17
    const cos = Math.cos(rot),
      sin = Math.sin(rot),
      size = rad * 0.065
    function glyph(x: number, y: number, a: number, k: number, f: number) {
      ctx.globalAlpha = Math.min(1, a)
      ctx.drawImage(sprites, k * 16, 0, 16, 16, x - f / 2, y - f / 2, f, f)
    }
    ctx.fillStyle = 'white'
    for (let y = cy % 12; y < h; y += 12)
      for (let x = cx % 12; x < w; x += 12) {
        const a = 1 - ((x - cx) / cx) ** 2 - ((y - cy) / cy) ** 2
        if (a > 0) {
          ctx.globalAlpha = a * 0.16
          ctx.fillRect(x, y, 1.1, 1.1)
        }
      }
    for (const [u, v, r, k] of dust) {
      const y = (v + 1 - ((phase * 0.014 * (r + 0.3)) % 1)) % 1
      const a = 1 - ((u - 0.5) * 2) ** 2 - ((y - 0.5) * 2) ** 2
      if (a > 0)
        glyph(u * w, y * h, a * r * r * 0.34, Math.floor(k * 14), 3 + 3 * k)
    }
    // Draw back to front so the upper plates occlude the ones below.
    for (let n = 0; n < 3; n++) {
      const Y =
        cy +
        rad *
          ((1 - n) * (0.42 + 0.051 * Math.sin(phase * 1.3)) +
            0.022 * Math.cos(phase * 1.4) -
            0.044)
      const project = (x: number, z: number): [number, number] => [
        cx + (x * cos - z * sin) * rad,
        Y + (z * cos + x * sin) * tilt * rad,
      ]
      ctx.fillStyle = '#050505'
      ctx.globalAlpha = 0.95
      ctx.beginPath()
      for (const [x, z] of [
        [-0.91, -1],
        [0.91, -1],
        [1, -0.91],
        [1, 0.91],
        [0.91, 1],
        [-0.91, 1],
        [-1, 0.91],
        [-1, -0.91],
      ])
        ctx.lineTo(...project(x, z))
      ctx.closePath()
      ctx.fill()
      for (const [x, z, depth, a, k] of layers[n]) {
        const X = x * cos - z * sin,
          Z = z * cos + x * sin
        if (depth && Z < -0.36) continue
        glyph(
          cx + X * rad,
          Y + (Z * tilt + depth) * rad,
          a * (0.48 + 0.24 * n) * (depth ? (x > 0.9 ? 0.94 : 0.55) : 1.17),
          k,
          size,
        )
      }
    }
  }

  let paused = true,
    visible = false,
    last = 0,
    id = 0
  function loop(now: number) {
    if (now - last >= 40) {
      phase += Math.min(65, now - last) * 0.001
      last = now
      frame()
    }
    id = requestAnimationFrame(loop)
  }
  function update() {
    cancelAnimationFrame(id)
    if (visible && !paused && !document.hidden) {
      last = performance.now()
      id = requestAnimationFrame(loop)
    }
  }
  function move(e: PointerEvent) {
    if (paused || !visible || e.pointerType === 'touch') return
    tx = (e.clientX / innerWidth) * 2 - 1
    ty = (e.clientY / innerHeight) * 2 - 1
  }
  const resize = new ResizeObserver(frame)
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  })
  resize.observe(c)
  observer.observe(host)
  document.addEventListener('pointermove', move)
  document.addEventListener('visibilitychange', update)
  frame()
  return {
    setPaused(value: boolean) {
      paused = value
      update()
    },
    destroy() {
      cancelAnimationFrame(id)
      resize.disconnect()
      observer.disconnect()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('visibilitychange', update)
      c.remove()
    },
  }
}
