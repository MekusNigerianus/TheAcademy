// Pure scoring functions. Dates are local calendar keys, YYYY-MM-DD.
export const STATS = Object.freeze(['PAC','VIS','DEF','STA','TEC','IQ']);
export const rating = xp => 50 + 49 * (1 - Math.exp(-Math.max(0,xp)/150));
export const overall = xp => STATS.reduce((sum,key)=>sum+rating(xp[key]??0),0)/6;
export function dayWon(done, applicable) {
  return applicable > 0 && done / applicable >= 0.7;
}
export function weekResult(days) {
  const wins = days.filter(d=>d.won).length;
  const rest = days.filter(d=>!d.won && d.closed).slice(0,2).map(d=>d.date);
  return {wins,rest,won:wins>=4};
}
export function mastery(history) {
  const applicable=history.filter(d=>d.applicable);
  const completed=applicable.filter(d=>d.done).length;
  return history.length>=21 && applicable.length>=12 && completed/applicable.length>=0.85;
}
export function stage(elapsedDays, override=0) {
  return Math.max(Math.min(4,Math.max(0,override)),elapsedDays>=28?4:elapsedDays>=14?3:elapsedDays>=7?2:1);
}
export function jacketRequired(forecast) {
  return !!forecast && (forecast.lowF<50 || forecast.rainChance>=50 || forecast.snow===true);
}
export function drillXP({mastered=false,focus=false}={}) {
  return mastered?0:focus?10:5;
}
export const MASTERY_BONUS=25;
export const PATTERN_WINS=Object.freeze({plain:0,hoops:1,stripes:2,sash:3,half:4,gold:6});
export const GEAR_WINS=Object.freeze({sparkles:2,surge:3,magpie:4});
