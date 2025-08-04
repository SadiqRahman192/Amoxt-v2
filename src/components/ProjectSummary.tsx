'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ProjectSummaryProps {
  originalChallenge: string;
  refinedDescription: string;
  className?: string;
}

export default function ProjectSummary({ 
  originalChallenge, 
  refinedDescription, 
  className = "" 
}: ProjectSummaryProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative group ${className}`}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
      <div className="relative bg-white/90 backdrop-blur-lg rounded-2xl border-2 border-gray-200 shadow-2xl p-4 sm:p-8 hover:border-emerald-300 transition-all duration-300">
        <h2 className="text-xl sm:text-2xl font-semibold text-gray-800 mb-4 sm:mb-6">Project Summary</h2>
        
        <div className="bg-gray-50 rounded-xl p-4 sm:p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-3">Original Challenge:</p>
          <p className="text-gray-800 mb-4 sm:mb-6 text-base sm:text-lg leading-relaxed">{originalChallenge}</p>
          
          <p className="text-sm font-medium text-gray-600 mb-3">Refined Description:</p>
          
          <div className="relative">
            <motion.div
              className={`text-gray-800 prose prose-sm max-w-none overflow-hidden leading-relaxed ${
                !isExpanded ? 'max-h-[200px]' : 'overflow-y-auto max-h-[600px]'
              }`}
              animate={{ 
                maxHeight: isExpanded ? '600px' : '200px'
              }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              <div 
                dangerouslySetInnerHTML={{ 
                  __html: refinedDescription.replace(/\n/g, '<br>') 
                }}
              />
            </motion.div>
            
            {/* Fade overlay when collapsed */}
            <AnimatePresence>
              {!isExpanded && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-gray-50 to-transparent pointer-events-none"
                />
              )}
            </AnimatePresence>
          </div>
          
          {/* Show More/Less Button */}
          <motion.button
            onClick={() => setIsExpanded(!isExpanded)}
            className="mt-6 flex items-center space-x-2 text-emerald-600 hover:text-emerald-700 transition-colors duration-200 font-medium cursor-pointer"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <span>{isExpanded ? 'Show Less' : 'Show More'}</span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
