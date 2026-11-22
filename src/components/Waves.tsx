// Decorative navy, red and gold ribbons plus soft background bands. Purely visual; hidden when printing.
function Ribbon({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 480 160"
      preserveAspectRatio="xMaxYMin meet"
      className={`no-print pointer-events-none absolute z-0 ${className}`}
    >
      <path d="M480 0 H268 C 300 54 380 108 480 100 Z" fill="#0D1B55" />
      <path d="M480 100 C 380 108 300 54 268 0 H248 C 282 80 378 132 480 120 Z" fill="#C41E3A" />
      <path d="M480 127 C 376 140 276 84 240 0" fill="none" stroke="#E3A92B" strokeWidth="2.5" />
      <path d="M480 138 C 372 152 270 92 230 0" fill="none" stroke="#E3A92B" strokeOpacity="0.45" strokeWidth="1.2" />
    </svg>
  )
}

export default function Waves() {
  return (
    <>
      {/* faint light bands, like the soft ribbons behind the header in the design */}
      <svg
        aria-hidden="true"
        viewBox="0 0 800 200"
        preserveAspectRatio="none"
        className="no-print pointer-events-none absolute left-0 top-0 z-0 h-48 w-full"
      >
        <path d="M-40 150 C 160 70 330 170 560 60 C 650 20 730 30 840 0" fill="none" stroke="#E8ECF8" strokeWidth="40" strokeLinecap="round" />
        <path d="M-40 70 C 140 20 260 90 420 20" fill="none" stroke="#EEF1FA" strokeWidth="26" strokeLinecap="round" />
      </svg>

      {/* top right on every screen */}
      <Ribbon className="right-0 top-0 h-28 w-72 sm:h-44 sm:w-[30rem]" />
      {/* bottom right on phones, bottom left on larger screens */}
      <Ribbon className="bottom-0 right-0 h-24 w-60 -scale-y-100 sm:hidden" />
      <Ribbon className="bottom-0 left-0 hidden h-44 w-[30rem] rotate-180 sm:block" />
    </>
  )
}
