
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { 
  InterviewSession, 
  Question, 
  Answer, 
  Feedback,
  JobRole,
  getInterviewOutcome
} from "@/types";
import { 
  createInterviewSession, 
  generateFeedback, 
  calculateScore, 
  generateOverallFeedback,
  saveInterviewToLocalStorage,
  getInterviewFromLocalStorage,
  jobRoles,
  getRandomQuestionsForRole
} from "@/utils/interviewUtils";
import { useToast } from "@/components/ui/use-toast";
import { sendSelectionEmail } from "@/utils/emailUtils";
import { useAuth } from "@/contexts/AuthContext";

interface InterviewContextType {
  currentInterview: InterviewSession | null;
  currentQuestionIndex: number;
  timerEnabled: boolean;
  isLoading: boolean;
  startInterview: (roleId: string) => Promise<void>;
  saveAnswer: (text: string, isAIGenerated?: boolean) => Promise<void>;
  nextQuestion: () => void;
  previousQuestion: () => void;
  completeInterview: () => void;
  resetInterview: () => void;
  toggleTimer: () => void;
  getCurrentQuestion: () => Question | null;
  getCurrentAnswer: () => Answer | null;
  getProgressPercentage: () => number;
  selectedRole: JobRole | null;
  sendSelectionEmailToUser: (interviewId: string) => Promise<boolean>;
  markInterviewAsSelected: (interviewId: string) => void;
  abortInterview: (interviewId: string, reason: string) => void;
}

const InterviewContext = createContext<InterviewContextType | undefined>(undefined);

