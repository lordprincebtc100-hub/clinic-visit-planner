import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPreparation } from "../site/calendar.js";
const base = { date:"2027-01-02", time:"00:30", zone:"Europe/London", entries:[[45],[15]], uid:"test-1", now:Date.UTC(2026,11,29) };
test("midnight boundary and privacy-safe UTC calendar", () => {
  const result=buildPreparation(base);
  assert.match(result.file, /DTSTART:20270101T233000Z\r\nDTEND:20270102T003000Z/);
  assert.match(result.file, /SUMMARY:Personal preparation\r\nCLASS:PRIVATE/);
  assert.equal(result.durationMinutes,60);
  assert.equal(result.offsetChanges,false);
  assert.ok(!result.file.includes("clinic"));
});
test("explicit offset and unusual fractional-timezone handling", () => {
  const result=buildPreparation({...base,zone:"Asia/Kathmandu"});
  assert.match(result.file,/DTSTART:20270101T174500Z\r\nDTEND:20270101T184500Z/);
});
test("reject invalid date, unsupported zone, bad time and row shape", () => {
  for(const change of [{date:"2027-02-29"},{date:""},{zone:"not-a-zone"},{zone:""}, {time:"24:00"}, {entries:[[0]]}, {uid:"bad\nINJECTION"}])
    assert.throws(()=>buildPreparation({...base,...change}));
});
test("reject missing and ambiguous local appointment time", () => {
  assert.throws(()=>buildPreparation({...base,date:"2027-03-28",time:"01:30"}),/does not exist/);
  assert.throws(()=>buildPreparation({...base,date:"2027-10-31",time:"01:30"}),/occurs twice/);
});
test("clock-transition crossing uses real elapsed time and warns", () => {
  const result=buildPreparation({...base,date:"2027-03-28",time:"02:30"});
  assert.equal(result.offsetChanges,true);
  assert.match(result.file,/DTSTART:20270328T003000Z\r\nDTEND:20270328T013000Z/);
});
