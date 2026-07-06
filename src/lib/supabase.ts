/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient } from '@supabase/supabase-js';
import { User, RequisitionUnit, FuelStock, FuelTransaction, FuelType, FUEL_PRICES, FuelNotification, FUEL_DETAILS } from '../types';

// Helper to sanitize URL and Key strings (removing angle brackets, quotes, and whitespace)
function sanitizeValue(val: string): string {
  let cleaned = val.trim();
  if (cleaned.startsWith('<') && cleaned.endsWith('>')) {
    cleaned = cleaned.substring(1, cleaned.length - 1).trim();
  }
  if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
    cleaned = cleaned.substring(1, cleaned.length - 1).trim();
  }
  return cleaned;
}

const DEFAULT_SUPABASE_URL = 'https://wkqmckbtdkfpviprjbul.supabase.co';
const DEFAULT_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndrcW1ja2J0ZGtmcHZpcHJqYnVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMxMDMxNjMsImV4cCI6MjA5ODY3OTE2M30.M7C52a5fTqkQoBR3RMwWZjKWipBAg0lo0RBe2wm1X_M';

// Supabase client initialization
// We use the credentials provided by the user or localStorage
let activeUrl = sanitizeValue(localStorage.getItem('supabase_url') || (import.meta as any).env?.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL);
let activeKey = sanitizeValue(localStorage.getItem('supabase_anon_key') || (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY);

export let supabase = createClient(activeUrl, activeKey);

export function updateSupabaseCredentials(url: string, key: string) {
  let cleanUrl = sanitizeValue(url);
  // Clean URL if it has trailing /rest/v1/
  if (cleanUrl.endsWith('/rest/v1/')) {
    cleanUrl = cleanUrl.substring(0, cleanUrl.length - 9);
  } else if (cleanUrl.endsWith('/rest/v1')) {
    cleanUrl = cleanUrl.substring(0, cleanUrl.length - 8);
  }
  
  const cleanKey = sanitizeValue(key);
  localStorage.setItem('supabase_url', cleanUrl);
  localStorage.setItem('supabase_anon_key', cleanKey);
  activeUrl = cleanUrl;
  activeKey = cleanKey;
  supabase = createClient(cleanUrl, cleanKey);
}

export function resetSupabaseCredentials() {
  localStorage.removeItem('supabase_url');
  localStorage.removeItem('supabase_anon_key');
  activeUrl = sanitizeValue((import.meta as any).env?.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL);
  activeKey = sanitizeValue((import.meta as any).env?.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY);
  supabase = createClient(activeUrl, activeKey);
}

// Status tracker for DB connection
let isSupabaseConnected = false;
let dbErrorMessage = '';

// Check connection immediately
export async function checkConnection(): Promise<{ connected: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.from('fuel_stocks').select('count', { count: 'exact', head: true }).limit(1);
    if (error) {
      isSupabaseConnected = false;
      dbErrorMessage = error.message;
      return { connected: false, error: error.message };
    }
    isSupabaseConnected = true;
    dbErrorMessage = '';
    return { connected: true };
  } catch (err: any) {
    isSupabaseConnected = false;
    dbErrorMessage = err.message || 'Network error';
    return { connected: false, error: dbErrorMessage };
  }
}

export function getDbStatus() {
  return {
    connected: isSupabaseConnected,
    errorMessage: dbErrorMessage,
    url: activeUrl,
    isCustom: !!localStorage.getItem('supabase_url'),
  };
}

// ==================== SEED DATA ====================
const defaultUnits: RequisitionUnit[] = [
  {
    id: 'UNIT-01',
    name: 'กองร้อยบริการ มทบ.44',
    departmentType: 'SUPPORT',
    allocatedQuota: { DIESEL: 5000, GASOHOL_95: 1500, GASOHOL_91: 1500 },
    usedQuota: { DIESEL: 1200, GASOHOL_95: 450, GASOHOL_91: 300 },
    creditLimit: 250000,
    creditUsed: 125000,
  },
  {
    id: 'UNIT-02',
    name: 'กองร้อยทหารสารวัตร มทบ.44',
    departmentType: 'COMBAT',
    allocatedQuota: { DIESEL: 1000, GASOHOL_95: 1200, GASOHOL_91: 500 },
    usedQuota: { DIESEL: 200, GASOHOL_95: 350, GASOHOL_91: 100 },
    creditLimit: 300000,
    creditUsed: 110000,
  },
  {
    id: 'UNIT-03',
    name: 'โรงพยาบาลค่ายเขตอุดมศักดิ์',
    departmentType: 'MEDICAL',
    allocatedQuota: { DIESEL: 2000, GASOHOL_95: 2500, GASOHOL_91: 1000 },
    usedQuota: { DIESEL: 450, GASOHOL_95: 800, GASOHOL_91: 200 },
    creditLimit: 400000,
    creditUsed: 135000,
  },
  {
    id: 'UNIT-04',
    name: 'กองร้อยฝึกทหารใหม่ มทบ.44',
    departmentType: 'TRAINING',
    allocatedQuota: { DIESEL: 4000, GASOHOL_95: 1000, GASOHOL_91: 1200 },
    usedQuota: { DIESEL: 2200, GASOHOL_95: 150, GASOHOL_91: 550 },
    creditLimit: 200000,
    creditUsed: 98000,
  },
  {
    id: 'UNIT-05',
    name: 'ฝ่ายยุทธการและฝึก มทบ.44',
    departmentType: 'HEADQUARTERS',
    allocatedQuota: { DIESEL: 1500, GASOHOL_95: 2000, GASOHOL_91: 1000 },
    usedQuota: { DIESEL: 300, GASOHOL_95: 920, GASOHOL_91: 150 },
    creditLimit: 150000,
    creditUsed: 75000,
  },
];

