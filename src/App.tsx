/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, 
  MessageSquare, 
  BookHeart, 
  PawPrint, 
  Phone, 
  User, 
  Heart,
  ChevronRight,
  X,
  Send
} from 'lucide-react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { ViewType, UserProfile, Pet } from './types';
import { handleFirestoreError, OperationType } from './lib/firestore-errors';

// Page Components (will be defined in their own files for cleanliness)
import HomeView from './components/HomeView';
import ChatView from './components/ChatView';
import DiaryView from './components/DiaryView';
import PetView from './components/PetView';
import CounselView from './components/CounselView';
import MyPageView from './components/MyPageView';
import PsychTestView from './components/PsychTestView';
import LandingView from './components/LandingView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<ViewType>('home');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          setCurrentUser(user);
          // Fetch profile
          const userDoc = doc(db, 'users', user.uid);
          try {
            const userSnap = await getDoc(userDoc);
            if (userSnap.exists()) {
              setProfile(userSnap.data() as UserProfile);
            } else {
              // New User
              const newProfile: UserProfile = {
                uid: user.uid,
                nickname: user.displayName || '익명의 친구',
                level: 1,
                points: 0,
                createdAt: new Date().toISOString()
              };
              await setDoc(userDoc, newProfile);
              setProfile(newProfile);
            }
          } catch (error) {
            // If it's a new user, maybe rules haven't propagated or there's a permission issue
            console.error('Profile sync error:', error);
            handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
          }
        } else {
          setCurrentUser(null);
          setProfile(null);
          setActiveView('home');
        }
      } catch (err) {
        console.error('Auth state change error:', err);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-brand-light">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          <Heart className="w-12 h-12 text-brand fill-brand/30" />
        </motion.div>
      </div>
    );
  }

  if (!currentUser) {
    return <LandingView onComplete={() => {}} />;
  }

  const isGuest = currentUser?.isAnonymous;

  const renderView = () => {
    switch (activeView) {
      case 'home': return <HomeView setView={setActiveView} profile={profile} isGuest={isGuest} />;
      case 'chat': return <ChatView setView={setActiveView} profile={profile} isGuest={isGuest} />;
      case 'diary': return <DiaryView isGuest={isGuest} />;
      case 'pet': return <PetView isGuest={isGuest} />;
      case 'counsel': return <CounselView />;
      case 'mypage': return <MyPageView profile={profile} isGuest={isGuest} />;
      case 'test': return <PsychTestView setView={setActiveView} />;
      default: return <HomeView setView={setActiveView} profile={profile} isGuest={isGuest} />;
    }
  };

  return (
    <div className="max-w-md mx-auto h-screen bg-bg-soft flex flex-col relative overflow-hidden shadow-2xl">
      {/* Content Area */}
      <main className="flex-1 overflow-y-auto pb-24 px-6 pt-12 scrollbar-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.3 }}
            className="h-full"
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="absolute bottom-0 left-0 right-0 bg-white border-t border-brand-light flex justify-between px-6 py-4 rounded-t-[42px] shadow-lg z-50">
        {[
          { icon: Home, label: '홈', view: 'home' },
          { icon: MessageSquare, label: '상담', view: 'chat' },
          { icon: PawPrint, label: '동물', view: 'pet' },
          { icon: BookHeart, label: '일기', view: 'diary' },
          { icon: User, label: '마이', view: 'mypage' },
        ].map((item) => {
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              onClick={() => setActiveView(item.view as ViewType)}
              className="flex flex-col items-center gap-1 group"
            >
              <div 
                className={`p-2 rounded-2xl transition-all ${
                  isActive ? 'bg-brand text-white shadow-sm' : 'text-text-label group-hover:text-brand'
                }`}
              >
                <item.icon size={22} />
              </div>
              <span className={`text-[10px] font-bold ${isActive ? 'text-brand' : 'text-text-label opacity-60'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
