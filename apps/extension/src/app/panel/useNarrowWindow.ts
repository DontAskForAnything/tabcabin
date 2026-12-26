import { useEffect, useState } from 'react'

/** Below this width the open-tabs panel folds into the rail by itself (the setting stays). */
const NARROW_WINDOW = 960

/** Whether the window is narrower than `width`, kept up to date as it is resized. */
export function useNarrowWindow(width = NARROW_WINDOW): boolean {
  const query = `(max-width: ${width - 1}px)`
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setNarrow(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return narrow
}
