import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import { HindsightClient } from '@vectorize-io/hindsight-client';
import { createAuthStore, hashPassword, verifyPassword } from './auth-store.js';

dotenv.config({ path: '../.env' });
dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3001);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.resolve(__dirname, '../data/demo.json');
const topicsFile = path.resolve(__dirname, '../data/topics.json');
const authFile = path.resolve(process.env.AUTH_DB_PATH || path.resolve(__dirname, '../data/auth.sqlite'));

app.use(express.json({ limit: '1mb' }));

function readData() {
  if (!fs.existsSync(dataFile)) return { students: [], teacher: null, parent: null, classes: [], assignments: [], progress: {}, cache: {} };
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

function writeData(data) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function getTopics() {
  return JSON.parse(fs.readFileSync(topicsFile, 'utf8'));
}

fs.mkdirSync(path.dirname(authFile), { recursive: true });
const authStore = createAuthStore(authFile);
authStore.seedDemoAccounts(readData());
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is required in production.');
}
const jwtSecret = process.env.JWT_SECRET || randomBytes(32).toString('hex');
const sessionCookie = 'curiousmind_session';
const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: 12 * 60 * 60 * 1000
};

function publicUser(user) {
  const { id, name, role, age, ageGroup, experience, classId, classIds, classes, childId, childIds, subject, subjects } = user;
  return { id, name, role, age, ageGroup, experience, classId, classIds, classes, childId, childIds, subject, subjects };
}

function issueSession(response, userId) {
  const record = authStore.getById.get(userId);
  const token = jwt.sign({ version: record.token_version }, jwtSecret, { subject: userId, expiresIn: '12h' });
  response.cookie(sessionCookie, token, sessionCookieOptions);
}

function readSessionCookie(request) {
  const cookie = (request.get('cookie') || '').split(';').map((item) => item.trim())
    .find((item) => item.startsWith(`${sessionCookie}=`));
  return cookie ? cookie.slice(sessionCookie.length + 1) : '';
}

function validEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.length <= 254;
}

function validPassword(value) {
  return typeof value === 'string' && value.length >= 10 && value.length <= 128;
}

function validName(value) {
  return typeof value === 'string' && value.trim().length >= 1 && value.trim().length <= 80;
}

function createHindsight() {
  if (!process.env.HINDSIGHT_BASE_URL) return null;
  const options = { baseUrl: process.env.HINDSIGHT_BASE_URL };
  if (process.env.HINDSIGHT_API_KEY) options.apiKey = process.env.HINDSIGHT_API_KEY;
  return new HindsightClient(options);
}

function requireRole(...roles) {
  return (request, response, next) => {
    if (!request.user) return response.status(401).json({ error: 'Authentication required' });
    if (!roles.includes(request.user.role)) return response.status(403).json({ error: 'Forbidden' });
    next();
  };
}

function authenticate(request, response, next) {
  const token = readSessionCookie(request);
  if (!token) return response.status(401).json({ error: 'Authentication required' });
  try {
    const claims = jwt.verify(token, jwtSecret);
    if (typeof claims.sub !== 'string' || !Number.isInteger(claims.version) ||
      !authStore.isTokenVersionCurrent(claims.sub, claims.version)) {
      return response.status(401).json({ error: 'Invalid or expired session' });
    }
    const user = authStore.getIdentity(claims.sub);
    if (!user) return response.status(401).json({ error: 'Invalid or expired session' });
    request.user = user;
    request.sessionUserId = claims.sub;
    next();
  } catch {
    return response.status(401).json({ error: 'Invalid or expired session' });
  }
}

function canViewStudent(request, studentId) {
  const user = request.user;
  if (!user) return false;
  if (user.role === 'student') return user.id === studentId;
  if (user.role === 'parent') return user.childIds.includes(studentId);
  if (user.role === 'tutor') {
    const data = readData();
    const student = data.students.find((item) => item.id === studentId);
    return student && user.classIds.includes(student.classId);
  }
  return false;
}

function recallFallback(studentId) {
  const data = readData();
  const student = data.students.find((item) => item.id === studentId);
  if (!student) return [];
  if (studentId === 'student-aarav') {
    return [
      { text: 'Aarav is curious about light and space.', type: 'observation', context: 'learning interest' },
      { text: 'Aarav has confused reflection with refraction in past rainbow activities.', type: 'observation', context: 'misconception' },
      { text: 'Aarav explored Moon phases and enjoyed the visual explanation.', type: 'experience', context: 'topic exploration' }
    ];
  }
  if (studentId === 'student-meera') {
    return [
      { text: 'Meera prefers structured, detailed explanations.', type: 'observation', context: 'learning preference' },
      { text: 'Meera explored magnets and asked about magnetic fields.', type: 'experience', context: 'topic exploration' }
    ];
  }
  return [
    { text: `${student.name} is exploring questions about science and the world around them.`, type: 'observation', context: 'learning interest' }
  ];
}

