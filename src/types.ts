/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type FuelType = 'DIESEL' | 'GASOHOL_95' | 'GASOHOL_91';

export const FUEL_DETAILS: Record<FuelType, { name: string; color: string; bg: string }> = {
  DIESEL: { name: 'ดีเซล', color: '#16a34a', bg: 'bg-green-100 text-green-800 border-green-200' },
  GASOHOL_95: { name: 'แก๊สโซฮอล์ 95', color: '#dc2626', bg: 'bg-red-100 text-red-800 border-red-200' },
  GASOHOL_91: { name: 'แก๊สโซฮอล์ 91', color: '#ea580c', bg: 'bg-orange-100 text-orange-800 border-orange-200' },
};

export const FUEL_PRICES: Record<FuelType, number> = {
  DIESEL: 32.80,
  GASOHOL_95: 37.95,
  GASOHOL_91: 36.18,
};

export type DepartmentType = 'COMBAT' | 'SUPPORT' | 'MEDICAL' | 'TRAINING' | 'HEADQUARTERS';

export const DEPARTMENT_NAMES: Record<DepartmentType, string> = {
  COMBAT: 'หน่วยกำลังรบ',
  SUPPORT: 'หน่วยส่งกำลังบำรุง/สนับสนุน',
  MEDICAL: 'หน่วยบริการการแพทย์',
  TRAINING: 'หน่วยฝึกและศึกษา',
  HEADQUARTERS: 'กองบัญชาการ/ฝ่ายอำนวยการ',
};

export type TransactionType = 'IN' | 'OUT';

export interface User {
  id: string; // Login ID / Username
  name: string;
  rank: string; // ยศ (เช่น ร.ท., จ.ส.อ., ส.ต., นาย)
  unitId: string; // สังกัดหน่วยเบิก
  role: 'ADMIN' | 'OFFICER' | 'REQUISITIONER'; // แอดมินคลัง, เจ้าหน้าที่เติมน้ำมัน, ตัวแทนหน่วยเบิก
  password?: string;
  position?: string; // ตำแหน่ง
  phone?: string; // เบอร์โทรศัพท์
  email?: string; // อีเมล
}

export interface RequisitionUnit {
  id: string;
  name: string; // ชื่อหน่วยเบิก
  departmentType: DepartmentType; // ประเภทหน่วยงาน/สังกัดกลุ่มงาน
  allocatedQuota: Record<FuelType, number>; // ยอดจัดสรรทางบัญชีประจำเดือนของแต่ละน้ำมัน (ลิตร)
  usedQuota: Record<FuelType, number>; // ยอดใช้ไปแล้วในเดือนนี้ (ลิตร)
  creditLimit: number; // วงเงินเครดิตรวมของหน่วยงาน (บาท)
  creditUsed: number; // วงเงินเครดิตที่ใช้ไปแล้วในเดือนนี้ (บาท)
}

export interface FuelStock {
  fuelType: FuelType;
  currentAmount: number; // ปริมาณคงเหลือปัจจุบัน (ลิตร)
  capacity: number; // ความจุถังเก็บสูงสุด (ลิตร)
}

export interface FuelTransaction {
  id: string;
  timestamp: string; // ISO วันที่และเวลา
  type: TransactionType; // IN = รับเข้าคลัง, OUT = จ่ายออก/เบิก
  fuelType: FuelType;
  amount: number; // จำนวน (ลิตร)
  unitId: string | null; // หน่วยเบิก (ถ้าเป็น OUT)
  vehiclePlate: string | null; // ทะเบียนรถ / หมายเลขยานพาหนะ
  driverName: string | null; // ชื่อคนขับ / ผู้รับน้ำมัน
  purpose: string | null; // วัตถุประสงค์ (เช่น ลาดตระเวน, ฝึกภาคสนาม, ภารกิจทั่วไป)
  recorderName: string; // ชื่อผู้บันทึกรายการ
  source: string | null; // แหล่งรับน้ำมันเข้า (ถ้าเป็น IN เช่น 'คลังเชื้อเพลิงส่วนกลาง' หรือ 'บจก. ปตท.')
  status?: 'PENDING' | 'APPROVED' | 'REJECTED'; // 'PENDING' = รออนุมัติ/ตัดจ่าย, 'APPROVED' = อนุมัติ/ตัดจ่ายแล้ว, 'REJECTED' = ปฏิเสธ
  approvedBy?: string; // ชื่อผู้ตัดจ่าย/ผู้อนุมัติ
  approvedAt?: string; // วันที่อนุมัติ/ตัดจ่าย
  rejectReason?: string; // เหตุผลที่ปฏิเสธ
}

export interface FuelNotification {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  type: 'INFO' | 'REQUEST' | 'SUCCESS' | 'WARNING';
  targetRole?: 'ADMIN' | 'OFFICER' | 'REQUISITIONER' | 'ALL';
  targetUnitId?: string; // หน่วยขอเบิกที่เป็นเป้าหมาย
  isRead: boolean;
}
