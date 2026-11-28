import { Vector } from 'matter-js';
import type { Point, Track } from '../../../shared/race';
export const segments = (track:Track) => track.marks.map((a,i)=>({a,b:track.marks[(i+1)%track.marks.length],i}));
export interface Projection { index:number; t:number; distance:number; lateral:number; length:number }
/**
 * Project a world point on the nearest road segment. `t` is clamped to the
 * segment, while `lateral` keeps its sign so tyres can tell which rut they use.
 */
export function project(point:Point, track:Track):Projection {
 let best:Projection={index:0,t:0,distance:Infinity,lateral:0,length:1};
 for(const {a,b,i} of segments(track)) {
  const delta=Vector.sub(b,a);
  const length=Vector.magnitude(delta)||1;
  const t=Math.max(0,Math.min(1,Vector.dot(Vector.sub(point,a),delta)/Math.max(1e-6,Vector.dot(delta,delta))));
  const nearest=Vector.add(a,Vector.mult(delta,t));
  const distance=Vector.magnitude(Vector.sub(point,nearest));
  if(distance<best.distance)best={index:i,t,distance,lateral:Vector.cross(delta,Vector.sub(point,a))/length,length};
 }
 return best;
}
export function closest(point:Point, track:Track) {
 const {index,distance}=project(point,track);
 return {index,distance};
}

