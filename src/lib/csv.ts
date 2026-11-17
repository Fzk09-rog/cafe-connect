type Cell = string | number | null

function safeCell(value: Cell): string {
  if (value === null) return ''
  let text = String(value)
  // Stop spreadsheet programs from running a name or note as a formula.
  const isIndianPhone = /^\+91[6-9]\d{9}$/.test(text)
  if (!isIndianPhone && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function toCsv(rows: Cell[][]): string {
  return rows.map((row) => row.map(safeCell).join(',')).join('\r\n')
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
