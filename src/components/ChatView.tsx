import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, ChevronLeft, Sparkles, User, Brain, Zap, Heart, Moon } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { collection, addDoc, query, orderBy, limit, onSnapshot, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { getGeminiResponse, AlType } from '../lib/gemini';
import { ChatMessage, ViewType, UserProfile } from '../types';
import ReactMarkdown from 'react-markdown';

interface ChatViewProps {
  setView: (view: ViewType) => void;
  profile: UserProfile | null;
  isGuest?: boolean;
}

export default function ChatView({ setView, profile, isGuest }: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const aiType = profile?.aiType || '공감형 AI';
  
  const getAiIcon = () => {
    switch (aiType) {
      case '해결형 AI': return Zap;
      case '공감형 AI': return Heart;
      case '활발형 AI': return Sparkles;
      case '차분형 AI': return Moon;
      case '혼합형 AI': return Brain;
      default: return Heart;
    }
  };
  const AiIcon = getAiIcon();

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'users', auth.currentUser.uid, 'chats'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );

    const path = `users/${auth.currentUser.uid}/chats`;
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(msgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth'
    });
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!inputText.trim() || !auth.currentUser) return;

    const userMsg = inputText;
    setInputText('');
    
    // Save user message
    const chatCol = collection(db, 'users', auth.currentUser.uid, 'chats');
    await addDoc(chatCol, {
      userId: auth.currentUser.uid,
      role: 'user',
      content: userMsg,
      createdAt: serverTimestamp()
    });

    setIsTyping(true);

    // Get AI response
    // Prepare history for Gemini
    const history = messages.slice(-10).map(m => ({
      role: m.role,
      parts: [{ text: m.content }]
    }));

    const aiResponse = await getGeminiResponse(userMsg, history, aiType);

    // Save AI message
    await addDoc(chatCol, {
      userId: auth.currentUser.uid,
      role: 'model',
      content: aiResponse,
      createdAt: serverTimestamp()
    });

    setIsTyping(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      {/* Header */}
      <header className="flex items-center justify-between mb-6">
        <button onClick={() => setView('home')} className="p-3 bg-white rounded-2xl shadow-sm border border-brand-light transition-colors group">
          <ChevronLeft size={20} className="text-brand group-hover:-translate-x-1 transition-transform" />
        </button>
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 bg-brand rounded-2xl flex items-center justify-center text-white shadow-xl border-4 border-white mb-1">
            <AiIcon size={28} />
          </div>
          <div className="text-center">
            <span className="text-[10px] uppercase font-bold text-brand block tracking-widest leading-none">AI 친구</span>
            <span className="text-sm font-bold text-text-main tracking-tight">{aiType} 마음이</span>
          </div>
        </div>
        <div className="w-12" /> {/* Spacer */}
      </header>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-6 px-1 scrollbar-none pb-10"
      >
        {isGuest && (
          <div className="bg-brand-light/30 border border-brand/20 p-3 rounded-2xl flex items-center gap-2 mb-4">
            <Sparkles className="text-brand shrink-0" size={14} />
            <p className="text-[10px] text-brand-dark font-medium">익명 대화는 로그아웃 시 삭제될 수 있습니다. 기록을 보관하려면 로그인해 주세요.</p>
          </div>
        )}
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-8">
            <div className="w-24 h-24 bg-brand-light/30 rounded-[3rem] flex items-center justify-center mb-6 relative">
              <AiIcon className="text-brand" size={40} />
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute inset-0 bg-brand rounded-[3rem] -z-10 blur-xl opacity-20"
              />
            </div>
            <p className="serif-quote text-text-muted text-lg leading-relaxed">
              안녕! 나는 {aiType} 마음이야.<br />오늘 무슨 일이 있었는지 나에게 다 말해주겠니?
            </p>
          </div>
        )}

        <AnimatePresence>
          {messages.map((msg, idx) => (
            <motion.div
              key={msg.id || idx}
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-[85%] px-5 py-4 rounded-3xl text-sm font-medium leading-relaxed shadow-sm ${
                  msg.role === 'user' 
                    ? 'bg-brand text-white rounded-tr-none' 
                    : 'bg-white text-text-main rounded-tl-none border border-brand-light'
                }`}
              >
                <div className="markdown-body">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isTyping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="bg-white px-5 py-4 rounded-3xl rounded-tl-none border border-brand-light shadow-sm flex items-center gap-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ y: [0, -4, 0] }}
                  transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
                  className="w-1.5 h-1.5 bg-brand-dark rounded-full"
                />
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Input */}
      <div className="pt-4 flex items-center gap-2">
        <div className="flex-1 bg-white rounded-[2rem] border border-brand-light shadow-inner px-4 py-1 flex items-center group focus-within:border-brand/40 transition-all">
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="마음이에게 이야기를 들려주세요..."
            className="flex-1 outline-none px-4 py-3 text-sm text-text-main bg-transparent placeholder:text-text-label/50"
          />
        </div>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleSend}
          disabled={!inputText.trim() || isTyping}
          className={`p-4 rounded-2xl shadow-lg transition-all active:scale-95 ${
            inputText.trim() ? 'bg-brand text-white shadow-brand/20' : 'bg-white text-text-label border border-brand-light'
          }`}
        >
          <Send size={20} />
        </motion.button>
      </div>
    </div>
  );
}
