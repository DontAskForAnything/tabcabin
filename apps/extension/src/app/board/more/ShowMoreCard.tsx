import { Button, toast } from '@tabcabin/ui'
import { ChevronsDown } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useId } from 'react'
import { askShowMoreLater, stopAskingShowMore } from '@/db/showMoreAsk'
import { useT } from '@/i18n'
import { type ItemsPerGroup, updateSettings } from '@/settings/settings'
import { useUi } from '@/state/ui'
import { useFeedbackShown } from '../../feedback/useFeedbackShown'
import type { ActiveContext } from '../../useActive'
import { useShowMoreDue } from './useShowMoreDue'

/**
 * After a few "Show more" clicks in a week, a card in the corner offers to show more of every
 * group from the start. It waits for dialogs and the feedback question.
 */
export function ShowMoreCard({ active }: { active: ActiveContext }) {
  const t = useT()
  const titleId = useId()
  const settings = active.settings
  const due = useShowMoreDue(settings)
  const modal = useUi((s) => s.modal)
  const feedbackShown = useFeedbackShown()
  const shown = due && modal === null && !feedbackShown
  const limit = settings?.itemsPerGroup ?? 20

  const choose = (next: ItemsPerGroup) => {
    void stopAskingShowMore()
    void updateSettings({ itemsPerGroup: next })
    toast({
      title: next === 'all' ? t('more.allOn') : t('more.countOn', { count: next }),
      action: {
        label: t('common.undo'),
        onClick: () => void updateSettings({ itemsPerGroup: limit }),
      },
    })
  }

  return (
    <AnimatePresence>
      {shown && (
        <motion.section
          aria-labelledby={titleId}
          className="fixed right-6 bottom-6 z-40 flex w-[340px] flex-col gap-4 rounded-[18px] bg-raised p-[18px] text-ink shadow-pop"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ type: 'spring', stiffness: 420, damping: 36, delay: 0.6 }}
        >
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-accent-soft text-accent-ink">
              <ChevronsDown size={18} aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h2
                id={titleId}
                className="text-[15.5px] leading-snug font-semibold tracking-[-0.01em]"
              >
                {t('more.askTitle')}
              </h2>
              <p className="text-[13px] leading-[1.45] text-ink-3">{t('more.askText')}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => choose('all')}>
              {t('more.showAll')}
            </Button>
            {limit !== 'all' && limit < 50 && (
              <Button size="sm" onClick={() => choose(50)}>
                {t('more.showCount', { count: 50 })}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto text-ink-3"
              onClick={() => void askShowMoreLater()}
            >
              {t('more.notNow')}
            </Button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
