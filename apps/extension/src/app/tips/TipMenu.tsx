import { IconButton, Menu, MenuContent, MenuItem, MenuTrigger } from '@tabcabin/ui'
import { Ellipsis, EyeOff } from 'lucide-react'
import { useT } from '@/i18n'

/** The tip card's ⋯ menu: the way to stop the tips without opening Settings. */
export function TipMenu({ onNever }: { onNever: () => void }) {
  const t = useT()
  return (
    <Menu>
      <MenuTrigger asChild>
        <IconButton
          label={t('tips.options')}
          icon={<Ellipsis size={15} />}
          size="sm"
          tooltip={false}
          className="text-accent-ink hover:bg-card/60 data-[state=open]:bg-card/60"
        />
      </MenuTrigger>
      <MenuContent align="end" className="min-w-[220px]">
        <MenuItem icon={<EyeOff size={15} />} onSelect={onNever}>
          {t('tips.never')}
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}
