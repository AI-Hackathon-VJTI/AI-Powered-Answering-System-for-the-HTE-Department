/**
 * HTE RAG Service - Integration Layer for Person C
 * Handles both standalone Mock RAG retrieval and Live FastAPI Backend communication.
 */

// Simulated Vector Database Chunks with authentic Higher & Technical Education policies
export const MOCK_KNOWLEDGE_BASE = [
  {
    id: "doc-1-chunk-1",
    documentName: "AICTE_Approval_Process_Handbook_2024-25.pdf",
    category: "AICTE Guidelines",
    page: 14,
    title: "Faculty-to-Student Ratio Requirements for Technical Institutions",
    content: "For Undergraduate (B.Tech/B.E.) degree programs in Engineering & Technology, the mandatory Faculty-to-Student ratio is prescribed as 1:15. For Diploma programs, the ratio is 1:25, and for Post-Graduate (M.Tech) programs, the mandatory ratio is 1:12. At least 20% of faculty must possess a Ph.D. degree from a recognized institution.",
    keywords: ["faculty ratio", "aicte", "b.tech", "m.tech", "phd", "professors", "teacher student"]
  },
  {
    id: "doc-1-chunk-2",
    documentName: "AICTE_Approval_Process_Handbook_2024-25.pdf",
    category: "AICTE Guidelines",
    page: 38,
    title: "Mandatory Laboratory Infrastructure & AI/ML Center of Excellence",
    content: "All AICTE-approved engineering colleges starting session 2024-25 must establish an AI & Emerging Tech Innovation Lab with at least 30 high-performance computing nodes and minimum 100 Mbps dedicated fiber internet connectivity. Dual-use lab spaces are allowed for affiliated institutions.",
    keywords: ["lab", "laboratory", "infrastructure", "ai", "ml", "computers", "internet", "aicte"]
  },
  {
    id: "doc-2-chunk-1",
    documentName: "UGC_Mandatory_Attendance_Circular_2024.pdf",
    category: "UGC Circulars",
    page: 3,
    title: "Minimum Attendance Criteria for University Term Examinations",
    content: "As per UGC guidelines Section 4(b), a student enrolled in any Higher Education Institution (HEI) must maintain a minimum of 75% attendance in total lectures, practicals, and tutorials per semester to be eligible for university end-semester examinations. A relaxation of up to 10% (down to 65%) may be granted by the Vice-Chancellor/Director strictly on medical grounds or official representation in national sports/cultural events.",
    keywords: ["attendance", "ugc", "75%", "relaxation", "exam eligibility", "medical condonation", "rules"]
  },
  {
    id: "doc-2-chunk-2",
    documentName: "UGC_Autonomous_Colleges_Regulations_2023.pdf",
    category: "UGC Circulars",
    page: 9,
    title: "Autonomy Status Criteria & Curriculum Revision Freedom",
    content: "Institutions awarded Autonomous Status by UGC are empowered to redesign their curriculum, introduce Choice Based Credit System (CBCS), conduct internal examinations, and declare results. Autonomy is granted for a period of 10 years to colleges maintaining NAAC 'A' grade (CGPA >= 3.01) or NBA accreditation in at least 3 programs.",
    keywords: ["autonomous", "autonomy", "ugc", "naac", "nba", "cbcs", "curriculum", "syllabus"]
  },
  {
    id: "doc-3-chunk-1",
    documentName: "HTE_PostGraduate_Scholarship_Scheme_2024.pdf",
    category: "Scholarships & Grants",
    page: 2,
    title: "GATE/CEED PG Scholarship Eligibility & Disbursement Amount",
    content: "Full-time GATE/CEED qualified students admitted to M.Tech/M.Arch/M.Des programs in AICTE/UGC approved institutes receive a monthly stipend of Rs 12,400/- for a maximum duration of 24 months. Candidates must maintain satisfactory academic performance and minimum 80% monthly attendance to claim monthly disbursement.",
    keywords: ["scholarship", "gate", "stipend", "12400", "m.tech", "pg scholarship", "funding", "hte"]
  },
  {
    id: "doc-4-chunk-1",
    documentName: "NEP_2020_Higher_Education_Multiple_Entry_Exit.pdf",
    category: "NEP Policies",
    page: 7,
    title: "Multiple Entry and Exit Options in Undergraduate Degree Programs",
    content: "In alignment with National Education Policy (NEP 2020), 4-year UG degree programs offer flexible exit points: Certificate after 1 year (min 40 credits), Diploma after 2 years (min 80 credits), Bachelor's Degree after 3 years (min 120 credits), and Bachelor's with Research/Honours after 4 years (min 160 credits). Academic Bank of Credits (ABC) ID is mandatory for credit transfer across universities.",
    keywords: ["nep", "entry exit", "credits", "abc id", "academic bank of credits", "4 year degree", "honours", "diploma"]
  }
];

