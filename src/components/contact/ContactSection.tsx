import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ChangeEvent } from 'react'
import { gsap } from 'gsap'
import contactDetails from '../../data/contactDetails'
import './contact-section.css'

type FieldName = 'name' | 'email' | 'enquiry' | 'message'
type FormErrors = Partial<Record<FieldName, string>>

const formFields: readonly FieldName[] = ['name', 'email', 'enquiry', 'message']

function validateField(field: FieldName, value: string): string | undefined {
  const trimmedValue = value.trim()
  if (!trimmedValue) {
    if (field === 'name') return 'Please enter your name.'
    if (field === 'email') return 'Please enter your email address.'
    if (field === 'enquiry') return 'Please choose an enquiry type.'
    return 'Please add a short message.'
  }
  if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedValue)) {
    return 'Enter a valid email address.'
  }
  return undefined
}

function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const [errors, setErrors] = useState<FormErrors>({})
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let observer: IntersectionObserver | null = null
    let timeline: gsap.core.Timeline | null = null
    const context = gsap.context(() => {
      observer = new IntersectionObserver(([entry], currentObserver) => {
        if (!entry.isIntersecting) return
        currentObserver.disconnect()
        const label = section.querySelector('[data-contact-label]')
        const title = section.querySelector('[data-contact-title]')
        const copy = section.querySelector('[data-contact-copy]')
        const fields = Array.from(section.querySelectorAll<HTMLElement>('[data-contact-field]'))
        if (!label || !title || !copy || fields.length === 0) return

        timeline = gsap.timeline({ defaults: { ease: 'power2.out' } })
          .fromTo(label, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.48 })
          .fromTo(title, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.78 }, '-=0.16')
          .fromTo(copy, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.62 }, '-=0.2')
          .fromTo(fields, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.48, stagger: 0.1 }, '-=0.12')
      }, { threshold: 0.16 })
      observer.observe(section)
    }, section)

    return () => {
      observer?.disconnect()
      timeline?.kill()
      context.revert()
    }
  }, [])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values = {
      name: String(data.get('name') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      enquiry: String(data.get('enquiry') ?? '').trim(),
      message: String(data.get('message') ?? '').trim(),
    }
    const nextErrors: FormErrors = {}
    for (const field of formFields) {
      const message = validateField(field, values[field])
      if (message) nextErrors[field] = message
    }

    setErrors(nextErrors)
    setIsReady(Object.keys(nextErrors).length === 0)
  }

  const handleChange = (event: ChangeEvent<HTMLFormElement>) => {
    setIsReady(false)
    const target = event.target as unknown as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    if (formFields.includes(target.name as FieldName)) {
      const fieldName = target.name as FieldName
      const message = validateField(fieldName, target.value)
      setErrors((current) => {
        const next = { ...current }
        if (message) next[fieldName] = message
        else delete next[fieldName]
        return next
      })
    }
  }

  const fieldError = (field: FieldName) => errors[field]

  return (
    <section className="contact-section" id="contact" ref={sectionRef} aria-labelledby="contact-title">
      <div className="contact-section__inner">
        <div className="contact-section__intro">
          <p className="contact-section__label label" data-contact-label>Get in touch</p>
          <h2 className="contact-section__title" id="contact-title" data-contact-title>
            Let’s create <em>something meaningful.</em>
          </h2>
          <p className="contact-section__lead" data-contact-copy>
            Have a space in mind or a design enquiry? We’d love to hear what you’re imagining.
          </p>

          <div className="contact-section__details" data-contact-copy>
            <p className="contact-section__eyebrow">Maison Épure / Contact</p>
            <div className="contact-section__contact-line">
              <span>Email</span>
              {contactDetails.email ? (
                <a href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a>
              ) : (
                <span className="contact-section__placeholder">Email address to be added</span>
              )}
            </div>
            <ul className="contact-section__socials" aria-label="Social profiles">
              {contactDetails.socials.map((social) => (
                <li key={social.name}>
                  {social.href ? <a href={social.href}>{social.name}</a> : <span>{social.name} · link to be configured</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} onChange={handleChange} noValidate>
          <div className="contact-form__row">
            <div className="contact-form__field" data-contact-field>
              <label htmlFor="contact-name">Name <span aria-hidden="true">*</span></label>
              <input id="contact-name" name="name" type="text" autoComplete="name" required aria-invalid={Boolean(fieldError('name'))} aria-describedby={fieldError('name') ? 'contact-name-error' : undefined} />
              {fieldError('name') && <span className="contact-form__error" id="contact-name-error">{fieldError('name')}</span>}
            </div>
            <div className="contact-form__field" data-contact-field>
              <label htmlFor="contact-email">Email <span aria-hidden="true">*</span></label>
              <input id="contact-email" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(fieldError('email'))} aria-describedby={fieldError('email') ? 'contact-email-error' : undefined} />
              {fieldError('email') && <span className="contact-form__error" id="contact-email-error">{fieldError('email')}</span>}
            </div>
          </div>

          <div className="contact-form__field" data-contact-field>
            <label htmlFor="contact-enquiry">Enquiry type <span aria-hidden="true">*</span></label>
            <select id="contact-enquiry" name="enquiry" defaultValue="" required aria-invalid={Boolean(fieldError('enquiry'))} aria-describedby={fieldError('enquiry') ? 'contact-enquiry-error' : undefined}>
              <option value="" disabled>Select an enquiry type</option>
              <option>General enquiry</option>
              <option>Furniture collection</option>
              <option>Interior collaboration</option>
              <option>Other</option>
            </select>
            {fieldError('enquiry') && <span className="contact-form__error" id="contact-enquiry-error">{fieldError('enquiry')}</span>}
          </div>

          <div className="contact-form__field" data-contact-field>
            <label htmlFor="contact-message">Message <span aria-hidden="true">*</span></label>
            <textarea id="contact-message" name="message" rows={4} required aria-invalid={Boolean(fieldError('message'))} aria-describedby={fieldError('message') ? 'contact-message-error' : undefined} />
            {fieldError('message') && <span className="contact-form__error" id="contact-message-error">{fieldError('message')}</span>}
          </div>

          <div className="contact-form__submit-row" data-contact-field>
            <button className="contact-form__submit button button--primary" type="submit">Prepare enquiry <span aria-hidden="true">↗</span></button>
            <p className="contact-form__required">* Required fields</p>
          </div>
          <p className="contact-form__status" role="status" aria-live="polite">
            {isReady ? 'Your message is ready. This preview does not send email.' : ''}
          </p>
        </form>
      </div>
    </section>
  )
}

export default ContactSection
