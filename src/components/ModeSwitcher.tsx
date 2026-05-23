import { modeConfig, useModeStore, type WorkMode } from '../store/modeStore'

const modeList: WorkMode[] = ['research', 'parttime', 'fitness']

const modeColors: Record<WorkMode, { bg: string; active: string; text: string }> = {
  research: {
    bg: 'bg-blue-100 hover:bg-blue-200',
    active: 'bg-blue-600 text-white shadow-md',
    text: 'text-blue-700',
  },
  parttime: {
    bg: 'bg-emerald-100 hover:bg-emerald-200',
    active: 'bg-emerald-600 text-white shadow-md',
    text: 'text-emerald-700',
  },
  fitness: {
    bg: 'bg-orange-100 hover:bg-orange-200',
    active: 'bg-orange-600 text-white shadow-md',
    text: 'text-orange-700',
  },
}

export default function ModeSwitcher() {
  const currentMode = useModeStore((s) => s.currentMode)
  const setMode = useModeStore((s) => s.setMode)

  return (
    <div className="flex items-center gap-1 rounded-full bg-slate-100 p-1">
      {modeList.map((mode) => {
        const isActive = currentMode === mode
        const colors = modeColors[mode]
        const config = modeConfig[mode]

        return (
          <button
            key={mode}
            type="button"
            onClick={() => setMode(mode)}
            className={[
              'rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200',
              isActive ? colors.active : `${colors.bg} ${colors.text}`,
            ].join(' ')}
            title={config.label}
          >
            {config.label}
          </button>
        )
      })}
    </div>
  )
}
