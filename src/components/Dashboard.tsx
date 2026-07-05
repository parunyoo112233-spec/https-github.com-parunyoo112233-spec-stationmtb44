/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FuelStock, FuelTransaction, RequisitionUnit, FUEL_DETAILS, User } from '../types';
import { AlertTriangle, TrendingDown, ArrowDownRight, ArrowUpRight, Calendar, Droplet, Users, Fuel, Activity, CreditCard, ShieldCheck } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface DashboardProps {
  stocks: FuelStock[];
  transactions: FuelTransaction[];
  units: RequisitionUnit[];
  currentUser: User;
}

export default function Dashboard({ stocks, transactions, units, currentUser }: DashboardProps) {
  const isRequisitioner = currentUser.role === 'REQUISITIONER';
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    currentUser.unitId || (units.length > 0 ? units[0].id : '')
  );

  const activeUnit = units.find(u => u.id === selectedUnitId);

  // Filter transactions and units based on role
  const filteredTransactions = isRequisitioner 
    ? transactions.filter(tx => tx.unitId === currentUser.unitId) 
    : transactions;

  const filteredUnits = isRequisitioner 
    ? units.filter(u => u.id === currentUser.unitId) 
    : units;

  // 1. Calculate general stats
  const totalIn = filteredTransactions
    .filter(tx => tx.type === 'IN')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalOut = filteredTransactions
    .filter(tx => tx.type === 'OUT')
    .reduce((sum, tx) => sum + tx.amount, 0);

  // Breakdown by fuel type
  const outBreakdown = {
    DIESEL: filteredTransactions.filter(tx => tx.type === 'OUT' && tx.fuelType === 'DIESEL').reduce((sum, tx) => sum + tx.amount, 0),
    GASOHOL_95: filteredTransactions.filter(tx => tx.type === 'OUT' && tx.fuelType === 'GASOHOL_95').reduce((sum, tx) => sum + tx.amount, 0),
    GASOHOL_91: filteredTransactions.filter(tx => tx.type === 'OUT' && tx.fuelType === 'GASOHOL_91').reduce((sum, tx) => sum + tx.amount, 0),
  };

  const inBreakdown = {
    DIESEL: filteredTransactions.filter(tx => tx.type === 'IN' && tx.fuelType === 'DIESEL').reduce((sum, tx) => sum + tx.amount, 0),
    GASOHOL_95: filteredTransactions.filter(tx => tx.type === 'IN' && tx.fuelType === 'GASOHOL_95').reduce((sum, tx) => sum + tx.amount, 0),
    GASOHOL_91: filteredTransactions.filter(tx => tx.type === 'IN' && tx.fuelType === 'GASOHOL_91').reduce((sum, tx) => sum + tx.amount, 0),
  };

  const lowStockAlerts = stocks.filter(stock => (stock.currentAmount / stock.capacity) < 0.25);

  // 2. Prepare chart data: Usage by Fuel Type
  const fuelTypeUsageData = Object.keys(FUEL_DETAILS).map(type => {
    const key = type as keyof typeof FUEL_DETAILS;
    const amount = filteredTransactions
      .filter(tx => tx.type === 'OUT' && tx.fuelType === key)
      .reduce((sum, tx) => sum + tx.amount, 0);

    return {
      name: FUEL_DETAILS[key].name,
      value: amount,
      color: FUEL_DETAILS[key].color
    };
  }).filter(item => item.value > 0);

  // 3. Prepare chart data: Requisition Units Quota vs Used
  const unitQuotaData = filteredUnits.map(unit => {
    // Total allocated across all fuel types for this unit
    const totalAllocated = Object.values(unit.allocatedQuota).reduce((sum, val) => sum + val, 0);
    const totalUsed = Object.values(unit.usedQuota).reduce((sum, val) => sum + val, 0);
    const remaining = Math.max(0, totalAllocated - totalUsed);

    return {
      name: unit.name,
      'ยอดจัดสรรสะสม': totalAllocated,
      'ยอดเบิกใช้แล้ว': totalUsed,
      'คงเหลือ': remaining
    };
  });

  // 4. Prepare chart data: Daily transaction volume (last 7 days/logs)
  const dailyDataMap: Record<string, { date: string; 'เบิกออก': number; 'รับเข้า': number }> = {};
  
  // Take last 15 transactions to show recent activity
  filteredTransactions.slice().reverse().forEach(tx => {
    const dateObj = new Date(tx.timestamp);
    const dateStr = dateObj.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
    
    if (!dailyDataMap[dateStr]) {
      dailyDataMap[dateStr] = { date: dateStr, 'เบิกออก': 0, 'รับเข้า': 0 };
    }
    
    if (tx.type === 'OUT') {
      dailyDataMap[dateStr]['เบิกออก'] += tx.amount;
    } else {
      dailyDataMap[dateStr]['รับเข้า'] += tx.amount;
    }
  });

  const dailyTrendData = Object.values(dailyDataMap).slice(-7); // take last 7 active dates

  return (
    <div className="space-y-6 font-sans antialiased">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Total Dispensed */}
        <div className="hud-card hud-card-red p-5 rounded-xl border border-slate-800/80 shadow-md flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-mono">ยอดการเบิกจ่ายสะสมแยกประเภท (DISPENSED BY FUEL)</span>
              <span className="text-2xl font-bold text-white mt-1 block font-mono">
                {totalOut.toLocaleString()} <span className="text-xs font-normal text-slate-400">ลิตร (รวม)</span>
              </span>
            </div>
            <div className="p-3 bg-red-950/20 text-red-400 border border-red-900/40 rounded-xl tactical-glow-red shrink-0">
              <ArrowDownRight className="h-6 w-6" />
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-800/60 pt-3.5">
            {Object.entries(FUEL_DETAILS).map(([fType, details]) => {
              const amt = outBreakdown[fType as keyof typeof outBreakdown] || 0;
              return (
                <div key={fType} className="bg-[#05070c]/40 border border-slate-850 p-2.5 rounded-lg flex flex-col justify-between">
                  <span className="text-[10px] text-slate-400 font-medium block font-sans truncate" style={{ color: details.color }}>
                    {details.name}
                  </span>
                  <span className="font-bold text-white font-mono text-sm mt-1">{amt.toLocaleString()} ลิตร</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Total Topup */}
        <div className="hud-card hud-card-blue p-5 rounded-xl border border-slate-800/80 shadow-md flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block font-mono">ยอดรับน้ำมันเข้าสะสมแยกประเภท (TOPPED UP BY FUEL)</span>
              <span className="text-2xl font-bold text-white mt-1 block font-mono">
                {totalIn.toLocaleString()} <span className="text-xs font-normal text-slate-400">ลิตร (รวม)</span>
              </span>
            </div>
            <div className="p-3 bg-blue-950/20 text-blue-400 border border-blue-900/40 rounded-xl shrink-0">
              <ArrowUpRight className="h-6 w-6" />
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-800/60 pt-3.5">
            {Object.entries(FUEL_DETAILS).map(([fType, details]) => {
              const amt = inBreakdown[fType as keyof typeof inBreakdown] || 0;
              return (
                <div key={fType} className="bg-[#05070c]/40 border border-slate-850 p-2.5 rounded-lg flex flex-col justify-between">
                  <span className="text-[10px] text-slate-400 font-medium block font-sans truncate" style={{ color: details.color }}>
                    {details.name}
                  </span>
                  <span className="font-bold text-white font-mono text-sm mt-1">{amt.toLocaleString()} ลิตร</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Low Stock Warning Banner */}
      {lowStockAlerts.length > 0 && (
        <div className="bg-amber-950/25 border border-amber-900/60 text-amber-200 px-4 py-3.5 rounded-xl flex items-start gap-3 shadow-md animate-pulse">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-xs font-mono tracking-wider text-amber-400 uppercase">⚠️ แจ้งเตือนคลังเชื้อเพลิงสำรองต่ำกว่าเกณฑ์ความมั่นคง (CRITICAL LOW STOCK &lt; 25%)</h4>
            <p className="text-xs text-slate-300 mt-1">
              น้ำมันเชื้อเพลิงสำรองประเภท: {lowStockAlerts.map(s => `${FUEL_DETAILS[s.fuelType].name} (${((s.currentAmount / s.capacity) * 100).toFixed(1)}% คงเหลือ ${s.currentAmount.toLocaleString()} ลิตร)`).join(', ')} อยู่ในระดับต่ำวิกฤตความปลอดภัย กรุณาทำเรื่องเติมสเบียงด่วนที่สุด
            </p>
          </div>
        </div>
      )}

      {/* Real-Time Fuel Tank Gauge Visualizer */}
      {activeUnit && (
        <div className="bg-[#0b101c] p-6 rounded-xl border border-slate-800/80 shadow-md relative overflow-hidden">
          <div className="absolute top-0 right-0 h-24 w-24 bg-emerald-500/5 blur-2xl pointer-events-none rounded-full" />
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-800/60">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 uppercase tracking-wider font-mono">
              <Droplet className="h-4.5 w-4.5 text-emerald-400 animate-pulse" />
              สถานะภาพน้ำมันคงเหลือ (REMAINING UNIT QUOTA)
            </h3>

            {!isRequisitioner && units.length > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-slate-400 font-sans">เลือกหน่วยงาน:</span>
                <select
                  className="bg-[#05070c] border border-slate-800 text-slate-100 rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {['DIESEL', 'GASOHOL_95', 'GASOHOL_91'].map(fType => {
              const fuelType = fType as keyof typeof FUEL_DETAILS;
              const allocated = activeUnit.allocatedQuota[fuelType] || 0;
              const used = activeUnit.usedQuota[fuelType] || 0;
              const remaining = allocated - used;
              const pct = allocated > 0 ? (remaining / allocated) * 100 : 0;
              const details = FUEL_DETAILS[fuelType];
              const isNegative = remaining < 0;
              const isLow = pct < 25 || isNegative;

              return (
                <div key={fuelType} className="border border-slate-800/60 p-4.5 rounded-xl bg-[#070b13]/60 flex flex-col justify-between hover:border-slate-700 transition duration-150 group">
                  <div>
                    <div className="flex items-center justify-between mb-3.5">
                      <span className="text-xs font-bold text-slate-200 tracking-wide font-sans">{details.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold font-mono ${isNegative ? 'bg-rose-950/40 text-rose-400 border border-rose-900/40 tactical-glow-red' : isLow ? 'bg-amber-950/30 text-amber-400 border border-amber-900/40' : 'bg-slate-900/80 text-emerald-400 border border-slate-800 font-bold'}`}>
                        {isNegative ? 'เกินยอดบัญชี' : `${pct.toFixed(1)}% คงเหลือ`}
                      </span>
                    </div>
                    
                    {/* Vertical Tank Representation with Premium Styling */}
                    <div className="relative w-full h-36 bg-[#04060b] rounded-xl overflow-hidden border border-slate-900 shadow-inner flex items-end p-0.5">
                      {/* Fuel wave indicator */}
                      <div
                        className="w-full transition-all duration-1000 ease-out rounded-lg"
                        style={{
                          height: `${isNegative ? 100 : Math.max(1.5, pct)}%`,
                          backgroundColor: isNegative ? '#f43f5e' : details.color,
                          opacity: isNegative ? 0.35 : 0.82,
                          boxShadow: `0 0 15px ${isNegative ? '#f43f5e' : details.color}50`
                        }}
                      />
                      
                      {/* Gridlines on Tank for high-tech HUD look */}
                      <div className="absolute inset-x-0 bottom-0 top-0 flex flex-col justify-between pointer-events-none opacity-[0.06] px-1 py-2">
                        <div className="border-b border-white w-full text-[8px] text-white">100%</div>
                        <div className="border-b border-white w-full text-[8px] text-white">75%</div>
                        <div className="border-b border-white w-full text-[8px] text-white">50%</div>
                        <div className="border-b border-white w-full text-[8px] text-white">25%</div>
                      </div>
                      
                      {/* Label inside tank */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none drop-shadow-md z-10">
                        <span className={`text-lg font-bold font-mono tracking-tight group-hover:scale-105 transition-transform ${isNegative ? 'text-rose-400 font-bold' : 'text-white'}`}>
                          {remaining.toLocaleString()}
                        </span>
                        <span className={`text-[8px] uppercase tracking-widest font-semibold font-mono ${isNegative ? 'text-rose-400/80' : 'text-white/70'}`}>
                          {isNegative ? 'Over Limit' : 'Liters Left'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 text-[10px] text-slate-500 text-center font-mono font-medium">
                    ยอดจัดสรรทางบัญชี: {allocated.toLocaleString()} ลิตร | เบิกจ่ายแล้ว: {used.toLocaleString()} ลิตร
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1 & 2: Main Usage Charts */}
        <div className="lg:col-span-2 bg-[#0b101c] p-6 rounded-xl border border-slate-800/80 shadow-md">
          
          {/* Chart 2: Daily Transaction Volume Trend */}
          <div>
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono mb-4 flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-emerald-400" />
              แนวโน้มปริมาณการรับเข้า-เบิกจ่ายน้ำมันรายวัน (ลิตร) (DAILY LOG VOLUME)
            </h3>
            <div className="h-64 w-full">
              {dailyTrendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.4} />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#070b13', borderColor: '#1e293b', color: '#f1f5f9', borderRadius: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'monospace' }} />
                    <Bar dataKey="เบิกออก" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="รับเข้า" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs font-mono">ยังไม่มีสถิติย้อนหลังในสัปดาห์นี้</div>
              )}
            </div>
          </div>
        </div>

        {/* Column 3: Pie Chart usage by Fuel Type */}
        <div className="bg-[#0b101c] p-6 rounded-xl border border-slate-800/80 shadow-md flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono mb-4 flex items-center gap-1.5">
              <Droplet className="h-4 w-4 text-emerald-400" />
              สัดส่วนประเภทเชื้อเพลิงเบิกจ่ายสะสม (FUEL SHARE)
            </h3>
            <div className="h-56 w-full flex items-center justify-center">
              {fuelTypeUsageData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={fuelTypeUsageData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={72}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {fuelTypeUsageData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${Number(value).toLocaleString()} ลิตร`} contentStyle={{ backgroundColor: '#070b13', borderColor: '#1e293b', color: '#f1f5f9', borderRadius: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs font-mono">ยังไม่มีสถิติเบิกจ่ายในคลัง</div>
              )}
            </div>
          </div>

          {/* Legend and stats */}
          <div className="space-y-2 border-t border-slate-800/80 pt-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2.5 font-mono">ปริมาณจำแนกรายประเภท (SUMMARY)</span>
            {Object.keys(FUEL_DETAILS).map(type => {
              const key = type as keyof typeof FUEL_DETAILS;
              const details = FUEL_DETAILS[key];
              const totalUsed = transactions
                .filter(tx => tx.type === 'OUT' && tx.fuelType === key)
                .reduce((sum, tx) => sum + tx.amount, 0);

              return (
                <div key={key} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: details.color }} />
                    <span className="text-slate-400 font-medium font-sans">{details.name}</span>
                  </div>
                  <span className="font-bold text-white font-mono">{totalUsed.toLocaleString()} ลิตร</span>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
