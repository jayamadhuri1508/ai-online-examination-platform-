import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  query, 
  where,
  deleteDoc
} from "firebase/firestore";
import { db as realDb, isSimulated } from "./firebaseConfig";
import { mockStore } from "./mockStore";
import { UserProfile, Question, Exam, ExamSession, Answer, Result, Subject, ProctorLog, ViolationSummary, AppNotification } from "../types";

// --- Users helper ---
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (isSimulated) {
    return mockStore.getUser(uid);
  }
  if (!realDb) return null;
  const docRef = doc(realDb, "users", uid);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? (docSnap.data() as UserProfile) : null;
}

export async function updateUserProfile(profile: UserProfile): Promise<void> {
  if (isSimulated) {
    return mockStore.saveUser(profile);
  }
  if (!realDb) return;
  await setDoc(doc(realDb, "users", profile.uid), profile);
}

export async function assignFacultyToSubject(facultyUid: string, assignedSubjects: string[]): Promise<void> {
  if (isSimulated) {
    const user = await mockStore.getUser(facultyUid);
    if (user) {
      user.assignedSubjects = assignedSubjects;
      await mockStore.saveUser(user);
    }
    return;
  }
  if (!realDb) return;
  const docRef = doc(realDb, "users", facultyUid);
  await updateDoc(docRef, { assignedSubjects });
}

export async function getAssignedSubjects(facultyUid: string): Promise<string[]> {
  const user = await getUserProfile(facultyUid);
  return user?.assignedSubjects || [];
}

// --- Question Bank Helpers ---
export async function getQuestions(subject?: string, examId?: string): Promise<Question[]> {
  await ensureAllSeeded();
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Question>("sim_questions");
    let filtered = list;
    if (subject || examId) {
      filtered = list.filter(q => {
        const matchSubject = subject ? q.subject?.trim().toLowerCase() === subject.trim().toLowerCase() : false;
        const matchExam = examId ? ((q as any).exam_id === examId || (q as any).examId === examId) : false;
        return matchSubject || matchExam;
      });
    }
    return filtered;
  }
  if (!realDb) return [];
  const colRef = collection(realDb, "questionBank");
  const snap = await getDocs(colRef);
  let questions = snap.docs.map(doc => ({ question_id: doc.id, ...doc.data() } as Question));

  if (subject || examId) {
    questions = questions.filter(q => {
      const matchSubject = subject ? q.subject?.trim().toLowerCase() === subject.trim().toLowerCase() : false;
      const matchExam = examId ? ((q as any).exam_id === examId || (q as any).examId === examId) : false;
      return matchSubject || matchExam;
    });
  }
  return questions;
}

export async function createQuestion(question: Omit<Question, "question_id">): Promise<Question> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Question>("sim_questions");
    const newId = "q_" + Math.random().toString(36).substring(2, 11);
    const item: Question = { ...question, question_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_questions", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "questionBank");
  const docRef = await addDoc(colRef, question);
  return { ...question, question_id: docRef.id };
}

export async function updateQuestion(question: Question): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Question>("sim_questions");
    const updated = list.map(q => q.question_id === question.question_id ? question : q);
    mockStore.saveArrayCollection("sim_questions", updated);
    return;
  }
  if (!realDb) return;
  const docRef = doc(realDb, "questionBank", question.question_id);
  await setDoc(docRef, question);
}

export async function deleteQuestion(questionId: string): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Question>("sim_questions");
    const filtered = list.filter(q => q.question_id !== questionId);
    mockStore.saveArrayCollection("sim_questions", filtered);
    return;
  }
  if (!realDb) return;
  await deleteDoc(doc(realDb, "questionBank", questionId));
}

// --- Exams Helpers ---
export async function getExams(): Promise<Exam[]> {
  await ensureAllSeeded();
  if (isSimulated) {
    return mockStore.getArrayCollection<Exam>("sim_exams");
  }
  if (!realDb) return [];
  const snap = await getDocs(collection(realDb, "exams"));
  return snap.docs.map(doc => ({ exam_id: doc.id, ...doc.data() } as Exam));
}

export async function createExam(exam: Omit<Exam, "exam_id">): Promise<Exam> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Exam>("sim_exams");
    const newId = "exam_" + Math.random().toString(36).substring(2, 11);
    const item: Exam = { ...exam, exam_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_exams", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "exams");
  const docRef = await addDoc(colRef, exam);
  return { ...exam, exam_id: docRef.id };
}

export async function updateExam(exam: Exam): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Exam>("sim_exams");
    const updated = list.map(e => e.exam_id === exam.exam_id ? exam : e);
    mockStore.saveArrayCollection("sim_exams", updated);
    return;
  }
  if (!realDb) return;
  const docRef = doc(realDb, "exams", exam.exam_id);
  await setDoc(docRef, exam);
}

export async function deleteExam(examId: string): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Exam>("sim_exams");
    const filtered = list.filter(e => e.exam_id !== examId);
    mockStore.saveArrayCollection("sim_exams", filtered);
    return;
  }
  if (!realDb) return;
  await deleteDoc(doc(realDb, "exams", examId));
}

export async function updateExamStatus(examId: string, status: Exam["status"]): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Exam>("sim_exams");
    const updated = list.map(e => e.exam_id === examId ? { ...e, status } : e);
    mockStore.saveArrayCollection("sim_exams", updated);
    return;
  }
  if (!realDb) return;
  await updateDoc(doc(realDb, "exams", examId), { status });
}

// --- Exam Sessions Helpers ---
export async function createExamSession(session: Omit<ExamSession, "session_id">): Promise<ExamSession> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
    const newId = "session_" + Math.random().toString(36).substring(2, 11);
    const item: ExamSession = { ...session, session_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_exam_sessions", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "examSessions");
  const docRef = await addDoc(colRef, session);
  return { ...session, session_id: docRef.id };
}

export async function getExamSession(sessionId: string): Promise<ExamSession | null> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
    return list.find(s => s.session_id === sessionId) || null;
  }
  if (!realDb) return null;
  const docSnap = await getDoc(doc(realDb, "examSessions", sessionId));
  return docSnap.exists() ? ({ session_id: docSnap.id, ...docSnap.data() } as ExamSession) : null;
}

