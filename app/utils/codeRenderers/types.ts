export interface CodeRenderContext {
  code: string
  language?: string
  isDark: boolean
  container?: HTMLElement | null
}

export interface CodeRenderResult {
  /** Rendered HTML/SVG string to inject via v-html (omit if mounted directly into container) */
  html?: string
  /** Optional extra CSS classes applied to the rendered output container */
  containerClass?: string
}

export interface CodeRenderer {
  /** Unique identifier for the renderer (e.g. 'mermaid', 'tikz') */
  id: string
  /** Human-readable label used in UI/error messages */
  label: string
  /** Returns true when this renderer should handle the given code block */
  match: (code: string, language?: string) => boolean
  /** Compiles/renders the code block */
  render: (context: CodeRenderContext) => Promise<CodeRenderResult>
  /** Default CSS classes applied to the output container */
  containerClass?: string
}
