interface ClearFiltersButtonProps {
  onClick: () => void
  className?: string
  isLarge?: boolean
}

export default function ClearFiltersButton({
  onClick,
  className,
  isLarge,
}: ClearFiltersButtonProps) {
  const size = isLarge ? "text-sm px-4 py-2 rounded-lg" : "text-xs px-2 py-1.5 rounded-md"

  return (
    <button
      onClick={onClick}
      className={`${size} bg-secondary text-content/80 hover:bg-brand/10 hover:text-brand-text transition-colors ${className ?? ""}`}
    >
      Clear All Filters
    </button>
  )
}
