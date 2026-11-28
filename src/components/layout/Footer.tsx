import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import assetManifest from '../../data/assetManifest'
import contactDetails from '../../data/contactDetails'
import './footer.css'

const footerLinks = [
  { label: 'Home', href: '#home' },
  { label: 'Collection', href: '#collection' },
  { label: 'Philosophy', href: '#philosophy' },
  { label: 'Materials', href: '#materials' },
  { label: 'Atelier', href: '#atelier' },
  { label: 'Contact', href: '#contact' },
] as const

const currentYear = new Date().getFullYear()

function Footer() {
  const footerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const footer = footerRef.current
    if (!footer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let observer: IntersectionObserver | null = null
    let timeline: gsap.core.Animation | null = null
    const context = gsap.context(() => {
      observer = new IntersectionObserver(([entry], currentObserver) => {
        if (!entry.isIntersecting) return
        currentObserver.disconnect()
        const content = Array.from(footer.querySelectorAll<HTMLElement>('[data-footer-reveal]'))
        timeline = gsap.fromTo(content, { autoAlpha: 0, y: 14 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.68,
          stagger: 0.11,
          ease: 'power2.out',
        })
      }, { threshold: 0.12 })
      observer.observe(footer)
    }, footer)

    return () => {
      observer?.disconnect()
      timeline?.kill()
      context.revert()
    }
  }, [])

  return (
    <footer className="site-footer" ref={footerRef} aria-labelledby="footer-brand">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand" data-footer-reveal>
            <a className="site-footer__logo" href="#home" aria-label="Maison Épure home">
              <img src={assetManifest.logo} alt="Maison Épure" loading="lazy" />
            </a>
            <h2 className="site-footer__brand-title" id="footer-brand">A quieter way to live with form.</h2>
            <p>Maison Épure explores sculptural design, considered materials and everyday comfort.</p>
          </div>

          <nav className="site-footer__navigation" aria-label="Footer navigation" data-footer-reveal>
            <p className="site-footer__eyebrow">Explore</p>
            <ul>
              {footerLinks.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}
            </ul>
          </nav>

          <div className="site-footer__connect" data-footer-reveal>
            <p className="site-footer__eyebrow">Stay in touch</p>
            {contactDetails.email ? (
              <a className="site-footer__email" href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a>
            ) : (
              <span className="site-footer__placeholder">Email address to be added</span>
            )}
            <ul className="site-footer__socials" aria-label="Social profiles">
              {contactDetails.socials.map((social) => (
                <li key={social.name}>
                  {social.href ? <a href={social.href}>{social.name}</a> : <span>{social.name} · link to be configured</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="site-footer__closing" data-footer-reveal>Objects for a life well lived.</p>

        <div className="site-footer__bottom" data-footer-reveal>
          <p>© {currentYear} Maison Épure</p>
          <p>Designed with feeling</p>
          <a href="#home" className="site-footer__back-top">Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
