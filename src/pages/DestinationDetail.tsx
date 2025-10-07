import { Layout } from "@/components/Layout";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Loader2, MapPin, Heart, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DestinationDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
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

  const { data: destination, isLoading } = useQuery({
    queryKey: ['destination', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('destinations')
        .select('*, profiles(full_name)')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data;
    },
  });

  const { data: images } = useQuery({
    queryKey: ['destination-images', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('destination_images')
        .select('*')
        .eq('destination_id', id)
        .order('display_order');
      
      if (error) throw error;
      return data;
    },
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*, profiles(full_name)')
        .eq('destination_id', id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const { data: isInWishlist } = useQuery({
    queryKey: ['wishlist-check', id, user?.id],
    enabled: !!user && !!id,
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('wishlists')
        .select('id')
        .eq('user_id', user.id)
        .eq('destination_id', id)
        .maybeSingle();
      
      if (error) throw error;
      return !!data;
    },
  });

  const toggleWishlistMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Must be logged in");

      if (isInWishlist) {
        const { error } = await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('destination_id', id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('wishlists')
          .insert({ user_id: user.id, destination_id: id });
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist-check'] });
      toast.success(isInWishlist ? "Removed from wishlist" : "Added to wishlist!");
    },
  });

  const addReviewMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Must be logged in");

      const { error } = await supabase
        .from('reviews')
        .insert({
          destination_id: id,
          user_id: user.id,
          rating: parseInt(rating),
          comment,
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      setComment("");
      setRating("5");
      toast.success("Review added!");
    },
  });

  const deleteDestinationMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('destinations')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Destination deleted");
      navigate("/destinations");
    },
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!destination) {
    return (
      <Layout>
        <div className="text-center py-20">
          <p className="text-xl text-muted-foreground">Destination not found</p>
        </div>
      </Layout>
    );
  }

  const averageRating = reviews && reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="container mx-auto px-4 py-8"
      >
        <div className="relative h-96 rounded-xl overflow-hidden mb-8">
          <img
            src={destination.cover_image_url || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4'}
            alt={destination.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8">
            <h1 className="text-5xl font-bold text-white mb-2">{destination.title}</h1>
            <div className="flex items-center gap-2 text-white">
              <MapPin className="h-5 w-5" />
              <span className="text-xl">{destination.location_text}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold">About</h2>
                  {user && user.id === destination.created_by && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteDestinationMutation.mutate()}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  )}
                </div>
                <p className="text-muted-foreground leading-relaxed">{destination.description}</p>
                <div className="flex flex-wrap gap-2 mt-4">
                  {destination.tags?.map((tag: string) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {images && images.length > 0 && (
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-2xl font-bold mb-4">Gallery</h2>
                  <div className="grid grid-cols-2 gap-4">
                    {images.map((image) => (
                      <motion.div
                        key={image.id}
                        whileHover={{ scale: 1.05 }}
                        className="aspect-video rounded-lg overflow-hidden"
                      >
                        <img
                          src={image.image_url}
                          alt="Destination"
                          className="w-full h-full object-cover"
                        />
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardContent className="p-6">
                <h2 className="text-2xl font-bold mb-4">
                  Reviews {averageRating && `(${averageRating} ⭐)`}
                </h2>

                {user && (
                  <div className="mb-6 p-4 bg-muted rounded-lg">
                    <h3 className="font-semibold mb-3">Add Your Review</h3>
                    <div className="space-y-3">
                      <Select value={rating} onValueChange={setRating}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select rating" />
                        </SelectTrigger>
                        <SelectContent>
                          {[5, 4, 3, 2, 1].map((r) => (
                            <SelectItem key={r} value={r.toString()}>
                              {r} Stars
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Textarea
                        placeholder="Share your experience..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={3}
                      />
                      <Button onClick={() => addReviewMutation.mutate()}>
                        Submit Review
                      </Button>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {reviews && reviews.length > 0 ? (
                    reviews.map((review) => (
                      <div key={review.id} className="border-b pb-4 last:border-0">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold">{review.profiles?.full_name || 'Anonymous'}</span>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: review.rating }).map((_, i) => (
                              <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            ))}
                          </div>
                        </div>
                        <p className="text-muted-foreground">{review.comment}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-muted-foreground">No reviews yet. Be the first!</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <Button
                  variant={isInWishlist ? "outline" : "hero"}
                  className="w-full"
                  onClick={() => toggleWishlistMutation.mutate()}
                  disabled={!user}
                >
                  <Heart className={`h-5 w-5 mr-2 ${isInWishlist ? 'fill-red-500 text-red-500' : ''}`} />
                  {isInWishlist ? "In Wishlist" : "Add to Wishlist"}
                </Button>
                {!user && (
                  <p className="text-xs text-muted-foreground text-center mt-2">
                    Sign in to add to wishlist
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-2">Map Location</h3>
                <div className="aspect-square bg-muted rounded-lg flex items-center justify-center">
                  <MapPin className="h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground ml-2">Map placeholder</p>
                </div>
                {destination.lat && destination.lng && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Coordinates: {destination.lat}, {destination.lng}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </motion.div>
    </Layout>
  );
};

export default DestinationDetail;