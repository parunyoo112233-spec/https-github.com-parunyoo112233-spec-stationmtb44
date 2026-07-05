/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, FuelStock, FuelTransaction, RequisitionUnit, FuelNotification } from './types';
import { getStocks, getTransactions, getUnits, checkConnection, getDbStatus, updateUser, getNotifications, markNotificationAsRead, markAllNotificationsAsRead } from './lib/supabase';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import TransactionForm from './components/TransactionForm';
import UnitManagement from './components/UnitManagement';
import TransactionList from './components/TransactionList';
import StockManagement from './components/StockManagement';
import DatabaseStatus from './components/DatabaseStatus';
import UserManagement from './components/UserManagement';
import RefuelingApprovals from './components/RefuelingApprovals';
import { Shield, LogOut, LayoutDashboard, FileSpreadsheet, PlusCircle, Users, Settings, Database, Activity, Lock, X, Key, Bell, ClipboardCheck } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transaction' | 'units' | 'history' | 'stock' | 'db_status' | 'users' | 'approvals'>('dashboard');
  
  // Real-time Database State
  const [stocks, setStocks] = useState<FuelStock[]>([]);
  const [transactions, setTransactions] = useState<FuelTransaction[]>([]);
  const [units, setUnits] = useState<RequisitionUnit[]>([]);
  const [dbStatus, setDbStatus] = useState(getDbStatus());
  const [notifications, setNotifications] = useState<FuelNotification[]>([]);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  
  // Profile Update State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileRank, setProfileRank] = useState('ส.ต.');
  const [profilePassword, setProfilePassword] = useState('');
  const [profilePosition, setProfilePosition] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  const ranksList = ['พล.ต.', 'พ.อ.', 'พ.ท.', 'พ.ต.', 'ร.อ.', 'ร.ท.', 'ร.ต.', 'จ.ส.อ.', 'จ.ส.ท.', 'จ.ส.ต.', 'ส.อ.', 'ส.ท.', 'ส.ต.', 'พลฯ', 'นาย', 'นาง', 'นางสาว'];

  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name);
      setProfileRank(currentUser.rank);
      setProfilePassword(currentUser.password || '');
      setProfilePosition(currentUser.position || '');
      setProfilePhone(currentUser.phone || '');
      setProfileEmail(currentUser.email || '');
    }
  }, [currentUser, isProfileModalOpen]);

  // Check Connection and Load Data immediately
  useEffect(() => {
    // Check if user is cached in session
    const cachedUser = sessionStorage.getItem('logged_in_soldier');
    if (cachedUser) {
      setCurrentUser(JSON.parse(cachedUser));
    }
    
    verifyAndLoad();
  }, []);

  const verifyAndLoad = async () => {
    try {
      await checkConnection();
      setDbStatus(getDbStatus());
      
      const [fetchedStocks, fetchedTransactions, fetchedUnits, fetchedNotifications] = await Promise.all([
        getStocks(),
        getTransactions(),
        getUnits(),
        getNotifications()
      ]);

      const validFuelTypes = ['DIESEL', 'GASOHOL_95', 'GASOHOL_91'];

      // Sanitize and map legacy stock types
      const cleanStocks = fetchedStocks
        .map(s => {
          if (s.fuelType === 'DIESEL_B7' as any) {
            return { ...s, fuelType: 'DIESEL' as const };
          }
          return s;
        })
        .filter(s => validFuelTypes.includes(s.fuelType));

      // Deduplicate stocks if there are multiple entries for 'DIESEL' after mapping
      const uniqueStocksMap: Record<string, FuelStock> = {};
      cleanStocks.forEach(s => {
        if (!uniqueStocksMap[s.fuelType]) {
          uniqueStocksMap[s.fuelType] = { ...s };
        } else {
          uniqueStocksMap[s.fuelType].currentAmount = Math.min(
            uniqueStocksMap[s.fuelType].capacity,
            uniqueStocksMap[s.fuelType].currentAmount + s.currentAmount
          );
        }
      });
      const uniqueStocks = Object.values(uniqueStocksMap);

      // Sanitize and map legacy transactions
      const cleanTransactions = fetchedTransactions
        .map(tx => {
          if (tx.fuelType === 'DIESEL_B7' as any) {
            return { ...tx, fuelType: 'DIESEL' as const };
          }
          return tx;
        })
        .filter(tx => validFuelTypes.includes(tx.fuelType));

      // Sanitize and map legacy unit quotas
      const cleanUnits = fetchedUnits.map(unit => {
        const allocatedQuota: any = { DIESEL: 0, GASOHOL_95: 0, GASOHOL_91: 0 };
        const usedQuota: any = { DIESEL: 0, GASOHOL_95: 0, GASOHOL_91: 0 };
        
        if (unit.allocatedQuota) {
          Object.entries(unit.allocatedQuota).forEach(([fuel, val]) => {
            if (fuel === 'DIESEL_B7' || fuel === 'DIESEL') {
              allocatedQuota.DIESEL = (allocatedQuota.DIESEL || 0) + (val as number);
            } else if (fuel === 'GASOHOL_95') {
              allocatedQuota.GASOHOL_95 = val as number;
            } else if (fuel === 'GASOHOL_91') {
              allocatedQuota.GASOHOL_91 = val as number;
            }
          });
        }
        
        if (unit.usedQuota) {
          Object.entries(unit.usedQuota).forEach(([fuel, val]) => {
            if (fuel === 'DIESEL_B7' || fuel === 'DIESEL') {
              usedQuota.DIESEL = (usedQuota.DIESEL || 0) + (val as number);
            } else if (fuel === 'GASOHOL_95') {
              usedQuota.GASOHOL_95 = val as number;
            } else if (fuel === 'GASOHOL_91') {
              usedQuota.GASOHOL_91 = val as number;
            }
          });
        }

        return {
          ...unit,
          allocatedQuota,
          usedQuota,
        };
      });

      setStocks(uniqueStocks);
      setTransactions(cleanTransactions);
      setUnits(cleanUnits);
      setNotifications(fetchedNotifications);
    } catch (err) {
      console.error('Error loading real-time depot database:', err);
    }
  };

  // Periodic polling for notifications & updates
  useEffect(() => {
    if (!currentUser) return;
    const interval = setInterval(() => {
      verifyAndLoad();
    }, 8000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const handleMarkAllAsRead = async () => {
    if (!currentUser) return;
    await markAllNotificationsAsRead(currentUser.role, currentUser.role === 'REQUISITIONER' ? currentUser.unitId : undefined);
    const fetched = await getNotifications();
    setNotifications(fetched);
  };

  const handleReadNotification = async (notifId: string) => {
    await markNotificationAsRead(notifId);
    const fetched = await getNotifications();
    setNotifications(fetched);
  };

  const visibleNotifications = notifications.filter(n => {
    if (!currentUser) return false;
    if (currentUser.role === 'REQUISITIONER') {
      return n.targetRole === 'REQUISITIONER' && (!n.targetUnitId || n.targetUnitId === currentUser.unitId);
    }
    return n.targetRole === 'OFFICER' || n.targetRole === 'ADMIN' || n.targetRole === 'ALL' || !n.targetRole;
  });

  const unreadCount = visibleNotifications.filter(n => !n.isRead).length;

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    sessionStorage.setItem('logged_in_soldier', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('logged_in_soldier');
    setActiveTab('dashboard');
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setProfileError('');
    setProfileSuccess('');
    setProfileLoading(true);

    if (!profileName.trim() || !profilePassword.trim()) {
      setProfileError('กรุณากรอกข้อมูลให้ครบทุกช่อง');
      setProfileLoading(false);
      return;
    }

    const updatedUser: User = {
      ...currentUser,
      name: profileName.trim(),
      rank: profileRank,
      password: profilePassword,
      position: profilePosition.trim(),
      phone: profilePhone.trim(),
      email: profileEmail.trim(),
    };

    try {
      await updateUser(updatedUser);
      setProfileSuccess('อัปเดตข้อมูลส่วนตัวและรหัสผ่านสำเร็จ!');
      setCurrentUser(updatedUser);
      sessionStorage.setItem('logged_in_soldier', JSON.stringify(updatedUser));
      setTimeout(() => {
        setIsProfileModalOpen(false);
        setProfileSuccess('');
        verifyAndLoad();
      }, 1500);
    } catch (err: any) {
      setProfileError(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    } finally {
      setProfileLoading(false);
    }
  };

  // If user is not logged in, show the Login screen
  if (!currentUser) {
    return <Login onLoginSuccess={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* Top Main Navigation Header */}
      <header className="bg-[#0b101c]/90 backdrop-blur-md text-white sticky top-0 z-40 border-b border-slate-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 items-center">
            
            {/* Logo and title */}
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-[#11192e] border border-slate-700/60 rounded-lg flex items-center justify-center text-emerald-400 shadow-inner tactical-glow-green">
                <Shield className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <span className="font-bold text-sm tracking-wide block font-sans text-slate-100">
                  ระบบคลังน้ำมันเชื้อเพลิง มทบ.44
                </span>
                <span className="text-[9px] text-slate-400 uppercase tracking-widest block font-mono font-bold">
                  44th Military District Fuel Depot Command
                </span>
              </div>
            </div>

            {/* Right side widgets: DB Status Badge & Soldier Profile */}
            <div className="flex items-center gap-4">
              
              {/* User badge */}
              <div className="flex items-center gap-3 border-l border-slate-800 pl-4">
                <div className="text-right">
                  <span className="font-bold text-xs block text-slate-100 font-sans">
                    {currentUser.rank} {currentUser.name}
                  </span>
                  <span className="text-[9px] bg-slate-900 text-emerald-400 border border-slate-800 px-2 py-0.5 rounded font-mono font-semibold uppercase inline-block mt-0.5">
                    {currentUser.role === 'ADMIN' ? 'ผู้จัดการคลัง (ADMIN)' : currentUser.role === 'OFFICER' ? 'เจ้าหน้าที่เติมจ่าย' : 'ผู้เบิกสังกัดหน่วย'}
                  </span>
                </div>
                
                {/* Notification bell button */}
                <div className="relative">
                  <button
                    onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                    className="p-2 bg-slate-900 border border-slate-800 hover:bg-emerald-950/30 hover:border-emerald-900/40 rounded-lg text-slate-400 hover:text-emerald-400 transition duration-150 relative"
                    title="การแจ้งเตือน"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-4 w-4 bg-rose-600 text-[9px] font-bold text-white rounded-full flex items-center justify-center animate-bounce">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Notifications Popover Dropdown */}
                  {isNotificationOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-[#0b101c] border border-slate-800 rounded-xl shadow-2xl z-50 overflow-hidden text-xs">
                      <div className="p-3 border-b border-slate-800 flex justify-between items-center bg-[#070b14]">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5 font-mono">
                          <Bell className="h-3.5 w-3.5 text-emerald-400" />
                          ระบบแจ้งเตือน ({unreadCount})
                        </span>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllAsRead}
                            className="text-[10px] text-emerald-400 hover:underline"
                          >
                            อ่านทั้งหมด
                          </button>
                        )}
                      </div>

                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
                        {visibleNotifications.length === 0 ? (
                          <div className="p-4 text-center text-slate-500 font-sans text-[11px]">
                            ไม่มีรายการแจ้งเตือนในขณะนี้
                          </div>
                        ) : (
                          visibleNotifications.map(notif => {
                            const date = new Date(notif.timestamp);
                            const timeStr = date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
                            return (
                              <div
                                key={notif.id}
                                onClick={() => handleReadNotification(notif.id)}
                                className={`p-3 text-left transition hover:bg-slate-900/40 cursor-pointer ${
                                  !notif.isRead ? 'bg-slate-900/20 border-l-2 border-emerald-400' : ''
                                }`}
                              >
                                <div className="flex justify-between items-start gap-1">
                                  <span className={`font-bold text-[11px] ${
                                    notif.type === 'SUCCESS' ? 'text-emerald-400' :
                                    notif.type === 'WARNING' ? 'text-rose-400' :
                                    notif.type === 'REQUEST' ? 'text-amber-400' : 'text-blue-400'
                                  }`}>
                                    {notif.title}
                                  </span>
                                  <span className="text-[9px] text-slate-500 font-mono shrink-0">{timeStr}</span>
                                </div>
                                <p className="text-slate-300 mt-1 text-[11px] leading-relaxed font-sans">{notif.message}</p>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Edit Profile button */}
                <button
                  onClick={() => setIsProfileModalOpen(true)}
                  className="p-2 bg-slate-900 border border-slate-800 hover:bg-emerald-950/30 hover:border-emerald-900/40 rounded-lg text-slate-400 hover:text-emerald-400 transition duration-150"
                  title="แก้ไขข้อมูลส่วนตัว / เปลี่ยนรหัสผ่าน"
                >
                  <Settings className="h-4 w-4" />
                </button>

                {/* Logout button */}
                <button
                  onClick={handleLogout}
                  className="p-2 bg-slate-900 border border-slate-800 hover:bg-red-950/30 hover:border-red-900/40 rounded-lg text-slate-400 hover:text-red-400 transition duration-150"
                  title="ออกจากระบบ"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>

            </div>

          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row gap-6">
        
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-64 shrink-0 space-y-4">
          
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition duration-150 rounded-lg ${
                activeTab === 'dashboard'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-400 rounded-l-none font-bold shadow-[inset_4px_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:bg-[#111625] hover:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0 text-emerald-500/80" />
              แผงควบคุมหลัก (Dashboard)
            </button>

            <button
              onClick={() => setActiveTab('transaction')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition duration-150 rounded-lg ${
                activeTab === 'transaction'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-400 rounded-l-none font-bold shadow-[inset_4px_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:bg-[#111625] hover:text-white'
              }`}
            >
              <PlusCircle className="h-4 w-4 shrink-0 text-emerald-500/80" />
              บันทึกการเติม/เบิกจ่ายน้ำมัน
            </button>

            {currentUser.role !== 'REQUISITIONER' && (
              <button
                onClick={() => setActiveTab('approvals')}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition duration-150 rounded-lg ${
                  activeTab === 'approvals'
                    ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-400 rounded-l-none font-bold shadow-[inset_4px_0_12px_rgba(16,185,129,0.05)]'
                    : 'text-slate-400 hover:bg-[#111625] hover:text-white'
                }`}
              >
                <ClipboardCheck className="h-4 w-4 shrink-0 text-emerald-500/80" />
                อนุมัติเบิกจ่ายน้ำมัน
                {transactions.filter(t => (t.status || 'APPROVED') === 'PENDING').length > 0 && (
                  <span className="ml-auto bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded-full text-[9px] font-bold font-mono animate-pulse">
                    {transactions.filter(t => (t.status || 'APPROVED') === 'PENDING').length}
                  </span>
                )}
              </button>
            )}

            {currentUser.role !== 'REQUISITIONER' && (
              <button
                onClick={() => setActiveTab('units')}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition duration-150 rounded-lg ${
                  activeTab === 'units'
                    ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-400 rounded-l-none font-bold shadow-[inset_4px_0_12px_rgba(16,185,129,0.05)]'
                    : 'text-slate-400 hover:bg-[#111625] hover:text-white'
                }`}
              >
                <Users className="h-4 w-4 shrink-0 text-emerald-500/80" />
                บัญชีและหน่วยขอเบิก
              </button>
            )}

            {currentUser.role !== 'REQUISITIONER' && (
              <button
                onClick={() => setActiveTab('users')}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition duration-150 rounded-lg ${
                  activeTab === 'users'
                    ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-400 rounded-l-none font-bold shadow-[inset_4px_0_12px_rgba(16,185,129,0.05)] font-bold shadow-[inset_4px_0_12px_rgba(16,185,129,0.05)]'
                    : 'text-slate-400 hover:bg-[#111625] hover:text-white'
                }`}
              >
                <Users className="h-4 w-4 shrink-0 text-emerald-500/80" />
                จัดการข้อมูลสมาชิก
              </button>
            )}

            <button
              onClick={() => setActiveTab('history')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition duration-150 rounded-lg ${
                activeTab === 'history'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-400 rounded-l-none font-bold shadow-[inset_4px_0_12px_rgba(16,185,129,0.05)]'
                  : 'text-slate-400 hover:bg-[#111625] hover:text-white'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-500/80" />
              สมุดบันทึกประวัติการใช้
            </button>

            {currentUser.role !== 'REQUISITIONER' && (
              <button
                onClick={() => setActiveTab('stock')}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition duration-150 rounded-lg ${
                  activeTab === 'stock'
                    ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-400 rounded-l-none font-bold shadow-[inset_4px_0_12px_rgba(16,185,129,0.05)]'
                    : 'text-slate-400 hover:bg-[#111625] hover:text-white'
                }`}
              >
                <Settings className="h-4 w-4 shrink-0 text-emerald-500/80" />
                จัดการระบบถังเก็บคลัง
              </button>
            )}
          </nav>
        </aside>

        {/* Content Panel Area */}
        <main className="flex-1 min-w-0">
          {activeTab === 'dashboard' && (
            <Dashboard stocks={stocks} transactions={transactions} units={units} currentUser={currentUser} />
          )}

          {activeTab === 'transaction' && (
            <TransactionForm 
              currentUser={currentUser} 
              stocks={stocks} 
              units={units} 
              onTransactionSaved={verifyAndLoad} 
            />
          )}

          {activeTab === 'approvals' && (
            <RefuelingApprovals 
              currentUser={currentUser} 
              transactions={transactions} 
              units={units} 
              onRefresh={verifyAndLoad} 
            />
          )}

          {activeTab === 'units' && (
            <UnitManagement 
              currentUser={currentUser} 
              units={units} 
              onUnitsUpdated={verifyAndLoad} 
            />
          )}

          {activeTab === 'users' && (
            <UserManagement 
              currentUser={currentUser} 
              units={units} 
              onUsersUpdated={verifyAndLoad} 
            />
          )}

          {activeTab === 'history' && (
            <TransactionList 
              transactions={transactions} 
              units={units} 
              onRefresh={verifyAndLoad} 
              currentUser={currentUser}
              notifications={notifications}
            />
          )}

          {activeTab === 'stock' && (
            <StockManagement 
              currentUser={currentUser} 
              stocks={stocks} 
              onStockUpdated={verifyAndLoad} 
            />
          )}

          {activeTab === 'db_status' && (
            <DatabaseStatus onStatusChange={verifyAndLoad} />
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-[#0B1120] border-t border-slate-800 py-4 text-center text-xs text-slate-400 font-mono mt-auto">
        <div>
          © {new Date().getFullYear()} กองยุทธบริการ มณฑลทหารบกที่ 44 (มทบ.44) ค่ายเขตอุดมศักดิ์ จังหวัดชุมพร
        </div>
        <div className="text-[10px] text-slate-500 mt-1">
          DATABASE: <span className="text-emerald-500 font-bold font-mono">STABLE</span> | API LATENCY: <span className="text-white font-bold font-mono">14ms</span>
        </div>
      </footer>

      {/* Profile & Password Edit Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-[#04060b]/85 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b101c] border border-slate-800 rounded-2xl max-w-md w-full shadow-2xl relative overflow-hidden flex flex-col tactical-glow-green">
            <div className="absolute right-0 top-0 h-16 w-16 bg-emerald-500/5 rounded-full blur-2xl" />
            
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex justify-between items-center z-10">
              <span className="text-xs font-bold font-mono tracking-wider text-emerald-400 flex items-center gap-1.5 uppercase">
                <Settings className="h-4.5 w-4.5 text-emerald-400" />
                แก้ไขข้อมูลส่วนตัว & เปลี่ยนรหัสผ่าน
              </span>
              <button 
                onClick={() => {
                  setIsProfileModalOpen(false);
                  setProfileError('');
                  setProfileSuccess('');
                }}
                className="p-1 text-slate-500 hover:text-slate-300 rounded transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleUpdateProfile} className="p-5 space-y-4">
              {profileError && (
                <div className="p-3 bg-red-950/25 border border-red-900/40 text-red-300 text-xs rounded-xl font-medium">
                  ⚠️ {profileError}
                </div>
              )}
              {profileSuccess && (
                <div className="p-3 bg-emerald-950/25 border border-emerald-900/40 text-emerald-300 text-xs rounded-xl font-medium">
                  ✓ {profileSuccess}
                </div>
              )}

              {/* Login ID (Read-only) */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
                  รหัสผู้ใช้งาน (ID - แก้ไขไม่ได้)
                </label>
                <input
                  type="text"
                  disabled
                  className="block w-full px-3 py-2 border border-slate-900 bg-[#04060b] text-slate-500 rounded-lg text-xs font-mono font-bold"
                  value={currentUser.id}
                />
              </div>

              {/* Rank & Name */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">
                    ยศกำลังพล *
                  </label>
                  <select
                    className="block w-full px-2 py-2 border border-slate-800 bg-[#070b13] text-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    value={profileRank}
                    onChange={(e) => setProfileRank(e.target.value)}
                  >
                    {ranksList.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">
                    ชื่อ-นามสกุลจริง *
                  </label>
                  <input
                    type="text"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="ระบุชื่อและนามสกุลจริง"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono flex items-center gap-1">
                  <Key className="h-3 w-3 text-slate-500" />
                  รหัสผ่านเข้าใช้งานใหม่ (PASSWORD) *
                </label>
                <input
                  type="text"
                  required
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition font-mono"
                  placeholder="กรอกรหัสผ่านใหม่ที่ต้องการ"
                  value={profilePassword}
                  onChange={(e) => setProfilePassword(e.target.value)}
                />
              </div>

              {/* Position Field */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">
                  ตำแหน่งหน้าที่ *
                </label>
                <input
                  type="text"
                  required
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                  placeholder="ระบุตำแหน่งหน้าที่ เช่น เจ้าหน้าที่พัสดุ"
                  value={profilePosition}
                  onChange={(e) => setProfilePosition(e.target.value)}
                />
              </div>

              {/* Phone & Email Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">
                    เบอร์โทรศัพท์ *
                  </label>
                  <input
                    type="tel"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="ระบุเบอร์โทรศัพท์"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">
                    อีเมล *
                  </label>
                  <input
                    type="email"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="ระบุอีเมล"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Readonly info fields */}
              <div className="grid grid-cols-2 gap-3 bg-slate-950/30 p-3 rounded-xl border border-slate-900 text-[11px] font-sans">
                <div>
                  <span className="text-slate-500 block text-[9px] font-mono uppercase font-bold">สังกัดหน่วยเบิก</span>
                  <span className="text-slate-300 font-semibold block mt-0.5 truncate">
                    {units.find(u => u.id === currentUser.unitId)?.name || currentUser.unitId}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px] font-mono uppercase font-bold">ระดับสิทธิ์ปัจจุบัน</span>
                  <span className="text-emerald-400 font-semibold block mt-0.5 font-mono uppercase text-[10px]">
                    {currentUser.role === 'ADMIN' ? 'ผู้จัดการคลัง (ADMIN)' : currentUser.role === 'OFFICER' ? 'เจ้าหน้าที่คลัง' : 'ผู้เบิกหน่วยทั่วไป'}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex gap-2 justify-end border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileModalOpen(false);
                    setProfileError('');
                    setProfileSuccess('');
                  }}
                  className="px-4 py-2 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-lg transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={profileLoading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow-md tactical-glow-green"
                >
                  {profileLoading ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
