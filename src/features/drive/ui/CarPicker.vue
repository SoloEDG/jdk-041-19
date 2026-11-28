<script setup lang="ts">
import { cars } from '../model/cars';
import type { CarKind } from '../model/cars';
defineProps<{ value:CarKind; disabled?:boolean }>();
defineEmits<{ select:[CarKind] }>();
</script>
<template>
 <label>车辆
  <select :value="value" :disabled="disabled" data-testid="car-picker"
   @change="$emit('select',($event.target as HTMLSelectElement).value as CarKind)">
   <option v-for="car in cars" :key="car.id" :value="car.id" :title="car.note">{{car.name}}</option>
  </select>
 </label>
</template>
<style scoped>label{display:flex;align-items:center;gap:7px;}</style>
