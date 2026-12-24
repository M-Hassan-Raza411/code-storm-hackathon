import { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, CloudRain, Droplets, HelpCircle, MapPinned, ShieldCheck, MessageCircle } from 'lucide-react'

type View = 'Overview' | 'Community' | 'Live map' | 'Weather' | 'Reports' | 'Tankers' | 'About'
type Props = { onNavigate: (view: View) => void }

const groups = [
  {
    title: 'Reporting an issue',
    intro: 'How to submit a useful, location-aware report.',
    icon: MapPinned,
    items: [
      ['What can I report?', 'You can report pipe leaks, water shortages, flooded streets, blocked drains and open manholes across Karachi.'],
      ['Do I need an account?', 'Browsing the map and community feed is open. You need to sign in with an allowed Gmail or Microsoft email address before submitting a report.'],
      ['What makes a report useful?', 'Choose the closest issue type, pin the correct location, describe what you can see and add a clear photo when it is safe to do so. Avoid including faces, number plates or private details.'],
      ['Can I report without internet?', 'A report can be queued on this device while offline and retried when the connection returns. Keep the browser data intact until it has synced; clearing site data or storage limits can remove a queued report.'],
    ],
  },
  {
    title: 'Verification and updates',
    intro: 'Understand what report statuses and AI assistance mean.',
    icon: ShieldCheck,
    items: [
      ['Are community reports verified?', 'No. A submission is a community signal, not proof that an authority has confirmed the issue. Its review status is shown on the report and can change when an authorised administrator reviews it.'],
      ['How is severity decided?', 'AI can suggest a category, summary and urgency from submitted information. These suggestions are advisory; authorised administrators review reports and decide operational priority.'],
      ['How do I follow an issue?', 'Use the Community feed to find a report, read its updates, add context or support it. Status changes and available resolution evidence appear with the report.'],
      ['What does “resolved” mean?', 'It means an administrator marked the report as resolved. Where available, the operations team can attach after-fix evidence. It is not an independent guarantee of municipal completion.'],
    ],
  },
  {
    title: 'Maps, weather and water access',
    intro: 'What the city tools can and cannot tell you.',
    icon: CloudRain,
    items: [
      ['Does the map show safe routes?', 'No. The map displays submitted incidents and a risk-visualisation layer. It does not calculate verified safe routes or confirm that a road is passable. Check local conditions before travelling.'],
      ['Is the weather forecast an incident alert?', 'No. Weather data is forecast context for Karachi. It is separate from community-submitted reports and should not be treated as an official warning.'],
      ['Are tanker trucks tracked live?', 'No. The tanker page is a community request and coordination queue. Queue positions and ETAs are based on the information entered by the operator, not live truck GPS.'],
    ],
  },
]

export default function FAQPage({ onNavigate }: Props) {
  const [query, setQuery] = useState('')
  const visibleGroups = useMemo(() => groups.map(group => ({
    ...group,
    items: group.items.filter(([question, answer]) => `${question} ${answer} ${group.title}`.toLowerCase().includes(query.trim().toLowerCase())),
  })).filter(group => group.items.length > 0), [query])

  return <section className="aab-faq-page">
    <div className="aab-faq-hero">
      <span className="civic-eyebrow"><HelpCircle size={14}/> AAB / HELP CENTRE</span>
      <h1>Clear answers.<br/><em>Better decisions.</em></h1>
      <p>How reporting, verification, maps and neighbourhood coordination work — including what AAB cannot confirm.</p>
      <label className="aab-faq-search">
        <BookOpen size={17}/>
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search a question or feature" aria-label="Search frequently asked questions"/>
        {query && <button type="button" onClick={() => setQuery('')}>Clear</button>}
      </label>
    </div>

    <div className="aab-faq-layout">
      <aside className="aab-faq-aside">
        <span>NEED TO DO SOMETHING?</span>
        <button onClick={() => onNavigate('Reports')}><Droplets size={17}/> Submit a report <ArrowRight size={14}/></button>
        <button onClick={() => onNavigate('Live map')}><MapPinned size={17}/> Open the city map <ArrowRight size={14}/></button>
        <button onClick={() => onNavigate('Community')}><MessageCircle size={17}/> Visit community <ArrowRight size={14}/></button>
      </aside>
      <div className="aab-faq-content">
        {visibleGroups.length ? visibleGroups.map(group => {
          const Icon = group.icon
          return <section className="aab-faq-group" key={group.title}>
            <header><span className="aab-faq-group-icon"><Icon size={18}/></span><div><h2>{group.title}</h2><p>{group.intro}</p></div><small>{group.items.length} QUESTIONS</small></header>
            <div className="aab-faq-questions">
              {group.items.map(([question, answer]) => <details key={question} className="aab-faq-item">
                <summary>{question}<span aria-hidden="true">+</span></summary>
                <p>{answer}</p>
              </details>)}
            </div>
          </section>
        }) : <div className="aab-faq-empty"><HelpCircle size={24}/><b>No matching questions</b><span>Try a shorter search term or clear your search.</span></div>}
      </div>
    </div>

    <div className="aab-faq-safety"><ShieldCheck size={20}/><div><b>Important: AAB is a community information tool.</b><p>It is not an emergency service and does not dispatch municipal teams. For immediate danger, contact the relevant local emergency service and follow official instructions.</p></div></div>
  </section>
}
