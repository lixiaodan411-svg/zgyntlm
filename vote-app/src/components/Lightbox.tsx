import type { Work, WorkImage } from '../types'
import { X, ZoomIn, FileText, Download, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'

interface Props {
  work: Work
  onClose: () => void
}

export default function Lightbox({ work, onClose }: Props) {
  const [zoomedImg, setZoomedImg] = useState<WorkImage | null>(null)
  const [expandedPrompts, setExpandedPrompts] = useState<Set<string>>(new Set())

  const originals = work.images.filter(img =>
    img.label === '原图' || img.label === '拍摄原图'
  )
  const processed = work.images.filter(img =>
    img.label === 'AI生成' || img.label === '美工处理'
  )

  const leftImages = originals.length > 0 ? originals : [work.images[0]]
  const rightImages = processed.length > 0 ? processed : work.images.slice(1)
  const leftLabel = work.category === 'innovation' ? '原图' : '拍摄原图'
  const rightLabel = work.category === 'innovation' ? 'AI生成' : '美工处理'
  const isInnovation = work.category === 'innovation'

  const togglePrompt = (id: string) => {
    setExpandedPrompts(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Full-screen zoom overlay for a single image
  if (zoomedImg) {
    return (
      <div className="fixed inset-0 z-[110] bg-black/95 flex items-center justify-center p-4" onClick={() => setZoomedImg(null)}>
        <button
          onClick={() => setZoomedImg(null)}
          className="absolute top-5 right-5 text-white/60 hover:text-white transition-colors z-10"
        >
          <X size={28} />
        </button>
        <div className="absolute top-5 left-5 bg-white/10 text-white/80 text-xs px-3 py-1 rounded-full backdrop-blur-sm">
          {zoomedImg.label}
        </div>
        <img
          src={zoomedImg.url}
          alt=""
          className="max-w-full max-h-full object-contain rounded-lg"
          onClick={e => e.stopPropagation()}
        />
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm overflow-y-auto" onClick={onClose}>
      <div className="min-h-full flex items-start justify-center p-4 py-8">
        <div className="relative w-full max-w-5xl" onClick={e => e.stopPropagation()}>
          {/* Close */}
          <button
            onClick={onClose}
            className="absolute -top-1 right-0 text-white/60 hover:text-white transition-colors z-10"
          >
            <X size={22} />
          </button>

          {/* Header */}
          <div className="flex items-center justify-center gap-3 mb-5">
            <span className="text-white/80 text-sm font-mono bg-white/10 px-3 py-1 rounded-full">
              #{String(work.serialNo).padStart(3, '0')}
            </span>
            <span className="text-white/30 text-xs">
              共 {work.images.length} 张
            </span>
          </div>

          {/* Two-column grid */}
          <div className="flex gap-4">
            {/* Left: originals */}
            <div className="flex-1">
              <div className="text-center mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-light bg-primary/15 px-3 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-light" />
                  {leftLabel}
                  <span className="text-primary-light/50 ml-0.5">{leftImages.length}</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {leftImages.map((img) => (
                  <ImageThumb key={img.id} img={img} onZoom={() => setZoomedImg(img)} />
                ))}
              </div>
            </div>

            {/* Divider */}
            <div className="w-px bg-white/10 self-stretch" />

            {/* Right: processed / AI */}
            <div className="flex-1">
              <div className="text-center mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gold bg-gold/15 px-3 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                  {rightLabel}
                  <span className="text-gold/50 ml-0.5">{rightImages.length}</span>
                </span>
              </div>
              {isInnovation ? (
                <div className="grid grid-cols-2 gap-2">
                  {rightImages.map((img) => {
                    const hasPrompt = !!(img.promptText || img.promptScreenshots?.length || img.promptFile)
                    const isExpanded = expandedPrompts.has(img.id)
                    return (
                      <div key={img.id} className="flex flex-col">
                        {/* Image */}
                        <ImageThumb img={img} onZoom={() => setZoomedImg(img)} />
                        {/* Prompt area — always rendered for alignment */}
                        <div className="mt-1.5 min-h-[52px] bg-white/5 rounded-lg border border-white/5">
                          {hasPrompt ? (
                            <div className="px-2 py-1.5">
                              {/* Text prompt */}
                              {img.promptText && (
                                <div className="relative">
                                  <p className={`text-white/50 text-[10px] leading-relaxed ${!isExpanded ? 'line-clamp-2' : ''}`}>
                                    <span className="text-white/70 font-medium">Prompt: </span>
                                    {img.promptText}
                                  </p>
                                  {img.promptText.length > 80 && (
                                    <button
                                      onClick={() => togglePrompt(img.id)}
                                      className="flex items-center gap-0.5 text-[9px] text-gold/70 hover:text-gold mt-0.5"
                                    >
                                      {isExpanded ? <ChevronUp size={8} /> : <ChevronDown size={8} />}
                                      {isExpanded ? '收起' : '展开'}
                                    </button>
                                  )}
                                </div>
                              )}
                              {/* Prompt screenshots */}
                              {img.promptScreenshots && img.promptScreenshots.length > 0 && (
                                <div className="flex gap-1 mt-1">
                                  {img.promptScreenshots.map((ss, j) => (
                                    <button
                                      key={j}
                                      onClick={() => setZoomedImg({ id: `${img.id}-ss-${j}`, url: ss, label: '指令截图' })}
                                      className="w-8 h-8 rounded overflow-hidden bg-white/10 hover:ring-1 hover:ring-gold/50 transition-all"
                                    >
                                      <img src={ss} alt="" className="w-full h-full object-cover" />
                                    </button>
                                  ))}
                                  <span className="text-[8px] text-white/20 self-end ml-0.5">截图</span>
                                </div>
                              )}
                              {/* Prompt document file */}
                              {img.promptFile && (
                                <PromptFileCard file={img.promptFile} />
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center justify-center h-full min-h-[52px]">
                              <span className="text-[10px] text-white/15">无生成指令</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {rightImages.map((img) => (
                    <ImageThumb key={img.id} img={img} onZoom={() => setZoomedImg(img)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Reusable image thumbnail with zoom hover */
function ImageThumb({ img, onZoom }: { img: WorkImage; onZoom: () => void }) {
  return (
    <button
      onClick={onZoom}
      className="group relative aspect-[4/3] rounded-lg overflow-hidden bg-black/40 cursor-zoom-in"
    >
      <img
        src={img.url}
        alt=""
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
        <ZoomIn size={20} className="text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
      </div>
    </button>
  )
}

/** File card for prompt documents (PDF, Word, etc.) */
function PromptFileCard({ file }: { file: NonNullable<WorkImage['promptFile']> }) {
  const isPdf = file.type === 'pdf'
  const icon = isPdf ? '📄' : file.type === 'txt' ? '📝' : '📎'

  return (
    <div className="mt-1.5 flex items-center gap-2 bg-white/5 rounded-md px-2 py-1.5 border border-white/5">
      <span className="text-sm">{icon}</span>
      <span className="text-[10px] text-white/50 truncate flex-1">{file.name}</span>
      {isPdf ? (
        <a
          href={file.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-0.5 text-[9px] text-gold/70 hover:text-gold shrink-0"
          onClick={e => e.stopPropagation()}
        >
          <FileText size={9} />
          预览
        </a>
      ) : (
        <a
          href={file.url}
          download={file.name}
          className="flex items-center gap-0.5 text-[9px] text-gold/70 hover:text-gold shrink-0"
          onClick={e => e.stopPropagation()}
        >
          <Download size={9} />
          下载
        </a>
      )}
    </div>
  )
}
