import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  MapPin,
  Mic,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { requestImageDescription } from '../lib/memoriesService.ts';
import { VoicePlayer } from './VoicePlayer.tsx';
import {
  formatFileSizeArabic,
  getTodayIsoDate,
  MEMORY_CATEGORIES,
  MEMORY_LIMITS,
  validateImageFile,
  validateMemoryFields,
} from '../lib/validation.ts';
import type { MemoryCategory, MemoryRecord, MemoryValidationErrors } from '../types/memory.ts';

interface MemoryFormModalProps {
  isOpen: boolean;
  editingMemory: MemoryRecord | null;
  defaultAutoOrganize: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description: string;
    memoryDate: string;
    category: MemoryCategory;
    location: string;
    isFavorite: boolean;
    imageFile: File | null;
    existingImageUrl: string;
    removeExistingImage: boolean;
    audioBlob: Blob | null;
    existingAudioUrl: string;
    removeExistingAudio: boolean;
    autoOrganize: boolean;
  }) => Promise<void>;
}

export function MemoryFormModal({
  isOpen,
  editingMemory,
  defaultAutoOrganize,
  onClose,
  onSubmit,
}: MemoryFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [memoryDate, setMemoryDate] = useState(getTodayIsoDate());
  const [category, setCategory] = useState<MemoryCategory>('شخصي');
  const [location, setLocation] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [autoOrganize, setAutoOrganize] = useState(defaultAutoOrganize);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [errors, setErrors] = useState<MemoryValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string>('');
  const [removeExistingAudio, setRemoveExistingAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  // AI photo description states (user can enable, trigger, cancel mid-flight, or revert to write manually)
  const [aiDescribing, setAiDescribing] = useState(false);
  const [aiDescribeError, setAiDescribeError] = useState<string | null>(null);
  const [previousDescriptionBeforeAi, setPreviousDescriptionBeforeAi] = useState<string | null>(null);
  const describeAbortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function startRecording() {
    try {
      setSubmitError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioPreviewUrl(url);
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setSubmitError('تعذر الوصول إلى الميكروفون. يرجى التحقق من أذونات المتصفح.');
      setIsRecording(false);
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  }

  function deleteRecordedAudio() {
    if (audioPreviewUrl && audioPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    setAudioBlob(null);
    setAudioPreviewUrl('');
    if (editingMemory && editingMemory.audioUrl) {
      setRemoveExistingAudio(true);
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    if (editingMemory) {
      setTitle(editingMemory.title);
      setDescription(editingMemory.description);
      setMemoryDate(editingMemory.memoryDate);
      setCategory(editingMemory.category);
      setLocation(editingMemory.location);
      setIsFavorite(editingMemory.isFavorite);
      setPreviewUrl(editingMemory.imageUrl);
      setAudioPreviewUrl(editingMemory.audioUrl ?? '');
      setAutoOrganize(defaultAutoOrganize);
    } else {
      setTitle('');
      setDescription('');
      setMemoryDate(getTodayIsoDate());
      setCategory('شخصي');
      setLocation('');
      setIsFavorite(false);
      setPreviewUrl('');
      setAudioPreviewUrl('');
      setAutoOrganize(defaultAutoOrganize);
    }
    setSelectedFile(null);
    setRemoveExistingImage(false);
    setAudioBlob(null);
    setRemoveExistingAudio(false);
    setIsRecording(false);
    setRecordingSeconds(0);
    clearInterval(timerRef.current);
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
    setAiDescribing(false);
    setAiDescribeError(null);
    setPreviousDescriptionBeforeAi(null);
    describeAbortRef.current?.abort();
    describeAbortRef.current = null;
  }, [isOpen, editingMemory, defaultAutoOrganize]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) {
        describeAbortRef.current?.abort();
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  useEffect(() => {
    return () => {
      describeAbortRef.current?.abort();
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const hasPhoto = Boolean(previewUrl);

  async function runAiImageDescribe(targetFile: File | null, targetImageUrl: string) {
    describeAbortRef.current?.abort();
    const controller = new AbortController();
    describeAbortRef.current = controller;

    setAiDescribing(true);
    setAiDescribeError(null);

    const snapshotBeforeAi = description;

    try {
      const result = await requestImageDescription({
        file: targetFile,
        imageUrl: targetFile ? undefined : targetImageUrl,
        hint: title.trim() || description.trim(),
        signal: controller.signal,
      });

      setPreviousDescriptionBeforeAi(snapshotBeforeAi);
      setDescription(result.description);
      if (!title.trim() && result.suggestedTitle) {
        setTitle(result.suggestedTitle);
      }
      if (!editingMemory && category === 'شخصي' && result.suggestedCategory) {
        setCategory(result.suggestedCategory);
      }
      setErrors((prev) => ({ ...prev, description: undefined, title: undefined }));
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setAiDescribeError(
        err instanceof Error
          ? err.message
          : 'تعذر وصف الصورة تلقائيًا حاليًا. يمكنك كتابة الوصف بنفسك أدناه.'
      );
    } finally {
      if (describeAbortRef.current === controller) {
        describeAbortRef.current = null;
      }
      setAiDescribing(false);
    }
  }

  function handleCancelAiDescribe() {
    describeAbortRef.current?.abort();
    describeAbortRef.current = null;
    setAiDescribing(false);
  }

  function handleRevertAiDescription() {
    if (previousDescriptionBeforeAi !== null) {
      setDescription(previousDescriptionBeforeAi);
    } else {
      setDescription('');
    }
    setPreviousDescriptionBeforeAi(null);
    setAiDescribeError(null);
  }

  function handleToggleAiMode(enableAi: boolean) {
    setAutoOrganize(enableAi);
    setAiDescribeError(null);
    if (!enableAi) {
      handleCancelAiDescribe();
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;

    const fileError = validateImageFile(file);
    if (fileError) {
      setErrors((prev) => ({ ...prev, image: fileError }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setErrors((prev) => ({ ...prev, image: undefined }));
    setAiDescribeError(null);
    setSelectedFile(file);
    setRemoveExistingImage(false);
    setPreviewUrl(URL.createObjectURL(file));

    // If user has AI enabled and hasn't typed a description yet, offer immediate AI description
    if (autoOrganize && !description.trim()) {
      void runAiImageDescribe(file, '');
    }
  }

  function handleRemoveImage() {
    handleCancelAiDescribe();
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setRemoveExistingImage(true);
    setAiDescribeError(null);
    setPreviousDescriptionBeforeAi(null);
    setErrors((prev) => ({ ...prev, image: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (selectedFile) {
      const fileError = validateImageFile(selectedFile);
      if (fileError) {
        setErrors({ image: fileError });
        return;
      }
    }

    let nextTitle = title.trim();
    let nextDescription = description.trim();
    let nextCategory = category;

    if (hasPhoto && !nextDescription && autoOrganize) {
      setSubmitting(true);
      setAiDescribing(true);
      setAiDescribeError(null);
      try {
        const result = await requestImageDescription({
          file: selectedFile,
          imageUrl: selectedFile ? undefined : removeExistingImage ? '' : editingMemory?.imageUrl ?? '',
          hint: nextTitle,
        });
        nextDescription = result.description;
        setDescription(result.description);
        if (!nextTitle && result.suggestedTitle) {
          nextTitle = result.suggestedTitle;
          setTitle(result.suggestedTitle);
        }
        if (!editingMemory && category === 'شخصي' && result.suggestedCategory) {
          nextCategory = result.suggestedCategory;
          setCategory(result.suggestedCategory);
        }
      } catch {
        // Non-fatal: still allow saving the photo even if AI description fails
      } finally {
        setAiDescribing(false);
      }
    }

    if (hasPhoto && !nextTitle) {
      nextTitle = 'لقطة مصورة';
    }

    const validation = validateMemoryFields({
      title: nextTitle,
      description: nextDescription,
      memoryDate,
      category: nextCategory,
      location,
      isFavorite,
      imageUrl: removeExistingImage ? '' : editingMemory?.imageUrl ?? '',
      hasImage: hasPhoto,
    });

    if (!validation.valid) {
      setSubmitting(false);
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      await onSubmit({
        title: validation.sanitized.title,
        description: validation.sanitized.description,
        memoryDate: validation.sanitized.memoryDate,
        category: validation.sanitized.category,
        location: validation.sanitized.location,
        isFavorite: validation.sanitized.isFavorite,
        imageFile: selectedFile,
        existingImageUrl: editingMemory?.imageUrl ?? '',
        removeExistingImage,
        audioBlob,
        existingAudioUrl: editingMemory?.audioUrl ?? '',
        removeExistingAudio,
        autoOrganize,
      });
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'حدث خطأ أثناء حفظ الذكرى. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="memory-form-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="memory-form-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 dark:bg-slate-950/75 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              handleCancelAiDescribe();
              onClose();
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-gradient-to-br from-rose-50/95 via-orange-50/85 to-amber-50/80 dark:from-slate-900 dark:via-rose-950/35 dark:to-slate-900 border border-rose-200/80 dark:border-rose-900/60 rounded-t-2xl sm:rounded-2xl shadow-lg"
          >
        <div className="sticky top-0 z-10 bg-gradient-to-l from-rose-100/95 via-pink-50/90 to-orange-100/90 dark:from-rose-950/60 dark:via-slate-900 dark:to-orange-950/45 border-b border-rose-200/80 dark:border-rose-900/60 px-5 py-3.5 flex items-center justify-between gap-4">
          <h2 id="memory-form-title" className="text-base sm:text-lg font-bold text-rose-700 dark:text-rose-400">
            {editingMemory ? 'تعديل الصورة والذكرى' : 'إضافة صورة وذكرى'}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              handleCancelAiDescribe();
              onClose();
            }}
            aria-label="إغلاق النموذج"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-4 sm:p-5 space-y-4" noValidate>
          {submitError && (
            <div
              role="alert"
              className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-2.5 text-xs sm:text-sm text-red-800 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p>{submitError}</p>
            </div>
          )}

          {/* 1. Primary Photo Picker & User-Controlled AI Image Description */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                الصورة
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                JPEG · PNG · WebP — حتى 5 ميجابايت
              </span>
            </div>

            {previewUrl ? (
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800">
                <div className="aspect-[16/9] max-h-52 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={previewUrl}
                    alt="معاينة الصورة المرفقة"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-3.5 py-2 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    {selectedFile
                      ? `${selectedFile.name} (${formatFileSizeArabic(selectedFile.size)})`
                      : 'صورة مرفقة حاليًا'}
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400 hover:text-red-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إزالة</span>
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="memory-image-input"
                className="flex flex-col items-center justify-center gap-1.5 p-5 border border-dashed border-rose-300 dark:border-rose-900/60 hover:border-rose-500 dark:hover:border-rose-400 rounded-xl bg-rose-50/35 dark:bg-rose-950/15 hover:bg-rose-50/70 dark:hover:bg-rose-950/25 transition-colors cursor-pointer text-xs sm:text-sm text-slate-600 dark:text-slate-300"
              >
                <ImagePlus className="w-6 h-6 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  اضغط لاختيار صورة من جهازك
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  يمكنك وصف الصورة أو الشخص بنفسك أو تفعيل الذكاء الاصطناعي لوصفها
                </span>
              </label>
            )}

            <input
              ref={fileInputRef}
              id="memory-image-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />

            {errors.image && (
              <p className="text-xs text-red-700 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.image}</span>
              </p>
            )}

            {/* Voice Memory Recording Section */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Mic className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  التسجيل الصوتي للذكرى (اختياري)
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  سجل صوتك للتعبير عن اللحظة
                </span>
              </div>

              {audioPreviewUrl ? (
                <VoicePlayer audioUrl={audioPreviewUrl} onDelete={deleteRecordedAudio} />
              ) : isRecording ? (
                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900 text-rose-800 dark:text-rose-300">
                  <div className="flex items-center gap-2.5">
                    <div className="w-3 h-3 rounded-full bg-rose-600 animate-ping" />
                    <span className="text-xs font-bold">
                      جاري التسجيل... ({recordingSeconds} ثوانٍ)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="px-3 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                  >
                    إيقاف التسجيل
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 p-3 border border-dashed border-indigo-300 dark:border-indigo-900/60 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-indigo-50/80 transition-colors text-xs font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  <span>إضافة تسجيل صوتي (بدء التسجيل)</span>
                </button>
              )}
            </div>

            {/* User Switch: Enable AI to describe photo/person OR Cancel/Manual description */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  وصف الصورة والشخص بالذكاء الاصطناعي
                </span>
                <div
                  role="group"
                  aria-label="حالة الذكاء الاصطناعي لوصف الصورة"
                  className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-lg"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleAiMode(true)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      autoOrganize
                        ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    تفعيل الذكاء
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAiMode(false)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      !autoOrganize
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    إلغاء (وصف بنفسي)
                  </button>
                </div>
              </div>

              {autoOrganize && hasPhoto && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {aiDescribing ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        <span>جاري وصف الصورة...</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelAiDescribe}
                        className="px-2.5 py-1 text-xs font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        إلغاء التحليل
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          void runAiImageDescribe(
                            selectedFile,
                            removeExistingImage ? '' : editingMemory?.imageUrl ?? ''
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {description.trim()
                            ? 'إعادة وصف الصورة بالذكاء الاصطناعي'
                            : 'وصف الصورة بالذكاء الاصطناعي'}
                        </span>
                      </button>

                      {previousDescriptionBeforeAi !== null && (
                        <button
                          type="button"
                          onClick={handleRevertAiDescription}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>إلغاء الوصف الآلي</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              {aiDescribeError && (
                <p role="alert" className="text-xs text-red-700 dark:text-red-400 flex items-start gap-1.5 pt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{aiDescribeError}</span>
                </p>
              )}

              {!autoOrganize && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  تم إيقاف الوصف والتلخيص الآلي؛ يمكنك كتابة وصف الصورة والشخص بنفسك أدناه بحرية.
                </p>
              )}
            </div>
          </div>

          {/* 2. Description field */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor="memory-description" className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                وصف الصورة أو الذكرى{' '}
                {hasPhoto ? (
                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                    (اختياري — سيصفها الذكاء الاصطناعي تلقائيًا)
                  </span>
                ) : (
                  <span className="text-red-600">*</span>
                )}
              </label>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-tabular">
                {description.trim().length} / {MEMORY_LIMITS.DESCRIPTION_MAX}
              </span>
            </div>
            <textarea
              id="memory-description"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              placeholder={
                hasPhoto
                  ? 'اختياري: اتركه فارغًا ليصف الذكاء الاصطناعي الصورة تلقائيًا، أو أضف ملاحظتك...'
                  : 'اكتب وصفًا للصورة أو الشخص أو الموقف، أو اختر صورة ليصفها الذكاء الاصطناعي...'
              }
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'memory-description-error' : undefined}
              className={`w-full p-3 rounded-lg border text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed transition-colors resize-y ${
                errors.description
                  ? 'border-red-400 bg-red-50/40 dark:bg-red-950/20 focus:border-red-600'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 focus:border-blue-700 dark:focus:border-blue-500'
              }`}
            />
            {errors.description && (
              <p
                id="memory-description-error"
                className="mt-1 text-xs text-red-700 dark:text-red-400 flex items-center gap-1"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.description}</span>
              </p>
            )}
          </div>

          {/* 3. Title */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor="memory-title" className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                العنوان{' '}
                {hasPhoto ? (
                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                    (اختياري مع الصورة)
                  </span>
                ) : (
                  <span className="text-red-600">*</span>
                )}
              </label>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-tabular">
                {title.trim().length} / {MEMORY_LIMITS.TITLE_MAX}
              </span>
            </div>
            <input
              id="memory-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              maxLength={MEMORY_LIMITS.TITLE_MAX + 10}
              placeholder="مثال: رحلة إلى الجبل"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'memory-title-error' : undefined}
              className={`w-full h-10 px-3 rounded-lg border text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors ${
                errors.title
                  ? 'border-red-400 bg-red-50/40 dark:bg-red-950/20 focus:border-red-600'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 focus:border-blue-700 dark:focus:border-blue-500'
              }`}
            />
            {errors.title && (
              <p id="memory-title-error" className="mt-1 text-xs text-red-700 dark:text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.title}</span>
              </p>
            )}
          </div>

          {/* 4. Date & Location row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="memory-date" className="block text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                التاريخ <span className="text-red-600">*</span>
              </label>
              <input
                id="memory-date"
                type="date"
                value={memoryDate}
                onChange={(e) => {
                  setMemoryDate(e.target.value);
                  if (errors.memoryDate) setErrors((prev) => ({ ...prev, memoryDate: undefined }));
                }}
                aria-invalid={Boolean(errors.memoryDate)}
                aria-describedby={errors.memoryDate ? 'memory-date-error' : undefined}
                className={`w-full h-10 px-3 rounded-lg border text-sm font-tabular text-slate-900 dark:text-slate-100 transition-colors ${
                  errors.memoryDate
                    ? 'border-red-400 bg-red-50/40 dark:bg-red-950/20 focus:border-red-600'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 focus:border-blue-700 dark:focus:border-blue-500'
                }`}
              />
              {errors.memoryDate && (
                <p id="memory-date-error" className="mt-1 text-xs text-red-700 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.memoryDate}</span>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="memory-location" className="block text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                المكان <span className="text-[11px] font-normal text-slate-500">(اختياري)</span>
              </label>
              <div className="relative">
                <MapPin
                  className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="memory-location"
                  type="text"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (errors.location) setErrors((prev) => ({ ...prev, location: undefined }));
                  }}
                  maxLength={MEMORY_LIMITS.LOCATION_MAX}
                  placeholder="مثال: أبها، المنزل..."
                  className="w-full h-10 pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 focus:border-blue-700 dark:focus:border-blue-500 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
                />
              </div>
              {errors.location && (
                <p className="mt-1 text-xs text-red-700 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.location}</span>
                </p>
              )}
            </div>
          </div>

          {/* 5. Category segmented selector & Favorite toggle */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                التصنيف
              </span>
              <button
                type="button"
                onClick={() => setIsFavorite((v) => !v)}
                aria-pressed={isFavorite}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isFavorite
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
                <span>{isFavorite ? 'في المفضلة' : 'إضافة للمفضلة'}</span>
              </button>
            </div>
            <div
              role="group"
              aria-label="تصنيف الذكرى"
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl"
            >
              {MEMORY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === cat
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                handleCancelAiDescribe();
                onClose();
              }}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting || aiDescribing}
              className="inline-flex items-center justify-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-l from-rose-600 to-orange-600 hover:from-rose-700 hover:to-orange-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <span>{editingMemory ? 'حفظ التعديلات' : 'حفظ الصورة والذكرى'}</span>
              )}
            </button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
