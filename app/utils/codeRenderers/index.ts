import type { CodeRenderer } from './types'
import { mermaidRenderer } from './mermaid'
import { tikzRenderer } from './tikz'

/**
 * Registry of custom code-block renderers evaluated in order.
 * Add new parsers (e.g. Graphviz, PlantUML, Vega) to this list to extend ProsePre.
 */
export const codeRenderers: CodeRenderer[] = [
  mermaidRenderer,
  tikzRenderer,
]

export function findCodeRenderer(code: string, language?: string): CodeRenderer | null {
  return codeRenderers.find((renderer) => renderer.match(code, language)) ?? null
}

export type { CodeRenderer, CodeRenderContext, CodeRenderResult } from './types'