function withTimeout(promise, ms = 7000) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);
}

app.post('/api/auth/register', async (request, response) => {
  const { role, password } = request.body || {};
  if (!['student', 'parent', 'tutor'].includes(role)) return response.status(400).json({ error: 'Choose a valid account type.' });
  if (!validPassword(password)) return response.status(400).json({ error: 'Password must be between 10 and 128 characters.' });
  const bcryptHash = await hashPassword(password);

  try {
    let result;
    if (role === 'student') {
      const { name, age: rawAge, parentEmail: rawParentEmail, classCode: rawClassCode } = request.body;
      const identifierValue = request.body.identifier;
      const identifier = typeof identifierValue === 'string' ? identifierValue.trim().toLowerCase() : '';
      const email = validEmail(identifier) ? identifier : null;
      const age = Number(rawAge);
      if (!validName(name)) return response.status(400).json({ error: 'Enter a first name up to 80 characters.' });
      if (!Number.isInteger(age) || age < 10 || age > 18) return response.status(400).json({ error: 'Student age must be from 10 to 18.' });
      if ((identifier.includes('@') && !email) || (!email && !/^[a-z0-9._-]{3,30}$/.test(identifier))) {
        return response.status(400).json({ error: 'Enter a valid email address or username (3–30 letters, numbers, dots, dashes or underscores).' });
      }
      const parentEmail = typeof rawParentEmail === 'string' && rawParentEmail.trim() ? rawParentEmail.trim().toLowerCase() : '';
      if (age < 13 && !validEmail(parentEmail)) return response.status(400).json({ error: 'A parent or guardian email is required for learners under 13.' });
      if (parentEmail && !validEmail(parentEmail)) return response.status(400).json({ error: 'Enter a valid parent or guardian email address.' });
      const classCode = typeof rawClassCode === 'string' ? rawClassCode.trim().toUpperCase() : '';

      result = authStore.db.transaction(() => {
        const account = authStore.createStudent({
          name: name.trim(),
          age,
          identifier,
          email,
          parentEmail,
          passwordHash: bcryptHash,
          classCode
        });
        const data = readData();
        data.students ||= [];
        data.students.push({
          id: account.user.id,
          name: account.user.name,
          age: account.user.age,
          ageGroup: account.user.ageGroup,
          classId: account.user.classId
        });
        data.progress ||= {};
        data.progress[account.user.id] = { topics: [], activities: [], quizResults: [], questionsAsked: [] };
        writeData(data);
        return account;
      })();
      issueSession(response, result.user.id);
      return response.status(201).json({ user: publicUser(result.user), familyCode: result.familyCode, className: result.className });
    }

    const { name } = request.body;
    const email = typeof request.body.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    if (!validName(name)) return response.status(400).json({ error: 'Enter your name (up to 80 characters).' });
    if (!validEmail(email)) return response.status(400).json({ error: 'Enter a valid email address.' });

    if (role === 'parent') {
      const familyCode = typeof request.body.familyCode === 'string' ? request.body.familyCode.trim().toUpperCase() : '';
      if (!familyCode) return response.status(400).json({ error: 'Enter your child’s Family Code to link accounts.' });
      result = authStore.createParent({ name: name.trim(), email, passwordHash: bcryptHash, familyCode });
      issueSession(response, result.user.id);
      return response.status(201).json({ user: publicUser(result.user) });
    }

    const rawSubjects = request.body.subjects;
    const subjects = Array.isArray(rawSubjects)
      ? rawSubjects
      : typeof rawSubjects === 'string'
        ? rawSubjects.split(',')
        : [];
    const normalizedSubjects = subjects.map((value) => typeof value === 'string' ? value.trim() : '').filter(Boolean);
    if (normalizedSubjects.length < 1 || normalizedSubjects.length > 8 ||
      normalizedSubjects.some((value) => value.length < 2 || value.length > 80)) {
      return response.status(400).json({ error: 'Enter between one and eight subjects, each 2–80 characters.' });
    }
    const { className } = request.body;
    if (typeof className !== 'string' || className.trim().length < 2 || className.trim().length > 100) {
      return response.status(400).json({ error: 'Enter a class name between 2 and 100 characters.' });
    }
    result = authStore.createTutor({
      name: name.trim(),
      email,
      passwordHash: bcryptHash,
      subjects: normalizedSubjects,
      className: className.trim()
    });
    const data = readData();
    data.classes ||= [];
    data.classes.push({ id: result.classId, name: result.className, teacherId: result.user.id });
    writeData(data);
    issueSession(response, result.user.id);
    return response.status(201).json({ user: publicUser(result.user), classCode: result.classCode, className: result.className });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return response.status(409).json({ error: 'That email or username is already registered.' });
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') return response.status(400).json({ error: 'The selected class is no longer available.' });
    return response.status(400).json({ error: error.message || 'Account could not be created.' });
  }
});

