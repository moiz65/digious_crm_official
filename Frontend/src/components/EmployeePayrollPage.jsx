import { companyName } from '../utils/branding';
import React, { useState, useEffect, useCallback } from "react";
import {
  Calendar, TrendingDown, TrendingUp, FileText, Eye, X, AlertCircle,
  Briefcase, CreditCard, Loader2, CalendarDays, Info, BadgeDollarSign,
  Download, PlusCircle, Gift, Sun, Moon, Receipt, Building2, Wallet,
  Printer,
} from "lucide-react";
import { endpoints, apiRequest } from "../config/api";
import toast from "react-hot-toast";
import ProtectedModule from "./ProtectedModule";
import { useTheme, tokens } from "../utils/theme";
import companyLogo from "../NEW_SHADOW.png";

/* ════════════════════════════════════════════════════════════
   Layout: Command Center (matches EmployeePersonalProfileV2)
   ─────────────────────────────────────────────────────────
   Vitals strip → 2-column panel grid → history table → modal.
   ════════════════════════════════════════════════════════════ */

const ext = {
  light: {
    work: "bg-white",
    surface: "bg-white",
    panel: "bg-white border border-slate-200",
    soft: "bg-slate-50 border border-slate-200",
    line: "border-slate-200",
    hairline: "border-slate-100",
    divider: "divide-slate-100",
    rowHover: "hover:bg-slate-50",
    accent: "text-blue-600",
    accentSolid: "bg-blue-600 text-white hover:bg-blue-700",
    accentSoft: "bg-blue-50 text-blue-700 border border-blue-200",
    ghost: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
    iconBtn: "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
    violet: "bg-violet-50 text-violet-700 border border-violet-200",
    ok: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    warn: "bg-amber-50 text-amber-700 border border-amber-200",
    bad: "border-rose-200 bg-rose-50 text-rose-700",
    good: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dangerBtn: "text-rose-600 hover:bg-rose-50",
    ringTrack: "#e2e8f0",
    ringFill: "#2563eb",
  },
  dark: {
    work: "bg-slate-950",
    surface: "bg-slate-900",
    panel: "bg-slate-900 border border-slate-800",
    soft: "bg-slate-900/60 border border-slate-800",
    line: "border-slate-800",
    hairline: "border-slate-800/70",
    divider: "divide-slate-800",
    rowHover: "hover:bg-slate-800/60",
    accent: "text-cyan-400",
    accentSolid: "bg-cyan-500 text-slate-950 hover:bg-cyan-400",
    accentSoft: "bg-cyan-500/10 text-cyan-300 border border-cyan-500/20",
    ghost: "bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800",
    iconBtn: "text-cyan-300 hover:bg-slate-800 hover:text-cyan-200",
    violet: "bg-violet-500/10 text-violet-300 border border-violet-500/20",
    ok: "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20",
    warn: "bg-amber-500/10 text-amber-300 border border-amber-500/20",
    bad: "border-rose-500/20 bg-rose-500/10 text-rose-300",
    good: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    dangerBtn: "text-rose-400 hover:bg-rose-500/10",
    ringTrack: "#1e293b",
    ringFill: "#22d3ee",
  },
};

const useT = () => {
  const { theme, isDark, toggle } = useTheme();
  return { T: { ...tokens[theme], ...ext[theme] }, theme, isDark, toggle };
};

const MONTHS = [
  "", "January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December",
];
const SHORT_MONTHS = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul",
  "Aug", "Sep", "Oct", "Nov", "Dec",
];

const numberToWords = (num) => {
  if (num === 0) return "Zero";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  if (num < 20) return ones[num];
  if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? " " + ones[num % 10] : "");
  if (num < 1000) return ones[Math.floor(num / 100)] + " Hundred" + (num % 100 !== 0 ? " and " + numberToWords(num % 100) : "");
  if (num < 100000) return numberToWords(Math.floor(num / 1000)) + " Thousand" + (num % 1000 !== 0 ? " " + numberToWords(num % 1000) : "");
  if (num < 10000000) return numberToWords(Math.floor(num / 100000)) + " Lakh" + (num % 100000 !== 0 ? " " + numberToWords(num % 100000) : "");
  return numberToWords(Math.floor(num / 10000000)) + " Crore" + (num % 10000000 !== 0 ? " " + numberToWords(num % 10000000) : "");
};

const formatCurrency = (amount) => {
  const num = parseFloat(amount) || 0;
  return "PKR " + num.toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};
const formatUSD = (amount) => {
  const num = parseFloat(amount) || 0;
  return "$" + num.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};
const formatNum = (amount) => {
  const num = parseFloat(amount) || 0;
  return num.toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};
const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
};

