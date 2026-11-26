import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Globe2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  BASE_CURRENCIES,
  CURRENCIES,
  CURRENCY_LIST,
  computeRateToBase,
  convertCurrency,
  formatMoney,
} from '../lib/currency';
import { exportInvoiceToPdf, exportTableToPdf, exportToCsv } from '../lib/exportUtils';
import { todayIsoDate } from '../lib/validation';
import {
  BaseCurrency,
  PaymentMethod,
  PaymentStatus,
  SalesCategory,
  SupportedCurrency,
} from '../types/workspace';

export function SalesView() {
  const {
    isManager,
    settings,
    salesTransactions,
    baseCurrency,
    setBaseCurrency,
    fxRatesFromUSD,
    fxSource,
    fxUpdatedAt,
    refreshFxRates,
    saveSalesTransaction,
    updateSalesStatus,
    deleteSalesTransaction,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState<'all' | SupportedCurrency>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [showForm, setShowForm] = useState(false);

  const [invoiceNumber, setInvoiceNumber] = useState(`INV-2026-${String(salesTransactions.length + 104)}`);
  const [clientName, setClientName] = useState('');
  const [clientCountry, setClientCountry] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [category, setCategory] = useState<SalesCategory>('services');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(500);
  const [currency, setCurrency] = useState<SupportedCurrency>('EUR');
  const [customFxRate, setCustomFxRate] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wire_transfer');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [transactionDate, setTransactionDate] = useState(todayIsoDate());

  const activeFxRate = useMemo(() => {
    const parsed = Number(customFxRate);
    if (customFxRate.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    return computeRateToBase(currency, baseCurrency, fxRatesFromUSD);
  }, [currency, baseCurrency, fxRatesFromUSD, customFxRate]);

  const previewOriginalTotal = Number((quantity * unitPrice).toFixed(2));
  const previewBaseTotal = Number((previewOriginalTotal * activeFxRate).toFixed(2));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return salesTransactions.filter((tx) => {
      if (currencyFilter !== 'all' && tx.currency !== currencyFilter) return false;
      if (statusFilter !== 'all' && tx.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.invoiceNumber.toLowerCase().includes(q) ||
        tx.clientName.toLowerCase().includes(q) ||
        tx.clientCountry.toLowerCase().includes(q) ||
        tx.itemDescription.toLowerCase().includes(q)
      );
    });
  }, [salesTransactions, search, currencyFilter, statusFilter]);

  const totals = useMemo(() => {
    let paidBase = 0;
    let pendingBase = 0;
    for (const tx of filtered) {
      const converted = convertCurrency(tx.amountOriginal, tx.currency, baseCurrency, fxRatesFromUSD);
      if (tx.paymentStatus === 'paid') paidBase += converted;
      if (tx.paymentStatus === 'pending' || tx.paymentStatus === 'overdue') pendingBase += converted;
    }
    return {
      paidBase: Number(paidBase.toFixed(2)),
      pendingBase: Number(pendingBase.toFixed(2)),
      grossBase: Number((paidBase + pendingBase).toFixed(2)),
    };
  }, [filtered, baseCurrency, fxRatesFromUSD]);

  const revenueByCurrency = useMemo(() => {
    const map = new Map<SupportedCurrency, number>();
    for (const tx of filtered) {
      if (tx.paymentStatus === 'refunded') continue;
      const converted = convertCurrency(tx.amountOriginal, tx.currency, baseCurrency, fxRatesFromUSD);
      map.set(tx.currency, (map.get(tx.currency) || 0) + converted);
    }
    return Array.from(map.entries()).map(([curr, amount]) => ({
      currency: curr,
      SettledBase: Number(amount.toFixed(2)),
    }));
  }, [filtered, baseCurrency, fxRatesFromUSD]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSalesTransaction({
      invoiceNumber,
      clientName,
      clientCountry,
      itemDescription,
      category,
      quantity,
      unitPrice,
      currency,
      customFxRate: customFxRate ? Number(customFxRate) : undefined,
      paymentMethod,
      paymentStatus,
      transactionDate,
    });
    setClientName('');
    setClientCountry('');
    setItemDescription('');
    setCustomFxRate('');
    setInvoiceNumber(`INV-2026-${String(salesTransactions.length + 105)}`);
    setShowForm(false);
  };

  const handleExportCsv = () => {
    exportToCsv(
      `mavi-sales-ledger-${baseCurrency}-${todayIsoDate()}.csv`,
      [
        'Invoice',
        'Date',
        'Client',
        'Country',
        'Description',
        'Category',
        'Original Amount',
        'Currency',
        `Converted (${baseCurrency})`,
        'Method',
        'Status',
      ],
      filtered.map((tx) => [
        tx.invoiceNumber,
        tx.transactionDate,
        tx.clientName,
        tx.clientCountry,
        tx.itemDescription,
        tx.category,
        tx.amountOriginal,
        tx.currency,
        convertCurrency(tx.amountOriginal, tx.currency, baseCurrency, fxRatesFromUSD),
        tx.paymentMethod,
        tx.paymentStatus,
      ])
    );
  };

  const handleExportPdf = () => {
    exportTableToPdf({
      title: `Multi-Currency Business Sales Ledger (${baseCurrency})`,
      subtitle: `FX Feed: ${fxSource.toUpperCase()} · ${fxUpdatedAt}`,
      filename: `mavi-sales-ledger-${baseCurrency}-${todayIsoDate()}.pdf`,
      landscape: true,
      summaryItems: [
        { label: `Paid Revenue (${baseCurrency})`, value: formatMoney(totals.paidBase, baseCurrency) },
        { label: `Pending / Due (${baseCurrency})`, value: formatMoney(totals.pendingBase, baseCurrency) },
        { label: `Total Pipeline (${baseCurrency})`, value: formatMoney(totals.grossBase, baseCurrency) },
        { label: 'Invoices Listed', value: String(filtered.length) },
      ],
      headers: ['Invoice', 'Date', 'Client', 'Country', 'Original', `Equiv (${baseCurrency})`, 'Method', 'Status'],
      rows: filtered.map((tx) => [
        tx.invoiceNumber,
        tx.transactionDate,
        tx.clientName,
        tx.clientCountry,
        formatMoney(tx.amountOriginal, tx.currency),
        formatMoney(convertCurrency(tx.amountOriginal, tx.currency, baseCurrency, fxRatesFromUSD), baseCurrency),
        tx.paymentMethod.replace('_', ' '),
        tx.paymentStatus,
      ]),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Business Sales & Multi-Currency Billing
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Process international sales in 10 currencies with real-time FX conversion into {baseCurrency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={baseCurrency}
            onChange={(e) => setBaseCurrency(e.target.value as BaseCurrency)}
            aria-label="Reporting base currency"
            className="h-9 px-3 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A]"
          >
            {BASE_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                Report in {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={refreshFxRates}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync FX ({fxSource === 'live' ? 'Live' : 'Standard'})
          </button>

          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Sale / Invoice
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* New International Sale Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold">Create Multi-Currency Sale / Invoice</h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Invoice Number
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Client / Organization
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Aegean Logistics Ltd."
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Client Country
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={clientCountry}
                onChange={(e) => setClientCountry(e.target.value)}
                placeholder="Germany, UAE, Japan..."
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Transaction Date
              </label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Item / Service Description
              </label>
              <input
                type="text"
                required
                maxLength={240}
                value={itemDescription}
                onChange={(e) => setItemDescription(e.target.value)}
                placeholder="Annual training license, consulting hours, or product bundle"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SalesCategory)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="services">Services</option>
                <option value="tuition">Tuition</option>
                <option value="consulting">Consulting</option>
                <option value="training">Training</option>
                <option value="software">Software</option>
                <option value="merchandise">Merchandise</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="wire_transfer">International Wire / SWIFT</option>
                <option value="wise">Wise Multi-Currency</option>
                <option value="card">Credit / Debit Card</option>
                <option value="paypal">PayPal Global</option>
                <option value="invoice_net30">Invoice Net-30</option>
                <option value="cash">Cash</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Invoice Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                {CURRENCY_LIST.map((c) => (
                  <option key={c} value={c}>
                    {c} — {CURRENCIES[c].name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                max={10000}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Unit Price ({currency})
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                FX Rate (1 {currency} → {baseCurrency})
              </label>
              <input
                type="number"
                step="0.000001"
                min="0.000001"
                value={customFxRate}
                onChange={(e) => setCustomFxRate(e.target.value)}
                placeholder={String(computeRateToBase(currency, baseCurrency, fxRatesFromUSD))}
                className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span>
                Invoice Total:{' '}
                <strong className="font-mono text-sm text-slate-900 dark:text-white">
                  {formatMoney(previewOriginalTotal, currency)}
                </strong>
              </span>
              <span className="text-slate-500">
                Converted ({baseCurrency}):{' '}
                <strong className="font-mono text-sm text-brand">
                  {formatMoney(previewBaseTotal, baseCurrency)}
                </strong>
              </span>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer"
              >
                Record International Sale
              </button>
            </div>
          </div>
        </form>
      )}

      {/* KPI Summary & Currency Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Settled Revenue ({baseCurrency})
            </p>
            <p className="text-2xl font-display font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
              {formatMoney(totals.paidBase, baseCurrency)}
            </p>
          </div>
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Outstanding Receivables ({baseCurrency})
            </p>
            <p className="text-2xl font-display font-bold tabular-nums text-amber-700 dark:text-amber-400 mt-1">
              {formatMoney(totals.pendingBase, baseCurrency)}
            </p>
          </div>
        </div>

        <section className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold">
              Volume by Transaction Currency (Converted to {baseCurrency})
            </h2>
            <span className="text-xs text-slate-500 font-mono">
              {revenueByCurrency.length} active currencies
            </span>
          </div>
          <div className="h-44 w-full">
            {revenueByCurrency.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                Record a sale to visualize multi-currency breakdown.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByCurrency} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="currency" tick={{ fontSize: 12 }} stroke="#94A3B8" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#94A3B8" />
                  <Tooltip
                    formatter={(val) => formatMoney(Number(val), baseCurrency)}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="SettledBase" fill="var(--mavi-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, client, or country..."
            className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value as 'all' | SupportedCurrency)}
            className="h-9 px-3 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="all">All Currencies</option>
            {CURRENCY_LIST.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}
            className="h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
          >
            <option value="all">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No sales transactions match your filters. Create an international invoice above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-4">Client & Region</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4 text-right">Original</th>
                  <th className="py-3 px-4 text-right">Equiv ({baseCurrency})</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filtered.map((tx) => {
                  const equivBase = convertCurrency(
                    tx.amountOriginal,
                    tx.currency,
                    baseCurrency,
                    fxRatesFromUSD
                  );
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <p className="font-mono text-xs font-semibold text-brand">
                          {tx.invoiceNumber}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">{tx.transactionDate}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{tx.clientName}</p>
                        <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                          <Globe2 className="w-3 h-3" />
                          {tx.clientCountry} · {tx.paymentMethod.replace('_', ' ')}
                        </p>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <p className="text-slate-700 dark:text-slate-300 truncate">{tx.itemDescription}</p>
                        <p className="text-xs text-slate-500 capitalize">
                          {tx.category} · Qty {tx.quantity}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100">
                        {formatMoney(tx.amountOriginal, tx.currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-brand">
                        {formatMoney(equivBase, baseCurrency)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium capitalize ${
                            tx.paymentStatus === 'paid'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : tx.paymentStatus === 'overdue' || tx.paymentStatus === 'refunded'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {tx.paymentStatus === 'paid' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : tx.paymentStatus === 'overdue' || tx.paymentStatus === 'refunded' ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {tx.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {tx.paymentStatus === 'pending' && (
                            <button
                              type="button"
                              onClick={() => updateSalesStatus(tx, 'paid')}
                              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => exportInvoiceToPdf(tx, settings.brandName)}
                            title="Download Invoice PDF"
                            aria-label={`Download PDF invoice ${tx.invoiceNumber}`}
                            className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          {isManager && (
                            <button
                              type="button"
                              onClick={() => deleteSalesTransaction(tx.id)}
                              aria-label={`Delete ${tx.invoiceNumber}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
