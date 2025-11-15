import { useState } from "react";
import { getOpenRoles } from "@/utils/roleManagement";
import { useInterview } from "@/contexts/InterviewContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ResumeUpload } from "@/components/ResumeUpload";
import { ResumeData } from "@/types";
import { 
  Code, 
  BarChart, 
  Layout, 
  Brain, 
  Package, 
  Cloud, 
  Shield, 
  TrendingUp, 
  Users, 
  Megaphone 
} from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";

const RoleSelector = () => {
  const { startInterview, isLoading } = useInterview();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [showResumeUpload, setShowResumeUpload] = useState(false);
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);
  
  // Get only the roles that are currently open
  const openRoles = getOpenRoles();
  
  const handleRoleSelect = (roleId: string) => {
    setSelectedRole(roleId);
    setShowResumeUpload(true);
  };

  const handleResumeProcessed = async (resume: ResumeData) => {
    setResumeData(resume);
    if (selectedRole && resume.atsScore >= 60) {
      // Store resume in session storage to be picked up by interview
      sessionStorage.setItem('pendingResume', JSON.stringify(resume));
      await startInterview(selectedRole);
      navigate("/interview");
    }
  };

  const handleSkipResume = async () => {
    if (selectedRole) {
      sessionStorage.removeItem('pendingResume');
      await startInterview(selectedRole);
      navigate("/interview");
    }
  };
  
  // Map of icon names to components
  const iconMap: Record<string, React.ReactNode> = {
    code: <Code className="h-8 w-8 text-mockmate-primary" />,
    "bar-chart": <BarChart className="h-8 w-8 text-mockmate-primary" />,
    layout: <Layout className="h-8 w-8 text-mockmate-primary" />,
    brain: <Brain className="h-8 w-8 text-mockmate-primary" />,
    package: <Package className="h-8 w-8 text-mockmate-primary" />,
    cloud: <Cloud className="h-8 w-8 text-mockmate-primary" />,
    shield: <Shield className="h-8 w-8 text-mockmate-primary" />,
    "trending-up": <TrendingUp className="h-8 w-8 text-mockmate-primary" />,
    users: <Users className="h-8 w-8 text-mockmate-primary" />,
    megaphone: <Megaphone className="h-8 w-8 text-mockmate-primary" />
  };
  
  // Animation variants for cards
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  
  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };
  
  if (showResumeUpload && selectedRole) {
    const role = openRoles.find(r => r.id === selectedRole);
    
    return (
      <div className="container max-w-4xl mx-auto px-4 py-12">
        <div className="mb-6 text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">
            {role?.title} Interview
          </h2>
          <p className="text-muted-foreground">
            Upload your resume for ATS analysis or skip to start the interview
          </p>
        </div>
        
        <ResumeUpload 
          roleId={selectedRole} 
          onResumeProcessed={handleResumeProcessed}
          minimumScore={60}
        />
        
        <div className="mt-6 text-center">
          <Button 
            variant="outline" 
            onClick={handleSkipResume}
          >
            Skip Resume Upload & Start Interview
          </Button>
        </div>
        
        <div className="mt-4 text-center">
          <Button 
            variant="ghost" 
            onClick={() => {
              setShowResumeUpload(false);
              setSelectedRole(null);
            }}
          >
            ← Back to Role Selection
          </Button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container max-w-6xl mx-auto px-4 py-12">
      <h2 className="text-2xl md:text-3xl font-bold text-center mb-6">Choose an Interview Role</h2>
      <p className="text-muted-foreground text-center mb-8 max-w-2xl mx-auto">
        Select the job role you want to practice interviewing for. We'll generate role-specific questions to help you prepare.
      </p>
      
      <motion.div 
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
        variants={container}
        initial="hidden"
        animate="show"
      >
        {openRoles.length > 0 ? (
          openRoles.map((role) => (
            <motion.div 
              key={role.id}
              variants={item}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
            >
              <Card 
                className="job-role-card h-full hover:shadow-md transition-all cursor-pointer border-2 hover:border-mockmate-primary"
                onClick={() => handleRoleSelect(role.id)}
              >
                <CardHeader className="pb-3">
                  <div className="w-16 h-16 bg-mockmate-light rounded-full flex items-center justify-center mb-4 mx-auto">
                    {iconMap[role.icon] || <Package className="h-8 w-8 text-mockmate-primary" />}
                  </div>
                  <CardTitle className="text-center text-lg">{role.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  <CardDescription className="min-h-[60px] flex items-center justify-center">
                    {role.description}
                  </CardDescription>
                </CardContent>
                <CardFooter className="pt-0 justify-center">
                  <Button variant="ghost" size="sm" className="text-mockmate-primary">
                    Select Role
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full text-center py-12">
            <div className="text-muted-foreground">
              <h3 className="text-xl font-semibold mb-2">No Interview Roles Available</h3>
              <p>Please contact the administrator to open interview roles.</p>
            </div>
          </div>
        )}
      </motion.div>
      
      <div className="mt-12 text-center">
        <Button 
          variant="outline" 
          size="lg" 
          disabled={isLoading}
          onClick={() => navigate("/history")}
        >
          View Interview History
        </Button>
      </div>
    </div>
  );
};

export default RoleSelector;
