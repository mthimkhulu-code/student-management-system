package com.mthimkhuludevs.studentmanagement.repository;
import com.mthimkhuludevs.studentmanagement.models.StudentApplication;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
public interface StudentApplicationRepository extends JpaRepository<StudentApplication,Long> {
 List<StudentApplication> findAllByOrderBySubmittedAtDesc();
 boolean existsByEmailIgnoreCaseAndStatus(String email,String status);
 @Lock(LockModeType.PESSIMISTIC_WRITE)
 @Query("select a from StudentApplication a where a.applicationId = :id")
 Optional<StudentApplication> findByIdForUpdate(@Param("id") Long id);
}