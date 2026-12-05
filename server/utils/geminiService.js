import { GoogleGenerativeAI } from "@google/generative-ai";

const getGeminiModel = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.warn("GEMINI_API_KEY is not configured or using default fallback placeholder.");
    return null;
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: "gemini-flash-lite-latest" });
};

const isTransientError = (error) => {
  if (!error) return false;

  const status =
    error.status ||
    error.statusCode ||
    error.response?.status ||
    error.statusDetails?.code;

  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return false;
  }

  if (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 504
  ) {
    return true;
  }

  const message = String(error.message || "").toLowerCase();

  if (
    message.includes("404") ||
    message.includes("401") ||
    message.includes("403") ||
    message.includes("400") ||
    message.includes("not found") ||
    message.includes("api_key_invalid") ||
    message.includes("invalid api key") ||
    message.includes("unauthorized") ||
    message.includes("permission denied")
  ) {
    return false;
  }

  if (
    message.includes("503") ||
    message.includes("429") ||
    message.includes("service unavailable") ||
    message.includes("too many requests") ||
    message.includes("high demand") ||
    message.includes("spikes in demand") ||
    message.includes("rate limit") ||
    message.includes("resource_exhausted") ||
    message.includes("quota") ||
    message.includes("overloaded") ||
    message.includes("fetch failed") ||
    message.includes("econnreset") ||
    message.includes("etimedout") ||
    message.includes("socket hang up") ||
    message.includes("network error") ||
    message.includes("timeout") ||
    message.includes("temporarily unavailable")
  ) {
    return true;
  }

  return false;
};

export const callGeminiWithRetry = async (fn, maxAttempts = 3) => {
  const delays = [1000, 2000];

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const isTransient = isTransientError(error);

      if (!isTransient || attempt >= maxAttempts) {
        throw error;
      }

      const delayMs = delays[attempt - 1] || 2000;
      const statusText =
        error.status ||
        error.statusCode ||
        (error.message && error.message.includes("503")
          ? "503 Service Unavailable"
          : error.message && error.message.includes("429")
          ? "429 Too Many Requests"
          : "Transient Error");

      console.warn(
        `[Gemini Retry] Attempt ${attempt}/${maxAttempts} failed after ${statusText}, retrying in ${delayMs / 1000}s...`
      );

      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
};

export const extractResumeProfile = async ({
  resumeText,
  jobFields,
  experienceLevels,
}) => {
  const model = getGeminiModel();
  if (!model) {
    throw new Error("AI service is currently unavailable for resume analysis.");
  }

  const trimmedText = String(resumeText || "").trim().slice(0, 12000);
  if (trimmedText.length < 30) {
    throw new Error("Resume text is too short or unreadable.");
  }

  const prompt = `
You are an expert technical and career recruiter analyzing a candidate's resume text.

ALLOWED JOB FIELDS (you MUST choose EXACTLY ONE from this exact list):
${JSON.stringify(jobFields)}

ALLOWED EXPERIENCE LEVELS (you MUST choose EXACTLY ONE from this exact list):
${JSON.stringify(experienceLevels)}

CANDIDATE RESUME TEXT:
"""
${trimmedText}
"""

TASK:
1. Identify the candidate's best-matching "jobField" from ALLOWED JOB FIELDS.
2. Identify their most likely target "jobTitle" (concise 2-5 word role title based on their resume, e.g., "Full Stack Developer", "Data Analyst", "Registered Nurse", "Financial Analyst").
3. Estimate their total professional work experience (excluding college/school years unless internship-only -> "Fresher") and map it strictly to ONE value from ALLOWED EXPERIENCE LEVELS.
4. Write a concise, factual "resumeSummary" (max 1500 characters) listing ONLY details actually found in the resume:
   - Key skills, tools, frameworks, or domain certifications
   - Specific named projects and what the candidate built/did in them
   - Past companies/organizations, roles held, and notable measurable outcomes
   Do NOT invent anything that is not in the resume text.

Return ONLY a valid JSON object without markdown formatting:
{
  "jobField": "<exact match from ALLOWED JOB FIELDS>",
  "jobTitle": "<concise role title>",
  "experienceLevel": "<exact match from ALLOWED EXPERIENCE LEVELS>",
  "resumeSummary": "<factual summary of projects, skills, roles, achievements>"
}
`;

  const result = await callGeminiWithRetry(() => model.generateContent(prompt));
  const text = result.response.text();
  let cleanText = text.replace(/```json/gi, "").replace(/```/g, "").trim();

  const firstBrace = cleanText.indexOf("{");
  const lastBrace = cleanText.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanText = cleanText.substring(firstBrace, lastBrace + 1);
  }

  const parsed = JSON.parse(cleanText);

  const matchedJobField = jobFields.includes(parsed.jobField)
    ? parsed.jobField
    : jobFields.find((f) =>
        f.toLowerCase().includes(String(parsed.jobField || "").toLowerCase())
      ) || jobFields[0];

  const matchedExperience = experienceLevels.includes(parsed.experienceLevel)
    ? parsed.experienceLevel
    : experienceLevels[0];

  const jobTitle = String(parsed.jobTitle || "").trim().slice(0, 120);
  const resumeSummary = String(parsed.resumeSummary || "").trim().slice(0, 2500);

  if (!jobTitle) {
    throw new Error("Could not determine a job title from the uploaded resume.");
  }

  return {
    jobField: matchedJobField,
    jobTitle,
    experienceLevel: matchedExperience,
    resumeSummary: resumeSummary || trimmedText.slice(0, 1500),
  };
};

