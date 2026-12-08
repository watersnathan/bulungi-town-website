import { Fragment, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, MapPin, Sparkles } from 'lucide-react'
import { startJourney } from '../lib/journey'

// Copy for the pinned opening. WORD is the lowercase name lit by the shader in the hero.
export const WORD = 'bulungi'
const intro = ['play', 'laugh', 'enjoy']
const journeyLabel = 'Play, laugh, and enjoy. Welcome to Bulungi Town.'
const portal = {
  left: ['Arcade games, a soft', 'play zone and a café,', 'all under one roof.'],
  title: ['good days', 'start together.'],
  right: ['YK Lugogo Mall', '2nd Floor, Eastern Wing', 'Lugogo, Kampala'],
}
const scrollNote = 'Scroll to step inside'

// The pinned opening: a tall section whose sticky stage holds the shader canvas and the HTML layers above it.
export function Journey() {
  const journey = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLDivElement>(null)
  const portalCopy = useRef<HTMLDivElement>(null)
  const note = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const parts = {
      journey: journey.current!, stage: stage.current!, canvas: canvas.current!,
      intro: introRef.current!, hero: hero.current!, portalCopy: portalCopy.current!, note: note.current!,
      lines: [...introRef.current!.children] as HTMLElement[],
      heroActions: hero.current!.querySelector<HTMLElement>('.journey-hero-actions'),
    }
    return startJourney(parts, WORD)
  }, [])

  return (
    <section ref={journey} id="top" className="journey" aria-label={journeyLabel}>
      <div ref={stage} className="journey-stage">
        <canvas ref={canvas} className="journey-light" aria-hidden="true" />
        <div ref={introRef} className="journey-intro">
          {intro.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
        <div ref={hero} className="journey-hero">
          <p className="journey-kicker"><Sparkles size={14} /> WELCOME TO BULUNGI TOWN</p>
          <h1 className="journey-hero-title">{WORD}</h1>
          <div className="journey-hero-foot">
            <p className="journey-hero-tagline">Play, laugh, and enjoy!</p>
            <p className="journey-hero-text">Café · Arcade · Soft play — an indoor family destination at YK Lugogo Mall, Kampala.</p>
            <div className="journey-hero-actions">
              <Link className="button button-gold" to="/experiences">FIND YOUR KIND OF FUN <ArrowUpRight size={16} /></Link>
              <Link className="button button-glass" to="/contact"><MapPin size={15} /> PLAN YOUR VISIT</Link>
            </div>
          </div>
        </div>
        <div ref={portalCopy} className="journey-portal">
          <p className="journey-aside journey-left">{lines(portal.left)}</p>
          <h2 className="journey-portal-title">{lines(portal.title)}</h2>
          <p className="journey-aside journey-right">{lines(portal.right)}</p>
        </div>
        <div ref={note} className="journey-note">
          {scrollNote} <span aria-hidden="true">↓</span>
        </div>
      </div>
    </section>
  )
}

const lines = (parts: string[]) =>
  parts.map((part, i) => (
    <Fragment key={part}>
      {i > 0 && <br />}
      {part}
    </Fragment>
  ))