const defaultStocks: FuelStock[] = [
  { fuelType: 'DIESEL', currentAmount: 16500, capacity: 25000 },
  { fuelType: 'GASOHOL_95', currentAmount: 8400, capacity: 15000 },
  { fuelType: 'GASOHOL_91', currentAmount: 6800, capacity: 15000 },
];

const defaultUsers: User[] = [
  {
    id: 'admin',
    name: 'สมชาย รักชาติ',
    rank: 'พ.ท.',
    unitId: 'UNIT-01',
    role: 'ADMIN',
    password: 'parunyoo',
  },
  {
    id: 'officer1',
    name: 'สมพงษ์ คงดี',
    rank: 'จ.ส.อ.',
    unitId: 'UNIT-01',
    role: 'OFFICER',
    password: 'officer1',
  },
  {
    id: 'req1',
    name: 'มานพ ดำรงไทย',
    rank: 'ร.ท.',
    unitId: 'UNIT-02',
    role: 'REQUISITIONER',
    password: 'req1',
  },
];

const defaultTransactions: FuelTransaction[] = [
  {
    id: 'TX-1001',
    timestamp: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(), // 36 hours ago
    type: 'OUT',
    fuelType: 'DIESEL',
    amount: 150,
    unitId: 'UNIT-01',
    vehiclePlate: 'ทบ-5541',
    driverName: 'ส.ต. ดำริ เขียวอ่อน',
    purpose: 'ลาดตระเวนรักษาความปลอดภัย',
    recorderName: 'จ.ส.อ. สมพงษ์ คงดี',
    source: null,
  },
  {
    id: 'TX-1002',
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 24 hours ago
    type: 'OUT',
    fuelType: 'GASOHOL_95',
    amount: 45,
    unitId: 'UNIT-03',
    vehiclePlate: 'กข-9912 ชุมพร',
    driverName: 'นาย สุรินทร์ สีดี',
    purpose: 'ส่งผู้ป่วยส่งต่อโรงพยาบาลมหาราช',
    recorderName: 'จ.ส.อ. สมพงษ์ คงดี',
    source: null,
  },
  {
    id: 'TX-1003',
    timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago
    type: 'IN',
    fuelType: 'DIESEL',
    amount: 5000,
    unitId: null,
    vehiclePlate: '82-4411 ชุมพร',
    driverName: 'พนักงานส่งน้ำมัน บจก.พีทีที',
    purpose: null,
    recorderName: 'พ.ท. สมชาย รักชาติ',
    source: 'คลังเชื้อเพลิงร่วม ค่ายเขตอุดมศักดิ์',
  },
  {
    id: 'TX-1004',
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
    type: 'OUT',
    fuelType: 'GASOHOL_91',
    amount: 80,
    unitId: 'UNIT-04',
    vehiclePlate: 'ทบ-0044',
    driverName: 'จ.ส.ต. สมใจ พ่วงพิม',
    purpose: 'งานขนส่งกำลังพลหน่วยฝึกทหารใหม่',
    recorderName: 'จ.ส.อ. สมพงษ์ คงดี',
    source: null,
  },
];

