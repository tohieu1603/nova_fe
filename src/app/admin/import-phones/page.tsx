'use client';

import { useState, useCallback, useRef } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { adminApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Download,
  Phone,
  Users,
  Trash2,
} from 'lucide-react';

interface ImportResult {
  success: boolean;
  summary?: {
    total_rows: number;
    imported: number;
    skipped_duplicates: number;
    invalid: number;
  };
  errors?: string[];
  error?: string;
}

export default function ImportPhonesPage() {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file selection
  const handleFileSelect = (selectedFile: File) => {
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
      'application/vnd.ms-excel', // xls
      'text/csv',
    ];
    const validExtensions = ['.xlsx', '.xls', '.csv'];

    const isValidType = validTypes.includes(selectedFile.type) ||
      validExtensions.some(ext => selectedFile.name.toLowerCase().endsWith(ext));

    if (!isValidType) {
      toast.error('Chỉ chấp nhận file Excel (.xlsx, .xls) hoặc CSV');
      return;
    }

    setFile(selectedFile);
    setResult(null);
  };

  // Handle drag and drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  // Import file
  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    setResult(null);

    try {
      const data = await adminApi.importPhones(file);
      setResult(data);

      if (data.success) {
        toast.success(`Import thành công: ${data.summary?.imported || 0} số điện thoại`);
      } else {
        toast.error(data.error || 'Import thất bại');
      }
    } catch (error) {
      console.error('Import failed:', error);
      toast.error('Import thất bại');
      setResult({ success: false, error: 'Đã xảy ra lỗi khi import' });
    } finally {
      setImporting(false);
    }
  };

  // Reset
  const handleReset = () => {
    setFile(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Download sample template
  const handleDownloadTemplate = () => {
    const csvContent = 'phone,name\n0901234567,Nguyen Van A\n0912345678,Tran Thi B\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'template_import_sdt.csv';
    link.click();
  };

  return (
    <AdminLayout
      title="Import SĐT"
      subtitle="Import danh sách số điện thoại từ Excel/CSV"
    >
      <div className="max-w-3xl mx-auto">
        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <h3 className="font-medium text-blue-900 mb-2">Hướng dẫn</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>- File hỗ trợ: Excel (.xlsx, .xls) hoặc CSV</li>
            <li>- Cột bắt buộc: phone / sdt / số điện thoại</li>
            <li>- Cột tùy chọn: name / ten / tên</li>
            <li>- Số điện thoại Việt Nam: 10 số, bắt đầu bằng 0</li>
            <li>- SĐT đã tồn tại sẽ bị bỏ qua</li>
          </ul>
          <button
            onClick={handleDownloadTemplate}
            className="mt-3 inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            <Download className="w-4 h-4" />
            Tải file mẫu CSV
          </button>
        </div>

        {/* Upload Zone */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            dragOver
              ? 'border-indigo-500 bg-indigo-50'
              : file
              ? 'border-green-500 bg-green-50'
              : 'border-gray-300 hover:border-indigo-400'
          }`}
        >
          {file ? (
            <div className="flex flex-col items-center">
              <FileSpreadsheet className="w-12 h-12 text-green-500 mb-3" />
              <p className="font-medium text-gray-900 mb-1">{file.name}</p>
              <p className="text-sm text-gray-500 mb-4">
                {(file.size / 1024).toFixed(1)} KB
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleImport}
                  disabled={importing}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {importing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Đang import...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Import
                    </>
                  )}
                </button>
                <button
                  onClick={handleReset}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Upload className="w-12 h-12 text-gray-400 mb-3" />
              <p className="font-medium text-gray-700 mb-1">
                Kéo thả file vào đây
              </p>
              <p className="text-sm text-gray-500 mb-4">hoặc</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Chọn file
              </button>
            </div>
          )}
        </div>

        {/* Result */}
        {result && (
          <div className={`mt-6 rounded-xl p-6 ${
            result.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}>
            <div className="flex items-start gap-4">
              {result.success ? (
                <CheckCircle2 className="w-8 h-8 text-green-500 flex-shrink-0" />
              ) : (
                <XCircle className="w-8 h-8 text-red-500 flex-shrink-0" />
              )}

              <div className="flex-1">
                <h3 className={`font-semibold text-lg mb-3 ${
                  result.success ? 'text-green-900' : 'text-red-900'
                }`}>
                  {result.success ? 'Import thành công!' : 'Import thất bại'}
                </h3>

                {result.success && result.summary && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-gray-900">
                        {result.summary.total_rows}
                      </p>
                      <p className="text-sm text-gray-500">Tổng dòng</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {result.summary.imported}
                      </p>
                      <p className="text-sm text-gray-500">Đã import</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-yellow-600">
                        {result.summary.skipped_duplicates}
                      </p>
                      <p className="text-sm text-gray-500">Trùng lặp</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-red-600">
                        {result.summary.invalid}
                      </p>
                      <p className="text-sm text-gray-500">Không hợp lệ</p>
                    </div>
                  </div>
                )}

                {result.error && (
                  <p className="text-red-700">{result.error}</p>
                )}

                {result.errors && result.errors.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-medium text-yellow-800 mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Lỗi chi tiết ({result.errors.length})
                    </h4>
                    <ul className="text-sm text-yellow-700 space-y-1 max-h-32 overflow-y-auto">
                      {result.errors.map((err, i) => (
                        <li key={i}>- {err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {result.success && (
              <div className="mt-4 pt-4 border-t border-green-200">
                <button
                  onClick={handleReset}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Import thêm file khác
                </button>
              </div>
            )}
          </div>
        )}

        {/* Quick Stats */}
        <div className="mt-8 grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <Phone className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Định dạng hỗ trợ</p>
                <p className="font-medium text-gray-900">.xlsx, .xls, .csv</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tự động tạo</p>
                <p className="font-medium text-gray-900">Khách hàng mới</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
