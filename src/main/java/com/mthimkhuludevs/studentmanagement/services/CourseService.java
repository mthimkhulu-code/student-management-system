package com.mthimkhuludevs.studentmanagement.services;



import com.mthimkhuludevs.studentmanagement.dto.requests.CourseRequest;
import com.mthimkhuludevs.studentmanagement.dto.response.CourseResponse;

import java.util.List;

public interface CourseService {

    CourseResponse createCourse(CourseRequest request);

    CourseResponse updateCourse(Long id, CourseRequest request);

    CourseResponse getCourseById(Long id);

    List<CourseResponse> getAllCourses();

    void deleteCourse(Long id);

    List<CourseResponse> getMyCourses();
}
