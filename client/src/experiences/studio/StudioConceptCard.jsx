import { ArrowUpRight, Command, Search } from 'lucide-react';
import './theme.css';

function ConceptOrbit() {
  return (
    <svg className="studio-concept__orbit" viewBox="0 0 240 180" role="img" aria-label="Abstract orbital model with linked concept nodes">
      <ellipse cx="120" cy="91" rx="91" ry="38" fill="none" stroke="#32394d" strokeWidth="1.2" transform="rotate(-24 120 91)" />
      <ellipse cx="120" cy="91" rx="79" ry="61" fill="none" stroke="#242a3a" strokeWidth="1.2" transform="rotate(32 120 91)" />
      <ellipse cx="120" cy="91" rx="50" ry="76" fill="none" stroke="#252c3e" strokeWidth="1.2" transform="rotate(78 120 91)" />
      <path d="M35 119c36-46 61 24 93-19s50-25 79-52" fill="none" stroke="#a795ff" strokeOpacity=".8" strokeWidth="2" />
      <circle cx="35" cy="119" r="6" fill="#69d1c1" />
      <circle cx="128" cy="100" r="7" fill="#a795ff" />
      <circle cx="207" cy="48" r="5" fill="#ffc76c" />
      <circle cx="112" cy="52" r="3" fill="#c6bcff" />
      <circle cx="174" cy="135" r="3" fill="#69d1c1" />
    </svg>
  );
}

export default function StudioConceptCard() {
  return (
    <article className="studio-concept" aria-labelledby="studio-concept-title">
      <div className="studio-concept__topline">
        <span className="studio-concept__eyebrow">Studio / 01</span>
        <span className="studio-concept__age">Ages 14–18</span>
      </div>
      <div className="studio-concept__canvas">
        <div className="studio-concept__headline">
          <span>LEARNING SYSTEM</span>
          <h3 id="studio-concept-title">Build a deeper model.</h3>
          <p>Focused tools for independent thinking.</p>
        </div>
        <ConceptOrbit />
        <div className="studio-concept__search">
          <Search size={16} />
          <span>Search concepts or ask a question</span>
          <kbd><Command size={11} /> K</kbd>
        </div>
      </div>
      <div className="studio-concept__footer">
        <span>Interactive simulations</span>
        <span className="studio-concept__divider" />
        <span>Structured deep dives</span>
        <ArrowUpRight size={16} aria-hidden="true" />
      </div>
    </article>
  );
}
