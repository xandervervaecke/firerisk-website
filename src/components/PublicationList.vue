<template>
  <div class="pubs" :class="{ collapsed: !expanded && count > limit }" :style="{ '--limit': limit }">
    <MarkdownContent :html="html" />
    <button v-if="count > limit" type="button" class="btn btn-outline btn-small more" @click="expanded = !expanded">
      {{ expanded ? 'Show fewer' : `Show all ${count} publications` }}
    </button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import MarkdownContent from './MarkdownContent.vue'

// Renders the "## Publications" section of a profile: a Markdown list,
// one publication per line. Only the first few are shown until expanded.
const props = defineProps({
  html: { type: String, required: true },
  limit: { type: Number, default: 4 },
})

const expanded = ref(false)
const count = computed(() => (props.html.match(/<li[\s>]/g) || []).length)
</script>

<style scoped>
.pubs :deep(ul),
.pubs :deep(ol) {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--line);
}
.pubs :deep(li) {
  margin: 0;
  padding: 1rem 0;
  border-bottom: 1px solid var(--line);
}
.pubs :deep(li p) {
  margin: 0;
}
.pubs.collapsed :deep(li:nth-child(n + 5)) {
  display: none;
}
.more {
  margin-top: 1.5rem;
}
</style>
