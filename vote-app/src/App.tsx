import { useState, useMemo, useCallback } from 'react'
import { Routes, Route, NavLink, useLocation, useParams, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import VotePage from './pages/VotePage'
import LiveBoard from './pages/LiveBoard'
import SubmitPage from './pages/SubmitPage'
import AdminPage from './pages/AdminPage'
import ArchivePage from './pages/ArchivePage'
import CustomCursor from './components/CustomCursor'
import { MOCK_WORKS, MOCK_USER_VOTES, CURRENT_PERIODS, PAST_PERIODS, PAST_WORKS } from './mockData'
import type { Period, UserVoteState, Category, Department } from './types'
import { MAX_VOTES_PER_CATEGORY, DEPARTMENT_LABELS } from './types'
import { Vote, Trophy, Upload, UserCog, Archive, ArrowLeft } from 'lucide-react'

/** Auto-compute period status from current time + date ranges */
function computePeriodStatus(p: Period): Period['status'] {
  const now = new Date()
  const submitStart = new Date(p.submitStart)
  const submitEnd = new Date(p.submitEnd)
  const voteStart = new Date(p.voteStart)
  const voteEnd = new Date(p.voteEnd)

  if (now < submitStart) return 'draft'
  if (now >= submitStart && now <= submitEnd) return 'submitting'
  if (now >= voteStart && now <= voteEnd) return 'voting'
  if (now > voteEnd) return 'ended'
  return 'draft'
}

function NavBar({ dept, period }: { dept: Department; period: Period | undefined }) {
  const isActive = period?.status === 'submitting' || period?.status === 'voting'

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-cloud-deep/40">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-3">
          <NavLink to="/" className="flex items-center gap-1.5 text-ink-muted hover:text-ink transition-colors text-sm">
            <ArrowLeft size={14} />
            返回
          </NavLink>
          <div className="w-px h-4 bg-cloud-deep" />
          <span className="text-lg font-bold text-ink tracking-tight">
            {DEPARTMENT_LABELS[dept]}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {isActive && (
            <>
              <NavLink to={`/${dept}/submit`} className={({ isActive: a }) =>
                `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  a ? 'bg-gradient-to-r from-violet to-purple text-white' : 'text-ink-muted hover:text-ink hover:bg-cloud-deep/60'
                }`
              }>
                <Upload size={15} />
                提交
              </NavLink>
              <NavLink to={`/${dept}/vote`} className={({ isActive: a }) =>
                `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  a ? 'bg-gradient-to-r from-violet to-purple text-white' : 'text-ink-muted hover:text-ink hover:bg-cloud-deep/60'
                }`
              }>
                <Vote size={15} />
                投票
              </NavLink>
            </>
          )}
          <NavLink to={`/${dept}/archive`} className={({ isActive: a }) =>
            `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
              a ? 'bg-gradient-to-r from-violet to-purple text-white' : 'text-ink-muted hover:text-ink hover:bg-cloud-deep/60'
            }`
          }>
            <Archive size={15} />
            往期
          </NavLink>
          {isActive && (
            <NavLink to={`/${dept}/results`} className={({ isActive: a }) =>
              `flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                a ? 'bg-gradient-to-r from-violet to-purple text-white' : 'text-ink-muted hover:text-ink hover:bg-cloud-deep/60'
              }`
            }>
              <Trophy size={15} />
              结果
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  )
}

/** Wrapper that extracts dept from URL and renders NavBar + page */
function DeptLayout({ periods, children }: { periods: Period[]; children: React.ReactNode }) {
  const { dept } = useParams<{ dept: string }>()
  const deptKey = dept as Department
  const period = periods.find(p => p.department === deptKey)

  return (
    <>
      <NavBar dept={deptKey} period={period} />
      <div className="max-w-7xl mx-auto pt-14">
        {children}
      </div>
    </>
  )
}

function App() {
  const [works, setWorks] = useState(MOCK_WORKS)
  const [userVotes, setUserVotes] = useState<UserVoteState>(MOCK_USER_VOTES)
  const [customOrbitImages, setCustomOrbitImages] = useState<string[]>([])
  const [periods, setPeriods] = useState<Period[]>(() =>
    CURRENT_PERIODS.map(p => ({ ...p, status: computePeriodStatus(p) }))
  )
  const [maxVotesPerCategory, setMaxVotesPerCategory] = useState(MAX_VOTES_PER_CATEGORY)
  const location = useLocation()

  const allPeriods = useMemo(() => [...periods, ...PAST_PERIODS], [periods])
  const allWorks = useMemo(() => [...works, ...PAST_WORKS], [works])

  const orbitImages = useMemo(() => {
    if (customOrbitImages.length > 0) return customOrbitImages
    return works.flatMap(w => w.images.map(img => img.url))
  }, [customOrbitImages, works])

  const handlePeriodChange = useCallback((updated: Period, newMaxVotes: number) => {
    updated.status = computePeriodStatus(updated)
    setPeriods(prev => prev.map(p => p.department === updated.department ? updated : p))
    setMaxVotesPerCategory(newMaxVotes)
  }, [])

  const handleVote = (workId: string, category: Category) => {
    const voted = userVotes[category]
    if (voted.length >= maxVotesPerCategory || voted.includes(workId)) return

    setUserVotes(prev => ({
      ...prev,
      [category]: [...prev[category], workId],
    }))
    setWorks(prev =>
      prev.map(w => w.id === workId ? { ...w, voteCount: w.voteCount + 1 } : w)
    )
  }

  const handleUnvote = (workId: string, category: Category) => {
    if (!userVotes[category].includes(workId)) return

    setUserVotes(prev => ({
      ...prev,
      [category]: prev[category].filter(id => id !== workId),
    }))
    setWorks(prev =>
      prev.map(w => w.id === workId ? { ...w, voteCount: Math.max(0, w.voteCount - 1) } : w)
    )
  }

  const votedUserCounts: Record<string, number> = {
    innovation: 78,
    excellence: 65,
  }

  const isFullScreen = location.pathname === '/' || /\/[^/]+\/results$/.test(location.pathname)

  /** Get dept-filtered data for a page */
  const getDeptWorks = (dept: string) => works.filter(w => w.department === dept)
  const getDeptPeriod = (dept: string) => periods.find(p => p.department === dept)

  return (
    <div className="min-h-screen bg-cloud-light">
      <CustomCursor />
      <Routes>
        {/* Landing */}
        <Route path="/" element={
          <LandingPage periods={periods} orbitImages={orbitImages} />
        } />

        {/* Dept-scoped pages */}
        <Route path="/:dept/vote" element={
          <DeptLayout periods={periods}>
            <DeptVotePage
              allWorks={works} userVotes={userVotes} periods={periods}
              onVote={handleVote} onUnvote={handleUnvote} votedUserCounts={votedUserCounts}
            />
          </DeptLayout>
        } />
        <Route path="/:dept/submit" element={
          <DeptLayout periods={periods}>
            <DeptSubmitPage periods={periods} />
          </DeptLayout>
        } />
        <Route path="/:dept/archive" element={
          <DeptLayout periods={periods}>
            <DeptArchivePage allWorks={allWorks} allPeriods={allPeriods} />
          </DeptLayout>
        } />
        <Route path="/:dept/results" element={
          <DeptResultsPage allWorks={works} periods={periods} />
        } />

        {/* Admin — no dept scope */}
        <Route path="/admin" element={
          <>
            <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-cloud-deep/40">
              <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
                <NavLink to="/" className="text-lg font-bold text-ink tracking-tight hover:opacity-80 transition-opacity">
                  <span className="bg-gradient-to-r from-violet to-purple bg-clip-text text-transparent">每月</span>评优
                </NavLink>
                <NavLink to="/admin" className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-gradient-to-r from-violet to-purple text-white">
                  <UserCog size={15} />
                  用户管理
                </NavLink>
              </div>
            </nav>
            <div className="max-w-7xl mx-auto pt-14">
              <AdminPage
                works={works}
                periods={periods}
                maxVotesPerCategory={maxVotesPerCategory}
                onPeriodChange={handlePeriodChange}
                orbitImages={customOrbitImages}
                onOrbitImagesChange={setCustomOrbitImages}
              />
            </div>
          </>
        } />
        {/* Legacy redirects + catch-all */}
        <Route path="/vote" element={<Navigate to="/" replace />} />
        <Route path="/submit" element={<Navigate to="/" replace />} />
        <Route path="/archive" element={<Navigate to="/" replace />} />
        <Route path="/results" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

/** Wrappers that extract :dept param and pass filtered data */

function DeptVotePage({ allWorks, userVotes, periods, onVote, onUnvote, votedUserCounts }: {
  allWorks: typeof MOCK_WORKS; userVotes: UserVoteState; periods: Period[]
  onVote: (id: string, cat: Category) => void; onUnvote: (id: string, cat: Category) => void
  votedUserCounts: Record<string, number>
}) {
  const { dept } = useParams<{ dept: string }>()
  const deptWorks = allWorks.filter(w => w.department === dept)
  const period = periods.find(p => p.department === dept)
  if (!period) return null

  return (
    <VotePage
      works={deptWorks} userVotes={userVotes} period={period}
      onVote={onVote} onUnvote={onUnvote} votedUserCounts={votedUserCounts}
    />
  )
}

function DeptSubmitPage({ periods }: { periods: Period[] }) {
  const { dept } = useParams<{ dept: string }>()
  const period = periods.find(p => p.department === dept)
  if (!period) return null
  return <SubmitPage period={period} />
}

function DeptArchivePage({ allWorks, allPeriods }: { allWorks: typeof MOCK_WORKS; allPeriods: Period[] }) {
  const { dept } = useParams<{ dept: string }>()
  const deptWorks = allWorks.filter(w => w.department === dept)
  const deptPeriods = allPeriods.filter(p => p.department === dept)
  return <ArchivePage works={deptWorks} periods={deptPeriods} />
}

function DeptResultsPage({ allWorks, periods }: { allWorks: typeof MOCK_WORKS; periods: Period[] }) {
  const { dept } = useParams<{ dept: string }>()
  const deptWorks = allWorks.filter(w => w.department === dept)
  const period = periods.find(p => p.department === dept)
  if (!period) return null
  return <LiveBoard works={deptWorks} period={period} />
}

export default App
