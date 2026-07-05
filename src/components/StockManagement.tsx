/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FuelStock, FuelType, FUEL_DETAILS, User } from '../types';
import { updateStock } from '../lib/supabase';
import { Settings, RefreshCw, Fuel, AlertCircle, Sparkles, Check, ChevronRight } from 'lucide-react';

interface StockManagementProps {
  currentUser: User;
  stocks: FuelStock[];
  onStockUpdated: () => void;
}

export default function StockManagement({ currentUser, stocks, onStockUpdated }: StockManagementProps) {
  const [selectedFuel, setSelectedFuel] = useState<FuelType>('DIESEL');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [actionType, setActionType] = useState<'SET' | 'ADD'>('SET'); // SET directly or ADD/Topup
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const currentStock = stocks.find(s => s.fuelType === selectedFuel);

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentUser || currentUser.role !== 'ADMIN') {
      setError('ขออภัย เฉพาะนายทหารฝ่ายยุทธบริการ (ADMIN) เท่านั้นที่สามารถปรับระดับสต็อกคงหลังได้');
      return;
    }

    const amt = parseFloat(adjustAmount);
    if (isNaN(amt) || amt < 0) {
      setError('กรุณากรอกตัวเลขปริมาณน้ำมันให้ถูกต้อง');
      return;
    }

    if (!currentStock) {
      setError('ไม่พบประเภทน้ำมันนี้');
      return;
    }

    setLoading(true);
    let targetAmount = amt;
    if (actionType === 'ADD') {
      targetAmount = currentStock.currentAmount + amt;
    }

    if (targetAmount > currentStock.capacity) {
      setError(`ปริมาณน้ำมัน (${targetAmount.toLocaleString()} ลิตร) เกินความจุสูงสุดของถังเก็บ (${currentStock.capacity.toLocaleString()} ลิตร)`);
      setLoading(false);
      return;
    }

    try {
      await updateStock(selectedFuel, targetAmount);
      setSuccess(`ปรับสต็อกของน้ำมัน "${FUEL_DETAILS[selectedFuel].name}" สำเร็จ! ยอดปัจจุบันคือ ${targetAmount.toLocaleString()} ลิตร`);
      setAdjustAmount('');
      onStockUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการปรับระดับสต็อก');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hud-card rounded-xl shadow-xl border border-slate-800/80 p-6 font-sans antialiased relative overflow-hidden">
      <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-500/5 blur-xl pointer-events-none rounded-full" />
      <div className="border-b border-slate-800 pb-4 mb-5">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 uppercase tracking-wider font-mono">
          <Settings className="h-4.5 w-4.5 text-emerald-400" />
          การจัดการระบบเก็บสำรองเชื้อเพลิงส่วนกลาง มทบ.44 (CENTRAL STORAGE DEPOT)
        </h3>
        <p className="text-[11px] text-slate-400 font-medium">แผงควบคุมระดับปริมาณน้ำมันเชื้อเพลิงสำรองในถังเก็บน้ำมันใต้ดินส่วนบัญชาการ</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Adjust stock form (Only for Admin) */}
        <div className="lg:col-span-1 border border-slate-850 p-5 rounded-xl bg-[#05070c]/50 space-y-4">
          <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase tracking-wider font-mono">
            <Fuel className="h-4 w-4 text-emerald-400" />
            ปรับปรุงระดับปริมาตรน้ำมัน (MANUAL CONTROL)
          </h4>

          {currentUser.role !== 'ADMIN' ? (
            <div className="p-4 bg-amber-950/15 border border-amber-900/30 text-slate-300 text-xs rounded-xl flex items-start gap-2.5 leading-relaxed">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-amber-500 mt-0.5" />
              <span>
                <strong className="text-amber-400 uppercase font-mono tracking-wide block mb-1">🔴 READ-ONLY LOCK</strong> 
                โหมดเรียกดูข้อมูลเท่านั้น ระบบจำกัดสิทธิ์เฉพาะ ฝอ.4 หรือ ผู้บังคับคลังเชือเพลิง (ADMIN) เท่านั้น ในการตั้งสต็อกถังเก็บ หรือเติมน้ำมันทางบัญชีโดยตรง
              </span>
            </div>
          ) : (
            <form onSubmit={handleAdjustStock} className="space-y-4 text-xs text-slate-300">
              {error && (
                <div className="p-3 bg-red-950/25 border border-red-900/40 text-red-300 rounded-lg font-semibold">
                  ⚠️ {error}
                </div>
              )}

              {success && (
                <div className="p-3 bg-emerald-950/25 border border-emerald-900/40 text-emerald-300 rounded-lg font-semibold">
                  ✓ {success}
                </div>
              )}

              {/* Select fuel */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">เลือกถังน้ำมันที่ต้องการปรับ * (SELECT TANK)</label>
                <select
                  className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  value={selectedFuel}
                  onChange={(e) => {
                    setSelectedFuel(e.target.value as FuelType);
                    setError('');
                    setSuccess('');
                  }}
                >
                  {Object.keys(FUEL_DETAILS).map(k => (
                    <option key={k} value={k}>{FUEL_DETAILS[k as keyof typeof FUEL_DETAILS].name}</option>
                  ))}
                </select>
              </div>

              {/* Select Action */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">ประเภทการปรับปรุงสต็อก * (ACTION MODE)</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActionType('SET')}
                    className={`py-2 px-3 border rounded-lg text-center transition font-bold text-[10px] tracking-wide uppercase font-mono ${
                      actionType === 'SET'
                        ? 'bg-emerald-950/20 border-emerald-500/80 text-emerald-300 shadow-sm tactical-glow-green'
                        : 'bg-[#05070c] border-slate-800 text-slate-400 hover:bg-slate-900/30'
                    }`}
                  >
                    ตั้งค่าสต็อกใหม่ (SET)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionType('ADD')}
                    className={`py-2 px-3 border rounded-lg text-center transition font-bold text-[10px] tracking-wide uppercase font-mono ${
                      actionType === 'ADD'
                        ? 'bg-emerald-950/20 border-emerald-500/80 text-emerald-300 shadow-sm tactical-glow-green'
                        : 'bg-[#05070c] border-slate-800 text-slate-400 hover:bg-slate-900/30'
                    }`}
                  >
                    เติมปริมาณเพิ่ม (+ADD)
                  </button>
                </div>
              </div>

              {/* Amount input */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
                  {actionType === 'SET' ? 'ตั้งค่าปริมาณน้ำมันให้เป็น (ลิตร) *' : 'เติมปริมาณน้ำมันจำนวน (ลิตร) *'}
                </label>
                <div className="relative rounded-lg overflow-hidden">
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder={actionType === 'SET' ? 'เช่น 15000' : 'เช่น 3000'}
                    className="block w-full px-3 py-2 border border-slate-800 bg-[#05070c] text-slate-100 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                  />
                  <span className="absolute inset-y-0 right-3 flex items-center text-slate-500 font-bold text-[10px] font-mono">LITERS</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-2 block font-mono">
                  * ปัจจุบันถังนี้คงเหลือ {currentStock ? currentStock.currentAmount.toLocaleString() : 0} ลิตร จากความจุสูงสุด {currentStock ? currentStock.capacity.toLocaleString() : 0} ลิตร
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider font-mono rounded-lg shadow-lg transition active:bg-emerald-700 disabled:opacity-40"
              >
                {loading ? 'EXECUTING ADJUSTMENT...' : 'EXECUTE ADJUSTMENT'}
              </button>
            </form>
          )}
        </div>

        {/* Tank details & technical specs */}
        <div className="lg:col-span-2 border border-slate-850 p-5 rounded-xl bg-[#05070c]/25 space-y-4">
          <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase tracking-wider font-mono">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            ข้อมูลจำเพาะเชิงเทคนิคถังสำรองเชื้อเพลิง มทบ.44 (TANK SPECIFICATIONS)
          </h4>

          <div className="space-y-3">
            {stocks.map(stock => {
              const details = FUEL_DETAILS[stock.fuelType];
              const pct = (stock.currentAmount / stock.capacity) * 100;

              return (
                <div key={stock.fuelType} className="p-3.5 border border-slate-850 rounded-xl bg-[#03050a]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: details.color }} />
                      <strong className="text-slate-200 font-sans">{details.name}</strong>
                    </div>
                    <div className="text-slate-500 font-mono text-[10px] uppercase">
                      ID: TANK-{stock.fuelType === 'DIESEL' ? '01_DSL' : stock.fuelType === 'GASOHOL_95' ? '02_G95' : '03_G91'}
                    </div>
                  </div>

                  <div className="w-full sm:w-1/3 space-y-1.5">
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>คงเหลือ: {stock.currentAmount.toLocaleString()} ล.</span>
                      <span>สุทธิ: {stock.capacity.toLocaleString()} ล.</span>
                    </div>
                    <div className="w-full bg-[#05070c] h-1.5 rounded-full overflow-hidden border border-slate-900/40">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: details.color }} />
                    </div>
                  </div>

                  <div className="text-right whitespace-nowrap">
                    <span className="text-[10px] font-semibold text-slate-500 block font-mono uppercase">SAFETY SENSORS</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 font-mono">
                      <Check className="h-3.5 w-3.5" /> NORMAL STATUS
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-850 text-[11px] text-slate-400 space-y-1.5 font-sans leading-relaxed">
            <p>📋 <strong className="text-slate-300 uppercase font-mono text-[10px] tracking-wider block mb-1">คู่มือมาตรการความมั่นคงคลังเชื้อเพลิงทหาร:</strong></p>
            <ul className="list-disc pl-4 space-y-1 text-slate-400">
              <li>ห้ามทำกิจกรรมที่ก่อให้เกิดประกายไฟในรัศมี 15 เมตรจากแนวกำแพงคลังและถังส่ง</li>
              <li>การเบิกจ่ายน้ำมันหรือปรับยอดคลังในระบบต้องกระทำควบคู่กับใบสั่งเติมน้ำมัน (สต.402) หรือบันทึกข้อราชการที่เป็นลายลักษณ์อักษรทุกครั้ง</li>
              <li>วาล์วปิดด่วนแบบสุญญากาศ (Quick-closing emergency valves) ต้องตรวจสอบสายควบคุมไฟฟ้าทุกวันเวลา 0800</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
