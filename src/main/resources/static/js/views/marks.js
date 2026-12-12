// Compatibility entry point: marks now belong to configurable course assessments.
import { openEnrollmentMarks } from './assessments.js';

export function openMarks({ enrolment, onSaved }) {
  return openEnrollmentMarks(enrolment, onSaved);
}
