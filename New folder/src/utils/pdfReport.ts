import {
  AppLanguage,
  CustomerWithStats,
  LedgerSummary,
  Transaction,
  TransactionType,
} from '../types/ledger';
import { formatDateTime, formatDigits, formatTaka } from './formatters';
import { getDisplayBusinessName, getT } from './i18n';
import { isSafeImageDataUrl } from './image';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createHtml2CanvasConfig() {
  return {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    onclone: (clonedDoc: Document) => {
      // Strip Tailwind v4 stylesheets containing oklch()/color-mix() that html2canvas cannot parse,
      // while retaining Google Fonts links for accurate Bengali glyph shaping.
      const styles = clonedDoc.querySelectorAll('style, link[rel="stylesheet"]');
      styles.forEach((node) => {
        if (node.tagName === 'LINK') {
          const href = node.getAttribute('href') || '';
          if (href.includes('fonts.googleapis.com')) {
            return;
          }
        }
        node.remove();
      });
    },
  };
}

async function waitForFonts(): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if fonts.ready rejects
    }
  }
}

async function renderHtmlToPdf(htmlContent: string, filename: string): Promise<void> {
  await waitForFonts();

  const html2pdfModule = await import('html2pdf.js');
  const html2pdf =
    html2pdfModule.default ?? (html2pdfModule as unknown as typeof html2pdfModule.default);

  await html2pdf()
    .set({
      margin: [12, 12, 14, 12],
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: createHtml2CanvasConfig(),
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    })
    .from(htmlContent)
    .save();
}

async function renderHtmlToPdfBlob(htmlContent: string, filename: string): Promise<Blob> {
  await waitForFonts();

  const html2pdfModule = await import('html2pdf.js');
  const html2pdf =
    html2pdfModule.default ?? (html2pdfModule as unknown as typeof html2pdfModule.default);

  const rawBlob = (await html2pdf()
    .set({
      margin: [12, 12, 14, 12],
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: createHtml2CanvasConfig(),
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    })
    .from(htmlContent)
    .outputPdf('blob')) as Blob;

  return rawBlob instanceof Blob
    ? new Blob([rawBlob], { type: 'application/pdf' })
    : new Blob([rawBlob], { type: 'application/pdf' });
}

async function renderHtmlToJpg(htmlContent: string, filename: string): Promise<void> {
  await waitForFonts();

  const html2pdfModule = await import('html2pdf.js');
  const html2pdf =
    html2pdfModule.default ?? (html2pdfModule as unknown as typeof html2pdfModule.default);

  const paddedHtml = `<div style="background:#ffffff;padding:24px;">${htmlContent}</div>`;

  const dataUrl = (await html2pdf()
    .set({
      margin: [0, 0, 0, 0],
      filename,
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: createHtml2CanvasConfig(),
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    })
    .from(paddedHtml)
    .outputImg('datauristring')) as string;

  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image')) {
    throw new Error('Failed to generate JPG image data');
  }

  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function buildBusinessMetaHtml(businessPhone?: string, businessAddress?: string): string {
  const cleanPhone = (businessPhone || '').trim();
  const cleanAddr = (businessAddress || '').trim();
  if (!cleanPhone && !cleanAddr) return '';
  return `
    <div style="margin-top:4px;font-size:12px;color:#334155;line-height:1.45;">
      ${cleanPhone ? `<div style="font-weight:600;">${escapeHtml(cleanPhone)}</div>` : ''}
      ${cleanAddr ? `<div style="color:#475569;">${escapeHtml(cleanAddr)}</div>` : ''}
    </div>
  `;
}

