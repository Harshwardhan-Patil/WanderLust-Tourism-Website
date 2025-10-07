import { Layout } from "@/components/Layout";
import { DestinationCard } from "@/components/DestinationCard";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { toast } from "sonner";

const Destinations = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const { data: destinations, isLoading } = useQuery({
    queryKey: ['all-destinations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('destinations')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const { data: wishlist } = useQuery({
    queryKey: ['wishlist', user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('wishlists')
        .select('destination_id')
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data.map(w => w.destination_id);
    },
  });

  const toggleWishlistMutation = useMutation({
    mutationFn: async (destinationId: string) => {
      if (!user) throw new Error("Must be logged in");

      const isInWishlist = wishlist?.includes(destinationId);

      if (isInWishlist) {
        const { error } = await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('destination_id', destinationId);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('wishlists')
          .insert({ user_id: user.id, destination_id: destinationId });
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success("Wishlist updated!");
    },
    onError: (error: Error) => {
      if (error.message === "Must be logged in") {
        toast.error("Please sign in to add to wishlist");
      } else {
        toast.error("Failed to update wishlist");
      }
    },
  });

  const filteredDestinations = destinations?.filter(dest =>
    dest.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    dest.location_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    dest.tags?.some((tag: string) => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <Layout>
      <motion.section 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="py-16 container mx-auto px-4"
      >
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4">All Destinations</h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Discover amazing places around the world
          </p>

          <div className="max-w-xl mx-auto relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
            <Input
              type="text"
              placeholder="Search destinations, locations, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 py-6 text-lg"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredDestinations && filteredDestinations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredDestinations.map((destination, index) => (
              <motion.div
                key={destination.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <DestinationCard
                  id={destination.id}
                  title={destination.title}
                  description={destination.description}
                  location={destination.location_text}
                  tags={destination.tags || []}
                  imageUrl={destination.cover_image_url || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4'}
                  isInWishlist={wishlist?.includes(destination.id)}
                  onWishlistToggle={(id) => toggleWishlistMutation.mutate(id)}
                />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-xl text-muted-foreground">
              {searchQuery ? `No destinations found for "${searchQuery}"` : "No destinations yet. Be the first to add one!"}
            </p>
          </div>
        )}
      </motion.section>
    </Layout>
  );
};

export default Destinations;