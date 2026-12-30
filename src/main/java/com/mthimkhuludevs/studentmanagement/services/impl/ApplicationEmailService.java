package com.mthimkhuludevs.studentmanagement.services.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentResponse;
import com.mthimkhuludevs.studentmanagement.models.StudentApplication;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Service
@RequiredArgsConstructor
public class ApplicationEmailService {

    private static final Logger log = LoggerFactory.getLogger(ApplicationEmailService.class);
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    private final ApplicationEventPublisher eventPublisher;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final ObjectMapper objectMapper;

    @Value("${app.mail.from:${spring.mail.username:}}")
    private String fromAddress;

    @Value("${app.mail.resend-api-key:}")
    private String resendApiKey;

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

        eventPublisher.publishEvent(new ApplicationEmailEvent(application.getEmail(), subject, body));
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

        eventPublisher.publishEvent(new ApplicationEmailEvent(application.getEmail(), subject, body));
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void deliver(ApplicationEmailEvent event) {
        try {
            if (resendApiKey != null && !resendApiKey.isBlank()) {
                sendWithResend(event);
            } else {
                sendWithSmtp(event);
            }
            log.info("Application decision email queued for delivery to {}", event.recipient());
        } catch (Exception ex) {
            // Email delivery must never undo an admission or rejection already committed to the database.
            log.error("Could not deliver application decision email to {}: {}",
                    event.recipient(), ex.getMessage());
        }
    }

    private void sendWithResend(ApplicationEmailEvent event) throws IOException, InterruptedException {
        if (fromAddress == null || fromAddress.isBlank()) {
            throw new IllegalStateException("MAIL_FROM must be set to a verified sender address for Resend.");
        }

        String payload = objectMapper.writeValueAsString(Map.of(
                "from", fromAddress,
                "to", List.of(event.recipient()),
                "subject", event.subject(),
                "text", event.body()));

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("https://api.resend.com/emails"))
                .timeout(Duration.ofSeconds(12))
                .header("Authorization", "Bearer " + resendApiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        HttpResponse<String> response = HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Resend returned HTTP " + response.statusCode()
                    + ": " + response.body());
        }
    }

    private void sendWithSmtp(ApplicationEmailEvent event) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            throw new IllegalStateException(
                    "Email is not configured. Set RESEND_API_KEY and MAIL_FROM, or configure SMTP.");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        if (fromAddress != null && !fromAddress.isBlank()) {
            message.setFrom(fromAddress);
        }
        message.setTo(event.recipient());
        message.setSubject(event.subject());
        message.setText(event.body());
        mailSender.send(message);
    }
}
