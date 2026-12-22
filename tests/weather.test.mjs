import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay,applicable,toggle} from '../state.mjs';
import {fetchForecast,searchTowns,weatherAdvice,applyForecast,JACKET} from '../weather.mjs';
const date='2026-12-22',location={latitude:10,longitude:20};
function mockForecast(low,rain,snow=0,code=1){
 return async(url,opts)=>{
  const parsed=new URL(url);assert.equal(parsed.hostname,'api.open-meteo.com');assert.equal(parsed.searchParams.get('temperature_unit'),'fahrenheit');assert.equal(parsed.searchParams.get('timezone'),'auto');assert.equal(opts.credentials,'omit');
  return {ok:true,json:async()=>({daily:{time:[date],temperature_2m_min:[low],temperature_2m_max:[70],precipitation_probability_max:[rain],snowfall_sum:[snow],weather_code:[code]}})};
 };
}
test('cold, rain threshold and snowfall produce jacket drill through mocked API',async()=>{
 for(const [low,rain,snow] of [[49,0,0],[55,50,0],[55,0,1]]){
  const f=await fetchForecast(location,date,mockForecast(low,rain,snow));
  let s=advanceDay(fresh(),date);s=applyForecast(s,date,f);
  assert.ok(applicable(s,date).some(r=>r.id===JACKET.id));assert.equal(s.days[date].drills.filter(r=>r.id===JACKET.id).length,1);
  s=toggle(s,date,JACKET.id);assert.equal(s.xp.DEF,5);
  assert.equal(applyForecast(s,date,{...f,lowF:70,rainChance:0,snow:false}),s);
 }
});
test('warm dry forecast omits jacket and does not leak into next day',async()=>{
 const f=await fetchForecast(location,date,mockForecast(50,49));let s=applyForecast(fresh(),date,f);
 assert.ok(!applicable(s,date).some(r=>r.id===JACKET.id));
 s=applyForecast(fresh(),date,{...f,lowF:32});
 assert.ok(applicable(s,date).some(r=>r.id===JACKET.id));assert.ok(!applicable(s,'2026-12-23').some(r=>r.id===JACKET.id));
 assert.equal(weatherAdvice(f).icon,'cloud');
});
test('town search validates result coordinates and returns selectable names',async()=>{
 const result=await searchTowns('Example',async(url,opts)=>{
  assert.equal(new URL(url).searchParams.get('name'),'Example');assert.equal(opts.referrerPolicy,'no-referrer');
  return {ok:true,json:async()=>({results:[{name:'Example',admin1:'Region',country:'Country',latitude:10,longitude:20},{name:'Invalid',latitude:999,longitude:20}]})};
 });
 assert.deepEqual(result,[{town:'Example, Region, Country',latitude:10,longitude:20}]);
});
test('unavailable forecast fails without creating a false jacket requirement',async()=>{
 await assert.rejects(fetchForecast(location,date,async()=>({ok:false})),/unavailable/);
 await assert.rejects(fetchForecast(location,date,async()=>({ok:true,json:async()=>({daily:{time:[date]}})})),/incomplete/);
});
