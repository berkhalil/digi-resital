'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

type SignaturePadProps = {
  onChange?: (value: string | null) => void
}

export default function SignaturePad({ onChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const [hasDrawn, setHasDrawn] = useState(false)

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = window.devicePixelRatio || 1
    const width = canvas.offsetWidth
    const height = canvas.offsetHeight
    canvas.width = width * ratio
    canvas.height = height * ratio
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.scale(ratio, ratio)
      ctx.lineWidth = 2
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#1f2937'
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, width, height)
    }
  }, [])

  useEffect(() => {
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    return () => window.removeEventListener('resize', resizeCanvas)
  }, [resizeCanvas])

  const getCoordinates = useCallback((event: PointerEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }, [])

  const startDrawing = useCallback(
    (event: PointerEvent) => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) return
      const coords = getCoordinates(event)
      if (!coords) return
      drawing.current = true
      ctx.beginPath()
      ctx.moveTo(coords.x, coords.y)
      setHasDrawn(true)
    },
    [getCoordinates]
  )

  const draw = useCallback(
    (event: PointerEvent) => {
      if (!drawing.current) return
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) return
      const coords = getCoordinates(event)
      if (!coords) return
      ctx.lineTo(coords.x, coords.y)
      ctx.stroke()
    },
    [getCoordinates]
  )

  const stopDrawing = useCallback(() => {
    if (!drawing.current) return
    drawing.current = false
    const canvas = canvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL('image/png')
    onChange?.(dataUrl)
  }, [onChange])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const handlePointerDown = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId)
      startDrawing(event)
    }

    const handlePointerMove = (event: PointerEvent) => draw(event)

    const handlePointerUp = (event: PointerEvent) => {
      canvas.releasePointerCapture(event.pointerId)
      stopDrawing()
    }

    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerup', handlePointerUp)
    canvas.addEventListener('pointerleave', handlePointerUp)

    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown)
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('pointerup', handlePointerUp)
      canvas.removeEventListener('pointerleave', handlePointerUp)
    }
  }, [draw, startDrawing, stopDrawing])

  const clear = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    setHasDrawn(false)
    onChange?.(null)
  }, [onChange])

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-3xl border-2 border-dashed border-purple-200 bg-white">
        <canvas
          ref={canvasRef}
          className="h-48 w-full"
          aria-label="Imza alani"
        />
        {!hasDrawn ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-purple-400">
            Parmak veya mouse ile imzanizi ciziniz
          </div>
        ) : null}
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={clear}
          className="inline-flex items-center rounded-full border border-purple-200 px-4 py-1.5 text-xs font-semibold text-purple-600 transition hover:bg-purple-50"
        >
          Temizle
        </button>
      </div>
    </div>
  )
}
