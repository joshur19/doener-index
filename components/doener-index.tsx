"use client"

import { useState } from "react"
import DeutschlandMap from "@/components/deutschland-map"
import PriceInfoPanel from "@/components/price-info-panel"
import { pricesAsOf } from "@/lib/data"
import type { GermanyMap } from "@/lib/geo"
import { averagePrice, formatPrice } from "@/lib/prices"

export default function DoenerIndex({ map }: { map: GermanyMap }) {
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [activeCityId, setActiveCityId] = useState<number | null>(null)

  return (
    <main className="lg:grid lg:min-h-screen lg:grid-cols-[minmax(0,1fr)_25rem] lg:grid-rows-[auto_1fr]">
      <header className="px-5 pt-7 lg:col-start-2 lg:pl-2 lg:pr-10 lg:pt-10">
        <h1 className="font-display text-[clamp(1.9rem,9.4vw,2.6rem)] leading-[0.95] lg:text-5xl">
          Dönerpreis-Index{" "}
          <span aria-hidden="true" className="text-[0.8em]">
            🥙
          </span>
        </h1>
        <p className="mt-4 flex items-baseline gap-3">
          <span className="font-display text-4xl text-glut">{formatPrice(averagePrice(map.cities))}</span>
          <span className="text-joghurt-muted">im Schnitt in {map.cities.length} Städten</span>
        </p>
      </header>

      <div className="h-[72svh] min-h-[26rem] lg:sticky lg:top-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-screen">
        <DeutschlandMap
          map={map}
          selectedState={selectedState}
          onSelectState={setSelectedState}
          activeCityId={activeCityId}
        />
      </div>

      <div className="px-5 pb-8 pt-6 lg:col-start-2 lg:pl-2 lg:pr-10">
        <PriceInfoPanel
          cities={map.cities}
          selectedState={selectedState}
          onSelectState={setSelectedState}
          onActivateCity={setActiveCityId}
        />
        <p className="mt-6 text-sm text-joghurt-muted">Beispieldaten, Stand {pricesAsOf}.</p>
      </div>
    </main>
  )
}
