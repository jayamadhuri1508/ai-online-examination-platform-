import { UserProfile, Question, Exam, ExamSession, Answer, Result, UserRole, Subject } from "../types";

// Setup initial simulated data if not present in localStorage
const initializeLocalStorage = () => {
  // Always set up standard subjects
  const initialSubjects: Subject[] = [
    {
      subject_id: "subj-101",
      name: "Computer Science",
      code: "CS101",
      created_at: new Date().toISOString(),
      created_by: "admin-1",
    },
    {
      subject_id: "subj-102",
      name: "Artificial Intelligence",
      code: "AI201",
      created_at: new Date().toISOString(),
      created_by: "admin-1",
    },
    {
      subject_id: "subj-106",
      name: "Cyber Security",
      code: "CY401",
      created_at: new Date().toISOString(),
      created_by: "admin-1",
    }
  ];
  localStorage.setItem("sim_subjects", JSON.stringify(initialSubjects));

  if (!localStorage.getItem("sim_users")) {
    // Pre-populate a Faculty and an Admin for easy testing out of the box!
    const initialUsers: Record<string, UserProfile> = {
      "faculty-1": {
        uid: "faculty-1",
        fullname: "Dr. Eleanor Vance",
        email: "faculty@exam.com",
        role: "Faculty",
        department: "Computer Science",
        phone: "+15550199",
        createdAt: new Date().toISOString(),
      },
      "admin-1": {
        uid: "admin-1",
        fullname: "System Administrator",
        email: "admin@exam.com",
        role: "Admin",
        department: "IT Infrastructure",
        phone: "+15550100",
        createdAt: new Date().toISOString(),
      },
      "student-1": {
        uid: "student-1",
        fullname: "Jane Doe",
        email: "student@exam.com",
        role: "Student",
        department: "Computer Science",
        phone: "+15550188",
        createdAt: new Date().toISOString(),
      }
    };
    localStorage.setItem("sim_users", JSON.stringify(initialUsers));
    
    // Setup simple credentials mapping for mock logins (email -> {uid, password})
    const credentials: Record<string, { uid: string; password: string }> = {
      "faculty@exam.com": { uid: "faculty-1", password: "password123" },
      "admin@exam.com": { uid: "admin-1", password: "password123" },
      "student@exam.com": { uid: "student-1", password: "password123" },
    };
    localStorage.setItem("sim_credentials", JSON.stringify(credentials));
  }

  // Create active practice exams dynamically so their duration/timings are always active!
  const now = new Date();
  const thirtyDaysLater = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const initialExams: Exam[] = [
    {
      exam_id: "exam-cs-practice",
      exam_name: "Practice Exam - Computer Science",
      subject: "Computer Science",
      duration: 30,
      total_marks: 50,
      passing_marks: 25,
      start_time: now.toISOString(),
      end_time: thirtyDaysLater.toISOString(),
      status: "active",
      created_by: "faculty-1",
    },
    {
      exam_id: "exam-ai-practice",
      exam_name: "Practice Exam - Artificial Intelligence",
      subject: "Artificial Intelligence",
      duration: 30,
      total_marks: 50,
      passing_marks: 25,
      start_time: now.toISOString(),
      end_time: thirtyDaysLater.toISOString(),
      status: "active",
      created_by: "faculty-1",
    },
    {
      exam_id: "exam-cy-practice",
      exam_name: "Practice Exam - Cyber Security",
      subject: "Cyber Security",
      duration: 30,
      total_marks: 50,
      passing_marks: 25,
      start_time: now.toISOString(),
      end_time: thirtyDaysLater.toISOString(),
      status: "active",
      created_by: "faculty-1",
    }
  ];
  localStorage.setItem("sim_exams", JSON.stringify(initialExams));

  const initialQuestions: Question[] = [
    // --- Computer Science (5 MCQ, 10 marks each, total 50) ---
    {
      question_id: "cs-q1",
      question: "Which of the following is a key characteristic of RISC architectures?",
      option_a: "Variable length instruction set",
      option_b: "Single-cycle instruction execution",
      option_c: "Complex addressing modes",
      option_d: "Highly microcoded control units",
      correct_answer: "b",
      marks: 10,
      subject: "Computer Science",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "निम्नलिखित में से कौन सी RISC आर्किटेक्चर की मुख्य विशेषता है?",
          option_a: "परिवर्तनीय लंबाई निर्देश सेट",
          option_b: "एकल-चक्र निर्देश निष्पादन",
          option_c: "जटिल एड्रेसिंग मोड",
          option_d: "उच्च माइक्रोकोडेड नियंत्रण इकाइयां"
        },
        te: {
          question: "కింది వాటిలో RISC ఆర్కిటెక్చర్ యొక్క ముఖ్య లక్షణం ఏది?",
          option_a: "వేరియబుల్ పొడవు సూచన సెట్",
          option_b: "సింగిల్-సైకిల్ ఇన్స్ట్రక్షన్ ఎగ్జిక్యూషన్",
          option_c: "కాంప్లెక్స్ అడ్రసింగ్ మోడ్‌లు",
          option_d: "మైక్రోకోడెడ్ కంట్రోల్ యూనిట్లు"
        },
        ta: {
          question: "பின்வருவனவற்றில் RISC அமைப்பின் முக்கிய அம்சம் எது?",
          option_a: "மாறுபடும் நீள அறிவுறுத்தல் தொகுப்பு",
          option_b: "ஒற்றைச் சுழற்சி அறிவுறுத்தல் செயல்படுத்தல்",
          option_c: "சிக்கலான முகவரி முறைகள்",
          option_d: "மைக்ரோகோடட் கட்டுப்பாட்டு அலகுகள்"
        },
        ml: {
          question: "താഴെ പറയുന്നവയിൽ RISC ആർക്കിടെക്ചറിന്റെ പ്രധാന സവിശേഷത ഏതാണ്?",
          option_a: "വേരിയബിൾ ദൈർഘ്യമുള്ള ഇൻസ്ട്രക്ഷൻ സെറ്റ്",
          option_b: "സിംഗിൾ-സൈക്കിൾ ഇൻസ്ട്രക്ഷൻ എക്സിക്യൂഷൻ",
          option_c: "സങ്കീർണ്ണമായ അഡ്രസ്സിംഗ് മോഡുകൾ",
          option_d: "മൈക്രോകോഡഡ് കൺട്രോൾ യൂണിറ്റുകൾ"
        }
      }
    },
    {
      question_id: "cs-q2",
      question: "What does pipelining in computer processors primarily improve?",
      option_a: "Instruction latency",
      option_b: "Memory capacity",
      option_c: "Instruction throughput",
      option_d: "Power consumption",
      correct_answer: "c",
      marks: 10,
      subject: "Computer Science",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "कंप्यूटर प्रोसेसर में पाइपलाइनिंग मुख्य रूप से क्या सुधारती है?",
          option_a: "निर्देश विलंबता (Instruction latency)",
          option_b: "मेमोरी क्षमता",
          option_c: "निर्देश थ्रूपुट (Instruction throughput)",
          option_d: "बिजली की खपत"
        },
        te: {
          question: "కంప్యూటర్ ప్రాసెసర్లలో పైప్‌లైనింగ్ ప్రధానంగా దేనిని మెరుగుపరుస్తుంది?",
          option_a: "ఇన్స్ట్రక్షన్ లేటెన్సీ",
          option_b: "మెమరీ సామర్థ్యం",
          option_c: "ఇన్స్ట్రక్షన్ త్రూపుట్",
          option_d: "విద్యుత్ వినియోగం"
        },
        ta: {
          question: "கணினி செயலிகளில் பைప్‌லைனிங் முக்கியமாக எதை மேம்படுத்துகிறது?",
          option_a: "அறிவுறுத்தல் தாமதம்",
          option_b: "நினைவக திறன்",
          option_c: "அறிவுறுத்தல் திறன் (Instruction throughput)",
          option_d: "மின் వినియోగம்"
        },
        ml: {
          question: "കംപ്യൂട്ടർ പ്രോസസ്സറുകളിലെ പൈപ്പ്ലൈനിംഗ് പ്രധാനമായും എന്താണ് മെച്ചപ്പെടുത്തുന്നത്?",
          option_a: "ഇൻസ്ട്രക്ഷൻ ലാറ്റൻസി",
          option_b: "മെമ്മറി കപ്പാസിറ്റി",
          option_c: "ഇൻസ്ട്രക്ഷൻ ത്രൂപുട്ട്",
          option_d: "വൈദ്യുതി ഉപഭോഗം"
        }
      }
    },
    {
      question_id: "cs-q3",
      question: "In computer network design, which OSI layer is responsible for routing packets across different network domains?",
      option_a: "Data Link Layer",
      option_b: "Transport Layer",
      option_c: "Network Layer",
      option_d: "Physical Layer",
      correct_answer: "c",
      marks: 10,
      subject: "Computer Science",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "कंप्यूटर नेटवर्क डिज़ाइन में, विभिन्न नेटवर्क डोमेन में पैकेटों को रूट करने के लिए कौन सी OSI परत जिम्मेदार है?",
          option_a: "डेटा लिंक लेयर",
          option_b: "ट्रांसपोर्ट लेयर",
          option_c: "नेटवर्क लेयर",
          option_d: "फिजिकल लेयर"
        },
        te: {
          question: "కంప్యూటర్ నెట్‌వర్క్ డిజైన్‌లో, విభిన్న నెట్‌వర్క్ డొమైన్‌లలో ప్యాకెట్‌లను రూట్ చేయడానికి ఏ OSI పొర బాధ్యత వహిస్తుంది?",
          option_a: "డేటా లింక్ లేయర్",
          option_b: "ట్రాన్స్‌పోర్ట్ లేయర్",
          option_c: "నెట్‌వర్క్ లేయర్",
          option_d: "ఫిజికల్ లేయర్"
        },
        ta: {
          question: "கணினி நெட்வொர்க் வடிவமைப்பில், பல்வேறு நெட்வொர்க் டொமைன்களுக்கு பாக்கெட்டுகளை ரூட்டிங் செய்ய எந்த OSI அடுக்கு பொறுப்பாகும்?",
          option_a: "டேட்டா லிங்க் லேயர்",
          option_b: "டிரான்ஸ்போர்ட் லேயர்",
          option_c: "நெட்வொர்க் லேயர்",
          option_d: "பிசிகல் லேயர்"
        },
        ml: {
          question: "കംപ്യൂട്ടർ നെറ്റ്‌വർക്ക് ഡിസൈനിൽ, വ്യത്യസ്ത നെറ്റ്‌വർക്ക് ഡൊമെയ്‌നുകളിലേക്ക് പാക്കറ്റുകൾ റൂട്ട് ചെയ്യുന്നതിന് ഉത്തരവാദിയായ OSI ലെയർ ഏതാണ്?",
          option_a: "ഡാറ്റാ ലിങ്ക് ലെയർ",
          option_b: "ട്രാൻസ്പോർട്ട് ലെയർ",
          option_c: "നെറ്റ്‌വർക്ക് ലെയർ",
          option_d: "ഫിസിക്കൽ ലെയർ"
        }
      }
    },
    {
      question_id: "cs-q4",
      question: "Which of the following sorting algorithms has a worst-case time complexity of O(n^2)?",
      option_a: "Merge Sort",
      option_b: "Quick Sort",
      option_c: "Heap Sort",
      option_d: "Radix Sort",
      correct_answer: "b",
      marks: 10,
      subject: "Computer Science",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "निम्नलिखित में से किस सॉर्टिंग एल्गोरिदम की वर्स्ट-केस समय जटिलता O(n^2) है?",
          option_a: "मर्ज सॉर्ट",
          option_b: "क्विक सॉर्ट",
          option_c: "हीप सॉर्ट",
          option_d: "रेडिक्स सॉर्ट"
        },
        te: {
          question: "కింది సార్టింగ్ అల్గారిథమ్‌లలో దేని వర్స్ట్-కేస్ సమయ సంక్లిష్టత O(n^2)?",
          option_a: "మెర్జ్ సార్ట్",
          option_b: "క్విక్ సార్ట్",
          option_c: "హీప్ సార్ట్",
          option_d: "రేడిక్స్ సార్ట్"
        },
        ta: {
          question: "பின்வரும் வரிசைப்படுத்தும் অ্যালகாரிதம்களில் எது மோசமான நேர சிக்கலான O(n^2) கொண்டது?",
          option_a: "மெர்ஜ் சார்ட்",
          option_b: "க்விக் சார்ட்",
          option_c: "ஹீப் சார்ட்",
          option_d: "ரேடிக்ஸ் சார்ட்"
        },
        ml: {
          question: "താഴെ പറയുന്ന സോർട്ടിംഗ് അൽഗോരിതങ്ങളിൽ ഏതിനാണ് O(n^2) വേഴ്സ്റ്റ്-കേസ് ടൈം കോംപ്ലക്സിറ്റി ഉള്ളത്?",
          option_a: "മെർജ് സോർട്ട്",
          option_b: "ക്വിക്ക് സോർട്ട്",
          option_c: "ഹീപ്പ് സോർട്ട്",
          option_d: "റാഡിക്സ് സോർട്ട്"
        }
      }
    },
    {
      question_id: "cs-q5",
      question: "What is the primary function of an operating system's Virtual Memory manager?",
      option_a: "To increase physical disk read speeds",
      option_b: "To map logical addresses to physical RAM and secondary storage",
      option_c: "To compile machine code instructions dynamically",
      option_d: "To synchronize multi-core processor threads",
      correct_answer: "b",
      marks: 10,
      subject: "Computer Science",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "ऑपरेटिंग सिस्टम के वर्चुअल मेमोरी मैनेजर का प्राथमिक कार्य क्या है?",
          option_a: "भौतिक डिस्क पढ़ने की गति बढ़ाना",
          option_b: "लॉजिकल एड्रेस को भौतिक RAM और सेकेंडरी स्टोरेज से मैप करना",
          option_c: "मशीन कोड निर्देशों को गतिशील रूप से संकलित करना",
          option_d: "मल्टी-कोर प्रोसेसर थ्रेड्स को सिंक्रनाइज़ करना"
        },
        te: {
          question: "ఆపరేటింగ్ సిస్టమ్ యొక్క వర్చువల్ మెమరీ మేనేజర్ యొక్క ప్రాథమిక విధులు ఏమిటి?",
          option_a: "భౌతిక డిస్క్ రీడ్ వేగాన్ని పెంచడానికి",
          option_b: "లాజికల్ చిరునామాలను భౌతిక RAM మరియు ద్వితీయ నిల్వకు మ్యాప్ చేయడానికి",
          option_c: "మెషిన్ కోడ్ సూచనలను డైనమిక్‌గా కంపైల్ చేయడానికి",
          option_d: "మల్టీ-కోర్ ప్రాసెసర్ థ్రెడ్‌లను సింక్రొనైజ్ చేయడానికి"
        },
        ta: {
          question: "ஒரு இயக்க முறைமையின் விர்ச்சுவல் மெமரி மேலாளரின் முதன்மை செயல்பாடு என்ன?",
          option_a: "இயற்பியல் வட்டு வாசிப்பு வேகத்தை அதிகரிக்க",
          option_b: "லாஜிக்கல் முகவரிகளை இயற்பியல் RAM மற்றும் இரண்டாம் நிலை சேமிப்பகத்திற்கு வரைபடமாக்க",
          option_c: "இயந்திரக் குறியீட்டு උපදෙස් டைனமிக்காக தொகுக்க",
          option_d: "மல்டி-கோர் செயலி இழைகளை ஒத்திசைக்க"
        },
        ml: {
          question: "ഒരു ഓപ്പറേറ്റിംഗ് സിസ്റ്റത്തിന്റെ വെർച്വൽ മെമ്മറി മാനേജരുടെ പ്രധാന ചുമതല എന്താണ്?",
          option_a: "ഫിസിക്കൽ ഡിസ്ക് റീഡ് സ്പീഡ് വർദ്ധിപ്പിക്കാൻ",
          option_b: "ലോജിക്കൽ അഡ്രസുകൾ ഫിസിക്കൽ റാമിലേക്കും സെക്കൻഡറി സ്റ്റോറേജിലേക്കും മാപ്പ് ചെയ്യാൻ",
          option_c: "മെഷീൻ കോഡ് നിർദ്ദേശങ്ങൾ ഡൈനാമിക്കായി കംപൈൽ ചെയ്യാൻ",
          option_d: "മൾട്ടി-കോർ പ്രോസസ്സർ ത്രെഡുകൾ സിൻക്രൊണൈസ് ചെയ്യാൻ"
        }
      }
    },

    // --- Artificial Intelligence (5 MCQ, 10 marks each, total 50) ---
    {
      question_id: "ai-q1",
      question: "Which search algorithm is guaranteed to find the shortest path first if edge costs are all equal?",
      option_a: "Depth-First Search (DFS)",
      option_b: "Breadth-First Search (BFS)",
      option_c: "Greedy Best-First Search",
      option_d: "Depth-Limited Search",
      correct_answer: "b",
      marks: 10,
      subject: "Artificial Intelligence",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "यदि एज लागतें समान हों तो कौन सा खोज एल्गोरिदम सबसे पहले सबसे छोटा रास्ता खोजने की गारंटी देता है?",
          option_a: "डेप्थ-फर्स्ट सर्च (DFS)",
          option_b: "ब्रेडथ-फर्स्ट सर्च (BFS)",
          option_c: "ग्रीडी बेस्ट-फर्स्ट सर्च",
          option_d: "डेप्थ-लिमिटेड सर्च"
        },
        te: {
          question: "అన్ని ఎడ్జ్ ఖర్చులు సమానంగా ఉంటే ఏ శోధన అల్గారిథమ్ మొదట చిన్న మార్గాన్ని కనుగొనటానికి హామీ ఇస్తుంది?",
          option_a: "డెప్త్-ఫస్ట్ సెర్చ్ (DFS)",
          option_b: "బ్రెడ్త్-ఫస్ట్ సెర్చ్ (BFS)",
          option_c: "గ్రీడీ బెస్ట్-ఫస్ట్ సెర్చ్",
          option_d: "డెప్త్-లిమిటెడ్ సెర్చ్"
        },
        ta: {
          question: "அனைத்து விளிம்பு செலவுகளும் சமமாக இருந்தால், முதலில் குறுகிய பாதையைக் கண்டறிய எந்த தேடல் அல்காரிதம் உத்தரவாதம் அளிக்கிறது?",
          option_a: "டெப்த்-ஃபர்ஸ்ட் செர்ச் (DFS)",
          option_b: "பிரெட்த்-ஃபர்ஸ்ட் செர்ச் (BFS)",
          option_c: "கிரீடி பெஸ்ட்-ஃபர்ஸ்ட் செர்ச்",
          option_d: "டெப்த்-லிமிடெட் செர்ச்"
        },
        ml: {
          question: "എല്ലാ എഡ്ജ് കോസ്റ്റുകളും തുല്യമാണെങ്കിൽ ഏറ്റവും ചെറിയ പാത ആദ്യം കണ്ടെത്തുന്നതിന് ഗ്യാരണ്ടി നൽകുന്ന സെർച്ച് അൽഗോരിതം ഏതാണ്?",
          option_a: "ഡെപ്ത്-ഫസ്റ്റ് സെർച്ച് (DFS)",
          option_b: "ബ്രെഡ്ത്-ഫസ്റ്റ് സെർച്ച് (BFS)",
          option_c: "ഗ്രീഡി ബെസ്റ്റ്-ഫസ്റ്റ് സെർച്ച്",
          option_d: "ഡെപ്ത്-ലിമിറ്റഡ് സെർച്ച്"
        }
      }
    },
    {
      question_id: "ai-q2",
      question: "What is the main objective of a Supervised Learning model?",
      option_a: "To group unlabeled data into clusters",
      option_b: "To find hidden structures in data without human feedback",
      option_c: "To learn a mapping from input features to output targets based on labeled training data",
      option_d: "To maximize cumulative reward in an unknown environment",
      correct_answer: "c",
      marks: 10,
      subject: "Artificial Intelligence",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "सुपरवाइज्ड लर्निंग मॉडल का मुख्य उद्देश्य क्या है?",
          option_a: "अनलेबल डेटा को क्लस्टर में समूहित करना",
          option_b: "मानव प्रतिक्रिया के बिना डेटा में छिपी संरचनाओं को खोजना",
          option_c: "लेबल वाले प्रशिक्षण डेटा के आधार पर इनपुट सुविधाओं से आउटपुट लक्ष्यों तक मैपिंग सीखना",
          option_d: "अज्ञात वातावरण में संचयी इनाम को अधिकतम करना"
        },
        te: {
          question: "సూపర్‌వైజ్డ్ లెర్నింగ్ మోడల్ యొక్క ప్రధాన లక్ష్యం ఏమిటి?",
          option_a: "లేబుల్ లేని డేటాను క్లస్టర్‌లుగా వర్గీకరించడం",
          option_b: "మానవ అభిప్రాయం లేకుండా డేటాలో దాగి ఉన్న నిర్మాణాలను కనుగొనడం",
          option_c: "లేబుల్ చేసిన శిక్షణ డేటా ఆధారంగా ఇన్‌పుట్ ఫీచర్ల నుండి అవుట్‌పుట్ లక్ష్యాలకు మ్యాపింగ్‌ను నేర్చుకోవడం",
          option_d: "తెలియని వాతావరణంలో సంచిత బహుమతిని గరిష్టీకరించడం"
        },
        ta: {
          question: "ஒரு சூப்பர்வைஸ்டு லேர்னிங் மாதிரியின் முக்கிய நோக்கம் என்ன?",
          option_a: "லேபிளிடப்படாத தரவை கிளஸ்டர்களாக குழுவாக்க",
          option_b: "மனித கருத்து இல்லாமல் தரவில் மறைக்கப்பட்ட அமைப்புகளைக் கண்டறிய",
          option_c: "லேபிளிடப்பட்ட பயிற்சி தரவின் அடிப்படையில் உள்ளீட்டு அம்சங்களிலிருந்து வெளியீட்டு இலக்குகளுக்கு மேப்பிங்கைக் கற்க",
          option_d: "அறியப்படாத சூழலில் ஒட்டுமொத்த வெகுமதியை அதிகரிக்க"
        },
        ml: {
          question: "ഒരു സൂപ്പർവൈസ്ഡ് ലേണിംഗ് മോഡലിന്റെ പ്രധാന ലക്ഷ്യം എന്താണ്?",
          option_a: "ലേബൽ ചെയ്യാത്ത ഡാറ്റ ക്ലസ്റ്ററുകളാക്കി മാറ്റുക",
          option_b: "മനുഷ്യന്റെ ഇടപെടലില്ലാതെ ഡാറ്റയിലെ മറഞ്ഞിരിക്കുന്ന ഘടനകൾ കണ്ടെത്തുക",
          option_c: "ലേബൽ ചെയ്ത ട്രെയിനിംഗ് ഡാറ്റയെ അടിസ്ഥാനമാക്കി ഇൻപുട്ട് ഫീച്ചറുകളിൽ നിന്ന് ഔട്ട്പുട്ട് ടാർഗെറ്റുകളിലേക്കുള്ള മാപ്പിംഗ് പഠിക്കുക",
          option_d: "ഒരു അജ്ഞാത അന്തരീക്ഷത്തിൽ ക്യുമുലേറ്റീവ് റിവാർഡ് പരമാവധി വർദ്ധിപ്പിക്കുക"
        }
      }
    },
    {
      question_id: "ai-q3",
      question: "In deep learning, what is the primary purpose of an activation function like ReLU?",
      option_a: "To introduce non-linearity into the network",
      option_b: "To scale input parameters between -1 and 1",
      option_c: "To compute the derivative of the loss function",
      option_d: "To act as a hardware accelerator",
      correct_answer: "a",
      marks: 10,
      subject: "Artificial Intelligence",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "डीप लर्निंग में, ReLU जैसे एक्टिवेशन फ़ंक्शन का प्राथमिक उद्देश्य क्या है?",
          option_a: "नेटवर्क में गैर-रैखिकता (Non-linearity) को पेश करना",
          option_b: "इनपुट मापदंडों को -1 और 1 के बीच स्केल करना",
          option_c: "लॉस फ़ंक्शन के व्युत्पन्न की गणना करना",
          option_d: "हार्डवेयर त्वरक के रूप में कार्य करना"
        },
        te: {
          question: "డీప్ లెర్నింగ్‌లో, ReLU వంటి యాక్టివేషన్ ఫంక్షన్ యొక్క ప్రాథమిక ప్రయోజనం ఏమిటి?",
          option_a: "నెట్‌వర్క్‌లోకి నాన్-లీనియరిటీని ప్రవేశపెట్టడం",
          option_b: "ఇన్‌పుట్ పారామితులను -1 మరియు 1 మధ్య స్కేల్ చేయడం",
          option_c: "లాస్ ఫంక్షన్ యొక్క ఉత్పన్నాన్ని లెక్కించడం",
          option_d: "హార్డ్‌వేర్ యాక్సిలరేటర్‌గా పనిచేయడం"
        },
        ta: {
          question: "டீப் லேர்னிங்கில், ReLU போன்ற செயல்படுத்தல் செயல்பாட்டின் முதன்மை நோக்கம் என்ன?",
          option_a: "நெட்வொர்க்கில் நேரியல் அல்லாத தன்மையை (non-linearity) அறிமுகப்படுத்த",
          option_b: "உள்ளீட்டு அளவுருக்களை -1 மற்றும் 1 க்கு இடையே அளவிட",
          option_c: "இழப்பு செயல்பாட்டின் வழித்தோன்றலைக் கணக்கிட",
          option_d: "ஹார்டுவேர் முடக்கியாக செயல்பட"
        },
        ml: {
          question: "ഡീപ് ലേണിംഗിൽ, ReLU പോലുള്ള ഒരു ആക്റ്റിവേഷൻ ഫംഗ്ഷന്റെ പ്രധാന ലക്ഷ്യം എന്താണ്?",
          option_a: "നെറ്റ്‌വർക്കിലേക്ക് നോൺ-ലീനിയറിറ്റി കൊണ്ടുവരിക",
          option_b: "ഇൻപുട്ട് പാരാമീറ്ററുകൾ -1 നും 1 നും ഇടയിൽ സ്കെയിൽ ചെയ്യുക",
          option_c: "ലോസ് ഫംഗ്ഷന്റെ ഡെറിവേറ്റീവ് കണക്കാക്കുക",
          option_d: "ഒരു ഹാർഡ്‌വെയർ ആക്സിലറേറ്ററായി പ്രവർത്തിക്കുക"
        }
      }
    },
    {
      question_id: "ai-q4",
      question: "Which of the following is an example of an Unsupervised Learning task?",
      option_a: "Image classification",
      option_b: "Sentiment analysis",
      option_c: "Customer segmentation via K-Means Clustering",
      option_d: "Spam detection",
      correct_answer: "c",
      marks: 10,
      subject: "Artificial Intelligence",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "निम्नलिखित में से कौन सा अनसुपरवाइज्ड लर्निंग कार्य का एक उदाहरण है?",
          option_a: "इमेज वर्गीकरण",
          option_b: "भावना विश्लेषण (Sentiment analysis)",
          option_c: "K-Means क्लस्टरिंग के माध्यम से ग्राहक विभाजन",
          option_d: "स्पैम पहचान"
        },
        te: {
          question: "కింది వాటిలో అన్‌సూపర్‌వైజ్డ్ లెర్నింగ్ టాస్క్‌కు ఉదాహరణ ఏది?",
          option_a: "ఇమేజ్ వర్గీకరణ",
          option_b: "సెంటిమెంట్ విశ్లేషణ",
          option_c: "K-మీన్స్ క్లస్టరింగ్ ద్వారా కస్టమర్ విభజన",
          option_d: "స్పామ్ గుర్తింపు"
        },
        ta: {
          question: "பின்வருவனவற்றில் அன்சூப்பர்வைஸ்டு லேர்னிங் பணிக்கு எடுத்துக்காட்டு எது?",
          option_a: "படம் வகைப்பாடு",
          option_b: "மனநிலை பகுப்பாய்வு",
          option_c: "K-மீன்ஸ் கிளஸ்டரிங் மூலம் வாடிக்கையாளர் பிரிவு",
          option_d: "ஸ்பேம் கண்டறிதல்"
        },
        ml: {
          question: "താഴെ പറയുന്നവയിൽ അൺസൂപ്പർവൈസ്ഡ് ലേണിംഗ് ടാസ്കിന് ഉദാഹരണം ഏതാണ്?",
          option_a: "ഇമേജ് ക്ലാസിഫിക്കേഷൻ",
          option_b: "സെന്റിമെന്റ് അനാലിസിസ്",
          option_c: "K-മീൻസ് ക്ലസ്റ്ററിംഗ് വഴിയുള്ള കസ്റ്റമർ സെഗ്മെന്റേഷൻ",
          option_d: "സ്പാം ഡിറ്റക്ഷൻ"
        }
      }
    },
    {
      question_id: "ai-q5",
      question: "What is the primary function of the 'transformer' architecture widely used in modern LLMs?",
      option_a: "To transform analog audio into digital frequencies",
      option_b: "To process sequential data using self-attention mechanisms in parallel",
      option_c: "To optimize neural network learning rates",
      option_d: "To perform matrix multiplications on low-power IoT devices",
      correct_answer: "b",
      marks: 10,
      subject: "Artificial Intelligence",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "आधुनिक LLMs में व्यापक रूप से उपयोग की जाने वाली 'ट्रांसफॉर्मर' आर्किटेक्चर का प्राथमिक कार्य क्या है?",
          option_a: "एनालॉग ऑडियो को डिजिटल आवृत्तियों में बदलना",
          option_b: "समानांतर में स्व-ध्यान (self-attention) तंत्र का उपयोग करके अनुक्रमिक डेटा को संसाधित करना",
          option_c: "न्यूरल नेटवर्क सीखने की दरों को अनुकूलित करना",
          option_d: "कम-शक्ति वाले IoT उपकरणों पर मैट्रिक्स गुणा करना"
        },
        te: {
          question: "ఆధునిక LLMలలో విస్తృతంగా ఉపయోగించబడే 'ట్రాన్స్‌ఫార్మర్' ఆర్కిటెక్చర్ యొక్క ప్రాథమిక విధి ఏమిటి?",
          option_a: "అనలాగ్ ఆడియోను డిజిటల్ ఫ్రీక్వెన్సీలుగా మార్చడం",
          option_b: "సమాంతరంగా సెల్ఫ్-అటెన్షన్ విధానాలను ఉపయోగించి సీక్వెన్షియల్ డేటాను ప్రాసెస్ చేయడం",
          option_c: "న్యూరల్ నెట్‌వర్క్ లెర్నింగ్ రేట్లను ఆప్టిమైజ్ చేయడం",
          option_d: "తక్కువ పవర్ ఉన్న IoT పరికరాలలో మాతృక గుణకారాలను చేయడం"
        },
        ta: {
          question: "நவீன LLMகளில் பரவலாகப் பயன்படுத்தப்படும் 'டிரான்ஸ்ஃபார்மர்' அமைப்பின் முதன்மை செயல்பாடு என்ன?",
          option_a: "அனலாக் ஆடியோவை டிஜிட்டல் அதிர்வெண்களாக மாற்ற",
          option_b: "சுய-கவன வழிமுறைகளைப் பயன்படுத்தி வரிசைமுறை தரவை ஒரே நேரத்தில் செயலாக்க",
          option_c: "நரம்பியல் நெட்வொர்க் கற்றல் விகிதங்களை மேம்படுத்த",
          option_d: "குறைந்த சக்தி கொண்ட IoT சாதனங்களில் மேட்ரிக்ஸ் பெருக்கங்களை செய்ய"
        },
        ml: {
          question: "ആധുനിക LLM-കളിൽ വ്യാപകമായി ഉപയോഗിക്കുന്ന 'ട്രാൻസ്ഫോർമർ' ആർക്കിടെക്ചറിന്റെ പ്രധാന പ്രവർത്തനം എന്താണ്?",
          option_a: "അനലോഗ് ഓഡിയോയെ ഡിജിറ്റൽ ഫ്രീക്വൻസികളാക്കി മാറ്റുക",
          option_b: "സെൽഫ്-അറ്റൻഷൻ മെക്കാനിസങ്ങൾ ഉപയോഗിച്ച് സീക്വൻഷ്യൽ ഡാറ്റ പാരലലായി പ്രോസസ്സ് ചെയ്യുക",
          option_c: "ന്യൂറൽ നെറ്റ്‌വർക്ക് ലേണിംഗ് റേറ്റുകൾ ഒപ്റ്റിമൈസ് ചെയ്യുക",
          option_d: "ലോ-പവർ IoT ഉപകരണങ്ങളിൽ മാട്രിക്സ് മൾട്ടിപ്ലിക്കേഷൻ നടത്തുക"
        }
      }
    },

    // --- Cyber Security (5 MCQ, 10 marks each, total 50) ---
    {
      question_id: "cy-q1",
      question: "What does the 'C' stand for in the CIA triad of information security?",
      option_a: "Compliance",
      option_b: "Confidentiality",
      option_c: "Centralization",
      option_d: "Cryptography",
      correct_answer: "b",
      marks: 10,
      subject: "Cyber Security",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "सूचना सुरक्षा के CIA ट्रायड में 'C' का क्या अर्थ है?",
          option_a: "अनुपालन (Compliance)",
          option_b: "गोपनीयता (Confidentiality)",
          option_c: "केंद्रीयकरण (Centralization)",
          option_d: "क्रिप्टोग्राफी (Cryptography)"
        },
        te: {
          question: "సమాచార భద్రత యొక్క CIA ట్రయాడ్‌లో 'C' దేనిని సూచిస్తుంది?",
          option_a: "కంప్లైయెన్స్",
          option_b: "గోప్యత (Confidentiality)",
          option_c: "సెంట్రలైజేషన్",
          option_d: "క్రిప్టోగ్రఫీ"
        },
        ta: {
          question: "தகவல் பாதுகாப்பின் CIA முக்கோணத்தில் 'C' என்பது எதைக் குறிக்கிறது?",
          option_a: "இணக்கம் (Compliance)",
          option_b: "ரகசியத்தன்மை (Confidentiality)",
          option_c: "மத்தியமயமாக்கல்",
          option_d: "கிரிப்டோகிராஃபி"
        },
        ml: {
          question: "ഇൻഫർമേഷൻ സെക്യൂരിറ്റിയുടെ CIA ട്രയാഡിൽ 'C' എന്നത് എന്തിനെ സൂചിപ്പിക്കുന്നു?",
          option_a: "കംപ്ലയൻസ്",
          option_b: "രഹസ്യാത്മകത (Confidentiality)",
          option_c: "സെൻട്രലൈസേഷൻ",
          option_d: "ക്രിപ്റ്റോഗ്രാഫി"
        }
      }
    },
    {
      question_id: "cy-q2",
      question: "Which type of attack involves a malicious actor intercepting and potentially altering communications between two parties?",
      option_a: "Man-in-the-Middle (MitM)",
      option_b: "SQL Injection",
      option_c: "Denial of Service (DoS)",
      option_d: "Cross-Site Scripting (XSS)",
      correct_answer: "a",
      marks: 10,
      subject: "Cyber Security",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "किस प्रकार के हमले में एक दुर्भावनापूर्ण हमलावर दो पक्षों के बीच संचार को रोकता है और संभावित रूप से बदलता है?",
          option_a: "मैन-इन-द-मिडिल (MitM)",
          option_b: "SQL इंजेक्शन",
          option_c: "डिनायल ऑफ सर्विस (DoS)",
          option_d: "क्रॉस-साइट स्क्रिप्टिंग (XSS)"
        },
        te: {
          question: "ఇద్దరి వ్యక్తుల మధ్య సంభాషణను అడ్డుకుని మరియు మార్చే దాడి రకం ఏది?",
          option_a: "మ్యాన్-ఇన్-ది-మిడిల్ (MitM)",
          option_b: "SQL ఇంజెక్షన్",
          option_c: "డినైయల్ ఆఫ్ సర్వీస్ (DoS)",
          option_d: "క్రాస్-సైట్ స్క్రిప్టింగ్ (XSS)"
        },
        ta: {
          question: "இரு தரப்பினருக்கு இடையேயான தகவல்தொடர்புகளை இடைமறித்து மாற்றியமைக்கும் தாக்குதல் வகை எது?",
          option_a: "மேன்-இன்-தி-மிடில் (MitM)",
          option_b: "SQL இன்ஜெக்ஷன்",
          option_c: "டீனைல் ஆஃப் சர்வீஸ் (DoS)",
          option_d: "கிராஸ்-சைட் ஸ்கிரிப்டிங் (XSS)"
        },
        ml: {
          question: "രണ്ട് വ്യക്തികൾ തമ്മിലുള്ള ആശയവിനിമയം തടസ്സപ്പെടുത്തുകയും മാറ്റം വരുത്തുകയും ചെയ്യുന്ന ആക്രമണം ഏതാണ്?",
          option_a: "മാൻ-ഇൻ-ദി-മിഡിൽ (MitM)",
          option_b: "SQL ഇൻജക്ഷൻ",
          option_c: "ഡിനയൽ ഓഫ് സർവീസ് (DoS)",
          option_d: "ക്രോസ്-സൈറ്റ് സ്ക്രിപ്റ്റിംഗ് (XSS)"
        }
      }
    },
    {
      question_id: "cy-q3",
      question: "What is the primary purpose of a salt in cryptographic hashing of passwords?",
      option_a: "To compress the password length",
      option_b: "To prevent rainbow table and dictionary attacks by adding unique random data to each password before hashing",
      option_c: "To encrypt the password with a public key",
      option_d: "To speed up the comparison during login verification",
      correct_answer: "b",
      marks: 10,
      subject: "Cyber Security",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "पासवर्ड के क्रिप्टोग्राफिक हैशिंग में सॉल्ट (salt) का प्राथमिक उद्देश्य क्या है?",
          option_a: "पासवर्ड की लंबाई को संपीड़ित करना",
          option_b: "हैशिंग से पहले प्रत्येक पासवर्ड में अद्वितीय यादृच्छिक डेटा जोड़कर रेनबो टेबल और डिक्शनरी हमलों को रोकना",
          option_c: "सार्वजनिक कुंजी के साथ पासवर्ड को एन्क्रिप्ट करना",
          option_d: "लॉगिन सत्यापन के दौरान तुलना को तेज़ करना"
        },
        te: {
          question: "పాస్‌వర్డ్‌ల క్రిప్టోగ్రాఫిక్ హ్యాషింగ్‌లో సాల్ట్ యొక్క ప్రాథమిక ప్రయోజనం ఏమిటి?",
          option_a: "పాస్‌వర్డ్ పొడవును కుదించడానికి",
          option_b: "హ్యాషింగ్‌కు ముందు ప్రతి పాస్‌వర్డ్‌కు ప్రత్యేకమైన యాదృచ్ఛిక డేటాను జోడించడం ద్వారా రెయిన్‌బో టేబుల్ మరియు నిఘంటువు దాడులను నిరోధించడానికి",
          option_c: "పబ్లిక్ కీతో పాస్‌వర్డ్‌ను ఎన్‌క్రిప్ట్ చేయడానికి",
          option_d: "లాగిన్ ధృవీకరణ సమయంలో పోలికను వేగవంతం చేయడానికి"
        },
        ta: {
          question: "கடவுச்சொற்களின் கிரிப்டோகிராஃபிக் ஹாஷிங்கில் சால்ட்டின் முதன்மை நோக்கம் என்ன?",
          option_a: "கடவுச்சொல் நீளத்தை சுருக்க",
          option_b: "ஹாஷிங்கிற்கு முன் ஒவ்வொரு கடவுச்சொல்லிலும் தனித்துவமான ரேண்டம் தரவைச் சேர்ப்பதன் மூலம் ரெயின்போ டேபிள் மற்றும் அகராதி தாக்குதல்களைத் தடுக்க",
          option_c: "பொது விசையுடன் கடவுச்சொல்லை குறியாக்கம் செய்ய",
          option_d: "உள்நுழைவு சரிபார்ப்பின் போது ஒப்பீட்டை వేகப்படுத்த"
        },
        ml: {
          question: "പാസ്‌വേഡുകളുടെ ക്രിപ്‌റ്റോഗ്രാഫിക് ഹാഷിംഗിൽ സോൾട്ടിന്റെ (salt) പ്രധാന ലക്ഷ്യം എന്താണ്?",
          option_a: "പാസ്‌വേഡ് ദൈർഘ്യം കുറയ്ക്കാൻ",
          option_b: "ഹാഷിംഗിന് മുമ്പ് ഓരോ പാസ്‌വേഡിലും അദ്വിതീയ റാൻഡം ഡാറ്റ ചേർത്ത് റെയിൻബോ ടേബിൾ, ഡിക്ഷണറി ആക്രമണങ്ങൾ തടയാൻ",
          option_c: "പബ്ലിക് കീ ഉപയോഗിച്ച് പാസ്‌വേഡ് എൻക്രിപ്റ്റ് ചെയ്യാൻ",
          option_d: "ലോഗിൻ വെരിഫിക്കേഷൻ വേഗത്തിലാക്കാൻ"
        }
      }
    },
    {
      question_id: "cy-q4",
      question: "Which of the following describes a phishing attack?",
      option_a: "Overwhelming a web server with fake connection requests",
      option_b: "Injecting malicious scripts into a trusted website database",
      option_c: "Using social engineering to trick individuals into revealing sensitive credentials via fraudulent emails",
      option_d: "Scanning open ports on a corporate firewall",
      correct_answer: "c",
      marks: 10,
      subject: "Cyber Security",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "निम्नलिखित में से कौन सा फ़िशिंग हमले का वर्णन करता है?",
          option_a: "नकली कनेक्शन अनुरोधों के साथ एक वेब सर्वर को अभिभूत करना",
          option_b: "एक विश्वसनीय वेबसाइट डेटाबेस में दुर्भावनापूर्ण स्क्रिप्ट इंजेक्ट करना",
          option_c: "सोशल इंजीनियरिंग का उपयोग करके धोखाधड़ी वाले ईमेल के माध्यम से संवेदनशील क्रेडेंशियल्स को प्रकट करने के लिए व्यक्तियों को बरगलाना",
          option_d: "कॉर्पोरेट फ़ायरवॉल पर खुले पोर्ट स्कैन करना"
        },
        te: {
          question: "కింది వాటిలో ఫిషింగ్ దాడిని వివరించేది ఏది?",
          option_a: "నకిలీ కనెక్షన్ అభ్యర్థనలతో వెబ్ సర్వర్‌ను ఓవర్‌లోడ్ చేయడం",
          option_b: "నమ్మకమైన వెబ్‌సైట్ డేటాబేస్‌లోకి హానికరమైన స్క్రిప్ట్‌లను ఇంజెక్ట్ చేయడం",
          option_c: "మోసపూరిత ఇమెయిల్ల ద్వారా సున్నితమైన ఆధారాలను బహిర్గతం చేయడానికి వ్యక్తులను మోసం చేయడానికి సోషల్ ఇంజనీరింగ్‌ను ఉపయోగించడం",
          option_d: "కార్పొరేట్ ఫైర్‌వాల్‌లో ఓపెన్ పోర్ట్‌లను స్కాన్ చేయడం"
        },
        ta: {
          question: "பின்வருவனவற்றில் ஃபிஷிங் தாக்குதலை விவரிப்பது எது?",
          option_a: "போலி இணைப்பு கோரிக்கைகளுடன் ஒரு வலை சேவையகத்தை திணறடிப்பது",
          option_b: "நம்பகமான வலைத்தள தரவுத்தளத்தில் தீங்கிழைக்கும் ஸ்கிரிப்ட்களை செலுத்துவது",
          option_c: "மோசடி மின்னஞ்சல்கள் மூலம் முக்கியமான தகவல்களை வெளிப்படுத்த மனிதர்களை ஏமாற்ற சோஷியல் இன்ஜினியரிங் பயன்படுத்துவது",
          option_d: "நிறுவன ஃபயர்வால் திறந்த போர்ட்களை ஸ்கேன் செய்வது"
        },
        ml: {
          question: "താഴെ പറയുന്നവയിൽ ഫിഷിംഗ് ആക്രമണത്തെ വിവരിക്കുന്നത് ഏതാണ്?",
          option_a: "വ്യാജ കണക്ഷൻ അഭ്യർത്ഥനകൾ ഉപയോഗിച്ച് വെബ് സെർവർ ഓവർലോഡ് ചെയ്യുക",
          option_b: "വിശ്വസ്തമായ വെബ്‌സൈറ്റ് ഡാറ്റാബേസിലേക്ക് ദോഷകരമായ സ്ക്രിപ്റ്റുകൾ നൽകുക",
          option_c: "വ്യാജ ഇമെയിലുകളിലൂടെ വ്യക്തികളെ വഞ്ചിച്ചു രഹസ്യ വിവരങ്ങൾ ചോർത്താൻ സോഷ്യൽ എഞ്ചിനീയറിംഗ് ഉപയോഗിക്കുക",
          option_d: "കോർപ്പറേറ്റ് ഫയർവാളിലെ ഓപ്പൺ പോർട്ടുകൾ സ്കാൻ ചെയ്യുക"
        }
      }
    },
    {
      question_id: "cy-q5",
      question: "What is the main function of a Firewall in a network security infrastructure?",
      option_a: "To backup critical system databases",
      option_b: "To monitor and filter incoming and outgoing network traffic based on security rules",
      option_c: "To automatically patch vulnerable operating system kernels",
      option_d: "To generate secure randomized multi-factor authentication tokens",
      correct_answer: "b",
      marks: 10,
      subject: "Cyber Security",
      created_by: "faculty-1",
      created_at: new Date().toISOString(),
      translations: {
        hi: {
          question: "नेटवर्क सुरक्षा अवसंरचना में फ़ायरवॉल का मुख्य कार्य क्या है?",
          option_a: "महत्वपूर्ण सिस्टम डेटाबेस का बैकअप लेना",
          option_b: "सुरक्षा नियमों के आधार पर आने वाले और जाने वाले नेटवर्क ट्रैफ़िक की निगरानी और फ़िल्टर करना",
          option_c: "कमजोर ऑपरेटिंग सिस्टम कर्नेल को स्वचालित रूप से पैच करना",
          option_d: "सुरक्षित यादृच्छिक बहु-कारक प्रमाणीकरण टोकन उत्पन्न करना"
        },
        te: {
          question: "నెట్‌వర్క్ భద్రతా మౌలిక సదుపాయాలలో ఫైర్‌వాల్ యొక్క ప్రధాన విధి ఏమిటి?",
          option_a: "కీలకమైన సిస్టమ్ డేటాబేస్లను బ్యాకప్ చేయడం",
          option_b: "భద్రతా నియమాల ఆధారంగా లోపలికి వచ్చే మరియు వెలుపలికి వెళ్లే నెట్‌వర్క్ ట్రాఫిక్‌ను పర్యవేక్షించడం మరియు ఫిల్టర్ చేయడం",
          option_c: "హానికరమైన ఆపరేటింగ్ సిస్టమ్ కెర్నల్‌లను స్వయంచాలకంగా ప్యాచ్ చేయడం",
          option_d: "సురక్షితమైన యాదృచ్ఛిక మల్టీ-ఫాక్టర్ ప్రామాణీకరణ టోకెన్‌లను సృష్టించడం"
        },
        ta: {
          question: "நெட்வொர்க் பாதுகாப்பு அமைப்பில் ஃபயர்வால் (Firewall) இன் முக்கிய செயல்பாடு என்ன?",
          option_a: "முக்கியமான கணினி தரவுத்தளங்களை காப்புப்பிரதி எடுக்க",
          option_b: "பாதுகாப்பு விதிகளின் அடிப்படையில் உள்வரும் மற்றும் வெளிச்செல்லும் நெட்வொர்க் போக்குவரத்தை கண்காணிக்கவும் வடிகட்டவும்",
          option_c: "பாதிக்கப்படக்கூடிய இயக்க முறைமை கர்னல்களை தானாகவே சரிசெய்ய",
          option_d: "பாதுகாப்பான ரேண்டமைக்கப்பட்ட பல காரணி அங்கீகார டோக்கன்களை உருவாக்க"
        },
        ml: {
          question: "ഒരു നെറ്റ്‌വർക്ക് സെക്യൂരിറ്റി ഇൻഫ്രാസ്ട്രക്ചറിൽ ഫയർവാളിന്റെ പ്രധാന പ്രവർത്തനം എന്താണ്?",
          option_a: "പ്രധാനപ്പെട്ട സിസ്റ്റം ഡാറ്റാബേസുകൾ ബാക്കപ്പ് ചെയ്യുക",
          option_b: "സെക്യൂരിറ്റി റൂളുകൾ അടിസ്ഥാനമാക്കി വരുന്നതും പോകുന്നതുമായ നെറ്റ്‌വർക്ക് ട്രാഫിക് നിരീക്ഷിക്കുകയും ഫിൽട്ടർ ചെയ്യുകയും ചെയ്യുക",
          option_c: "ഓപ്പറേറ്റിംഗ് സിസ്റ്റം കേർണലുകൾ സ്വയമേവ പാച്ച് ചെയ്യുക",
          option_d: "സുരക്ഷിതമായ മൾട്ടി-ഫാക്ടർ ഓതന്റിക്കേഷൻ ടോക്കണുകൾ നിർമ്മിക്കുക"
        }
      }
    }
  ];
  localStorage.setItem("sim_questions", JSON.stringify(initialQuestions));
};

