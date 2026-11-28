export interface Point { x:number; y:number }
export interface Track { id:string; name:string; marks:Point[]; width:number; gravel:number[] }
export interface Car extends Point { angle:number; speed:number }
export interface Sample extends Car { time:number; /** Grip actually under the car when sampled (0..1). */ grip?:number; /** Loose-stone coverage actually under the car. */ coverage?:number }
export interface Run {
 time:number;
 samples:Sample[];
 /** Time-weighted grip actually available during the run (0..1). */
 actualGrip?:number;
 /** Worst grip the car actually met during the run. */
 worstGrip?:number;
}
export type Surface = 'tarmac'|'gravel'|'grass';
export type GravelCondition = 'gravel'|'loose'|'swept';
export interface SurfaceState {
 kind:Surface;
 /** Gravel only: what the tyre is currently rolling over. */
 condition:GravelCondition|null;
 grip:number;
 limit:number;
 drag:number;
 /** Loose-stone coverage. 0 = swept clean, 1 = freshly laid, >1 = windrow. */
 coverage:number;
}
export interface Controls { throttle:boolean; brake:boolean; left:boolean; right:boolean }

/** Coverage thresholds shared by the field, the physics and the readout. */
export const looseCoverage=1.18;
export const sweptCoverage=.35;
export const gravelCondition=(coverage:number):GravelCondition=>
 coverage>=looseCoverage?'loose':coverage<=sweptCoverage?'swept':'gravel';
export const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
