import type { DonerPriceData } from "@/lib/data"

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })
const signedEuro = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  signDisplay: "exceptZero",
})

export const formatPrice = (price: number) => euro.format(price)
export const formatDifference = (difference: number) => signedEuro.format(difference)

/** One hue, dark to light: the brighter, the more expensive. */
export const priceSteps = [
  { below: 7, color: "#7d3f1c", label: "unter 7 €" },
  { below: 7.5, color: "#ab5a1c", label: "ab 7 €" },
  { below: 8, color: "#d97a1a", label: "ab 7,50 €" },
  { below: 8.5, color: "#f5a32b", label: "ab 8 €" },
  { below: Infinity, color: "#ffd36b", label: "ab 8,50 €" },
]

export const priceColor = (price: number) =>
  priceSteps.find((step) => price < step.below)!.color

export const averagePrice = (cities: DonerPriceData[]) =>
  cities.reduce((sum, city) => sum + city.price, 0) / cities.length
