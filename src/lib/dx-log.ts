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

// Numbered transmitters (WWCR-2, WWCR-3) belong to one station.
const stationKey = (station: DxStation) => station.call_sign.replace(/-\d+$/, '')

const countStations = (stations: readonly DxStation[]) => new Set(stations.map(stationKey)).size
const countFrequencies = (stations: readonly DxStation[]) => new Set(stations.map(s => s.frequency_khz)).size

const countLabel = (stations: readonly DxStation[]) => {
  const frequencies = countFrequencies(stations)
  return `${countStations(stations) === 1 ? 'station' : 'stations'} on ${frequencies} ${frequencies === 1 ? 'frequency' : 'frequencies'}`
}

export const describeLog = (stations: readonly DxStation[]) => `${countStations(stations)} ${countLabel(stations)}`

// The station's other logged frequencies, e.g. "5.85, 5.95 and 9.395 MHz"; empty when there are none.
export const alsoHeardOn = (station: DxStation, stations: readonly DxStation[]) => {
  const others = stations
    .filter(s => stationKey(s) === stationKey(station) && s.frequency_khz !== station.frequency_khz)
    .sort((a, b) => a.frequency_khz - b.frequency_khz)
  const labels = [...new Set(others.map(formatFrequency))]
  const units = new Set(labels.map(label => label.split(' ')[1]))
  // Name a shared unit once, at the end.
  const parts = units.size === 1
    ? labels.map((label, i) => i < labels.length - 1 ? label.split(' ')[0] : label)
    : labels
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0] ?? ''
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
    { value: countStations(stations), label: countLabel(stations) },
    { value: regions.size, label: 'states, provinces, DC & countries' },
    { value: countStations(stations.filter(s => s.miles >= 500)), label: 'stations 500+ miles away' },
  ]

  // AM is the existing data-file code for the mediumwave broadcast band.
  const records = [distanceRecord('AM', 'MW'), distanceRecord('SW', 'SW')]
  for (const band of ['LW', 'FM']) {
    if (stations.some(s => s.band === band)) records.push(distanceRecord(band, band))
  }

  return { summary, records }
}