function buildAllCustomersReportHtml(params: {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customers: CustomerWithStats[];
  summary: LedgerSummary;
  lang?: AppLanguage;
}): string {
  const {
    businessName,
    businessPhone = '',
    businessAddress = '',
    customers,
    summary,
    lang = 'bn',
  } = params;
  const t = getT(lang).pdf;
  const displayBiz = getDisplayBusinessName(businessName, lang);
  const nowLabel = formatDateTime(new Date().toISOString(), lang);

  const isDefaultName =
    !businessName.trim() ||
    businessName.trim() === 'হিসাব খাতা' ||
    businessName.trim() === 'Hisab Khata';

  const reportTitle = isDefaultName
    ? t.allReportTitleDefault
    : t.allReportTitleWithName(escapeHtml(displayBiz));

  const netLabel =
    summary.netBalance > 0
      ? t.netDue
      : summary.netBalance < 0
      ? t.netAdvance
      : t.netSettled;

  const netColor =
    summary.netBalance > 0 ? '#dc2626' : summary.netBalance < 0 ? '#15803d' : '#0f172a';

  const rowsHtml =
    customers.length === 0
      ? `<tr>
          <td colspan="6" style="padding:20px;text-align:center;color:#64748b;border:1px solid #e2e8f0;font-size:13px;">
            ${escapeHtml(t.noCustomers)}
          </td>
        </tr>`
      : customers
          .map((c, idx) => {
            const balColor =
              c.balance > 0 ? '#dc2626' : c.balance < 0 ? '#15803d' : '#334155';
            const balText =
              c.balance > 0
                ? formatTaka(c.balance, { lang })
                : c.balance < 0
                ? `${formatTaka(Math.abs(c.balance), { lang })} (${t.advanceSuffix})`
                : formatTaka(0, { lang });

            return `
              <tr style="break-inside:avoid;background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding:9px 10px;border:1px solid #e2e8f0;text-align:center;color:#475569;font-size:12px;">
                  ${formatDigits(idx + 1, lang)}
                </td>
                <td style="padding:9px 10px;border:1px solid #e2e8f0;color:#0f172a;font-weight:600;font-size:13px;">
                  ${escapeHtml(c.name)}
                </td>
                <td style="padding:9px 10px;border:1px solid #e2e8f0;color:#334155;font-size:12px;">
                  ${escapeHtml(c.phone || '—')}
                </td>
                <td style="padding:9px 10px;border:1px solid #e2e8f0;text-align:right;color:#dc2626;font-weight:600;font-size:13px;">
                  ${escapeHtml(formatTaka(c.totalDue, { lang }))}
                </td>
                <td style="padding:9px 10px;border:1px solid #e2e8f0;text-align:right;color:#15803d;font-weight:600;font-size:13px;">
                  ${escapeHtml(formatTaka(c.totalPaid, { lang }))}
                </td>
                <td style="padding:9px 10px;border:1px solid #e2e8f0;text-align:right;color:${balColor};font-weight:700;font-size:13px;">
                  ${escapeHtml(balText)}
                </td>
              </tr>
            `;
          })
          .join('');

  return `
    <div style="font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif;color:#0f172a;background:#ffffff;padding:8px 4px;line-height:1.5;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:14px;margin-bottom:18px;">
        <div>
          <h1 style="margin:0;font-size:22px;font-weight:700;color:#0f172a;">${reportTitle}</h1>
          ${buildBusinessMetaHtml(businessPhone, businessAddress)}
          <p style="margin:4px 0 0 0;font-size:12px;color:#475569;">${escapeHtml(t.allReportSubtitle)}</p>
        </div>
        <div style="text-align:right;font-size:12px;color:#334155;">
          <div>${escapeHtml(t.reportDateLabel)}</div>
          <div style="font-weight:700;font-size:13px;color:#0f172a;margin-top:2px;">${escapeHtml(nowLabel)}</div>
          <div style="margin-top:2px;">${t.totalCustomersLabel(formatDigits(summary.customerCount, lang))}</div>
        </div>
      </div>

      <table style="width:100%;border-collapse:separate;border-spacing:10px 0;margin:0 -10px 20px -10px;">
        <tr>
          <td style="width:33.33%;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px 14px;">
            <div style="font-size:11px;color:#991b1b;font-weight:600;">${escapeHtml(t.cardDue)}</div>
            <div style="font-size:18px;font-weight:700;color:#dc2626;margin-top:4px;">${escapeHtml(formatTaka(summary.totalDue, { lang }))}</div>
          </td>
          <td style="width:33.33%;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:12px 14px;">
            <div style="font-size:11px;color:#166534;font-weight:600;">${escapeHtml(t.cardPaid)}</div>
            <div style="font-size:18px;font-weight:700;color:#15803d;margin-top:4px;">${escapeHtml(formatTaka(summary.totalPaid, { lang }))}</div>
          </td>
          <td style="width:33.33%;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:12px 14px;">
            <div style="font-size:11px;color:#334155;font-weight:600;">${escapeHtml(t.cardBalance(netLabel))}</div>
            <div style="font-size:18px;font-weight:700;color:${netColor};margin-top:4px;">${escapeHtml(formatTaka(Math.abs(summary.netBalance), { lang }))}</div>
          </td>
        </tr>
      </table>

      <table style="width:100%;border-collapse:collapse;margin-bottom:18px;">
        <thead>
          <tr style="background:#0f172a;color:#ffffff;">
            <th style="padding:10px;border:1px solid #0f172a;text-align:center;font-size:12px;width:44px;">${escapeHtml(t.thNo)}</th>
            <th style="padding:10px;border:1px solid #0f172a;text-align:left;font-size:12px;">${escapeHtml(t.thName)}</th>
            <th style="padding:10px;border:1px solid #0f172a;text-align:left;font-size:12px;">${escapeHtml(t.thPhone)}</th>
            <th style="padding:10px;border:1px solid #0f172a;text-align:right;font-size:12px;">${escapeHtml(t.thTotalDue)}</th>
            <th style="padding:10px;border:1px solid #0f172a;text-align:right;font-size:12px;">${escapeHtml(t.thTotalPaid)}</th>
            <th style="padding:10px;border:1px solid #0f172a;text-align:right;font-size:12px;">${escapeHtml(t.thBalance)}</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
        <tfoot>
          <tr style="background:#f1f5f9;font-weight:700;">
            <td colspan="3" style="padding:10px;border:1px solid #cbd5e1;text-align:right;font-size:13px;color:#0f172a;">
              ${escapeHtml(t.grandTotal)}
            </td>
            <td style="padding:10px;border:1px solid #cbd5e1;text-align:right;font-size:13px;color:#dc2626;">
              ${escapeHtml(formatTaka(summary.totalDue, { lang }))}
            </td>
            <td style="padding:10px;border:1px solid #cbd5e1;text-align:right;font-size:13px;color:#15803d;">
              ${escapeHtml(formatTaka(summary.totalPaid, { lang }))}
            </td>
            <td style="padding:10px;border:1px solid #cbd5e1;text-align:right;font-size:13px;color:${netColor};">
              ${escapeHtml(formatTaka(summary.netBalance, { lang }))}
            </td>
          </tr>
        </tfoot>
      </table>

      <div style="border-top:1px solid #e2e8f0;padding-top:10px;font-size:12px;color:#334155;display:flex;justify-content:space-between;">
        <span>${escapeHtml(t.preparedBy)}</span>
        <span style="font-weight:700;color:#0f172a;">${escapeHtml(nowLabel)}</span>
      </div>
    </div>
  `;
}

