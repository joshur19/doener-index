"use client"

import { useState } from "react"
import DeutschlandMap from "@/components/deutschland-map"
import PriceInfoPanel from "@/components/price-info-panel"
import type { GermanyMap } from "@/lib/geo"

export default function DoenerIndex({ map }: { map: GermanyMap }) {
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [activeCityId, setActiveCityId] = useState<number | null>(null)

  return (
    <main className="flex min-h-screen flex-col md:flex-row">
      <div className="h-[75svh] min-h-[24rem] md:sticky md:top-0 md:h-screen md:min-w-0 md:flex-1">
        <DeutschlandMap
          map={map}
          selectedState={selectedState}
          onSelectState={setSelectedState}
          activeCityId={activeCityId}
        />
      </div>
      <PriceInfoPanel cities={map.cities} selectedState={selectedState} onActivateCity={setActiveCityId} />
    </main>
  )
}
