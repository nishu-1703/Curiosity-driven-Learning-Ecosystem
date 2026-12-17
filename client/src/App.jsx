import { BrowserRouter, HashRouter, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import {
  ArrowRight, ArrowUpRight, BookOpen, Brain, BrainCircuit, Check, Compass,
  Eye, EyeOff, GraduationCap, HeartHandshake, Lightbulb, LoaderCircle, Menu,
  Search, ShieldCheck, Sparkles, Telescope, UsersRound
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Input } from './components/ui/input';
import ExplorerConceptCard from './experiences/explorer/ExplorerConceptCard.jsx';
import StudioConceptCard from './experiences/studio/StudioConceptCard.jsx';

const reveal = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.2, 0.75, 0.25, 1] } }
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } }
};

const publicAsset = (path) => `${import.meta.env.BASE_URL}${path}`;
const AppRouter = import.meta.env.BASE_URL === '/' ? BrowserRouter : HashRouter;

const topicArt = {
  rainbow: [publicAsset('images/topic-rainbow.svg'), 'Illustration of sunlight separating into a rainbow inside a raindrop'],
  'moon-phases': [publicAsset('images/topic-moon.svg'), 'Illustration of the Moon moving through its phases'],
  magnets: [publicAsset('images/topic-magnets.svg'), 'Illustration of a horseshoe magnet and magnetic field'],
  aeroplanes: [publicAsset('images/topic-aeroplanes.svg'), 'Illustration of an aeroplane in flight'],
  lightning: [publicAsset('images/topic-lightning.svg'), 'Illustration of a lightning bolt beneath a storm cloud']
};

function TopicArtwork({ topicId, className = '' }) {
  const [src, alt] = topicArt[topicId] || topicArt.rainbow;
  return <img src={src} alt={alt} className={className} loading="lazy" />;
}

const roleLabels = {
  student: 'Student',
  tutor: 'Tutor',
  parent: 'Parent'
};

async function apiFetch(url, options = {}) {
  const response = await fetch(url, { ...options, credentials: 'same-origin' });
  if (response.status === 401 && url !== '/api/me') {
    window.dispatchEvent(new Event('curiousmind:unauthorized'));
  }
  return response;
}

