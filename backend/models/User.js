// ========================================
// FILE: backend/models/User.js
// ========================================
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ── Sub-schema: one class → many subjects ──────────────────────────────────
const classSubjectSchema = new mongoose.Schema(
  {
    className: {
      type: String,
      enum: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'],
      required: true
    },
    subjects: {
      type: [String],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'At least one subject is required per class'
      }
    }
  },
  { _id: false }
);

// ── Main User Schema ───────────────────────────────────────────────────────
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email'
      ]
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit phone number']
    },
    role: {
      type: String,
      enum: ['admin', 'teacher', 'parent'],
      required: true
    },
    schoolId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'School',
      required: true
    },
    isApproved: {
      type: Boolean,
      default: function () {
        return this.role === 'admin' || this.role === 'teacher';
      }
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date,

    // ── Teacher-specific details ─────────────────────────────────────────
    teacherDetails: {
      employeeId: {
        type: String,
        sparse: true // allows multiple nulls but enforces uniqueness when set
      },
      qualification: String,

      /**
       * classSubjects — replaces the old flat `subjects` + `assignedClasses`.
       *
       * Structure:
       *   [
       *     { className: '5th', subjects: ['Math', 'Science'] },
       *     { className: '6th', subjects: ['Math'] }
       *   ]
       *
       * This lets the teacher dashboard, homework, and marks pages
       * derive BOTH the assigned classes AND the exact subjects per class
       * from a single source of truth.
       */
      classSubjects: {
        type: [classSubjectSchema],
        default: []
      },

      dateOfJoining: {
        type: Date,
        default: Date.now
      }
    },

    // ── Parent-specific: linked students ────────────────────────────────
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student'
      }
    ],

    // ── Auth helpers ─────────────────────────────────────────────────────
    resetPasswordToken: String,
    resetPasswordExpire: Date,

    isActive: {
      type: Boolean,
      default: true
    },
    lastLogin: Date
  },
  { timestamps: true }
);

// ── Virtual: flat list of assigned class names (convenience) ──────────────
// Usage: teacher.assignedClasses → ['5th', '6th']
userSchema.virtual('assignedClasses').get(function () {
  if (this.role !== 'teacher' || !this.teacherDetails?.classSubjects) return [];
  return this.teacherDetails.classSubjects.map((cs) => cs.className);
});

// ── Virtual: flat list of all unique subjects across all classes ──────────
// Usage: teacher.allSubjects → ['Math', 'Science']
userSchema.virtual('allSubjects').get(function () {
  if (this.role !== 'teacher' || !this.teacherDetails?.classSubjects) return [];
  const subjectSet = new Set();
  this.teacherDetails.classSubjects.forEach((cs) =>
    cs.subjects.forEach((s) => subjectSet.add(s))
  );
  return [...subjectSet];
});

// ── Helper method: get subjects for a specific class ─────────────────────
// Usage: teacher.getSubjectsForClass('5th') → ['Math', 'Science']
userSchema.methods.getSubjectsForClass = function (className) {
  if (!this.teacherDetails?.classSubjects) return [];
  const entry = this.teacherDetails.classSubjects.find(
    (cs) => cs.className === className
  );
  return entry ? entry.subjects : [];
};

// ── Helper method: check if teacher is assigned to a class+subject ────────
// Usage: teacher.isAssignedTo('5th', 'Math') → true/false
userSchema.methods.isAssignedTo = function (className, subject) {
  const subjects = this.getSubjectsForClass(className);
  return subject ? subjects.includes(subject) : subjects.length > 0;
};

// ── Password hashing ──────────────────────────────────────────────────────
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ============================================================================
// ── NEW: Cascade cleanup when a parent User is deleted ─────────────────────
// ============================================================================
// Problem this solves: deleting a parent User did NOT remove/unlink the
// Student documents referencing them, so deleted parents' children kept
// showing up in the admin dashboard (dangling Student.parents references).
//
// This covers the two most common Mongoose delete call patterns:
//   1. User.findByIdAndDelete(id) / User.findOneAndDelete({...})
//   2. userDoc.deleteOne()  (calling .deleteOne() on an already-fetched doc)
//
// Rule implemented:
//   - If the deleted parent was the ONLY parent on a Student → delete that
//     Student (an orphaned student record with zero parents is invalid).
//   - If the Student has other parent(s) linked → just remove this parent's
//     id from Student.parents, keep the Student.
// ============================================================================

async function cascadeDeleteParentLinks(user) {
  if (!user || user.role !== 'parent' || !user.students?.length) return;

  const Student = mongoose.model('Student');

  for (const studentId of user.students) {
    const student = await Student.findById(studentId);
    if (!student) continue;

    // Remove this parent's id from the student's parents[] array
    student.parents = student.parents.filter(
      (parentId) => parentId.toString() !== user._id.toString()
    );

    if (student.parents.length === 0) {
      // No parents left on this student → orphaned, remove it
      await Student.findByIdAndDelete(student._id);
    } else {
      // Other parent(s) still linked → keep the student, just unlink this one
      await student.save();
    }
  }
}

// Handles: User.findByIdAndDelete(id), User.findOneAndDelete({ ... })
userSchema.pre('findOneAndDelete', async function (next) {
  try {
    const userToDelete = await this.model.findOne(this.getQuery());
    await cascadeDeleteParentLinks(userToDelete);
    next();
  } catch (err) {
    next(err);
  }
});

// Handles: someUserDoc.deleteOne()  (called directly on a fetched document)
userSchema.pre('deleteOne', { document: true, query: false }, async function (next) {
  try {
    await cascadeDeleteParentLinks(this);
    next();
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// ── END: Cascade cleanup block ──────────────────────────────────────────────
// ============================================================================

// ── Instance methods ──────────────────────────────────────────────────────
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.getSignedJwtToken = function () {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { id: this._id, role: this.role, schoolId: this.schoolId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );
};

userSchema.methods.getResetPasswordToken = function () {
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(20).toString('hex');
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;
  return resetToken;
};

module.exports = mongoose.model('User', userSchema);