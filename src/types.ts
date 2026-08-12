export type UserRole = "Student" | "Faculty" | "Admin";

export interface UserProfile {
  uid: string;
  fullname: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
  employeeId?: string;
  adminId?: string;
  assignedSubjects?: string[];
  createdAt: string;
}

export interface Subject {
  subject_id: string;
  name: string;
  code?: string;
  created_at: string;
  created_by: string;
}

export interface QuestionTranslation {
  question?: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
}

export interface Question {
  question_id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: "a" | "b" | "c" | "d";
  marks: number;
  difficulty?: "Easy" | "Medium" | "Hard" | string;
  subject: string;
  created_by: string;
  created_at: string;
  translations?: Record<string, QuestionTranslation>;
}

export interface Exam {
  exam_id: string;
  exam_name: string;
  subject: string;
  duration: number; // in minutes
  total_marks: number;
  passing_marks: number;
  start_time: string;
  end_time: string;
  status: "draft" | "active" | "completed";
  created_by: string;
}

export interface ExamSession {
  session_id: string;
  exam_id: string;
  student_id: string;
  start_time: string;
  submit_time?: string;
  status: "started" | "submitted" | "abandoned" | "Active" | "Completed" | string;
  attemptNumber?: number;
  totalAttempts?: number;
}

export interface Answer {
  answer_id: string;
  session_id: string;
  question_id: string;
  selected_option: "a" | "b" | "c" | "d" | "";
  is_correct: boolean;
  marks_obtained: number;
}

export interface ViolationSummary {
  fullscreenExit: number;
  tabSwitching: number;
  cameraDisabled: number;
  multipleFace: number;
  copyPaste: number;
  totalViolations: number;
  riskLevel: "Low" | "Medium" | "High";
}

export interface AppNotification {
  notification_id?: string;
  studentId: string;
  title: string;
  message: string;
  type: "info" | "warning" | "error" | "re_exam" | "cancelled" | string;
  read: boolean;
  timestamp: string;
  examId?: string;
}

export interface Result {
  result_id: string;
  session_id: string;
  student_id: string;
  exam_id: string;
  score: number;
  percentage: number;
  grade: string;
  result_status: "Pass" | "Fail";
  status: "Pending Faculty Review" | "Published" | "Re-Exam Required" | "Cancelled Due to Violations" | "Rejected" | string;
  reviewStatus?: "Pending Faculty Review" | "Published" | "Re-Exam Required" | "Cancelled Due to Violations" | string;
  decision?: "Approve Result" | "Request Re-Examination" | "Cancel Examination" | string;
  generated_at: string;
  submittedAt?: string;
  attemptNumber?: number;
  totalAttempts?: number;
  approvedBy?: string;
  approvedAt?: string;
  cancelledBy?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  reExamReason?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  remarks?: string;
  violationSummary?: ViolationSummary;
}

export interface ProctorLog {
  log_id?: string;
  sessionId: string;
  studentId: string;
  examId: string;
  eventType?: string;
  violationType?: "Tab Switch" | "Camera Disabled" | "Multiple Face" | "fullscreen_exit" | "multiple_faces" | "camera_disabled" | "tab_switch" | string;
  warningCount?: number;
  timestamp: string;
  status?: string;
  details?: string;
  remarks?: string;
  autoSubmitted?: boolean;
}

