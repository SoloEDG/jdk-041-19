import { clamp,gravelCondition } from '../../../shared/race';
import type { GravelCondition, Surface, SurfaceState } from '../../../shared/race';
export const traction:Record<Surface,{name:string; grip:number; limit:number; drag:number}>={
 tarmac:{name:'柏油',grip:1,limit:4.8,drag:.982},
 gravel:{name:'碎石',grip:.68,limit:3.4,drag:.968},
 grass:{name:'草地',grip:.41,limit:1.8,drag:.925},
};
export const conditionName:Record<GravelCondition,string>={
 gravel:'碎石',
 loose:'浮石层',
 swept:'扫净路面',
};
/** Grip gets worse as stones pile up and better once the tyre has swept the road clean. */
export function gravelGrip(coverage:number) {
 const c=Math.max(0,coverage);
 return clamp(.83-.15*Math.min(c,1)-.3*Math.max(0,c-1),.3,.84);
}
/** Full physical response for a road cell, based on the stones currently there. */
export function surfaceState(kind:Surface,coverage=0):SurfaceState {
 if(kind!=='gravel') {
  const base=traction[kind];
  return {...base,kind,condition:null,coverage:0};
 }
 const c=Math.max(0,coverage);
 return {
  kind,
  condition:gravelCondition(c),
  grip:gravelGrip(c),
  limit:clamp(4.2-.8*Math.min(c,1)-.65*Math.max(0,c-1),2.2,4.2),
  drag:clamp(.977-.009*Math.min(c,1)-.005*Math.max(0,c-1),.94,.977),
  coverage:c,
 };
}