export async function getStudentExamSessions(studentId: string): Promise<ExamSession[]> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
    return list.filter(s => s.student_id === studentId);
  }
  if (!realDb) return [];
  const colRef = collection(realDb, "examSessions");
  const q = query(colRef, where("student_id", "==", studentId));
  const snap = await getDocs(q);
  return snap.docs.map(doc => ({ session_id: doc.id, ...doc.data() } as ExamSession));
}

export async function getAllExamSessions(): Promise<ExamSession[]> {
  if (isSimulated) {
    return mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
  }
  if (!realDb) return [];
  const colRef = collection(realDb, "examSessions");
  const snap = await getDocs(colRef);
  return snap.docs.map(doc => ({ session_id: doc.id, ...doc.data() } as ExamSession));
}

export async function updateExamSession(session: ExamSession): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
    const updated = list.map(s => s.session_id === session.session_id ? session : s);
    mockStore.saveArrayCollection("sim_exam_sessions", updated);
    return;
  }
  if (!realDb) return;
  const docRef = doc(realDb, "examSessions", session.session_id);
  const { session_id, ...data } = session;
  await setDoc(docRef, data, { merge: true });
}

// --- Answers Helpers ---
export async function submitAnswer(answer: Omit<Answer, "answer_id">): Promise<Answer> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Answer>("sim_answers");
    const newId = "ans_" + Math.random().toString(36).substring(2, 11);
    const item: Answer = { ...answer, answer_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_answers", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "answers");
  const docRef = await addDoc(colRef, answer);
  return { ...answer, answer_id: docRef.id };
}

export async function getSessionAnswers(sessionId: string): Promise<Answer[]> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Answer>("sim_answers");
    return list.filter(a => a.session_id === sessionId);
  }
  if (!realDb) return [];
  const colRef = collection(realDb, "answers");
  const q = query(colRef, where("session_id", "==", sessionId));
  const snap = await getDocs(q);
  return snap.docs.map(doc => ({ answer_id: doc.id, ...doc.data() } as Answer));
}

// --- Results Helpers ---
export async function saveResult(result: Omit<Result, "result_id">): Promise<Result> {
  const resultWithStatus = {
    ...result,
    status: result.status || "Pending Faculty Review"
  };
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Result>("sim_results");
    const newId = "res_" + Math.random().toString(36).substring(2, 11);
    const item: Result = { ...resultWithStatus, result_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_results", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "results");
  const docRef = await addDoc(colRef, resultWithStatus);
  return { ...resultWithStatus, result_id: docRef.id };
}

export async function updateResult(result: Result): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Result>("sim_results");
    const updated = list.map(r => r.result_id === result.result_id ? result : r);
    mockStore.saveArrayCollection("sim_results", updated);
    return;
  }
  if (!realDb) return;
  const docRef = doc(realDb, "results", result.result_id);
  const { result_id, ...data } = result;
  await setDoc(docRef, data, { merge: true });
}

export async function approveResult(
  resultId: string, 
  facultyName: string, 
  violationSummary?: ViolationSummary,
  remarks?: string
): Promise<void> {
  const now = new Date().toISOString();
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Result>("sim_results");
    const item = list.find(r => r.result_id === resultId);
    if (item) {
      item.status = "Published";
      item.reviewStatus = "Published";
      item.decision = "Approve Result";
      item.approvedBy = facultyName;
      item.approvedAt = now;
      if (violationSummary) item.violationSummary = violationSummary;
      if (remarks) item.remarks = remarks;
      mockStore.saveArrayCollection("sim_results", list);
      
      // Update session status
      if (item.session_id) {
        const sessions = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
        const sess = sessions.find(s => s.session_id === item.session_id);
        if (sess) {
          sess.status = "Published";
          mockStore.saveArrayCollection("sim_exam_sessions", sessions);
        }
      }
    }
    return;
  }
  if (!realDb) return;
  const docRef = doc(realDb, "results", resultId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data() as Result;
    await updateDoc(docRef, {
      status: "Published",
      reviewStatus: "Published",
      decision: "Approve Result",
      approvedBy: facultyName,
      approvedAt: now,
      ...(violationSummary ? { violationSummary } : {}),
      ...(remarks ? { remarks } : {})
    });
    if (data.session_id) {
      await updateDoc(doc(realDb, "examSessions", data.session_id), { status: "Published" });
    }
  }
}

export async function requestReExamResult(
  resultId: string, 
  facultyName: string, 
  reason?: string, 
  violationSummary?: ViolationSummary
): Promise<void> {
  const now = new Date().toISOString();
  const reExamMessage = "Your examination requires re-evaluation. Please contact your faculty. A re-examination has been assigned.";

  if (isSimulated) {
    const list = mockStore.getArrayCollection<Result>("sim_results");
    const item = list.find(r => r.result_id === resultId);
    if (item) {
      item.status = "Re-Exam Required";
      item.reviewStatus = "Re-Exam Required";
      item.decision = "Request Re-Examination";
      item.approvedBy = facultyName;
      item.approvedAt = now;
      item.reExamReason = reason || reExamMessage;
      item.remarks = reason || reExamMessage;
      if (violationSummary) item.violationSummary = violationSummary;
      mockStore.saveArrayCollection("sim_results", list);

      if (item.session_id) {
        const sessions = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
        const sess = sessions.find(s => s.session_id === item.session_id);
        if (sess) {
          sess.status = "Re-Exam Required";
          mockStore.saveArrayCollection("sim_exam_sessions", sessions);
        }
      }

      await sendNotification(
        item.student_id,
        "Re-Examination Assigned",
        reExamMessage,
        "re_exam",
        item.exam_id
      );
    }
    return;
  }

  if (!realDb) return;
  const docRef = doc(realDb, "results", resultId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data() as Result;
    await updateDoc(docRef, {
      status: "Re-Exam Required",
      reviewStatus: "Re-Exam Required",
      decision: "Request Re-Examination",
      approvedBy: facultyName,
      approvedAt: now,
      reExamReason: reason || reExamMessage,
      remarks: reason || reExamMessage,
      ...(violationSummary ? { violationSummary } : {})
    });

    if (data.session_id) {
      await updateDoc(doc(realDb, "examSessions", data.session_id), { status: "Re-Exam Required" });
    }

    await sendNotification(
      data.student_id,
      "Re-Examination Assigned",
      reExamMessage,
      "re_exam",
      data.exam_id
    );
  }
}

