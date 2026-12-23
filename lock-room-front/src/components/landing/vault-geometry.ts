export const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#:*+-.=01><%@$0123456789'
export type Shape = 'key' | 'fingerprint' | 'question' | 'keypad'

const { cos, hypot, min, max, sin, PI } = Math
export type Particle = {
  x: number
  y: number
  z: number
  nx: number
  ny: number
  nz: number
  size: number
  opacity: number
  glyph: number
}

type AddPoint = (
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number,
  size?: number,
  opacity?: number,
) => void

function fingerprint(add: AddPoint, random: () => number) {
  function addRidgePoint(x: number, y: number) {
    const radius = hypot(x / 149, y / 204)
    if (radius > 1.03) return
    const opacity =
      min(1, (1.03 - radius) * 11) *
      (0.5 + 0.6 * random()) *
      (0.96 + 0.14 * sin(x / 40 + y / 70))
    if (opacity < 0.05 || random() < 0.026) return
    const scatter = random() < 0.09 ? (random() - 0.5) * 13 : 0
    const angle = 0.32
    const u = x * cos(angle) - y * sin(angle) + scatter
    const v = y * cos(angle) + x * sin(angle) + scatter * random()
    // Curve the ridges around an elliptical fingertip.
    const depth = Math.sqrt(max(0, 1 - (radius / 1.04) ** 2))
    add(
      u,
      v,
      105 * depth - 60,
      u / 178,
      v / 225,
      depth,
      4.8 + random() * 1.8,
      opacity,
    )
  }

  // Sample each arch and its two tails at roughly one glyph per 3 units.
  function trace(curve: (t: number) => [number, number]) {
    let lastX = Infinity,
      lastY = Infinity
    for (let i = 0; i <= 540; i++) {
      let [x, y] = curve(i / 540)
      x += 4 * sin(y / 26 + x / 56) + 5 * sin(y / 61)
      y += 4 * sin(x / 30 + y / 60)
      if (hypot(x - lastX, y - lastY) < 3.12) continue
      addRidgePoint(x, y)
      lastX = x
      lastY = y
    }
  }

  for (let i = 0; i < 24; i++) {
    const r = 4 + i * 8.85
    trace((t) => [-r * cos(t * PI), -19 - r * 1.09 * sin(t * PI)])
    for (const side of [-1, 1]) {
      trace((t) => [
        side * r - 112 * t ** 1.75 + 15 * sin(t * PI * 1.5),
        t * 270 - 19,
      ])
    }
  }
}

// Revolve a cross section around the key's axis. Each sample carries its
// surface normal so the metal catches the light as the key turns.
function key(add: AddPoint) {
  function revolve(profile: [number, number][], ring = false) {
    for (let i = 1; i < profile.length; i++) {
      const [r, h] = profile[i - 1]
      const dr = profile[i][0] - r
      const dh = profile[i][1] - h
      const length = hypot(dr, dh)
      const rows = Math.ceil(length / 3.8)
      for (let j = 0; j < rows; j++) {
        const radius = r + (dr * j) / rows
        const height = h + (dh * j) / rows
        const count = Math.ceil((2 * PI * radius) / 3.6)
        for (let k = 0; k < count; k++) {
          const angle = ((k + (j % 2) * 0.5) * 2 * PI) / count
          const u = cos(angle),
            v = sin(angle)
          const normal = dh / length
          if (ring) {
            add(
              radius * u,
              radius * v - 122,
              height,
              normal * u,
              normal * v,
              -dr / length,
            )
          } else {
            add(
              radius * u,
              height,
              radius * v,
              normal * u,
              -dr / length,
              normal * v,
            )
          }
        }
      }
    }
  }
  // Bow, shaft and raised collars.
  revolve(
    [
      [45, -10],
      [51, -16],
      [65, -16],
      [69, -20],
      [73, -16],
      [84, -16],
      [91, -9],
      [91, 9],
      [84, 16],
      [73, 16],
      [69, 20],
      [65, 16],
      [51, 16],
      [45, 10],
      [45, -10],
    ],
    true,
  )
  revolve([
    [18, -48],
    [21, -36],
    [29, -32],
    [29, -23],
    [22, -19],
    [22, -14],
    [25, -12],
    [25, -8],
    [20, -5],
    [20, 116],
    [26, 120],
    [26, 128],
    [21, 132],
    [21, 204],
    [25, 207],
    [25, 213],
    [20, 217],
    [0, 217],
  ])

  function tooth(left: number, right: number, top: number, bottom: number) {
    for (let x = left; x <= right; x += 3.5) {
      for (let y = top; y <= bottom; y += 3.5) {
        add(x, y, 12, 0, 0, 1)
        add(x, y, -12, 0, 0, -1)
      }
      for (let z = -10; z <= 10; z += 3.5) {
        add(x, top, z, 0, -1, 0)
        add(x, bottom, z, 0, 1, 0)
      }
    }
    for (let y = top; y <= bottom; y += 3.5) {
      for (let z = -11; z <= 11; z += 3.5) add(right, y, z, 1, 0, 0)
    }
  }
  tooth(18, 68, 132, 153)
  tooth(18, 40, 155, 179)
  tooth(18, 83, 181, 203)
}

