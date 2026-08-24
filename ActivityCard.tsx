"use client"

import { Card } from "./ui/card"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { MapPin, Clock, Users, MessageCircle, Zap, CheckCircle2, UserCheck } from "lucide-react"
import { motion } from "motion/react"

//{" ToDo: Needs a Report button"}
//{" ToDo: The button needs functionality where you leave a message under the activity tied to only the activity"}
// Only Added the onJoinActivity prop and userStatus prop
interface ActivityCardProps {
  id: string
  user: {
    name: string
    avatar?: string
    year: string
    major: string
  }
  activity: {
    title: string
    type: string
    description: string
    location: string
    time: string
    maxParticipants: number
    currentParticipants: number
  }
  onConnect: (id: string) => void
  onJoinActivity?: (id: string) => void
  onMessageOrganizer?: (id: string) => void
  userStatus?: "not_joined" | "joined" | "pending" | "organizer"
  currentUserId?: string
}

export function ActivityCard({
  id,
  user,
  activity,
  onConnect,
  onJoinActivity,
  onMessageOrganizer,
  userStatus = "not_joined",
  currentUserId,
}: ActivityCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
  }

  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case "sports":
        return "bg-gradient-to-r from-[#ff6b6b] to-[#ffa726] text-white"
      case "study":
      case "academic":
        return "bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white"
      case "social":
        return "bg-gradient-to-r from-[#0891b2] to-[#06b6d4] text-white"
      case "cultural":
        return "bg-gradient-to-r from-[#8b5cf6] to-[#a855f7] text-white"
      default:
        return "bg-gradient-to-r from-[#10b981] to-[#34d399] text-white"
    }
  }

  const getButtonState = () => {
    const isFull = activity.currentParticipants >= activity.maxParticipants

    switch (userStatus) {
      case "organizer":
        return {
          text: "Your Activity",
          icon: UserCheck,
          disabled: true,
          variant: "outline" as const,
          className: "border-[#10b981] text-[#10b981] cursor-default",
        }
      case "joined":
        return {
          text: "Joined",
          icon: CheckCircle2,
          disabled: true,
          variant: "outline" as const,
          className: "border-[#10b981] text-[#10b981] cursor-default",
        }
      case "pending":
        return {
          text: "Request Sent",
          icon: Clock,
          disabled: true,
          variant: "outline" as const,
          className: "border-[#f59e0b] text-[#f59e0b] cursor-default",
        }
      default:
        return {
          text: isFull ? "Request to Join" : "Join Activity",
          icon: Zap,
          disabled: false,
          variant: "default" as const,
          className: "bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] hover:from-[#5856eb] hover:to-[#7c3aed] text-white",
        }
    }
  }

  const buttonState = getButtonState()
  const ButtonIcon = buttonState.icon
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ y: -5, scale: 1.02 }}
      className="group"
    >
      <Card className="p-6 bg-white rounded-2xl border-0 shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden relative">
        {/* Background gradient effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-gray-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                <Avatar className="ring-2 ring-transparent group-hover:ring-[#6366f1]/30 transition-all duration-200">
                  <AvatarImage src={user.avatar || "/placeholder.svg"} alt={user.name} />
                  <AvatarFallback className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
              </motion.div>
              <div>
                <h3 className="font-semibold text-gray-900">{user.name}</h3>
                <p className="text-sm text-gray-600">
                  {user.year} • {user.major}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={`${getTypeColor(activity.type)} border-0 px-3 py-1 rounded-full font-medium shadow-sm`}>
                {activity.type}
              </Badge>
              {userStatus === "organizer" && (
                <Badge variant="outline" className="border-[#10b981] text-[#10b981] text-xs">
                  Organizer
                </Badge>
              )}
              {userStatus === "joined" && (
                <Badge variant="outline" className="border-[#10b981] text-[#10b981] text-xs">
                  Joined
                </Badge>
              )}
              {userStatus === "pending" && (
                <Badge variant="outline" className="border-[#f59e0b] text-[#f59e0b] text-xs">
                  Pending
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="font-bold text-lg text-gray-900 mb-2">{activity.title}</h4>
              <p className="text-gray-600 leading-relaxed">{activity.description}</p>
            </div>

            <div className="grid grid-cols-1 gap-2 text-sm">
              <div className="flex items-center space-x-2 text-gray-600">
                <div className="p-1 bg-gray-100 rounded-lg">
                  <MapPin className="h-4 w-4 text-[#ff6b6b]" />
                </div>
                <span>{activity.location}</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <div className="p-1 bg-gray-100 rounded-lg">
                  <Clock className="h-4 w-4 text-[#0891b2]" />
                </div>
                <span>{activity.time}</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <div className="p-1 bg-gray-100 rounded-lg">
                  <Users className="h-4 w-4 text-[#10b981]" />
                </div>
                <span>
                  {activity.currentParticipants}/{activity.maxParticipants} joined
                  {activity.maxParticipants - activity.currentParticipants === 1 && userStatus === "not_joined" && (
                    <span className="text-[#ff6b6b] font-medium ml-1">• 1 spot left!</span>
                  )}
                  {activity.currentParticipants >= activity.maxParticipants && userStatus === "not_joined" && (
                    <span className="text-[#f59e0b] font-medium ml-1">• Full</span>
                  )}
                </span>
              </div>
            </div>

            <div className="flex space-x-2 pt-2">
              <motion.div
                className="flex-1"
                whileHover={{ scale: buttonState.disabled ? 1 : 1.05 }}
                whileTap={{ scale: buttonState.disabled ? 1 : 0.95 }}
              >
                <Button
                  onClick={() => {
                    if (!buttonState.disabled) {
                      if (onJoinActivity) {
                        onJoinActivity(id)
                      } else {
                        onConnect(id)
                      }
                    }
                  }}
                  disabled={buttonState.disabled}
                  variant={buttonState.variant}
                  className={`w-full font-medium rounded-xl h-11 transition-all duration-200 btn-ripple shadow-lg hover:shadow-xl ${buttonState.className}`}
                >
                  <ButtonIcon className="h-4 w-4 mr-2" />
                  {buttonState.text}
                </Button>
              </motion.div>

              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (onMessageOrganizer) {
                      onMessageOrganizer(id)
                    } else {
                      onConnect(id)
                    }
                  }}
                  className="px-4 rounded-xl border-2 border-gray-200 hover:border-[#6366f1] hover:text-[#6366f1] transition-all duration-200 h-11"
                >
                  <MessageCircle className="h-4 w-4" />
                </Button>
              </motion.div>
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  )
}
