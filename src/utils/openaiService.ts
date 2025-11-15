import OpenAI from 'openai';

// Initialize OpenAI with environment variable (secure)
const apiKey = import.meta.env.VITE_OPENAI_API_KEY;

if (!apiKey) {
  console.error('⚠️  VITE_OPENAI_API_KEY environment variable is not set!');
}

const openai = new OpenAI({
  apiKey: apiKey || 'missing-api-key',
  dangerouslyAllowBrowser: true // Required for client-side usage
});

export interface GeneratedQuestion {
  id: string;
  text: string;
  category: "technical" | "behavioral" | "situational";
}

export const generateQuestionsWithOpenAI = async (roleTitle: string): Promise<GeneratedQuestion[]> => {
  try {
    const prompt = `You are an expert HR interviewer.

Generate exactly 10 interview questions for the job role: "${roleTitle}".

The questions must be strictly related to this role. 
Include a balanced mix of:
1. Technical questions
2. Conceptual understanding
3. Problem-solving / scenario-based
4. Behavioral / soft-skill related questions

Important rules:
- Do NOT include answers.
- Do NOT number them.
- Keep questions clear, realistic, and suitable for real interviews.
- Return the questions only as a JSON array of strings.`;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1500
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    // Parse the JSON response
    const questionsArray = JSON.parse(content.trim());
    
    // Convert to our Question format
    const questions: GeneratedQuestion[] = questionsArray.map((questionText: string, index: number) => {
      // Determine category based on keywords in the question
      let category: "technical" | "behavioral" | "situational" = "behavioral";
      
      const lowerText = questionText.toLowerCase();
      if (lowerText.includes('technical') || lowerText.includes('code') || lowerText.includes('algorithm') || 
          lowerText.includes('technology') || lowerText.includes('framework') || lowerText.includes('database') ||
          lowerText.includes('programming') || lowerText.includes('software') || lowerText.includes('system')) {
        category = "technical";
      } else if (lowerText.includes('scenario') || lowerText.includes('situation') || lowerText.includes('problem') ||
                 lowerText.includes('challenge') || lowerText.includes('difficult') || lowerText.includes('handle') ||
                 lowerText.includes('example') || lowerText.includes('time when')) {
        category = "situational";
      }

      return {
        id: `ai-q-${index + 1}`,
        text: questionText,
        category
      };
    });

    return questions;
  } catch (error) {
    console.error('Error generating questions with OpenAI:', error);
    
    // Fallback to a basic set of questions if OpenAI fails
    return [
      { id: "fallback-1", text: `Tell me about your experience relevant to the ${roleTitle} position.`, category: "behavioral" },
      { id: "fallback-2", text: `What interests you most about working as a ${roleTitle}?`, category: "behavioral" },
      { id: "fallback-3", text: `Describe a challenging project you've worked on.`, category: "situational" },
      { id: "fallback-4", text: `How do you stay updated with industry trends?`, category: "behavioral" },
      { id: "fallback-5", text: `Walk me through your problem-solving approach.`, category: "situational" },
      { id: "fallback-6", text: `What are your key strengths for this role?`, category: "behavioral" },
      { id: "fallback-7", text: `Describe a time you had to learn something new quickly.`, category: "situational" },
      { id: "fallback-8", text: `How do you handle tight deadlines?`, category: "situational" },
      { id: "fallback-9", text: `What motivates you in your work?`, category: "behavioral" },
      { id: "fallback-10", text: `Where do you see yourself in 5 years?`, category: "behavioral" }
    ];
  }
};

export interface AIEvaluationResult {
  score: number;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  final_feedback: string;
}

