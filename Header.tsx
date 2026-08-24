import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { Bell, MessageSquare, Settings, Users, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface HeaderProps {
  user: {
    name: string;
    avatar?: string;
  };
  notifications: number;
  messages: number;
  onProfileClick: () => void;
  onNotificationsClick: () => void;
  onMessagesClick: () => void;
}

export function Header({ user, notifications, messages, onProfileClick, onNotificationsClick, onMessagesClick }: HeaderProps) {
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <motion.header 
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="bg-white/95 backdrop-blur-md border-b border-gray-200/50 px-6 py-4 sticky top-0 z-50"
    >
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <motion.div 
          className="flex items-center space-x-3"
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.2 }}
        >
          <div className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] p-2 rounded-xl">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] bg-clip-text text-transparent">
              Friend Finder
            </h1>
            <p className="text-sm text-gray-600">Match with your campus crew</p>
          </div>
        </motion.div>

        <nav className="hidden md:flex items-center space-x-2">
          <Button 
            variant="ghost" 
            className="text-sm font-medium hover:bg-gradient-to-r hover:from-[#6366f1]/10 hover:to-[#8b5cf6]/10 rounded-xl transition-all duration-200"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            Discover
          </Button>
          <Button 
            variant="ghost" 
            className="text-sm font-medium hover:bg-gradient-to-r hover:from-[#6366f1]/10 hover:to-[#8b5cf6]/10 rounded-xl transition-all duration-200"
          >
            My Activities
          </Button>
          <Button 
            variant="ghost" 
            className="text-sm font-medium hover:bg-gradient-to-r hover:from-[#6366f1]/10 hover:to-[#8b5cf6]/10 rounded-xl transition-all duration-200"
          >
            Friends
          </Button>
        </nav>

        <div className="flex items-center space-x-2">
          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onNotificationsClick}
              className="relative p-2 rounded-xl hover:bg-gray-100 transition-colors duration-200"
            >
              <Bell className="h-5 w-5 text-gray-600" />
              {notifications > 0 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1"
                >
                  <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-[#ff6b6b] hover:bg-[#ff6b6b] animate-pulse-custom">
                    {notifications}
                  </Badge>
                </motion.div>
              )}
            </Button>
          </motion.div>
          
          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onMessagesClick}
              className="relative p-2 rounded-xl hover:bg-gray-100 transition-colors duration-200"
            >
              <MessageSquare className="h-5 w-5 text-gray-600" />
              {messages > 0 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1"
                >
                  <Badge className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-[#0891b2] hover:bg-[#0891b2] animate-pulse-custom">
                    {messages}
                  </Badge>
                </motion.div>
              )}
            </Button>
          </motion.div>

          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
            <Button 
              variant="ghost" 
              size="sm"
              className="p-2 rounded-xl hover:bg-gray-100 transition-colors duration-200"
            >
              <Settings className="h-5 w-5 text-gray-600" />
            </Button>
          </motion.div>

          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button 
              variant="ghost" 
              onClick={onProfileClick} 
              className="p-1 rounded-xl hover:bg-gray-100 transition-all duration-200"
            >
              <Avatar className="h-8 w-8 ring-2 ring-transparent hover:ring-[#6366f1]/30 transition-all duration-200">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white">
                  {getInitials(user.name)}
                </AvatarFallback>
              </Avatar>
            </Button>
          </motion.div>
        </div>
      </div>
    </motion.header>
  );
}