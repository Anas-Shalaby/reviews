import ExcelJS from 'exceljs';
import { NextResponse } from 'next/server';
import { getDb, queryAll } from '@/lib/db';
import { errorResponse, intParam, requireUser } from '@/lib/api';
import { computeReportSummary, parseTags } from '@/lib/analytics';
import { endOfDay, resolveRange, startOfDay, tzParts } from '@/lib/dates';
import { getDictionary } from '@/lib/i18n';
import type { Locale, ServiceKey, TagKey } from '@/lib/types';

export const dynamic = 'force-dynamic';

const EMERALD = 'FF087A55';
const DEEP = 'FF052A20';
const SOFT = 'FFE9F5EF';
const ZEBRA = 'FFF5F9F7';
const LINE = 'FFDFE9E3';
const INK = 'FF10231C';

const FONT = 'Arial';

function localDateTime(iso: string): string {
  const d = new Date(iso);
  const p = tzParts(d);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${p.y}-${pad(p.m)}-${pad(p.d)} ${pad(p.h)}:${pad(p.mi)}`;
}

function csvEscape(value: unknown): string {
  const s = value == null ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows: unknown[][]): string {
  return '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
}

export async function GET(req: Request) {
  try {
    await requireUser();
    const sp = new URL(req.url).searchParams;
    const format = sp.get('format') === 'csv' ? 'csv' : 'xlsx';
    const typeRaw = sp.get('type');
    const type = typeRaw === 'detailed' || typeRaw === 'branches' ? typeRaw : 'summary';
    const locale: Locale = sp.get('locale') === 'en' ? 'en' : 'ar';
    const rtl = locale === 'ar';
    const dict = getDictionary(locale);

    const range = resolveRange('custom', sp.get('from'), sp.get('to'));
    const branchId = intParam(sp.get('branchId'));
    const db = await getDb();
    const summary = await computeReportSummary(db, { from: range.from, to: range.to, branchId });
    const branchLabel = summary.branch ? (rtl ? summary.branch.nameAr : summary.branch.nameEn) : dict.common.allBranches;
    const periodLabel = `${summary.range.from} → ${summary.range.to}`;
    const generated = localDateTime(summary.generatedAt);

    // All records for detailed exports
    const detailRows =
      type === 'detailed'
        ? (
            await queryAll<{
              id: number;
              overall: number;
              speed: number;
              staff: number;
              availability: number;
              cleanliness: number;
              comment: string | null;
              tags: string;
              status: keyof typeof dict.feedback.statusLabels;
              createdAt: string;
              nameAr: string;
              nameEn: string;
              code: string;
            }>(
              db,
                `SELECT f.id, f.overall, f.speed, f.staff, f.availability, f.cleanliness, f.comment, f.tags, f.status, f.created_at AS createdAt,
                        b.name_ar AS nameAr, b.name_en AS nameEn, b.code AS code
                 FROM feedback f JOIN branches b ON b.id = f.branch_id
                 WHERE f.created_at >= ? AND f.created_at <= ? ${branchId ? 'AND f.branch_id = ?' : ''}
                 ORDER BY f.created_at DESC`,
              [
                startOfDay(summary.range.from).toISOString(),
                endOfDay(summary.range.to).toISOString(),
                ...(branchId ? [branchId] : []),
              ],
            )
          ).map((r) => ({
            ...r,
            branch: rtl ? r.nameAr : r.nameEn,
            tagsLabel: parseTags(r.tags)
              .map((t) => dict.tags[t as TagKey] ?? t)
              .join(rtl ? '، ' : ', '),
            statusLabel: dict.feedback.statusLabels[r.status] ?? r.status,
            when: localDateTime(r.createdAt),
          }))
        : [];

    const kpiRows: [string, string, string][] = [
      [dict.reports.totalResponses, String(summary.totals.total), String(summary.totals.prevTotal)],
      [dict.reports.avgSatisfaction, summary.totals.avg != null ? `${summary.totals.avg} / 5` : '—', summary.totals.prevAvg != null ? `${summary.totals.prevAvg} / 5` : '—'],
      [dict.reports.positiveRatio, `${summary.totals.positive}%`, ''],
      [dict.reports.negativeRatio, `${summary.totals.negative}%`, ''],
    ];

    // ------------------------------------------------------------------ CSV
    if (format === 'csv') {
      const rows: unknown[][] = [];
      if (type === 'detailed') {
        rows.push([
          'ID',
          dict.common.date,
          dict.common.branch,
          dict.feedback.overallRating,
          dict.services.speedShort,
          dict.services.staffShort,
          dict.services.availabilityShort,
          dict.services.cleanlinessShort,
          dict.feedback.commentLabel,
          dict.feedback.tagsLabel,
          dict.common.status,
        ]);
        for (const r of detailRows) {
          rows.push([r.id, r.when, r.branch, r.overall, r.speed, r.staff, r.availability, r.cleanliness, r.comment ?? '', r.tagsLabel, r.statusLabel]);
        }
      } else {
        rows.push([dict.reports.reportTitle, `${periodLabel}`, branchLabel]);
        rows.push([dict.reports.generatedAt, generated, '']);
        rows.push([]);
        rows.push([dict.reports.sectionSummary, dict.reports.count, dict.reports.vsPrev]);
        for (const k of kpiRows) rows.push(k);
        rows.push([]);
        rows.push([dict.reports.sectionServices, '', dict.reports.avgSatisfaction]);
        for (const s of summary.services) rows.push([dict.services[s.key as ServiceKey], s.avg != null ? s.avg.toFixed(2) : '—', '']);
        rows.push([]);
        rows.push([dict.reports.sectionDistribution, dict.reports.count, dict.reports.share]);
        for (const d of summary.distribution) rows.push([`${d.rating} ★`, d.count, `${d.pct}%`]);
        rows.push([]);
        rows.push([dict.reports.sectionBranches, dict.reports.count, dict.reports.avgSatisfaction, dict.reports.positiveRatio, dict.reports.negativeRatio]);
        for (const b of summary.branches) {
          rows.push([rtl ? b.nameAr : b.nameEn, b.count, b.avg != null ? b.avg.toFixed(2) : '—', b.positive != null ? `${b.positive}%` : '—', b.negative != null ? `${b.negative}%` : '—']);
        }
        rows.push([]);
        rows.push([dict.reports.topTags, dict.reports.count, '']);
        for (const t of summary.tags) rows.push([dict.tags[t.tag as TagKey] ?? t.tag, t.count, '']);
      }
      const csv = toCsv(rows);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="hmr-report-${type}-${summary.range.from}_${summary.range.to}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    // ----------------------------------------------------------------- XLSX
    const wb = new ExcelJS.Workbook();
    wb.creator = 'HMR Customer Experience Platform';
    wb.created = new Date();

    const thin = { style: 'thin' as const, color: { argb: LINE } };

    const styleTitle = (ws: ExcelJS.Worksheet, cols: number, title: string, subtitle: string) => {
      ws.mergeCells(1, 1, 1, cols);
      const t = ws.getCell(1, 1);
      t.value = title;
      t.font = { name: FONT, size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DEEP } };
      t.alignment = { vertical: 'middle', horizontal: rtl ? 'right' : 'left', indent: 1 };
      ws.getRow(1).height = 36;

      ws.mergeCells(2, 1, 2, cols);
      const s = ws.getCell(2, 1);
      s.value = subtitle;
      s.font = { name: FONT, size: 10, color: { argb: 'FFE2C47F' } };
      s.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A4F3A' } };
      s.alignment = { vertical: 'middle', horizontal: rtl ? 'right' : 'left', indent: 1 };
      ws.getRow(2).height = 22;
    };

    const styleHeader = (ws: ExcelJS.Worksheet, rowNumber: number, cols: number) => {
      const row = ws.getRow(rowNumber);
      row.height = 24;
      for (let c = 1; c <= cols; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EMERALD } };
        cell.alignment = { vertical: 'middle', horizontal: rtl ? 'right' : 'left', wrapText: true, indent: 1 };
        cell.border = { top: thin, bottom: thin, left: thin, right: thin };
      }
    };

    const styleDataRow = (ws: ExcelJS.Worksheet, rowNumber: number, cols: number, stripe: boolean, wrapCols: number[] = []) => {
      const row = ws.getRow(rowNumber);
      row.height = 20;
      for (let c = 1; c <= cols; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 10.5, color: { argb: INK } };
        cell.alignment = { vertical: 'middle', horizontal: rtl ? 'right' : 'left', wrapText: wrapCols.includes(c), indent: 1 };
        cell.border = { top: thin, bottom: thin, left: thin, right: thin };
        if (stripe) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
      }
    };

    const styleSection = (ws: ExcelJS.Worksheet, rowNumber: number, cols: number, text: string) => {
      ws.mergeCells(rowNumber, 1, rowNumber, cols);
      const cell = ws.getCell(rowNumber, 1);
      cell.value = text;
      cell.font = { name: FONT, size: 11.5, bold: true, color: { argb: DEEP } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } };
      cell.alignment = { vertical: 'middle', horizontal: rtl ? 'right' : 'left', indent: 1 };
      ws.getRow(rowNumber).height = 24;
    };

    const sheetViews = (ySplit: number): Partial<ExcelJS.WorksheetView>[] => [
      { rightToLeft: rtl, state: ySplit > 0 ? 'frozen' : 'normal', ySplit } as Partial<ExcelJS.WorksheetView>,
    ];

    // ---- Summary sheet
    const ws = wb.addWorksheet(rtl ? 'الملخص' : 'Summary', { views: sheetViews(0), pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    ws.columns = [{ width: 36 }, { width: 22 }, { width: 26 }];
    styleTitle(ws, 3, dict.reports.reportTitle, `${dict.reports.reportOrg}  •  ${periodLabel}  •  ${branchLabel}`);
    let r = 4;
    styleSection(ws, r++, 3, dict.reports.sectionSummary);
    styleHeader(ws, r++, 3);
    ws.getRow(r - 1).getCell(1).value = rtl ? 'المؤشر' : 'Metric';
    ws.getRow(r - 1).getCell(2).value = rtl ? 'القيمة' : 'Value';
    ws.getRow(r - 1).getCell(3).value = rtl ? 'الفترة السابقة' : 'Previous period';
    kpiRows.forEach((k, i) => {
      ws.getRow(r).getCell(1).value = k[0];
      ws.getRow(r).getCell(2).value = k[1];
      ws.getRow(r).getCell(3).value = k[2];
      styleDataRow(ws, r, 3, i % 2 === 1);
      ws.getRow(r).getCell(2).font = { name: FONT, size: 10.5, bold: true, color: { argb: EMERALD } };
      r++;
    });
    r++;
    styleSection(ws, r++, 3, dict.reports.sectionServices);
    styleHeader(ws, r++, 3);
    ws.getRow(r - 1).getCell(1).value = rtl ? 'الخدمة' : 'Service';
    ws.getRow(r - 1).getCell(2).value = rtl ? 'المتوسط من 5' : 'Average / 5';
    ws.getRow(r - 1).getCell(3).value = rtl ? 'النسبة من 100' : 'Score / 100';
    summary.services.forEach((s, i) => {
      ws.getRow(r).getCell(1).value = dict.services[s.key as ServiceKey];
      ws.getRow(r).getCell(2).value = s.avg != null ? s.avg.toFixed(2) : '—';
      ws.getRow(r).getCell(3).value = s.avg != null ? Math.round(((s.avg - 1) / 4) * 100) : '—';
      styleDataRow(ws, r, 3, i % 2 === 1);
      r++;
    });
    r++;
    styleSection(ws, r++, 3, dict.reports.sectionDistribution);
    styleHeader(ws, r++, 3);
    ws.getRow(r - 1).getCell(1).value = dict.common.rating;
    ws.getRow(r - 1).getCell(2).value = dict.reports.count;
    ws.getRow(r - 1).getCell(3).value = dict.reports.share;
    summary.distribution.forEach((d, i) => {
      ws.getRow(r).getCell(1).value = `${'★'.repeat(d.rating)}  (${d.rating})`;
      ws.getRow(r).getCell(2).value = d.count;
      ws.getRow(r).getCell(3).value = `${d.pct}%`;
      styleDataRow(ws, r, 3, i % 2 === 1);
      r++;
    });
    r++;
    styleSection(ws, r++, 3, dict.reports.sectionTags);
    styleHeader(ws, r++, 3);
    ws.getRow(r - 1).getCell(1).value = dict.reports.topTags;
    ws.getRow(r - 1).getCell(2).value = dict.reports.count;
    ws.getRow(r - 1).getCell(3).value = '';
    if (summary.tags.length === 0) {
      ws.getRow(r).getCell(1).value = dict.common.noData;
      styleDataRow(ws, r, 3, false);
      r++;
    }
    summary.tags.forEach((t, i) => {
      ws.getRow(r).getCell(1).value = dict.tags[t.tag as TagKey] ?? t.tag;
      ws.getRow(r).getCell(2).value = t.count;
      ws.getRow(r).getCell(3).value = '';
      styleDataRow(ws, r, 3, i % 2 === 1);
      r++;
    });
    r++;
    ws.mergeCells(r, 1, r, 3);
    const foot = ws.getCell(r, 1);
    foot.value = `${dict.reports.footerNote}  •  ${dict.reports.generatedAt}: ${generated}`;
    foot.font = { name: FONT, size: 9, italic: true, color: { argb: 'FF6B7C74' } };
    foot.alignment = { horizontal: rtl ? 'right' : 'left', wrapText: true, indent: 1 };
    ws.getRow(r).height = 28;

    // ---- Branches sheet
    if (summary.branches.length > 0) {
      const bs = wb.addWorksheet(rtl ? 'الفروع' : 'Branches', { views: sheetViews(4) });
      bs.columns = [{ width: 28 }, { width: 10 }, { width: 14 }, { width: 16 }, { width: 14 }, { width: 14 }];
      styleTitle(bs, 6, dict.reports.sectionBranches, `${periodLabel}`);
      const headers = [
        dict.common.branch,
        rtl ? 'الكود' : 'Code',
        dict.reports.count,
        dict.reports.avgSatisfaction,
        dict.reports.positiveRatio,
        dict.reports.negativeRatio,
      ];
      headers.forEach((h, i) => (bs.getRow(4).getCell(i + 1).value = h));
      styleHeader(bs, 4, 6);
      summary.branches.forEach((b, i) => {
        const row = 5 + i;
        bs.getRow(row).getCell(1).value = rtl ? b.nameAr : b.nameEn;
        bs.getRow(row).getCell(2).value = b.code;
        bs.getRow(row).getCell(3).value = b.count;
        bs.getRow(row).getCell(4).value = b.avg != null ? b.avg.toFixed(2) : '—';
        bs.getRow(row).getCell(5).value = b.positive != null ? `${b.positive}%` : '—';
        bs.getRow(row).getCell(6).value = b.negative != null ? `${b.negative}%` : '—';
        styleDataRow(bs, row, 6, i % 2 === 1);
      });
    }

    // ---- Detailed feedback sheet
    if (type === 'detailed') {
      const fs = wb.addWorksheet(rtl ? 'التقييمات' : 'Feedback', { views: sheetViews(4) });
      fs.columns = [
        { width: 8 },
        { width: 18 },
        { width: 22 },
        { width: 10 },
        { width: 9 },
        { width: 9 },
        { width: 11 },
        { width: 11 },
        { width: 58 },
        { width: 26 },
        { width: 14 },
      ];
      styleTitle(fs, 11, dict.reports.sectionFeedback, `${periodLabel}  •  ${branchLabel}`);
      const headers = [
        'ID',
        dict.common.date,
        dict.common.branch,
        dict.feedback.overallRating,
        dict.services.speedShort,
        dict.services.staffShort,
        dict.services.availabilityShort,
        dict.services.cleanlinessShort,
        dict.feedback.commentLabel,
        dict.feedback.tagsLabel,
        dict.common.status,
      ];
      headers.forEach((h, i) => (fs.getRow(4).getCell(i + 1).value = h));
      styleHeader(fs, 4, 11);
      detailRows.forEach((row, i) => {
        const rn = 5 + i;
        const vals = [row.id, row.when, row.branch, row.overall, row.speed, row.staff, row.availability, row.cleanliness, row.comment ?? '', row.tagsLabel, row.statusLabel];
        vals.forEach((v, c) => (fs.getRow(rn).getCell(c + 1).value = v));
        styleDataRow(fs, rn, 11, i % 2 === 1, [9, 10]);
      });
    }

    const buffer = await wb.xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="hmr-report-${type}-${summary.range.from}_${summary.range.to}.xlsx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
