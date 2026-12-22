// Calendar-based progression, independent of time zones and UI.
export function shiftDate(key, days) {
  const d = new Date(key + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function masteryWindow(days, end, id) {
  const records = Array.from({length:21}, (_, i) => days[shiftDate(end, i-20)]);
  if (records.some(d => !Array.isArray(d?.drills))) return false;
  const applicable = records.filter(d => d.drills.some(r => r.id === id));
  return applicable.length >= 12 && applicable.filter(d => d.done?.[id]).length / applicable.length >= .85;
}
export function closedWeek(days, monday, today, firstEligible = monday) {
  const dates = Array.from({length:7}, (_, i) => shiftDate(monday,i));
  if (today <= dates[6]) return null;
  const eligible = dates.filter(date => date >= firstEligible);
  const won = eligible.filter(date => {
    const d = days[date];
    return d?.drills?.length > 0 && d.drills.filter(r => d.done?.[r.id]).length / d.drills.length >= .7;
  });
  return {wins:won.length, won:won.length >= 4, rest:eligible.filter(date => !won.includes(date)).slice(0,2)};
}

