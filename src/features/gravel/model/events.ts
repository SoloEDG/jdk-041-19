import type { PushEvent } from './field';

export interface EventRecorder {
 /** Feed this frame's pushes; returns the disturbances that are now complete. */
 push(events:PushEvent[],time:number):PushEvent[];
 /** Close every open bucket, e.g. when the run ends. */
 flush():PushEvent[];
 reset():void;
}

interface Bucket {
 time:number;
 car:number;
 transfers:PushEvent['transfers'];
 moved:number;
 gripBefore:number;
 gripAfter:number;
 coverageAfter:number;
 weight:number;
 x:number;
 y:number;
 segment:number;
}

function seal(bucket:Bucket):PushEvent {
 const weight=Math.max(bucket.weight,1e-9);
 return {
  time:bucket.time,car:bucket.car,x:bucket.x,y:bucket.y,moved:bucket.moved,
  transfers:bucket.transfers,
  gripBefore:bucket.gripBefore/weight,
  gripAfter:bucket.gripAfter/weight,
  coverageAfter:bucket.coverageAfter/weight,
  segment:bucket.segment,
 };
}

/**
 * Group pushes into short chronological buckets so replay works on
 * "disturbances" rather than animation frames.
 *
 * One bucket spans all cars and is appended strictly in push order, so every
 * selected bucket is a real time prefix of the live grid. Two cars crossing the
 * same cell in the same frame stay inside the same bucket and replay in the
 * same order; neither is ever reconstructed from the other's pre-tick amount.
 */
export function createEventRecorder(gap=120):EventRecorder {
 let bucket:Bucket|null=null;
 const drain=(time:number,force=false):PushEvent[]=>{
  if(!bucket)return [];
  if(!force&&time-bucket.time<gap)return [];
  const sealed=bucket.moved>1e-9?[seal(bucket)]:[];
  bucket=null;
  return sealed;
 };
 return {
  push(events,time) {
   const sealed=drain(time);
   for(const event of events) {
    if(!bucket)bucket={time:event.time,car:event.car,transfers:[],moved:0,gripBefore:0,gripAfter:0,coverageAfter:0,weight:0,x:0,y:0,segment:0};
    bucket.transfers.push(...event.transfers);
    bucket.moved+=event.moved;
    bucket.gripBefore+=event.gripBefore*event.moved;
    bucket.gripAfter+=event.gripAfter*event.moved;
    bucket.coverageAfter+=event.coverageAfter*event.moved;
    bucket.weight+=event.moved;
    bucket.x=event.x;bucket.y=event.y;bucket.segment=event.segment;
   }
   return sealed;
  },
  flush() {return drain(Infinity,true);},
  reset() {bucket=null;},
 };
}

/** Event label used by replay: time, who pushed, how much stone moved. */
export function eventLabel(event:PushEvent) {
 const seconds=(event.time/1000).toFixed(2).padStart(5,'0');
 return '扰动 '+seconds+'s · 推移 '+event.moved.toFixed(2)+' 石量';
}
