'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { CheckCircle, Calendar, Mail, Sparkles } from 'lucide-react';
import { CONTACT } from '@/lib/constants';
import { usePostHogTracking } from '@/components/PostHogProvider';
import { POSTHOG_EVENTS } from '@/lib/posthog-client';

interface PaymentData {
  projectId: string;
  amount: number;
  deliveryDate: string;
}

// Separate component that uses useSearchParams
function PaymentSuccessContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const { trackEvent } = usePostHogTracking();

  useEffect(() => {
    if (sessionId) {
      // Verify payment and get project details
      verifyPayment(sessionId);
    } else {
      setIsLoading(false);
    }
  }, [sessionId]);

  const verifyPayment = async (sessionId: string) => {
    try {
      const response = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId }),
      });

      if (response.ok) {
        const data = await response.json();
        setPaymentData(data);
        
        // Track payment completed
        trackEvent(POSTHOG_EVENTS.PAYMENT_COMPLETED, {
          projectId: data.projectId,
          amount: data.amount,
          deliveryDate: data.deliveryDate,
          sessionId,
        });
        
        // Track project created
        trackEvent(POSTHOG_EVENTS.PROJECT_CREATED, {
          projectId: data.projectId,
          status: 'paid',
          amount: data.amount,
        });
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Verifying payment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-100">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-lg border-b border-white/20 p-3 sm:p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center">
            <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-emerald-600 mr-2" />
            <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              Amoxt
            </h1>
          </div>
        </div>
      </div>

      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <motion.div
          className="absolute top-20 left-20 w-96 h-96 bg-gradient-to-r from-emerald-200/30 to-teal-200/30 rounded-full blur-3xl"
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
          className="absolute bottom-20 right-20 w-80 h-80 bg-gradient-to-r from-green-200/30 to-emerald-200/30 rounded-full blur-3xl"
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
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-3 sm:px-4 py-6 sm:py-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="max-w-2xl w-full"
        >
          {/* Success Icon */}
          <div className="text-center mb-6 sm:mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
              className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full mb-4 sm:mb-6"
            >
              <CheckCircle className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
            </motion.div>
            
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mb-4"
            >
              Payment Successful!
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="text-lg sm:text-xl text-gray-600 px-2"
            >
              Thank you for choosing Amoxt for your automation needs
            </motion.p>
          </div>

          {/* Payment Details Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="bg-white/80 backdrop-blur-lg rounded-xl border border-white/20 shadow-xl p-4 sm:p-8 mb-6 sm:mb-8"
          >
            <h2 className="text-xl sm:text-2xl font-semibold text-gray-800 mb-4 sm:mb-6">What happens next?</h2>
            
            <div className="space-y-6">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                  <span className="text-emerald-600 font-semibold text-sm">1</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Project Review</h3>
                  <p className="text-gray-600">Our human project managers will review your automation requirements and may contact you within 24 hours if any adjustments to complexity or pricing are needed.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                  <span className="text-teal-600 font-semibold text-sm">2</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Development Begins</h3>
                  <p className="text-gray-600">Once approved, our expert developers will start building your custom automation solution according to your specifications.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-green-600 font-semibold text-sm">3</span>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Delivery & Support</h3>
                  <p className="text-gray-600">We&apos;ll deliver your completed automation solution and provide ongoing support to ensure everything works perfectly.</p>
                </div>
              </div>
            </div>

            {paymentData && (
              <div className="mt-8 pt-6 border-t border-gray-200">
                <h3 className="font-semibold text-gray-800 mb-4">Project Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Project ID:</span>
                    <span className="ml-2 font-mono text-gray-800">{paymentData.projectId}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Amount Paid:</span>
                    <span className="ml-2 font-semibold text-gray-800">${paymentData.amount}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Estimated Delivery:</span>
                    <span className="ml-2 text-gray-800">{paymentData.deliveryDate}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Payment Status:</span>
                    <span className="ml-2 text-green-600 font-semibold">Completed</span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Contact Information */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1 }}
            className="bg-white/80 backdrop-blur-lg rounded-xl border border-white/20 shadow-xl p-6"
          >
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Need to get in touch?</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                <Mail className="w-5 h-5 text-emerald-600" />
                <div>
                  <p className="text-sm text-gray-500">Email us at</p>
                  <p className="font-semibold text-gray-800">{CONTACT.EMAIL}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                {/* WhatsApp SVG icon */}
                <span className="w-5 h-5 text-green-600 flex items-center justify-center">
                  <svg viewBox="0 0 32 32" fill="currentColor" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16 3C9.373 3 4 8.373 4 15c0 2.385.832 4.584 2.236 6.393L4 29l7.828-2.18C13.41 27.6 14.686 28 16 28c6.627 0 12-5.373 12-12S22.627 3 16 3zm0 22c-1.18 0-2.34-.207-3.438-.615l-.246-.09-4.65 1.294 1.25-4.51-.16-.23C7.13 18.13 6.5 16.6 6.5 15c0-5.238 4.262-9.5 9.5-9.5s9.5 4.262 9.5 9.5-4.262 9.5-9.5 9.5zm5.13-6.13c-.28-.14-1.65-.81-1.9-.9-.25-.09-.43-.14-.61.14-.18.28-.7.9-.86 1.08-.16.18-.32.2-.6.07-.28-.14-1.18-.44-2.25-1.4-.83-.74-1.39-1.65-1.55-1.93-.16-.28-.02-.43.12-.57.13-.13.28-.32.42-.48.14-.16.18-.28.28-.46.09-.18.05-.34-.02-.48-.07-.14-.61-1.47-.84-2.01-.22-.53-.45-.46-.62-.47-.16-.01-.34-.01-.52-.01-.18 0-.48.07-.73.34-.25.27-.97.95-.97 2.3 0 1.35.99 2.65 1.13 2.83.14.18 1.95 2.98 4.73 4.06.66.28 1.18.45 1.58.58.66.21 1.26.18 1.73.11.53-.08 1.65-.67 1.88-1.32.23-.65.23-1.2.16-1.32-.07-.12-.25-.19-.53-.33z" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm text-gray-500">Call us on WhatsApp</p>
                  <p className="font-semibold text-gray-800">{CONTACT.WHATSAPP}</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Important Notice */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.3 }}
            className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4"
          >
            <div className="flex items-start">
              <Calendar className="w-5 h-5 text-yellow-600 mr-2 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-yellow-800">
                <p className="font-semibold mb-1">Pricing Adjustment Policy</p>
                <p>If our project managers determine that additional complexity requires pricing adjustments, you&apos;ll be notified via email. You can accept the new pricing or request a full refund at no additional cost.</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

// Loading fallback component
function PaymentSuccessLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-100 flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600">Loading payment details...</p>
      </div>
    </div>
  );
}

// Main page component with Suspense boundary
export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentSuccessLoading />}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
