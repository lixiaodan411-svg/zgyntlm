import { useEffect, useRef, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Vote, Upload, Sparkles, Archive, ArrowRight, UserCog } from 'lucide-react'
import type { Period, Department } from '../types'
import { DEPARTMENT_LABELS } from '../types'

interface Props {
  periods: Period[]
  orbitImages: string[]
}

const A = 720   // semi-major
const B = 420   // semi-minor
const IMG_W = 110
const IMG_H = 75
const MAX_ITEMS = 36

export default function LandingPage({ periods, orbitImages }: Props) {
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)
  const orbitRef = useRef<HTMLDivElement>(null)
  const gradientRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  // All animation state lives in refs — zero React re-renders
  const animState = useRef({
    rotation: 0,
    tiltX: 15,
    tiltY: 0,
    shineX: 50,
    shineY: 50,
    paused: false,
    hoveredIdx: -1,
    speed: 0.006,
  })

  const images = useMemo(() => {
    const shuffled = [...orbitImages].sort(() => Math.random() - 0.5)
    return shuffled.slice(0, MAX_ITEMS)
  }, [orbitImages])

  const total = images.length

  // Mouse move — update refs only, no setState
  const handleMouseMove = useCallback((e: MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const s = animState.current
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    s.tiltX = 15 - ny * 8
    s.tiltY = nx * 10
    s.shineX = ((e.clientX - rect.left) / rect.width) * 100
    s.shineY = ((e.clientY - rect.top) / rect.height) * 100
  }, [])

  // Single rAF loop — direct DOM writes
  useEffect(() => {
    if (total === 0) return

    let lastTime = performance.now()
    let raf = 0

    const tick = (time: number) => {
      const delta = time - lastTime
      lastTime = time
      const s = animState.current

      if (!s.paused) {
        s.rotation = (s.rotation + delta * s.speed) % 360
      }

      // Update orbit container tilt
      if (orbitRef.current) {
        orbitRef.current.style.transform = `rotateX(${s.tiltX}deg) rotateY(${s.tiltY}deg)`
      }

      // Update gradient
      if (gradientRef.current) {
        gradientRef.current.style.background =
          `radial-gradient(600px circle at ${s.shineX}% ${s.shineY}%, rgba(124,92,252,0.07) 0%, transparent 60%)`
      }

      // Update title shine
      if (titleRef.current) {
        titleRef.current.style.backgroundPosition = `0% 0%, ${s.shineX}% ${s.shineY}%`
      }

      // Update each orbit item
      for (let i = 0; i < total; i++) {
        const el = itemRefs.current[i]
        if (!el) continue

        const angle = (360 / total) * i + s.rotation
        const rad = (angle * Math.PI) / 180
        const x = Math.cos(rad) * A
        const z = Math.sin(rad) * B
        const depthNorm = (z + B) / (2 * B)
        const scale = 0.35 + depthNorm * 0.75
        const opacity = 0.15 + depthNorm * 0.85
        const isHovered = s.hoveredIdx === i

        el.style.transform = `translate(-50%, -50%) translate3d(${x}px, 0px, ${z}px)`
        el.style.zIndex = String(Math.round(z + B))

        const inner = el.firstElementChild as HTMLElement
        if (inner) {
          const blur = isHovered ? 0 : Math.max(0, (1 - depthNorm) * 4)
          inner.style.opacity = String(isHovered ? 1 : opacity)
          inner.style.transform = `scale(${isHovered ? scale * 1.3 : scale})`
          inner.style.filter = blur > 0.1 ? `blur(${blur}px)` : 'none'
          inner.style.boxShadow = isHovered
            ? '0 8px 30px rgba(124,92,252,0.25)'
            : `0 ${2 + depthNorm * 4}px ${4 + depthNorm * 12}px rgba(0,0,0,${0.05 + depthNorm * 0.12})`
        }
      }

      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)

    const container = containerRef.current
    container?.addEventListener('mousemove', handleMouseMove)

    return () => {
      cancelAnimationFrame(raf)
      container?.removeEventListener('mousemove', handleMouseMove)
    }
  }, [total, handleMouseMove])

  const getPeriod = (dept: Department) => periods.find(p => p.department === dept)

  const statusText = (dept: Department) => {
    const p = getPeriod(dept)
    if (!p) return '即将开始'
    switch (p.status) {
      case 'submitting': return '作品提交中'
      case 'voting': return '投票进行中'
      case 'ended': return '已结束'
      default: return '即将开始'
    }
  }

  const handleDeptClick = (dept: Department) => {
    const p = getPeriod(dept)
    if (!p) { navigate(`/${dept}/archive`); return }
    switch (p.status) {
      case 'submitting': navigate(`/${dept}/submit`); break
      case 'voting': navigate(`/${dept}/vote`); break
      default: navigate(`/${dept}/archive`); break
    }
  }

  const ctaInfo = (dept: Department) => {
    const p = getPeriod(dept)
    if (!p || p.status === 'draft' || p.status === 'ended') {
      return { label: '浏览往期', icon: <Archive size={15} />, cls: 'bg-ink text-white hover:bg-ink-light' }
    }
    if (p.status === 'submitting') {
      return { label: '提交作品', icon: <Upload size={15} />, cls: 'bg-gradient-to-r from-purple to-pink text-white hover:shadow-lg hover:shadow-pink/20' }
    }
    return { label: '参与投票', icon: <Vote size={15} />, cls: 'bg-gradient-to-r from-violet to-purple text-white hover:shadow-lg hover:shadow-violet/20' }
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 bg-white overflow-hidden flex items-center justify-center"
    >
      {/* Admin entry */}
      <button
        onClick={() => navigate('/admin')}
        className="absolute top-5 right-6 z-[600] flex items-center gap-1.5 px-3 py-1.5 bg-white/80 hover:bg-white border border-cloud-deep/40 rounded-full text-xs text-ink-muted hover:text-ink transition-all shadow-sm"
      >
        <UserCog size={13} />
        管理后台
      </button>

      {/* Radial gradient — updated via ref */}
      <div ref={gradientRef} className="absolute inset-0" />

      <div className="relative w-full h-full flex items-center justify-center" style={{ perspective: '1000px' }}>
        {/* Orbit ring */}
        <div
          ref={orbitRef}
          className="absolute"
          style={{
            width: A * 2,
            height: B * 2,
            transformStyle: 'preserve-3d',
            transform: 'rotateX(15deg)',
            willChange: 'transform',
          }}
        >
          {images.map((url, i) => (
            <div
              key={i}
              ref={el => { itemRefs.current[i] = el }}
              className="absolute left-1/2 top-1/2"
              style={{ willChange: 'transform' }}
              onMouseEnter={() => { animState.current.hoveredIdx = i; animState.current.speed = 0.002 }}
              onMouseLeave={() => { animState.current.hoveredIdx = -1; animState.current.speed = 0.006 }}
              onClick={() => { animState.current.paused = !animState.current.paused }}
            >
              <div
                className="rounded-lg overflow-hidden bg-white"
                style={{ width: IMG_W, height: IMG_H, willChange: 'transform, opacity' }}
              >
                <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
              </div>
            </div>
          ))}
        </div>

        {/* Center content */}
        <div className="relative z-[500] flex flex-col items-center pointer-events-none">
          <div className="pointer-events-auto flex flex-col items-center">
            <div className="text-center mb-3 animate-fade-in-up">
              <h1
                ref={titleRef}
                className="text-7xl font-bold tracking-tight leading-tight"
                style={{
                  backgroundImage: `
                    linear-gradient(135deg, #7C5CFC 0%, #B47AFF 40%, #E07AFF 60%, #B47AFF 100%),
                    radial-gradient(120px circle at 50% 50%, rgba(255,255,255,0.9) 0%, transparent 70%)
                  `,
                  backgroundSize: '100% 100%, 200% 200%',
                  backgroundPosition: '0% 0%, 50% 50%',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                每月评优
              </h1>
            </div>

            <p className="text-ink-muted/80 text-base mb-8 max-w-md text-center animate-fade-in-up drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]" style={{ animationDelay: '0.1s' }}>
              每月精选优秀设计作品，为你喜欢的创意投票
            </p>

            <div className="flex gap-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              {(['dept1', 'dept2'] as Department[]).map(dept => {
                const cta = ctaInfo(dept)
                return (
                  <button
                    key={dept}
                    onClick={() => handleDeptClick(dept)}
                    className="group relative bg-white/90 border border-cloud-deep/40 rounded-2xl px-8 py-6 shadow-sm hover:shadow-md hover:scale-[1.02] transition-all duration-300 flex flex-col items-center gap-3 min-w-[180px]"
                  >
                    <span className="text-lg font-bold text-ink">{DEPARTMENT_LABELS[dept]}</span>
                    <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <Sparkles size={11} className="text-primary" />
                      {statusText(dept)}
                    </span>
                    <span className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${cta.cls}`}>
                      {cta.icon}
                      {cta.label}
                      <ArrowRight size={13} className="opacity-0 -ml-1 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
