/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FuelTransaction, FUEL_DETAILS, RequisitionUnit, FUEL_PRICES, User as DBUser, FuelNotification } from '../types';
import { Search, Filter, ArrowDownRight, ArrowUpRight, Calendar, User, ClipboardList, Download, RefreshCw, FileText, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { approveTransaction, rejectTransaction } from '../lib/supabase';

interface TransactionListProps {
  transactions: FuelTransaction[];
  units: RequisitionUnit[];
  onRefresh: () => void;
  currentUser?: DBUser;
  notifications?: FuelNotification[];
}

export default function TransactionList({ transactions, units, onRefresh, currentUser, notifications }: TransactionListProps) {
  const [subTab, setSubTab] = useState<'transactions' | 'allocations'>('transactions');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterFuel, setFilterFuel] = useState<string>('ALL');
  const [filterUnit, setFilterUnit] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');
  const [showExportModal, setShowExportModal] = useState(false);

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const isRequisitioner = currentUser?.role === 'REQUISITIONER';

  const handleApprove = async (txId: string) => {
    if (!currentUser) return;
    try {
      setProcessingId(txId);
      await approveTransaction(txId, `${currentUser.rank} ${currentUser.name}`);
      alert('อนุมัติคำขอเบิกและตัดยอดน้ำมันในคลังเรียบร้อยแล้ว!');
      onRefresh();
    } catch (err: any) {
      alert(`ไม่สามารถอนุมัติได้: ${err.message}`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectId || !currentUser) return;
    try {
      setProcessingId(rejectId);
      await rejectTransaction(rejectId, `${currentUser.rank} ${currentUser.name}`, rejectReason);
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
  
  // Filter base list of transactions first if user is REQUISITIONER
  const baseTransactions = isRequisitioner
    ? transactions.filter(tx => tx.unitId === currentUser?.unitId)
    : transactions;

  // Filter logic
  const filteredTransactions = baseTransactions.filter(tx => {
    // 1. Text Search & Unit Name match
    const searchLower = searchTerm.toLowerCase();
    const unit = tx.unitId ? units.find(u => u.id === tx.unitId) : null;
    const matchesSearch = 
      tx.id.toLowerCase().includes(searchLower) ||
      (tx.vehiclePlate && tx.vehiclePlate.toLowerCase().includes(searchLower)) ||
      (tx.driverName && tx.driverName.toLowerCase().includes(searchLower)) ||
      (tx.recorderName && tx.recorderName.toLowerCase().includes(searchLower)) ||
      (tx.purpose && tx.purpose.toLowerCase().includes(searchLower)) ||
      (tx.source && tx.source.toLowerCase().includes(searchLower)) ||
      (unit && unit.name.toLowerCase().includes(searchLower));

    // 2. Transaction Type Filter
    const matchesType = filterType === 'ALL' || tx.type === filterType;

    // 3. Fuel Type Filter
    const matchesFuel = filterFuel === 'ALL' || tx.fuelType === filterFuel;

    // 4. Unit Filter
    const matchesUnit = filterUnit === 'ALL' || tx.unitId === filterUnit;

    // 5. Status Filter
    const txStatus = tx.status || 'APPROVED';
    const matchesStatus = filterStatus === 'ALL' || txStatus === filterStatus;

    // 6. Date Range Filter
    const txDate = tx.timestamp.substring(0, 10); // YYYY-MM-DD format
    const matchesStartDate = !filterStartDate || txDate >= filterStartDate;
    const matchesEndDate = !filterEndDate || txDate <= filterEndDate;

    return matchesSearch && matchesType && matchesFuel && matchesUnit && matchesStatus && matchesStartDate && matchesEndDate;
  });

  // Filter allocation notifications for history log
  const allocationNotifications = (notifications || []).filter(notif => {
    const isAllocation = notif.title.includes('จัดสรร') || 
                         notif.title.includes('เครดิต') || 
                         notif.title.includes('เติม') || 
                         notif.message.includes('จัดสรร') || 
                         notif.message.includes('บัญชี') ||
                         notif.message.includes('เครดิต') ||
                         notif.message.includes('เติม');
    if (!isAllocation) return false;
    
    // Filter by unit if user is Requisitioner
    if (isRequisitioner) {
      return notif.targetUnitId === currentUser?.unitId;
    }
    return true;
  });

  // Export report generator helper
  const handleSimulateExport = () => {
    setShowExportModal(true);
  };

  return (
    <div className="bg-[#1E293B] rounded-xl shadow-md border border-slate-700 p-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700 pb-4 mb-5">
        <div>
          <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-emerald-400" />
            สมุดบันทึกประวัติการเติมจ่ายน้ำมันเชื้อเพลิง (Real-Time Log)
          </h3>
          <p className="text-xs text-slate-400">บัญชีควบคุมการเบิกจ่ายน้ำมันและประวัติรับเข้าทั้งหมดของคลัง มทบ.44</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="p-2 border border-slate-700 bg-[#0B1120] hover:bg-slate-800 text-slate-300 rounded-lg transition"
            title="รีเฟรชข้อมูล"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          
          <button
            onClick={handleSimulateExport}
            className="flex items-center justify-center gap-1.5 px-3 py-2 border border-emerald-600 text-emerald-400 bg-emerald-950/20 hover:bg-emerald-950/40 text-xs font-bold rounded-lg transition"
          >
            <Download className="h-4 w-4" />
            ส่งออกรายงาน (PDF/Excel)
          </button>
        </div>
      </div>

      {/* Filter and Search controls */}
      <div className="bg-[#0B1120]/40 p-4 rounded-xl border border-slate-800 mb-6 space-y-4">
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${isRequisitioner ? '4' : '5'} gap-3`}>
          {/* Search Input */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="ค้นหา ทะเบียนรถ, พลขับ, สังกัดหน่วยงาน, ผู้บันทึก..."
              className="block w-full pl-9 pr-3 py-2 border border-slate-700 bg-[#0B1120] text-slate-100 placeholder-slate-500 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Filter Type */}
          <div className="relative">
            <select
              className="block w-full px-3 py-2 border border-slate-700 bg-[#0B1120] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="ALL">ทุกประเภทรายการ (รับเข้า/เบิกออก)</option>
              <option value="OUT">เฉพาะการเบิกจ่ายน้ำมัน (OUT)</option>
              <option value="IN">เฉพาะการรับน้ำมันเข้าคลัง (IN)</option>
            </select>
          </div>

          {/* Filter Fuel */}
          <div className="relative">
            <select
              className="block w-full px-3 py-2 border border-slate-700 bg-[#0B1120] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              value={filterFuel}
              onChange={(e) => setFilterFuel(e.target.value)}
            >
              <option value="ALL">ทุกประเภทเชื้อเพลิง</option>
              {Object.keys(FUEL_DETAILS).map(k => (
                <option key={k} value={k}>{FUEL_DETAILS[k as keyof typeof FUEL_DETAILS].name}</option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <div className="relative">
            <select
              className="block w-full px-3 py-2 border border-slate-700 bg-[#0B1120] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="ALL">ทุกสถานะการเบิกจ่าย</option>
              <option value="PENDING">รอตัดจ่าย (PENDING)</option>
              <option value="APPROVED">ตัดจ่ายสำเร็จ (DISBURSED)</option>
              <option value="REJECTED">ถูกปฏิเสธ (REJECTED)</option>
            </select>
          </div>

          {/* Filter Unit */}
          {!isRequisitioner && (
            <div className="relative">
              <select
                className="block w-full px-3 py-2 border border-slate-700 bg-[#0B1120] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                value={filterUnit}
                onChange={(e) => setFilterUnit(e.target.value)}
              >
                <option value="ALL">ทุกสังกัดหน่วยขอเบิก</option>
                {units.map(unit => (
                  <option key={unit.id} value={unit.id}>{unit.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Date Filter & Clear Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-3 border-t border-slate-800/60">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-emerald-500" />
              ช่วงวันที่เบิกจ่าย (DATE RANGE):
            </span>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="date"
                title="วันเริ่มต้น"
                className="px-2.5 py-1.5 border border-slate-700 bg-[#0B1120] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono w-full sm:w-auto"
                value={filterStartDate}
                onChange={(e) => setFilterStartDate(e.target.value)}
              />
              <span className="text-slate-500 text-xs font-bold">ถึง</span>
              <input
                type="date"
                title="วันสิ้นสุด"
                className="px-2.5 py-1.5 border border-slate-700 bg-[#0B1120] text-slate-100 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono w-full sm:w-auto"
                value={filterEndDate}
                onChange={(e) => setFilterEndDate(e.target.value)}
              />
            </div>
          </div>

          {(searchTerm || filterType !== 'ALL' || filterFuel !== 'ALL' || filterStatus !== 'ALL' || filterUnit !== 'ALL' || filterStartDate || filterEndDate) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setFilterType('ALL');
                setFilterFuel('ALL');
                setFilterStatus('ALL');
                setFilterUnit('ALL');
                setFilterStartDate('');
                setFilterEndDate('');
              }}
              className="px-3 py-1.5 bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white text-[11px] font-bold rounded-lg border border-slate-700 transition font-sans w-full sm:w-auto text-center"
            >
              ล้างตัวกรองทั้งหมด (Reset Filters)
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex gap-2.5 mb-5 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('transactions')}
          className={`px-4.5 py-2 text-xs font-bold font-sans rounded-xl border transition ${
            subTab === 'transactions'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 font-bold shadow-[inset_0_0_12px_rgba(16,185,129,0.06)]'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
          }`}
        >
          📝 ประวัติการเบิกจ่ายน้ำมัน (Refueling Log)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('allocations')}
          className={`px-4.5 py-2 text-xs font-bold font-sans rounded-xl border transition relative ${
            subTab === 'allocations'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 font-bold shadow-[inset_0_0_12px_rgba(16,185,129,0.06)]'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
          }`}
        >
          📊 ประวัติการจัดสรรปริมาณน้ำมัน (Allocation Log)
          {allocationNotifications.length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full text-[9px] font-bold">
              {allocationNotifications.length}
            </span>
          )}
        </button>
      </div>

      {subTab === 'allocations' ? (
        <div className="overflow-x-auto border border-slate-800 rounded-xl bg-[#0B1120]/20">
          <table className="min-w-full divide-y divide-slate-800">
            <thead className="bg-[#0B1120]/80 text-slate-300">
              <tr className="text-left text-xs font-sans">
                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">วัน/เวลา (DATE/TIME)</th>
                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">หน่วยงานขอเบิก (UNIT)</th>
                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">รายการ (TOPIC)</th>
                <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">รายละเอียดการได้รับจัดสรร/การปรับสิทธิ์บัญชี (DETAILS)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs text-slate-300">
              {allocationNotifications.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    ไม่พบประวัติการจัดสรรสิทธิทางบัญชีน้ำมันเชื้อเพลิงของหน่วยงานในระบบ
                  </td>
                </tr>
              ) : (
                allocationNotifications.map(notif => {
                  const dateObj = new Date(notif.timestamp);
                  const thaiDateStr = dateObj.toLocaleDateString('th-TH', {
                    year: '2-digit',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) + ' น.';
                  const unit = units.find(u => u.id === notif.targetUnitId);

                  return (
                    <tr key={notif.id} className="hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-400">
                        <Calendar className="h-3 w-3 shrink-0 inline mr-1 text-slate-500" />
                        {thaiDateStr}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-bold text-slate-200">
                        {unit?.name || 'ทุกหน่วยงาน (ALL UNITS)'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded border border-emerald-500/20 bg-emerald-950/20 text-emerald-400 text-[10px] font-bold">
                          {notif.title}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 font-medium font-sans leading-relaxed">
                        {notif.message}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Transaction Table */
        <div className="overflow-x-auto border border-slate-800 rounded-xl bg-[#0B1120]/20">
        <table className="min-w-full divide-y divide-slate-800">
          <thead className="bg-[#0B1120]/80 text-slate-300">
            <tr>
              <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">รหัสรายการ / วันเวลา</th>
              <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">ประเภทรายการ</th>
              <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">เชื้อเพลิง</th>
              <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">ปริมาณ (ลิตร)</th>
              <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">หน่วยเบิก / แหล่งรับเข้า</th>
              <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">พาหนะ / พลขับ</th>
              <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">สถานะการตัดจ่าย</th>
              <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider">ผู้บันทึก/ตัดจ่าย</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-xs text-slate-300">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  ไม่พบรายการบันทึกประวัติการเติมจ่ายน้ำมันที่ระบุ
                </td>
              </tr>
            ) : (
              filteredTransactions.map(tx => {
                const isOut = tx.type === 'OUT';
                const fuelDetail = FUEL_DETAILS[tx.fuelType];
                const unit = isOut ? units.find(u => u.id === tx.unitId) : null;
                const dateObj = new Date(tx.timestamp);
                const thaiDateStr = dateObj.toLocaleDateString('th-TH', {
                  year: '2-digit',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                }) + ' น.';

                return (
                  <tr key={tx.id} className="hover:bg-slate-800/40 transition">
                    {/* ID / Time */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-white font-mono">{tx.id}</div>
                      <div className="text-[10px] text-slate-400 font-sans flex items-center gap-0.5 mt-0.5 font-mono">
                        <Calendar className="h-3 w-3 shrink-0" />
                        {thaiDateStr}
                      </div>
                    </td>

                    {/* IN / OUT Type */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isOut 
                          ? 'bg-rose-950/30 text-rose-400 border-rose-900/30' 
                          : 'bg-blue-950/30 text-blue-400 border-blue-900/30'
                      }`}>
                        {isOut ? (
                          <>
                            <ArrowDownRight className="h-3 w-3 text-rose-400" />
                            เบิกจ่ายน้ำมัน (OUT)
                          </>
                        ) : (
                          <>
                            <ArrowUpRight className="h-3 w-3 text-blue-400" />
                            รับน้ำมันเข้า (IN)
                          </>
                        )}
                      </span>
                    </td>

                    {/* Fuel Type */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex px-2.5 py-0.5 rounded border text-[10px] font-semibold bg-[#1E293B] border-slate-700 text-slate-300`}>
                        {fuelDetail?.name || tx.fuelType}
                      </span>
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-left">
                      <div className="font-bold text-slate-100">{tx.amount.toLocaleString()} ลิตร</div>
                      <div className="text-[10px] text-emerald-400 font-bold mt-0.5">
                        ฿{(tx.amount * (FUEL_PRICES[tx.fuelType] || 35.0)).toLocaleString()}
                      </div>
                    </td>

                    {/* Requisition Unit or Source */}
                    <td className="px-4 py-3 max-w-[180px] truncate">
                      {isOut ? (
                        <div>
                          <div className="font-bold text-slate-200">{unit?.name || 'ไม่พบสังกัดหน่วย'}</div>
                        </div>
                      ) : (
                        <div>
                          <div className="font-semibold text-slate-200">{tx.source || 'ไม่ระบุ'}</div>
                          <div className="text-[10px] text-blue-400 font-semibold uppercase">รับเติมคลัง</div>
                        </div>
                      )}
                    </td>

                    {/* Vehicle / Driver */}
                    <td className="px-4 py-3">
                      {isOut ? (
                        <div>
                          <div className="font-semibold text-slate-200 font-mono text-[11px]">{tx.vehiclePlate}</div>
                          <div className="text-[10px] text-slate-400 font-sans flex items-center gap-0.5">
                            <User className="h-3 w-3 shrink-0" />
                            {tx.driverName}
                          </div>
                        </div>
                      ) : (
                        <div className="text-slate-400 text-[10px]">
                          ผู้ส่ง: {tx.driverName || '-'}
                        </div>
                      )}
                    </td>

                    {/* Status & Actions */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      {(() => {
                        const status = tx.status || 'APPROVED';
                        if (status === 'PENDING') {
                          return (
                            <div className="space-y-1">
                              <div className="relative group inline-block">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/25 cursor-help transition-all duration-200 hover:bg-amber-500/20">
                                  <Clock className="h-3.5 w-3.5 animate-pulse text-amber-400" />
                                  รอตัดจ่าย (PENDING)
                                </span>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-56 p-2.5 bg-[#0b0e14] border border-slate-700 text-[11px] text-slate-300 rounded-xl shadow-2xl z-50 pointer-events-none leading-relaxed text-center font-sans whitespace-normal">
                                  <div className="font-bold text-amber-400 mb-1 flex items-center justify-center gap-1">
                                    <Clock className="h-3 w-3" /> รอการตรวจสอบและอนุมัติ
                                  </div>
                                  คำขอเบิกน้ำมันกำลังรอให้เจ้าหน้าที่คลังตรวจสอบ และอนุมัติตัดจ่ายออกจากยอดสะสม
                                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#0b0e14]" />
                                </div>
                              </div>
                              {(!isRequisitioner && (currentUser?.role === 'ADMIN' || currentUser?.role === 'OFFICER')) && (
                                <div className="flex gap-1 mt-1">
                                  <button
                                    onClick={() => handleApprove(tx.id)}
                                    disabled={processingId !== null}
                                    className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-[9px] font-bold rounded text-white transition cursor-pointer"
                                  >
                                    {processingId === tx.id ? '...' : 'ตัดจ่าย'}
                                  </button>
                                  <button
                                    onClick={() => setRejectId(tx.id)}
                                    disabled={processingId !== null}
                                    className="px-2 py-0.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-[9px] font-bold rounded text-white transition cursor-pointer"
                                  >
                                    ปฏิเสธ
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        } else if (status === 'APPROVED') {
                          return (
                            <div className="relative group inline-block">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 cursor-help transition-all duration-200 hover:bg-emerald-500/20">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                จ่ายสำเร็จ (DISBURSED)
                              </span>
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-56 p-2.5 bg-[#0b0e14] border border-slate-700 text-[11px] text-slate-300 rounded-xl shadow-2xl z-50 pointer-events-none leading-relaxed text-center font-sans whitespace-normal">
                                <div className="font-bold text-emerald-400 mb-1 flex items-center justify-center gap-1">
                                  <CheckCircle2 className="h-3 w-3" /> จ่ายน้ำมันและตัดโควตาสำเร็จ
                                </div>
                                รายการเสร็จสมบูรณ์ ปริมาณน้ำมันถูกตัดจ่ายจากยอดโควตาสะสมรายเดือนและยอดสต็อกน้ำมันคลังหลักแล้ว
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#0b0e14]" />
                              </div>
                            </div>
                          );
                        } else {
                          return (
                            <div className="space-y-1">
                              <div className="relative group inline-block">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/25 cursor-help transition-all duration-200 hover:bg-rose-500/20">
                                  <XCircle className="h-3.5 w-3.5 text-rose-400" />
                                  ถูกปฏิเสธ (REJECTED)
                                </span>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-56 p-2.5 bg-[#0b0e14] border border-slate-700 text-[11px] text-slate-300 rounded-xl shadow-2xl z-50 pointer-events-none leading-relaxed text-center font-sans whitespace-normal">
                                  <div className="font-bold text-rose-400 mb-1 flex items-center justify-center gap-1">
                                    <XCircle className="h-3 w-3" /> ปฏิเสธการเบิกจ่าย
                                  </div>
                                  คำขอนี้ไม่ผ่านการอนุมัติเนื่องจากข้อมูลไม่ถูกต้อง หรือปริมาณผิดพลาดจากความเป็นจริง
                                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#0b0e14]" />
                                </div>
                              </div>
                              {tx.rejectReason && (
                                <p className="text-[9px] text-rose-300 max-w-[120px] truncate block" title={tx.rejectReason}>
                                  เหตุผล: {tx.rejectReason}
                                </p>
                              )}
                            </div>
                          );
                        }
                      })()}
                    </td>

                    {/* Recorder & Approver */}
                    <td className="px-4 py-3 whitespace-nowrap text-[10px] text-slate-300 font-medium">
                      <div className="text-slate-400 text-[9px]">ผู้ยื่น: {tx.recorderName}</div>
                      {tx.approvedBy && (
                        <div className="mt-1 border-t border-slate-800 pt-1 text-emerald-400">
                          ผู้จ่าย: {tx.approvedBy}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      )}

      {/* Export Simulation Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 font-sans">
          <div className="bg-[#1E293B] max-w-md w-full p-6 rounded-2xl border border-slate-700 shadow-2xl relative">
            <button
              onClick={() => setShowExportModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition font-bold"
            >
              ✕
            </button>
            
            <div className="text-center space-y-4">
              <div className="h-14 w-14 bg-emerald-950/40 text-emerald-400 border border-emerald-800/50 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <FileText className="h-7 w-7" />
              </div>
              
              <div className="space-y-1">
                <h4 className="text-base font-bold text-white">กำลังเตรียมส่งออกรายงานบัญชีน้ำมันประจำวัน</h4>
                <p className="text-xs text-slate-400">พิมพ์สมุดประวัติการเติมจ่ายน้ำมันคลัง มทบ.44</p>
              </div>

              <div className="p-4 bg-[#0B1120] border border-slate-800 rounded-xl space-y-2 text-left text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>จำนวนรายการทั้งหมด:</span>
                  <span className="font-bold text-white font-mono">{filteredTransactions.length} รายการ</span>
                </div>
                <div className="flex justify-between">
                  <span>ยอดปริมาตรรวมเบิกออก:</span>
                  <span className="font-bold text-white font-mono">
                    {filteredTransactions.filter(tx => tx.type === 'OUT').reduce((sum, tx) => sum + tx.amount, 0).toLocaleString()} ลิตร
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>ประเภทไฟล์จัดเตรียม:</span>
                  <span className="px-2 py-0.5 bg-emerald-950/40 text-emerald-400 border border-emerald-800/40 rounded text-[10px] font-bold uppercase">Excel (.xlsx)</span>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition"
                >
                  ปิดหน้าต่าง
                </button>
                <button
                  onClick={() => {
                    alert('ส่งออกรายงานไปยังอุปกรณ์ของคุณเรียบร้อยแล้ว! (จำลองการดาวน์โหลด)');
                    setShowExportModal(false);
                  }}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition shadow"
                >
                  เริ่มดาวน์โหลดรายงาน
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 font-sans">
          <form onSubmit={handleRejectSubmit} className="bg-[#1E293B] max-w-md w-full p-6 rounded-2xl border border-slate-700 shadow-2xl relative">
            <h4 className="text-base font-bold text-white mb-3">ระบุเหตุผลในการปฏิเสธคำขอเบิกน้ำมัน</h4>
            <textarea
              required
              className="w-full p-3 bg-[#0B1120] text-white border border-slate-700 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 min-h-[100px]"
              placeholder="เช่น ยอดทางบัญชีไม่สอดคล้อง, เอกสารอ้างอิงไม่ถูกต้อง, หรือระบุเหตุผลอื่น ๆ..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div className="mt-4 flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => { setRejectId(null); setRejectReason(''); }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={processingId !== null}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow"
              >
                ยืนยันปฏิเสธคำขอ
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
