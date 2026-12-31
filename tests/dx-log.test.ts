import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getDxStats, formatFrequency, type DxStation } from '../src/lib/dx-log.ts'

const station = (overrides: Partial<DxStation> = {}): DxStation => ({
  frequency_khz: 1040,
  band: 'AM',
  call_sign: 'MW',
  name: 'Test station',
  city: 'Des Moines, IA',
  format: 'Test',
  power: '50 kW',
  first_heard: '2026-12-30',
  miles: 900,
  identified_by: 'Test',
  ...overrides,
})

test('MW and SW records are independent for each log', () => {
  const mw = station()
  const sw = station({ band: 'SW', frequency_khz: 11610, miles: 8790, call_sign: 'SW', city: 'Mahajanga, Madagascar' })
  const both = getDxStats([mw, sw])
  assert.deepEqual(both.summary.map(s => s.value), [2, 2, 2])
  assert.deepEqual(both.records.map(s => s.value), ['900 mi', '8,790 mi'])
  assert.match(both.records[0].label, /Des Moines/)
  assert.match(both.records[1].label, /Madagascar/)
  assert.deepEqual(getDxStats([sw]).records.map(s => s.value), ['—', '8,790 mi'])
})

test('empty logs retain valid placeholders instead of fake records', () => {
  const empty = getDxStats([])
  assert.deepEqual(empty.summary.map(s => s.value), [0, 0, 0])
  assert.deepEqual(empty.records.map(s => s.value), ['—', '—'])
})

test('ties retain both stations and future LW/FM logs get their own records', () => {
  const records = getDxStats([
    station(),
    station({ call_sign: 'TIE' }),
    station({ band: 'LW', frequency_khz: 198, miles: 200 }),
    station({ band: 'FM', frequency_khz: 98500, miles: 100 }),
  ]).records
  assert.match(records[0].label, /MW — Des Moines, IA & TIE — Des Moines, IA/)
  assert.match(records[2].label, /farthest LW/)
  assert.match(records[3].label, /farthest FM/)
})

test('frequency display uses kHz for MW/LW and MHz for SW/FM', () => {
  assert.equal(formatFrequency(station()), '1040 kHz')
  assert.equal(formatFrequency(station({ band: 'LW', frequency_khz: 198 })), '198 kHz')
  assert.equal(formatFrequency(station({ band: 'SW', frequency_khz: 11610 })), '11.61 MHz')
  assert.equal(formatFrequency(station({ band: 'SW', frequency_khz: 13845 })), '13.845 MHz')
  assert.equal(formatFrequency(station({ band: 'FM', frequency_khz: 98500 })), '98.5 MHz')
})
