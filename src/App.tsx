
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { InterviewProvider } from "@/contexts/InterviewContext";
import { AuthProvider } from "@/contexts/AuthContext";
import AuthGuard from "@/components/AuthGuard";

import Home from "./pages/Home";
import Login from "./pages/Login";
import UserHome from "./pages/UserHome";
import Interview from "./pages/Interview";
import Summary from "./pages/Summary";
import History from "./pages/History";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <InterviewProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              
              {/* Protected routes */}
              <Route 
                path="/home" 
                element={
                  <AuthGuard>
                    <UserHome />
                  </AuthGuard>
                } 
              />
              <Route 
                path="/interview" 
                element={
                  <AuthGuard>
                    <Interview />
                  </AuthGuard>
                } 
              />
              <Route 
                path="/summary" 
                element={
                  <AuthGuard>
                    <Summary />
                  </AuthGuard>
                } 
              />
              <Route 
                path="/history" 
                element={
                  <AuthGuard>
                    <History />
                  </AuthGuard>
                } 
              />
              
              {/* Admin routes */}
              <Route 
                path="/admin" 
                element={
                  <AuthGuard requireAdmin={true}>
                    <AdminDashboard />
                  </AuthGuard>
                } 
              />
              
              {/* Fallbacks */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </InterviewProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