// Sweep a tube along the hook. Its tangent sets the orientation of each ring.
function question(add: AddPoint) {
  const radius = 36
  const spacing = 3.35
  const count = Math.ceil((2 * PI * radius) / spacing)
  let row = 0
  function ring(x: number, y: number, dx: number, dy: number) {
    const length = hypot(dx, dy)
    for (let i = 0; i < count; i++) {
      const a = (2 * PI * (i + (row % 2) / 2)) / count
      const nx = (-dy / length) * cos(a)
      const ny = (dx / length) * cos(a)
      add(x + radius * nx, y + radius * ny, radius * sin(a), nx, ny, sin(a))
    }
    row++
  }

  // The top arch joins an S-shaped return with vertical tangents at both ends.
  const arch = Math.ceil((PI * 104) / spacing)
  for (let i = 0; i < arch; i++) {
    const a = (PI * i) / arch
    ring(-108 * cos(a), -82 - 100 * sin(a), 108 * sin(a), -100 * cos(a))
  }
  const bend = Math.ceil(194 / spacing)
  for (let i = 0; i <= bend; i++) {
    const t = i / bend
    const u = 1 - t
    ring(
      108 * u * u * (1 + 2 * t),
      -82 + 150 * (t + u * t * (1 - 2 * t)),
      -648 * u * t,
      300 * (u * u - u * t + t * t),
    )
  }
  for (let y = 71; y <= 80; y += 3) ring(0, y, 0, 1)

  // Both flat ends face down. The separate dot is a sphere.
  for (let r = spacing / 2; r < radius; r += spacing) {
    const n = Math.ceil((2 * PI * r) / spacing)
    for (let j = 0; j < n; j++) {
      const a = (2 * PI * j) / n
      add(-108 + r * cos(a), -82, r * sin(a), 0, 1, 0)
      add(r * cos(a), 80, r * sin(a), 0, 1, 0)
    }
  }
  const dot = 42
  const points = Math.ceil((4 * PI * dot ** 2) / spacing ** 2)
  const goldenAngle = PI * (3 - Math.sqrt(5))
  for (let i = 0; i < points; i++) {
    const ny = 1 - (2 * i + 1) / points
    const r = Math.sqrt(1 - ny * ny)
    const nx = r * cos(i * goldenAngle)
    const nz = r * sin(i * goldenAngle)
    add(dot * nx, 175 + dot * ny, dot * nz, nx, ny, nz)
  }
}

