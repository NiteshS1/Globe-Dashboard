export interface City {
  name: string
  tz: string
  lat: number
  lon: number
}

export const ALL_CITIES: City[] = [
  { name: 'Mumbai', tz: 'Asia/Kolkata', lat: 19.08, lon: 72.88 },
  { name: 'Delhi', tz: 'Asia/Kolkata', lat: 28.61, lon: 77.21 },
  { name: 'Bengaluru', tz: 'Asia/Kolkata', lat: 12.97, lon: 77.59 },
  { name: 'London', tz: 'Europe/London', lat: 51.51, lon: -0.13 },
  { name: 'New York', tz: 'America/New_York', lat: 40.71, lon: -74.01 },
  { name: 'San Francisco', tz: 'America/Los_Angeles', lat: 37.77, lon: -122.42 },
  { name: 'Tokyo', tz: 'Asia/Tokyo', lat: 35.68, lon: 139.69 },
  { name: 'Sydney', tz: 'Australia/Sydney', lat: -33.87, lon: 151.21 },
  { name: 'Dubai', tz: 'Asia/Dubai', lat: 25.2, lon: 55.27 },
  { name: 'Singapore', tz: 'Asia/Singapore', lat: 1.35, lon: 103.82 },
  { name: 'Berlin', tz: 'Europe/Berlin', lat: 52.52, lon: 13.4 },
  { name: 'Paris', tz: 'Europe/Paris', lat: 48.86, lon: 2.35 },
  { name: 'São Paulo', tz: 'America/Sao_Paulo', lat: -23.55, lon: -46.63 },
  { name: 'Toronto', tz: 'America/Toronto', lat: 43.65, lon: -79.38 },
  { name: 'Cairo', tz: 'Africa/Cairo', lat: 30.04, lon: 31.24 },
  { name: 'Nairobi', tz: 'Africa/Nairobi', lat: -1.29, lon: 36.82 },
  { name: 'Seoul', tz: 'Asia/Seoul', lat: 37.57, lon: 126.98 },
  { name: 'Hong Kong', tz: 'Asia/Hong_Kong', lat: 22.32, lon: 114.17 },
  { name: 'Mexico City', tz: 'America/Mexico_City', lat: 19.43, lon: -99.13 },
  { name: 'Reykjavík', tz: 'Atlantic/Reykjavik', lat: 64.15, lon: -21.94 },
  { name: 'Auckland', tz: 'Pacific/Auckland', lat: -36.85, lon: 174.76 },
  { name: 'Honolulu', tz: 'Pacific/Honolulu', lat: 21.31, lon: -157.86 },
]

export const DEFAULT_CITIES = ['Mumbai', 'London', 'New York', 'Tokyo']
