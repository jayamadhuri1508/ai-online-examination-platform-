import {
  getUserProfile,
  updateUserProfile,
  getAllUsers,
  deleteUserProfile,
  assignFacultyToSubject,
  getAssignedSubjects,
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  getQuestions,
  getQuestionsByAssignedSubjects,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  getExams,
  createExam,
  updateExamStatus,
  deleteExam,
  createExamSession,
  getExamSession,
  updateExamSession,
  submitAnswer,
  saveResult,
  getStudentResults,
  getAllResults,
  getActiveExams,
  startExam,
  submitExam,
  viewResults,
  logProctorEvent,
  getProctorLogs
} from "../firebase/firestore";
import { UserProfile, Subject, Question, Exam, ExamSession, Answer, Result, ProctorLog } from "../types";

export const firestoreService = {
  // User Management & RBAC
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    return await getUserProfile(uid);
  },
  async updateUserProfile(profile: UserProfile): Promise<void> {
    return await updateUserProfile(profile);
  },
  async getAllUsers(): Promise<UserProfile[]> {
    return await getAllUsers();
  },
  async deleteUserProfile(uid: string): Promise<void> {
    return await deleteUserProfile(uid);
  },
  async assignFacultyToSubject(facultyUid: string, assignedSubjects: string[]): Promise<void> {
    return await assignFacultyToSubject(facultyUid, assignedSubjects);
  },
  async getAssignedSubjects(facultyUid: string): Promise<string[]> {
    return await getAssignedSubjects(facultyUid);
  },

  // Subjects Management
  async getSubjects(): Promise<Subject[]> {
    return await getSubjects();
  },
  async createSubject(subject: Omit<Subject, "subject_id">): Promise<Subject> {
    return await createSubject(subject);
  },
  async updateSubject(subject: Subject): Promise<void> {
    return await updateSubject(subject);
  },
  async deleteSubject(subjectId: string): Promise<void> {
    return await deleteSubject(subjectId);
  },

  // Questions Bank
  async getQuestions(subject?: string, examId?: string): Promise<Question[]> {
    return await getQuestions(subject, examId);
  },
  async getQuestionsByAssignedSubjects(assignedSubjects: string[]): Promise<Question[]> {
    return await getQuestionsByAssignedSubjects(assignedSubjects);
  },
  async createQuestion(question: Omit<Question, "question_id">): Promise<Question> {
    return await createQuestion(question);
  },
  async updateQuestion(question: Question): Promise<void> {
    return await updateQuestion(question);
  },
  async deleteQuestion(questionId: string): Promise<void> {
    return await deleteQuestion(questionId);
  },

  // Exams Management
  async getExams(): Promise<Exam[]> {
    return await getExams();
  },
  async getActiveExams(): Promise<Exam[]> {
    return await getActiveExams();
  },
  async createExam(exam: Omit<Exam, "exam_id">): Promise<Exam> {
    return await createExam(exam);
  },
  async updateExamStatus(examId: string, status: Exam["status"]): Promise<void> {
    return await updateExamStatus(examId, status);
  },
  async deleteExam(examId: string): Promise<void> {
    return await deleteExam(examId);
  },

  // Exam Sessions & Student Workflows
  async startExam(examId: string, studentId: string): Promise<ExamSession> {
    return await startExam(examId, studentId);
  },
  async createExamSession(session: Omit<ExamSession, "session_id">): Promise<ExamSession> {
    return await createExamSession(session);
  },
  async getExamSession(sessionId: string): Promise<ExamSession | null> {
    return await getExamSession(sessionId);
  },
  async updateExamSession(session: ExamSession): Promise<void> {
    return await updateExamSession(session);
  },

  // Answers & Results
  async submitAnswer(answer: Omit<Answer, "answer_id">): Promise<Answer> {
    return await submitAnswer(answer);
  },
  async submitExam(
    sessionId: string,
    selectedAnswers: Record<string, "a" | "b" | "c" | "d" | "">,
    questionsList: Question[]
  ): Promise<Result> {
    return await submitExam(sessionId, selectedAnswers, questionsList);
  },
  async saveResult(result: Omit<Result, "result_id">): Promise<Result> {
    return await saveResult(result);
  },
  async getStudentResults(studentId: string): Promise<Result[]> {
    return await getStudentResults(studentId);
  },
  async viewResults(studentId: string): Promise<Result[]> {
    return await viewResults(studentId);
  },
  async getAllResults(): Promise<Result[]> {
    return await getAllResults();
  },

  // Live Video Monitoring & Proctoring
  async logProctorEvent(log: Omit<ProctorLog, "log_id">): Promise<ProctorLog> {
    return await logProctorEvent(log);
  },
  async getProctorLogs(sessionId?: string): Promise<ProctorLog[]> {
    return await getProctorLogs(sessionId);
  }
};