// Machined handheld security keypad with recessed OLED readout and 12 extruded
// mechanical keycaps so directional light catches every bevel as it turns.
function keypad(add: AddPoint) {
  const halfW = 108
  const halfH = 156
  const halfD = 22
  const corner = 16
  const innerW = halfW - corner
  const innerH = halfH - corner

  const inRoundedChassis = (x: number, y: number, pad = 0) => {
    const ax = Math.abs(x)
    const ay = Math.abs(y)
    const limW = halfW - pad
    const limH = halfH - pad
    if (ax > limW || ay > limH) return false
    const cx = max(0, ax - (limW - corner))
    const cy = max(0, ay - (limH - corner))
    return hypot(cx, cy) <= corner
  }

  // Sample the outer rounded-rectangle side wall + front/back bevel rims.
  const perimeter: [number, number, number, number][] = []
  const pushEdge = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    nx: number,
    ny: number,
  ) => {
    const len = hypot(x1 - x0, y1 - y0)
    const steps = Math.ceil(len / 4.4)
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      perimeter.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, nx, ny])
    }
  }
  const pushArc = (cx: number, cy: number, start: number, end: number) => {
    const steps = Math.ceil((corner * Math.abs(end - start)) / 4.2)
    for (let i = 0; i < steps; i++) {
      const a = start + ((end - start) * i) / steps
      const nx = cos(a)
      const ny = sin(a)
      perimeter.push([cx + corner * nx, cy + corner * ny, nx, ny])
    }
  }

  pushEdge(-innerW, -halfH, innerW, -halfH, 0, -1)
  pushArc(innerW, -innerH, -PI / 2, 0)
  pushEdge(halfW, -innerH, halfW, innerH, 1, 0)
  pushArc(innerW, innerH, 0, PI / 2)
  pushEdge(innerW, halfH, -innerW, halfH, 0, 1)
  pushArc(-innerW, innerH, PI / 2, PI)
  pushEdge(-halfW, innerH, -halfW, -innerH, -1, 0)
  pushArc(-innerW, -innerH, PI, (3 * PI) / 2)

  for (const [px, py, nx, ny] of perimeter) {
    for (let z = -halfD + 4; z <= halfD - 4; z += 4.8) {
      add(px, py, z, nx, ny, 0, 4.4, 0.78)
    }
    // Bright front and rear chamfer edges catch rim highlights.
    add(px * 0.99, py * 0.99, halfD, nx * 0.65, ny * 0.65, 0.76, 4.9, 0.94)
    add(px * 0.99, py * 0.99, -halfD, nx * 0.65, ny * 0.65, -0.76, 4.4, 0.72)
  }

  // Solid backplate (sparse) so deep tilts keep architectural volume.
  for (let x = -halfW + 6; x <= halfW - 6; x += 8) {
    for (let y = -halfH + 6; y <= halfH - 6; y += 8) {
      if (!inRoundedChassis(x, y, 4)) continue
      add(x, y, -halfD, 0, 0, -1, 4.5, 0.6)
    }
  }

  // Front faceplate frame around the recessed display and keypad bay.
  const screenLeft = -86
  const screenRight = 86
  const screenTop = -134
  const screenBottom = -82
  const bayLeft = -90
  const bayRight = 90
  const bayTop = -64
  const bayBottom = 140

  for (let x = -halfW + 5; x <= halfW - 5; x += 5.4) {
    for (let y = -halfH + 5; y <= halfH - 5; y += 5.4) {
      if (!inRoundedChassis(x, y, 4)) continue
      const inScreen =
        x > screenLeft - 2 &&
        x < screenRight + 2 &&
        y > screenTop - 2 &&
        y < screenBottom + 2
      const inKeyBay =
        x > bayLeft && x < bayRight && y > bayTop && y < bayBottom
      if (inScreen || inKeyBay) continue
      add(x, y, halfD, 0, 0, 1, 4.3, 0.62)
    }
  }

  // Recessed OLED bezel perimeter walls.
  for (let x = screenLeft; x <= screenRight; x += 4.6) {
    for (let z = halfD - 9; z <= halfD; z += 4.5) {
      add(x, screenTop, z, 0, 0.85, 0.52, 4.4, 0.78)
      add(x, screenBottom, z, 0, -0.85, 0.52, 4.4, 0.78)
    }
  }
  for (let y = screenTop; y <= screenBottom; y += 4.6) {
    for (let z = halfD - 9; z <= halfD; z += 4.5) {
      add(screenLeft, y, z, 0.85, 0, 0.52, 4.4, 0.78)
      add(screenRight, y, z, -0.85, 0, 0.52, 4.4, 0.78)
    }
  }

  // Four luminous 3D PIN asterisks floating inside the dark OLED readout.
  const screenY = (screenTop + screenBottom) / 2
  const screenZ = halfD - 4
  const spokes = [0, PI / 3, (2 * PI) / 3]
  for (const cx of [-54, -18, 18, 54]) {
    add(cx, screenY, screenZ + 2, 0, 0, 1, 5.8, 1)
    for (const angle of spokes) {
      for (const dist of [-10, -5, 5, 10]) {
        add(
          cx + cos(angle) * dist,
          screenY + sin(angle) * dist,
          screenZ + 1,
          0,
          0,
          1,
          5.3,
          0.98,
        )
      }
    }
  }

  // 3x4 grid of extruded 3D tactile keycaps with beveled side walls.
  const cols = [-60, 0, 60]
  const rows = [-38, 12, 62, 112]
  const keyHalfW = 24
  const keyHalfH = 20

  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < cols.length; c++) {
      const cx = cols[c]
      const cy = rows[r]
      // Slightly depress the bottom-right keycap for tactile hardware realism.
      const depressed = r === 3 && c === 2
      const topZ = halfD + (depressed ? 7 : 16)
      const capOpacity = depressed ? 0.65 : 0.9

      // Keycap top surface
      for (let dx = -keyHalfW + 3; dx <= keyHalfW - 3; dx += 5.4) {
        for (let dy = -keyHalfH + 3; dy <= keyHalfH - 3; dy += 5.4) {
          const isEdge =
            Math.abs(dx) >= keyHalfW - 7 || Math.abs(dy) >= keyHalfH - 7
          add(
            cx + dx,
            cy + dy,
            topZ,
            0,
            0,
            1,
            isEdge ? 4.8 : 4.2,
            isEdge ? capOpacity : capOpacity * 0.72,
          )
        }
      }

      // Keycap beveled side walls catching directional highlights
      const wallStepZ = depressed ? 3.5 : 4.6
      for (let dx = -keyHalfW; dx <= keyHalfW; dx += 5.4) {
        for (let z = halfD + 2; z <= topZ; z += wallStepZ) {
          add(cx + dx, cy - keyHalfH, z, 0, -0.92, 0.39, 4.3, capOpacity * 0.85)
          add(cx + dx, cy + keyHalfH, z, 0, 0.92, 0.39, 4.3, capOpacity * 0.85)
        }
      }
      for (let dy = -keyHalfH + 4; dy <= keyHalfH - 4; dy += 5.4) {
        for (let z = halfD + 2; z <= topZ; z += wallStepZ) {
          add(cx - keyHalfW, cy + dy, z, -0.92, 0, 0.39, 4.3, capOpacity * 0.85)
          add(cx + keyHalfW, cy + dy, z, 0.92, 0, 0.39, 4.3, capOpacity * 0.85)
        }
      }
    }
  }
}

export function makeCloud(shape: Shape) {
  const particles: Particle[] = []
  let seed = 803
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const add: AddPoint = (
    x,
    y,
    z,
    nx,
    ny,
    nz,
    size = 4.4 + random() * 1.9,
    opacity = 0.58 + random() * 0.45,
  ) => {
    particles.push({
      x,
      y,
      z,
      nx,
      ny,
      nz,
      size,
      opacity,
      glyph: Math.floor(random() * GLYPHS.length),
    })
  }
  if (shape === 'key') key(add)
  else if (shape === 'question') question(add)
  else if (shape === 'keypad') keypad(add)
  else fingerprint(add, random)
  // Zero normals mark free floating particles outside the solid surfaces.
  for (let i = 0; i < 2200; i++) {
    const x = (random() - 0.5) * 620,
      y = (random() - 0.5) * 490
    if (random() < 0.54 && hypot(x / 164, y / 210) < 1) continue
    add(
      x,
      y,
      (random() - 0.5) * 270,
      0,
      0,
      0,
      random() * 4 + 2,
      random() ** 2 * 0.49,
    )
  }
  return particles
}
