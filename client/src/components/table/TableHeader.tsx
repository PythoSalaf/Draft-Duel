/** ref: img1 (top season banner): label, title, segmented bar, "Phase n / 5". */
import { GlassPanel } from '../ui/GlassPanel'
import { PillProgress } from '../ui/PillProgress'
import { PHASES, type Status, type Table } from '../../store/gameStore'

const TITLE: Record<Status, string> = {
  Open: 'Gathering players', Dealing: 'Verified random deal', Drafting: 'Pick your three', Live: 'Round in progress', Settled: 'Final ranking',
}

export function TableHeader({ table }: { table: Table }) {
  const idx = PHASES.indexOf(table.status)
  return (
    <GlassPanel className="overflow-hidden">
      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-8 sm:px-7">
        <div className="min-w-0 sm:w-64">
          <div className="label-caps text-[12px]">{table.event ? table.name : `Table ${table.num}`}</div>
          <div key={table.status} className="num mt-0.5 animate-[fadeUp_.5s_ease-out] text-[28px] leading-none text-silver-100">{TITLE[table.status]}</div>
        </div>
        <div className="flex flex-1 items-center gap-1.5">
          {PHASES.map((p, i) => (
            <div key={p} className="flex-1">
              <PillProgress value={i < idx ? 1 : i === idx ? 0.55 : 0} height={7} tone={i < idx ? 'success' : 'violet'} />
              <div className={`mt-1.5 hidden text-[11px] uppercase tracking-wider sm:block ${i === idx ? 'text-silver-100' : 'text-silver-400/70'}`}>{p}</div>
            </div>
          ))}
        </div>
        <div className="num whitespace-nowrap text-[15px] text-silver-400">Phase {idx + 1} / 5</div>
      </div>
    </GlassPanel>
  )
}