app.post('/api/auth/login', async (request, response) => {
  const identifier = typeof request.body?.identifier === 'string' ? request.body.identifier.trim().toLowerCase() : '';
  const password = request.body?.password;
  if (!identifier || typeof password !== 'string' || password.length > 128) {
    return response.status(400).json({ error: 'Enter your email or username and password.' });
  }
  const role = request.body?.role;
  if (!['student', 'parent', 'tutor'].includes(role)) {
    return response.status(400).json({ error: 'Choose the portal for this account.' });
  }
  const account = authStore.getByIdentifier.get(role, identifier, identifier);
  if (!account || !(await verifyPassword(password, account.password_hash))) {
    return response.status(401).json({ error: 'Email/username or password is incorrect.' });
  }
  const user = authStore.getIdentity(account.id);
  issueSession(response, account.id);
  response.json({ user: publicUser(user) });
});

app.post('/api/auth/forgot-password', (_request, response) => {
  response.json({ message: 'Password recovery is not available in this prototype. Contact your school administrator for help.' });
});

app.use('/api', (request, response, next) => {
  const isPublicHealth = request.method === 'GET' && request.path === '/health';
  const isAuthEntry = request.method === 'POST' && ['/auth/register', '/auth/login', '/auth/forgot-password'].includes(request.path);
  if (isPublicHealth || isAuthEntry) return next();
  return authenticate(request, response, next);
});

app.get('/api/me', requireRole('student', 'tutor', 'parent'), (request, response) => {
  response.json({ user: publicUser(request.user) });
});

app.get('/api/topics', requireRole('student', 'tutor', 'parent'), (_request, response) => {
  response.json({ topics: getTopics().map(({ keywords, ...topic }) => topic) });
});

app.get('/api/topics/:topicId', requireRole('student', 'tutor', 'parent'), (request, response) => {
  const topic = getTopics().find((item) => item.id === request.params.topicId);
  if (!topic) return response.status(404).json({ error: 'Topic not found' });
  response.json(topic);
});

app.post('/api/questions', requireRole('student', 'tutor', 'parent'), async (request, response) => {
  const question = request.body?.question;
  if (typeof question !== 'string' || question.trim().length < 4 || question.trim().length > 500) {
    return response.status(400).json({ error: 'Enter a question between 4 and 500 characters.' });
  }

  const user = request.user;
  const data = readData();
  const child = user.role === 'parent' ? data.students.find((student) => student.id === user.childId) : null;
  const ageGroup = user.role === 'student' ? user.ageGroup : user.role === 'parent' ? child?.ageGroup : request.body?.ageGroup;
  const safeAgeGroup = ['10-13', '14-18'].includes(ageGroup) ? ageGroup : '10-13';
  const normalized = question.toLowerCase();
  const topic = getTopics().find((item) => item.keywords.some((keyword) => normalized.includes(keyword)));
  let memoryLine;

  if (user.role === 'student') {
    const bankId = `student-${user.id.replace('student-', '')}`;
    const hindsight = createHindsight();
    try {
      const recalled = await withTimeout(hindsight.recall(bankId, question, {
        types: ['world', 'experience', 'observation'],
        preferObservations: true,
        budget: 'low',
        maxTokens: 500,
        tags: [`student:${user.id}`],
        tagsMatch: 'any'
      }), 5000);
      if (recalled.results?.[0]?.text) memoryLine = `Because you explored this before: ${recalled.results[0].text}`;
    } catch {
      memoryLine = recallFallback(user.id)[0]?.text
        ? `Because you explored this before: ${recallFallback(user.id)[0].text}`
        : undefined;
    }

    try {
      await withTimeout(hindsight.retain(bankId, `${user.name} asked: "${question.trim()}"`, {
        context: 'CuriousMind curiosity question',
        metadata: { studentId: user.id, source: 'curiosity-explorer' },
        tags: [`student:${user.id}`, ...(topic ? [`topic:${topic.id}`] : []), 'question'],
        documentId: `question-${user.id}-${Date.now()}`
      }), 5000);
    } catch {}

    data.progress ||= {};
    data.progress[user.id] ||= { topics: [], activities: [], quizResults: [] };
    data.progress[user.id].questionsAsked ||= [];
    data.progress[user.id].questionsAsked.push({ question: question.trim(), topic: topic?.title || null, date: new Date().toISOString() });
    if (topic && !data.progress[user.id].topics.includes(topic.title)) data.progress[user.id].topics.push(topic.title);
    writeData(data);
  }

  if (topic) {
    const explanation = safeAgeGroup === '14-18' ? topic.teenExplanation : topic.kidExplanation;
    return response.json({
      source: 'verified',
      topic: { id: topic.id, title: topic.title, subject: topic.subject },
      explanation,
      examples: topic.examples,
      activity: topic.activity,
      related: topic.related,
      memoryLine
    });
  }

  const fallback = {
    source: 'safe-fallback',
    warning: 'I could not confidently match that question to a verified topic yet. Please explore it with a tutor or parent.',
    explanation: 'That is a thoughtful question. I do not have a checked explanation for it right now. Ask your tutor or parent, and we can explore it together.'
  };
  if (!process.env.GROQ_API_KEY) return response.json({ ...fallback, memoryLine });

  try {
    const baseUrl = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
    const result = await withTimeout(fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        temperature: 0.3,
        max_tokens: 300,
        messages: [
          { role: 'system', content: `You are a child-safe learning helper for ages ${safeAgeGroup}. Answer only general educational questions in plain language. Do not ask for or reveal personal data, do not provide dangerous instructions, and if uncertain say so and recommend asking a trusted tutor or parent. Return JSON only with exactly one string field: explanation.` },
          { role: 'user', content: question.trim() }
        ],
        response_format: { type: 'json_object' }
      })
    }), 9000);
    if (!result.ok) throw new Error(`Groq returned HTTP ${result.status}`);
    const payload = await result.json();
    const parsed = JSON.parse(payload.choices?.[0]?.message?.content || '{}');
    if (typeof parsed.explanation !== 'string' || !parsed.explanation.trim()) throw new Error('Invalid response shape');
    return response.json({
      source: 'ai-generated',
      warning: 'AI-generated. Check this explanation with a tutor or parent.',
      explanation: parsed.explanation.trim(),
      memoryLine
    });
  } catch {
    return response.json({ ...fallback, memoryLine });
  }
});

