"use client"

import { memo, useEffect, useMemo, useRef, useState } from "react"
import type { PointerEvent } from "react"
import { select } from "d3-selection"
import { zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom"
import "d3-transition"
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react"
import type { CityPoint, GermanyMap } from "@/lib/geo"
import { MAP_HEIGHT, MAP_WIDTH } from "@/lib/map-size"
import { averagePrice, formatDifference, formatPrice, priceColor } from "@/lib/prices"

const MAX_ZOOM = 8
const SLAB_DEPTH = 14

/** Labels sit right of the city unless a neighbour needs the space. */
const labelSides: Record<string, "left" | "right"> = {
  Düsseldorf: "left",
  Leipzig: "left",
  Bremen: "left",
}

interface DeutschlandMapProps {
  map: GermanyMap
  selectedState: string | null
  onSelectState: (state: string | null) => void
  activeCityId: number | null
}

interface Tooltip {
  x: number
  y: number
  title: string
  value: string
  detail?: string
}

type ShowTooltip = (event: PointerEvent, content: Omit<Tooltip, "x" | "y">) => void

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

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
  const [tooltip, setTooltip] = useState<Tooltip | null>(null)

  useEffect(() => {
    const svg = select(svgRef.current!)
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, MAX_ZOOM])
      .extent([
        [0, 0],
        [MAP_WIDTH, MAP_HEIGHT],
      ])
      .translateExtent([
        [0, 0],
        [MAP_WIDTH, MAP_HEIGHT],
      ])
      // Leave plain scrolling to the page: the wheel zooms only with Ctrl/Cmd
      // (or a trackpad pinch), and one finger pans only once zoomed in.
      .filter(function (event) {
        if (event.type === "wheel") return event.ctrlKey || event.metaKey
        if (event.type === "touchstart") {
          return event.touches.length > 1 || svgRef.current!.dataset.zoomed === "true"
        }
        return !event.button && !event.ctrlKey
      })
      .on("zoom", (event) => {
        setTransform(event.transform)
        setTooltip(null)
      })

    zoomRef.current = behavior
    svg.call(behavior).on("dblclick.zoom", null)
    return () => {
      svg.interrupt().on(".zoom", null)
    }
  }, [])

  // Labels and spits keep a constant size on screen, whatever the map's size.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setPixelsPerUnit(Math.min(width / MAP_WIDTH, height / MAP_HEIGHT) || 1)
    })
    observer.observe(containerRef.current!)
    return () => observer.disconnect()
  }, [])

  // Fly to the selected state, or back out to the whole country.
  useEffect(() => {
    let target = zoomIdentity
    const state = map.states.find(({ name }) => name === selectedState)
    if (state) {
      const [[x0, y0], [x1, y1]] = state.bounds
      const scale = Math.min(5, 0.75 / Math.max((x1 - x0) / MAP_WIDTH, (y1 - y0) / MAP_HEIGHT))
      target = zoomIdentity
        .translate(MAP_WIDTH / 2, MAP_HEIGHT / 2)
        .scale(Math.max(1, scale))
        .translate(-(x0 + x1) / 2, -(y0 + y1) / 2)
    }
    select(svgRef.current!)
      .transition()
      .duration(prefersReducedMotion() ? 0 : 650)
      .call(zoomRef.current!.transform, target)
  }, [selectedState, map.states])

  const zoomBy = (factor: number) =>
    select(svgRef.current!)
      .transition()
      .duration(prefersReducedMotion() ? 0 : 250)
      .call(zoomRef.current!.scaleBy, factor)

  const reset = () => {
    onSelectState(null)
    select(svgRef.current!)
      .transition()
      .duration(prefersReducedMotion() ? 0 : 650)
      .call(zoomRef.current!.transform, zoomIdentity)
  }

  const handlers = useMemo(() => {
    const show: ShowTooltip = (event, content) => {
      // Touch has no hover; tapping selects the state and filters the list.
      if (event.pointerType === "touch") return
      const box = containerRef.current!.getBoundingClientRect()
      const x = Math.min(Math.max(event.clientX - box.left, 110), box.width - 110)
      setTooltip({ ...content, x, y: event.clientY - box.top })
    }
    return { show, hide: () => setTooltip(null) }
  }, [])

  const average = averagePrice(map.cities)
  const zoomed = transform.k > 1.01
  const compact = pixelsPerUnit < 0.8 && transform.k < 1.8
  // A little larger on big screens, where there is room between the cities.
  const markerSize = Math.min(1.25, Math.max(1, pixelsPerUnit * 1.1))
  const markerScale = markerSize / (transform.k * pixelsPerUnit)
  // Draw north to south so spits further south overlap those behind them.
  const cities = useMemo(() => [...map.cities].sort((a, b) => a.y - b.y), [map.cities])

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        data-zoomed={zoomed}
        role="group"
        aria-label="Karte der Dönerpreise nach Bundesland"
        className={`h-full w-full select-none ${zoomed ? "cursor-grab touch-none active:cursor-grabbing" : "touch-pan-y"}`}
      >
        <g transform={transform.toString()}>
          <StateLayer
            map={map}
            selectedState={selectedState}
            onSelectState={onSelectState}
            showTooltip={handlers.show}
            hideTooltip={handlers.hide}
          />
          {cities.map((city) => (
            <g
              key={city.id}
              transform={`translate(${city.x} ${city.y}) scale(${markerScale})`}
              className="transition-opacity duration-300"
              opacity={selectedState && city.bundesland !== selectedState ? 0.25 : 1}
            >
              <CityMarker
                city={city}
                compact={compact}
                active={city.id === activeCityId}
                onClick={() => onSelectState(city.bundesland)}
                onPointerMove={(event) =>
                  handlers.show(event, {
                    title: city.name,
                    value: formatPrice(city.price),
                    detail: `${formatDifference(city.price - average)} zum Durchschnitt`,
                  })
                }
                onPointerLeave={handlers.hide}
              />
            </g>
          ))}
        </g>
      </svg>

      {tooltip && (
        <div
          role="presentation"
          className="pointer-events-none absolute z-10 w-max max-w-[13rem] -translate-x-1/2 rounded-lg bg-joghurt px-3 py-2 text-sm text-kohl shadow-lg"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: `translate(-50%, ${tooltip.y < 110 ? "24px" : "calc(-100% - 14px)"})`,
          }}
        >
          <p className="text-lg font-bold leading-tight">{tooltip.value}</p>
          <p className="font-medium">{tooltip.title}</p>
          {tooltip.detail && <p>{tooltip.detail}</p>}
        </div>
      )}

      <div className="absolute bottom-4 right-4 flex flex-col gap-2 lg:bottom-6 lg:left-6 lg:right-auto">
        <MapButton label="Ganz Deutschland zeigen" onClick={reset} disabled={!zoomed && !selectedState}>
          <Maximize2 className="h-5 w-5" aria-hidden="true" />
        </MapButton>
        <MapButton label="Vergrößern" onClick={() => zoomBy(1.6)} disabled={transform.k >= MAX_ZOOM}>
          <ZoomIn className="h-5 w-5" aria-hidden="true" />
        </MapButton>
        <MapButton label="Verkleinern" onClick={() => zoomBy(1 / 1.6)} disabled={!zoomed}>
          <ZoomOut className="h-5 w-5" aria-hidden="true" />
        </MapButton>
      </div>
    </div>
  )
}

function MapButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="grid h-11 w-11 place-items-center rounded-lg bg-kohl-light text-joghurt transition-colors hover:bg-kohl-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-glut disabled:text-kohl-line disabled:hover:bg-kohl-light"
    >
      {children}
    </button>
  )
}

interface StateLayerProps {
  map: GermanyMap
  selectedState: string | null
  onSelectState: (state: string | null) => void
  showTooltip: ShowTooltip
  hideTooltip: () => void
}

/** Memoised: panning and zooming only move the parent group. */
const StateLayer = memo(function StateLayer({
  map,
  selectedState,
  onSelectState,
  showTooltip,
  hideTooltip,
}: StateLayerProps) {
  const states = map.states.map((state) => {
    const cities = map.cities.filter((city) => city.bundesland === state.name)
    return { ...state, cities, average: cities.length ? averagePrice(cities) : null }
  })
  const selected = states.find((state) => state.name === selectedState)

  return (
    <>
      <defs>
        <path id="germany-outline" d={map.outline} />
        <pattern id="no-data" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="#3a1f35" />
          <rect width="2" height="7" fill="#5e3b57" />
        </pattern>
      </defs>

      {/* The country as a thick flatbread: its outline stacked downwards. */}
      <g fill="#4d2412" stroke="#4d2412" aria-hidden="true">
        {Array.from({ length: SLAB_DEPTH / 2 }, (_, i) => (
          <use key={i} href="#germany-outline" y={SLAB_DEPTH - i * 2} />
        ))}
      </g>

      {states.map((state) => {
        const value = state.average === null ? "Keine Daten" : formatPrice(state.average)
        const toggle = () => onSelectState(state.name === selectedState ? null : state.name)
        return (
          <path
            key={state.name}
            d={state.path}
            role="button"
            tabIndex={0}
            aria-pressed={state.name === selectedState}
            aria-label={`${state.name}: ${value}`}
            fill={state.average === null ? "url(#no-data)" : priceColor(state.average)}
            stroke="#23101f"
            strokeWidth={1.5}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="cursor-pointer outline-none transition-[filter] duration-200 hover:brightness-110 focus-visible:stroke-joghurt focus-visible:[stroke-width:3]"
            onClick={toggle}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                toggle()
              }
            }}
            onPointerMove={(event) =>
              showTooltip(event, {
                title: state.name,
                value,
                detail: state.cities.length > 1 ? `Schnitt aus ${state.cities.length} Städten` : undefined,
              })
            }
            onPointerLeave={hideTooltip}
          />
        )
      })}

      {selected && (
        <path
          d={selected.path}
          fill="none"
          stroke="#fff4e6"
          strokeWidth={3}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          pointerEvents="none"
        />
      )}
    </>
  )
})

