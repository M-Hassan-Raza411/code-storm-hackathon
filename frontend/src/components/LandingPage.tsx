import { ArrowDownRight, ArrowRight, CloudRain, Droplets, MapPinned, MessageCircle, Moon, ShieldCheck, Sun, Waves } from 'lucide-react'

type Props = { onCitizen: () => void; onFaq: () => void; theme: 'light' | 'dark'; onToggleTheme: () => void }

export default function LandingPage({ onCitizen, onFaq, theme, onToggleTheme }: Props) {
  return <main className="landing-page aab-landing">
    <header className="landing-nav aab-nav">
      <a className="civic-brand" href="/" aria-label="AAB home"><span className="civic-brand-mark"><Droplets size={22}/></span><span><b>aab<span>.</span></b><small>KARACHI WATER & RAIN NETWORK</small></span></a>
      <span className="landing-location"><i/> KARACHI, PAKISTAN</span>
      <div className="landing-nav-actions"><button className="civic-theme-toggle landing-theme-toggle" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>{theme === 'light' ? <Moon size={16}/> : <Sun size={16}/>}</button><button className="landing-faq-link" onClick={onFaq}>Help & FAQs</button><a className="landing-admin-link" href="/admin"><ShieldCheck size={15}/> Operations portal <ArrowRight size={14}/></a></div>
    </header>

    <section className="aab-hero">
      <div className="aab-hero-copy">
        <span className="civic-eyebrow"><i/> A CITY THAT CAN SEE ITS WATER PROBLEMS</span>
        <h1>Make the invisible<br/>visible<span>.</span></h1>
        <p className="aab-hero-lede">A shared picture of Karachi’s water reality — from a dry tap to a flooded road. Report what you see, understand what’s happening nearby, and follow each issue as it moves toward resolution.</p>
        <div className="landing-actions"><button className="landing-primary" onClick={onCitizen}>Explore the city <ArrowRight size={17}/></button><a className="landing-secondary" href="#aab-platform">Discover the platform <ArrowDownRight size={16}/></a></div>
        <div className="aab-proofline"><span><ShieldCheck size={15}/> Community-submitted</span><span><MapPinned size={15}/> Location-aware</span><span><Waves size={15}/> Water + rain</span></div>
      </div>
      <div className="aab-hero-visual" aria-label="Illustration of Karachi streets, rainfall, water channels and a neighbourhood map">
        <div className="aab-visual-topline"><span>FIELD NOTES / 01</span><span>24.8607° N · 67.0011° E</span></div>
        <div className="aab-city-scene">
          <div className="aab-sun"/><div className="aab-cloud aab-cloud-one"/><div className="aab-cloud aab-cloud-two"/>
          <div className="aab-rain rain-one"/><div className="aab-rain rain-two"/><div className="aab-rain rain-three"/>
          <div className="aab-building building-one"><i/><i/><i/><i/></div><div className="aab-building building-two"><i/><i/><i/><i/><i/><i/></div><div className="aab-building building-three"><i/><i/><i/><i/></div>
          <div className="aab-road"><span/><span/><span/></div><div className="aab-waterway"><i/><i/><i/></div>
          <div className="aab-map-pin pin-one"><span/><b>LEAK REPORTED</b></div><div className="aab-map-pin pin-two"><span/><b>RAIN WATCH</b></div>
        </div>
        <div className="aab-visual-footer"><span>ONE CITY. MANY SIGNALS.</span><b>Water intelligence, built together.</b></div>
      </div>
    </section>

    <section className="aab-signal-strip"><div><span>01</span><Droplets/><b>Water supply</b><small>Leaks · Shortages · Access</small></div><div><span>02</span><CloudRain/><b>Rain & drainage</b><small>Flooding · Blockages · Hazards</small></div><div><span>03</span><MessageCircle/><b>Neighbourhood voice</b><small>Photos · Comments · Confirmation</small></div><div><span>04</span><ShieldCheck/><b>Accountable response</b><small>Priority · Status · Proof of fix</small></div></section>

    <section className="aab-platform" id="aab-platform">
      <div className="aab-section-intro"><span className="civic-eyebrow">ONE PLATFORM, FOUR CONNECTED LAYERS</span><h2>From a street-level<br/><em>signal to city context.</em></h2><p>Useful information should not live in scattered chats. AAB brings reports, neighbourhood discussion, map context and response workflows into one place.</p></div>
      <div className="aab-feature-grid">
        <article className="aab-feature-card feature-large"><div className="aab-feature-visual feature-map"><div className="map-grid-lines"/><span className="map-orbit orbit-a"/><span className="map-orbit orbit-b"/><i className="map-dot dot-a"/><i className="map-dot dot-b"/><i className="map-dot dot-c"/><b>LIVE CITY VIEW</b></div><div className="aab-feature-text"><span>01 / SEE THE PATTERN</span><h3>One map. Every neighbourhood.</h3><p>Explore reported incidents by area, type and status. See where issues are emerging instead of relying on isolated messages.</p><button onClick={onCitizen}>Explore the map <ArrowRight size={15}/></button></div></article>
        <article className="aab-feature-card"><div className="aab-feature-icon"><MessageCircle size={23}/></div><span>02 / ADD CONTEXT</span><h3>A community that can respond.</h3><p>Photo-backed reports, comments and neighbour confirmations help build a clearer picture of what is happening.</p></article>
        <article className="aab-feature-card"><div className="aab-feature-icon"><CloudRain size={23}/></div><span>03 / LOOK AHEAD</span><h3>Weather is part of the story.</h3><p>Check current conditions and the rain outlook separately from incident reporting, so forecasts never get confused with verified reports.</p></article>
        <article className="aab-feature-card"><div className="aab-feature-icon"><ShieldCheck size={23}/></div><span>04 / FOLLOW THROUGH</span><h3>Make response visible.</h3><p>Operations teams can prioritise by severity, update incident status and attach after-fix evidence to close the loop.</p></article>
        <article className="aab-feature-card"><div className="aab-feature-icon"><Droplets size={23}/></div><span>05 / SHARE ACCESS</span><h3>Coordinate water access.</h3><p>Neighbourhood tanker requests help residents organise shared demand and follow queue and arrival updates.</p></article>
      </div>
    </section>

    <section className="aab-flow"><div><span className="civic-eyebrow">A SIMPLE, TRACEABLE LOOP</span><h2>Report. Understand.<br/><em>Resolve.</em></h2></div><div className="aab-flow-steps"><article><b>01</b><div><h3>Capture the signal</h3><p>Add the issue, location and a photo. Reports stay clearly marked by review status.</p></div></article><article><b>02</b><div><h3>Build neighbourhood context</h3><p>Neighbours can discuss and confirm what they are seeing, adding useful context.</p></div></article><article><b>03</b><div><h3>Prioritise the response</h3><p>Authorised teams review severity, update progress and document the outcome.</p></div></article></div></section>

    <section className="aab-roles"><div className="aab-roles-heading"><span className="civic-eyebrow">BUILT FOR THE PEOPLE WHO SHARE THE CITY</span><h2>Two roles. One clearer picture.</h2></div><article className="role-card citizen-role"><div className="role-card-top"><span>01 / RESIDENTS</span><Droplets size={19}/></div><h3>For the people<br/>who live here.</h3><p>Report a leak, a shortage or a flooded road. Follow neighbourhood updates and add your voice to an existing report.</p><button onClick={onCitizen}>Enter as a citizen <ArrowRight size={16}/></button><div className="role-art citizen-art"><div/><div/><div/></div></article><article className="role-card admin-role"><div className="role-card-top"><span>02 / AUTHORISED TEAMS</span><ShieldCheck size={19}/></div><h3>For the teams<br/>responsible for action.</h3><p>Review incoming reports, prioritise urgent incidents, update status and coordinate tanker requests.</p><a href="/admin">Open operations portal <ArrowRight size={16}/></a><div className="role-art admin-art"><span/><span/><span/><span/></div></article></section>
    <footer className="landing-footer"><span><Droplets size={14}/> AAB · KARACHI</span><span>COMMUNITY SIGNALS, CLEAR CONTEXT.</span><button onClick={onFaq}>Help & FAQs <ArrowRight size={14}/></button><span>CODESTORM 2026</span></footer>
  </main>
}
