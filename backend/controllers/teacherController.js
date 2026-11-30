// controllers/teacherController.js
const User = require('../models/User');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Homework = require('../models/Homework');
const Marks = require('../models/Marks');
const Complaint = require('../models/Complaint');
const Notice = require('../models/Notice');
const Submission = require('../models/Submission');
const sendEmail = require('../utils/sendEmail');

   const ExcelJS = require('exceljs');
   const PDFDocument = require('pdfkit');
   const MarksHistory = require('../models/MarksHistory');
   const {
     EVALUATIONS_BY_EXAM_TYPE,
     EXAM_TYPES,
     EDIT_WINDOW_HOURS,
     PASS_PERCENTAGE,
     getCurrentAcademicYear,
     getGrade,
     getColorBand,
     assignRanks
   } = require('../config/marksConfig');



exports.getStudentProfile = async (req, res) => {
  try {
    const { studentId } = req.params;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const student = await Student.findById(studentId).select('name class rollNumber stats');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const hasAccess = await verifyClassAccess(req.user._id, student.class);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    // ── Marks: every subject, grouped the same way the parent view does,
    // but keeping every status (draft/submitted/locked) visible since this
    // is the teacher's own working screen.
    const entries = await Marks.find({ studentId, academicYear, isDeleted: false })
      .sort({ subject: 1, examType: 1, evaluation: 1 });

    const bySubject = {};
    entries.forEach((e) => {
      bySubject[e.subject] = bySubject[e.subject] || { subject: e.subject, exams: {}, obtained: 0, total: 0 };
      const subj = bySubject[e.subject];

      subj.exams[e.examType] = subj.exams[e.examType] || { evaluations: [], obtained: 0, total: 0 };
      const exam = subj.exams[e.examType];

      exam.evaluations.push({
        evaluation: e.evaluation,
        marks: e.marks,
        totalMarks: e.totalMarks,
        attendanceStatus: e.attendanceStatus,
        remark: e.remark,
        answerSheetUrl: e.answerSheetUrl,
        status: e.status
      });

      if (e.attendanceStatus === 'present') {
        exam.obtained += e.marks;
        subj.obtained += e.marks;
      }
      exam.total += e.totalMarks;
      subj.total += e.totalMarks;
    });

    Object.values(bySubject).forEach((subj) => {
      Object.values(subj.exams).forEach((exam) => {
        exam.percentage = exam.total > 0 ? Math.round((exam.obtained / exam.total) * 1000) / 10 : 0;
        exam.grade = getGrade(exam.percentage);
        exam.colorBand = getColorBand(exam.percentage);
      });
      subj.percentage = subj.total > 0 ? Math.round((subj.obtained / subj.total) * 1000) / 10 : 0;
      subj.grade = getGrade(subj.percentage);
      subj.colorBand = getColorBand(subj.percentage);
    });

    const subjects = Object.values(bySubject);
    const overallObtained = subjects.reduce((sum, s) => sum + s.obtained, 0);
    const overallTotal = subjects.reduce((sum, s) => sum + s.total, 0);
    const overallPercentage = overallTotal > 0 ? Math.round((overallObtained / overallTotal) * 1000) / 10 : 0;

    // ── Attendance: last 30 marked days for this student's class
    const classAttendance = await Attendance.find({
      classId: student.class,
      'records.studentId': studentId
    }).sort({ date: -1 }).limit(30);

    const attendanceHistory = classAttendance.map((att) => {
      const record = att.records.find((r) => r.studentId.toString() === studentId);
      return { date: att.date, status: record ? record.status : null };
    });

    res.status(200).json({
      success: true,
      data: {
        student: {
          _id: student._id,
          name: student.name,
          class: student.class,
          rollNumber: student.rollNumber,
          stats: student.stats
        },
        academicYear,
        subjects,
        overall: overallTotal > 0 ? {
          obtained: overallObtained,
          total: overallTotal,
          percentage: overallPercentage,
          grade: getGrade(overallPercentage),
          colorBand: getColorBand(overallPercentage)
        } : null,
        attendanceHistory
      }
    });
  } catch (error) {
    console.error('getStudentProfile error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};


exports.getStudentsMarksOverview = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const schoolId = req.user.schoolId;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const teacher = await User.findById(teacherId);
    const assignedClasses = getAssignedClasses(teacher);

    if (assignedClasses.length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    const students = await Student.find({
      schoolId,
      class: { $in: assignedClasses },
      isActive: true
    })
      .select('name rollNumber class')
      .sort({ class: 1, rollNumber: 1 });

    const studentIds = students.map((s) => s._id);

    const entries = await Marks.find({
      studentId: { $in: studentIds },
      academicYear,
      isDeleted: false,
      status: { $in: ['submitted', 'locked'] }
    });

    const byStudent = {};
    entries.forEach((e) => {
      const sid = e.studentId.toString();
      byStudent[sid] = byStudent[sid] || { obtained: 0, total: 0 };
      if (e.attendanceStatus === 'present') byStudent[sid].obtained += e.marks;
      byStudent[sid].total += e.totalMarks;
    });

    const overview = students.map((s) => {
      const agg = byStudent[s._id.toString()];
      const hasMarks = agg && agg.total > 0;
      const percentage = hasMarks ? Math.round((agg.obtained / agg.total) * 1000) / 10 : null;
      return {
        studentId: s._id,
        name: s.name,
        rollNumber: s.rollNumber,
        class: s.class,
        percentage,
        grade: percentage !== null ? getGrade(percentage) : null,
        colorBand: percentage !== null ? getColorBand(percentage) : null
      };
    });

    res.status(200).json({ success: true, data: overview });
  } catch (error) {
    console.error('getStudentsMarksOverview error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};


const LOW_ATTENDANCE_THRESHOLD = 50;



// ── Helper: get a teacher's assigned class names reliably ─────────────────
function getAssignedClasses(teacher) {
  return teacher?.teacherDetails?.classSubjects?.map((cs) => cs.className) || [];
}

// ── Helper: verify a teacher is actually assigned to a given class ────────
// Used by every endpoint that takes a classId, so a teacher can never
// read or write data for a class that isn't theirs.
async function verifyClassAccess(teacherUserId, classId) {
  const teacher = await User.findById(teacherUserId);
  const assignedClasses = getAssignedClasses(teacher);
  return assignedClasses.includes(classId);
}

function getTimeAgo(date) {
  const now = new Date();
  const created = new Date(date);
  const diffMs = now - created;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffMins > 0) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  return 'Just now';
}

// ── Helper: send the low-attendance alert email to every linked parent ────
// Fire-and-forget — never awaited inline in the request path, so a slow or
// failing SMTP server can't hang attendance-marking (same pattern used for
// the admin approval email).
function sendLowAttendanceAlert(student, percentage) {
  if (!student.parents || student.parents.length === 0) return;

  student.parents.forEach((parent) => {
    if (!parent?.email) return;

    sendEmail({
      email: parent.email,
      subject: `Low Attendance Alert - ${student.name}`,
      message:
`Dear ${parent.name},

This is to inform you that your child ${student.name} (Class ${student.class}) currently has an attendance of ${percentage}%, which has fallen below the school's minimum requirement of ${LOW_ATTENDANCE_THRESHOLD}%.

Please ensure regular attendance going forward. Contact the school office if you have any concerns.

Regards,
Godamgaon Vidya Vahini`
    }).catch((emailErr) => {
      console.error(`Low-attendance alert email failed for ${parent.email}:`, emailErr.message);
    });

    // SMS placeholder — plug in your SMS provider here (Twilio/MSG91/Fast2SMS)
    // sendSMS(parent.phone, `Alert: ${student.name}'s attendance is ${percentage}%, below the required ${LOW_ATTENDANCE_THRESHOLD}%. - Godamgaon Vidya Vahini`)
    //   .catch((smsErr) => console.error('Low-attendance SMS failed:', smsErr.message));
  });
}

// ============ DASHBOARD ============
exports.getDashboardStats = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const schoolId = req.user.schoolId;
    const teacher = await User.findById(teacherId);
    const assignedClasses = getAssignedClasses(teacher);

    if (!assignedClasses || assignedClasses.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          overallStats: {
            totalStudents: 0,
            presentToday: 0,
            absentToday: 0,
            attendancePercentage: 0,
            pendingHomework: 0,
            upcomingTests: 0,
            newComplaints: 0
          },
          classWiseData: [],
          todayHighlights: { attendanceMarked: false, homeworkPending: [], lowAttendanceStudents: [] },
          recentActivities: []
        }
      });
    }

    const allStudents = await Student.find({
      schoolId,
      class: { $in: assignedClasses },
      isActive: true
    }).select('name class stats');

    const totalStudents = allStudents.length;
    const today = new Date().toISOString().split('T')[0];

    const todayAttendance = await Attendance.find({
      classId: { $in: assignedClasses },
      date: today
    });

    let presentToday = 0;
    let absentToday = 0;
    const attendanceMarked = todayAttendance.length > 0;

    todayAttendance.forEach((att) => {
      presentToday += att.records.filter((r) => r.status === 'present').length;
      absentToday += att.records.filter((r) => r.status === 'absent').length;
    });

    const attendancePercentage =
      totalStudents > 0 ? Math.round((presentToday / totalStudents) * 100) : 0;

    const pendingHomework = await Homework.countDocuments({
      teacherId,
      dueDate: { $gte: new Date() }
    });

    const upcomingTests = 0;

    const newComplaints = await Complaint.countDocuments({
      teacherId,
      status: 'pending'
    });

    const classWiseData = await Promise.all(
      assignedClasses.map(async (className) => {
        const classStudents = await Student.find({ schoolId, class: className, isActive: true });

        const classAttendanceToday = await Attendance.findOne({ classId: className, date: today });

        let classPresentToday = 0;
        let classAbsentToday = 0;

        if (classAttendanceToday) {
          classPresentToday = classAttendanceToday.records.filter((r) => r.status === 'present').length;
          classAbsentToday = classAttendanceToday.records.filter((r) => r.status === 'absent').length;
        }

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const classAttendanceHistory = await Attendance.find({
          classId: className,
          date: { $gte: thirtyDaysAgo.toISOString().split('T')[0] }
        });

        let totalPresentInHistory = 0;
        let totalRecordsInHistory = 0;

        classAttendanceHistory.forEach((att) => {
          totalPresentInHistory += att.records.filter((r) => r.status === 'present').length;
          totalRecordsInHistory += att.records.length;
        });

        const avgAttendance =
          totalRecordsInHistory > 0
            ? Math.round((totalPresentInHistory / totalRecordsInHistory) * 100)
            : 0;

        return {
          className,
          totalStudents: classStudents.length,
          presentToday: classPresentToday,
          absentToday: classAbsentToday,
          avgAttendance
        };
      })
    );

    const lowAttendanceStudents = allStudents
      .filter((s) => s.stats.attendancePercentage < 75 && s.stats.attendancePercentage > 0)
      .map((s) => ({ name: s.name, class: s.class, attendancePercentage: s.stats.attendancePercentage }))
      .slice(0, 6);

    const recentActivities = [];

    if (attendanceMarked) {
      recentActivities.push({
        icon: '✅',
        title: 'Attendance Marked',
        description: `Marked attendance for ${todayAttendance.length} class(es)`,
        time: 'Today'
      });
    }

    const recentHomework = await Homework.find({ teacherId }).sort({ createdAt: -1 }).limit(1);

    if (recentHomework.length > 0) {
      const hw = recentHomework[0];
      recentActivities.push({
        icon: '📘',
        title: 'Homework Assigned',
        description: `${hw.subject} - ${hw.title}`,
        time: getTimeAgo(hw.createdAt)
      });
    }

    res.status(200).json({
      success: true,
      data: {
        overallStats: {
          totalStudents,
          presentToday,
          absentToday,
          attendancePercentage,
          pendingHomework,
          upcomingTests,
          newComplaints
        },
        classWiseData,
        todayHighlights: { attendanceMarked, homeworkPending: [], lowAttendanceStudents },
        recentActivities
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ STUDENTS ============
exports.getTeacherStudents = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const schoolId = req.user.schoolId;
    const teacher = await User.findById(teacherId);
    const assignedClasses = getAssignedClasses(teacher);

    if (assignedClasses.length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    const students = await Student.find({
      schoolId,
      class: { $in: assignedClasses },
      isActive: true
    })
      .populate('parents', 'name phone email')
      .sort({ class: 1, rollNumber: 1 });

    res.status(200).json({ success: true, data: students });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStudentsByClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const schoolId = req.user.schoolId;

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const students = await Student.find({ schoolId, class: classId, isActive: true })
      .populate('parents', 'name phone email')
      .sort({ rollNumber: 1 });

    res.status(200).json({ success: true, data: students });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ ATTENDANCE ============
// Purpose: powers Attendance.jsx — mark daily present/absent per class,
// and view attendance history. Every endpoint below now verifies the
// teacher is actually assigned to the classId before touching any data.

exports.markAttendance = async (req, res) => {
  try {
    const { classId, date, records } = req.body;
    const teacherId = req.user._id;

    const hasAccess = await verifyClassAccess(teacherId, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    let attendance = await Attendance.findOne({ classId, date });

    if (attendance) {
      attendance.records = records;
      attendance.markedBy = teacherId;
      await attendance.save();
    } else {
      attendance = await Attendance.create({ classId, date, records, markedBy: teacherId });
    }

    // ── Keep each Student's own stats in sync, and fire low-attendance
    // alerts to parents when a student newly crosses below the threshold ──
    for (const record of records) {
      const allRecordsForStudent = await Attendance.find({
        classId,
        'records.studentId': record.studentId
      });

      let totalPresent = 0;
      let totalMarked = 0;

      allRecordsForStudent.forEach((att) => {
        const r = att.records.find((rec) => rec.studentId.toString() === record.studentId.toString());
        if (r) {
          totalMarked += 1;
          if (r.status === 'present') totalPresent += 1;
        }
      });

      const attendancePercentage = totalMarked > 0 ? Math.round((totalPresent / totalMarked) * 100) : 0;

      // Fetch current student (with parents populated) BEFORE overwriting
      // stats, so we know whether this is a NEW crossing below the
      // threshold or the student was already flagged/still fine.
      const studentBefore = await Student.findById(record.studentId).populate('parents', 'name email phone');
      if (!studentBefore) continue;

      const wasAlreadyAlerted = studentBefore.stats?.lowAttendanceAlertSent || false;
      const isBelowThreshold = totalMarked > 0 && attendancePercentage < LOW_ATTENDANCE_THRESHOLD;

      const shouldSendNewAlert = isBelowThreshold && !wasAlreadyAlerted;
      const shouldResetAlertFlag = !isBelowThreshold && wasAlreadyAlerted;

      await Student.findByIdAndUpdate(record.studentId, {
        'stats.totalPresent': totalPresent,
        'stats.totalAbsent': totalMarked - totalPresent,
        'stats.attendancePercentage': attendancePercentage,
        'stats.lowAttendanceAlertSent': shouldSendNewAlert
          ? true
          : (shouldResetAlertFlag ? false : wasAlreadyAlerted)
      });

      if (shouldSendNewAlert) {
        // Fire-and-forget — does not block this response
        sendLowAttendanceAlert(studentBefore, attendancePercentage);
      }
    }

    res.status(200).json({ success: true, message: 'Attendance saved successfully', data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAttendance = async (req, res) => {
  try {
    const { classId, date } = req.params;

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const attendance = await Attendance.findOne({ classId, date });
    res.status(200).json({ success: true, data: attendance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAttendanceHistory = async (req, res) => {
  try {
    const { classId } = req.params;

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const history = await Attendance.find({ classId }).sort({ date: -1 }).limit(30);
    res.status(200).json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============ HOMEWORK ============
exports.createHomework = async (req, res) => {
  try {
    const { classId, subject, title, description, dueDate } = req.body;
    const teacherId = req.user._id;
    const schoolId = req.user.schoolId;

    if (!classId || !subject || !title || !description || !dueDate) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const hasAccess = await verifyClassAccess(teacherId, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const homework = await Homework.create({ schoolId, teacherId, classId, subject, title, description, dueDate });

    res.status(201).json({ success: true, message: 'Homework created successfully', data: homework });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getHomework = async (req, res) => {
  try {
    const { classId } = req.params;
    const homework = await Homework.find({ classId, schoolId: req.user.schoolId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: homework });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateHomework = async (req, res) => {
  try {
    const { id } = req.params;
    const homework = await Homework.findByIdAndUpdate(id, req.body, { new: true });
    res.status(200).json({ success: true, message: 'Homework updated successfully', data: homework });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteHomework = async (req, res) => {
  try {
    const { id } = req.params;
    await Homework.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Homework deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @desc    Get all submissions for one homework item (for the review screen)
// ── @route   GET /api/teacher/homework/:homeworkId/submissions
// ── @access  Teacher only (must own this homework)
exports.getSubmissionsForHomework = async (req, res) => {
  try {
    const { homeworkId } = req.params;
    const teacherId = req.user._id;

    const homework = await Homework.findOne({ _id: homeworkId, teacherId });
    if (!homework) {
      return res.status(404).json({ success: false, message: 'Homework not found or not yours' });
    }

    const submissions = await Submission.find({ homeworkId })
      .populate('studentId', 'name rollNumber class')
      .populate('submittedBy', 'name phone')
      .sort({ submittedAt: -1 });

    res.status(200).json({ success: true, data: submissions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @desc    Approve or reject one submission
// ── @route   PUT /api/teacher/submissions/:id/review
// ── @access  Teacher only (must own the related homework)
// ── Body:    { status: 'approved' | 'rejected', remark: '...' (optional) }
exports.reviewSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remark } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
    }

    const submission = await Submission.findById(id).populate('homeworkId');
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }

    if (submission.homeworkId.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You are not authorized to review this submission' });
    }

    submission.status = status;
    submission.teacherRemark = remark || '';
    submission.reviewedBy = req.user._id;
    submission.reviewedAt = new Date();
    await submission.save();

    res.status(200).json({ success: true, message: 'Submission reviewed', data: submission });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// ============ MARKS ============


function isEntryLocked(entry) {
  if (entry.status === 'locked') return true;
  if (entry.status === 'submitted' && entry.submittedAt) {
    const deadline = new Date(entry.submittedAt).getTime() + EDIT_WINDOW_HOURS * 3600 * 1000;
    return Date.now() > deadline;
  }
  return false;
}

function editableUntil(entry) {
  if (entry.status !== 'submitted' || !entry.submittedAt) return null;
  return new Date(new Date(entry.submittedAt).getTime() + EDIT_WINDOW_HOURS * 3600 * 1000);
}

// ── Helper: write one audit log row. Fire-and-forget style is NOT used
// here on purpose — history writes must not silently fail, so callers
// await this.
async function logMarksHistory({ marksDoc, previousValues, newValues, action, changedBy, reason }) {
  await MarksHistory.create({
    marksId: marksDoc._id,
    studentId: marksDoc.studentId,
    classId: marksDoc.classId,
    subject: marksDoc.subject,
    examType: marksDoc.examType,
    evaluation: marksDoc.evaluation,
    academicYear: marksDoc.academicYear,
    previousValues: previousValues || undefined,
    newValues,
    action,
    changedBy,
    reason: reason || ''
  });
}

// ── Helper: build the per-student result-card dataset for a subject —
// combines every exam type into a grand total/percentage/grade/rank/
// pass-fail. Shared by the JSON endpoint and all three export formats,
// so the numbers are guaranteed identical across all four.
async function buildResultCardData({ classId, subject, academicYear }) {
  const entries = await Marks.find({ classId, subject, academicYear, isDeleted: false })
    .populate('studentId', 'name rollNumber')
    .sort({ examType: 1, evaluation: 1 });

  const byStudent = {};
  entries.forEach((e) => {
    const sid = e.studentId?._id?.toString();
    if (!sid) return;
    byStudent[sid] = byStudent[sid] || {
      studentId: e.studentId._id,
      name: e.studentId.name,
      rollNumber: e.studentId.rollNumber,
      examBreakdown: {},
      grandObtained: 0,
      grandTotal: 0
    };
    const student = byStudent[sid];
    student.examBreakdown[e.examType] = student.examBreakdown[e.examType] || { obtained: 0, total: 0 };
    if (e.attendanceStatus === 'present') {
      student.examBreakdown[e.examType].obtained += e.marks;
      student.grandObtained += e.marks;
    }
    student.examBreakdown[e.examType].total += e.totalMarks;
    student.grandTotal += e.totalMarks;
  });

  let students = Object.values(byStudent).map((s) => {
    const percentage = s.grandTotal > 0 ? Math.round((s.grandObtained / s.grandTotal) * 1000) / 10 : 0;
    Object.values(s.examBreakdown).forEach((eb) => {
      eb.percentage = eb.total > 0 ? Math.round((eb.obtained / eb.total) * 1000) / 10 : 0;
    });
    return { ...s, percentage };
  });

  students = assignRanks(students)
    .sort((a, b) => a.rank - b.rank)
    .map((s) => ({
      ...s,
      grade: getGrade(s.percentage),
      passFail: s.percentage >= PASS_PERCENTAGE ? 'Pass' : 'Fail'
    }));

  const examTypesUsed = Array.from(
    new Set(students.flatMap((s) => Object.keys(s.examBreakdown)))
  );

  return { students, examTypesUsed };
}

// ── @route GET /api/teacher/marks/config

exports.getMarksConfig = async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      examTypes: EXAM_TYPES,
      evaluationsByExamType: EVALUATIONS_BY_EXAM_TYPE,
      currentAcademicYear: getCurrentAcademicYear(),
      editWindowHours: EDIT_WINDOW_HOURS
    }
  });
};

// ── @route GET /api/teacher/marks/sheet/:classId/:subject/:examType/:evaluation
exports.getBulkMarksSheet = async (req, res) => {
  try {
    const { classId, subject, examType, evaluation } = req.params;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();
    const teacherId = req.user._id;
    const schoolId = req.user.schoolId;

    if (!EXAM_TYPES.includes(examType)) {
      return res.status(400).json({ success: false, message: 'Invalid exam type' });
    }
    if (!EVALUATIONS_BY_EXAM_TYPE[examType]?.includes(evaluation)) {
      return res.status(400).json({ success: false, message: 'Invalid evaluation for this exam type' });
    }

    const hasAccess = await verifyClassAccess(teacherId, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const students = await Student.find({ schoolId, class: classId, isActive: true })
      .select('name rollNumber')
      .sort({ rollNumber: 1 });

    const existingEntries = await Marks.find({
      classId, subject, examType, evaluation, academicYear, isDeleted: false
    });

    const entryByStudentId = {};
    existingEntries.forEach((e) => { entryByStudentId[e.studentId.toString()] = e; });

    const sheet = students.map((s) => {
      const existing = entryByStudentId[s._id.toString()];
      return {
        studentId: s._id,
        name: s.name,
        rollNumber: s.rollNumber,
        marksId: existing?._id || null,
        marks: existing?.marks ?? '',
        totalMarks: existing?.totalMarks ?? '',
        attendanceStatus: existing?.attendanceStatus || 'present',
        remark: existing?.remark || '',
        answerSheetUrl: existing?.answerSheetUrl || '',
        status: existing?.status || 'draft',
        locked: existing ? isEntryLocked(existing) : false,
        editableUntil: existing ? editableUntil(existing) : null
      };
    });

    // Sheet-level lock: true once any entry has actually passed its lock
    // condition (status 'locked', or 'submitted' past the edit window).
    // Entries that are merely 'submitted' but still inside the edit
    // window remain editable, which is the whole point of the window.
    const isLocked = existingEntries.length > 0 && existingEntries.some(isEntryLocked);

    res.status(200).json({ success: true, data: { sheet, isLocked, academicYear } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route POST /api/teacher/marks/bulk
// ── Body: { classId, subject, examType, evaluation, academicYear, reason?, entries: [
//             { studentId, marks, totalMarks, attendanceStatus, remark }
//          ] }
// reason: optional note explaining an edit made after submission (within
// the edit window) — gets attached to the history row for that entry.
exports.saveBulkMarks = async (req, res) => {
  try {
    const { classId, subject, examType, evaluation, academicYear, reason, entries } = req.body;
    const teacherId = req.user._id;

    if (!classId || !subject || !examType || !evaluation || !academicYear) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    if (!EXAM_TYPES.includes(examType)) {
      return res.status(400).json({ success: false, message: 'Invalid exam type' });
    }
    if (!EVALUATIONS_BY_EXAM_TYPE[examType]?.includes(evaluation)) {
      return res.status(400).json({ success: false, message: 'Invalid evaluation for this exam type' });
    }
    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ success: false, message: 'No entries provided' });
    }

    const hasAccess = await verifyClassAccess(teacherId, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const results = [];
    const errors = [];

    for (const entry of entries) {
      const { studentId, marks, totalMarks, attendanceStatus = 'present', remark = '' } = entry;

      if (!studentId || totalMarks == null || totalMarks <= 0) {
        errors.push({ studentId, message: 'Missing studentId or totalMarks' });
        continue;
      }

      const isPresent = attendanceStatus === 'present';
      const marksValue = isPresent ? Number(marks) : null;

      if (isPresent) {
        if (marks === '' || marks == null || isNaN(marksValue)) {
          errors.push({ studentId, message: 'Marks required when present' });
          continue;
        }
        if (marksValue < 0 || marksValue > totalMarks) {
          errors.push({ studentId, message: 'Marks must be between 0 and totalMarks' });
          continue;
        }
      }

      try {
        const existing = await Marks.findOne({
          studentId, classId, subject, examType, evaluation, academicYear, isDeleted: false
        });

        if (existing && isEntryLocked(existing)) {
          errors.push({ studentId, message: 'This entry is locked and can no longer be edited' });
          continue;
        }

        const previousValues = existing
          ? {
              marks: existing.marks,
              totalMarks: existing.totalMarks,
              attendanceStatus: existing.attendanceStatus,
              remark: existing.remark
            }
          : null;

        const newValues = { marks: marksValue, totalMarks, attendanceStatus, remark };

        const doc = await Marks.findOneAndUpdate(
          { studentId, classId, subject, examType, evaluation, academicYear, isDeleted: false },
          {
            $set: { ...newValues, teacherId, updatedBy: teacherId },
            $setOnInsert: { createdBy: teacherId, status: 'draft' }
          },
          { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
        );

        await logMarksHistory({
          marksDoc: doc,
          previousValues,
          newValues,
          action: existing ? 'updated' : 'created',
          changedBy: teacherId,
          reason: existing ? reason : ''
        });

        results.push(doc);
      } catch (err) {
        errors.push({ studentId, message: err.message });
      }
    }

    res.status(200).json({
      success: errors.length === 0,
      message: errors.length === 0
        ? 'Marks saved successfully'
        : `Saved ${results.length} entries, ${errors.length} failed`,
      data: results,
      errors
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route PUT /api/teacher/marks/submit
exports.submitMarksSheet = async (req, res) => {
  try {
    const { classId, subject, examType, evaluation, academicYear } = req.body;
    const teacherId = req.user._id;

    const hasAccess = await verifyClassAccess(teacherId, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const draftEntries = await Marks.find({
      classId, subject, examType, evaluation, academicYear, isDeleted: false, status: 'draft'
    });

    if (draftEntries.length === 0) {
      return res.status(400).json({ success: false, message: 'Nothing to submit — no draft entries found' });
    }

    const submittedAt = new Date();
    await Marks.updateMany(
      { _id: { $in: draftEntries.map((e) => e._id) } },
      { $set: { status: 'submitted', submittedAt, updatedBy: teacherId } }
    );

    await Promise.all(
      draftEntries.map((e) =>
        logMarksHistory({
          marksDoc: e,
          previousValues: null,
          newValues: { marks: e.marks, totalMarks: e.totalMarks, attendanceStatus: e.attendanceStatus, remark: e.remark },
          action: 'submitted',
          changedBy: teacherId
        })
      )
    );

    res.status(200).json({
      success: true,
      message: `Submitted ${draftEntries.length} entries. Editable for ${EDIT_WINDOW_HOURS}h, then locked.`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route GET /api/teacher/marks/:classId/:subject
exports.getMarksSummary = async (req, res) => {
  try {
    const { classId, subject } = req.params;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const entries = await Marks.find({ classId, subject, academicYear, isDeleted: false })
      .populate('studentId', 'name rollNumber')
      .sort({ examType: 1, evaluation: 1 });

    const byStudent = {};
    entries.forEach((e) => {
      const sid = e.studentId?._id?.toString();
      if (!sid) return;
      byStudent[sid] = byStudent[sid] || {
        studentId: e.studentId._id,
        name: e.studentId.name,
        rollNumber: e.studentId.rollNumber,
        exams: {}
      };
      byStudent[sid].exams[e.examType] = byStudent[sid].exams[e.examType] || { evaluations: [], obtained: 0, total: 0 };
      const exam = byStudent[sid].exams[e.examType];
      exam.evaluations.push({
        id: e._id,
        evaluation: e.evaluation,
        marks: e.marks,
        totalMarks: e.totalMarks,
        attendanceStatus: e.attendanceStatus,
        remark: e.remark,
        answerSheetUrl: e.answerSheetUrl,
        status: e.status,
        locked: isEntryLocked(e)
      });
      if (e.attendanceStatus === 'present') exam.obtained += e.marks;
      exam.total += e.totalMarks;
    });

    Object.values(byStudent).forEach((student) => {
      Object.values(student.exams).forEach((exam) => {
        exam.percentage = exam.total > 0 ? Math.round((exam.obtained / exam.total) * 1000) / 10 : 0;
      });
    });

    // Rank is computed PER exam type — a Unit Test rank is separate from a
    // Mid Term rank, since those aren't the same scale of assessment.
    const examTypeGroups = {};
    Object.values(byStudent).forEach((student) => {
      Object.entries(student.exams).forEach(([examType, exam]) => {
        examTypeGroups[examType] = examTypeGroups[examType] || [];
        examTypeGroups[examType].push({ studentId: student.studentId.toString(), percentage: exam.percentage });
      });
    });

    const rankLookup = {};
    Object.entries(examTypeGroups).forEach(([examType, list]) => {
      rankLookup[examType] = {};
      assignRanks(list).forEach((r) => { rankLookup[examType][r.studentId] = r.rank; });
    });

    Object.values(byStudent).forEach((student) => {
      Object.entries(student.exams).forEach(([examType, exam]) => {
        exam.grade = getGrade(exam.percentage);
        exam.colorBand = getColorBand(exam.percentage);
        exam.rank = rankLookup[examType][student.studentId.toString()];
        exam.totalRanked = examTypeGroups[examType].length;
      });
    });

    res.status(200).json({ success: true, data: Object.values(byStudent) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route GET /api/teacher/marks/stats/:classId/:subject
// ── @query examType (optional — omit for a subject-wide combined view),
//           academicYear (optional, defaults to current)
// Returns class-level statistics: average, highest, lowest, median,
// pass/fail counts, grade + color distribution, top 5 / bottom 5.
exports.getMarksStats = async (req, res) => {
  try {
    const { classId, subject } = req.params;
    const { examType } = req.query;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();
    const schoolId = req.user.schoolId;

    if (examType && !EXAM_TYPES.includes(examType)) {
      return res.status(400).json({ success: false, message: 'Invalid exam type' });
    }

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const filter = { classId, subject, academicYear, isDeleted: false };
    if (examType) filter.examType = examType;

    const entries = await Marks.find(filter).populate('studentId', 'name rollNumber');
    const totalStudents = await Student.countDocuments({ schoolId, class: classId, isActive: true });

    const byStudent = {};
    entries.forEach((e) => {
      const sid = e.studentId?._id?.toString();
      if (!sid) return;
      byStudent[sid] = byStudent[sid] || {
        studentId: e.studentId._id,
        name: e.studentId.name,
        rollNumber: e.studentId.rollNumber,
        obtained: 0,
        total: 0
      };
      if (e.attendanceStatus === 'present') byStudent[sid].obtained += e.marks;
      byStudent[sid].total += e.totalMarks;
    });

    let studentList = Object.values(byStudent).map((s) => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.obtained / s.total) * 1000) / 10 : 0
    }));

    studentList = assignRanks(studentList)
      .sort((a, b) => a.rank - b.rank)
      .map((s) => ({ ...s, grade: getGrade(s.percentage), colorBand: getColorBand(s.percentage) }));

    const studentsWithMarks = studentList.length;
    const sortedPercentages = studentList.map((s) => s.percentage).sort((a, b) => a - b);

    const average = studentsWithMarks > 0
      ? Math.round((sortedPercentages.reduce((a, b) => a + b, 0) / studentsWithMarks) * 10) / 10
      : 0;
    const highest = studentsWithMarks > 0 ? sortedPercentages[sortedPercentages.length - 1] : 0;
    const lowest = studentsWithMarks > 0 ? sortedPercentages[0] : 0;
    const mid = Math.floor(sortedPercentages.length / 2);
    const median = studentsWithMarks === 0
      ? 0
      : sortedPercentages.length % 2 === 0
        ? Math.round(((sortedPercentages[mid - 1] + sortedPercentages[mid]) / 2) * 10) / 10
        : sortedPercentages[mid];

    const passCount = studentList.filter((s) => s.percentage >= PASS_PERCENTAGE).length;
    const failCount = studentsWithMarks - passCount;
    const passPercentage = studentsWithMarks > 0 ? Math.round((passCount / studentsWithMarks) * 1000) / 10 : 0;

    const gradeDistribution = {};
    const colorDistribution = { green: 0, blue: 0, orange: 0, red: 0 };
    studentList.forEach((s) => {
      gradeDistribution[s.grade] = (gradeDistribution[s.grade] || 0) + 1;
      colorDistribution[s.colorBand] += 1;
    });

    const top5 = studentList.slice(0, 5);
    const bottom5 = [...studentList].sort((a, b) => a.percentage - b.percentage).slice(0, 5);

    res.status(200).json({
      success: true,
      data: {
        scope: { classId, subject, examType: examType || 'all', academicYear },
        totalStudents,
        studentsWithMarks,
        average,
        highest,
        lowest,
        median,
        passCount,
        failCount,
        passPercentage,
        gradeDistribution,
        colorDistribution,
        top5,
        bottom5,
        students: studentList
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route GET /api/teacher/marks/results/:classId/:subject
// ── @query academicYear (optional, defaults to current)
// JSON version of the result card — same numbers the three export
// endpoints below produce, for rendering in the UI.
exports.getResultCard = async (req, res) => {
  try {
    const { classId, subject } = req.params;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const { students, examTypesUsed } = await buildResultCardData({ classId, subject, academicYear });

    res.status(200).json({
      success: true,
      data: { classId, subject, academicYear, examTypesUsed, students }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route GET /api/teacher/marks/export/csv/:classId/:subject
exports.exportResultCSV = async (req, res) => {
  try {
    const { classId, subject } = req.params;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const { students, examTypesUsed } = await buildResultCardData({ classId, subject, academicYear });

    const header = [
      'Rank', 'Roll', 'Name',
      ...examTypesUsed.map((et) => `${et} Obtained`),
      ...examTypesUsed.map((et) => `${et} Total`),
      'Grand Obtained', 'Grand Total', 'Percentage', 'Grade', 'Result'
    ];

    const rows = students.map((s) => [
      s.rank, s.rollNumber, s.name,
      ...examTypesUsed.map((et) => s.examBreakdown[et]?.obtained ?? ''),
      ...examTypesUsed.map((et) => s.examBreakdown[et]?.total ?? ''),
      s.grandObtained, s.grandTotal, s.percentage, s.grade, s.passFail
    ]);

    const csvEscape = (val) => {
      const str = String(val ?? '');
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const csv = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="result-${classId}-${subject}-${academicYear}.csv"`);
    res.status(200).send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route GET /api/teacher/marks/export/excel/:classId/:subject
exports.exportResultExcel = async (req, res) => {
  try {
    const { classId, subject } = req.params;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const { students, examTypesUsed } = await buildResultCardData({ classId, subject, academicYear });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Result');

    sheet.columns = [
      { header: 'Rank', key: 'rank', width: 8 },
      { header: 'Roll', key: 'roll', width: 8 },
      { header: 'Name', key: 'name', width: 24 },
      ...examTypesUsed.flatMap((et) => ([
        { header: `${et} Obtained`, key: `${et}_obtained`, width: 16 },
        { header: `${et} Total`, key: `${et}_total`, width: 14 }
      ])),
      { header: 'Grand Obtained', key: 'grandObtained', width: 16 },
      { header: 'Grand Total', key: 'grandTotal', width: 14 },
      { header: 'Percentage', key: 'percentage', width: 12 },
      { header: 'Grade', key: 'grade', width: 8 },
      { header: 'Result', key: 'result', width: 10 }
    ];

    students.forEach((s) => {
      const row = {
        rank: s.rank, roll: s.rollNumber, name: s.name,
        grandObtained: s.grandObtained, grandTotal: s.grandTotal,
        percentage: s.percentage, grade: s.grade, result: s.passFail
      };
      examTypesUsed.forEach((et) => {
        row[`${et}_obtained`] = s.examBreakdown[et]?.obtained ?? '';
        row[`${et}_total`] = s.examBreakdown[et]?.total ?? '';
      });
      sheet.addRow(row);
    });

    sheet.getRow(1).font = { bold: true };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="result-${classId}-${subject}-${academicYear}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route GET /api/teacher/marks/export/pdf/:classId/:subject
// Simple tabular PDF — a landscape page listing every student's rank,
// grand total, percentage, grade, and pass/fail. Column alignment is
// done manually with fixed x-coordinates; fine for this table's width,
// but a proper table library would be worth it if columns grow.
exports.exportResultPDF = async (req, res) => {
  try {
    const { classId, subject } = req.params;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const hasAccess = await verifyClassAccess(req.user._id, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const { students } = await buildResultCardData({ classId, subject, academicYear });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="result-${classId}-${subject}-${academicYear}.pdf"`);

    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    doc.pipe(res);

    doc.fontSize(16).text(`Result Card — Class ${classId} — ${subject} — ${academicYear}`, { align: 'center' });
    doc.moveDown();

    const colX = [40, 90, 150, 340, 420, 490, 560, 630];
    const headers = ['Rank', 'Roll', 'Name', 'Obtained', 'Total', '%', 'Grade', 'Result'];

    doc.fontSize(10).font('Helvetica-Bold');
    let y = doc.y;
    headers.forEach((h, i) => doc.text(h, colX[i], y));
    doc.moveDown(0.75);
    doc.font('Helvetica').fontSize(9);

    students.forEach((s) => {
      if (doc.y > 550) {
        doc.addPage({ size: 'A4', layout: 'landscape' });
        doc.y = 40;
      }
      y = doc.y;
      const rowVals = [s.rank, s.rollNumber, s.name, s.grandObtained, s.grandTotal, `${s.percentage}%`, s.grade, s.passFail];
      rowVals.forEach((v, i) => doc.text(String(v), colX[i], y));
      doc.moveDown(0.6);
    });

    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route DELETE /api/teacher/marks/:id
exports.deleteMarksEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const entry = await Marks.findById(id);
    if (!entry || entry.isDeleted) {
      return res.status(404).json({ success: false, message: 'Marks entry not found' });
    }
    if (isEntryLocked(entry)) {
      return res.status(423).json({ success: false, message: 'Cannot delete a locked entry' });
    }

    const previousValues = {
      marks: entry.marks, totalMarks: entry.totalMarks,
      attendanceStatus: entry.attendanceStatus, remark: entry.remark
    };

    entry.isDeleted = true;
    entry.updatedBy = req.user._id;
    await entry.save();

    await logMarksHistory({
      marksDoc: entry,
      previousValues,
      newValues: previousValues,
      action: 'deleted',
      changedBy: req.user._id,
      reason
    });

    res.status(200).json({ success: true, message: 'Marks entry deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route GET /api/teacher/marks/:id/history
exports.getMarksHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const history = await MarksHistory.find({ marksId: id })
      .populate('changedBy', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── @route POST /api/teacher/marks/:id/answer-sheet  (multipart/form-data, field name: answerSheet)
exports.uploadAnswerSheet = async (req, res) => {
  try {
    const { id } = req.params;
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    const entry = await Marks.findById(id);
    if (!entry || entry.isDeleted) {
      return res.status(404).json({ success: false, message: 'Marks entry not found' });
    }
    entry.answerSheetUrl = `/uploads/answer-sheets/${req.file.filename}`;
    entry.updatedBy = req.user._id;
    await entry.save();
    res.status(200).json({ success: true, message: 'Answer sheet uploaded', data: entry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// ============ COMPLAINTS ============
exports.createComplaint = async (req, res) => {
  try {
    const { studentId, subject, description, severity } = req.body;
    const teacherId = req.user._id;

    console.log('CREATE COMPLAINT BODY:', req.body);

    if (!studentId || !subject || !description) {
      return res.status(400).json({ success: false, message: 'studentId, subject and description are required' });
    }

    // A teacher can only raise a complaint for a student in a class they teach
    const student = await Student.findById(studentId).select('class');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const hasAccess = await verifyClassAccess(teacherId, student.class);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    const complaint = await Complaint.create({ teacherId, studentId, subject, description, severity });
    console.log('COMPLAINT CREATED:', complaint);

    res.status(201).json({ success: true, message: 'Complaint raised successfully', data: complaint });
  } catch (error) {
    console.error('CREATE COMPLAINT ERROR:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.getComplaints = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const complaints = await Complaint.find({ teacherId })
      .populate('studentId', 'name class rollNumber') // now resolves correctly — ref fixed to 'Student'
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: complaints });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createNotice = async (req, res) => {
  try {
    const { title, content, classId, priority } = req.body;
    const teacherId = req.user._id;

    if (!title || !content || !classId) {
      return res.status(400).json({ success: false, message: 'title, content and classId are required' });
    }

    const hasAccess = await verifyClassAccess(teacherId, classId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this class' });
    }

    // Always starts pending — parents only ever see it once Admin approves
    const notice = await Notice.create({ teacherId, title, content, classId, priority, status: 'pending' });
    res.status(201).json({ success: true, message: 'Notice submitted for admin approval', data: notice });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.getNotices = async (req, res) => {
  try {
    const teacherId = req.user._id;
    const teacher = await User.findById(teacherId);
    const assignedClasses = getAssignedClasses(teacher);

    // Own notices (any status, so they can see pending/rejected too)
    // + other teachers' approved notices for a class they also teach
    const notices = await Notice.find({
      $or: [
        { teacherId },
        { classId: { $in: assignedClasses }, status: 'approved' }
      ]
    }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: notices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};