function buildCustomerStatementHtml(params: {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customer: CustomerWithStats;
  transactions: Transaction[];
  lang?: AppLanguage;
}): string {
  const {
    businessName,
    businessPhone = '',
    businessAddress = '',
    customer,
    transactions,
    lang = 'bn',
  } = params;
  const t = getT(lang);
  const pdfT = t.pdf;
  const displayBiz = getDisplayBusinessName(businessName, lang);
  const nowLabel = formatDateTime(new Date().toISOString(), lang);

  const balColor =
    customer.balance > 0 ? '#dc2626' : customer.balance < 0 ? '#15803d' : '#0f172a';
  const balTitle =
    customer.balance < 0 ? t.customerDetail.totalAdvanceTitle : t.customerDetail.totalDueTitle;

  const hasPhoto = isSafeImageDataUrl(customer.photo);
  const avatarHtml = hasPhoto
    ? `<img src="${customer.photo}" alt="" style="width:60px;height:60px;border-radius:12px;object-fit:cover;border:1.5px solid #cbd5e1;display:block;" />`
    : `<div style="width:60px;height:60px;border-radius:12px;background:#0f172a;color:#ffffff;font-size:22px;font-weight:700;display:flex;align-items:center;justify-content:center;">${escapeHtml(
        customer.name.trim().slice(0, 1) || '?'
      )}</div>`;

  const txRowsHtml =
    transactions.length === 0
      ? `<tr>
          <td colspan="4" style="padding:18px;text-align:center;color:#64748b;border:1px solid #e2e8f0;font-size:13px;">
            ${escapeHtml(pdfT.noTx)}
          </td>
        </tr>`
      : transactions
          .map((tx, idx) => {
            const isDue = tx.type === 'due';
            return `
              <tr style="break-inside:avoid;background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding:8px 10px;border:1px solid #e2e8f0;font-size:12px;font-weight:700;color:#0f172a;">
                  ${escapeHtml(formatDateTime(tx.createdAt, lang))}
                </td>
                <td style="padding:8px 10px;border:1px solid #e2e8f0;font-size:12px;font-weight:600;color:${isDue ? '#dc2626' : '#15803d'};">
                  ${escapeHtml(isDue ? pdfT.txDue : pdfT.txPayment)}
                </td>
                <td style="padding:8px 10px;border:1px solid #e2e8f0;font-size:12px;color:#334155;">
                  ${escapeHtml(tx.note || '—')}
                </td>
                <td style="padding:8px 10px;border:1px solid #e2e8f0;text-align:right;font-size:13px;font-weight:700;color:${isDue ? '#dc2626' : '#15803d'};">
                  ${isDue ? '+' : '-'} ${escapeHtml(formatTaka(tx.amount, { lang }))}
                </td>
              </tr>
            `;
          })
          .join('');

  return `
    <div style="font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif;color:#0f172a;background:#ffffff;max-width:680px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:14px;overflow:hidden;line-height:1.45;">
      <!-- Top Memo Header: Left Business Info, Right Customer Details & Photo -->
      <div style="padding:20px 22px;background:#f8fafc;border-bottom:2px solid #0f172a;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="vertical-align:top;padding-right:16px;">
              <div style="font-size:24px;font-weight:700;color:#0f172a;line-height:1.2;">
                ${escapeHtml(displayBiz)}
              </div>
              ${buildBusinessMetaHtml(businessPhone, businessAddress)}
              <div style="display:inline-block;margin-top:8px;padding:3px 10px;border-radius:6px;font-size:12px;font-weight:700;background:#e2e8f0;color:#0f172a;">
                ${escapeHtml(pdfT.statementTitle)}
              </div>
              <div style="margin-top:7px;font-size:12px;font-weight:600;color:#475569;">
                ${escapeHtml(pdfT.dateLabel)} <strong style="color:#0f172a;">${escapeHtml(nowLabel)}</strong>
              </div>
            </td>

            <td style="vertical-align:top;text-align:right;">
              <div style="display:inline-flex;align-items:center;justify-content:flex-end;gap:12px;">
                <div style="text-align:right;">
                  <div style="font-size:11px;font-weight:600;color:#64748b;">
                    ${escapeHtml(pdfT.receiptCustomerLabel)}
                  </div>
                  <div style="font-size:16px;font-weight:700;color:#0f172a;margin-top:1px;">
                    ${escapeHtml(customer.name)}
                  </div>
                  <div style="font-size:13px;font-weight:600;color:#334155;margin-top:2px;">
                    ${escapeHtml(customer.phone || '—')}
                  </div>
                  ${
                    customer.address
                      ? `<div style="font-size:11px;color:#64748b;margin-top:2px;max-width:210px;">${escapeHtml(
                          customer.address
                        )}</div>`
                      : ''
                  }
                </div>
                <div style="flex-shrink:0;">
                  ${avatarHtml}
                </div>
              </div>
            </td>
          </tr>
        </table>
      </div>

      <!-- Summary & Transactions Section -->
      <div style="padding:18px 22px;">
        <table style="width:100%;border-collapse:separate;border-spacing:8px 0;margin:0 -8px 16px -8px;">
          <tr>
            <td style="width:33.33%;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:10px 12px;">
              <div style="font-size:11px;color:#991b1b;font-weight:600;">${escapeHtml(pdfT.thTotalDue)}</div>
              <div style="font-size:15px;font-weight:700;color:#dc2626;margin-top:2px;">${escapeHtml(
                formatTaka(customer.totalDue, { lang })
              )}</div>
            </td>
            <td style="width:33.33%;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:10px 12px;">
              <div style="font-size:11px;color:#166534;font-weight:600;">${escapeHtml(pdfT.thTotalPaid)}</div>
              <div style="font-size:15px;font-weight:700;color:#15803d;margin-top:2px;">${escapeHtml(
                formatTaka(customer.totalPaid, { lang })
              )}</div>
            </td>
            <td style="width:33.33%;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;">
              <div style="font-size:11px;color:#334155;font-weight:600;">${escapeHtml(balTitle)}</div>
              <div style="font-size:15px;font-weight:700;color:${balColor};margin-top:2px;">${escapeHtml(
                formatTaka(Math.abs(customer.balance), { lang })
              )}</div>
            </td>
          </tr>
        </table>

        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr style="background:#0f172a;color:#ffffff;">
              <th style="padding:9px 10px;border:1px solid #0f172a;text-align:left;font-size:12px;">${escapeHtml(pdfT.thDateTime)}</th>
              <th style="padding:9px 10px;border:1px solid #0f172a;text-align:left;font-size:12px;">${escapeHtml(pdfT.thType)}</th>
              <th style="padding:9px 10px;border:1px solid #0f172a;text-align:left;font-size:12px;">${escapeHtml(pdfT.thNote)}</th>
              <th style="padding:9px 10px;border:1px solid #0f172a;text-align:right;font-size:12px;">${escapeHtml(pdfT.thAmount)}</th>
            </tr>
          </thead>
          <tbody>
            ${txRowsHtml}
          </tbody>
          <tfoot>
            <tr style="background:#f1f5f9;font-weight:700;">
              <td colspan="3" style="padding:10px;border:1px solid #cbd5e1;text-align:right;font-size:13px;color:#0f172a;">
                ${escapeHtml(balTitle)}:
              </td>
              <td style="padding:10px;border:1px solid #cbd5e1;text-align:right;font-size:15px;color:${balColor};">
                ${escapeHtml(formatTaka(Math.abs(customer.balance), { lang }))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div style="border-top:1px solid #e2e8f0;padding:10px 22px;font-size:11px;color:#64748b;display:flex;justify-content:space-between;align-items:center;background:#f8fafc;">
        <span>${escapeHtml(pdfT.receiptFooter)}</span>
        <span style="font-weight:600;color:#334155;">${escapeHtml(nowLabel)}</span>
      </div>
    </div>
  `;
}

