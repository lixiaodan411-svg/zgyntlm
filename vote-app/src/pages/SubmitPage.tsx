import { useState } from 'react'
import { Send, CheckCircle, FolderOpen, X, ImagePlus, ArrowLeftRight, Loader2, ChevronDown, ChevronUp, Lock } from 'lucide-react'
import exifr from 'exifr'
import type { Period } from '../types'

type UploadCategory = 'innovation' | 'excellence'
type ImageClass = 'original' | 'processed' | 'ai'

interface ClassifiedFile {
  file: File
  preview: string
  classification: ImageClass
  confidence: 'high' | 'medium' | 'low'
  reason: string
  promptText: string           // per-image prompt (innovation AI images only)
  promptScreenshots: string[]  // per-image prompt screenshot previews
}

// Camera file-name patterns (very reliable signal)
const CAMERA_NAME_RE = [
  /^img[_-]\d/i,      // iPhone, generic
  /^dsc[_f]?\d/i,     // Nikon, Sony
  /^_dsc\d/i,         // Nikon
  /^p\d{5,}/i,        // Panasonic
  /^sam_\d/i,         // Samsung
  /^dji_\d/i,         // DJI
  /^gopr\d/i,         // GoPro
  /^r\d{7}/i,         // Canon R-series
  /^_mg_\d/i,         // Canon
  /^20\d{2}[01]\d/,   // date-named (20240315_xxx)
]
const RAW_EXT_RE = /\.(cr[23]|nef|arw|raf|dng|rw2|orf|pef|srw)$/i

// AI-tool naming patterns
const AI_NAME_RE = [
  /comfyui/i, /midjourney/i, /mj_/i, /dall-?e/i,
  /sd_|stable[_-]?diffusion/i, /dreamstudio/i,
  /\bai[_-]gen/i, /generated/i, /output.*\d{5,}/i,
]

