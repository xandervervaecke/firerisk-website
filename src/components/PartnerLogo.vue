<template>
  <img v-if="src" class="partner-logo" :src="asset(src)" :alt="alt" :style="{ height: `${height}px` }" loading="lazy" decoding="async" />
</template>

<script setup>
import { asset } from '@/composables/utils'

// Small institution / funder logo. Renders nothing when no logo is set.
defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  height: { type: [Number, String], default: 24 },
})
</script>

<style scoped>
.partner-logo {
  display: block;
  width: auto;
  max-width: 100%;
  flex-shrink: 0;
  object-fit: contain;
}
</style>
