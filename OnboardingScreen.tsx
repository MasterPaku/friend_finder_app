import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Mail, Lock, Users, Sparkles, ArrowRight } from "lucide-react";
import { motion } from "motion/react";

interface OnboardingScreenProps {
  onComplete: (userData: any) => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    year: "",
    major: "",
    interests: [] as string[]
  });

  const interestOptions = [
    "Basketball", "Soccer", "Tennis", "Gaming", "Study Groups", "Coding",
    "Photography", "Music", "Art", "Fitness", "Hiking", "Reading",
    "Cooking", "Dancing", "Theater", "Volleyball", "Running", "Swimming"
  ];

  const toggleInterest = (interest: string) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleNext = () => {
    if (step < 2) {
      setStep(step + 1);
    } else {
      onComplete(formData);
    }
  };

  const steps = [
    {
      title: "Welcome to Friend Finder!",
      subtitle: "Connect with fellow students for activities and fun",
      content: (
        <div className="space-y-6">
          <div className="relative h-48 w-full rounded-2xl overflow-hidden">
            <ImageWithFallback
              src="https://images.unsplash.com/photo-1722912010170-704c382ca530?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1bml2ZXJzaXR5JTIwc3R1ZGVudHMlMjBzdHVkeWluZyUyMHRvZ2V0aGVyfGVufDF8fHx8MTc1NzMzNjM2MHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
              alt="Students studying together"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 text-white">
              <p className="font-medium">Find your study buddy, sports partner, or new bestie!</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                type="email"
                placeholder="University email (e.g., yourname@university.edu)"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="pl-10 h-12 rounded-xl bg-white border-2 focus:border-[#6366f1] transition-colors"
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                type="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="pl-10 h-12 rounded-xl bg-white border-2 focus:border-[#6366f1] transition-colors"
              />
            </div>
          </div>
        </div>
      )
    },
    {
      title: "Tell us about yourself",
      subtitle: "Help others get to know you better",
      content: (
        <div className="space-y-4">
          <Input
            placeholder="Your name"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="h-12 rounded-xl bg-white border-2 focus:border-[#6366f1] transition-colors"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              placeholder="Year (e.g., 3rd)"
              value={formData.year}
              onChange={(e) => setFormData({...formData, year: e.target.value})}
              className="h-12 rounded-xl bg-white border-2 focus:border-[#6366f1] transition-colors"
            />
            <Input
              placeholder="Major"
              value={formData.major}
              onChange={(e) => setFormData({...formData, major: e.target.value})}
              className="h-12 rounded-xl bg-white border-2 focus:border-[#6366f1] transition-colors"
            />
          </div>
        </div>
      )
    },
    {
      title: "What are your interests?",
      subtitle: "Select activities you enjoy (choose 3 or more)",
      content: (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {interestOptions.map((interest) => (
              <Badge
                key={interest}
                variant={formData.interests.includes(interest) ? "default" : "outline"}
                className={`cursor-pointer px-4 py-2 rounded-full transition-all duration-200 hover:scale-105 ${
                  formData.interests.includes(interest)
                    ? "bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white"
                    : "hover:border-[#6366f1] hover:text-[#6366f1]"
                }`}
                onClick={() => toggleInterest(interest)}
              >
                {interest}
              </Badge>
            ))}
          </div>
          {formData.interests.length > 0 && (
            <p className="text-sm text-gray-600">
              Selected {formData.interests.length} interest{formData.interests.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-pattern flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        <Card className="p-8 rounded-3xl shadow-2xl bg-white/95 backdrop-blur-sm border-0">
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="flex items-center justify-center mb-4"
            >
              <div className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] p-3 rounded-2xl">
                <Users className="h-8 w-8 text-white" />
              </div>
            </motion.div>
            
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {steps[step].title}
            </h1>
            <p className="text-gray-600">
              {steps[step].subtitle}
            </p>
          </div>

          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-8"
          >
            {steps[step].content}
          </motion.div>

          <div className="space-y-4">
            <Button
              onClick={handleNext}
              disabled={
                (step === 0 && (!formData.email || !formData.password)) ||
                (step === 1 && (!formData.name || !formData.year || !formData.major)) ||
                (step === 2 && formData.interests.length < 3)
              }
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] hover:from-[#5856eb] hover:to-[#7c3aed] text-white font-medium transition-all duration-200 hover:scale-105 btn-ripple"
            >
              <span className="flex items-center justify-center space-x-2">
                <span>{step === 2 ? "Get Started" : "Continue"}</span>
                <ArrowRight className="h-4 w-4" />
              </span>
            </Button>

            {/* Progress dots */}
            <div className="flex justify-center space-x-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full transition-colors duration-200 ${
                    i === step ? "bg-[#6366f1]" : "bg-gray-300"
                  }`}
                />
              ))}
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}