// EXIF-based auto-classification + prompt extraction
async function classifyImage(file: File, category: UploadCategory): Promise<Omit<ClassifiedFile, 'preview' | 'promptScreenshots'>> {
  const base = { file, promptText: '' }
  const name = file.name.toLowerCase()
  const sizeMB = file.size / (1024 * 1024)

  // ---- Signal 1: file extension (RAW = definitely original) ----
  if (RAW_EXT_RE.test(name)) {
    return { ...base, classification: 'original', confidence: 'high', reason: 'RAW格式文件' }
  }

  // ---- Signal 2: file name patterns ----
  const hasCameraName = CAMERA_NAME_RE.some(r => r.test(file.name))
  const hasAiName = AI_NAME_RE.some(r => r.test(file.name))

  // ---- Signal 3: EXIF ----
  let exifSignal: 'original' | 'ai' | 'processed' | null = null
  let exifReason = ''

  try {
    const exif = await exifr.parse(file, {
      // Don't use 'pick' — let exifr read all available tags
      xmp: true,
      iptc: true,
      icc: false,
      mergeOutput: true,
    })

    if (exif) {
      // Try to extract prompt from EXIF
      const extractedPrompt = (
        exif.UserComment || exif.ImageDescription || exif.Description || ''
      ).toString().trim()
      if (extractedPrompt && extractedPrompt.length > 5) {
        base.promptText = extractedPrompt
      }

      const software = (
        (exif.Software || '') +
        (exif.CreatorTool || '') +
        (exif.HistorySoftwareAgent || '') +
        (exif.XMPToolkit || '')
      ).toLowerCase()

      const hasCameraMake = !!(exif.Make || exif.Model)
      const hasShootingParams = !!(exif.ISO || exif.FNumber || exif.ExposureTime || exif.FocalLength)
      const hasOriginalDate = !!(exif.DateTimeOriginal || exif.CreateDate)
      const hasLens = !!(exif.LensModel || exif.LensMake)

      const aiKeywords = ['stable diffusion', 'dall-e', 'midjourney', 'comfyui',
        'automatic1111', 'novelai', 'nai diffusion', 'invoke ai', 'dreamstudio']
      const isAiSoftware = aiKeywords.some(kw => software.includes(kw))

      const editKeywords = ['photoshop', 'lightroom', 'affinity', 'gimp', 'capture one',
        'pixelmator', 'illustrator', 'figma', 'canva', 'sketch', 'corel',
        'snapseed', 'vsco', 'meitu', '美图', 'picsart']
      const isEditedSoftware = editKeywords.some(kw => software.includes(kw))

      // Priority: AI tool > camera hardware > editing software > shooting params
      if (isAiSoftware) {
        if (category === 'excellence') {
          // Excellence: AI images are source material → treat as original
          exifSignal = 'original'
          exifReason = `AI素材(原图): ${exif.Software || exif.CreatorTool}`
        } else {
          exifSignal = 'ai'
          exifReason = `AI工具: ${exif.Software || exif.CreatorTool}`
        }
      } else if (hasCameraMake || hasLens) {
        // Camera hardware = original, even if also has editing software
        // (photos imported through Lightroom/Photos still have camera EXIF)
        exifSignal = 'original'
        exifReason = hasCameraMake
          ? `相机: ${exif.Make || ''} ${exif.Model || ''}`.trim()
          : `镜头: ${exif.LensModel}`
      } else if (isEditedSoftware) {
        // No camera info but has editing software → processed
        exifSignal = 'processed'
        exifReason = `编辑软件: ${exif.Software || exif.CreatorTool}`
      } else if (hasShootingParams || hasOriginalDate) {
        exifSignal = 'original'
        exifReason = '有拍摄信息'
      }
    }
  } catch {
    // EXIF parsing failed — that's fine, rely on other signals
  }

  // ---- Combine signals ----

  // EXIF is the strongest signal when present
  if (exifSignal === 'ai') {
    return { ...base, classification: 'ai', confidence: 'high', reason: exifReason }
  }
  if (exifSignal === 'original') {
    return { ...base, classification: 'original', confidence: 'high', reason: exifReason }
  }
  if (exifSignal === 'processed') {
    return { ...base, classification: 'processed', confidence: 'high', reason: exifReason }
  }

  // AI file name pattern
  if (hasAiName) {
    if (category === 'excellence') {
      return { ...base, classification: 'original', confidence: 'medium', reason: 'AI素材(原图): 文件名特征' }
    }
    return { ...base, classification: 'ai', confidence: 'medium', reason: '文件名含AI工具特征' }
  }

  // Camera file name pattern
  if (hasCameraName) {
    return { ...base, classification: 'original', confidence: 'medium', reason: '文件名符合相机命名' }
  }

  // File size alone is not reliable enough (AI tools also produce large files)
  // Only use as a tiebreaker with camera file name
  if (hasCameraName && sizeMB > 1) {
    return { ...base, classification: 'original', confidence: 'medium', reason: `相机命名 + 文件较大 (${sizeMB.toFixed(1)}MB)` }
  }

  // When truly uncertain: camera originals almost always have EXIF and will be
  // caught above. If we reach here, the image likely ISN'T a camera original.
  if (category === 'innovation') {
    return { ...base, classification: 'ai', confidence: 'low', reason: '未识别，默认为AI图（可手动调整）' }
  }
  return { ...base, classification: 'processed', confidence: 'low', reason: '未识别，默认为处理图（可手动调整）' }
}

function makeClassifiedFile(file: File, side: 'orig' | 'proc', category: UploadCategory): ClassifiedFile {
  return {
    file,
    preview: URL.createObjectURL(file),
    classification: side === 'orig' ? 'original' : (category === 'innovation' ? 'ai' : 'processed'),
    confidence: 'high',
    reason: '手动添加',
    promptText: '',
    promptScreenshots: [],
  }
}