export const InterviewProvider = ({ children }: { children: ReactNode }) => {
  const [currentInterview, setCurrentInterview] = useState<InterviewSession | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<JobRole | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Check for ongoing interview in local storage on mount
  useEffect(() => {
    const savedInterviewId = localStorage.getItem('mockmate-current-interview');
    if (savedInterviewId) {
      const savedInterview = getInterviewFromLocalStorage(savedInterviewId);
      if (savedInterview && !savedInterview.completed) {
        setCurrentInterview(savedInterview);
        // Find the index of the first unanswered question
        const lastAnsweredIndex = savedInterview.answers.length - 1;
        setCurrentQuestionIndex(lastAnsweredIndex + 1 < savedInterview.questions.length ? lastAnsweredIndex + 1 : 0);
        
        // Set selected role
        const role = jobRoles.find(r => r.id === savedInterview.roleId);
        if (role) setSelectedRole(role);
        
        toast({
          title: "Interview Resumed",
          description: `Continuing your ${savedInterview.roleName} interview.`,
        });
      }
    }
  }, []);

  // Save current interview ID to local storage when it changes
  useEffect(() => {
    if (currentInterview) {
      localStorage.setItem('mockmate-current-interview', currentInterview.id);
      saveInterviewToLocalStorage(currentInterview);
    } else {
      localStorage.removeItem('mockmate-current-interview');
    }
  }, [currentInterview]);

  const startInterview = async (roleId: string) => {
    setIsLoading(true);
    try {
      toast({
        title: "Generating Questions",
        description: "AI is creating personalized questions for your interview...",
      });
      
      const newInterview = await createInterviewSession(roleId, user?.email);
      
      // Check for pending resume in session storage
      const pendingResumeData = sessionStorage.getItem('pendingResume');
      if (pendingResumeData) {
        try {
          const resume = JSON.parse(pendingResumeData);
          newInterview.resume = resume;
          sessionStorage.removeItem('pendingResume');
        } catch (e) {
          console.error('Failed to parse resume data:', e);
        }
      }
      
      setCurrentInterview(newInterview);
      setCurrentQuestionIndex(0);
      
      // Set selected role
      const role = jobRoles.find(r => r.id === roleId);
      if (role) setSelectedRole(role);
      
      toast({
        title: "Interview Ready",
        description: `AI-generated questions ready for your ${newInterview.roleName} interview.`,
      });
    } catch (error) {
      console.error("Error starting interview:", error);
      toast({
        title: "Error",
        description: "Could not start the interview. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveAnswer = async (text: string, isAIGenerated: boolean = false) => {
    if (!currentInterview) return;
    
    setIsLoading(true);
    
    try {
      toast({
        title: "Analyzing Answer",
        description: "AI is evaluating your response...",
      });
      
      const currentQuestion = currentInterview.questions[currentQuestionIndex];
      
      // Generate AI-powered feedback for the answer
      const feedback = await generateFeedback(currentQuestion.text, text, isAIGenerated);
      
      // Create answer object
      const answer: Answer = {
        questionId: currentQuestion.id,
        text,
        feedback
      };
      
      // Update the answers array
      const updatedAnswers = [...currentInterview.answers];
      const existingAnswerIndex = updatedAnswers.findIndex(
        a => a.questionId === answer.questionId
      );
      
      if (existingAnswerIndex >= 0) {
        updatedAnswers[existingAnswerIndex] = answer;
      } else {
        updatedAnswers.push(answer);
      }
      
      // Track AI detection count
      let aiDetectionCount = currentInterview.aiDetectionCount || 0;
      if (isAIGenerated || (feedback.possiblyAI && feedback.overall <= 5)) {
        aiDetectionCount++;
      }
      
      toast({
        title: "Answer Evaluated",
        description: `Score: ${feedback.overall.toFixed(1)}/10 - AI feedback generated!`,
      });
      
      // Update current interview
      setCurrentInterview({
        ...currentInterview,
        answers: updatedAnswers,
        aiDetectionCount
      });
      
      toast({
        title: "Answer Saved",
        description: "Your answer has been saved and feedback generated.",
      });
    } catch (error) {
      console.error("Error saving answer:", error);
      toast({
        title: "Error",
        description: "Could not save your answer. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const nextQuestion = () => {
    if (!currentInterview) return;
    
    if (currentQuestionIndex < currentInterview.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      // If this is the last question, prompt to complete
      toast({
        title: "Last Question",
        description: "This is the last question. Complete your interview when ready.",
      });
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const completeInterview = () => {
    if (!currentInterview) return;
    
    setIsLoading(true);
    
    try {
      // Calculate final score
      const score = calculateScore(currentInterview.answers, currentInterview.aiDetectionCount || 0);
      
      // Generate overall feedback
      const feedback = generateOverallFeedback(score, currentInterview.aiDetectionCount || 0);
      
      // Update current interview
      const completedInterview: InterviewSession = {
        ...currentInterview,
        completed: true,
        score,
        feedback,
        selected: false,
        messageGenerated: false
      };
      
      setCurrentInterview(completedInterview);
      saveInterviewToLocalStorage(completedInterview);
      
      // Remove current interview ID from local storage
      localStorage.removeItem('mockmate-current-interview');
      
      // Show appropriate toast message based on score
      const outcome = getInterviewOutcome(score);
      
      if (outcome === "passed") {
        toast({
          title: "Congratulations!",
          description: "You've passed the interview with an excellent score.",
          variant: "default",
        });
      } else if (outcome === "conditionalPass") {
        toast({
          title: "Interview Completed",
          description: "You've passed with an average score.",
          variant: "default",
        });
      } else {
        toast({
          title: "Interview Completed",
          description: "Your interview has been scored. Check your feedback for improvement areas.",
          variant: "default",
        });
      }
    } catch (error) {
      console.error("Error completing interview:", error);
      toast({
        title: "Error",
        description: "Could not complete the interview. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetInterview = () => {
    setCurrentInterview(null);
    setCurrentQuestionIndex(0);
    setSelectedRole(null);
    localStorage.removeItem('mockmate-current-interview');
  };

  const toggleTimer = () => {
    setTimerEnabled(prev => !prev);
  };

  const getCurrentQuestion = (): Question | null => {
    if (!currentInterview) return null;
    return currentInterview.questions[currentQuestionIndex] || null;
  };

  const getCurrentAnswer = (): Answer | null => {
    if (!currentInterview) return null;
    const currentQuestion = getCurrentQuestion();
    if (!currentQuestion) return null;
    
    return currentInterview.answers.find(
      a => a.questionId === currentQuestion.id
    ) || null;
  };

  const getProgressPercentage = (): number => {
    if (!currentInterview) return 0;
    return (currentQuestionIndex / currentInterview.questions.length) * 100;
  };

  const sendSelectionEmailToUser = async (interviewId: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const interview = getInterviewFromLocalStorage(interviewId);
      if (!interview || !interview.completed) {
        toast({
          title: "Error",
          description: "Could not find completed interview.",
          variant: "destructive",
        });
        return false;
      }

      // In a real app, this would connect to an email API
      const success = await sendSelectionEmail(interview);
      
      if (success) {
        // Mark as selected and message generated
        const updatedInterview = {
          ...interview,
          selected: true,
          messageGenerated: true
        };
        
        saveInterviewToLocalStorage(updatedInterview);
        
        toast({
          title: "Message Sent",
          description: `Selection message generated for candidate.`,
        });
        return true;
      } else {
        toast({
          title: "Error",
          description: "Could not send message. Please try again.",
          variant: "destructive",
        });
        return false;
      }
    } catch (error) {
      console.error("Error sending selection message:", error);
      toast({
        title: "Error",
        description: "Could not send selection message. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const markInterviewAsSelected = (interviewId: string) => {
    const interview = getInterviewFromLocalStorage(interviewId);
    if (!interview) return;

    const updatedInterview = {
      ...interview,
      selected: true,
      messageGenerated: true
    };

    // Update in storage
    saveInterviewToLocalStorage(updatedInterview);

    // If this is the current interview, update state
    if (currentInterview && currentInterview.id === interviewId) {
      setCurrentInterview(updatedInterview);
    }

    toast({
      title: "Candidate Selected",
      description: `The candidate has been marked as selected for ${interview.roleName}.`,
    });
  };
  
  // Function to abort an interview due to tab switching or other interruptions
  const abortInterview = (interviewId: string, reason: string) => {
    try {
      const interview = getInterviewFromLocalStorage(interviewId);
      if (!interview) return;
      
      // Mark the interview as aborted in storage
      const updatedInterview = {
        ...interview,
        completed: true,
        aborted: true,
        abortReason: reason,
        score: 0
      };
      
      // Update in storage
      saveInterviewToLocalStorage(updatedInterview);
      
      // If this is the current interview, update state and reset
      if (currentInterview && currentInterview.id === interviewId) {
        setCurrentInterview(null);
        setCurrentQuestionIndex(0);
      }
      
      // Remove current interview ID from local storage
      localStorage.removeItem('mockmate-current-interview');
      
      // Log to admin (in a real app, this would send to an admin dashboard)
      console.log(`Interview ${interviewId} was aborted: ${reason}`);
      
      return true;
    } catch (error) {
      console.error("Error aborting interview:", error);
      return false;
    }
  };

  return (
    <InterviewContext.Provider
      value={{
        currentInterview,
        currentQuestionIndex,
        timerEnabled,
        isLoading,
        startInterview,
        saveAnswer,
        nextQuestion,
        previousQuestion,
        completeInterview,
        resetInterview,
        toggleTimer,
        getCurrentQuestion,
        getCurrentAnswer,
        getProgressPercentage,
        selectedRole,
        sendSelectionEmailToUser,
        markInterviewAsSelected,
        abortInterview
      }}
    >
      {children}
    </InterviewContext.Provider>
  );
};

export const useInterview = () => {
  const context = useContext(InterviewContext);
  if (context === undefined) {
    throw new Error("useInterview must be used within an InterviewProvider");
  }
  return context;
};