interface CityMarkerProps {
  city: CityPoint
  compact: boolean
  active: boolean
  onClick: () => void
  onPointerMove: (event: PointerEvent) => void
  onPointerLeave: () => void
}

const MEAT = "M-4 -6 L-9 -25 Q-9 -30 0 -30 Q9 -30 9 -25 L4 -6 Q0 -4 -4 -6Z"

/** A döner spit standing on the city, drawn in screen pixels from its base. */
function CityMarker({ city, compact, active, onClick, onPointerMove, onPointerLeave }: CityMarkerProps) {
  const left = labelSides[city.name] === "left"
  // On phones prices go below the spit, except here: Köln stands right there.
  const crowded = city.name === "Düsseldorf"
  const clipId = `meat-${city.id}`

  return (
    <g
      className="city cursor-pointer"
      data-active={active}
      onClick={onClick}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <rect x={-14} y={-38} width={28} height={42} fill="transparent" />
      <g className="spit" style={{ animationDelay: `${Math.round(city.y * 0.6)}ms` }}>
        <g className="transition-transform duration-200" style={{ transform: `scale(${(compact ? 0.72 : 1) * (active ? 1.3 : 1)})` }}>
          <clipPath id={clipId}>
            <path d={MEAT} />
          </clipPath>
          <ellipse rx={8} ry={2.6} fill="#23101f" opacity={0.55} />
          <path d="M0 0V-37" stroke="#23101f" strokeWidth={5} strokeLinecap="round" />
          <path d={MEAT} fill="#23101f" stroke="#23101f" strokeWidth={6} strokeLinejoin="round" />
          <path d={MEAT} fill={priceColor(city.price)} stroke="#fff4e6" strokeWidth={3} strokeLinejoin="round" paintOrder="stroke" />
          <g clipPath={`url(#${clipId})`}>
            <path
              className="spit-cuts"
              d="M-27 -22l9 -3l9 3l9 -3l9 3l9 -3l9 3M-27 -15l9 -3l9 3l9 -3l9 3l9 -3l9 3M-27 -9l9 -3l9 3l9 -3l9 3l9 -3l9 3"
              fill="none"
              stroke="#23101f"
              strokeOpacity={0.45}
              strokeWidth={1.6}
            />
          </g>
          <path d="M0 0V-5M0 -30V-37" stroke="#fff4e6" strokeWidth={2} strokeLinecap="round" />
        </g>
      </g>
      <g
        textAnchor={left && (!compact || crowded) ? "end" : compact ? "middle" : "start"}
        fill="#fff4e6"
        stroke="#23101f"
        strokeWidth={4}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {compact ? (
          <text x={crowded ? -11 : 0} y={crowded ? -8 : 13} className="text-[12px] font-bold">
            {formatPrice(city.price)}
          </text>
        ) : (
          <>
            <text x={left ? -13 : 13} y={-18} className="text-[13px] font-semibold">
              {city.name}
            </text>
            <text x={left ? -13 : 13} y={-2} className="font-display text-[16px]">
              {formatPrice(city.price)}
            </text>
          </>
        )}
      </g>
    </g>
  )
}
