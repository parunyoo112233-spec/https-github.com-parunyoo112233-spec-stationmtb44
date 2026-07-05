/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FuelTransaction, FUEL_DETAILS, RequisitionUnit, FUEL_PRICES, User } from '../types';
import { approveTransaction, rejectTransaction } from '../lib/supabase';
import { ClipboardCheck, Search, Filter, CheckCircle2, XCircle, AlertCircle, Calendar, User as UserIcon, HelpCircle } from 'lucide-react';

interface RefuelingApprovalsProps {
  currentUser: User;
  transactions: FuelTransaction[];
  units: RequisitionUnit[];
  onRefresh: () => void;
}

export default function RefuelingApprovals({ currentUser, transactions, units, onRefresh }: RefuelingApprovalsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterFuel, setFilterFuel] = useState<string>('ALL');
  const [filterUnit, setFilterUnit] = useState<string>('ALL');
  
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const isAdminOrOfficer = currentUser.role === 'ADMIN' || currentUser.role === 'OFFICER';

  // Base list of pending transactions
  const pendingTransactions = transactions.filter(tx => (tx.status || 'APPROVED') === 'PENDING');

  const filteredPending = pendingTransactions.filter(tx => {
    const searchLower = searchTerm.toLowerCase();
    const unit = tx.unitId ? units.find(u => u.id === tx.unitId) : null;
    const matchesSearch = 
      tx.id.toLowerCase().includes(searchLower) ||
      (tx.vehiclePlate && tx.vehiclePlate.toLowerCase().includes(searchLower)) ||
      (tx.driverName && tx.driverName.toLowerCase().includes(searchLower)) ||
      (tx.recorderName && tx.recorderName.toLowerCase().includes(searchLower)) ||
      (unit && unit.name.toLowerCase().includes(searchLower));

    const matchesFuel = filterFuel === 'ALL' || tx.fuelType === filterFuel;
    const matchesUnit = filterUnit === 'ALL' || tx.unitId === filterUnit;

    return matchesSearch && matchesFuel && matchesUnit;
  });

  const handleApprove = async (txId: string) => {
    if (!isAdminOrOfficer) {
      alert('ขออภัย คุณไม่มีสิทธิ์ในการอนุมัติคำขอเบิกน้ำมัน');
      return;
    }
    
    try {
      setProcessingId(txId);
      await approveTransaction(txId, `${currentUser.rank} ${currentUser.name}`);
      alert('อนุมัติคำขอเบิกและตัดจ่ายน้ำมันเรียบร้อยแล้ว!');
      onRefresh();
    } catch (err: any) {
      alert(`ไม่สามารถอนุมัติได้: ${err.message}`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectId) return;
    if (!isAdminOrOfficer) {
      alert('ขออภัย คุณไม่มีสิทธิ์ในการปฏิเสธคำขอเบิกน้ำมัน');
      return;
    }

    try {
      setProcessingId(rejectId);
      await rejectTransaction(rejectId, `${currentUser.rank} ${currentUser.name}`, rejectReason || 'ข้อมูลไม่ถูกต้องครบถ้วน');
      alert('ปฏิเสธคำขอเบิกน้ำมันเรียบร้อยแล้ว');
      setRejectId(null);
      setRejectReason('');
      onRefresh();
    } catch (err: any) {
      alert(`เกิดข้อผิดพลาด: ${err.message}`);
    } finally {
      setProcessingId(null);
    }
  };

  // Calculate totals
  const totalPendingLiters = filteredPending.reduce((acc, tx) => acc + tx.amount, 0);

  return (
    <div className="space-y-6 font-sans antialiased">
      {/* Header section */}
      <div className="bg-[#0b101c] p-6 rounded-xl border border-slate-800/80 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 h-24 w-24 bg-amber-500/5 blur-2xl pointer-events-none rounded-full" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 uppercase tracking-wider font-mono">
              <ClipboardCheck className="h-4.5 w-4.5 text-amber-400" />
              ระบบอนุมัติการเติมน้ำมัน (REFUELING APPROVAL CENTER)
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">รายการขออนุมัติเบิกจ่ายน้ำมันเชื้อเพลิงรอการตรวจสอบและอนุมัติจากเจ้าหน้าที่คลัง</p>
          </div>
          <div className="flex gap-4">
            <div className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-right">
              <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">คำขอรอพิจารณา</span>
              <span className="text-sm font-bold text-amber-400 font-mono">{pendingTransactions.length} รายการ</span>
            </div>
            <div className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-right">
              <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">ปริมาตรรวม</span>
              <span className="text-sm font-bold text-white font-mono">{totalPendingLiters.toLocaleString()} ลิตร</span>
            </div>
          </div>
        </div>
      </div>

      {/* Warning Alert about negative stock/credit allowed */}
      <div className="bg-emerald-950/20 border border-emerald-900/40 p-4 rounded-xl text-xs text-emerald-300 flex items-start gap-2.5 leading-relaxed">
        <AlertCircle className="h-4.5 w-4.5 shrink-0 text-emerald-400 mt-0.5" />
        <div>
          <strong className="text-emerald-400 font-mono tracking-wide uppercase block mb-1">✓ นโยบายยอดโควตาติดลบ &amp; สต็อกติดลบเปิดใช้งานอยู่</strong>
          ระบบอนุญาตให้อนุมัติรายการเติมน้ำมันได้ทันที แม้ว่ายอดบัญชีของหน่วยเบิกจะติดลบ หรือปริมาณน้ำมันสำรองในคลังหลักจะติดลบ เพื่อตอบสนองภารกิจทหารเร่งด่วนได้อย่างไร้อุปสรรค
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#0b101c]/40 p-4 rounded-xl border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Search input */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="ค้นหา ทะเบียนรถ, พลขับ, สังกัด..."
            className="block w-full pl-9 pr-3 py-2 border border-slate-800 bg-[#05070c] text-slate-100 placeholder-slate-500 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filter fuel */}
        <div>
          <select
            className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
            value={filterFuel}
            onChange={(e) => setFilterFuel(e.target.value)}
          >
            <option value="ALL">เชื้อเพลิงทั้งหมด (ALL FUELS)</option>
            <option value="DIESEL">ดีเซล (DIESEL)</option>
            <option value="GASOHOL_95">แก๊สโซฮอล์ 95 (GASOHOL 95)</option>
            <option value="GASOHOL_91">แก๊สโซฮอล์ 91 (GASOHOL 91)</option>
          </select>
        </div>

        {/* Filter unit */}
        <div>
          <select
            className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
            value={filterUnit}
            onChange={(e) => setFilterUnit(e.target.value)}
          >
            <option value="ALL">หน่วยงานทั้งหมด (ALL UNITS)</option>
            {units.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Pending requests list */}
      <div className="space-y-4">
        {filteredPending.length === 0 ? (
          <div className="p-10 text-center border border-slate-850 rounded-xl bg-[#0b101c]/10 text-slate-500">
            <HelpCircle className="h-8 w-8 text-slate-600 mx-auto mb-2" />
            <p className="text-xs font-sans">ไม่มีคำขอรออนุมัติการเบิกจ่ายน้ำมันเชื้อเพลิงในขณะนี้</p>
          </div>
        ) : (
          filteredPending.map(tx => {
            const fuelDetail = FUEL_DETAILS[tx.fuelType];
            const unitObj = units.find(u => u.id === tx.unitId);
            const dateObj = new Date(tx.timestamp);
            const dateStr = dateObj.toLocaleDateString('th-TH', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }) + ' น.';

            // Estimate cost
            const cost = tx.amount * (FUEL_PRICES[tx.fuelType] || 0);

            return (
              <div key={tx.id} className="hud-card border border-slate-800/80 p-5 rounded-xl bg-[#090d18]/75 flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition hover:border-slate-700/80 relative overflow-hidden">
                <div className="absolute top-0 left-0 h-full w-1" style={{ backgroundColor: fuelDetail?.color || '#cbd5e1' }} />
                
                {/* Request Details */}
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-white bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                      ID: {tx.id}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      {dateStr}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded font-bold border border-amber-500/35 bg-amber-500/5 text-amber-400 font-mono">
                      PENDING APPROVAL
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-y-2 gap-x-6 text-xs font-sans">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono tracking-wider">หน่วยขอเบิก</span>
                      <strong className="text-slate-200">{unitObj?.name || tx.unitId || 'ไม่ระบุ'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono tracking-wider">ประเภทน้ำมัน</span>
                      <span className="font-bold flex items-center gap-1.5" style={{ color: fuelDetail?.color }}>
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: fuelDetail?.color }} />
                        {fuelDetail?.name || tx.fuelType}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono tracking-wider">ปริมาณคำขอเบิก</span>
                      <strong className="text-white text-sm font-mono">{tx.amount.toLocaleString()} ลิตร</strong>
                      <span className="text-[10px] text-emerald-400 font-bold block font-mono">฿{cost.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono tracking-wider">ทะเบียนรถที่เบิก</span>
                      <strong className="text-slate-200 font-mono">{tx.vehiclePlate || 'ไม่ระบุ'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono tracking-wider">พลขับรับน้ำมัน</span>
                      <span className="text-slate-200 flex items-center gap-1">
                        <UserIcon className="h-3 w-3 text-slate-500" />
                        {tx.driverName || 'ไม่ระบุ'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-mono tracking-wider">ผู้ยื่นเรื่อง (จดบันทึก)</span>
                      <span className="text-slate-300 font-medium">
                        {tx.recorderName || 'ไม่ระบุ'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Approve/Reject Controls */}
                <div className="flex flex-row sm:flex-col lg:items-end justify-start sm:justify-end gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-800/80">
                  {isAdminOrOfficer ? (
                    <>
                      <button
                        onClick={() => handleApprove(tx.id)}
                        disabled={processingId !== null}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-bold font-mono rounded-lg text-white transition shadow-md hover:shadow-emerald-950/20"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {processingId === tx.id ? 'กำลังทำรายการ...' : 'อนุมัติจ่าย (APPROVE)'}
                      </button>
                      
                      <button
                        onClick={() => {
                          setRejectId(tx.id);
                          setRejectReason('');
                        }}
                        disabled={processingId !== null}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 bg-rose-600/15 hover:bg-rose-600 border border-rose-900/30 hover:border-rose-600 disabled:opacity-40 text-xs font-bold font-mono rounded-lg text-rose-400 hover:text-white transition"
                      >
                        <XCircle className="h-4 w-4" />
                        ปฏิเสธ (REJECT)
                      </button>
                    </>
                  ) : (
                    <div className="text-[11px] text-slate-500 font-medium italic">
                      ต้องการสิทธิ์เจ้าหน้าที่เพื่อพิจารณา
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Reject Reason Dialog Modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="bg-[#0b101c] max-w-md w-full p-6 rounded-2xl border border-slate-800 shadow-2xl relative overflow-hidden">
            <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider font-mono mb-3 flex items-center gap-1.5">
              <XCircle className="h-4.5 w-4.5" />
              ปฏิเสธคำขออนุมัติเบิกจ่ายน้ำมัน
            </h4>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed font-sans">
              ระบุเหตุผลเพื่อส่งข้อความชี้แจงไปยังนายทหารสังกัดหน่วยงานผู้ขอเบิก โดยระบบจะยกเลิกการจองคำขอนี้ทันที
            </p>

            <form onSubmit={handleRejectSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">ระบุเหตุผลที่ขัดข้อง *</label>
                <textarea
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg text-xs font-sans focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  rows={3}
                  required
                  placeholder="เช่น ป้อนข้อมูลทะเบียนรถไม่ถูกต้อง หรือน้ำมันหมดคลัง"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 font-mono">
                <button
                  type="button"
                  onClick={() => setRejectId(null)}
                  className="px-3.5 py-1.5 bg-[#05070c] hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-bold rounded-lg transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={processingId !== null}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition"
                >
                  ยืนยันปฏิเสธ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
