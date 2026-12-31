package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.dto.response.StudentResponse;
import com.mthimkhuludevs.studentmanagement.models.StudentApplication;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Sends application decision emails through Brevo's HTTPS API.
 * SMTP is not used because some hosts, including Render's free tier, block its ports.
 */
@Service
public class ApplicationEmailService {

    private static final Logger log = LoggerFactory.getLogger(ApplicationEmailService.class);
    static final String BREVO_URL = "https://api.brevo.com/v3/smtp/email";

    private final String apiKey;
    private final String fromAddress;
    private final String fromName;
    private final RestClient restClient;

    @Autowired
    public ApplicationEmailService(
            @Value("${app.mail.brevo-api-key:}") String apiKey,
            @Value("${app.mail.from:}") String fromAddress,
            @Value("${app.mail.from-name:Student Administration}") String fromName) {
        this(apiKey, fromAddress, fromName, RestClient.builder().requestFactory(requestFactory()));
    }

    ApplicationEmailService(String apiKey, String fromAddress, String fromName, RestClient.Builder builder) {
        this.apiKey = apiKey;
        this.fromAddress = fromAddress;
        this.fromName = fromName;
        this.restClient = builder.build();
    }

    private static JdkClientHttpRequestFactory requestFactory() {
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(client);
        factory.setReadTimeout(Duration.ofSeconds(20));
        return factory;
    }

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
        if (apiKey.isBlank() || fromAddress.isBlank()) {
            throw new IllegalStateException(
                    "Email is not configured. Set BREVO_API_KEY and MAIL_FROM before processing applications.");
        }

        Map<String, Object> message = Map.of(
                "sender", Map.of("email", fromAddress, "name", fromName),
                "to", List.of(Map.of("email", recipient)),
                "subject", subject,
                "textContent", body);

        try {
            restClient.post()
                    .uri(BREVO_URL)
                    .header("api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(message)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            log.error("Brevo did not accept the application email: {}", ex.getMessage());
            throw new IllegalStateException("The application status email could not be sent. The application decision was not saved; please try again.", ex);
        }
    }
}
