// controllers/parentController.js
const User = require('../models/User');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Homework = require('../models/Homework');
const Submission = require('../models/Submission');
const Marks = require('../models/Marks');

const Complaint = require('../models/Complaint');
const Notice = require('../models/Notice');
const { getGrade, getColorBand, assignRanks, getCurrentAcademicYear } = require('../config/marksConfig');



exports.getDashboard = async (req, res) => {
  try {
    const parent = await User.findById(req.user._id).populate({
      path: 'students',
      select: 'name class rollNumber photo stats'
    });

    if (!parent) {
      return res.status(404).json({ success: false, message: 'Parent not found' });
    }

    const children = parent.students || [];
    const childIds = children.map((c) => c._id);

    // Fetch homework once per distinct class among this parent's children
    const distinctClasses = [...new Set(children.map((c) => c.class))];
    const homeworkByClass = {};

    for (const className of distinctClasses) {
      const homework = await Homework.find({
        classId: className,
        schoolId: req.user.schoolId
      })
        .sort({ dueDate: 1 })
        .limit(10);
      homeworkByClass[className] = homework;
    }

    // Fetch all this parent's children's submissions in one query, so we
    // can attach "has this child submitted this homework yet?" to each item
    const allHomeworkIds = Object.values(homeworkByClass).flat().map((h) => h._id);
    const submissions = await Submission.find({
      studentId: { $in: childIds },
      homeworkId: { $in: allHomeworkIds }
    });

    const submissionMap = {}; // key: `${studentId}_${homeworkId}` -> submission
    submissions.forEach((s) => {
      submissionMap[`${s.studentId}_${s.homeworkId}`] = s;
    });

    const childrenWithHomework = children.map((child) => {
      const homeworkList = (homeworkByClass[child.class] || []).map((hw) => {
        const submission = submissionMap[`${child._id}_${hw._id}`];
        return {
          ...hw.toObject(),
          submission: submission
            ? {
                _id: submission._id,
                status: submission.status,
                photoUrl: submission.photoUrl,
                teacherRemark: submission.teacherRemark,
                submittedAt: submission.submittedAt
              }
            : null
        };
      });

      return {
        ...child.toObject(),
        homework: homeworkList
      };
    });

    res.status(200).json({
      success: true,
      data: {
        children: childrenWithHomework
      }
    });
  } catch (error) {
    console.error('getDashboard error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Submit (or resubmit) a photo for a homework item
// ── @route   POST /api/parent/homework/:homeworkId/submit
// ── @access  Parent only — body must include studentId (multipart form),
//             file field name: "photo"
exports.submitHomework = async (req, res) => {
  try {
    const { homeworkId } = req.params;
    const { studentId } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a photo' });
    }

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'studentId is required' });
    }

    // Ownership check: this must be one of THIS parent's own children
    const parent = await User.findById(req.user._id);
    const isOwnChild = parent.students.some((id) => id.toString() === studentId);
    if (!isOwnChild) {
      return res.status(403).json({ success: false, message: 'You are not authorized for this student' });
    }

    const homework = await Homework.findById(homeworkId);
    if (!homework) {
      return res.status(404).json({ success: false, message: 'Homework not found' });
    }

    const photoUrl = `/uploads/homework-submissions/${req.file.filename}`;

    // Upsert: one submission per student per homework. Resubmitting
    // replaces the old photo and resets it back to "pending" review.
    const submission = await Submission.findOneAndUpdate(
      { homeworkId, studentId },
      {
        homeworkId,
        studentId,
        submittedBy: req.user._id,
        photoUrl,
        status: 'pending',
        teacherRemark: '',
        submittedAt: new Date(),
        reviewedBy: null,
        reviewedAt: null
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({
      success: true,
      message: 'Homework submitted successfully',
      data: submission
    });
  } catch (error) {
    console.error('submitHomework error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Get one child's day-by-day attendance history (last 30 marked days)
// ── @route   GET /api/parent/attendance/:studentId
// ── @access  Parent only (must be a parent of this exact student)
exports.getChildAttendanceHistory = async (req, res) => {
  try {
    const { studentId } = req.params;

    const parent = await User.findById(req.user._id);
    const isOwnChild = parent.students.some((id) => id.toString() === studentId);

    if (!isOwnChild) {
      return res.status(403).json({ success: false, message: 'You are not authorized to view this student' });
    }

    const student = await Student.findById(studentId).select('name class stats');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const classAttendance = await Attendance.find({
      classId: student.class,
      'records.studentId': studentId
    })
      .sort({ date: -1 })
      .limit(30);

    const history = classAttendance.map((att) => {
      const record = att.records.find((r) => r.studentId.toString() === studentId);
      return { date: att.date, status: record ? record.status : null };
    });

    res.status(200).json({
      success: true,
      data: {
        student: { name: student.name, class: student.class, stats: student.stats },
        history
      }
    });
  } catch (error) {
    console.error('getChildAttendanceHistory error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};



//------MARKS CONTROLLER------//


exports.getChildMarks = async (req, res) => {
  try {
    const { studentId } = req.params;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const parent = await User.findById(req.user._id);
    const isOwnChild = parent.students.some((id) => id.toString() === studentId);
    if (!isOwnChild) {
      return res.status(403).json({ success: false, message: 'You are not authorized to view this student' });
    }

    const student = await Student.findById(studentId).select('name class rollNumber');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // FIX: only show marks the teacher has actually Submitted (or that are
    // Locked). A 'draft' entry means the teacher is still typing/editing —
    // parents should never see half-finished marks.
    const entries = await Marks.find({
      studentId,
      academicYear,
      isDeleted: false,
      status: { $in: ['submitted', 'locked'] }
    })
      .sort({ subject: 1, examType: 1, evaluation: 1 });

    if (entries.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          student: { name: student.name, class: student.class, rollNumber: student.rollNumber },
          academicYear,
          subjects: [],
          overall: null
        }
      });
    }

    // Group: subject -> examType -> evaluations, with running obtained/total
    // at both the exam level and the subject level.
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

    // Percentage/grade/color per exam, plus this child's rank within the
    // whole class for that subject+examType (one extra query per exam —
    // fine for a normal subject count, would want batching if that grows).
    for (const subj of Object.values(bySubject)) {
      for (const [examType, exam] of Object.entries(subj.exams)) {
        exam.percentage = exam.total > 0 ? Math.round((exam.obtained / exam.total) * 1000) / 10 : 0;
        exam.grade = getGrade(exam.percentage);
        exam.colorBand = getColorBand(exam.percentage);

        // Rank comparison also only counts other students' Submitted/Locked
        // marks, so the ranking is apples-to-apples with what's displayed.
        const classEntries = await Marks.find({
          classId: student.class, subject: subj.subject, examType, academicYear, isDeleted: false,
          status: { $in: ['submitted', 'locked'] }
        });

        const byOtherStudent = {};
        classEntries.forEach((ce) => {
          const sid = ce.studentId.toString();
          byOtherStudent[sid] = byOtherStudent[sid] || { studentId: sid, obtained: 0, total: 0 };
          if (ce.attendanceStatus === 'present') byOtherStudent[sid].obtained += ce.marks;
          byOtherStudent[sid].total += ce.totalMarks;
        });

        const rankList = Object.values(byOtherStudent).map((s) => ({
          studentId: s.studentId,
          percentage: s.total > 0 ? Math.round((s.obtained / s.total) * 1000) / 10 : 0
        }));

        const ranked = assignRanks(rankList);
        const mine = ranked.find((r) => r.studentId === studentId);
        exam.rank = mine ? mine.rank : null;
        exam.totalRanked = ranked.length;
      }

      subj.percentage = subj.total > 0 ? Math.round((subj.obtained / subj.total) * 1000) / 10 : 0;
      subj.grade = getGrade(subj.percentage);
      subj.colorBand = getColorBand(subj.percentage);
    }

    const subjects = Object.values(bySubject);
    const overallObtained = subjects.reduce((sum, s) => sum + s.obtained, 0);
    const overallTotal = subjects.reduce((sum, s) => sum + s.total, 0);
    const overallPercentage = overallTotal > 0 ? Math.round((overallObtained / overallTotal) * 1000) / 10 : 0;

    res.status(200).json({
      success: true,
      data: {
        student: { name: student.name, class: student.class, rollNumber: student.rollNumber },
        academicYear,
        subjects,
        overall: {
          obtained: overallObtained,
          total: overallTotal,
          percentage: overallPercentage,
          grade: getGrade(overallPercentage),
          colorBand: getColorBand(overallPercentage)
        }
      }
    });
  } catch (error) {
    console.error('getChildMarks error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};



//Complaints

exports.getComplaints = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store'); // ADD THIS LINE

    const parent = await User.findById(req.user._id);
    const childIds = parent.students || [];

    const complaints = await Complaint.find({ studentId: { $in: childIds } })
      .populate('studentId', 'name class rollNumber')
      .populate('teacherId', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: complaints });
  } catch (error) {
    console.error('getComplaints (parent) error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

exports.getNotices = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store'); // ADD THIS LINE

    const parent = await User.findById(req.user._id).populate('students', 'class');
    const classNames = [...new Set((parent.students || []).map((s) => s.class))];

    const notices = await Notice.find({
      classId: { $in: classNames },
      status: 'approved'
    })
      .populate('teacherId', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: notices });
  } catch (error) {
    console.error('getNotices (parent) error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};