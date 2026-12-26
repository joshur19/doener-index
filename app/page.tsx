import DoenerIndex from "@/components/doener-index"
import { donerPriceData } from "@/lib/data"
import { buildGermanyMap } from "@/lib/geo"

export default function Home() {
  return <DoenerIndex map={buildGermanyMap(donerPriceData)} />
}
