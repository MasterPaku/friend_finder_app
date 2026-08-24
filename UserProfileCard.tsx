import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Heart, MessageCircle, Star } from "lucide-react";

interface UserProfileCardProps {
  id: string;
  user: {
    name: string;
    avatar?: string;
    age: number;
    year: string;
    major: string;
    bio: string;
    interests: string[];
    rating: number;
    activities: number;
  };
  onLike: (id: string) => void;
  onMessage: (id: string) => void;
}

export function UserProfileCard({ id, user, onLike, onMessage }: UserProfileCardProps) {
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <Card className="p-6 hover:shadow-md transition-shadow max-w-sm">
      <div className="text-center mb-4">
        <Avatar className="h-20 w-20 mx-auto mb-3">
          <AvatarImage src={user.avatar} alt={user.name} />
          <AvatarFallback className="text-lg">{getInitials(user.name)}</AvatarFallback>
        </Avatar>
        <h3 className="font-medium">{user.name}, {user.age}</h3>
        <p className="text-sm text-muted-foreground">{user.year} • {user.major}</p>
        <div className="flex items-center justify-center space-x-1 mt-1">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span className="text-sm">{user.rating}</span>
          <span className="text-sm text-muted-foreground">({user.activities} activities)</span>
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm text-center">{user.bio}</p>
        
        <div>
          <p className="text-sm text-muted-foreground mb-2">Interests:</p>
          <div className="flex flex-wrap gap-1">
            {user.interests.map((interest, index) => (
              <Badge key={index} variant="outline" className="text-xs">
                {interest}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex space-x-2 pt-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => onLike(id)}
            className="flex-1 flex items-center justify-center space-x-1"
          >
            <Heart className="h-4 w-4" />
            <span>Like</span>
          </Button>
          <Button 
            size="sm" 
            onClick={() => onMessage(id)}
            className="flex-1 flex items-center justify-center space-x-1"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Message</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}