app.post('/api/auth/logout', requireRole('student', 'tutor', 'parent'), (request, response) => {
  authStore.incrementTokenVersion(request.sessionUserId);
  response.clearCookie(sessionCookie, { ...sessionCookieOptions, maxAge: undefined });
  response.status(204).end();
});

app.post('/api/memory/retain', requireRole('student'), async (request, response) => {
  const { event, topic, score, misconceptions = [], activity } = request.body || {};
  if (typeof event !== 'string' || event.trim().length < 2 || event.length > 400) {
    return response.status(400).json({ error: 'Learning event must be between 2 and 400 characters.' });
  }
  if (topic !== undefined && (typeof topic !== 'string' || topic.length > 120)) {
    return response.status(400).json({ error: 'Topic must be a string under 120 characters.' });
  }
  if (score !== undefined && (!Number.isInteger(score) || score < 0 || score > 4)) {
    return response.status(400).json({ error: 'Quiz score must be an integer from 0 to 4.' });
  }
  if (!Array.isArray(misconceptions) || misconceptions.length > 8 || misconceptions.some((item) => typeof item !== 'string' || item.length > 120)) {
    return response.status(400).json({ error: 'Misconceptions must be a short list of strings.' });
  }
  if (activity !== undefined && (typeof activity !== 'string' || activity.length > 160)) {
    return response.status(400).json({ error: 'Activity must be a string under 160 characters.' });
  }

  const student = request.user;
  const bankId = `student-${student.id.replace('student-', '')}`;
  const tags = ['student:' + student.id, ...(topic ? [`topic:${topic}`] : []), 'learning-event'];
  const sentence = `${student.name} (age ${student.age}) ${event}${score !== undefined ? `; quiz score ${score}/4` : ''}${misconceptions.length ? `; misconceptions: ${misconceptions.join(', ')}` : ''}${activity ? `; activity: ${activity}` : ''}.`;
  const metadata = { studentId: student.id, topic: topic || 'general', source: 'curiousmind' };

  let retained = false;
  const hindsight = createHindsight();
  if (!process.env.DEMO_MODE || process.env.DEMO_MODE !== 'true') {
    try {
      if (hindsight) await withTimeout(hindsight.retain(bankId, sentence, {
        context: 'CuriousMind learning event',
        metadata,
        tags,
        documentId: `learning-${student.id}-${Date.now()}-${topic || 'general'}`
      }), 7000);
      retained = Boolean(hindsight);
    } catch (error) {
      retained = false;
    }
  } else if (hindsight) {
    try {
      await withTimeout(hindsight.retain(bankId, sentence, {
        context: 'CuriousMind learning event',
        metadata,
        tags,
        documentId: `learning-${student.id}-${Date.now()}-${topic || 'general'}`
      }), 7000);
      retained = true;
    } catch {
      retained = false;
    }
  }

  const data = readData();
  data.progress ||= {};
  data.progress[student.id] ||= { topics: [], activities: [], quizResults: [] };
  if (topic && !data.progress[student.id].topics.includes(topic)) data.progress[student.id].topics.push(topic);
  if (activity) data.progress[student.id].activities.push({ activity, topic, date: new Date().toISOString() });
  if (score !== undefined) data.progress[student.id].quizResults.push({ topic, score, misconceptions, date: new Date().toISOString() });
  writeData(data);

  response.json({ retained, bankId, memory: sentence, source: retained ? 'live' : 'cached-fallback' });
});

