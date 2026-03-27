import type { Work } from '../types'
import { Heart, Eye, Undo2 } from 'lucide-react'
import { useState } from 'react'

interface Props {
  work: Work
  voted: boolean
  disabled: boolean
  onVote: () => void
  onUnvote: () => void
  onView: () => void
}

export default function WorkCard({ work, voted, disabled, onVote, onUnvote, onView }: Props) {
  const coverImage = work.images[work.coverIndex] || work.images[0]
  const [bouncing, setBouncing] = useState(false)
  const [showUnvote, setShowUnvote] = useState(false)

  const handleVoteClick = () => {
    if (disabled) return
    if (voted) {
      setShowUnvote(true)
      return
    }
    onVote()
    setBouncing(true)
    setTimeout(() => setBouncing(false), 600)
  }

  const handleUnvote = () => {
    setShowUnvote(false)
    onUnvote()
  }

  return (
    <div className="group relative bg-cloud rounded-2xl overflow-hidden border border-cloud-deep hover:border-primary-light/50 hover:shadow-lg transition-all duration-300">
      {/* Cover image */}
      <div className="relative aspect-[4/3] overflow-hidden cursor-pointer" onClick={onView}>
        <img
          src={coverImage.url}
          alt={`#${work.serialNo}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
            <Eye size={24} className="text-white drop-shadow-lg" />
          </div>
        </div>
        {work.images.length > 1 && (
          <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full backdrop-blur-sm">
            {work.images.length}张
          </div>
        )}
        <div className="absolute bottom-2 left-2 bg-cloud/90 backdrop-blur-sm text-ink-light text-xs font-mono px-2 py-0.5 rounded-full font-medium">
          #{String(work.serialNo).padStart(3, '0')}
        </div>
      </div>

      {/* Footer */}
      <div className="p-3 flex items-center justify-between">
        <div className="text-sm text-ink-muted">
          <span className="font-medium text-ink-light">{work.voteCount}</span> 票
        </div>
        <div className="relative">
          <button
            onClick={handleVoteClick}
            disabled={disabled && !voted}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              voted
                ? 'bg-primary/10 text-primary hover:bg-red-50 hover:text-red-500'
                : disabled
              ? 'bg-gray-50 text-gray-300 cursor-not-allowed'
                  : 'bg-primary text-white hover:bg-primary-dark'
            } ${bouncing ? 'animate-[spring-bounce_0.6s_ease-out]' : ''}`}
          >
            {voted ? (
              <>
                <Heart size={12} fill="currentColor" className={bouncing ? 'animate-[heart-pop_0.6s_ease-out]' : ''} />
                已投
              </>
            ) : (
              <>
                <Heart size={12} className={bouncing ? 'animate-[heart-pop_0.6s_ease-out]' : ''} />
                投票
              </>
            )}
          </button>

          {/* Unvote tooltip */}
          {showUnvote && voted && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowUnvote(false)} />
              <div className="absolute bottom-full right-0 mb-2 z-20 animate-[modal-pop_0.2s_ease-out]">
                <div className="bg-cloud rounded-xl shadow-xl border border-cloud-deep p-3 w-48">
                  <p className="text-xs text-ink-muted mb-2">确定撤销这一票吗？</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowUnvote(false)}
                      className="flex-1 py-1.5 rounded-lg border border-cloud-deep text-xs text-ink-muted hover:bg-cloud-deep/40 transition-colors"
                    >
                      取消
                    </button>
                    <button
                      onClick={handleUnvote}
                      className="flex-1 py-1.5 rounded-lg bg-red-500 text-white text-xs font-medium hover:bg-red-600 transition-colors flex items-center justify-center gap-1"
                    >
                      <Undo2 size={10} />
                      撤销
                    </button>
                  </div>
                </div>
                <div className="absolute -bottom-1 right-4 w-2 h-2 bg-cloud border-r border-b border-cloud-deep rotate-45" />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
