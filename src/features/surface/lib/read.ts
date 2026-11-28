import type { Point, Surface, SurfaceState, Track } from '../../../shared/race';
import { project } from '../../track/lib/geometry';
import { stateAtPoint } from '../../gravel/model/field';
import type { GravelField } from '../../gravel/model/field';

/** Static road classification, ignoring stones moved during the lap. */
export function surfaceAt(track:Track,p:Point):Surface {
 const {index,distance}=project(p,track);
 if(distance>track.width)return 'grass';
 return track.gravel.includes(index)?'gravel':'tarmac';
}

/** Physical state under the car, including stones this lap has already moved. */
export function surfaceStateAt(track:Track,p:Point,field:GravelField|null=null):SurfaceState {
 return stateAtPoint(track,field,p);
}
