import { Question } from "../types";

export interface TranslatedQuestionText {
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
}

// Subject translations mapping
const SUBJECT_MAP: Record<string, Record<string, string>> = {
  "computer science": {
    hi: "कंप्यूटर साइंस",
    te: "కంప్యూటర్ సైన్స్",
    ta: "கணினி அறிவியல்",
    ml: "കംപ്യൂട്ടർ സയൻസ്"
  },
  "artificial intelligence": {
    hi: "आर्टिफिशियल इंटेलिजेंस",
    te: "ఆర్టిఫిషియల్ ఇంటెలిజెన్స్",
    ta: "செயற்கை நுண்ணறிவு",
    ml: "ആർട്ടിഫിഷ്യൽ ഇന്റലിജൻസ്"
  },
  "mathematics": {
    hi: "गणित",
    te: "గణితం",
    ta: "கணிதம்",
    ml: "ഗണിതം"
  },
  "electrical engineering": {
    hi: "इलेक्ट्रिकल इंजीनियरिंग",
    te: "ఎలక్ట్రికల్ ఇంజనీరింగ్",
    ta: "மின்றியல் பொறியியல்",
    ml: "ഇലക്ട്രിക്കൽ എഞ്ചിനീയറിംഗ്"
  },
  "data science": {
    hi: "डेटा साइंस",
    te: "డేటా సైన్స్",
    ta: "தரவு அறிவியல்",
    ml: "ഡാറ്റാ സയൻസ്"
  },
  "cyber security": {
    hi: "साइबर सुरक्षा",
    te: "సైబర్ సెక్యూరిటీ",
    ta: "சைபர் பாதுகாப்பு",
    ml: "സൈബർ സെക്യൂരിറ്റി"
  },
  "civil engineering": {
    hi: "सिविल इंजीनियरिंग",
    te: "సివిల్ ఇంజనీరింగ్",
    ta: "சிவில் பொறியியல்",
    ml: "സിവിൽ എഞ്ചിനീയറിംഗ്"
  },
  "mechanical engineering": {
    hi: "मैकेनिकल इंजीनियरिंग",
    te: "మెకానికల్ ఇంజనీరింగ్",
    ta: "இயந்திரவியல் பொறியியல்",
    ml: "മെക്കാനിക്കൽ എഞ്ചിനീയറിംഗ്"
  },
  "quantitative aptitude": {
    hi: "मात्रात्मक योग्यता",
    te: "క్వాంటిటేటివ్ ఆప్టిట్యూడ్",
    ta: "அளவியல் திறன்",
    ml: "ക്വാണ്ടിറ്റേറ്റീവ് ആപ്റ്റിറ്റ്യൂഡ്"
  },
  "logical reasoning": {
    hi: "तार्किक तर्क",
    te: "లాజికల్ రీజనింగ్",
    ta: "தர்க்கரீதியான தர்க்கம்",
    ml: "ലോജിക്കൽ റീസണിംഗ്"
  },
  "verbal ability": {
    hi: "मौखिक योग्यता",
    te: "వెర్బల్ ఎబిలిటీ",
    ta: "வாய்மொழி திறன்",
    ml: "వెర్బల్ ఎബിലിറ്റി"
  },
  "general": {
    hi: "सामान्य",
    te: "సాధారణ",
    ta: "பொது",
    ml: "ജനറൽ"
  },
  "other": {
    hi: "अन्य",
    te: "ఇతర",
    ta: "மற்றவை",
    ml: "മറ്റുള്ളവ"
  }
};

/**
 * Returns translated subject name based on selected language
 */
export function getTranslatedSubject(subject: string | null | undefined, lang: string): string {
  if (!subject) return "";
  const primaryLang = lang ? lang.split("-")[0].toLowerCase() : "en";
  if (primaryLang === "en") return subject;

  const key = subject.trim().toLowerCase();
  if (SUBJECT_MAP[key] && SUBJECT_MAP[key][primaryLang]) {
    return SUBJECT_MAP[key][primaryLang];
  }
  return subject;
}

