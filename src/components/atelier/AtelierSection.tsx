import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import assetManifest from '../../data/assetManifest'
import './atelier-section.css'

const principles = [
  { number: '01', title: 'Observe', description: 'Finding inspiration in architecture, proportion and everyday spaces.' },
  { number: '02', title: 'Explore', description: 'Exploring textures, finishes and the character of considered materials.' },
  { number: '03', title: 'Shape', description: 'Developing sculptural silhouettes with attention to proportion and comfort.' },
  { number: '04', title: 'Refine', description: 'Bringing every detail into harmony with the overall design.' },
] as const

function AtelierSection() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let observer: IntersectionObserver | null = null
    let revealTimeline: gsap.core.Timeline | null = null
    const context = gsap.context(() => {
      observer = new IntersectionObserver(([entry], currentObserver) => {
        if (!entry.isIntersecting) return
        currentObserver.disconnect()

        const label = section.querySelector('[data-atelier-label]')
        const title = section.querySelector('[data-atelier-title]')
        const copy = section.querySelector('[data-atelier-copy]')
        const image = section.querySelector('[data-atelier-image]')
        const stages = Array.from(section.querySelectorAll<HTMLElement>('[data-atelier-stage]'))
        const drawing = Array.from(section.querySelectorAll<SVGElement>('[data-atelier-drawing]'))
        if (!label || !title || !copy || !image || stages.length === 0) return

        revealTimeline = gsap.timeline({ defaults: { ease: 'power2.out' } })
          .fromTo(label, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5 })
          .fromTo(title, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8 }, '-=0.18')
          .fromTo(copy, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.68 }, '-=0.25')
          .fromTo(image, { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 1.15, ease: 'power2.out' }, '-=0.22')
          .fromTo(drawing, { autoAlpha: 0.35, y: 10 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, '-=0.3')
          .fromTo(stages, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.56, stagger: 0.14 }, '-=0.2')
      }, { threshold: 0.16 })

      observer.observe(section)
    }, section)

    return () => {
      observer?.disconnect()
      revealTimeline?.kill()
      context.revert()
    }
  }, [])

  return (
    <section className="atelier-section" id="atelier" ref={sectionRef} aria-labelledby="atelier-title">
      <div className="atelier-section__inner">
        <header className="atelier-section__heading">
          <p className="atelier-section__label label" data-atelier-label>The atelier</p>
          <h2 className="atelier-section__title" id="atelier-title" data-atelier-title>
            Where ideas <em>take form.</em>
          </h2>
        </header>

        <div className="atelier-section__composition">
          <figure className="atelier-section__drawing">
            <img
              className="atelier-section__image"
              src={assetManifest.atelierStudio}
              alt="Furniture design sketches beside lavender upholstery, oak and stone material samples in a softly lit studio setting"
              loading="lazy"
              decoding="async"
              data-atelier-image
            />
            <div className="atelier-section__image-wash" aria-hidden="true" />
            <span className="atelier-section__drawing-note atelier-section__drawing-note--top" data-atelier-drawing>ÉPURE — FORM STUDY / 01</span>
            <svg className="atelier-section__arch-overlay" viewBox="0 0 760 620" aria-hidden="true" focusable="false">
              <g data-atelier-drawing>
                <path d="M82 548V238A220 220 0 0 1 522 238V548M102 548V242A200 200 0 0 1 502 242V548M302 18V548M102 242H502M102 390H502" />
                <path d="M42 548H560M68 567H536M82 586H522" />
              </g>
              <g className="atelier-section__arch-guides" data-atelier-drawing>
                <path d="M588 94v434M578 94h20M578 528h20M610 122h76M610 138h54" />
                <path d="M112 112l34-24M118 128l50-36M126 145l63-46" />
              </g>
            </svg>
            <span className="atelier-section__drawing-note atelier-section__drawing-note--bottom" data-atelier-drawing>PROPORTION / LIGHT / COMFORT</span>
            <figcaption><span>Studies in quiet form</span><span>Atelier notes · 01—04</span></figcaption>
          </figure>

          <div className="atelier-section__story">
            <p className="atelier-section__annotation label" data-atelier-copy>Ideas, in the making</p>
            <p className="atelier-section__description" data-atelier-copy>
              Every design begins with a question of form, material and feeling. We explore their relationship to create furniture that brings quiet character to contemporary living.
            </p>
            <span className="atelier-section__index" aria-hidden="true">M.É / STUDIO JOURNAL</span>
          </div>
        </div>

        <ol className="atelier-section__stages" aria-label="Maison Épure creative principles">
          {principles.map((principle) => (
            <li className="atelier-section__stage" key={principle.number} data-atelier-stage>
              <span className="atelier-section__stage-number">{principle.number}</span>
              <div>
                <h3>{principle.title}</h3>
                <p>{principle.description}</p>
              </div>
              <span className="atelier-section__stage-mark" aria-hidden="true">↗</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default AtelierSection
