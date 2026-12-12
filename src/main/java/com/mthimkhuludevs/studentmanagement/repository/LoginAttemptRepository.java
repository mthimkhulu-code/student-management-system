package com.mthimkhuludevs.studentmanagement.repository;

import com.mthimkhuludevs.studentmanagement.models.LoginAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LoginAttemptRepository extends JpaRepository<LoginAttempt, String> {
}
