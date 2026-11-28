import { computed,onMounted,onUnmounted,ref,shallowRef } from 'vue';
import type { Car, Run, Sample, SurfaceState } from '../shared/race';
import { tracks,spawn } from '../features/track';
import { drive,useControls,carInfo } from '../features/drive';
import type { CarKind } from '../features/drive';
import { surfaceStateAt } from '../features/surface';
import { hitGate,maxDuration,sampleInterval } from '../features/timing';
import { ghostAt,readBest,storeBest } from '../features/ghost';
import { createEventRecorder,createField,pushTick,replayFrame,gravelProfiles } from '../features/gravel';
import type { GravelField,GravelProfile,PushEvent } from '../features/gravel';

export function useRace() {
 const index=ref(0),track=computed(()=>tracks[index.value]),controls=useControls();
 const car=shallowRef(spawn(track.value)),next=ref(1),elapsed=ref(0),racing=ref(false),status=ref('');
 const best=shallowRef<Run|null>(readBest(track.value.id)),shown=ref(true),settled=shallowRef<Run|null>(null);
 const profile=ref<GravelProfile>('fresh'),carKind=ref<CarKind>('light');
 const field=shallowRef<GravelField>(createField(track.value,profile.value));
 const events=ref<PushEvent[]>([]);
 const paint=ref(0),replayOpen=ref(false),replayStep=ref(0);
 const surface=computed<SurfaceState>(()=>surfaceStateAt(track.value,car.value,field.value));
 const ghost=computed<Car|null>(()=>shown.value&&elapsed.value>0?ghostAt(best.value,elapsed.value):null);
 /** When replay is open the drawn stone field is rebuilt from the chosen disturbance. */
 const replay=computed(()=>replayOpen.value&&events.value.length?
  replayFrame(track.value,profile.value,events.value,replayStep.value):null);
 const viewField=computed(()=>replay.value?.field??field.value);
 const viewRevision=computed(()=>replay.value?replay.value.step+1:paint.value);
 /** Settlement always reports the road this run actually used, not the best lap's. */
 const summary=computed(()=>settled.value&&settled.value.actualGrip!==undefined?
  {grip:settled.value.actualGrip,worst:settled.value.worstGrip??settled.value.actualGrip,time:settled.value.time}:null);
 let samples:Sample[]=[], request=0,last=0,painted=0;
 let gripTime=0,driveTime=0,minGrip=1;
 const recorder=createEventRecorder();

 function collect(pushed:PushEvent[],time:number) {
  const sealed=recorder.push(pushed,time);
  if(!sealed.length)return;
  events.value.push(...sealed);
 }

 function flush() {
  const sealed=recorder.flush();
  if(!sealed.length)return;
  events.value.push(...sealed);
 }

 function reset(i=index.value) {
  index.value=i;car.value=spawn(track.value);next.value=1;elapsed.value=0;racing.value=false;
  status.value='';samples=[];controls.reset();best.value=readBest(track.value.id);
  // Re-seeding is what stops last lap's real stone displacement from haunting a restart.
  field.value=createField(track.value,profile.value);
  events.value=[];replayOpen.value=false;replayStep.value=0;paint.value++;
  settled.value=null;gripTime=0;driveTime=0;minGrip=1;recorder.reset();last=0;
 }
 function start() {
  reset();
  racing.value=true;
  samples=[{...car.value,time:0,grip:surface.value.grip,coverage:surface.value.coverage}];
 }
 function chooseProfile(id:GravelProfile) {
  if(racing.value||id===profile.value)return;
  profile.value=id;field.value=createField(track.value,id);paint.value++;
  events.value=[];replayOpen.value=false;replayStep.value=0;
 }
 function chooseCar(id:CarKind) {
  if(racing.value||id===carKind.value)return;
  carKind.value=id;reset();
 }
 function selectReplay(open:boolean) {
  if(racing.value)return;
  replayOpen.value=open;
  if(open&&events.value.length)replayStep.value=Math.min(Math.max(1,replayStep.value),events.value.length);
 }
 function seekReplay(step:number) {if(racing.value)return;replayStep.value=Math.max(0,Math.min(events.value.length,step));}

 function tick(now:number) {
  const delta=last?Math.min(40,now-last):0;last=now;
  if(racing.value&&delta) {
   const before=car.value;
   // A visible ghost is a second car on the same tick: it disturbs the stones first,
   // then the player's ruts are resolved against the grid the ghost actually left.
   const ghostCar=ghost.value;
   if(ghostCar) {
    const {events:pushed,results}=pushTick(track.value,field.value,[{car:ghostCar,id:1,force:.85}],elapsed.value);
    collect(pushed,elapsed.value);
    if(results.some(result=>result.moved>1e-6)&&now-painted>80){painted=now;paint.value++;}
   }
   const ground=surfaceStateAt(track.value,before,field.value);
   car.value=drive(before,controls.state,ground,delta/16.667);
   const force=carInfo(carKind.value).push;
   const {events:pushed,results}=pushTick(track.value,field.value,[{car:car.value,id:0,force}],elapsed.value);
   collect(pushed,elapsed.value);
   if(results.some(result=>result.moved>1e-6)&&now-painted>80){painted=now;paint.value++;}
   elapsed.value+=delta;
   gripTime+=ground.grip*delta;driveTime+=delta;minGrip=Math.min(minGrip,ground.grip);
   if(elapsed.value-samples.at(-1)!.time>=sampleInterval)samples.push({...car.value,time:elapsed.value,grip:ground.grip,coverage:ground.coverage});
   if(hitGate(before,car.value,track.value,next.value)) {
    if(next.value===0) {
     flush();
     const actualGrip=driveTime?gripTime/driveTime:surface.value.grip;
     const run:Run={time:elapsed.value,samples:[...samples,{...car.value,time:elapsed.value,grip:surface.value.grip,coverage:surface.value.coverage}],actualGrip,worstGrip:minGrip};
     status.value='完赛';settled.value=run;
     if(!best.value||run.time<best.value.time) {
      best.value=run;status.value=storeBest(track.value.id,run)?'新的个人最佳':'个人最佳未能保存';
     }
     racing.value=false;
    } else next.value=(next.value+1)%track.value.marks.length;
   }
   if(elapsed.value>maxDuration&&racing.value){flush();racing.value=false;status.value='计时结束';}
  }
  request=requestAnimationFrame(tick);
 }
 onMounted(()=>{request=requestAnimationFrame(tick);});
 onUnmounted(()=>cancelAnimationFrame(request));
 const replayTransfers=computed(()=>replay.value?.event?.transfers??[]);
 const replayHighlight=computed(()=>{
  const event=replay.value?.event;
  if(!event)return [] as string[];
  const keys=new Set<string>();
  for(const transfer of event.transfers) {
   keys.add(transfer.segment+':'+transfer.cell);
   keys.add(transfer.toSegment+':'+transfer.toCell);
  }
  return [...keys];
 });
 return {
  index,track,controls,car,next,elapsed,racing,status,best,shown,surface,ghost,summary,
  profile,carKind,field,viewField,viewRevision,events,replayOpen,replayStep,replay,replayHighlight,replayTransfers,
  start,reset,chooseProfile,chooseCar,selectReplay,seekReplay,
  gravelProfiles,
 };
}
