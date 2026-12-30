package com.mthimkhuludevs.studentmanagement.services.impl;

/**
 * Immutable email payload published during an application decision.
 * Delivery is handled only after the database transaction commits.
 */
public record ApplicationEmailEvent(String recipient, String subject, String body) {
}
