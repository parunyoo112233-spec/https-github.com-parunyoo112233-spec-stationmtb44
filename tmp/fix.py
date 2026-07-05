import sys

with open('src/components/UnitManagement.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

bad_str = '  const handleResetMonthlyCreditsAndQuota = async (unit: RequisitionUnit) => {\n    if (!window.confirm(`\u0e04\uFFFD  return (\n'

good_str = '''  const handleResetMonthlyCreditsAndQuota = async (unit: RequisitionUnit) => {
    if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะรีเซ็ตโควตาและการใช้จ่ายรายเดือนของหน่วย "${unit.name}"? การดำเนินการนี้จะรีเซ็ตยอดใช้เครดิตและน้ำมันของรอบเดือนนี้ให้กลับเป็นศูนย์`)) {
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
      setSuccess(`รีเซ็ตโควตาและการใช้จ่ายรายเดือนของหน่วย "${unit.name}" สำเร็จแล้ว`);
      onUnitsUpdated();
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการรีเซ็ต');
    }
  };

  return ('''

if bad_str in content:
    content = content.replace(bad_str, good_str)
    with open('src/components/UnitManagement.tsx', 'w', encoding='utf-8') as f:
        f.write(content)
    print('Replaced successfully')
else:
    print('Pattern not found')
