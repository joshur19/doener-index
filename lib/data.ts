export interface DonerPriceData {
  id: number
  name: string
  price: number
  bundesland: string
  lat: number
  lng: number
}

// Month the prices below were last updated. Shown on the page.
export const pricesAsOf = "April 2025"

// Sample data for Döner prices in major German cities
export const donerPriceData: DonerPriceData[] = [
  { id: 1, name: "Berlin", price: 7.3, bundesland: "Berlin", lat: 52.52, lng: 13.405 },
  { id: 2, name: "Hamburg", price: 8.02, bundesland: "Hamburg", lat: 53.5511, lng: 9.9937 },
  { id: 3, name: "München", price: 8.53, bundesland: "Bayern", lat: 48.1351, lng: 11.582 },
  { id: 4, name: "Köln", price: 7.74, bundesland: "Nordrhein-Westfalen", lat: 50.9375, lng: 6.9603 },
  { id: 5, name: "Frankfurt", price: 8.18, bundesland: "Hessen", lat: 50.1109, lng: 8.6821 },
  { id: 6, name: "Stuttgart", price: 8.33, bundesland: "Baden-Württemberg", lat: 48.7758, lng: 9.1829 },
  { id: 7, name: "Düsseldorf", price: 7.44, bundesland: "Nordrhein-Westfalen", lat: 51.2277, lng: 6.7735 },
  { id: 8, name: "Leipzig", price: 8.50, bundesland: "Sachsen", lat: 51.3397, lng: 12.3731 },
  { id: 9, name: "Dresden", price: 7.13, bundesland: "Sachsen", lat: 51.0504, lng: 13.7373 },
  { id: 10, name: "Hannover", price: 7.30, bundesland: "Niedersachsen", lat: 52.3759, lng: 9.732 },
  { id: 11, name: "Nürnberg", price: 6.91, bundesland: "Bayern", lat: 49.4521, lng: 11.0767 },
  { id: 12, name: "Bremen", price: 7.23, bundesland: "Bremen", lat: 53.0793, lng: 8.8017 },
  { id: 13, name: "Kiel", price: 8.83, bundesland: "Schleswig-Holstein", lat: 54.3233, lng: 10.1228 },
  { id: 14, name: "Magdeburg", price: 6.58, bundesland: "Sachsen-Anhalt", lat: 52.1205, lng: 11.6276 },
  { id: 15, name: "Erfurt", price: 6.87, bundesland: "Thüringen", lat: 50.9847, lng: 11.0299 },
  { id: 16, name: "Rostock", price: 6.50, bundesland: "Mecklenburg-Vorpommern", lat: 54.0924, lng: 12.0991 },
]
