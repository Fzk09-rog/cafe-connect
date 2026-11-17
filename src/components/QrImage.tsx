import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

// Dark brown-charcoal on white keeps strong contrast so phones scan it easily.
export const QR_DARK = '#2B2623'
export const QR_LIGHT = '#FFFFFF'

interface QrImageProps {
  text: string
  alt: string
  className?: string
  margin?: number
}

export default function QrImage({ text, alt, className, margin = 2 }: QrImageProps) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    QRCode.toString(text, {
      type: 'svg',
      errorCorrectionLevel: 'Q',
      margin,
      color: { dark: QR_DARK, light: QR_LIGHT },
    })
      .then((svg) => {
        if (!cancelled) setSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
      })
      .catch(() => {
        if (!cancelled) setSrc(null)
      })
    return () => {
      cancelled = true
    }
  }, [text, margin])

  if (!src) return <div className={className} aria-hidden="true" />
  return <img src={src} alt={alt} className={className} />
}
