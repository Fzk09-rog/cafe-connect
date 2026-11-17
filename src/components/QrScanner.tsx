import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'
import { Loader2, X } from 'lucide-react'

interface QrScannerProps {
  onResult: (text: string) => void
  onClose: () => void
}

function cameraProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Camera permission was blocked. Allow the camera for this site in your browser settings, or type the ID instead.'
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'No camera was found on this device. Type the ID instead.'
  }
  return 'The camera could not be started. Type the ID instead.'
}

export default function QrScanner({ onResult, onClose }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const resultRef = useRef(onResult)
  const [starting, setStarting] = useState(true)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    resultRef.current = onResult
  })

  useEffect(() => {
    let stream: MediaStream | null = null
    let frame = 0
    let stopped = false
    let lastScan = 0

    const stopCamera = () => {
      stopped = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach((track) => track.stop())
    }

    async function start() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setProblem('This browser cannot use the camera here. Type the ID instead.')
        setStarting(false)
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        setStarting(false)

        const tick = (time: number) => {
          if (stopped) return
          frame = requestAnimationFrame(tick)
          if (time - lastScan < 120) return
          lastScan = time
          const v = videoRef.current
          const canvas = canvasRef.current
          if (!v || !canvas || v.readyState < 2 || v.videoWidth === 0) return
          const scale = Math.min(1, 640 / v.videoWidth)
          const width = Math.floor(v.videoWidth * scale)
          const height = Math.floor(v.videoHeight * scale)
          canvas.width = width
          canvas.height = height
          const context = canvas.getContext('2d', { willReadFrequently: true })
          if (!context) return
          context.drawImage(v, 0, 0, width, height)
          const image = context.getImageData(0, 0, width, height)
          const found = jsQR(image.data, width, height, { inversionAttempts: 'dontInvert' })
          if (found && found.data) {
            stopCamera()
            resultRef.current(found.data)
          }
        }
        frame = requestAnimationFrame(tick)
      } catch (error) {
        if (!stopped) {
          setProblem(cameraProblem(error))
          setStarting(false)
        }
      }
    }

    start()
    return stopCamera
  }, [])

  return (
    <div className="space-y-3 rounded-2xl bg-beige/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-coffee-900">Point the camera at the card's QR code</p>
        <button type="button" className="btn-secondary !px-3 !py-1.5" onClick={onClose}>
          <X size={14} /> Close
        </button>
      </div>

      {problem ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {problem}
        </p>
      ) : (
        <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-charcoal">
          <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
          {starting && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-cream">
              <Loader2 size={18} className="animate-spin" /> Starting camera…
            </div>
          )}
          <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-cream/70" />
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
