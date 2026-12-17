import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const baseUrl = process.env.API_BASE_URL || 'http://127.0.0.1:3001';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.resolve(__dirname, '../data/demo.json');
const authFile = path.resolve(__dirname, '../data/auth.sqlite');
const results = [];
const createdUserIds = [];
const createdClassIds = [];

async function request(pathname, { method = 'GET', cookie, headers = {}, body } = {}) {
  const requestHeaders = { ...headers };
  if (cookie) requestHeaders.Cookie = cookie;
  if (body !== undefined) requestHeaders['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  let data = null;
  if (response.status !== 204) {
    const text = await response.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: response.status, data, setCookie: response.headers.get('set-cookie') || '' };
}

async function expectStatus(name, pathname, expected, options) {
  const result = await request(pathname, options);
  if (result.status !== expected) {
    const detail = typeof result.data?.error === 'string' ? ` (${result.data.error})` : '';
    throw new Error(`${name}: expected HTTP ${expected}, received HTTP ${result.status}${detail}`);
  }
  results.push(name);
  return result;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function sessionCookie(result, label) {
  const match = /(?:^|;\s*)curiousmind_session=([^;]+)/.exec(result.setCookie);
  if (!match) throw new Error(`${label}: server did not set the session cookie`);
  assert(/httponly/i.test(result.setCookie), `${label}: session cookie is not httpOnly`);
  assert(/samesite=lax/i.test(result.setCookie), `${label}: session cookie is missing SameSite=Lax`);
  return `curiousmind_session=${match[1]}`;
}

async function login(role, identifier, password = 'CuriousMind2026!') {
  const result = await expectStatus(`${role} account signs in`, '/api/auth/login', 200, {
    method: 'POST',
    body: { role, identifier, password }
  });
  assert(!('token' in result.data), 'JWT must not be returned to frontend JavaScript');
  return { cookie: sessionCookie(result, `${role} sign-in`), user: result.data.user };
}

async function register(body) {
  const result = await expectStatus(`register ${body.role}`, '/api/auth/register', 201, {
    method: 'POST',
    body
  });
  const cookie = sessionCookie(result, `${body.role} registration`);
  createdUserIds.push(result.data.user.id);
  if (result.data.user.classId) createdClassIds.push(result.data.user.classId);
  return { ...result.data, cookie };
}

function cleanupTestAccounts() {
  if (!fs.existsSync(authFile)) return;
  const db = new Database(authFile);
  db.pragma('foreign_keys = ON');
  try {
    const clean = db.transaction(() => {
      for (const id of createdUserIds.filter((value) => value.startsWith('parent-'))) {
        db.prepare('DELETE FROM users WHERE id = ?').run(id);
      }
      for (const id of createdClassIds) db.prepare('DELETE FROM classes WHERE id = ?').run(id);
      for (const id of createdUserIds) db.prepare('DELETE FROM users WHERE id = ?').run(id);
    });
    clean();
  } finally {
    db.close();
  }

  if (!fs.existsSync(dataFile)) return;
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  data.students = (data.students || []).filter((student) => !createdUserIds.includes(student.id));
  data.classes = (data.classes || []).filter((classroom) => !createdClassIds.includes(classroom.id));
  for (const id of createdUserIds) delete data.progress?.[id];
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

try {
  await expectStatus('unauthenticated identity denied', '/api/me', 401);
  await expectStatus('legacy bearer header cannot authenticate', '/api/me', 401, {
    headers: { Authorization: 'Bearer not-a-session' }
  });
  await expectStatus('invalid session cookie rejected', '/api/me', 401, {
    cookie: 'curiousmind_session=not-a-jwt'
  });
  await expectStatus('legacy demo role endpoint removed', '/api/auth/demo', 401, {
    method: 'POST',
    body: { role: 'student' }
  });
  await expectStatus('short password rejected', '/api/auth/register', 400, {
    method: 'POST',
    body: { role: 'student', name: 'Test', age: 12, identifier: 'short-pass-user', password: 'short' }
  });
  await expectStatus('parent email required under age 13', '/api/auth/register', 400, {
    method: 'POST',
    body: { role: 'student', name: 'Test', age: 12, identifier: `minor-${Date.now()}`, password: 'CuriousMind2026!' }
  });
  await expectStatus('role mismatch rejected at login', '/api/auth/login', 401, {
    method: 'POST',
    body: { role: 'parent', identifier: 'aarav@demo', password: 'CuriousMind2026!' }
  });
  results.push('registration validation and portal matching enforced');

  const student = await login('student', 'aarav@demo');
  const studentMe = await expectStatus('student session identity accepted', '/api/me', 200, { cookie: student.cookie });
  assert(studentMe.data.user.id === 'student-aarav' && studentMe.data.user.ageGroup === '10-13', 'Student identity or age group mismatch');
  await expectStatus('student cannot read tutor dashboard', '/api/teacher/dashboard', 403, { cookie: student.cookie });
  await expectStatus('student cannot read parent dashboard', '/api/parent/dashboard', 403, { cookie: student.cookie });
  await expectStatus('student cannot read another student memory', '/api/students/student-meera/memory', 403, { cookie: student.cookie });
  await expectStatus('student can read own memory', '/api/students/student-aarav/memory', 200, { cookie: student.cookie });
  await expectStatus('student can browse verified topics', '/api/topics', 200, { cookie: student.cookie });
  await expectStatus('student can access their assignments', '/api/student/assignments', 200, { cookie: student.cookie });

  const meera = await login('student', 'meera@demo');
  const meeraIdentity = await expectStatus('older student age group accepted', '/api/me', 200, { cookie: meera.cookie });
  assert(meeraIdentity.data.user.age === 16 && meeraIdentity.data.user.experience === 'studio', 'Older student was not assigned Studio at age 16');

  const tutor = await login('tutor', 'tutor@demo');
  await expectStatus('tutor dashboard accepted', '/api/teacher/dashboard', 200, { cookie: tutor.cookie });
  const tutorClasses = await expectStatus('tutor sees owned classes and join code', '/api/teacher/classes', 200, { cookie: tutor.cookie });
  assert(tutorClasses.data.classes.some((classroom) => classroom.classCode === 'SPARK26'), 'Seeded class code is missing');
  await expectStatus('tutor cannot read parent dashboard', '/api/parent/dashboard', 403, { cookie: tutor.cookie });
  await expectStatus('tutor cannot submit as a student', '/api/student/assignments/assignment-rainbow/submissions', 403, {
    method: 'POST',
    cookie: tutor.cookie,
    body: { text: 'Not allowed to submit as a student.' }
  });

  const parent = await login('parent', 'parent@demo');
  await expectStatus('parent dashboard accepted', '/api/parent/dashboard', 200, { cookie: parent.cookie });
  await expectStatus('parent can read linked child memory', '/api/students/student-aarav/memory', 200, { cookie: parent.cookie });
  await expectStatus('parent can read second linked child memory', '/api/students/student-meera/memory', 200, { cookie: parent.cookie });
  await expectStatus('parent cannot read an unlinked child memory', '/api/students/student-isha/memory', 403, { cookie: parent.cookie });
  const demoChildren = await expectStatus('parent can list linked children', '/api/parent/children', 200, { cookie: parent.cookie });
  assert(demoChildren.data.children.length === 2, 'Demo parent is not linked to both demo children');

  const suffix = Date.now().toString(36);
  const sharedEmail = `family-${suffix}@example.test`;
  const newTutor = await register({
    role: 'tutor',
    name: 'Test Tutor',
    email: sharedEmail,
    password: 'SecureTestPass2026!',
    subjects: ['Science', 'Astronomy'],
    className: 'Test Class'
  });
  assert(newTutor.classCode?.startsWith('CLASS-'), 'Tutor registration did not return a Class Code');
  assert(newTutor.user.subjects.join(',') === 'Science,Astronomy', 'Tutor subjects were not stored');
  await expectStatus('new tutor sees its own class', `/api/teacher/dashboard?classId=${newTutor.user.classId}`, 200, { cookie: newTutor.cookie });
  await expectStatus('existing tutor cannot access another tutor class', `/api/teacher/dashboard?classId=${newTutor.user.classId}`, 403, { cookie: tutor.cookie });

  const child = await register({
    role: 'student',
    name: 'Test Learner',
    age: 12,
    identifier: `learner-${suffix}`,
    password: 'SecureTestPass2026!',
    parentEmail: sharedEmail,
    classCode: newTutor.classCode
  });
  assert(child.user.ageGroup === '10-13' && child.user.classId === newTutor.user.classId, 'Student age group or class join did not apply');
  assert(/^FAMILY-[A-F0-9]{10}$/.test(child.familyCode), 'Student registration did not return a unique Family Code');
  const testDb = new Database(authFile, { readonly: true });
  const accountRow = testDb.prepare('SELECT password_hash FROM users WHERE id = ?').get(child.user.id);
  testDb.close();
  assert(accountRow.password_hash.startsWith('$2') && accountRow.password_hash !== 'SecureTestPass2026!', 'Password was not stored as a bcrypt hash');
  results.push('student sign-up hashes password, assigns age group, family code and class');

  const linkedParent = await register({
    role: 'parent',
    name: 'Test Parent',
    email: sharedEmail,
    password: 'SecureTestPass2026!',
    familyCode: child.familyCode
  });
  const parentView = await expectStatus('parent can read newly linked child', '/api/parent/dashboard', 200, { cookie: linkedParent.cookie });
  assert(parentView.data.child.id === child.user.id, 'Parent link did not resolve to the code owner');
  await expectStatus('new tutor can read only its enrolled learner', `/api/students/${child.user.id}/memory`, 200, { cookie: newTutor.cookie });
  const sameEmailTutor = await login('tutor', sharedEmail, 'SecureTestPass2026!');
  const sameEmailParent = await login('parent', sharedEmail, 'SecureTestPass2026!');
  assert(sameEmailTutor.user.role === 'tutor' && sameEmailParent.user.role === 'parent', 'Role-specific login did not distinguish accounts sharing an email');

  const secondChild = await register({
    role: 'student',
    name: 'Test Sibling',
    age: 16,
    identifier: `sibling-${suffix}`,
    password: 'SecureTestPass2026!',
    parentEmail: sharedEmail
  });
  const joined = await expectStatus('student can join a class after sign-up', '/api/student/classes/join', 200, {
    method: 'POST',
    cookie: secondChild.cookie,
    body: { classCode: newTutor.classCode }
  });
  assert(joined.data.user.classId === newTutor.user.classId, 'Student Class Code did not link the account');
  const linkedSibling = await expectStatus('parent can link another child by Family Code', '/api/parent/children', 201, {
    method: 'POST',
    cookie: linkedParent.cookie,
    body: { familyCode: secondChild.familyCode }
  });
  assert(linkedSibling.data.child.id === secondChild.user.id, 'Second child Family Code linked the wrong account');
  const allChildren = await expectStatus('parent sees both linked children', '/api/parent/children', 200, { cookie: linkedParent.cookie });
  assert(allChildren.data.children.length === 2, 'Additional child was not added to the parent account');
  await expectStatus('parent can read second linked child memory', `/api/students/${secondChild.user.id}/memory`, 200, { cookie: linkedParent.cookie });

  await expectStatus('logout revokes the JWT session', '/api/auth/logout', 204, {
    method: 'POST',
    cookie: student.cookie
  });
  await expectStatus('revoked JWT is rejected', '/api/me', 401, { cookie: student.cookie });

  console.log(`Authentication checks passed: ${results.length}`);
  for (const result of results) console.log(`- ${result}`);
} catch (error) {
  console.error(`Authentication check failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  cleanupTestAccounts();
}
