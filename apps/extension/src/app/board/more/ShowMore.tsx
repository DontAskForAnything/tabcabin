import { Button, cn } from '@tabcabin/ui'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useT } from '@/i18n'

/**
 * Under a long group: the last items it shows fade out, with a button for the rest. Opened, the
 * same button closes it again.
 */
export function ShowMore({
  hidden,
  expanded,
  onToggle,
  fade = 'to-card',
  className,
}: {
  hidden: number
  expanded: boolean
  onToggle: () => void
  /** The colour the fade ends in: the background behind the items. */
  fade?: string
  className?: string
}) {
  const t = useT()
  if (hidden === 0 && !expanded) return null
  return (
    <div className={cn('relative flex justify-center pt-1.5', className)}>
      {hidden > 0 && (
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-full h-20 bg-gradient-to-b from-transparent',
            fade,
          )}
        />
      )}
      <Button
        size="sm"
        aria-expanded={expanded}
        icon={hidden > 0 ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        onClick={onToggle}
      >
        {hidden > 0 ? t('group.showMore', { count: hidden }) : t('group.showFewer')}
      </Button>
    </div>
  )
}