export async function cancelExamResult(
  resultId: string, 
  facultyName: string, 
  reason: string, 
  violationSummary?: ViolationSummary
): Promise<void> {
  const now = new Date().toISOString();
  const cancellationMessage = "Your examination has been cancelled due to confirmed examination policy violations. Please contact your faculty.";

  if (isSimulated) {
    const list = mockStore.getArrayCollection<Result>("sim_results");
    const item = list.find(r => r.result_id === resultId);
    if (item) {
      item.status = "Cancelled Due to Violations";
      item.reviewStatus = "Cancelled Due to Violations";
      item.decision = "Cancel Examination";
      item.cancelledBy = facultyName;
      item.cancelledAt = now;
      item.cancellationReason = reason || cancellationMessage;
      item.remarks = reason || cancellationMessage;
      if (violationSummary) item.violationSummary = violationSummary;
      mockStore.saveArrayCollection("sim_results", list);

      if (item.session_id) {
        const sessions = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
        const sess = sessions.find(s => s.session_id === item.session_id);
        if (sess) {
          sess.status = "Cancelled Due to Violations";
          mockStore.saveArrayCollection("sim_exam_sessions", sessions);
        }
      }

      await sendNotification(
        item.student_id,
        "Examination Cancelled",
        cancellationMessage,
        "cancelled",
        item.exam_id
      );
    }
    return;
  }

  if (!realDb) return;
  const docRef = doc(realDb, "results", resultId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data() as Result;
    await updateDoc(docRef, {
      status: "Cancelled Due to Violations",
      reviewStatus: "Cancelled Due to Violations",
      decision: "Cancel Examination",
      cancelledBy: facultyName,
      cancelledAt: now,
      cancellationReason: reason || cancellationMessage,
      remarks: reason || cancellationMessage,
      ...(violationSummary ? { violationSummary } : {})
    });

    if (data.session_id) {
      await updateDoc(doc(realDb, "examSessions", data.session_id), { status: "Cancelled Due to Violations" });
    }

    await sendNotification(
      data.student_id,
      "Examination Cancelled",
      cancellationMessage,
      "cancelled",
      data.exam_id
    );
  }
}

export async function sendNotification(
  studentId: string, 
  title: string, 
  message: string, 
  type: string = "info",
  examId?: string
): Promise<AppNotification> {
  const notification: AppNotification = {
    notification_id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    studentId,
    title,
    message,
    type,
    read: false,
    timestamp: new Date().toISOString(),
    examId
  };

  if (isSimulated) {
    const listStr = localStorage.getItem("sim_notifications") || "[]";
    const list: AppNotification[] = JSON.parse(listStr);
    list.push(notification);
    localStorage.setItem("sim_notifications", JSON.stringify(list));
    return notification;
  }

  if (!realDb) return notification;
  try {
    const docRef = await addDoc(collection(realDb, "notifications"), notification);
    return { ...notification, notification_id: docRef.id };
  } catch (err) {
    console.error("Error sending notification to Firestore:", err);
    return notification;
  }
}

export async function getStudentNotifications(studentId: string): Promise<AppNotification[]> {
  if (isSimulated) {
    const listStr = localStorage.getItem("sim_notifications") || "[]";
    const list: AppNotification[] = JSON.parse(listStr);
    return list.filter(n => n.studentId === studentId);
  }

  if (!realDb) return [];
  try {
    const q = query(collection(realDb, "notifications"), where("studentId", "==", studentId));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ ...d.data(), notification_id: d.id } as AppNotification));
  } catch (err) {
    console.error("Error fetching notifications from Firestore:", err);
    return [];
  }
}

export async function rejectResult(resultId: string, facultyName: string, remarks?: string): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Result>("sim_results");
    const item = list.find(r => r.result_id === resultId);
    if (item) {
      item.status = "Rejected";
      item.rejectedBy = facultyName;
      item.rejectedAt = new Date().toISOString();
      item.remarks = remarks || "Rejected by faculty";
      mockStore.saveArrayCollection("sim_results", list);
      
      if (item.session_id) {
        const sessions = mockStore.getArrayCollection<ExamSession>("sim_exam_sessions");
        const sess = sessions.find(s => s.session_id === item.session_id);
        if (sess) {
          sess.status = "Rejected";
          mockStore.saveArrayCollection("sim_exam_sessions", sessions);
        }
      }
    }
    return;
  }
  if (!realDb) return;
  const docRef = doc(realDb, "results", resultId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data() as Result;
    await updateDoc(docRef, {
      status: "Rejected",
      rejectedBy: facultyName,
      rejectedAt: new Date().toISOString(),
      remarks: remarks || "Rejected by faculty"
    });
    if (data.session_id) {
      await updateDoc(doc(realDb, "examSessions", data.session_id), { status: "Rejected" });
    }
  }
}

export async function getStudentResults(studentId: string): Promise<Result[]> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Result>("sim_results");
    return list.filter(r => r.student_id === studentId);
  }
  if (!realDb) return [];
  const colRef = collection(realDb, "results");
  const q = query(colRef, where("student_id", "==", studentId));
  const snap = await getDocs(q);
  return snap.docs.map(doc => ({ result_id: doc.id, ...doc.data() } as Result));
}

// --- Admin & Stats Helpers ---
export async function getAllUsers(): Promise<UserProfile[]> {
  if (isSimulated) {
    const obj = mockStore.getCollection<UserProfile>("sim_users");
    return Object.values(obj);
  }
  if (!realDb) return [];
  const snap = await getDocs(collection(realDb, "users"));
  return snap.docs.map(doc => doc.data() as UserProfile);
}

