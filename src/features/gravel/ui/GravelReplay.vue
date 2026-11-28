<script setup lang="ts">
import { computed } from 'vue';
import { ChevronLeft,ChevronRight,Rewind } from 'lucide-vue-next';
import type { Track } from '../../../shared/race';
import { conditionName,surfaceState } from '../../surface/model/traction';
import { eventLabel } from '../model/events';
import type { PushEvent } from '../model/field';

const props=defineProps<{ track:Track; events:PushEvent[]; step:number; open:boolean; disabled?:boolean }>();
const emit=defineEmits<{ 'update:step':[number]; 'update:open':[boolean] }>();
const current=computed(()=>props.step>0?props.events[props.step-1]??null:null);
const state=computed(()=>current.value?surfaceState('gravel',current.value.coverageAfter):null);
const clamp=(value:number)=>Math.max(0,Math.min(props.events.length,value));
function seek(value:number) { emit('update:step',clamp(value)); }
</script>
<template>
 <section class="replay" aria-label="碎石回放" data-testid="gravel-replay">
  <button type="button" class="head" :aria-expanded="open" :disabled="disabled" @click="$emit('update:open',!open)">
   <Rewind :size="15"/>碎石回放<span class="count">{{step}} / {{events.length}}</span>
  </button>
  <div v-if="open" class="body">
   <input type="range" min="0" :max="events.length" :value="step" data-testid="gravel-replay-range"
    aria-label="选择扰动" @input="seek(Number(($event.target as HTMLInputElement).value))"/>
   <div class="bar">
    <button type="button" aria-label="上一次扰动" :disabled="step<=0" @click="seek(step-1)"><ChevronLeft :size="15"/></button>
    <button type="button" aria-label="下一次扰动" :disabled="step>=events.length" @click="seek(step+1)"><ChevronRight :size="15"/></button>
    <small data-testid="gravel-replay-label">{{current?eventLabel(current):'赛前状态'}}</small>
   </div>
   <p v-if="state" class="after" data-testid="gravel-replay-state">
    扰动处抓地 <b>{{Math.round(current!.gripAfter*100)}}%</b> · {{state.condition?conditionName[state.condition]:''}} · 浮石 {{Math.round(state.coverage*100)}}%
    <span> · 扰动前 {{Math.round(current!.gripBefore*100)}}%</span>
   </p>
   <p v-else class="after">查看赛前石况。选择一次扰动即可追踪这批碎石的去向与实际抓地。</p>
  </div>
 </section>
</template>
<style scoped>.replay{border:1px solid #4e7770;border-radius:6px;padding:6px;background:#1e3937;font-size:13px;}.head{width:100%;justify-content:flex-start;background:none;border:0;}.count{margin-left:auto;color:#ffd098;font-variant-numeric:tabular-nums;}.body{display:grid;gap:7px;margin-top:6px;}input[type=range]{width:100%;accent-color:#ffb27e;}.bar{display:flex;align-items:center;gap:5px;}.bar small{color:#b4d8c9;}.after{margin:0;color:#d8e8df;line-height:1.45;}.after b{color:#ffd098;}</style>