app.post('/api/memory/recall', requireRole('student'), async (request, response) => {
  const { studentId = request.user.id, query = 'learning interests, misconceptions and recently explored topics' } = request.body || {};
  if (studentId !== request.user.id) return response.status(403).json({ error: 'Forbidden' });
  const bankId = `student-${studentId.replace('student-', '')}`;
  const hindsight = createHindsight();

  try {
    if (!hindsight) throw new Error('Hindsight unavailable');
    const recalled = await withTimeout(hindsight.recall(bankId, query, {
      types: ['world', 'experience', 'observation'],
      preferObservations: true,
      budget: 'mid',
      maxTokens: 1400,
      tags: [`student:${studentId}`],
      tagsMatch: 'any'
    }), 7000);
    const results = recalled.results || [];
    return response.json({
      bankId,
      source: 'live',
      results,
      memoryLine: results[0]?.text ? `Because I remember: ${results[0].text}` : 'I am ready to learn what you are curious about.'
    });
  } catch {
    const results = recallFallback(studentId);
    return response.json({
      bankId,
      source: 'cached-fallback',
      results,
      memoryLine: results[0]?.text ? `Because I remember: ${results[0].text}` : 'I am ready to learn what you are curious about.'
    });
  }
});

app.get('/api/students/:studentId/memory', requireRole('student', 'tutor', 'parent'), async (request, response) => {
  const { studentId } = request.params;
  if (!canViewStudent(request, studentId)) return response.status(403).json({ error: 'Forbidden' });
  const data = readData();
  const student = data.students.find((item) => item.id === studentId);
  const bankId = `student-${studentId.replace('student-', '')}`;
  const hindsight = createHindsight();
  let results = recallFallback(studentId);
  let source = 'cached-fallback';

  try {
    if (hindsight) {
      const recalled = await withTimeout(hindsight.recall(bankId, 'topics explored, questions asked, curiosities, misconceptions and progress', {
        types: ['world', 'experience', 'observation'],
        preferObservations: true,
        budget: 'mid',
        maxTokens: 1800,
        tags: [`student:${studentId}`],
        tagsMatch: 'any'
      }), 7000);
      if (recalled.results?.length) {
        results = recalled.results;
        source = 'live';
      }
    }
  } catch {}

  response.json({ student, bankId, source, results, progress: data.progress?.[studentId] || { topics: [], activities: [], quizResults: [] } });
});

app.post('/api/reflect/teacher', requireRole('tutor'), async (request, response) => {
  const data = readData();
  const classId = request.body?.classId || request.user.classIds[0];
  if (!request.user.classIds.includes(classId)) return response.status(403).json({ error: 'Forbidden' });
  const bankId = `class-${classId}`;
  const cached = data.cache?.teacher?.[classId];
  const hindsight = createHindsight();

  if (process.env.DEMO_MODE === 'true' && cached) {
    return response.json({ source: 'cached', bankId, ...cached });
  }
  try {
    if (!hindsight) throw new Error('Hindsight unavailable');
    const reflected = await withTimeout(hindsight.reflect(bankId,
      'Summarise who may need support, common misconceptions across the class, and one encouraging suggested next topic for each need. Never rank or shame students.',
      { budget: 'mid', context: 'A tutor reviewing a primary or secondary school class', tags: [`class:${classId}`], tagsMatch: 'any', includeFacts: true }), 9000);
    return response.json({ source: 'live', bankId, text: reflected.text, basedOn: reflected.basedOn });
  } catch {
    return response.json({ source: 'cached-fallback', bankId, ...(cached || {
      text: 'Aarav would benefit from revisiting reflection versus refraction. The class is strongest when topics connect light, colour and everyday observations. Next, try a short hands-on rainbow activity.',
      studentsNeedingSupport: ['Aarav: reflection and refraction'],
      commonMisconceptions: ['Reflection vs refraction'],
      suggestedTopics: ['Light and colour', 'Moon phases']
    }) });
  }
});