initializeLocalStorage();

class MockFirebaseStore {
  private authListeners: ((user: UserProfile | null) => void)[] = [];
  private currentUser: UserProfile | null = null;

  constructor() {
    // Restore persistent session if exists
    const storedSession = localStorage.getItem("sim_current_session");
    if (storedSession) {
      this.currentUser = JSON.parse(storedSession);
    }
  }

  getCurrentUser(): UserProfile | null {
    return this.currentUser;
  }

  subscribeAuth(callback: (user: UserProfile | null) => void): () => void {
    this.authListeners.push(callback);
    // Execute immediately with current state
    callback(this.currentUser);
    return () => {
      this.authListeners = this.authListeners.filter(l => l !== callback);
    };
  }

  private notifyAuth() {
    this.authListeners.forEach(listener => listener(this.currentUser));
  }

  async registerUser(email: string, password: string, profile: Omit<UserProfile, "uid" | "createdAt">): Promise<UserProfile> {
    const users = this.getCollection<UserProfile>("sim_users");
    const credentials = JSON.parse(localStorage.getItem("sim_credentials") || "{}");

    if (credentials[email.toLowerCase()]) {
      throw new Error("auth/email-already-in-use");
    }

    const uid = "uid_" + Math.random().toString(36).substring(2, 11);
    const newProfile: UserProfile = {
      ...profile,
      uid,
      createdAt: new Date().toISOString()
    };

    // Store profile
    users[uid] = newProfile;
    this.saveCollection("sim_users", users);

    // Store mock credentials
    credentials[email.toLowerCase()] = { uid, password };
    localStorage.setItem("sim_credentials", JSON.stringify(credentials));

    // Sign in automatically
    this.currentUser = newProfile;
    localStorage.setItem("sim_current_session", JSON.stringify(newProfile));
    this.notifyAuth();

    return newProfile;
  }

