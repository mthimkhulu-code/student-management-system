package com.mthimkhuludevs.studentmanagement.repository;


import com.mthimkhuludevs.studentmanagement.models.Grade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GradeRepository extends JpaRepository<Grade, Long> {
}