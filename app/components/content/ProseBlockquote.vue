<!-- app/components/content/ProseBlockquote.vue -->
<script setup lang="ts">
import { useSlots, computed, h, Text } from 'vue'

const slots = useSlots()

function getVNodeText(node: any): string | null {
  if (typeof node === 'string') return node
  if (node && node.type === Text && typeof node.children === 'string') return node.children
  return null
}

function isWhitespaceVNode(node: any): boolean {
  const txt = getVNodeText(node)
  return txt !== null && txt.trim() === ''
}

function getInlineVNodes(node: any): any[] {
  if (!node) return []
  if (typeof node === 'string') return [node]
  if (typeof node.children === 'string') return [node.children]
  if (Array.isArray(node.children)) return node.children
  if (typeof node.children?.default === 'function') return node.children.default()
  return []
}

function getSpanMarkerText(node: any): string | null {
  if (!node || node.type !== 'span') return null
  if (typeof node.children === 'string') return node.children
  if (Array.isArray(node.children)) {
    const parts = node.children.map(getVNodeText)
    return parts.every((p) => p !== null) ? parts.join('') : null
  }
  if (typeof node.children?.default === 'function') {
    const children = node.children.default()
    const parts = children.map(getVNodeText)
    return parts.every((p: string | null) => p !== null) ? parts.join('') : null
  }
  return null
}

function extractCalloutHeader(inlineNodes: any[]): { type: string; remaining: any[] } | null {
  const firstNonEmptyIdx = inlineNodes.findIndex((node) => !isWhitespaceVNode(node))
  if (firstNonEmptyIdx === -1) return null

  const first = inlineNodes[firstNonEmptyIdx]
  const rest = inlineNodes.slice(firstNonEmptyIdx + 1)

  // Caso 1: @nuxtjs/mdc trasforma `[!note]` in `<span>!note</span>`
  const spanText = getSpanMarkerText(first)?.trim()
  if (spanText) {
    const spanMatch = spanText.match(/^!([a-zA-Z0-9_-]+)$/)
    if (spanMatch) {
      const type = (spanMatch[1] || 'note').toLowerCase()
      const remaining = [...rest]
      if (remaining.length > 0) {
        const nextText = getVNodeText(remaining[0])
        if (nextText !== null) {
          remaining[0] = nextText.replace(/^[+-]?[ \t]*/, '')
        }
      }
      return { type, remaining }
    }
  }

  // Caso 2: testo semplice `[!note]` o `!note`
  const rawText = getVNodeText(first)
  if (rawText !== null) {
    const trimmedStart = rawText.trimStart()
    const textMatch = trimmedStart.match(/^\[?!([a-zA-Z0-9_-]+)\]?([+-]?)[ \t]*/)
    if (textMatch) {
      const type = (textMatch[1] || 'note').toLowerCase()
      const afterPrefix = trimmedStart.slice(textMatch[0].length)
      return { type, remaining: [afterPrefix, ...rest] }
    }
  }

  return null
}

function createFirstParagraph(firstNode: any, bodyNodes: any[]) {
  if (typeof firstNode.type === 'string') {
    return h(firstNode.type, firstNode.props, bodyNodes)
  }
  return h(firstNode.type, firstNode.props, { default: () => bodyNodes })
}

const calloutData = computed(() => {
  const defaultSlot = slots.default?.()
  if (!defaultSlot || defaultSlot.length === 0) return null

  const firstIndex = defaultSlot.findIndex((node) => !isWhitespaceVNode(node))
  if (firstIndex === -1) return null

  const firstNode = defaultSlot[firstIndex]
  const inlineNodes = getInlineVNodes(firstNode)
  if (inlineNodes.length === 0) return null

  const extracted = extractCalloutHeader(inlineNodes)
  if (!extracted) return null

  const { type, remaining } = extracted

  // Suddividiamo i VNode inline alla prima interruzione di riga per preservare KaTeX, grassetto, link, ecc.
  const headerNodes: any[] = []
  const bodyNodes: any[] = []
  let foundNewline = false

  for (const node of remaining) {
    if (foundNewline) {
      bodyNodes.push(node)
      continue
    }

    const txt = getVNodeText(node)
    if (txt !== null) {
      const nlMatch = txt.match(/\r?\n/)
      if (nlMatch && nlMatch.index !== undefined) {
        const before = txt.slice(0, nlMatch.index)
        const after = txt.slice(nlMatch.index + nlMatch[0].length)
        if (before) headerNodes.push(before)
        if (after) bodyNodes.push(after)
        foundNewline = true
        continue
      }
    }

    headerNodes.push(node)
  }

  // Rimuove un eventuale <br> finale dal titolo prima del newline
  if (foundNewline && headerNodes.length > 0 && headerNodes[headerNodes.length - 1]?.type === 'br') {
    headerNodes.pop()
  }

  const defaultTitle = type.charAt(0).toUpperCase() + type.slice(1)
  const hasCustomTitle = headerNodes.some((node) => !isWhitespaceVNode(node))
  const hasBodyInFirstNode = bodyNodes.some((node) => !isWhitespaceVNode(node))
  const restOfSlots = defaultSlot.slice(firstIndex + 1)

  const cleanedFirstNode = hasBodyInFirstNode ? createFirstParagraph(firstNode, bodyNodes) : null

  const renderTitle = () => (hasCustomTitle ? headerNodes : [defaultTitle])
  const renderCleanedContent = () => {
    const nodes = []
    if (cleanedFirstNode) nodes.push(cleanedFirstNode)
    nodes.push(...restOfSlots)
    return nodes
  }

  return { type, defaultTitle, renderTitle, renderCleanedContent }
})
</script>

<template>
  <Callout v-if="calloutData" :type="calloutData.type" :title="calloutData.defaultTitle">
    <template #title>
      <component :is="calloutData.renderTitle" />
    </template>
    <component :is="calloutData.renderCleanedContent" />
  </Callout>

  <blockquote v-else class="my-4 border-l-4 border-neutral-300 dark:border-neutral-700 pl-4 py-1 italic text-neutral-700 dark:text-neutral-300">
    <slot />
  </blockquote>
</template>
