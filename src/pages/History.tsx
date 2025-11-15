import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { InterviewSession } from "@/types";
import { getInterviewsFromLocalStorage } from "@/utils/interviewUtils";
import { generatePDF } from "@/utils/reportUtils";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import { 
  Download, 
  Calendar, 
  Clock, 
  Briefcase, 
  FileText, 
  BarChart, 
  Trash,
  CheckCircle,
  Mail,
  AlertTriangle,
  Ban
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const History = () => {
  const [interviews, setInterviews] = useState<InterviewSession[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  useEffect(() => {
    const loadInterviews = () => {
      const user = JSON.parse(localStorage.getItem('mockmate-user') || '{}');
      const userEmail = user.email;
      const savedInterviews = getInterviewsFromLocalStorage(userEmail).filter(i => i.completed);
      setInterviews(savedInterviews);
    };
    
    loadInterviews();
    
    const intervalId = setInterval(loadInterviews, 5000);
    
    return () => clearInterval(intervalId);
  }, []);
  
  const handleDeleteInterview = (interviewId: string) => {
    const updatedInterviews = interviews.filter(i => i.id !== interviewId);
    setInterviews(updatedInterviews);
    localStorage.setItem('mockmate-interviews', JSON.stringify(updatedInterviews));
    toast({
      title: "Interview Deleted",
      description: "The interview record has been removed.",
    });
  };
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };
  
  const getOutcomeMessage = (interview: InterviewSession) => {
    if (interview.aborted) {
      return (
        <div className="mb-4 bg-red-50 p-3 rounded-md border border-red-200">
          <p className="text-red-800 flex items-center gap-2">
            <Ban className="h-5 w-5 text-red-600" />
            <span className="font-medium">Interview Aborted</span>
            {interview.abortReason && <span>: {interview.abortReason}</span>}
          </p>
        </div>
      );
    }
    
    if (interview.selected) {
      return (
        <div className="mb-4 bg-green-50 p-3 rounded-md border border-green-200">
          <p className="text-green-800 flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <span className="font-medium">Congratulations!</span> You have been selected for this role based on your performance.
          </p>
        </div>
      );
    }
    
    if (interview.score) {
      if (interview.score >= 6) {
        return (
          <div className="mb-4 bg-green-50 p-3 rounded-md border border-green-200">
            <p className="text-green-800 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="font-medium">Great Performance!</span> Your score indicates you're well prepared for this role.
            </p>
          </div>
        );
      } else if (interview.score >= 4) {
        return (
          <div className="mb-4 bg-amber-50 p-3 rounded-md border border-amber-200">
            <p className="text-amber-800 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <span className="font-medium">Average Performance.</span> There's room for improvement, but you're on the right track.
            </p>
          </div>
        );
      } else {
        return (
          <div className="mb-4 bg-red-50 p-3 rounded-md border border-red-200">
            <p className="text-red-800 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="font-medium">Needs Improvement.</span> Review your feedback and try again.
            </p>
          </div>
        );
      }
    }
    
    return null;
  };
  
  return (
    <Layout>
      <div className="container max-w-4xl mx-auto px-4 py-12">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Interview History</h1>
            <p className="text-muted-foreground">
              Past interviews and performance records
            </p>
          </div>
          
          <Button onClick={() => navigate("/")}>
            Start New Interview
          </Button>
        </div>
        
        {interviews.length === 0 ? (
          <Card className="text-center py-16">
            <CardContent>
              <h2 className="text-xl font-semibold mb-4">No Interview History Yet</h2>
              <p className="text-muted-foreground mb-8">
                Complete an interview to see your history and track your progress.
              </p>
              <Button onClick={() => navigate("/")}>
                Start Your First Interview
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {interviews
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((interview) => (
                <Card key={interview.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <CardTitle className="flex items-center gap-2">
                        <Briefcase className="h-5 w-5 text-mockmate-primary" />
                        {interview.roleName} Interview
                        
                        {interview.selected && (
                          <Badge className="ml-2 bg-green-100 text-green-800 flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" />
                            Selected!
                          </Badge>
                        )}
                        
                        {interview.aborted && (
                          <Badge className="ml-2 bg-red-100 text-red-800 flex items-center gap-1">
                            <Ban className="h-3 w-3" />
                            Aborted
                          </Badge>
                        )}
                      </CardTitle>
                      
                      <div className="flex items-center gap-3">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 px-2 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDeleteInterview(interview.id)}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                        
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8"
                          onClick={() => generatePDF(interview)}
                        >
                          <FileText className="h-4 w-4 mr-1" />
                          <Download className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    
                    <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {formatDate(interview.date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {interview.questions.length} questions
                      </span>
                      <span className="flex items-center gap-1">
                        <BarChart className="h-4 w-4" />
                        Score: <span className="font-medium">
                          {interview.aborted ? "N/A" : `${interview.score?.toFixed(1)}/10`}
                        </span>
                      </span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {getOutcomeMessage(interview)}
                    
                    {interview.messageGenerated && (
                      <Alert className="mb-4 bg-green-50 border-green-200">
                        <Mail className="h-4 w-4 text-green-600" />
                        <AlertTitle className="text-green-800">Congratulations!</AlertTitle>
                        <AlertDescription className="text-green-700">
                          <p className="mb-1">You've Cleared the Interview!</p>
                          <p className="mb-1">
                            🎉 You've successfully cleared the {interview.roleName} mock interview.
                          </p>
                          <p className="mb-1">
                            Your Score: {interview.score?.toFixed(1)}/10
                          </p>
                          <p>
                            Feedback: {interview.feedback?.substring(0, 120)}
                            {interview.feedback && interview.feedback.length > 120 ? "..." : ""}
                          </p>
                          <p className="mt-2 font-medium">Get ready for your next step with confidence!</p>
                        </AlertDescription>
                      </Alert>
                    )}
                    
                    <p className="text-sm text-muted-foreground">
                      {interview.feedback?.substring(0, 150)}
                      {interview.feedback && interview.feedback.length > 150 ? "..." : ""}
                    </p>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default History;
