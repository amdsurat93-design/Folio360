import {jsPDF} from 'jspdf';
import autoTable from 'jspdf-autotable';
import {Account, ExportReportContext, TransactionEntry} from '../types/accounting';
import {
  buildLedgerRows,
  computeAllAccountSummaries,
  computeBalanceSheet,
  computeProfitAndLoss,
  computeTrialBalance,
} from './accounting';
import {formatDateShort, formatINR, makeFileTimestamp, sanitizeFileName} from './currency';

/**
 * jsPDF's built-in Helvetica font does not contain the Unicode ₹ (U+20B9) glyph,
 * so format amounts using clean ASCII "Rs. " with Indian digit grouping.
 */
function formatPdfAmount(paise: number): string {
  const formatted = formatINR(paise, {omitSymbol: true});
  if (formatted.startsWith('-')) {
    return `-Rs. ${formatted.slice(1)}`;
  }
  return `Rs. ${formatted}`;
}

function downloadPdfBlob(doc: jsPDF, filename: string): void {
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function createBasePdf(subtitle: string): {doc: jsPDF; startY: number} {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const timestamp = new Date().toLocaleString('en-IN');

  // Classic header bar matching folio360° Finacle header
  doc.setFillColor(30, 78, 121);
  doc.rect(0, 0, pageWidth, 20, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('folio360° — Accounts & Ledger Report', 12, 9.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(subtitle, 12, 15.5);

  doc.setFontSize(8);
  doc.text(`Generated: ${timestamp}`, pageWidth - 12, 9.5, {align: 'right'});
  doc.text('Currency: INR (Rs.)', pageWidth - 12, 15.5, {align: 'right'});

  doc.setTextColor(17, 24, 39);
  return {doc, startY: 26};
}

function applyPageFooters(doc: jsPDF): void {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('folio360° Offline Ledger Report', 12, pageHeight - 7);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 12, pageHeight - 7, {align: 'right'});
  }
}

const TABLE_STYLES = {
  theme: 'grid' as const,
  margin: {left: 12, right: 12, bottom: 14},
  styles: {
    font: 'helvetica',
    fontSize: 8.5,
    cellPadding: 2.2,
    textColor: [17, 24, 39] as [number, number, number],
    lineColor: [180, 192, 204] as [number, number, number],
    lineWidth: 0.2,
  },
  headStyles: {
    fillColor: [220, 228, 236] as [number, number, number],
    textColor: [16, 42, 67] as [number, number, number],
    fontStyle: 'bold' as const,
    lineColor: [143, 161, 179] as [number, number, number],
    lineWidth: 0.25,
  },
  alternateRowStyles: {
    fillColor: [247, 248, 250] as [number, number, number],
  },
};

export function exportReportPdf(
  context: ExportReportContext,
  accounts: Account[],
  transactions: TransactionEntry[]
): string {
  const stamp = makeFileTimestamp();

  if (context.type === 'all-accounts') {
    const summaries = computeAllAccountSummaries(accounts, transactions);
    const {doc, startY} = createBasePdf('Accounts Summary');

    let totalOpening = 0;
    let totalDebit = 0;
    let totalCredit = 0;
    let totalBalance = 0;

    const body = summaries.map((s) => {
      totalOpening += s.account.openingBalancePaise;
      totalDebit += s.totalDebitsPaise;
      totalCredit += s.totalCreditsPaise;
      totalBalance += s.currentBalancePaise;
      return [
        s.account.name,
        s.account.type,
        formatPdfAmount(s.account.openingBalancePaise),
        formatPdfAmount(s.totalDebitsPaise),
        formatPdfAmount(s.totalCreditsPaise),
        formatPdfAmount(s.currentBalancePaise),
      ];
    });

    autoTable(doc, {
      ...TABLE_STYLES,
      startY,
      head: [['Account Name', 'Category', 'Opening', 'Debit', 'Credit', 'Balance']],
      body: body.length > 0 ? body : [['No accounts found', '-', '-', '-', '-', '-']],
      foot:
        body.length > 0
          ? [[
              'Total',
              '',
              formatPdfAmount(totalOpening),
              formatPdfAmount(totalDebit),
              formatPdfAmount(totalCredit),
              formatPdfAmount(totalBalance),
            ]]
          : undefined,
      footStyles: {
        fillColor: [220, 228, 236],
        textColor: [16, 42, 67],
        fontStyle: 'bold',
      },
      columnStyles: {
        2: {halign: 'right'},
        3: {halign: 'right'},
        4: {halign: 'right'},
        5: {halign: 'right', fontStyle: 'bold'},
      },
    });

    applyPageFooters(doc);
    const filename = `folio360_Accounts_Summary_${stamp}.pdf`;
    downloadPdfBlob(doc, filename);
    return filename;
  }

  if (context.type === 'ledger') {
    const account = accounts.find((a) => a.id === context.accountId);
    if (!account) {
      throw new Error('Selected account not found.');
    }
    const rows = buildLedgerRows(account, transactions, 'oldest');
    const {doc, startY} = createBasePdf(`Account Ledger — ${account.name} (${account.type})`);

    let totalDebit = 0;
    let totalCredit = 0;
    const body = rows.map((r) => {
      if (r.kind === 'entry') {
        totalDebit += r.debitPaise;
        totalCredit += r.creditPaise;
      }
      return [
        formatDateShort(r.dateMillis),
        r.particular,
        r.debitPaise > 0 ? formatPdfAmount(r.debitPaise) : '',
        r.creditPaise > 0 ? formatPdfAmount(r.creditPaise) : '',
        formatPdfAmount(r.runningBalancePaise),
      ];
    });

    const closingBalance =
      rows.length > 0 ? rows[rows.length - 1].runningBalancePaise : account.openingBalancePaise;

    autoTable(doc, {
      ...TABLE_STYLES,
      startY,
      head: [['Date', 'Particular', 'Debit', 'Credit', 'Balance']],
      body: body.length > 0 ? body : [['-', 'No entries recorded', '', '', formatPdfAmount(closingBalance)]],
      foot: [['', 'Closing Totals', formatPdfAmount(totalDebit), formatPdfAmount(totalCredit), formatPdfAmount(closingBalance)]],
      footStyles: {
        fillColor: [220, 228, 236],
        textColor: [16, 42, 67],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: {cellWidth: 23},
        2: {halign: 'right', cellWidth: 30},
        3: {halign: 'right', cellWidth: 30},
        4: {halign: 'right', cellWidth: 32, fontStyle: 'bold'},
      },
    });

    applyPageFooters(doc);
    const filename = `folio360_Ledger_${sanitizeFileName(account.name)}_${stamp}.pdf`;
    downloadPdfBlob(doc, filename);
    return filename;
  }

  if (context.type === 'trial-balance') {
    const tb = computeTrialBalance(accounts, transactions);
    const {doc, startY} = createBasePdf(
      tb.isTallied
        ? 'Trial Balance'
        : `Trial Balance (Difference: ${formatPdfAmount(Math.abs(tb.differencePaise))})`
    );

    const body = tb.rows.map((r) => [
      r.account.name,
      r.account.type,
      r.debitColumnPaise > 0 ? formatPdfAmount(r.debitColumnPaise) : '',
      r.creditColumnPaise > 0 ? formatPdfAmount(r.creditColumnPaise) : '',
    ]);

    autoTable(doc, {
      ...TABLE_STYLES,
      startY,
      head: [['Account Name', 'Category', 'Debit Balance', 'Credit Balance']],
      body: body.length > 0 ? body : [['No accounts found', '-', '', '']],
      foot: [['Total', '', formatPdfAmount(tb.totalDebitPaise), formatPdfAmount(tb.totalCreditPaise)]],
      footStyles: {
        fillColor: [220, 228, 236],
        textColor: [16, 42, 67],
        fontStyle: 'bold',
      },
      columnStyles: {
        2: {halign: 'right', cellWidth: 38},
        3: {halign: 'right', cellWidth: 38},
      },
    });

    applyPageFooters(doc);
    const filename = `folio360_Trial_Balance_${stamp}.pdf`;
    downloadPdfBlob(doc, filename);
    return filename;
  }

  if (context.type === 'profit-loss') {
    const pl = computeProfitAndLoss(accounts, transactions);
    const {doc, startY} = createBasePdf('Profit & Loss A/c');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(16, 42, 67);
    doc.text('Income', 12, startY);

    autoTable(doc, {
      ...TABLE_STYLES,
      startY: startY + 2,
      head: [['Income Account', 'Amount']],
      body:
        pl.incomeRows.length > 0
          ? pl.incomeRows.map((r) => [r.account.name, formatPdfAmount(r.amountPaise)])
          : [['No income entries', formatPdfAmount(0)]],
      foot: [['Total Income', formatPdfAmount(pl.totalIncomePaise)]],
      footStyles: {
        fillColor: [220, 228, 236],
        textColor: [16, 42, 67],
        fontStyle: 'bold',
      },
      columnStyles: {1: {halign: 'right', cellWidth: 42}},
    });

    const afterIncomeY = (doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? startY + 30;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(16, 42, 67);
    doc.text('Expenses', 12, afterIncomeY + 8);

    autoTable(doc, {
      ...TABLE_STYLES,
      startY: afterIncomeY + 10,
      head: [['Expense Account', 'Amount']],
      body:
        pl.expenseRows.length > 0
          ? pl.expenseRows.map((r) => [r.account.name, formatPdfAmount(r.amountPaise)])
          : [['No expense entries', formatPdfAmount(0)]],
      foot: [['Total Expenses', formatPdfAmount(pl.totalExpensePaise)]],
      footStyles: {
        fillColor: [220, 228, 236],
        textColor: [16, 42, 67],
        fontStyle: 'bold',
      },
      columnStyles: {1: {halign: 'right', cellWidth: 42}},
    });

    const afterExpenseY = (doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? afterIncomeY + 35;
    autoTable(doc, {
      ...TABLE_STYLES,
      startY: afterExpenseY + 6,
      body: [[pl.netProfitPaise >= 0 ? 'Net Profit' : 'Net Loss', formatPdfAmount(Math.abs(pl.netProfitPaise))]],
      styles: {
        ...TABLE_STYLES.styles,
        fontStyle: 'bold',
        fontSize: 10,
        fillColor: [227, 236, 245],
      },
      columnStyles: {1: {halign: 'right', cellWidth: 42}},
    });

    applyPageFooters(doc);
    const filename = `folio360_Profit_Loss_${stamp}.pdf`;
    downloadPdfBlob(doc, filename);
    return filename;
  }

  // Balance Sheet
  const bs = computeBalanceSheet(accounts, transactions);
  const {doc, startY} = createBasePdf(
    bs.isTallied
      ? 'Balance Sheet'
      : `Balance Sheet (Difference: ${formatPdfAmount(Math.abs(bs.differencePaise))})`
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(16, 42, 67);
  doc.text('Assets', 12, startY);

  autoTable(doc, {
    ...TABLE_STYLES,
    startY: startY + 2,
    head: [['Asset Account', 'Amount']],
    body:
      bs.assetRows.length > 0
        ? bs.assetRows.map((r) => [r.account.name, formatPdfAmount(r.amountPaise)])
        : [['No asset accounts', formatPdfAmount(0)]],
    foot: [['Total Assets', formatPdfAmount(bs.totalAssetsPaise)]],
    footStyles: {
      fillColor: [220, 228, 236],
      textColor: [16, 42, 67],
      fontStyle: 'bold',
    },
    columnStyles: {1: {halign: 'right', cellWidth: 42}},
  });

  const afterAssetsY = (doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? startY + 30;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(16, 42, 67);
  doc.text('Liabilities & Equity', 12, afterAssetsY + 8);

  const liabBody = [
    ...bs.liabilityRows.map((r) => [r.account.name, formatPdfAmount(r.amountPaise)]),
    [bs.netProfitPaise >= 0 ? 'Add: Net Profit' : 'Less: Net Loss', formatPdfAmount(bs.netProfitPaise)],
  ];

  autoTable(doc, {
    ...TABLE_STYLES,
    startY: afterAssetsY + 10,
    head: [['Account / Equity', 'Amount']],
    body: liabBody,
    foot: [['Total Liabilities & Equity', formatPdfAmount(bs.totalLiabilitiesAndProfitPaise)]],
    footStyles: {
      fillColor: [220, 228, 236],
      textColor: [16, 42, 67],
      fontStyle: 'bold',
    },
    columnStyles: {1: {halign: 'right', cellWidth: 42}},
  });

  applyPageFooters(doc);
  const filename = `folio360_Balance_Sheet_${stamp}.pdf`;
  downloadPdfBlob(doc, filename);
  return filename;
}
