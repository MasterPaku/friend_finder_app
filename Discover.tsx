"use client"
// import necessary components and libraries
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Card } from "./ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Input } from "./ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import { Search, Users, Heart, MessageSquare, UserPlus, Sparkles, Star, Loader2, AlertCircle } from "lucide-react"
import { motion } from "framer-motion"
import { toast } from "sonner"
import { useFriends } from "../../hooks/use-user"

// Define the User interface to type user data
// The interface includes fields for id, name, avatar, age, year, major, bio, interests, rating, activities, mutualInterests and sharedActivities
// mutualInterests and sharedActivities are optional fields
// This interface will be used to type the user data in the DiscoverModal component

interface User {
  id: string
  name: string
  avatar?: string
  age: number
  year: string
  major: string
  bio: string
  interests: string[]
  rating: number
  activities: number
  mutualInterests?: number
  sharedActivities?: string[]
}
// this defines the props for the discover modal component
// it includes the current user, a function to send a friend request, and a function to message a user
// it also includes a boolean to determine if the modal is open or closed, and a function to close the modal

interface DiscoverModalProps {
  isOpen: boolean
  onClose: () => void
  currentUser: {
    id: string
    name: string
    interests: string[]
  }
  onSendFriendRequest: (userId: string) => void
  onMessage: (userId: string) => void
}
// This is the DiscoverModal component
// It shows a modal with a list of users to discover
// Users can be filtered by search term and sorted by tabs
// Users can be added as friends or messaged directly from the modal
// The modal uses various UI components for styling and layout
// The component also includes animations for a better user experience