function Header() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  useEffect(() => {
    if (import.meta.env.BASE_URL !== '/') return;
    let active = true;
    fetch('/api/me', { credentials: 'same-origin' })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => { if (active) setUser(result?.user || null); })
      .catch(() => { if (active) setUser(null); });
    const refreshIdentity = () => {
      fetch('/api/me', { credentials: 'same-origin' })
        .then((response) => response.ok ? response.json() : null)
        .then((result) => { if (active) setUser(result?.user || null); })
        .catch(() => { if (active) setUser(null); });
    };
    window.addEventListener('curiousmind:auth', refreshIdentity);
    return () => {
      active = false;
      window.removeEventListener('curiousmind:auth', refreshIdentity);
    };
  }, []);
  const role = user?.role;
  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      navigate('/');
    }
  };
  return (
    <header className="public-header sticky top-0 z-40">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <NavLink to="/" className="flex items-center gap-3 font-extrabold tracking-tight text-ink-900">
          <span className="brand-mark"><Sparkles size={19} strokeWidth={2.2} /></span>
          <span className="text-[17px]">CuriousMind</span>
        </NavLink>
        <button className="rounded-xl p-2 text-ink-700 md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation"><Menu size={21} /></button>
        <nav className={`${open ? 'flex' : 'hidden'} absolute left-0 top-[76px] w-full flex-col gap-1 border-b border-ink-100 bg-surface-50 p-4 shadow-card md:static md:flex md:w-auto md:flex-row md:items-center md:gap-8 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}>
          {role ? (
            <>
              <NavLink className="nav-link" to={role === 'student' ? '/student' : role === 'tutor' ? '/teacher' : `/${role}`}>Dashboard</NavLink>
              <NavLink className="nav-link" to="/topics">Topics</NavLink>
              <NavLink className="nav-link" to="/explore">Explorer</NavLink>
              {role === 'student' && <NavLink className="nav-link" to="/assignments">Assignments</NavLink>}
              {role === 'student' && <NavLink className="nav-link" to="/memory">Memory</NavLink>}
            </>
          ) : (
            <>
              <NavLink className="nav-link" to="/features">How it works</NavLink>
              <NavLink className="nav-link" to="/about">Our approach</NavLink>
            </>
          )}
          {role ? (
            <div className="mt-2 flex items-center gap-3 border-t border-ink-100 pt-4 md:mt-0 md:border-0 md:pt-0">
              <span className="text-sm font-bold text-ink-500">{user.name} · {roleLabels[role]}</span>
              <Button variant="secondary" onClick={logout}>Log out</Button>
            </div>
          ) : (
            <div className="mt-2 flex items-center gap-3 border-t border-ink-100 pt-4 md:mt-0 md:border-0 md:pt-0">
              <Button variant="ghost" onClick={() => navigate('/login?mode=login')}>Log in</Button>
              <Button onClick={() => navigate('/login?mode=signup')}>Get started <ArrowRight size={16} /></Button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

function Landing() {
  const navigate = useNavigate();
  return (
    <div className="page-shell min-h-screen">
      <Header />
      <main>
        <section className="relative isolate overflow-hidden bg-hero-mesh">
          <div className="hero-backdrop" />
          <div className="relative mx-auto grid min-h-[680px] max-w-7xl items-center gap-16 px-5 py-16 sm:px-8 lg:grid-cols-[1.04fr_.96fr] lg:py-24">
            <motion.div initial="hidden" animate="visible" variants={stagger} className="relative z-10 max-w-3xl">
              <motion.div variants={reveal} className="mb-7 inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/75 px-4 py-2 text-sm font-bold text-brand-700 shadow-sm backdrop-blur">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sunrise-100 text-sunrise-500"><Lightbulb size={14} /></span>
                A calmer, more curious way to learn
              </motion.div>
              <motion.h1 variants={reveal} className="max-w-[760px] font-display text-[clamp(3.2rem,6.2vw,5.7rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-ink-900">
                Learning shouldn&apos;t begin with a textbook. <span className="relative inline-block text-brand-600">It should begin with curiosity.</span>
              </motion.h1>
              <motion.p variants={reveal} className="mt-7 max-w-[600px] text-lg leading-8 text-ink-500 sm:text-xl sm:leading-9">
                A child asks a question. We help it become a journey—through clear explanations, hands-on discovery, and a learning companion that remembers.
              </motion.p>
              <motion.div variants={reveal} className="mt-9 flex flex-wrap items-center gap-3">
                <Button size="lg" onClick={() => navigate('/login?mode=signup')} className="button-feedback">Get started <ArrowRight size={18} /></Button>
                <Button size="lg" variant="secondary" onClick={() => navigate('/login?mode=login')} className="button-feedback">Log in <ArrowUpRight size={17} /></Button>
              </motion.div>
              <motion.div variants={reveal} className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold text-ink-500">
                <span className="inline-flex items-center gap-2"><ShieldCheck size={17} className="text-calm-500" /> Built alongside schools</span>
                <span className="hidden h-1 w-1 rounded-full bg-ink-200 sm:block" />
                <span className="inline-flex items-center gap-2"><BrainCircuit size={17} className="text-brand-500" /> Learning that remembers</span>
              </motion.div>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.18, ease: [0.2, 0.75, 0.25, 1] }} className="relative mx-auto w-full max-w-[490px] lg:mr-4">
              <div className="hero-photo-frame">
                <img className="hero-photo" src={publicAsset('images/student-curiosity.jpg')} alt="A student leaning into a question while learning with a notebook" />
                <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-gradient-to-t from-ink-900/65 via-ink-900/10 to-transparent p-5 pt-20 text-white sm:inset-x-5 sm:bottom-5 sm:rounded-[1.35rem]">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/75">A question can take you anywhere</p>
                  <p className="mt-1 font-display text-2xl font-semibold">Start with what you wonder.</p>
                </div>
              </div>
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }} className="floating-note absolute -left-5 top-8 hidden max-w-[220px] rounded-2xl p-4 sm:block lg:-left-12">
                <div className="flex items-center gap-2 text-sm font-bold text-brand-700"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50"><Brain size={16} /></span> Made personal</div>
                <p className="mt-2 text-xs leading-5 text-ink-500">The more a learner explores, the more their next discovery can connect.</p>
              </motion.div>
              <motion.div animate={{ y: [0, 7, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }} className="floating-note absolute -bottom-8 -right-3 hidden rounded-2xl px-4 py-3 sm:flex sm:items-center sm:gap-3 lg:-right-9">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sunrise-100 text-sunrise-500"><Compass size={20} /></span>
                <span><span className="block text-xs font-semibold text-ink-400">Today&apos;s path</span><span className="block text-sm font-bold text-ink-800">Ask. Explore. Understand.</span></span>
              </motion.div>
            </motion.div>
          </div>
        </section>

        <section id="how-it-works" className="landing-section bg-white px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={stagger} className="mx-auto max-w-2xl text-center">
              <motion.p variants={reveal} className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-600">A better beginning</motion.p>
              <motion.h2 variants={reveal} className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl">One curious thought. A whole new way to see.</motion.h2>
              <motion.p variants={reveal} className="mt-5 text-base leading-7 text-ink-500 sm:text-lg">Learning gets richer when a child can follow a question from first wonder to real understanding.</motion.p>
            </motion.div>
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={stagger} className="mt-14 grid gap-5 md:grid-cols-3">
              {[
                [Search, 'Start with a question', 'No chapter to find first. Ask what you noticed, imagined, or want to understand.'],
                [Compass, 'Explore it your way', 'Clear ideas, visual lessons and safe activities meet learners at their pace.'],
                [BrainCircuit, 'Keep the learning', 'Hindsight remembers interests and sticking points, so each next step has context.']
              ].map(([Icon, title, description], index) => (
                <motion.div key={title} variants={reveal} whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
                  <Card className="h-full rounded-3xl border-ink-100/70 shadow-card transition-shadow hover:shadow-lift">
                    <CardHeader>
                      <span className={`step-number ${index === 1 ? 'bg-sunrise-100 text-sunrise-500' : ''}`}><Icon size={20} /></span>
                      <CardTitle className="mt-4 text-2xl">{title}</CardTitle>
                      <CardDescription className="text-base leading-7">{description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        <section className="landing-section bg-surface-100 px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }} variants={stagger} className="mx-auto max-w-2xl text-center">
              <motion.p variants={reveal} className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-600">Two age-aware experiences</motion.p>
              <motion.h2 variants={reveal} className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl">One curious mind. Two ways to explore.</motion.h2>
              <motion.p variants={reveal} className="mt-5 text-base leading-7 text-ink-500 sm:text-lg">Age sets the learning world automatically: playful and story-led for younger students, focused and independent for teens.</motion.p>
            </motion.div>
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.45 }}>
                <ExplorerConceptCard />
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.45, delay: 0.08 }}>
                <StudioConceptCard />
              </motion.div>
            </div>
          </div>
        </section>

        <section className="landing-section overflow-hidden bg-surface-100 px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[.9fr_1.1fr]">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }} variants={stagger}>
              <motion.p variants={reveal} className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-600">A learning community</motion.p>
              <motion.h2 variants={reveal} className="mt-4 max-w-xl font-display text-4xl font-semibold leading-tight tracking-tight text-ink-900 sm:text-5xl">Every learner deserves a guide who remembers.</motion.h2>
              <motion.p variants={reveal} className="mt-5 max-w-xl text-base leading-8 text-ink-500 sm:text-lg">Students explore independently. Parents see the shape of their child&apos;s progress. Tutors can use class insights to make the next lesson count.</motion.p>
              <motion.div variants={reveal} className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-white bg-white/80 px-4 py-3 shadow-sm">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-calm-100 text-calm-500"><HeartHandshake size={20} /></span>
                <span><span className="block text-sm font-bold text-ink-800">A partner in learning</span><span className="block text-xs text-ink-500">Built alongside schools, never instead of them.</span></span>
              </motion.div>
            </motion.div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { image: publicAsset('images/portal-student.svg'), title: 'Student', summary: 'Discover a world of questions.', tint: 'bg-brand-50', benefits: ['Story-led lessons', 'Safe activities', 'Learning at your pace'] },
                { image: publicAsset('images/portal-parent.svg'), title: 'Parent', summary: 'Follow the learning journey.', tint: 'bg-calm-100', benefits: ['Weekly progress reports', 'Linked-child insights', 'No rankings'] },
                { image: publicAsset('images/portal-tutor.svg'), title: 'Tutor', summary: 'Guide a curious class.', tint: 'bg-indigo-50', benefits: ['Class insights', 'Assignments and feedback', 'Share learning materials'] }
              ].map(({ image, title, summary, tint, benefits }, index) => (
                <motion.button key={title} type="button" onClick={() => navigate('/login')} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.1 }} whileHover={{ y: -5 }} whileTap={{ scale: 0.99 }} className="role-card overflow-hidden rounded-3xl border border-ink-100/70 bg-white text-left shadow-card">
                  <div className={`${tint} px-2 pt-2`}><img src={image} alt={`${title} learning illustration`} className="role-art" /></div>
                  <div className="p-5">
                    <h3 className="font-display text-xl font-semibold text-ink-900">{title}</h3>
                    <p className="mt-1 min-h-10 text-sm leading-5 text-ink-500">{summary}</p>
                    <ul className="mt-3 space-y-2 text-xs font-semibold text-ink-600">
                      {benefits.map((benefit) => <li key={benefit} className="flex items-center gap-2"><Check size={14} className="shrink-0 text-calm-500" />{benefit}</li>)}
                    </ul>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand-700">Explore <ArrowRight size={15} /></span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section bg-white px-5 py-20 sm:px-8 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-10 rounded-[2rem] bg-ink-900 px-7 py-9 text-white sm:px-12 sm:py-14 lg:grid-cols-[1fr_auto]">
            <div className="max-w-3xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-sunrise-300">A companion with context</p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-4xl">Not just what you learned. What you&apos;re ready to learn next.</h2>
              <p className="mt-4 max-w-2xl leading-7 text-white/70">CuriousMind uses Hindsight to remember each learner&apos;s questions, discoveries and misconceptions. That memory helps shape helpful explanations and constructive updates for the people supporting them.</p>
            </div>
            <div className="relative mx-auto grid h-36 w-36 place-items-center rounded-full border border-white/15 bg-white/5">
              <div className="absolute inset-3 rounded-full border border-brand-300/50" />
              <div className="absolute inset-7 rounded-full border border-sunrise-300/50" />
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-500 shadow-lg shadow-brand-500/25"><BrainCircuit size={31} /></span>
            </div>
          </div>
        </section>
        <section className="landing-section bg-surface-50 px-5 py-12 sm:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-12 gap-y-5 text-sm font-semibold text-ink-500">
            <span className="inline-flex items-center gap-2"><ShieldCheck size={17} className="text-calm-500" /> Safe, age-aware learning</span>
            <span className="inline-flex items-center gap-2"><UsersRound size={17} className="text-brand-500" /> Students, families and tutors connected</span>
            <span className="inline-flex items-center gap-2"><BookOpen size={17} className="text-sunrise-500" /> A complement to school, not a replacement</span>
          </div>
        </section>
      </main>
      <footer className="bg-surface-50 px-5 pb-10 pt-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 border-t border-ink-100 pt-6">
          <span className="flex items-center gap-2 text-sm font-extrabold text-ink-800"><span className="brand-mark h-8 w-8 rounded-xl"><Sparkles size={15} /></span> CuriousMind</span>
          <span className="text-sm text-ink-500">Curiosity first. Learning for life. · Safe, private and age-aware.</span>
          <div className="flex gap-5 text-sm font-semibold text-ink-500"><NavLink to="/about">Our approach</NavLink><NavLink to="/features">How it works</NavLink><NavLink to="/login">Log in</NavLink></div>
        </div>
      </footer>
    </div>
  );
}

function InfoPage({ kind }) {
  const isAbout = kind === 'about';
  const items = isAbout
    ? [
      ['Curiosity starts the lesson', 'A child’s everyday question can lead into verified topics, simple explanations, stories and activities.'],
      ['Practice beyond the screen', 'Guided experiments and observation activities connect school ideas to the real world, with safety guidance.'],
      ['A shared learning journey', 'Tutors can assign and review work; parents can follow their linked child’s growth without rankings.']
    ]
    : [
      ['Interactive lessons', 'SVG visuals and a perspective-based Moon orbit model make processes easier to explore.'],
      ['Stories, games and practical activities', 'Age-aware experiences support guided discovery for ages 10–13 and independent challenges for ages 14–18.'],
      ['Tutor and parent tools', 'Class resources, assignments, feedback and weekly learning reports connect the people supporting each learner.'],
      ['Memory that personalizes', 'Hindsight recalls questions and misconceptions to inform learning and provides constructive insights.']
    ];
  return (
    <div className="min-h-screen bg-[#fffaf2]">
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-14">
        <p className="text-sm font-black uppercase tracking-widest text-sky-700">{isAbout ? 'Our approach' : 'Learning ecosystem'}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-black sm:text-5xl">{isAbout ? 'Learning should begin with curiosity.' : 'Explore, understand, practice and grow.'}</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">{isAbout
          ? 'CuriousMind works independently for students and alongside schools and their educators. It provides additional learning experiences, never a replacement for schools, tutors or textbooks.'
          : 'A learning space with interactive educational content, stories, practical activities, real-world examples, AI-assisted explanations, games, visual models, tutor-led assignments and parent progress monitoring.'}</p>
        <div className="mt-9 grid gap-4 md:grid-cols-2">
          {items.map(([title, text], index) => <article key={title} className="rounded-[1.5rem] border border-slate-100 bg-white p-6 shadow-sm"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 font-black text-sky-700">{index + 1}</span><h2 className="mt-4 text-xl font-black">{title}</h2><p className="mt-2 leading-7 text-slate-600">{text}</p></article>)}
        </div>
        <NavLink to="/login" className="primary-button mt-8">Explore the demo <ArrowRight size={18} /></NavLink>
      </main>
    </div>
  );
}

function Login() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedRole, setSelectedRole] = useState(null);
  const [mode, setMode] = useState(searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  const [age, setAge] = useState(12);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [signedIn, setSignedIn] = useState(null);
  const [familyCode, setFamilyCode] = useState('');
  const [classCode, setClassCode] = useState('');
  const [followingUp, setFollowingUp] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const portals = [
    { role: 'student', title: 'Student', description: 'Bring your questions. Find a new way to understand the world.', image: publicAsset('images/portal-student.svg'), accent: 'border-brand-200 bg-brand-50 text-brand-700', icon: Sparkles, demo: 'aarav@demo', demoName: 'Aarav', secondaryDemo: 'meera@demo' },
    { role: 'parent', title: 'Parent', description: 'See the curiosity, effort and progress behind each week of learning.', image: publicAsset('images/portal-parent.svg'), accent: 'border-calm-300 bg-calm-100 text-calm-500', icon: HeartHandshake, demo: 'parent@demo', demoName: 'Neha' },
    { role: 'tutor', title: 'Tutor', description: 'Support your class with assignments and thoughtful learning insights.', image: publicAsset('images/portal-tutor.svg'), accent: 'border-indigo-200 bg-indigo-50 text-indigo-700', icon: GraduationCap, demo: 'tutor@demo', demoName: 'Kiran' }
  ];

  const selectPortal = (role, nextMode) => {
    setSelectedRole(role);
    setMode(nextMode);
    setSearchParams({ mode: nextMode }, { replace: true });
    setError('');
    setNotice('');
    setSignedIn(null);
    setFamilyCode('');
    setClassCode('');
    setForgotOpen(false);
  };

  const signIn = async (identifier, password, role = selectedRole) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password, role })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not sign in. Please try again.');
    setSignedIn(result.user);
    setClassCode(result.user.classes?.[0]?.classCode || '');
    setNotice(`Signed in securely as ${result.user.name}.`);
    window.dispatchEvent(new Event('curiousmind:auth'));
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const values = new FormData(event.currentTarget);
      if (mode === 'login') {
        await signIn(String(values.get('identifier') || ''), String(values.get('password') || ''), selectedRole);
        return;
      }

      const body = { role: selectedRole, password: String(values.get('password') || '') };
      if (selectedRole === 'student') {
        body.name = String(values.get('name') || '');
        body.age = Number(values.get('age'));
        body.identifier = String(values.get('identifier') || '');
        body.parentEmail = String(values.get('parentEmail') || '');
        body.classCode = String(values.get('classCode') || '');
      } else if (selectedRole === 'parent') {
        body.name = String(values.get('name') || '');
        body.email = String(values.get('email') || '');
        body.familyCode = String(values.get('familyCode') || '');
      } else {
        body.name = String(values.get('name') || '');
        body.email = String(values.get('email') || '');
        body.subjects = String(values.get('subjects') || '').split(',').map((subject) => subject.trim()).filter(Boolean);
        body.className = String(values.get('className') || '');
      }
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Account could not be created.');
      setSignedIn(result.user);
      setFamilyCode(result.familyCode || '');
      setClassCode(result.classCode || '');
      setNotice(`Your ${portals.find((portal) => portal.role === selectedRole)?.title.toLowerCase()} account is ready, ${result.user.name}.`);
      window.dispatchEvent(new Event('curiousmind:auth'));
    } catch (requestError) {
      setError(requestError.message || 'Authentication could not be completed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const tryDemo = async (portal, identifier = portal.demo) => {
    setSelectedRole(portal.role);
    setMode('login');
    setSearchParams({ mode: 'login' }, { replace: true });
    setBusy(true);
    setError('');
    setNotice('');
    setFamilyCode('');
    setSignedIn(null);
    try {
      await signIn(identifier, 'CuriousMind2026!', portal.role);
    } catch (requestError) {
      setError(requestError.message || 'Demo sign-in could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  const linkAnotherChild = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setFollowingUp(true);
    setError('');
    setNotice('');
    try {
      const familyCodeValue = String(new FormData(form).get('additionalFamilyCode') || '').trim();
      const response = await fetch('/api/parent/children', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ familyCode: familyCodeValue })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'The child could not be linked.');
      setSignedIn((current) => ({ ...current, childIds: [...new Set([...(current?.childIds || []), result.child.id])] }));
      setNotice(result.alreadyLinked ? `${result.child.name} is already linked to this account.` : `${result.child.name} is now linked to this account.`);
      form.reset();
    } catch (requestError) {
      setError(requestError.message || 'The child could not be linked.');
    } finally {
      setFollowingUp(false);
    }
  };

  const joinStudentClass = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setFollowingUp(true);
    setError('');
    setNotice('');
    try {
      const classCodeValue = String(new FormData(form).get('joinClassCode') || '').trim();
      const response = await fetch('/api/student/classes/join', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classCode: classCodeValue })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'You could not join this class.');
      setSignedIn(result.user);
      setNotice(`You joined ${result.classroom.name}.`);
      form.reset();
      window.dispatchEvent(new Event('curiousmind:auth'));
    } catch (requestError) {
      setError(requestError.message || 'You could not join this class.');
    } finally {
      setFollowingUp(false);
    }
  };

  const sendPasswordReset = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: new FormData(event.currentTarget).get('resetIdentifier') })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Password reset could not be requested.');
      setNotice(result.message);
    } catch (requestError) {
      setError(requestError.message || 'Password reset could not be requested.');
    } finally {
      setBusy(false);
    }
  };

  const activePortal = portals.find((portal) => portal.role === selectedRole);
  const passwordInput = <div className="relative">
    <Input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="10" maxLength="128" required placeholder={mode === 'login' ? 'Your password' : 'At least 10 characters'} className="pr-12" />
    <button type="button" className="absolute inset-y-0 right-2 grid w-10 place-items-center rounded-lg text-ink-400 hover:bg-ink-50 hover:text-ink-700" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
  </div>;

  return (
    <div className="page-shell min-h-screen">
      <Header />
      <main className="relative overflow-hidden px-5 py-12 sm:px-8 sm:py-16">
        <div className="hero-backdrop" />
        <div className="relative mx-auto max-w-7xl">
          <motion.div initial="hidden" animate="visible" variants={stagger} className="mx-auto max-w-3xl text-center">
            <motion.p variants={reveal} className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-brand-700"><ShieldCheck size={15} /> A secure space for every learner</motion.p>
            <motion.h1 variants={reveal} className="mt-5 font-display text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl">Choose your CuriousMind portal</motion.h1>
            <motion.p variants={reveal} className="mt-4 text-base leading-7 text-ink-500 sm:text-lg">Different perspectives, one shared belief: learning grows when curiosity is remembered.</motion.p>
          </motion.div>

          <div className="mx-auto mt-10 grid max-w-6xl gap-5 md:grid-cols-3">
            {portals.map((portal, index) => {
              const Icon = portal.icon;
              return (
                <motion.div key={portal.role} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1, duration: 0.5 }} whileHover={{ y: -4 }}>
                  <Card className={`role-card h-full overflow-hidden rounded-4xl transition-shadow hover:shadow-lift ${selectedRole === portal.role ? 'ring-2 ring-brand-400' : ''}`}>
                    <div className={`relative px-3 pt-3 ${portal.accent.split(' ').slice(1, 2).join(' ')}`}>
                      <img src={portal.image} alt={`${portal.title} illustration`} className="role-art" />
                      <span className={`absolute left-6 top-6 flex h-10 w-10 items-center justify-center rounded-xl border bg-white/90 shadow-sm ${portal.accent.split(' ')[0]} ${portal.accent.split(' ').at(-1)}`}><Icon size={20} /></span>
                    </div>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-2xl">{portal.title}</CardTitle>
                      <CardDescription className="min-h-[48px] text-sm leading-6">{portal.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="secondary" className="w-full" onClick={() => selectPortal(portal.role, 'login')}>Log in</Button>
                        <Button className="w-full" onClick={() => selectPortal(portal.role, 'signup')}>Sign up</Button>
                      </div>
                      <button type="button" onClick={() => tryDemo(portal)} disabled={busy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-ink-200 px-3 text-xs font-bold text-ink-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50">
                        <Sparkles size={14} /> Try {portal.demoName}&apos;s demo account
                      </button>
                      {portal.secondaryDemo && <button type="button" onClick={() => tryDemo(portal, portal.secondaryDemo)} disabled={busy} className="w-full rounded-lg py-1 text-xs font-semibold text-ink-500 hover:text-brand-700">Try Meera&apos;s older-student demo</button>}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          <div className="mx-auto mt-4 max-w-6xl text-center text-xs text-ink-400">Demo password for all three portals: <span className="font-bold text-ink-600">CuriousMind2026!</span></div>

          {activePortal && (
            <motion.section key={`${selectedRole}-${mode}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="mx-auto mt-10 grid max-w-6xl gap-7 rounded-4xl border border-ink-100 bg-white p-5 shadow-card sm:p-8 lg:grid-cols-[.8fr_1.2fr]">
              <div className="rounded-3xl bg-surface-100 p-6 sm:p-7">
                <div className="flex items-center justify-between gap-4">
                  <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-600">{mode === 'login' ? 'Welcome back' : 'Your next chapter'}</p><h2 className="mt-2 font-display text-3xl font-semibold text-ink-900">{mode === 'login' ? `Log in as ${activePortal.title.toLowerCase()}` : `Create a ${activePortal.title.toLowerCase()} account`}</h2></div>
                  <button type="button" onClick={() => setSelectedRole(null)} className="rounded-lg px-2 py-1 text-sm font-bold text-ink-500 hover:bg-white">Change portal</button>
                </div>
                <div className="mt-5 flex rounded-xl border border-ink-100 bg-white p-1">
                  {['login', 'signup'].map((tab) => <button key={tab} type="button" onClick={() => selectPortal(selectedRole, tab)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold capitalize transition ${mode === tab ? 'bg-brand-700 text-white shadow-sm' : 'text-ink-500 hover:bg-ink-50'}`}>{tab === 'login' ? 'Log in' : 'Sign up'}</button>)}
                </div>
                <div className="mt-6 overflow-hidden rounded-2xl border border-white bg-white">
                  <img src={activePortal.image} alt="" className="role-art max-h-48 object-cover object-top" />
                </div>
                <p className="mt-4 text-sm leading-6 text-ink-500">{activePortal.description}</p>
              </div>

              <div className="py-1 sm:px-2">
                {error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-800">{error}</p>}
                {notice && <p role="status" className="mb-5 rounded-xl border border-calm-300 bg-calm-100/70 p-3 text-sm font-semibold text-ink-800">{notice}</p>}
                {signedIn ? (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
                      <span className="flex items-center gap-2 text-sm font-bold text-brand-800"><Check size={18} /> Secure session active</span>
                      <span className="text-sm text-ink-600">{signedIn.name} · {roleLabels[signedIn.role]}</span>
                    </div>
                    {signedIn.role === 'student' && familyCode && (
                      <div className="rounded-2xl border border-sunrise-300 bg-sunrise-100/70 p-5">
                        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-ink-500">Your Family Code</p>
                        <code className="mt-2 block break-all text-xl font-extrabold tracking-wide text-ink-900">{familyCode}</code>
                        <p className="mt-2 text-sm leading-6 text-ink-600">Share this code with your parent so they can link your learning account.</p>
                      </div>
                    )}
                    {signedIn.role === 'tutor' && (classCode || signedIn.classes?.length > 0) && (
                      <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
                        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand-700">Your class codes</p>
                        {(signedIn.classes || [{ name: 'Your first class', classCode }]).map((classroom) => (
                          <p key={classroom.id || classroom.classCode} className="mt-2 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-700">
                            <span>{classroom.name}</span><code className="font-extrabold tracking-wide">{classroom.classCode}</code>
                          </p>
                        ))}
                        <p className="mt-2 text-sm leading-6 text-ink-500">Share a class code with students so they can join.</p>
                      </div>
                    )}
                    {signedIn.role === 'parent' && (
                      <div className="rounded-2xl border border-calm-300 bg-calm-100/50 p-5">
                        <p className="font-bold text-ink-800">Linked children: {signedIn.childIds?.length || 0}</p>
                        <form onSubmit={linkAnotherChild} className="mt-4 flex flex-col gap-3 sm:flex-row">
                          <Input name="additionalFamilyCode" required maxLength="32" autoCapitalize="characters" placeholder="Another child’s Family Code" aria-label="Another child’s Family Code" />
                          <Button type="submit" disabled={followingUp}>{followingUp ? 'Linking…' : 'Link child'}</Button>
                        </form>
                      </div>
                    )}
                    {signedIn.role === 'student' && !signedIn.classId && (
                      <form onSubmit={joinStudentClass} className="rounded-2xl border border-ink-100 bg-white p-5">
                        <p className="font-bold text-ink-800">Join a tutor’s class</p>
                        <p className="mt-1 text-sm leading-6 text-ink-500">You can join now or add a Class Code later from your account.</p>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                          <Input name="joinClassCode" required maxLength="32" autoCapitalize="characters" placeholder="Class Code" aria-label="Class Code" />
                          <Button type="submit" disabled={followingUp}>{followingUp ? 'Joining…' : 'Join class'}</Button>
                        </div>
                      </form>
                    )}
                  </div>
                ) : forgotOpen ? (
                  <form onSubmit={sendPasswordReset} className="space-y-4">
                    <h3 className="font-display text-2xl font-semibold text-ink-900">Reset your password</h3>
                    <p className="text-sm leading-6 text-ink-500">Enter the email or username on your account. Password recovery is a support-led stub for this prototype.</p>
                    <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="reset-identifier">Email or username
                      <Input id="reset-identifier" name="resetIdentifier" required autoComplete="username" />
                    </label>
                    <div className="flex flex-wrap gap-3"><Button type="submit" disabled={busy}>{busy && <LoaderCircle className="animate-spin" size={16} />} Request reset</Button><Button type="button" variant="ghost" onClick={() => setForgotOpen(false)}>Back to login</Button></div>
                  </form>
                ) : (
                  <form onSubmit={submit} className="space-y-4">
                    {mode === 'signup' && selectedRole === 'student' && <>
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="student-name">First name<Input id="student-name" name="name" required maxLength="80" autoComplete="given-name" placeholder="Your first name" /></label>
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="student-age">Age
                        <select id="student-age" name="age" value={age} onChange={(event) => setAge(Number(event.target.value))} required className="flex h-12 w-full rounded-xl border border-ink-200 bg-white px-4 text-sm text-ink-800 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
                          {Array.from({ length: 9 }, (_, index) => index + 10).map((value) => <option key={value} value={value}>{value} years old · {value <= 13 ? 'Explorer World' : 'Studio'}</option>)}
                        </select>
                      </label>
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="student-identifier">Email or username<Input id="student-identifier" name="identifier" required minLength="3" maxLength="254" autoComplete="username" placeholder="you@example.com or a username" /></label>
                      {age < 13 && <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="guardian-email">Parent or guardian email<Input id="guardian-email" name="parentEmail" type="email" required autoComplete="email" placeholder="parent@example.com" /></label>}
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="class-code">Class Code <span className="font-normal text-ink-400">(optional)</span><Input id="class-code" name="classCode" maxLength="32" autoCapitalize="characters" placeholder="Ask your tutor for a code" /></label>
                    </>}
                    {mode === 'signup' && selectedRole === 'parent' && <>
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="parent-name">Your name<Input id="parent-name" name="name" required maxLength="80" autoComplete="name" placeholder="Full name" /></label>
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="parent-email">Email address<Input id="parent-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="family-code">Child&apos;s Family Code<Input id="family-code" name="familyCode" required maxLength="32" autoCapitalize="characters" placeholder="FAMILY-XXXXXXXXXX" /></label>
                    </>}
                    {mode === 'signup' && selectedRole === 'tutor' && <>
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="tutor-name">Your name<Input id="tutor-name" name="name" required maxLength="80" autoComplete="name" placeholder="Full name" /></label>
                      <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="tutor-email">Email address<Input id="tutor-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="tutor-subjects">Subjects<Input id="tutor-subjects" name="subjects" required maxLength="240" placeholder="Science, Biology, Astronomy" /></label>
                        <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="tutor-class">First class name<Input id="tutor-class" name="className" required minLength="2" maxLength="100" placeholder="Curious Explorers" /></label>
                      </div>
                    </>}
                    {mode === 'login' && <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="account-identifier">Email or username<Input id="account-identifier" name="identifier" required autoComplete="username" placeholder="you@example.com or your username" /></label>}
                    <label className="block space-y-2 text-sm font-semibold text-ink-700" htmlFor="auth-password">{mode === 'login' ? 'Password' : 'Create a password'}{passwordInput}</label>
                    {mode === 'login' && <button type="button" className="text-sm font-bold text-brand-700 underline-offset-4 hover:underline" onClick={() => { setForgotOpen(true); setError(''); setNotice(''); }}>Forgot password?</button>}
                    <Button type="submit" size="lg" disabled={busy} className="w-full">
                      {busy ? <><LoaderCircle className="animate-spin" size={18} /> {mode === 'login' ? 'Signing in…' : 'Creating account…'}</> : <>{mode === 'login' ? 'Log in securely' : 'Create account'} <ArrowRight size={17} /></>}
                    </Button>
                    <p className="text-center text-xs leading-5 text-ink-400">Your account is private. Students under 13 need a parent or guardian email.</p>
                  </form>
                )}
              </div>
            </motion.section>
          )}
        </div>
      </main>
    </div>
  );
}

function StudentDashboard() {
  const [user, setUser] = useState({ name: 'Learner', age: 12, ageGroup: '10-13' });
  const [progress, setProgress] = useState(null);
  const [resources, setResources] = useState([]);
  const [memoryLine, setMemoryLine] = useState('Your questions and discoveries help make learning feel personal.');
  const navigate = useNavigate();
  useEffect(() => {
    apiFetch('/api/me')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!data?.user) return;
        setUser(data.user);
      })
      .catch(() => {});
    apiFetch('/api/student/dashboard')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (data?.progress) setProgress(data.progress);
        if (data?.resources) setResources(data.resources);
      })
      .catch(() => {});
    apiFetch('/api/memory/recall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'What learning interests, questions and misconceptions should guide the next lesson?' })
    })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data?.memoryLine) setMemoryLine(data.memoryLine); })
      .catch(() => setMemoryLine('Learning memory is temporarily unavailable; you can still explore the verified topics below.'));
  }, []);
  const teen = user.ageGroup === '14-18';
  return (
    <div className={teen ? 'teen-shell min-h-screen' : 'kid-shell min-h-screen'}>
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-bold text-sky-700">Good morning, {user.name}!</p>
            <h1 className="mt-1 text-3xl font-black text-slate-900">What are you curious about?</h1>
          </div>
          <span className="rounded-full bg-white px-4 py-2 text-sm font-bold text-brand-700 shadow-sm">{teen ? 'Studio · 14–18' : 'Explorer World · 10–13'}</span>
        </div>
        <section className="mt-7 grid gap-5 lg:grid-cols-[1fr_340px]">
          <button onClick={() => navigate('/explore')} className="continue-card text-left">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-black">CONTINUE YOUR LEARNING</span>
            <div className="mt-5 flex items-end justify-between gap-4">
              <div><h2 className="text-3xl font-black">How does a rainbow form?</h2><p className="mt-2 max-w-md text-white/85">Follow Ray through a raindrop and discover the colours of light.</p></div>
              <TopicArtwork topicId="rainbow" className="w-24 rounded-2xl shadow-lg sm:w-32" />
            </div>
            <span className="mt-7 inline-flex items-center gap-2 font-black">Continue <ArrowRight size={18} /></span>
          </button>
          <aside className="memory-card">
            <div className="flex items-center gap-2 font-black text-violet-700"><Brain size={19} /> What I remember</div>
            <p className="mt-4 text-sm leading-6 text-slate-600">{memoryLine}</p>
            <NavLink to="/memory" className="mt-5 inline-flex items-center gap-2 text-sm font-black text-violet-700">Open my memory <ArrowRight size={16} /></NavLink>
          </aside>
        </section>
        <section className="mt-8">
          <div className="flex items-center justify-between"><h2 className="text-xl font-black">Explore something new</h2><NavLink to="/explore" className="text-sm font-black text-sky-700">View all</NavLink></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[['Moon phases', 'Space', 'moon-phases'], ['Magnets', 'Physics', 'magnets'], ['Why planes fly', 'Engineering', 'aeroplanes'], ['Thunder & lightning', 'Weather', 'lightning']].map(([title, tag, topicId]) => (
              <button key={title} onClick={() => navigate(`/topics/${topicId}`)} className="topic-card">
                <TopicArtwork topicId={topicId} className="topic-card-art" /><p className="mt-4 font-black">{title}</p><p className="mt-1 text-xs font-bold text-slate-400">{tag}</p>
              </button>
            ))}
          </div>
        </section>
        <section className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-5"><p className="text-sm font-bold text-slate-400">Topics explored</p><p className="mt-2 text-3xl font-black">{progress?.topics?.length ?? 2}</p></div>
          <div className="rounded-2xl bg-white p-5"><p className="text-sm font-bold text-slate-400">Activities tried</p><p className="mt-2 text-3xl font-black">{progress?.activities?.length ?? 1}</p></div>
          <NavLink to="/assignments" className="rounded-2xl bg-amber-50 p-5"><p className="text-sm font-bold text-amber-700">Class assignments</p><p className="mt-2 font-black">See what to explore next <ArrowRight size={17} className="inline" /></p></NavLink>
        </section>
        {resources.length > 0 && <section className="mt-8 rounded-2xl bg-white p-5"><h2 className="font-black">Materials from your tutor</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{resources.map((item) => <div key={item.id} className="rounded-xl bg-violet-50 p-4"><p className="font-black">{item.title}</p><p className="mt-1 text-sm text-slate-600">{item.description}</p>{item.url && <a href={item.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-bold text-violet-700">Open resource ↗</a>}</div>)}</div></section>}
      </main>
    </div>
  );
}

function Explore() {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const response = await apiFetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim() })
      });
      if (!response.ok) throw new Error((await response.json()).error || 'Could not explore this question.');
      setResult(await response.json());
    } catch (requestError) {
      setError(requestError.message || 'The explorer is unavailable right now. Try a verified topic below.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen bg-[#fffaf2]">
      <Header />
      <main className="mx-auto max-w-4xl px-5 py-14">
        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sunrise-100 text-sunrise-500"><Lightbulb size={28} /></span>
          <p className="mt-5 text-sm font-black uppercase tracking-[0.2em] text-sky-600">Curiosity Explorer</p>
          <h1 className="mt-2 text-4xl font-black text-slate-900">Ask anything you wonder</h1>
        </div>
        <form onSubmit={submit} className="mt-8 flex rounded-2xl border border-sky-100 bg-white p-2 shadow-xl shadow-sky-100/40">
          <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Why does a rainbow have colours?" className="min-w-0 flex-1 px-4 py-3 outline-none" />
          <button className="primary-button shrink-0" type="submit" disabled={loading}>{loading ? 'Thinking…' : 'Explore'} <Compass size={18} /></button>
        </form>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {['How does a rainbow form?', 'Why does the Moon change shape?', 'Why do magnets attract?'].map((item) => (
            <button key={item} onClick={() => setQuestion(item)} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-600 hover:border-sky-300">{item}</button>
          ))}
        </div>
        {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 p-4 text-center font-bold text-rose-700">{error}</p>}
        {result && (
          <section aria-live="polite" className="mt-8 rounded-[2rem] border border-sky-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-start gap-4">
              {result.topic?.id && <TopicArtwork topicId={result.topic.id} className="h-16 w-24 rounded-xl object-cover" />}
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-sky-700">
                  {result.source === 'verified' ? `Verified · ${result.topic.subject}` : result.warning}
                </p>
                <h2 className="mt-2 text-2xl font-black">{result.topic?.title || 'Let’s explore your question'}</h2>
                <p className="mt-3 leading-7 text-slate-600">{result.explanation}</p>
              </div>
            </div>
            {result.memoryLine && <p className="mt-5 rounded-xl bg-violet-50 p-4 text-sm font-bold text-violet-700">{result.memoryLine}</p>}
            {result.examples?.length > 0 && <div className="mt-5"><h3 className="font-black">Real-world connections</h3><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-600">{result.examples.map((example) => <li key={example}>{example}</li>)}</ul></div>}
            {result.activity && <div className="mt-5 rounded-xl bg-emerald-50 p-4"><h3 className="font-black text-emerald-800">Try it safely</h3><p className="mt-1 text-sm leading-6 text-slate-700">{result.activity}</p></div>}
            {result.topic?.id && <NavLink to={`/topics/${result.topic.id}`} className="primary-button mt-5">Open full lesson <ArrowRight size={17} /></NavLink>}
          </section>
        )}
        <div className="mt-12">
          <TopicCatalog compact />
        </div>
      </main>
    </div>
  );
}

function TopicCatalog({ compact = false }) {
  const [topics, setTopics] = useState([]);
  useEffect(() => {
    apiFetch('/api/topics')
      .then((response) => response.ok ? response.json() : null)
      .then((data) => setTopics(data?.topics || []))
      .catch(() => {});
  }, []);

  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-black uppercase tracking-widest text-sky-700">Verified topic library</p>
          {!compact && <h1 className="mt-2 text-3xl font-black">Explore questions from everyday life</h1>}
        </div>
        {!compact && <span className="hidden text-sm font-bold text-slate-400 sm:inline">For students, tutors and parents</span>}
      </div>
      <div className={`mt-5 grid gap-4 sm:grid-cols-2 ${compact ? 'lg:grid-cols-3' : 'lg:grid-cols-3'}`}>
        {topics.map((topic) => (
          <NavLink key={topic.id} to={`/topics/${topic.id}`} className="topic-card">
            <TopicArtwork topicId={topic.id} className="topic-card-art" />
            <span className="mt-4 inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{topic.subject}</span>
            <p className="mt-3 font-black">{topic.title}</p>
            <p className="mt-2 text-sm text-slate-500">Story · visuals · real-world activity</p>
          </NavLink>
        ))}
        {!topics.length && <p className="col-span-full rounded-xl bg-white p-5 text-slate-500">Loading verified topics…</p>}
      </div>
    </section>
  );
}

function TopicsPage() {
  return (
    <div className="min-h-screen bg-[#f7fbff]">
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-10"><TopicCatalog /></main>
    </div>
  );
}

function TopicVisual({ visual }) {
  const [orbitAngle, setOrbitAngle] = useState(35);
  if (visual === 'orbit') {
    return (
      <section className="orbit-stage" aria-label="Interactive Moon orbit model">
        <div className="orbit-scene" role="img" aria-label={`Earth and the Moon model at orbit position ${orbitAngle} degrees. Sunlight illuminates half the Moon.`}>
          <span className="orbit-sun" aria-hidden="true"><Lightbulb size={24} /></span>
          <span className="orbit-earth">Earth</span>
          <div className="orbit-track"><span className="orbit-moon" aria-hidden="true" style={{ transform: `rotate(${orbitAngle}deg) translateX(112px) rotate(-${orbitAngle}deg)` }}><Compass size={18} /></span></div>
        </div>
        <label className="orbit-caption">Move the Moon around Earth
          <input aria-label="Moon orbit position" type="range" min="0" max="330" value={orbitAngle} onChange={(event) => setOrbitAngle(Number(event.target.value))} />
        </label>
        <p className="mt-2 text-xs text-slate-500">Sunlight illuminates half the Moon · model not to scale</p>
      </section>
    );
  }
  const visuals = {
    field: ['magnets', 'Opposite poles attract · like poles repel'],
    flight: ['aeroplanes', 'Lift, thrust, weight and drag work together'],
    storm: ['lightning', 'Light travels much faster than sound']
  };
  const [topicId, caption] = visuals[visual] || ['rainbow', 'Observe, ask and explore'];
  return <div className="topic-visual"><TopicArtwork topicId={topicId} className="topic-artwork" /><p>{caption}</p></div>;
}

function TopicDetail() {
  const { topicId } = useParams();
  const [topic, setTopic] = useState(null);
  const [ageGroup, setAgeGroup] = useState('10-13');
  const [isStudent, setIsStudent] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    apiFetch(`/api/topics/${topicId}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('This topic could not be found.');
        setTopic(await response.json());
      })
      .catch((requestError) => setError(requestError.message));
    apiFetch('/api/me')
      .then((response) => response.ok ? response.json() : null)
      .then((identity) => {
        if (!identity?.user) return;
        if (identity.user.ageGroup) setAgeGroup(identity.user.ageGroup);
        setIsStudent(identity.user.role === 'student');
        if (identity.user.role === 'parent') {
          apiFetch('/api/parent/dashboard')
            .then((response) => response.ok ? response.json() : null)
            .then((data) => { if (data?.child?.ageGroup) setAgeGroup(data.child.ageGroup); })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [topicId]);

  if (error) return <div className="min-h-screen bg-slate-50"><Header /><main className="mx-auto max-w-4xl p-8"><p role="alert">{error}</p></main></div>;
  if (!topic) return <div className="min-h-screen bg-slate-50"><Header /><main className="p-10 text-center font-bold">Loading lesson…</main></div>;
  if (topic.id === 'rainbow') return <RainbowLesson />;

  return (
    <div className="min-h-screen bg-[#f7fbff]">
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-10">
        <NavLink to="/topics" className="font-black text-sky-700">← All topics</NavLink>
        <section className="mt-5 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="rounded-[2rem] bg-white p-6 shadow-sm sm:p-8">
            <p className="text-sm font-black uppercase tracking-widest text-sky-700">{topic.subject}</p>
            <div className="mt-4 max-w-xl overflow-hidden rounded-3xl"><TopicArtwork topicId={topic.id} className="topic-artwork" /></div>
            <h1 className="mt-4 text-3xl font-black">{topic.title}</h1>
            <div className="mt-6 rounded-2xl bg-sky-50 p-5"><p className="font-black text-sky-800">{ageGroup === '14-18' ? 'Concept explanation' : 'A simple explanation'}</p><p className="mt-2 leading-7 text-slate-700">{ageGroup === '14-18' ? topic.teenExplanation : topic.kidExplanation}</p></div>
            <h2 className="mt-7 text-xl font-black">Where you might see it</h2>
            <ul className="mt-3 space-y-2">{topic.examples.map((example) => <li key={example} className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">• {example}</li>)}</ul>
            {isStudent && <button className="primary-button mt-6" onClick={() => apiFetch('/api/memory/retain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: `explored ${topic.title}`, topic: topic.title }) })}>Save to my learning journal <Brain size={17} /></button>}
          </div>
          <aside className="space-y-5">
            <TopicVisual visual={topic.visual} />
            <div className="rounded-[1.5rem] border border-emerald-100 bg-white p-5">
              <p className="font-black text-emerald-800">Try a practical activity</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{topic.activity}</p>
            </div>
          </aside>
        </section>
        <section className="mt-8"><h2 className="text-xl font-black">Keep exploring</h2><div className="mt-3 flex flex-wrap gap-3">{topic.related.map((id) => <NavLink key={id} to={`/topics/${id}`} className="rounded-full bg-white px-4 py-2 font-bold text-sky-700 shadow-sm">{id.replace('-', ' ')}</NavLink>)}</div></section>
      </main>
    </div>
  );
}

function RainbowLesson() {
  const [age, setAge] = useState('10-13');
  const [angle, setAngle] = useState(42);
  const [step, setStep] = useState(0);
  const [gameAnswer, setGameAnswer] = useState('');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [memoryLine, setMemoryLine] = useState('Ray is checking what you have explored before.');
  const teen = age === '14-18';

  useEffect(() => {
    apiFetch('/api/memory/recall', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Rainbow formation, reflection, refraction, Moon phases and current misconceptions' })
    })
      .then((response) => response.json())
      .then((data) => setMemoryLine(data.memoryLine || 'Ray remembers your curiosity.'))
      .catch(() => setMemoryLine('Because you explored light and space before.'));
  }, []);

  const quiz = [
    {
      question: 'What happens first when sunlight enters a raindrop?',
      options: ['It reflects away', 'It refracts and slows', 'It stops completely', 'It becomes a shadow'],
      answer: 1,
      feedback: 'Refraction occurs because light bends and changes speed when it enters water.',
      misconception: 'reflection vs refraction'
    },
    {
      question: 'Which colour bends the most through a raindrop?',
      options: ['Red', 'Green', 'Violet', 'Yellow'],
      answer: 2,
      feedback: 'Violet light has a shorter wavelength and bends the most.',
      misconception: 'colour bending'
    },
    {
      question: 'What happens at the back of the raindrop?',
      options: ['Light is absorbed', 'Light disappears', 'Light internally reflects', 'Light cools down'],
      answer: 2,
      feedback: 'Light reflects internally at the back before bending again as it exits.',
      misconception: 'reflection vs refraction'
    },
    {
      question: 'Why does a rainbow appear at about 40–42 degrees?',
      options: ['It is exactly as colourful at every angle', 'A geometric range sends each colour strongly toward us', 'Clouds choose that angle', 'The Sun moves behind us'],
      answer: 1,
      feedback: 'The geometry of refraction, reflection and exit produces strong colour bands at these angles.',
      misconception: 'rainbow angle'
    }
  ];

  const chooseAnswer = (index) => {
    if (selected !== null) return;
    setSelected(index);
  };

  const nextQuiz = () => {
    if (selected === null) return;
    const nextAnswers = [...answers, selected];
    setAnswers(nextAnswers);
    setSelected(null);
    if (questionIndex === quiz.length - 1) {
      const score = nextAnswers.filter((answer, index) => answer === quiz[index].answer).length;
      const misconceptions = nextAnswers
        .map((answer, index) => answer !== quiz[index].answer ? quiz[index].misconception : null)
        .filter(Boolean);
      apiFetch('/api/memory/retain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'completed the rainbow quiz', topic: 'Rainbow formation', score, misconceptions, activity: step ? 'Glass-of-water rainbow activity' : undefined })
      }).catch(() => {});
    }
    setQuestionIndex(questionIndex + 1);
  };

  const score = answers.filter((answer, index) => answer === quiz[index].answer).length;
  const completed = questionIndex >= quiz.length;

  return (
    <div className="min-h-screen bg-[#f7fbff]">
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-black text-sky-700">Interactive lesson</p>
            <h1 className="mt-1 text-3xl font-black text-slate-900">How does a rainbow form?</h1>
          </div>
          <span className="rounded-full bg-white px-4 py-2 text-sm font-bold text-brand-700 shadow-sm">{teen ? 'Studio · 14–18' : 'Explorer World · 10–13'}</span>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_300px]">
          <section className="rounded-[2rem] border border-sky-100 bg-white p-5 shadow-sm sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black">{teen ? 'Refraction and dispersion in a raindrop' : 'Join Ray on a light adventure'}</h2>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sunrise-100 text-sunrise-500">{teen ? <Compass size={23} /> : <Lightbulb size={23} />}</span>
            </div>
            <p className="mt-3 max-w-2xl leading-7 text-slate-600">
              {teen
                ? 'Sunlight is refracted at the water boundary, dispersed by wavelength, internally reflected, then refracted again on exit.'
                : 'Ray the sunbeam enters a raindrop, takes a turn at the back, and comes out as a rainbow of colours.'}
            </p>
            <div className="mt-4 inline-flex rounded-xl bg-violet-50 px-4 py-3 text-sm font-bold text-violet-700">{memoryLine}</div>

            <div className="mt-6 rounded-[1.5rem] bg-sky-50 p-4">
              <svg viewBox="0 0 700 330" role="img" aria-label="Interactive raindrop showing sunlight refraction, reflection and dispersion">
                <defs>
                  <linearGradient id="drop" x1="0" x2="1">
                    <stop offset="0" stopColor="#dff7ff" stopOpacity=".95" />
                    <stop offset=".65" stopColor="#bfeaff" stopOpacity=".55" />
                    <stop offset="1" stopColor="#fff" stopOpacity=".9" />
                  </linearGradient>
                </defs>
                <circle cx="350" cy="170" r="108" fill="url(#drop)" stroke="#38bdf8" strokeWidth="5" />
                <g strokeWidth="4" strokeLinecap="round" fill="none">
                  <path d="M55 170 L273 170" stroke="#f8fafc" />
                  <path d="M273 170 L350 170 L421 138" stroke="#ef4444" />
                  <path d="M273 170 L350 170 L421 150" stroke="#f97316" />
                  <path d="M273 170 L350 170 L421 162" stroke="#eab308" />
                  <path d="M273 170 L350 170 L421 174" stroke="#22c55e" />
                  <path d="M273 170 L350 170 L421 186" stroke="#3b82f6" />
                  <path d="M273 170 L350 170 L421 198" stroke="#8b5cf6" />
                </g>
                <path d="M350 170 Q470 170 421 198" fill="none" stroke="#7dd3fc" strokeWidth="3" strokeDasharray="7 7" />
                <path d="M421 138 L510 112" stroke="#ef4444" strokeWidth="5" />
                <path d="M421 150 L510 124" stroke="#f97316" strokeWidth="5" />
                <path d="M421 162 L510 138" stroke="#eab308" strokeWidth="5" />
                <path d="M421 174 L510 152" stroke="#22c55e" strokeWidth="5" />
                <path d="M421 186 L510 166" stroke="#3b82f6" strokeWidth="5" />
                <path d="M421 198 L510 180" stroke="#8b5cf6" strokeWidth="5" />
                <g transform={`translate(35 ${170 - angle})`}>
                  <circle cx="20" cy="0" r="7" fill="#facc15" />
                  <path d="M27 0 L55 0" stroke="#facc15" strokeWidth="5" />
                </g>
                <text x="350" y="292" textAnchor="middle" fill="#64748b" fontWeight="800">Exit angle: {angle}° · violet bends most, red bends least</text>
              </svg>
              <label className="mt-2 flex items-center gap-4 text-sm font-black text-slate-700">
                Incoming sunlight angle
                <input type="range" min="38" max="46" value={angle} onChange={(event) => setAngle(Number(event.target.value))} className="w-full" />
                <span className="w-12 text-sky-700">{angle}°</span>
              </label>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                ['1', 'Refraction', 'White light bends and separates'],
                ['2', 'Reflection', 'Colours bounce inside the drop'],
                ['3', 'Dispersion', 'Violet bends most, red least']
              ].map(([number, title, text]) => (
                <div key={number} className="rounded-2xl bg-slate-50 p-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 text-sm font-black text-white">{number}</span>
                  <p className="mt-3 font-black">{title}</p>
                  <p className="mt-1 text-sm text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          </section>

          <aside className="space-y-5">
            <div className="rounded-[1.5rem] border border-violet-100 bg-white p-5">
              <p className="font-black text-violet-700">Activity</p>
              <p className="mt-2 text-sm font-black">Make a rainbow with a glass of water</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>1. Fill a clear glass halfway.</li>
                <li>2. Shine sunlight toward white paper.</li>
                <li>3. Tilt the glass gently with adult help.</li>
              </ul>
              <button onClick={() => {
                setStep(1);
                apiFetch('/api/memory/retain', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ event: 'completed the glass-of-water rainbow activity', topic: 'Rainbow formation', activity: 'Glass-of-water rainbow activity' })
                }).catch(() => {});
              }} className="mt-4 w-full rounded-xl bg-violet-100 py-3 text-sm font-black text-violet-700">Mark activity tried</button>
            </div>
            <div className="rounded-[1.5rem] border border-amber-100 bg-amber-50 p-5">
              <p className="font-black text-amber-700">Mini-game</p>
              <p className="mt-2 text-sm text-slate-700">Which colour bends the most?</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {['Red', 'Violet'].map((colour) => (
                  <button key={colour} onClick={() => setGameAnswer(colour)} className={`rounded-xl py-2 text-sm font-black ${gameAnswer === colour ? (colour === 'Violet' ? 'bg-violet-600 text-white' : 'bg-red-100 text-red-700') : 'bg-white text-slate-600'}`}>{colour}</button>
                ))}
              </div>
              {gameAnswer && <p className="mt-3 text-sm font-bold">{gameAnswer === 'Violet' ? 'Correct! Violet bends the most.' : 'Try again — violet has a shorter wavelength.'}</p>}
            </div>
          </aside>
        </div>

        <section className="mt-6 rounded-[2rem] border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
          {!completed ? (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm font-black text-sky-700">Knowledge check · {questionIndex + 1} of 4</p>
                <div className="h-2 w-32 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-sky-500 transition-all" style={{ width: `${((questionIndex + 1) / 4) * 100}%` }} /></div>
              </div>
              <h2 className="mt-5 text-2xl font-black">{quiz[questionIndex].question}</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {quiz[questionIndex].options.map((option, index) => {
                  const correct = selected !== null && index === quiz[questionIndex].answer;
                  const wrong = selected === index && index !== quiz[questionIndex].answer;
                  return (
                    <button key={option} onClick={() => chooseAnswer(index)} className={`rounded-xl border px-4 py-3 text-left font-bold ${correct ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : wrong ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-200 bg-white hover:border-sky-300'}`}>{option}</button>
                  );
                })}
              </div>
              {selected !== null && (
                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  <p className="font-black">{selected === quiz[questionIndex].answer ? 'Great explanation!' : 'Let’s review that idea.'}</p>
                  <p className="mt-1 text-sm text-slate-600">{quiz[questionIndex].feedback}</p>
                  <button onClick={nextQuiz} className="primary-button mt-4 min-h-11">{questionIndex === 3 ? 'Finish quiz' : 'Next question'} <ArrowRight size={17} /></button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center">
              <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sunrise-100 text-sunrise-500"><Check size={38} /></span>
              <h2 className="mt-4 text-3xl font-black">Rainbow explorer complete!</h2>
              <p className="mt-2 text-lg text-slate-600">You scored {score} / 4</p>
              <p className="mt-2 text-sm text-slate-500">Activity: {step ? 'completed' : 'not yet tried'} · Quiz progress saved locally</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function MemoryPage() {
  const [data, setData] = useState(null);
  const [student, setStudent] = useState({ id: 'student-aarav', name: 'Aarav' });
  useEffect(() => {
    apiFetch('/api/me')
      .then((response) => response.ok ? response.json() : null)
      .then(async (identity) => {
        if (!identity?.user) return;
        setStudent(identity.user);
        const response = await apiFetch(`/api/students/${identity.user.id}/memory`);
        if (response.ok) setData(await response.json());
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#f7fbff]">
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-10">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-violet-600">Learning journal</p>
        <h1 className="mt-2 text-4xl font-black">{student.name}’s Learning Memory</h1>
        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {[
            ['Topics explored', data?.progress?.topics?.length ?? 2, Compass],
            ['Activities completed', data?.progress?.activities?.length ?? 1, Check],
            ['Recent quizzes', data?.progress?.quizResults?.length ?? 1, BookOpen]
          ].map(([label, value, Icon]) => (
            <div key={label} className="rounded-[1.5rem] bg-white p-5 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon size={21} /></span><p className="mt-4 text-3xl font-black">{value}</p><p className="mt-1 text-sm font-bold text-slate-500">{label}</p>
            </div>
          ))}
        </div>
        <section className="mt-6 rounded-[2rem] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 font-black text-violet-700"><Brain size={20} /> What CuriousMind remembers</div>
          <div className="mt-5 space-y-3">
            {(data?.results || [
              { text: `${student.name} is curious about light and space.`, type: 'observation' },
              { text: `${student.name} is building confidence with reflection and refraction.`, type: 'observation' },
              { text: `${student.name} explored Moon phases and enjoyed the visual explanation.`, type: 'experience' }
            ]).map((memory, index) => (
              <div key={index} className="flex gap-3 rounded-2xl bg-violet-50/70 p-4">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-500" />
                <div><p className="text-sm leading-6 text-slate-700">{memory.text}</p><p className="mt-1 text-xs font-bold uppercase text-violet-500">{memory.type || 'memory'} · {data?.source || 'seeded fallback'}</p></div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function StudentAssignments() {
  const [data, setData] = useState({ assignments: [], submissions: [] });
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const refresh = () => apiFetch('/api/student/assignments')
    .then(async (response) => {
      if (!response.ok) throw new Error('Could not load assignments.');
      setData(await response.json());
    })
    .catch((requestError) => setError(requestError.message));
  useEffect(() => { refresh(); }, []);

  const submit = async (assignmentId) => {
    setError('');
    setMessage('');
    try {
      const response = await apiFetch(`/api/student/assignments/${assignmentId}/submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: drafts[assignmentId] || '' })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Submission failed.');
      setMessage('Your work was submitted for your tutor to review.');
      refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7fbff]">
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-10">
        <p className="text-sm font-black uppercase tracking-widest text-sky-700">Class learning</p>
        <h1 className="mt-2 text-4xl font-black">My assignments</h1>
        {message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 font-bold text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 font-bold text-rose-800">{error}</p>}
        <div className="mt-6 space-y-5">
          {data.assignments.map((assignment) => {
            const submission = data.submissions.find((item) => item.assignmentId === assignment.id);
            return (
              <article key={assignment.id} className="rounded-[1.5rem] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap justify-between gap-3">
                  <div><p className="text-xs font-black uppercase text-sky-700">{assignment.topic}</p><h2 className="mt-1 text-xl font-black">{assignment.title}</h2></div>
                  <span className="text-sm font-bold text-slate-500">Due {assignment.deadline}</span>
                </div>
                <p className="mt-3 text-slate-600">{assignment.instructions}</p>
                {submission?.feedback && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><strong>Tutor feedback:</strong> {submission.feedback}</p>}
                <label className="mt-4 block text-sm font-black">Your work
                  <textarea rows="3" maxLength="3000" value={drafts[assignment.id] ?? submission?.text ?? ''} onChange={(event) => setDrafts({ ...drafts, [assignment.id]: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal" placeholder="Share what you noticed or learned…" />
                </label>
                <button className="primary-button mt-3" onClick={() => submit(assignment.id)}>{submission ? 'Update submission' : 'Submit for review'} <ArrowRight size={17} /></button>
              </article>
            );
          })}
          {!data.assignments.length && <p className="rounded-xl bg-white p-6 text-slate-500">Your tutor has not shared an assignment yet.</p>}
        </div>
      </main>
    </div>
  );
}

function TeacherStudentPage() {
  const { studentId } = useParams();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    apiFetch(`/api/students/${studentId}/memory`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load this student profile.');
        setRecord(data);
      })
      .catch((requestError) => setError(requestError.message));
  }, [studentId]);
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-5xl px-5 py-10">
        <NavLink to="/teacher" className="font-black text-sky-700">← Back to class</NavLink>
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>}
        {record && <>
          <p className="mt-5 text-sm font-black text-violet-700">Student learning profile · {record.source} memory</p>
          <h1 className="mt-1 text-4xl font-black">{record.student.name}</h1>
          <p className="mt-2 text-slate-500">Age group {record.student.ageGroup} · {record.progress.topics.length} topics explored · {record.progress.activities.length} activities</p>
          <section className="mt-6 grid gap-4 sm:grid-cols-3">
            {record.progress.topics.map((topic) => <div key={topic} className="rounded-2xl bg-white p-5 shadow-sm"><p className="font-black">{topic}</p><p className="mt-1 text-xs text-slate-500">Explored topic</p></div>)}
          </section>
          <section className="mt-6 rounded-[1.5rem] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black">Memory-informed learning notes</h2>
            <div className="mt-4 space-y-3">{record.results.map((memory, index) => <p key={memory.id || index} className="rounded-xl bg-violet-50 p-4 text-sm leading-6 text-slate-700">{memory.text}</p>)}</div>
          </section>
          <section className="mt-6 rounded-[1.5rem] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black">Quiz journey</h2>
            <div className="mt-3 space-y-2">{record.progress.quizResults.map((item, index) => <p key={`${item.topic}-${index}`} className="text-sm text-slate-600">{item.topic}: {item.score}/4 · practice: {item.misconceptions.join(', ') || 'none noted'}</p>)}</div>
          </section>
        </>}
      </main>
    </div>
  );
}

function TeacherDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [classes, setClasses] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [studentToAdd, setStudentToAdd] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('class-spark');
  const [newClassName, setNewClassName] = useState('');
  const [insights, setInsights] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [assignment, setAssignment] = useState({ title: '', topic: '', instructions: '', deadline: '' });
  const [resource, setResource] = useState({ title: '', description: '', url: '' });
  const refresh = () => apiFetch(`/api/teacher/dashboard?classId=${encodeURIComponent(selectedClassId)}`)
    .then((response) => response.ok ? response.json() : Promise.reject(new Error('Could not load your class.')))
    .then(setDashboard)
    .catch((requestError) => setError(requestError.message));
  useEffect(() => {
    apiFetch('/api/teacher/classes')
      .then((response) => response.json())
      .then((data) => {
        setClasses(data.classes || []);
        setAvailableStudents(data.availableStudents || []);
        if (data.classes?.length && !data.classes.some((item) => item.id === selectedClassId)) setSelectedClassId(data.classes[0].id);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    refresh();
    apiFetch('/api/reflect/teacher', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classId: selectedClassId }) })
      .then((response) => response.json()).then(setInsights).catch(() => {});
  }, [selectedClassId]);

  const createClass = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const response = await apiFetch('/api/teacher/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newClassName })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Class could not be created.');
      setNewClassName('');
      setClasses([...classes, { ...result.classroom, studentCount: 0, assignmentCount: 0 }]);
      setSelectedClassId(result.classroom.id);
      setNotice('Class created. Assign activities or share resources with it.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const addStudentToClass = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const response = await apiFetch(`/api/teacher/classes/${selectedClassId}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: studentToAdd })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Student could not be added.');
      setNotice(`${result.student.name} is now in ${classes.find((item) => item.id === selectedClassId)?.name || 'this class'}.`);
      setStudentToAdd('');
      refresh();
      const classesResponse = await apiFetch('/api/teacher/classes');
      const classData = await classesResponse.json();
      setClasses(classData.classes || []);
      setAvailableStudents(classData.availableStudents || []);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const createAssignment = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const response = await apiFetch('/api/teacher/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...assignment, classId: selectedClassId })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Assignment could not be created.');
      setAssignment({ title: '', topic: '', instructions: '', deadline: '' });
      setFormOpen(false);
      setNotice('Assignment added to your class.');
      refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const shareResource = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const response = await apiFetch(`/api/teacher/classes/${dashboard.classId}/resources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resource)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Resource could not be shared.');
      setResource({ title: '', description: '', url: '' });
      setNotice('Learning material shared with your class.');
      refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const saveFeedback = async (submissionId, feedback) => {
    setError('');
    try {
      const response = await apiFetch(`/api/teacher/submissions/${submissionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Feedback could not be saved.');
      setNotice('Feedback saved for the student.');
      refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const pendingCount = dashboard?.submissions?.filter((item) => item.status !== 'reviewed').length || 0;
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <p className="text-sm font-black text-violet-700">Tutor workspace</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-4xl font-black">{classes.find((item) => item.id === selectedClassId)?.name || dashboard?.className || 'Your class'}</h1>
          {classes.length > 1 && <select aria-label="Select class" value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} className="rounded-xl border bg-white p-2 font-bold">{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}
        </div>
        {notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 font-bold text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 font-bold text-rose-800">{error}</p>}
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          {[['Students', dashboard?.students?.length ?? 0, UsersRound], ['Assignments', dashboard?.assignments?.length ?? 0, BookOpen], ['Pending review', pendingCount, Check]].map(([label, value, Icon]) => (
            <div key={label} className="rounded-[1.5rem] border border-slate-100 bg-white p-5"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon size={21} /></span><p className="mt-3 text-3xl font-black">{value}</p><p className="text-sm font-bold text-slate-500">{label}</p></div>
          ))}
        </div>
        <form onSubmit={createClass} className="mt-5 flex flex-wrap gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <label className="sr-only" htmlFor="new-class-name">New class name</label>
          <input id="new-class-name" value={newClassName} onChange={(event) => setNewClassName(event.target.value)} minLength="2" maxLength="100" required placeholder="Create another class…" className="min-w-[220px] flex-1 rounded-xl border p-3" />
          <button className="secondary-button">＋ Create class</button>
        </form>
        {classes.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{classes.map((item) => <button key={item.id} onClick={() => setSelectedClassId(item.id)} className={`rounded-full px-4 py-2 text-sm font-bold ${item.id === selectedClassId ? 'bg-violet-600 text-white' : 'bg-white text-slate-600'}`}>{item.name} · {item.studentCount} students</button>)}</div>}
        {availableStudents.some((student) => student.classId !== selectedClassId) && <form onSubmit={addStudentToClass} className="mt-3 flex flex-wrap gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <label className="sr-only" htmlFor="student-to-add">Move a student into this class</label>
          <select id="student-to-add" required value={studentToAdd} onChange={(event) => setStudentToAdd(event.target.value)} className="min-w-[220px] flex-1 rounded-xl border p-3">
            <option value="">Add an available student…</option>
            {availableStudents.filter((student) => student.classId !== selectedClassId).map((student) => <option key={student.id} value={student.id}>{student.name} · currently {classes.find((item) => item.id === student.classId)?.name || 'another class'}</option>)}
          </select>
          <button className="secondary-button">Add to selected class</button>
        </form>}
        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_360px]">
          <section className="rounded-[1.5rem] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black">Student progress</h2><button className="secondary-button" onClick={() => setFormOpen(!formOpen)}>＋ Create assignment</button></div>
            {formOpen && <form onSubmit={createAssignment} className="mt-5 grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
              <input required maxLength="120" placeholder="Assignment title" value={assignment.title} onChange={(event) => setAssignment({ ...assignment, title: event.target.value })} className="rounded-xl border p-3" />
              <input required maxLength="120" placeholder="Topic" value={assignment.topic} onChange={(event) => setAssignment({ ...assignment, topic: event.target.value })} className="rounded-xl border p-3" />
              <textarea required maxLength="1500" placeholder="Instructions" value={assignment.instructions} onChange={(event) => setAssignment({ ...assignment, instructions: event.target.value })} className="rounded-xl border p-3 sm:col-span-2" />
              <label className="text-sm font-bold">Deadline<input required type="date" value={assignment.deadline} onChange={(event) => setAssignment({ ...assignment, deadline: event.target.value })} className="mt-1 block w-full rounded-xl border p-3" /></label>
              <button className="primary-button self-end">Assign to class <ArrowRight size={17} /></button>
            </form>}
            <div className="mt-4 divide-y">
              {(dashboard?.students || []).map((student) => {
                const progress = dashboard?.progress?.[student.id] || {};
                return <NavLink key={student.id} to={`/teacher/students/${student.id}`} className="flex items-center justify-between gap-3 py-4 hover:bg-slate-50">
                  <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 font-black text-sky-700">{student.name[0]}</span><div><p className="font-black">{student.name}</p><p className="text-xs text-slate-400">{student.ageGroup} · {(progress.topics || []).length} topics explored</p></div></div>
                  <span className="text-sm font-black text-sky-700">View learning →</span>
                </NavLink>;
              })}
            </div>
          </section>
          <aside className="rounded-[1.5rem] border border-violet-100 bg-violet-50 p-6">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Hindsight AI Insights · {insights?.source || 'loading'}</p>
            <h2 className="mt-3 text-xl font-black">A helpful next step</h2>
            <p className="mt-3 text-sm leading-6 text-slate-700">{insights?.text || 'Class insights will appear here when available.'}</p>
            <p className="mt-5 text-sm font-black text-violet-700">Common misconception</p>
            <p className="mt-1 text-sm text-slate-600">{insights?.commonMisconceptions?.join(', ') || 'Reflection vs refraction'}</p>
          </aside>
        </div>

        <section className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-[1.5rem] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black">Review submissions</h2>
            <div className="mt-4 space-y-4">
              {(dashboard?.submissions || []).map((submission) => {
                const student = dashboard.students.find((item) => item.id === submission.studentId);
                const assignmentInfo = dashboard.assignments.find((item) => item.id === submission.assignmentId);
                return <SubmissionReview key={submission.id} submission={submission} studentName={student?.name || 'Student'} assignmentTitle={assignmentInfo?.title || 'Assignment'} onSave={saveFeedback} />;
              })}
              {!dashboard?.submissions?.length && <p className="text-sm text-slate-500">No submissions yet. Students can submit work from their assignment page.</p>}
            </div>
          </div>
          <div className="rounded-[1.5rem] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black">Share learning material</h2>
            <form onSubmit={shareResource} className="mt-4 space-y-3">
              <input required maxLength="120" placeholder="Resource title" value={resource.title} onChange={(event) => setResource({ ...resource, title: event.target.value })} className="w-full rounded-xl border p-3" />
              <textarea required maxLength="500" placeholder="Short description" value={resource.description} onChange={(event) => setResource({ ...resource, description: event.target.value })} className="w-full rounded-xl border p-3" />
              <input type="url" maxLength="500" placeholder="Optional link" value={resource.url} onChange={(event) => setResource({ ...resource, url: event.target.value })} className="w-full rounded-xl border p-3" />
              <button className="secondary-button">Share with class</button>
            </form>
            <div className="mt-4 space-y-2">{(dashboard?.resources || []).map((item) => <p key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm"><strong>{item.title}</strong> · {item.description}</p>)}</div>
          </div>
        </section>
      </main>
    </div>
  );
}

function SubmissionReview({ submission, studentName, assignmentTitle, onSave }) {
  const [feedback, setFeedback] = useState(submission.feedback || '');
  return <article className="rounded-xl border border-slate-100 p-4">
    <p className="font-black">{studentName} · {assignmentTitle}</p>
    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{submission.text}</p>
    <label className="mt-3 block text-sm font-bold">Feedback<textarea rows="2" maxLength="1500" value={feedback} onChange={(event) => setFeedback(event.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
    <button className="mt-2 rounded-lg bg-violet-100 px-3 py-2 text-sm font-black text-violet-800" onClick={() => onSave(submission.id, feedback)}>Save feedback</button>
  </article>;
}

function ParentDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [report, setReport] = useState(null);
  useEffect(() => {
    apiFetch('/api/parent/dashboard')
      .then((response) => response.json()).then(setDashboard).catch(() => {});
    apiFetch('/api/reflect/parent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then((response) => response.json()).then(setReport).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fcf9]">
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <p className="text-sm font-black text-emerald-700">Parent view · {report?.source || 'loading'}</p>
        <h1 className="mt-1 text-4xl font-black">{dashboard?.child?.name || 'Your child'}’s learning journey</h1>
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          {[['Topics explored', dashboard?.progress?.topics?.length ?? 2, Compass], ['Activities completed', dashboard?.progress?.activities?.length ?? 1, Check], ['Quizzes finished', dashboard?.progress?.quizResults?.length ?? 1, BookOpen]].map(([label, value, Icon]) => (
            <div key={label} className="rounded-[1.5rem] border border-emerald-100 bg-white p-5"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-calm-100 text-calm-500"><Icon size={21} /></span><p className="mt-3 text-3xl font-black">{value}</p><p className="text-sm font-bold text-slate-500">{label}</p></div>
          ))}
        </div>
        <section className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="rounded-[1.5rem] bg-white p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-600">Weekly learning report</p>
            <h2 className="mt-2 text-2xl font-black">Growing curiosity and confidence</h2>
            <p className="mt-4 leading-7 text-slate-600">{report?.text || 'Aarav explored light and rainbows this week and is gaining confidence. He is practising the difference between reflection and refraction.'}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {(report?.topicsLearned || ['Rainbow formation', 'Moon phases']).map((topic) => <div key={topic} className="rounded-xl bg-emerald-50 p-3 text-sm font-black text-emerald-800">{topic}</div>)}
            </div>
          </div>
          <aside className="rounded-[1.5rem] border border-amber-100 bg-amber-50 p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sunrise-100 text-sunrise-500"><Lightbulb size={21} /></span>
            <p className="mt-3 font-black text-amber-800">Try together offline</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">{report?.suggestedActivity || 'Make a rainbow in sunlight with a glass of water and white paper.'}</p>
          </aside>
        </section>
        <section className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-[1.5rem] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black">Class assignments</h2>
            <div className="mt-3 space-y-3">{(dashboard?.assignments || []).map((assignment) => {
              const submission = dashboard?.submissions?.find((item) => item.assignmentId === assignment.id);
              return <article key={assignment.id} className="rounded-xl bg-slate-50 p-4"><p className="font-black">{assignment.title}</p><p className="mt-1 text-sm text-slate-600">{assignment.topic} · due {assignment.deadline}</p><p className="mt-2 text-xs font-bold text-emerald-700">{submission ? `Submitted · ${submission.status}` : 'Not submitted yet'}</p></article>;
            })}</div>
          </div>
          <div className="rounded-[1.5rem] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-black">Shared learning materials</h2>
            <div className="mt-3 space-y-3">{(dashboard?.resources || []).map((resource) => <article key={resource.id} className="rounded-xl bg-violet-50 p-4"><p className="font-black">{resource.title}</p><p className="mt-1 text-sm text-slate-600">{resource.description}</p></article>)}</div>
          </div>
        </section>
      </main>
    </div>
  );
}

function ProtectedStudent({ children }) {
  return <RequireRole role="student">{children}</RequireRole>;
}

function ProtectedRole({ role, children }) {
  return <RequireRole role={role}>{children}</RequireRole>;
}

function RequireRole({ role, roles, children }) {
  const allowedRoles = roles || [role];
  const [authorized, setAuthorized] = useState(null);

  useEffect(() => {
    let active = true;
    apiFetch('/api/me')
      .then(async (response) => {
        if (!response.ok) return null;
        const data = await response.json();
        return data.user;
      })
      .then((user) => {
        if (active) setAuthorized(allowedRoles.includes(user?.role));
      })
      .catch(() => {
        if (active) setAuthorized(false);
      });
    return () => { active = false; };
  }, [allowedRoles.join(':')]);

  if (authorized === null) return <div className="p-8 text-center font-bold text-slate-500">Checking your secure session…</div>;
  return authorized ? children : <Navigate to="/login" replace />;
}

function RequireSession({ children }) {
  return <RequireRole roles={['student', 'tutor', 'parent']}>{children}</RequireRole>;
}

function SessionExpiryHandler() {
  const navigate = useNavigate();
  useEffect(() => {
    const handleUnauthorized = () => navigate('/login', { replace: true });
    window.addEventListener('curiousmind:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('curiousmind:unauthorized', handleUnauthorized);
  }, [navigate]);
  return null;
}

export default function App() {
  const [health, setHealth] = useState(null);
  const isStaticPreview = import.meta.env.BASE_URL !== '/';
  useEffect(() => {
    if (isStaticPreview) return;
    fetch('/api/health').then((response) => response.json()).then(setHealth).catch(() => setHealth({ status: 'degraded' }));
  }, [isStaticPreview]);

  return (
    <MotionConfig reducedMotion="user">
      <AppRouter>
        <SessionExpiryHandler />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<InfoPage kind="about" />} />
          <Route path="/features" element={<InfoPage kind="features" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/student" element={<ProtectedStudent><StudentDashboard /></ProtectedStudent>} />
          <Route path="/topics" element={<RequireSession><TopicsPage /></RequireSession>} />
          <Route path="/topics/:topicId" element={<RequireSession><TopicDetail /></RequireSession>} />
          <Route path="/explore" element={<RequireSession><Explore /></RequireSession>} />
          <Route path="/explore/rainbow" element={<RequireSession><RainbowLesson /></RequireSession>} />
          <Route path="/memory" element={<ProtectedStudent><MemoryPage /></ProtectedStudent>} />
          <Route path="/assignments" element={<ProtectedStudent><StudentAssignments /></ProtectedStudent>} />
          <Route path="/teacher/students/:studentId" element={<ProtectedRole role="tutor"><TeacherStudentPage /></ProtectedRole>} />
          <Route path="/teacher" element={<ProtectedRole role="tutor"><TeacherDashboard /></ProtectedRole>} />
          <Route path="/parent" element={<ProtectedRole role="parent"><ParentDashboard /></ProtectedRole>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {(isStaticPreview || (health && health.status !== 'ok')) && (
          <div className="fixed bottom-3 right-3 z-50 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
            {isStaticPreview ? 'Frontend preview · backend not deployed yet' : 'Demo mode · live services unavailable'}
          </div>
        )}
      </AppRouter>
    </MotionConfig>
  );
}
