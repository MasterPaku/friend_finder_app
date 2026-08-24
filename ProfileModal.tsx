import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Camera, X } from "lucide-react";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    id: string;
    name: string;
    avatar?: string;
    age: number;
    year: string;
    major: string;
    bio: string;
    interests: string[];
  };
  onSave: (updatedUser: any) => void;
}

export function ProfileModal({ isOpen, onClose, user, onSave }: ProfileModalProps) {
  const [editedUser, setEditedUser] = useState(user);
  const [newInterest, setNewInterest] = useState("");

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const handleSave = () => {
    onSave(editedUser);
    onClose();
  };

  const addInterest = () => {
    if (newInterest.trim() && !editedUser.interests.includes(newInterest.trim())) {
      setEditedUser({
        ...editedUser,
        interests: [...editedUser.interests, newInterest.trim()]
      });
      setNewInterest("");
    }
  };

  const removeInterest = (interest: string) => {
    setEditedUser({
      ...editedUser,
      interests: editedUser.interests.filter(i => i !== interest)
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription>
            Update your profile information and interests to help others find you for activities.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Avatar */}
          <div className="flex flex-col items-center space-y-2">
            <div className="relative">
              <Avatar className="h-20 w-20">
                <AvatarImage src={editedUser.avatar} alt={editedUser.name} />
                <AvatarFallback className="text-lg">{getInitials(editedUser.name)}</AvatarFallback>
              </Avatar>
              <Button 
                size="sm" 
                variant="outline" 
                className="absolute -bottom-2 -right-2 rounded-full h-8 w-8 p-0"
              >
                <Camera className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-muted-foreground">Name</label>
              <Input
                value={editedUser.name}
                onChange={(e) => setEditedUser({...editedUser, name: e.target.value})}
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Age</label>
              <Input
                type="number"
                value={editedUser.age}
                onChange={(e) => setEditedUser({...editedUser, age: parseInt(e.target.value)})}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-muted-foreground">Year</label>
              <Input
                value={editedUser.year}
                onChange={(e) => setEditedUser({...editedUser, year: e.target.value})}
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Major</label>
              <Input
                value={editedUser.major}
                onChange={(e) => setEditedUser({...editedUser, major: e.target.value})}
              />
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="text-sm text-muted-foreground">Bio</label>
            <Textarea
              value={editedUser.bio}
              onChange={(e) => setEditedUser({...editedUser, bio: e.target.value})}
              placeholder="Tell others about yourself..."
              rows={3}
            />
          </div>

          {/* Interests */}
          <div>
            <label className="text-sm text-muted-foreground">Interests</label>
            <div className="flex space-x-2 mb-2">
              <Input
                placeholder="Add an interest..."
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addInterest()}
                className="flex-1"
              />
              <Button onClick={addInterest} size="sm">
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {editedUser.interests.map((interest, index) => (
                <Badge key={index} variant="secondary" className="flex items-center space-x-1">
                  <span>{interest}</span>
                  <button
                    onClick={() => removeInterest(interest)}
                    className="ml-1 hover:bg-destructive/20 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}