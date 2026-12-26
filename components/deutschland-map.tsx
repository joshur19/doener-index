"use client"

import { memo, useEffect, useRef, useState } from "react"
import { select } from "d3-selection"
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from "d3-zoom"
import "d3-transition"
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react"
import type { CityPoint, GermanyMap, StateShape } from "@/lib/geo"
import { MAP_HEIGHT, MAP_WIDTH } from "@/lib/map-size"
import { averagePrice, formatPrice, priceLevel } from "@/lib/prices"

const MAX_ZOOM = 8

/** Name above the dot, price below, unless a neighbouring city needs that space. */
const labelSides: Record<string, "above" | "below" | "left"> = {
  Düsseldorf: "above",
  Köln: "below",
  Bremen: "left",
}

/** x, baseline of the name, baseline of the price; in pixels from the dot. */
const labelPositions = {
  around: [0, -10, 18],
  above: [0, -23, -10],
  below: [0, 18, 31],
  left: [-9, -1, 12],
}

interface DeutschlandMapProps {
  map: GermanyMap
  selectedState: string | null
  onSelectState: (state: string | null) => void
  activeCityId: number | null
}

export default function DeutschlandMap({
  map,
  selectedState,
  onSelectState,
  activeCityId,
}: DeutschlandMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const [transform, setTransform] = useState(zoomIdentity)
  const [pixelsPerUnit, setPixelsPerUnit] = useState(1)

  useEffect(() => {
    const svg = select(svgRef.current!)
    const mapArea: [[number, number], [number, number]] = [
      [0, 0],
      [MAP_WIDTH, MAP_HEIGHT],
    ]
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, MAX_ZOOM])
      .extent(mapArea)
      .translateExtent(mapArea)
      // Leave plain scrolling to the page: the wheel zooms only with Ctrl/Cmd
      // (or a trackpad pinch), and one finger pans only once zoomed in.
      .filter((event) => {
        if (event.type === "wheel") return event.ctrlKey || event.metaKey
        if (event.type === "touchstart") {
          return event.touches.length > 1 || svgRef.current!.dataset.zoomed === "true"
        }
        return !event.button && !event.ctrlKey
      })
      .on("zoom", (event) => setTransform(event.transform))

    zoomRef.current = behavior
    svg.call(behavior).on("dblclick.zoom", null)
    return () => {
      svg.interrupt().on(".zoom", null)
    }
  }, [])

  // Dots and labels keep their size on screen, however large the map is drawn.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setPixelsPerUnit(Math.min(width / MAP_WIDTH, height / MAP_HEIGHT) || 1)
    })
    observer.observe(containerRef.current!)
    return () => observer.disconnect()
  }, [])

  const animate = (duration: number) =>
    select(svgRef.current!)
      .transition()
      .duration(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration)

  const flyTo = (target: ZoomTransform) => animate(500).call(zoomRef.current!.transform, target)
  const zoomBy = (factor: number) => animate(200).call(zoomRef.current!.scaleBy, factor)

  const reset = () => {
    onSelectState(null)
    flyTo(zoomIdentity)
  }

  const toggleState = (state: StateShape) => {
    if (state.name === selectedState) return reset()
    onSelectState(state.name)
    const [[x0, y0], [x1, y1]] = state.bounds
    const fit = 0.7 / Math.max((x1 - x0) / MAP_WIDTH, (y1 - y0) / MAP_HEIGHT)
    flyTo(
      zoomIdentity
        .translate(MAP_WIDTH / 2, MAP_HEIGHT / 2)
        .scale(Math.min(5, Math.max(1, fit)))
        .translate(-(x0 + x1) / 2, -(y0 + y1) / 2),
    )
  }
  // Lets the memoised state shapes call the latest toggleState.
  const toggleRef = useRef(toggleState)
  useEffect(() => {
    toggleRef.current = toggleState
  })

  const zoomed = transform.k > 1.01
  const screenScale = transform.k * pixelsPerUnit
  const cities = map.cities.filter((city) => !selectedState || city.bundesland === selectedState)
  const place = (x: number, y: number) => `translate(${x} ${y}) scale(${1 / screenScale})`

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-gray-100">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        data-zoomed={zoomed}
        role="group"
        aria-label="Karte der Dönerpreise in Deutschland"
        className={`h-full w-full select-none ${zoomed ? "cursor-grab touch-none active:cursor-grabbing" : "touch-pan-y"}`}
      >
        <g transform={transform.toString()}>
          <StateShapes map={map} selectedState={selectedState} toggleRef={toggleRef} />
          <g pointerEvents="none" aria-hidden="true" stroke="#fff" strokeLinejoin="round" paintOrder="stroke">
            {/* State names need room; small screens show them after zooming in. */}
            {screenScale > 0.95 &&
              map.states.map(
                (state) =>
                  state.label && (
                    <text
                      key={state.name}
                      data-label={state.name}
                      transform={place(...state.label)}
                      textAnchor="middle"
                      fontSize={11}
                      strokeWidth={2.5}
                      strokeOpacity={0.7}
                      className={state.name === selectedState ? "fill-gray-900 font-semibold" : "fill-gray-500"}
                    >
                      {state.name}
                    </text>
                  ),
              )}
            {cities.map((city) => (
              <g key={city.id} transform={place(city.x, city.y)}>
                <CityMarker city={city} active={city.id === activeCityId} />
              </g>
            ))}
          </g>
        </g>
      </svg>

      <div className="absolute right-4 top-4 flex gap-2 text-sm">
        {(zoomed || selectedState) && (
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 shadow-sm transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-600"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Zurücksetzen</span>
          </button>
        )}
        <p className="rounded-md bg-white px-3 py-1.5 shadow-sm" aria-live="polite">
          {selectedState ? (
            <>
              {selectedState}{" "}
              <span className="text-gray-500">
                {cities.length ? `Ø ${formatPrice(averagePrice(cities))}` : "keine Daten"}
              </span>
            </>
          ) : (
            "🇩🇪 Deutschland"
          )}
        </p>
      </div>

      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <ZoomButton label="Vergrößern" onClick={() => zoomBy(1.6)} disabled={transform.k >= MAX_ZOOM}>
          <ZoomIn className="h-4 w-4" aria-hidden="true" />
        </ZoomButton>
        <ZoomButton label="Verkleinern" onClick={() => zoomBy(1 / 1.6)} disabled={!zoomed}>
          <ZoomOut className="h-4 w-4" aria-hidden="true" />
        </ZoomButton>
      </div>
    </div>
  )
}