export const generateInterviewRounds = async ({
  jobField,
  jobTitle,
  experienceLevel = "Fresher",
  interviewType,
}) => {
  const defaultFallbackRounds = [
    {
      name: "Domain & Technical Round",
      isCodeRound: false,
      isDefault: true,
    },
    {
      name: "HR & Behavioral Round",
      isCodeRound: false,
      isDefault: false,
    },
  ];

  const model = getGeminiModel();
  if (!model) {
    return defaultFallbackRounds;
  }

  const roleText = jobTitle && jobTitle.trim() ? jobTitle.trim() : `General ${jobField} Role`;
  const expText = experienceLevel && String(experienceLevel).trim() ? String(experienceLevel).trim() : "Fresher";

  const prompt = `
You are designing the available interview round options for a sequential 1-on-1 AI chat interview simulator (text and voice Q&A only).

Candidate Target Profile:
- Job Field / Sector: ${jobField}
- Specific Job Title / Role: ${roleText}
- Candidate Experience Level: ${expText}
- Interview Setting / Environment: ${interviewType}

TASK:
Generate 3 to 5 realistic, distinct interview round types that an organization in "${interviewType}" would actually conduct for a "${roleText}" in "${jobField}" with "${expText}" experience.

EXPERIENCE-LEVEL CALIBRATION (CRITICAL):
Scale the offered round types naturally to match "${expText}" across the career spectrum:
- If "${expText}" is Fresher or very early-career (e.g. Fresher, 1 year):
  * Offer rounds appropriate for entry-level / junior candidates: core fundamentals & technical/domain Q&A, problem-solving/coding exercises (if applicable to the role), project/internship discussion, and "HR & Behavioral Round" / culture-fit rounds.
  * STRICTLY AVOID rounds that assume multi-year senior scope, production architecture ownership, or people leadership — e.g. do NOT offer "System Design & Architecture", "High-Level System Design", "Engineering Leadership", or "Behavioral & Leadership"-framed rounds to a Fresher/1-year candidate (use "HR & Behavioral Round" instead of "Leadership").
- If "${expText}" is mid-level (e.g. 2 years, 3 years):
  * Offer applied practical implementation, real-world scenario/case troubleshooting, collaboration/behavioral rounds, and coding/domain rounds suited to an independent contributor — reserving heavy architectural/leadership rounds mainly for 3+ years where realistic for the role.
- If "${expText}" is senior/experienced (e.g. 4 years, 5+ years):
  * Include senior-scope rounds appropriate to "${roleText}" in "${jobField}" — such as System Design & Architecture (for tech), technical/domain leadership, cross-functional strategy, complex clinical/operational/financial decision-making, alongside core technical/coding rounds where relevant.

STRICT CONSTRAINTS:
1. EVERY offered round MUST be realistically conductible as a sequential, 1-on-1 question-and-answer chat (candidate answers one question at a time via text or voice).
2. STRICTLY EXCLUDE rounds that cannot happen in a sequential Q&A chat:
   - NO live/executed coding sandbox or compiler environments
   - NO pair programming sessions
   - NO take-home assignments or multi-day projects
   - NO group discussions, panel debates, or in-person physical demonstrations
   - NO whiteboard drawing or video-recording-only rounds
3. Pre-select EXACTLY ONE round ("isDefault": true) — the general-purpose core domain/technical Q&A interview round that best represents a standard comprehensive interview for "${roleText}" at "${expText}" level (where the candidate discusses concepts, tools, or domain scenarios via text or voice). The "isDefault": true round MUST ALWAYS have "isCodeRound": false.
4. For software/engineering/data roles where coding exercises are relevant, include a SEPARATE dedicated coding/DSA/problem-solving round (e.g., for writing algorithms, code snippets, or SQL queries) with "isCodeRound": true and "isDefault": false. For ALL non-coding rounds (including general Technical Q&A, HR, Behavioral, System Design concepts, Clinical/Medical, Finance, Architecture, Management, Case/Domain knowledge, etc.), "isCodeRound" MUST be false.
5. Keep round names concise and realistic (2 to 4 words, e.g., domain-appropriate equivalents).

Return ONLY a valid JSON object without markdown formatting:
{
  "rounds": [
    { "name": "Round Name 1", "isCodeRound": false, "isDefault": true },
    { "name": "Round Name 2", "isCodeRound": false, "isDefault": false }
  ]
}
`;

  const prohibitedPattern =
    /take[-\s]?home|multi[-\s]?day|pair\s*program|live\s*coding\s*env|execution\s*sandbox|group\s*discussion|whiteboard|video\s*record|in[-\s]?person/i;

  try {
    const result = await callGeminiWithRetry(() => model.generateContent(prompt));
    const text = result.response.text();
    let cleanText = text.replace(/```json/gi, "").replace(/```/g, "").trim();

    const firstBrace = cleanText.indexOf("{");
    const lastBrace = cleanText.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleanText = cleanText.substring(firstBrace, lastBrace + 1);
    }

    const parsed = JSON.parse(cleanText);
    const rawRounds = Array.isArray(parsed) ? parsed : parsed?.rounds;

    if (!Array.isArray(rawRounds) || rawRounds.length === 0) {
      return defaultFallbackRounds;
    }

    const seen = new Set();
    const sanitized = [];

    for (const item of rawRounds) {
      const name = String(item?.name || "").trim();
      if (!name || prohibitedPattern.test(name)) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      sanitized.push({
        name,
        isCodeRound: Boolean(item?.isCodeRound),
        isDefault: Boolean(item?.isDefault),
      });

      if (sanitized.length >= 5) break;
    }

    if (sanitized.length < 2) {
      return defaultFallbackRounds;
    }

    let defaultIndex = sanitized.findIndex((r) => r.isDefault && !r.isCodeRound);
    if (defaultIndex === -1) {
      defaultIndex = sanitized.findIndex((r) => !r.isCodeRound);
    }
    if (defaultIndex === -1) {
      defaultIndex = 0;
      sanitized[0].isCodeRound = false;
    }

    return sanitized.map((r, idx) => ({
      ...r,
      isDefault: idx === defaultIndex,
    }));
  } catch (error) {
    console.warn("[Gemini Round Options] Falling back to default rounds:", error.message);
    return defaultFallbackRounds;
  }
};

