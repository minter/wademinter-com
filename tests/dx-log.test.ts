import { test } from 'node:test'
import assert from 'node:assert/strict'
import { alsoHeardOn, describeLog, getDxStats, formatFrequency, type DxStation } from '../src/lib/dx-log.ts'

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

test('repeat frequencies and numbered transmitters count as one station', () => {
  const log = [
    station({ band: 'SW', frequency_khz: 4840, call_sign: 'WWCR-3' }),
    station({ band: 'SW', frequency_khz: 5935, call_sign: 'WWCR-2' }),
    station({ band: 'SW', frequency_khz: 5850, call_sign: 'WRMI' }),
    station({ band: 'SW', frequency_khz: 9395, call_sign: 'WRMI' }),
    station({ frequency_khz: 850, call_sign: 'WKIX', miles: 16 }),
    station({ frequency_khz: 850, call_sign: 'WKNR', miles: 418 }),
  ]
  const { summary } = getDxStats(log)
  assert.deepEqual(summary[0], { value: 4, label: 'stations on 5 frequencies' })
  assert.equal(summary[2].value, 2)
  assert.equal(describeLog(log), '4 stations on 5 frequencies')
  assert.equal(describeLog([station()]), '1 station on 1 frequency')
})

test('cross-references list the other frequencies of the same station', () => {
  const wrmi = [9395, 5050, 5950, 5850].map(frequency_khz => station({ band: 'SW', frequency_khz, call_sign: 'WRMI' }))
  const wwcr = [station({ band: 'SW', frequency_khz: 4840, call_sign: 'WWCR-3' }), station({ band: 'SW', frequency_khz: 5935, call_sign: 'WWCR-2' })]
  const log = [...wrmi, ...wwcr, station()]
  assert.equal(alsoHeardOn(wrmi[1], log), '5.85, 5.95 and 9.395 MHz')
  assert.equal(alsoHeardOn(wwcr[0], log), '5.935 MHz')
  assert.equal(alsoHeardOn(station(), log), '')
  const mixed = [station({ call_sign: 'X' }), station({ call_sign: 'X', frequency_khz: 1050 }), station({ call_sign: 'X', band: 'FM', frequency_khz: 98500 })]
  assert.equal(alsoHeardOn(mixed[0], mixed), '1050 kHz and 98.5 MHz')
})
