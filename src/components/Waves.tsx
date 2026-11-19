// Decorative navy, red and gold corner waves. Purely visual and hidden when printing.
function Wave({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 480 200"
      preserveAspectRatio="xMaxYMin meet"
      className={`no-print pointer-events-none absolute z-0 ${className}`}
    >
      <path d="M480 0 H268 C 306 58 388 106 480 96 Z" fill="#0D1B55" />
      <path d="M480 96 C 388 106 306 58 268 0 H250 C 288 76 382 128 480 116 Z" fill="#C41E3A" />
      <path d="M480 123 C 378 136 278 80 242 0" fill="none" stroke="#E3A92B" strokeWidth="2.5" />
    </svg>
  )
}

export default function Waves() {
  return (
    <>
      <Wave className="right-0 top-0 h-24 w-56 sm:h-40 sm:w-[28rem]" />
      <Wave className="bottom-0 left-0 h-24 w-56 rotate-180 sm:h-40 sm:w-[28rem]" />
    </>
  )
}
