import { footprints } from '../data/jerusalem-2026.js';
import { viaSegments } from '../data/via-dolorosa-route.js';
import { planMarketBays } from './jaffa-market.js';
import { pointsFrom } from './site-plan.js';
export const viaMappedBlocks=footprints.map(([id,height,style,flat])=>({id,height,style,points:pointsFrom(flat)}))
 .filter(b=>b.id!==1393158496&&b.points.some(([x,z])=>x>-600&&x<-170&&z>-310&&z<0));
// Unlabelled, street-facing OSM buildings only; named religious sites stay intact.
const candidates=new Set([290991806,291836703,375040921,620113740,620113742,1392507776,1392507782,1392507784,1392507785,1392507787,1392507788,1392507789,1392507790,1392507795,1392507796,1392507797,1392513707,1392513708,1392513710,1392513711,1392513715,1392513716,1392513718,1392513733,1392513735,1392513742,1392518627,1392518628,1392518629,1392900996,1392900997,1392900998,1392901006,1392901007,1392901008,1392909848,1393158485,1393158489,1393158490,1393158491,1393158493,1393158494,1393158495,1393158497,1393158500,1393158502,1393158508,1393414336,1394857840,1396107461,1548485164]);
export const planViaBays=(block,gradeAt)=>planMarketBays(block,gradeAt,{routes:viaSegments,candidates,mappedBlocks:viaMappedBlocks});
