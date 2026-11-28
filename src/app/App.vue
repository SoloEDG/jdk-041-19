<script setup lang="ts">
import { Flag,TimerReset } from 'lucide-vue-next';
import { Circuit,TrackPicker } from '../features/track';
import { DrivePad,CarPicker } from '../features/drive';
import { SurfaceReadout } from '../features/surface';
import { RaceClock } from '../features/timing';
import { GhostToggle } from '../features/ghost';
import { SurfaceField,GravelProfilePicker,GravelReplay } from '../features/gravel';
import { useRace } from './session';
const {index,track,controls,car,next,elapsed,racing,status,best,shown,surface,ghost,summary,
 profile,carKind,viewField,viewRevision,replayHighlight,replayTransfers,events,replayOpen,replayStep,
 start,reset,chooseProfile,chooseCar,selectReplay,seekReplay}=useRace();
</script>
<template>
<header><h1><Flag :size="22"/>砾线拉力</h1>
 <div class="pick"><TrackPicker :index="index" @select="reset"/>
  <GravelProfilePicker :value="profile" :disabled="racing" @select="chooseProfile"/>
  <CarPicker :value="carKind" :disabled="racing" @select="chooseCar"/>
 </div>
</header>
<main>
 <RaceClock :elapsed="elapsed" :next="next" :count="track.marks.length-1" :best="best?.time??null" :status="status"/>
 <Circuit :track="track" :car="car" :ghost="ghost" :next="next">
  <SurfaceField :field="viewField" :highlight="replayHighlight" :transfers="replayTransfers" :revision="viewRevision"/>
 </Circuit>
 <div class="tools"><SurfaceReadout :surface="surface"/><b data-testid="speed">{{Math.round(car.speed*26)}} km/h</b>
  <span v-if="summary" class="settle" data-testid="settlement">结算抓地 {{Math.round(summary.grip*100)}}% · 最低 {{Math.round(summary.worst*100)}}%</span></div>
 <GravelReplay :track="track" :events="events" :step="replayStep" :open="replayOpen" :disabled="racing||!events.length"
  @update:step="seekReplay" @update:open="selectReplay"/>
 <div class="controls"><DrivePad @key="controls.set"/><GhostToggle :available="!!best" :active="shown" @toggle="shown=!shown"/>
  <button @click="start"><TimerReset :size="16"/>{{racing?'重赛':'开始'}}</button></div>
</main>
</template>