export async function deleteUserProfile(uid: string): Promise<void> {
  if (isSimulated) {
    const obj = mockStore.getCollection<UserProfile>("sim_users");
    delete obj[uid];
    mockStore.saveCollection("sim_users", obj);
    
    // Also remove from mock credentials
    const creds = JSON.parse(localStorage.getItem("sim_credentials") || "{}");
    const emailToDelete = Object.keys(creds).find(key => creds[key].uid === uid);
    if (emailToDelete) {
      delete creds[emailToDelete];
      localStorage.setItem("sim_credentials", JSON.stringify(creds));
    }
    return;
  }
  if (!realDb) return;
  await deleteDoc(doc(realDb, "users", uid));
}

export async function getAllResults(): Promise<Result[]> {
  if (isSimulated) {
    return mockStore.getArrayCollection<Result>("sim_results");
  }
  if (!realDb) return [];
  const snap = await getDocs(collection(realDb, "results"));
  return snap.docs.map(doc => ({ result_id: doc.id, ...doc.data() } as Result));
}

// --- Subjects Helpers ---
export async function getSubjects(): Promise<Subject[]> {
  await ensureAllSeeded();
  if (isSimulated) {
    return mockStore.getArrayCollection<Subject>("sim_subjects");
  }
  if (!realDb) return [];
  const snap = await getDocs(collection(realDb, "subjects"));
  return snap.docs.map(doc => ({ subject_id: doc.id, ...doc.data() } as Subject));
}

export async function createSubject(subject: Omit<Subject, "subject_id">): Promise<Subject> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Subject>("sim_subjects");
    const newId = "subj_" + Math.random().toString(36).substring(2, 11);
    const item: Subject = { ...subject, subject_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_subjects", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "subjects");
  const docRef = await addDoc(colRef, subject);
  return { ...subject, subject_id: docRef.id };
}

export async function updateSubject(subject: Subject): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Subject>("sim_subjects");
    const updated = list.map(s => s.subject_id === subject.subject_id ? subject : s);
    mockStore.saveArrayCollection("sim_subjects", updated);
    return;
  }
  if (!realDb) return;
  const docRef = doc(realDb, "subjects", subject.subject_id);
  await setDoc(docRef, subject);
}

export async function deleteSubject(subjectId: string): Promise<void> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Subject>("sim_subjects");
    const filtered = list.filter(s => s.subject_id !== subjectId);
    mockStore.saveArrayCollection("sim_subjects", filtered);
    return;
  }
  if (!realDb) return;
  await deleteDoc(doc(realDb, "subjects", subjectId));
}


// --- Dynamic Seeding & Self-Healing Core Engine ---

let isSeeded = false;

async function getSubjectsInternal(): Promise<Subject[]> {
  if (isSimulated) {
    return mockStore.getArrayCollection<Subject>("sim_subjects");
  }
  if (!realDb) return [];
  const snap = await getDocs(collection(realDb, "subjects"));
  return snap.docs.map(doc => ({ subject_id: doc.id, ...doc.data() } as Subject));
}

async function createSubjectInternal(subject: Omit<Subject, "subject_id">): Promise<Subject> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Subject>("sim_subjects");
    const newId = "subj_" + Math.random().toString(36).substring(2, 11);
    const item: Subject = { ...subject, subject_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_subjects", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "subjects");
  const docRef = await addDoc(colRef, subject);
  return { ...subject, subject_id: docRef.id };
}

async function getQuestionsInternal(): Promise<Question[]> {
  if (isSimulated) {
    return mockStore.getArrayCollection<Question>("sim_questions");
  }
  if (!realDb) return [];
  const snap = await getDocs(collection(realDb, "questionBank"));
  return snap.docs.map(doc => ({ question_id: doc.id, ...doc.data() } as Question));
}

async function createQuestionInternal(question: Omit<Question, "question_id">): Promise<Question> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Question>("sim_questions");
    const newId = "q_" + Math.random().toString(36).substring(2, 11);
    const item: Question = { ...question, question_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_questions", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "questionBank");
  const docRef = await addDoc(colRef, question);
  return { ...question, question_id: docRef.id };
}

async function getExamsInternal(): Promise<Exam[]> {
  if (isSimulated) {
    return mockStore.getArrayCollection<Exam>("sim_exams");
  }
  if (!realDb) return [];
  const snap = await getDocs(collection(realDb, "exams"));
  return snap.docs.map(doc => ({ exam_id: doc.id, ...doc.data() } as Exam));
}

async function createExamInternal(exam: Omit<Exam, "exam_id">): Promise<Exam> {
  if (isSimulated) {
    const list = mockStore.getArrayCollection<Exam>("sim_exams");
    const newId = "exam_" + Math.random().toString(36).substring(2, 11);
    const item: Exam = { ...exam, exam_id: newId };
    list.push(item);
    mockStore.saveArrayCollection("sim_exams", list);
    return item;
  }
  if (!realDb) throw new Error("Firestore not initialized");
  const colRef = collection(realDb, "exams");
  const docRef = await addDoc(colRef, exam);
  return { ...exam, exam_id: docRef.id };
}

