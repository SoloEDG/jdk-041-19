export type GravelProfile = 'fresh'|'worn'|'cleared';

export interface GravelProfileInfo {
 id:GravelProfile;
 name:string;
 note:string;
}

export const gravelProfiles:GravelProfileInfo[]=[
 {id:'fresh',name:'新铺碎石',note:'均匀浮石，第一遍最容易被推开'},
 {id:'worn',name:'压实旧路',note:'石层已被压薄，抓地略好'},
 {id:'cleared',name:'清扫路面',note:'路心已扫净，两侧留有石埂'},
];

export const isGravelProfile=(value:string):value is GravelProfile=>
 gravelProfiles.some(profile=>profile.id===value);

/**
 * Pre-race stone coverage for one field cell.
 * Coverage 1 is a freshly laid road; values above 1.25 are loose windrows and
 * values below .12 are swept clean. `cleared` keeps windrows only at the edges.
 */
export function initialState(profile:GravelProfile,row:number,rows:number):number {
 if(profile==='worn')return .55;
 if(profile==='cleared') {
  if(row===0||row===rows-1)return 1.45;
  if(row===1||row===rows-2)return .24;
  return .06;
 }
 return 1;
}
