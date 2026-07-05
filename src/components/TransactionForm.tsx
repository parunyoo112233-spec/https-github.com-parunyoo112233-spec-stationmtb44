/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { FuelType, FuelStock, FuelTransaction, RequisitionUnit, FUEL_DETAILS, User, FUEL_PRICES } from '../types';
import { createTransaction } from '../lib/supabase';
import { Fuel, ArrowDownRight, ArrowUpRight, Truck, UserPlus, AlertCircle, CheckCircle } from 'lucide-react';

interface TransactionFormProps {
  currentUser: User;
  stocks: FuelStock[];
  units: RequisitionUnit[];
  onTransactionSaved: () => void;
}

export default function TransactionForm({ currentUser, stocks, units, onTransactionSaved }: TransactionFormProps) {
  const [txType, setTxType] = useState<'IN' | 'OUT'>('OUT');
  const [fuelType, setFuelType] = useState<FuelType>('DIESEL');
  const [amount, setAmount] = useState<string>('');
  
  // OUT fields
  const [unitId, setUnitId] = useState<string>('');
  const [vehiclePlate, setVehiclePlate] = useState<string>('');
  const [driverName, setDriverName] = useState<string>('');
  const [purpose, setPurpose] = useState<string>('');

  // IN fields
  const [source, setSource] = useState<string>('คลังเชื้อเพลิงร่วม ค่ายเขตอุดมศักดิ์');
  const [carrierName, setCarrierName] = useState<string>('');

  // UI state
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  // Auto-set unit
  useEffect(() => {
    if (currentUser.role === 'REQUISITIONER') {
      setUnitId(currentUser.unitId);
    } else if (units.length > 0 && !unitId) {
      setUnitId(units[0].id);
    }
  }, [units, currentUser, unitId]);

  // Handle transaction form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const amtNum = parseFloat(amount);
    if (isNaN(amtNum) || amtNum <= 0) {
      setError('กรุณากรอกจำนวนน้ำมันให้ถูกต้อง (มากกว่า 0 ลิตร)');
      return;
    }

    if (txType === 'OUT' && !unitId) {
      setError('กรุณาเลือกหน่วยเบิกน้ำมัน');
      return;
    }

    setLoading(true);

    const transactionId = `TX-${Date.now().toString().slice(-6)}`;
    const isRequisitioner = currentUser.role === 'REQUISITIONER';
    const txData: FuelTransaction = {
      id: transactionId,
      timestamp: new Date().toISOString(),
      type: txType,
      fuelType,
      amount: amtNum,
      unitId: txType === 'OUT' ? (isRequisitioner ? currentUser.unitId : unitId) : null,
      vehiclePlate: txType === 'OUT' ? (vehiclePlate.trim() || 'ไม่ระบุ') : null,
      driverName: txType === 'OUT' ? (driverName.trim() || 'ไม่ระบุ') : (carrierName.trim() || 'ไม่ระบุ'),
      purpose: txType === 'OUT' ? (purpose.trim() || 'ภารกิจทั่วไป') : null,
      recorderName: `${currentUser.rank} ${currentUser.name}`,
      source: txType === 'IN' ? source.trim() : null,
      status: isRequisitioner && txType === 'OUT' ? 'PENDING' : 'APPROVED'
    };

    try {
      await createTransaction(txData);
      if (txData.status === 'PENDING') {
        setSuccess(`ยื่นคำขอเบิกสำเร็จแล้ว! รหัสอ้างอิง: ${transactionId} (ส่งคำขอไปยังคลังแล้วเพื่อรอเจ้าหน้าที่หรือแอดมินอนุมัติและจ่ายน้ำมัน)`);
      } else {
        setSuccess(`บันทึกรายการสำเร็จ! รหัสอ้างอิง: ${transactionId}`);
      }
      
      // Reset form fields
      setAmount('');
      setVehiclePlate('');
      setDriverName('');
      setPurpose('');
      setCarrierName('');
      
      // Notify parent to refresh state
      onTransactionSaved();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการบันทึกรายการ');
    } finally {
      setLoading(false);
    }
  };

  // Find remaining stock for the selected fuel
  const selectedFuelStock = stocks.find(s => s.fuelType === fuelType);
  
  // Find unit details and quota for selected fuel
  const selectedUnit = units.find(u => u.id === unitId);
  const unitRemainingQuota = selectedUnit 
    ? (selectedUnit.allocatedQuota[fuelType] || 0) - (selectedUnit.usedQuota[fuelType] || 0)
    : 0;

  return (
    <div className="hud-card rounded-xl shadow-xl border border-slate-800/80 p-6 font-sans antialiased relative overflow-hidden">
      <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-500/5 blur-xl pointer-events-none rounded-full" />
      <div className="border-b border-slate-800 pb-4 mb-5">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 uppercase tracking-wider font-mono">
          <Fuel className="h-4.5 w-4.5 text-emerald-400" />
          บันทึกกำลังบำรุง รับเข้า / เบิกจ่ายน้ำมันเชื้อเพลิง
        </h3>
        <p className="text-[11px] text-slate-400 font-medium">ทำรายงานประวัติความเคลื่อนไหวน้ำมันเชื้อเพลิงของคลัง มทบ.44</p>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2.5 p-3.5 bg-rose-950/25 border border-rose-900/40 rounded-xl text-rose-300 text-xs">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span className="font-semibold">{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 flex items-center gap-2.5 p-3.5 bg-emerald-950/25 border border-emerald-900/40 rounded-xl text-emerald-300 text-xs">
          <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="font-semibold">{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {currentUser.role !== 'REQUISITIONER' && (
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">ประเภทรายการบันทึก * (TRANSACTION TYPE)</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setTxType('OUT');
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border font-bold text-xs tracking-wider uppercase transition font-mono ${
                  txType === 'OUT'
                    ? 'bg-red-950/20 border-red-500/80 text-red-400 shadow-md shadow-red-950/40 tactical-glow-red'
                    : 'bg-[#05070c] border-slate-800 text-slate-400 hover:bg-slate-900/50'
                }`}
              >
                <ArrowDownRight className="h-4 w-4" />
                เบิกจ่ายน้ำมัน (OUT)
              </button>
              <button
                type="button"
                disabled={false}
                onClick={() => {
                  setTxType('IN');
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border font-bold text-xs tracking-wider uppercase transition font-mono ${
                  txType === 'IN'
                    ? 'bg-blue-950/20 border-blue-500/80 text-blue-400 shadow-md shadow-blue-950/40'
                    : 'bg-[#05070c] border-slate-800 text-slate-400 hover:bg-slate-900/50'
                }`}
              >
                <ArrowUpRight className="h-4 w-4" />
                รับน้ำมันเข้าคลัง (IN)
              </button>
            </div>
          </div>
        )}

        {/* Fuel Type selection */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">ประเภทน้ำมันเชื้อเพลิง * (FUEL TYPE)</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {Object.keys(FUEL_DETAILS).map(type => {
              const key = type as FuelType;
              const details = FUEL_DETAILS[key];
              const stock = stocks.find(s => s.fuelType === key);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFuelType(key)}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-between gap-1 ${
                    fuelType === key
                      ? 'border-emerald-500/80 bg-emerald-950/15 text-emerald-300 font-bold shadow-md shadow-emerald-950/30'
                      : 'border-slate-800 bg-[#05070c] text-slate-400 hover:bg-slate-900/40'
                  }`}
                >
                  <span className="text-xs font-bold font-sans">{details.name}</span>
                  <span className={`text-[10px] font-mono font-medium ${fuelType === key ? 'text-emerald-400' : 'text-slate-500'}`}>
                    คงคลัง: {stock ? stock.currentAmount.toLocaleString() : 0} ล.
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Amount Input */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">จำนวนลิตรที่ต้องการบันทึก * (VOLUME IN LITERS)</label>
          <div className="relative rounded-xl overflow-hidden shadow-inner">
            <input
              type="number"
              required
              step="any"
              min="1"
              placeholder="กรอกปริมาณน้ำมัน เช่น 100"
              className="block w-full px-4 py-3 border border-slate-800 bg-[#05070c] text-slate-100 placeholder-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500/60 text-sm font-mono text-slate-200"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <span className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 font-bold text-xs uppercase font-mono">
              Liters
            </span>
          </div>
        </div>

        {/* Dynamic Fields for OUT (Dispensing) */}
        {txType === 'OUT' && (
          <div className="p-4 bg-red-950/5 border border-red-900/20 rounded-xl space-y-4">
            <h4 className="text-[10px] font-bold text-red-400 uppercase tracking-widest flex items-center gap-1.5 font-mono">
              <Truck className="h-4 w-4 text-red-400" /> ข้อมูลส่งมอบการเบิกจ่าย (OUTBOUND MANIFEST)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">หน่วยงานสังกัดที่เบิก * (REQUISITIONER UNIT)</label>
                <select
                  required
                  disabled={currentUser.role === 'REQUISITIONER'}
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 text-xs disabled:opacity-75 disabled:text-slate-400 disabled:cursor-not-allowed"
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                >
                  <option value="" disabled>-- เลือกหน่วยขอเบิก --</option>
                  {units.map(u => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">ทะเบียนรถ / เลขข้างรถ * (VEHICLE PLATE)</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ทบ-4412, ชุมพร 221"
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 text-xs placeholder-slate-600"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">พลขับ / ผู้รับน้ำมัน * (DRIVER / RECIPIENT)</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ส.ต. สมคิด จิตมั่น"
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 text-xs placeholder-slate-600"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">วัตถุประสงค์ราชการ * (PURPOSE / MISSION)</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ลาดตระเวนรักษาความสงบ"
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 text-xs placeholder-slate-600"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                />
              </div>
            </div>

            {selectedUnit && (
              <div className="pt-3 border-t border-red-900/20 space-y-2 text-xs text-red-300 font-mono">
                <div className="flex flex-wrap gap-x-4 gap-y-1 justify-between bg-slate-950/30 p-2.5 rounded-lg border border-slate-900">
                  <span className="text-slate-400 font-sans text-[11px] font-medium">📊 ยอดน้ำมันคงเหลือทางบัญชีของหน่วยงาน:</span>
                  <span className="font-bold text-white">
                    {unitRemainingQuota.toLocaleString()} ลิตร / จัดสรร {(selectedUnit.allocatedQuota[fuelType] || 0).toLocaleString()} ลิตร
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dynamic Fields for IN (Replenishment) */}
        {txType === 'IN' && (
          <div className="p-4 bg-blue-950/5 border border-blue-900/20 rounded-xl space-y-4">
            <h4 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1.5 font-mono">
              <Truck className="h-4 w-4 text-blue-400" /> ข้อมูลการรับเข้าพัสดุ (REPLENISHMENT MANIFEST)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">แหล่งเชื้อเพลิงนำเข้า * (SOURCE DEPOT)</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น คลังใหญ่ มทบ.4, ปั๊มน้ำมัน ปตท."
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 text-xs placeholder-slate-600"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">ชื่อพลขับ / ผู้จัดส่งรถบรรทุก (CARRIER NAME)</label>
                <input
                  type="text"
                  placeholder="เช่น พนักงานส่งน้ำมัน ปตท."
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 text-xs placeholder-slate-600"
                  value={carrierName}
                  onChange={(e) => setCarrierName(e.target.value)}
                />
              </div>
            </div>

            {selectedFuelStock && (
              <div className="pt-2.5 border-t border-blue-900/20 flex flex-wrap gap-x-4 gap-y-1 text-xs text-blue-300 font-mono bg-slate-950/20 p-2.5 rounded-lg">
                <span className="text-slate-400 font-sans text-[11px]">🛢️ ข้อมูลความจุถังเก็บปัจจุบัน:</span>
                <span className="font-bold text-white ml-auto">
                  ว่างอีก {(selectedFuelStock.capacity - selectedFuelStock.currentAmount).toLocaleString()} ลิตร / สุทธิ {selectedFuelStock.capacity.toLocaleString()} ลิตร
                </span>
              </div>
            )}
          </div>
        )}

        {/* General Info / Metadata */}
        <div className="text-[11px] text-slate-400 bg-[#05070c] p-3 rounded-xl border border-slate-800/80 font-mono flex items-center justify-between">
          <span>📝 RECORDER: <strong className="text-slate-200 font-sans">{currentUser.rank} {currentUser.name}</strong></span>
          <span className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-emerald-400 rounded-md text-[9px] font-bold tracking-wider uppercase font-mono">
            {currentUser.role}
          </span>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 px-4 text-xs font-bold uppercase tracking-wider rounded-xl text-white transition-all shadow-lg font-mono ${
            txType === 'OUT'
              ? 'bg-rose-600 hover:bg-rose-500 hover:shadow-rose-950/20 focus:ring-rose-500 active:bg-rose-700'
              : 'bg-blue-600 hover:bg-blue-500 hover:shadow-blue-950/20 focus:ring-blue-500 active:bg-blue-700'
          } disabled:opacity-40 disabled:cursor-not-allowed`}
        >
          {loading 
            ? 'EXECUTING REPORT DATA...' 
            : currentUser.role === 'REQUISITIONER' && txType === 'OUT'
              ? 'ส่งคำขออนุมัติเบิกน้ำมัน (SEND REQUISITION)'
              : `EXECUTE REPORT ${txType === 'OUT' ? 'เบิกจ่ายน้ำมัน (OUT)' : 'รับน้ำมัน (IN)'}`
          }
        </button>
      </form>
    </div>
  );
}
