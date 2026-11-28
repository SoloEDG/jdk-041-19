<script setup lang="ts">
import type { SurfaceState } from '../../../shared/race';
import { conditionName,traction } from '../model/traction';
defineProps<{ surface:SurfaceState }>();
</script>
<template><div class="surface" data-testid="surface-readout">
 <span>路面 <strong data-testid="surface">{{surface.condition?conditionName[surface.condition]:traction[surface.kind].name}}</strong></span>
 <span>抓地 <b data-testid="surface-grip">{{Math.round(surface.grip*100)}}%</b></span>
 <span v-if="surface.condition!==null" class="depth">浮石 <b data-testid="surface-coverage">{{Math.round(surface.coverage*100)}}%</b></span>
</div></template>
<style scoped>.surface{font-size:13px;color:#b4d8c9;display:flex;gap:10px;flex-wrap:wrap;align-items:center;}strong{color:#f0d1a0;}.depth b{color:#f0d1a0;}</style>
