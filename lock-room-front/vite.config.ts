import { readFile } from 'node:fs/promises'
import { defineConfig, transformWithEsbuild } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import tsconfigPaths from 'vite-tsconfig-paths'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig({
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  plugins: [
    {
      name: 'install-bootstrap',
      enforce: 'pre',
      async load(id) {
        if (!id.endsWith('/install-prompt.ts?bootstrap')) return
        const file = id.split('?')[0]
        this.addWatchFile(file)
        const source = await readFile(file, 'utf8')
        const { code } = await transformWithEsbuild(
          source + '\ninitInstallPrompt()',
          file,
          {
            loader: 'ts',
            format: 'iife',
            target: 'es2020',
            minify: true,
            sourcemap: false,
          },
        )
        return 'export default ' + JSON.stringify(code)
      },
    },
    ...(process.env.VITEST
      ? [tsconfigPaths({ projects: ['./tsconfig.json'] }), viteReact()]
      : [
          devtools(),
          tsconfigPaths({ projects: ['./tsconfig.json'] }),
          tailwindcss(),
          tanstackStart(),
          viteReact(),
        ]),
  ],
})

export default config
