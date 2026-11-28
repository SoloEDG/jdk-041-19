import { Vector } from 'matter-js';
import type { Point, Track } from '../../../shared/race';
import { clamp,gravelCondition } from '../../../shared/race';
import type { GravelCondition, SurfaceState } from '../../../shared/race';
import { project } from '../../track/lib/geometry';
import { surfaceState } from '../../surface/model/traction';
import { initialState } from './profiles';
import type { GravelProfile } from './profiles';

export const cellLength=6;
export const cellWidth=6;

export interface SegmentField {
 index:number;
 a:Point;
 b:Point;
 length:number;
 width:number;
 ux:number;
 uy:number;
 nx:number;
 ny:number;
 cols:number;
 rows:number;
 cellLength:number;
 cellWidth:number;
 /** Row-major loose-stone coverage, one value per cell. */
 cells:Float32Array;
}

export interface GravelField {
 track:Track;
 profile:GravelProfile;
 segments:(SegmentField|null)[];
 /** Bumped whenever cells change so views can redraw. */
 version:number;
}

/** Serialisable snapshot of one push event, used by replay. */
export interface Transfer { segment:number; cell:number; toSegment:number; toCell:number; amount:number }

export interface PushEvent {
 time:number;
 car:number;
 x:number;
 y:number;
 moved:number;
 transfers:Transfer[];
 gripBefore:number;
 gripAfter:number;
 coverageAfter:number;
 segment:number;
}

export interface Contact {
 x:number;
 y:number;
 /** Direction of travel in radians; used to work out which way stones are pushed. */
 heading:number;
 /** Optional multiplier, e.g. a heavier car pushes more. */
 force?:number;
}

export interface PushOptions { speed?:number; rate?:number }

export interface PushResult {
 moved:number;
 transfers:Transfer[];
 /** Minimum grip across this car's contacts before/after the push. */
 gripBefore:number;
 gripAfter:number;
 coverageAfter:number;
 conditionAfter:GravelCondition;
 segment:number;
 at:Point|null;
}

/** One car resolved in a shared tick. */
export interface TickCar { car:{ x:number; y:number; angle:number; speed:number }; id?:number; force?:number }

export function createSegmentField(track:Track,index:number):SegmentField|null {
 const a=track.marks[index],b=track.marks[(index+1)%track.marks.length];
 if(!a||!b||!track.gravel.includes(index))return null;
 const length=Vector.magnitude(Vector.sub(b,a));
 if(!Number.isFinite(length)||length<=0)return null;
 const ux=(b.x-a.x)/length,uy=(b.y-a.y)/length;
 const cols=Math.max(1,Math.ceil(length/cellLength));
 const rows=Math.max(1,Math.ceil(track.width*2/cellWidth));
 return {
  index,a,b,length,width:track.width,ux,uy,nx:-uy,ny:ux,
  cols,rows,cellLength:length/cols,cellWidth:track.width*2/rows,
  cells:new Float32Array(cols*rows),
 };
}

export function createField(track:Track,profile:GravelProfile):GravelField {
 const field:GravelField={track,profile,segments:track.marks.map((_,i)=>createSegmentField(track,i)),version:0};
 seedField(field,profile);
 return field;
}

/** Restore every cell to the selected pre-race stone state, wiping past pushes. */
export function seedField(field:GravelField,profile:GravelProfile) {
 field.profile=profile;
 for(const segment of field.segments) {
  if(!segment)continue;
  for(let row=0;row<segment.rows;row++) {
   const coverage=initialState(profile,row,segment.rows);
   segment.cells.fill(coverage,row*segment.cols,(row+1)*segment.cols);
  }
 }
 field.version++;
}

export function cellPoint(segment:SegmentField,col:number,row:number):Point {
 const along=(col+.5)*segment.cellLength;
 const lateral=-segment.width+(row+.5)*segment.cellWidth;
 return {
  x:segment.a.x+segment.ux*along+segment.nx*lateral,
  y:segment.a.y+segment.uy*along+segment.ny*lateral,
 };
}

