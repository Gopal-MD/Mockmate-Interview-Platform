
import { Answer } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

interface FeedbackDisplayProps {
  answer: Answer;
}

const FeedbackDisplay = ({ answer }: FeedbackDisplayProps) => {
  if (!answer.feedback) return null;
  
  const { feedback } = answer;
  
  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-green-600";
    if (score >= 5) return "text-amber-600";
    return "text-red-600";
  };
  
  const getProgressColor = (score: number) => {
    if (score >= 8) return "bg-green-600";
    if (score >= 5) return "bg-amber-600";
    return "bg-red-600";
  };
  
  const getToneTag = (tone: string) => {
    switch (tone) {
      case "confident":
        return <Badge className="bg-green-100 text-green-800">Confident</Badge>;
      case "uncertain":
        return <Badge className="bg-yellow-100 text-yellow-800">Uncertain</Badge>;
      case "neutral":
      default:
        return <Badge className="bg-gray-100 text-gray-800">Neutral</Badge>;
    }
  };
  
  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="text-lg">Answer Feedback</CardTitle>
        <CardDescription>
          AI-powered analysis of your response
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Overall Score</span>
            <span className={`font-bold ${getScoreColor(feedback.overall)}`}>
              {feedback.overall.toFixed(1)}/10
            </span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm">Relevance</span>
              <span className={getScoreColor(feedback.relevance)}>
                {feedback.relevance.toFixed(1)}/10
              </span>
            </div>
            <Progress value={feedback.relevance * 10} className={getProgressColor(feedback.relevance)} />
            
            <div className="flex items-center justify-between mt-2">
              <span className="text-sm">Clarity</span>
              <span className={getScoreColor(feedback.clarity)}>
                {feedback.clarity.toFixed(1)}/10
              </span>
            </div>
            <Progress value={feedback.clarity * 10} className={getProgressColor(feedback.clarity)} />
            
            <div className="flex items-center justify-between mt-2">
              <span className="text-sm">Confidence</span>
              <span className={getScoreColor(feedback.confidence)}>
                {feedback.confidence.toFixed(1)}/10
              </span>
            </div>
            <Progress value={feedback.confidence * 10} className={getProgressColor(feedback.confidence)} />
          </div>
          
          <div className="pt-2">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-medium">Detected Tone:</span>
              {getToneTag(feedback.tone)}
            </div>
            
            {feedback.suggestions.length > 0 && (
              <div className="mt-4">
                <h4 className="text-sm font-medium mb-2">Suggestions for Improvement:</h4>
                <ul className="list-disc pl-5 space-y-1">
                  {feedback.suggestions.map((suggestion, index) => (
                    <li key={index} className="text-sm text-muted-foreground">
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {feedback.possiblyAI && (
          <Alert variant="destructive" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              AI Detection Warning 
              {feedback.aiConfidence && ` (${feedback.aiConfidence}% confidence)`}
            </AlertTitle>
            <AlertDescription className="space-y-2">
              <p>This answer may have been generated using AI tools. Please ensure all responses are your own work.</p>
              
              {feedback.aiAnalysis && (
                <div className="mt-3 p-3 bg-background/50 rounded-md text-sm">
                  <p className="font-medium mb-2">Detection Analysis:</p>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Structure</p>
                      <p className="font-semibold">{feedback.aiAnalysis.structureScore}/100</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Vocabulary</p>
                      <p className="font-semibold">{feedback.aiAnalysis.vocabularyScore}/100</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Naturalness</p>
                      <p className="font-semibold">{feedback.aiAnalysis.naturalnessScore}/100</p>
                    </div>
                  </div>
                  
                  {feedback.aiAnalysis.indicators.length > 0 && (
                    <>
                      <p className="font-medium text-xs mb-1">AI Indicators:</p>
                      <ul className="ml-4 space-y-1 text-xs">
                        {feedback.aiAnalysis.indicators.slice(0, 5).map((indicator, idx) => (
                          <li key={idx}>• {indicator}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  
                  {feedback.aiAnalysis.humanSignals.length > 0 && (
                    <>
                      <p className="font-medium text-xs mt-2 mb-1">Human Speech Patterns:</p>
                      <ul className="ml-4 space-y-1 text-xs">
                        {feedback.aiAnalysis.humanSignals.slice(0, 3).map((signal, idx) => (
                          <li key={idx}>• {signal}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};

export default FeedbackDisplay;