export async function ensureAllSeeded(): Promise<void> {
  if (isSeeded) return;
  isSeeded = true;
  try {
    const subjects = await getSubjectsInternal();
    const exams = await getExamsInternal();
    const questions = await getQuestionsInternal();

    // Define target subjects
    const targetSubjects = [
      { name: "Computer Science", code: "CS101" },
      { name: "Artificial Intelligence", code: "AI201" },
      { name: "Cyber Security", code: "CY401" },
      { name: "Data Science", code: "DS101" },
      { name: "Civil Engineering", code: "CE101" },
      { name: "Mechanical Engineering", code: "ME101" },
      { name: "Quantitative Aptitude", code: "QA101" },
      { name: "Logical Reasoning", code: "LR101" },
      { name: "Verbal Ability", code: "VA101" },
      { name: "Other", code: "GEN101" }
    ];

    // Ensure subjects exist
    for (const ts of targetSubjects) {
      const exists = subjects.some(s => s.name.trim().toLowerCase() === ts.name.trim().toLowerCase());
      if (!exists) {
        await createSubjectInternal({
          name: ts.name,
          code: ts.code,
          created_at: new Date().toISOString(),
          created_by: "system"
        });
      }
    }

    // Define the full list of 5 MCQ questions for each subject
    const defaultQuestions: Omit<Question, "question_id">[] = [
      // Computer Science
      {
        question: "Which of the following is a key characteristic of RISC architectures?",
        option_a: "Variable length instruction set",
        option_b: "Single-cycle instruction execution",
        option_c: "Complex addressing modes",
        option_d: "Highly microcoded control units",
        correct_answer: "b",
        marks: 10,
        subject: "Computer Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What does pipelining in computer processors primarily improve?",
        option_a: "Instruction latency",
        option_b: "Memory capacity",
        option_c: "Instruction throughput",
        option_d: "Power consumption",
        correct_answer: "c",
        marks: 10,
        subject: "Computer Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "In computer network design, which OSI layer is responsible for routing packets across different network domains?",
        option_a: "Data Link Layer",
        option_b: "Transport Layer",
        option_c: "Network Layer",
        option_d: "Physical Layer",
        correct_answer: "c",
        marks: 10,
        subject: "Computer Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which of the following sorting algorithms has a worst-case time complexity of O(n^2)?",
        option_a: "Merge Sort",
        option_b: "Quick Sort",
        option_c: "Heap Sort",
        option_d: "Radix Sort",
        correct_answer: "b",
        marks: 10,
        subject: "Computer Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the primary function of an operating system's Virtual Memory manager?",
        option_a: "To increase physical disk read speeds",
        option_b: "To map logical addresses to physical RAM and secondary storage",
        option_c: "To compile machine code instructions dynamically",
        option_d: "To synchronize multi-core processor threads",
        correct_answer: "b",
        marks: 10,
        subject: "Computer Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },

      // Artificial Intelligence
      {
        question: "Which search algorithm is guaranteed to find the shortest path first if edge costs are all equal?",
        option_a: "Depth-First Search (DFS)",
        option_b: "Breadth-First Search (BFS)",
        option_c: "Greedy Best-First Search",
        option_d: "Depth-Limited Search",
        correct_answer: "b",
        marks: 10,
        subject: "Artificial Intelligence",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the main objective of a Supervised Learning model?",
        option_a: "To group unlabeled data into clusters",
        option_b: "To find hidden structures in data without human feedback",
        option_c: "To learn a mapping from input features to output targets based on labeled training data",
        option_d: "To maximize cumulative reward in an unknown environment",
        correct_answer: "c",
        marks: 10,
        subject: "Artificial Intelligence",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "In deep learning, what is the primary purpose of an activation function like ReLU?",
        option_a: "To introduce non-linearity into the network",
        option_b: "To scale input parameters between -1 and 1",
        option_c: "To compute the derivative of the loss function",
        option_d: "To act as a hardware accelerator",
        correct_answer: "a",
        marks: 10,
        subject: "Artificial Intelligence",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which of the following is an example of an Unsupervised Learning task?",
        option_a: "Image classification",
        option_b: "Sentiment analysis",
        option_c: "Customer segmentation via K-Means Clustering",
        option_d: "Spam detection",
        correct_answer: "c",
        marks: 10,
        subject: "Artificial Intelligence",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the primary function of the 'transformer' architecture widely used in modern LLMs?",
        option_a: "To transform analog audio into digital frequencies",
        option_b: "To process sequential data using self-attention mechanisms in parallel",
        option_c: "To optimize neural network learning rates",
        option_d: "To perform matrix multiplications on low-power IoT devices",
        correct_answer: "b",
        marks: 10,
        subject: "Artificial Intelligence",
        created_by: "system",
        created_at: new Date().toISOString()
      },

      // Cyber Security
      {
        question: "What does the 'C' stand for in the CIA triad of information security?",
        option_a: "Compliance",
        option_b: "Confidentiality",
        option_c: "Centralization",
        option_d: "Cryptography",
        correct_answer: "b",
        marks: 10,
        subject: "Cyber Security",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which type of attack involves a malicious actor intercepting and potentially altering communications between two parties?",
        option_a: "Man-in-the-Middle (MitM)",
        option_b: "SQL Injection",
        option_c: "Denial of Service (DoS)",
        option_d: "Cross-Site Scripting (XSS)",
        correct_answer: "a",
        marks: 10,
        subject: "Cyber Security",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the primary purpose of a salt in cryptographic hashing of passwords?",
        option_a: "To compress the password length",
        option_b: "To prevent rainbow table and dictionary attacks by adding unique random data to each password before hashing",
        option_c: "To encrypt the password with a public key",
        option_d: "To speed up the comparison during login verification",
        correct_answer: "b",
        marks: 10,
        subject: "Cyber Security",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which of the following describes a phishing attack?",
        option_a: "Overwhelming a web server with fake connection requests",
        option_b: "Injecting malicious scripts into a trusted website database",
        option_c: "Using social engineering to trick individuals into revealing sensitive credentials via fraudulent emails",
        option_d: "Scanning open ports on a corporate firewall",
        correct_answer: "c",
        marks: 10,
        subject: "Cyber Security",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the main function of a Firewall in a network security infrastructure?",
        option_a: "To backup critical system databases",
        option_b: "To monitor and filter incoming and outgoing network traffic based on security rules",
        option_c: "To automatically patch vulnerable operating system kernels",
        option_d: "To generate secure randomized multi-factor authentication tokens",
        correct_answer: "b",
        marks: 10,
        subject: "Cyber Security",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      // Civil Engineering
      {
        question: "What is the primary purpose of structural concrete reinforcement with steel rebar?",
        option_a: "To increase compressive strength",
        option_b: "To provide tensile strength and prevent cracking under tension",
        option_c: "To reduce the total weight of the structure",
        option_d: "To lower concrete curing temperatures",
        correct_answer: "b",
        marks: 10,
        subject: "Civil Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "In fluid mechanics and open channel flow, what does the Froude number represent?",
        option_a: "The ratio of inertial forces to viscous forces",
        option_b: "The ratio of inertial forces to gravitational forces",
        option_c: "The ratio of shear stress to velocity gradient",
        option_d: "The ratio of kinetic energy to potential energy",
        correct_answer: "b",
        marks: 10,
        subject: "Civil Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which type of foundation is most suitable for supporting heavy structures on soils with low bearing capacity at shallow depths?",
        option_a: "Strip footing",
        option_b: "Isolated spread footing",
        option_c: "Mat (Raft) foundation or deep piles",
        option_d: "Combined footing",
        correct_answer: "c",
        marks: 10,
        subject: "Civil Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "In soil mechanics, what does the Atterberg limits test primarily measure?",
        option_a: "The compressive strength of rocky clay",
        option_b: "The moisture content thresholds at which fine-grained soil behaves as a solid, semi-solid, plastic, or liquid",
        option_c: "The maximum dry density under standard compaction",
        option_d: "The permeability rate of sandy gravels",
        correct_answer: "b",
        marks: 10,
        subject: "Civil Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which surveying instrument is used for high-precision simultaneous measurement of both horizontal and vertical angles and slope distances?",
        option_a: "Plain theodolite",
        option_b: "Total Station",
        option_c: "Dumpy level",
        option_d: "Prismatic compass",
        correct_answer: "b",
        marks: 10,
        subject: "Civil Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      // Mechanical Engineering
      {
        question: "Which thermodynamic cycle is considered the ideal standard for reciprocating spark-ignition internal combustion engines?",
        option_a: "Diesel cycle",
        option_b: "Otto cycle",
        option_c: "Carnot cycle",
        option_d: "Rankine cycle",
        correct_answer: "b",
        marks: 10,
        subject: "Mechanical Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "According to Hooke's Law, within the elastic limit of a material, stress is directly proportional to what?",
        option_a: "Area",
        option_b: "Strain",
        option_c: "Young's modulus",
        option_d: "Poisson's ratio",
        correct_answer: "b",
        marks: 10,
        subject: "Mechanical Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "In heat transfer, what dimensionless parameter is defined as the ratio of convective to conductive heat transfer across a boundary?",
        option_a: "Reynolds number",
        option_b: "Prandtl number",
        option_c: "Nusselt number",
        option_d: "Biot number",
        correct_answer: "c",
        marks: 10,
        subject: "Mechanical Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What type of gear train is typically used to achieve high gear ratios in highly compact physical spaces, such as in automatic transmissions?",
        option_a: "Spur gear train",
        option_b: "Bevel gear train",
        option_c: "Epicyclic (planetary) gear train",
        option_d: "Worm gear train",
        correct_answer: "c",
        marks: 10,
        subject: "Mechanical Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which material property represents the ability of a metal to absorb energy and deform plastically before fracturing?",
        option_a: "Hardness",
        option_b: "Ductility",
        option_c: "Toughness",
        option_d: "Stiffness",
        correct_answer: "c",
        marks: 10,
        subject: "Mechanical Engineering",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      // Data Science
      {
        question: "Which of the following techniques is most commonly used to prevent overfitting in machine learning models?",
        option_a: "Regularization (L1/L2 lasso and ridge)",
        option_b: "Increasing model complexity",
        option_c: "Removing validation splits",
        option_d: "Duplicating training data",
        correct_answer: "a",
        marks: 10,
        subject: "Data Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "In statistics and data analysis, what does a high positive correlation coefficient (r approach +1) between two variables imply?",
        option_a: "One variable directly causes the other to change",
        option_b: "As one variable increases, the other variable decreases proportionally",
        option_c: "As one variable increases, the other variable also increases in a linear fashion",
        option_d: "There is no mathematical relationship between the variables",
        correct_answer: "c",
        marks: 10,
        subject: "Data Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the primary objective of Principal Component Analysis (PCA) in data science pipelines?",
        option_a: "To perform highly accurate non-linear classification",
        option_b: "To reduce dimensionality while retaining as much data variance as possible",
        option_c: "To handle missing values using nearest-neighbor imputation",
        option_d: "To optimize deep neural network weight structures",
        correct_answer: "b",
        marks: 10,
        subject: "Data Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which loss function is specifically designed and most appropriate for training binary classification neural networks?",
        option_a: "Mean Squared Error (MSE)",
        option_b: "Binary Cross-Entropy (Log Loss)",
        option_c: "Mean Absolute Error (MAE)",
        option_d: "Huber Loss",
        correct_answer: "b",
        marks: 10,
        subject: "Data Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the key difference between Bagging and Boosting ensemble learning methodologies?",
        option_a: "Bagging trains models sequentially; Boosting trains them fully in parallel",
        option_b: "Bagging trains models in parallel (e.g. Random Forest); Boosting trains them sequentially to correct previous errors (e.g. XGBoost)",
        option_c: "Bagging only works on regression; Boosting only works on classification",
        option_d: "Bagging reduces bias; Boosting primarily reduces variance",
        correct_answer: "b",
        marks: 10,
        difficulty: "Hard",
        subject: "Data Science",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      // Quantitative Aptitude
      {
        question: "A train running at the speed of 60 km/hr crosses a pole in 9 seconds. What is the length of the train in meters?",
        option_a: "120 meters",
        option_b: "150 meters",
        option_c: "180 meters",
        option_d: "324 meters",
        correct_answer: "b",
        marks: 10,
        difficulty: "Medium",
        subject: "Quantitative Aptitude",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "A sum of money at simple interest amounts to $815 in 3 years and to $854 in 4 years. What is the principal amount?",
        option_a: "$650",
        option_b: "$690",
        option_c: "$698",
        option_d: "$700",
        correct_answer: "c",
        marks: 10,
        difficulty: "Medium",
        subject: "Quantitative Aptitude",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "A and B together can finish a work in 12 days, while A alone can finish it in 20 days. In how many days can B alone finish the work?",
        option_a: "25 days",
        option_b: "30 days",
        option_c: "36 days",
        option_d: "40 days",
        correct_answer: "b",
        marks: 10,
        difficulty: "Easy",
        subject: "Quantitative Aptitude",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "The average age of a class of 30 students is 15 years. If the teacher's age is included, the average increases by 1 year. What is the teacher's age?",
        option_a: "42 years",
        option_b: "44 years",
        option_c: "46 years",
        option_d: "50 years",
        correct_answer: "c",
        marks: 10,
        difficulty: "Medium",
        subject: "Quantitative Aptitude",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "If a trader sells an item at $480 and incurs a loss of 20%, at what price should he sell it to gain 20% profit?",
        option_a: "$600",
        option_b: "$720",
        option_c: "$800",
        option_d: "$840",
        correct_answer: "b",
        marks: 10,
        difficulty: "Hard",
        subject: "Quantitative Aptitude",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      // Logical Reasoning
      {
        question: "Look at this series: 2, 1, (1/2), (1/4), ... What number should come next?",
        option_a: "(1/3)",
        option_b: "(1/8)",
        option_c: "(2/8)",
        option_d: "(1/16)",
        correct_answer: "b",
        marks: 10,
        difficulty: "Easy",
        subject: "Logical Reasoning",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Statement: All mangoes are golden. All golden things are delicious. Conclusion I: All mangoes are delicious. Conclusion II: Some delicious things are golden.",
        option_a: "Only Conclusion I follows",
        option_b: "Only Conclusion II follows",
        option_c: "Both Conclusions I & II follow",
        option_d: "Neither follows",
        correct_answer: "c",
        marks: 10,
        difficulty: "Medium",
        subject: "Logical Reasoning",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Pointing to a photograph, a man said, 'I have no brother or sister, but that man's father is my father's son.' Whose photograph was it?",
        option_a: "His own",
        option_b: "His son's",
        option_c: "His father's",
        option_d: "His nephew's",
        correct_answer: "b",
        marks: 10,
        difficulty: "Medium",
        subject: "Logical Reasoning",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "In a certain code language, 'COMPUTER' is written as 'RFUVQNPC'. How is 'MEDICINE' written in that code?",
        option_a: "EOJDJEFM",
        option_b: "EOJDEJFM",
        option_c: "MFEJDJOE",
        option_d: "MFEJDJOF",
        correct_answer: "a",
        marks: 10,
        difficulty: "Hard",
        subject: "Logical Reasoning",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Four of the following five are alike in a certain way and so form a group. Which one does NOT belong to that group?",
        option_a: "Zinc",
        option_b: "Copper",
        option_c: "Iron",
        option_d: "Mercury",
        correct_answer: "d",
        marks: 10,
        difficulty: "Easy",
        subject: "Logical Reasoning",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      // Verbal Ability
      {
        question: "Choose the word that is most nearly OPPOSITE in meaning to the word 'ABUNDANT'.",
        option_a: "Plentiful",
        option_b: "Scarce",
        option_c: "Generous",
        option_d: "Substantial",
        correct_answer: "b",
        marks: 10,
        difficulty: "Easy",
        subject: "Verbal Ability",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Select the word with the CORRECT spelling.",
        option_a: "Accommodate",
        option_b: "Acommodate",
        option_c: "Accomodate",
        option_d: "Acomodate",
        correct_answer: "a",
        marks: 10,
        difficulty: "Easy",
        subject: "Verbal Ability",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Fill in the blank: The manager was forced to _____ the proposal due to budgetary constraints.",
        option_a: "reject",
        option_b: "approve",
        option_c: "enhance",
        option_d: "execute",
        correct_answer: "a",
        marks: 10,
        difficulty: "Medium",
        subject: "Verbal Ability",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Identify the synonym for the word 'PRUDENT'.",
        option_a: "Reckless",
        option_b: "Wise",
        option_c: "Hasty",
        option_d: "Careless",
        correct_answer: "b",
        marks: 10,
        difficulty: "Medium",
        subject: "Verbal Ability",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Choose the correct idiom meaning for: 'To burn the candle at both ends'.",
        option_a: "To waste fuel",
        option_b: "To work continuously from early morning till late night",
        option_c: "To celebrate exuberantly",
        option_d: "To create double the light",
        correct_answer: "b",
        marks: 10,
        difficulty: "Hard",
        subject: "Verbal Ability",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      // Other
      {
        question: "Which of the following best describes an interdisciplinary problem-solving approach?",
        option_a: "Relying strictly on a single academic field",
        option_b: "Combining knowledge and methods from multiple distinct disciplines",
        option_c: "Ignoring empirical research data",
        option_d: "Applying only theoretical concepts",
        correct_answer: "b",
        marks: 10,
        difficulty: "Easy",
        subject: "Other",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "In general project management, what does SMART goals stand for?",
        option_a: "Simple, Measurable, Actionable, Relevant, Timely",
        option_b: "Specific, Measurable, Achievable, Relevant, Time-bound",
        option_c: "Strategic, Manageable, Aligned, Realistic, Tested",
        option_d: "Systemic, Meaningful, Automated, Reliable, Targeted",
        correct_answer: "b",
        marks: 10,
        difficulty: "Medium",
        subject: "Other",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the primary purpose of conducting a SWOT analysis?",
        option_a: "To calculate financial net profit margins",
        option_b: "To evaluate Strengths, Weaknesses, Opportunities, and Threats",
        option_c: "To design software database schematics",
        option_d: "To organize employee payroll systems",
        correct_answer: "b",
        marks: 10,
        difficulty: "Easy",
        subject: "Other",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "Which principle emphasizes minimizing waste and maximizing value creation in operational processes?",
        option_a: "Waterfall methodology",
        option_b: "Lean methodology",
        option_c: "Bureaucratic protocol",
        option_d: "Monolithic architecture",
        correct_answer: "b",
        marks: 10,
        difficulty: "Medium",
        subject: "Other",
        created_by: "system",
        created_at: new Date().toISOString()
      },
      {
        question: "What is the primary benefit of active listening during team communications?",
        option_a: "Speaking faster than others",
        option_b: "Fully understanding the speaker's message before responding",
        option_c: "Interrupting to correct minor details",
        option_d: "Recording audio without participation",
        correct_answer: "b",
        marks: 10,
        difficulty: "Easy",
        subject: "Other",
        created_by: "system",
        created_at: new Date().toISOString()
      }
    ];

    // Align and self-heal 5 questions per subject
    for (const subj of targetSubjects) {
      const existingSubjQuestions = questions.filter(q => q.subject?.trim().toLowerCase() === subj.name.trim().toLowerCase());
      const neededCount = 5 - existingSubjQuestions.length;

      if (neededCount > 0) {
        const subjDefaults = defaultQuestions.filter(dq => dq.subject.trim().toLowerCase() === subj.name.trim().toLowerCase());
        let added = 0;
        for (const dq of subjDefaults) {
          if (added >= neededCount) break;
          const isDup = existingSubjQuestions.some(eq => eq.question.trim().toLowerCase() === dq.question.trim().toLowerCase());
          if (!isDup) {
            await createQuestionInternal(dq);
            added++;
          }
        }
        
        while (added < neededCount) {
          const fallbackQ = subjDefaults[added % subjDefaults.length];
          await createQuestionInternal({
            ...fallbackQ,
            question: `${fallbackQ.question} (Set ${added + 2})`
          });
          added++;
        }
      }
    }

    // Seed practice exams
    const finalExams = await getExamsInternal();
    for (const subj of targetSubjects) {
      const examName = `Practice Exam - ${subj.name}`;
      const examExists = finalExams.some(e => e.exam_name.trim().toLowerCase() === examName.trim().toLowerCase());

      if (!examExists) {
        const now = new Date();
        const thirtyDaysLater = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await createExamInternal({
          exam_name: examName,
          subject: subj.name,
          duration: 30,
          total_marks: 50,
          passing_marks: 25,
          start_time: now.toISOString(),
          end_time: thirtyDaysLater.toISOString(),
          status: "active",
          created_by: "system"
        });
      }
    }

  } catch (error) {
    console.error("Error during dynamic seeding/integrity checks:", error);
  }
}

export async function getQuestionsByAssignedSubjects(assignedSubjects: string[]): Promise<Question[]> {
  const all = await getQuestions();
  if (!assignedSubjects || assignedSubjects.length === 0) return [];
  return all.filter(q => assignedSubjects.includes(q.subject));
}

// --- High-Level Service Helpers for Student Workflow ---
export async function getActiveExams(): Promise<Exam[]> {
  const all = await getExams();
  return all.filter(e => e.status?.toLowerCase() === "active");
}

export async function startExam(examId: string, studentId: string): Promise<ExamSession> {
  const sessionData: Omit<ExamSession, "session_id"> = {
    exam_id: examId,
    student_id: studentId,
    start_time: new Date().toISOString(),
    status: "Active"
  };
  return await createExamSession(sessionData);
}

export async function submitExam(
  sessionId: string, 
  selectedAnswers: Record<string, "a" | "b" | "c" | "d" | "">, 
  questionsList: Question[]
): Promise<Result> {
  const session = await getExamSession(sessionId);
  if (!session) throw new Error("Session not found");
  
  let score = 0;
  let totalMax = 0;
  for (const q of questionsList) {
    totalMax += q.marks;
    const sel = selectedAnswers[q.question_id] || "";
    const isCorrect = sel.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
    const marksObtained = isCorrect ? q.marks : 0;
    if (isCorrect) score += q.marks;

    await submitAnswer({
      session_id: sessionId,
      question_id: q.question_id,
      selected_option: sel,
      is_correct: isCorrect,
      marks_obtained: marksObtained
    });
  }

  const percentage = totalMax > 0 ? Math.round((score / totalMax) * 100) : 0;
  const grade = percentage >= 90 ? "A+" : percentage >= 80 ? "A" : percentage >= 70 ? "B" : percentage >= 60 ? "C" : percentage >= 50 ? "D" : "F";
  const resultStatus = percentage >= 50 ? "Pass" : "Fail";

  const resultData: Omit<Result, "result_id"> = {
    session_id: sessionId,
    student_id: session.student_id,
    exam_id: session.exam_id,
    score,
    percentage,
    grade,
    result_status: resultStatus,
    status: "Pending Faculty Review",
    generated_at: new Date().toISOString()
  };

  await updateExamSession({
    ...session,
    submit_time: new Date().toISOString(),
    status: "Completed"
  });

  return await saveResult(resultData);
}

export async function viewResults(studentId: string): Promise<Result[]> {
  return await getStudentResults(studentId);
}

// --- Proctor Logs Helper ---
export async function logProctorEvent(log: Omit<ProctorLog, "log_id">): Promise<ProctorLog> {
  const fullLog: ProctorLog = {
    ...log,
    log_id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
  };

  if (isSimulated) {
    const logsStr = localStorage.getItem("sim_proctor_logs") || "[]";
    const logsArr: ProctorLog[] = JSON.parse(logsStr);
    logsArr.push(fullLog);
    localStorage.setItem("sim_proctor_logs", JSON.stringify(logsArr));
    return fullLog;
  }

  if (!realDb) return fullLog;
  try {
    const docRef = await addDoc(collection(realDb, "proctorLogs"), fullLog);
    return { ...fullLog, log_id: docRef.id };
  } catch (err) {
    console.error("Error logging proctor event to Firestore:", err);
    return fullLog;
  }
}

export async function getProctorLogs(sessionId?: string): Promise<ProctorLog[]> {
  if (isSimulated) {
    const logsStr = localStorage.getItem("sim_proctor_logs") || "[]";
    const logsArr: ProctorLog[] = JSON.parse(logsStr);
    if (sessionId) {
      return logsArr.filter(l => l.sessionId === sessionId);
    }
    return logsArr;
  }

  if (!realDb) return [];
  try {
    const q = sessionId 
      ? query(collection(realDb, "proctorLogs"), where("sessionId", "==", sessionId))
      : collection(realDb, "proctorLogs");
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ ...d.data(), log_id: d.id } as ProctorLog));
  } catch (err) {
    console.error("Error fetching proctor logs from Firestore:", err);
    return [];
  }
}