app.post('/api/reflect/parent', requireRole('parent'), async (request, response) => {
  const data = readData();
  const childId = request.body?.childId || request.user.childId;
  if (!request.user.childIds.includes(childId)) return response.status(403).json({ error: 'Forbidden' });
  const child = data.students.find((item) => item.id === childId);
  const bankId = `student-${childId.replace('student-', '')}`;
  const cached = data.cache?.parent?.[childId];
  const hindsight = createHindsight();

  if (process.env.DEMO_MODE === 'true' && cached) {
    return response.json({ source: 'cached', bankId, student: child, ...cached });
  }
  try {
    if (!hindsight) throw new Error('Hindsight unavailable');
    const reflected = await withTimeout(hindsight.reflect(bankId,
      'Create a warm weekly learning report for a parent. Include topics learned, activities completed, assignments submitted, participation, learning progress and one offline activity suggestion. No ranking or marksheet language.',
      { budget: 'mid', context: 'A weekly learning report for a child and parent', tags: [`student:${childId}`], tagsMatch: 'any', includeFacts: true }), 9000);
    return response.json({ source: 'live', bankId, student: child, text: reflected.text, basedOn: reflected.basedOn });
  } catch {
    return response.json({ source: 'cached-fallback', bankId, student: child, ...(cached || {
      text: 'Aarav explored light and rainbows this week, completed a quiz and showed growing confidence. He is practising the difference between reflection and refraction. An offline rainbow activity is a gentle next step.',
      topicsLearned: ['Rainbow formation', 'Moon phases'],
      activitiesCompleted: ['Raindrop reflection activity'],
      assignmentsSubmitted: 1,
      participation: 'Curious and consistent',
      progress: 'Growing understanding',
      suggestedActivity: 'Make a rainbow in sunlight with a glass of water and white paper.'
    }) });
  }
});

app.get('/api/teacher/dashboard', requireRole('tutor'), (request, response) => {
  const data = readData();
  const classId = request.query.classId || request.user.classIds[0];
  if (!request.user.classIds.includes(classId)) return response.status(403).json({ error: 'Forbidden' });
  const students = data.students.filter((item) => item.classId === classId);
  const progress = Object.fromEntries(students
    .filter((student) => data.progress?.[student.id])
    .map((student) => [student.id, data.progress[student.id]]));
  response.json({
    classId,
    className: 'Spark Class',
    students,
    assignments: data.assignments.filter((item) => item.classId === classId),
    submissions: (data.submissions || []).filter((item) => students.some((student) => student.id === item.studentId)),
    resources: (data.resources || []).filter((item) => item.classId === classId),
    progress
  });
});

app.get('/api/teacher/classes', requireRole('tutor'), (request, response) => {
  const data = readData();
  const classes = data.classes
    .filter((item) => request.user.classIds.includes(item.id))
    .map((item) => ({
      ...item,
      classCode: authStore.db.prepare('SELECT class_code FROM classes WHERE id = ?').get(item.id)?.class_code,
      studentCount: data.students.filter((student) => student.classId === item.id).length,
      assignmentCount: data.assignments.filter((assignment) => assignment.classId === item.id).length
    }));
  const availableStudents = data.students.filter((student) => request.user.classIds.includes(student.classId));
  response.json({ classes, availableStudents });
});

app.post('/api/teacher/classes', requireRole('tutor'), (request, response) => {
  const name = request.body?.name;
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    return response.status(400).json({ error: 'Class name must be between 2 and 100 characters.' });
  }
  const data = readData();
  const classroom = authStore.createClassForTutor({ ownerId: request.user.id, name: name.trim() });
  const publicClassroom = {
    id: classroom.id,
    name: classroom.name,
    teacherId: request.user.id
  };
  data.classes.push(publicClassroom);
  writeData(data);
  response.status(201).json({ classroom: { ...publicClassroom, classCode: classroom.classCode } });
});

app.post('/api/teacher/classes/:classId/students', requireRole('tutor'), (request, response) => {
  const classId = request.params.classId;
  const studentId = request.body?.studentId;
  if (!request.user.classIds.includes(classId)) return response.status(403).json({ error: 'Forbidden' });
  const data = readData();
  const student = data.students.find((item) => item.id === studentId);
  if (!student || !request.user.classIds.includes(student.classId)) return response.status(404).json({ error: 'Student not found in your classes' });
  if (!authStore.assignStudentToClass(student.id, classId)) return response.status(404).json({ error: 'Student account is not available.' });
  student.classId = classId;
  writeData(data);
  response.json({ student });
});

app.get('/api/student/assignments', requireRole('student'), (request, response) => {
  const data = readData();
  const assignments = data.assignments.filter((assignment) => assignment.classId === request.user.classId);
  const submissions = (data.submissions || []).filter((item) => item.studentId === request.user.id);
  response.json({ assignments, submissions });
});

app.post('/api/student/classes/join', requireRole('student'), (request, response) => {
  const classCode = typeof request.body?.classCode === 'string' ? request.body.classCode.trim().toUpperCase() : '';
  if (!classCode || classCode.length > 32) return response.status(400).json({ error: 'Enter a valid Class Code.' });
  try {
    const classroom = authStore.joinStudentClass(request.user.id, classCode);
    const data = readData();
    const student = data.students.find((item) => item.id === request.user.id);
    if (!student) return response.status(404).json({ error: 'Student profile not found.' });
    student.classId = classroom.id;
    writeData(data);
    return response.json({ classroom, user: publicUser(authStore.getIdentity(request.user.id)) });
  } catch (error) {
    return response.status(400).json({ error: error.message || 'Class could not be joined.' });
  }
});

