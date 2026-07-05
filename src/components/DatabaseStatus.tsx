/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { getDbStatus, SQL_SCHEMA, checkConnection, updateSupabaseCredentials, resetSupabaseCredentials } from '../lib/supabase';
import { Database, Copy, Check, Terminal, ExternalLink, RefreshCw, HelpCircle, Settings, Key } from 'lucide-react';

interface DatabaseStatusProps {
  onStatusChange?: () => void;
}

export default function DatabaseStatus({ onStatusChange }: DatabaseStatusProps) {
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [status, setStatus] = useState(getDbStatus());
  
  const [dbUrl, setDbUrl] = useState(localStorage.getItem('supabase_url') || '');
  const [dbKey, setDbKey] = useState(localStorage.getItem('supabase_anon_key') || '');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const result = await checkConnection();
      setStatus(getDbStatus());
      if (onStatusChange) {
        onStatusChange();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTesting(false);
    }
  };

  const handleSaveCredentials = async () => {
    if (!dbUrl.trim() || !dbKey.trim()) {
      alert('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }
    updateSupabaseCredentials(dbUrl.trim(), dbKey.trim());
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
    await handleTestConnection();
  };

  const handleResetCredentials = async () => {
    resetSupabaseCredentials();
    setDbUrl('');
    setDbKey('');
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
    await handleTestConnection();
  };

  return (
    <div className="hud-card rounded-xl shadow-xl border border-slate-800/80 overflow-hidden font-sans antialiased">
      <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/20">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#05070c] border border-slate-800 rounded-xl text-emerald-400 tactical-glow-green">
            <Database className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 text-sm uppercase tracking-wider font-mono">ระบบฐานข้อมูล Supabase (DATALINK STATUS)</h3>
            <p className="text-[11px] text-slate-400 font-medium">สถานะและวิธีการกำหนดค่าตารางประวัติเบิกจ่ายน้ำมันและระบบบัญชีหน่วยงาน</p>
          </div>
        </div>
        <button
          onClick={handleTestConnection}
          disabled={testing}
          className="flex items-center gap-1.5 px-3 py-2 bg-[#05070c] border border-slate-800 hover:bg-slate-900 text-slate-300 text-xs font-semibold rounded-xl transition disabled:opacity-50 font-mono tracking-wide"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-emerald-400 ${testing ? 'animate-spin' : ''}`} />
          RETEST
        </button>
      </div>

      <div className="p-5 space-y-4">
        {/* Status indicator banner */}
        {status.connected ? (
          <div className="p-4 bg-emerald-950/15 border border-emerald-900/40 rounded-xl text-emerald-300">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shadow-md shadow-emerald-400" />
              <span className="font-bold text-xs font-mono uppercase tracking-wider">ONLINE - SECURE CLOUD DATABASE CONNECTED</span>
            </div>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              เชื่อมต่อระบบจัดเก็บบนคลาวด์แบบเรียลไทม์สำเร็จแล้ว ข้อมูลหน่วยเบิกจ่าย ยอดบัญชีส่วนกองกำลังพล และสต็อกคงคลัง มทบ.44 จะซิงค์ข้อมูลอย่างแม่นยำ
            </p>
          </div>
        ) : (
          <div className="p-4 bg-amber-950/15 border border-amber-900/40 rounded-xl text-amber-200">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse shadow-md shadow-amber-400" />
              <span className="font-bold text-xs font-mono uppercase tracking-wider">SANDBOX MODE (LOCAL BROWSER STORAGE)</span>
            </div>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              ระบบยังไม่ได้เปิดฐานข้อมูล Supabase ปัจจุบันทำงานในโหมดออฟไลน์จำลอง ใช้งานและทดลองทำรายงานเบิกจ่าย เพิ่มประเภทน้ำมัน แก้ไขยอดบัญชี หรือเพิ่มหน่วยงานได้ 100% ทันที ข้อมูลจะถูกบันทึกไว้ในบราวเซอร์เครื่องนี้
            </p>
          </div>
        )}

        <div className="space-y-2.5 bg-[#05070c] p-3.5 rounded-xl border border-slate-900">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 font-semibold uppercase tracking-wider font-mono text-[10px]">DATABASE URL:</span>
            <span className="text-slate-300 font-mono break-all text-right font-medium">{status.url}</span>
          </div>
          <div className="flex justify-between items-center text-xs border-t border-slate-900/50 pt-2.5">
            <span className="text-slate-400 font-semibold uppercase tracking-wider font-mono text-[10px]">SECURITY ROLE:</span>
            <span className="px-2 py-0.5 bg-slate-900 border border-slate-800 rounded text-slate-300 font-mono text-[10px] uppercase font-bold text-emerald-400">Anonymous / Public</span>
          </div>
        </div>

        {/* Connection Credentials Configurator */}
        <div className="pt-2 border-t border-slate-800/60">
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition uppercase tracking-wide font-mono"
          >
            <Settings className="h-4 w-4" />
            {showConfig ? 'HIDE CONNECTION SETTINGS' : 'CONFIGURE CUSTOM SUPABASE DATABASE'}
          </button>

          {showConfig && (
            <div className="mt-3 p-4 bg-[#05070c] border border-slate-800 rounded-xl space-y-3">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">SUPABASE URL</label>
                <input
                  type="text"
                  value={dbUrl}
                  onChange={(e) => setDbUrl(e.target.value)}
                  placeholder="https://your-project-id.supabase.co"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none transition"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">SUPABASE ANON KEY</label>
                <input
                  type="password"
                  value={dbKey}
                  onChange={(e) => setDbKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none transition"
                />
              </div>

              <div className="flex gap-2 pt-1.5">
                <button
                  onClick={handleSaveCredentials}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-xl transition shadow-md shadow-emerald-600/10 uppercase tracking-wider"
                >
                  SAVE & CONNECT
                </button>
                {status.isCustom && (
                  <button
                    onClick={handleResetCredentials}
                    className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 font-bold text-xs rounded-xl border border-slate-800 transition uppercase"
                  >
                    RESET
                  </button>
                )}
              </div>

              {saveSuccess && (
                <p className="text-[10px] text-emerald-400 font-bold font-mono text-center mt-1 animate-pulse">✓ Credentials updated! Retesting connection...</p>
              )}
            </div>
          )}
        </div>

        {/* Action Accordion / Setup instructions */}
        <div className="pt-2 border-t border-slate-800/60">
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition uppercase tracking-wide font-mono"
          >
            <HelpCircle className="h-4 w-4" />
            {showGuide ? 'HIDE DATABASE SCHEMA SETUP COMMANDS' : 'VIEW SUPABASE SCHEMA SETUP COMMANDS'}
          </button>

          {showGuide && (
            <div className="mt-4 p-4 bg-[#05070c] border border-slate-800 rounded-xl space-y-4 font-sans text-xs">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                <span className="font-bold text-emerald-400 flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  SQL SCHEMA DDL (SUPABASE EDITOR)
                </span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 py-1 px-3 bg-slate-900 hover:bg-slate-800 rounded-lg text-slate-200 border border-slate-800 transition font-mono text-xs"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      COPIED
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      COPY SQL
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-2 text-slate-300 font-sans">
                <p className="font-bold text-white uppercase tracking-wider text-[11px] font-mono">💡 วิธีการนำไปใช้ติดตั้งจริงใน 3 ขั้นตอน:</p>
                <ol className="list-decimal pl-4 space-y-1.5 text-slate-300 text-xs">
                  <li>เปิดหน้าควบคุมของ <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline inline-flex items-center gap-0.5">Supabase Console <ExternalLink className="h-3 w-3" /></a></li>
                  <li>เข้าไปที่เมนู <strong className="text-white">SQL Editor</strong> ที่แผงควบคุมหลัก</li>
                  <li>คลิก <strong className="text-white">+ New query</strong> นำคำสั่ง SQL ที่คัดลอกไปวางแล้วกดปุ่ม <strong className="text-emerald-400">Run</strong></li>
                </ol>
                <p className="text-slate-400 mt-2 text-[11px]">
                  เมื่อดำเนินการเรียบร้อยแล้ว ตารางประวัติธุรกรรมคลัง, ข้อมูลบัญชีหน่วย, และสิทธิ์พลขับ จะเชื่อมต่อกับแดชบอร์ดนี้ทันทีโดยอัตโนมัติ!
                </p>
              </div>

              <div className="relative">
                <pre className="p-3 bg-[#04060b] rounded-lg border border-slate-900 text-slate-300 overflow-x-auto max-h-48 text-[10px] font-mono leading-relaxed">
                  {SQL_SCHEMA}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
