import React, { useState, useEffect } from 'react';
import { 
  ChevronRight, 
  ShieldCheck, 
  LogOut, 
  Calendar, 
  Award, 
  Target, 
  Settings,
  UserPlus,
  BookHeart
} from 'lucide-react';
import { UserProfile } from '../types';
import { auth, db } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { collection, query, getDocs, where } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';

export default function MyPageView({ profile, isGuest }: { profile: UserProfile | null, isGuest?: boolean }) {
  const [stats, setStats] = useState({ diaryCount: 0, attendanceCount: 0 });
  const isAnonymous = isGuest || auth.currentUser?.isAnonymous;

  useEffect(() => {
    async function fetchStats() {
      if (!auth.currentUser) return;
      try {
        const diarySnap = await getDocs(collection(db, 'users', auth.currentUser.uid, 'diaries'));
        setStats({
          diaryCount: diarySnap.size,
          attendanceCount: profile?.points ? Math.floor(profile.points / 10) : 0
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    }
    fetchStats();
  }, [profile]);

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-xs rounded-[2.5rem] p-8 text-center shadow-2xl"
            >
              <div className="w-16 h-16 bg-rose-50 text-rose-400 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <LogOut size={32} />
              </div>
              <h3 className="text-xl font-bold text-text-main mb-2 tracking-tight">로그아웃 하시겠습니까?</h3>
              <p className="text-sm text-text-muted mb-8 leading-relaxed font-medium">쉼터에서의 기록은 계정에 안전하게 저장되어 있습니다.</p>
              
              <div className="flex flex-col gap-2">
                <button 
                  onClick={handleLogout}
                  className="w-full bg-rose-400 text-white py-4 rounded-2xl font-bold shadow-lg shadow-rose-200"
                >
                  로그아웃
                </button>
                <button 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="w-full bg-bg-soft text-text-label py-4 rounded-2xl font-bold"
                >
                  취소
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex flex-col items-center">
        <div className="relative mb-4 group cursor-pointer">
          <motion.div 
            whileHover={{ scale: 1.05, rotate: 2 }}
            className={`w-28 h-28 rounded-[2.5rem] ${isAnonymous ? 'bg-slate-200' : 'bg-brand'} overflow-hidden shadow-2xl shadow-brand/20 border-4 border-white`}
          >
             <img 
               src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.uid || 'default'}`} 
               alt="avatar" 
             />
          </motion.div>
          {!isAnonymous && (
            <div className="absolute -bottom-2 -right-2 bg-accent-pink text-white p-2.5 rounded-2xl shadow-lg border-2 border-white">
              <ShieldCheck size={20} />
            </div>
          )}
        </div>
        <h3 className="text-2xl font-bold text-text-main tracking-tight">
          {isAnonymous ? '익명 쉼터 친구' : profile?.nickname + '님'}
        </h3>
        <p className="text-text-label text-[10px] font-bold uppercase tracking-widest mt-1">
          {isAnonymous ? '둘러보는 중' : `LV. ${profile?.level} 치유 마스터`}
        </p>
      </header>

      {isAnonymous && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-brand-light/50 border border-brand/20 p-6 rounded-[2.5rem] text-center"
        >
          <div className="flex justify-center mb-3 text-brand">
            <UserPlus size={32} />
          </div>
          <p className="text-sm font-bold text-brand-dark mb-1">성장 기록을 저장하세요!</p>
          <p className="text-xs text-brand opacity-80 mb-4 px-4 leading-relaxed">익명 모드에서는 앱을 종료하면 데이터가 사라질 수 있습니다.</p>
          <button 
            onClick={() => signOut(auth)}
            className="bg-brand text-white px-6 py-3 rounded-2xl text-xs font-bold shadow-lg shadow-brand/20"
          >
            로그인/회원가입 하기
          </button>
        </motion.div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <StatCard 
          icon={BookHeart} 
          label="총 일기" 
          value={`${stats.diaryCount}개`} 
          color="bg-[#F0EAFD]" 
          textColor="text-brand" 
        />
        <StatCard 
          icon={Calendar} 
          label="출석 횟수" 
          value={`${stats.attendanceCount}회`} 
          color="bg-[#FFF0F3]" 
          textColor="text-rose-400" 
        />
      </div>

      <div className="space-y-4">
        <div>
          <h4 className="text-[10px] font-black text-text-label uppercase tracking-[0.2em] px-6 mb-2 opacity-40">성장 정보</h4>
          <div className="space-y-1">
            <MenuButton icon={Target} label="AI 성향: " value={profile?.aiType || '검사 필요'} />
            <MenuButton icon={Award} label="획득한 배지" value="0개" />
          </div>
        </div>

        <div>
          <h4 className="text-[10px] font-black text-text-label uppercase tracking-[0.2em] px-6 mb-2 opacity-40">환경 설정</h4>
          <div className="space-y-1">
            <MenuButton icon={Settings} label="설정 및 알림" />
            <button 
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full flex items-center justify-between px-6 py-5 hover:bg-white rounded-[2rem] transition-all text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-400 group-hover:bg-rose-400 group-hover:text-white transition-colors">
                  <LogOut size={20} />
                </div>
                <span className="text-sm font-bold text-text-main group-hover:text-rose-400 transition-colors tracking-tight">로그아웃</span>
              </div>
              <ChevronRight size={18} className="text-text-label opacity-40" />
            </button>
          </div>
        </div>
      </div>

      <button className="w-full text-text-label opacity-40 text-[10px] font-bold uppercase tracking-widest py-4 hover:opacity-100 transition-opacity">
        계정 탈퇴하기
      </button>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, textColor }: any) {
  return (
    <div className={`organic-card p-5 flex flex-col items-center ${color} border-white`}>
      <Icon size={18} className={`${textColor} mb-2 opacity-60`} />
      <p className={`text-[10px] font-bold ${textColor} uppercase mb-1 tracking-tighter`}>{label}</p>
      <span className="text-2xl font-bold text-text-main">{value}</span>
    </div>
  );
}

function MenuButton({ icon: Icon, label, value, hideArrow }: { icon: any, label: string, value?: string, hideArrow?: boolean }) {
  return (
    <button className="w-full flex items-center justify-between px-6 py-5 hover:bg-white rounded-[2rem] transition-all text-left group">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-2xl bg-bg-soft flex items-center justify-center text-text-label group-hover:bg-brand group-hover:text-white transition-colors">
          <Icon size={20} />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-text-main group-hover:text-brand transition-colors tracking-tight">{label}</span>
          {value && <span className="text-[10px] font-bold text-brand">{value}</span>}
        </div>
      </div>
      {!hideArrow && <ChevronRight size={18} className="text-text-label opacity-40 group-hover:text-brand transition-colors" />}
    </button>
  );
}
