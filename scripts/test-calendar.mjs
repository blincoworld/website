import {test} from 'node:test';
import assert from 'node:assert/strict';
import {range} from '../assets/local/calendar.js';
import {invitation} from '../assets/local/invite.js';

test('London calendar navigation spans month and year boundaries',()=>{
  assert.deepEqual(range('2027-01-01','week'),['2026-12-28','2027-01-03']);
  assert.deepEqual(range('2028-02-07','month'),['2028-02-01','2028-02-29']);
  assert.deepEqual(range('2027-10-31','day'),['2027-10-31','2027-10-31']);
});
test('calendar download has a stable UID, increasing sequence, UTC times and no personal data',()=>{
  const event={id:crypto.randomUUID(),revision:1,start:Date.parse('2027-06-01T10:00+01:00'),
    end:Date.parse('2027-06-01T10:30+01:00'),email:'test@example.com',phone:'02079460123'};
  const first=invitation(event);
  const second=invitation({...event,start:event.end,end:event.end+1800000,revision:2});
  for(const file of [first,second]){
    assert.ok(file.includes('UID:'+event.id+'@piersblinco.com\r\n'));
    assert.ok(file.endsWith('END:VCALENDAR\r\n'));
    assert.ok(file.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
    assert.ok(!file.includes(event.email)&&!file.includes(event.phone));
  }
  assert.match(first,/DTSTART:20270601T090000Z/);
  assert.match(second,/DTSTART:20270601T093000Z/);
  assert.match(second,/SEQUENCE:2/);
});
