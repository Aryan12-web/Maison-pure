import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import assetManifest from '../../data/assetManifest'
import './materials-section.css'

const materials = [
  {
    number: '01',
    name: 'Velvet',
    description: 'Softness with depth. Rich tactile surfaces that bring warmth and quiet character.',
    treatment: 'materials-section__visual--velvet',
    image: assetManifest.materials.velvet,
    alt: 'Close-up photograph of lavender velvet fabric with a softly folded surface',
    caption: 'Light across a soft surface',
  },
  {
    number: '02',
    name: 'Boucl\u00E9',
    description: 'An invitation to touch. Textured upholstery that balances sculptural form with everyday comfort.',
    treatment: 'materials-section__visual--boucle',
    image: assetManifest.materials.boucle,
    alt: 'Close-up photograph of mauve boucle upholstery loops',
    caption: 'A quiet play of loops and light',
  },
  {
    number: '03',
    name: 'Natural oak',
    description: 'Warmth shaped by nature. Distinctive grain and considered structure create timeless character.',
    treatment: 'materials-section__visual--oak',
    image: assetManifest.materials.naturalOak,
    alt: 'Close-up photograph of natural oak grain',
    caption: 'Grain shaped by time',
  },
] as const

function MaterialsSection() {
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

        const label = section.querySelector('[data-materials-label]')
        const title = section.querySelector('[data-materials-title]')
        const intro = section.querySelector('[data-materials-intro]')
        const entries = Array.from(section.querySelectorAll<HTMLElement>('[data-material-entry]'))
        const visuals = Array.from(section.querySelectorAll<HTMLElement>('[data-material-visual]'))
        if (!label || !title || !intro || entries.length === 0 || visuals.length === 0) return

        revealTimeline = gsap.timeline({ defaults: { ease: 'power2.out' } })
        revealTimeline
          .fromTo(label, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.55 })
          .fromTo(title, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.82 }, '-=0.2')
          .fromTo(intro, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7 }, '-=0.28')
          .fromTo(entries, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.65, stagger: 0.28 }, '-=0.12')
          .fromTo(visuals, { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.9, stagger: 0.28 }, '<+0.08')
      }, { threshold: 0.14 })

      observer.observe(section)
    }, section)

    return () => {
      observer?.disconnect()
      revealTimeline?.kill()
      context.revert()
    }
  }, [])

  return (
    <section className="materials-section" id="materials" ref={sectionRef} aria-labelledby="materials-title">
      <div className="materials-section__inner">
        <header className="materials-section__intro">
          <p className="materials-section__label label" data-materials-label>Materials &amp; craft</p>
          <h2 className="materials-section__title" id="materials-title" data-materials-title>
            The beauty is <em>in the details.</em>
          </h2>
          <p className="materials-section__lead" data-materials-intro>
            Every surface tells a story. Every texture brings a different feeling to the spaces we inhabit.
          </p>
        </header>

        <div className="materials-section__list">
          {materials.map((material, index) => (
            <article
              className={`materials-section__entry${index === 1 ? ' materials-section__entry--reverse' : ''}`}
              key={material.number}
              data-material-entry
            >
              <figure className={`materials-section__visual ${material.treatment}`} data-material-visual>
                <div className="materials-section__photo">
                  <img src={material.image} alt={material.alt} loading="lazy" decoding="async" />
                </div>
                <div className="materials-section__texture" aria-hidden="true" />
                <div className="materials-section__architecture" aria-hidden="true">
                  <svg viewBox="0 0 720 480" focusable="false">
                    <path d="M390 460V310a154 154 0 0 1 308 0v150M418 460V316a126 126 0 0 1 252 0v144M544 202v258M418 316h252M418 382h252" />
                    <path d="M350 460h350M372 474h306" />
                  </svg>
                </div>
                <svg className="materials-section__split-line" viewBox="0 0 720 480" aria-hidden="true" focusable="false">
                  <path d="M0 480 720 0" />
                </svg>
                <figcaption>
                  <span>{material.caption}</span>
                  <span>{`\u00C9pure / ${material.number}`}</span>
                </figcaption>
              </figure>

              <div className="materials-section__copy">
                <p className="materials-section__number">{material.number}<span aria-hidden="true"> / </span> MATERIAL STUDY</p>
                <h3>{material.name}</h3>
                <p className="materials-section__description">{material.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default MaterialsSection
