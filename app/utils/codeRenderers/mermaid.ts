import mermaid from 'mermaid'
import type { CodeRenderer } from './types'

export const mermaidRenderer: CodeRenderer = {
  id: 'mermaid',
  label: 'Mermaid',
  containerClass:
    'mermaid-container w-full flex justify-center [&>svg]:w-full [&>svg]:h-auto [&_.node_text]:text-base [&_text]:text-sm! [&_g.node>rect]:stroke-2',

  match(code, language) {
    const lang = language?.toLowerCase().trim()
    const trimmed = code.trim()
    return (
      lang === 'mermaid' ||
      trimmed.startsWith('graph') ||
      trimmed.startsWith('sequenceDiagram') ||
      trimmed.startsWith('classDiagram')
    )
  },

  async render({ code, isDark }) {
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? 'dark' : 'neutral',
      securityLevel: 'loose',
      fontFamily: 'inherit',
    })

    const id = 'mermaid-' + Math.random().toString(36).substring(2, 9)
    const { svg } = await mermaid.render(id, code.trim())

    // Rimuoviamo il max-width fisso in modo che i testi e i nodi abbiano respiro
    return {
      html: svg.replace(/max-width:[^;]+;/g, ''),
    }
  },
}
