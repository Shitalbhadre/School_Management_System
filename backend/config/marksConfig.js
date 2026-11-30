// backend/config/marksConfig.js
// Central place to define which evaluations belong to which exam type.
// Both the bulk-entry sheet and the results/summary calculations read from
// this, so adding a new evaluation type only requires editing this file.

const EXAM_TYPES = ['unit-test', 'mid-term', 'final-exam', 'quiz'];

const EVALUATIONS_BY_EXAM_TYPE = {
  'unit-test': ['Assignment', 'Notebook', 'Class Activity', 'Oral', 'Written Exam', 'Project'],
  'mid-term': ['Practical', 'Theory', 'Project', 'Oral'],
  'final-exam': ['Theory', 'Practical'],
  'quiz': ['Written Exam']
};

const ATTENDANCE_STATUSES = ['present', 'absent', 'medical', 'leave'];

// Hours after submission during which a teacher can still edit a sheet.
// After this passes, it auto-locks. (A principal-side manual unlock is a
// separate feature — not implemented here since it needs a principal
// controller/route to live in.)
const EDIT_WINDOW_HOURS = 24;

// Percentage at/above which a student passes.
const PASS_PERCENTAGE = 40;

// Configurable grade bands — edit this array to change grading, nothing
// else needs to change. Checked top-down; first matching band wins.
const GRADE_BANDS = [
  { min: 91, max: 100, grade: 'A+' },
  { min: 81, max: 90, grade: 'A' },
  { min: 71, max: 80, grade: 'B+' },
  { min: 61, max: 70, grade: 'B' },
  { min: 51, max: 60, grade: 'C' },
  { min: 40, max: 50, grade: 'D' },
  { min: 0, max: 39, grade: 'F' }
];

// Matches spec: Green >75, Blue 60-75, Orange 40-60, Red <40
const COLOR_BANDS = [
  { min: 75, max: 100, color: 'green' },
  { min: 60, max: 74.99, color: 'blue' },
  { min: 40, max: 59.99, color: 'orange' },
  { min: 0, max: 39.99, color: 'red' }
];

function getGrade(percentage) {
  const band = GRADE_BANDS.find((b) => percentage >= b.min && percentage <= b.max);
  return band ? band.grade : 'N/A';
}

function getColorBand(percentage) {
  const band = COLOR_BANDS.find((b) => percentage >= b.min && percentage <= b.max);
  return band ? band.color : 'red';
}

// Standard competition ranking: ties share a rank, the next distinct value
// skips accordingly (1, 2, 2, 4 — not 1, 2, 2, 3).
// `list` items must each have a `.percentage` field.
function assignRanks(list) {
  const sorted = [...list].sort((a, b) => b.percentage - a.percentage);
  let rank = 0;
  let seen = 0;
  let prevPercentage = null;
  return sorted.map((item) => {
    seen += 1;
    if (item.percentage !== prevPercentage) {
      rank = seen;
      prevPercentage = item.percentage;
    }
    return { ...item, rank };
  });
}

// e.g. Aug 2026 -> "2026-27" (Indian academic year runs Apr-Mar)
function getCurrentAcademicYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1-12
  if (month >= 4) {
    return `${year}-${String(year + 1).slice(2)}`;
  }
  return `${year - 1}-${String(year).slice(2)}`;
}

module.exports = {
  EXAM_TYPES,
  EVALUATIONS_BY_EXAM_TYPE,
  ATTENDANCE_STATUSES,
  EDIT_WINDOW_HOURS,
  PASS_PERCENTAGE,
  GRADE_BANDS,
  COLOR_BANDS,
  getCurrentAcademicYear,
  getGrade,
  getColorBand,
  assignRanks
};