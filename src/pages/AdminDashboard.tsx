import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { useAuth } from "@/contexts/AuthContext";
import { useInterview } from "@/contexts/InterviewContext";
import { useNavigate } from "react-router-dom";
import { getInterviewsFromLocalStorage } from "@/utils/interviewUtils";
import { InterviewSession } from "@/types";
import { BulkResumeUpload } from "@/components/BulkResumeUpload";
import { ResumeUpload } from "@/components/ResumeUpload";
import { toast } from "sonner";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Users, 
  BarChart, 
  Clock, 
  Filter, 
  CheckCheck,
  Mail,
  Bot,
  AlertTriangle,
  Ban,
  MessageSquare,
  Settings,
  Lock,
  Unlock
} from "lucide-react";
import { getAllRolesWithStatus, toggleRoleStatus, isRoleOpen } from "@/utils/roleManagement";

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const { sendSelectionEmailToUser, isLoading } = useInterview();
  const navigate = useNavigate();
  
  const [interviews, setInterviews] = useState<InterviewSession[]>([]);
  const [filteredInterviews, setFilteredInterviews] = useState<InterviewSession[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [processingEmail, setProcessingEmail] = useState<string | null>(null);
  const [rolesWithStatus, setRolesWithStatus] = useState(getAllRolesWithStatus());
  
  useEffect(() => {
    if (!isAdmin) {
      navigate("/login");
    }
  }, [isAdmin, navigate]);
  
  useEffect(() => {
    const loadInterviews = () => {
      // Admin sees all interviews from all users
      const allInterviews = getInterviewsFromLocalStorage();
      setInterviews(allInterviews);
      setFilteredInterviews(allInterviews);
    };
    
    loadInterviews();
    
    const intervalId = setInterval(loadInterviews, 5000);
    
    return () => clearInterval(intervalId);
  }, []);
  
  useEffect(() => {
    let results = interviews;
    
    if (filterRole) {
      results = results.filter(interview => 
        interview.roleName.toLowerCase().includes(filterRole.toLowerCase())
      );
    }
    
    if (searchQuery) {
      results = results.filter(interview => 
        interview.roleName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        interview.id.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredInterviews(results);
  }, [searchQuery, filterRole, interviews]);
  
  const totalInterviews = interviews.length;
  const completedInterviews = interviews.filter(i => i.completed).length;
  const averageScore = completedInterviews > 0
    ? interviews
        .filter(i => i.completed && i.score)
        .reduce((sum, i) => sum + (i.score || 0), 0) / completedInterviews
    : 0;
  
  const uniqueRoles = Array.from(new Set(interviews.map(i => i.roleName)));

  // AI Detection Statistics
  const interviewsWithAI = interviews.filter(i => 
    i.answers?.some(a => a.feedback?.possiblyAI)
  ).length;
  
  const totalAIDetections = interviews.reduce((acc, i) => 
    acc + (i.answers?.filter(a => a.feedback?.possiblyAI).length || 0), 0
  );

  const averageAIConfidence = interviews.reduce((acc, i) => {
    const aiAnswers = i.answers?.filter(a => a.feedback?.possiblyAI && a.feedback?.aiConfidence) || [];
    const totalConfidence = aiAnswers.reduce((sum, a) => sum + (a.feedback?.aiConfidence || 0), 0);
    return acc + totalConfidence;
  }, 0) / (totalAIDetections || 1);

  const highConfidenceAI = interviews.reduce((acc, i) => 
    acc + (i.answers?.filter(a => a.feedback?.aiConfidence && a.feedback.aiConfidence >= 80).length || 0), 0
  );
  
  const handleSendSelectionEmail = async (interviewId: string) => {
    setProcessingEmail(interviewId);
    try {
      await sendSelectionEmailToUser(interviewId);
      const updatedInterviews = getInterviewsFromLocalStorage();
      setInterviews(updatedInterviews);
    } catch (error) {
      console.error("Failed to send selection email:", error);
    } finally {
      setProcessingEmail(null);
    }
  };
  
  const getStatusBadge = (interview: InterviewSession) => {
    if (interview.aborted) {
      return <Badge className="bg-red-600 flex items-center gap-1"><Ban className="h-3 w-3" />Aborted</Badge>;
    } else if (interview.selected) {
      return <Badge className="bg-mockmate-primary">Selected</Badge>;
    } else if (interview.completed) {
      return <Badge className="bg-green-600">Completed</Badge>;
    } else if (interview.answers.length > 0) {
      return <Badge className="bg-amber-500">In Progress</Badge>;
    } else {
      return <Badge variant="outline">Not Started</Badge>;
    }
  };
  
  const getAIBadge = (interview: InterviewSession) => {
    const aiCount = interview.aiDetectionCount || 
      interview.answers.filter(a => a.feedback?.possiblyAI).length;
    
    if (aiCount > 0) {
      const highConfidence = interview.answers.filter(
        a => a.feedback?.possiblyAI && a.feedback?.aiConfidence && a.feedback.aiConfidence >= 70
      ).length;
      
      return (
        <Badge 
          variant="outline" 
          className={`flex items-center gap-1 ${
            highConfidence > 0 
              ? 'bg-red-100 text-red-800 border-red-300' 
              : 'bg-amber-100 text-amber-800 border-amber-300'
          }`}
        >
          <Bot className="h-3 w-3" />
          Possible AI Usage ({aiCount})
        </Badge>
      );
    }
    return null;
  };
  
  const getMessageBadge = (interview: InterviewSession) => {
    if (interview.messageGenerated) {
      return (
        <Badge variant="outline" className="bg-green-100 text-green-800 flex items-center gap-1">
          <MessageSquare className="h-3 w-3" />
          Message Sent
        </Badge>
      );
    }
    return null;
  };
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const handleToggleRole = (roleId: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${isRoleOpen(roleId) ? 'close' : 'open'} this job role for interviews?`
    );
    
    if (confirmed) {
      toggleRoleStatus(roleId);
      setRolesWithStatus(getAllRolesWithStatus());
    }
  };
  
  return (
    <Layout>
      <div className="container max-w-6xl mx-auto px-4 py-12">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground">
              Manage and monitor user interviews
            </p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <Users className="mr-2 h-5 w-5 text-mockmate-primary" />
                Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between mb-1">
                <p className="text-sm text-muted-foreground">Total Interviews:</p>
                <p className="text-sm font-medium">{totalInterviews}</p>
              </div>
              <div className="flex justify-between mb-1">
                <p className="text-sm text-muted-foreground">Completed:</p>
                <p className="text-sm font-medium">{completedInterviews}</p>
              </div>
              <div className="flex justify-between">
                <p className="text-sm text-muted-foreground">Average Score:</p>
                <p className="text-sm font-medium">
                  {averageScore > 0 ? `${averageScore.toFixed(1)}/10` : 'N/A'}
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <BarChart className="mr-2 h-5 w-5 text-mockmate-primary" />
                Popular Roles
              </CardTitle>
            </CardHeader>
            <CardContent>
              {uniqueRoles.length > 0 ? (
                <div className="space-y-1">
                  {uniqueRoles.slice(0, 5).map(role => (
                    <div key={role} className="flex justify-between">
                      <p className="text-sm text-muted-foreground">{role}:</p>
                      <p className="text-sm font-medium">
                        {interviews.filter(i => i.roleName === role).length}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No data available</p>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>AI Detection Statistics</CardTitle>
              <CardDescription>Advanced AI content detection metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg bg-accent/50">
                    <p className="text-2xl font-bold text-primary">{interviewsWithAI}</p>
                    <p className="text-sm text-muted-foreground">Interviews with AI</p>
                  </div>
                  <div className="p-3 rounded-lg bg-accent/50">
                    <p className="text-2xl font-bold text-primary">{totalAIDetections}</p>
                    <p className="text-sm text-muted-foreground">Total AI Answers</p>
                  </div>
                  <div className="p-3 rounded-lg bg-accent/50">
                    <p className="text-2xl font-bold text-primary">{averageAIConfidence.toFixed(1)}%</p>
                    <p className="text-sm text-muted-foreground">Avg Confidence</p>
                  </div>
                  <div className="p-3 rounded-lg bg-accent/50">
                    <p className="text-2xl font-bold text-destructive">{highConfidenceAI}</p>
                    <p className="text-sm text-muted-foreground">High Confidence (≥80%)</p>
                  </div>
                </div>
                <div className="pt-3 border-t">
                  <p className="text-sm font-medium mb-2">Detection Rate</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-accent rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary"
                        style={{ width: `${(interviewsWithAI / (interviews.length || 1)) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium">
                      {((interviewsWithAI / (interviews.length || 1)) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <Clock className="mr-2 h-5 w-5 text-mockmate-primary" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {interviews.length > 0 ? (
                <div className="space-y-1">
                  {interviews
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 3)
                    .map(interview => (
                      <div key={interview.id} className="flex justify-between">
                        <p className="text-sm text-muted-foreground">
                          {interview.roleName}:
                        </p>
                        <p className="text-sm font-medium">
                          {formatDate(interview.date)}
                        </p>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No recent activity</p>
              )}
            </CardContent>
          </Card>
        </div>
        
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Settings className="mr-2 h-5 w-5 text-mockmate-primary" />
              Role Management
            </CardTitle>
            <CardDescription>
              Control which job roles are available for interviews
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rolesWithStatus.map((role) => (
                <Card key={role.id} className={`border-2 ${role.isOpen ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium mb-1">{role.title}</h4>
                        <p className="text-sm text-muted-foreground mb-3">{role.description}</p>
                        <Badge variant={role.isOpen ? "default" : "secondary"} className="mb-2">
                          {role.isOpen ? (
                            <>
                              <Unlock className="h-3 w-3 mr-1" />
                              Open
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3 mr-1" />
                              Closed
                            </>
                          )}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant={role.isOpen ? "destructive" : "default"}
                      size="sm"
                      onClick={() => handleToggleRole(role.id)}
                      className="w-full"
                    >
                      {role.isOpen ? (
                        <>
                          <Lock className="h-4 w-4 mr-1" />
                          Close Role
                        </>
                      ) : (
                        <>
                          <Unlock className="h-4 w-4 mr-1" />
                          Open Role
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Resume Analysis Section */}
        <div className="space-y-6 mb-8">
          {/* Single Resume Check with Best Match */}
          <Card>
            <CardHeader>
              <CardTitle>Single Resume Check - Find Best Role Match</CardTitle>
              <CardDescription>Upload a resume to see which role matches best with the candidate's profile</CardDescription>
            </CardHeader>
            <CardContent>
              <ResumeUpload 
                showBestMatch={true}
                minimumScore={0}
              />
            </CardContent>
          </Card>

          {/* Bulk Resume Analysis */}
          <BulkResumeUpload />
        </div>
        
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Interview Management</CardTitle>
            <CardDescription>
              View and manage all interview sessions
            </CardDescription>
            
            <div className="flex flex-col md:flex-row gap-4 mt-4">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search interviews..."
                  className="pl-8"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              
              <div className="relative w-full md:w-48">
                <Filter className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <select
                  className="w-full h-10 rounded-md border border-input bg-background pl-8 pr-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                >
                  <option value="">All Roles</option>
                  {uniqueRoles.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            {filteredInterviews.length > 0 ? (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>ATS Score</TableHead>
                      <TableHead>Flags</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInterviews
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .map(interview => (
                        <TableRow key={interview.id}>
                          <TableCell className="font-medium">
                            {interview.userEmail || 'Guest User'}
                          </TableCell>
                          <TableCell>{interview.roleName}</TableCell>
                          <TableCell>{formatDate(interview.date)}</TableCell>
                          <TableCell>{getStatusBadge(interview)}</TableCell>
                          <TableCell>
                            {interview.completed && interview.score && !interview.aborted
                              ? `${interview.score.toFixed(1)}/10`
                              : '-'}
                          </TableCell>
                          <TableCell>
                            {interview.resume ? (
                              <div className="flex items-center gap-2">
                                <Badge 
                                  variant={interview.resume.atsScore >= 80 ? "default" : interview.resume.atsScore >= 60 ? "secondary" : "destructive"}
                                  className="text-xs"
                                >
                                  {interview.resume.atsScore}%
                                </Badge>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              {getAIBadge(interview)}
                              {getMessageBadge(interview)}
                              {interview.abortReason && (
                                <Badge variant="outline" className="bg-red-50 text-red-800 text-xs">
                                  {interview.abortReason.substring(0, 25)}...
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {interview.completed && !interview.aborted && !interview.messageGenerated && interview.score && interview.score >= 4 && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex items-center"
                                onClick={() => handleSendSelectionEmail(interview.id)}
                                disabled={processingEmail === interview.id || isLoading}
                              >
                                <Mail className="mr-1 h-4 w-4" />
                                {processingEmail === interview.id ? 'Sending...' : 'Generate Message'}
                              </Button>
                            )}
                            {interview.messageGenerated && (
                              <Badge variant="outline" className="bg-green-100 text-green-800">
                                Message Generated
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="py-12 text-center">
                <CheckCheck className="h-12 w-12 mx-auto text-muted-foreground opacity-50 mb-4" />
                <h3 className="text-lg font-medium mb-2">No Interviews Found</h3>
                <p className="text-muted-foreground">
                  No interviews matching your current filters
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default AdminDashboard;
