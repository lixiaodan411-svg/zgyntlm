import { useState } from 'react'
import { X, Heart, Undo2 } from 'lucide-react'

interface VoteModalProps {
  type: 'vote' | 'unvote'
  serialNo: number
  onConfirm: (reason: string) => void
  onCancel: () => void
}

export default function VoteModal({ type, serialNo, onConfirm, onCancel }: VoteModalProps) {
  const [reason, setReason] = useState('')

  const isVote = type === 'vote'

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" onClick={onCancel}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

      <div
        className="relative bg-cloud rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-[modal-pop_0.35s_ease-out]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-6 pt-5 pb-4 ${isVote ? 'bg-gradient-to-br from-primary/5 to-primary-light/10' : 'bg-gradient-to-br from-amber-50 to-orange-50'}`}>
          <button onClick={onCancel} className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/5 text-ink-muted hover:text-ink transition-colors">
            <X size={16} />
          </button>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isVote ? 'bg-primary/10' : 'bg-amber-100'}`}>
              {isVote
                ? <Heart size={18} className="text-primary" />
                : <Undo2 size={18} className="text-amber-600" />
              }
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">
                {isVote ? '投票确认' : '撤销投票'}
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                作品 #{String(serialNo).padStart(3, '0')}
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-4">
          {isVote ? (
            <textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="分享你喜欢这套作品的理由吧～可以从创意、构图、色彩或细节等角度选择，也可以说说你的专属看法"
              rows={3}
              autoFocus
              className="w-full px-4 py-3 rounded-xl border border-cloud-deep text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none transition-all"
            />
          ) : (
            <>
              <p className="text-sm text-ink-light mb-3">确定要撤销这个投票吗？</p>
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="写下撤销原因..."
                rows={2}
                autoFocus
                className="w-full px-4 py-3 rounded-xl border border-cloud-deep text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none transition-all"
              />
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-cloud-deep text-sm font-medium text-ink-muted hover:bg-cloud-deep/40 transition-colors"
          >
            取消
          </button>
          <button
            onClick={() => onConfirm(reason.trim())}
            disabled={isVote && !reason.trim()}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 ${
              isVote
                ? 'bg-primary text-white hover:bg-primary-dark'
                : 'bg-amber-500 text-white hover:bg-amber-600'
            }`}
          >
            {isVote ? <><Heart size={13} /> 确认投票</> : <><Undo2 size={13} /> 确认撤销</>}
          </button>
        </div>
      </div>
    </div>
  )
}
