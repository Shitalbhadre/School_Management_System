// ========================================
// FILE: backend/controllers/adminController.js
// ========================================
const User = require('../models/User');
const Student = require('../models/Student');
const PendingRegistration = require('../models/PendingRegistration');

//Marks
const Marks = require('../models/Marks');
const { getGrade, getColorBand, getCurrentAcademicYear } = require('../config/marksConfig');

//Notice
const Notice = require('../models/Notice');

// ── Allowed values ────────────────────────────────────────────────────────
const VALID_CLASSES = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

// Predefined subject list per school — extend as needed
const VALID_SUBJECTS = [
  'Math', 'Science', 'English', 'Hindi', 'Social Studies',
  'Computer', 'Sanskrit', 'Art', 'Physical Education', 'Marathi'
];

// Send Email
const sendEmail = require("../utils/sendEmail");
const { teacherWelcomeEmail } = require("../utils/emailTemplates");

// ── Utility: auto-generate employee ID ───────────────────────────────────
const generateEmployeeId = () =>
  `TCH${Date.now().toString().slice(-6)}`;

const createTeacher = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      qualification,
      employeeId,
      dateOfJoining,
      classSubjects   // Array of { className, subjects[] }
    } = req.body;

    // ── 1. Required field validation ──────────────────────────────────
    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password and phone are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    // ── 2. classSubjects validation ───────────────────────────────────
    if (!classSubjects || !Array.isArray(classSubjects) || classSubjects.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please assign at least one class with subjects'
      });
    }

    const seenClasses = new Set();

    for (const entry of classSubjects) {
      const { className, subjects } = entry;

      if (!VALID_CLASSES.includes(className)) {
        return res.status(400).json({
          success: false,
          message: `Invalid class: "${className}". Must be one of ${VALID_CLASSES.join(', ')}`
        });
      }

      if (seenClasses.has(className)) {
        return res.status(400).json({
          success: false,
          message: `Duplicate class entry: "${className}". Each class can appear only once.`
        });
      }
      seenClasses.add(className);

      if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
        return res.status(400).json({
          success: false,
          message: `Please assign at least one subject for class ${className}`
        });
      }

      const invalidSubjects = subjects.filter(s => !VALID_SUBJECTS.includes(s));
      if (invalidSubjects.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid subjects for class ${className}: ${invalidSubjects.join(', ')}`
        });
      }
    }

    // ── 3. Duplicate email check ──────────────────────────────────────
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists'
      });
    }

    // ── 4. Resolve Employee ID ────────────────────────────────────────
    let resolvedEmployeeId = employeeId?.trim() || generateEmployeeId();

    const empIdExists = await User.findOne({
      schoolId: req.user.schoolId,
      'teacherDetails.employeeId': resolvedEmployeeId
    });
    if (empIdExists) {
      resolvedEmployeeId = generateEmployeeId();
    }

    // ── 5. Create the teacher document ───────────────────────────────
    const teacher = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone.trim(),
      role: 'teacher',
      schoolId: req.user.schoolId,
      isApproved: true,
      approvedBy: req.user._id,
      approvedAt: new Date(),
      teacherDetails: {
        employeeId: resolvedEmployeeId,
        qualification: qualification?.trim() || '',
        classSubjects,
        dateOfJoining: dateOfJoining ? new Date(dateOfJoining) : new Date()
      }
    });

    console.log("🔥 createTeacher called - latest version");
    try {
      await sendEmail({
        email: teacher.email,
        subject: `Your Teacher Login for ${teacher.schoolId}`,
        html: teacherWelcomeEmail({
          name: teacher.name,
          email: teacher.email,
          password
        })
      });
      console.log("Welcome email sent successfully.");
    } catch (error) {
      console.error("Teacher created successfully, but email could not be sent.");
      console.error(error);
    }

    const teacherResponse = {
      _id: teacher._id,
      name: teacher.name,
      email: teacher.email,
      phone: teacher.phone,
      role: teacher.role,
      isApproved: teacher.isApproved,
      teacherDetails: teacher.teacherDetails,
      createdAt: teacher.createdAt
    };

    return res.status(201).json({
      success: true,
      message: 'Teacher account created successfully',
      data: teacherResponse
    });

  } catch (error) {
    console.error('createTeacher error:', error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error while creating teacher'
    });
  }
};




//Notice Approve

// ── @desc List all notices, optionally filtered by status
// ── @route GET /api/admin/notices?status=pending
const getAllNotices = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }
    const notices = await Notice.find(query)
      .populate('teacherId', 'name')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: notices });
  } catch (error) {
    console.error('getAllNotices error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc Edit a notice's content (e.g. before approving)
// ── @route PUT /api/admin/notices/:id
const updateNotice = async (req, res) => {
  try {
    const { title, content, priority, classId } = req.body;
    const notice = await Notice.findById(req.params.id);
    if (!notice) return res.status(404).json({ success: false, message: 'Notice not found' });

    if (title !== undefined) notice.title = title;
    if (content !== undefined) notice.content = content;
    if (priority !== undefined) notice.priority = priority;
    if (classId !== undefined) notice.classId = classId;
    await notice.save();

    return res.status(200).json({ success: true, message: 'Notice updated', data: notice });
  } catch (error) {
    console.error('updateNotice error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc Approve or reject a notice
// ── @route PUT /api/admin/notices/:id/review
// ── Body: { status: 'approved' | 'rejected', adminNote?: '...' }
const reviewNotice = async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
    }
    const notice = await Notice.findById(req.params.id);
    if (!notice) return res.status(404).json({ success: false, message: 'Notice not found' });

    notice.status = status;
    notice.adminNote = adminNote || '';
    notice.reviewedBy = req.user._id;
    notice.reviewedAt = new Date();
    await notice.save();

    return res.status(200).json({ success: true, message: `Notice ${status}`, data: notice });
  } catch (error) {
    console.error('reviewNotice error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc Delete a notice entirely
// ── @route DELETE /api/admin/notices/:id
const deleteNotice = async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) return res.status(404).json({ success: false, message: 'Notice not found' });
    await notice.deleteOne();
    return res.status(200).json({ success: true, message: 'Notice deleted' });
  } catch (error) {
    console.error('deleteNotice error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};



// ── STEP A: add these two requires near the top of adminController.js,
// next to your existing `const Student = require('../models/Student');`
//
// const Marks = require('../models/Marks');
// const { getGrade, getColorBand, getCurrentAcademicYear } = require('../config/marksConfig');


// ── STEP B: paste this function anywhere in the file, e.g. right after
// getAllStudents ──────────────────────────────────────────────────────────
//
// ── @desc    Searchable, whole-school list: every student, with their
//             overall marks % across ALL subjects (only counting
//             Submitted/Locked entries — same rule used everywhere else,
//             so the numbers always agree with what teachers/parents see).
// ── @route   GET /api/admin/marks-overview?search=ram&class=3rd
// ── @access  Admin only
const getStudentsMarksOverview = async (req, res) => {
  try {
    const schoolId = req.user.schoolId;
    const { search, class: className } = req.query;
    const academicYear = req.query.academicYear || getCurrentAcademicYear();

    const query = { schoolId, isActive: true };
    if (className) query.class = className;
    if (search) query.name = { $regex: search, $options: 'i' };

    const students = await Student.find(query)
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

    return res.status(200).json({
      success: true,
      count: overview.length,
      data: overview
    });
  } catch (error) {
    console.error('getStudentsMarksOverview error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};





// ── @desc    Get all teachers for this school
// ── @route   GET /api/admin/teachers
// ── @access  Admin only
const getAllTeachers = async (req, res) => {
  try {
    const teachers = await User.find({
      schoolId: req.user.schoolId,
      role: 'teacher',
      isActive: true
    }).select('-password').sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: teachers.length,
      data: teachers
    });
  } catch (error) {
    console.error('getAllTeachers error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Get a single teacher with class-wise students
// ── @route   GET /api/admin/teachers/:id
// ── @access  Admin only
const getTeacherById = async (req, res) => {
  try {
    const teacher = await User.findOne({
      _id: req.params.id,
      schoolId: req.user.schoolId,
      role: 'teacher'
    }).select('-password');

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    const assignedClasses = teacher.teacherDetails?.classSubjects?.map(cs => cs.className) || [];

    const studentsByClass = {};
    for (const className of assignedClasses) {
      const students = await Student.find({
        schoolId: req.user.schoolId,
        class: className,
        isActive: true
      }).select('name rollNumber');
      studentsByClass[className] = students;
    }

    return res.status(200).json({
      success: true,
      data: { teacher, studentsByClass }
    });
  } catch (error) {
    console.error('getTeacherById error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

const deleteTeacher = async (req, res) => {
  try {
    const teacher = await User.findOne({
      _id: req.params.id,
      schoolId: req.user.schoolId,
      role: 'teacher'
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    await teacher.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Teacher deleted successfully'
    });

  } catch (error) {
    console.error('deleteTeacher error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// ── @desc    Update teacher class-subject assignments
// ── @route   PUT /api/admin/teachers/:id
// ── @access  Admin only
const updateTeacher = async (req, res) => {
  try {
    const { classSubjects, qualification, employeeId, dateOfJoining, name, phone } = req.body;

    const teacher = await User.findOne({
      _id: req.params.id,
      schoolId: req.user.schoolId,
      role: 'teacher'
    });

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    if (name) teacher.name = name.trim();
    if (phone) teacher.phone = phone.trim();
    if (qualification !== undefined) teacher.teacherDetails.qualification = qualification.trim();
    if (employeeId) teacher.teacherDetails.employeeId = employeeId.trim();
    if (dateOfJoining) teacher.teacherDetails.dateOfJoining = new Date(dateOfJoining);

    if (classSubjects && Array.isArray(classSubjects)) {
      const seenClasses = new Set();
      for (const entry of classSubjects) {
        const { className, subjects } = entry;
        if (!VALID_CLASSES.includes(className)) {
          return res.status(400).json({ success: false, message: `Invalid class: ${className}` });
        }
        if (seenClasses.has(className)) {
          return res.status(400).json({ success: false, message: `Duplicate class: ${className}` });
        }
        seenClasses.add(className);
        if (!subjects || subjects.length === 0) {
          return res.status(400).json({ success: false, message: `No subjects for class ${className}` });
        }
      }
      teacher.teacherDetails.classSubjects = classSubjects;
    }

    await teacher.save();

    return res.status(200).json({
      success: true,
      message: 'Teacher updated successfully',
      data: teacher
    });
  } catch (error) {
    console.error('updateTeacher error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ========================================
// PARENT MANAGEMENT
// ========================================

// ── @desc    Get all parents for this school (for the Manage Parents page)
// ── @route   GET /api/admin/parents
// ── @access  Admin only
const getAllParents = async (req, res) => {
  try {
    const parents = await User.find({
      schoolId: req.user.schoolId,
      role: 'parent'
    })
      .select('-password')
      .populate('students', 'name class rollNumber')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: parents.length,
      data: parents
    });
  } catch (error) {
    console.error('getAllParents error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Delete a parent (cascade-cleans up linked Student records)
// ── @route   DELETE /api/admin/parents/:id
// ── @access  Admin only
//
// NOTE: The actual cascade cleanup (removing this parent from Student.parents,
// and deleting any Student left with zero parents) happens automatically via
// the pre('deleteOne', {document:true}) hook defined in models/User.js.
// This controller just needs to fetch the document and call .deleteOne() on
// it (NOT User.deleteOne({_id}) as a bare query — that would skip the hook).
const deleteParent = async (req, res) => {
  try {
    const parent = await User.findOne({
      _id: req.params.id,
      schoolId: req.user.schoolId,
      role: 'parent'
    });

    if (!parent) {
      return res.status(404).json({
        success: false,
        message: 'Parent not found'
      });
    }

    // IMPORTANT: call .deleteOne() on the fetched DOCUMENT (not User.deleteOne({...}))
    // so the cascade-cleanup hook in models/User.js actually fires.
    await parent.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Parent deleted successfully. Linked student records were cleaned up automatically.'
    });
  } catch (error) {
    console.error('deleteParent error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// ========================================
// PENDING REGISTRATION WORKFLOW
// (Student is created ONLY on approval — see approveRegistration below)
// ========================================

// ── @desc    Get all pending parent+student registrations
// ── @route   GET /api/admin/registrations/pending
// ── @access  Admin only
const getPendingRegistrations = async (req, res) => {
  try {
    const pending = await PendingRegistration.find({
      schoolId: req.user.schoolId,
      status: 'pending'
    })
      .populate('parentId', 'name email phone')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: pending.length,
      data: pending
    });
  } catch (error) {
    console.error('getPendingRegistrations error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Get one pending registration in full detail (for the review screen)
// ── @route   GET /api/admin/registrations/:id
// ── @access  Admin only
const getPendingRegistrationById = async (req, res) => {
  try {
    const registration = await PendingRegistration.findOne({
      _id: req.params.id,
      schoolId: req.user.schoolId
    }).populate('parentId', 'name email phone');

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found' });
    }

    return res.status(200).json({ success: true, data: registration });
  } catch (error) {
    console.error('getPendingRegistrationById error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Approve registration — creates Student, links parent, notifies
// ── @route   PUT /api/admin/registrations/:id/approve
// ── @access  Admin only
// ── Body:    { rollNumber: "1st-07" }
const approveRegistration = async (req, res) => {
  try {
    const { rollNumber } = req.body;

    if (!rollNumber || !rollNumber.trim()) {
      return res.status(400).json({ success: false, message: 'Roll number is required' });
    }

    const pending = await PendingRegistration.findOne({
      _id: req.params.id,
      schoolId: req.user.schoolId
    });

    if (!pending) {
      return res.status(404).json({ success: false, message: 'Pending registration not found' });
    }

    if (pending.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `This registration has already been ${pending.status}`
      });
    }

    // Roll number uniqueness check (manual entry, so guard against typos/duplicates)
    const rollExists = await Student.findOne({ rollNumber: rollNumber.trim() });
    if (rollExists) {
      return res.status(400).json({
        success: false,
        message: 'This roll number is already assigned to another student'
      });
    }

    const parent = await User.findOne({
      _id: pending.parentId,
      schoolId: req.user.schoolId,
      role: 'parent'
    });

    if (!parent) {
      return res.status(404).json({ success: false, message: 'Parent account not found' });
    }

    // 1. Create the REAL student now — for the first time in the whole flow
    const student = await Student.create({
      name: pending.studentName,
      class: pending.class,
      dateOfBirth: pending.dateOfBirth,
      gender: pending.gender,
      rollNumber: rollNumber.trim(),
      schoolId: pending.schoolId,
      parents: [parent._id],
      isVerified: true,
      status: 'Approved',
      verifiedBy: req.user._id,
      verifiedAt: new Date(),
      academicYear: '2024-2025'
    });

    // 2. Link student to parent + approve parent
    parent.students.push(student._id);
    parent.isApproved = true;
    parent.approvedBy = req.user._id;
    parent.approvedAt = new Date();
    await parent.save();

    // 3. Mark the pending registration resolved (kept for audit, not deleted)
    pending.status = 'approved';
    pending.rollNumberAssigned = rollNumber.trim();
    pending.reviewedBy = req.user._id;
    pending.reviewedAt = new Date();
    await pending.save();

    // 4. Notify parent — email
    try {
      await sendEmail({
        email: parent.email,
        subject: 'Admission Approved - Godamgaon Vidya Vahini',
        message:
`Dear ${parent.name},

Your registration has been approved.

Student: ${student.name}
Class: ${student.class}
Roll Number: ${student.rollNumber}

You can now log in to your parent account.

Regards,
Godamgaon Vidya Vahini`
      });
    } catch (emailErr) {
      console.error('Approval email failed (student still created successfully):', emailErr);
    }

    // 5. Notify parent — SMS (plug in your SMS provider here, e.g. Twilio/MSG91/Fast2SMS)
    // try {
    //   await sendSMS(parent.phone, `Dear ${parent.name}, your child ${student.name} has been admitted. Roll No: ${student.rollNumber}. - Godamgaon Vidya Vahini`);
    // } catch (smsErr) {
    //   console.error('Approval SMS failed:', smsErr);
    // }

    return res.status(200).json({
      success: true,
      message: 'Registration approved, student created, and parent notified',
      data: { parent, student }
    });
  } catch (error) {
    console.error('approveRegistration error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Reject a pending registration (no Student was ever created, no cleanup required)
// ── @route   PUT /api/admin/registrations/:id/reject
// ── @access  Admin only
// ── Body:    { reason: "Incomplete documents" }  (optional)
const rejectRegistration = async (req, res) => {
  try {
    const { reason } = req.body;

    const pending = await PendingRegistration.findOne({
      _id: req.params.id,
      schoolId: req.user.schoolId
    });

    if (!pending) {
      return res.status(404).json({ success: false, message: 'Pending registration not found' });
    }

    if (pending.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `This registration has already been ${pending.status}`
      });
    }

    pending.status = 'rejected';
    pending.rejectionReason = reason || '';
    pending.reviewedBy = req.user._id;
    pending.reviewedAt = new Date();
    await pending.save();

    // Parent account can never log in anyway (isApproved stays false forever),
    // so remove it — nothing else references it since no Student was ever created.
    // Fetch + .deleteOne() on the document (not a bare query) so the User model's
    // cascade hook runs consistently, even though there's nothing to cascade here.
    const rejectedParent = await User.findOne({ _id: pending.parentId, isApproved: false });
    if (rejectedParent) {
      await rejectedParent.deleteOne();
    }

    return res.status(200).json({
      success: true,
      message: 'Registration rejected'
    });
  } catch (error) {
    console.error('rejectRegistration error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Get all students (optionally filter by class, search by name)
// ── @route   GET /api/admin/students?class=3rd&search=ram
// ── @access  Admin only
const getAllStudents = async (req, res) => {
  try {
    const { class: className, search } = req.query;

    const query = {
      schoolId: req.user.schoolId,
      isActive: true
    };

    if (className) query.class = className;
    if (search) query.name = { $regex: search, $options: 'i' };

    const students = await Student.find(query)
      .populate('parents', 'name phone')
      .sort({ class: 1, rollNumber: 1 });

    return res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    console.error('getAllStudents error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ── @desc    Get summary stats for the Admin dashboard home screen
// ── @route   GET /api/admin/dashboard-stats
// ── @access  Admin only
const getDashboardStats = async (req, res) => {
  try {
    const schoolId = req.user.schoolId;

    const [
      totalStudents,
      totalTeachers,
      totalParents,
      pendingParentsCount,
      studentsByClassRaw
    ] = await Promise.all([
      Student.countDocuments({ schoolId, isActive: true }),
      User.countDocuments({ schoolId, role: 'teacher', isActive: true }),
      User.countDocuments({ schoolId, role: 'parent', isApproved: true }),
      User.countDocuments({ schoolId, role: 'parent', isApproved: false }),
      Student.aggregate([
        { $match: { schoolId, isActive: true } },
        { $group: { _id: '$class', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ])
    ]);

    const studentsByClass = studentsByClassRaw.map(c => ({
      className: c._id,
      count: c.count
    }));

    return res.status(200).json({
      success: true,
      data: {
        totalStudents,
        totalTeachers,
        totalParents,
        pendingParentsCount,
        studentsByClass
      }
    });
  } catch (error) {
    console.error('getDashboardStats error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  createTeacher,
  getAllTeachers,
  getTeacherById,
  updateTeacher,
  deleteTeacher,
  getAllParents,
  deleteParent,
  getPendingRegistrations,
  getPendingRegistrationById,
  approveRegistration,
  rejectRegistration,
  getAllStudents,
  getDashboardStats,
  getStudentsMarksOverview,
  getAllNotices,
  updateNotice,
  reviewNotice,
  deleteNotice
};