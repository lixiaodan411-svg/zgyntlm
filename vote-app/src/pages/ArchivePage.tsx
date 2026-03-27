import { useState, useMemo } from 'react'
import type { Work, Period, Category } from '../types'
import { CATEGORY_LABELS } from '../types'
import Lightbox from '../components/Lightbox'
import { Archive, Eye, Crown, Medal, Award } from 'lucide-react'

const WINNER_COUNT: Record<Category, number> = {
  innovation: 5,
  excellence: 6,
}

interface Props {
  works: Work[]
  periods: Period[]
}

export default function ArchivePage({ works, periods }: Props) {
  const [lightboxWork, setLightboxWork] = useState<Work | null>(null)

  // Group works by period, sorted by period date descending
  const periodGroups = useMemo(() => {
    const sorted = [...periods]
      .filter(p => p.status === 'ended')
      .sort((a, b) => b.voteEnd.localeCompare(a.voteEnd))

    return sorted.map(period => {
      const periodWorks = works.filter(w => w.periodId === period.id)
      const innovationWinners = [...periodWorks]
        .filter(w => w.category === 'innovation')
        .sort((a, b) => b.voteCount - a.voteCount)
        .slice(0, WINNER_COUNT.innovation)
      const excellenceWinners = [...periodWorks]
        .filter(w => w.category === 'excellence')
        .sort((a, b) => b.voteCount - a.voteCount)
        .slice(0, WINNER_COUNT.excellence)

      return { period, innovationWinners, excellenceWinners }
    })
  }, [works, periods])

  const rankBadge = (rank: number) => {
    if (rank === 0) return { icon: <Crown size={12} />, cls: 'bg-gold/20 text-gold border-gold/30' }
    if (rank === 1) return { icon: <Medal size={12} />, cls: 'bg-silver/20 text-ink-light border-silver/30' }
    if (rank === 2) return { icon: <Award size={12} />, cls: 'bg-bronze/20 text-bronze border-bronze/30' }
    return { icon: null, cls: 'bg-cloud-deep/60 text-ink-muted border-cloud-deep' }
  }

  return (
    <div className="pb-12">
      {/* Header */}
      <div className="px-6 pt-5 pb-6">
        <div className="flex items-center gap-2 mb-1">
          <Archive size={20} className="text-primary" />
          <h2 className="text-2xl font-bold text-ink">往期获奖</h2>
        </div>
        <p className="text-ink-muted text-sm">
          每月创新类前 {WINNER_COUNT.innovation} 名 · 评优类前 {WINNER_COUNT.excellence} 名
        </p>
      </div>

      {periodGroups.length === 0 && (
        <div className="text-center py-20 text-ink-muted">
          <Archive size={40} className="mx-auto mb-3 opacity-30" />
          <p>暂无往期数据</p>
        </div>
      )}

      {/* Period sections */}
      <div className="px-6 space-y-10">
        {periodGroups.map(({ period, innovationWinners, excellenceWinners }) => (
          <section key={period.id}>
            {/* Month header */}
            <div className="flex items-center gap-3 mb-5">
              <h3 className="text-lg font-bold text-ink">{period.title}</h3>
              <div className="flex-1 h-px bg-cloud-deep" />
            </div>

            {/* Innovation winners */}
            {innovationWinners.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2 h-2 rounded-full bg-primary-light" />
                  <span className="text-sm font-medium text-ink-light">
                    {CATEGORY_LABELS.innovation}
                    <span className="text-ink-muted font-normal ml-1.5">前 {WINNER_COUNT.innovation}</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {innovationWinners.map((work, rank) => (
                    <WinnerCard
                      key={work.id}
                      work={work}
                      rank={rank}
                      badge={rankBadge(rank)}
                      onView={() => setLightboxWork(work)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Excellence winners */}
            {excellenceWinners.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2 h-2 rounded-full bg-gold" />
                  <span className="text-sm font-medium text-ink-light">
                    {CATEGORY_LABELS.excellence}
                    <span className="text-ink-muted font-normal ml-1.5">前 {WINNER_COUNT.excellence}</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {excellenceWinners.map((work, rank) => (
                    <WinnerCard
                      key={work.id}
                      work={work}
                      rank={rank}
                      badge={rankBadge(rank)}
                      onView={() => setLightboxWork(work)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Lightbox */}
      {lightboxWork && (
        <Lightbox work={lightboxWork} onClose={() => setLightboxWork(null)} />
      )}
    </div>
  )
}

function WinnerCard({
  work, rank, badge, onView,
}: {
  work: Work
  rank: number
  badge: { icon: React.ReactNode | null; cls: string }
  onView: () => void
}) {
  const coverUrl = work.images[work.coverIndex]?.url || work.images[0]?.url

  return (
    <div className="animate-fade-in-up group" style={{ animationDelay: `${rank * 60}ms` }}>
      <div
        className="relative rounded-xl overflow-hidden bg-cloud-deep aspect-[4/3] cursor-pointer"
        onClick={onView}
      >
        <img
          src={coverUrl}
          alt=""
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <div className="w-10 h-10 bg-white/90 rounded-full flex items-center justify-center">
            <Eye size={18} className="text-ink" />
          </div>
        </div>
        {/* Rank badge */}
        <div className={`absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border backdrop-blur-sm ${badge.cls}`}>
          {badge.icon}
          {rank + 1}
        </div>
        {/* Image count */}
        {work.images.length > 1 && (
          <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full backdrop-blur-sm">
            {work.images.length} 张
          </div>
        )}
        {/* Vote count */}
        <div className="absolute bottom-2 right-2 bg-white/90 backdrop-blur-sm text-ink text-xs px-2 py-1 rounded-lg flex items-center gap-1">
          <span className="text-primary font-bold">{work.voteCount}</span>
          <span className="text-ink-muted">票</span>
        </div>
      </div>
    </div>
  )
}
