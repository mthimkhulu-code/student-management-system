package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.response.StudentResponse;
import com.mthimkhuludevs.studentmanagement.models.StudentApplication;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ApplicationEmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${app.mail.from:${spring.mail.username:}}")
    private String fromAddress;

    public void sendAdmissionEmail(StudentApplication application, StudentResponse student) {
        String subject = "Your student application has been approved";
        String body = """
                Dear %s %s,

                We are pleased to inform you that your application has been APPROVED.

                Application reference: %s
                Programme: %s
                Student number: %s

                Your student account has been created. Use the following details to sign in:

                Username: %s
                Temporary password: %s

                You will be required to change your temporary password after signing in.
                Please keep these details private and do not share them with anyone.

                Welcome to the institution.

                Student Administration
                """.formatted(
                application.getFirstName(),
                application.getLastName(),
                application.getReferenceNumber(),
                application.getProgram().getProgramName(),
                student.getStudentNumber(),
                student.getUsername(),
                student.getTemporaryPassword());

        send(application.getEmail(), subject, body);
    }

    public void sendRejectionEmail(StudentApplication application, String reason) {
        String subject = "Update on your student application";
        String body = """
                Dear %s %s,

                Thank you for applying to the institution.

                After reviewing your application, we regret to inform you that it has NOT been approved.

                Application reference: %s
                Programme: %s

                Reason:
                %s

                If you believe this decision was made in error or need clarification, please contact Student Administration.

                Regards,
                Student Administration
                """.formatted(
                application.getFirstName(),
                application.getLastName(),
                application.getReferenceNumber(),
                application.getProgram().getProgramName(),
                reason);

        send(application.getEmail(), subject, body);
    }

    private void send(String recipient, String subject, String body) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            throw new IllegalStateException(
                    "Email is not configured. Set MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD and MAIL_FROM before processing applications.");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        if (fromAddress != null && !fromAddress.isBlank()) {
            message.setFrom(fromAddress);
        }
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText(body);

        try {
            mailSender.send(message);
        } catch (MailException ex) {
            throw new IllegalStateException("The application status email could not be sent. The application decision was not saved; please try again.", ex);
        }
    }
}
