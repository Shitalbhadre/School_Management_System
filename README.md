
# Godamgaon Vidya Vahini
### A MERN Stack-Based School Management System

## About the Project

Godamgaon Vidya Vahini is a web-based School Management System developed to simplify and digitize the daily activities of a Zilla Parishad (ZP) school.

The system provides a centralized platform for managing school information, students, teachers, parents, attendance, homework, marks, announcements, and other academic activities.

It provides separate dashboards for four types of users:
- Admin / Headmaster
- Teacher
- Student
- Parent

The main objective of this project is to improve communication, reduce manual paperwork, and make school management more organized and accessible.

## User Roles

### 1. Admin / Headmaster
- Manage school information.
- Manage teachers.
- Approve student registrations.
- Assign unique roll numbers to students.
- Manage and monitor school activities.
- Access administrative dashboards.

### 2. Teacher
- Access assigned teaching features.
- Manage student attendance.
- Share homework.
- Enter and manage student marks.
- View relevant student information.

### 3. Student
- Access their academic information.
- View attendance.
- View homework.
- Check marks and results.
- View school announcements.

### 4. Parent
- Register and access their account after approval.
- View information about their children.
- Monitor attendance.
- View homework and academic performance.
- Receive school-related updates.

## Main Features

- Role-Based Authentication and Authorization
- Separate Dashboards for Admin, Teacher, Student and Parent
- Student Registration and Approval
- Teacher Management
- Student Management
- Attendance Management
- Homework Management
- Marks and Results Management
- Announcements
- Parent-Student Relationship Management
- Secure Password Handling
- JWT-Based Authentication

## Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- JavaScript
- Axios

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcrypt

### Database
- MongoDB Atlas

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Postman

## Project Structure

```text
godamgaon-vidya-vahini/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

Make sure you have installed:
- Node.js
- npm
- Git
- MongoDB Atlas account

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/godamgaon-vidya-vahini.git
```

### 2. Navigate to the Project

```bash
cd godamgaon-vidya-vahini
```

### 3. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file in the backend folder and configure the required environment variables.

Example:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Add any other environment variables required by your backend.

Start the backend:

```bash
npm start
```

### 4. Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file in the frontend folder if required.

Example:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

The frontend will generally run at:

http://localhost:5173

## Environment Variables

For security reasons, environment files are not included in this repository.

Configure the required environment variables locally before running the application.

## Future Enhancements

- Online fee management.
- SMS and email notifications.
- Improved analytics and reports.
- Mobile-friendly enhancements.
- Additional academic management features.

## Developer

**Shital Namdev Bhadre**

Final Year Information Technology Student

SGGS Institute of Engineering and Technology, Nanded

## License

This project is developed for academic purposes.