// Helper to initialize local storage
function initLocalStorage() {
  if (!localStorage.getItem('depot_units')) {
    localStorage.setItem('depot_units', JSON.stringify(defaultUnits));
  }
  if (!localStorage.getItem('depot_stocks')) {
    localStorage.setItem('depot_stocks', JSON.stringify(defaultStocks));
  }
  
  // Migrate users to have passwords if needed
  const storedUsersStr = localStorage.getItem('depot_users');
  if (!storedUsersStr) {
    localStorage.setItem('depot_users', JSON.stringify(defaultUsers));
  } else {
    try {
      const storedUsers = JSON.parse(storedUsersStr);
      const needsPasswordUpdate = storedUsers.some((u: any) => !u.password);
      if (needsPasswordUpdate) {
        const updatedUsers = storedUsers.map((u: any) => {
          if (u.id === 'admin') return { ...u, password: 'parunyoo' };
          if (u.id === 'officer1') return { ...u, password: 'officer1' };
          if (u.id === 'req1') return { ...u, password: 'req1' };
          return { ...u, password: u.password || u.id };
        });
        localStorage.setItem('depot_users', JSON.stringify(updatedUsers));
      }
    } catch (e) {
      localStorage.setItem('depot_users', JSON.stringify(defaultUsers));
    }
  }

  if (!localStorage.getItem('depot_transactions')) {
    localStorage.setItem('depot_transactions', JSON.stringify(defaultTransactions));
  }
}

initLocalStorage();

// ==================== QUERY IMPLEMENTATIONS (WITH DB -> LS FALLBACK) ====================

// 1. USERS
export async function getUsers(): Promise<User[]> {
  try {
    const { data, error } = await supabase.from('fuel_users').select('*');
    if (error) throw error;
    if (data && data.length > 0) {
      isSupabaseConnected = true;
      return data as User[];
    }
  } catch (err: any) {
    console.warn('Supabase users query failed, falling back to localStorage:', err.message);
  }
  return JSON.parse(localStorage.getItem('depot_users') || '[]');
}

export async function registerUser(user: User): Promise<User> {
  try {
    const { data, error } = await supabase.from('fuel_users').insert([user]).select();
    if (error) throw error;
    if (data && data[0]) {
      isSupabaseConnected = true;
      return data[0] as User;
    }
  } catch (err: any) {
    console.warn('Supabase registerUser failed, writing to localStorage:', err.message);
  }

  // Fallback to LocalStorage
  const localUsers = JSON.parse(localStorage.getItem('depot_users') || '[]');
  if (localUsers.some((u: any) => u.id === user.id)) {
    throw new Error('รหัสผู้ใช้นี้ถูกลงทะเบียนในระบบแล้ว');
  }
  localUsers.push(user);
  localStorage.setItem('depot_users', JSON.stringify(localUsers));
  return user;
}

export async function updateUser(user: User): Promise<User> {
  try {
    const { data, error } = await supabase.from('fuel_users').upsert([user]).select();
    if (error) throw error;
    if (data && data[0]) {
      return data[0] as User;
    }
  } catch (err: any) {
    console.warn('Supabase updateUser failed, writing to localStorage:', err.message);
  }

  const localUsers = JSON.parse(localStorage.getItem('depot_users') || '[]');
  const index = localUsers.findIndex((u: any) => u.id === user.id);
  if (index !== -1) {
    localUsers[index] = user;
  } else {
    localUsers.push(user);
  }
  localStorage.setItem('depot_users', JSON.stringify(localUsers));
  return user;
}

export async function deleteUser(userId: string): Promise<void> {
  try {
    const { error } = await supabase.from('fuel_users').delete().eq('id', userId);
    if (error) throw error;
  } catch (err: any) {
    console.warn('Supabase deleteUser failed, writing to localStorage:', err.message);
  }

  const localUsers = JSON.parse(localStorage.getItem('depot_users') || '[]');
  const updatedUsers = localUsers.filter((u: any) => u.id !== userId);
  localStorage.setItem('depot_users', JSON.stringify(updatedUsers));
}

