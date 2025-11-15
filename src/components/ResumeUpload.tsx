import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, Trophy } from "lucide-react";
import { processResume } from "@/utils/atsParser";
import { ResumeData } from "@/types";
import { toast } from "sonner";
import { analyzeResumeForAllRoles, RoleMatchResult, getConfidenceBadgeVariant } from "@/utils/intelligentRoleDetection";

interface ResumeUploadProps {
  roleId?: string;
  onResumeProcessed?: (resume: ResumeData) => void;
  minimumScore?: number;
  showBestMatch?: boolean;
}

export const ResumeUpload = ({ roleId, onResumeProcessed, minimumScore = 60, showBestMatch = false }: ResumeUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [resume, setResume] = useState<ResumeData | null>(null);
  const [topMatches, setTopMatches] = useState<RoleMatchResult[]>([]);
  const [error, setError] = useState<string>("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        setError("Please upload a PDF file");
        setFile(null);
        return;
      }
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError("File size must be less than 5MB");
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setError("");
      setResume(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setProcessing(true);
    setError("");
    setTopMatches([]);
    
    toast.success("AI is analyzing your resume...", { duration: 2000 });

    try {
      if (showBestMatch) {
        // Intelligent role detection - analyze against all roles
        const matches = await analyzeResumeForAllRoles(file);
        
        setTopMatches(matches);
        
        if (matches.length > 0) {
          // Use the best match for displaying resume details
          const bestMatchResume = await processResume(file, matches[0].roleId);
          setResume(bestMatchResume);
          toast.success(`Top match: ${matches[0].roleName} (${matches[0].score}% - ${matches[0].confidenceLevel})`);
        } else {
          toast.error("No suitable role match found. Resume score too low for all roles.");
        }
      } else if (roleId) {
        // Analyze against specific role
        const processedResume = await processResume(file, roleId);
        setResume(processedResume);
        
        if (processedResume.atsScore >= minimumScore) {
          toast.success(`Resume scored ${processedResume.atsScore}%. You can proceed with the interview!`);
          onResumeProcessed?.(processedResume);
        } else {
          toast.error(`Resume scored ${processedResume.atsScore}%. Minimum required is ${minimumScore}%.`);
        }
      }
    } catch (err) {
      setError("Failed to process resume. Please try again.");
      toast.error("Failed to process resume");
      console.error(err);
    } finally {
      setProcessing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return <Badge className="bg-green-600">Excellent Match</Badge>;
    if (score >= 60) return <Badge className="bg-yellow-600">Good Match</Badge>;
    return <Badge variant="destructive">Below Threshold</Badge>;
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {showBestMatch ? 'Resume Analysis - Find Best Role Match' : 'Resume Upload & ATS Analysis'}
        </CardTitle>
        <CardDescription>
          {showBestMatch 
            ? 'Upload your resume to find which role matches best with your profile'
            : `Upload your resume to check compatibility with this role (Minimum score: ${minimumScore}%)`
          }
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            <Input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              disabled={processing}
              className="flex-1"
            />
            <Button
              onClick={handleUpload}
              disabled={!file || processing}
              className="min-w-[100px]"
            >
              {processing ? (
                "Processing..."
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload
                </>
              )}
            </Button>
          </div>

          {error && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {processing && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Analyzing resume...</p>
              <Progress value={50} className="w-full" />
            </div>
          )}

        {/* Display Top Matches with Intelligent Role Detection */}
        {showBestMatch && topMatches.length > 0 && (
          <div className="space-y-4">
            <div className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="h-5 w-5 text-yellow-600" />
                <h3 className="font-semibold text-lg">Best Match (AI-Detected)</h3>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-2xl font-bold text-yellow-800">{topMatches[0].roleName}</p>
                  <Badge variant={getConfidenceBadgeVariant(topMatches[0].confidenceLevel)} className="text-sm">
                    {topMatches[0].confidenceLevel}
                  </Badge>
                </div>
                <p className="text-3xl font-bold text-yellow-900">{topMatches[0].score}%</p>
                <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                  <div className="bg-white/50 p-2 rounded">
                    <span className="text-muted-foreground">Skills:</span>
                    <span className="font-medium ml-1">{topMatches[0].matchBreakdown.skillsScore}%</span>
                  </div>
                  <div className="bg-white/50 p-2 rounded">
                    <span className="text-muted-foreground">Experience:</span>
                    <span className="font-medium ml-1">{topMatches[0].matchBreakdown.experienceScore}%</span>
                  </div>
                  <div className="bg-white/50 p-2 rounded">
                    <span className="text-muted-foreground">Education:</span>
                    <span className="font-medium ml-1">{topMatches[0].matchBreakdown.educationScore}%</span>
                  </div>
                  <div className="bg-white/50 p-2 rounded">
                    <span className="text-muted-foreground">Certifications:</span>
                    <span className="font-medium ml-1">{topMatches[0].matchBreakdown.certificationsScore}%</span>
                  </div>
                </div>
              </div>
            </div>

            {topMatches.length > 1 && (
              <div>
                <h3 className="font-semibold mb-2">Other Potential Matches</h3>
                <div className="space-y-2">
                  {topMatches.slice(1).map((match) => (
                    <div key={match.roleId} className="p-3 border rounded-lg bg-muted/30">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium">{match.roleName}</span>
                        <div className="flex gap-2">
                          <Badge variant={getConfidenceBadgeVariant(match.confidenceLevel)}>
                            {match.confidenceLevel}
                          </Badge>
                          <Badge variant="outline" className="font-bold">
                            {match.score}%
                          </Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-xs">
                        <span>Skills: {match.matchBreakdown.skillsScore}%</span>
                        <span>Exp: {match.matchBreakdown.experienceScore}%</span>
                        <span>Edu: {match.matchBreakdown.educationScore}%</span>
                        <span>Cert: {match.matchBreakdown.certificationsScore}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

          {resume && !showBestMatch && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">ATS Analysis Results</h3>
                {getScoreBadge(resume.atsScore)}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium mb-2">Overall ATS Score</p>
                  <p className={`text-4xl font-bold ${getScoreColor(resume.atsScore)}`}>
                    {resume.atsScore}%
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Skills Match:</span>
                    <span className="font-medium">{resume.atsAnalysis.overallMatch}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Experience Match:</span>
                    <span className="font-medium">{resume.atsAnalysis.experienceMatch}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Education Match:</span>
                    <span className="font-medium">{resume.atsAnalysis.educationMatch}%</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium mb-2 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    Matched Skills ({resume.atsAnalysis.matchedSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {resume.atsAnalysis.matchedSkills.map((skill, idx) => (
                      <Badge key={idx} variant="outline" className="bg-green-50">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                {resume.atsAnalysis.missingSkills.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-yellow-600" />
                      Missing Skills ({resume.atsAnalysis.missingSkills.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {resume.atsAnalysis.missingSkills.slice(0, 10).map((skill, idx) => (
                        <Badge key={idx} variant="outline" className="bg-yellow-50">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {!showBestMatch && (
                <>
                  {resume.atsScore >= minimumScore ? (
                    <Alert className="bg-green-50 border-green-200">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        Your resume meets the minimum requirements. You can proceed with the interview!
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <Alert variant="destructive">
                      <XCircle className="h-4 w-4" />
                      <AlertDescription>
                        Your resume score is below the minimum threshold of {minimumScore}%. 
                        Please update your resume and try again.
                      </AlertDescription>
                    </Alert>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};