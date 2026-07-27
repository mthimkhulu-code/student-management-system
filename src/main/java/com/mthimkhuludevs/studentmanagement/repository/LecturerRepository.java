package com.mthimkhuludevs.studentmanagement.repository;


import com.mthimkhuludevs.studentmanagement.models.Lecturer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LecturerRepository extends JpaRepository<Lecturer, Long> {
}