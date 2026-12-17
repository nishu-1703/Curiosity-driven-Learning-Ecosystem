import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

const demoPassword = 'CuriousMind2026!';

function randomCode(prefix) {
  return `${prefix}-${randomBytes(5).toString('hex').toUpperCase()}`;
}

export function createAuthStore(filePath) {
  const db = new Database(filePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK (role IN ('student', 'parent', 'tutor')),
      name TEXT NOT NULL,
      identifier TEXT NOT NULL COLLATE NOCASE,
      email TEXT COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      age INTEGER,
      age_group TEXT,
      parent_email TEXT,
      family_code TEXT UNIQUE COLLATE NOCASE,
      child_id TEXT REFERENCES users(id),
      subject TEXT,
      subjects_json TEXT NOT NULL DEFAULT '[]',
      class_id TEXT,
      token_version INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  const usersTable = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (/identifier\s+TEXT\s+NOT NULL\s+UNIQUE|email\s+TEXT\s+UNIQUE/i.test(usersTable?.sql || '')) {
    db.pragma('foreign_keys = OFF');
    try {
      db.exec(`
        BEGIN IMMEDIATE;
        CREATE TABLE users_v2 (
          id TEXT PRIMARY KEY,
          role TEXT NOT NULL CHECK (role IN ('student', 'parent', 'tutor')),
          name TEXT NOT NULL,
          identifier TEXT NOT NULL COLLATE NOCASE,
          email TEXT COLLATE NOCASE,
          password_hash TEXT NOT NULL,
          age INTEGER,
          age_group TEXT,
          parent_email TEXT,
          family_code TEXT UNIQUE COLLATE NOCASE,
          child_id TEXT REFERENCES users(id),
          subject TEXT,
          subjects_json TEXT NOT NULL DEFAULT '[]',
          class_id TEXT,
          token_version INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );
        INSERT INTO users_v2 (
          id, role, name, identifier, email, password_hash, age, age_group,
          parent_email, family_code, child_id, subject, subjects_json,
          class_id, token_version, created_at
        )
        SELECT id, role, name, identifier, email, password_hash, age, age_group,
          parent_email, family_code, child_id, subject, '[]',
          class_id, token_version, created_at
        FROM users;
        DROP TABLE users;
        ALTER TABLE users_v2 RENAME TO users;
        COMMIT;
      `);
    } catch (error) {
      if (db.inTransaction) db.exec('ROLLBACK');
      throw error;
    } finally {
      db.pragma('foreign_keys = ON');
    }
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      class_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS parent_children (
      parent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      child_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (parent_id, child_id)
    );
    CREATE INDEX IF NOT EXISTS classes_owner_id ON classes(owner_id);
    CREATE INDEX IF NOT EXISTS users_class_id ON users(class_id);
    CREATE UNIQUE INDEX IF NOT EXISTS users_role_identifier ON users(role, identifier);
    CREATE UNIQUE INDEX IF NOT EXISTS users_role_email ON users(role, email) WHERE email IS NOT NULL;
    INSERT OR IGNORE INTO parent_children (parent_id, child_id)
      SELECT parent.id, child.id
      FROM users parent
      JOIN users child ON child.id = parent.child_id AND child.role = 'student'
      WHERE parent.role = 'parent';
  `);

  const getByIdentifier = db.prepare('SELECT * FROM users WHERE role = ? AND (identifier = ? COLLATE NOCASE OR email = ? COLLATE NOCASE)');
  const getById = db.prepare('SELECT * FROM users WHERE id = ?');
  const getClassByCode = db.prepare('SELECT * FROM classes WHERE class_code = ? COLLATE NOCASE');
  const getFamilyByCode = db.prepare("SELECT * FROM users WHERE role = 'student' AND family_code = ? COLLATE NOCASE");

  function getIdentity(id) {
    const user = getById.get(id);
    if (!user) return null;
    const classes = user.role === 'tutor'
      ? db.prepare('SELECT id, name, class_code AS classCode FROM classes WHERE owner_id = ? ORDER BY created_at').all(id)
      : [];
    const childIds = user.role === 'parent'
      ? db.prepare('SELECT child_id FROM parent_children WHERE parent_id = ? ORDER BY rowid').all(id).map((item) => item.child_id)
      : [];
    let subjects = [];
    try {
      subjects = JSON.parse(user.subjects_json || '[]');
    } catch {}
    if (!Array.isArray(subjects) || subjects.length === 0) {
      subjects = user.subject ? user.subject.split(',').map((item) => item.trim()).filter(Boolean) : [];
    }
    const classIds = classes.map((item) => item.id);
    return {
      id: user.id,
      name: user.name,
      role: user.role,
      age: user.age,
      ageGroup: user.age_group,
      experience: user.role === 'student' ? (user.age <= 13 ? 'explorer' : 'studio') : null,
      classId: user.class_id || classIds[0] || null,
      classIds,
      classes,
      childId: childIds[0] || user.child_id,
      childIds,
      subjects
    };
  }

  function uniqueCode(prefix, exists) {
    let value;
    do {
      value = randomCode(prefix);
    } while (exists(value));
    return value;
  }

  const seedDemoAccounts = db.transaction((data) => {
    const now = new Date().toISOString();
    const hash = bcrypt.hashSync(demoPassword, 10);
    const insertTutor = db.prepare(`
      INSERT OR IGNORE INTO users (id, role, name, identifier, email, password_hash, subject, created_at)
      VALUES (?, 'tutor', ?, ?, ?, ?, 'Science', ?)
    `);
    insertTutor.run('teacher-kiran', data.teacher?.name || 'Kiran', 'tutor@demo', 'tutor@demo', hash, now);

    const insertClass = db.prepare(`
      INSERT OR IGNORE INTO classes (id, owner_id, name, class_code, created_at)
      VALUES (?, 'teacher-kiran', ?, 'SPARK26', ?)
    `);
    for (const classroom of data.classes || []) {
      insertClass.run(classroom.id, classroom.name, now);
    }

    const insertStudent = db.prepare(`
      INSERT OR IGNORE INTO users
        (id, role, name, identifier, email, password_hash, age, age_group, family_code, class_id, created_at)
      VALUES (?, 'student', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const syncStudent = db.prepare(`
      UPDATE users SET name = ?, age = ?, age_group = ?, class_id = ?
      WHERE id = ? AND role = 'student'
    `);
    for (const student of data.students || []) {
      const email = `${student.id.replace(/^student-/, '')}@demo`;
      const code = student.id === 'student-aarav'
        ? 'FAMILY-AARAV'
        : student.id === 'student-meera'
          ? 'FAMILY-MEERA'
          : uniqueCode('FAMILY', (candidate) => Boolean(getFamilyByCode.get(candidate)));
      insertStudent.run(student.id, student.name, email, email, hash, student.age, student.ageGroup, code, student.classId, now);
      syncStudent.run(student.name, student.age, student.ageGroup, student.classId, student.id);
    }

    const parent = data.parent;
    if (parent) {
      const parentId = parent.id || 'parent-neha';
      const childIds = Array.isArray(parent.childIds) ? parent.childIds : [parent.childId].filter(Boolean);
      db.prepare(`
        INSERT OR IGNORE INTO users
          (id, role, name, identifier, email, password_hash, child_id, created_at)
        VALUES (?, 'parent', ?, 'parent@demo', 'parent@demo', ?, ?, ?)
      `).run(parentId, parent.name || 'Neha', hash, childIds[0] || null, now);
      const linkChild = db.prepare('INSERT OR IGNORE INTO parent_children (parent_id, child_id) VALUES (?, ?)');
      for (const childId of childIds) linkChild.run(parentId, childId);
    }
  });

  function createStudent({ name, age, identifier, email, parentEmail, passwordHash, classCode }) {
    const classroom = classCode ? getClassByCode.get(classCode) : null;
    if (classCode && !classroom) throw new Error('That Class Code was not found. Check it with your tutor.');
    const id = `student-${randomBytes(8).toString('hex')}`;
    const familyCode = uniqueCode('FAMILY', (code) => Boolean(getFamilyByCode.get(code)));
    const ageGroup = age <= 13 ? '10-13' : '14-18';
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO users
        (id, role, name, identifier, email, password_hash, age, age_group, parent_email, family_code, class_id, created_at)
      VALUES (?, 'student', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, identifier, email, passwordHash, age, ageGroup, parentEmail || null, familyCode, classroom?.id || null, now);
    return { user: getIdentity(id), familyCode, className: classroom?.name || null };
  }

  function createParent({ name, email, passwordHash, familyCode }) {
    const child = getFamilyByCode.get(familyCode);
    if (!child) throw new Error('That Family Code was not found. Check the code with your child.');
    if (child.parent_email && child.parent_email.toLowerCase() !== email.toLowerCase()) {
      throw new Error('Use the parent email provided when the child account was created.');
    }
    if (db.prepare('SELECT parent_id FROM parent_children WHERE child_id = ?').get(child.id)) {
      throw new Error('This child is already linked to a parent account. Ask your school to update the link.');
    }
    const id = `parent-${randomBytes(8).toString('hex')}`;
    const create = db.transaction(() => {
      db.prepare(`
        INSERT INTO users (id, role, name, identifier, email, password_hash, child_id, created_at)
        VALUES (?, 'parent', ?, ?, ?, ?, ?, ?)
      `).run(id, name, email.toLowerCase(), email.toLowerCase(), passwordHash, child.id, new Date().toISOString());
      db.prepare('INSERT INTO parent_children (parent_id, child_id) VALUES (?, ?)').run(id, child.id);
    });
    create();
    return { user: getIdentity(id) };
  }

  function linkChildToParent(parentId, familyCode) {
    const parent = getById.get(parentId);
    if (!parent || parent.role !== 'parent') throw new Error('Parent account not found.');
    const child = getFamilyByCode.get(familyCode);
    if (!child) throw new Error('That Family Code was not found. Check the code with your child.');
    if (child.parent_email && child.parent_email.toLowerCase() !== parent.email.toLowerCase()) {
      throw new Error('Use the parent email provided when the child account was created.');
    }
    const linked = db.prepare('SELECT parent_id FROM parent_children WHERE child_id = ?').get(child.id);
    if (linked && linked.parent_id !== parentId) {
      throw new Error('This child is already linked to a parent account. Ask your school to update the link.');
    }
    if (linked) return { child: { id: child.id, name: child.name, age: child.age, ageGroup: child.age_group }, alreadyLinked: true };
    const link = db.transaction(() => {
      db.prepare('INSERT INTO parent_children (parent_id, child_id) VALUES (?, ?)').run(parentId, child.id);
      db.prepare('UPDATE users SET child_id = COALESCE(child_id, ?) WHERE id = ?').run(child.id, parentId);
    });
    link();
    return { child: { id: child.id, name: child.name, age: child.age, ageGroup: child.age_group }, alreadyLinked: false };
  }

  function getLinkedChildren(parentId) {
    return db.prepare(`
      SELECT child.id, child.name, child.age, child.age_group AS ageGroup,
        child.class_id AS classId
      FROM parent_children link
      JOIN users child ON child.id = link.child_id
      WHERE link.parent_id = ?
      ORDER BY link.rowid
    `).all(parentId);
  }

  function createTutor({ name, email, passwordHash, subjects, className }) {
    const id = `tutor-${randomBytes(8).toString('hex')}`;
    const classId = `class-${randomBytes(8).toString('hex')}`;
    const classCode = uniqueCode('CLASS', (code) => Boolean(getClassByCode.get(code)));
    const now = new Date().toISOString();
    const primarySubject = subjects[0];
    const create = db.transaction(() => {
      db.prepare(`
        INSERT INTO users (id, role, name, identifier, email, password_hash, subject, subjects_json, created_at)
        VALUES (?, 'tutor', ?, ?, ?, ?, ?, ?, ?)
      `).run(id, name, email.toLowerCase(), email.toLowerCase(), passwordHash, primarySubject, JSON.stringify(subjects), now);
      db.prepare(`
        INSERT INTO classes (id, owner_id, name, class_code, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(classId, id, className, classCode, now);
    });
    create();
    return { user: getIdentity(id), classId, classCode, className };
  }

  function createClassForTutor({ ownerId, name }) {
    const id = `class-${randomBytes(8).toString('hex')}`;
    const classCode = uniqueCode('CLASS', (code) => Boolean(getClassByCode.get(code)));
    db.prepare('INSERT INTO classes (id, owner_id, name, class_code, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id, ownerId, name, classCode, new Date().toISOString());
    return { id, name, classCode };
  }

  function assignStudentToClass(studentId, classId) {
    const result = db.prepare("UPDATE users SET class_id = ? WHERE id = ? AND role = 'student'").run(classId, studentId);
    return result.changes > 0;
  }

  function joinStudentClass(studentId, classCode) {
    const classroom = getClassByCode.get(classCode);
    if (!classroom) throw new Error('That Class Code was not found. Check it with your tutor.');
    const student = getById.get(studentId);
    if (!student || student.role !== 'student') throw new Error('Student account not found.');
    if (student.class_id && student.class_id !== classroom.id) {
      throw new Error('This learner is already in a class. Ask a tutor to help update the class link.');
    }
    if (!student.class_id) {
      db.prepare('UPDATE users SET class_id = ? WHERE id = ?').run(classroom.id, studentId);
    }
    return { id: classroom.id, name: classroom.name };
  }

  function incrementTokenVersion(id) {
    db.prepare('UPDATE users SET token_version = token_version + 1 WHERE id = ?').run(id);
  }

  function isTokenVersionCurrent(id, version) {
    const row = db.prepare('SELECT token_version FROM users WHERE id = ?').get(id);
    return Boolean(row && row.token_version === version);
  }

  return {
    db,
    close: () => db.close(),
    getByIdentifier,
    getById,
    getIdentity,
    getClassByCode,
    getFamilyByCode,
    createStudent,
    createParent,
    linkChildToParent,
    getLinkedChildren,
    createTutor,
    createClassForTutor,
    assignStudentToClass,
    joinStudentClass,
    incrementTokenVersion,
    isTokenVersionCurrent,
    seedDemoAccounts
  };
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export { demoPassword };