// 2. REQUISITION UNITS
export async function getUnits(): Promise<RequisitionUnit[]> {
  // Proactively clean up and delete any "demo", "เดโม", or "ทดสอบ" units
  try {
    const { data: demoUnits } = await supabase.from('requisition_units').select('id, name');
    if (demoUnits) {
      for (const du of demoUnits) {
        const isDemo = du.name.toLowerCase().includes('demo') || 
                       du.id.toLowerCase().includes('demo') || 
                       du.name.includes('เดโม') || 
                       du.name.includes('ทดสอบ');
        if (isDemo) {
          await supabase.from('requisition_units').delete().eq('id', du.id);
        }
      }
    }
  } catch (e) {
    // ignore
  }

  try {
    const localUnits = JSON.parse(localStorage.getItem('depot_units') || '[]');
    const filteredLocal = localUnits.filter((u: any) => {
      const isDemo = u.name.toLowerCase().includes('demo') || 
                     u.id.toLowerCase().includes('demo') || 
                     u.name.includes('เดโม') || 
                     u.name.includes('ทดสอบ');
      return !isDemo;
    });
    if (localUnits.length !== filteredLocal.length) {
      localStorage.setItem('depot_units', JSON.stringify(filteredLocal));
    }
  } catch (e) {
    // ignore
  }

  try {
    const { data, error } = await supabase.from('requisition_units').select('*');
    if (error) throw error;
    if (data && data.length > 0) {
      isSupabaseConnected = true;
      const filtered = data.filter((u: any) => {
        const isDemo = u.name.toLowerCase().includes('demo') || 
                       u.id.toLowerCase().includes('demo') || 
                       u.name.includes('เดโม') || 
                       u.name.includes('ทดสอบ');
        return !isDemo;
      });
      return filtered.map((u: any) => ({
        ...u,
        departmentType: u.departmentType || 'SUPPORT',
        creditLimit: u.creditLimit ?? 150000,
        creditUsed: u.creditUsed ?? 0,
      })) as RequisitionUnit[];
    }
  } catch (err: any) {
    console.warn('Supabase units query failed, falling back to localStorage:', err.message);
  }
  const localUnits = JSON.parse(localStorage.getItem('depot_units') || '[]');
  const filteredLocal = localUnits.filter((u: any) => {
    const isDemo = u.name.toLowerCase().includes('demo') || 
                   u.id.toLowerCase().includes('demo') || 
                   u.name.includes('เดโม') || 
                   u.name.includes('ทดสอบ');
    return !isDemo;
  });
  return filteredLocal.map((u: any) => ({
    ...u,
    departmentType: u.departmentType || 'SUPPORT',
    creditLimit: u.creditLimit ?? 150000,
    creditUsed: u.creditUsed ?? 0,
  })) as RequisitionUnit[];
}

export async function createUnit(unit: RequisitionUnit): Promise<RequisitionUnit> {
  try {
    const { data, error } = await supabase.from('requisition_units').insert([unit]).select();
    if (error) throw error;
    if (data && data[0]) {
      return data[0] as RequisitionUnit;
    }
  } catch (err: any) {
    console.warn('Supabase createUnit failed, writing to localStorage:', err.message);
  }

  const localUnits = JSON.parse(localStorage.getItem('depot_units') || '[]');
  localUnits.push(unit);
  localStorage.setItem('depot_units', JSON.stringify(localUnits));
  return unit;
}

export async function updateUnit(unit: RequisitionUnit): Promise<void> {
  try {
    const { error } = await supabase
      .from('requisition_units')
      .update({
        name: unit.name,
        departmentType: unit.departmentType,
        allocatedQuota: unit.allocatedQuota,
        usedQuota: unit.usedQuota,
        creditLimit: unit.creditLimit,
        creditUsed: unit.creditUsed,
      })
      .eq('id', unit.id);
    if (!error) {
      isSupabaseConnected = true;
      return;
    }
    throw error;
  } catch (err: any) {
    console.warn('Supabase updateUnit failed, updating localStorage:', err.message);
  }

  const localUnits = JSON.parse(localStorage.getItem('depot_units') || '[]');
  const index = localUnits.findIndex((u: any) => u.id === unit.id);
  if (index !== -1) {
    localUnits[index] = { ...localUnits[index], ...unit };
    localStorage.setItem('depot_units', JSON.stringify(localUnits));
  }
}

export async function updateUnitQuota(unitId: string, allocatedQuota: Record<FuelType, number>, usedQuota: Record<FuelType, number>): Promise<void> {
  const units = await getUnits();
  const unit = units.find(u => u.id === unitId);
  if (unit) {
    unit.allocatedQuota = allocatedQuota;
    unit.usedQuota = usedQuota;
    await updateUnit(unit);
  }
}

export async function deleteUnit(unitId: string): Promise<void> {
  try {
    const { error } = await supabase.from('requisition_units').delete().eq('id', unitId);
    if (!error) {
      isSupabaseConnected = true;
      return;
    }
    throw error;
  } catch (err: any) {
    console.warn('Supabase deleteUnit failed, updating localStorage:', err.message);
  }

  const localUnits = JSON.parse(localStorage.getItem('depot_units') || '[]');
  const updatedUnits = localUnits.filter((u: any) => u.id !== unitId);
  localStorage.setItem('depot_units', JSON.stringify(updatedUnits));
}

// 3. FUEL STOCKS
export async function getStocks(): Promise<FuelStock[]> {
  try {
    const { data, error } = await supabase.from('fuel_stocks').select('*');
    if (error) throw error;
    if (data && data.length > 0) {
      isSupabaseConnected = true;
      return data as FuelStock[];
    }
  } catch (err: any) {
    console.warn('Supabase stocks query failed, falling back to localStorage:', err.message);
  }
  return JSON.parse(localStorage.getItem('depot_stocks') || '[]');
}

