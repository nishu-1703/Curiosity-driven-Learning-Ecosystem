import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { HindsightClient } from '@vectorize-io/hindsight-client';
import { createAuthStore } from '../src/auth-store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.resolve(__dirname, '../data/demo.json');
const authFile = path.resolve(process.env.AUTH_DB_PATH || path.resolve(__dirname, '../data/auth.sqlite'));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const data = {
  students: [
    { id: 'student-aarav', name: 'Aarav', age: 12, ageGroup: '10-13', classId: 'class-spark' },
    { id: 'student-meera', name: 'Meera', age: 16, ageGroup: '14-18', classId: 'class-spark' },
    { id: 'student-isha', name: 'Isha', age: 11, ageGroup: '10-13', classId: 'class-spark' },
    { id: 'student-vihaan', name: 'Vihaan', age: 14, ageGroup: '14-18', classId: 'class-spark' },
    { id: 'student-anaya', name: 'Anaya', age: 13, ageGroup: '10-13', classId: 'class-spark' },
    { id: 'student-ryan', name: 'Ryan', age: 16, ageGroup: '14-18', classId: 'class-spark' }
  ],
  teacher: { id: 'teacher-kiran', name: 'Kiran', classIds: ['class-spark'] },
  parent: { id: 'parent-neha', name: 'Neha', childId: 'student-aarav', childIds: ['student-aarav', 'student-meera'] },
  classes: [{ id: 'class-spark', name: 'Spark Class', teacherId: 'teacher-kiran' }],
  assignments: [
    { id: 'assignment-rainbow', classId: 'class-spark', title: 'Rainbow investigation', topic: 'Rainbow formation', instructions: 'Observe light in water and submit one example from home.', deadline: '2026-12-21' },
    { id: 'assignment-moon', classId: 'class-spark', title: 'Moon journal', topic: 'Moon phases', instructions: 'Sketch the Moon and describe what you notice over three evenings.', deadline: '2026-12-24' }
  ],
  submissions: [
    { id: 'submission-student-aarav-assignment-moon', assignmentId: 'assignment-moon', studentId: 'student-aarav', text: 'I noticed the Moon looked like a curved slice on the first night and brighter on the next night.', submittedAt: '2026-12-16T10:00:00Z', status: 'submitted', feedback: '' },
    { id: 'submission-student-meera-assignment-rainbow', assignmentId: 'assignment-rainbow', studentId: 'student-meera', text: 'Sunlight refracts as it enters a water droplet, disperses, reflects internally and refracts again as it exits.', submittedAt: '2026-12-16T11:00:00Z', status: 'reviewed', feedback: 'Clear explanation. Add a labelled diagram showing how the colours separate.' }
  ],
  progress: {
    'student-aarav': {
      topics: ['Rainbow formation', 'Moon phases'],
      activities: [{ activity: 'Moon shadow sketch', topic: 'Moon phases', date: '2026-12-14T10:00:00Z' }],
      quizResults: [{ topic: 'Rainbow formation', score: 2, misconceptions: ['reflection vs refraction'], date: '2026-12-16T10:00:00Z' }],
      assignmentsSubmitted: 1
    },
    'student-meera': {
      topics: ['Magnets', 'Moon phases'],
      activities: [{ activity: 'Magnet field sketch', topic: 'Magnets', date: '2026-12-15T10:00:00Z' }],
      quizResults: [{ topic: 'Magnets', score: 4, misconceptions: [], date: '2026-12-16T10:00:00Z' }]
    }
  },
  cache: {
    teacher: {
      'class-spark': {
        text: 'Aarav would benefit from revisiting reflection versus refraction. The class connects light and colour best through hands-on observations. Suggested next topic: Moon phases.',
        studentsNeedingSupport: ['Aarav: reflection and refraction'],
        commonMisconceptions: ['Reflection vs refraction'],
        suggestedTopics: ['Light and colour', 'Moon phases']
      }
    },
    parent: {
      'student-aarav': {
        text: 'Aarav explored light and rainbows this week and is gaining confidence. He is practising the difference between reflection and refraction. A gentle offline rainbow activity is a good next step.',
        topicsLearned: ['Rainbow formation', 'Moon phases'],
        activitiesCompleted: ['Moon shadow sketch'],
        assignmentsSubmitted: 1,
        participation: 'Curious and consistent',
        progress: 'Growing understanding',
        suggestedActivity: 'Make a rainbow in sunlight with a glass of water and white paper.'
      }
    }
  }
};

