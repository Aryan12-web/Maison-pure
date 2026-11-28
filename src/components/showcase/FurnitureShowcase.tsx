import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { gsap } from 'gsap'
import furniture from '../../data/furniture'
import FurnitureDetails from './FurnitureDetails'
import FurnitureStage from './FurnitureStage'
import ShowcaseNavigation from './ShowcaseNavigation'
import './furniture-showcase.css'

const lastIndex = furniture.length - 1
const swipeThreshold = 56
const transitionCooldownMs = 160

function FurnitureShowcase() {
  const showcaseRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const detailsRef = useRef<HTMLDivElement>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const activeIndexRef = useRef(0)
  const animationLockedRef = useRef(false)
  const cooldownTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null)
  const pointerStartRef = useRef<{ id: number; x: number; y: number } | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const activeItem = furniture[activeIndex]

  const transitionTo = useCallback((requestedIndex: number) => {
    if (!Number.isInteger(requestedIndex) || requestedIndex < 0 || requestedIndex > lastIndex) return
    if (animationLockedRef.current || requestedIndex === activeIndexRef.current) return

    const previousIndex = activeIndexRef.current
    const timeline = timelineRef.current
    const stage = stageRef.current
    const details = detailsRef.current
    const images = stage ? Array.from(stage.querySelectorAll<HTMLImageElement>('.furniture-showcase__image')) : []
    const currentImage = images[activeIndexRef.current]
    const nextImage = images[requestedIndex]

    if (!timeline || !currentImage || !nextImage || !details) return

    activeIndexRef.current = requestedIndex
    setActiveIndex(requestedIndex)

    const settleStage = () => {
      gsap.set(images, {
        autoAlpha: 0,
        x: 0,
        y: 24,
        scale: 0.92,
        rotation: 0,
        rotationY: 0,
        zIndex: 1,
      })
      gsap.set(nextImage, { autoAlpha: 1, x: 0, y: 0, scale: 1, zIndex: 2 })
      gsap.set(details, { clearProps: 'opacity,transform,visibility' })
    }

    animationLockedRef.current = true
    if (cooldownTimerRef.current !== null) window.clearTimeout(cooldownTimerRef.current)

    const finishTransition = () => {
      settleStage()
      timeline.pause()
      cooldownTimerRef.current = window.setTimeout(() => {
        animationLockedRef.current = false
        cooldownTimerRef.current = null
      }, transitionCooldownMs)
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timeline.pause(0).clear()
      settleStage()
      animationLockedRef.current = false
      return
    }

    const direction = requestedIndex > previousIndex ? 1 : -1
    timeline.pause(0).clear()
    gsap.set(images, {
      autoAlpha: 0,
      x: 0,
      y: 24,
      scale: 0.92,
      rotation: 0,
      rotationY: 0,
      zIndex: 1,
    })
    gsap.set(currentImage, { autoAlpha: 1, x: 0, y: 0, scale: 1, zIndex: 2 })
    gsap.set(nextImage, { autoAlpha: 0, x: 0, y: 24, scale: 0.92, zIndex: 1 })

    timeline
      .fromTo(currentImage, {
        autoAlpha: 1,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        rotationY: 0,
        transformOrigin: '50% 72%',
        zIndex: 2,
      }, {
        autoAlpha: 0,
        x: -direction * 82,
        y: -16,
        scale: 0.82,
        rotation: direction * 17,
        rotationY: direction * 10,
        duration: 0.78,
        ease: 'power2.inOut',
        zIndex: 1,
      }, 0)
      .fromTo(nextImage, {
        autoAlpha: 0,
        x: direction * 112,
        y: 38,
        scale: 0.78,
        rotation: -direction * 15,
        rotationY: -direction * 12,
        transformOrigin: '50% 72%',
        zIndex: 3,
      }, {
        autoAlpha: 1,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        rotationY: 0,
        duration: 0.82,
        ease: 'power3.out',
      }, 0)
      .fromTo(details, {
        autoAlpha: 0.25,
        y: 15,
      }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.64,
        ease: 'power2.out',
      }, 0.12)

    timeline.eventCallback('onComplete', finishTransition)
    timeline.play(0)
  }, [])

  useEffect(() => {
    const showcase = showcaseRef.current
    const stage = stageRef.current
    const details = detailsRef.current
    if (!showcase || !stage || !details) return

    const context = gsap.context(() => {
      const images = Array.from(stage.querySelectorAll<HTMLImageElement>('.furniture-showcase__image'))
      gsap.set(images, {
        autoAlpha: 0,
        x: 0,
        y: 24,
        scale: 0.92,
        rotation: 0,
        rotationY: 0,
        transformOrigin: '50% 72%',
        zIndex: 1,
      })
      gsap.set(images[0], { autoAlpha: 1, x: 0, y: 0, scale: 1, zIndex: 2 })
      timelineRef.current = gsap.timeline({ paused: true })
    }, showcase)

    return () => {
      context.revert()
      timelineRef.current?.kill()
      timelineRef.current = null
      if (cooldownTimerRef.current !== null) window.clearTimeout(cooldownTimerRef.current)
      cooldownTimerRef.current = null
      animationLockedRef.current = false
      pointerStartRef.current = null
    }
  }, [])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    pointerStartRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    if (event.pointerType === 'mouse') event.preventDefault()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // The browser may cancel a vertical touch gesture to continue normal page scrolling.
    }
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current
    if (!start || start.id !== event.pointerId) return
    pointerStartRef.current = null

    const deltaX = event.clientX - start.x
    const deltaY = event.clientY - start.y
    if (Math.abs(deltaX) < swipeThreshold || Math.abs(deltaX) < Math.abs(deltaY) * 1.3) return

    transitionTo(activeIndexRef.current + (deltaX < 0 ? 1 : -1))
  }

  const onPointerCancel = () => {
    pointerStartRef.current = null
  }

  return (
    <section className="furniture-showcase" id="collection" ref={showcaseRef} aria-label={"Maison \u00C9pure furniture collection"}>
      <div className="furniture-showcase__shell">
        <header className="furniture-showcase__heading">
          <div>
            <p className="label">The collection <span aria-hidden="true">/</span> 2026</p>
            <p className="furniture-showcase__intro">Five considered forms, each composed to bring a little more feeling into the everyday.</p>
          </div>
        </header>

        <div className="furniture-showcase__layout">
          <FurnitureStage
            stageRef={stageRef}
            items={furniture}
            activeIndex={activeIndex}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onKeyboardNavigate={(direction) => transitionTo(activeIndexRef.current + direction)}
          />
          <div className="furniture-showcase__details-wrap" ref={detailsRef}>
            <FurnitureDetails item={activeItem} key={activeItem.id} />
          </div>
        </div>

        <footer className="furniture-showcase__footer">
          <ShowcaseNavigation items={furniture} activeIndex={activeIndex} />
          <div className="furniture-showcase__footer-meta">
            <p className="furniture-showcase__gesture-hint">
              <span className="furniture-showcase__gesture-hint--desktop">Drag to explore</span>
              <span className="furniture-showcase__gesture-hint--mobile">Swipe to explore</span>
            </p>
            <p className="furniture-showcase__progress" aria-live="polite" aria-atomic="true">
              {String(activeIndex + 1).padStart(2, '0')} <span aria-hidden="true">/</span> {String(furniture.length).padStart(2, '0')}
            </p>
          </div>
        </footer>
      </div>
    </section>
  )
}

export default FurnitureShowcase
