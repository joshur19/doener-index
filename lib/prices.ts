import type { DonerPriceData } from "@/lib/data"

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })

export const formatPrice = (price: number) => euro.format(price)

export const averagePrice = (cities: DonerPriceData[]) =>
  cities.reduce((sum, city) => sum + city.price, 0) / cities.length

/** Single source for the price bands used by the map, the legend and the table. */
export const priceLevels = [
  { below: 7, label: "< 7 €", dot: "#10B981", chip: "bg-green-100", text: "text-green-700" },
  { below: 8, label: "7–8 €", dot: "#F59E0B", chip: "bg-amber-100", text: "text-amber-700" },
  { below: Infinity, label: "≥ 8 €", dot: "#EF4444", chip: "bg-red-100", text: "text-red-700" },
]

export const priceLevel = (price: number) => priceLevels.find((level) => price < level.below)!