export function DiscoverModal({ isOpen, onClose, currentUser, onSendFriendRequest, onMessage }: DiscoverModalProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState("similar")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [discoverUsers, setDiscoverUsers] = useState<User[]>([])
  const [activityUsers, setActivityUsers] = useState<User[]>([])

  const { friends, sendFriendRequest } = useFriends()

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()

  const fetchDiscoverUsers = async () => {
    try {
      setLoading(true)
      setError(null)

      // Mock data for now - replace with actual API calls when available
      const mockDiscoverUsers: User[] = [
        {
          id: "discover1",
          name: "Maya Patel",
          avatar: "/placeholder.svg",
          age: 20,
          year: "Junior",
          major: "Computer Science",
          bio: "Love coding and basketball!",
          interests: ["Basketball", "Programming", "Gaming", "Coffee"],
          rating: 4.9,
          activities: 15,
          mutualInterests: 3,
        },
        {
          id: "discover2",
          name: "James Wilson",
          avatar: "/placeholder.svg",
          age: 19,
          year: "Sophomore",
          major: "Business",
          bio: "Entrepreneur mindset...",
          interests: ["Basketball", "Study Groups", "Coffee", "Networking"],
          rating: 4.7,
          activities: 12,
          mutualInterests: 2,
        },
        {
          id: "discover3",
          name: "Sofia Rodriguez",
          avatar: "/placeholder.svg",
          age: 21,
          year: "Senior",
          major: "Psychology",
          bio: "Gaming enthusiast...",
          interests: ["Gaming", "Study Groups", "Psychology", "Reading"],
          rating: 4.8,
          activities: 18,
          mutualInterests: 2,
        },
      ]

      const mockActivityUsers: User[] = [
        {
          id: "activity1",
          name: "Alex Chen",
          avatar: "/placeholder.svg",
          age: 20,
          year: "Junior",
          major: "Engineering",
          bio: "Met at the basketball game!",
          interests: ["Basketball", "Engineering", "Fitness"],
          rating: 4.6,
          activities: 10,
          sharedActivities: ["Basketball Pickup Game", "Study Session"],
        },
        {
          id: "activity2",
          name: "Emma Thompson",
          avatar: "/placeholder.svg",
          age: 19,
          year: "Sophomore",
          major: "Literature",
          bio: "We studied together for finals!",
          interests: ["Study Groups", "Reading", "Writing", "Coffee"],
          rating: 4.9,
          activities: 14,
          sharedActivities: ["Calculus Study Group"],
        },
      ]

      setDiscoverUsers(mockDiscoverUsers)
      setActivityUsers(mockActivityUsers)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch users")
      console.error("Error fetching discover users:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchDiscoverUsers()
    }
  }, [isOpen])

  const filteredSimilarUsers = discoverUsers.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.major.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.interests.some((i) => i.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  const filteredActivityUsers = activityUsers.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.major.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const UserCard = ({
    user,
    showMutualInterests = false,
    showSharedActivities = false,
  }: {
    user: User
    showMutualInterests?: boolean
    showSharedActivities?: boolean
  }) => {
    const [isAddingFriend, setIsAddingFriend] = useState(false)

    const handleAddFriend = async () => {
      try {
        setIsAddingFriend(true)
        await sendFriendRequest(user.id)
        onSendFriendRequest(user.id)
        toast.success("Friend request sent!", {
          description: `Your request has been sent to ${user.name}.`,
        })
      } catch (error) {
        toast.error("Failed to send friend request", {
          description: "Please try again later.",
        })
        console.error("Error sending friend request:", error)
      } finally {
        setIsAddingFriend(false)
      }
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        whileHover={{ y: -2 }}
      >
        <Card className="p-4 bg-white rounded-xl border-0 shadow-md hover:shadow-lg transition-all duration-300">
          {/* ... existing card content ... */}
          <div className="flex items-start space-x-3 mb-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={user.avatar || "/placeholder.svg"} alt={user.name} />
              <AvatarFallback className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-gray-900">{user.name}</h4>
                <div className="flex items-center space-x-1">
                  <Star className="h-3 w-3 text-yellow-500 fill-current" />
                  <span className="text-xs text-gray-600">{user.rating}</span>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                {user.year} • {user.major}
              </p>
              <p className="text-xs text-gray-500 mt-1">{user.activities} activities</p>
            </div>
          </div>

          <p className="text-sm text-gray-700 mb-3 line-clamp-2">{user.bio}</p>

          {showMutualInterests && user.mutualInterests && (
            <div className="mb-3">
              <p className="text-xs text-[#6366f1] font-medium mb-1">{user.mutualInterests} mutual interests</p>
              <div className="flex flex-wrap gap-1">
                {user.interests.slice(0, 3).map((i, idx) => (
                  <Badge key={idx} className="text-xs px-2 py-0.5 bg-[#6366f1]/10 text-[#6366f1]">
                    {i}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {showSharedActivities && user.sharedActivities && (
            <div className="mb-3">
              <p className="text-xs text-[#10b981] font-medium mb-1">Shared activities</p>
              <div className="flex flex-wrap gap-1">
                {user.sharedActivities.map((activity, idx) => (
                  <Badge key={idx} className="text-xs px-2 py-0.5 bg-[#10b981]/10 text-[#10b981]">
                    {activity}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="flex space-x-2">
            <Button
              size="sm"
              onClick={handleAddFriend}
              disabled={isAddingFriend}
              className="flex-1 h-8 text-xs bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] hover:from-[#5856eb] hover:to-[#7c3aed] text-white rounded-lg"
            >
              {isAddingFriend ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <UserPlus className="h-3 w-3 mr-1" />
              )}
              {isAddingFriend ? "Sending..." : "Add Friend"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onMessage(user.id)}
              className="h-8 px-3 text-xs rounded-lg border-gray-200 hover:border-[#0891b2] hover:text-[#0891b2]"
            >
              <MessageSquare className="h-3 w-3" />
            </Button>
          </div>
        </Card>
      </motion.div>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden rounded-3xl border-0 flex flex-col">
        {/* Header */}
        <DialogHeader className="pb-4">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] p-2 rounded-xl">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <DialogTitle className="text-xl font-bold text-gray-900">Discover People</DialogTitle>
          </div>
        </DialogHeader>

        {error && (
          <div className="mx-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2 text-red-700">
              <AlertCircle className="h-4 w-4" />
              <p className="font-medium">Error loading users</p>
            </div>
            <p className="text-sm text-red-600 mt-1">{error}</p>
            <Button
              onClick={fetchDiscoverUsers}
              variant="outline"
              size="sm"
              className="mt-2 bg-transparent border-red-300 text-red-700 hover:bg-red-50"
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Search + Tabs */}
        <div className="flex-1 flex flex-col space-y-4 overflow-hidden px-6 pb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search by name, major, or interests..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 rounded-xl border-gray-200 focus:border-[#6366f1]"
            />
          </div>

          {loading && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-[#6366f1]" />
                <p className="text-gray-600">Loading users...</p>
              </div>
            </div>
          )}

          {!loading && (
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="flex-1 flex flex-col overflow-hidden space-y-4"
            >
              <TabsList className="bg-gray-100 rounded-xl p-1 w-full sticky top-0 z-10">
                <TabsTrigger
                  value="similar"
                  className="flex-1 rounded-lg font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm"
                >
                  Similar Interests ({filteredSimilarUsers.length})
                </TabsTrigger>
                <TabsTrigger
                  value="activities"
                  className="flex-1 rounded-lg font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm"
                >
                  From Activities ({filteredActivityUsers.length})
                </TabsTrigger>
              </TabsList>

              {/* Similar Interests Tab */}
              <TabsContent value="similar" className="flex-1 overflow-y-auto pr-2 mt-4 space-y-4">
                {filteredSimilarUsers.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredSimilarUsers.map((user) => (
                      <UserCard key={user.id} user={user} showMutualInterests />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="bg-gray-50 rounded-2xl p-8 max-w-sm mx-auto">
                      <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No matches found</h3>
                      <p className="text-gray-600 text-sm">
                        Try adjusting your search or check back later for new users!
                      </p>
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* From Activities Tab */}
              <TabsContent value="activities" className="flex-1 overflow-y-auto pr-2 mt-4 space-y-4">
                {filteredActivityUsers.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredActivityUsers.map((user) => (
                      <UserCard key={user.id} user={user} showSharedActivities />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="bg-gray-50 rounded-2xl p-8 max-w-sm mx-auto">
                      <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No activity connections</h3>
                      <p className="text-gray-600 text-sm">
                        Join more activities to meet new people and build connections!
                      </p>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
