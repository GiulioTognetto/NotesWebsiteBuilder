import type { CodeRenderer } from './types'

const TIKZ_RESOURCES_URL = 'https://cdn.jsdelivr.net/npm/isomorphic-tikzjax@0.1.1/tex'

interface TikzBrowserModule {
  BrowserResourceLoader: new (baseUrl: string) => unknown
  tex: (input: string, options: Record<string, unknown>, loader: unknown) => Promise<Uint8Array>
  dvi2svg: (dvi: Uint8Array, options?: Record<string, unknown>) => Promise<string>
}

const svgCache = new Map<string, string>()
let resourceLoader: unknown = null
let renderQueue: Promise<unknown> = Promise.resolve()

/**
 * Serializes TeX WASM executions because isomorphic-tikzjax shares global module state.
 */
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = renderQueue.then(task, task)
  renderQueue = next.catch(() => {})
  return next
}

/**
 * Ensures the input is wrapped in `\begin{document}...\end{document}`, preserving
 * any leading preamble directives (`\usepackage`, `\usetikzlibrary`, etc.).
 */
export function normalizeTikzSource(rawCode: string): string {
  const trimmed = rawCode.trim()
  if (/\\begin\{document\}/.test(trimmed)) {
    return trimmed
  }

  const firstEnvMatch = trimmed.match(/\\begin\{/)
  if (firstEnvMatch && firstEnvMatch.index !== undefined && firstEnvMatch.index > 0) {
    const preamble = trimmed.slice(0, firstEnvMatch.index).trimEnd()
    const body = trimmed.slice(firstEnvMatch.index)
    return `${preamble}\n\\begin{document}\n${body}\n\\end{document}`
  }

  return `\\begin{document}\n${trimmed}\n\\end{document}`
}

export const tikzRenderer: CodeRenderer = {
  id: 'tikz',
  label: 'TikZ',
  containerClass:
    'tikz-container w-full flex justify-center [&>svg]:max-w-full [&>svg]:h-auto dark:[&>svg]:invert dark:[&>svg]:hue-rotate-180',

  match(code, language) {
    const lang = language?.toLowerCase().trim()
    if (lang === 'tikz') return true

    if (!lang) {
      const trimmed = code.trim()
      return (
        trimmed.startsWith('\\begin{tikzpicture}') ||
        trimmed.startsWith('\\begin{tikzcd}') ||
        trimmed.startsWith('\\begin{circuitikz}')
      )
    }

    return false
  },

  async render({ code }) {
    const source = normalizeTikzSource(code)
    const cached = svgCache.get(source)
    if (cached) {
      return { html: cached }
    }

    const svg = await enqueue(async () => {
      const again = svgCache.get(source)
      if (again) return again

      const mod = (await import('isomorphic-tikzjax')) as unknown as TikzBrowserModule
      if (!resourceLoader) {
        resourceLoader = new mod.BrowserResourceLoader(TIKZ_RESOURCES_URL)
      }

      const dvi = await mod.tex(source, {}, resourceLoader)
      const rendered = await mod.dvi2svg(dvi, {})
      svgCache.set(source, rendered)
      return rendered
    })

    return { html: svg }
  },
}
