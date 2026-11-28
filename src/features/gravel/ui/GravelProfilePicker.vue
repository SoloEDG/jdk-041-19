<script setup lang="ts">
import { gravelProfiles } from '../model/profiles';
import type { GravelProfile } from '../model/profiles';
defineProps<{ value:GravelProfile; disabled?:boolean }>();
defineEmits<{ select:[GravelProfile] }>();
</script>
<template>
 <label>赛前石况
  <select :value="value" :disabled="disabled" data-testid="gravel-profile"
   @change="$emit('select',($event.target as HTMLSelectElement).value as GravelProfile)">
   <option v-for="profile in gravelProfiles" :key="profile.id" :value="profile.id" :title="profile.note">{{profile.name}}</option>
  </select>
 </label>
</template>
<style scoped>label{display:flex;align-items:center;gap:7px;}</style>
