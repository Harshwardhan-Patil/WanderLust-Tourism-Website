import { motion } from "framer-motion";
import { Card, CardContent, CardFooter } from "./ui/card";
import { Badge } from "./ui/badge";
import { MapPin, Heart } from "lucide-react";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";
import { useState } from "react";

interface DestinationCardProps {
  id: string;
  title: string;
  description: string;
  location: string;
  tags: string[];
  imageUrl: string;
  isInWishlist?: boolean;
  onWishlistToggle?: (id: string) => void;
}

export const DestinationCard = ({ 
  id, 
  title, 
  description, 
  location, 
  tags, 
  imageUrl,
  isInWishlist = false,
  onWishlistToggle
}: DestinationCardProps) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
    >
      <Card className="overflow-hidden h-full shadow-lg hover:shadow-xl transition-shadow">
        <Link to={`/destination/${id}`}>
          <div className="relative h-48 overflow-hidden">
            <motion.img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover"
              animate={{ scale: isHovered ? 1.1 : 1 }}
              transition={{ duration: 0.6 }}
            />
            <div className="absolute inset-0 bg-gradient-card" />
            {onWishlistToggle && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 bg-white/80 hover:bg-white"
                onClick={(e) => {
                  e.preventDefault();
                  onWishlistToggle(id);
                }}
              >
                <Heart className={`h-5 w-5 ${isInWishlist ? 'fill-red-500 text-red-500' : ''}`} />
              </Button>
            )}
          </div>
        </Link>
        
        <CardContent className="p-4">
          <Link to={`/destination/${id}`}>
            <h3 className="text-xl font-bold mb-2 hover:text-primary transition-colors">
              {title}
            </h3>
          </Link>
          <div className="flex items-center gap-1 text-muted-foreground mb-3">
            <MapPin className="h-4 w-4" />
            <span className="text-sm">{location}</span>
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {description}
          </p>
          <div className="flex flex-wrap gap-2">
            {tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};