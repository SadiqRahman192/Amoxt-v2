'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Send, Paperclip, FileText, ArrowRight, Sparkles, AlertCircle, Info, MessageCircle } from 'lucide-react';
import { extractMarkdownFromResponse } from '@/lib/markdown';
import { FILE_UPLOAD } from '@/lib/constants';
import MarkdownEditor from './MarkdownEditor';
import { usePostHogTracking } from '@/components/PostHogProvider';
import { POSTHOG_EVENTS } from '@/lib/posthog-client';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ProjectData {
  projectId: string;
  originalChallenge: string;
  refinedDescription: string;
  conversations?: Message[];
  attachments?: Array<{
    name: string;
    size: number;
    type: string;
    s3Key?: string;
    s3Url?: string;
  }>;
}

// Utility to remove query params from a URL string
function removeUrlQueryParams(url: string): string {
  return url.split('?')[0];
}

export default function ProjectEditorPage() {
  const [projectData, setProjectData] = useState<ProjectData | null>(null);
  const [editorContent, setEditorContent] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [showInfoMobile, setShowInfoMobile] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatSectionRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { trackEvent } = usePostHogTracking();

  // File validation constants
  const MAX_FILE_SIZE = FILE_UPLOAD.MAX_FILE_SIZE;
  const MAX_FILES = FILE_UPLOAD.MAX_FILES;
  // const ALLOWED_TYPES = [
  //   'application/pdf',
  //   'application/msword',
  //   'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  //   'application/vnd.ms-excel',
  //   'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  //   'image/png',
  //   'image/jpeg',
  //   'image/jpg',
  //   'video/mp4',
  //   'video/quicktime',
  // ];

  useEffect(() => {
    // Load project data from sessionStorage
    const storedData = sessionStorage.getItem('projectData');
    if (storedData) {
      const data = JSON.parse(storedData);
      setProjectData(data);
      setEditorContent(data.refinedDescription);
      
      // Track project editor loaded
      trackEvent(POSTHOG_EVENTS.PROJECT_EDITOR_LOADED, {
        projectId: data.projectId,
        originalChallengeLength: data.originalChallenge?.length || 0,
        refinedDescriptionLength: data.refinedDescription?.length || 0,
      });
    } else {
      // Redirect back to home if no project data
      router.push('/');
    }
  }, [router, trackEvent]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || isLoading) return;

    // Track AI chat message sent
    trackEvent(POSTHOG_EVENTS.AI_CHAT_MESSAGE_SENT, {
      projectId: projectData?.projectId,
      messageLength: newMessage.trim().length,
      conversationLength: messages.length,
    });

    // Use markdown content directly for sending
    const markdownContent = editorContent;
    const userMessageText = newMessage;
    
    const userMessage: Message = {
      role: 'user',
      content: userMessageText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setNewMessage('');
    setIsLoading(true);

    // Create placeholder assistant message that will be updated with streaming content
    const assistantMessage: Message = {
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, assistantMessage]);

    try {
      const response = await fetch('/api/chat-project', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: projectData?.projectId,
          projectDescription: markdownContent,
          conversationHistory: messages,
          userMessage: userMessageText,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        let buffer = '';
        let fullResponse = '';
        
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
                    // Message placeholder is already created
                    break;
                    
                  case 'response_chunk':
                    fullResponse += eventData.content;
                    // Update the last message (assistant message) with streaming content
                    setMessages(prev => {
                      const updated = [...prev];
                      if (updated.length > 0) {
                        updated[updated.length - 1] = {
                          ...updated[updated.length - 1],
                          content: fullResponse
                        };
                      }
                      return updated;
                    });
                    break;
                    
                  case 'response_end':
                    // Extract markdown and message from AI response
                    const { markdown: extractedMarkdown, message: assistantMessageText } = extractMarkdownFromResponse(fullResponse);
                    
                    // Update the final message content
                    setMessages(prev => {
                      const updated = [...prev];
                      if (updated.length > 0) {
                        updated[updated.length - 1] = {
                          ...updated[updated.length - 1],
                          content: assistantMessageText
                        };
                      }
                      return updated;
                    });

                    if(extractedMarkdown) {
                      // Track project refined
                      trackEvent(POSTHOG_EVENTS.PROJECT_REFINED, {
                        projectId: projectData?.projectId,
                        newDescriptionLength: extractedMarkdown.length,
                        conversationLength: messages.length + 1,
                      });
                      
                      sessionStorage.setItem('projectData', JSON.stringify({
                        ...projectData,
                        refinedDescription: extractedMarkdown,
                      }));
                      setEditorContent(extractedMarkdown);
                    }
                    break;
                    
                  case 'error':
                    console.error('Stream error:', eventData.message);
                    // Remove the placeholder assistant message on error
                    setMessages(prev => prev.slice(0, -1));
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
      console.error('Error sending message:', error);
      // Remove the placeholder assistant message on error
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  };

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return `File "${file.name}" exceeds maximum size of 100MB`;
    }
    // if (!ALLOWED_TYPES.includes(file.type)) {
    //   return `File type "${file.type}" is not allowed for "${file.name}"`;
    // }
    return null;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const errors: string[] = [];
    const validFiles: File[] = [];

    // Check total file count
    if (attachments.length + files.length > MAX_FILES) {
      errors.push(`Maximum ${MAX_FILES} files allowed. You currently have ${attachments.length} files.`);
      setUploadErrors(errors);
      return;
    }

    // Validate each file
    files.forEach(file => {
      const error = validateFile(file);
      if (error) {
        errors.push(error);
      } else {
        validFiles.push(file);
      }
    });

    if (errors.length > 0) {
      setUploadErrors(errors);
    } else {
      setUploadErrors([]);
      setAttachments(prev => [...prev, ...validFiles]);
      
      // Track file upload
      validFiles.forEach((file) => {
        trackEvent(POSTHOG_EVENTS.FILE_UPLOADED, {
          projectId: projectData?.projectId,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          totalAttachments: attachments.length + validFiles.length,
        });
      });
    }

    // Reset file input
    if (event.target) {
      event.target.value = '';
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // Replace uploadFileToS3 to use POST with form fields
  const uploadFileToS3 = async (
    file: File,
    postUrl: string,
    fields: Record<string, string>
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      // Add all fields from the POST policy
      Object.entries(fields).forEach(([key, value]) => {
        formData.append(key, value);
      });
      // Add the file last
      formData.append('file', file);

      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(prev => ({
            ...prev,
            [file.name]: progress
          }));
        }
      });
      xhr.addEventListener('load', () => {
        // S3/MinIO returns 204 No Content for successful POST
        if (xhr.status === 204) {
          resolve();
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      });
      xhr.addEventListener('error', () => {
        reject(new Error('Upload failed'));
      });
      xhr.open('POST', postUrl);
      xhr.send(formData);
    });
  };

  const handleProceedToQuote = async () => {
    // Track proceed to quote clicked
    trackEvent(POSTHOG_EVENTS.PROCEED_TO_QUOTE_CLICKED, {
      projectId: projectData?.projectId,
      attachmentCount: attachments.length,
      conversationLength: messages.length,
      descriptionLength: editorContent.length,
    });

    if (attachments.length === 0) {
      // No files to upload, proceed directly
      const updatedData = {
        ...projectData,
        refinedDescription: editorContent,
        conversations: messages,
        attachments: [],
      };
      sessionStorage.setItem('projectData', JSON.stringify(updatedData));
      router.push('/project-quote');
      return;
    }

    setIsUploading(true);
    setUploadErrors([]);

    try {
      // Get user email from session storage (we'll need this for the API)
      const storedData = sessionStorage.getItem('projectData');
      if (!storedData) {
        throw new Error('Project data not found');
      }
      
      // Get presigned POST policies for all files
      const response = await fetch('/api/upload-presigned-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          files: attachments.map(file => ({
            name: file.name,
            size: file.size,
            type: file.type,
          })),
          projectId: projectData?.projectId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get upload POST policies');
      }

      const { uploadUrls } = await response.json();

      // Upload all files using POST
      const uploadPromises = attachments.map(async (file, index) => {
        const uploadData = uploadUrls[index];
        await uploadFileToS3(file, uploadData.postUrl, uploadData.fields);
        return {
          name: file.name,
          size: file.size,
          type: file.type,
          s3Key: uploadData.objectKey,
          s3Url: removeUrlQueryParams(uploadData.postUrl + '/' + uploadData.objectKey),
        };
      });

      const uploadedAttachments = await Promise.all(uploadPromises);

      // Store updated project data with S3 URLs
      const updatedData = {
        ...projectData,
        refinedDescription: editorContent,
        conversations: messages,
        attachments: uploadedAttachments,
      };
      
      sessionStorage.setItem('projectData', JSON.stringify(updatedData));
      router.push('/project-quote');

    } catch (error) {
      console.error('Upload error:', error);
      setUploadErrors([error instanceof Error ? error.message : 'Upload failed']);
    } finally {
      setIsUploading(false);
      setUploadProgress({});
    }
  };

  const scrollToChat = () => {
    chatSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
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
    <div className="min-h-screen bg-white relative">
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
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex flex-col">
            {/* Logo */}
            <div className="flex items-center mb-2">
              <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-600 mr-2 sm:mr-3" />
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Amoxt
              </h1>
            </div>
          </div>
          <motion.button
            onClick={handleProceedToQuote}
            disabled={isUploading}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-4 sm:px-8 py-2 sm:py-3 rounded-xl font-semibold hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center space-x-2 shadow-lg cursor-pointer text-sm sm:text-base"
            whileHover={{ scale: isUploading ? 1 : 1.05 }}
            whileTap={{ scale: isUploading ? 1 : 0.95 }}
          >
            {isUploading ? (
              <>
                <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span className="hidden sm:inline">Uploading Files...</span>
                <span className="sm:hidden">Uploading...</span>
              </>
            ) : (
              <>
                <span className="hidden sm:inline">Get Quote</span>
                <span className="sm:hidden">Quote</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </>
            )}
          </motion.button>
        </div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto p-3 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
        {/* Document Editor */}
        <div className="lg:col-span-2 relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
          <div className="relative bg-white/90 backdrop-blur-lg rounded-2xl border-2 border-gray-200 shadow-2xl overflow-hidden hover:border-emerald-300 transition-all duration-300">
            <div className="p-4 sm:p-6 border-b border-gray-200 relative">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-800">Project Description</h2>
              <p className="text-sm sm:text-base text-gray-600">Refine your automation project details</p>
              
              {/* AI Chat Button - Mobile Only */}
              <button
                onClick={scrollToChat}
                className="lg:hidden absolute top-4 right-4 bg-black text-white px-3 py-2 rounded-xl font-medium hover:bg-gray-900 transition-all duration-200 flex items-center space-x-2 shadow-lg cursor-pointer text-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>AI Chat</span>
              </button>
            </div>
            
            <div className="min-h-[600px] sm:min-h-[800px] lg:h-[calc(100%-120px)]">
              {editorContent && (
                <MarkdownEditor
                  value={editorContent}
                  onChange={setEditorContent}
                />
              )}
            </div>

            {/* File Attachments */}
            <div className="p-6 border-t border-gray-200 bg-gray-50/50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-700">Attachments</h3>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={attachments.length >= MAX_FILES}
                  className="flex items-center space-x-2 text-emerald-600 hover:text-emerald-700 text-sm font-medium cursor-pointer transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Add Files</span>
                </button>
              </div>

              {/* Informational Content - Desktop */}
              {attachments.length === 0 && (
                <>
                  {/* Desktop Info */}
                  <div className="hidden sm:block mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                    <div className="flex items-start space-x-2">
                      <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium mb-1">Upload Resources</p>
                        <p>You can upload mockups, PDFs, videos, or any files that help explain your automation requirements. This helps us better understand your project needs and provide more accurate estimates.</p>
                        <p className="mt-2 text-xs text-blue-600">
                          Max {MAX_FILES} files • 100MB per file • Supported: PDF, DOC, XLS, PNG, JPG, MP4, MOV
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Mobile Info - Collapsible */}
                  <div className="sm:hidden mb-4">
                    <button
                      onClick={() => setShowInfoMobile(!showInfoMobile)}
                      className="w-full p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between hover:bg-blue-100 transition-colors duration-200"
                    >
                      <div className="flex items-center space-x-2">
                        <Info className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-800">Upload Resources</span>
                      </div>
                      <div className={`w-4 h-4 text-blue-600 transition-transform duration-200 ${showInfoMobile ? 'rotate-180' : ''}`}>
                        ▼
                      </div>
                    </button>
                    
                    {showInfoMobile && (
                      <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                        <div className="text-sm text-blue-800">
                          <p className="mb-2">You can upload mockups, PDFs, videos, or any files that help explain your automation requirements. This helps us better understand your project needs and provide more accurate estimates.</p>
                          <p className="text-xs text-blue-600">
                            Max {MAX_FILES} files • 100MB per file • Supported: PDF, DOC, XLS, PNG, JPG, MP4, MOV
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Upload Errors */}
              {uploadErrors.length > 0 && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-red-800">
                      <p className="font-medium mb-1">Upload Errors</p>
                      <ul className="space-y-1">
                        {uploadErrors.map((error, index) => (
                          <li key={index} className="text-xs">• {error}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
              
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.mp4,.mov"
              />

              {attachments.length > 0 && (
                <div className="space-y-3">
                  {attachments.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-200 shadow-sm">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-5 h-5 text-emerald-600" />
                        <div className="flex flex-col">
                          <span className="text-sm text-gray-800 font-medium">{file.name}</span>
                          <span className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                          {/* Upload Progress */}
                          {isUploading && (
                            <div className="mt-1 flex items-center space-x-2">
                              <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                  className="h-2 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-300"
                                  style={{ width: `${uploadProgress[file.name] || 0}%` }}
                                />
                              </div>
                              <span className="text-xs text-gray-500 w-8 text-right">
                                {uploadProgress[file.name] ? `${uploadProgress[file.name]}%` : '0%'}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => removeAttachment(index)}
                        className="text-red-500 hover:text-red-600 text-sm font-medium cursor-pointer transition-colors duration-200"
                        disabled={isUploading}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <div className="text-xs text-gray-500 mt-2">
                    {attachments.length} of {MAX_FILES} files selected. Files will be uploaded when you click &quot;Get Quote&quot;.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chat Interface */}
        <div ref={chatSectionRef} className="relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300" />
          <div className="relative bg-white/90 backdrop-blur-lg rounded-2xl border-2 border-gray-200 shadow-2xl flex flex-col hover:border-emerald-300 transition-all duration-300">
            <div className="p-4 sm:p-6 border-b border-gray-200">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-800">AI Assistant</h2>
              <p className="text-sm sm:text-base text-gray-600">Refine your project with AI guidance</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 max-h-[300px] sm:max-h-[400px] lg:max-h-[calc(100vh-340px)]">
              {messages.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  <p className="text-lg">Start a conversation to refine your project!</p>
                  <p className="text-sm mt-2">Ask questions, request clarifications, or get suggestions.</p>
                </div>
              )}
              
              {messages.map((message, index) => {
                if (!message.content || message.content.trim() === "") return null;
                return (
                  <div
                    key={index}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-4 rounded-xl shadow-sm ${
                        message.role === 'user'
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white'
                          : 'bg-gray-50 text-gray-800 border border-gray-200'
                      }`}
                    >
                      <div 
                        className={`text-sm whitespace-pre-wrap prose prose-sm max-w-none ${
                          message.role === 'user' ? 'prose-invert' : ''
                        }`}
                        dangerouslySetInnerHTML={{ __html: message.content }}
                      />
                      <p className={`text-xs mt-2 ${
                        message.role === 'user' ? 'text-emerald-100' : 'text-gray-500'
                      }`}>
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                );
              })}
              
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl shadow-sm">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-6 border-t border-gray-200">
              <div className="flex space-x-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask about your project..."
                  className="flex-1 p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 text-gray-800 placeholder-gray-500 transition-all duration-200 hover:border-emerald-300"
                  disabled={isLoading}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || isLoading}
                  className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-3 rounded-xl hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg cursor-pointer"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