export async function updateStock(fuelType: FuelType, amount: number): Promise<void> {
  try {
    const { error } = await supabase
      .from('fuel_stocks')
      .update({ currentAmount: amount })
      .eq('fuelType', fuelType);
    if (!error) {
      isSupabaseConnected = true;
      return;
    }
    throw error;
  } catch (err: any) {
    console.warn('Supabase updateStock failed, updating localStorage:', err.message);
  }

  const localStocks = JSON.parse(localStorage.getItem('depot_stocks') || '[]');
  const index = localStocks.findIndex((s: any) => s.fuelType === fuelType);
  if (index !== -1) {
    localStocks[index].currentAmount = amount;
    localStorage.setItem('depot_stocks', JSON.stringify(localStocks));
  }
}

// 4. TRANSACTIONS
export async function getTransactions(): Promise<FuelTransaction[]> {
  try {
    const { data, error } = await supabase.from('fuel_transactions').select('*').order('timestamp', { ascending: false });
    if (error) throw error;
    if (data && data.length > 0) {
      isSupabaseConnected = true;
      return data as FuelTransaction[];
    }
  } catch (err: any) {
    console.warn('Supabase transactions query failed, falling back to localStorage:', err.message);
  }
  // Sort descending by timestamp
  const txs = JSON.parse(localStorage.getItem('depot_transactions') || '[]');
  return txs.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function createTransaction(tx: FuelTransaction): Promise<FuelTransaction> {
  const finalTx = { ...tx, status: tx.status || 'APPROVED' };

  // Update stock level and quota first
  const stocks = await getStocks();
  const units = await getUnits();

  // Find relevant stock
  const fuelStock = stocks.find((s) => s.fuelType === finalTx.fuelType);
  if (!fuelStock) throw new Error('ไม่พบข้อมูลสต็อกเชื้อเพลิงประเภทนี้');

  // ONLY execute deductions if status is APPROVED
  if (finalTx.status === 'APPROVED') {
    if (finalTx.type === 'OUT') {
      // Deduct stock (can go negative!)
      await updateStock(finalTx.fuelType, fuelStock.currentAmount - finalTx.amount);

      // Check unit quota and credit availability
      if (finalTx.unitId) {
        const unit = units.find((u) => u.id === finalTx.unitId);
        if (!unit) throw new Error('ไม่พบข้อมูลหน่วยเบิกที่ระบุ');

        // Deduct quota & credit (can go negative!)
        const currentUsed = unit.usedQuota[finalTx.fuelType] || 0;
        unit.usedQuota[finalTx.fuelType] = currentUsed + finalTx.amount;

        const pricePerLiter = FUEL_PRICES[finalTx.fuelType] || 0;
        const cost = finalTx.amount * pricePerLiter;
        unit.creditUsed = (unit.creditUsed ?? 0) + cost;
        await updateUnit(unit);
      }
    } else {
      // Top up stock (IN)
      const updatedAmt = fuelStock.currentAmount + finalTx.amount;
      await updateStock(finalTx.fuelType, updatedAmt);
    }
  } else {
    // Create request notification for admins and officers
    const unitName = units.find(u => u.id === finalTx.unitId)?.name || finalTx.unitId || 'หน่วยงาน';
    const fuelName = FUEL_DETAILS[finalTx.fuelType]?.name || finalTx.fuelType;
    await createNotification({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString(),
      title: 'คำขอเบิกน้ำมันเชื้อเพลิงใหม่',
      message: `หน่วย ${unitName} ส่งคำขอเบิกน้ำมัน ${fuelName} จำนวน ${finalTx.amount.toLocaleString()} ลิตร (ทะเบียน: ${finalTx.vehiclePlate || 'ไม่ระบุ'}, ผู้รับ: ${finalTx.driverName || 'ไม่ระบุ'})`,
      type: 'REQUEST',
      targetRole: 'OFFICER', // also admins can see
      isRead: false
    });
  }

  // Write transaction
  try {
    const { data, error } = await supabase.from('fuel_transactions').insert([finalTx]).select();
    if (error) throw error;
    if (data && data[0]) {
      isSupabaseConnected = true;
      return data[0] as FuelTransaction;
    }
  } catch (err: any) {
    console.warn('Supabase createTransaction failed, writing to localStorage:', err.message);
  }

  const localTxs = JSON.parse(localStorage.getItem('depot_transactions') || '[]');
  localTxs.push(finalTx);
  localStorage.setItem('depot_transactions', JSON.stringify(localTxs));
  return finalTx;
}

export async function approveTransaction(txId: string, approvedBy: string): Promise<FuelTransaction> {
  const transactions = await getTransactions();
  const txIndex = transactions.findIndex(t => t.id === txId);
  if (txIndex === -1) throw new Error('ไม่พบรายการธุรกรรมที่ระบุ');

  const tx = { ...transactions[txIndex] };
  if (tx.status !== 'PENDING') throw new Error('รายการนี้ได้รับการพิจารณาไปแล้ว');

  // Perform deductions
  const stocks = await getStocks();
  const units = await getUnits();

  // Find relevant stock
  const fuelStock = stocks.find((s) => s.fuelType === tx.fuelType);
  if (!fuelStock) throw new Error('ไม่พบข้อมูลสต็อกเชื้อเพลิงประเภทนี้');

  if (tx.type === 'OUT') {
    // Deduct stock anyway (can go negative!)
    await updateStock(tx.fuelType, fuelStock.currentAmount - tx.amount);

    // Deduct unit quota & credit anyway (can go negative!)
    if (tx.unitId) {
      const unit = units.find((u) => u.id === tx.unitId);
      if (!unit) throw new Error('ไม่พบข้อมูลหน่วยเบิกที่ระบุ');

      const currentUsed = unit.usedQuota[tx.fuelType] || 0;
      unit.usedQuota[tx.fuelType] = currentUsed + tx.amount;

      const pricePerLiter = FUEL_PRICES[tx.fuelType] || 0;
      const cost = tx.amount * pricePerLiter;
      unit.creditUsed = (unit.creditUsed ?? 0) + cost;
      await updateUnit(unit);
    }
  }

  // Update tx fields
  tx.status = 'APPROVED';
  tx.approvedBy = approvedBy;
  tx.approvedAt = new Date().toISOString();

  // Save to db or localStorage
  try {
    const { error } = await supabase.from('fuel_transactions').upsert([tx]);
    if (!error) {
      isSupabaseConnected = true;
    }
  } catch (err: any) {
    console.warn('Supabase approveTransaction failed, updating localStorage:', err.message);
  }

  const localTxs = JSON.parse(localStorage.getItem('depot_transactions') || '[]');
  const localIndex = localTxs.findIndex((t: any) => t.id === txId);
  if (localIndex !== -1) {
    localTxs[localIndex] = tx;
    localStorage.setItem('depot_transactions', JSON.stringify(localTxs));
  }

  // Notify Requisitioner
  const fuelName = FUEL_DETAILS[tx.fuelType]?.name || tx.fuelType;
  await createNotification({
    id: `NOTIF-${Date.now().toString().slice(-6)}`,
    timestamp: new Date().toISOString(),
    title: 'คำขอเบิกน้ำมันได้รับการอนุมัติ',
    message: `คำขอรหัส ${tx.id} จำนวน ${tx.amount.toLocaleString()} ลิตร (${fuelName}) ได้รับการอนุมัติและตัดจ่ายน้ำมันเรียบร้อยแล้ว โดย ${approvedBy}`,
    type: 'SUCCESS',
    targetRole: 'REQUISITIONER',
    targetUnitId: tx.unitId || undefined,
    isRead: false
  });

  return tx;
}

export async function rejectTransaction(txId: string, rejectedBy: string, reason: string): Promise<FuelTransaction> {
  const transactions = await getTransactions();
  const txIndex = transactions.findIndex(t => t.id === txId);
  if (txIndex === -1) throw new Error('ไม่พบรายการธุรกรรมที่ระบุ');

  const tx = { ...transactions[txIndex] };
  if (tx.status !== 'PENDING') throw new Error('รายการนี้ได้รับการพิจารณาไปแล้ว');

  // Update tx fields
  tx.status = 'REJECTED';
  tx.approvedBy = rejectedBy;
  tx.approvedAt = new Date().toISOString();
  tx.rejectReason = reason || 'ข้อมูลไม่ถูกต้องครบถ้วน';

  // Save to db or localStorage
  try {
    const { error } = await supabase.from('fuel_transactions').upsert([tx]);
    if (!error) {
      isSupabaseConnected = true;
    }
  } catch (err: any) {
    console.warn('Supabase rejectTransaction failed, updating localStorage:', err.message);
  }

  const localTxs = JSON.parse(localStorage.getItem('depot_transactions') || '[]');
  const localIndex = localTxs.findIndex((t: any) => t.id === txId);
  if (localIndex !== -1) {
    localTxs[localIndex] = tx;
    localStorage.setItem('depot_transactions', JSON.stringify(localTxs));
  }

  // Notify Requisitioner
  const fuelName = FUEL_DETAILS[tx.fuelType]?.name || tx.fuelType;
  await createNotification({
    id: `NOTIF-${Date.now().toString().slice(-6)}`,
    timestamp: new Date().toISOString(),
    title: 'คำขอเบิกน้ำมันถูกปฏิเสธ',
    message: `คำขอรหัส ${tx.id} จำนวน ${tx.amount.toLocaleString()} ลิตร (${fuelName}) ถูกปฏิเสธเนื่องจาก: ${tx.rejectReason} (พิจารณาโดย ${rejectedBy})`,
    type: 'WARNING',
    targetRole: 'REQUISITIONER',
    targetUnitId: tx.unitId || undefined,
    isRead: false
  });

  return tx;
}

// 5. NOTIFICATIONS
export async function getNotifications(): Promise<FuelNotification[]> {
  try {
    const { data, error } = await supabase.from('fuel_notifications').select('*').order('timestamp', { ascending: false });
    if (error) throw error;
    if (data && data.length > 0) {
      return data as FuelNotification[];
    }
  } catch (err: any) {
    console.warn('Supabase notifications query failed, falling back to localStorage:', err.message);
  }
  return JSON.parse(localStorage.getItem('depot_notifications') || '[]');
}

export async function createNotification(notif: FuelNotification): Promise<FuelNotification> {
  try {
    const { data, error } = await supabase.from('fuel_notifications').insert([notif]).select();
    if (error) throw error;
    if (data && data[0]) {
      return data[0] as FuelNotification;
    }
  } catch (err: any) {
    console.warn('Supabase createNotification failed, writing to localStorage:', err.message);
  }

  const localNotifs = JSON.parse(localStorage.getItem('depot_notifications') || '[]');
  localNotifs.push(notif);
  localStorage.setItem('depot_notifications', JSON.stringify(localNotifs));
  return notif;
}

export async function markNotificationAsRead(notifId: string): Promise<void> {
  try {
    const { error } = await supabase.from('fuel_notifications').update({ isRead: true }).eq('id', notifId);
    if (!error) return;
  } catch (err: any) {
    console.warn('Supabase markNotificationAsRead failed:', err.message);
  }

  const localNotifs = JSON.parse(localStorage.getItem('depot_notifications') || '[]');
  const index = localNotifs.findIndex((n: any) => n.id === notifId);
  if (index !== -1) {
    localNotifs[index].isRead = true;
    localStorage.setItem('depot_notifications', JSON.stringify(localNotifs));
  }
}

export async function markAllNotificationsAsRead(role?: string, unitId?: string): Promise<void> {
  const localNotifs = JSON.parse(localStorage.getItem('depot_notifications') || '[]');
  const updated = localNotifs.map((n: any) => {
    let shouldRead = true;
    if (role && n.targetRole && n.targetRole !== role && n.targetRole !== 'ALL') shouldRead = false;
    if (unitId && n.targetUnitId && n.targetUnitId !== unitId) shouldRead = false;
    if (shouldRead) {
      return { ...n, isRead: true };
    }
    return n;
  });
  localStorage.setItem('depot_notifications', JSON.stringify(updated));
}

// SQL Schema for Supabase setup
export const SQL_SCHEMA = `
-- 1. Create table for FUEL STOCKS
CREATE TABLE IF NOT EXISTS fuel_stocks (
  "fuelType" TEXT PRIMARY KEY,
  "currentAmount" NUMERIC NOT NULL,
  "capacity" NUMERIC NOT NULL
);

-- Seed Fuel Stocks
INSERT INTO fuel_stocks ("fuelType", "currentAmount", "capacity")
VALUES 
  ('DIESEL', 16500, 25000),
  ('GASOHOL_95', 8400, 15000),
  ('GASOHOL_91', 6800, 15000)
ON CONFLICT ("fuelType") DO NOTHING;

-- 2. Create table for REQUISITION UNITS
CREATE TABLE IF NOT EXISTS requisition_units (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "departmentType" TEXT NOT NULL DEFAULT 'SUPPORT',
  "allocatedQuota" JSONB NOT NULL,
  "usedQuota" JSONB NOT NULL,
  "creditLimit" NUMERIC NOT NULL DEFAULT 150000,
  "creditUsed" NUMERIC NOT NULL DEFAULT 0
);

-- Seed Requisition Units
INSERT INTO requisition_units ("id", "name", "departmentType", "allocatedQuota", "usedQuota", "creditLimit", "creditUsed")
VALUES 
  ('UNIT-01', 'กองร้อยบริการ มทบ.44', 'SUPPORT', '{"DIESEL": 5000, "GASOHOL_95": 1500, "GASOHOL_91": 1500}', '{"DIESEL": 1200, "GASOHOL_95": 450, "GASOHOL_91": 300}', 250000, 125000),
  ('UNIT-02', 'กองร้อยทหารสารวัตร มทบ.44', 'COMBAT', '{"DIESEL": 1000, "GASOHOL_95": 1200, "GASOHOL_91": 500}', '{"DIESEL": 200, "GASOHOL_95": 350, "GASOHOL_91": 100}', 300000, 110000),
  ('UNIT-03', 'โรงพยาบาลค่ายเขตอุดมศักดิ์', 'MEDICAL', '{"DIESEL": 2000, "GASOHOL_95": 2500, "GASOHOL_91": 1000}', '{"DIESEL": 450, "GASOHOL_95": 800, "GASOHOL_91": 200}', 400000, 135000),
  ('UNIT-04', 'กองร้อยฝึกทหารใหม่ มทบ.44', 'TRAINING', '{"DIESEL": 4000, "GASOHOL_95": 1000, "GASOHOL_91": 1200}', '{"DIESEL": 2200, "GASOHOL_95": 150, "GASOHOL_91": 550}', 200000, 98000),
  ('UNIT-05', 'ฝ่ายยุทธการและฝึก มทบ.44', 'HEADQUARTERS', '{"DIESEL": 1500, "GASOHOL_95": 2000, "GASOHOL_91": 1000}', '{"DIESEL": 300, "GASOHOL_95": 920, "GASOHOL_91": 150}', 150000, 75000)
ON CONFLICT ("id") DO NOTHING;

-- 3. Create table for FUEL USERS
CREATE TABLE IF NOT EXISTS fuel_users (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "rank" TEXT NOT NULL,
  "unitId" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "password" TEXT NOT NULL DEFAULT ''
);

-- Seed Fuel Users
INSERT INTO fuel_users ("id", "name", "rank", "unitId", "role", "password")
VALUES 
  ('admin', 'สมชาย รักชาติ', 'พ.ท.', 'UNIT-01', 'ADMIN', 'parunyoo'),
  ('officer1', 'สมพงษ์ คงดี', 'จ.ส.อ.', 'UNIT-01', 'OFFICER', 'officer1'),
  ('req1', 'มานพ ดำรงไทย', 'ร.ท.', 'UNIT-02', 'REQUISITIONER', 'req1')
ON CONFLICT ("id") DO NOTHING;

-- 4. Create table for FUEL TRANSACTIONS
CREATE TABLE IF NOT EXISTS fuel_transactions (
  "id" TEXT PRIMARY KEY,
  "timestamp" TIMESTAMPTZ NOT NULL,
  "type" TEXT NOT NULL,
  "fuelType" TEXT NOT NULL,
  "amount" NUMERIC NOT NULL,
  "unitId" TEXT,
  "vehiclePlate" TEXT,
  "driverName" TEXT,
  "purpose" TEXT,
  "recorderName" TEXT NOT NULL,
  "source" TEXT
);

-- Seed Fuel Transactions
INSERT INTO fuel_transactions ("id", "timestamp", "type", "fuelType", "amount", "unitId", "vehiclePlate", "driverName", "purpose", "recorderName", "source")
VALUES 
  ('TX-1001', NOW() - INTERVAL '36 hours', 'OUT', 'DIESEL', 150, 'UNIT-01', 'ทบ-5541', 'ส.ต. ดำริ เขียวอ่อน', 'ลาดตระเวนรักษาความปลอดภัย', 'จ.ส.อ. สมพงษ์ คงดี', NULL),
  ('TX-1002', NOW() - INTERVAL '24 hours', 'OUT', 'GASOHOL_95', 45, 'UNIT-03', 'กข-9912 ชุมพร', 'นาย สุรินทร์ สีดี', 'ส่งผู้ป่วยส่งต่อโรงพยาบาลมหาราช', 'จ.ส.อ. สมพงษ์ คงดี', NULL),
  ('TX-1003', NOW() - INTERVAL '12 hours', 'IN', 'DIESEL', 5000, NULL, '82-4411 ชุมพร', 'พนักงานส่งน้ำมัน บจก.พีทีที', NULL, 'พ.ท. สมชาย รักชาติ', 'คลังเชื้อเพลิงร่วม ค่ายเขตอุดมศักดิ์'),
  ('TX-1004', NOW() - INTERVAL '4 hours', 'OUT', 'GASOHOL_91', 80, 'UNIT-04', 'ทบ-0044', 'จ.ส.ต. สมใจ พ่วงพิม', 'งานขนส่งกำลังพลหน่วยฝึกทหารใหม่', 'จ.ส.อ. สมพงษ์ คงดี', NULL)
ON CONFLICT ("id") DO NOTHING;
`;
