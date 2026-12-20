import { GLYPHS } from './vault-geometry'

// Each point uses five floats: projected x, y, glyph size, opacity and atlas index.
const STRIDE = 5
const TILE = 32
const COLUMNS = 8
const WIDTH = 604
const HEIGHT = 528

// Rasterize the alphabet once, instead of drawing thousands of strings per frame.
function makeAtlas() {
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = TILE * COLUMNS
  const ctx = atlas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 26px monospace'
  for (let i = 0; i < GLYPHS.length; i++) {
    ctx.fillText(
      GLYPHS[i],
      TILE * ((i % COLUMNS) + 0.5),
      TILE * (Math.floor(i / COLUMNS) + 0.5),
    )
  }
  return atlas
}

function webgl(
  gl: WebGLRenderingContext,
  atlas: HTMLCanvasElement,
  points: Float32Array,
) {
  const program = gl.createProgram()
  function attach(type: number, source: string) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  attach(
    gl.VERTEX_SHADER,
    `
    attribute vec3 point;
    attribute vec2 style;
    uniform float pixelScale;
    varying vec2 tile;
    varying float opacity;
    void main() {
      gl_Position = vec4(point.x / ${WIDTH / 2}.0, -point.y / ${HEIGHT / 2}.0, 0., 1.);
      gl_PointSize = point.z * pixelScale;
      tile = vec2(mod(style.y,8.),floor(style.y/8.));
      opacity = style.x;
    }`,
  )
  attach(
    gl.FRAGMENT_SHADER,
    `
    precision mediump float;
    uniform sampler2D atlas;
    varying vec2 tile;
    varying float opacity;
    void main() {
      float alpha = texture2D(atlas, (tile + gl_PointCoord) / 8.).a * opacity;
      gl_FragColor = vec4(alpha);
    }`,
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  )
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, points.byteLength, gl.DYNAMIC_DRAW)
  for (const [name, len, offset] of [
    ['point', 3, 0],
    ['style', 2, 3],
  ] as const) {
    const location = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(
      location,
      len,
      gl.FLOAT,
      false,
      STRIDE * 4,
      offset * 4,
    )
  }
  const scale = gl.getUniformLocation(program, 'pixelScale')
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return {
    render(count: number) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      gl.uniform1f(scale, gl.drawingBufferWidth / WIDTH)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, points.subarray(0, count * STRIDE))
      gl.drawArrays(gl.POINTS, 0, count)
    },
    dispose() {
      gl.deleteBuffer(buffer)
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
    },
  }
}

// The same projected points also work on devices where WebGL is unavailable.
function software(
  canvas: HTMLCanvasElement,
  atlas: HTMLCanvasElement,
  points: Float32Array,
) {
  const ctx = canvas.getContext('2d')!
  return {
    render(count: number) {
      ctx.setTransform(
        canvas.width / WIDTH,
        0,
        0,
        canvas.height / HEIGHT,
        canvas.width / 2,
        canvas.height / 2,
      )
      ctx.clearRect(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT)
      for (let i = 0; i < count * STRIDE; i += STRIDE) {
        const size = points[i + 2],
          glyph = points[i + 4]
        ctx.globalAlpha = points[i + 3]
        ctx.drawImage(
          atlas,
          (glyph % COLUMNS) * TILE,
          Math.floor(glyph / COLUMNS) * TILE,
          TILE,
          TILE,
          points[i] - size / 2,
          points[i + 1] - size / 2,
          size,
          size,
        )
      }
    },
    dispose() {
      ctx.resetTransform()
    },
  }
}

export function createGlyphRenderer(host: HTMLDivElement, capacity: number) {
  const atlas = makeAtlas()
  const points = new Float32Array(capacity * STRIDE)
  let canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', {
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  let renderer = gl && webgl(gl, atlas, points)
  const gpu = !!renderer
  if (!renderer) {
    if (gl) canvas = document.createElement('canvas')
    renderer = software(canvas, atlas, points)
  }
  const onLost = (event: Event) => event.preventDefault()
  const onRestored = () => {
    if (gl) renderer = webgl(gl, atlas, points) ?? renderer
  }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)
  host.prepend(canvas)
  canvas.setAttribute('aria-hidden', 'true')
  return {
    canvas,
    points,
    gpu,
    render(count: number) {
      renderer?.render(count)
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      renderer?.dispose()
    },
  }
}

export { WIDTH, HEIGHT }
