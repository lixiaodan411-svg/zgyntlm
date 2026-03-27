import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Work, Period, Category } from '../types'
import { CATEGORY_LABELS } from '../types'
import { ArrowLeft, TrendingUp } from 'lucide-react'

interface Props {
  works: Work[]
  period: Period
}

export default function LiveBoard({ works, period }: Props) {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'split' | Category>('split')
  const [, setTick] = useState(0)

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 5000)
    return () => clearInterval(interval)
  }, [])

  const innovationWorks = [...works.filter(w => w.category === 'innovation')].sort((a, b) => b.voteCount - a.voteCount)
  const excellenceWorks = [...works.filter(w => w.category === 'excellence')].sort((a, b) => b.voteCount - a.voteCount)


  const renderBar = (work: Work, rank: number, maxW: number) => {
    const isFirst = rank === 0
    const pct = (work.voteCount / maxW) * 100

    return (
      <div
        key={work.id}
        className={`flex items-center gap-3 py-2 transition-all duration-700 ${isFirst ? 'scale-[1.02]' : ''}`}
        style={{ animationDelay: `${rank * 100}ms` }}
      >
        {/* Rank */}
        <div className={`w-8 text-right font-bold text-lg ${
          rank === 0 ? 'text-gold' : rank === 1 ? 'text-silver' : rank === 2 ? 'text-bronze' : 'text-gray-500'
        }`}>
          {rank === 0 && <span className="inline-block animate-crown-bounce mr-0.5">👑</span>}
          {rank > 0 && `${rank + 1}`}
        </div>

        {/* Serial number */}
        <div className="w-14 text-sm font-mono text-gray-400">
          #{String(work.serialNo).padStart(3, '0')}
        </div>

        {/* Bar */}
        <div className="flex-1 h-9 bg-white/5 rounded-lg overflow-hidden relative">
          <div
            className={`h-full rounded-lg transition-all duration-1000 ease-out ${
              rank === 0
                ? 'bg-gradient-to-r from-gold to-gold/80'
                : rank === 1
                  ? 'bg-gradient-to-r from-silver to-silver/80'
                  : rank === 2
                    ? 'bg-gradient-to-r from-bronze to-bronze/80'
                    : 'bg-gradient-to-r from-primary to-primary-light'
            }`}
            style={{ width: `${Math.max(pct, 5)}%` }}
          />
          <div className="absolute inset-0 flex items-center justify-end pr-3">
            <span className={`text-sm font-bold ${pct > 50 ? 'text-white' : 'text-gray-400'}`}>
              {work.voteCount} 票
            </span>
          </div>
        </div>
      </div>
    )
  }

  const renderCategory = (title: string, categoryWorks: Work[]) => {
    const max = Math.max(...categoryWorks.map(w => w.voteCount), 1)
    return (
      <div className="flex-1 px-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp size={20} className="text-gold" />
          {title}
        </h2>
        <div className="space-y-1">
          {categoryWorks.map((w, i) => renderBar(w, i, max))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface text-white p-8">
      {/* Back button */}
      <button
        onClick={() => navigate('/')}
        className="fixed top-6 left-6 z-50 flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white/70 hover:text-white rounded-full text-sm transition-all backdrop-blur-sm"
      >
        <ArrowLeft size={14} />
        返回
      </button>

      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold tracking-tight mb-2">
          <span className="text-gold">每月评优</span> · 实时排名
        </h1>
        <p className="text-gray-400 text-lg">
          {period.title} · 实时投票排名
        </p>
        <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          实时更新中
        </div>
      </div>

      {/* Tab for split / single category */}
      <div className="flex justify-center mb-6 gap-2">
        {(['split', 'innovation', 'excellence'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              activeTab === tab
                ? 'bg-gold text-surface'
                : 'bg-white/10 text-gray-400 hover:text-white'
            }`}
          >
            {tab === 'split' ? '双栏对比' : CATEGORY_LABELS[tab]}
          </button>
        ))}
      </div>

      {/* Chart area */}
      <div className="max-w-6xl mx-auto">
        {activeTab === 'split' ? (
          <div className="flex gap-8">
            {renderCategory('创新类', innovationWorks)}
            <div className="w-px bg-white/10" />
            {renderCategory('评优类', excellenceWorks)}
          </div>
        ) : (
          <div className="max-w-3xl mx-auto">
            {renderCategory(
              CATEGORY_LABELS[activeTab],
              activeTab === 'innovation' ? innovationWorks : excellenceWorks
            )}
          </div>
        )}
      </div>

      {/* Footer ticker */}
      <div className="fixed bottom-0 left-0 right-0 bg-surface-light/80 backdrop-blur border-t border-white/5 py-3 px-6">
        <div className="flex items-center gap-3 text-sm text-gray-400 overflow-hidden">
          <span className="shrink-0 text-gold font-medium">最新动态</span>
          <div className="animate-slide-in">
            刚刚有人给 #{String(Math.floor(Math.random() * 10 + 1)).padStart(3, '0')} 投了一票
          </div>
        </div>
      </div>
    </div>
  )
}
