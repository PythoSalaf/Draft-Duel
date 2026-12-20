import { useId } from 'react'
/** SVG-safe unique id prefix (useId returns colons, which break url(#...) in some engines). */
export const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '')