interface ZoomButtonProps {
  label: string
  onClick: () => void
  disabled: boolean
  children: React.ReactNode
}

function ZoomButton({ label, onClick, disabled, children }: ZoomButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="grid h-10 w-10 place-items-center rounded-md bg-white shadow-sm transition-colors hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-600 disabled:text-gray-300 md:h-9 md:w-9"
    >
      {children}
    </button>
  )
}

interface StateShapesProps {
  map: GermanyMap
  selectedState: string | null
  toggleRef: React.RefObject<(state: StateShape) => void>
}

/** Memoised: panning and zooming only move the parent group. */
const StateShapes = memo(function StateShapes({ map, selectedState, toggleRef }: StateShapesProps) {
  return map.states.map((state) => {
    const selected = state.name === selectedState
    const cities = map.cities.filter((city) => city.bundesland === state.name)
    const prices = cities.map((city) => `${city.name} ${formatPrice(city.price)}`).join(", ")
    return (
      <path
        key={state.name}
        d={state.path}
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        aria-label={`${state.name}: ${prices || "keine Daten"}`}
        stroke="#fff"
        strokeWidth={1}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={`cursor-pointer outline-none transition-colors duration-200 focus-visible:stroke-amber-600 focus-visible:[stroke-width:3] ${
          selected ? "fill-amber-300" : "fill-gray-200 hover:fill-amber-200"
        }`}
        onClick={() => toggleRef.current(state)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault()
            toggleRef.current(state)
          }
        }}
      />
    )
  })
})

/** Drawn in screen pixels around the city's position. */
function CityMarker({ city, active }: { city: CityPoint; active: boolean }) {
  const side = labelSides[city.name]
  const [x, nameY, priceY] = labelPositions[side ?? "around"]

  return (
    <>
      <circle r={active ? 7 : 4.5} fill={priceLevel(city.price).dot} strokeWidth={3} className="transition-all" />
      <g data-label={city.name} textAnchor={side === "left" ? "end" : "middle"} strokeWidth={3} strokeOpacity={0.85}>
        <text x={x} y={nameY} fontSize={12} className="fill-gray-900 font-bold">
          {city.name}
        </text>
        <text x={x} y={priceY} fontSize={11} className="fill-gray-600 font-medium">
          {formatPrice(city.price)}
        </text>
      </g>
    </>
  )
}
