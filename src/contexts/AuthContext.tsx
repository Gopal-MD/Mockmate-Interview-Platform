
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, LoginCredentials, AuthContextType } from '@/types/auth';
import { useToast } from '@/components/ui/use-toast';

// Mock user data - in a real app this would come from a database
const ADMIN_EMAIL = 'admin@mockmate.com';
const ADMIN_PASSWORD = 'admin123'; // In a real app, NEVER hardcode passwords

// Sample regular user for demo purposes
const DEMO_USERS = [
  { email: 'user@example.com', password: 'password123' }
];

// Get users from localStorage or use default demo users
const getUsersFromStorage = () => {
  const stored = localStorage.getItem('mockmate-users');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (error) {
      console.error('Failed to parse stored users:', error);
    }
  }
  return DEMO_USERS;
};

// Save users to localStorage
const saveUsersToStorage = (users) => {
  localStorage.setItem('mockmate-users', JSON.stringify(users));
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState(getUsersFromStorage());
  const { toast } = useToast();
  
  // Check for existing session on load
  useEffect(() => {
    const storedUser = localStorage.getItem('mockmate-user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error('Failed to parse stored user:', error);
        localStorage.removeItem('mockmate-user');
      }
    }
  }, []);

  // Save users whenever they change
  useEffect(() => {
    saveUsersToStorage(users);
  }, [users]);

  const login = async (credentials: LoginCredentials): Promise<User> => {
    // Admin login handling
    if (credentials.email === ADMIN_EMAIL && credentials.password === ADMIN_PASSWORD) {
      const adminUser: User = {
        id: 'admin-1',
        email: ADMIN_EMAIL,
        isAdmin: true,
        name: 'Admin User'
      };
      
      setUser(adminUser);
      localStorage.setItem('mockmate-user', JSON.stringify(adminUser));
      toast({
        title: "Welcome, Admin!",
        description: "You have successfully logged in as an administrator.",
      });
      
      return adminUser;
    } 
    
    // Regular user login
    const matchedUser = users.find(
      u => u.email === credentials.email && u.password === credentials.password
    );
    
    if (matchedUser) {
      const regularUser: User = {
        id: `user-${Date.now()}`,
        email: credentials.email,
        isAdmin: false,
        name: credentials.email.split('@')[0]
      };
      
      setUser(regularUser);
      localStorage.setItem('mockmate-user', JSON.stringify(regularUser));
      toast({
        title: "Welcome!",
        description: "You have successfully logged in.",
      });
      
      return regularUser;
    }
    
    // If no user matches both email and password
    throw new Error('Invalid email or password. Please try again.');
  };

const signup = async (credentials: LoginCredentials): Promise<User> => {
    // Check if email already exists in current users array
    const emailExists = users.some(u => u.email === credentials.email);
    if (emailExists) {
      throw new Error('Email already in use. Please try a different email or login.');
    }
    
    // Also check if admin email is being used
    if (credentials.email === ADMIN_EMAIL) {
      throw new Error('This email is reserved for admin access.');
    }
    
    // Create new user
    const newUser = {
      email: credentials.email,
      password: credentials.password
    };
    
    // Add user to the users array
    setUsers(prevUsers => [...prevUsers, newUser]);
    
    // Log the user in
    const userObj: User = {
      id: `user-${Date.now()}`,
      email: credentials.email,
      isAdmin: false,
      name: credentials.email.split('@')[0]
    };
    
    setUser(userObj);
    localStorage.setItem('mockmate-user', JSON.stringify(userObj));
    
    toast({
      title: "Account created!",
      description: "You have successfully signed up and logged in.",
    });
    
    return userObj;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('mockmate-user');
    toast({
      title: "Logged out",
      description: "You have been successfully logged out.",
    });
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated: !!user,
      isAdmin: user?.isAdmin || false,
      login, 
      signup,
      logout 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
