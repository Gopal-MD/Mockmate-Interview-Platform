
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { useInterview } from "@/contexts/InterviewContext";
import InterviewProgress from "@/components/InterviewProgress";
import QuestionDisplay from "@/components/QuestionDisplay";
import AnswerInput from "@/components/AnswerInput";
import FeedbackDisplay from "@/components/FeedbackDisplay";
import QuestionTimer from "@/components/QuestionTimer";
import InterviewRules from "@/components/InterviewRules";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const Interview = () => {
  const { 
    currentInterview, 
    currentQuestionIndex, 
    getCurrentQuestion, 
    getCurrentAnswer,
    nextQuestion,
    completeInterview,
    resetInterview,
    timerEnabled,
    toggleTimer,
    selectedRole,
    saveAnswer,
    abortInterview
  } = useInterview();
  
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showAbortDialog, setShowAbortDialog] = useState(false);
  const [showRules, setShowRules] = useState(true);
  
  // Track if the interview is active
  const interviewActive = useRef(true);
  
  // Redirect if no interview is in progress
  useEffect(() => {
    if (!currentInterview && !selectedRole) {
      navigate("/");
    }
  }, [currentInterview, selectedRole, navigate]);
  
  // Set up tab visibility monitoring
  useEffect(() => {
    if (!currentInterview || currentInterview.completed || showRules) return;
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && interviewActive.current && currentInterview && !currentInterview.completed) {
        interviewActive.current = false;
        setShowAbortDialog(true);
      }
    };
    
    // Handle window/tab close or browser exit
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (currentInterview && !currentInterview.completed) {
        // Standard for modern browsers
        e.preventDefault();
        
        // Also abort the interview
        abortInterview(currentInterview.id, "User closed tab or browser");
        
        // For older browsers
        e.returnValue = '';
        return '';
      }
    };

    // Monitor window focus changes
    const handleFocusChange = () => {
      if (!document.hasFocus() && interviewActive.current && currentInterview && !currentInterview.completed) {
        interviewActive.current = false;
        setShowAbortDialog(true);
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('blur', handleFocusChange);
    
    // Check for window resizing which might indicate split-screen
    let lastWidth = window.innerWidth;
    let lastHeight = window.innerHeight;
    
    const handleResize = () => {
      const widthChange = Math.abs(window.innerWidth - lastWidth);
      const heightChange = Math.abs(window.innerHeight - lastHeight);
      
      // If significant resize occurs (might be split-screen)
      if ((widthChange > 200 || heightChange > 200) && 
          interviewActive.current && 
          currentInterview && 
          !currentInterview.completed) {
        interviewActive.current = false;
        setShowAbortDialog(true);
      }
      
      lastWidth = window.innerWidth;
      lastHeight = window.innerHeight;
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('blur', handleFocusChange);
      window.removeEventListener('resize', handleResize);
    };
  }, [currentInterview, abortInterview, showRules]);
  
  // Handle interview abort
  const handleAbortInterview = () => {
    if (currentInterview) {
      abortInterview(currentInterview.id, "User switched tabs, split-screen, or exited interview");
      setShowAbortDialog(false);
      navigate("/");
      
      toast({
        title: "Interview Aborted",
        description: "Your interview was aborted due to external tab/split-screen usage.",
        variant: "destructive",
      });
    }
  };
  
  const currentQuestion = getCurrentQuestion();
  const currentAnswer = getCurrentAnswer();
  
  // Handle timer timeout
  const handleTimeout = async () => {
    const answer = getCurrentAnswer();
    if (!answer) {
      // If there's no answer, save an empty one
      await saveAnswer("No answer provided (time expired)");
    } else {
      // If there's a partial answer, save it as is
      await saveAnswer(answer.text);
    }
    // Automatically move to the next question
    nextQuestion();
  };
  
  const handleComplete = () => {
    completeInterview();
    navigate("/summary");
  };
  
  const isLastQuestion = currentInterview && 
    currentQuestionIndex === currentInterview.questions.length - 1;
  
  const handleAcceptRules = () => {
    setShowRules(false);
    // Reset the activity monitoring
    interviewActive.current = true;
    
    toast({
      title: "Interview Started",
      description: "You've accepted the rules. Your interview has now begun.",
    });
  };
  
  const handleCancelRules = () => {
    resetInterview();
    navigate("/");
  };
  
  if (!currentInterview || !currentQuestion) {
    return (
      <Layout>
        <div className="container max-w-4xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Loading Interview...</h1>
          <p className="text-muted-foreground">
            If you're not redirected, please return to home and start a new interview.
          </p>
          <Button className="mt-8" onClick={() => navigate("/")}>
            Return to Home
          </Button>
        </div>
      </Layout>
    );
  }
  
  // Show rules first
  if (showRules) {
    return (
      <Layout>
        <div className="container max-w-4xl mx-auto px-4 py-12">
          <InterviewRules onAccept={handleAcceptRules} onCancel={handleCancelRules} />
        </div>
      </Layout>
    );
  }
  
  return (
    <Layout>
      <div className="interview-container">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">
              {currentInterview.roleName} Interview
            </h1>
            <p className="text-muted-foreground">
              Answer each question to the best of your ability
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center space-x-2">
              <Switch 
                id="timer-toggle" 
                checked={timerEnabled}
                onCheckedChange={toggleTimer}
              />
              <Label htmlFor="timer-toggle" className="flex items-center">
                <Clock className="h-4 w-4 mr-1" />
                Timer (90 sec/question)
              </Label>
            </div>
            
            {isLastQuestion && currentAnswer && (
              <Button 
                variant="default" 
                className="bg-mockmate-accent hover:bg-mockmate-accent/90"
                onClick={handleComplete}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Complete Interview
              </Button>
            )}
          </div>
        </div>
        
        <InterviewProgress />
        
        {timerEnabled && (
          <QuestionTimer 
            onTimeout={handleTimeout} 
            duration={90} 
            questionIndex={currentQuestionIndex}
          />
        )}
        
        <Card>
          <CardContent className="pt-6">
            <QuestionDisplay 
              question={currentQuestion} 
              questionNumber={currentQuestionIndex + 1}
              totalQuestions={currentInterview.questions.length}
            />
            
            <AnswerInput />
          </CardContent>
        </Card>
        
        {currentAnswer && currentAnswer.feedback && (
          <FeedbackDisplay answer={currentAnswer} />
        )}
      </div>
      
      <AlertDialog open={showAbortDialog} onOpenChange={setShowAbortDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Interview Aborted</AlertDialogTitle>
            <AlertDialogDescription>
              Your interview has been aborted because you switched tabs, used split-screen, or exited the interview.
              Please start again without switching tabs or windows during the interview.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={handleAbortInterview}>
              Return to Home
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
};

export default Interview;
