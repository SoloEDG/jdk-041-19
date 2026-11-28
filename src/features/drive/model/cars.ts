export type CarKind = 'light'|'heavy';

export interface CarInfo {
 id:CarKind;
 name:string;
 note:string;
 /** How much loose stone this car's tyres throw when they pass. */
 push:number;
}

export const cars:CarInfo[]=[
 {id:'light',name:'轻量车',note:'窄胎，推石少，更容易贴着石埂走',push:1},
 {id:'heavy',name:'重型车',note:'宽胎，一次能把石埂整条推走',push:1.9},
];

export const isCarKind=(value:string):value is CarKind=>cars.some(car=>car.id===value);
export const carInfo=(kind:CarKind):CarInfo=>cars.find(car=>car.id===kind)??cars[0];
