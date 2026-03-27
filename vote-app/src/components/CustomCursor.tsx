import { useEffect, useRef } from 'react'

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const trailRef = useRef<HTMLDivElement>(null)
  const pos = useRef({ x: 0, y: 0 })
  const trailPos = useRef({ x: 0, y: 0 })
  const visible = useRef(false)

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pos.current = { x: e.clientX, y: e.clientY }
      if (!visible.current) {
        visible.current = true
        trailPos.current = { x: e.clientX, y: e.clientY }
        if (dotRef.current) dotRef.current.style.opacity = '1'
        if (trailRef.current) trailRef.current.style.opacity = '1'
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`
      }
    }

    const onDown = () => {
      dotRef.current?.classList.add('cursor-clicking')
      trailRef.current?.classList.add('cursor-clicking')
    }
    const onUp = () => {
      dotRef.current?.classList.remove('cursor-clicking')
      trailRef.current?.classList.remove('cursor-clicking')
    }

    const onOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const isInteractive = target.closest('button, a, [role="button"], input, textarea, select, [class*="cursor-pointer"], [class*="cursor-zoom"]')
      if (isInteractive) {
        dotRef.current?.classList.add('cursor-hovering')
        trailRef.current?.classList.add('cursor-hovering')
      }
    }
    const onOut = () => {
      dotRef.current?.classList.remove('cursor-hovering')
      trailRef.current?.classList.remove('cursor-hovering')
    }

    const onLeave = () => {
      visible.current = false
      if (dotRef.current) dotRef.current.style.opacity = '0'
      if (trailRef.current) trailRef.current.style.opacity = '0'
    }

    // Smooth trailing dot
    let raf: number
    const animate = () => {
      const dx = pos.current.x - trailPos.current.x
      const dy = pos.current.y - trailPos.current.y
      trailPos.current.x += dx * 0.15
      trailPos.current.y += dy * 0.15
      if (trailRef.current) {
        trailRef.current.style.transform = `translate(${trailPos.current.x}px, ${trailPos.current.y}px)`
      }
      raf = requestAnimationFrame(animate)
    }
    raf = requestAnimationFrame(animate)

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('mouseover', onOver)
    window.addEventListener('mouseout', onOut)
    document.addEventListener('mouseleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('mouseover', onOver)
      window.removeEventListener('mouseout', onOut)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  if (typeof window !== 'undefined' && 'ontouchstart' in window) return null

  return (
    <>
      <div ref={dotRef} className="cursor-dot" style={{ opacity: 0 }} />
      <div ref={trailRef} className="cursor-trail" style={{ opacity: 0 }} />
    </>
  )
}
