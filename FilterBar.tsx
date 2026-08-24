import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Search, Filter, Sparkles, Gamepad2, BookOpen, Coffee, Dumbbell, Users } from "lucide-react";
import { motion } from "motion/react";

interface FilterBarProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
}

const activityTypes = [
  { id: 'all', label: 'All Activities', count: 24, icon: Sparkles, color: 'from-[#6366f1] to-[#8b5cf6]' },
  { id: 'sports', label: 'Sports', count: 12, icon: Dumbbell, color: 'from-[#ff6b6b] to-[#ffa726]' },
  { id: 'study', label: 'Study Groups', count: 8, icon: BookOpen, color: 'from-[#6366f1] to-[#8b5cf6]' },
  { id: 'social', label: 'Social Events', count: 6, icon: Users, color: 'from-[#0891b2] to-[#06b6d4]' },
  { id: 'gaming', label: 'Gaming', count: 4, icon: Gamepad2, color: 'from-[#8b5cf6] to-[#d946ef]' },
  { id: 'fitness', label: 'Fitness', count: 3, icon: Dumbbell, color: 'from-[#10b981] to-[#34d399]' },
  { id: 'food', label: 'Food & Dining', count: 5, icon: Coffee, color: 'from-[#f59e0b] to-[#fbbf24]' }
];

export function FilterBar({ activeFilter, onFilterChange, searchTerm, onSearchChange }: FilterBarProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="space-y-6"
    >
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
        <Input
          placeholder="Search activities, people, or interests..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-12 h-12 rounded-2xl bg-white border-2 border-gray-200 focus:border-[#6366f1] transition-all duration-200 text-gray-900 placeholder:text-gray-500"
        />
        <motion.div 
          className="absolute right-3 top-1/2 transform -translate-y-1/2"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button 
            size="sm" 
            className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white rounded-xl px-4 h-8 font-medium"
          >
            <Filter className="h-4 w-4" />
          </Button>
        </motion.div>
      </div>

      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2 text-gray-600">
          <Sparkles className="h-5 w-5 text-[#6366f1]" />
          <span className="font-medium">Categories:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {activityTypes.map((type, index) => {
            const IconComponent = type.icon;
            const isActive = activeFilter === type.id;
            
            return (
              <motion.div
                key={type.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  onClick={() => onFilterChange(type.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-2xl font-medium transition-all duration-200 ${
                    isActive
                      ? `bg-gradient-to-r ${type.color} text-white border-0 shadow-lg`
                      : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-[#6366f1] hover:text-[#6366f1] hover:bg-gray-50'
                  }`}
                >
                  <IconComponent className="h-4 w-4" />
                  <span>{type.label}</span>
                  <Badge 
                    className={`ml-1 ${
                      isActive 
                        ? 'bg-white/20 text-white border-0' 
                        : 'bg-gray-100 text-gray-600 border-0'
                    }`}
                  >
                    {type.count}
                  </Badge>
                </Button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}