export function sampleCoverage(segment:SegmentField,t:number,lateral:number) {
 const col=clamp(t*segment.cols-.5,0,segment.cols-1);
 const row=clamp((lateral+segment.width)/(segment.width*2)*segment.rows-.5,0,segment.rows-1);
 const c0=Math.floor(col),r0=Math.floor(row),c1=Math.min(segment.cols-1,c0+1),r1=Math.min(segment.rows-1,r0+1);
 const fc=col-c0,fr=row-r0;
 const at=(c:number,r:number)=>Math.max(0,segment.cells[r*segment.cols+c]);
 return at(c0,r0)*(1-fc)*(1-fr)+at(c1,r0)*fc*(1-fr)+at(c0,r1)*(1-fc)*fr+at(c1,r1)*fc*fr;
}

/** Read the road state that is physically present at this point, never a lap average. */
export function stateAtPoint(track:Track,field:GravelField|null,p:Point):SurfaceState {
 const hit=project(p,track);
 if(hit.distance>track.width)return surfaceState('grass');
 if(!track.gravel.includes(hit.index))return surfaceState('tarmac');
 const segment=field?.segments[hit.index];
 return surfaceState('gravel',segment?sampleCoverage(segment,hit.t,hit.lateral):1);
}

export function coverageAtPoint(track:Track,field:GravelField|null,p:Point) {
 const hit=project(p,track);
 if(hit.distance>track.width||!track.gravel.includes(hit.index))return null;
 const segment=field?.segments[hit.index];
 return {segment:hit.index,coverage:segment?sampleCoverage(segment,hit.t,hit.lateral):1};
}

/** The two tyre ruts of one car, in a stable order. */
export function carContacts(track:Track,car:{x:number;y:number;angle:number;speed:number},force=1):Contact[] {
 const offset=Math.min(8,track.width*.24);
 const nx=-Math.sin(car.angle),ny=Math.cos(car.angle);
 return [-1,1].map(side=>({x:car.x+nx*offset*side,y:car.y+ny*offset*side,heading:car.angle,force}));
}

interface CellRef { segment:SegmentField; col:number; row:number }

function cellAt(segment:SegmentField,col:number,row:number):CellRef|null {
 if(col<0||row<0||col>=segment.cols||row>=segment.rows)return null;
 return {segment,col,row};
}

function advance(field:GravelField,cell:CellRef,direction:number):CellRef|null {
 const col=cell.col+direction;
 if(col>=0&&col<cell.segment.cols)return cellAt(cell.segment,col,cell.row);
 const total=field.segments.length;
 const index=(cell.segment.index+direction+total)%total;
 const segment=field.segments[index];
 if(!segment)return null;
 return cellAt(segment,direction>0?0:segment.cols-1,Math.min(cell.row,segment.rows-1));
}

/**
 * Push stones for every contact in this tick.
 *
 * Contacts are resolved one after the other against the *live* grid. Two cars
 * (or two adjacent ruts) crossing the same cell in the same frame therefore
 * cannot both move the pre-tick amount: whoever is second already sees less
 * stone. Every transfer debits its source and credits its destination, so
 * material is conserved instead of duplicated.
 */
