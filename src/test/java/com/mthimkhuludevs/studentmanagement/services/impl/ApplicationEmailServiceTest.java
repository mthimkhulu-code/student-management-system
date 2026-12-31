package com.mthimkhuludevs.studentmanagement.services.impl;

import com.mthimkhuludevs.studentmanagement.models.StudentApplication;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withUnauthorizedRequest;

class ApplicationEmailServiceTest {

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

    private ApplicationEmailService service(String apiKey) {
        return new ApplicationEmailService(apiKey, "admin@example.com", "Student Administration", builder);
    }

    private StudentApplication application() {
        StudentApplication application = mock(StudentApplication.class, RETURNS_DEEP_STUBS);
        when(application.getEmail()).thenReturn("applicant@example.com");
        return application;
    }

    @Test
    void sendsTheDecisionToBrevo() {
        server.expect(requestTo(ApplicationEmailService.BREVO_URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("api-key", "test-key"))
                .andExpect(jsonPath("$.sender.email").value("admin@example.com"))
                .andExpect(jsonPath("$.to[0].email").value("applicant@example.com"))
                .andExpect(jsonPath("$.subject").value("Update on your student application"))
                .andRespond(withSuccess());

        service("test-key").sendRejectionEmail(application(), "Entry requirements not met");

        server.verify();
    }

    @Test
    void failsWhenBrevoRejectsTheRequest() {
        server.expect(requestTo(ApplicationEmailService.BREVO_URL)).andRespond(withUnauthorizedRequest());

        assertThrows(IllegalStateException.class,
                () -> service("wrong-key").sendRejectionEmail(application(), "Reason"));
    }

    @Test
    void failsBeforeCallingBrevoWhenNotConfigured() {
        assertThrows(IllegalStateException.class,
                () -> service("").sendRejectionEmail(application(), "Reason"));

        server.verify();
    }
}