app.get('/api/student/dashboard', requireRole('student'), (request, response) => {
  const data = readData();
  const student = data.students.find((item) => item.id === request.user.id);
  const progress = data.progress?.[request.user.id] || { topics: [], activities: [], quizResults: [] };
  const assignments = data.assignments.filter((item) => item.classId === request.user.classId);
  const resources = (data.resources || []).filter((item) => item.classId === request.user.classId);
  response.json({ student, progress, assignments, resources });
});

app.post('/api/student/assignments/:assignmentId/submissions', requireRole('student'), (request, response) => {
  const text = request.body?.text;
  if (typeof text !== 'string' || text.trim().length < 8 || text.trim().length > 3000) {
    return response.status(400).json({ error: 'Submission must be between 8 and 3000 characters.' });
  }
  const data = readData();
  const assignment = data.assignments.find((item) =>
    item.id === request.params.assignmentId && item.classId === request.user.classId);
  if (!assignment) return response.status(404).json({ error: 'Assignment not found' });

  data.submissions ||= [];
  const existing = data.submissions.find((item) =>
    item.assignmentId === assignment.id && item.studentId === request.user.id);
  const submission = {
    id: existing?.id || `submission-${request.user.id}-${assignment.id}`,
    assignmentId: assignment.id,
    studentId: request.user.id,
    text: text.trim(),
    submittedAt: new Date().toISOString(),
    status: 'submitted',
    feedback: existing?.feedback || ''
  };
  if (existing) Object.assign(existing, submission);
  else data.submissions.push(submission);
  data.progress ||= {};
  data.progress[request.user.id] ||= { topics: [], activities: [], quizResults: [] };
  data.progress[request.user.id].assignmentsSubmitted =
    (data.progress[request.user.id].assignmentsSubmitted || 0) + (existing ? 0 : 1);
  writeData(data);
  const hindsight = createHindsight();
  if (hindsight) {
    const bankId = `student-${request.user.id.replace('student-', '')}`;
    withTimeout(hindsight.retain(bankId, `${request.user.name} submitted the ${assignment.title} assignment about ${assignment.topic}.`, {
      context: 'CuriousMind assignment submission',
      metadata: { studentId: request.user.id, assignmentId: assignment.id },
      tags: [`student:${request.user.id}`, `topic:${assignment.topic}`, 'assignment'],
      documentId: `submission-${request.user.id}-${assignment.id}`
    }), 5000).catch(() => {});
  }
  response.status(201).json({ submission });
});

