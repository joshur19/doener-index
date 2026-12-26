import { geoContains, geoMercator, geoPath } from "d3-geo"
import { feature } from "topojson-client"
import type { GeometryCollection, Topology } from "topojson-specification"
import type { Feature, Geometry } from "geojson"
import topology from "@/data/germany-regions.json"
import type { DonerPriceData } from "@/lib/data"
import { MAP_HEIGHT, MAP_WIDTH } from "@/lib/map-size"

const PADDING = 28

export interface StateShape {
  name: string
  path: string
  /** [[x0, y0], [x1, y1]] in map units */
  bounds: [[number, number], [number, number]]
  /** Where the state's name goes; null for city states, whose city is labelled. */
  label: [number, number] | null
}

export interface CityPoint extends DonerPriceData {
  x: number
  y: number
}

export interface GermanyMap {
  states: StateShape[]
  cities: CityPoint[]
}

/** Longitude and latitude of each state's name, kept clear of the city labels. */
const stateLabels: Record<string, [number, number]> = {
  "Baden-Württemberg": [9.0, 48.2],
  Bayern: [11.9, 48.85],
  Brandenburg: [13.75, 51.9],
  Hessen: [9.1, 50.75],
  "Mecklenburg-Vorpommern": [12.6, 53.65],
  Niedersachsen: [8.6, 52.72],
  "Nordrhein-Westfalen": [7.9, 51.65],
  "Rheinland-Pfalz": [7.3, 49.95],
  Saarland: [6.95, 49.38],
  Sachsen: [12.8, 50.7],
  "Sachsen-Anhalt": [11.8, 51.72],
  "Schleswig-Holstein": [9.6, 53.98],
  Thüringen: [10.95, 50.59],
}

/** Fails the build on bad data instead of publishing a broken map. */
function checkCities(cities: DonerPriceData[], states: Feature<Geometry, { name: string }>[]) {
  if (cities.length === 0) throw new Error("lib/data.ts: no cities")
  const ids = new Set<number>()
  for (const city of cities) {
    const fail = (problem: string): never => {
      throw new Error(`lib/data.ts: ${city.name}: ${problem}`)
    }
    if (ids.has(city.id)) fail(`duplicate id ${city.id}`)
    ids.add(city.id)
    if (!(city.price > 0 && city.price < 100)) fail(`implausible price ${city.price}`)
    const state = states.find(({ properties }) => properties.name === city.bundesland)
    if (!state) return fail(`unknown Bundesland "${city.bundesland}"`)
    if (!geoContains(state, [city.lng, city.lat])) fail(`coordinates are not in ${city.bundesland}`)
  }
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
  checkCities(cities, collection.features)

  const projection = geoMercator().fitExtent(
    [
      [PADDING, PADDING],
      [MAP_WIDTH - PADDING, MAP_HEIGHT - PADDING],
    ],
    collection,
  )
  const path = geoPath(projection).digits(1)

  return {
    states: collection.features.map((state) => {
      const label = stateLabels[state.properties.name]
      return {
        name: state.properties.name,
        path: path(state) ?? "",
        bounds: path.bounds(state),
        label: label ? projection(label) : null,
      }
    }),
    cities: cities.map((city) => {
      const [x, y] = projection([city.lng, city.lat])!
      return { ...city, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
    }),
  }
}
