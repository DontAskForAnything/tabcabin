import { Plus } from 'lucide-react'
import { Fragment, useMemo } from 'react'
import { Button, cn } from '@tabcabin/ui'
import { CabinMark } from '@/app/shared/CabinMark'
import { useBoard } from '@/db/hooks'
import { useBrokenLinks } from '@/db/linkChecks'
import { useT } from '@/i18n'
import type { ActiveContext } from '../useActive'
import { CollectionsView } from '../collections/CollectionsView'
import { GroupDropLine } from '../dnd/DropMarkers'
import { useGroupInsertIndex } from '../dnd/hooks'
import { useBoardActions } from './actions'
import { BoardContext } from './BoardContext'
import { GroupCard } from './group/GroupCard'
import { InboxColumn } from './inbox/InboxColumn'
import { useInbox } from './inbox/useInbox'
import { eagerCount, LazyGroup } from './lazy/LazyGroup'
import { NewGroupColumn } from './group/NewGroupColumn'
import { filterByTags } from '../tags/filterBoard'
import { useTagFilter } from '../tags/useTagFilter'
import { DEFAULT_SETTINGS } from '@/settings/settings'
import { DEFAULT_GROUP_WIDTH } from './group/width'

export function BoardView({ active, compact }: { active: ActiveContext; compact: boolean }) {
  const t = useT()
  const tagFilter = useTagFilter()
  const board = useBoard(active.category?.id)
  const groups = useMemo(() => board && filterByTags(board, tagFilter), [board, tagFilter])
  const allInbox = useInbox()
  // The Inbox only shows while something in it fits the filter.
  const inbox = useMemo(() => {
    const shown = allInbox && filterByTags([allInbox], tagFilter)[0]
    return shown?.items.length ? shown : undefined
  }, [allInbox, tagFilter])
  const broken = useBrokenLinks(active.settings?.checkLinks === true)
  const actions = useBoardActions(active)
  const insertAt = useGroupInsertIndex(active.category?.id ?? '')
  const context = useMemo(
    () => ({
      actions,
      groups: (groups ?? []).map((group) => ({
        id: group.id,
        title: group.title,
        emoji: group.emoji,
      })),
      broken,
    }),
    [actions, groups, broken],
  )
  if (!groups) return null

  if (groups.length === 0 && !inbox)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 pb-24 text-center">
        <CabinMark size={56} />
        <h2 className="text-[19px] font-semibold tracking-[-0.015em]">{t('empty.category')}</h2>
        <p className="max-w-[360px] text-[14px] text-ink-3">{t('empty.categoryHint')}</p>
        <Button
          variant="primary"
          icon={<Plus size={16} />}
          onClick={() => void actions.createGroup()}
        >
          {t('group.new')}
        </Button>
      </div>
    )

  const view = (active.category && active.settings?.viewModes[active.category.id]) || 'board'
  if (view === 'collections')
    return (
      <BoardContext.Provider value={context}>
        <CollectionsView
          groups={groups}
          inbox={inbox}
          actions={actions}
          active={active}
          compact={compact}
        />
      </BoardContext.Provider>
    )

  const axis = compact ? 'y' : 'x'
  const eager = eagerCount(axis, DEFAULT_GROUP_WIDTH)
  const limit = active.settings?.itemsPerGroup ?? DEFAULT_SETTINGS.itemsPerGroup
  return (
    <BoardContext.Provider value={context}>
      <div
        data-lazy-root={compact ? undefined : ''}
        className={cn(
          'flex flex-1 gap-5 pb-7 dense:gap-3.5',
          compact ? 'flex-col px-4' : 'items-start overflow-x-auto px-7 pt-1.5',
        )}
      >
        {inbox && <InboxColumn inbox={inbox} actions={actions} active={active} compact={compact} />}
        {groups.map((group, index) => (
          <Fragment key={group.id}>
            {insertAt === index && <GroupDropLine axis={compact ? 'y' : 'x'} />}
            <LazyGroup
              group={group}
              eager={index < eager}
              axis={axis}
              width={compact ? undefined : (group.width ?? DEFAULT_GROUP_WIDTH)}
              limit={limit}
            >
              <GroupCard
                group={group}
                index={index}
                actions={actions}
                active={active}
                compact={compact}
              />
            </LazyGroup>
          </Fragment>
        ))}
        {insertAt !== null && insertAt >= groups.length && (
          <GroupDropLine axis={compact ? 'y' : 'x'} />
        )}
        <NewGroupColumn
          onCreate={() => void actions.createGroup()}
          label={t('group.new')}
          hint={t('group.newHint')}
        />
      </div>
    </BoardContext.Provider>
  )
}
