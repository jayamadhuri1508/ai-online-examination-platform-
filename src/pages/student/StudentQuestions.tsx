import React, { useState, useEffect } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { getTranslatedSubject } from "../../utils/i18nHelper";
import { getQuestions } from "../../firebase/firestore";
import { Question } from "../../types";
import { 
  HelpCircle, 
  Search, 
  Lock, 
  BookOpen, 
  CheckCircle2, 
  AlertCircle,
  X,
  Code,
  Cpu,
  ShieldCheck,
  Database,
  Building,
  Wrench,
  Calculator,
  Brain,
  MessageSquare,
  Layers,
  ChevronRight
} from "lucide-react";

interface SubjectInfo {
  name: string;
  description: string;
  icon: React.ReactNode;
  defaultQuestionsCount: number;
}

const SUBJECT_LIST: SubjectInfo[] = [
  {
    name: "Computer Science",
    description: "Core algorithms, data structures, database systems, and software engineering principles.",
    icon: <Code className="w-6 h-6 text-indigo-600" />,
    defaultQuestionsCount: 5
  },
  {
    name: "Artificial Intelligence",
    description: "Machine learning, neural networks, computer vision, and natural language processing.",
    icon: <Cpu className="w-6 h-6 text-purple-600" />,
    defaultQuestionsCount: 5
  },
  {
    name: "Cyber Security",
    description: "Network security protocols, cryptography, threat modeling, and defensive architecture.",
    icon: <ShieldCheck className="w-6 h-6 text-rose-600" />,
    defaultQuestionsCount: 5
  },
  {
    name: "Data Science",
    description: "Statistical analysis, predictive analytics, data visualization, and big data processing.",
    icon: <Database className="w-6 h-6 text-sky-600" />,
    defaultQuestionsCount: 5
  },
  {
    name: "Civil Engineering",
    description: "Structural analysis, fluid mechanics, surveying, and construction management.",
    icon: <Building className="w-6 h-6 text-emerald-600" />,
    defaultQuestionsCount: 5
  },
  {
    name: "Mechanical Engineering",
    description: "Thermodynamics, machine design, kinematics, and thermal power engineering.",
    icon: <Wrench className="w-6 h-6 text-amber-600" />,
    defaultQuestionsCount: 5
  },
  {
    name: "Quantitative Aptitude",
    description: "Mathematical problem solving, algebra, geometry, and data interpretation skills.",
    icon: <Calculator className="w-6 h-6 text-blue-600" />,
    defaultQuestionsCount: 5
  },
  {
    name: "Logical Reasoning",
    description: "Analytical reasoning, logical deductions, pattern recognition, and critical thinking.",
    icon: <Brain className="w-6 h-6 text-teal-600" />,
    defaultQuestionsCount: 5
  },
  {
    name: "Verbal Ability",
    description: "Reading comprehension, vocabulary proficiency, grammar rules, and verbal logic.",
    icon: <MessageSquare className="w-6 h-6 text-violet-600" />,
    defaultQuestionsCount: 5
  }
];

export default function StudentQuestions() {
  const { t, i18n } = useTranslation();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSubjectModal, setSelectedSubjectModal] = useState<string | null>(null);

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const data = await getQuestions();
      setQuestions(data);
    } catch (err) {
      console.error("Error fetching question bank:", err);
    } finally {
      setLoading(false);
    }
  };

  // Dynamic question counts from Firestore questions collection
  const getSubjectQuestionCount = (subjectName: string): number => {
    if (!questions || questions.length === 0) return 5; // Default 5 Questions as required
    const count = questions.filter(
      (q) => (q.subject || "").trim().toLowerCase() === subjectName.trim().toLowerCase()
    ).length;
    return count > 0 ? count : 5;
  };

  const filteredSubjects = SUBJECT_LIST.filter((s) => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    return (
      s.name.toLowerCase().includes(term) ||
      s.description.toLowerCase().includes(term)
    );
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-rose-100/60 shadow-3xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <HelpCircle className="w-7 h-7 text-rose-600" />
                <span>{t("nav.questionBank", "Question Bank")}</span>
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-700 text-xs font-extrabold rounded-full border border-rose-200/80 uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5 text-rose-600" />
                <span>{t("common.readOnly", "Read Only")}</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed font-sans">
              {t("faculty.questionBankDesc", "Curriculum subject repository and examination reference catalog for enrolled students.")}
            </p>
          </div>
        </div>

        {/* Access Security Banner */}
        <div className="bg-slate-900 text-slate-200 p-4.5 rounded-2xl flex items-center justify-between gap-4 text-xs font-medium shadow-3xs border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <span>
              <strong className="text-white">Secure Reference Repository:</strong> Question bank subjects are listed for curriculum reference. Questions are securely accessible only during live, authorized examination sessions.
            </span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white p-4 rounded-3xl border border-slate-150 shadow-3xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-96">
            <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search subjects by name or keyword..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 font-bold focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute inset-y-0 right-3 flex items-center text-xs font-bold text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          <div className="text-xs font-extrabold text-slate-500 uppercase tracking-wider self-end sm:self-auto px-2">
            Showing {filteredSubjects.length} of {SUBJECT_LIST.length} Subjects
          </div>
        </div>

        {/* Subject Cards Grid */}
        {loading ? (
          <div className="bg-white border border-slate-150 rounded-3xl p-16 text-center space-y-3 shadow-3xs">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-rose-600 border-t-transparent mb-1"></div>
            <p className="text-xs font-extrabold text-slate-600 uppercase tracking-wider">
              Loading Subject Registry...
            </p>
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="bg-white border border-slate-150 rounded-3xl p-12 text-center space-y-3 shadow-3xs">
            <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">No matching subjects found</p>
            <p className="text-xs text-slate-400">Try searching for a different subject term.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSubjects.map((subj) => {
              const qCount = getSubjectQuestionCount(subj.name);

              return (
                <div
                  key={subj.name}
                  onClick={() => setSelectedSubjectModal(subj.name)}
                  className="bg-white rounded-3xl border border-slate-150 p-6 shadow-3xs hover:shadow-md hover:border-rose-300 transition-all cursor-pointer group flex flex-col justify-between space-y-4 relative overflow-hidden"
                >
                  <div className="space-y-3">
                    {/* Header with Icon and Status Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-slate-50 group-hover:bg-rose-50/80 border border-slate-150 group-hover:border-rose-200 flex items-center justify-center transition-all shrink-0">
                        {subj.icon}
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold rounded-full border border-emerald-200 uppercase tracking-wider">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Status: Available</span>
                      </span>
                    </div>

                    {/* Subject Name & Total Questions */}
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-rose-600 transition-colors">
                        {subj.name}
                      </h3>
                      <p className="text-xs font-extrabold text-rose-600 mt-0.5 flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{qCount} Questions</span>
                      </p>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">
                      {subj.description}
                    </p>
                  </div>

                  {/* Card Action Footer */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold text-slate-600 group-hover:text-rose-600">
                    <span className="flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-500" />
                      <span>Reference Details</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-rose-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal Notice when clicking a subject */}
        {selectedSubjectModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 relative">
              <button
                onClick={() => setSelectedSubjectModal(null)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-extrabold text-slate-900">
                  {selectedSubjectModal} Question Bank
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed bg-amber-50/60 p-4 rounded-2xl border border-amber-100">
                  This Question Bank is available for reference only. Questions are securely accessible only during an active examination.
                </p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedSubjectModal(null)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Acknowledge & Close
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
