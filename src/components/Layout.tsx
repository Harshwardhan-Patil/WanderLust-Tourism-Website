import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { Compass, Heart, PlusCircle, User as UserIcon, LogOut, Home, MapPin } from "lucide-react";
import { motion } from "framer-motion";

export const Layout = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <motion.nav 
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="bg-background/95 backdrop-blur-sm border-b sticky top-0 z-50 shadow-sm"
      >
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 group">
              <Compass className="h-8 w-8 text-primary group-hover:rotate-180 transition-transform duration-500" />
              <span className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent">
                WanderLust
              </span>
            </Link>

            <div className="flex items-center gap-6">
              <Link to="/" className={`flex items-center gap-2 hover:text-primary transition-colors ${location.pathname === '/' ? 'text-primary' : ''}`}>
                <Home className="h-4 w-4" />
                <span className="hidden sm:inline">Home</span>
              </Link>
              <Link to="/destinations" className={`flex items-center gap-2 hover:text-primary transition-colors ${location.pathname === '/destinations' ? 'text-primary' : ''}`}>
                <MapPin className="h-4 w-4" />
                <span className="hidden sm:inline">Destinations</span>
              </Link>
              
              {user ? (
                <>
                  <Link to="/wishlist" className={`flex items-center gap-2 hover:text-primary transition-colors ${location.pathname === '/wishlist' ? 'text-primary' : ''}`}>
                    <Heart className="h-4 w-4" />
                    <span className="hidden sm:inline">Wishlist</span>
                  </Link>
                  <Link to="/create" className={`flex items-center gap-2 hover:text-secondary transition-colors ${location.pathname === '/create' ? 'text-secondary' : ''}`}>
                    <PlusCircle className="h-4 w-4" />
                    <span className="hidden sm:inline">Add Destination</span>
                  </Link>
                  <Link to="/profile">
                    <Button variant="ghost" size="icon">
                      <UserIcon className="h-5 w-5" />
                    </Button>
                  </Link>
                  <Button variant="ghost" size="icon" onClick={handleLogout}>
                    <LogOut className="h-5 w-5" />
                  </Button>
                </>
              ) : (
                <Link to="/auth">
                  <Button variant="hero" size="sm">Sign In</Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </motion.nav>

      <main className="flex-1">
        {children}
      </main>

      <footer className="bg-muted py-8 mt-auto">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>&copy; 2025 WanderLust. Explore the world with us.</p>
        </div>
      </footer>
    </div>
  );
};