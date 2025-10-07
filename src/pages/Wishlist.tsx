import { Layout } from "@/components/Layout";
import { DestinationCard } from "@/components/DestinationCard";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Loader2, Heart } from "lucide-react";
import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const Wishlist = () => {
  const [user, setUser] = useState<User | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        toast.error("Please sign in to view your wishlist");
        navigate("/auth");
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const { data: wishlistDestinations, isLoading } = useQuery({
    queryKey: ['wishlist-destinations', user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('wishlists')
        .select('destination_id, destinations(*)')
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data.map(w => w.destinations);
    },
  });

  const removeFromWishlistMutation = useMutation({
    mutationFn: async (destinationId: string) => {
      if (!user) throw new Error("Must be logged in");

      const { error } = await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', user.id)
        .eq('destination_id', destinationId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist-destinations'] });
      toast.success("Removed from wishlist");
    },
  });

  if (!user) return null;

  return (
    <Layout>
      <motion.section 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="py-16 container mx-auto px-4"
      >
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
            <Heart className="h-8 w-8 text-primary fill-primary" />
          </div>
          <h1 className="text-5xl font-bold mb-4">My Wishlist</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Your collection of dream destinations
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : wishlistDestinations && wishlistDestinations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {wishlistDestinations.map((destination: any, index: number) => (
              <motion.div
                key={destination.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <DestinationCard
                  id={destination.id}
                  title={destination.title}
                  description={destination.description}
                  location={destination.location_text}
                  tags={destination.tags || []}
                  imageUrl={destination.cover_image_url || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4'}
                  isInWishlist={true}
                  onWishlistToggle={(id) => removeFromWishlistMutation.mutate(id)}
                />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <Heart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-xl text-muted-foreground mb-4">Your wishlist is empty</p>
            <p className="text-muted-foreground">Start exploring and add destinations to your wishlist!</p>
          </div>
        )}
      </motion.section>
    </Layout>
  );
};

export default Wishlist;