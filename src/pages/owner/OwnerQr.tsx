import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, Download, Printer } from 'lucide-react'
import { fetchCafeForEdit } from '../../lib/dashboardApi'
import type { CafeFull } from '../../lib/dashboardApi'
import { downloadText, downloadUrl } from '../../lib/download'
import QrImage, { QR_DARK, QR_LIGHT } from '../../components/QrImage'
import Spinner from '../../components/Spinner'
import { SITE_NAME } from '../../lib/config'
import { useOwner } from './OwnerLayout'

type Layout = 'poster' | 'cards'

function isValidAddress(value: string): boolean {
  const text = value.trim()
  return text.length > 0 && text.length <= 200 && /^https:\/\/[^\s]+$/i.test(text)
}

function rewardLine(cafe: CafeFull): string {
  return cafe.loyalty_reward
    ? `Collect ${cafe.stamps_required} stamps: ${cafe.loyalty_reward}`
    : `Collect ${cafe.stamps_required} stamps and earn a reward`
}

export default function OwnerQr() {
  const { cafe } = useOwner()
  const [full, setFull] = useState<CafeFull | null>(null)
  const [failed, setFailed] = useState(false)
  const [address, setAddress] = useState(`${window.location.origin}/`)
  const [layout, setLayout] = useState<Layout>('poster')
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchCafeForEdit(cafe.id)
      .then((data) => {
        if (cancelled) return
        if (data) setFull(data)
        else setFailed(true)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [cafe.id])

  if (failed) return <p className="surface text-sm text-red-800">We couldn't load this page. Please refresh.</p>
  if (!full) return <Spinner />

  const valid = isValidAddress(address)
  const url = address.trim()
  const fileBase = `${cafe.slug}-qr-code`
  const options = {
    errorCorrectionLevel: 'Q' as const,
    color: { dark: QR_DARK, light: QR_LIGHT },
  }

  async function downloadPng() {
    setMessage(null)
    setProblem(null)
    try {
      const dataUrl = await QRCode.toDataURL(url, { ...options, width: 2048, margin: 4 })
      downloadUrl(dataUrl, `${fileBase}.png`)
      setMessage('High-resolution PNG downloaded (2048 × 2048).')
    } catch {
      setProblem('Could not create the PNG. Please try again.')
    }
  }

  async function downloadSvg() {
    setMessage(null)
    setProblem(null)
    try {
      const svg = await QRCode.toString(url, { ...options, type: 'svg', margin: 4 })
      downloadText(svg, `${fileBase}.svg`, 'image/svg+xml')
      setMessage('SVG downloaded. It stays sharp at any print size.')
    } catch {
      setProblem('Could not create the SVG. Please try again.')
    }
  }

  async function copyAddress() {
    setMessage(null)
    setProblem(null)
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Address copied.')
    } catch {
      setProblem('Copying was blocked. Select the address and copy it by hand.')
    }
  }

  function printSign() {
    setMessage(null)
    setProblem(null)
    window.print()
  }

  return (
    <>
      <div className="no-print space-y-5">
        <section className="surface">
          <h2 className="text-xl font-semibold">Your QR code</h2>
          <p className="mt-1 text-sm text-charcoal/70">
            Customers scan this with their phone camera. It opens your join page, with no app to
            install.
          </p>

          <div className="mt-5 grid gap-6 sm:grid-cols-[auto,1fr]">
            <div className="mx-auto w-full max-w-[16rem] rounded-3xl border border-sand/70 bg-white p-3 shadow-soft sm:mx-0">
              {valid ? (
                <QrImage text={url} alt={`QR code that opens ${url}`} className="aspect-square w-full" margin={2} />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center p-4 text-center text-sm text-charcoal/60">
                  Enter a valid https:// address to see the QR code.
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="qr-address" className="label">
                  Address the QR code opens
                </label>
                <input
                  id="qr-address"
                  className="field font-mono text-sm"
                  inputMode="url"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
                {!valid && (
                  <p className="mt-1 text-sm text-red-700">Use an address starting with https://</p>
                )}
                <p className="mt-2 text-xs text-charcoal/55">
                  This is your website address. If you later move to your own domain, type the new
                  address here and print again. Codes you already printed keep opening the old
                  address.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-primary" onClick={downloadPng} disabled={!valid}>
                  <Download size={16} /> Download PNG
                </button>
                <button type="button" className="btn-secondary" onClick={downloadSvg} disabled={!valid}>
                  <Download size={16} /> Download SVG
                </button>
                <button type="button" className="btn-secondary" onClick={copyAddress} disabled={!valid}>
                  <Copy size={16} /> Copy address
                </button>
              </div>

              {message && <p role="status" className="rounded-xl bg-beige px-4 py-3 text-sm text-coffee-700">{message}</p>}
              {problem && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{problem}</p>}
            </div>
          </div>
        </section>

        <section className="surface">
          <h2 className="text-xl font-semibold">Print for your café</h2>
          <p className="mt-1 text-sm text-charcoal/70">
            Choose a layout and click Print. In the print window you can also choose "Save as PDF".
            Use A4 paper and set "Scale" to 100%.
          </p>

          <fieldset className="mt-4 space-y-2">
            <legend className="sr-only">Print layout</legend>
            <label className="flex items-start gap-3 text-sm">
              <input type="radio" name="layout" className="mt-0.5 accent-coffee-600" checked={layout === 'poster'} onChange={() => setLayout('poster')} />
              <span><strong>Counter sign:</strong> one large QR code on a single A4 page.</span>
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input type="radio" name="layout" className="mt-0.5 accent-coffee-600" checked={layout === 'cards'} onChange={() => setLayout('cards')} />
              <span><strong>Table cards:</strong> four smaller cards on one A4 page, to cut out.</span>
            </label>
          </fieldset>

          <button type="button" className="btn-primary mt-4" onClick={printSign} disabled={!valid}>
            <Printer size={16} /> Print
          </button>
        </section>
      </div>

      {valid && layout === 'poster' && (
        <div className="print-area">
          <div className="mx-auto flex h-[270mm] w-[190mm] flex-col items-center justify-center text-center">
            <p className="font-display text-[54pt] font-bold leading-none text-coffee-900">{SITE_NAME}</p>
            <p className="mt-4 font-display text-[26pt] text-coffee-700">Join our loyalty card</p>
            <QrImage text={url} alt="" className="my-[10mm] h-[120mm] w-[120mm]" margin={2} />
            <p className="text-[20pt] font-medium text-charcoal">Scan with your phone camera</p>
            <p className="mt-1 text-[14pt] text-charcoal/70">No app to download</p>
            <p className="mt-[8mm] text-[18pt] font-semibold text-coffee-700">{rewardLine(full)}</p>
            <p className="mt-[8mm] break-all font-mono text-[11pt] text-charcoal/60">{url}</p>
          </div>
        </div>
      )}

      {valid && layout === 'cards' && (
        <div className="print-area">
          <div className="mx-auto grid w-[190mm] grid-cols-2">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="flex h-[135mm] w-[95mm] flex-col items-center justify-center border border-dashed border-charcoal/40 p-[6mm] text-center"
              >
                <p className="font-display text-[26pt] font-bold leading-none text-coffee-900">{SITE_NAME}</p>
                <p className="mt-2 font-display text-[14pt] text-coffee-700">Join our loyalty card</p>
                <QrImage text={url} alt="" className="my-[5mm] h-[58mm] w-[58mm]" margin={2} />
                <p className="text-[12pt] font-medium text-charcoal">Scan with your phone camera</p>
                <p className="mt-[3mm] text-[10pt] font-semibold text-coffee-700">{rewardLine(full)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
