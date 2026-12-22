import {jacketRequired} from './engine.mjs';
import {validDate} from './calendar.mjs';
export const JACKET=Object.freeze({id:'weather-jacket',label:'Bring a jacket',group:'Morning',stat:'DEF'});
const isCoords=(lat,lon)=>Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180;
async function json(fetcher,url){
 const res=await fetcher(url,{credentials:'omit',referrerPolicy:'no-referrer'});
 if(!res.ok)throw Error('Weather is unavailable right now.');return res.json();
}
export async function searchTowns(query,fetcher=fetch){
 if(typeof query!=='string'||query.trim().length<2)return [];
 const url=new URL('https://geocoding-api.open-meteo.com/v1/search');
 url.search=new URLSearchParams({name:query.trim(),count:'8',language:'en',format:'json'});
 const data=await json(fetcher,url.toString());
 return (Array.isArray(data.results)?data.results:[]).filter(x=>typeof x.name==='string'&&isCoords(x.latitude,x.longitude)).map(x=>({town:[x.name,x.admin1,x.country].filter(v=>typeof v==='string'&&v).join(', '),latitude:x.latitude,longitude:x.longitude}));
}
export async function fetchForecast(location,date,fetcher=fetch){
 if(!isCoords(location?.latitude,location?.longitude)||!validDate(date))throw Error('Choose a weather location first.');
 const url=new URL('https://api.open-meteo.com/v1/forecast');
 url.search=new URLSearchParams({latitude:String(location.latitude),longitude:String(location.longitude),daily:'temperature_2m_min,temperature_2m_max,precipitation_probability_max,snowfall_sum,weather_code',temperature_unit:'fahrenheit',timezone:'auto',forecast_days:'2'});
 const data=await json(fetcher,url.toString()),daily=data.daily??{},i=daily.time?.indexOf(date)??-1;
 if(i<0)throw Error('Today’s forecast is unavailable.');
 const lowF=daily.temperature_2m_min?.[i],highF=daily.temperature_2m_max?.[i],rainChance=daily.precipitation_probability_max?.[i],snowfall=daily.snowfall_sum?.[i],code=daily.weather_code?.[i];
 if(![lowF,highF,rainChance,snowfall,code].every(Number.isFinite)||rainChance<0||rainChance>100)throw Error('Forecast is incomplete.');
 const snow=snowfall>0||[71,73,75,77,85,86].includes(code);
 return {date,lowF,highF,rainChance,snow,code};
}
export function weatherAdvice(forecast){
 if(!forecast)return {icon:'cloud',advice:'Check outside before heading out.'};
 if(forecast.snow)return {icon:'snow',advice:'Snow gear and a warm jacket today.'};
 if(forecast.rainChance>=50)return {icon:'rain',advice:'Jacket today. Bring a raincoat.'};
 if(forecast.lowF<50)return {icon:'cold',advice:'It is chilly. Bring a jacket.'};
 return {icon:forecast.code===0?'sun':'cloud',advice:'Check the temperature before heading out.'};
}
export function applyForecast(s,date,forecast){
 if(!forecast||forecast.date!==date||!validDate(date))return s;
 // Keep the first usable forecast for each day, so refreshes cannot
 // repeatedly change the number of required drills.
 if(s.weather?.today?.date===date)return s;
 const next=structuredClone(s);next.weather={...next.weather,today:{...forecast}};
 if(jacketRequired(forecast)&&next.days[date]?.drills&&!next.days[date].drills.some(r=>r.id===JACKET.id))next.days[date].drills.push({...JACKET});
 return next;
}
