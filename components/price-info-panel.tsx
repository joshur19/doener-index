"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, X } from "lucide-react"
import type { CityPoint } from "@/lib/geo"
import { formatPrice, priceColor, priceSteps } from "@/lib/prices"

type SortColumn = "name" | "price"

interface PriceInfoPanelProps {
  cities: CityPoint[]
  selectedState: string | null
  onSelectState: (state: string | null) => void
  onActivateCity: (id: number | null) => void
}

export default function PriceInfoPanel({
  cities,
  selectedState,
  onSelectState,
  onActivateCity,
}: PriceInfoPanelProps) {
  const [sortBy, setSortBy] = useState<SortColumn>("price")
  const [ascending, setAscending] = useState(true)

  const rows = cities
    .filter((city) => !selectedState || city.bundesland === selectedState)
    .sort((a, b) => {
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
      <th
        scope="col"
        aria-sort={active ? (ascending ? "ascending" : "descending") : "none"}
        className={`font-medium ${column === "price" ? "text-right" : "text-left"}`}
      >
        <button
          type="button"
          onClick={() => toggleSort(column)}
          className="inline-flex items-center gap-1 rounded py-2 text-sm text-joghurt-muted hover:text-joghurt focus-visible:outline focus-visible:outline-2 focus-visible:outline-glut"
        >
          {label}
          <Icon className={`h-4 w-4 ${active ? "" : "invisible"}`} aria-hidden="true" />
        </button>
      </th>
    )
  }

  return (
    <section aria-label="Preisliste">
      <ul className="grid grid-cols-5 gap-0.5 text-xs text-joghurt-muted" aria-label="Preislegende">
        {priceSteps.map((step) => (
          <li key={step.label}>
            <span className="mb-1.5 block h-2.5 rounded-sm" style={{ background: step.color }} />
            {step.label}
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-center gap-2 text-xs text-joghurt-muted">
        <span
          aria-hidden="true"
          className="h-2.5 w-6 rounded-sm bg-[repeating-linear-gradient(135deg,#5e3b57_0_2px,#3a1f35_2px_6px)]"
        />
        keine Daten
      </p>

      <div className="mt-6 flex min-h-9 items-center" aria-live="polite">
        {selectedState ? (
          <button
            type="button"
            onClick={() => onSelectState(null)}
            aria-label={`Filter ${selectedState} entfernen`}
            className="inline-flex items-center gap-2 rounded-full bg-joghurt px-3.5 py-1.5 text-sm font-semibold text-kohl hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glut"
          >
            {selectedState}
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <p className="text-sm text-joghurt-muted">Bundesland antippen, um die Liste zu filtern.</p>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-lg">Aus {selectedState} gibt es noch keine Preise.</p>
      ) : (
        <table className="mt-2 w-full">
          <thead>
            <tr>
              {sortHeader("name", "Stadt")}
              {sortHeader("price", "Preis")}
            </tr>
          </thead>
          <tbody>
            {rows.map((city) => (
              <tr
                key={city.id}
                onPointerEnter={() => onActivateCity(city.id)}
                onPointerLeave={() => onActivateCity(null)}
                className="group"
              >
                <td className="w-full py-1.5">
                  <span className="flex items-center gap-2.5 text-lg group-hover:text-glut">
                    <span
                      className="h-3 w-3 shrink-0 rounded-sm"
                      style={{ background: priceColor(city.price) }}
                    />
                    {city.name}
                    <span
                      aria-hidden="true"
                      className="mr-2 h-0 flex-1 translate-y-1.5 border-b-2 border-dotted border-kohl-line"
                    />
                  </span>
                </td>
                <td className="whitespace-nowrap py-1.5 text-right text-lg font-semibold tabular-nums">
                  {formatPrice(city.price)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
