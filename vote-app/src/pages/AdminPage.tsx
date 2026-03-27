import { useState, useRef, useCallback } from 'react'
import type { Work, Period, Department } from '../types'
import { CATEGORY_LABELS, DEPARTMENT_LABELS } from '../types'
import {
  Users, BarChart3, FileImage, Download, Eye,
  ImagePlus, Trash2, Plus, Calendar, Settings2,
  Clock, Vote, FolderUp, CheckCircle2, Trophy, X, Save, Check
} from 'lucide-react'

interface Props {
  works: Work[]
  periods: Period[]
  maxVotesPerCategory: number
  onPeriodChange: (period: Period, maxVotes: number) => void
  orbitImages: string[]
  onOrbitImagesChange: (images: string[]) => void
}

type Tab = 'overview' | 'period' | 'homepage' | 'works'

export default function AdminPage({ works, periods, maxVotesPerCategory, onPeriodChange, orbitImages, onOrbitImagesChange }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [activeDept, setActiveDept] = useState<Department>('dept1')

  const deptWorks = works.filter(w => w.department === activeDept)
  const deptPeriod = periods.find(p => p.department === activeDept)

  const totalVotes = deptWorks.reduce((s, w) => s + w.voteCount, 0)
  const innovationWorks = deptWorks.filter(w => w.category === 'innovation')
  const excellenceWorks = deptWorks.filter(w => w.category === 'excellence')

  const addOrbitImages = useCallback((urls: string[]) => {
    onOrbitImagesChange([...orbitImages, ...urls])
  }, [orbitImages, onOrbitImagesChange])

  const removeOrbitImage = useCallback((index: number) => {
    onOrbitImagesChange(orbitImages.filter((_, i) => i !== index))
  }, [orbitImages, onOrbitImagesChange])

  const addWorkToOrbit = useCallback((work: Work) => {
    const coverUrl = work.images[work.coverIndex]?.url
    if (coverUrl && !orbitImages.includes(coverUrl)) {
      onOrbitImagesChange([...orbitImages, coverUrl])
    }
  }, [orbitImages, onOrbitImagesChange])

  const addAllWorkImagesToOrbit = useCallback((work: Work) => {
    const newUrls = work.images.map(img => img.url).filter(url => !orbitImages.includes(url))
    if (newUrls.length > 0) {
      onOrbitImagesChange([...orbitImages, ...newUrls])
    }
  }, [orbitImages, onOrbitImagesChange])

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: '数据概览', icon: <BarChart3 size={16} /> },
    { key: 'period', label: '活动设置', icon: <Calendar size={16} /> },
    { key: 'homepage', label: '首页管理', icon: <ImagePlus size={16} /> },
    { key: 'works', label: '作品管理', icon: <FileImage size={16} /> },
  ]

  return (
    <div className="px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-ink">管理后台</h2>
          <p className="text-ink-muted text-sm">{deptPeriod?.title} · <StatusBadge status={deptPeriod?.status || 'draft'} /></p>
        </div>
        <button className="px-4 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors flex items-center gap-1.5">
          <Download size={15} />
          导出 Excel
        </button>
      </div>

      {/* Department switcher */}
      <div className="flex items-center gap-2 mb-4">
        {(['dept1', 'dept2'] as Department[]).map(dept => (
          <button
            key={dept}
            onClick={() => setActiveDept(dept)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeDept === dept
                ? 'bg-gradient-to-r from-violet to-purple text-white shadow-sm'
                : 'bg-cloud-deep/50 text-ink-muted hover:text-ink'
            }`}
          >
            {DEPARTMENT_LABELS[dept]}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1 mb-8 bg-cloud rounded-xl p-1.5 border border-cloud-deep">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-white text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && <OverviewTab totalVotes={totalVotes} worksCount={deptWorks.length} innovationCount={innovationWorks.length} excellenceCount={excellenceWorks.length} />}
      {activeTab === 'period' && deptPeriod && (
        <PeriodTab period={deptPeriod} maxVotes={maxVotesPerCategory} onSave={onPeriodChange} />
      )}
      {activeTab === 'homepage' && (
        <HomepageTab orbitImages={orbitImages} addOrbitImages={addOrbitImages} removeOrbitImage={removeOrbitImage} />
      )}
      {activeTab === 'works' && (
        <WorksTab
          innovationWorks={innovationWorks} excellenceWorks={excellenceWorks}
          orbitImages={orbitImages} onAddToOrbit={addWorkToOrbit} onAddAllToOrbit={addAllWorkImagesToOrbit}
        />
      )}
    </div>
  )
}

/* ─── Status Badge ─── */
function StatusBadge({ status }: { status: Period['status'] }) {
  const map: Record<Period['status'], { label: string; cls: string }> = {
    draft: { label: '草稿', cls: 'bg-gray-100 text-gray-600' },
    submitting: { label: '提交中', cls: 'bg-blue-50 text-blue-600' },
    voting: { label: '投票中', cls: 'bg-primary/10 text-primary' },
    ended: { label: '已结束', cls: 'bg-cloud-deep text-ink-muted' },
  }
  const { label, cls } = map[status]
  return <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{label}</span>
}

/* ─── Overview Tab ─── */
function OverviewTab({ totalVotes, worksCount, innovationCount, excellenceCount }: { totalVotes: number; worksCount: number; innovationCount: number; excellenceCount: number }) {
  return (
    <div className="grid grid-cols-4 gap-4">
      <StatCard icon={<BarChart3 size={20} />} label="总投票数" value={totalVotes} color="primary" />
      <StatCard icon={<FileImage size={20} />} label="参赛作品" value={worksCount} color="gold" />
      <StatCard icon={<FileImage size={20} />} label="创新类" value={innovationCount} color="green" />
      <StatCard icon={<FileImage size={20} />} label="评优类" value={excellenceCount} color="gold" />
    </div>
  )
}

/* ─── Period Settings Tab ─── */
function PeriodTab({
  period, maxVotes: initialMaxVotes, onSave,
}: {
  period: Period
  maxVotes: number
  onSave: (period: Period, maxVotes: number) => void
}) {
  const [title, setTitle] = useState(period.title)
  const [submitStart, setSubmitStart] = useState(period.submitStart)
  const [submitEnd, setSubmitEnd] = useState(period.submitEnd)
  const [voteStart, setVoteStart] = useState(period.voteStart)
  const [voteEnd, setVoteEnd] = useState(period.voteEnd)
  const [maxVotes, setMaxVotes] = useState(initialMaxVotes)
  const [saved, setSaved] = useState(false)

  // Refs for auto-chaining: start → end
  const submitEndRef = useRef<HTMLInputElement>(null)
  const voteEndRef = useRef<HTMLInputElement>(null)

  const handleSave = () => {
    onSave({
      ...period,
      title,
      submitStart,
      submitEnd,
      voteStart,
      voteEnd,
    }, maxVotes)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const hasChanges = title !== period.title
    || submitStart !== period.submitStart
    || submitEnd !== period.submitEnd
    || voteStart !== period.voteStart
    || voteEnd !== period.voteEnd
    || maxVotes !== initialMaxVotes

  return (
    <div className="space-y-6">
      <Section title="基本信息" icon={<Settings2 size={18} />}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="活动名称">
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="input-field" />
          </Field>
          <Field label="当前状态">
            <div className="flex items-center h-[38px]">
              <StatusBadge status={period.status} />
              <span className="text-xs text-ink-muted ml-2">根据时间自动判定</span>
            </div>
          </Field>
        </div>
      </Section>

      <Section title="提交时间" icon={<Clock size={18} />}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="开始时间">
            <ClickDateInput value={submitStart} onChange={setSubmitStart} nextRef={submitEndRef} />
          </Field>
          <Field label="截止时间">
            <ClickDateInput value={submitEnd} onChange={setSubmitEnd} inputRef={submitEndRef} />
          </Field>
        </div>
      </Section>

      <Section title="投票时间" icon={<Vote size={18} />}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="开始时间">
            <ClickDateInput value={voteStart} onChange={setVoteStart} nextRef={voteEndRef} />
          </Field>
          <Field label="截止时间">
            <ClickDateInput value={voteEnd} onChange={setVoteEnd} inputRef={voteEndRef} />
          </Field>
        </div>
      </Section>

      <Section title="投票规则" icon={<Settings2 size={18} />}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="每人每类最多投���数">
            <input type="number" min={1} max={10} value={maxVotes} onChange={e => setMaxVotes(Number(e.target.value))} className="input-field" />
          </Field>
        </div>
      </Section>

      <div className="flex items-center justify-end gap-3">
        {saved && (
          <span className="flex items-center gap-1 text-sm text-green-600 animate-fade-in-up">
            <Check size={15} />
            保存成功
          </span>
        )}
        <button
          onClick={handleSave}
          disabled={!hasChanges && !saved}
          className={`px-6 py-2.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-all ${
            hasChanges
              ? 'bg-gradient-to-r from-violet to-purple text-white hover:shadow-lg hover:shadow-violet/20'
              : 'bg-cloud-deep text-ink-muted'
          }`}
        >
          <Save size={15} />
          保存设置
        </button>
      </div>
    </div>
  )
}

/* ─── Homepage Tab ─── */
function HomepageTab({
  orbitImages, addOrbitImages, removeOrbitImage,
}: {
  orbitImages: string[]
  addOrbitImages: (urls: string[]) => void
  removeOrbitImage: (i: number) => void
}) {
  const [newImageUrl, setNewImageUrl] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const addSingleUrl = () => {
    const url = newImageUrl.trim()
    if (!url) return
    addOrbitImages([url])
    setNewImageUrl('')
  }

  const handleFiles = (files: FileList | null) => {
    if (!files) return
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'))
    if (imageFiles.length === 0) return
    addOrbitImages(imageFiles.map(f => URL.createObjectURL(f)))
  }

  const clearAllImages = () => {
    orbitImages.forEach(url => {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url)
    })
    onOrbitImagesChange([])
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    handleFiles(e.dataTransfer.files)
  }, [addOrbitImages])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragging(false)
  }, [])

  return (
    <div className="space-y-6">
      <Section title="首页轮播图" icon={<ImagePlus size={18} />} badge={`${orbitImages.length} 张`}>
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all mb-5 ${
            isDragging ? 'border-primary bg-primary/5' : 'border-cloud-deep hover:border-primary/40'
          }`}
        >
          <FolderUp size={32} className="mx-auto mb-3 text-ink-muted" />
          <p className="text-sm text-ink-muted mb-3">拖拽图片到此处上传</p>
          <div className="flex items-center justify-center gap-3">
            <button onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 bg-gradient-to-r from-violet to-purple text-white rounded-lg text-sm font-medium hover:shadow-lg hover:shadow-violet/20 transition-all flex items-center gap-1.5">
              <ImagePlus size={15} />
              选择图片
            </button>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden"
            onChange={e => { handleFiles(e.target.files); e.target.value = '' }} />
        </div>

        <div className="flex gap-2 mb-5">
          <input type="text" value={newImageUrl} onChange={e => setNewImageUrl(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addSingleUrl()}
            placeholder="或输入图片 URL..." className="input-field flex-1" />
          <button onClick={addSingleUrl} disabled={!newImageUrl.trim()}
            className="px-4 py-2 bg-gradient-to-r from-violet to-purple text-white rounded-lg text-sm font-medium hover:shadow-lg hover:shadow-violet/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5">
            <Plus size={15} />
            添加
          </button>
        </div>

        {orbitImages.length > 0 ? (
          <>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-ink-muted">点击右上角 × 移除单张</span>
              <button onClick={clearAllImages}
                className="px-3 py-1.5 text-xs text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-1">
                <Trash2 size={12} />
                清空全部
              </button>
            </div>
            <div className="grid grid-cols-6 gap-3 max-h-96 overflow-y-auto">
            {orbitImages.map((url, i) => (
              <div key={i} className="group relative rounded-lg overflow-hidden bg-white border border-cloud-deep aspect-[3/2]">
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button onClick={() => removeOrbitImage(i)}
                  className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600">
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
          </>
        ) : (
          <div className="text-center py-8 text-ink-muted text-sm">
            暂无自定义图片，将使用作品图片作为轮播
          </div>
        )}
      </Section>
    </div>
  )
}

/* ─── Works Tab ─── */
function WorksTab({
  innovationWorks, excellenceWorks, orbitImages, onAddToOrbit, onAddAllToOrbit,
}: {
  innovationWorks: Work[]; excellenceWorks: Work[]
  orbitImages: string[]; onAddToOrbit: (w: Work) => void; onAddAllToOrbit: (w: Work) => void
}) {
  return (
    <div className="space-y-8">
      {(['innovation', 'excellence'] as const).map(cat => {
        const catWorks = cat === 'innovation' ? innovationWorks : excellenceWorks
        const sorted = [...catWorks].sort((a, b) => b.voteCount - a.voteCount)
        return (
          <div key={cat}>
            <h3 className="text-lg font-bold text-ink mb-3 flex items-center gap-2">
              {CATEGORY_LABELS[cat]}
              <span className="text-sm font-normal text-ink-muted">{catWorks.length} 件</span>
            </h3>
            <div className="bg-cloud rounded-xl border border-cloud-deep overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-cloud-deep bg-cloud-deep/30">
                    <th className="text-left py-3 px-4 font-medium text-ink-muted">排名</th>
                    <th className="text-left py-3 px-4 font-medium text-ink-muted">序号</th>
                    <th className="text-left py-3 px-4 font-medium text-ink-muted">封面</th>
                    <th className="text-left py-3 px-4 font-medium text-ink-muted">提交人</th>
                    <th className="text-left py-3 px-4 font-medium text-ink-muted">票数</th>
                    <th className="text-left py-3 px-4 font-medium text-ink-muted">轮播</th>
                    <th className="text-left py-3 px-4 font-medium text-ink-muted">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((w, i) => {
                    const coverUrl = w.images[w.coverIndex]?.url
                    const isInOrbit = coverUrl ? orbitImages.includes(coverUrl) : false
                    const allInOrbit = w.images.every(img => orbitImages.includes(img.url))
                    return (
                      <tr key={w.id} className="border-b border-cloud-deep/40 hover:bg-cloud-deep/20 transition-colors">
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                            i === 0 ? 'bg-gold/20 text-gold'
                              : i === 1 ? 'bg-silver/20 text-ink-light'
                                : i === 2 ? 'bg-bronze/20 text-bronze'
                                  : 'text-ink-muted'
                          }`}>{i + 1}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-ink-muted">#{String(w.serialNo).padStart(3, '0')}</td>
                        <td className="py-3 px-4">
                          {coverUrl && <img src={coverUrl} alt="" className="w-12 h-8 rounded object-cover border border-cloud-deep" />}
                        </td>
                        <td className="py-3 px-4 font-medium text-ink">{w.submitterName}</td>
                        <td className="py-3 px-4"><span className="font-bold text-primary">{w.voteCount}</span></td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            {isInOrbit ? (
                              <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                <CheckCircle2 size={12} />已加入
                              </span>
                            ) : (
                              <button onClick={() => onAddToOrbit(w)}
                                className="text-xs text-primary hover:text-primary-dark bg-primary/5 hover:bg-primary/10 px-2 py-1 rounded-full transition-colors flex items-center gap-1">
                                <Trophy size={12} />封面
                              </button>
                            )}
                            {!allInOrbit && (
                              <button onClick={() => onAddAllToOrbit(w)}
                                className="text-xs text-ink-muted hover:text-primary bg-cloud-deep/50 hover:bg-primary/10 px-2 py-1 rounded-full transition-colors flex items-center gap-1"
                                title={`添加全部 ${w.images.length} 张图片`}>
                                <ImagePlus size={12} />全部({w.images.length})
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <button className="text-ink-muted hover:text-ink transition-colors"><Eye size={16} /></button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ─── Datetime input — double-click opens native picker, auto-chains to next ─── */
function ClickDateInput({ value, onChange, inputRef, nextRef }: {
  value: string
  onChange: (v: string) => void
  inputRef?: React.RefObject<HTMLInputElement | null>
  nextRef?: React.RefObject<HTMLInputElement | null>
}) {
  const localRef = useRef<HTMLInputElement>(null)
  const ref = inputRef || localRef

  const formatDisplay = (v: string) => {
    if (!v) return '双击设置时间'
    const d = new Date(v)
    if (isNaN(d.getTime())) return v
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }

  const openPicker = () => {
    const el = ref.current
    if (!el) return
    el.style.opacity = '1'
    el.style.pointerEvents = 'auto'
    el.style.position = 'static'
    el.focus()
    el.showPicker?.()
  }

  const closePicker = () => {
    const el = ref.current
    if (!el) return
    el.style.opacity = '0'
    el.style.pointerEvents = 'none'
    el.style.position = 'absolute'
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value)
    // Auto-chain: after picking, focus next input
    if (nextRef?.current) {
      setTimeout(() => {
        closePicker()
        const next = nextRef.current!
        next.style.opacity = '1'
        next.style.pointerEvents = 'auto'
        next.style.position = 'static'
        next.focus()
        next.showPicker?.()
      }, 100)
    } else {
      setTimeout(() => closePicker(), 100)
    }
  }

  return (
    <div className="relative">
      {/* Display layer — double-click opens picker */}
      <div
        onDoubleClick={openPicker}
        className="input-field flex items-center gap-2 cursor-pointer hover:border-primary/50 transition-colors select-none"
      >
        <Calendar size={14} className="text-ink-muted shrink-0" />
        <span className={value ? 'text-ink' : 'text-ink-muted/50'}>{formatDisplay(value)}</span>
      </div>
      {/* Hidden native input */}
      <input
        ref={ref}
        type="datetime-local"
        value={value}
        onChange={handleChange}
        onBlur={() => setTimeout(() => closePicker(), 200)}
        className="input-field absolute inset-0 opacity-0 pointer-events-none"
      />
    </div>
  )
}

/* ─── Shared UI ─── */
function Section({ title, icon, badge, children }: {
  title: string; icon: React.ReactNode; badge?: string; children: React.ReactNode
}) {
  return (
    <div className="bg-cloud rounded-xl border border-cloud-deep p-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-primary">{icon}</span>
        <h3 className="text-base font-bold text-ink">{title}</h3>
        {badge && <span className="text-xs text-ink-muted bg-cloud-deep/50 rounded-full px-2.5 py-0.5">{badge}</span>}
      </div>
      {children}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-ink-muted mb-1.5">{label}</label>
      {children}
    </div>
  )
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  const colors: Record<string, string> = {
    primary: 'bg-primary/10 text-primary',
    gold: 'bg-gold/10 text-gold',
    green: 'bg-green-50 text-green-600',
  }
  return (
    <div className="bg-cloud rounded-xl border border-cloud-deep p-5">
      <div className={`inline-flex p-2 rounded-lg mb-3 ${colors[color]}`}>{icon}</div>
      <div className="text-2xl font-bold text-ink">{value}</div>
      <div className="text-sm text-ink-muted">{label}</div>
    </div>
  )
}