export async function exportAllCustomersPdf(params: {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customers: CustomerWithStats[];
  summary: LedgerSummary;
  lang?: AppLanguage;
}): Promise<void> {
  const html = buildAllCustomersReportHtml(params);
  const datePart = new Date().toISOString().slice(0, 10);
  await renderHtmlToPdf(html, `hisab-khata-report-${datePart}.pdf`);
}

export async function generateAllCustomersPdfBlob(params: {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customers: CustomerWithStats[];
  summary: LedgerSummary;
  lang?: AppLanguage;
}): Promise<{ blob: Blob; fileName: string }> {
  const html = buildAllCustomersReportHtml(params);
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10);
  const timePart = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  const fileName = `hisab-khata-report-${datePart}-${timePart}.pdf`;
  const blob = await renderHtmlToPdfBlob(html, fileName);
  return { blob, fileName };
}

export async function exportAllCustomersJpg(params: {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customers: CustomerWithStats[];
  summary: LedgerSummary;
  lang?: AppLanguage;
}): Promise<void> {
  const html = buildAllCustomersReportHtml(params);
  const datePart = new Date().toISOString().slice(0, 10);
  await renderHtmlToJpg(html, `hisab-khata-report-${datePart}.jpg`);
}

export async function exportCustomerStatementPdf(params: {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customer: CustomerWithStats;
  transactions: Transaction[];
  lang?: AppLanguage;
}): Promise<void> {
  const html = buildCustomerStatementHtml(params);
  const safeSlug = params.customer.name.trim().replace(/\s+/g, '-').slice(0, 30) || 'customer';
  const datePart = new Date().toISOString().slice(0, 10);
  await renderHtmlToPdf(html, `hisab-${safeSlug}-${datePart}.pdf`);
}