app.post('/api/teacher/assignments', requireRole('tutor'), (request, response) => {
  const { title, topic, instructions, deadline, classId } = request.body || {};
  const targetClass = classId || request.user.classIds[0];
  if (!request.user.classIds.includes(targetClass)) return response.status(403).json({ error: 'Forbidden' });
  if (![title, topic, instructions, deadline].every((value) => typeof value === 'string' && value.trim())) {
    return response.status(400).json({ error: 'Title, topic, instructions and deadline are required.' });
  }
  if (title.length > 120 || topic.length > 120 || instructions.length > 1500) {
    return response.status(400).json({ error: 'Assignment fields exceed the allowed length.' });
  }
  const parsedDeadline = Date.parse(`${deadline}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || Number.isNaN(parsedDeadline) || new Date(parsedDeadline).toISOString().slice(0, 10) !== deadline) {
    return response.status(400).json({ error: 'Deadline must be a valid calendar date.' });
  }
  const data = readData();
  const assignment = {
    id: `assignment-${randomBytes(8).toString('hex')}`,
    classId: targetClass,
    title: title.trim(),
    topic: topic.trim(),
    instructions: instructions.trim(),
    deadline
  };
  data.assignments.push(assignment);
  writeData(data);
  response.status(201).json({ assignment });
});

app.patch('/api/teacher/submissions/:submissionId', requireRole('tutor'), (request, response) => {
  const feedback = request.body?.feedback;
  if (typeof feedback !== 'string' || !feedback.trim() || feedback.length > 1500) {
    return response.status(400).json({ error: 'Feedback must be between 1 and 1500 characters.' });
  }
  const data = readData();
  const submission = (data.submissions || []).find((item) => item.id === request.params.submissionId);
  if (!submission) return response.status(404).json({ error: 'Submission not found' });
  const assignment = data.assignments.find((item) => item.id === submission.assignmentId);
  if (!assignment || !request.user.classIds.includes(assignment.classId)) return response.status(403).json({ error: 'Forbidden' });

  submission.feedback = feedback.trim();
  submission.status = 'reviewed';
  submission.reviewedAt = new Date().toISOString();
  writeData(data);
  response.json({ submission });
});

app.post('/api/teacher/classes/:classId/resources', requireRole('tutor'), (request, response) => {
  const { title, description, url } = request.body || {};
  if (!request.user.classIds.includes(request.params.classId)) return response.status(403).json({ error: 'Forbidden' });
  if (typeof title !== 'string' || !title.trim() || title.length > 120 || typeof description !== 'string' || !description.trim() || description.length > 500) {
    return response.status(400).json({ error: 'Resource title and description are required.' });
  }
  let safeUrl = '';
  if (typeof url === 'string' && url.trim()) {
    try {
      const parsed = new URL(url.trim());
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Unsupported protocol');
      safeUrl = parsed.toString();
    } catch {
      return response.status(400).json({ error: 'Resource link must be a valid http or https URL.' });
    }
  }
  const data = readData();
  data.resources ||= [];
  const resource = {
    id: `resource-${randomBytes(8).toString('hex')}`,
    classId: request.params.classId,
    title: title.trim().slice(0, 120),
    description: description.trim().slice(0, 500),
    url: safeUrl.slice(0, 500),
    createdAt: new Date().toISOString()
  };
  data.resources.push(resource);
  writeData(data);
  response.status(201).json({ resource });
});

app.get('/api/parent/dashboard', requireRole('parent'), (request, response) => {
  const data = readData();
  const children = authStore.getLinkedChildren(request.user.id);
  const childId = request.query.childId || request.user.childId;
  if (!request.user.childIds.includes(childId)) return response.status(403).json({ error: 'Forbidden' });
  const child = data.students.find((item) => item.id === childId);
  response.json({
    child,
    children,
    progress: data.progress?.[childId] || { topics: [], activities: [], quizResults: [] },
    assignments: data.assignments.filter((item) => item.classId === child.classId),
    submissions: (data.submissions || []).filter((item) => item.studentId === childId),
    resources: (data.resources || []).filter((item) => item.classId === child.classId)
  });
});

app.get('/api/parent/children', requireRole('parent'), (request, response) => {
  response.json({ children: authStore.getLinkedChildren(request.user.id) });
});

app.post('/api/parent/children', requireRole('parent'), (request, response) => {
  const familyCode = typeof request.body?.familyCode === 'string' ? request.body.familyCode.trim().toUpperCase() : '';
  if (!familyCode || familyCode.length > 32) return response.status(400).json({ error: 'Enter a valid Family Code.' });
  try {
    const result = authStore.linkChildToParent(request.user.id, familyCode);
    return response.status(result.alreadyLinked ? 200 : 201).json(result);
  } catch (error) {
    return response.status(400).json({ error: error.message || 'Child could not be linked.' });
  }
});

app.get('/api/class/resources', requireRole('student', 'parent'), (request, response) => {
  const data = readData();
  const classId = request.user.role === 'student'
    ? request.user.classId
    : data.students.find((student) => student.id === request.user.childId)?.classId;
  response.json({ resources: (data.resources || []).filter((item) => item.classId === classId) });
});

const timeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);

async function checkHindsight() {
  if (!process.env.HINDSIGHT_BASE_URL) return { status: 'down', detail: 'HINDSIGHT_BASE_URL is not configured' };

  try {
    const options = { baseUrl: process.env.HINDSIGHT_BASE_URL };
    if (process.env.HINDSIGHT_API_KEY) options.apiKey = process.env.HINDSIGHT_API_KEY;
    const client = new HindsightClient(options);
    const version = await timeout(client.getVersion(), 5000);
    return { status: 'ok', detail: version.api_version || 'connected' };
  } catch (error) {
    return { status: 'down', detail: error.message || 'Hindsight connection failed' };
  }
}

async function checkGroq() {
  if (!process.env.GROQ_API_KEY) {
    return { status: 'down', detail: 'GROQ_API_KEY is not configured' };
  }

  try {
    const baseUrl = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
    const response = await timeout(fetch(`${baseUrl}/models`, {
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }
    }), 5000);

    if (!response.ok) {
      return { status: 'down', detail: `Groq returned HTTP ${response.status}` };
    }
    return { status: 'ok', detail: 'connected' };
  } catch (error) {
    return { status: 'down', detail: error.message || 'Groq connection failed' };
  }
}

app.get('/api/health', async (_request, response) => {
  const [hindsight, groq] = await Promise.all([checkHindsight(), checkGroq()]);
  const status = hindsight.status === 'ok' && groq.status === 'ok' ? 'ok' : 'degraded';
  response.json({
    status,
    demoMode: process.env.DEMO_MODE === 'true',
    hindsight,
    groq
  });
});

const clientBuildPath = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientBuildPath));
app.get(/^(?!\/api(?:\/|$)).*/, (_request, response, next) => {
  const indexPath = path.join(clientBuildPath, 'index.html');
  if (!fs.existsSync(indexPath)) return next();
  response.sendFile(indexPath);
});

app.listen(port, () => {
  console.log(`CuriousMind server listening on http://localhost:${port}`);
});
