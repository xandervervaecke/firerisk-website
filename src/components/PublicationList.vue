<template>
  <div class="pubs">
    <ol class="pub-list">
      <li v-for="(p, i) in shown" :key="`${p.doi || p.title}-${i}`" class="pub">
        <span class="year mono">{{ p.year || 'n.d.' }}</span>
        <div class="body">
          <a v-if="p.url" :href="p.url" target="_blank" rel="noopener noreferrer" class="title">
            {{ p.title }} <Icon name="external" :size="13" />
          </a>
          <p v-else class="title">{{ p.title }}</p>
          <p v-if="p.authors.length" class="authors">{{ authorLine(p.authors) }}</p>
          <p class="meta">
            <em v-if="p.venue">{{ p.venue }}</em>
            <span v-if="p.type" class="type mono">{{ p.type }}</span>
          </p>
        </div>
      </li>
    </ol>

    <button v-if="items.length > limit" type="button" class="btn btn-outline more" @click="expanded = !expanded">
      {{ expanded ? 'Show fewer' : `Show all ${items.length} publications` }}
    </button>

    <p class="source">
      Loaded automatically from
      <a :href="`https://orcid.org/${orcid}`" target="_blank" rel="noopener noreferrer">ORCID</a>
      <template v-if="updated">, updated {{ formatDate(updated) }}</template>.
    </p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { formatDate } from '@/composables/utils'
import Icon from './Icon.vue'

const props = defineProps({
  items: { type: Array, required: true },
  orcid: { type: String, required: true },
  updated: { type: String, default: '' },
  limit: { type: Number, default: 4 },
})

const expanded = ref(false)
const shown = computed(() => (expanded.value ? props.items : props.items.slice(0, props.limit)))
const authorLine = (list) => (list.length > 6 ? `${list.slice(0, 6).join(', ')} et al.` : list.join(', '))
</script>

<style scoped>
.pub-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--line);
}
.pub {
  display: grid;
  grid-template-columns: 3.4rem 1fr;
  gap: 1rem;
  padding: 1.1rem 0;
  border-bottom: 1px solid var(--line);
}
.year {
  padding-top: 0.2rem;
  font-size: 0.8rem;
  color: var(--fire-ink);
}
.body > * {
  margin: 0;
}
.title {
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: -0.01em;
  color: var(--ink);
}
a.title .icon {
  display: inline;
  vertical-align: -1px;
  color: var(--ink-soft);
}
a.title:hover {
  color: var(--forest);
}
.authors {
  margin-top: 0.3rem !important;
  font-size: 0.9rem;
  color: var(--ink-muted);
}
.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.8rem;
  margin-top: 0.35rem !important;
  font-size: 0.9rem;
  color: var(--ink-muted);
}
.type {
  font-size: 0.66rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-soft);
}
.more {
  margin-top: 1.5rem;
}
.source {
  margin: 1.25rem 0 0;
  font-size: 0.82rem;
  color: var(--ink-soft);
}
.source a {
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
