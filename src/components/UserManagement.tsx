/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, RequisitionUnit } from '../types';
import { getUsers, updateUser, deleteUser, registerUser } from '../lib/supabase';
import { 
  Users, UserPlus, Shield, ShieldAlert, Award, Search, 
  Trash2, Edit2, Check, X, Eye, EyeOff, UserCheck, Key, 
  Lock, Filter, Building2, HelpCircle 
} from 'lucide-react';

interface UserManagementProps {
  currentUser: User;
  units: RequisitionUnit[];
  onUsersUpdated: () => void;
}

export default function UserManagement({ currentUser, units, onUsersUpdated }: UserManagementProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'ADMIN' | 'OFFICER' | 'REQUISITIONER'>('ALL');
  const [unitFilter, setUnitFilter] = useState<string>('ALL');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Password visibility tracking per user
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  // Dialog & Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

  // Form State (for both Add and Edit)
  const [formId, setFormId] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formName, setFormName] = useState('');
  const [formRank, setFormRank] = useState('ส.ต.');
  const [formUnitId, setFormUnitId] = useState('');
  const [formRole, setFormRole] = useState<'ADMIN' | 'OFFICER' | 'REQUISITIONER'>('REQUISITIONER');
  const [formPosition, setFormPosition] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');

  const ranks = ['พล.ต.', 'พ.อ.', 'พ.ท.', 'พ.ต.', 'ร.อ.', 'ร.ท.', 'ร.ต.', 'จ.ส.อ.', 'จ.ส.ท.', 'จ.ส.ต.', 'ส.อ.', 'ส.ท.', 'ส.ต.', 'พลฯ', 'นาย', 'นาง', 'นางสาว'];

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || 'ไม่สามารถดึงข้อมูลผู้ใช้ได้');
    } finally {
      setIsLoading(false);
    }
  };

  const openAddModal = () => {
    setFormId('');
    setFormPassword('');
    setFormName('');
    setFormRank('ส.ต.');
    setFormUnitId(units[0]?.id || 'UNIT-01');
    setFormRole('REQUISITIONER');
    setFormPosition('');
    setFormPhone('');
    setFormEmail('');
    setError('');
    setSuccess('');
    setShowAddModal(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFormId(user.id);
    setFormPassword(user.password || user.id);
    setFormName(user.name);
    setFormRank(user.rank);
    setFormUnitId(user.unitId);
    setFormRole(user.role);
    setFormPosition(user.position || '');
    setFormPhone(user.phone || '');
    setFormEmail(user.email || '');
    setError('');
    setSuccess('');
  };

  const handleAddUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.role !== 'ADMIN') return;

    setError('');
    setSuccess('');

    if (!formId.trim() || !formPassword.trim() || !formName.trim() || !formUnitId) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่อง');
      return;
    }

    const userIdLower = formId.trim().toLowerCase();
    if (users.some(u => u.id === userIdLower)) {
      setError('รหัสผู้ใช้งาน (ID) นี้ได้รับการลงทะเบียนแล้ว');
      return;
    }

    const newUser: User = {
      id: userIdLower,
      password: formPassword,
      name: formName.trim(),
      rank: formRank,
      unitId: formUnitId,
      role: formRole,
      position: formPosition.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim(),
    };

    try {
      await registerUser(newUser);
      setSuccess(`ลงทะเบียนสมาชิก "${newUser.rank} ${newUser.name}" เรียบร้อยแล้ว`);
      setShowAddModal(false);
      fetchUsers();
      onUsersUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    }
  };

  const handleEditUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.role !== 'ADMIN' || !editingUser) return;

    setError('');
    setSuccess('');

    if (!formPassword.trim() || !formName.trim() || !formUnitId) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่อง');
      return;
    }

    const updatedUser: User = {
      ...editingUser,
      password: formPassword,
      name: formName.trim(),
      rank: formRank,
      unitId: formUnitId,
      role: formRole,
      position: formPosition.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim(),
    };

    try {
      await updateUser(updatedUser);
      setSuccess(`แก้ไขข้อมูลของ "${updatedUser.rank} ${updatedUser.name}" เรียบร้อยแล้ว`);
      setEditingUser(null);
      fetchUsers();
      
      // If currently logged-in user edited their own info, update sessionStorage to match
      if (currentUser.id === updatedUser.id) {
        sessionStorage.setItem('logged_in_soldier', JSON.stringify(updatedUser));
        window.location.reload(); // Refresh to apply changes to top bar
      } else {
        onUsersUpdated();
      }
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    }
  };

  const handleDeleteUserConfirm = async () => {
    if (currentUser.role !== 'ADMIN' || !deletingUser) return;

    setError('');
    setSuccess('');

    if (deletingUser.id === currentUser.id) {
      setError('คุณไม่สามารถลบบัญชีผู้ใช้งานของตนเองที่กำลังล็อกอินอยู่ได้');
      setDeletingUser(null);
      return;
    }

    try {
      await deleteUser(deletingUser.id);
      setSuccess(`ลบสมาชิก "${deletingUser.rank} ${deletingUser.name}" เรียบร้อยแล้ว`);
      setDeletingUser(null);
      fetchUsers();
      onUsersUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการลบข้อมูล');
    }
  };

  const togglePasswordVisibility = (userId: string) => {
    setVisiblePasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  // Helper mapping unit ID to unit name
  const getUnitName = (unitId: string) => {
    const unit = units.find(u => u.id === unitId);
    return unit ? unit.name : unitId;
  };

  // Filters calculation
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.rank.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    const matchesUnit = unitFilter === 'ALL' || user.unitId === unitFilter;

    return matchesSearch && matchesRole && matchesUnit;
  });

  // Role details mapping
  const getRoleDetails = (role: 'ADMIN' | 'OFFICER' | 'REQUISITIONER') => {
    switch (role) {
      case 'ADMIN':
        return { label: 'ผู้ดูแลระบบ (Admin)', color: 'text-red-400 bg-red-950/40 border-red-900/50' };
      case 'OFFICER':
        return { label: 'เจ้าหน้าที่ (Officer)', color: 'text-amber-400 bg-amber-950/40 border-amber-900/50' };
      case 'REQUISITIONER':
        return { label: 'ผู้เบิกหน่วย (User)', color: 'text-emerald-400 bg-emerald-950/40 border-emerald-900/50' };
    }
  };

  // Statistics
  const adminCount = users.filter(u => u.role === 'ADMIN').length;
  const officerCount = users.filter(u => u.role === 'OFFICER').length;
  const requisitionerCount = users.filter(u => u.role === 'REQUISITIONER').length;

  return (
    <div className="space-y-6 font-sans antialiased">
      
      {/* Page Header banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0B1120] border border-slate-800/85 rounded-xl p-5 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 h-24 w-24 bg-emerald-500/5 rounded-full blur-3xl" />
        <div className="space-y-1 z-10">
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-400" />
            ระบบจัดการข้อมูลสมาชิกและสิทธิ์การใช้งาน
          </h2>
          <p className="text-xs text-slate-400">
            ระบบกำหนดสิทธิ์ บัญชีผู้ใช้งาน รหัสผ่าน และการมอบระดับสิทธิ์กำลังพลประจำกองยุทธบริการและหน่วยเบิกน้ำมัน มทบ.44
          </p>
        </div>

        {currentUser.role === 'ADMIN' && (
          <button
            onClick={openAddModal}
            className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all shadow-md tactical-glow-green"
          >
            <UserPlus className="h-4 w-4" />
            เพิ่มสมาชิกใหม่
          </button>
        )}
      </div>

      {/* Aggregate Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#0B1120] border border-slate-800/85 rounded-xl p-4 flex items-center gap-3.5 shadow-md">
          <div className="p-2.5 bg-slate-900/80 text-slate-300 rounded-lg border border-slate-800 shrink-0">
            <Users className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block font-mono">สมาชิกทั้งหมด</span>
            <span className="text-xl font-extrabold font-mono text-slate-200">{users.length}</span>
            <span className="text-[10px] text-slate-400 block">นายทหาร/กำลังพล</span>
          </div>
        </div>

        <div className="bg-[#0B1120] border border-slate-800/85 rounded-xl p-4 flex items-center gap-3.5 shadow-md">
          <div className="p-2.5 bg-red-950/20 text-red-400 rounded-lg border border-red-900/30 shrink-0">
            <Shield className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-[10px] text-red-400 uppercase tracking-wider font-semibold block font-mono">ผู้ดูแลระบบ (ADMIN)</span>
            <span className="text-xl font-extrabold font-mono text-red-400">{adminCount}</span>
            <span className="text-[10px] text-slate-400 block">จัดการบัญชี/คลัง</span>
          </div>
        </div>

        <div className="bg-[#0B1120] border border-slate-800/85 rounded-xl p-4 flex items-center gap-3.5 shadow-md">
          <div className="p-2.5 bg-amber-950/20 text-amber-400 rounded-lg border border-amber-900/30 shrink-0">
            <UserCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-[10px] text-amber-400 uppercase tracking-wider font-semibold block font-mono">เจ้าหน้าที่ (OFFICER)</span>
            <span className="text-xl font-extrabold font-mono text-amber-400">{officerCount}</span>
            <span className="text-[10px] text-slate-400 block">ควบคุมการเติมจ่ายน้ำมัน</span>
          </div>
        </div>

        <div className="bg-[#0B1120] border border-slate-800/85 rounded-xl p-4 flex items-center gap-3.5 shadow-md">
          <div className="p-2.5 bg-emerald-950/20 text-emerald-400 rounded-lg border border-emerald-900/30 shrink-0">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-[10px] text-emerald-400 uppercase tracking-wider font-semibold block font-mono">ผู้เบิกหน่วย (USER)</span>
            <span className="text-xl font-extrabold font-mono text-emerald-400">{requisitionerCount}</span>
            <span className="text-[10px] text-slate-400 block">ตัวแทนหน่วยงานเบิก</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="p-3.5 bg-red-950/20 border border-red-900/50 text-red-200 text-xs rounded-xl flex items-center gap-2 shadow">
          <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-emerald-950/20 border border-emerald-900/50 text-emerald-200 text-xs rounded-xl flex items-center gap-2 shadow">
          <Award className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-[#0B1120] border border-slate-800/85 rounded-xl p-4 space-y-3 shadow-md">
        <div className="flex flex-col md:flex-row gap-3">
          
          {/* Search Box */}
          <div className="flex-1 relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              className="w-full pl-9 pr-3 py-2 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs placeholder-slate-500 bg-[#070b13] text-slate-100 transition"
              placeholder="ค้นหารหัส ID, ชื่อ-นามสกุลจริง, ยศ ของกำลังพล..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Role Filter */}
          <div className="w-full md:w-56 flex gap-1.5 items-center bg-[#070b13] border border-slate-800 rounded-lg px-2 py-1">
            <span className="text-slate-500 shrink-0 pl-1">
              <Filter className="h-3.5 w-3.5" />
            </span>
            <select
              className="w-full bg-transparent border-none text-slate-300 text-xs py-1 focus:outline-none"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
            >
              <option value="ALL">กรองทุกสิทธิ์ระดับงาน (All Roles)</option>
              <option value="ADMIN">ผู้ดูแลระบบ (Admin)</option>
              <option value="OFFICER">เจ้าหน้าที่คลังน้ำมัน (Officer)</option>
              <option value="REQUISITIONER">ผู้ใช้งานทั่วไป (User)</option>
            </select>
          </div>

          {/* Unit Filter */}
          <div className="w-full md:w-56 flex gap-1.5 items-center bg-[#070b13] border border-slate-800 rounded-lg px-2 py-1">
            <span className="text-slate-500 shrink-0 pl-1">
              <Building2 className="h-3.5 w-3.5" />
            </span>
            <select
              className="w-full bg-transparent border-none text-slate-300 text-xs py-1 focus:outline-none"
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
            >
              <option value="ALL">กรองทุกสังกัดหน่วยเบิก (All Units)</option>
              {units.map(unit => (
                <option key={unit.id} value={unit.id}>{unit.name}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* User Directory Table Card */}
      <div className="bg-[#0B1120] border border-slate-800/85 rounded-xl shadow-lg overflow-hidden">
        
        <div className="px-5 py-4 border-b border-slate-800 flex justify-between items-center bg-[#0B1120] text-slate-200">
          <span className="text-xs font-bold font-mono tracking-wider text-slate-400 flex items-center gap-1.5 uppercase">
            <Users className="h-4 w-4 text-emerald-400" />
            บัญชีรายชื่อผู้ใช้งานและระดับสิทธิ์ ({filteredUsers.length} รายการ)
          </span>
          {searchQuery && (
            <span className="text-[10px] bg-[#070b13] text-slate-400 border border-slate-800 px-2.5 py-0.5 rounded-full font-mono">
              ผลการค้นหา: {filteredUsers.length} นาย
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-10 text-center text-xs text-slate-500 font-mono">
              <span className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-500 mr-2" />
              กำลังโหลดบัญชีผู้ใช้งานระบบ...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 font-mono space-y-1">
              <HelpCircle className="h-8 w-8 mx-auto text-slate-600 mb-2" />
              <p>ไม่พบบัญชีผู้ใช้งานที่ตรงตามตัวเลือกการค้นหา</p>
              <p className="text-[11px] text-slate-600">กรุณาลองเปลี่ยนคำค้นหาหรือตั้งค่าตัวกรองใหม่</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#070b13] border-b border-slate-800 text-slate-400 font-mono font-bold uppercase text-[10px]">
                  <th className="px-5 py-3">ยศ - ชื่อ - นามสกุล</th>
                  <th className="px-5 py-3">รหัสผู้ใช้ (ID)</th>
                  <th className="px-5 py-3">รหัสผ่าน (PASSWORD)</th>
                  <th className="px-5 py-3">สังกัดหน่วยงาน</th>
                  <th className="px-5 py-3">ระดับสิทธิ์ใช้งาน</th>
                  <th className="px-5 py-3 text-right">ตัวเลือกจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredUsers.map((user) => {
                  const roleInfo = getRoleDetails(user.role);
                  const isPassVisible = !!visiblePasswords[user.id];
                  const displayPassword = user.password || user.id;

                  return (
                    <tr key={user.id} className="hover:bg-slate-900/30 transition-colors">
                      {/* Name & Rank */}
                      <td className="px-5 py-3.5 font-sans">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-xs text-slate-400 shrink-0 font-bold font-mono">
                            {user.rank}
                          </div>
                          <div>
                            <span className="font-bold text-slate-200 block">
                              {user.rank} {user.name}
                            </span>
                            {user.position && (
                              <span className="text-[10px] text-emerald-400 font-medium block">
                                ตำแหน่ง: {user.position}
                              </span>
                            )}
                            {(user.phone || user.email) && (
                              <span className="text-[9px] text-slate-400 font-mono block mt-0.5">
                                {user.phone && `📞 ${user.phone}`} {user.email && ` | ✉ ${user.email}`}
                              </span>
                            )}
                            <span className="text-[9px] text-slate-500 font-mono uppercase block mt-0.5">
                              ID: {user.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Login ID */}
                      <td className="px-5 py-3.5 font-mono text-slate-300 font-bold">
                        {user.id}
                      </td>

                      {/* Masked Password */}
                      <td className="px-5 py-3.5 font-mono">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Lock className="h-3 w-3 text-slate-600" />
                          <span className={`${isPassVisible && (currentUser.role === 'ADMIN' || currentUser.id === user.id) ? 'text-slate-200' : 'text-slate-600 tracking-widest'}`}>
                            {isPassVisible && (currentUser.role === 'ADMIN' || currentUser.id === user.id) ? displayPassword : '••••••••'}
                          </span>
                          {(currentUser.role === 'ADMIN' || currentUser.id === user.id) && (
                            <button
                              onClick={() => togglePasswordVisibility(user.id)}
                              className="p-1 text-slate-500 hover:text-slate-300 rounded transition"
                              title={isPassVisible ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                            >
                              {isPassVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Unit */}
                      <td className="px-5 py-3.5 font-sans">
                        <span className="text-slate-300 font-medium">
                          {getUnitName(user.unitId)}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono block mt-0.5 uppercase font-semibold">
                          {user.unitId}
                        </span>
                      </td>

                      {/* Role Badge */}
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center px-2 py-0.5 text-[9px] font-bold font-mono rounded border uppercase ${roleInfo.color}`}>
                          {roleInfo.label}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="px-5 py-3.5 text-right font-mono">
                        <div className="flex items-center justify-end gap-1.5">
                          {currentUser.role === 'ADMIN' ? (
                            <>
                              <button
                                onClick={() => openEditModal(user)}
                                className="p-1.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-900/40 rounded-lg transition"
                                title="แก้ไขสมาชิก"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              {user.id !== currentUser.id && (
                                <button
                                  onClick={() => setDeletingUser(user)}
                                  className="p-1.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-900/40 rounded-lg transition"
                                  title="ลบสมาชิก"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-[10px] text-slate-500 italic">ไม่มีสิทธิ์แก้ไข</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Role Notice */}
      {currentUser.role !== 'ADMIN' && (
        <div className="p-3.5 bg-amber-950/20 border border-amber-900/50 text-amber-200 text-xs rounded-xl flex items-center gap-2 shadow-sm">
          <ShieldAlert className="h-4.5 w-4.5 shrink-0 text-amber-400" />
          <span>คุณอยู่ในสิทธิ์การใช้งานระดับ <strong className="text-amber-300 font-mono">{currentUser.role === 'OFFICER' ? 'เจ้าหน้าที่คลังน้ำมัน' : 'ผู้ใช้งานประจำหน่วย'}</strong> ซึ่งเข้าดูข้อมูลสมาชิกระบบเติมน้ำมันได้เท่านั้น การเพิ่มสมาชิกใหม่, การปรับปรุงบทบาทสิทธิ์ (ROLE) และการลบบัญชีผู้ใช้เป็นหน้าที่เฉพาะของแอดมินระบบ (ADMIN) เท่านั้น</span>
        </div>
      )}

      {/* Modal: ADD USER */}
      {showAddModal && (
        <div className="fixed inset-0 bg-[#04060b]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#0B1120] border border-slate-800/90 rounded-2xl max-w-md w-full shadow-2xl relative overflow-hidden flex flex-col">
            <div className="absolute right-0 top-0 h-16 w-16 bg-emerald-500/5 rounded-full blur-2xl" />
            
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex justify-between items-center z-10">
              <span className="text-xs font-bold font-mono tracking-wider text-slate-300 flex items-center gap-1.5 uppercase">
                <UserPlus className="h-4 w-4 text-emerald-400" />
                ลงทะเบียนสมาชิกใหม่
              </span>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-500 hover:text-slate-300 rounded transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddUserSubmit} className="p-5 space-y-4 flex-1">
              
              <div className="grid grid-cols-2 gap-3">
                {/* ID Field */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    รหัสผู้ใช้งาน (ID) *
                  </label>
                  <input
                    type="text"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="เช่น somchai2026"
                    value={formId}
                    onChange={(e) => setFormId(e.target.value)}
                  />
                </div>

                {/* Password Field */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    รหัสผ่าน (PASSWORD) *
                  </label>
                  <input
                    type="password"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="ตั้งรหัสผ่านสำหรับเข้าสู่ระบบ"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                  />
                </div>
              </div>

              {/* Rank & Name */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    ยศกำลังพล *
                  </label>
                  <select
                    className="block w-full px-2 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    value={formRank}
                    onChange={(e) => setFormRank(e.target.value)}
                  >
                    {ranks.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    ชื่อ-นามสกุลจริง *
                  </label>
                  <input
                    type="text"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="เช่น สมศักดิ์ รักสงบ"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>
              </div>

              {/* Unit Dropdown */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                  สังกัดหน่วยเบิกน้ำมัน *
                </label>
                <select
                  required
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                  value={formUnitId}
                  onChange={(e) => setFormUnitId(e.target.value)}
                >
                  {units.map(unit => (
                    <option key={unit.id} value={unit.id}>{unit.name} ({unit.id})</option>
                  ))}
                </select>
              </div>

              {/* Role Dropdown */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                  ระดับสิทธิ์ใช้งานระบบ *
                </label>
                <select
                  required
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as any)}
                >
                  <option value="REQUISITIONER">ผู้ใช้งานทั่วไป / ตัวแทนหน่วยเบิก (User)</option>
                  <option value="OFFICER">เจ้าหน้าที่คลังเติมจ่าย (Officer)</option>
                  <option value="ADMIN">ผู้ดูแลระบบคลังใหญ่ (Admin)</option>
                </select>
              </div>

              {/* Position Field */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                  ตำแหน่งหน้าที่ *
                </label>
                <input
                  type="text"
                  required
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                  placeholder="เช่น เจ้าหน้าที่พัสดุ / นายทหารส่งกำลัง"
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                />
              </div>

              {/* Phone & Email Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    เบอร์โทรศัพท์ *
                  </label>
                  <input
                    type="tel"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="ระบุเบอร์โทรศัพท์"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    อีเมล *
                  </label>
                  <input
                    type="email"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="ระบุอีเมล"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="pt-3 flex gap-2 justify-end border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-lg transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition shadow-md tactical-glow-green"
                >
                  ยืนยันบันทึก
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Modal: EDIT USER */}
      {editingUser && (
        <div className="fixed inset-0 bg-[#04060b]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#0B1120] border border-slate-800/90 rounded-2xl max-w-md w-full shadow-2xl relative overflow-hidden flex flex-col">
            <div className="absolute right-0 top-0 h-16 w-16 bg-indigo-500/5 rounded-full blur-2xl" />
            
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex justify-between items-center z-10">
              <span className="text-xs font-bold font-mono tracking-wider text-slate-300 flex items-center gap-1.5 uppercase">
                <Edit2 className="h-4 w-4 text-emerald-400" />
                แก้ไขข้อมูลสมาชิก
              </span>
              <button 
                onClick={() => setEditingUser(null)}
                className="p-1 text-slate-500 hover:text-slate-300 rounded transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleEditUserSubmit} className="p-5 space-y-4 flex-1">
              
              <div className="grid grid-cols-2 gap-3">
                {/* ID Field (READ-ONLY) */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 font-mono">
                    รหัสผู้ใช้งาน (ID - แก้ไขไม่ได้)
                  </label>
                  <input
                    type="text"
                    disabled
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#04060b] text-slate-500 rounded-lg text-xs font-mono font-bold"
                    value={formId}
                  />
                </div>

                {/* Password Field */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    รหัสผ่านใหม่ (PASSWORD) *
                  </label>
                  <input
                    type="text"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition font-mono"
                    placeholder="ตั้งรหัสผ่านใหม่"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                  />
                </div>
              </div>

              {/* Rank & Name */}
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    ยศกำลังพล *
                  </label>
                  <select
                    className="block w-full px-2 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    value={formRank}
                    onChange={(e) => setFormRank(e.target.value)}
                  >
                    {ranks.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    ชื่อ-นามสกุลจริง *
                  </label>
                  <input
                    type="text"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="เช่น สมศักดิ์ รักสงบ"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>
              </div>

              {/* Unit Dropdown */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                  สังกัดหน่วยเบิกน้ำมัน *
                </label>
                <select
                  required
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                  value={formUnitId}
                  onChange={(e) => setFormUnitId(e.target.value)}
                >
                  {units.map(unit => (
                    <option key={unit.id} value={unit.id}>{unit.name} ({unit.id})</option>
                  ))}
                </select>
              </div>

              {/* Role Dropdown */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                  ระดับสิทธิ์ใช้งานระบบ *
                </label>
                <select
                  required
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as any)}
                >
                  <option value="REQUISITIONER">ผู้ใช้งานทั่วไป / ตัวแทนหน่วยเบิก (User)</option>
                  <option value="OFFICER">เจ้าหน้าที่คลังเติมจ่าย (Officer)</option>
                  <option value="ADMIN">ผู้ดูแลระบบคลังใหญ่ (Admin)</option>
                </select>
              </div>

              {/* Position Field */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                  ตำแหน่งหน้าที่ *
                </label>
                <input
                  type="text"
                  required
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                  placeholder="เช่น เจ้าหน้าที่พัสดุ / นายทหารส่งกำลัง"
                  value={formPosition}
                  onChange={(e) => setFormPosition(e.target.value)}
                />
              </div>

              {/* Phone & Email Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    เบอร์โทรศัพท์ *
                  </label>
                  <input
                    type="tel"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="ระบุเบอร์โทรศัพท์"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    อีเมล *
                  </label>
                  <input
                    type="email"
                    required
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#070b13] text-slate-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-transparent text-xs transition"
                    placeholder="ระบุอีเมล"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Self Edit Warning */}
              {editingUser.id === currentUser.id && (
                <div className="p-3 bg-red-950/20 border border-red-900/30 text-red-200 text-[10px] rounded-lg">
                  ⚠️ ข้อควรระวัง: คุณกำลังแก้ไขข้อมูลบัญชีของคุณเอง หากแก้ไขรหัสผ่านหรือระดับสิทธิ์ ระบบจะนำคุณออกจากเซสชันและบังคับให้เข้าสู่ระบบใหม่อีกครั้งเพื่อความปลอดภัย
                </div>
              )}

              {/* Buttons */}
              <div className="pt-3 flex gap-2 justify-end border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-lg transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition shadow-md tactical-glow-green"
                >
                  บันทึกการแก้ไข
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Dialog: DELETE USER CONFIRMATION */}
      {deletingUser && (
        <div className="fixed inset-0 bg-[#04060b]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#0B1120] border border-red-900/40 rounded-2xl max-w-sm w-full shadow-2xl relative overflow-hidden">
            <div className="absolute right-0 top-0 h-16 w-16 bg-red-500/5 rounded-full blur-2xl" />
            
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-2.5 text-red-400 border-b border-slate-800 pb-3">
                <Trash2 className="h-5 w-5 shrink-0" />
                <span className="text-xs font-bold font-mono tracking-wider uppercase">
                  ยืนยันลบสมาชิกออกจากระบบ
                </span>
              </div>

              <div className="space-y-2 text-xs text-slate-300">
                <p>คุณแน่ใจหรือไม่ที่จะดำเนินการลบผู้ใช้งานบัญชีนี้:</p>
                <div className="p-3 bg-red-950/20 border border-red-900/30 rounded-lg space-y-1 text-slate-200 font-mono text-[11px]">
                  <div><strong className="text-slate-400">ชื่อสมาชิก:</strong> {deletingUser.rank} {deletingUser.name}</div>
                  <div><strong className="text-slate-400">รหัสผู้ใช้ (ID):</strong> {deletingUser.id}</div>
                  <div><strong className="text-slate-400">ระดับสิทธิ์:</strong> {deletingUser.role}</div>
                  <div><strong className="text-slate-400">สังกัด:</strong> {getUnitName(deletingUser.unitId)}</div>
                </div>
                <p className="text-rose-400 font-bold text-[10px]">
                  ⚠️ คำเตือน: การกระทำนี้ไม่สามารถย้อนคืนได้ บัญชีรายชื่อของกำลังพลดังกล่าวจะถูกทำลายและไม่สามารถเข้าสู่ระบบเพื่อขอเบิกจ่ายได้อีกต่อไป!
                </p>
              </div>

              <div className="pt-2 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setDeletingUser(null)}
                  className="px-4 py-2 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-lg transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={handleDeleteUserConfirm}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition shadow-md"
                >
                  ยืนยันลบถาวร
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
