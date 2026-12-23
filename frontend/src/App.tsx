import { appConfig } from './app/config';

export default function App() {
  return (
    <main className="page-shell">
      <section className="intro-card" aria-labelledby="project-title">
        <p className="eyebrow">CODESTORM · HACKATHON STARTER</p>
        <h1 id="project-title">{appConfig.name}</h1>
        <p className="description">{appConfig.description}</p>
        <div className="status">
          <span className="status-dot" />
          Waiting for the official challenge
        </div>
        <p className="hint">
          This starter is intentionally domain-neutral. Once the challenge is
          announced, update the central config and build only the features the
          problem actually needs.
        </p>
      </section>
      <footer>Built to adapt. Ready to specialize.</footer>
    </main>
  );
}
