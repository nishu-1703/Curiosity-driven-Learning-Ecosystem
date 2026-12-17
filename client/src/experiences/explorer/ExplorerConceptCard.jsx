import { BrainCircuit, Sparkles } from 'lucide-react';
import './theme.css';

function RayIllustration() {
  return (
    <svg className="explorer-ray" viewBox="0 0 180 170" role="img" aria-label="Ray, a curious sunbeam">
      <defs>
        <linearGradient id="ray-face" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#FFE98F" />
          <stop offset="1" stopColor="#FFB94D" />
        </linearGradient>
        <linearGradient id="ray-tail" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#FFC95B" />
          <stop offset="1" stopColor="#FF9D59" />
        </linearGradient>
      </defs>
      <path d="M92 121c13 12 27 16 43 14-8 12-24 18-40 12-8-3-15-9-19-17Z" fill="url(#ray-tail)" />
      <path d="m88 11 8 18 17-11-2 21 21 2-14 15 15 14-21 2 3 21-18-10-10 18-9-19-19 10 3-21-21-2 15-14-14-15 21-2-2-21 17 11Z" fill="#FFC95B" />
      <circle cx="78" cy="72" r="44" fill="url(#ray-face)" stroke="#FFF9E8" strokeWidth="7" />
      <path d="M62 69v1m31-1v1" fill="none" stroke="#573B62" strokeLinecap="round" strokeWidth="7" />
      <path d="M66 85c7 10 19 10 26 0" fill="none" stroke="#573B62" strokeLinecap="round" strokeWidth="4" />
      <circle cx="54" cy="80" r="5" fill="#F28C79" opacity=".7" />
      <circle cx="103" cy="80" r="5" fill="#F28C79" opacity=".7" />
      <path d="m145 40 4 8 9 2-7 6 1 9-7-5-8 4 3-9-6-6 9-1Z" fill="#A987E8" />
      <circle cx="30" cy="111" r="5" fill="#78CDB8" />
    </svg>
  );
}

export default function ExplorerConceptCard() {
  return (
    <article className="explorer-concept" aria-labelledby="explorer-concept-title">
      <div className="explorer-concept__topline">
        <span className="explorer-concept__eyebrow">Explorer World</span>
        <span className="explorer-concept__age">Ages 10–13</span>
      </div>
      <div className="explorer-concept__scene">
        <div className="explorer-concept__cloud explorer-concept__cloud--one" />
        <div className="explorer-concept__cloud explorer-concept__cloud--two" />
        <span className="explorer-concept__spark explorer-concept__spark--one"><Sparkles size={17} /></span>
        <span className="explorer-concept__spark explorer-concept__spark--two"><BrainCircuit size={16} /></span>
        <RayIllustration />
        <div className="explorer-concept__speech">“What shall we wonder about today?”</div>
      </div>
      <div className="explorer-concept__content">
        <h3 id="explorer-concept-title">A question can open a whole world.</h3>
        <p>Story-led discoveries, friendly guidance and hands-on ideas made for curious younger learners.</p>
        <div className="explorer-concept__islands" aria-label="Example learning worlds">
          <span>Sky</span><span>Space</span><span>Nature</span>
        </div>
      </div>
    </article>
  );
}
