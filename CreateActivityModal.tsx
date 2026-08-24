import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Calendar, MapPin, Users, Clock, Sparkles, CheckCircle } from "lucide-react";
import { motion } from "motion/react";

interface CreateActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (activity: any) => void;
}

const activityTypes = [
  { value: "sports", label: "Sports", color: "from-[#ff6b6b] to-[#ffa726]" },
  { value: "study", label: "Study Group", color: "from-[#6366f1] to-[#8b5cf6]" },
  { value: "social", label: "Social Event", color: "from-[#0891b2] to-[#06b6d4]" },
  { value: "gaming", label: "Gaming", color: "from-[#8b5cf6] to-[#d946ef]" },
  { value: "fitness", label: "Fitness", color: "from-[#10b981] to-[#34d399]" },
  { value: "food", label: "Food & Dining", color: "from-[#f59e0b] to-[#fbbf24]" }
];

export function CreateActivityModal({ isOpen, onClose, onSubmit }: CreateActivityModalProps) {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    type: "",
    description: "",
    location: "",
    date: "",
    time: "",
    maxParticipants: 4
  });

  const handleSubmit = async () => {
    setIsSubmitting(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    onSubmit(formData);
    setIsSubmitting(false);
    setStep(2); // Success step
    setTimeout(() => {
      onClose();
      setStep(0);
      setFormData({
        title: "",
        type: "",
        description: "",
        location: "",
        date: "",
        time: "",
        maxParticipants: 4
      });
    }, 2000);
  };

  const steps = [
    {
      title: "What's the activity?",
      content: (
        <div className="space-y-6">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Activity Title</label>
            <Input
              placeholder="e.g., Basketball pickup game, Study session..."
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="h-12 rounded-xl border-2 focus:border-[#6366f1] transition-colors"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Category</label>
            <div className="grid grid-cols-2 gap-2">
              {activityTypes.map((type) => (
                <motion.div
                  key={type.value}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    type="button"
                    variant={formData.type === type.value ? "default" : "outline"}
                    onClick={() => setFormData({...formData, type: type.value})}
                    className={`w-full h-12 rounded-xl font-medium transition-all duration-200 ${
                      formData.type === type.value
                        ? `bg-gradient-to-r ${type.color} text-white border-0`
                        : 'border-2 border-gray-200 hover:border-[#6366f1] hover:text-[#6366f1]'
                    }`}
                  >
                    {type.label}
                  </Button>
                </motion.div>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Description</label>
            <Textarea
              placeholder="Tell others what to expect, skill level, what to bring..."
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="rounded-xl border-2 focus:border-[#6366f1] transition-colors min-h-[100px]"
              rows={4}
            />
          </div>
        </div>
      )
    },
    {
      title: "When and where?",
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block flex items-center">
                <Calendar className="h-4 w-4 mr-1 text-[#6366f1]" />
                Date
              </label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
                className="h-12 rounded-xl border-2 focus:border-[#6366f1] transition-colors"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block flex items-center">
                <Clock className="h-4 w-4 mr-1 text-[#0891b2]" />
                Time
              </label>
              <Input
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({...formData, time: e.target.value})}
                className="h-12 rounded-xl border-2 focus:border-[#6366f1] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block flex items-center">
              <MapPin className="h-4 w-4 mr-1 text-[#ff6b6b]" />
              Location
            </label>
            <Input
              placeholder="e.g., Campus Rec Center, Library Room 204..."
              value={formData.location}
              onChange={(e) => setFormData({...formData, location: e.target.value})}
              className="h-12 rounded-xl border-2 focus:border-[#6366f1] transition-colors"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block flex items-center">
              <Users className="h-4 w-4 mr-1 text-[#10b981]" />
              How many people? (including you)
            </label>
            <div className="flex space-x-2">
              {[2, 3, 4, 5, 6, 8, 10].map((num) => (
                <motion.div
                  key={num}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    type="button"
                    variant={formData.maxParticipants === num ? "default" : "outline"}
                    onClick={() => setFormData({...formData, maxParticipants: num})}
                    className={`w-12 h-12 rounded-xl font-medium transition-all duration-200 ${
                      formData.maxParticipants === num
                        ? 'bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white'
                        : 'border-2 border-gray-200 hover:border-[#6366f1] hover:text-[#6366f1]'
                    }`}
                  >
                    {num}
                  </Button>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )
    },
    {
      title: "Activity Created!",
      content: (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center py-8"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="bg-gradient-to-r from-[#10b981] to-[#34d399] rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle className="h-10 w-10 text-white" />
          </motion.div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Perfect!</h3>
          <p className="text-gray-600 mb-4">
            Your activity has been posted and others can now join!
          </p>
          <div className="bg-gradient-to-r from-[#6366f1]/10 to-[#8b5cf6]/10 rounded-2xl p-4">
            <p className="text-sm text-gray-700">
              You'll get notified when someone wants to join. Good luck finding your activity buddy! 🎉
            </p>
          </div>
        </motion.div>
      )
    }
  ];

  const canProceed = () => {
    if (step === 0) {
      return formData.title && formData.type && formData.description;
    }
    if (step === 1) {
      return formData.date && formData.time && formData.location;
    }
    return false;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border-0">
        <DialogHeader className="text-center pb-6">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3 }}
            className="flex items-center justify-center mb-4"
          >
            <div className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] p-3 rounded-2xl">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
          </motion.div>
          <DialogTitle className="text-2xl font-bold text-gray-900">
            {steps[step].title}
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            {step === 0 && "Tell us about your activity to help others find and join you."}
            {step === 1 && "Set up the details so others know when and where to meet."}
            {step === 2 && "Your activity is now live and others can join!"}
          </DialogDescription>
          {step < 2 && (
            <div className="flex justify-center space-x-2 mt-4">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className={`w-8 h-2 rounded-full transition-colors duration-200 ${
                    i === step ? "bg-[#6366f1]" : "bg-gray-200"
                  }`}
                />
              ))}
            </div>
          )}
        </DialogHeader>

        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="pb-6"
        >
          {steps[step].content}
        </motion.div>

        {step < 2 && (
          <div className="flex space-x-3 pt-4">
            {step > 0 && (
              <Button
                variant="outline"
                onClick={() => setStep(step - 1)}
                className="flex-1 h-12 rounded-xl border-2 border-gray-200 hover:border-[#6366f1] transition-colors"
              >
                Back
              </Button>
            )}
            <Button
              onClick={step === 1 ? handleSubmit : () => setStep(step + 1)}
              disabled={!canProceed() || isSubmitting}
              className="flex-1 h-12 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] hover:from-[#5856eb] hover:to-[#7c3aed] text-white font-medium transition-all duration-200 btn-ripple"
            >
              {isSubmitting ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                />
              ) : (
                step === 1 ? "Create Activity" : "Next"
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}