const statusConfig = {
  pending:    { bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200",   dot: "bg-amber-400",   label: "Pending" },
  processing: { bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200",    dot: "bg-blue-400",    label: "Processing" },
  success:    { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-400", label: "Paid" },
  failed:     { bg: "bg-rose-50",    text: "text-rose-700",    border: "border-rose-200",    dot: "bg-rose-400",    label: "Failed" },
};

const StatusBadge = ({ status }) => {
  const cfg = statusConfig[status] || statusConfig.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

/* ── Presentational primitives (same as profile page) ── */
const Panel = ({ title, icon: Icon, action, children, className = "" }) => {
  const { T } = useT();
  return (
    <section className={`overflow-hidden rounded-xl border ${T.panel} ${className}`}>
      <header className={`flex items-center justify-between gap-3 border-b px-4 py-3 ${T.line}`}>
        <div className="flex items-center gap-2">
          {Icon && <Icon className={`h-4 w-4 ${T.accent}`} />}
          <h3 className={`text-sm font-semibold ${T.title}`}>{title}</h3>
        </div>
        {action}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
};

const Field = ({ label, value, mono }) => {
  const { T } = useT();
  return (
    <div>
      <dt className={`text-[11px] font-semibold uppercase tracking-wider ${T.faint}`}>{label}</dt>
      <dd className={`mt-1 text-sm font-medium ${mono ? "font-mono" : ""} ${T.title}`}>{value || "—"}</dd>
    </div>
  );
};

const Stat = ({ label, value, hint, icon: Icon, tone = "default" }) => {
  const { T } = useT();
  const toneCls =
    tone === "ok" ? T.ok : tone === "warn" ? T.warn : tone === "accent" ? T.accentSoft : `${T.soft}`;
  return (
    <div className={`rounded-xl border p-4 ${T.panel}`}>
      <div className="flex items-center justify-between">
        <p className={`text-[10px] font-bold uppercase tracking-wider ${T.faint}`}>{label}</p>
        {Icon && (
          <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${toneCls}`}>
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <p className={`mt-2 truncate text-lg font-semibold ${T.title}`}>{value || "—"}</p>
      {hint && <p className={`mt-0.5 truncate text-xs ${T.muted}`}>{hint}</p>}
    </div>
  );
};

/* ═════════════════════════════════════════════════════════════
   PDF generator (unchanged — self-contained HTML)
   ═════════════════════════════════════════════════════════════ */
const generatePayslipPDF = (payroll, companyLogo = null) => {
  const currentDate = new Date().toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
  const isSalesEmployee = payroll.department === "Sales" || payroll.department?.toLowerCase() === "sales";
  const commissionAmount = parseFloat(payroll.commission_amount_pkr) || 0;
  const netSales = parseFloat(payroll.net_sales) || 0;
  const commissionPercent = parseFloat(payroll.commission_percentage) || 0;
  const conversionRate = parseFloat(payroll.dollar_conversion_rate) || 280;

  const logoHTML = companyLogo
    ? `<img src="${companyLogo}" alt="Company Logo" style="height: 50px; width: auto; object-fit: contain; max-height: 55px;" />`
    : `<svg viewBox="0 0 100 100" width="50" height="50" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" rx="12" fill="#2563eb"/><text x="50" y="68" text-anchor="middle" font-size="40" font-weight="700" fill="white" font-family="Arial">${companyName().charAt(0).toUpperCase().replace(/[<&]/, "")}</text></svg>`;

  const pdfContent = document.createElement("div");
  pdfContent.style.width = "794px";
  pdfContent.style.padding = "20px 25px";
  pdfContent.style.backgroundColor = "white";
  pdfContent.style.fontFamily = "'Segoe UI', Arial, sans-serif";
  pdfContent.style.fontSize = "12px";
  pdfContent.style.boxSizing = "border-box";
  pdfContent.innerHTML = `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      .payslip { width: 100%; max-width: 794px; margin: 0 auto; background: #ffffff; font-family: 'Segoe UI', Arial, sans-serif; font-size: 11px; color: #1e293b; }
      .header { display: flex; justify-content: space-between; align-items: center; padding: 10px 16px 8px 16px; border-bottom: 3px solid #2563eb; background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border-radius: 6px 6px 0 0; }
      .header-left { display: flex; align-items: center; gap: 12px; }
      .logo-box { width: auto; height: 60px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; overflow: hidden; }
      .logo-box img { width: 100%; height: 100%; object-fit: cover; }
      .logo-box svg { width: 48px; height: 48px; }
      .header-right { text-align: right; }
      .header-right .title { font-size: 20px; font-weight: 800; color: #2563eb; letter-spacing: 2px; }
      .header-right .period { font-size: 10px; color: #64748b; font-weight: 500; }
      .employee-info { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px 20px; padding: 10px 16px; background: #f8fafc; border-radius: 6px; margin: 8px 0 10px 0; border: 1px solid #e2e8f0; }
      .emp-item { display: flex; justify-content: space-between; padding: 2px 0; border-bottom: 1px dashed #e2e8f0; }
      .emp-item:last-child { border-bottom: none; }
      .emp-label { font-size: 9px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.3px; }
      .emp-value { font-size: 11px; font-weight: 500; color: #0f172a; }
      .status-badge { display: inline-block; padding: 1px 10px; border-radius: 12px; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; }
      .status-badge.paid { background: #dcfce7; color: #166534; }
      .status-badge.pending { background: #fef3c7; color: #92400e; }
      .status-badge.draft { background: #e2e8f0; color: #475569; }
      .status-badge.approved { background: #dbeafe; color: #1e40af; }
      .section-title { font-size: 10px; font-weight: 700; color: #1e293b; text-transform: uppercase; letter-spacing: 0.5px; padding: 6px 0 4px 0; margin: 6px 0 4px 0; border-bottom: 1.5px solid #e2e8f0; display: flex; align-items: center; gap: 8px; }
      .section-title .bar { display: inline-block; width: 3px; height: 14px; background: #2563eb; border-radius: 2px; }
      .table-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 2px 0 4px 0; }
      .table-wrap .table-col { min-width: 0; }
      .amount-table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
      .amount-table th { background: #f1f5f9; color: #64748b; font-weight: 600; font-size: 9px; text-transform: uppercase; letter-spacing: 0.3px; padding: 5px 10px; text-align: left; border-bottom: 1.5px solid #e2e8f0; }
      .amount-table td { padding: 4px 10px; border-bottom: 1px solid #f1f5f9; }
      .amount-table tr:last-child td { border-bottom: none; }
      .amount-table .text-right { text-align: right; font-variant-numeric: tabular-nums; }
      .amount-table .total-row td { font-weight: 700; font-size: 11px; border-top: 2px solid #2563eb; padding-top: 6px; background: #f8fafc; }
      .amount-table .negative { color: #dc2626; }
      .amount-table .positive { color: #16a34a; }
      .net-salary { display: flex; justify-content: space-between; align-items: center; background: linear-gradient(135deg, #1a3a6b 0%, #2563eb 100%); border-radius: 8px; padding: 12px 20px; margin: 10px 0 6px 0; }
      .net-salary .left .label { color: rgba(255,255,255,0.7); font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
      .net-salary .left .words { color: rgba(255,255,255,0.5); font-size: 9px; font-weight: 300; margin-top: 1px; }
      .net-salary .amount { color: white; font-size: 24px; font-weight: 700; letter-spacing: 0.3px; }
      .net-salary .amount .curr { font-size: 12px; opacity: 0.6; font-weight: 400; margin-right: 2px; }
      .attendance-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; padding: 6px 0; }
      .attendance-item { text-align: center; background: #f8fafc; border-radius: 4px; padding: 4px 2px; border: 1px solid #e2e8f0; }
      .attendance-item .num { font-size: 13px; font-weight: 700; color: #0f172a; }
      .attendance-item .lbl { font-size: 8px; color: #94a3b8; font-weight: 500; }
      .footer { display: flex; justify-content: space-between; align-items: center; padding: 8px 16px 0 16px; border-top: 1px solid #e2e8f0; margin-top: 8px; font-size: 8px; color: #94a3b8; }
      .footer .right { text-align: right; }
      .footer .right strong { color: #64748b; }
      .sales-section { background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 1px solid #bbf7d0; border-radius: 8px; padding: 10px 16px; margin: 8px 0 4px 0; }
      .sales-section .title { font-size: 9px; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
      .sales-section .row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 10px; border-bottom: 1px dashed #bbf7d0; }
      .sales-section .row:last-child { border-bottom: none; }
      .sales-section .label { color: #166534; }
      .sales-section .value { font-weight: 600; color: #0f172a; }
      @media print {
        body { margin: 0; padding: 0; background: white; }
        .payslip { box-shadow: none; border-radius: 0; }
        .no-print { display: none !important; }
        .header { background: #f8fafc !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .net-salary { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .status-badge { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .amount-table th { background: #f1f5f9 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .attendance-item { background: #f8fafc !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .sales-section { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
    </style>
    <div class="payslip">
      <div class="header">
        <div class="header-left"><div class="logo-box">${logoHTML}</div></div>
        <div class="header-right">
          <div class="title">PAYSLIP</div>
          <div class="period">${MONTHS[payroll.month]} ${payroll.year}</div>
        </div>
      </div>
      <div class="employee-info">
        <div class="emp-item"><span class="emp-label">Employee ID</span><span class="emp-value">${payroll.employee_code || "—"}</span></div>
        <div class="emp-item"><span class="emp-label">Name</span><span class="emp-value">${payroll.employee_name || "—"}</span></div>
        <div class="emp-item"><span class="emp-label">Department</span><span class="emp-value">${payroll.department || "—"}</span></div>
        <div class="emp-item"><span class="emp-label">Pay Period</span><span class="emp-value">${formatDate(payroll.pay_period_start)} - ${formatDate(payroll.pay_period_end)}</span></div>
        <div class="emp-item"><span class="emp-label">Issue Date</span><span class="emp-value">${formatDate(payroll.issue_date)}</span></div>
        <div class="emp-item"><span class="emp-label">Status</span><span class="emp-value"><span class="status-badge ${payroll.status}">${statusConfig[payroll.status]?.label || "Pending"}</span></span></div>
      </div>
      <div class="table-wrap">
        <div class="table-col">
          <div class="section-title"><span class="bar"></span>Earnings</div>
          <table class="amount-table">
            <thead><tr><th>Description</th><th class="text-right">Amount (PKR)</th></tr></thead>
            <tbody>
              <tr><td>Base Salary</td><td class="text-right">${formatNum(payroll.base_salary)}</td></tr>
              ${payroll.total_allowances > 0 ? `<tr><td>Total Allowances</td><td class="text-right">${formatNum(payroll.total_allowances)}</td></tr>` : ""}
              ${payroll.bonus > 0 ? `<tr><td>Bonus / Incentive</td><td class="text-right">${formatNum(payroll.bonus)}</td></tr>` : ""}
              ${payroll.adjustment !== 0 ? `<tr><td>Adjustment</td><td class="text-right ${payroll.adjustment > 0 ? "positive" : "negative"}">${payroll.adjustment > 0 ? "+" : ""}${formatNum(payroll.adjustment)}</td></tr>` : ""}
            </tbody>
            <tfoot><tr class="total-row"><td>Gross Salary</td><td class="text-right">${formatNum(payroll.gross_salary)}</td></tr></tfoot>
          </table>
          ${isSalesEmployee ? `
            <div class="sales-section">
              <div class="title">💰 Sales Commission</div>
              <div class="row"><span class="label">Net Sales (USD)</span><span class="value">${formatUSD(netSales)}</span></div>
              <div class="row"><span class="label">Commission Rate</span><span class="value">${commissionPercent}%</span></div>
              <div class="row"><span class="label">Conversion Rate</span><span class="value">Rs. ${formatNum(conversionRate)}/USD</span></div>
              <div class="row" style="font-weight:700;border-top:2px solid #bbf7d0;padding-top:4px;margin-top:2px;">
                <span class="label">Commission Amount (PKR)</span>
                <span class="value" style="color:#16a34a;">+ ${formatCurrency(commissionAmount)}</span>
              </div>
            </div>` : ''}
        </div>
        <div class="table-col">
          <div class="section-title"><span class="bar"></span>Deductions</div>
          <table class="amount-table">
            <thead><tr><th>Description</th><th class="text-right">Amount (PKR)</th></tr></thead>
            <tbody>
              ${payroll.absent_deduction > 0 ? `<tr><td>Absent (${payroll.absent_days} days)</td><td class="text-right negative">-${formatNum(payroll.absent_deduction)}</td></tr>` : ""}
              ${payroll.late_deduction > 0 ? `<tr><td>Late (${payroll.late_days} lates)</td><td class="text-right negative">-${formatNum(payroll.late_deduction)}</td></tr>` : ""}
              ${payroll.advance_deduction > 0 ? `<tr><td>Advance / Loan</td><td class="text-right negative">-${formatNum(payroll.advance_deduction)}</td></tr>` : ""}
              ${payroll.tax_deduction > 0 ? `<tr><td>Income Tax</td><td class="text-right negative">-${formatNum(payroll.tax_deduction)}</td></tr>` : ""}
              ${payroll.other_deduction > 0 ? `<tr><td>Other</td><td class="text-right negative">-${formatNum(payroll.other_deduction)}</td></tr>` : ""}
            </tbody>
            <tfoot><tr class="total-row"><td>Total Deductions</td><td class="text-right negative">-${formatNum(payroll.total_deductions + (payroll.advance_deduction || 0) + (payroll.tax_deduction || 0) + (payroll.other_deduction || 0))}</td></tr></tfoot>
          </table>
        </div>
      </div>
      <div class="section-title"><span class="bar"></span>Attendance Summary</div>
      <div class="attendance-grid">
        <div class="attendance-item"><div class="num">${payroll.present_days || 0}</div><div class="lbl">Present</div></div>
        <div class="attendance-item"><div class="num">${payroll.absent_days || 0}</div><div class="lbl">Absent</div></div>
        <div class="attendance-item"><div class="num">${payroll.late_days || 0}</div><div class="lbl">Late</div></div>
        <div class="attendance-item"><div class="num">${payroll.leave_days || 0}</div><div class="lbl">Leave</div></div>
        <div class="attendance-item"><div class="num">${payroll.half_days || 0}</div><div class="lbl">Half Day</div></div>
      </div>
      <div class="net-salary">
        <div class="left">
          <div class="label">Net Salary</div>
          <div class="words">${numberToWords(Math.floor(payroll.net_salary))} Rupees Only</div>
        </div>
        <div class="amount"><span class="curr">PKR</span> ${formatNum(payroll.net_salary)}</div>
      </div>
      <div class="footer">
        <span>System-generated payslip · For discrepancies, contact HR</span>
        <div class="right"><strong>${companyName().replace(/</g, "&lt;")}</strong> · ${currentDate} · Confidential</div>
      </div>
    </div>
  `;

  const printWindow = window.open("", "_blank", "width=820,height=700");
  printWindow.document.write(`
    <html>
      <head>
        <title>Payslip - ${MONTHS[payroll.month]} ${payroll.year}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { background: #e2e8f0; padding: 15px; font-family: 'Segoe UI', Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
          @media print { body { background: white; padding: 0; display: block; } .no-print { display: none !important; } }
        </style>
      </head>
      <body>
        ${pdfContent.innerHTML}
        <div class="no-print" style="text-align: center; margin-top: 12px; padding: 10px; background: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); max-width: 794px; margin-left: auto; margin-right: auto;">
          <button onclick="window.print();" style="padding: 8px 24px; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer; margin-right: 10px; font-weight: 600; font-size: 13px;">🖨️ Print / PDF</button>
          <button onclick="window.close();" style="padding: 8px 24px; background: #f1f5f9; color: #475569; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px;">✕ Close</button>
          <p style="font-size: 10px; color: #94a3b8; margin-top: 6px;">Press <strong>Ctrl+P</strong> → Save as PDF</p>
        </div>
        <script>window.onload = function() { setTimeout(function() { window.print(); }, 600); };</script>
      </body>
    </html>
  `);
  printWindow.document.close();
};

/* ═════════════════════════════════════════════════════════════
   Payslip modal (theme-aware wrapper — printed content unchanged)
   ═════════════════════════════════════════════════════════════ */
const PaySlipModal = ({ payroll, onClose }) => {
  const { T } = useT();
  if (!payroll) return null;

  const dailyRateNote = `${formatNum(payroll.base_salary)} ÷ 30 = ${formatNum(payroll.daily_rate)}/day`;
  const isSalesEmployee = payroll.department === "Sales" || payroll.department?.toLowerCase() === "sales";
  const commissionAmount = parseFloat(payroll.commission_amount_pkr) || 0;
  const netSales = parseFloat(payroll.net_sales) || 0;
  const commissionPercent = parseFloat(payroll.commission_percentage) || 0;
  const conversionRate = parseFloat(payroll.dollar_conversion_rate) || 280;
  const handleDownload = () => generatePayslipPDF(payroll, companyLogo);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className={`max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border shadow-2xl ${T.panel}`} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={`sticky top-0 z-10 rounded-t-2xl border-b px-6 py-4 ${T.line} ${T.surface}`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-lg font-bold ${T.title}`}>Payslip — {MONTHS[payroll.month]} {payroll.year}</h2>
              <p className={`mt-0.5 text-xs ${T.muted}`}>
                Pay Period: {formatDate(payroll.pay_period_start)} → {formatDate(payroll.pay_period_end)}
                {payroll.days_in_month && ` (${payroll.days_in_month} days)`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleDownload} className={`rounded-lg p-2 ${T.accentSoft}`} title="Download Payslip">
                <Download className="h-5 w-5" />
              </button>
              <button onClick={onClose} className={`rounded-lg p-2 ${T.ghost}`}>
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6">
          {/* Employee card */}
          <div className={`flex items-center gap-4 rounded-xl border p-4 ${T.soft}`}>
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-bold ${T.accentSoft}`}>
              {(payroll.employee_name || "?")[0]}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`truncate font-bold ${T.title}`}>{payroll.employee_name}</p>
              <p className={`text-sm ${T.muted}`}>{payroll.employee_code} • {payroll.designation || payroll.department}</p>
            </div>
            <StatusBadge status={payroll.status} />
          </div>

          {isSalesEmployee && (
            <div className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 ${T.ok}`}>
              <TrendingUp className="h-4 w-4 flex-shrink-0" />
              <p className="text-sm"><span className="font-medium">Sales Employee</span> • Commission included</p>
            </div>
          )}

          {payroll.issue_date && (
            <div className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 ${T.accentSoft}`}>
              <CalendarDays className="h-4 w-4 flex-shrink-0" />
              <p className="text-sm"><span className="font-medium">Expected Issue Date:</span> {formatDate(payroll.issue_date)}</p>
            </div>
          )}

          <div className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 ${T.warn}`}>
            <Info className="h-4 w-4 flex-shrink-0" />
            <p className="text-xs">Daily Rate: <span className="font-semibold">{dailyRateNote}</span> (always ÷ 30 regardless of month length)</p>
          </div>

          {/* Earnings / Deductions */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className={`overflow-hidden rounded-xl border ${T.line}`}>
              <div className={`border-b px-4 py-3 ${T.line} ${T.ok}`}>
                <h3 className="flex items-center gap-2 text-sm font-semibold"><TrendingUp className="h-4 w-4" /> Earnings</h3>
              </div>
              <div className="space-y-2 p-4">
                <div className={`flex justify-between text-sm ${T.text}`}>
                  <span>Base Salary</span>
                  <span className={`font-medium ${T.title}`}>{formatNum(payroll.base_salary)}</span>
                </div>
                {payroll.allowances?.length > 0 ? (
                  payroll.allowances.map((a, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className={T.muted}>{a.name} {a.currency !== "PKR" ? `(${a.currency})` : ""}</span>
                      <span className={`font-medium ${T.accent}`}>+{formatNum(a.currency !== "PKR" ? a.amount * (a.exchange_rate || 1) : a.amount)}</span>
                    </div>
                  ))
                ) : payroll.total_allowances > 0 ? (
                  <div className="flex justify-between text-sm">
                    <span className={T.muted}>Total Allowances</span>
                    <span className={`font-medium ${T.accent}`}>+{formatNum(payroll.total_allowances)}</span>
                  </div>
                ) : null}
                <div className={`flex justify-between border-t pt-2 mt-2 ${T.line}`}>
                  <span className={`text-sm font-bold ${T.title}`}>Gross Salary</span>
                  <span className={`text-sm font-bold ${T.accent}`}>{formatNum(payroll.gross_salary)}</span>
                </div>
                {(payroll.bonus || 0) > 0 && (
                  <div className="flex justify-between text-sm pt-1">
                    <span className={`flex items-center gap-1 ${T.accent}`}><Gift className="h-3.5 w-3.5" /> Bonus</span>
                    <span className={`font-medium ${T.accent}`}>+{formatNum(payroll.bonus)}</span>
                  </div>
                )}
                {(payroll.adjustment || 0) !== 0 && (
                  <div className="flex justify-between text-sm pt-1">
                    <span className={`flex items-center gap-1 ${T.accent}`}>
                      <PlusCircle className="h-3.5 w-3.5" /> Adjustment
                      {payroll.adjustment_reason && <span className={`ml-1 text-xs ${T.faint}`}>({payroll.adjustment_reason})</span>}
                    </span>
                    <span className={`font-medium ${payroll.adjustment > 0 ? T.accent : "text-rose-500"}`}>
                      {payroll.adjustment > 0 ? "+" : ""}{formatNum(payroll.adjustment)}
                    </span>
                  </div>
                )}
                {isSalesEmployee && commissionAmount > 0 && (
                  <div className={`mt-2 rounded-lg border p-3 ${T.ok}`}>
                    <div className="flex justify-between text-sm font-semibold">
                      <span>💰 Sales Commission</span>
                      <span>+{formatCurrency(commissionAmount)}</span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                      <div className="text-center"><p className="font-medium">Net Sales</p><p className="font-bold">{formatUSD(netSales)}</p></div>
                      <div className="text-center"><p className="font-medium">Rate</p><p className="font-bold">{commissionPercent}%</p></div>
                      <div className="text-center"><p className="font-medium">Conversion</p><p className="font-bold">Rs. {formatNum(conversionRate)}</p></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className={`overflow-hidden rounded-xl border ${T.line}`}>
              <div className={`border-b px-4 py-3 ${T.line} ${T.bad}`}>
                <h3 className="flex items-center gap-2 text-sm font-semibold"><TrendingDown className="h-4 w-4" /> Deductions</h3>
              </div>
              <div className="space-y-2 p-4">
                {payroll.absent_deduction > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className={T.muted}>Unpaid Absent <span className={T.faint}>({payroll.absent_days}d × {formatNum(payroll.daily_rate)})</span></span>
                    <span className="font-medium text-rose-500">−{formatNum(payroll.absent_deduction)}</span>
                  </div>
                )}
                {payroll.leave_days > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className={T.accent}>Paid Leaves ({payroll.leave_days}d)</span>
                    <span className={`font-medium ${T.accent}`}>0</span>
                  </div>
                )}
                {payroll.late_deduction > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className={T.muted}>Late <span className={T.faint}>({payroll.late_days} lates = {payroll.late_deduction_days}d)</span></span>
                    <span className="font-medium text-amber-500">−{formatNum(payroll.late_deduction)}</span>
                  </div>
                )}
                {(payroll.advance_deduction || 0) > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className={T.muted}>Advance / Loan Deduction</span>
                    <span className="font-medium text-violet-500">−{formatNum(payroll.advance_deduction)}</span>
                  </div>
                )}
                {payroll.total_deductions === 0 && (payroll.advance_deduction || 0) === 0 && (
                  <p className={`text-sm italic ${T.muted}`}>No deductions</p>
                )}
                <div className={`flex justify-between border-t pt-2 mt-2 ${T.line}`}>
                  <span className={`text-sm font-bold ${T.title}`}>Total Deductions</span>
                  <span className="text-sm font-bold text-rose-500">
                    −{formatNum(parseFloat(payroll.total_deductions || 0) + parseFloat(payroll.advance_deduction || 0))}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Net salary */}
          <div className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 p-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-100">Net Salary</p>
                <p className="mt-1 text-3xl font-bold">PKR {formatNum(payroll.net_salary)}</p>
                <p className="mt-1 text-xs text-blue-100">
                  {formatNum(payroll.gross_salary)}
                  {(payroll.bonus || 0) > 0 && ` + ${formatNum(payroll.bonus)} bonus`}
                  {(payroll.adjustment || 0) !== 0 && ` + ${formatNum(payroll.adjustment)} adj`}
                  {isSalesEmployee && commissionAmount > 0 && ` + ${formatCurrency(commissionAmount)} commission`}
                  {` − ${formatNum(payroll.total_deductions)} deductions`}
                  {(payroll.advance_deduction || 0) > 0 && ` − ${formatNum(payroll.advance_deduction)} advance/loan`}
                </p>
              </div>
              <button onClick={handleDownload} className="flex items-center gap-2 rounded-lg bg-white/20 px-4 py-2 text-sm transition-colors hover:bg-white/30">
                <Download className="h-4 w-4" /> Download
              </button>
            </div>
          </div>

          {/* Attendance */}
          <div className={`overflow-hidden rounded-xl border ${T.line}`}>
            <div className={`border-b px-4 py-3 ${T.line} ${T.soft}`}>
              <h3 className={`flex items-center gap-2 text-sm font-semibold ${T.title}`}>
                <Calendar className="h-4 w-4" /> Attendance Summary — {MONTHS[payroll.month]} {payroll.year}
                {payroll.days_in_month && <span className={`font-normal ${T.faint}`}>({payroll.days_in_month} days in month)</span>}
              </h3>
            </div>
            <div className="grid grid-cols-5 gap-3 p-4">
              {[
                { label: "Present", value: payroll.present_days || 0, tone: T.ok },
                { label: "Absent",  value: payroll.absent_days || 0,  tone: T.bad },
                { label: "Late",    value: payroll.late_days || 0,    tone: T.warn },
                { label: "Paid Leave", value: payroll.leave_days || 0, tone: T.accentSoft },
                { label: "Half Day", value: payroll.half_days || 0,   tone: T.violet },
              ].map((s) => (
                <div key={s.label} className={`rounded-lg border p-3 text-center ${s.tone}`}>
                  <p className="text-xs">{s.label}</p>
                  <p className="text-xl font-bold">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bank */}
          {payroll.bank_name && (
            <Panel title="Payment details" icon={CreditCard}>
              <dl className="grid grid-cols-3 gap-4">
                <Field label="Bank" value={payroll.bank_name} />
                <Field label="Account" value={payroll.account_number} />
                <Field label="Title" value={payroll.account_title_name} />
              </dl>
            </Panel>
          )}

          {payroll.notes && (
            <div className={`rounded-xl border p-4 ${T.soft}`}>
              <p className={`mb-1 text-xs ${T.faint}`}>Notes</p>
              <p className={`text-sm ${T.text}`}>{payroll.notes}</p>
            </div>
          )}

          <div className={`flex justify-end gap-3 border-t pt-4 ${T.line}`}>
            <button onClick={handleDownload} className={`flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold ${T.accentSolid}`}>
              <Download className="h-4 w-4" /> Download Payslip
            </button>
            <button onClick={onClose} className={`rounded-lg px-6 py-2.5 text-sm font-semibold ${T.ghost}`}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ═════════════════════════════════════════════════════════════
   Main page
   ═════════════════════════════════════════════════════════════ */
const EmployeePayrollPage = () => {
  const { T, isDark, toggle } = useT();
  const [records, setRecords] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [payslipLoading, setPayslipLoading] = useState(null);

  const fetchPayroll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiRequest(endpoints.payroll.myPayroll);
      if (response.success) {
        setEmployee(response.data.employee);
        setRecords(response.data.records || []);
      }
    } catch (err) {
      console.error("Failed to fetch payroll:", err);
      setError(err.message || "Failed to load payroll data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPayroll(); }, [fetchPayroll]);

  const viewPayslip = async (record) => {
    try {
      setPayslipLoading(record.id);
      const response = await apiRequest(endpoints.payroll.myPayslip(record.id));
      if (response.success) setSelectedPayslip(response.data);
    } catch (err) {
      console.error("Failed to fetch payslip:", err);
      toast.error("Failed to load payslip: " + (err.message || "Unknown error"));
    } finally {
      setPayslipLoading(null);
    }
  };

  const latest = records[0] || null;
  const totalEarned = records.filter((r) => r.status === "success").reduce((sum, r) => sum + r.net_salary, 0);
  const totalDeductions = records.reduce((sum, r) => sum + r.total_deductions, 0);
  const isSalesEmployee = employee?.department === "Sales" || employee?.department?.toLowerCase() === "sales";

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className={`h-9 w-9 animate-spin rounded-full border-2 border-current border-t-transparent ${T.accent}`} />
          <p className={`text-sm font-medium ${T.muted}`}>Loading payroll…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto mt-12 max-w-lg p-6">
        <div className={`rounded-2xl border p-8 text-center ${T.bad}`}>
          <AlertCircle className="mx-auto mb-3 h-10 w-10" />
          <p className="font-semibold">{error}</p>
          <button onClick={fetchPayroll} className={`mt-4 rounded-lg px-5 py-2 text-sm font-semibold ${T.accentSolid}`}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <ProtectedModule
      moduleName="emp_payroll"
      title="Employee Payroll"
      description="Sensitive employee payroll information. Access requires security verification."
    >
      <div className={`min-h-screen ${T.work} ${T.text} antialiased`}>
        <div className="mx-auto px-4 py-6 sm:px-6">

          {/* Page header */}
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h1 className={`text-2xl font-bold tracking-tight ${T.title}`}>Payroll</h1>
              <p className={`mt-0.5 text-sm ${T.muted}`}>
                {latest
                  ? `Latest payslip — ${MONTHS[latest.month]} ${latest.year}`
                  : "No payroll records yet."}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {/* <button onClick={toggle} className={`rounded-lg p-2 ${T.ghost}`} title="Toggle theme">
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button> */}
              <button onClick={() => window.print()} className={`hidden rounded-lg p-2 sm:inline-flex ${T.ghost}`} title="Print">
                <Printer className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Sales employee banner */}
          {isSalesEmployee && (
            <div className={`mb-5 flex items-center gap-3 rounded-xl border p-4 ${T.ok}`}>
              <TrendingUp className="h-5 w-5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold">Sales Employee</p>
                <p className="text-xs opacity-80">Your payslip includes sales commission based on monthly performance.</p>
              </div>
            </div>
          )}

          {/* Vitals strip */}
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Current net salary" value={latest ? formatCurrency(latest.net_salary) : "—"} hint={latest ? `${MONTHS[latest.month]} ${latest.year}` : "No data"} icon={BadgeDollarSign} tone="accent" />
            <Stat label="Base salary" value={latest ? formatCurrency(latest.base_salary) : "—"} hint={latest ? `Daily: PKR ${formatNum(latest.daily_rate)}` : "÷ 30"} icon={Briefcase} />
            <Stat label="Total paid" value={formatCurrency(totalEarned)} hint={`${records.filter((r) => r.status === "success").length} payslip(s)`} icon={TrendingUp} tone="ok" />
            <Stat label="Total deductions" value={formatCurrency(totalDeductions)} hint="All time" icon={TrendingDown} tone="warn" />
          </div>

          {/* Panel grid: History (left, wide) + Summary (right) */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
            {/* History */}
            <Panel
              title="Payroll history"
              icon={Receipt}
              action={<span className={`text-xs ${T.faint}`}>{records.length} record{records.length !== 1 ? "s" : ""}</span>}
            >
              {records.length === 0 ? (
                <div className="py-16 text-center">
                  <FileText className={`mx-auto mb-4 h-14 w-14 ${T.faint}`} />
                  <p className={`font-semibold ${T.title}`}>No payroll records found</p>
                  <p className={`mt-1 text-sm ${T.muted}`}>Your payroll records will appear here once generated by admin.</p>
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto lg:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className={`border-b ${T.line}`}>
                          {["Pay period", "Days", "Base", "Allowances", "Deductions", "Bonus/Adj", "Net", "Attendance", "Status", "Issue date", ""].map((h, i) => (
                            <th
                              key={i}
                              className={`px-3 py-2.5 text-xs font-semibold uppercase tracking-wider ${
                                i === 0 ? "text-left" : i === 10 ? "text-right" : "text-center"
                              } ${T.faint}`}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${T.divider}`}>
                        {records.map((r) => {
                          const isSales = r.department === "Sales" || r.department?.toLowerCase() === "sales";
                          const hasCommission = parseFloat(r.commission_amount_pkr) > 0;
                          return (
                            <tr key={r.id} className={`${T.rowHover} transition-colors`}>
                              <td className="px-3 py-3">
                                <p className={`font-semibold ${T.title}`}>{MONTHS[r.month]} {r.year}</p>
                                <p className={`mt-0.5 text-xs ${T.muted}`}>
                                  {r.pay_period_start ? `${formatDate(r.pay_period_start)} → ${formatDate(r.pay_period_end)}` : `${r.month}/${r.year}`}
                                </p>
                                {isSales && hasCommission && (
                                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${T.ok}`}>
                                    + Commission
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3 text-center">
                                <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${T.soft}`}>
                                  {r.days_in_month || r.working_days || 30}d
                                </span>
                              </td>
                              <td className={`px-3 py-3 text-center font-medium ${T.text}`}>{formatNum(r.base_salary)}</td>
                              <td className={`px-3 py-3 text-center font-medium ${T.accent}`}>+{formatNum(r.total_allowances)}</td>
                              <td className="px-3 py-3 text-center font-medium text-rose-500">
                                {r.total_deductions > 0 ? `−${formatNum(r.total_deductions)}` : <span className={T.faint}>0</span>}
                              </td>
                              <td className="px-3 py-3 text-center">
                                <div className="space-y-0.5">
                                  {(r.bonus || 0) > 0 && <span className={`block text-xs font-medium ${T.accent}`}>+{formatNum(r.bonus)}</span>}
                                  {(r.adjustment || 0) !== 0 && (
                                    <span className={`block text-xs font-medium ${r.adjustment > 0 ? T.accent : "text-rose-500"}`}>
                                      {r.adjustment > 0 ? "+" : ""}{formatNum(r.adjustment)}
                                    </span>
                                  )}
                                  {isSales && hasCommission && <span className={`block text-xs font-medium ${T.accent}`}>+{formatCurrency(r.commission_amount_pkr)} comm.</span>}
                                  {!r.bonus && !r.adjustment && !(isSales && hasCommission) && <span className={T.faint}>—</span>}
                                </div>
                              </td>
                              <td className={`px-3 py-3 text-center font-bold ${T.accent}`}>{formatNum(r.net_salary)}</td>
                              <td className="px-3 py-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${T.ok}`}>P:{r.present_days}</span>
                                  <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${T.bad}`}>A:{r.absent_days}</span>
                                  <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${T.warn}`}>L:{r.late_days}</span>
                                </div>
                              </td>
                              <td className="px-3 py-3 text-center"><StatusBadge status={r.status} /></td>
                              <td className={`px-3 py-3 text-center text-xs ${T.muted}`}>{r.issue_date ? formatDate(r.issue_date) : "—"}</td>
                              <td className="px-3 py-3 text-right">
                                <button
                                  onClick={() => viewPayslip(r)}
                                  disabled={payslipLoading === r.id}
                                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${T.accentSoft}`}
                                >
                                  {payslipLoading === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                                  View
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile list */}
                  <ul className={`divide-y lg:hidden ${T.divider}`}>
                    {records.map((r) => {
                      const isSales = r.department === "Sales" || r.department?.toLowerCase() === "sales";
                      const hasCommission = parseFloat(r.commission_amount_pkr) > 0;
                      return (
                        <li key={r.id} className="py-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className={`font-semibold ${T.title}`}>{SHORT_MONTHS[r.month]} {r.year}</p>
                                <StatusBadge status={r.status} />
                                {isSales && hasCommission && <span className={`text-[10px] font-medium ${T.accent}`}>+ Commission</span>}
                              </div>
                              <p className={`mt-0.5 text-lg font-bold ${T.accent}`}>PKR {formatNum(r.net_salary)}</p>
                              {r.issue_date && <p className={`mt-0.5 text-xs ${T.faint}`}>Issue: {formatDate(r.issue_date)}</p>}
                            </div>
                            <button
                              onClick={() => viewPayslip(r)}
                              disabled={payslipLoading === r.id}
                              className={`flex-shrink-0 rounded-lg p-2 ${T.accentSoft}`}
                            >
                              {payslipLoading === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </Panel>

            {/* Summary sidebar */}
            <div className="space-y-5">
              <Panel title="Latest payslip" icon={Wallet}>
                {latest ? (
                  <dl className="space-y-3">
                    <Field label="Period" value={`${MONTHS[latest.month]} ${latest.year}`} />
                    <Field label="Net salary" value={formatCurrency(latest.net_salary)} mono />
                    <Field label="Base salary" value={formatCurrency(latest.base_salary)} mono />
                    <Field label="Daily rate" value={`PKR ${formatNum(latest.daily_rate)}`} mono />
                    <Field label="Status" value={statusConfig[latest.status]?.label || latest.status} />
                  </dl>
                ) : (
                  <p className={`text-sm italic ${T.muted}`}>No payslips available.</p>
                )}
              </Panel>

              <Panel title="Employee" icon={Building2}>
                <dl className="space-y-3">
                  <Field label="Name" value={employee?.name || employee?.full_name} />
                  <Field label="Employee code" value={employee?.employee_code} />
                  <Field label="Department" value={employee?.department} />
                </dl>
              </Panel>

              {employee?.bank_name && (
                <Panel title="Payment details" icon={CreditCard}>
                  <dl className="space-y-3">
                    <Field label="Bank" value={employee.bank_name} />
                    <Field label="Account" value={employee.account_number} />
                    <Field label="Title" value={employee.account_title_name} />
                  </dl>
                </Panel>
              )}
            </div>
          </div>

          {selectedPayslip && (
            <PaySlipModal payroll={selectedPayslip} onClose={() => setSelectedPayslip(null)} />
          )}
        </div>
      </div>
    </ProtectedModule>
  );
};

export default EmployeePayrollPage;