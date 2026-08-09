import * as XLSX from 'xlsx';

/**
 * Creates a standard Excel template workbook that matches the exact column structure
 */
export function createStandardInvoiceTemplate(): Uint8Array {
  const headers = [
    'Invoice ID',
    'Vendor / Supplier Name',
    'Amount Owed',
    'Invoice Issue Date',
    'Payment Due Date',
    'Current Status',
    'Payment Timestamp',
    'Notes'
  ];

  // Provide initial template rows
  const today = new Date();
  
  const formatDate = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  };

  const sampleRows = [
    [
      'INV-2026-101',
      'Apex Industrial Logistics',
      '$4,850.00',
      formatDate(-10),
      formatDate(2), // Critical (due in 2 days)
      'Pending',
      '',
      'Q3 Freight clearing'
    ],
    [
      'INV-2026-102',
      'CloudScale Infrastructure',
      '$12,400.00',
      formatDate(-15),
      formatDate(5), // Warning (due in 5 days)
      'Pending',
      '',
      'Monthly cloud server hosting'
    ],
    [
      'INV-2026-103',
      'Vanguard Security Services',
      '$3,150.00',
      formatDate(-20),
      formatDate(11), // Upcoming (due in 11 days)
      'Scheduled',
      '',
      'Annual facility audit'
    ],
    [
      'INV-2026-104',
      'Global Energy Corp',
      '$8,920.50',
      formatDate(-30),
      formatDate(-3), // Overdue
      'Pending',
      '',
      'Facility utility bill'
    ],
    [
      'INV-2026-105',
      'Nexus Design Agency',
      '$5,600.00',
      formatDate(-25),
      formatDate(-10),
      'Paid',
      formatDate(-5) + ' 14:32:10', // Historical Settlement - Locked
      'Brand redesign milestone 2'
    ]
  ];

  const sheetData = [headers, ...sampleRows];
  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

  // Set column widths for readability
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 28 },
    { wch: 15 },
    { wch: 20 },
    { wch: 20 },
    { wch: 16 },
    { wch: 24 },
    { wch: 30 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Live Invoices');

  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Uint8Array(excelBuffer);
}

export function downloadStandardTemplate() {
  const bytes = createStandardInvoiceTemplate();
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'InvoicePulse_Standard_Data_Source.xlsx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