fs.mkdirSync(path.dirname(dataFile), { recursive: true });
fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
fs.mkdirSync(path.dirname(authFile), { recursive: true });
const authStore = createAuthStore(authFile);
authStore.seedDemoAccounts(data);
authStore.close();

const hindsightUrl = process.env.HINDSIGHT_BASE_URL;
const hindsightKey = process.env.HINDSIGHT_API_KEY;
let retained = 0;

if (hindsightUrl) {
  const options = { baseUrl: hindsightUrl };
  if (hindsightKey) options.apiKey = hindsightKey;
  const client = new HindsightClient(options);

  const aaravMemories = [
    'Aarav (age 12) asked: How does a rainbow form? on 2026-12-10.',
    'Aarav explored Moon phases and enjoyed the visual lesson on 2026-12-11.',
    'Aarav is curious about light and space.',
    'Aarav scored 2/4 on the rainbow quiz and confused reflection with refraction.',
    'Aarav completed a glass-of-water rainbow activity.',
    'Aarav asked why the Moon changes shape.',
    'Aarav scored 3/4 on a Moon phases quiz.',
    'Aarav confused the Moon orbit with Earth orbit once.',
    'Aarav prefers short story-based explanations.',
    'Aarav enjoyed Ray the sunbeam as a learning character.',
    'Aarav explored magnets and asked whether every metal is magnetic.',
    'Aarav was consistent with learning activities across the past two weeks.'
  ];
  const meeraMemories = [
    'Meera (age 16) explored magnets and magnetic fields.',
    'Meera prefers structured and detailed explanations.',
    'Meera scored 4/4 on a magnets quiz.',
    'Meera asked how aeroplanes stay in the air.',
    'Meera completed a diagram-based activity.',
    'Meera explored Moon phases and understood eclipse distinctions.',
    'Meera connected physics concepts to real-world observations.',
    'Meera is curious about engineering and astronomy.',
    'Meera is strong at multi-step explanations.',
    'Meera submitted an assignment on magnetic poles.'
  ];

  for (const [student, memories] of [
    ['aarav', aaravMemories],
    ['meera', meeraMemories]
  ]) {
    const bankId = `student-${student === 'aarav' ? 'aarav' : 'meera'}`;
    try {
      await client.createBank(bankId, {
        reflectMission: 'Help a child learn safely, encouragingly and in plain language. Never rank or shame.',
        retainMission: 'Retain learning interests, questions, explored topics, quiz results, misconceptions and completed activities.',
        enableObservations: true
      });
      for (let index = 0; index < memories.length; index++) {
        await client.retain(bankId, memories[index], {
          context: 'CuriousMind seeded learning history',
          metadata: { studentId: bankId, source: 'seed', index: String(index) },
          tags: [`student:student-${student}`, 'seed', student === 'aarav' ? 'topic:light' : 'topic:science'],
          documentId: `seed-${student}-${index}`
        });
        retained++;
      }
    } catch (error) {
      console.warn(`Hindsight seed skipped for ${bankId}: ${error.message}`);
    }
  }

  try {
    await client.createBank('class-class-spark', {
      reflectMission: 'Support a teacher with encouraging, constructive class insights. Never rank or shame students.',
      retainMission: 'Track class-wide curiosity themes and misconceptions for teacher planning.',
      enableObservations: true
    });
    await client.retain('class-class-spark',
      'Class Spark has recurring confusion about reflection and refraction, especially after rainbow activities.',
      { tags: ['class:class-spark', 'misconception:reflection-refraction'], documentId: 'seed-class-misconception' });
  } catch (error) {
    console.warn(`Hindsight class seed skipped: ${error.message}`);
  }
}

console.log(`Seeded demo data (${data.students.length} students, ${data.assignments.length} assignments). Hindsight memories retained: ${retained}.`);
