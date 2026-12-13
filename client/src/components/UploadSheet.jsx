import { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileUp,
  Home,
  Lock,
  PlusCircle,
  Trash2,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { queueOfflineUpload } from '../offline/db.js';
import { FOLDERS } from '../utils/folders.js';
import { compressSingleImageFile, convertImagesToSinglePdf } from '../utils/imageAndPdf.js';
import { CameraModal } from './CameraModal.jsx';

export function UploadSheet({ onSuccess }) {
  const { t } = useTranslation();
  const { isOnline } = useAuth();

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [folder, setFolder] = useState('Aadhaar');
  const [visibility, setVisibility] = useState('private');
  const [tags, setTags] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleChooseFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setStatus('');
    setSelectedFiles(files);
    if (!title && files[0]) {
      setTitle(files[0].name.replace(/\.[^.]+$/, ''));
    }
    e.target.value = '';
  };

  const handleCapturePhoto = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    setStatus('');
    setSelectedFiles((prev) => {
      // If previous files are images, append so multiple camera shots combine into 1 PDF!
      const onlyImages = prev.filter((f) => f.type.startsWith('image/'));
      return [...onlyImages, ...files];
    });
    e.target.value = '';
  };

  const handleCameraCaptured = (files) => {
    if (!files || files.length === 0) return;
    setError('');
    setStatus('');
    setSelectedFiles((prev) => {
      const onlyImages = prev.filter((f) => f.type.startsWith('image/'));
      return [...onlyImages, ...files];
    });
  };

  const clearSelection = () => {
    setSelectedFiles([]);
    setProgress(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      setError('Please take a photo or choose a file first.');
      return;
    }

    setSubmitting(true);
    setError('');
    setStatus(t('upload.compressing'));
    setProgress(0);

    try {
      let uploadFile;
      const allImages = selectedFiles.every((f) => f.type.startsWith('image/') && !f.type.includes('heic') && !f.type.includes('heif'));

      if (allImages && selectedFiles.length >= 1) {
        // Convert single or multiple photographed pages into a single clean PDF (and compress on canvas!)
        uploadFile = await convertImagesToSinglePdf(selectedFiles, title || 'Kelaginamani-Document');
      } else if (selectedFiles[0].type.startsWith('image/')) {
        uploadFile = await compressSingleImageFile(selectedFiles[0]);
      } else {
        uploadFile = selectedFiles[0];
      }

      if (uploadFile.size > 25 * 1024 * 1024) {
        throw new Error('File exceeds the 25 MB limit even after compression.');
      }

      const finalTitle = title.trim() || uploadFile.name.replace(/\.[^.]+$/, '');

      if (!isOnline) {
        await queueOfflineUpload({
          file: uploadFile,
          title: finalTitle,
          folder,
          visibility,
          tags,
          expiryDate,
        });
        setStatus(t('upload.offlineQueuedSuccess'));
        setSelectedFiles([]);
        setTitle('');
        setTags('');
        setExpiryDate('');
        setSubmitting(false);
        return;
      }

      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('title', finalTitle);
      formData.append('folder', folder);
      formData.append('visibility', visibility);
      if (tags.trim()) formData.append('tags', tags.trim());
      if (expiryDate) formData.append('expiryDate', expiryDate);

      await api.post('/api/documents', formData, {
        onUploadProgress: (evt) => {
          if (evt.total) {
            const pct = Math.round((evt.loaded * 100) / evt.total);
            setProgress(pct);
            setStatus(t('upload.uploading', { progress: pct }));
          }
        },
      });

      setStatus(t('upload.success'));
      setSelectedFiles([]);
      setTitle('');
      setTags('');
      setExpiryDate('');
      setProgress(100);
      onSuccess?.();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'Upload failed. Please try again.');
      setStatus('');
    } finally {
      setSubmitting(false);
    }
  };

  const visibilityOptions = [
    { id: 'private', icon: Lock, label: t('visibility.private'), desc: t('visibility.privateDesc') },
    { id: 'household', icon: Home, label: t('visibility.household'), desc: t('visibility.householdDesc') },
    { id: 'family', icon: Users, label: t('visibility.family'), desc: t('visibility.familyDesc') },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border-2 border-[#E7DEC8] bg-white p-5 shadow-vault sm:p-7">
      {/* Camera & File Picker Buttons */}
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setCameraOpen(true)}
          className="touch-target flex min-h-[76px] items-center justify-center gap-3 rounded-2xl border-2 border-[#1F2A5C] bg-[#1F2A5C] px-5 py-4 text-lg font-bold text-white shadow transition hover:bg-[#2a3875]"
        >
          <Camera className="h-7 w-7 text-[#C8A24A]" />
          <span>{selectedFiles.length > 0 && selectedFiles[0]?.type?.startsWith('image/') ? t('upload.addMorePhotos') : t('upload.takePhoto')}</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="touch-target flex min-h-[76px] items-center justify-center gap-3 rounded-2xl border-2 border-[#C8A24A] bg-[#FFF8E6] px-5 py-4 text-lg font-bold text-[#1F2A5C] transition hover:bg-[#f9ecc8]"
        >
          <FileUp className="h-7 w-7 text-[#1F2A5C]" />
          <span>{t('upload.chooseFile')}</span>
        </button>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleCapturePhoto}
          className="hidden"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,.docx,application/pdf,image/*"
          multiple
          onChange={handleChooseFiles}
          className="hidden"
        />
      </div>

      <p className="text-sm font-medium text-slate-600">{t('upload.supportedTypes')}</p>

      {/* Selected files preview */}
      {selectedFiles.length > 0 && (
        <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-emerald-950">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              {selectedFiles.every((f) => f.type.startsWith('image/')) ? (
                <span>{t('upload.photosCount', { count: selectedFiles.length })}</span>
              ) : (
                <span>{selectedFiles.map((f) => f.name).join(', ')}</span>
              )}
            </div>
            <button
              type="button"
              onClick={clearSelection}
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm font-semibold text-rose-700"
            >
              <Trash2 className="h-4 w-4" />
              <span>{t('upload.clearSelection')}</span>
            </button>
          </div>
          {selectedFiles.every((f) => f.type.startsWith('image/')) && (
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#1F2A5C] underline"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{t('upload.addMorePhotos')}</span>
            </button>
          )}
        </div>
      )}

      {/* Title */}
      <div>
        <label className="mb-1.5 block text-base font-bold text-[#1F2A5C]">
          {t('upload.titleLabel')}
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('upload.titlePlaceholder')}
          className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-lg focus:border-[#1F2A5C] focus:outline-none"
        />
      </div>

      {/* Folder Picker with Big Icons */}
      <div>
        <label className="mb-2 block text-base font-bold text-[#1F2A5C]">
          {t('upload.folderLabel')}
        </label>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {FOLDERS.map((item) => {
            const Icon = item.icon;
            const active = folder === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFolder(item.id)}
                className={`touch-target flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-3 text-center transition ${
                  active
                    ? 'border-[#1F2A5C] bg-[#1F2A5C] text-white shadow-md'
                    : 'border-slate-200 bg-[#FBF8F1] text-[#1F2A5C] hover:border-[#C8A24A]'
                }`}
              >
                <Icon className={`h-6 w-6 ${active ? 'text-[#C8A24A]' : 'text-[#1F2A5C]'}`} />
                <span className="text-sm font-bold leading-tight">{t(`folders.${item.id}`)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Visibility */}
      <div>
        <label className="mb-2 block text-base font-bold text-[#1F2A5C]">
          {t('upload.visibilityLabel')}
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          {visibilityOptions.map((opt) => {
            const Icon = opt.icon;
            const active = visibility === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVisibility(opt.id)}
                className={`touch-target flex flex-col items-start rounded-2xl border-2 p-4 text-left transition ${
                  active
                    ? 'border-[#1F2A5C] bg-[#FFF8E6] shadow-sm'
                    : 'border-slate-200 bg-white hover:border-[#C8A24A]'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-[#1F2A5C]">
                  <Icon className="h-5 w-5 text-[#C8A24A]" />
                  <span>{opt.label}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tags & Expiry Date */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-base font-bold text-[#1F2A5C]">
            {t('upload.tagsLabel')}
          </label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder={t('upload.tagsPlaceholder')}
            className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-base focus:border-[#1F2A5C] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-base font-bold text-[#1F2A5C]">
            {t('upload.expiryLabel')}
          </label>
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="min-h-[56px] w-full min-w-0 max-w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-base focus:border-[#1F2A5C] focus:outline-none"
          />
        </div>
      </div>

      {/* Progress Bar */}
      {submitting && (
        <div className="space-y-1.5">
          <div className="text-sm font-bold text-[#1F2A5C]">{status}</div>
          <div className="h-4 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-[#C8A24A] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {!submitting && status && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 font-bold text-emerald-900">
          {status}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 font-bold text-rose-900">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="touch-target flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl bg-[#1F2A5C] px-6 py-4 text-xl font-bold text-white shadow-lg transition hover:bg-[#2a3875] disabled:opacity-60"
      >
        <UploadCloud className="h-6 w-6 text-[#C8A24A]" />
        <span>{t('upload.submit')}</span>
      </button>

      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCaptureDone={handleCameraCaptured}
        onFallbackFilePicker={() => cameraInputRef.current?.click()}
      />
    </form>
  );
}
