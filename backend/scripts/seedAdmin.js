
// scripts/seedAdmin.js
// Purpose: Create the initial school and admin user.
// Run once using: npm run seed

const mongoose = require('mongoose');
const dotenv = require('dotenv');

const User = require('../models/User');
const School = require('../models/School');

dotenv.config();

const seedAdminAndSchool = async () => {
  try {
    // Validate required environment variables
    const requiredVariables = [
      'MONGO_URI',
      'SEED_ADMIN_EMAIL',
      'SEED_ADMIN_PASSWORD',
      'SEED_ADMIN_PHONE'
    ];

    for (const variable of requiredVariables) {
      if (!process.env[variable]) {
        throw new Error(`Missing environment variable: ${variable}`);
      }
    }

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Prevent accidental duplicate school creation
    const existingSchool = await School.findOne({
      name: 'Zilla Parishad Primary School, Godamgaon'
    });

    if (existingSchool) {
      throw new Error('School already exists. Seeding stopped.');
    }

    // Create School
    const school = await School.create({
      name: 'Zilla Parishad Primary School, Godamgaon',
      type: 'ZPP',
      address: {
        village: 'Godamgaon',
        taluka: 'Naigaon',
        district: 'Nanded',
        state: 'Maharashtra',
        pincode: '431709'
      },
      contact: {
        email: 'school@godamgaon.edu'
      },
      established: new Date('2000-01-01'),
      currentAcademicYear: '2026-2027'
    });

    console.log('School created:', school.name);

    // Create Admin User
    const admin = await User.create({
      name: 'Headmaster Admin',
      email: process.env.SEED_ADMIN_EMAIL,
      password: process.env.SEED_ADMIN_PASSWORD,
      phone: process.env.SEED_ADMIN_PHONE,
      role: 'admin',
      schoolId: school._id,
      isApproved: true,
      isActive: true
    });

    console.log('Admin user created successfully.');
    console.log('Admin email:', admin.email);
    console.log('Please use your configured password to log in.');

    await mongoose.disconnect();
    process.exit(0);

  } catch (error) {
    console.error('Seeding Error:', error.message);

    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
};

seedAdminAndSchool();