export const evaluateAnswerWithOpenAI = async (question: string, answer: string): Promise<AIEvaluationResult> => {
  try {
    const prompt = `You are an expert HR interviewer and domain specialist.

Evaluate the following interview answer based on:
1. Technical Accuracy
2. Relevance to the Question
3. Clarity & Structure
4. Communication Quality
5. Depth of Understanding
6. Confidence Level
7. Missing or Incorrect Details

Your output must be in this JSON structure:

{
  "score": number (0-10),
  "strengths": [list of strengths],
  "weaknesses": [list of weaknesses],
  "improvements": [list of suggested improvements],
  "final_feedback": "one short paragraph of overall feedback"
}

Here is the question:
"${question}"

Here is the candidate's answer:
"${answer}"

Evaluate strictly based on the answer given. Do not be overly generous.
Provide a fair, realistic score.`;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3, // Lower temperature for more consistent evaluations
      max_tokens: 1000
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    // Parse the JSON response
    const evaluation = JSON.parse(content.trim());
    
    // Validate the response structure
    if (!evaluation.score || !evaluation.strengths || !evaluation.weaknesses || 
        !evaluation.improvements || !evaluation.final_feedback) {
      throw new Error('Invalid evaluation structure from OpenAI');
    }

    return evaluation as AIEvaluationResult;
  } catch (error) {
    console.error('Error evaluating answer with OpenAI:', error);
    
    // Fallback evaluation if OpenAI fails
    return {
      score: 5,
      strengths: ["Provided a response to the question"],
      weaknesses: ["Unable to evaluate due to technical issues"],
      improvements: ["Please try again - evaluation system temporarily unavailable"],
      final_feedback: "Technical evaluation unavailable. Your answer has been recorded and will be reviewed."
    };
  }
};

export interface AIATSAnalysis {
  candidate_summary: string;
  detected_role: string;
  skills_extracted: {
    technical_skills: string[];
    soft_skills: string[];
    tools_and_technologies: string[];
    domains: string[];
  };
  experience: {
    total_years: number;
    relevant_experience_years: number;
    project_summary: string[];
  };
  education: string[];
  achievements: string[];
  ats_match_score: number;
  missing_skills_for_target_role: string[];
  red_flags: string[];
  improvements: string[];
  role_specific_analysis: {
    target_role: string;
    match_percentage: number;
    matched_skills: string[];
    unmatched_skills: string[];
  };
}

export const analyzeResumeWithAI = async (resumeText: string, targetRole: string): Promise<AIATSAnalysis> => {
  try {
    const prompt = `You are an ATS (Applicant Tracking System) expert, HR recruiter, and AI resume analyst.

Analyze the following resume and produce a complete ATS-friendly evaluation.

Your output MUST follow this JSON structure:

{
  "candidate_summary": "short 3–4 line summary of the candidate",
  "detected_role": "best-fit job role based on resume",
  "skills_extracted": {
      "technical_skills": [list],
      "soft_skills": [list],
      "tools_and_technologies": [list],
      "domains": [list]
  },
  "experience": {
      "total_years": number,
      "relevant_experience_years": number,
      "project_summary": [list of short project descriptions]
  },
  "education": [list of degrees and institutions],
  "achievements": [list],
  "ats_match_score": number (0-100),
  "missing_skills_for_target_role": [list of missing or weak skills],
  "red_flags": [list of concerns or missing information],
  "improvements": [list of recommendations to improve resume],
  "role_specific_analysis": {
      "target_role": "${targetRole}",
      "match_percentage": number (0-100),
      "matched_skills": [list],
      "unmatched_skills": [list]
  }
}

Here is the resume text:
"${resumeText}"

Important rules:
- If data is missing, leave it empty instead of guessing.
- Extract skills accurately, grouping them into categories.
- Evaluate fairly and avoid overly generous scoring.`;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2, // Lower temperature for more consistent analysis
      max_tokens: 2000
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    // Parse the JSON response
    const analysis = JSON.parse(content.trim());
    
    // Validate the response structure
    if (!analysis.candidate_summary || !analysis.skills_extracted || !analysis.role_specific_analysis) {
      throw new Error('Invalid ATS analysis structure from OpenAI');
    }

    return analysis as AIATSAnalysis;
  } catch (error) {
    console.error('Error analyzing resume with OpenAI:', error);
    
    // Fallback analysis if OpenAI fails
    return {
      candidate_summary: "Resume analysis temporarily unavailable due to technical issues.",
      detected_role: targetRole,
      skills_extracted: {
        technical_skills: [],
        soft_skills: [],
        tools_and_technologies: [],
        domains: []
      },
      experience: {
        total_years: 0,
        relevant_experience_years: 0,
        project_summary: []
      },
      education: [],
      achievements: [],
      ats_match_score: 50,
      missing_skills_for_target_role: ["Unable to analyze - please try again"],
      red_flags: ["Technical analysis unavailable"],
      improvements: ["Please try uploading your resume again"],
      role_specific_analysis: {
        target_role: targetRole,
        match_percentage: 50,
        matched_skills: [],
        unmatched_skills: ["Analysis unavailable"]
      }
    };
  }
};

export default openai;