  async signInUser(email: string, password: string): Promise<UserProfile> {
    const credentials = JSON.parse(localStorage.getItem("sim_credentials") || "{}");
    const cred = credentials[email.toLowerCase()];

    if (!cred || cred.password !== password) {
      throw new Error("auth/invalid-credential");
    }

    const users = this.getCollection<UserProfile>("sim_users");
    const profile = users[cred.uid];

    if (!profile) {
      throw new Error("auth/user-not-found");
    }

    this.currentUser = profile;
    localStorage.setItem("sim_current_session", JSON.stringify(profile));
    this.notifyAuth();

    return profile;
  }

  async signOutUser(): Promise<void> {
    this.currentUser = null;
    localStorage.removeItem("sim_current_session");
    this.notifyAuth();
  }

  // --- Firestore Simulation ---

  getCollection<T>(key: string): Record<string, T> {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : {};
  }

  saveCollection<T>(key: string, data: Record<string, T>) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  getArrayCollection<T>(key: string): T[] {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  saveArrayCollection<T>(key: string, data: T[]) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  async getUser(uid: string): Promise<UserProfile | null> {
    const users = this.getCollection<UserProfile>("sim_users");
    return users[uid] || null;
  }

  async saveUser(profile: UserProfile): Promise<void> {
    const users = this.getCollection<UserProfile>("sim_users");
    users[profile.uid] = profile;
    this.saveCollection("sim_users", users);
    
    // Update active session profile if matching current user
    if (this.currentUser?.uid === profile.uid) {
      this.currentUser = profile;
      localStorage.setItem("sim_current_session", JSON.stringify(profile));
      this.notifyAuth();
    }
  }
}

export const mockStore = new MockFirebaseStore();
