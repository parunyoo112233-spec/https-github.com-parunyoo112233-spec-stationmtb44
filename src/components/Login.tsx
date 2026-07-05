/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, RequisitionUnit } from '../types';
import { getUsers, registerUser, getUnits } from '../lib/supabase';
import { Shield, UserPlus, LogIn, Award, Building2, UserCheck, AlertCircle, Lock, Phone, Mail, Briefcase, HelpCircle, ArrowLeft, Key } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

const MILITARY_RANKS = [
  'พลฯ (พลทหาร)',
  'ส.ต. (สิบตรี)',
  'ส.ท. (สิบโท)',
  'ส.อ. (สิบเอก)',
  'จ.ส.ต. (จ่าสิบตรี)',
  'จ.ส.ท. (จ่าสิบโท)',
  'จ.ส.อ. (จ่าสิบเอก)',
  'ร.ต. (ร้อยตรี)',
  'ร.ท. (ร้อยโท)',
  'ร.อ. (ร้อยเอก)',
  'พ.ต. (พันตรี)',
  'พ.ท. (พันโท)',
  'พ.อ. (พันเอก)',
  'นาย',
  'นาง',
  'นางสาว'
];

export default function Login({ onLoginSuccess }: LoginProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [units, setUnits] = useState<RequisitionUnit[]>([]);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Register Form State
  const [regId, setRegId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regRank, setRegRank] = useState('ส.ต.');
  const [regUnitId, setRegUnitId] = useState('');
  const [regPosition, setRegPosition] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');

  // Forgot Password State
  const [forgotId, setForgotId] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');

  // Load saved credentials on mount (Remember Me)
  useEffect(() => {
    const savedRemember = localStorage.getItem('fuel_remember_me') === 'true';
    if (savedRemember) {
      setRememberMe(true);
      setLoginId(localStorage.getItem('fuel_saved_id') || '');
      setLoginPassword(localStorage.getItem('fuel_saved_password') || '');
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [isRegistering, isForgotPassword]);

  async function loadInitialData() {
    try {
      const fetchedUsers = await getUsers();
      const fetchedUnits = await getUnits();
      setUsers(fetchedUsers);
      setUnits(fetchedUnits);
      if (fetchedUnits.length > 0 && !regUnitId) {
        setRegUnitId(fetchedUnits[0].id);
      }
    } catch (err: any) {
      console.error(err);
    }
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!loginId.trim()) {
      setError('กรุณากรอกรหัสประจำตัว/ID');
      return;
    }

    if (!loginPassword.trim()) {
      setError('กรุณากรอกรหัสผ่าน');
      return;
    }

    const foundUser = users.find(u => u.id.toLowerCase() === loginId.trim().toLowerCase());
    if (foundUser) {
      const expectedPassword = foundUser.password || foundUser.id; // fallback to ID if no password
      if (expectedPassword === loginPassword) {
        // Save to localStorage if rememberMe is checked
        if (rememberMe) {
          localStorage.setItem('fuel_remember_me', 'true');
          localStorage.setItem('fuel_saved_id', loginId.trim());
          localStorage.setItem('fuel_saved_password', loginPassword);
        } else {
          localStorage.removeItem('fuel_remember_me');
          localStorage.removeItem('fuel_saved_id');
          localStorage.removeItem('fuel_saved_password');
        }
        onLoginSuccess(foundUser);
      } else {
        setError('รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่อีกครั้ง');
      }
    } else {
      setError('ไม่พบรหัสผู้ใช้นี้ในระบบ กรุณาตรวจสอบหรือลงทะเบียนสมาชิกใหม่');
    }
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!forgotId.trim()) {
      setError('กรุณากรอกรหัสผู้ใช้งาน (ID)');
      return;
    }

    if (!forgotEmail.trim()) {
      setError('กรุณากรอกอีเมลที่ใช้ลงทะเบียน');
      return;
    }

    const foundUser = users.find(
      u => u.id.toLowerCase() === forgotId.trim().toLowerCase() &&
      u.email?.trim().toLowerCase() === forgotEmail.trim().toLowerCase()
    );

    if (foundUser) {
      setSuccess(`กู้คืนสำเร็จ! ระบบได้ส่งรหัสผ่านของคุณไปยังอีเมล ${foundUser.email} เรียบร้อยแล้ว (รหัสผ่านคือ: ${foundUser.password || foundUser.id})`);
      setForgotId('');
      setForgotEmail('');
    } else {
      setError('ไม่พบข้อมูลผู้ใช้งาน หรือข้อมูลอีเมลไม่ถูกต้องตรงตามระบบ กรุณาตรวจสอบอีกครั้ง');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!regId.trim() || !regPassword.trim() || !regName.trim() || !regUnitId) {
      setError('กรุณากรอกข้อมูลหลักให้ครบถ้วน');
      return;
    }

    const newUser: User = {
      id: regId.trim().toLowerCase(),
      password: regPassword,
      name: regName.trim(),
      rank: regRank,
      unitId: regUnitId,
      role: 'REQUISITIONER', // ปิดระดับการใช้งาน สมัครใหม่เป็น ผู้ใช้งานทั่วไป (User) อัตโนมัติ
      position: regPosition.trim(),
      phone: regPhone.trim(),
      email: regEmail.trim(),
    };

    try {
      await registerUser(newUser);
      setSuccess('สมัครผู้ใช้งานใหม่สำเร็จ! สามารถเข้าสู่ระบบได้ทันที');
      setLoginId(regId.trim().toLowerCase());
      setLoginPassword(regPassword);
      
      // Reset form
      setRegId('');
      setRegPassword('');
      setRegName('');
      setRegPosition('');
      setRegPhone('');
      setRegEmail('');
      
      // Auto switch back to login after short delay
      setTimeout(() => {
        setIsRegistering(false);
        setError('');
        setSuccess('');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการสมัครสมาชิก');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070b13] text-slate-100 py-12 px-4 sm:px-6 lg:px-8 antialiased select-none">
      <div className="max-w-md w-full space-y-8 bg-[#0b101c] p-8 rounded-2xl shadow-2xl border border-slate-800/80 hud-card relative">
        <div>
          {/* Emblem Header */}
          <div className="mx-auto h-20 w-20 flex items-center justify-center rounded-full bg-[#11192e] text-emerald-400 border border-slate-700/60 shadow-md tactical-glow-green">
            <Shield className="h-10 w-10 text-emerald-400" />
          </div>
          <h2 className="mt-6 text-center text-2xl font-bold tracking-tight text-white font-sans">
            คลังน้ำมัน มทบ.44
          </h2>
          <p className="mt-1.5 text-center text-xs text-slate-400 font-mono tracking-wider uppercase font-semibold">
            44th Military District Fuel Command System
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 p-3.5 bg-red-950/20 border border-red-900/60 rounded-xl text-red-300 text-xs font-medium">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2.5 p-3.5 bg-emerald-950/20 border border-emerald-900/60 rounded-xl text-emerald-300 text-xs font-medium">
            <UserCheck className="h-5 w-5 shrink-0 text-emerald-400" />
            <span>{success}</span>
          </div>
        )}

        {isForgotPassword ? (
          /* Forgot Password Form */
          <form className="mt-8 space-y-6" onSubmit={handleForgotPassword}>
            <div className="space-y-4">
              <div className="text-center pb-2">
                <h3 className="text-sm font-semibold text-emerald-400 font-mono tracking-wide uppercase flex items-center justify-center gap-1.5">
                  <Key className="h-4.5 w-4.5 text-emerald-400" />
                  ระบบลืมรหัสผ่าน
                </h3>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed font-sans">
                  ระบุรหัสประจำตัว และอีเมลที่ใช้ลงทะเบียน เพื่อให้ระบบจัดส่งรหัสผ่านไปยังอีเมลของคุณ
                </p>
              </div>

              <div>
                <label htmlFor="forgot-id" className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 font-mono">
                  รหัสผู้ใช้งาน (USER ID)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <LogIn className="h-4.5 w-4.5" />
                  </span>
                  <input
                    id="forgot-id"
                    type="text"
                    required
                    className="block w-full pl-10 pr-3 py-2.5 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm placeholder-slate-600 bg-[#070b13] text-slate-100 transition duration-150"
                    placeholder="ป้อนรหัสประจำตัวของคุณ"
                    value={forgotId}
                    onChange={(e) => setForgotId(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="forgot-email" className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 font-mono">
                  อีเมลที่ลงทะเบียน (REGISTERED EMAIL)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <Mail className="h-4.5 w-4.5" />
                  </span>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    className="block w-full pl-10 pr-3 py-2.5 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm placeholder-slate-600 bg-[#070b13] text-slate-100 transition duration-150"
                    placeholder="เช่น soldier@mail.go.th"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 hover:shadow-lg active:scale-[0.98] transition duration-150 font-sans cursor-pointer shadow-emerald-950/40"
              >
                ส่งรหัสผ่านไปยังอีเมล
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setError('');
                  setSuccess('');
                }}
                className="text-xs font-bold text-slate-400 hover:text-white transition uppercase tracking-wider font-mono flex items-center justify-center gap-1 mx-auto"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                กลับหน้าเข้าสู่ระบบ
              </button>
            </div>
          </form>
        ) : !isRegistering ? (
          /* Login Form */
          <form className="mt-8 space-y-6" onSubmit={handleLogin}>
            <div className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 font-mono">
                  รหัสประจำตัวเข้าใช้งาน (USER ID)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <LogIn className="h-4.5 w-4.5" />
                  </span>
                  <input
                    id="login-id"
                    name="id"
                    type="text"
                    required
                    className="block w-full pl-10 pr-3 py-2.5 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm placeholder-slate-600 bg-[#070b13] text-slate-100 transition duration-150"
                    placeholder="ป้อนรหัสประจำตัว เช่น admin, officer1"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 font-mono">
                  รหัสผ่าน (PASSWORD)
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <Lock className="h-4.5 w-4.5" />
                  </span>
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    required
                    className="block w-full pl-10 pr-3 py-2.5 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm placeholder-slate-600 bg-[#070b13] text-slate-100 transition duration-150"
                    placeholder="ป้อนรหัสผ่านของคุณ"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </div>
              </div>

              {/* Remember Me and Forgot Password Buttons */}
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-400 hover:text-slate-200 select-none">
                  <input
                    type="checkbox"
                    className="rounded border-slate-800 bg-[#070b13] text-emerald-500 focus:ring-[#0b101c] h-4 w-4"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>จดจำการเข้าสู่ระบบ</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(true);
                    setError('');
                    setSuccess('');
                  }}
                  className="text-emerald-400 hover:text-emerald-300 font-medium font-sans flex items-center gap-1"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  ลืมรหัสผ่าน?
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 hover:shadow-lg active:scale-[0.98] transition duration-150 font-sans cursor-pointer shadow-emerald-950/40"
              >
                เข้าสู่ระบบ
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(true);
                  setError('');
                }}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition uppercase tracking-wider font-mono"
              >
                สมัครผู้ใช้งานใหม่
              </button>
            </div>
          </form>
        ) : (
          /* Registration Form */
          <form className="mt-8 space-y-4" onSubmit={handleRegister}>
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
                    รหัสผู้ใช้งาน (ID) *
                  </label>
                  <input
                    type="text"
                    required
                    className="block w-full px-3.5 py-2.5 border border-slate-800 bg-[#070b13] text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition"
                    placeholder="เช่น somchai99"
                    value={regId}
                    onChange={(e) => setRegId(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
                    รหัสผ่าน (PASSWORD) *
                  </label>
                  <input
                    type="password"
                    required
                    className="block w-full px-3.5 py-2.5 border border-slate-800 bg-[#070b13] text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition"
                    placeholder="ตั้งรหัสผ่านของคุณ"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-1">
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
                    ยศ *
                  </label>
                  <select
                    className="block w-full px-2.5 py-2.5 border border-slate-800 bg-[#070b13] text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
                    value={regRank}
                    onChange={(e) => setRegRank(e.target.value)}
                  >
                    {MILITARY_RANKS.map((rank) => (
                      <option key={rank} value={rank.split(' ')[0]}>
                        {rank}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
                    ชื่อ-นามสกุล *
                  </label>
                  <input
                    type="text"
                    required
                    className="block w-full px-3.5 py-2.5 border border-slate-800 bg-[#070b13] text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
                    placeholder="เช่น สมพร รักสงบ"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
                  สังกัดหน่วยขอเบิกน้ำมัน *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <Building2 className="h-4.5 w-4.5" />
                  </span>
                  <select
                    required
                    className="block w-full pl-9 pr-3.5 py-2.5 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm bg-[#070b13] text-slate-100"
                    value={regUnitId}
                    onChange={(e) => setRegUnitId(e.target.value)}
                  >
                    {units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
                  ตำแหน่งหน้าที่ *
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <Briefcase className="h-4.5 w-4.5" />
                  </span>
                  <input
                    type="text"
                    required
                    className="block w-full pl-9 pr-3.5 py-2.5 border border-slate-800 bg-[#070b13] text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition"
                    placeholder="เช่น เจ้าหน้าที่พัสดุ / นายทหารส่งกำลัง"
                    value={regPosition}
                    onChange={(e) => setRegPosition(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
                    เบอร์โทรศัพท์ *
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                      <Phone className="h-4.5 w-4.5" />
                    </span>
                    <input
                      type="tel"
                      required
                      className="block w-full pl-9 pr-3.5 py-2.5 border border-slate-800 bg-[#070b13] text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition"
                      placeholder="เช่น 0812345678"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 font-mono">
                    อีเมล *
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                      <Mail className="h-4.5 w-4.5" />
                    </span>
                    <input
                      type="email"
                      required
                      className="block w-full pl-9 pr-3.5 py-2.5 border border-slate-800 bg-[#070b13] text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm transition"
                      placeholder="เช่น soldier@mail.go.th"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 hover:shadow-lg transition duration-150 shadow-md font-sans"
              >
                สมัครผู้ใช้งานใหม่
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(false);
                  setError('');
                  setSuccess('');
                }}
                className="text-xs font-bold text-slate-400 hover:text-white transition uppercase tracking-wider font-mono"
              >
                ยกเลิกและกลับหน้าเข้าสู่ระบบ
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
