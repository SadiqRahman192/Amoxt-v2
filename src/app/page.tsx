'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Sparkles, ArrowRight } from 'lucide-react';
import { extractMarkdownFromResponse } from '@/lib/markdown';
import { useRouter } from 'next/navigation';
import { usePostHogTracking } from '@/components/PostHogProvider';
import { POSTHOG_EVENTS } from '@/lib/posthog-client';

const examples = [
  "Automatically extract invoice data from emails and sync to Google Sheets for streamlined accounting.",
  "Create a workflow to process customer support tickets from email and assign them to the right team.",
  "Build an automated social media content scheduler that posts across multiple platforms at optimal times.",
  "Set up automatic lead qualification and CRM integration to improve sales team efficiency and follow-up.",
  "Automate expense report processing from receipts, including categorization and approval routing for finance.",
  "Create a system to monitor competitor pricing and update our database with real-time changes."
];

const MAX_ROWS = 5;

export default function HomePage() {
  const [challenge, setChallenge] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [buildingLogs, setBuildingLogs] = useState<string[]>([]);
  const [showSearchBar, setShowSearchBar] = useState(true);
  const [streamingChunks, setStreamingChunks] = useState<string[]>([]);
  const [currentChunkIndex, setCurrentChunkIndex] = useState(0);
  const [showMinWordsError, setShowMinWordsError] = useState(false);
  const [textareaRows, setTextareaRows] = useState(1);
  const logsEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const measurementTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const router = useRouter();
  const { trackEvent } = usePostHogTracking();

  // Helper to count words
  const countWords = (text: string) => {
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  // More robust auto-expand textarea rows calculation
  useEffect(() => {
    if (textareaRef.current && measurementTextareaRef.current && textareaRows < MAX_ROWS && challenge.length > 0) {
      const textarea = textareaRef.current;
      const measurementTextarea = measurementTextareaRef.current;
      
      // Copy the current text to the measurement textarea
      measurementTextarea.value = challenge;
      
      // Get the computed styles from the visible textarea
      const computedStyle = window.getComputedStyle(textarea);
      const lineHeight = parseInt(computedStyle.lineHeight || '24', 10);
      const paddingTop = parseInt(computedStyle.paddingTop || '0', 10);
      const paddingBottom = parseInt(computedStyle.paddingBottom || '0', 10);
      const borderTop = parseInt(computedStyle.borderTopWidth || '0', 10);
      const borderBottom = parseInt(computedStyle.borderBottomWidth || '0', 10);
      
      // Apply the same styles to the measurement textarea
      measurementTextarea.style.fontFamily = computedStyle.fontFamily;
      measurementTextarea.style.fontSize = computedStyle.fontSize;
      measurementTextarea.style.fontWeight = computedStyle.fontWeight;
      measurementTextarea.style.lineHeight = computedStyle.lineHeight;
      measurementTextarea.style.padding = computedStyle.padding;
      measurementTextarea.style.border = computedStyle.border;
      measurementTextarea.style.width = computedStyle.width;
      measurementTextarea.style.boxSizing = computedStyle.boxSizing;
      
      // Use requestAnimationFrame to ensure the measurement textarea has been rendered
      requestAnimationFrame(() => {
        // Calculate the actual content height needed
        const contentHeight = measurementTextarea.scrollHeight - paddingTop - paddingBottom - borderTop - borderBottom;
        const neededRows = Math.min(MAX_ROWS, Math.max(1, Math.ceil(contentHeight / lineHeight)));
        
        setTextareaRows(prevRows => neededRows > prevRows ? neededRows : prevRows);
      });
    }
  }, [challenge]);

  // Scroll to bottom when buildingLogs changes
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [buildingLogs]);

  // Helper to clear timeouts if needed
  const clearAllTimeouts = () => {
    // This function is kept for potential future use
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (countWords(challenge) < 10) {
      setShowMinWordsError(true);
      return;
    }
    setShowMinWordsError(false);
    if (!challenge.trim()) return;

    // Track challenge submission
    trackEvent(POSTHOG_EVENTS.CHALLENGE_SUBMITTED, {
      challengeText: challenge.trim(),
      challengeWordCount: countWords(challenge),
      challengeLength: challenge.trim().length,
    });

    setIsLoading(true);
    setShowSearchBar(false);
    setBuildingLogs([]);
    setStreamingChunks([]);
    setCurrentChunkIndex(0);
    clearAllTimeouts();

    // Start fake logging sequence and backend fetch in parallel
    const fakeSteps = [
      "🔍 Analyzing your automation challenge...",
      "🧠 Processing requirements with AI...",
      "⚙️ Identifying optimal workflow patterns...",
      "🔧 Generating technical specifications...",
      "📝 Preparing detailed documentation...",
      "🚀 Almost ready! Finalizing details...",
    ];

    // Show fake logs one by one in parallel
    let fakeLogsCancelled = false;
    const showFakeLogs = async () => {
      for (let i = 0; i < fakeSteps.length; i++) {
        if (fakeLogsCancelled) break;
        setBuildingLogs(prev => [...prev, fakeSteps[i]]);
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    };

    // Start showing fake logs (do not await)
    showFakeLogs();

    try {
      // Start backend fetch concurrently
      const response = await fetch('/api/refine-project', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ challenge: challenge.trim() }),
      });

      if (!response.ok) {
        throw new Error('Failed to start refinement process');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        let buffer = '';
        
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const eventData = JSON.parse(line.slice(6));
                
                switch (eventData.type) {
                  case 'response_start':
                    setBuildingLogs(prev => [...prev, "🤖 AI is generating your project specification..."]);
                    break;
                    
                  case 'response_chunk':
                    // Add chunks to streaming display
                    setStreamingChunks(prev => [...prev, eventData.content]);
                    setCurrentChunkIndex(prev => prev + 1);
                    break;
                    
                  case 'response_end':
                    fakeLogsCancelled = true; // Stop fake logs if still running
                    const { markdown: extractedMarkdown } = extractMarkdownFromResponse(eventData.refinedDescription);
                    // Store the project data in sessionStorage for the next page
                    sessionStorage.setItem('projectData', JSON.stringify({
                      originalChallenge: challenge.trim(),
                      refinedDescription: extractedMarkdown,
                      projectId: eventData.projectId
                    }));
                    
                    setBuildingLogs(prev => [...prev, "🔀 Redirecting to project editor..."]);
                    setTimeout(() => {
                      router.push('/project-editor');
                    }, 1000);
                    break;
                    
                  case 'error':
                    fakeLogsCancelled = true;
                    console.error('Stream error:', eventData.message);
                    setIsLoading(false);
                    setBuildingLogs([]);
                    break;
                }
              } catch (parseError) {
                console.error('Error parsing event data:', parseError);
              }
            }
          }
        }
      }
    } catch (error) {
      fakeLogsCancelled = true;
      console.error('Error:', error);
      setIsLoading(false);
      setBuildingLogs([]);
      clearAllTimeouts();
    }
  };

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

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4">
        {/* Logo and Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center mb-6">
            <Sparkles className="w-12 h-12 sm:w-16 sm:h-16 text-emerald-600 mr-2 sm:mr-4" />
            <h1 className="text-4xl sm:text-6xl lg:text-8xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              Amoxt
            </h1>
          </div>
          <p className="text-lg sm:text-xl lg:text-2xl text-gray-700 max-w-3xl font-medium px-4">
            Instantly turn your workflow ideas into real, automated solutions with AI
          </p>
          <p className="text-base sm:text-lg text-gray-500 max-w-2xl mx-auto mt-2 font-normal px-4">
            Tell us what you want to automate, and we&apos;ll show you the <strong>cost</strong>, <strong>duration</strong>, and then <strong>build it for you</strong>, so you <strong><span className="text-emerald-800">work smarter, not harder</span></strong>.
          </p>
        </motion.div>
              {/* Hidden measurement textarea for accurate height calculation */}
              <textarea
                ref={measurementTextareaRef}
                style={{
                  position: 'absolute',
                  top: '-9999px',
                  left: '-9999px',
                  visibility: 'hidden',
                  height: 'auto',
                  overflow: 'hidden',
                  whiteSpace: 'pre-wrap',
                  wordWrap: 'break-word',
                  resize: 'none',
                }}
                rows={1}
                readOnly
              />

        {/* Search Form */}
        {showSearchBar && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="w-full max-w-4xl mb-10"
          >
            <form onSubmit={handleSubmit} className="relative">
              <div className="relative group w-full">
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
                <div className="relative bg-white/90 backdrop-blur-lg rounded-2xl border-2 border-gray-200 shadow-2xl px-3 sm:px-4 py-3 sm:py-4 hover:border-emerald-300 transition-all duration-300 w-full">
                  <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 w-full">
                    <div className="flex flex-col sm:flex-row items-center gap-y-3 sm:gap-y-0 sm:gap-x-4 w-full">
                      <Search className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-600 flex-shrink-0" />
                      <div className="flex-1 flex flex-col justify-center h-full w-full">
                        <div className="flex flex-col h-full w-full">
                          <textarea
                            ref={textareaRef}
                            value={challenge}
                            onChange={(e) => {
                              setChallenge(e.target.value);
                              if (showMinWordsError) setShowMinWordsError(false);
                            }}
                            placeholder="Describe your automation challenge or workflow idea..."
                            className="flex-1 w-full text-base sm:text-lg bg-transparent border-none outline-none placeholder-gray-500 text-gray-800 font-medium resize-none overflow-auto transition-all duration-200"
                            disabled={isLoading}
                            rows={textareaRows}
                            style={{
                              height: '100%',
                              maxHeight: '200px',
                              minWidth: 0,
                            }}
                          />
                          {showMinWordsError && (
                            <div className="text-red-500 text-sm mt-2">Please enter at least 10 words to describe your challenge.</div>
                          )}
                        </div>
                      </div>
                      <motion.button
                        type="submit"
                        disabled={isLoading}
                        className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-6 sm:px-8 py-3 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:from-emerald-700 hover:to-teal-700 transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg cursor-pointer w-full sm:w-auto"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        {isLoading ? (
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <span className="hidden sm:inline">Get Started</span>
                            <span className="sm:hidden">Start</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </motion.button>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </motion.div>
        )}

        {/* Building Interface */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-2xl mt-8"
          >
            <div className="bg-gray-900/90 backdrop-blur-lg rounded-2xl border border-gray-700/20 shadow-2xl p-4 sm:p-6">
              <div className="flex items-center justify-center mb-6">
                <div className="w-6 h-6 sm:w-8 sm:h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mr-3" />
                <h3 className="text-lg sm:text-xl font-semibold text-white text-center">Refining your automation details</h3>
              </div>
              
              <div className="space-y-3 max-h-48 overflow-y-auto" style={{ position: 'relative' }}>
                {buildingLogs.map((log, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center text-gray-300 font-mono text-sm"
                  >
                    <span className="text-emerald-400 mr-2">{'>'}</span>
                    {log}
                  </motion.div>
                ))}
                {/* Dummy div for scroll-to-bottom */}
                <div ref={logsEndRef} />
              </div>

              {/* Streaming Chunks Display */}
              {streamingChunks.length > 0 && (
                <div className="mt-6 border-t border-gray-700 pt-4">
                  <h4 className="text-sm font-semibold text-gray-200 mb-3">AI is thinking...</h4>
                  <div className="relative bg-gray-800 rounded-lg p-4 max-h-32 overflow-hidden">
                    {/* Top fade effect */}
                    <div className="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-gray-800 to-transparent z-10" />
                    
                    {/* Streaming chunks with 5-line window */}
                    <div className="space-y-1 text-xs font-mono text-gray-300">
                      {(() => {
                        const startIndex = Math.max(0, currentChunkIndex - 2);
                        const endIndex = Math.min(streamingChunks.length, currentChunkIndex + 3);
                        const visibleChunks = streamingChunks.slice(startIndex, endIndex);
                        
                        return visibleChunks.map((chunk, index) => {
                          const actualIndex = startIndex + index;
                          const isCenter = actualIndex === currentChunkIndex - 1;
                          const distanceFromCenter = Math.abs(actualIndex - (currentChunkIndex - 1));
                          const opacity = distanceFromCenter === 0 ? 1 : 
                                         distanceFromCenter === 1 ? 0.7 : 
                                         distanceFromCenter === 2 ? 0.4 : 0.2;
                          
                          return (
                            <motion.div
                              key={actualIndex}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity, x: 0 }}
                              transition={{ duration: 0.2 }}
                              className={`${isCenter ? 'text-emerald-300' : 'text-gray-400'}`}
                              style={{ opacity }}
                            >
                              {chunk.trim()}
                            </motion.div>
                          );
                        });
                      })()}
                    </div>
                    
                    {/* Bottom fade effect */}
                    <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-gray-800 to-transparent z-10" />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Examples - Simple text format */}
        {!isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="w-full max-w-4xl px-4"
          >
            <p className="text-center text-gray-600 mb-6 font-medium text-sm sm:text-base">
              <span className="block sm:inline mb-2 sm:mb-0">Try examples:</span>
              <span className="block sm:inline">
                {examples.slice(0, 3).map((example, index) => (
                  <span key={index} className="block sm:inline mb-1 sm:mb-0">
                    <button
                      onClick={() => {
                        setChallenge(example);
                        trackEvent(POSTHOG_EVENTS.EXAMPLE_CLICKED, {
                          exampleText: example,
                          exampleIndex: index,
                        });
                      }}
                      className="text-emerald-600 hover:text-emerald-700 underline mx-1 font-medium cursor-pointer text-sm sm:text-base"
                    >
                      {example.split(' ').slice(0, 4).join(' ')}...
                    </button>
                    {index < 2 && <span className="hidden sm:inline"> • </span>}
                  </span>
                ))}
              </span>
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