// Exam Name translations
const EXAM_MAP: Record<string, Record<string, string>> = {
  "computer science - mid term exam": {
    hi: "कंप्यूटर साइंस - मध्यावधि परीक्षा",
    te: "కంప్యూటర్ సైన్స్ - మిడ్ టర్మ్ పరీక్ష",
    ta: "கணினி அறிவியல் - இடைப்பருவ தேர்வு",
    ml: "കംപ്യൂട്ടർ സയൻസ് - മിഡ് ടേം പരീക്ഷ"
  },
  "artificial intelligence - mid term": {
    hi: "आर्टिफिशियल इंटेलिजेंस - मध्यावधि परीक्षा",
    te: "ఆర్టిఫిషియల్ ఇంటెలిజెన్స్ - మిడ్ టర్మ్ పరీక్ష",
    ta: "செயற்கை நுண்ணறிவு - இடைப்பருவ தேர்வு",
    ml: "ആർട്ടിഫിഷ്യൽ ഇന്റലിജൻസ് - മിഡ് ടേം പരീക്ഷ"
  },
  "mathematics - final examination": {
    hi: "गणित - अंतिम परीक्षा",
    te: "గణితం - వార్షిక పరీక్ష",
    ta: "கணிதம் - இறுதி தேர்வு",
    ml: "ഗണിതം - ഫൈനൽ പരീക്ഷ"
  },
  "cyber security fundamentals - quiz": {
    hi: "साइबर सुरक्षा मूल बातें - क्विज़",
    te: "సైబర్ సెక్యూరిటీ మూలాలు - క్విజ్",
    ta: "சைபர் பாதுகாப்பு அடிப்படைகள் - வினாடி வினா",
    ml: "സൈബർ സെക്യൂരിറ്റി അടിസ്ഥാനങ്ങൾ - ക്വിസ്"
  },
  "data science - end semester exam": {
    hi: "डेटा साइंस - अंतिम सेमेस्टर परीक्षा",
    te: "डेटा साइंस - एण्ड सेमिस्टर परीक्षा",
    ta: "தரவு அறிவியல் - இறுதி செமஸ்டர் தேர்வு",
    ml: "ഡാറ്റാ സയൻസ് - എൻഡ് സെമസ്റ്റർ പരീക്ഷ"
  },
  "quantitative aptitude test": {
    hi: "मात्रात्मक योग्यता परीक्षा",
    te: "క్వాంటిటేటివ్ ఆప్టిట్యూడ్ పరీక్ష",
    ta: "அளவியல் திறன் தேர்வு",
    ml: "ക്വാണ്ടിറ്റേറ്റീവ് ആപ്റ്റിറ്റ്യൂഡ് പരീക്ഷ"
  },
  "logical reasoning assessment": {
    hi: "तार्किक तर्क मूल्यांकन",
    te: "లాజికల్ రీజనింగ్ మూల్యాంకనం",
    ta: "தர்க்கரீதியான தர்க்க மதிப்பீடு",
    ml: "ലോജിക്കൽ റീസണിംഗ് വിലയിരുത്തൽ"
  },
  "verbal ability quiz": {
    hi: "मौखिक योग्यता क्विज़",
    te: "వెర్బల్ ఎబిలిటీ క్విజ్",
    ta: "வாய்மொழி திறன் வினாடி வினா",
    ml: "వెర్బൽ ఎబിലിറ്റി క్വിസ്"
  },
  "advanced data structures - mid term": {
    hi: "उन्नत डेटा संरचनाएं - मध्यावधि परीक्षा",
    te: "అడ్వాన్స్డ్ డేటా స్ట్రక్చర్స్ - మిడ్ టర్మ్",
    ta: "மேம்பட்ட தரவு கட்டமைப்புகள் - இடைப்பருவம்",
    ml: "അഡ്വാൻസ്ഡ് ഡാറ്റാ സ്ട്രക്ചറുകൾ - മിഡ് ടേം"
  },
  "examination paper": {
    hi: "परीक्षा पत्र",
    te: "పరీక్షా పత్రం",
    ta: "தேர்வு தாள்",
    ml: "പരീക്ഷാ പേപ്പർ"
  },
  "examination assessment": {
    hi: "परीक्षा मूल्यांकन",
    te: "పరీక్షా మూల్యాంకనం",
    ta: "தேர்வு மதிப்பீடு",
    ml: "పരീക്ഷా വിലയിരുത്തൽ"
  }
};

/**
 * Returns translated exam title
 */
export function getTranslatedExamName(examName: string | null | undefined, lang: string): string {
  if (!examName) return "";
  const primaryLang = lang ? lang.split("-")[0].toLowerCase() : "en";
  if (primaryLang === "en") return examName;

  const key = examName.trim().toLowerCase();
  if (EXAM_MAP[key] && EXAM_MAP[key][primaryLang]) {
    return EXAM_MAP[key][primaryLang];
  }

  // Dynamic substring substitution fallback for exams
  let translated = examName;
  Object.keys(SUBJECT_MAP).forEach((subjKey) => {
    const reg = new RegExp(subjKey, "gi");
    if (reg.test(translated) && SUBJECT_MAP[subjKey][primaryLang]) {
      translated = translated.replace(reg, SUBJECT_MAP[subjKey][primaryLang]);
    }
  });

  if (/mid term|mid-term/i.test(translated)) {
    const midTermText: Record<string, string> = {
      hi: "मध्यावधि परीक्षा",
      te: "మిడ్ టర్మ్ పరీక్ష",
      ta: "இடைப்பருவ தேர்வு",
      ml: "മിഡ് ടേം പരീക്ഷ"
    };
    translated = translated.replace(/mid term|mid-term/gi, midTermText[primaryLang] || "Mid Term");
  }

  if (/final exam|final examination/i.test(translated)) {
    const finalExamText: Record<string, string> = {
      hi: "अंतिम परीक्षा",
      te: "వార్షిక పరీక్ష",
      ta: "இறுதி தேர்வு",
      ml: "ഫൈനൽ పരീക്ഷ"
    };
    translated = translated.replace(/final exam|final examination/gi, finalExamText[primaryLang] || "Final Exam");
  }

  return translated;
}

