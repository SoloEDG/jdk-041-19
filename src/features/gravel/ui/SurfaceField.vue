<script setup lang="ts">
import { computed } from 'vue';
import type { Track } from '../../../shared/race';
import { gravelCondition } from '../../../shared/race';
import type { GravelField, Transfer } from '../model/field';
import { cellPoint } from '../model/field';

const props=defineProps<{ field:GravelField; highlight?:string[]; transfers?:Transfer[]; revision?:number }>();
const lit=computed(()=>new Set(props.highlight??[]));
const arrows=computed(()=>{
 const field=props.field;
 const points=[];
 for(const transfer of props.transfers??[]) {
  const from=field.segments[transfer.segment];
  const to=field.segments[transfer.toSegment];
  if(!from||!to)continue;
  const a=cellPoint(from,transfer.cell%from.cols,Math.floor(transfer.cell/from.cols));
  const b=cellPoint(to,transfer.toCell%to.cols,Math.floor(transfer.toCell/to.cols));
  points.push({a,b,key:transfer.segment+':'+transfer.cell+'>'+transfer.toSegment+':'+transfer.toCell});
 }
 return points;
});
const cells=computed(()=>{
 const field=props.field;
 // Reading revision/version keeps the render in sync after in-place pushes.
 void props.revision;
 void field.version;
 return field.segments.flatMap(segment=>{
  if(!segment)return [];
  const points=[];
  for(let row=0;row<segment.rows;row++) {
   for(let col=0;col<segment.cols;col++) {
    const key=segment.index+':'+(row*segment.cols+col);
    const coverage=segment.cells[row*segment.cols+col];
    const {x,y}=cellPoint(segment,col,row);
    points.push({key,x,y,coverage,condition:gravelCondition(coverage),lit:lit.value.has(key)});
   }
  }
  return points;
 });
});
</script>
<template>
<g class="stones" aria-hidden="true" data-testid="gravel-field" :data-cells="cells.length">
 <line v-for="arrow in arrows" :key="'a'+arrow.key" :x1="arrow.a.x" :y1="arrow.a.y" :x2="arrow.b.x" :y2="arrow.b.y"
  stroke="#ffe3a8" stroke-width="1.4" opacity=".85" stroke-linecap="round"/>
 <circle v-for="arrow in arrows" :key="'c'+arrow.key" :cx="arrow.b.x" :cy="arrow.b.y" r="2.2" fill="#ffe3a8"/>
 <rect v-for="cell in cells" :key="cell.key" :x="cell.x-3" :y="cell.y-3" width="6" height="6" rx="1.5"
  :fill="cell.lit?'#ffe3a8':cell.condition==='loose'?'#d9b083':cell.condition==='swept'?'#5c4a3f':'#a3826a'"
  :stroke="cell.lit?'#fff2c8':'none'" :stroke-width="cell.lit?1:0"
  :opacity="cell.lit?1:cell.condition==='swept'?.32:Math.min(.85,.25+cell.coverage*.35)"/>
</g>
</template>
