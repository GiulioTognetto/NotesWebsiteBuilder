<!-- app/components/content/ProsePre.vue -->
<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import { findCodeRenderer } from '~/utils/codeRenderers'

const props = defineProps({
  code: { type: String, default: '' },
  language: { type: String, default: '' },
  filename: { type: String, default: null },
  highlights: { type: Array, default: () => [] }
})

const colorMode = useColorMode()
const activeRenderer = computed(() => findCodeRenderer(props.code, props.language))

const containerRef = ref<HTMLElement | null>(null)
const renderedHtml = ref('')
const resultContainerClass = ref('')
const errorMessage = ref('')
const isLoading = ref(false)

let renderVersion = 0

const renderBlock = async () => {
  const renderer = activeRenderer.value
  const currentVersion = ++renderVersion

  if (!renderer) {
    renderedHtml.value = ''
    resultContainerClass.value = ''
    errorMessage.value = ''
    isLoading.value = false
    return
  }

  try {
    errorMessage.value = ''
    isLoading.value = true

    const result = await renderer.render({
      code: props.code,
      language: props.language,
      isDark: colorMode.value === 'dark',
      container: containerRef.value,
    })

    if (currentVersion !== renderVersion) return

    renderedHtml.value = result.html ?? ''
    resultContainerClass.value = result.containerClass ?? ''
  } catch (err: any) {
    if (currentVersion !== renderVersion) return
    console.error(`Errore nel rendering di ${renderer.label}:`, err)
    renderedHtml.value = ''
    errorMessage.value = `Errore nel parsing del diagramma ${renderer.label}`
  } finally {
    if (currentVersion === renderVersion) {
      isLoading.value = false
    }
  }
}

onMounted(renderBlock)
watch([() => props.code, () => props.language, () => colorMode.value], renderBlock)
</script>

<template>
  <div
    v-if="activeRenderer"
    class="my-6 p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-x-auto shadow-sm"
  >
    <div v-if="errorMessage" class="text-red-500 text-sm font-mono">{{ errorMessage }}</div>
    <USkeleton v-else-if="isLoading && !renderedHtml" class="h-40 w-full rounded-lg" />

    <div
      v-if="renderedHtml"
      ref="containerRef"
      v-html="renderedHtml"
      :class="[activeRenderer.containerClass, resultContainerClass]"
    ></div>
    <div
      v-else-if="!errorMessage"
      ref="containerRef"
      :class="[activeRenderer.containerClass, resultContainerClass]"
    ></div>
  </div>

  <pre v-else class="my-4 p-4 rounded-lg bg-neutral-900 text-neutral-100 overflow-x-auto text-sm font-mono"><slot /></pre>
</template>
