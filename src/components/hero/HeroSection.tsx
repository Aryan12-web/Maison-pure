import { ArrowDown, ArrowRight } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import assetManifest from '../../data/assetManifest'
import './hero-section.css'

function HeroSection() {
  const heroRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const hero = heroRef.current
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const context = gsap.context(() => {
      const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } })
      entrance
        .from('.hero-section__eyebrow', { opacity: 0, y: 14, duration: 0.65 })
        .from('.hero-section__title-line', { opacity: 0, yPercent: 105, duration: 0.9, stagger: 0.12 }, '-=0.3')
        .from('.hero-section__description', { opacity: 0, y: 18, duration: 0.7 }, '-=0.42')
        .from('.hero-section__actions > *', { opacity: 0, y: 12, duration: 0.55, stagger: 0.12 }, '-=0.35')
        .from('.hero-section__note', { opacity: 0, y: 12, duration: 0.6 }, '-=0.35')
        .from('.hero-section__sofa', { opacity: 0, scale: 0.9, rotation: -3, duration: 1.25, ease: 'power2.out' }, '-=1.1')
        .from('.hero-section__detail', { opacity: 0, y: 16, duration: 0.75, stagger: 0.16 }, '-=0.75')
        .from('.hero-section__scroll', { opacity: 0, y: -8, duration: 0.55 }, '-=0.35')

      gsap.to('.hero-section__detail--chair', {
        y: -10,
        rotation: 1.2,
        duration: 3.8,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      })
      gsap.to('.hero-section__detail--table', {
        y: 8,
        rotation: -1,
        duration: 4.6,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        delay: 0.35,
      })
    }, hero)

    return () => context.revert()
  }, [])

  return (
    <section className="hero-section" ref={heroRef} aria-labelledby="hero-title">
      <div className="hero-section__inner page-container page-container--wide">
        <div className="hero-section__copy">
          <p className="hero-section__eyebrow label">
            <span className="hero-section__eyebrow-mark" aria-hidden="true" />
            Maison Épure <span className="hero-section__eyebrow-divider">/</span> L'art du confort, autrement.
          </p>

          <h1 className="hero-section__title" id="hero-title">
            <span className="hero-section__title-line">Furniture,</span>
            <span className="hero-section__title-line hero-section__title-line--second">shaped by <em>feeling.</em></span>
          </h1>

          <p className="hero-section__description">
            Discover a quieter expression of contemporary living, where sculptural forms meet timeless craftsmanship.
          </p>

          <div className="hero-section__actions">
            <a className="button button--primary hero-section__primary" href="#collection">
              Explore Collection <ArrowRight size={17} strokeWidth={1.7} aria-hidden="true" />
            </a>
            <a className="hero-section__text-link" href="#philosophy">
              Discover our philosophy <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="hero-section__note">
            <span className="hero-section__note-rule" aria-hidden="true" />
            <p><span>01 — 05</span> Objects for a life well lived</p>
          </div>
        </div>

        <div className="hero-section__art" aria-label="Lavender velvet sofa with sculptural furniture details">
          <div className="hero-section__halo" aria-hidden="true" />
          <div className="hero-section__art-caption" aria-hidden="true">
            <span>Forme no. 01</span><span>Atelier collection</span>
          </div>
          <img
            className="hero-section__sofa"
            src={assetManifest.furniture.lavenderVelvetSofa}
            alt="Sculptural lavender velvet sofa with soft cushions"
            fetchPriority="high"
          />
          <img
            className="hero-section__detail hero-section__detail--chair"
            src={assetManifest.furniture.lavenderBoucleLoungeChair}
            alt=""
            aria-hidden="true"
            loading="eager"
          />
          <img
            className="hero-section__detail hero-section__detail--table"
            src={assetManifest.furniture.lavenderWaveCoffeeTable}
            alt=""
            aria-hidden="true"
            loading="eager"
          />
          <span className="hero-section__art-index" aria-hidden="true">MÉ&nbsp; / &nbsp;01</span>
        </div>
      </div>

      <a className="hero-section__scroll" href="#collection">
        <span>Scroll to explore</span>
        <ArrowDown size={15} strokeWidth={1.5} aria-hidden="true" />
      </a>
    </section>
  )
}

export default HeroSection
