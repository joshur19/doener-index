import { geoMercator, geoPath } from "d3-geo"
import { feature, merge } from "topojson-client"
import type { GeometryCollection, MultiPolygon, Polygon, Topology } from "topojson-specification"
import topology from "@/data/germany-regions.json"
import type { DonerPriceData } from "@/lib/data"
import { MAP_HEIGHT, MAP_WIDTH } from "@/lib/map-size"

const PADDING = 28

export interface StateShape {
  name: string
  path: string
  /** [[x0, y0], [x1, y1]] in map units */
  bounds: [[number, number], [number, number]]
}

export interface CityPoint extends DonerPriceData {
  x: number
  y: number
}

export interface GermanyMap {
  outline: string
  states: StateShape[]
  cities: CityPoint[]
}

/**
 * Projects the map once at build time, so the browser receives finished SVG
 * paths instead of downloading and projecting the TopoJSON itself.
 */
export function buildGermanyMap(cities: DonerPriceData[]): GermanyMap {
  const topo = topology as unknown as Topology<{
    states: GeometryCollection<{ name: string }>
  }>
  const states = topo.objects.states
  const collection = feature(topo, states)

  const projection = geoMercator().fitExtent(
    [
      [PADDING, PADDING],
      [MAP_WIDTH - PADDING, MAP_HEIGHT - PADDING],
    ],
    collection,
  )
  const path = geoPath(projection).digits(1)

  return {
    outline: path(merge(topo, states.geometries as (Polygon | MultiPolygon)[])) ?? "",
    states: collection.features.map((state) => ({
      name: state.properties.name,
      path: path(state) ?? "",
      bounds: path.bounds(state),
    })),
    cities: cities.map((city) => {
      const [x, y] = projection([city.lng, city.lat])!
      return { ...city, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
    }),
  }
}