export function pushContacts(track:Track,field:GravelField,contacts:Contact[],options:PushOptions={}):PushResult {
 const speed=Math.max(0,options.speed??0);
 // Stones shift gradually; an idle car does not plough them.
 const rate=options.rate??(speed<.05?0:clamp(.02+.045*Math.min(speed,4),0,.22));
 const transfers:Transfer[]=[];
 let gripBefore=1,gripAfter=1;
 let coverageAfter=0,moved=0,touched=0,segmentHit=0;
 let at:Point|null=null;
 for(const contact of contacts) {
  const hit=project(contact,track);
  if(hit.distance>track.width||!track.gravel.includes(hit.index))continue;
  const segment=field.segments[hit.index];
  if(!segment)continue;
  const row=clamp(Math.floor((hit.lateral+segment.width)/segment.cellWidth),0,segment.rows-1);
  const col=clamp(Math.floor(hit.t*segment.cols),0,segment.cols-1);
  const source=cellAt(segment,col,row);
  if(!source)continue;
  const before=sampleCoverage(segment,hit.t,hit.lateral);
  gripBefore=Math.min(gripBefore,surfaceState('gravel',before).grip);
  touched++;
  const available=segment.cells[row*segment.cols+col];
  if(available>1e-6) {
   // A rolling tyre throws loose stone backwards, leaving a windrow behind and
   // a swept contact patch in front of it. A later pass over the same line
   // therefore meets the fresh, looser windrow first and the swept ground second.
   const direction=Math.cos(contact.heading-Math.atan2(segment.uy,segment.ux))>=0?-1:1;
   const forward=advance(field,source,direction);
   const sideways=cellAt(segment,col,row+(hit.lateral>=0?1:-1));
   let forwardShare=forward?.4:0,sideShare=sideways?.6:0;
   if(!forward)forwardShare=0;
   if(!sideways)sideShare=0;
   const sum=forwardShare+sideShare;
   if(sum>0){forwardShare/=sum;sideShare/=sum;}
   const budget=available*clamp(rate*(contact.force??1),0,.9);
   const shift=(target:CellRef|null,share:number)=>{
    if(!target||share<=0)return;
    const fromCell=source.row*segment.cols+source.col;
    const toCell=target.row*target.segment.cols+target.col;
    if(target.segment===segment&&toCell===fromCell)return;
    const amount=budget*share;
    if(amount<=1e-9)return;
    // `budget` is capped by the stones actually present, so this never goes
    // negative live. Replay applies the same fixed transfers, which keeps the
    // final grid independent of the order disturbances are replayed in.
    segment.cells[fromCell]-=amount;
    target.segment.cells[toCell]+=amount;
    transfers.push({segment:segment.index,cell:fromCell,toSegment:target.segment.index,toCell,amount});
    moved+=amount;
    segmentHit=segment.index;
    at=cellPoint(segment,source.col,source.row);
   };
   // Front of the contact patch gets most of the stone; the rest builds a side windrow.
   shift(forward,forwardShare);
   shift(sideways,sideShare);
  }
  const after=sampleCoverage(segment,hit.t,hit.lateral);
  coverageAfter+=after;
  gripAfter=Math.min(gripAfter,surfaceState('gravel',after).grip);
 }
 if(moved>1e-9)field.version++;
 const coverage=touched?coverageAfter/touched:0;
 return {
  moved,transfers,
  gripBefore:touched?gripBefore:0,
  gripAfter:touched?gripAfter:0,
  coverageAfter:coverage,
  conditionAfter:gravelCondition(coverage),
  segment:segmentHit,
  at,
 };
}

/**
 * Resolve several cars in one frame. Each car is pushed in order against the
 * grid left by the previous car, so the second car's contact patch sees what is
 * actually there after the first one passed; the pre-tick amounts are never
 * reused. Events are recorded per car for replay.
 */
export function pushTick(track:Track,field:GravelField,cars:TickCar[],time=0,options:Omit<PushOptions,'speed'>={}) {
 const results:PushResult[]=[];
 const events:PushEvent[]=[];
 for(const item of cars) {
  const result=pushContacts(track,field,carContacts(track,item.car,item.force??1),{...options,speed:item.car.speed});
  results.push(result);
  if(result.moved>1e-6&&result.at) {
   events.push({
    time,car:item.id??0,x:result.at.x,y:result.at.y,moved:result.moved,transfers:result.transfers,
    gripBefore:result.gripBefore,gripAfter:result.gripAfter,coverageAfter:result.coverageAfter,segment:result.segment,
   });
  }
 }
 return {results,events};
}

