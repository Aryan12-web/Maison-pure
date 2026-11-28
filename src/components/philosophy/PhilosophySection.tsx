import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import assetManifest from '../../data/assetManifest'
import './philosophy-section.css'

const principles = [
  { name: 'FORM', description: 'Sculptural silhouettes shaped with intention.' },
  { name: 'COMFORT', description: 'A quieter kind of luxury, made for everyday living.' },
  { name: 'CRAFT', description: 'Considered details and materials chosen to endure.' },
] as const

function PhilosophySection() {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let observer: IntersectionObserver | null = null
    const context = gsap.context(() => {
      observer = new IntersectionObserver(([entry], currentObserver) => {
        if (!entry.isIntersecting) return
        currentObserver.disconnect()

        gsap.timeline({ defaults: { ease: 'power2.out' } })
          .fromTo('[data-philosophy-label]', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.55 })
          .fromTo('[data-philosophy-title]', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8 }, '-=0.22')
          .fromTo('[data-philosophy-statement]', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.72 }, '-=0.28')
          .fromTo('[data-philosophy-copy]', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.72 }, '-=0.36')
          .fromTo('[data-philosophy-art]', { autoAlpha: 0, y: 12, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9 }, '-=0.48')
          .fromTo('[data-philosophy-principle]', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.13 }, '-=0.32')
      }, { threshold: 0.18 })

      observer.observe(section)
    }, section)

    return () => {
      observer?.disconnect()
      context.revert()
    }
  }, [])

  return (
    <section className="philosophy-section" id="philosophy" ref={sectionRef} aria-labelledby="philosophy-title">
      <div className="philosophy-section__inner">
        <header className="philosophy-section__intro">
          <p className="philosophy-section__label label" data-philosophy-label>Our philosophy</p>
          <h2 className="philosophy-section__title" id="philosophy-title" data-philosophy-title>
            A philosophy <em>of living.</em>
          </h2>
        </header>

        <div className="philosophy-section__story">
          <div className="philosophy-section__statement-wrap">
            <svg className="philosophy-section__arch" viewBox="0 0 520 640" aria-hidden="true" focusable="false">
              <path d="M62 610V264a198 198 0 0 1 396 0v346M82 610V267a178 178 0 0 1 356 0v343M260 68v542M82 267h356M82 430h356" />
              <path d="M34 610h452M48 628h424" />
            </svg>
            <p className="philosophy-section__statement" data-philosophy-statement>
              Beyond the object, there is a feeling. Beyond the form, a way of living.
            </p>
            <span className="philosophy-section__statement-index" aria-hidden="true">01 / 03</span>
          </div>

          <div className="philosophy-section__story-copy">
            <p className="philosophy-section__story-label label">Design, with feeling</p>
            <p className="philosophy-section__description" data-philosophy-copy>
              Maison Épure explores the relationship between sculptural design, considered materials and everyday comfort. Each piece is imagined to bring quiet character and lasting beauty into contemporary spaces.
            </p>
            <figure className="philosophy-section__figure" data-philosophy-art>
              <svg className="philosophy-section__figure-arch" viewBox="0 0 440 300" aria-hidden="true" focusable="false">
                <path d="M46 286V155a174 174 0 0 1 348 0v131M62 286V158a158 158 0 0 1 316 0v128M220 0v286M62 158h316" />
              </svg>
              <img
                src={assetManifest.furniture.lavenderBoucleLoungeChair}
                alt="Sculptural lavender bouclé lounge chair"
                loading="lazy"
                decoding="async"
              />
              <figcaption><span>Silhouette study</span><span>Atelier / 01</span></figcaption>
            </figure>
          </div>
        </div>

        <ol className="philosophy-section__principles" aria-label="Maison Épure design principles">
          {principles.map((principle, index) => (
            <li className="philosophy-section__principle" key={principle.name} data-philosophy-principle>
              <span className="philosophy-section__principle-number">0{index + 1}</span>
              <h3>{principle.name}</h3>
              <p>{principle.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default PhilosophySection
