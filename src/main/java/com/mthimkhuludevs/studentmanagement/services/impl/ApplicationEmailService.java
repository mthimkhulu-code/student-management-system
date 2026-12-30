package com.mthimkhuludevs.studentmanagement.services.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mthimkhuludevs.studentmanagement.dto.response.StudentResponse;
import com.mthimkhuludevs.studentmanagement.models.StudentApplication;
import jakarta.mail.Message;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Properties;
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
    private static final String GMAIL_SEND_URL =
            "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
    private static final String GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private final ApplicationEventPublisher eventPublisher;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final ObjectMapper objectMapper;

    @Value("${app.mail.from:${spring.mail.username:}}")
    private String fromAddress;

    @Value("${app.mail.gmail.client-id:}")
    private String googleClientId;

    @Value("${app.mail.gmail.client-secret:}")
    private String googleClientSecret;

    @Value("${app.mail.gmail.refresh-token:}")
    private String googleRefreshToken;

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
            if (isGmailApiConfigured()) {
                sendWithGmailApi(event);
            } else {
                sendWithSmtp(event);
            }
            log.info("Application decision email sent successfully to {}", event.recipient());
        } catch (Exception ex) {
            // Email delivery must never undo an admission or rejection already committed to the database.
            log.error("Could not deliver application decision email to {}: {}",
                    event.recipient(), ex.getMessage());
        }
    }

    private boolean isGmailApiConfigured() {
        return hasText(googleClientId) && hasText(googleClientSecret)
                && hasText(googleRefreshToken) && hasText(fromAddress);
    }

    private void sendWithGmailApi(ApplicationEmailEvent event) throws Exception {
        String accessToken = refreshGoogleAccessToken();

        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        mimeMessage.setFrom(new InternetAddress(fromAddress));
        mimeMessage.setRecipients(Message.RecipientType.TO, InternetAddress.parse(event.recipient()));
        mimeMessage.setSubject(event.subject(), StandardCharsets.UTF_8.name());
        mimeMessage.setText(event.body(), StandardCharsets.UTF_8.name());
        mimeMessage.saveChanges();

        ByteArrayOutputStream output = new ByteArrayOutputStream();
        mimeMessage.writeTo(output);
        String rawMessage = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(output.toByteArray());

        String payload = objectMapper.writeValueAsString(
                java.util.Map.of("raw", rawMessage));

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(GMAIL_SEND_URL))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + accessToken)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        HttpResponse<String> response = HTTP_CLIENT.send(
                request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Gmail API returned HTTP "
                    + response.statusCode() + ": " + response.body());
        }
    }

    private String refreshGoogleAccessToken() throws IOException, InterruptedException {
        String form = "client_id=" + encode(googleClientId)
                + "&client_secret=" + encode(googleClientSecret)
                + "&refresh_token=" + encode(googleRefreshToken)
                + "&grant_type=refresh_token";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(GOOGLE_TOKEN_URL))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();

        HttpResponse<String> response = HTTP_CLIENT.send(
                request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Google token refresh failed with HTTP "
                    + response.statusCode() + ": " + response.body());
        }

        JsonNode tokenResponse = objectMapper.readTree(response.body());
        String accessToken = tokenResponse.path("access_token").asText();

        if (!hasText(accessToken)) {
            throw new IllegalStateException("Google did not return an access token.");
        }

        return accessToken;
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private void sendWithSmtp(ApplicationEmailEvent event) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            throw new IllegalStateException(
                    "Email is not configured. Set the Gmail API credentials or configure SMTP.");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        if (hasText(fromAddress)) {
            message.setFrom(fromAddress);
        }
        message.setTo(event.recipient());
        message.setSubject(event.subject());
        message.setText(event.body());
        mailSender.send(message);
    }
}
