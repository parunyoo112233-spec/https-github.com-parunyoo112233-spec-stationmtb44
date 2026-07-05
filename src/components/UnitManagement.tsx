/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RequisitionUnit, FuelType, FUEL_DETAILS, User, DepartmentType, DEPARTMENT_NAMES, FUEL_PRICES } from '../types';
import { createUnit, updateUnit, deleteUnit, createNotification } from '../lib/supabase';
import { 
  Users, Plus, Edit2, Check, X, ShieldAlert, Award, Calendar, 
  BarChart2, Coins, Wallet, ArrowUpRight, Filter, Layers, Info, Trash2
} from 'lucide-react';

interface UnitManagementProps {
  currentUser: User;
  units: RequisitionUnit[];
  onUnitsUpdated: () => void;
}

export default function UnitManagement({ currentUser, units, onUnitsUpdated }: UnitManagementProps) {
  const [isAddingUnit, setIsAddingUnit] = useState(false);
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<DepartmentType | 'ALL'>('ALL');

  // New Unit Form State
  const [newUnitId, setNewUnitId] = useState('');
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitDept, setNewUnitDept] = useState<DepartmentType>('SUPPORT');
  const [newUnitCreditLimit, setNewUnitCreditLimit] = useState(150000);
  const [newUnitQuota, setNewUnitQuota] = useState<Record<FuelType, number>>({
    DIESEL: 1000,
    GASOHOL_95: 1000,
    GASOHOL_91: 1000,
  });

  // Edit Unit State
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState<DepartmentType>('SUPPORT');
  const [editCreditLimit, setEditCreditLimit] = useState(150000);
  const [editCreditUsed, setEditCreditUsed] = useState(0);
  const [editQuota, setEditQuota] = useState<Record<FuelType, number>>({
    DIESEL: 0,
    GASOHOL_95: 0,
    GASOHOL_91: 0,
  });

  // Top Up Dialog State
  const [topUpUnitId, setTopUpUnitId] = useState<string | null>(null);
  const [topUpDiesel, setTopUpDiesel] = useState<number>(0);
  const [topUpGasohol95, setTopUpGasohol95] = useState<number>(0);
  const [topUpGasohol91, setTopUpGasohol91] = useState<number>(0);
  const [topUpSlipNumber, setTopUpSlipNumber] = useState<string>('');
  const [topUpSlipDate, setTopUpSlipDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [topUpBudgetProject, setTopUpBudgetProject] = useState<string>('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Department Styling helper
  const getDeptStyle = (dept: DepartmentType) => {
    switch (dept) {
      case 'COMBAT':
        return { text: 'text-rose-400', bg: 'bg-rose-950/40 border-rose-900/50', label: DEPARTMENT_NAMES.COMBAT };
      case 'SUPPORT':
        return { text: 'text-emerald-400', bg: 'bg-emerald-950/40 border-emerald-900/50', label: DEPARTMENT_NAMES.SUPPORT };
      case 'MEDICAL':
        return { text: 'text-blue-400', bg: 'bg-blue-950/40 border-blue-900/50', label: DEPARTMENT_NAMES.MEDICAL };
      case 'TRAINING':
        return { text: 'text-orange-400', bg: 'bg-orange-950/40 border-orange-900/50', label: DEPARTMENT_NAMES.TRAINING };
      case 'HEADQUARTERS':
        return { text: 'text-purple-400', bg: 'bg-purple-950/40 border-purple-900/50', label: DEPARTMENT_NAMES.HEADQUARTERS };
      default:
        return { text: 'text-slate-400', bg: 'bg-slate-950/40 border-slate-900/50', label: 'ทั่วไป' };
    }
  };

  // Aggregated Stats
  const totalAllocatedCredit = units.reduce((sum, u) => sum + (u.creditLimit || 0), 0);
  const totalUsedCredit = units.reduce((sum, u) => sum + (u.creditUsed || 0), 0);
  const totalRemainingCredit = Math.max(0, totalAllocatedCredit - totalUsedCredit);

  // Filtered Units
  const filteredUnits = activeFilter === 'ALL' 
    ? units 
    : units.filter(u => u.departmentType === activeFilter);

  // Handle adding a new unit
  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newUnitName.trim()) {
      setError('กรุณากรอกชื่อหน่วยเบิก');
      return;
    }

    // Auto generate unique unit ID
    let generatedId = '';
    let attempts = 0;
    do {
      generatedId = 'UNIT-' + Math.floor(1000 + Math.random() * 9000);
      attempts++;
    } while (units.some(u => u.id === generatedId) && attempts < 10);

    const newUnit: RequisitionUnit = {
      id: generatedId,
      name: newUnitName.trim(),
      departmentType: newUnitDept,
      allocatedQuota: { ...newUnitQuota },
      usedQuota: { DIESEL: 0, GASOHOL_95: 0, GASOHOL_91: 0 },
      creditLimit: newUnitCreditLimit,
      creditUsed: 0,
    };

    try {
      await createUnit(newUnit);
      
      // Notify Requisitioner/System
      try {
        await createNotification({
          id: `NOTIF-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          title: 'ได้รับการจัดสรรบัญชีน้ำมันใหม่',
          message: `จัดตั้งหน่วย ${newUnitName.trim()} และได้รับการจัดสรรสิทธิ์น้ำมันรายเดือน: ดีเซล ${newUnitQuota.DIESEL.toLocaleString()} ล., แก๊สโซฮอล์ 95 ${newUnitQuota.GASOHOL_95.toLocaleString()} ล., แก๊สโซฮอล์ 91 ${newUnitQuota.GASOHOL_91.toLocaleString()} ล.`,
          type: 'SUCCESS',
          targetRole: 'REQUISITIONER',
          targetUnitId: generatedId,
          isRead: false
        });
      } catch (e) {
        console.warn('Failed to notify allocation:', e);
      }

      setSuccess(`ลงทะเบียนจัดตั้งหน่วยเบิก ${newUnitName} เรียบร้อยแล้ว`);
      setIsAddingUnit(false);
      setNewUnitId('');
      setNewUnitName('');
      setNewUnitDept('SUPPORT');
      setNewUnitCreditLimit(150000);
      setNewUnitQuota({ DIESEL: 1000, GASOHOL_95: 1000, GASOHOL_91: 1000 });
      onUnitsUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการสร้างหน่วยเบิก');
    }
  };

  // Start editing unit
  const handleStartEdit = (unit: RequisitionUnit) => {
    setEditingUnitId(unit.id);
    setEditName(unit.name);
    setEditDept(unit.departmentType || 'SUPPORT');
    setEditCreditLimit(unit.creditLimit ?? 150000);
    setEditCreditUsed(unit.creditUsed ?? 0);
    setEditQuota({ ...unit.allocatedQuota });
  };

  // Save edited unit
  const handleSaveEdit = async (unit: RequisitionUnit) => {
    setError('');
    setSuccess('');

    const updatedUnit: RequisitionUnit = {
      ...unit,
      name: editName.trim(),
      departmentType: editDept,
      creditLimit: editCreditLimit,
      creditUsed: editCreditUsed,
      allocatedQuota: editQuota,
    };

    // Calculate changes for notifications
    const changes: string[] = [];
    (Object.keys(editQuota) as FuelType[]).forEach(type => {
      const oldVal = unit.allocatedQuota[type] || 0;
      const newVal = editQuota[type] || 0;
      if (oldVal !== newVal) {
        changes.push(`${FUEL_DETAILS[type]?.name || type}: ${newVal.toLocaleString()} ลิตร (เดิม ${oldVal.toLocaleString()} ลิตร)`);
      }
    });

    try {
      await updateUnit(updatedUnit);
      
      if (changes.length > 0) {
        try {
          await createNotification({
            id: `NOTIF-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            title: 'ได้รับการจัดสรรบัญชีน้ำมันใหม่',
            message: `หน่วย ${unit.name} ได้รับการจัดสรรสิทธิและโควตาน้ำมันใหม่: ${changes.join(', ')}`,
            type: 'SUCCESS',
            targetRole: 'REQUISITIONER',
            targetUnitId: unit.id,
            isRead: false
          });
        } catch (e) {
          console.warn('Failed to notify allocation edit:', e);
        }
      }

      setSuccess(`อัปเดตข้อมูลบัญชีน้ำมันของหน่วย ${editName} เรียบร้อยแล้ว`);
      setEditingUnitId(null);
      onUnitsUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการอัปเดตข้อมูลหน่วยเบิก');
    }
  };

  // Top Up Credit Action
  const handleTopUpCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpUnitId) return;
    setError('');
    setSuccess('');

    const unit = units.find(u => u.id === topUpUnitId);
    if (!unit) return;

    if (topUpDiesel <= 0 && topUpGasohol95 <= 0 && topUpGasohol91 <= 0) {
      setError('กรุณาระบุจำนวนน้ำมันอย่างน้อย 1 ชนิดที่ต้องการจัดสรร');
      return;
    }

    try {
      // Calculate additional credit value based on FUEL_PRICES
      const dieselVal = topUpDiesel * FUEL_PRICES.DIESEL;
      const gas95Val = topUpGasohol95 * FUEL_PRICES.GASOHOL_95;
      const gas91Val = topUpGasohol91 * FUEL_PRICES.GASOHOL_91;
      const totalTopUpValue = dieselVal + gas95Val + gas91Val;

      const updatedUnit: RequisitionUnit = {
        ...unit,
        allocatedQuota: {
          DIESEL: (unit.allocatedQuota.DIESEL || 0) + topUpDiesel,
          GASOHOL_95: (unit.allocatedQuota.GASOHOL_95 || 0) + topUpGasohol95,
          GASOHOL_91: (unit.allocatedQuota.GASOHOL_91 || 0) + topUpGasohol91,
        },
        creditLimit: (unit.creditLimit ?? 150000) + totalTopUpValue,
      };

      await updateUnit(updatedUnit);

      // Notify Requisitioner
      try {
        const fuelDetailsStr = [
          topUpDiesel > 0 ? `ดีเซล ${topUpDiesel.toLocaleString()} ลิตร` : '',
          topUpGasohol95 > 0 ? `แก๊สโซฮอล์ 95 ${topUpGasohol95.toLocaleString()} ลิตร` : '',
          topUpGasohol91 > 0 ? `แก๊สโซฮอล์ 91 ${topUpGasohol91.toLocaleString()} ลิตร` : '',
        ].filter(Boolean).join(', ');

        const formattedSlipDate = topUpSlipDate 
          ? new Date(topUpSlipDate).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' }) 
          : '-';

        await createNotification({
          id: `NOTIF-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          title: 'ได้รับการจัดสรรน้ำมันเพิ่มเติม',
          message: `หน่วย ${unit.name} ได้รับจัดสรรน้ำมันเพิ่มเติมจากคลัง ตามใบเบิกเลขที่: ${topUpSlipNumber || '-'} ลงวันที่: ${formattedSlipDate} งบงาน: ${topUpBudgetProject || '-'} โดยมียอดจัดสรรที่ได้รับ: ${fuelDetailsStr}`,
          type: 'SUCCESS',
          targetRole: 'REQUISITIONER',
          targetUnitId: unit.id,
          isRead: false
        });
      } catch (e) {
        console.warn('Failed to notify allocation top up:', e);
      }

      setSuccess(`บันทึกจัดสรรน้ำมันเพิ่มเติมตามใบเบิกเลขที่ ${topUpSlipNumber} สำเร็จ เรียบร้อยแล้ว!`);
      setTopUpUnitId(null);
      // Reset form fields
      setTopUpDiesel(0);
      setTopUpGasohol95(0);
      setTopUpGasohol91(0);
      setTopUpSlipNumber('');
      setTopUpSlipDate(new Date().toISOString().split('T')[0]);
      setTopUpBudgetProject('');
      onUnitsUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการจัดสรรน้ำมัน');
    }
  };

  const handleResetMonthlyCreditsAndQuota = async (unit: RequisitionUnit) => {
    if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะรีเซ็ตบัญชีและปริมาณการเบิกน้ำมันรายเดือนของหน่วย "${unit.name}"? การดำเนินการนี้จะรีเซ็ตยอดการเบิกใช้น้ำมันของรอบเดือนนี้ให้กลับเป็นศูนย์`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      const updatedUnit: RequisitionUnit = {
        ...unit,
        creditUsed: 0,
        usedQuota: {
          DIESEL: 0,
          GASOHOL_95: 0,
          GASOHOL_91: 0,
        },
      };

      await updateUnit(updatedUnit);

      // Notify Requisitioner
      try {
        await createNotification({
          id: `NOTIF-${Date.now().toString().slice(-6)}`,
          timestamp: new Date().toISOString(),
          title: 'รีเซ็ตยอดการเบิกน้ำมันรายเดือน',
          message: `หน่วย ${unit.name} ได้รับการรีเซ็ตยอดเบิกใช้น้ำมันรอบเดือนกลับสู่ศูนย์เป็นที่เรียบร้อยแล้ว`,
          type: 'INFO',
          targetRole: 'REQUISITIONER',
          targetUnitId: unit.id,
          isRead: false
        });
      } catch (e) {
        console.warn('Failed to notify reset:', e);
      }

      setSuccess(`รีเซ็ตบัญชีและปริมาณการเบิกน้ำมันรายเดือนของหน่วย "${unit.name}" สำเร็จแล้ว`);
      onUnitsUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการรีเซ็ต');
    }
  };

  const handleDeleteUnit = async (unit: RequisitionUnit) => {
    if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะลบหน่วยเบิก "${unit.name}"? การดำเนินการนี้ไม่สามารถย้อนกลับได้`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      await deleteUnit(unit.id);
      setSuccess(`ลบหน่วยเบิก "${unit.name}" เรียบร้อยแล้ว`);
      onUnitsUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการลบหน่วยเบิก');
    }
  };

  return (
    <div className="space-y-6 font-sans antialiased">
      {/* Main UI Container */}
      <div className="hud-card rounded-xl shadow-xl border border-slate-800/80 p-6 font-sans">
        
        {/* Header Block */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-5 bg-slate-950/10 -mx-6 px-6 -mt-6 pt-5">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 uppercase tracking-wider font-mono">
              <Users className="h-4.5 w-4.5 text-emerald-400" />
              จัดการหน่วยงานขอเบิก และบัญชีน้ำมัน มทบ.44 (ACCOUNT SYSTEM)
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">กำหนดกลุ่มสังกัดควบคุมสายกำลังพล และตั้งค่าสิทธิบัญชีปริมาตรน้ำมันสูงสุดรายหน่วยงาน</p>
          </div>
          
          {currentUser.role === 'ADMIN' && (
            <button
              onClick={() => setIsAddingUnit(!isAddingUnit)}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono tracking-wide uppercase rounded-xl transition shadow-lg active:bg-emerald-700"
            >
              {isAddingUnit ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {isAddingUnit ? 'CANCEL' : 'REGISTER NEW UNIT'}
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-950/25 border border-red-900/40 text-red-300 text-xs rounded-xl font-semibold">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-emerald-950/25 border border-emerald-900/40 text-emerald-300 text-xs rounded-xl font-semibold">
            ✓ {success}
          </div>
        )}

        {/* Add New Unit Form */}
        {isAddingUnit && (
          <form onSubmit={handleAddUnit} className="mb-6 p-5 bg-[#05070c]/50 border border-slate-850 rounded-xl space-y-4">
            <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-2.5 uppercase tracking-wider font-mono text-emerald-400">
              <Plus className="h-4 w-4 text-emerald-400" />
              ลงทะเบียนจัดตั้งหน่วยขอรับสนับสนุน และสิทธิบัญชีน้ำมันเชื้อเพลิงรายเดือน (REQUISITION REGISTER)
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">ชื่อหน่วยเบิก (UNIT NAME) *</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น กองพันทหารราบที่ 1"
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  value={newUnitName}
                  onChange={(e) => setNewUnitName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">กลุ่มประเภทหน่วยงาน (DEPARTMENT) *</label>
                <select
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  value={newUnitDept}
                  onChange={(e) => setNewUnitDept(e.target.value as DepartmentType)}
                >
                  {Object.entries(DEPARTMENT_NAMES).map(([key, name]) => (
                    <option key={key} value={key}>{name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">กำหนดสิทธิทางบัญชีน้ำมันสูงสุดต่อเดือน (ลิตร - FUEL BUDGET)</label>
              <div className="grid grid-cols-3 gap-3">
                {Object.keys(FUEL_DETAILS).map(type => {
                  const key = type as FuelType;
                  return (
                    <div key={key} className="p-3 border border-slate-800/80 rounded-xl bg-[#03050a]/60">
                      <span className="text-[10px] font-bold text-slate-400 block mb-1.5">{FUEL_DETAILS[key].name}</span>
                      <input
                        type="number"
                        min="0"
                        className="block w-full px-2.5 py-1.5 border border-slate-800 bg-[#05070c] text-slate-100 rounded-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        value={newUnitQuota[key]}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          setNewUnitQuota(prev => ({ ...prev, [key]: val }));
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-550 text-white text-xs font-bold font-mono uppercase tracking-wider rounded-lg transition shadow-md"
              >
                ยืนยันการจัดตั้งหน่วย (SUBMIT REGISTER)
              </button>
            </div>
          </form>
        )}

        {/* Quick Department Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-4 border-b border-slate-800/60">
          <span className="text-xs text-slate-400 font-bold flex items-center gap-1 mr-2 shrink-0 uppercase tracking-wider font-mono">
            <Filter className="h-3.5 w-3.5 text-slate-500" /> สังกัดควบคุม (FILTER):
          </span>
          <button
            onClick={() => setActiveFilter('ALL')}
            className={`px-3 py-1.5 text-[10px] font-bold uppercase font-mono rounded-lg border transition ${
              activeFilter === 'ALL'
                ? 'bg-slate-850 text-slate-100 border-slate-700 shadow-sm font-bold'
                : 'bg-transparent text-slate-400 border-transparent hover:text-white hover:border-slate-800'
            }`}
          >
            ทั้งหมด ({units.length})
          </button>
          {Object.entries(DEPARTMENT_NAMES).map(([key, name]) => {
            const count = units.filter(u => u.departmentType === key).length;
            return (
              <button
                key={key}
                onClick={() => setActiveFilter(key as DepartmentType)}
                className={`px-3 py-1.5 text-[10px] font-bold uppercase font-mono rounded-lg border transition shrink-0 ${
                  activeFilter === key
                    ? 'bg-slate-850 text-slate-100 border-slate-700 shadow-sm font-bold'
                    : 'bg-transparent text-slate-400 border-transparent hover:text-white hover:border-slate-800'
                }`}
              >
                {name} ({count})
              </button>
            );
          })}
        </div>

        {/* Top Up Credit Modal Popover */}
        {topUpUnitId && (
          <div className="fixed inset-0 bg-[#03050a]/95 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
            <div className="bg-[#0b0e14] border border-slate-800/80 rounded-xl p-6 max-w-lg w-full shadow-2xl space-y-4 font-sans relative my-8">
              <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-500/5 blur-xl pointer-events-none rounded-full" />
              <div className="flex justify-between items-center border-b border-slate-850 pb-3">
                <h4 className="font-bold text-slate-200 text-xs uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Coins className="h-4 w-4 text-emerald-400 animate-bounce" />
                  บันทึกการจัดสรรน้ำมันเพิ่มเติมจากใบเบิก (RECORD FUEL ALLOCATION)
                </h4>
                <button onClick={() => setTopUpUnitId(null)} className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>
              
              <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-lg text-xs space-y-1 text-slate-300">
                <p>หน่วยรับการจัดสรร: <strong className="text-emerald-400">"{units.find(u => u.id === topUpUnitId)?.name}"</strong></p>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  กรุณากรอกข้อมูลจากใบเบิก และระบุจำนวนลิตรของน้ำมันเชื้อเพลิงแต่ละชนิดที่ได้รับการอนุมัติจัดสรรเข้าบัญชีเสบียงของหน่วย ระบบจะอัปเดตยอดโควตาและเพิ่มสิทธิ์วงเงินเครดิตให้อัตโนมัติ
                </p>
              </div>

              <form onSubmit={handleTopUpCredit} className="space-y-4">
                {/* ข้อมูลเอกสารและงบงาน */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 font-mono">1. ใบเบิกเลขที่ (REQUISITION SLIP NO.) *</label>
                    <input
                      type="text"
                      required
                      placeholder="เช่น ขส.ทบ. 124/69"
                      className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 text-xs rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                      value={topUpSlipNumber}
                      onChange={(e) => setTopUpSlipNumber(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 font-mono">2. ลงวันที่ (SLIP DATE) *</label>
                    <input
                      type="date"
                      required
                      className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 text-xs rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                      value={topUpSlipDate}
                      onChange={(e) => setTopUpSlipDate(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 font-mono">3. แหล่งงบงาน / โครงการ (BUDGET PROJECT) *</label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น งบประมาณประจำปี 2569 / งานลาดตระเวนชายแดน"
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 text-xs rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                    value={topUpBudgetProject}
                    onChange={(e) => setTopUpBudgetProject(e.target.value)}
                  />
                </div>

                {/* จำนวนน้ำมัน 3 ชนิด */}
                <div className="border-t border-b border-slate-850/60 py-3.5 my-2 space-y-3">
                  <h5 className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 font-mono">4. ระบุปริมาณน้ำมันจัดสรรเพิ่มเติม (FUEL QUANTITY)</h5>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* ดีเซล */}
                    <div className="p-2.5 bg-slate-900/20 border border-slate-850 rounded-lg">
                      <label className="block text-[10px] font-bold text-green-400 mb-1.5 font-sans">ดีเซล (DIESEL)</label>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          className="block w-full pr-8 pl-2 py-1.5 border border-slate-800 bg-[#05070c] text-slate-200 font-mono text-xs rounded-md focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                          value={topUpDiesel}
                          onChange={(e) => setTopUpDiesel(Math.max(0, parseInt(e.target.value) || 0))}
                        />
                        <span className="absolute right-2 top-1.5 text-[9px] font-mono text-slate-500">ลิตร</span>
                      </div>
                      <p className="text-[9px] text-slate-500 mt-1 font-mono">฿{FUEL_PRICES.DIESEL}/ลิตร</p>
                    </div>

                    {/* แก๊สโซฮอล์ 95 */}
                    <div className="p-2.5 bg-slate-900/20 border border-slate-850 rounded-lg">
                      <label className="block text-[10px] font-bold text-red-400 mb-1.5 font-sans">แก๊สโซฮอล์ 95</label>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          className="block w-full pr-8 pl-2 py-1.5 border border-slate-800 bg-[#05070c] text-slate-200 font-mono text-xs rounded-md focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                          value={topUpGasohol95}
                          onChange={(e) => setTopUpGasohol95(Math.max(0, parseInt(e.target.value) || 0))}
                        />
                        <span className="absolute right-2 top-1.5 text-[9px] font-mono text-slate-500">ลิตร</span>
                      </div>
                      <p className="text-[9px] text-slate-500 mt-1 font-mono">฿{FUEL_PRICES.GASOHOL_95}/ลิตร</p>
                    </div>

                    {/* แก๊สโซฮอล์ 91 */}
                    <div className="p-2.5 bg-slate-900/20 border border-slate-850 rounded-lg">
                      <label className="block text-[10px] font-bold text-orange-400 mb-1.5 font-sans">แก๊สโซฮอล์ 91</label>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          className="block w-full pr-8 pl-2 py-1.5 border border-slate-800 bg-[#05070c] text-slate-200 font-mono text-xs rounded-md focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                          value={topUpGasohol91}
                          onChange={(e) => setTopUpGasohol91(Math.max(0, parseInt(e.target.value) || 0))}
                        />
                        <span className="absolute right-2 top-1.5 text-[9px] font-mono text-slate-500">ลิตร</span>
                      </div>
                      <p className="text-[9px] text-slate-500 mt-1 font-mono">฿{FUEL_PRICES.GASOHOL_91}/ลิตร</p>
                    </div>
                  </div>
                </div>

                {/* แสดงสรุปปริมาณลิตรที่จะจัดสรร */}
                <div className="p-3 bg-emerald-950/10 border border-emerald-900/20 rounded-lg flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-sans">รวมปริมาณน้ำมันที่จะจัดสรรเพิ่มเติม:</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">
                    {(topUpDiesel + topUpGasohol95 + topUpGasohol91).toLocaleString()} ลิตร
                  </span>
                </div>

                <div className="flex gap-2 justify-end pt-2 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={() => setTopUpUnitId(null)}
                    className="px-3 py-1.5 text-xs font-bold uppercase font-mono text-slate-400 hover:bg-slate-800 rounded-lg transition"
                  >
                    ยกเลิก (CANCEL)
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-bold uppercase font-mono bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg shadow-md flex items-center gap-1 hover:scale-[1.02] active:scale-[0.98] transition duration-200"
                  >
                    อนุมัติการจัดสรร <ArrowUpRight className="h-3.5 w-3.5 text-white" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Units Cards Grid Container */}
        <div className="space-y-6">
          {filteredUnits.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs uppercase tracking-wider font-mono">
              <Layers className="h-8 w-8 mx-auto text-slate-600 mb-2" />
              ไม่มีหน่วยงานในสังกัดควบคุมหรือกลุ่มหน่วยงานที่เลือก
            </div>
          ) : (
            filteredUnits.map(unit => {
              const isEditing = editingUnitId === unit.id;
              const deptStyle = getDeptStyle(unit.departmentType || 'SUPPORT');

              // Credit Logic
              const limit = isEditing ? editCreditLimit : (unit.creditLimit ?? 150000);
              const used = isEditing ? editCreditUsed : (unit.creditUsed ?? 0);
              const remaining = Math.max(0, limit - used);
              const creditPct = limit > 0 ? (used / limit) * 100 : 0;
              const isCreditExceeded = used > limit;

              return (
                <div key={unit.id} className="border border-slate-850 rounded-xl overflow-hidden hover:shadow-lg transition bg-[#05070c]/20">
                  
                  {/* Unit Card Header */}
                  <div className="bg-[#05070c]/55 px-5 py-3 border-b border-slate-850 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div>
                        {isEditing ? (
                          <div className="flex flex-col gap-2 mt-1">
                            <input
                              type="text"
                              className="bg-[#05070c] text-slate-100 font-bold text-xs px-2.5 py-1 rounded-lg border border-slate-700"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                            />
                            <select
                              className="bg-[#05070c] text-slate-100 font-bold text-[10px] px-2 py-1 rounded border border-slate-700"
                              value={editDept}
                              onChange={(e) => setEditDept(e.target.value as DepartmentType)}
                            >
                              {Object.entries(DEPARTMENT_NAMES).map(([key, name]) => (
                                <option key={key} value={key}>{name}</option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <>
                            <h4 className="font-bold text-slate-100 text-xs tracking-wide">{unit.name}</h4>
                            <span className={`inline-block text-[9px] font-bold px-1.5 py-0.2 rounded mt-1 border ${deptStyle.bg} ${deptStyle.text}`}>
                              {deptStyle.label}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action buttons (inline inside card header) */}
                    {currentUser.role === 'ADMIN' && (
                      <div className="flex flex-wrap items-center gap-1.5 self-end md:self-auto shrink-0">
                        {isEditing ? (
                          <>
                            <button
                              onClick={() => handleSaveEdit(unit)}
                              className="p-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold uppercase font-mono rounded-lg flex items-center gap-1 transition shadow-sm"
                            >
                              <Check className="h-3.5 w-3.5" /> SAVE
                            </button>
                            <button
                              onClick={() => setEditingUnitId(null)}
                              className="p-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold uppercase font-mono rounded-lg flex items-center gap-1 transition"
                            >
                              <X className="h-3.5 w-3.5" /> CANCEL
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleStartEdit(unit)}
                              className="p-1 px-2.5 bg-[#05070c] border border-slate-800 text-slate-300 hover:bg-slate-900 text-[10px] font-bold uppercase font-mono rounded-lg flex items-center gap-1 transition shrink-0"
                            >
                              <Edit2 className="h-3 w-3" /> EDIT ACCOUNT
                            </button>
                            <button
                              onClick={() => handleResetMonthlyCreditsAndQuota(unit)}
                              className="p-1 px-2 bg-rose-950/10 text-rose-400 border border-rose-900/30 hover:bg-rose-900/20 text-[10px] font-bold uppercase font-mono rounded-lg flex items-center gap-1 transition shrink-0"
                            >
                              <Calendar className="h-3 w-3" /> RESET MONTHLY
                            </button>
                            <button
                              onClick={() => handleDeleteUnit(unit)}
                              className="p-1 px-2 bg-red-950/20 text-red-400 border border-red-900/40 hover:bg-red-900/20 text-[10px] font-bold uppercase font-mono rounded-lg flex items-center gap-1 transition shrink-0"
                              title="ลบหน่วยงานนี้"
                            >
                              <Trash2 className="h-3 w-3" /> DELETE
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quotas grid container */}
                  <div className="p-4 bg-[#05070c]/10">
                    
                    {/* ระบบบัญชีปริมาณเชื้อเพลิงรายประเภท */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {Object.keys(FUEL_DETAILS).map(type => {
                        const key = type as FuelType;
                        const allocated = isEditing ? editQuota[key] : (unit.allocatedQuota[key] || 0);
                        const usedQty = unit.usedQuota[key] || 0;
                        const remainingQty = Math.max(0, allocated - usedQty);
                        const pct = allocated > 0 ? (usedQty / allocated) * 100 : 0;
                        const isExceeded = usedQty > allocated;

                        return (
                          <div key={key} className="bg-[#03050a]/50 p-3.5 rounded-xl border border-slate-850 space-y-2 flex flex-col justify-between">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-slate-300 font-medium">{FUEL_DETAILS[key].name}</span>
                              {isEditing ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min="0"
                                    className="w-16 px-1.5 py-0.5 border border-slate-700 rounded text-center text-[11px] font-mono text-slate-100 bg-[#05070c] focus:outline-none font-bold"
                                    value={allocated}
                                    onChange={(e) => {
                                      const val = parseInt(e.target.value) || 0;
                                      setEditQuota(prev => ({ ...prev, [key]: val }));
                                    }}
                                  />
                                  <span className="text-[10px] text-slate-500">ล.</span>
                                </div>
                              ) : (
                                <span className="text-slate-200 font-mono text-xs">{allocated.toLocaleString()} ล.</span>
                              )}
                            </div>

                            {/* Liters tracking bar & label */}
                            <div className="space-y-1.5 pt-1">
                              <div className="flex justify-between text-[10px] text-slate-400 font-sans">
                                <span>เบิก: <strong className="text-slate-200 font-mono font-medium">{usedQty.toLocaleString()} ล.</strong></span>
                                <span>เหลือ: <strong className={`font-mono font-bold ${remainingQty < 100 ? 'text-red-400' : 'text-emerald-400'}`}>{remainingQty.toLocaleString()}</strong></span>
                              </div>

                              <div className="w-full bg-[#05070c] rounded-full h-1.5 overflow-hidden border border-slate-900/50">
                                <div
                                  className={`h-full transition-all duration-500 rounded-full ${
                                    isExceeded ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${Math.min(100, pct)}%` }}
                                />
                              </div>
                              
                              <div className="text-[9px] text-right text-slate-500 font-mono uppercase">
                                {isExceeded ? 'OVER LIMIT!' : `USED ${pct.toFixed(0)}%`}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* จัดสรรน้ำมัน Action Button for ADMIN/OFFICER */}
                    {currentUser.role !== 'REQUISITIONER' && (
                      <div className="mt-4 pt-4 border-t border-slate-850/60 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setTopUpUnitId(unit.id);
                            setTopUpDiesel(0);
                            setTopUpGasohol95(0);
                            setTopUpGasohol91(0);
                            setTopUpSlipNumber('');
                            setTopUpSlipDate(new Date().toISOString().split('T')[0]);
                            setTopUpBudgetProject('');
                          }}
                          className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold uppercase tracking-wider font-mono rounded-xl flex items-center gap-2 transition duration-200 shadow-md shadow-emerald-950/20 hover:scale-[1.02] active:scale-[0.98]"
                        >
                          <Plus className="h-4 w-4" />
                          จัดสรรน้ำมันเพิ่มเติม (ALLOCATE FUEL)
                        </button>
                      </div>
                    )}

                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Role Notice */}
        {currentUser.role !== 'ADMIN' && (
          <div className="mt-5 p-3.5 bg-amber-950/10 border border-amber-900/30 text-slate-300 text-xs rounded-xl flex items-center gap-2 font-sans">
            <ShieldAlert className="h-4.5 w-4.5 shrink-0 text-amber-500" />
            <span>สิทธิ์ปัจจุบัน: <strong className="text-amber-400 font-mono uppercase tracking-wide">{currentUser.role}</strong> คุณสามารถเข้าตรวจสอบยอดบัญชีคงเหลือของหน่วยงานประกอบรายงานได้เท่านั้น การตั้งหน่วยและแก้ไขบัญชี เป็นอำนาจหน้าที่ของ นายทหารฝ่ายยุทธบริการ (ADMIN)</span>
          </div>
        )}
      </div>
    </div>
  );
}
