import ScatterPlot from "./scatterplot"
import { promises as fs } from "fs"

export type graphData = {
  x: number
  y: number
  label: string
}

const parseCSV = (text: string): graphData[] => {
  const lines = text.trim().split("\n")

  return lines.map((line) => {
    const values = line.split(",")
    const data: graphData = {
      x: parseFloat(values[0]),
      y: parseFloat(values[1]),
      label: values[2].trim(),
    }
    return data
  })
}

export default async function Home() {
  const file = await fs.readFile(process.cwd() + "/app/data1.csv", "utf8")

  const data = parseCSV(file)
  const { minX, maxX, minY, maxY } = data.reduce(
    (acc, point) => ({
      minX: Math.min(acc.minX, point.x),
      maxX: Math.max(acc.maxX, point.x),
      minY: Math.min(acc.minY, point.y),
      maxY: Math.max(acc.maxY, point.y),
    }),
    {
      minX: Infinity,
      maxX: -Infinity,
      minY: Infinity,
      maxY: -Infinity,
    },
  )
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <ScatterPlot data={data} limits={{ maxX, minX, maxY, minY }} />
    </div>
  )
}