export async function exportCustomerStatementJpg(params: {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customer: CustomerWithStats;
  transactions: Transaction[];
  lang?: AppLanguage;
}): Promise<void> {
  const html = buildCustomerStatementHtml(params);
  const safeSlug = params.customer.name.trim().replace(/\s+/g, '-').slice(0, 30) || 'customer';
  const datePart = new Date().toISOString().slice(0, 10);
  await renderHtmlToJpg(html, `hisab-${safeSlug}-${datePart}.jpg`);
}

export async function exportTransactionReceiptJpg(params: {
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  customerPhoto?: string;
  previousBalance?: number;
  type: TransactionType;
  amount: number;
  newBalance: number;
  note: string;
  lang?: AppLanguage;
}): Promise<void> {
  const {
    businessName,
    businessPhone = '',
    businessAddress = '',
    customerName,
    customerPhone = '',
    customerAddress = '',
    customerPhoto,
    previousBalance,
    type,
    amount,
    newBalance,
    note,
    lang = 'bn',
  } = params;
  const t = getT(lang).pdf;
  const displayBiz = getDisplayBusinessName(businessName, lang);
  const nowLabel = formatDateTime(new Date().toISOString(), lang);
  const isDue = type === 'due';

  const resolvedPrevBalance =
    typeof previousBalance === 'number'
      ? previousBalance
      : isDue
      ? newBalance - amount
      : newBalance + amount;

  const prevStatus =
    resolvedPrevBalance > 0
      ? t.receiptStatusDue
      : resolvedPrevBalance < 0
      ? t.receiptStatusAdvance
      : t.receiptStatusSettled;

  const balColor = newBalance > 0 ? '#dc2626' : newBalance < 0 ? '#15803d' : '#0f172a';
  const balLabel =
    newBalance > 0
      ? t.receiptStatusDue
      : newBalance < 0
      ? t.receiptStatusAdvance
      : t.receiptStatusSettled;

  const hasPhoto = isSafeImageDataUrl(customerPhoto);
  const avatarHtml = hasPhoto
    ? `<img src="${customerPhoto}" alt="" style="width:60px;height:60px;border-radius:12px;object-fit:cover;border:1.5px solid #cbd5e1;display:block;" />`
    : `<div style="width:60px;height:60px;border-radius:12px;background:#0f172a;color:#ffffff;font-size:22px;font-weight:700;display:flex;align-items:center;justify-content:center;">${escapeHtml(
        customerName.trim().slice(0, 1) || '?'
      )}</div>`;

  const html = `
    <div style="font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif;color:#0f172a;background:#ffffff;max-width:620px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:14px;overflow:hidden;line-height:1.45;">
      <!-- Top Memo Header: Left Large Business Name, Right Customer Name + Phone + Photo -->
      <div style="padding:20px 22px;background:#f8fafc;border-bottom:2px solid #0f172a;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="vertical-align:top;padding-right:16px;">
              <div style="font-size:24px;font-weight:700;color:#0f172a;line-height:1.2;">
                ${escapeHtml(displayBiz)}
              </div>
              ${buildBusinessMetaHtml(businessPhone, businessAddress)}
              <div style="display:inline-block;margin-top:8px;padding:3px 10px;border-radius:6px;font-size:12px;font-weight:700;background:${
                isDue ? '#fee2e2' : '#dcfce7'
              };color:${isDue ? '#b91c1c' : '#15803d'};border:1px solid ${
                isDue ? '#fecaca' : '#bbf7d0'
              };">
                ${escapeHtml(isDue ? t.receiptDueSubtitle : t.receiptPaymentSubtitle)}
              </div>
              <div style="margin-top:7px;font-size:12px;font-weight:600;color:#475569;">
                ${escapeHtml(t.dateLabel)} <strong style="color:#0f172a;">${escapeHtml(nowLabel)}</strong>
              </div>
            </td>

            <td style="vertical-align:top;text-align:right;">
              <div style="display:inline-flex;align-items:center;justify-content:flex-end;gap:12px;">
                <div style="text-align:right;">
                  <div style="font-size:11px;font-weight:600;color:#64748b;">
                    ${escapeHtml(t.receiptCustomerLabel)}
                  </div>
                  <div style="font-size:16px;font-weight:700;color:#0f172a;margin-top:1px;">
                    ${escapeHtml(customerName)}
                  </div>
                  <div style="font-size:13px;font-weight:600;color:#334155;margin-top:2px;">
                    ${escapeHtml(customerPhone || '—')}
                  </div>
                  ${
                    customerAddress.trim()
                      ? `<div style="font-size:11px;color:#64748b;margin-top:2px;max-width:200px;">${escapeHtml(
                          customerAddress.trim()
                        )}</div>`
                      : ''
                  }
                </div>
                <div style="flex-shrink:0;">
                  ${avatarHtml}
                </div>
              </div>
            </td>
          </tr>
        </table>
      </div>

      <!-- Ledger Calculation Section Below Header -->
      <div style="padding:18px 22px;">
        <table style="width:100%;border-collapse:collapse;">
          <thead>
            <tr style="background:#0f172a;color:#ffffff;">
              <th style="padding:10px 12px;border:1px solid #0f172a;text-align:left;font-size:13px;font-weight:700;">
                ${escapeHtml(t.receiptDescriptionCol)}
              </th>
              <th style="padding:10px 12px;border:1px solid #0f172a;text-align:right;font-size:13px;font-weight:700;width:165px;">
                ${escapeHtml(t.receiptAmountCol)}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr style="background:#ffffff;">
              <td style="padding:11px 12px;border:1px solid #e2e8f0;font-size:13px;color:#334155;">
                <span>${escapeHtml(t.receiptPreviousBalance)}</span>
                <span style="font-size:11px;color:#64748b;margin-left:6px;">(${escapeHtml(prevStatus)})</span>
              </td>
              <td style="padding:11px 12px;border:1px solid #e2e8f0;text-align:right;font-size:14px;font-weight:600;color:#334155;">
                ${escapeHtml(formatTaka(Math.abs(resolvedPrevBalance), { lang }))}
              </td>
            </tr>
            <tr style="background:#f8fafc;">
              <td style="padding:11px 12px;border:1px solid #e2e8f0;font-size:13px;font-weight:600;color:${
                isDue ? '#b91c1c' : '#15803d'
              };">
                <div>${escapeHtml(isDue ? t.receiptGivenDue : t.receiptReceivedPayment)}</div>
                ${
                  note.trim()
                    ? `<div style="margin-top:3px;font-size:12px;font-weight:400;color:#475569;">${escapeHtml(
                        t.receiptNoteLabel
                      )} <strong>${escapeHtml(note.trim())}</strong></div>`
                    : ''
                }
              </td>
              <td style="padding:11px 12px;border:1px solid #e2e8f0;text-align:right;font-size:16px;font-weight:700;color:${
                isDue ? '#dc2626' : '#15803d'
              };">
                ${isDue ? '+' : '-'} ${escapeHtml(formatTaka(amount, { lang }))}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr style="background:${
              newBalance > 0 ? '#fef2f2' : newBalance < 0 ? '#f0fdf4' : '#f1f5f9'
            };">
              <td style="padding:13px 12px;border:1px solid #cbd5e1;font-size:15px;font-weight:700;color:#0f172a;">
                ${escapeHtml(t.receiptTotalBalance)}
                <span style="font-size:12px;font-weight:600;color:${balColor};margin-left:6px;">(${escapeHtml(
                  balLabel
                )})</span>
              </td>
              <td style="padding:13px 12px;border:1px solid #cbd5e1;text-align:right;font-size:19px;font-weight:700;color:${balColor};">
                ${escapeHtml(formatTaka(Math.abs(newBalance), { lang }))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div style="border-top:1px solid #e2e8f0;padding:10px 22px;font-size:11px;color:#64748b;display:flex;justify-content:space-between;align-items:center;background:#f8fafc;">
        <span>${escapeHtml(t.receiptFooter)}</span>
        <span style="font-weight:600;color:#334155;">${escapeHtml(nowLabel)}</span>
      </div>
    </div>
  `;

  const safeSlug = customerName.trim().replace(/\s+/g, '-').slice(0, 30) || 'customer';
  const datePart = new Date().toISOString().slice(0, 10);
  await renderHtmlToJpg(html, `hisab-memo-${safeSlug}-${datePart}.jpg`);
}