export const generateInterviewQuestions = async ({
  jobField,
  jobTitle,
  experienceLevel,
  difficulty,
  interviewType,
  interviewRound = "General / Domain Round",
  isCodeRound = false,
  qualification,
  previousQuestionsHistory = [],
  resumeContext = "",
}) => {
  const model = getGeminiModel();

  const sessionSeed = Math.random().toString(36).substring(7) + "_" + Date.now();

  let historyInstruction = "";
  if (Array.isArray(previousQuestionsHistory) && previousQuestionsHistory.length > 0) {
    const historySubset = previousQuestionsHistory.slice(-150);
    historyInstruction = `
6. PERMANENT CANDIDATE QUESTION EXCLUSION LIST:
   The candidate has ALREADY been asked the following questions in previous interview sessions.
   You MUST NOT generate any question that is identical to or substantially duplicates the concept, topic, or wording of any question listed below:
${historySubset.map((q, idx) => `   - Past Question ${idx + 1}: "${q}"`).join("\n")}
`;
  }

  const isHrBehavioralRound =
    !isCodeRound &&
    /\b(hr|behavioral|behavioural|culture|leadership|people|soft\s*skills|fit)\b/i.test(
      String(interviewRound || "")
    );

  const roundInstruction = isCodeRound
    ? `
ROUND-SPECIFIC MODE — CODE / PROBLEM-SOLVING ROUND ("${interviewRound}"):
- This interview is specifically a "${interviewRound}" focused on writing and solving coding/algorithm/data-structure/programming exercises via text input (no live compiler or execution sandbox).
- LANGUAGE CONTEXT: Check if the candidate's primary programming language is already explicit in their Job Title ("${jobTitle}", e.g. "Python Developer", "Java Backend Engineer", "React Frontend Developer").
  * If the programming language is NOT already clear from "${jobTitle}", make Question 1 ask which primary programming language they prefer to write solutions in for this ${interviewRound}, and make Questions 2–10 clear, self-contained coding/DSA/logic problems solvable by writing code in any language at ${difficulty} difficulty.
  * If the programming language IS already clear from "${jobTitle}", start directly from Question 1 with ${difficulty}-depth coding/problem-solving exercises tailored to that language/stack.
- Every problem must be answerable by typing code or step-by-step algorithmic solutions in a single text box (no multi-day take-homes, no external files).
`
    : isHrBehavioralRound
    ? `
ROUND-SPECIFIC MODE — HR / BEHAVIORAL ROUND ("${interviewRound}"):
- This interview is specifically an HR / Behavioral round for a ${jobTitle} (${experienceLevel}) in ${jobField} (${interviewType}).
- REQUIRED BALANCED QUESTION MIX (CRITICAL):
  Across the 8 to 10 generated questions, you MUST include a genuine, roughly balanced mix of BOTH question categories below (do NOT generate only situational questions, and do NOT generate only classic career questions):
  1. CLASSIC CAREER, MOTIVATION & FIT QUESTIONS (roughly 40–50% of the set):
     - Cover authentic HR career topics tailored naturally to a ${experienceLevel} ${jobTitle} in ${interviewType}, such as: self-introduction / career story ("Tell me about yourself" variations), strengths and growth areas/weaknesses, 3-to-5-year career goals, why they want this role/company (or why transitioning from their current situation), why the team should hire them, preferred work culture/values, or compensation/role expectations.
     - Vary the phrasing, angle, and topic selection creatively across sessions using ${sessionSeed} — NEVER copy literal canned wording verbatim if a similar concept appeared in past questions.
  2. SITUATIONAL & BEHAVIORAL QUESTIONS (roughly 50–60% of the set):
     - Realistic "Describe a time when..." or "How would you handle..." scenarios covering collaboration, conflict resolution, tight deadlines, handling feedback/failure, ownership, adaptability, and stakeholder communication appropriate to ${experienceLevel} and ${difficulty} depth.
- NOTE FOR THIS HR ROUND: Focus on HR, career, motivation, and behavioral competencies rather than pure technical trivia or coding stack questions.
`
    : `
ROUND-SPECIFIC MODE ("${interviewRound}"):
- Tailor ALL 8 to 10 questions specifically to the "${interviewRound}" round format for a ${jobTitle} in ${jobField} (${interviewType}), while preserving ${difficulty}-level depth from Question 1 onward.
- Focus strictly on the competencies, domain knowledge, and practical scenarios appropriate to "${interviewRound}".
`;

  const domainRulesSection = isHrBehavioralRound
    ? `
CRITICAL RULES FOR HR / BEHAVIORAL QUESTION GENERATION:
1. NO REPETITIVE CANNED TEMPLATES: Phrase every classic career/motivation question and every situational/behavioral question freshly and naturally for a ${experienceLevel} ${jobTitle} in ${interviewType}.
2. DIFFICULTY ACCURACY (FROM QUESTION 1 ONWARD):
   - Easy: Clear, approachable career-fit, self-reflection, and straightforward teamwork/adaptability scenarios appropriate for ${difficulty} level starting from Question 1.
   - Medium: Thoughtful probing into career trade-offs, self-awareness, cross-functional friction, prioritization under pressure, and ownership starting from Question 1.
   - Hard: High-stakes, nuanced HR/leadership/stakeholder dilemmas, tough career/value alignment probes, ethical gray areas, and deep behavioral follow-through starting from Question 1.
3. VARIETY ACROSS SESSIONS:
   - Use the Unique ID (${sessionSeed}) to rotate which classic career angles and situational scenarios appear so consecutive HR rounds feel genuinely distinct across BOTH categories.
4. Minimum 8 questions required.`
    : `
CRITICAL RULES FOR QUESTION GENERATION:
1. NO FIXED OR REPETITIVE SENTENCE TEMPLATES. Do NOT use generic string-substitutions like "Tell us about yourself and why your background in X makes you a good fit for this Y role". Every single question MUST be an authentic, role-specific technical or domain question tailored to a ${jobTitle}.
2. ROLE-SPECIFIC TECHNICAL/DOMAIN KNOWLEDGE:
   - For Technical / Software / Engineering roles (e.g. Full Stack Developer, Data Engineer): ask real technical concepts (e.g. scoping, async behavior, database indexing, state management, system design). Start Question 1 by asking about their primary tech stack and tools.
   - For Medical / Healthcare roles (e.g. Doctor, Nurse): ask clinical protocols, diagnostic procedures, patient management, or medical ethics.
   - For Management / Business roles: ask operational strategy, KPI tracking, conflict resolution, or resource allocation.
   - For Agriculture roles: ask crop management, soil health, irrigation technologies, pest management, agricultural economics, or modern agritech practices.
   - For Architecture roles: ask architectural design principles, building codes, spatial planning, structural integration, CAD/BIM software workflows, or sustainable materials.
   - For any other field: ask authentic domain questions that a real interviewer in that field would ask.
3. DIFFICULTY ACCURACY (FROM QUESTION 1 ONWARD):
   - Easy: Core fundamental concepts and basic principles for ${jobTitle} starting right from Question 1.
   - Medium: Intermediate practical scenarios, hands-on troubleshooting, and real-world implementation for ${jobTitle} starting right from Question 1 (do NOT start with basic syntax).
   - Hard: Advanced architecture, edge cases, high-stakes crisis scenarios, and complex system tradeoffs for ${jobTitle} starting right from Question 1.
4. VARIETY ACROSS SESSIONS:
   - Use the Unique ID (${sessionSeed}) to generate fresh, unique questions. Do not generate identical questions across sessions.
5. Minimum 8 questions required.`;

  const trimmedResumeContext =
    typeof resumeContext === "string" ? resumeContext.trim().slice(0, 3000) : "";

  const resumeInstruction = trimmedResumeContext
    ? `
CANDIDATE RESUME CONTEXT (Provided for this session — use naturally alongside all rules below):
${trimmedResumeContext}

RESUME-AWARE QUESTION RULES:
- Naturally weave in references to specific projects, technologies, tools, companies, or accomplishments mentioned in the candidate's resume above where relevant to "${interviewRound}" and "${jobTitle}" (e.g., probing architectural decisions in a named project or practical trade-offs with a listed technology/domain skill).
- Enhance, do NOT replace, the round-specific, difficulty-calibrated (${difficulty}), and domain-authentic question generation rules.
- Only reference details actually present in the resume context above — never invent projects or roles.
- Strictly obey the PERMANENT CANDIDATE QUESTION EXCLUSION LIST even when drawing from resume topics.
`
    : "";

  const prompt = `
You are an expert HR and Technical Interviewer conducting a realistic job interview.
Generate EXACTLY 8 to 10 highly specific, authentic, sequential interview questions for a candidate with the following profile:

- Target Job Field / Sector: ${jobField}
- Specific Job Title / Role: ${jobTitle}
- Candidate Experience Level: ${experienceLevel}
- Desired Question Difficulty: ${difficulty}
- Interview Setting / Type: ${interviewType}
- Selected Interview Round: ${interviewRound}
- Candidate Educational Qualification: ${qualification}
- Session Unique ID: ${sessionSeed}

${roundInstruction}
${resumeInstruction}
${domainRulesSection}
${historyInstruction}
Return ONLY a valid JSON array of question strings without markdown formatting, e.g.:
["Question 1 text...", "Question 2 text...", "Question 3 text...", "Question 4 text...", "Question 5 text...", "Question 6 text...", "Question 7 text...", "Question 8 text..."]
`;

  const normalizeForCheck = (str) =>
    String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const isDuplicate = (qCandidate, pastNormalizedSet) => {
    const norm = normalizeForCheck(qCandidate);
    if (!norm) return false;
    for (const pastNorm of pastNormalizedSet) {
      if (norm === pastNorm) return true;
      if (norm.length > 25 && pastNorm.length > 25) {
        if (norm.includes(pastNorm) || pastNorm.includes(norm)) return true;
      }
    }
    return false;
  };

  const historyNormalizedSet = new Set(
    (previousQuestionsHistory || []).map(normalizeForCheck).filter(Boolean)
  );

  let questions = [];

  if (!model) {
    questions = [
      `What primary tools, frameworks, or domain methodologies do you use daily as a ${jobTitle}?`,
      `How do you handle error handling, logging, and debugging in a production ${interviewType} environment for ${jobTitle}?`,
      `Describe a complex technical or operational challenge you solved as a ${experienceLevel} ${jobTitle}.`,
      `How do you ensure data integrity, security, and compliance when working in ${jobField}?`,
      `What is your approach to code/process reviews and maintaining high quality standards?`,
      `Explain how you optimize performance and handle bottleneck issues in your work as ${jobTitle}.`,
      `How do you collaborate with cross-functional teams and handle conflicting technical requirements?`,
      `What recent trends or advancements in ${jobField} are you currently integrating into your workflow?`,
    ];
  } else {
    try {
      const result = await callGeminiWithRetry(() => model.generateContent(prompt));
      const text = result.response.text();
      let cleanText = text.replace(/```json/gi, "").replace(/```/g, "").trim();

      const firstBracket = cleanText.indexOf("[");
      const lastBracket = cleanText.lastIndexOf("]");
      if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
        cleanText = cleanText.substring(firstBracket, lastBracket + 1);
      }

      try {
        const parsed = JSON.parse(cleanText);
        if (Array.isArray(parsed) && parsed.length > 0) {
          questions = parsed;
        }
      } catch (parseErr) {
        console.warn("[Gemini Question Generation] Standard JSON parse failed, applying regex extraction fallback:", parseErr.message);
        const itemMatches = [...cleanText.matchAll(/"([^"\\]*(?:\\.[^"\\]*)*)"/g)];
        if (itemMatches && itemMatches.length >= 4) {
          questions = itemMatches.map((m) => m[1].replace(/\\"/g, '"')).filter(Boolean);
        }
      }
    } catch (error) {
      console.error("[Gemini Question Generation] Failed:", error);
      throw new Error(`[Gemini Question Generation] Failed: ${error.message}`);
    }
  }

  if (Array.isArray(questions) && questions.length > 0) {
    while (questions.length < 8) {
      questions.push(
        `Follow-up question ${questions.length + 1} regarding specialized practices in ${jobTitle}.`
      );
    }
  }

  if (Array.isArray(questions) && questions.length > 0 && model) {
    const seenBatchNormalized = new Set();

    for (let i = 0; i < questions.length; i++) {
      let q = questions[i];
      let dupFound =
        isDuplicate(q, historyNormalizedSet) ||
        isDuplicate(q, seenBatchNormalized);

      if (dupFound) {
        console.warn(
          `[Question Duplication Check] Duplicate detected at index ${i}: "${q}". Attempting single-question regeneration retry...`
        );

        let retrySuccess = false;
        for (let retryCount = 1; retryCount <= 2; retryCount++) {
          try {
            const singlePrompt = `
Generate EXACTLY ONE fresh, unique interview question for a candidate with profile:
- Job Field: ${jobField}
- Job Title: ${jobTitle}
- Experience: ${experienceLevel}
- Difficulty: ${difficulty}
- Interview Round: ${interviewRound} (${isCodeRound ? "Coding/Exercise Round" : isHrBehavioralRound ? "HR / Behavioral Round — either classic career/motivation or situational/behavioral" : "Standard Q&A Round"})
- Qualification: ${qualification}${trimmedResumeContext ? `\n- Candidate Resume Context: ${trimmedResumeContext.slice(0, 800)}` : ""}

CRITICAL: DO NOT repeat or duplicate any of the following previous questions:
${Array.from(historyNormalizedSet).slice(-30).map((pastQ) => `- "${pastQ}"`).join("\n")}
${Array.from(seenBatchNormalized).map((bQ) => `- "${bQ}"`).join("\n")}

Return ONLY the single question text as a plain string without markdown, quotes, or array formatting.
`;

            const retryRes = await callGeminiWithRetry(() =>
              model.generateContent(singlePrompt)
            );
            const rawRetryText = retryRes.response.text().trim();
            const cleanRetryText = rawRetryText
              .replace(/^["'\[]+|["'\]]+$/g, "")
              .trim();

            if (
              cleanRetryText &&
              !isDuplicate(cleanRetryText, historyNormalizedSet) &&
              !isDuplicate(cleanRetryText, seenBatchNormalized)
            ) {
              questions[i] = cleanRetryText;
              q = cleanRetryText;
              retrySuccess = true;
              console.log(
                `[Question Duplication Check] Successfully regenerated unique question for index ${i}: "${cleanRetryText}"`
              );
              break;
            }
          } catch (retryErr) {
            console.warn(
              `[Question Duplication Check] Retry attempt ${retryCount} failed:`,
              retryErr.message
            );
          }
        }

        if (!retrySuccess) {
          console.warn(
            `[Question Duplication Warning]: Could not produce completely unique replacement for index ${i} after 2 retries. Proceeding with best available question to ensure uninterrupted candidate experience.`
          );
        }
      }

      seenBatchNormalized.add(normalizeForCheck(q));
    }
  }

  return questions;
};

export const reviewAnswer = async ({
  jobField,
  jobTitle,
  interviewRound = "General / Domain Round",
  isCodeRound = false,
  question,
  candidateAnswer,
  nextQuestionOriginal,
}) => {
  const model = getGeminiModel();

  if (isCodeRound) {
    const codeReviewPrompt = `
You are a technical interviewer evaluating a candidate's submission in a "${interviewRound}" coding/problem-solving round for a ${jobTitle} position in ${jobField}.

Question / Problem Asked: "${question}"
Candidate's Submitted Code / Answer: "${candidateAnswer}"
Original Next Planned Question: "${nextQuestionOriginal || ""}"

EVALUATION INSTRUCTIONS (SIMPLIFIED CORRECTNESS MODE):
1. Determine strictly whether the candidate's submitted code/answer is CORRECT or INCORRECT ("isCorrect": true or false).
   - Note: If the question asked which programming language the candidate prefers to use and they provided a valid programming language, mark "isCorrect": true, confirm briefly in "evaluation", leave "correctAnswer": "", and adapt "adaptedNextQuestion" (if provided) so the next coding problem is framed for that chosen language.
2. Provide a brief, clear "evaluation" explaining why the submission is correct or incorrect (e.g., edge cases missed, syntax/logic error, complexity, or confirmation of correctness).
3. IF INCORRECT ("isCorrect": false): provide the complete, clean, correct answer / code solution in "correctAnswer".
   IF CORRECT ("isCorrect": true): set "correctAnswer" to "".
4. ADAPTIVE FOLLOW-UP: If an original next question is provided ("${nextQuestionOriginal}"), refine it if appropriate (for instance, matching the programming language the candidate stated) or return it as-is.
5. Assign a numeric score from 0 to 100 based on correctness.

Return ONLY a valid JSON object with this exact structure:
{
  "isCorrect": true,
  "evaluation": "Brief explanation of whether the answer is correct or incorrect",
  "correctAnswer": "",
  "score": <number 0-100>,
  "adaptedNextQuestion": "Refined next question string (or original if no adaptation needed)"
}
`;

    if (!model) {
      const trimmed = candidateAnswer.trim();
      const looksCorrect = trimmed.length >= 12;
      return {
        isCorrect: looksCorrect,
        evaluation: looksCorrect
          ? "Correct: Your submitted solution addresses the problem requirements."
          : "Incorrect: The submitted solution is incomplete or missing core logic.",
        correctAnswer: looksCorrect
          ? ""
          : "// Sample solution: Implement the required logic with clear input validation and optimal time complexity.",
        strengths: "",
        missing: "",
        betterAnswer: "",
        rawText: "Code answer evaluated.",
        score: looksCorrect ? 85 : 35,
        adaptedNextQuestion: nextQuestionOriginal || "",
      };
    }

    try {
      const result = await callGeminiWithRetry(() => model.generateContent(codeReviewPrompt));
      const text = result.response.text();
      let cleanText = text.replace(/```json/gi, "").replace(/```/g, "").trim();
      const firstBrace = cleanText.indexOf("{");
      const lastBrace = cleanText.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        cleanText = cleanText.substring(firstBrace, lastBrace + 1);
      }
      const parsed = JSON.parse(cleanText);
      const isCorrect = Boolean(parsed.isCorrect);

      return {
        isCorrect,
        evaluation:
          parsed.evaluation ||
          (isCorrect
            ? "Your submitted answer is correct."
            : "Your submitted answer is incorrect."),
        correctAnswer: isCorrect ? "" : parsed.correctAnswer || "",
        strengths: "",
        missing: "",
        betterAnswer: "",
        rawText: text,
        score: typeof parsed.score === "number" ? parsed.score : isCorrect ? 85 : 35,
        adaptedNextQuestion: parsed.adaptedNextQuestion || nextQuestionOriginal || "",
      };
    } catch (error) {
      console.error("[Gemini Code Answer Review] Failed:", error);
      return {
        isCorrect: false,
        evaluation: "Could not fully verify the submitted solution automatically. Please review the reference approach below.",
        correctAnswer: "Provide a clean, well-structured implementation covering base cases, main logic, and edge cases.",
        strengths: "",
        missing: "",
        betterAnswer: "",
        rawText: "Code answer evaluated.",
        score: 50,
        adaptedNextQuestion: nextQuestionOriginal || "",
      };
    }
  }

  const prompt = `
You are an expert, professional, and encouraging interviewer for a ${jobTitle} position in ${jobField}.

Question Asked: "${question}"
Candidate's Answer: "${candidateAnswer}"
Original Next Planned Question: "${nextQuestionOriginal || ""}"

EVALUATION & INTERVIEWER TONE INSTRUCTIONS:
1. Assess the candidate's answer for technical/domain accuracy, completeness, and clarity.
2. IF THE CANDIDATE'S ANSWER IS WRONG, INCOMPLETE, OR SAYS "I DON'T KNOW" / "NOT SURE":
   - Acknowledge it politely and warmly (e.g., "No worries!", "That's okay!", or "Good effort!").
   - Provide the complete, accurate technical or domain explanation directly.
   - Explain what key concepts were missing.
3. IF THE CANDIDATE'S ANSWER IS GOOD OR CORRECT:
   - Affirm it warmly and enthusiastically (e.g., "Great job! That's spot on.", "Excellent explanation!").
4. ADAPTIVE FOLLOW-UP: If an original next question is provided ("${nextQuestionOriginal}"), refine or adapt it to seamlessly follow up on what the candidate just answered (e.g. if candidate mentioned a specific tool/language, probe into that).
5. Assign a score from 0 to 100 based on domain accuracy.

Return ONLY a valid JSON object with this exact structure:
{
  "strengths": "Praise key strengths or acknowledge effort warmly",
  "missing": "Clear explanation of missing points or what was incorrect",
  "betterAnswer": "The full, professional, correct answer",
  "score": <number 0-100>,
  "adaptedNextQuestion": "Refined next question string (or original if no adaptation needed)"
}
`;

  if (!model) {
    const wordCount = candidateAnswer.trim().split(/\s+/).length;
    const fallbackScore = Math.min(100, Math.max(45, wordCount * 4 + 40));
    return {
      strengths: "Good effort in providing a direct answer to the question.",
      missing: "Consider adding specific domain metrics and practical examples.",
      betterAnswer: `A comprehensive answer for ${jobTitle} should detail specific methodologies and structured problem-solving steps.`,
      rawText: "Answer evaluated.",
      score: fallbackScore,
      adaptedNextQuestion: nextQuestionOriginal || "",
    };
  }

  try {
    const result = await callGeminiWithRetry(() => model.generateContent(prompt));
    const text = result.response.text();
    const cleanText = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleanText);

    return {
      strengths: parsed.strengths || "Good clarity in your explanation.",
      missing: parsed.missing || "Could include deeper technical context.",
      betterAnswer: parsed.betterAnswer || "Elaborate using structured domain frameworks.",
      rawText: text,
      score: typeof parsed.score === "number" ? parsed.score : 75,
      adaptedNextQuestion: parsed.adaptedNextQuestion || nextQuestionOriginal || "",
    };
  } catch (error) {
    console.error("[Gemini Answer Review] Failed:", error);
    return {
      strengths: "Good attempt at addressing the core prompt.",
      missing: "Expand on specific technical details and domain practices.",
      betterAnswer: "Provide a structured explanation with concrete examples.",
      rawText: "Answer evaluated.",
      score: 70,
      adaptedNextQuestion: nextQuestionOriginal || "",
    };
  }
};

export const calculateCompositeScore = async (questions) => {
  const answeredQuestions = questions.filter(
    (q) => q.candidateAnswer && q.candidateAnswer.trim() !== ""
  );

  if (answeredQuestions.length === 0) {
    return { overallScore: 0, overallFeedback: "No questions answered." };
  }

  const scores = answeredQuestions.map((q) => q.aiReview?.score || 70);
  const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  let feedback = "";
  if (avgScore >= 85) {
    feedback = "Exceptional interview performance! Demonstrates deep domain knowledge, clear communication, and strong problem-solving skills.";
  } else if (avgScore >= 70) {
    feedback = "Solid performance overall. Good fundamental understanding with minor opportunities to provide structured metrics and deeper technical details.";
  } else {
    feedback = "Satisfactory effort. Focus on practicing structured answers (STAR method) and mastering core concepts relevant to the target role.";
  }

  return {
    overallScore: avgScore,
    overallFeedback: feedback,
  };
};

export const askAdminAssistant = async ({ prompt, liveStats }) => {
  const model = getGeminiModel();

  const statsContext = `
Real-time Platform Metrics (from MongoDB):
- Total Registered Users: ${liveStats.totalUsers} (Candidates: ${liveStats.totalCandidates}, Admins: ${liveStats.totalAdmins})
- Total Interviews Conducted: ${liveStats.totalInterviews} (Completed: ${liveStats.completedInterviews}, In-Progress: ${liveStats.inProgressInterviews})
- Total Credit Requests: ${liveStats.totalCreditRequests} (Pending: ${liveStats.pendingCreditRequests}, Approved: ${liveStats.approvedCreditRequests}, Rejected: ${liveStats.rejectedCreditRequests})
- Total Credits Distributed / Purchased: ${liveStats.totalCreditsDistributed || 0}
`;

  if (!model) {
    return `[SGS Admin AI Assistant]\nI received your query: "${prompt}".\nLive System Metrics: ${liveStats.totalUsers} total users, ${liveStats.totalInterviews} interviews, ${liveStats.pendingCreditRequests} pending credit requests. How can I help you further?`;
  }

  try {
    const fullPrompt = `
You are the intelligent, helpful SGS AI Platform Admin Assistant engaging in a natural, conversational chat with the system administrator.

ADMIN MESSAGE: "${prompt}"

REAL-TIME MONGO DB METRICS CONTEXT:
${statsContext}

INSTRUCTIONS FOR YOUR RESPONSE:
1. Respond DIRECTLY and NATURALLY to whatever the admin typed in their message ("${prompt}").
   - If the admin says "hello", "hi", "how are you?", or asks a general question, reply conversationally and warmly like a friendly AI assistant. Do NOT dump database statistics if the user didn't ask for them!
   - If the admin asks about platform data, metrics, users, interviews, credit requests, or system status (e.g. "how many users do we have?", "what is the pending queue?", "summarize system performance"), USE the exact live MongoDB numbers provided above to give an accurate, grounded answer.
2. Never invent or hallucinate metrics when answering data questions.
3. Keep your response helpful, concise, and nicely formatted in Markdown.
`;

    const result = await callGeminiWithRetry(() => model.generateContent(fullPrompt));
    return result.response.text();
  } catch (error) {
    console.error("[Gemini Admin Assistant] Failed:", error);
    return `Hello! I received your message "${prompt}". Current live platform status:\n- Total Users: ${liveStats.totalUsers}\n- Total Interviews: ${liveStats.totalInterviews}\n- Pending Credit Requests: ${liveStats.pendingCreditRequests}`;
  }
};
