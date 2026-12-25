interface PaperChipsProps {
  year: string
  examType: string
  label?: string
  className: string
}

export default function PaperChips({ year, examType, label, className }: PaperChipsProps) {
  const chip = `${className} rounded-md text-xs font-medium`

  return (
    <>
      <span className={`${chip} bg-accent/20`}>{year}</span>
      <span className={`${chip} bg-primary/60 ${examType === "Unknown" ? "max-sm:hidden" : ""}`}>
        {examType}
      </span>
      {label && <span className={`${chip} bg-accent/20 wrap-anywhere`}>{label}</span>}
    </>
  )
}
