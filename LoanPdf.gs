// Loan schedule and full loan report, as PDF. The app works out every figure and sends it here.
// This file only lays the figures out and makes the PDF. It does not recalculate anything.
const LOAN_GREY = '#8a8a8a';
const LOAN_GREEN = '#2e7d4f';
const LOAN_RED = '#b3261e';
const LOAN_SIGNED = '"+₹"#,##0;"−₹"#,##0;"₹"0';

// Builds a temporary spreadsheet, exports its first tab as PDF, and deletes the temporary file.
// p.kind: 'schedule' (details and schedule) or 'report' (adds the impact sections and chart).
// Returns the PDF as base64 text.
function api_buildLoanPdf(key, p) {
  auth_(key);
  if (!p || !p.name || !Array.isArray(p.rows)) throw new Error('No loan given');
  const ss = SpreadsheetApp.create('Loan ' + p.name);
  try {
    const sh = ss.getSheets()[0];
    sh.setName('Loan');
    const data = ss.insertSheet('chartdata');
    layoutLoanPdf_(sh, data, p);
    SpreadsheetApp.flush();
    const url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export'
      + '?format=pdf&size=A4&portrait=true&fitw=true&gridlines=false'
      + '&printtitle=false&sheetnames=false&pagenumbers=true&gid=' + sh.getSheetId();
    const resp = UrlFetchApp.fetch(url, {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() !== 200) throw new Error('PDF export failed (' + resp.getResponseCode() + ')');
    return Utilities.base64Encode(resp.getBlob().getBytes());
  } finally {
    DriveApp.getFileById(ss.getId()).setTrashed(true);
  }
}

function layoutLoanPdf_(sh, data, p) {
  const COLS = 6;
  [190, 110, 110, 110, 120, 120].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.setHiddenGridlines(true);
  let r = 1;
  // One row. vals is padded to six columns. o.fmt is a number format per column index.
  const put = (vals, o) => {
    o = o || {};
    const row = vals.concat(Array(COLS - vals.length).fill('')).slice(0, COLS);
    const range = sh.getRange(r, 1, 1, COLS);
    range.setValues([row]);
    range.setVerticalAlignment('middle');
    if (o.bold) range.setFontWeight('bold');
    if (o.size) range.setFontSize(o.size);
    if (o.italic) range.setFontStyle('italic');
    if (o.color) range.setFontColor(o.color);
    if (o.bg) range.setBackground(o.bg);
    if (o.fmt) o.fmt.forEach((f, i) => { if (f) sh.getRange(r, i + 1).setNumberFormat(f); });
    return r++;
  };
  const gap = () => { r++; };
  const section = (t) => { gap(); put([t], { bold: true, size: 13 }); };
  const colHead = (vals) => put(vals, { bold: true, bg: '#eeeeee' });
  // Cards: label and value pairs, two to a line. A pair is [label, value] or [label, value, numberFormat].
  const cards = (pairs) => {
    for (let i = 0; i < pairs.length; i += 2) {
      const a = pairs[i];
      const b = pairs[i + 1] || ['', ''];
      put([a[0], a[1], '', b[0], b[1]], { fmt: [null, a[2] || null, null, null, b[2] || null] });
    }
  };

  // Heading and loan details
  put([p.name], { bold: true, size: 16 });
  put(['Statement as of ' + p.asOf], { italic: true, color: '#666666' });
  section('Loan details');
  cards([
    ['Loan amount', p.principal, RPT_MONEY],
    ['Interest rate', p.rate + '% a year'],
    ['Tenure', p.months + ' EMIs'],
    ['Loan start', p.start],
    ['First EMI', p.first],
    ['Current EMI', p.emiNow, RPT_MONEY],
    ['Next EMI date', p.nextDate || 'Fully repaid'],
    ['Balance now', p.balanceNow, RPT_MONEY],
    ['Interest paid to date', p.interestPaid, RPT_MONEY],
  ]);

  // Repayment schedule
  section('Repayment schedule');
  colHead(['No. and status', 'Date', 'EMI', 'Interest', 'Principal', 'Balance after']);
  p.rows.forEach((x) => {
    if (x.kind === 'emi') {
      put([x.no + '. ' + x.status, x.date, x.emi, x.interest, x.principal, x.close],
        { fmt: [null, null, RPT_MONEY, RPT_MONEY, RPT_MONEY, RPT_MONEY] });
    } else {
      put([x.label, x.date, '', '', '', x.close], { italic: true, bg: '#f3f3f3', fmt: [null, null, null, null, null, RPT_MONEY] });
    }
  });

  if (p.kind !== 'report') return;

  // Impact: original terms against your changes
  section('Interest impact');
  cards([
    ['Interest, original terms', p.base.interest, RPT_MONEY],
    ['Interest, with your changes', p.now.interest, RPT_MONEY],
    ['EMIs, original terms', p.base.months],
    ['EMIs, with your changes', p.now.months],
    ['End date, original terms', p.base.end],
    ['End date, with your changes', p.now.end],
  ]);
  const net = p.effects.net;
  cards([
    ['Extra interest from all rate changes', Math.max(0, p.effects.rates), RPT_MONEY],
    ['Interest saved by all part payments', Math.max(0, -p.effects.prepays), RPT_MONEY],
    [net > 0 ? 'Net extra interest' : 'Net interest saved', Math.abs(net), RPT_MONEY],
  ]);

  section('Each rate change and part payment, on its own');
  colHead(['Entry', 'Interest effect', 'EMIs', 'EMI from then', 'EMI without it', '']);
  p.items.forEach((it) => {
    put([it.date + ' · ' + it.label, it.interest, it.months, it.emiNow == null ? '' : it.emiNow, it.emiWithout == null ? '' : it.emiWithout, ''],
      { fmt: [null, LOAN_SIGNED, '+0;-0;0', RPT_MONEY, RPT_MONEY] });
  });

  // Chart: original terms in grey; green if your changes save interest, red if they cost more.
  section('Balance over time');
  const chartRow = r;
  for (let i = 0; i < 22; i++) gap();
  const n = p.series.length;

  data.getRange(1, 1, n + 1, 3).setValues([['Date', 'Original terms', 'With your changes']].concat(
    p.series.map((s) => [Utilities.parseDate(s.date, TIME_ZONE, 'yyyy-MM-dd'), s.orig, s.now])));
  data.getRange(2, 1, n, 1).setNumberFormat('dd MMM yyyy');
  const colour = net > 0 ? LOAN_RED : net < 0 ? LOAN_GREEN : LOAN_GREY;
  const chart = sh.newChart()
    .setChartType(Charts.ChartType.LINE)
    .addRange(data.getRange(1, 1, n + 1, 3))
    .setPosition(chartRow, 1, 0, 0)
    .setOption('colors', [LOAN_GREY, colour])
    .setOption('legend', { position: 'bottom' })
    .setOption('hAxis', { format: 'MMM yy' })
    .setOption('vAxis', { format: '"₹"#,##0' })
    .setOption('width', 640)
    .setOption('height', 320)
    .build();
  sh.insertChart(chart);
}