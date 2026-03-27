import type { Work } from '../types'
import { X, Trophy } from 'lucide-react'

interface Props {
  works: Work[]
  onClose: () => void
}

export default function MiniRanking({ works, onClose }: Props) {
  const sorted = [...works].sort((a, b) => b.voteCount - a.voteCount)
  const max = sorted[0]?.voteCount || 1

  return (
    <div className="bg-cloud rounded-2xl shadow-2xl border border-cloud-deep p-5 animate-fade-in-up">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
          <Trophy size={14} className="text-gold" />
          实时排名
        </h3>
        <button onClick={onClose} className="text-ink-muted hover:text-ink transition-colors">
          <X size={16} />
        </button>
      </div>
      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
        {sorted.slice(0, 8).map((w, i) => (
          <div key={w.id} className="flex items-center gap-3">
            <span className={`w-5 text-xs font-bold text-center ${
              i === 0 ? 'text-gold' : i === 1 ? 'text-silver' : i === 2 ? 'text-bronze' : 'text-ink-muted'
            }`}>
              {i + 1}
            </span>
            <span className="text-xs font-mono text-ink-muted w-10">
              #{String(w.serialNo).padStart(3, '0')}
            </span>
            <div className="flex-1 h-5 bg-cloud-deep/50 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  i === 0 ? 'bg-gold' : i === 1 ? 'bg-silver' : i === 2 ? 'bg-bronze' : 'bg-primary-light'
                }`}
                style={{ width: `${(w.voteCount / max) * 100}%` }}
              />
            </div>
            <span className="text-xs font-bold text-ink-light w-8 text-right">{w.voteCount}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
