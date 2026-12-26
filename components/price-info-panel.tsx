"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, Euro } from "lucide-react"
import { pricesAsOf } from "@/lib/data"
import type { CityPoint } from "@/lib/geo"
import { averagePrice, formatPrice, priceLevel, priceLevels } from "@/lib/prices"

type SortColumn = "name" | "price"

interface PriceInfoPanelProps {
  cities: CityPoint[]
  selectedState: string | null
  onActivateCity: (id: number | null) => void
}

export default function PriceInfoPanel({ cities, selectedState, onActivateCity }: PriceInfoPanelProps) {
  const [sortBy, setSortBy] = useState<SortColumn>("name")
  const [ascending, setAscending] = useState(true)

  const sortedCities = [...cities].sort((a, b) => {
    const order = sortBy === "name" ? a.name.localeCompare(b.name, "de") : a.price - b.price
    return ascending ? order : -order
  })

  const toggleSort = (column: SortColumn) => {
    setAscending(sortBy === column ? !ascending : true)
    setSortBy(column)
  }

  const sortHeader = (column: SortColumn, label: string) => {
    const active = sortBy === column
    const Icon = ascending ? ChevronUp : ChevronDown
    return (
      <th scope="col" aria-sort={active ? (ascending ? "ascending" : "descending") : "none"} className="p-0">
        <button
          type="button"
          onClick={() => toggleSort(column)}
          className={`flex w-full items-center gap-1 px-4 py-2 font-semibold hover:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-600 ${
            column === "price" ? "justify-end" : ""
          }`}
        >
          {label}
          {active && <Icon className="h-4 w-4" aria-hidden="true" />}
        </button>
      </th>
    )
  }

  return (
    <div className="w-full border-t bg-gray-50 p-4 md:w-80 md:shrink-0 md:border-l md:border-t-0 md:p-6">
      <h1 className="mb-2 text-xl font-bold">🥙 Döner Preise</h1>
      <p className="mb-4 text-sm text-gray-600">
        Ø-Preis in {cities.length} Städten:{" "}
        <span className="font-bold text-gray-900">{formatPrice(averagePrice(cities))}</span>
      </p>

      <h2 className="mb-2 flex items-center gap-2 text-sm font-medium">
        <Euro className="h-5 w-5 text-amber-600" aria-hidden="true" />
        Preis Legende
      </h2>
      <ul className="mb-6 flex gap-2 text-xs">
        {priceLevels.map((level) => (
          <li key={level.label} className={`flex items-center gap-1.5 rounded-md px-2 py-1 ${level.chip}`}>
            <span className="h-2 w-2 rounded-full" style={{ background: level.dot }} />
            {level.label}
          </li>
        ))}
      </ul>

      <div className="overflow-hidden rounded-md border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              {sortHeader("name", "Stadt")}
              {sortHeader("price", "Preis")}
            </tr>
          </thead>
          <tbody>
            {sortedCities.map((city) => (
              <tr
                key={city.id}
                onPointerEnter={() => onActivateCity(city.id)}
                onPointerLeave={() => onActivateCity(null)}
                className={`border-t ${city.bundesland === selectedState ? "bg-amber-100" : "hover:bg-gray-50"}`}
              >
                <td className="px-4 py-2">{city.name}</td>
                <td className={`px-4 py-2 text-right font-medium tabular-nums ${priceLevel(city.price).text}`}>
                  {formatPrice(city.price)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-gray-500">Beispieldaten, Stand {pricesAsOf}</p>
    </div>
  )
}
