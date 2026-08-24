import { useState } from "react";
import { Header } from "./components/Header";
import { FilterBar } from "./components/FilterBar";
import { ActivityCard } from "./components/ActivityCard";
import { UserProfileCard } from "./components/UserProfileCard";
import { ChatInterface } from "./components/ChatInterface";
import { ProfileModal } from "./components/ProfileModal";
import { OnboardingScreen } from "./components/OnboardingScreen";
import { CreateActivityModal } from "./components/CreateActivityModal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Button } from "./components/ui/button";
import { Plus, Zap, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";

// Mock data
const mockCurrentUser = {
  id: "current-user",
  name: "Alex Johnson",
  avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=faces",
  age: 20,
  year: "Junior",
  major: "Computer Science",
  bio: "Love playing basketball and coding. Always down for a good study session or pickup game!",
  interests: ["Basketball", "Programming", "Gaming", "Study Groups", "Coffee"]
};

const mockActivities = [
  {
    id: "1",
    user: {
      name: "Sarah Chen",
      avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b1e5?w=150&h=150&fit=crop&crop=faces",
      year: "Sophomore",
      major: "Biology"
    },
    activity: {
      title: "Basketball Pickup Game",
      type: "Sports",
      description: "Looking for 3 more players for a casual game at the rec center. All skill levels welcome!",
      location: "Campus Rec Center",
      time: "Today, 7:00 PM",
      maxParticipants: 6,
      currentParticipants: 3
    }
  },
  {
    id: "2",
    user: {
      name: "Mike Rodriguez",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=faces",
      year: "Senior",
      major: "Business"
    },
    activity: {
      title: "Calculus Study Group",
      type: "Study",
      description: "Weekly study group for Calc II. We meet every Tuesday and work through problem sets together.",
      location: "Library Room 204",
      time: "Tuesday, 6:00 PM",
      maxParticipants: 8,
      currentParticipants: 5
    }
  },
  {
    id: "3",
    user: {
      name: "Emma Wilson",
      avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=faces",
      year: "Junior",
      major: "Psychology"
    },
    activity: {
      title: "Board Game Night",
      type: "Social",
      description: "Weekly game night in the dorm common room. Bring your favorite games or try something new!",
      location: "West Hall Common Room",
      time: "Friday, 8:00 PM",
      maxParticipants: 10,
      currentParticipants: 4
    }
  }
];

const mockUsers = [
  {
    id: "user1",
    user: {
      name: "Jessica Kim",
      avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=faces",
      age: 19,
      year: "Sophomore",
      major: "Engineering",
      bio: "Tennis player looking for hitting partners and study buddies for engineering classes.",
      interests: ["Tennis", "Engineering", "Hiking", "Photography"],
      rating: 4.8,
      activities: 12
    }
  },
  {
    id: "user2",
    user: {
      name: "David Park",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=faces",
      age: 21,
      year: "Senior",
      major: "Literature",
      bio: "Bookworm and coffee enthusiast. Love discussing literature and exploring new cafes around campus.",
      interests: ["Reading", "Writing", "Coffee", "Philosophy", "Art"],
      rating: 4.6,
      activities: 8
    }
  }
];

const mockMessages = [
  {
    id: "1",
    senderId: "user1",
    senderName: "Jessica Kim",
    content: "Hey! Are you free to play some tennis this weekend?",
    timestamp: "10:30 AM",
    isOwn: false
  },
  {
    id: "2",
    senderId: "current-user",
    senderName: "Alex Johnson",
    content: "Sure! I'd love to. What time works for you?",
    timestamp: "10:32 AM",
    isOwn: true
  },
  {
    id: "3",
    senderId: "user1",
    senderName: "Jessica Kim",
    content: "How about Saturday at 2 PM at the tennis courts?",
    timestamp: "10:35 AM",
    isOwn: false
  }
];

export default function App() {
  const [isOnboarded, setIsOnboarded] = useState(false); // Change to false for onboarding
  const [activeTab, setActiveTab] = useState("activities");
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [createActivityOpen, setCreateActivityOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(mockCurrentUser);
  const [chatRecipient, setChatRecipient] = useState<any>(null);
  const [messages, setMessages] = useState(mockMessages);
  const [activities, setActivities] = useState(mockActivities);

  const handleOnboardingComplete = (userData: any) => {
    setCurrentUser({
      ...userData,
      id: "current-user",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=faces"
    });
    setIsOnboarded(true);
    toast("Welcome to Friend Finder!", {
      description: "Let's help you find your perfect activity partners! 🎉"
    });
  };

  const handleConnect = (id: string) => {
    toast("Join request sent! 🚀", {
      description: "They'll be notified of your interest to join."
    });
  };

  const handleLike = (id: string) => {
    toast("Like sent! 💙", {
      description: "They'll know you're interested in connecting."
    });
  };

  const handleMessage = (id: string) => {
    const user = mockUsers.find(u => u.id === id);
    if (user) {
      setChatRecipient({
        id: user.id,
        name: user.user.name,
        avatar: user.user.avatar
      });
      setChatOpen(true);
    }
  };

  const handleSendMessage = (content: string) => {
    const newMessage = {
      id: Date.now().toString(),
      senderId: currentUser.id,
      senderName: currentUser.name,
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isOwn: true
    };
    setMessages([...messages, newMessage]);
  };

  const handleProfileSave = (updatedUser: any) => {
    setCurrentUser(updatedUser);
    toast("Profile updated successfully! ✨");
  };

  const handleCreateActivity = (activityData: any) => {
    const newActivity = {
      id: Date.now().toString(),
      user: {
        name: currentUser.name,
        avatar: currentUser.avatar,
        year: currentUser.year,
        major: currentUser.major
      },
      activity: {
        title: activityData.title,
        type: activityData.type,
        description: activityData.description,
        location: activityData.location,
        time: `${activityData.date}, ${activityData.time}`,
        maxParticipants: activityData.maxParticipants,
        currentParticipants: 1
      }
    };
    setActivities([newActivity, ...activities]);
  };

  const filteredActivities = activities.filter(activity => {
    if (activeFilter !== 'all' && !activity.activity.type.toLowerCase().includes(activeFilter)) {
      return false;
    }
    if (searchTerm && !activity.activity.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !activity.user.name.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  if (!isOnboarded) {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="min-h-screen bg-pattern">
      <Header
        user={currentUser}
        notifications={3}
        messages={2}
        onProfileClick={() => setProfileModalOpen(true)}
        onNotificationsClick={() => toast("Notifications clicked")}
        onMessagesClick={() => toast("Messages clicked")}
      />

      <main className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
            <div className="flex items-center justify-between">
              <motion.div
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <TabsList className="bg-white/80 backdrop-blur-sm rounded-2xl border-0 shadow-lg p-1">
                  <TabsTrigger 
                    value="activities" 
                    className="rounded-xl font-medium px-6 py-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#6366f1] data-[state=active]:to-[#8b5cf6] data-[state=active]:text-white transition-all duration-200"
                  >
                    <Zap className="h-4 w-4 mr-2" />
                    Activities
                  </TabsTrigger>
                  <TabsTrigger 
                    value="people" 
                    className="rounded-xl font-medium px-6 py-3 data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#6366f1] data-[state=active]:to-[#8b5cf6] data-[state=active]:text-white transition-all duration-200"
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    People
                  </TabsTrigger>
                </TabsList>
              </motion.div>
              
              <motion.div
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button 
                  onClick={() => setCreateActivityOpen(true)}
                  className="flex items-center space-x-2 bg-gradient-to-r from-[#ff6b6b] to-[#ffa726] hover:from-[#ff5252] hover:to-[#ff9800] text-white font-medium px-6 py-3 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 btn-ripple"
                >
                  <Plus className="h-5 w-5" />
                  <span>Create Activity</span>
                </Button>
              </motion.div>
            </div>

            <FilterBar
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
            />

            <TabsContent value="activities" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredActivities.map((activity, index) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <ActivityCard
                      {...activity}
                      onConnect={handleConnect}
                    />
                  </motion.div>
                ))}
              </div>
              {filteredActivities.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="text-center py-16"
                >
                  <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 max-w-md mx-auto shadow-lg">
                    <div className="bg-gradient-to-r from-[#6366f1]/20 to-[#8b5cf6]/20 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                      <Sparkles className="h-8 w-8 text-[#6366f1]" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">No activities found</h3>
                    <p className="text-gray-600 mb-4">Try adjusting your search or filters</p>
                    <Button 
                      onClick={() => setCreateActivityOpen(true)}
                      className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white rounded-xl"
                    >
                      Create the first one!
                    </Button>
                  </div>
                </motion.div>
              )}
            </TabsContent>

            <TabsContent value="people" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {mockUsers.map((person, index) => (
                  <motion.div
                    key={person.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <UserProfileCard
                      {...person}
                      onLike={handleLike}
                      onMessage={handleMessage}
                    />
                  </motion.div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </main>

      <ChatInterface
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        recipient={chatRecipient || { id: '', name: '', avatar: '' }}
        messages={messages}
        onSendMessage={handleSendMessage}
      />

      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={currentUser}
        onSave={handleProfileSave}
      />

      <CreateActivityModal
        isOpen={createActivityOpen}
        onClose={() => setCreateActivityOpen(false)}
        onSubmit={handleCreateActivity}
      />
    </div>
  );
}