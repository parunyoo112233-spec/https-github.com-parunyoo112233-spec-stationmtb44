/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from '../types';
import { Shield, ShieldCheck, ShieldAlert, Check, X, Users, Settings, Database, ClipboardCheck, ArrowRight, HelpCircle, Key, RefreshCw, Layers } from 'lucide-react';

interface RoleAccessControlProps {
  currentUser: User;
  onRoleSimulate: (role: 'ADMIN' | 'OFFICER' | 'REQUISITIONER') => void;
}

export default function RoleAccessControl({ currentUser, onRoleSimulate }: RoleAccessControlProps) {
  const [selectedSimRole, setSelectedSimRole] = useState<'ADMIN' | 'OFFICER' | 'REQUISITIONER'>(currentUser.role);
  const [activeTab, setActiveTab] = useState<'matrix' | 'details' | 'logs'>('matrix');

  // Definitions
  const rolesInfo = {
    ADMIN: {
      name: 'Admin',
      thaiName: 'ผู้ดูแลระบบสูงสุด (ADMIN)',
      desc: 'ควบคุมระบบคลังน้ำมันทั้งหมด มีสิทธิ์เข้าถึงทุกฟังก์ชันอย่างสมบูรณ์ ทั้งจัดการฐานข้อมูล ผู้ใช้งาน สต็อก และโควตาหน่วยเบิก',
      color: 'border-rose-500/30 bg-rose-500/5 text-rose-400',
      badge: 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
    },
    OFFICER: {
      name: 'Station Manager',
      thaiName: 'ผู้จัดการสถานี/เจ้าหน้าที่เติมน้ำมัน (OFFICER)',
      desc: 'ดูแลหน้างานประจำสถานีจ่าย ควบคุมการบันทึกการเบิกจ่ายและอนุมัติใบสั่งจ่ายน้ำมัน ดูยอดระดับถังเก็บน้ำมันได้ ไม่สามารถจัดการผู้ใช้หรือปรับโควตาได้',
      color: 'border-amber-500/30 bg-amber-500/5 text-amber-400',
      badge: 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
    },
    REQUISITIONER: {
      name: 'Requester',
      thaiName: 'ผู้เบิกหน่วย/ตัวแทนหน่วยรับน้ำมัน (REQUISITIONER)',
      desc: 'ตัวแทนส่งกำลังบำรุงประจำหน่วยงาน มีสิทธิ์ส่งคำขอเบิกน้ำมัน และเข้าดูยอดโควตาคงเหลือของหน่วยตนเองเท่านั้น ถูกล็อกจากการเข้าถึงคลังส่วนกลางและหน่วยอื่น',
      color: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400',
      badge: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
    }
  };

  // Matrix Rows
  const permissionRows = [
    {
      category: 'จัดการผู้ใช้งาน (User Management)',
      feature: 'ดูรายชื่อผู้ใช้งานทั้งหมด',
      ADMIN: true,
      OFFICER: true,
      REQUISITIONER: false,
      desc: 'ความสามารถในการตรวจสอบกำลังพลที่ลงทะเบียนในระบบ'
    },
    {
      category: 'จัดการผู้ใช้งาน (User Management)',
      feature: 'ลงทะเบียนผู้ใช้งานใหม่',
      ADMIN: true,
      OFFICER: false,
      REQUISITIONER: false,
      desc: 'การเพิ่มรหัสผ่านและข้อมูลสมาชิกเข้าสู่ระบบ'
    },
    {
      category: 'จัดการผู้ใช้งาน (User Management)',
      feature: 'แก้ไขข้อมูลผู้ใช้ / เปลี่ยนระดับสิทธิ์ (Role)',
      ADMIN: true,
      OFFICER: false,
      REQUISITIONER: false,
      desc: 'ปรับยศ ชื่อ สังกัด และระดับสิทธิ์การใช้งาน'
    },
    {
      category: 'จัดการผู้ใช้งาน (User Management)',
      feature: 'ลบบัญชีผู้ใช้งานออกจากระบบ',
      ADMIN: true,
      OFFICER: false,
      REQUISITIONER: false,
      desc: 'ความสามารถในการยกเลิกบัญชีผู้ใช้งานถาวร'
    },
    {
      category: 'คลังน้ำมันสำรอง (Fuel Stock & Inventory)',
      feature: 'ดูระดับปริมาณน้ำมันสำรองในถังเก็บ',
      ADMIN: true,
      OFFICER: true,
      REQUISITIONER: true,
      desc: 'ตรวจสอบปริมาตรลิตรคงเหลือของ ดีเซล, แก๊สโซฮอล์ 95/91'
    },
    {
      category: 'คลังน้ำมันสำรอง (Fuel Stock & Inventory)',
      feature: 'ปรับระดับยอดสต็อกทางบัญชีโดยตรง (Manual)',
      ADMIN: true,
      OFFICER: false,
      REQUISITIONER: false,
      desc: 'การ SET ค่าจำนวนน้ำมันกรณีมีการตรวจวัดจริง'
    },
    {
      category: 'คลังน้ำมันสำรอง (Fuel Stock & Inventory)',
      feature: 'รับน้ำมันเชื้อเพลิงเข้าถังคลัง (IN)',
      ADMIN: true,
      OFFICER: true,
      REQUISITIONER: false,
      desc: 'การบันทึกเอกสารรับน้ำมันจากบริษัทขนส่งเพื่อเติมคลังใหญ่'
    },
    {
      category: 'ระบบหน่วยขอเบิก (Requisition Units)',
      feature: 'กำหนดหน่วยขอเบิกและจัดสรรโควตารายเดือน',
      ADMIN: true,
      OFFICER: false,
      REQUISITIONER: false,
      desc: 'การตั้งหน่วยงาน กำหนดงบประมาณ และจัดสรรโควตาตามแผนงานประจำเดือน'
    },
    {
      category: 'ใบเบิกและการจ่ายน้ำมัน (Fuel Requisitions)',
      feature: 'สร้างใบคำขอเบิกน้ำมัน (Request / OUT)',
      ADMIN: true,
      OFFICER: true,
      REQUISITIONER: true,
      desc: 'บันทึกคำขอเบิกน้ำมัน (หมายเลขทะเบียน รถ คนขับ และหน่วยเบิก)'
    },
    {
      category: 'ใบเบิกและการจ่ายน้ำมัน (Fuel Requisitions)',
      feature: 'อนุมัติ / ปฏิเสธ และตัดยอดน้ำมันคงคลัง',
      ADMIN: true,
      OFFICER: true,
      REQUISITIONER: false,
      desc: 'ตรวจสอบความถูกต้องของใบคำขอก่อนหักลิตรน้ำมันจริงออกจากถังสำรอง'
    },
    {
      category: 'ใบเบิกและการจ่ายน้ำมัน (Fuel Requisitions)',
      feature: 'เรียกดูประวัติบันทึกการเบิกจ่ายของทุกหน่วย',
      ADMIN: true,
      OFFICER: true,
      REQUISITIONER: false,
      desc: 'เรียกดู ตรวจสอบ และสืบค้นประวัติย้อนหลังทั้งหมดของคลัง'
    },
    {
      category: 'ใบเบิกและการจ่ายน้ำมัน (Fuel Requisitions)',
      feature: 'ยกเลิก / ลบรายการบันทึกประวัติเบิกจ่าย',
      ADMIN: true,
      OFFICER: false,
      REQUISITIONER: false,
      desc: 'การยกเลิกรายการเบิกจ่ายที่มีการบันทึกผิดพลาดเฉพาะ Admin เท่านั้น'
    }
  ];

  const handleSimulateSwitch = () => {
    onRoleSimulate(selectedSimRole);
  };

  return (
    <div className="space-y-6 font-sans antialiased">
      {/* Top Welcome Panel */}
      <div className="bg-[#0B1120] border border-slate-800/85 rounded-xl p-5 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 h-32 w-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 relative">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Shield className="h-5.5 w-5.5 text-emerald-400" />
              ระบบควบคุมสิทธิ์และเข้าใช้งานแยกตามหน้าที่ (RBAC Security Center)
            </h2>
            <p className="text-xs text-slate-400">
              จัดการความปลอดภัยระบบน้ำมันด้วยมาตรการจำกัดสิทธิ์ขั้นต่ำ (Principle of Least Privilege) เพื่อป้องกันการทุจริตและการแก้ไขตัวเลขทางบัญชีคลังโดยไม่ผ่านการอนุมัติ
            </p>
          </div>
          <div className="flex items-center gap-2 bg-slate-950/40 border border-slate-800 px-3 py-1.5 rounded-xl">
            <span className="text-[10px] font-bold text-slate-500 font-mono">YOUR ACTIVE ROLE:</span>
            <span className={`text-[10px] px-2 py-0.5 rounded font-bold font-mono border ${rolesInfo[currentUser.role].badge}`}>
              {rolesInfo[currentUser.role].name}
            </span>
          </div>
        </div>
      </div>

      {/* Role Impersonator / Simulator */}
      <div className="bg-[#0b101c] border border-slate-800/80 p-5 rounded-xl shadow-md">
        <div className="flex items-center gap-2 mb-3.5">
          <Layers className="h-4.5 w-4.5 text-emerald-400" />
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
            กล่องทดสอบจำลองบทบาทสิทธิ์ (ROLE IMPERSONATOR & SIMULATOR)
          </h3>
          <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded-full font-bold">DEMO UTILITY</span>
        </div>
        
        <p className="text-xs text-slate-400 mb-4 leading-relaxed">
          ผู้ประเมินระบบสามารถกดคลิกสลับบทบาทการใช้งานด้านล่างนี้ เพื่อทดลองใช้งานในมุมมองของกลุ่มผู้ใช้ต่างๆ ระบบจะปรับเปลี่ยนแถบนำทางและปิดกั้นการเข้าถึงหน้าฟังก์ชันที่ละเอียดอ่อนโดยอัตโนมัติทันที
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(Object.keys(rolesInfo) as Array<'ADMIN' | 'OFFICER' | 'REQUISITIONER'>).map((roleKey) => {
            const role = rolesInfo[roleKey];
            const isSelected = selectedSimRole === roleKey;
            const isActual = currentUser.role === roleKey;

            return (
              <button
                key={roleKey}
                onClick={() => setSelectedSimRole(roleKey)}
                className={`text-left p-4 rounded-xl border transition-all duration-200 ${
                  isSelected
                    ? 'border-emerald-500/40 bg-emerald-500/5 shadow-md shadow-emerald-500/5'
                    : 'border-slate-800/60 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-900/20'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold font-mono text-slate-200">{role.name}</span>
                  {isActual && (
                    <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/50 border border-emerald-900 px-1.5 py-0.5 rounded-full font-mono">ACTIVE USER</span>
                  )}
                </div>
                <h4 className="text-xs font-bold text-slate-300 mb-1">{role.thaiName}</h4>
                <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">{role.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3.5 border-t border-slate-800/60">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping" />
            <span>สวมบทบาทเป็น: <strong className="text-slate-200 font-mono">{rolesInfo[selectedSimRole].thaiName}</strong></span>
          </div>
          <button
            onClick={handleSimulateSwitch}
            className="flex items-center justify-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl transition duration-150 shadow-md shadow-emerald-600/10 uppercase tracking-wider"
          >
            เปิดใช้งานการจำลอง (ACTIVATE SIMULATION)
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Permissions View */}
      <div className="bg-[#0b101c] border border-slate-800/80 rounded-xl overflow-hidden shadow-md">
        
        {/* Navigation within RBAC */}
        <div className="flex border-b border-slate-800 bg-slate-950/20 px-4">
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-4 py-3.5 text-xs font-bold font-mono transition relative border-b-2 ${
              activeTab === 'matrix' ? 'text-emerald-400 border-emerald-400' : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            PERMISSIONS MATRIX GRAPH
          </button>
          <button
            onClick={() => setActiveTab('details')}
            className={`px-4 py-3.5 text-xs font-bold font-mono transition relative border-b-2 ${
              activeTab === 'details' ? 'text-emerald-400 border-emerald-400' : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            ROLE DEFINITIONS
          </button>
        </div>

        <div className="p-5">
          {activeTab === 'matrix' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-850 pb-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">ตารางสิทธิ์การเข้าถึงข้อมูลระบบ (Access Matrix)</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">แผนผังจำแนกสิทธิ์การประมวลผลและการลงรายการข้อมูลของแต่ละระดับบัญชี</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-mono text-slate-400">
                  <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-bold text-[8px]">✓</span> มีสิทธิ์ (Allowed)</span>
                  <span className="flex items-center gap-1"><span className="h-3 w-3 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center font-bold text-[8px]">✗</span> ไม่มีสิทธิ์ (Locked)</span>
                </div>
              </div>

              {/* Matrix Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-800/80">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950/60 border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      <th className="p-3.5">หมวดหมู่ฟังก์ชัน</th>
                      <th className="p-3.5">สิทธิ์การดำเนินการ (Operation Privilege)</th>
                      <th className="p-3.5 text-center w-28 bg-rose-950/10 text-rose-400">Admin</th>
                      <th className="p-3.5 text-center w-36 bg-amber-950/10 text-amber-400">Station Mgr</th>
                      <th className="p-3.5 text-center w-28 bg-emerald-950/10 text-emerald-400">Requester</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 text-xs text-slate-300">
                    {permissionRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-950/25 transition">
                        <td className="p-3.5 font-bold text-slate-400 font-mono text-[10px] tracking-wide whitespace-nowrap">{row.category}</td>
                        <td className="p-3.5 font-sans">
                          <div className="font-bold text-slate-200">{row.feature}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{row.desc}</div>
                        </td>
                        
                        {/* Admin column */}
                        <td className="p-3.5 text-center bg-rose-950/5">
                          {row.ADMIN ? (
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 font-bold text-[10px]">✓</span>
                          ) : (
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/20 font-bold text-[10px]">✗</span>
                          )}
                        </td>

                        {/* Station Manager / Officer column */}
                        <td className="p-3.5 text-center bg-amber-950/5">
                          {row.OFFICER ? (
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 font-bold text-[10px]">✓</span>
                          ) : (
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/20 font-bold text-[10px]">✗</span>
                          )}
                        </td>

                        {/* Requester / Requisitioner column */}
                        <td className="p-3.5 text-center bg-emerald-950/5">
                          {row.REQUISITIONER ? (
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 font-bold text-[10px]">✓</span>
                          ) : (
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/20 font-bold text-[10px]">✗</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'details' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono mb-1">รายละเอียดบทบาทหน้าที่ของระดับบัญชีในระบบ</h4>
                <p className="text-[11px] text-slate-400">คำอธิบายขอบเขตความรับผิดชอบและการคุ้มครองข้อมูลของแต่ละกลุ่ม</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Admin details */}
                <div className="border border-rose-900/30 bg-rose-950/5 rounded-xl p-5 space-y-3">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-wider font-mono">ADMIN (ผู้บริหารระบบ)</span>
                  <h5 className="text-sm font-bold text-slate-100 font-sans">คุมคลังใหญ่อย่างสมบูรณ์</h5>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    เปรียบเสมือน ฝอ.4 (ฝ่ายยุทธบริการและส่งกำลังบำรุง) มีสิทธิ์ในการวางโครงสร้างกำลังพล ตั้งค่าหน่วยเบิก จัดสรรส่วนโควตาน้ำมันดีเซลและแก๊สโซฮอล์ประจำเดือน และปรับสต็อกจริงเมื่อมีการส่งมอบเชื้อเพลิง
                  </p>
                  <ul className="text-[11px] text-slate-300 space-y-1.5 pt-2 border-t border-rose-900/20 font-sans">
                    <li className="flex items-center gap-2 text-emerald-400">✓ จัดการข้อมูลสมาชิกและรหัสผ่าน</li>
                    <li className="flex items-center gap-2 text-emerald-400">✓ ปรับสต็อกถังและแก้ยอดโควตา</li>
                    <li className="flex items-center gap-2 text-emerald-400">✓ อนุมัติการเติมน้ำมันตัดบัญชี</li>
                    <li className="flex items-center gap-2 text-emerald-400">✓ ตรวจสอบและยกเลิกรายการเบิกจ่าย</li>
                  </ul>
                </div>

                {/* Officer details */}
                <div className="border border-amber-900/30 bg-amber-950/5 rounded-xl p-5 space-y-3">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wider font-mono">STATION MGR (นายจ่ายประจำปั๊ม)</span>
                  <h5 className="text-sm font-bold text-slate-100 font-sans">จัดการหน้าจ่ายและอนุมัติ</h5>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    คือเจ้าหน้าที่สารบรรณคลังเชื้อเพลิง หรือนายสิบจ่ายน้ำมัน มีหน้าที่คอยเติมน้ำมันให้พาหนะที่เข้ามา ตรวจสอบทะเบียนรถ คุมหัวจ่าย และกดยืนยันการหักน้ำมันออกจากสต็อกของหน่วยเบิกนั้นๆ
                  </p>
                  <ul className="text-[11px] text-slate-300 space-y-1.5 pt-2 border-t border-amber-900/20 font-sans">
                    <li className="flex items-center gap-2 text-emerald-400">✓ เรียกดูสต็อกคงเหลือปัจจุบัน</li>
                    <li className="flex items-center gap-2 text-emerald-400">✓ อนุมัติหรือปฏิเสธคำขอตัดจ่าย</li>
                    <li className="flex items-center gap-2 text-emerald-400">✓ บันทึกรับน้ำมันดิบเข้าเติมคลัง</li>
                    <li className="flex items-center gap-2 text-rose-400">✗ ห้ามปรับสต็อกหรือแก้ไขโควตา</li>
                  </ul>
                </div>

                {/* Requester details */}
                <div className="border border-emerald-900/30 bg-emerald-950/5 rounded-xl p-5 space-y-3">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider font-mono">REQUESTER (ตัวแทนหน่วยงาน)</span>
                  <h5 className="text-sm font-bold text-slate-100 font-sans">สร้างใบขอรับน้ำมันเบิกจ่าย</h5>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    คือกำลังพลประจำหน่วยเบิก เช่น กองร้อยบริการ กองพัน ป. เป็นผู้จัดส่งคำขอใช้ยานพาหนะผ่านระบบมายังคลัง สามารถดูโควตาของตนเองและใบประวัติการเบิกเพื่อจัดทำเอกสารส่งน้ำมัน
                  </p>
                  <ul className="text-[11px] text-slate-300 space-y-1.5 pt-2 border-t border-emerald-900/20 font-sans">
                    <li className="flex items-center gap-2 text-emerald-400">✓ ยื่นคำขอเบิกน้ำมันใบงานใหม่</li>
                    <li className="flex items-center gap-2 text-emerald-400">✓ เรียกดูยอดคงเหลือเฉพาะหน่วย</li>
                    <li className="flex items-center gap-2 text-emerald-400">✓ แก้ไขใบคำขอที่รอการอนุมัติ</li>
                    <li className="flex items-center gap-2 text-rose-400">✗ ห้ามดูประวัติหน่วยงานอื่น</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
