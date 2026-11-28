import type { Track } from '../../../shared/race';
import type { GravelField, PushEvent, Transfer } from './field';
import { createField } from './field';
import type { GravelProfile } from './profiles';

export interface ReplayFrame {
 field:GravelField;
 event:PushEvent|null;
 /** 1-based label, 0 when only the pre-race state is shown. */
 step:number;
 total:number;
 transfers:Transfer[];
}

/** Rebuild the field from the selected pre-race state, then replay pushes up to `step`. */
export function replayFrame(track:Track,profile:GravelProfile,events:PushEvent[],step:number):ReplayFrame {
 const field=createField(track,profile);
 const limited=Math.max(0,Math.min(step,events.length));
 for(let i=0;i<limited;i++)applyEvent(field,events[i]);
 const event=limited>0?events[limited-1]:null;
 return {field,event,step:limited,total:events.length,transfers:event?.transfers??[]};
}

function applyEvent(field:GravelField,event:PushEvent) {
 for(const transfer of event.transfers) {
  const from=field.segments[transfer.segment];
  const to=field.segments[transfer.toSegment];
  if(!from||!to)continue;
  from.cells[transfer.cell]-=transfer.amount;
  to.cells[transfer.toCell]+=transfer.amount;
 }
 field.version++;
}

