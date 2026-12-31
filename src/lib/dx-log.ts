export interface DxStation {
  frequency_khz: number
  band: string
  call_sign: string
  name: string
  city: string
  format: string
  power: string
  first_heard: string
  miles: number
  wikipedia?: string
  identified_by: string
}

export const formatMiles = (miles: number) => `${miles.toLocaleString('en-US')} mi`

export const formatFrequency = (station: DxStation) => {
  // Frequencies are stored in kHz, including FM and SW.
  if (station.band === 'SW') {
    // Preserve kHz precision and the existing Philco display convention.
    return `${(station.frequency_khz / 1000).toFixed(3).replace(/0$/, '')} MHz`
  }
  if (station.band === 'FM') {
    return `${(station.frequency_khz / 1000).toFixed(3).replace(/\.?0+$/, '')} MHz`
  }
  return `${station.frequency_khz} kHz`
}

export const getDxStats = (stations: readonly DxStation[]) => {
  const regions = new Set(stations.map(s => s.city.split(', ').at(-1)).filter(Boolean))

  const distanceRecord = (band: string, label: string) => {
    const bandLog = stations.filter(s => s.band === band)
    if (bandLog.length === 0) {
      return { value: '—', label: `farthest ${label} (no stations logged)` }
    }
    const maxMiles = Math.max(...bandLog.map(s => s.miles))
    const farthest = [...new Set(bandLog.filter(s => s.miles === maxMiles)
      .map(s => `${s.call_sign} — ${s.city}`))].join(' & ')
    return { value: formatMiles(maxMiles), label: `farthest ${label} (${farthest})` }
  }

  const summary = [
    { value: stations.length, label: 'stations logged' },
    { value: regions.size, label: 'states, provinces, DC & countries' },
    { value: stations.filter(s => s.miles >= 500).length, label: 'stations 500+ miles away' },
  ]

  // AM is the existing data-file code for the mediumwave broadcast band.
  const records = [distanceRecord('AM', 'MW'), distanceRecord('SW', 'SW')]
  for (const band of ['LW', 'FM']) {
    if (stations.some(s => s.band === band)) records.push(distanceRecord(band, band))
  }

  return { summary, records }
}
