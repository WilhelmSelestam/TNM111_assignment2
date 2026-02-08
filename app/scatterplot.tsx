"use client"

import { useEffect, useRef, useState } from "react"
import { graphData } from "./page"

type ScatterPlotProps = {
  data: graphData[]
  limits: { maxX: number; minX: number; maxY: number; minY: number }
}

const ScatterPlot = ({ data, limits }: ScatterPlotProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hoveredPoint, setHoveredPoint] = useState<graphData | null>(null)
  const [selectedPoint, setSelectedPoint] = useState<graphData | null>(null)
  const [ctrlSelectedPoint, setCtrlSelectedPoint] = useState<graphData | null>(
    null,
  )
  const [nearestNeighbors, setNearestNeighbors] = useState<graphData[]>([])

  const width = 1000
  const height = 600
  const padding = 50
  const pointRadius = 6
  const xScale = 100
  const yScale = 100

  const xRange = limits.maxX - limits.minX
  const yRange = limits.maxY - limits.minY

  const labels = [...new Set(data.map((point) => point.label))]
  const shapes = ["circle", "square", "triangle", "diamond"]

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // draw(ctx, mapX(0), mapY(0))
    draw(ctx, width / 2, height / 2)
  }, [])

  const mapX = (value: number) =>
    padding + ((value - limits.minX) / xRange) * (width - 2 * padding)
  const mapY = (value: number) =>
    height - padding - ((value - limits.minY) / yRange) * (height - 2 * padding)

  const unmapX = (px: number) =>
    limits.minX + ((px - padding) / (width - 2 * padding)) * xRange
  const unmapY = (py: number) =>
    limits.minY + ((height - padding - py) / (height - 2 * padding)) * yRange

  function draw(ctx: CanvasRenderingContext2D, x: number, y: number) {
    ctx.clearRect(0, 0, width, height)

    x = Math.max(padding, Math.min(width - padding, x))
    y = Math.max(padding, Math.min(height - padding, y))

    ctx.beginPath()
    ctx.strokeStyle = "#333"
    ctx.moveTo(x, padding)
    ctx.lineTo(x, height - padding)
    ctx.moveTo(padding, y)
    ctx.lineTo(width - padding, y)
    ctx.stroke()

    ctx.strokeStyle = "#333"
    ctx.beginPath()
    ctx.lineWidth = 2
    for (let i = 1; i <= width / xScale; i++) {
      ctx.moveTo(x + i * xScale, y)
      ctx.lineTo(x + i * xScale, y + 10)
    }
    for (let i = 1; i <= width / xScale; i++) {
      ctx.moveTo(x - i * xScale, y)
      ctx.lineTo(x - i * xScale, y + 10)
    }
    ctx.stroke()

    ctx.strokeStyle = "grey"
    ctx.beginPath()
    ctx.lineWidth = 2
    for (let i = 1; i <= (height + padding) / yScale; i++) {
      ctx.moveTo(x, y + i * yScale)
      ctx.lineTo(x + 10, y + i * yScale)
    }
    for (let i = 1; i <= (height - padding) / yScale; i++) {
      ctx.moveTo(x, y - i * yScale)
      ctx.lineTo(x + 10, y - i * yScale)
    }
    ctx.stroke()

    ctx.fillStyle = "red"
    ctx.font = "12px Arial"
    ctx.textAlign = "center"
    ctx.textBaseline = "top"

    for (let i = 1; i <= width / xScale; i++) {
      const px = x + i * xScale
      if (px >= padding && px <= width - padding)
        ctx.fillText(unmapX(px).toFixed(1), px, y + 12)

      const nx = x - i * xScale
      if (nx >= padding && nx <= width - padding)
        ctx.fillText(unmapX(nx).toFixed(1), nx, y + 12)
    }

    ctx.textAlign = "right"
    ctx.textBaseline = "middle"

    for (let i = 1; i <= height / yScale; i++) {
      const py = y + i * yScale
      if (py >= padding && py <= height - padding)
        ctx.fillText(unmapY(py).toFixed(1), x - 12, py)

      const ny = y - i * yScale
      if (ny >= padding && ny <= height - padding)
        ctx.fillText(unmapY(ny).toFixed(1), x - 12, ny)
    }

    data.forEach((point) => {
      const px = mapX(point.x)
      const py = mapY(point.y)

      const isHovered =
        hoveredPoint && hoveredPoint.x === point.x && hoveredPoint.y === point.y
      const isNeighbor = nearestNeighbors.includes(point)

      ctx.beginPath()

      if (isHovered) {
        ctx.fillStyle = "white"
      } else if (isNeighbor) {
        ctx.fillStyle = "yellow"
      } else if (x <= px && y <= py) {
        ctx.fillStyle = "green"
      } else if (x <= px && y >= py) {
        ctx.fillStyle = "red"
      } else if (x >= px && y <= py) {
        ctx.fillStyle = "purple"
      } else {
        ctx.fillStyle = "orange"
      }
      const radius = isHovered ? pointRadius + 3 : pointRadius
      const shapeIndex = labels.indexOf(point.label) % shapes.length

      if (!selectedPoint && !isHovered && !isNeighbor) ctx.fillStyle = "white"

      drawShape(ctx, px, py, radius, shapes[shapeIndex])

      if (selectedPoint && point === selectedPoint) {
        ctx.lineWidth = 3
        ctx.strokeStyle = "white"
        ctx.stroke()
      }
    })
    if (hoveredPoint) {
      ctx.fillStyle = "white"
      ctx.font = "bold 14px Arial"
      ctx.fillText(
        `Label: ${hoveredPoint.label}`,
        mapX(hoveredPoint.x) + 12,
        mapY(hoveredPoint.y) - 20,
      )
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (selectedPoint) {
      draw(ctx, mapX(selectedPoint.x), mapY(selectedPoint.y))
    } else draw(ctx, mapX(0), mapY(0))
  }, [hoveredPoint, selectedPoint, nearestNeighbors])

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()

    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top

    let found = null

    data.forEach((point) => {
      const px = mapX(point.x)
      const py = mapY(point.y)

      const dist = Math.sqrt((mouseX - px) ** 2 + (mouseY - py) ** 2)

      if (dist < pointRadius + 2) {
        found = point
      }
    })

    setHoveredPoint(found)
  }

  const handleMouseClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()

    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top

    let found: graphData | null = null

    data.forEach((point) => {
      const px = mapX(point.x)
      const py = mapY(point.y)

      const dist = Math.sqrt((mouseX - px) ** 2 + (mouseY - py) ** 2)

      if (dist < pointRadius + 2) {
        found = point
      }
    })

    if (e.ctrlKey && found) {
      const target: graphData = found

      const neighbors = [...data]
        .map((p) => ({
          point: p,
          dist: Math.sqrt((p.x - target.x) ** 2 + (p.y - target.y) ** 2),
        }))
        .sort((a, b) => a.dist - b.dist)
        .slice(1, 6)

      setCtrlSelectedPoint(target)
      setNearestNeighbors(neighbors.map((n) => n.point))

      if (target === ctrlSelectedPoint) {
        setNearestNeighbors([])
        setCtrlSelectedPoint(null)
      }
    } else {
      setSelectedPoint(found)
      // setNearestNeighbors([])
    }
  }

  function drawShape(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    shape: string,
  ) {
    ctx.beginPath()
    if (shape === "circle") {
      ctx.arc(x, y, r, 0, Math.PI * 2)
    } else if (shape === "square") {
      ctx.rect(x - r, y - r, r * 2, r * 2)
    } else if (shape === "triangle") {
      ctx.moveTo(x, y - r)
      ctx.lineTo(x + r, y + r)
      ctx.lineTo(x - r, y + r)
      ctx.closePath()
    } else if (shape === "diamond") {
      ctx.moveTo(x, y - r)
      ctx.lineTo(x + r, y)
      ctx.lineTo(x, y + r)
      ctx.lineTo(x - r, y)
      ctx.closePath()
    }
    ctx.fill()
  }

  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredPoint(null)}
        onMouseDown={handleMouseClick}
        style={{ border: "1px solid #ccc", cursor: "crosshair" }}
      />
      <div style={{ display: "flex", gap: "20px", marginTop: "10px" }}>
        {labels.map((label, i) => (
          <LegendItem
            key={label}
            shape={shapes[i % shapes.length]}
            label={label}
          />
        ))}
      </div>
    </div>
  )
}

const LegendItem = ({ shape, label }: { shape: string; label: string }) => {
  const renderShape = () => {
    switch (shape) {
      case "circle":
        return <circle cx="10" cy="10" r="6" />
      case "square":
        return <rect x="4" y="4" width="12" height="12" />
      case "triangle":
        return <polygon points="10,4 16,16 4,16" />
      case "diamond":
        return <polygon points="10,3 17,10 10,17 3,10" />
      default:
        return null
    }
  }
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <svg width="20" height="20" style={{ marginRight: "8px" }}>
        <g fill="white">{renderShape()}</g>
      </svg>
      <span style={{ fontSize: "14px", fontFamily: "Arial" }}>{label}</span>
    </div>
  )
}

export default ScatterPlot
