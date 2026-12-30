// Which page each role gets for each section of the app.
import { adminDashboard, lecturerDashboard, studentDashboard } from './dashboard.js';
import { studentsList, studentDetail, applicationsList, lecturersList, lecturerDetail, departmentsList, programmesList, programmeDetail, coursesList, enrolmentsList, marksList } from './admin.js';
import { courseCards, courseDetail } from './course.js';
import { myGrades } from './student.js';

export const VIEWS = {
  ADMIN: {
    '': { list: adminDashboard },
    students: { list: studentsList, detail: studentDetail },
    admissions: { list: applicationsList },
    lecturers: { list: lecturersList, detail: lecturerDetail },
    courses: { list: coursesList, detail: courseDetail },
    programmes: { list: programmesList, detail: programmeDetail },
    departments: { list: departmentsList },
    enrolments: { list: enrolmentsList },
    grades: { list: marksList },
  },
  LECTURER: {
    '': { list: lecturerDashboard },
    courses: { list: courseCards, detail: courseDetail },
    students: { list: studentsList, detail: studentDetail },
    grades: { list: marksList },
  },
  STUDENT: {
    '': { list: studentDashboard },
    courses: { list: courseCards, detail: courseDetail },
    grades: { list: myGrades },
  },
};
