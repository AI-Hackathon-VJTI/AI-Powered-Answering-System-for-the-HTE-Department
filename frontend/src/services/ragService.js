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
    this.topK = Math.max(parseInt(localStorage.getItem('hte_top_k') || '8'), 8);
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

  /**
   * Main /ask method
   */
  async askQuestion(query, onProgressStep) {
      try {
        if (onProgressStep) onProgressStep("Connecting to FastAPI server...");
        
        const response = await fetch(`${this.backendUrl}/ask`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: query, top_k: this.topK })
        });

        if (!response.ok) { const payload = await response.json().catch(() => ({})); throw new Error(payload.error || `Server returned HTTP ${response.status}`); }

        const data = await response.json();
        return {
          answer: data.answer,
          sources: data.sources || [],
          foundAnswer: data.found_answer,
        };
      } catch (err) {
        throw new Error(`Unable to query the HTE backend at ${this.backendUrl}. ${err.message}`);
      }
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
   * Standalone Mock RAG Engine with realistic retrieval steps
   */
  async mockRetrieval(query, onProgressStep) {
    const qLower = query.toLowerCase();

    // Step 1: Simulating query vector embedding
    if (onProgressStep) {
      onProgressStep("Generating 384-d vector embeddings using SentenceTransformers (all-MiniLM-L6-v2)...");
      await new Promise(r => setTimeout(r, 600));
    }

    // Step 2: Vector search in ChromaDB index
    if (onProgressStep) {
      onProgressStep("Searching ChromaDB index for top-k cosine similarity matches...");
      await new Promise(r => setTimeout(r, 700));
    }

    // Rank chunks based on keyword matching & semantic relevance score
    const scoredChunks = MOCK_KNOWLEDGE_BASE.map(chunk => {
      let score = 0;
      chunk.keywords.forEach(kw => {
        if (qLower.includes(kw)) score += 0.25;
      });

      // Bonus for words in content
      const words = qLower.split(/\s+/).filter(w => w.length > 3);
      words.forEach(w => {
        if (chunk.content.toLowerCase().includes(w)) score += 0.12;
      });

      // Clamp between 0.35 and 0.98
      const finalScore = score > 0 ? Math.min(0.98, 0.65 + score) : 0.25;
      return { ...chunk, score: finalScore };
    });

    // Sort by score descending
    scoredChunks.sort((a, b) => b.score - a.score);
    const topMatches = scoredChunks.slice(0, this.topK);
    const bestMatch = topMatches[0];

    // Step 3: LLM generation with retrieved context
    if (onProgressStep) {
      onProgressStep("Constructing grounded LLM prompt with retrieved context chunks & generating answer...");
      await new Promise(r => setTimeout(r, 800));
    }

    // Check if query is completely irrelevant
    const maxScore = bestMatch ? bestMatch.score : 0;
    const isRelevant = maxScore >= 0.60;

    if (!isRelevant) {
      return {
        answer: "I checked the official Higher & Technical Education (HTE) knowledge base, but **no relevant policy clause or circular was found** for your query.\n\n*Note: This RAG system is strictly grounded in official UGC, AICTE, and state education circulars to prevent hallucinations.*",
        sources: [],
        confidenceScore: 0.20,
        lowConfidence: true,
        isMock: true
      };
    }

    // Synthesize structured answer based on best matching chunks
    let answerText = "";
    if (qLower.includes("attendance")) {
      answerText = `According to **UGC Mandatory Attendance Regulations**, students must maintain a minimum of **75% aggregate attendance** in lectures, practicals, and tutorials to be eligible for university semester examinations.\n\nKey Provisions:\n- **Relaxation Margin**: Up to 10% relaxation (down to **65%**) may be granted strictly on valid medical grounds or official participation in national sports/academic events.\n- **Sanctioning Authority**: Condonation must be approved by the Head of Institution or Vice-Chancellor with supporting documentation.`;
    } else if (qLower.includes("faculty") || qLower.includes("ratio") || qLower.includes("teacher")) {
      answerText = `As per the **AICTE Approval Process Handbook (2024-25)**, the mandatory Faculty-to-Student ratio guidelines are as follows:\n\n- **Undergraduate (B.Tech/B.E.)**: **1:15**\n- **Diploma Programs**: **1:25**\n- **Post-Graduate (M.Tech)**: **1:12**\n\nAdditionally, at least **20% of the total faculty** strength must hold a Ph.D. degree from a UGC-recognized university.`;
    } else if (qLower.includes("scholarship") || qLower.includes("gate") || qLower.includes("stipend")) {
      answerText = `Under the **HTE Post-Graduate Scholarship Scheme**, full-time GATE/CEED qualified students enrolled in M.Tech/M.Arch programs receive:\n\n- **Monthly Stipend**: **₹12,400 per month** for a maximum of 24 months.\n- **Eligibility Requirement**: Minimum **80% monthly attendance** and satisfactory academic progress recorded by the institute head.`;
    } else if (qLower.includes("nep") || qLower.includes("entry") || qLower.includes("exit") || qLower.includes("credit")) {
      answerText = `In accordance with **NEP 2020 Higher Education Framework**, 4-year undergraduate degree programs feature multiple entry/exit options:\n\n1. **UG Certificate**: Exit after Year 1 (Minimum 40 credits)\n2. **UG Diploma**: Exit after Year 2 (Minimum 80 credits)\n3. **Bachelor's Degree**: Exit after Year 3 (Minimum 120 credits)\n4. **Bachelor's with Research/Honours**: Completion of Year 4 (Minimum 160 credits)\n\nAll accumulated credits are digitally logged in the student's mandatory **Academic Bank of Credits (ABC) ID**.`;
    } else {
      answerText = `Based on official HTE guidelines (${bestMatch.documentName}, Page ${bestMatch.page}):\n\n"${bestMatch.content}"\n\nThis policy ensures compliance across all UGC/AICTE affiliated technical and higher educational institutions.`;
    }

    return {
      answer: answerText,
      sources: topMatches.filter(m => m.score >= 0.55).map(m => ({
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
      isMock: true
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
      await new Promise(r => setTimeout(r, 600));
    }

    const newDoc = {
      id: `doc-uploaded-${Date.now()}`,
      documentName: file.name,
      category: "User Uploaded Notice",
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
