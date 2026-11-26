import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SalesTransaction, StaffDocument } from '../types/workspace';
import { formatMoney } from './currency';

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number): string => {
    const str = String(cell ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface PdfReportOptions {
  title: string;
  subtitle: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
  summaryItems?: { label: string; value: string }[];
  landscape?: boolean;
}

export function exportTableToPdf(options: PdfReportOptions): void {
  const doc = new jsPDF({
    orientation: options.landscape ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Mavi Accent Top Bar
  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, pageWidth, 62, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Mavi Workspace', 36, 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(options.title, 36, 46);

  doc.setFontSize(9);
  const dateText = `Generated ${new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })}`;
  doc.text(dateText, pageWidth - 36, 46, { align: 'right' });

  let cursorY = 84;
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(10);
  doc.text(options.subtitle, 36, cursorY);
  cursorY += 16;

  if (options.summaryItems && options.summaryItems.length > 0) {
    const boxWidth = (pageWidth - 72 - (options.summaryItems.length - 1) * 10) / options.summaryItems.length;
    options.summaryItems.forEach((item, idx) => {
      const x = 36 + idx * (boxWidth + 10);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, cursorY, boxWidth, 42, 4, 4, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(item.label, x + 10, cursorY + 15);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(item.value, x + 10, cursorY + 32);
    });
    cursorY += 58;
  }

  autoTable(doc, {
    startY: cursorY,
    head: [options.headers],
    body: options.rows.map((r) => r.map((c) => String(c ?? ''))),
    margin: { left: 36, right: 36, bottom: 40 },
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [15, 76, 129],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  doc.save(options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`);
}

export function exportStaffDocumentToPdf(documentItem: StaffDocument): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, pageWidth, 64, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('Mavi Workspace — Staff Document', 40, 28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${documentItem.department} · Version ${documentItem.version} · ${documentItem.status.toUpperCase()}`, 40, 46);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(documentItem.title, pageWidth - 80);
  doc.text(titleLines, 40, 102);

  let y = 102 + titleLines.length * 22;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Author: ${documentItem.authorName} · Category: ${documentItem.category.replace('_', ' ')}`, 40, y);

  y += 14;
  doc.setDrawColor(226, 232, 240);
  doc.line(40, y, pageWidth - 40, y);
  y += 22;

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  const contentLines = doc.splitTextToSize(documentItem.content, pageWidth - 80);
  doc.text(contentLines, 40, y);

  doc.save(`${documentItem.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

export function exportInvoiceToPdf(tx: SalesTransaction, brandName = 'Mavi Workspace'): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, pageWidth, 74, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('INVOICE', 40, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${brandName} · International Billing`, 40, 52);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(tx.invoiceNumber, pageWidth - 40, 34, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Date: ${tx.transactionDate}`, pageWidth - 40, 52, { align: 'right' });

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Bill To', 40, 108);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(tx.clientName, 40, 126);
  doc.setTextColor(100, 116, 139);
  doc.text(tx.clientCountry, 40, 142);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Details', pageWidth - 40, 108, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(`Status: ${tx.paymentStatus.toUpperCase()}`, pageWidth - 40, 126, { align: 'right' });
  doc.text(`Method: ${tx.paymentMethod.replace('_', ' ')}`, pageWidth - 40, 142, { align: 'right' });

  autoTable(doc, {
    startY: 170,
    head: [['Description', 'Category', 'Qty', 'Unit Price', 'Total']],
    body: [
      [
        tx.itemDescription,
        tx.category,
        String(tx.quantity),
        formatMoney(tx.unitPrice, tx.currency),
        formatMoney(tx.amountOriginal, tx.currency),
      ],
    ],
    margin: { left: 40, right: 40 },
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255] },
    styles: { fontSize: 10, cellPadding: 8 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 260;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`Invoice Total (${tx.currency}): ${formatMoney(tx.amountOriginal, tx.currency)}`, pageWidth - 40, finalY + 34, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `FX Rate: 1 ${tx.currency} = ${tx.fxRateToBase} ${tx.baseCurrency} · Settled Base Equivalent: ${formatMoney(tx.amountBase, tx.baseCurrency)}`,
    pageWidth - 40,
    finalY + 52,
    { align: 'right' }
  );

  doc.save(`${tx.invoiceNumber.toLowerCase()}.pdf`);
}

export function exportMaviProductBrochurePdf(brandName = 'Mavi Workspace'): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(`${brandName} — Product Overview & Client Proposal`, 40, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('White-Label Operations, Academic Management & Multi-Currency Billing Platform', 40, 58);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Commercial Editions', 40, 112);

  autoTable(doc, {
    startY: 124,
    head: [['Edition', 'Target Organization', 'Included Modules']],
    body: [
      [
        'Mavi Institute Edition',
        'Schools, Colleges, Coaching & Training Institutes',
        'Attendance (Login/Logout), Leave Approvals, Staff Docs, Syllabus Tracker, Student Performance Charts, Holidays, 10-Currency Tuition Sales',
      ],
      [
        'Mavi Business Edition',
        'Small-Scale Businesses, Agencies & Retail Teams',
        'Staff Attendance, Leave Approvals, SOP & Policy Docs, Company Holidays, Multi-Currency Client Invoicing (Syllabus Hidden)',
      ],
      [
        'Mavi White-Label Client License',
        'Reseller & Enterprise Client Deployments',
        'Custom Client Logo Upload, 4 Adaptive Themes, Authorized Email ID Allowlist (Zoho Mail / Google / Custom Domain), Admin-Only Visibility',
      ],
    ],
    margin: { left: 40, right: 40 },
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255] },
    styles: { fontSize: 9.5, cellPadding: 8 },
  });

  const midY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 280;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('Security & Technical Capabilities', 40, midY + 28);

  autoTable(doc, {
    startY: midY + 40,
    head: [['Capability', 'Specification']],
    body: [
      ['Authentication', 'Google Sign-In + Any Email ID (Zoho Mail, Outlook, Custom Domain) with Email Verification'],
      ['Access Control', 'Authorized Email Allowlist + Admin-Only Full Visibility for Attendance & Syllabus'],
      ['Multi-Currency Billing', '10 Transaction Currencies (USD, EUR, GBP, TRY, JPY, AED, INR, CAD, AUD, SGD) with Live FX'],
      ['Reporting & Alerts', '1-Click Branded PDF & CSV Exports, Persistent Dark Mode & Real-Time Push Notifications'],
      ['Cloud Infrastructure', 'Vercel Edge Hosting + Firebase Firestore Real-Time Database'],
    ],
    margin: { left: 40, right: 40 },
    headStyles: { fillColor: [6, 95, 70], textColor: [255, 255, 255] },
    styles: { fontSize: 9.5, cellPadding: 7 },
  });

  doc.save('mavi-product-proposal.pdf');
}