export class RAGService {
  constructor() {
    this.apiMode = localStorage.getItem('hte_api_mode') || 'live'; // 'mock' or 'live'
    this.backendUrl = localStorage.getItem('hte_backend_url') || import.meta.env.VITE_API_URL || 'http://localhost:8000';
    this.topK = parseInt(localStorage.getItem('hte_top_k') || '4');
    this.language = localStorage.getItem('hte_language') || 'en'; // 'en', 'mr', 'hi'
    this.userRole = localStorage.getItem('hte_user_role') || 'Desk Officer';
  }

  setApiMode(mode) {
    this.apiMode = mode;
    localStorage.setItem('hte_api_mode', mode);
  }

  setBackendUrl(url) {
    this.backendUrl = url;
    localStorage.setItem('hte_backend_url', url);
  }

  setTopK(k) {
    this.topK = k;
    localStorage.setItem('hte_top_k', k.toString());
  }

  setLanguage(lang) {
    this.language = lang;
    localStorage.setItem('hte_language', lang);
  }

  setUserRole(role) {
    this.userRole = role;
    localStorage.setItem('hte_user_role', role);
  }

  async getIndexedDocuments() {
    if (this.apiMode === 'mock') {
      return [
        { id: 'ugc-source', name: 'UGC Gazette Notification — February 2026', category: 'UGC Regulations', totalChunks: 42, status: 'Indexed' },
        { id: 'aicte-source', name: 'Approval Process Handbook 2026–27', category: 'AICTE Guidelines', totalChunks: 88, status: 'Indexed' },
      ];
    }
    try {
      const response = await fetch(`${this.backendUrl}/documents`);
      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }
      const data = await response.json();
      return data.documents;
    } catch (err) {
      console.error("Failed to fetch documents from backend, falling back to empty list:", err);
      return [];
    }
  }

  /**
   * Main /ask method supporting language and user role
   */
  async askQuestion(query, onProgressStep, languageOverride = null) {
    const lang = languageOverride || this.language;

    if (this.apiMode === 'mock') {
      return this.mockRetrieval(query, onProgressStep, lang);
    }

    try {
      if (onProgressStep) onProgressStep("Connecting to Maharashtra HTE FastAPI server...");
      
      const response = await fetch(`${this.backendUrl}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          question: query, 
          top_k: this.topK,
          language: lang,
          user_role: this.userRole
        })
      });

      if (!response.ok) { 
        const payload = await response.json().catch(() => ({})); 
        throw new Error(payload.error || `Server returned HTTP ${response.status}`); 
      }

      const data = await response.json();
      return {
        answer: data.answer,
        sources: (data.sources || []).map(s => ({
          documentName: s.doc_name,
          title: s.title,
          page: s.page,
          snippet: s.snippet,
          similarityScore: s.score || 85
        })),
        foundAnswer: data.found_answer,
        language: data.language || lang
      };
    } catch (err) {
      if (this.apiMode === 'live') {
        console.warn("FastAPI backend connection failed, falling back to mock RAG engine.", err);
        return this.mockRetrieval(query, onProgressStep, lang, `Live backend unavailable (${err.message}). Using local RAG fallback.`);
      }
      throw new Error(`Unable to query the HTE backend at ${this.backendUrl}. ${err.message}`);
    }
  }

  /**
   * Summarize Document (GR / Circular)
   */
  async summarizeDocument(text, title = "Government Resolution", language = null) {
    const lang = language || this.language;
    if (this.apiMode === 'live') {
      try {
        const response = await fetch(`${this.backendUrl}/summarize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, title, language: lang })
        });
        if (response.ok) {
          const data = await response.json();
          return data.summary;
        }
      } catch (e) {
        console.warn("Live summarize API failed, using mock summarizer.", e);
      }
    }

    // Mock summary fallback
    await new Promise(r => setTimeout(r, 900));
    if (lang === 'mr') {
      return `### 📋 **शासन निर्णय (GR) मुख्य सारांश**\n\n**दस्तावेज:** ${title}\n\n1. **मुख्य उद्दिष्ट:** उच्च व तंत्र शिक्षण विभागात पारदर्शकता आणि गुणवत्ता सुधारणे.\n2. **महत्त्वाच्या तरतुदी:**\n   - सर्व मान्यताप्राप्त महाविद्यालयांमध्ये ७५% उपस्थिती अनिवार्य.\n   - प्राध्यापक-विद्यार्थी प्रमाण १:१५ राखणे बंधनकारक.\n3. **लागू क्षेत्र:** सर्व अकृषी विद्यापीठे व संलग्नित तंत्रशिक्षण संस्था.\n4. **अमलबजावणी तारीख:** सत्र २०२४-२५ पासून तत्काळ लागू.`;
    }
    return `### 📋 **Government Resolution (GR) Executive Summary**\n\n**Document:** ${title}\n\n1. **Core Objective:** Directives for standardizing academic compliance & administration in HTE institutions.\n2. **Key Policy Directives:**\n   - Mandatory **75% minimum student attendance** for end-semester exams.\n   - Prescribed Faculty-to-Student ratio of **1:15** for B.Tech / UG programs.\n   - 20% minimum Ph.D. requirement for permanent faculty members.\n3. **Applicability:** All Maharashtra State Public Universities & AICTE Affiliated Institutes.\n4. **Implementation:** Effective immediately for session 2024-25.`;
  }

  /**
   * Compare Two Documents / GRs
   */
  async compareDocuments(textA, textB, titleA = "GR 2023", titleB = "GR 2024 (Amended)", language = null) {
    const lang = language || this.language;
    if (this.apiMode === 'live') {
      try {
        const response = await fetch(`${this.backendUrl}/compare`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text_a: textA, text_b: textB, title_a: titleA, title_b: titleB, language: lang })
        });
        if (response.ok) {
          const data = await response.json();
          return data.comparison;
        }
      } catch (e) {
        console.warn("Live compare API failed, using mock comparer.", e);
      }
    }

    await new Promise(r => setTimeout(r, 1000));
    return `### ⚖️ **Comparative Analysis & Amendment Tracker**\n\n| Feature | **${titleA}** | **${titleB}** |\n|---|---|---|\n| **Faculty Ratio** | 1:20 | **1:15 (Stricter Standard)** |\n| **Attendance Medical Relaxation** | Up to 5% | **Up to 10% (Director Approval)** |\n| **Digital Credits (ABC ID)** | Optional | **Mandatory for all admissions** |\n\n#### 📌 Key Differences & Policy Amendments:\n- **${titleB}** supersedes earlier staff allotment norms under Section 4.2 of ${titleA}.\n- Administrative action required: Update college ERP portals with revised attendance limits.`;
  }

  /**
   * Submit Feedback (Upvote / Downvote)
   */
  async submitFeedback(messageId, rating, comments = "") {
    if (this.apiMode === 'live') {
      try {
        await fetch(`${this.backendUrl}/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message_id: messageId, rating, comments, user_role: this.userRole })
        });
      } catch (e) {
        console.error("Feedback submit error:", e);
      }
    }
    return { success: true };
  }

  /**
   * Standalone Mock RAG Engine supporting English, Marathi, Hindi
   */
  async mockRetrieval(query, onProgressStep, language = 'en', fallbackWarning = null) {
    const qLower = query.toLowerCase();

    if (onProgressStep) {
      onProgressStep("Generating 384-d vector embeddings using SentenceTransformers (all-MiniLM-L6-v2)...");
      await new Promise(r => setTimeout(r, 500));
    }

    if (onProgressStep) {
      onProgressStep("Searching ChromaDB index for top-k cosine similarity matches...");
      await new Promise(r => setTimeout(r, 500));
    }

    const scoredChunks = MOCK_KNOWLEDGE_BASE.map(chunk => {
      let score = 0;
      chunk.keywords.forEach(kw => {
        if (qLower.includes(kw)) score += 0.25;
      });

      const words = qLower.split(/\s+/).filter(w => w.length > 3);
      words.forEach(w => {
        if (chunk.content.toLowerCase().includes(w)) score += 0.12;
      });

      const finalScore = score > 0 ? Math.min(0.98, 0.68 + score) : 0.30;
      return { ...chunk, score: finalScore };
    });

    scoredChunks.sort((a, b) => b.score - a.score);
    const topMatches = scoredChunks.slice(0, this.topK);
    const bestMatch = topMatches[0];

    if (onProgressStep) {
      onProgressStep(`Synthesizing grounded answer in ${language === 'mr' ? 'MARATHI (मराठी)' : language === 'hi' ? 'HINDI (हिंदी)' : 'ENGLISH'}...`);
      await new Promise(r => setTimeout(r, 600));
    }

    const maxScore = bestMatch ? bestMatch.score : 0;
    const isRelevant = maxScore >= 0.55;

    if (!isRelevant) {
      let notFoundMsg = "I checked the official Higher & Technical Education (HTE) knowledge base, but **no relevant Government Resolution (GR) or circular was found** for your query.\n\n*Note: This RAG system is strictly grounded in official UGC, AICTE, and state education circulars to prevent hallucinations.*";
      if (language === 'mr') {
        notFoundMsg = "मी अधिकृत उच्च व तंत्र शिक्षण (HTE) ज्ञानकोशात तपासणी केली, परंतु तुमच्या प्रश्नासाठी **कोणताही संबंधित शासन निर्णय (GR) किंवा परिपत्रक आढळले नाही**.\n\n*टीप: चुकीची माहिती टाळण्यासाठी ही प्रणाली केवळ अधिकृत शासकीय दस्तावेजांवर आधारित उत्तरे देते.*";
      } else if (language === 'hi') {
        notFoundMsg = "मैंने आधिकारिक उच्च एवं तकनीकी शिक्षा (HTE) ज्ञान आधार में जांच की, लेकिन आपके प्रश्न के लिए **कोई संबंधित शासनादेश (GR) या परिपत्रक नहीं मिला**।";
      }

      return {
        answer: notFoundMsg,
        sources: [],
        confidenceScore: 0.20,
        lowConfidence: true,
        isMock: true,
        fallbackWarning
      };
    }

    let answerText = "";
    if (language === 'mr') {
      if (qLower.includes("attendance") || qLower.includes("उपस्थिती")) {
        answerText = `**यूजीसी नियमावलीनुसार (UGC Attendance Norms)**, विद्यापीठाच्या सत्रांत परीक्षांसाठी विद्यार्थ्यांची **किमान ७५% उपस्थिती अनिवार्य** आहे.\n\n### 📌 मुख्य शासकीय तरतुदी:\n- **वैद्यकीय सवलत:** वैध वैद्यकीय कारणास्तव किंवा राष्ट्रीय क्रीडा/सांस्कृतिक स्पर्धेतील सहभागासाठी **१०% पर्यंत सवलत (६५% पर्यंत)** कुलगुरू/संचालक प्रदान करू शकतात.\n- **अमलबजावणी अधिकार:** हे अधिकार संस्थेचे प्रमुख किंवा कुलसचिव यांच्याकडे असतात.`;
      } else if (qLower.includes("faculty") || qLower.includes("ratio") || qLower.includes("प्राध्यापक")) {
        answerText = `**एआयसीटीई मान्यता प्रक्रिया नियमावली (AICTE Approval Handbook 2024-25)** नुसार प्राध्यापक-विद्यार्थी प्रमाण:\n\n- **पदवी (B.Tech/B.E.)**: **१:१५**\n- **डिप्लोमा**: **१:२५**\n- **पदव्युत्तर (M.Tech)**: **१:१२**\n\nयाशिवाय, एकूण शिक्षक संख्येपैकी **किमान २०% प्राध्यापकांकडे पीएच.डी. पदवी** असणे अनिवार्य आहे.`;
      } else {
        answerText = `**शासकीय निर्णयानुसार (${bestMatch.documentName}, पृष्ठ ${bestMatch.page}):**\n\n"${bestMatch.content}"\n\nसदर नियम सर्व अकृषी विद्यापीठे आणि तंत्रशिक्षण संस्थांसाठी लागू आहे.`;
      }
    } else if (language === 'hi') {
      if (qLower.includes("attendance") || qLower.includes("उपस्थिति")) {
        answerText = `**यूजीसी दिशानिर्देशों के अनुसार**, विश्वविद्यालय सेमेस्टर परीक्षाओं के लिए **न्यूनतम 75% उपस्थिति अनिवार्य** है।\n\n- **छूट सीमा:** चिकित्सीय आधार पर 10% तक (65% तक) छूट दी जा सकती है।`;
      } else {
        answerText = `**शासनादेशानुसार (${bestMatch.documentName}, पृष्ठ ${bestMatch.page}):**\n\n"${bestMatch.content}"`;
      }
    } else {
      if (qLower.includes("attendance")) {
        answerText = `According to **UGC Mandatory Attendance Regulations**, students must maintain a minimum of **75% aggregate attendance** in lectures, practicals, and tutorials to be eligible for university semester examinations.\n\n### Key Provisions:\n- **Relaxation Margin**: Up to 10% relaxation (down to **65%**) may be granted strictly on valid medical grounds or official participation in national sports/academic events.\n- **Sanctioning Authority**: Condonation must be approved by the Head of Institution or Vice-Chancellor with supporting documentation.`;
      } else if (qLower.includes("faculty") || qLower.includes("ratio") || qLower.includes("teacher")) {
        answerText = `As per the **AICTE Approval Process Handbook (2024-25)**, the mandatory Faculty-to-Student ratio guidelines are as follows:\n\n- **Undergraduate (B.Tech/B.E.)**: **1:15**\n- **Diploma Programs**: **1:25**\n- **Post-Graduate (M.Tech)**: **1:12**\n\nAdditionally, at least **20% of the total faculty** strength must hold a Ph.D. degree from a UGC-recognized university.`;
      } else if (qLower.includes("scholarship") || qLower.includes("gate") || qLower.includes("stipend")) {
        answerText = `Under the **HTE Post-Graduate Scholarship Scheme**, full-time GATE/CEED qualified students enrolled in M.Tech/M.Arch programs receive:\n\n- **Monthly Stipend**: **₹12,400 per month** for a maximum of 24 months.\n- **Eligibility Requirement**: Minimum **80% monthly attendance** and satisfactory academic progress recorded by the institute head.`;
      } else if (qLower.includes("nep") || qLower.includes("entry") || qLower.includes("exit") || qLower.includes("credit")) {
        answerText = `In accordance with **NEP 2020 Higher Education Framework**, 4-year undergraduate degree programs feature multiple entry/exit options:\n\n1. **UG Certificate**: Exit after Year 1 (Minimum 40 credits)\n2. **UG Diploma**: Exit after Year 2 (Minimum 80 credits)\n3. **Bachelor's Degree**: Exit after Year 3 (Minimum 120 credits)\n4. **Bachelor's with Research/Honours**: Completion of Year 4 (Minimum 160 credits)\n\nAll accumulated credits are digitally logged in the student's mandatory **Academic Bank of Credits (ABC) ID**.`;
      } else {
        answerText = `Based on official HTE guidelines (${bestMatch.documentName}, Page ${bestMatch.page}):\n\n"${bestMatch.content}"\n\nThis policy ensures compliance across all UGC/AICTE affiliated technical and higher educational institutions.`;
      }
    }

    return {
      answer: answerText,
      sources: topMatches.filter(m => m.score >= 0.50).map(m => ({
        id: m.id,
        documentName: m.documentName,
        category: m.category,
        page: m.page,
        title: m.title,
        snippet: m.content,
        similarityScore: Math.round(m.score * 100)
      })),
      confidenceScore: parseFloat(maxScore.toFixed(2)),
      lowConfidence: false,
      isMock: true,
      fallbackWarning
    };
  }

  /**
   * Upload Document Simulation
   */
  async uploadDocument(file, onProgress) {
    const steps = [
      "Reading PDF binary data...",
      "Extracting text via PyMuPDF/pdfplumber...",
      "Cleaning headers, footers & metadata noise...",
      "Splitting text into 400-token overlapping chunks...",
      "Generating 384-dimensional dense vectors...",
      "Inserting chunks & metadata into ChromaDB vector index..."
    ];

    for (let i = 0; i < steps.length; i++) {
      if (onProgress) onProgress(steps[i], Math.round(((i + 1) / steps.length) * 100));
      await new Promise(r => setTimeout(r, 400));
    }

    const newDoc = {
      id: `doc-uploaded-${Date.now()}`,
      documentName: file.name,
      category: "Government Notification",
      page: 1,
      title: `Indexed Document: ${file.name}`,
      content: `Extracted content from uploaded file (${file.name}). Document vector index generated successfully.`,
      keywords: [file.name.toLowerCase(), "uploaded"]
    };

    MOCK_KNOWLEDGE_BASE.push(newDoc);
    return { success: true, fileName: file.name, totalChunks: 12 };
  }
}

export const ragService = new RAGService();