// Sample questions translation dictionary
const SAMPLE_QUESTIONS_MAP: Record<string, Record<string, TranslatedQuestionText>> = {
  "which of the following is a key characteristic of risc architectures?": {
    hi: {
      question: "निम्नलिखित में से कौन सी RISC आर्किटेक्चर की मुख्य विशेषता है?",
      option_a: "परिवर्तनशील लंबाई निर्देश सेट",
      option_b: "एकल-चक्र निर्देश निष्पादित करें",
      option_c: "जटिल एड्रेसिंग मोड",
      option_d: "अत्यधिक माइक्रोकोडेड नियंत्रण इकाइयाँ"
    },
    te: {
      question: "కింది వాటిలో RISC ఆర్కిటెక్చర్ యొక్క ముఖ్యమైన లక్షణం ఏది?",
      option_a: "వేరియబుల్ పొడవు సూచన సెట్",
      option_b: "సింగిల్-సైకిల్ ఇన్స్ట్రక్షన్ ఎగ్జిక్యూషన్",
      option_c: "సంక్లిష్టమైన అడ్రసింగ్ మోడ్‌లు",
      option_d: "అధికంగా మైక్రోకోడ్ చేయబడిన నియంత్రణ యూనిట్లు"
    },
    ta: {
      question: "பின்வருவனவற்றில் RISC அமைப்பின் முக்கிய அம்சம் எது?",
      option_a: "மாறுபடும் நீள அறிவுறுத்தல் தொகுப்பு",
      option_b: "ஒற்றை-சுழற்சி கட்டளை అమలు",
      option_c: "சிக்கலான முகவரி முறைகள்",
      option_d: "அதிக மைக்ரோகோட் செய்யப்பட்ட கட்டுப்பாட்டு அலகுகள்"
    },
    ml: {
      question: "RISC ആർക്കിടെക്ചറിന്റെ പ്രധാന സവിശേഷത ഏതാണ്?",
      option_a: "വേരിയബിൾ ദൈർഘ്യമുള്ള ഇൻസ്ട്രക്ഷൻ സെറ്റ്",
      option_b: "സിംഗിൾ-സൈക്കിൾ ഇൻസ്ട്രക്ഷൻ എക്സിക്യൂഷൻ",
      option_c: "സങ്കീർണ്ണമായ അഡ്രസ്സിംഗ് മോഡുകൾ",
      option_d: "ഹൈലി മൈക്രോകോഡെഡ് കൺട്രോൾ യൂണിറ്റുകൾ"
    }
  },
  "what does pipelining in computer processors primarily improve?": {
    hi: {
      question: "कंप्यूटर प्रोसेसर में पाइपलाइनिंग मुख्य रूप से किसमें सुधार करती है?",
      option_a: "निर्देश विलंबता",
      option_b: "मेमोरी क्षमता",
      option_c: "निर्देश थ्रूपुट",
      option_d: "बिजली की खपत"
    },
    te: {
      question: "కంప్యూటర్ ప్రాసෙසర్లలో పైప్‌లైనింగ్ ప్రధానంగా దేనిని మెరుగుపరుస్తుంది?",
      option_a: "సూచన లేటెన్సీ",
      option_b: "మెమరీ సామర్థ్యం",
      option_c: "సూచన థ్రూపుట్",
      option_d: "విద్యుత్ వినియోగం"
    },
    ta: {
      question: "கணினி செயலிகளில பைப்லைனிங் முதன்மையாக எதை மேம்படுத்துகிறது?",
      option_a: "கட்டளை தாமதம்",
      option_b: "நினைவக திறன்",
      option_c: "கட்டளை செயல்திறன்",
      option_d: "மின் వినియోగம்"
    },
    ml: {
      question: "കംപ്യൂട്ടർ പ്രൊസസ്സറുകളിലെ പൈപ്പ്‌ലൈനിംഗ് പ്രധാനമായും എന്ത് മെച്ചപ്പെടുത്തുന്നു?",
      option_a: "ഇൻസ്ട്രക്ഷൻ ലാറ്റൻസി",
      option_b: "മെമ്മറി കപ്പാസിറ്റി",
      option_c: "ഇൻസ്ട്രക്ഷൻ ത്രൂപുട്ട്",
      option_d: "വൈദ്യുതി ഉപഭോഗം"
    }
  },
  "which search algorithm is guaranteed to find the shortest path first if edge costs are all equal?": {
    hi: {
      question: "यदि सभी एज लागतें समान हैं, तो कौन सा सर्च एल्गोरिथम सबसे पहले सबसे छोटा रास्ता खोजने की गारंटी देता है?",
      option_a: "डेप्थ-फर्स्ट सर्च (DFS)",
      option_b: "ब्रेडथ-फर्स्ट सर्च (BFS)",
      option_c: "ग्रीडी बेस्ट-फर्स्ट सर्च",
      option_d: "डेप्थ-लिमिटेड सर्च"
    },
    te: {
      question: "ఎడ్జ్ ఖర్చులు సమానంగా ఉంటే, ముందుగా చిన్న మార్గాన్ని కనుగొనడానికి ఏ శోధన అల్గోరిథం హామీ ఇస్తుంది?",
      option_a: "డెప్త్-ఫస్ట్ సెర్చ్ (DFS)",
      option_b: "బ్రెడ్త్-ఫస్ట్ సెర్చ్ (BFS)",
      option_c: "గ్రీడీ బెస్ట్-ఫస్ట్ సెర్చ్",
      option_d: "డెప్త్-లిమిటెడ్ సెర్చ్"
    },
    ta: {
      question: "எட்ஜ் செலவுகள் சமமாக இருந்தால், மிகக் குறுகிய பாதையை முதலில் கண்டறிய எந்த தேடல் அல்காரிதம் உத்தரவாதம் அளிக்கிறது?",
      option_a: "ஆழமான முதல் தேடல் (DFS)",
      option_b: "அகலமான முதல் தேடல் (BFS)",
      option_c: "பேராசை சிறந்த முதல் தேடல்",
      option_d: "ஆழம் வரம்பிடப்பட்ட தேடல்"
    },
    ml: {
      question: "എഡ്ജ് ചിലവുകൾ തുല്യമാണെങ്കിൽ ഏറ്റവും ചെറിയ പാത ആദ്യം കണ്ടെത്തുന്ന സെർച്ച് അൽഗോരിതം ഏതാണ്?",
      option_a: "ഡെപ്ത്-ഫസ്റ്റ് സെർച്ച് (DFS)",
      option_b: "ബ്രെഡ്ത്-ഫസ്റ്റ് సెർച്ച് (BFS)",
      option_c: "ഗ്രീഡി ബെസ്റ്റ്-ഫസ്റ്റ് സെർച്ച്",
      option_d: "ഡെപ്ത്-ലിമിറ്റഡ് സെർച്ച്"
    }
  }
};