export default function SubmitPage({ period }: { period: Period }) {
  const isSubmitOpen = period.status === 'submitting'
  const [category, setCategory] = useState<UploadCategory>('innovation')
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [classifying, setClassifying] = useState(false)
  const [classifyMsg, setClassifyMsg] = useState<string | null>(null)

  const [originalFiles, setOriginalFiles] = useState<ClassifiedFile[]>([])
  const [processedFiles, setProcessedFiles] = useState<ClassifiedFile[]>([])

  const [coverIdx, setCoverIdx] = useState<{ side: 'orig' | 'proc'; index: number } | null>(null)
  const [voteReason, setVoteReason] = useState('')

  const processedLabel = category === 'innovation' ? 'AI生成图' : '美工处理图'

  const handleManualFiles = (inputFiles: FileList | null, side: 'orig' | 'proc') => {
    if (!inputFiles) return
    const files = Array.from(inputFiles).filter(f => f.type.startsWith('image/'))
    const classified = files.map(f => makeClassifiedFile(f, side, category))
    if (side === 'orig') {
      setOriginalFiles(prev => [...prev, ...classified])
    } else {
      setProcessedFiles(prev => [...prev, ...classified])
    }
    setClassifyMsg(null)
  }

  const handleFolderUpload = async (inputFiles: FileList | null) => {
    if (!inputFiles) return
    const files = Array.from(inputFiles).filter(f => f.type.startsWith('image/'))
    if (files.length === 0) return

    setClassifying(true)
    setClassifyMsg(null)

    const pathClassified = tryClassifyByPath(files, category)
    if (pathClassified) {
      const origs = pathClassified.filter(p => p.side === 'orig')
      const procs = pathClassified.filter(p => p.side === 'proc')
      setOriginalFiles(prev => [...prev, ...origs.map(p => p.item)])
      setProcessedFiles(prev => [...prev, ...procs.map(p => p.item)])
      setClassifyMsg(`通过文件夹名识别：${origs.length}张原图，${procs.length}张${processedLabel}`)
      setClassifying(false)
      return
    }

    const results = await Promise.all(
      files.map(async (f) => {
        const result = await classifyImage(f, category)
        return { ...result, preview: URL.createObjectURL(f), promptScreenshots: [] } as ClassifiedFile
      })
    )

    const origs = results.filter(r => r.classification === 'original')
    const procs = results.filter(r => r.classification !== 'original')
    const lowCount = results.filter(r => r.confidence === 'low').length
    setOriginalFiles(prev => [...prev, ...origs])
    setProcessedFiles(prev => [...prev, ...procs])

    let msg = `识别完成：${origs.length}张原图，${procs.length}张${processedLabel}`
    if (lowCount > 0) msg += `（${lowCount}张不确定，请检查并手动调整）`
    setClassifyMsg(msg)
    setClassifying(false)
  }

  const moveToOtherSide = (fromSide: 'orig' | 'proc', index: number) => {
    if (fromSide === 'orig') {
      const item = originalFiles[index]
      setOriginalFiles(prev => prev.filter((_, i) => i !== index))
      setProcessedFiles(prev => [...prev, item])
    } else {
      const item = processedFiles[index]
      setProcessedFiles(prev => prev.filter((_, i) => i !== index))
      setOriginalFiles(prev => [...prev, item])
    }
    if (coverIdx?.side === fromSide && coverIdx.index === index) setCoverIdx(null)
  }

  const removeFile = (side: 'orig' | 'proc', index: number) => {
    const list = side === 'orig' ? originalFiles : processedFiles
    URL.revokeObjectURL(list[index].preview)
    list[index].promptScreenshots.forEach(s => URL.revokeObjectURL(s))
    const setter = side === 'orig' ? setOriginalFiles : setProcessedFiles
    setter(prev => prev.filter((_, i) => i !== index))
    if (coverIdx?.side === side && coverIdx.index === index) setCoverIdx(null)
  }

  const updatePromptText = (index: number, text: string) => {
    setProcessedFiles(prev => prev.map((f, i) => i === index ? { ...f, promptText: text } : f))
  }

  const addPromptScreenshot = (index: number, files: FileList | null) => {
    if (!files) return
    const imgs = Array.from(files).filter(f => f.type.startsWith('image/'))
    const previews = imgs.map(f => URL.createObjectURL(f))
    setProcessedFiles(prev => prev.map((f, i) =>
      i === index ? { ...f, promptScreenshots: [...f.promptScreenshots, ...previews] } : f
    ))
  }

  const removePromptScreenshot = (fileIndex: number, ssIndex: number) => {
    setProcessedFiles(prev => prev.map((f, i) => {
      if (i !== fileIndex) return f
      URL.revokeObjectURL(f.promptScreenshots[ssIndex])
      return { ...f, promptScreenshots: f.promptScreenshots.filter((_, j) => j !== ssIndex) }
    }))
  }

  interface FormErrors { name?: string; sku?: string; original?: string; processed?: string; cover?: string; reason?: string }
  const [errors, setErrors] = useState<FormErrors>({})
  const hasErrors = Object.keys(errors).length > 0

  const resetForm = () => {
    originalFiles.forEach(f => { URL.revokeObjectURL(f.preview); f.promptScreenshots.forEach(s => URL.revokeObjectURL(s)) })
    processedFiles.forEach(f => { URL.revokeObjectURL(f.preview); f.promptScreenshots.forEach(s => URL.revokeObjectURL(s)) })
    setOriginalFiles([])
    setProcessedFiles([])
    setCoverIdx(null)
    setVoteReason('')
    setName('')
    setSku('')
    setErrors({})
    setSubmitted(false)
  }

  const handleSubmit = () => {
    const errs: FormErrors = {}
    if (!name.trim()) errs.name = '请填写姓名'
    if (!sku.trim()) errs.sku = '请填写产品SKU'
    if (originalFiles.length === 0) errs.original = '请上传至少一张原图'
    if (processedFiles.length === 0) errs.processed = `请上传至少一张${processedLabel}`
    if (!coverIdx && (originalFiles.length + processedFiles.length) > 0) errs.cover = '请选择一张作为投票页封面'
    if (!voteReason.trim()) errs.reason = '请填写这套图的亮点'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-32 animate-fade-in-up">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
          <CheckCircle size={32} className="text-green-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">提交成功</h2>
        <p className="text-gray-500 mb-6">你的作品已提交，将直接参与投票</p>
        <button onClick={resetForm} className="px-6 py-2 bg-primary text-white rounded-full text-sm font-medium hover:bg-primary-dark transition-colors">
          继续提交
        </button>
      </div>
    )
  }

  const allPreviews = [
    ...originalFiles.map((f, i) => ({ src: f.preview, side: 'orig' as const, index: i })),
    ...processedFiles.map((f, i) => ({ src: f.preview, side: 'proc' as const, index: i })),
  ]

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <h2 className="text-2xl font-bold text-ink mb-1">提交作品</h2>
      <p className="text-ink-muted text-sm mb-4">上传你的参赛作品，姓名与SKU仅后台可见</p>

      {/* Submission closed banner */}
      {!isSubmitOpen && (
        <div className="mb-6 flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <Lock size={16} className="text-amber-500 shrink-0" />
          <p className="text-sm text-amber-700">
            {period.status === 'draft' ? `提交将于 ${period.submitStart.replace('T', ' ')} 开放` :
             period.status === 'voting' ? '提交已截止，当前为投票阶段' :
             '本期活动已结束，提交通道已关闭'}
          </p>
        </div>
      )}

      {/* Category */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-ink-light mb-2">参赛类目</label>
        <div className="flex gap-3">
          <button
            onClick={() => { setCategory('innovation'); setProcessedFiles([]); setOriginalFiles([]) }}
            className={`flex-1 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
              category === 'innovation' ? 'border-primary bg-primary/5 text-primary' : 'border-cloud-deep text-ink-muted hover:border-primary-light/50'
            }`}
          >
            🎨 创新类
            <span className="block text-xs mt-0.5 font-normal opacity-70">原图 + AI生成图</span>
          </button>
          <button
            onClick={() => { setCategory('excellence'); setProcessedFiles([]); setOriginalFiles([]) }}
            className={`flex-1 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
              category === 'excellence' ? 'border-primary bg-primary/5 text-primary' : 'border-cloud-deep text-ink-muted hover:border-primary-light/50'
            }`}
          >
            📷 评优类
            <span className="block text-xs mt-0.5 font-normal opacity-70">原图 + 美工处理图</span>
          </button>
        </div>
      </div>

      {/* Name + SKU */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-ink-light mb-1.5">姓名</label>
          <input type="text" value={name} onChange={e => { setName(e.target.value); setErrors(prev => { const { name: _, ...rest } = prev; return rest }) }} placeholder="你的姓名"
            className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all ${errors.name ? 'border-red-300 bg-red-50/30' : 'border-cloud-deep'}`} />
          {errors.name && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><span className="inline-block w-1 h-1 rounded-full bg-red-400" />{errors.name}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-ink-light mb-1.5">SKU</label>
          <input type="text" value={sku} onChange={e => { setSku(e.target.value); setErrors(prev => { const { sku: _, ...rest } = prev; return rest }) }} placeholder="产品SKU"
            className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all ${errors.sku ? 'border-red-300 bg-red-50/30' : 'border-cloud-deep'}`} />
          {errors.sku && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><span className="inline-block w-1 h-1 rounded-full bg-red-400" />{errors.sku}</p>}
        </div>
      </div>

      {/* Smart folder upload */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-ink-light mb-2">
          智能上传
          <span className="text-xs text-ink-muted ml-2">选择文件夹，自动识别原图和处理图</span>
        </label>
        <button
          type="button" disabled={classifying}
          onClick={() => {
            const input = document.createElement('input')
            input.type = 'file'; input.multiple = true; input.accept = 'image/*'
            input.setAttribute('webkitdirectory', '')
            input.onchange = () => handleFolderUpload(input.files)
            input.click()
          }}
          className="w-full border-2 border-dashed border-primary-light/40 bg-primary/5 rounded-xl py-5 flex flex-col items-center justify-center cursor-pointer hover:border-primary/60 hover:bg-primary/8 transition-all disabled:opacity-50"
        >
          {classifying ? (
            <>
              <Loader2 size={24} className="text-primary mb-1.5 animate-spin" />
              <span className="text-sm text-primary font-medium">正在识别图片类型...</span>
            </>
          ) : (
            <>
              <FolderOpen size={24} className="text-primary/60 mb-1.5" />
              <span className="text-sm text-ink-light font-medium">选择文件夹 · 自动分类</span>
              <span className="text-[10px] text-ink-muted mt-1">通过EXIF信息自动识别原图 / {processedLabel}</span>
              <span className="text-[10px] text-ink-muted mt-2 bg-cloud-deep/50 rounded-md px-3 py-1.5 leading-relaxed">
                推荐文件夹结构：<strong className="text-ink-light">原图/</strong> + <strong className="text-ink-light">{category === 'innovation' ? 'AI/' : '美工/'}</strong>，分类更准确
              </span>
            </>
          )}
        </button>
      </div>

      {/* Classification result banner */}
      {classifyMsg && (
        <div className="mb-4 flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-2.5">
          <span className="text-blue-500 text-sm mt-0.5">ℹ️</span>
          <div className="flex-1">
            <p className="text-xs text-blue-700">{classifyMsg}</p>
            <p className="text-[10px] text-blue-400 mt-0.5">识别不准确的图片可点击 ↔ 按钮移到另一侧</p>
          </div>
          <button onClick={() => setClassifyMsg(null)} className="text-blue-300 hover:text-blue-500">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Two-column display */}
      <div className="mb-6">
        <div className="grid grid-cols-2 gap-4">
          {/* Original images */}
          <div>
            <div className="text-xs font-medium text-ink-muted mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full inline-block ${errors.original ? 'bg-red-400 animate-pulse' : 'bg-primary-light'}`} />
                原图
                {originalFiles.length > 0 && <span className="text-ink-muted/50 ml-1">{originalFiles.length}张</span>}
              </span>
              <button type="button" onClick={() => {
                const input = document.createElement('input'); input.type = 'file'; input.multiple = true; input.accept = 'image/*'
                input.onchange = () => { handleManualFiles(input.files, 'orig'); setErrors(prev => { const { original: _, ...rest } = prev; return rest }) }; input.click()
              }} className="text-[10px] text-primary hover:text-primary-dark">+ 添加</button>
            </div>
            <div className={errors.original ? 'rounded-xl ring-1 ring-red-200 ring-offset-2' : ''}>
              <ImageGrid files={originalFiles} side="orig" onRemove={i => removeFile('orig', i)} onMove={i => moveToOtherSide('orig', i)} />
            </div>
            {errors.original && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span className="inline-block w-1 h-1 rounded-full bg-red-400" />{errors.original}</p>}
          </div>

          {/* Processed / AI images */}
          <div>
            <div className="text-xs font-medium text-ink-muted mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full inline-block ${errors.processed ? 'bg-red-400 animate-pulse' : 'bg-gold'}`} />
                {processedLabel}
                {processedFiles.length > 0 && <span className="text-ink-muted/50 ml-1">{processedFiles.length}张</span>}
              </span>
              <button type="button" onClick={() => {
                const input = document.createElement('input'); input.type = 'file'; input.multiple = true; input.accept = 'image/*'
                input.onchange = () => { handleManualFiles(input.files, 'proc'); setErrors(prev => { const { processed: _, ...rest } = prev; return rest }) }; input.click()
              }} className="text-[10px] text-primary hover:text-primary-dark">+ 添加</button>
            </div>
            <div className={errors.processed ? 'rounded-xl ring-1 ring-red-200 ring-offset-2' : ''}>
              {category === 'innovation' ? (
                <AiImageList
                  files={processedFiles}
                  onRemove={i => removeFile('proc', i)}
                  onMove={i => moveToOtherSide('proc', i)}
                  onPromptChange={updatePromptText}
                  onAddScreenshot={addPromptScreenshot}
                  onRemoveScreenshot={removePromptScreenshot}
                />
              ) : (
                <ImageGrid files={processedFiles} side="proc" onRemove={i => removeFile('proc', i)} onMove={i => moveToOtherSide('proc', i)} />
              )}
            </div>
            {errors.processed && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span className="inline-block w-1 h-1 rounded-full bg-red-400" />{errors.processed}</p>}
          </div>
        </div>
      </div>

      {/* Cover image selection */}
      {allPreviews.length > 0 && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-ink-light mb-1.5">
            选择首图
            <span className="text-xs text-ink-muted ml-2">点击一张作为投票页封面</span>
          </label>
          <div className={`flex gap-2 flex-wrap ${errors.cover ? 'rounded-lg ring-1 ring-red-200 ring-offset-2 p-1' : ''}`}>
            {allPreviews.map(({ src, side, index }) => (
              <button key={`${side}-${index}`} type="button" onClick={() => { setCoverIdx({ side, index }); setErrors(prev => { const { cover: _, ...rest } = prev; return rest }) }}
                className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                  coverIdx?.side === side && coverIdx.index === index ? 'border-primary ring-2 ring-primary/30 scale-105' : 'border-cloud-deep hover:border-primary-light/50'
                }`}>
                <img src={src} alt="" className="w-full h-full object-cover" />
                {coverIdx?.side === side && coverIdx.index === index && (
                  <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white bg-primary px-1.5 py-0.5 rounded">首图</span>
                  </div>
                )}
              </button>
            ))}
          </div>
          {errors.cover && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span className="inline-block w-1 h-1 rounded-full bg-red-400" />{errors.cover}</p>}
        </div>
      )}

      {/* Highlights */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-ink-light mb-1.5">
          这套图的亮点
        </label>
        <textarea
          value={voteReason}
          onChange={e => { setVoteReason(e.target.value); setErrors(prev => { const { reason: _, ...rest } = prev; return rest }) }}
          placeholder="说明这组作品为何适合评优，例如：提升了产品质感、优化了用户体验，或在技术 / 审美上有突出表现。"
          rows={3}
          className={`w-full px-4 py-3 rounded-xl border text-sm text-ink placeholder:text-ink-muted/50 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none ${errors.reason ? 'border-red-300 bg-red-50/30' : 'border-cloud-deep'}`}
        />
        {errors.reason && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><span className="inline-block w-1 h-1 rounded-full bg-red-400" />{errors.reason}</p>}
      </div>

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={!isSubmitOpen}
        className={`w-full py-3 bg-primary text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed ${!isSubmitOpen ? '' : 'hover:bg-primary-dark'} ${hasErrors ? 'animate-[shake_0.3s_ease-in-out]' : ''}`}
      >
        <Send size={16} />
        {isSubmitOpen ? '提交作品' : '��交通道已关闭'}
      </button>
    </div>
  )
}

// Innovation AI images: each image is a card with its own prompt input
function AiImageList({
  files, onRemove, onMove, onPromptChange, onAddScreenshot, onRemoveScreenshot,
}: {
  files: ClassifiedFile[]
  onRemove: (i: number) => void
  onMove: (i: number) => void
  onPromptChange: (i: number, text: string) => void
  onAddScreenshot: (i: number, files: FileList | null) => void
  onRemoveScreenshot: (fileIdx: number, ssIdx: number) => void
}) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null)

  if (files.length === 0) {
    return (
      <div className="border-2 border-dashed border-cloud-deep rounded-xl py-8 text-center">
        <p className="text-xs text-ink-muted/50">暂无图片</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {files.map((f, i) => {
        const isExpanded = expandedIdx === i
        const hasPrompt = f.promptText || f.promptScreenshots.length > 0
        return (
          <div key={i} className="bg-cloud-deep/30 rounded-xl overflow-hidden border border-cloud-deep">
            {/* Image row */}
            <div className="flex gap-2 p-2">
              <div className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden bg-gray-200 group/thumb">
                <img src={f.preview} alt="" className="w-full h-full object-cover" />
                {f.confidence !== 'high' && f.reason !== '手动添加' && (
                  <div className="absolute top-0.5 left-0.5 bg-amber-500/80 text-white text-[7px] px-1 rounded">?</div>
                )}
                {/* Hover actions */}
                <div className="absolute inset-0 bg-black/0 group-hover/thumb:bg-black/40 transition-colors flex items-center justify-center gap-1 opacity-0 group-hover/thumb:opacity-100">
                  <button onClick={() => onMove(i)} className="w-5 h-5 bg-white/90 text-gray-700 rounded-full flex items-center justify-center">
                    <ArrowLeftRight size={8} />
                  </button>
                  <button onClick={() => onRemove(i)} className="w-5 h-5 bg-white/90 text-red-500 rounded-full flex items-center justify-center">
                    <X size={8} />
                  </button>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] text-ink-muted mb-1 truncate">{f.file.name}</div>
                {f.reason !== '手动添加' && (
                  <div className="text-[9px] text-ink-muted/60 mb-1.5">{f.reason}</div>
                )}
                {/* Toggle prompt area */}
                <button
                  type="button"
                  onClick={() => setExpandedIdx(isExpanded ? null : i)}
                  className={`flex items-center gap-1 text-[10px] font-medium transition-colors ${
                    hasPrompt ? 'text-primary' : 'text-ink-muted hover:text-ink-light'
                  }`}
                >
                  {isExpanded ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                  {hasPrompt ? '已填指令' : '添加生成指令'}
                  <span className="text-[9px] text-ink-muted/50 font-normal ml-0.5">选填</span>
                </button>
              </div>
            </div>

            {/* Expandable prompt area */}
            {isExpanded && (
              <div className="px-2 pb-2 border-t border-cloud-deep pt-2">
                <textarea
                  value={f.promptText}
                  onChange={e => onPromptChange(i, e.target.value)}
                  placeholder="输入生成该图使用的prompt..."
                  rows={2}
                  className="w-full px-3 py-1.5 rounded-lg border border-cloud-deep text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-none"
                />
                {/* Prompt screenshots */}
                <div className="flex gap-1.5 mt-1.5 items-center">
                  {f.promptScreenshots.map((ss, j) => (
                    <div key={j} className="relative w-10 h-10 rounded overflow-hidden bg-cloud-deep group/ss">
                      <img src={ss} alt="" className="w-full h-full object-cover" />
                      <button
                        onClick={() => onRemoveScreenshot(i, j)}
                        className="absolute top-0 right-0 w-3.5 h-3.5 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover/ss:opacity-100 transition-opacity"
                      >
                        <X size={6} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.createElement('input')
                      input.type = 'file'; input.accept = 'image/*'; input.multiple = true
                      input.onchange = () => onAddScreenshot(i, input.files)
                      input.click()
                    }}
                    className="w-10 h-10 border border-dashed border-cloud-deep rounded flex items-center justify-center hover:border-primary/40 hover:bg-primary/5 transition-all"
                  >
                    <ImagePlus size={10} className="text-ink-muted/50" />
                  </button>
                  <span className="text-[9px] text-ink-muted/50 ml-1">指令截图</span>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// Simple image grid (for originals and excellence processed)
function ImageGrid({
  files, side, onRemove, onMove,
}: {
  files: ClassifiedFile[]
  side: 'orig' | 'proc'
  onRemove: (i: number) => void
  onMove: (i: number) => void
}) {
  if (files.length === 0) {
    return (
      <div className="border-2 border-dashed border-cloud-deep rounded-xl py-8 text-center">
        <p className="text-xs text-ink-muted/50">暂无图片</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {files.map((f, i) => (
        <div key={i} className="relative group/thumb aspect-square rounded-lg overflow-hidden bg-cloud-deep">
          <img src={f.preview} alt="" className="w-full h-full object-cover" />
          {f.confidence !== 'high' && f.reason !== '手动添加' && (
            <div className="absolute top-1 left-1 bg-amber-500/80 text-white text-[8px] px-1 py-0.5 rounded backdrop-blur-sm">?</div>
          )}
          <div className="absolute inset-0 bg-black/0 group-hover/thumb:bg-black/40 transition-colors flex items-center justify-center gap-1 opacity-0 group-hover/thumb:opacity-100">
            <button onClick={() => onMove(i)} title={side === 'orig' ? '移到右侧' : '移到左侧'}
              className="w-6 h-6 bg-white/90 text-gray-700 rounded-full flex items-center justify-center hover:bg-white transition-colors">
              <ArrowLeftRight size={10} />
            </button>
            <button onClick={() => onRemove(i)}
              className="w-6 h-6 bg-white/90 text-red-500 rounded-full flex items-center justify-center hover:bg-white transition-colors">
              <X size={10} />
            </button>
          </div>
          {f.reason !== '手动添加' && (
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[8px] py-0.5 px-1.5 truncate">
              {f.confidence !== 'high' && '⚠ '}{f.reason}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// Try to classify by sub-folder names
function tryClassifyByPath(files: File[], category: UploadCategory): { item: ClassifiedFile; side: 'orig' | 'proc' }[] | null {
  const origKeywords = ['原图', '原始', '原片', 'original', 'raw', '素材']
  const procKeywords = category === 'innovation'
    ? ['ai', 'AI', '生成', 'generated', 'aigc']
    : ['精修', '美工', '处理', '修图', 'edited', 'retouched', '排版', 'final']

  let hasOrigPath = false, hasProcPath = false

  for (const file of files) {
    const path = (file as any).webkitRelativePath || ''
    const folders = path.split('/').slice(0, -1).map((p: string) => p.toLowerCase())
    if (folders.some((f: string) => origKeywords.some(kw => f.includes(kw)))) hasOrigPath = true
    if (folders.some((f: string) => procKeywords.some(kw => f.toLowerCase().includes(kw.toLowerCase())))) hasProcPath = true
  }

  const matchesOrig = (path: string) => origKeywords.some(kw => path.includes(kw))
  const matchesProc = (path: string) => procKeywords.some(kw => path.toLowerCase().includes(kw.toLowerCase()))
  const procLabel = category === 'innovation' ? 'AI' : '美工'

  const buildItem = (file: File, isOrig: boolean, reason: string): { item: ClassifiedFile; side: 'orig' | 'proc' } => ({
    side: isOrig ? 'orig' : 'proc',
    item: {
      file, preview: URL.createObjectURL(file),
      classification: isOrig ? 'original' : (category === 'innovation' ? 'ai' : 'processed'),
      confidence: 'high' as const, reason, promptText: '', promptScreenshots: [],
    },
  })

  // Case 1: Both orig and proc subfolders → classify by folder
  if (hasOrigPath && hasProcPath) {
    return files.map(file => {
      const path = ((file as any).webkitRelativePath || '').toLowerCase()
      const isOrig = matchesOrig(path)
      return buildItem(file, isOrig, isOrig ? '文件夹: 原图' : `文件夹: ${procLabel}`)
    })
  }

  // Case 2: Only orig subfolder → inside = 原图, outside = 处理图
  if (hasOrigPath) {
    return files.map(file => {
      const path = ((file as any).webkitRelativePath || '').toLowerCase()
      const isOrig = matchesOrig(path)
      return buildItem(file, isOrig, isOrig ? '文件夹: 原图' : '原图文件夹外 → 处理图')
    })
  }

  // Case 3: Only proc subfolder → inside = 处理图, outside = 原图
  if (hasProcPath) {
    return files.map(file => {
      const path = ((file as any).webkitRelativePath || '').toLowerCase()
      const isProc = matchesProc(path)
      return buildItem(file, !isProc, isProc ? `文件夹: ${procLabel}` : `${procLabel}文件夹外 → 原图`)
    })
  }

  return null
}
