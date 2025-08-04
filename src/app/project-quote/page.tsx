'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { User, Mail, Phone, Building, Briefcase, Linkedin, Calendar, DollarSign, Clock, AlertTriangle, Sparkles, Calculator, Info } from 'lucide-react';
import { PRICING } from '@/lib/constants';
import ProjectSummary from '@/components/ProjectSummary';
import { usePostHogTracking } from '@/components/PostHogProvider';
import { POSTHOG_EVENTS, formatUserProperties, generateDistinctId } from '@/lib/posthog-client';

interface UserInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  company: string;
  linkedinProfile: string;
}

interface CostEstimate {
  estimatedHours: number;
  hourlyRate: number;
  totalCost: number;
  businessDays: number;
  deliveryDate: string;
}

interface ProjectData {
  projectId: string;
  originalChallenge: string;
  refinedDescription: string;
  attachments?: Array<{
    name: string;
    size: number;
    type: string;
    s3Key?: string;
    s3Url?: string;
  }>;
}

// Add email validation function
function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Add a variable discount rate range
const DISCOUNT_RATE_MIN = 50; // percent
const DISCOUNT_RATE_MAX = 60; // percent

export default function ProjectQuotePage() {
  const [projectData, setProjectData] = useState<ProjectData | null>(null);
  const [userInfo, setUserInfo] = useState<UserInfo>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    jobTitle: '',
    company: '',
    linkedinProfile: '',
  });
  const [costEstimate, setCostEstimate] = useState<CostEstimate | null>(null);
  const [isLoadingCost, setIsLoadingCost] = useState(false);
  const [showUserForm, setShowUserForm] = useState(true);
  const [showFullForm, setShowFullForm] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [discountRate, setDiscountRate] = useState<number | null>(null);
  const [discountTimer, setDiscountTimer] = useState<number>(PRICING.DISCOUNT_TIMER_SECONDS);
  const router = useRouter();
  const { trackEvent, identifyUser } = usePostHogTracking();

  useEffect(() => {
    const storedData = sessionStorage.getItem('projectData');
    if (storedData) {
      setProjectData(JSON.parse(storedData));
    } else {
      router.push('/');
    }
  }, [router]);

  // Subtle countdown timer effect for FOMO
  useEffect(() => {
    if (discountRate !== null && discountTimer > 0) {
      const interval = setInterval(() => {
        setDiscountTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [discountRate, discountTimer]);

  // Track discount timer viewed
  useEffect(() => {
    if (discountRate !== null) {
      trackEvent(POSTHOG_EVENTS.DISCOUNT_TIMER_VIEWED, {
        projectId: projectData?.projectId,
        discountRate,
        timerSeconds: PRICING.DISCOUNT_TIMER_SECONDS,
      });
    }
  }, [discountRate, projectData?.projectId, trackEvent]);

  const handleUserInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    // Validate required fields
    const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'jobTitle', 'company'];
    const missingFields = requiredFields.filter(field => !userInfo[field as keyof UserInfo].trim());
    
    if (missingFields.length > 0) {
      alert('Please fill in all required fields');
      return;
    }

    // Track user info submission and identify user
    const distinctId = generateDistinctId(userInfo.email);
    const userProperties = formatUserProperties(userInfo as unknown as Record<string, unknown>);
    
    trackEvent(POSTHOG_EVENTS.USER_INFO_SUBMITTED, {
      projectId: projectData?.projectId,
      email: userInfo.email,
      company: userInfo.company,
      jobTitle: userInfo.jobTitle,
    });
    
    identifyUser(distinctId, userProperties);

    setIsLoadingCost(true);
    setShowUserForm(false);

    try {
      const response = await fetch('/api/estimate-cost', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: projectData?.projectId,
          projectDescription: projectData?.refinedDescription,
          userInfo,
          attachments: projectData?.attachments || [],
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setCostEstimate(data.costEstimate);
        // Randomly choose a discount rate in the range
        const randomRate = Math.floor(Math.random() * (DISCOUNT_RATE_MAX - DISCOUNT_RATE_MIN + 1)) + DISCOUNT_RATE_MIN;
        setDiscountRate(randomRate);
        
        // Track cost estimate generated
        trackEvent(POSTHOG_EVENTS.COST_ESTIMATE_GENERATED, {
          projectId: projectData?.projectId,
          estimatedHours: data.costEstimate.estimatedHours,
          totalCost: data.costEstimate.totalCost,
          businessDays: data.costEstimate.businessDays,
          discountRate: randomRate,
        });
      } else {
        console.error('Failed to estimate cost');
      }
    } catch (error) {
      console.error('Error estimating cost:', error);
    } finally {
      setIsLoadingCost(false);
    }
  };

  const handlePayment = async () => {
    if (!costEstimate) return;

    // Track payment initiated
    trackEvent(POSTHOG_EVENTS.PAYMENT_INITIATED, {
      projectId: projectData?.projectId,
      amount: costEstimate.totalCost,
      discountRate,
      email: userInfo.email,
    });

    setIsProcessingPayment(true);

    try {
      const response = await fetch('/api/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: projectData?.projectId,
        }),
      });

      if (response.ok) {
        const { paymentUrl } = await response.json();
        
        // Open Stripe payment page in new tab
        window.open(paymentUrl, '_blank');
      }
    } catch (error) {
      console.error('Error creating payment:', error);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  if (!projectData) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-700">Loading project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <motion.div
          className="absolute top-20 left-20 w-96 h-96 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-full blur-3xl"
          animate={{
            x: [0, 100, 0],
            y: [0, -50, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        <motion.div
          className="absolute bottom-20 right-20 w-80 h-80 bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-full blur-3xl"
          animate={{
            x: [0, -80, 0],
            y: [0, 30, 0],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        <motion.div
          className="absolute top-1/2 left-1/2 w-64 h-64 bg-gradient-to-r from-teal-500/8 to-green-500/8 rounded-full blur-2xl"
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      </div>

      {/* Header */}
      <div className="relative z-10 bg-white/90 backdrop-blur-lg border-b border-gray-200 p-3 sm:p-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex flex-col">
            {/* Logo */}
            <div className="flex items-center mb-2">
              <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-600 mr-2 sm:mr-3" />
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Amoxt
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto p-3 sm:p-6">

        {/* User Information Form */}
        {showUserForm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="relative group mb-6"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
            <div className="relative bg-white/90 backdrop-blur-lg rounded-2xl border-2 border-gray-200 shadow-2xl p-4 sm:p-8 hover:border-emerald-300 transition-all duration-300">
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-800 mb-4">Your Information</h2>
              <p className="text-sm sm:text-base text-gray-600 mb-6 sm:mb-8">Please provide your details to get a personalized quote</p>
            
              <form onSubmit={handleUserInfoSubmit} className="space-y-6">
                {/* Email First - Always Visible */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Mail className="w-4 h-4 inline mr-2 text-emerald-600" />
                    Email *
                  </label>
                  <input
                    type="email"
                    value={userInfo.email}
                    onChange={(e) => {
                      setUserInfo(prev => ({ ...prev, email: e.target.value }));
                      if (isValidEmail(e.target.value) && !showFullForm) {
                        setShowFullForm(true);
                      } else if (!isValidEmail(e.target.value) && showFullForm) {
                        setShowFullForm(false);
                      }
                    }}
                    className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 text-gray-800 placeholder-gray-500 transition-all duration-200 hover:border-emerald-300"
                    placeholder="your.email@company.com"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Please ensure your email is correct as you will receive the quotation there.
                  </p>
                </div>

                {/* Progressive Form Fields */}
                {showFullForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="space-y-6"
                  >
                    {/* First group: First Name, Last Name, Phone */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                      >
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <User className="w-4 h-4 inline mr-2 text-emerald-600" />
                          First Name *
                        </label>
                        <input
                          type="text"
                          value={userInfo.firstName}
                          onChange={(e) => {
                            setUserInfo(prev => ({ ...prev, firstName: e.target.value }));
                          }}
                          className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 text-gray-800 placeholder-gray-500 transition-all duration-200 hover:border-emerald-300"
                          required
                        />
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                      >
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <User className="w-4 h-4 inline mr-2 text-emerald-600" />
                          Last Name *
                        </label>
                        <input
                          type="text"
                          value={userInfo.lastName}
                          onChange={(e) => {
                            setUserInfo(prev => ({ ...prev, lastName: e.target.value }));
                          }}
                          className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 text-gray-800 placeholder-gray-500 transition-all duration-200 hover:border-emerald-300"
                          required
                        />
                      </motion.div>
                    </div>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Phone className="w-4 h-4 inline mr-2 text-emerald-600" />
                        Phone *
                      </label>
                      <input
                        type="tel"
                        value={userInfo.phone}
                        onChange={(e) => {
                          setUserInfo(prev => ({ ...prev, phone: e.target.value }));
                        }}
                        className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 text-gray-800 placeholder-gray-500 transition-all duration-200 hover:border-emerald-300"
                        placeholder="+1 (555) 123-4567"
                        required
                      />
                      <p className="text-xs text-gray-500 mt-2">
                        You might receive a WhatsApp message with the quotation, so please enter correctly.
                      </p>
                    </motion.div>

                    {/* Show next group only if all three are filled */}
                    {userInfo.firstName.trim() && userInfo.lastName.trim() && userInfo.phone.trim() && (
                      <>
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          transition={{ duration: 0.5, ease: 'easeOut' }}
                          className="space-y-6 mt-6"
                        >
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <motion.div
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.4 }}
                            >
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                <Briefcase className="w-4 h-4 inline mr-2 text-emerald-600" />
                                Job Title *
                              </label>
                              <input
                                type="text"
                                value={userInfo.jobTitle}
                                onChange={(e) => setUserInfo(prev => ({ ...prev, jobTitle: e.target.value }))}
                                className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 text-gray-800 placeholder-gray-500 transition-all duration-200 hover:border-emerald-300"
                                placeholder="Software Engineer"
                                required
                              />
                            </motion.div>
                            <motion.div
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.5 }}
                            >
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                <Building className="w-4 h-4 inline mr-2 text-emerald-600" />
                                Company *
                              </label>
                              <input
                                type="text"
                                value={userInfo.company}
                                onChange={(e) => setUserInfo(prev => ({ ...prev, company: e.target.value }))}
                                className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 text-gray-800 placeholder-gray-500 transition-all duration-200 hover:border-emerald-300"
                                placeholder="Acme Corp"
                                required
                              />
                            </motion.div>
                          </div>
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.6 }}
                          >
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              <Linkedin className="w-4 h-4 inline mr-2 text-emerald-600" />
                              LinkedIn Profile (Optional)
                            </label>
                            <input
                              type="url"
                              value={userInfo.linkedinProfile}
                              onChange={(e) => setUserInfo(prev => ({ ...prev, linkedinProfile: e.target.value }))}
                              className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 text-gray-800 placeholder-gray-500 transition-all duration-200 hover:border-emerald-300"
                              placeholder="https://linkedin.com/in/yourprofile"
                            />
                          </motion.div>
                        </motion.div>
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.35, duration: 0.4, ease: 'easeOut' }}
                          className="mb-4"
                        >
                          <div className="flex items-center gap-2 bg-gray-50/60 backdrop-blur-lg border border-gray-100 rounded-xl px-3 py-2 shadow-none">
                            <span className="inline-flex items-center justify-center rounded-full bg-gray-100/60 p-1.5">
                              <Info className="w-3 h-3 text-gray-400" />
                            </span>
                            <span className="text-gray-400 text-xs font-normal">
                              These are the final set of fields you need to enter before getting your project quote.
                            </span>
                          </div>
                        </motion.div>
                      </>
                    )}
                  </motion.div>
                )}

                <motion.button
                  type="submit"
                  disabled={
                    !userInfo.email.trim() ||
                    !isValidEmail(userInfo.email) ||
                    !userInfo.firstName.trim() ||
                    !userInfo.lastName.trim() ||
                    !userInfo.phone.trim() ||
                    (!!userInfo.firstName.trim() && !!userInfo.lastName.trim() && !!userInfo.phone.trim() && (!userInfo.jobTitle.trim() || !userInfo.company.trim()))
                  }
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-4 rounded-xl font-semibold hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {userInfo.firstName.trim() && userInfo.lastName.trim() && userInfo.phone.trim()
                    ? 'Generate Quote using AI'
                    : 'Continue'}
                </motion.button>
              </form>
            </div>
          </motion.div>
        )}


        {/* Loading Cost Estimation */}
        {isLoadingCost && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative group mb-6"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
            <div className="relative bg-white/90 backdrop-blur-lg rounded-2xl border-2 border-gray-200 shadow-2xl p-8 text-center hover:border-emerald-300 transition-all duration-300">
              <motion.div
                animate={{ 
                  rotate: [0, 360],
                  scale: [1, 1.1, 1]
                }}
                transition={{ 
                  rotate: { duration: 2, repeat: Infinity, ease: "linear" },
                  scale: { duration: 1, repeat: Infinity, ease: "easeInOut" }
                }}
                className="w-20 h-20 mx-auto mb-8"
              >
                <Calculator className="w-full h-full text-emerald-600" />
              </motion.div>
              
              <h3 className="text-3xl font-semibold text-gray-800 mb-4">Calculating Your Quote</h3>
              <p className="text-gray-600 mb-8 text-lg">Our AI is analyzing project complexity, estimating timelines, and calculating optimal pricing...</p>
              
              {/* Animated calculation steps */}
              <div className="space-y-4 text-base text-gray-600">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0 }}
                  className="flex items-center justify-center"
                >
                  <span className="w-3 h-3 bg-emerald-500 rounded-full mr-3" />
                  Analyzing project requirements...
                </motion.div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                  className="flex items-center justify-center"
                >
                  <span className="w-3 h-3 bg-teal-500 rounded-full mr-3" />
                  Estimating development hours...
                </motion.div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                  className="flex items-center justify-center"
                >
                  <span className="w-3 h-3 bg-green-500 rounded-full mr-3" />
                  Calculating final pricing...
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Cost Estimate */}
        {costEstimate && discountRate !== null && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative group mb-6"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
            <div className="relative bg-white/90 backdrop-blur-lg rounded-2xl border-2 border-gray-200 shadow-2xl p-4 sm:p-8 hover:border-emerald-300 transition-all duration-300">
              <h2 className="text-2xl sm:text-3xl font-semibold text-gray-800 mb-6 sm:mb-8">Project Estimate</h2>
              {/* Discounted Price Section */}
              <div className="flex flex-col md:flex-row items-center justify-center gap-4 sm:gap-6 mb-6 sm:mb-8">
                {/* Original Price with strikethrough, large size */}
                <div className="flex flex-col items-center">
                  <span className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-300 line-through flex items-center gap-2" style={{ textDecorationThickness: '3px' }}>
                    <DollarSign className="w-6 h-6 sm:w-7 sm:h-7" />
                    {/* Calculate original price based on discount rate */}
                    {Math.round(costEstimate.totalCost / (1 - discountRate / 100)).toLocaleString()}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700 text-xs font-bold shadow border border-emerald-200 mt-2 animate-pulse">
                    {discountRate}% OFF
                  </span>
                </div>
                {/* Arrow or separator */}
                <span className="hidden md:inline-block text-2xl text-emerald-400 font-bold mx-2">→</span>
                {/* Discounted Price */}
                <div className="flex flex-col items-center">
                  <span className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-green-700 flex items-center gap-2 drop-shadow-lg">
                    <DollarSign className="w-6 h-6 sm:w-7 sm:h-7" />
                    {costEstimate.totalCost.toLocaleString()}
                  </span>
                  <span className="text-sm text-emerald-600 font-medium mt-1">Your discounted price</span>
                </div>
              </div>
              {/* Subtle FOMO Timer */}
              <div className="flex items-center justify-center mb-2">
                <span className="text-xs text-gray-500">
                  Discount expires in {String(Math.floor(discountTimer / 60)).padStart(2, '0')}:{String(discountTimer % 60).padStart(2, '0')}
                </span>
              </div>
              {/* Discount note */}
              <div className="flex items-center justify-center mb-8">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/70 text-emerald-700 text-xs font-semibold shadow-sm border border-emerald-200 backdrop-blur-md">
                  <Sparkles className="w-4 h-4 mr-1" />
                  Limited-time launch offer: Enjoy {discountRate}% off your first project!
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <motion.div 
                  className="text-center p-6 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl border-2 border-emerald-200 shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                >
                  <Clock className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
                  <p className="text-3xl font-bold text-emerald-700">{costEstimate.estimatedHours}</p>
                  <p className="text-sm text-emerald-600 font-medium">Estimated Hours</p>
                </motion.div>
                
                <motion.div 
                  className="text-center p-6 bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl border-2 border-teal-200 shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                >
                  <Calendar className="w-10 h-10 text-teal-600 mx-auto mb-3" />
                  <p className="text-3xl font-bold text-teal-700">{costEstimate.businessDays}</p>
                  <p className="text-sm text-teal-600 font-medium">Business Days</p>
                </motion.div>
                
                <motion.div 
                  className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border-2 border-green-200 shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                >
                  <DollarSign className="w-10 h-10 text-green-600 mx-auto mb-3" />
                  <p className="text-3xl font-bold text-green-700">${costEstimate.totalCost.toLocaleString()}</p>
                  <p className="text-sm text-green-600 font-medium">Total Cost</p>
                </motion.div>
              </div>

              <div className="bg-gray-50 rounded-xl p-6 mb-8 border border-gray-200">
                <h3 className="text-xl font-semibold text-gray-800 mb-3">Delivery Timeline</h3>
                <p className="text-gray-700 text-lg">Expected completion: <strong className="text-emerald-700">{costEstimate.deliveryDate}</strong></p>
              </div>

              {/* Disclaimer */}
              <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-200 rounded-xl p-6 mb-8">
                <div className="flex items-start">
                  <AlertTriangle className="w-6 h-6 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
                  <div className="text-amber-800">
                    <p className="font-semibold mb-2 text-lg">Important Notice</p>
                    <p className="leading-relaxed">This AI-generated pricing is an initial estimate. Our human project managers will review the complexity and may <strong>adjust the final price</strong>. If there are any changes, you&apos;ll be notified via email and can request a <strong>full refund</strong> if you don&apos;t accept the <strong>revised pricing</strong>.</p>
                  </div>
                </div>
              </div>

              <motion.button
                onClick={handlePayment}
                disabled={isProcessingPayment}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-5 rounded-xl font-semibold hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center space-x-3 shadow-lg text-lg cursor-pointer relative"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isProcessingPayment ? (
                  <>
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <DollarSign className="w-6 h-6" />
                    <span>Pay ${costEstimate.totalCost.toLocaleString()}</span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/80 text-emerald-700 text-xs font-semibold shadow-sm border border-emerald-200 backdrop-blur-md">
                      <Sparkles className="w-4 h-4 mr-1" />
                      Start Project right away!
                    </span>
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        )}


        {/* Project Summary - Only show if not showing quote */}
        {!costEstimate && !isLoadingCost && (
          <ProjectSummary
            originalChallenge={projectData.originalChallenge}
            refinedDescription={projectData.refinedDescription}
            className="mb-6"
          />
        )}

      </div>
    </div>
  );
}