/**
 * Returns the question text and answer options in the selected language if available,
 * falling back gracefully to default English values without modifying internal
 * fields or correct_answer evaluation logic.
 */
export function getTranslatedQuestion(
  q: Question | null | undefined,
  lang: string
): TranslatedQuestionText {
  if (!q) {
    return {
      question: "",
      option_a: "",
      option_b: "",
      option_c: "",
      option_d: "",
    };
  }

  const primaryLang = lang ? lang.split("-")[0].toLowerCase() : "en";

  if (primaryLang === "en") {
    return {
      question: q.question,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
    };
  }

  // 1. Check if user explicit translation attached on question
  if (q.translations && q.translations[primaryLang]) {
    const tr = q.translations[primaryLang];
    return {
      question: tr.question && tr.question.trim() !== "" ? tr.question : q.question,
      option_a: tr.option_a && tr.option_a.trim() !== "" ? tr.option_a : q.option_a,
      option_b: tr.option_b && tr.option_b.trim() !== "" ? tr.option_b : q.option_b,
      option_c: tr.option_c && tr.option_c.trim() !== "" ? tr.option_c : q.option_c,
      option_d: tr.option_d && tr.option_d.trim() !== "" ? tr.option_d : q.option_d,
    };
  }

  // 2. Check sample question dictionary
  const key = q.question.trim().toLowerCase();
  if (SAMPLE_QUESTIONS_MAP[key] && SAMPLE_QUESTIONS_MAP[key][primaryLang]) {
    return SAMPLE_QUESTIONS_MAP[key][primaryLang];
  }

  // Fallback to original
  return {
    question: q.question,
    option_a: q.option_a,
    option_b: q.option_b,
    option_c: q.option_c,
    option_d: q.option_d,
  };
}
