import { useState } from 'react'
import type { Work, UserVoteState, Category, Period } from '../types'
import { MAX_VOTES_PER_CATEGORY, CATEGORY_LABELS, TOTAL_VOTERS } from '../types'
import WorkCard from '../components/WorkCard'
import Lightbox from '../components/Lightbox'
import MiniRanking from '../components/MiniRanking'
import VoteModal from '../components/VoteModal'
import { Clock, CheckCircle2, Users, Lock } from 'lucide-react'

interface Props {
  works: Work[]
  userVotes: UserVoteState
  period: Period
  onVote: (workId: string, category: Category) => void
  onUnvote: (workId: string, category: Category) => void
  votedUserCounts: Record<string, number>
}

export default function VotePage({ works, userVotes, period, onVote, onUnvote, votedUserCounts }: Props) {
  const [activeTab, setActiveTab] = useState<Category>('innovation')
  const [lightboxWork, setLightboxWork] = useState<Work | null>(null)
  const [showRanking, setShowRanking] = useState(false)
  const [voteModal, setVoteModal] = useState<{ work: Work; type: 'vote' | 'unvote' } | null>(null)

  const isVotingOpen = period.status === 'voting'

  const filtered = works.filter(w => w.category === activeTab)
  const votedIds = userVotes[activeTab]
  const remaining = MAX_VOTES_PER_CATEGORY - votedIds.length

  const handleVoteIntent = (work: Work) => {
    setVoteModal({ work, type: 'vote' })
  }

  const handleVoteConfirm = (reason: string) => {
    if (!voteModal) return
    // reason can be stored/sent to backend in real implementation
    console.log(`Vote for ${voteModal.work.id}: ${reason || '(无理由)'}`)
    onVote(voteModal.work.id, activeTab)
    setVoteModal(null)
  }

  const handleUnvoteConfirm = (workId: string) => {
    onUnvote(workId, activeTab)
  }

  return (
    <div className="pb-24">
      {/* Period banner */}
      <div className="px-6 pt-5 pb-3">
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <Clock size={14} />
          <span>{period.title} · 投票截止 {period.voteEnd.replace('T', ' ')}</span>
        </div>
      </div>

      {/* Voting closed banner */}
      {!isVotingOpen && (
        <div className="mx-6 mb-4 flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <Lock size={16} className="text-amber-500 shrink-0" />
          <p className="text-sm text-amber-700">
            {period.status === 'ended' ? '投票已结束，当前为只读浏览模式' : '投票尚未开始，当前为只读浏览模式'}
          </p>
        </div>
      )}

      {/* Category tabs */}
      <div className="px-6 mb-4">
        <div className="inline-flex bg-cloud-deep/60 rounded-xl p-1">
          {(['innovation', 'excellence'] as Category[]).map(cat => (
            <button
              key={cat}
              onClick={() => setActiveTab(cat)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === cat
                  ? 'bg-cloud text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {CATEGORY_LABELS[cat]}
              <span className="ml-1.5 text-xs text-ink-muted">
                {works.filter(w => w.category === cat).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Works grid */}
      <div className="px-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered
          .sort((a, b) => a.serialNo - b.serialNo)
          .map((work, i) => (
            <div key={work.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
              <WorkCard
                work={work}
                voted={votedIds.includes(work.id)}
                disabled={!isVotingOpen || (remaining <= 0 && !votedIds.includes(work.id))}
                onVote={() => isVotingOpen && handleVoteIntent(work)}
                onUnvote={() => isVotingOpen && handleUnvoteConfirm(work.id)}
                onView={() => setLightboxWork(work)}
              />
            </div>
          ))}
      </div>

      {/* Mini ranking toggle */}
      {showRanking && (
        <div className="fixed bottom-20 left-0 right-0 z-40 px-4">
          <div className="max-w-7xl mx-auto">
            <MiniRanking works={filtered} onClose={() => setShowRanking(false)} />
          </div>
        </div>
      )}

      {/* Bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-cloud/90 backdrop-blur-md border-t border-cloud-deep/60">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-4">
            {remaining > 0 ? (
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  {Array.from({ length: MAX_VOTES_PER_CATEGORY }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        i < votedIds.length ? 'bg-primary' : 'bg-cloud-deep'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-ink-muted">
                  还剩 <strong className="text-primary">{remaining}</strong> 票
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
                <CheckCircle2 size={16} />
                已投完
              </div>
            )}
            <div className="flex items-center gap-1.5 text-sm text-ink-muted border-l border-cloud-deep pl-4">
              <Users size={14} />
              还有 <strong className="text-ink">{TOTAL_VOTERS - (votedUserCounts[activeTab] || 0)}</strong> 人未投票
            </div>
          </div>
          <button
            onClick={() => setShowRanking(!showRanking)}
            className="px-4 py-1.5 bg-cloud-deep/60 hover:bg-cloud-deep rounded-full text-sm text-ink-light font-medium transition-colors"
          >
            {showRanking ? '收起排名' : '查看排名'}
          </button>
        </div>
      </div>

      {/* Vote reason modal */}
      {voteModal && (
        <VoteModal
          type={voteModal.type}
          serialNo={voteModal.work.serialNo}
          onConfirm={handleVoteConfirm}
          onCancel={() => setVoteModal(null)}
        />
      )}

      {/* Lightbox */}
      {lightboxWork && (
        <Lightbox work={lightboxWork} onClose={() => setLightboxWork(null)} />
      )}
    </div>
  )
}
