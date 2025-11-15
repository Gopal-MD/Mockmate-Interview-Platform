
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { 
  Clock, 
  LogOut, 
  Home, 
  User, 
  History as HistoryIcon,
  ShieldCheck
} from "lucide-react";

const Navbar = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, logout } = useAuth();
  
  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  
  return (
    <header className="bg-white shadow-sm border-b">
      <div className="container flex items-center justify-between h-16 px-4 md:px-6">
        <div 
          className="flex items-center gap-2 cursor-pointer" 
          onClick={() => navigate(isAuthenticated ? "/home" : "/")}
        >
          <Clock className="h-6 w-6 text-mockmate-primary" />
          <h1 className="text-xl font-bold text-mockmate-secondary">
            Mock<span className="text-mockmate-primary">Mate</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate("/home")}
              >
                <Home className="h-4 w-4 mr-2" />
                Home
              </Button>
              
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate("/")}
              >
                New Interview
              </Button>
              
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate("/history")}
              >
                <HistoryIcon className="h-4 w-4 mr-2" />
                History
              </Button>
              
              {isAdmin && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => navigate("/admin")}
                >
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  Admin
                </Button>
              )}
              
              <Button 
                variant="ghost" 
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button 
                variant="ghost" 
                onClick={() => navigate("/")}
              >
                Home
              </Button>
              
              <Button 
                variant="default" 
                onClick={() => navigate("/login")}
              >
                <User className="h-4 w-4 mr-2" />
                Login
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
