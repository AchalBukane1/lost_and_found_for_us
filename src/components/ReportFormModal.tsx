import { useEffect, useRef, useState } from 'react';
import { X, Camera, Trash2, Info } from 'lucide-react';
import {
  CATEGORIES,
  LOCATIONS,
  type BackendMode,
  type CreateItemPayload,
  type HoldingType,
  type ItemType,
} from '../types';
import {
  isValidEmail,
  isValidPhone,
  isValidPin,
  resizeImageToJpegBase64,
  todayISO,
} from '../utils/helpers';

interface ReportFormModalProps {
  open: boolean;
  initialType: ItemType;
  backendMode: BackendMode;
  onClose: () => void;
  onSubmit: (payload: CreateItemPayload, previewUrl: string) => Promise<void>;
}

export function ReportFormModal({
  open,
  initialType,
  backendMode,
  onClose,
  onSubmit,
}: ReportFormModalProps) {
  const [type, setType] = useState<ItemType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [location, setLocation] = useState<string>(LOCATIONS[0]);
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [holding, setHolding] = useState<HoldingType>('with_me');
  const [place, setPlace] = useState('');
  const [department, setDepartment] = useState('');
  const [code, setCode] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [resizing, setResizing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setType(initialType);
      setError(null);
    }
  }, [open, initialType]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResizing(true);
    setError(null);
    try {
      const result = await resizeImageToJpegBase64(file, 800, 0.82);
      setImageBase64(result.base64);
      setPreviewUrl(result.previewUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process the selected photo.');
    } finally {
      setResizing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const resetForm = () => {
    setTitle('');
    setCategory(CATEGORIES[0]);
    setLocation(LOCATIONS[0]);
    setDate(todayISO());
    setDescription('');
    setName('');
    setEmail('');
    setPhone('');
    setPin('');
    setHolding('with_me');
    setPlace('');
    setDepartment('');
    setCode('');
    setImageBase64('');
    setPreviewUrl('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !description.trim() || !name.trim() || !email.trim() || !date) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Phone number must be empty or exactly 10 digits.');
      return;
    }
    if (!isValidPin(pin)) {
      setError('Choose a 4-digit PIN (used later to mark the item returned).');
      return;
    }
    if (type === 'found') {
      if (!imageBase64) {
        setError('A photo is required for found items.');
        return;
      }
      if (holding === 'submitted' && (!place.trim() || !department.trim())) {
        setError('Enter the place and department where you submitted the item.');
        return;
      }
    }
    if (backendMode === 'apps_script' && !code.trim()) {
      setError('Enter your department campus code to submit a report.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          code: code.trim(),
          type,
          title: title.trim(),
          category,
          description: description.trim(),
          location,
          date,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          pin: pin.trim(),
          holding: type === 'found' ? holding : '',
          place: type === 'found' && holding === 'submitted' ? place.trim() : '',
          department: type === 'found' && holding === 'submitted' ? department.trim() : '',
          image: imageBase64,
        },
        previewUrl
      );
      resetForm();
      onClose();
    } catch (err) {
      // Preserve form data on failure
      setError(err instanceof Error ? err.message : 'Could not submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0F172A]/55 backdrop-blur-sm md:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Report lost or found item"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full md:max-w-xl max-h-[92dvh] bg-white dark:bg-[#151E2A] rounded-t-[28px] md:rounded-[24px] flex flex-col overflow-hidden sheet-shadow animate-sheet-up md:animate-modal-pop">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-lg font-bold text-[#172230] dark:text-white">
            Report an item
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close form"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4 pb-safe">
          {/* Lost / Found segmented toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#F0F4F8] dark:bg-[#0D131B]">
            <button
              type="button"
              onClick={() => setType('lost')}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all ${
                type === 'lost'
                  ? 'bg-[#4A6FA5] text-white shadow-sm'
                  : 'text-[#4E5E72] dark:text-slate-400 hover:text-[#172230] dark:hover:text-white'
              }`}
            >
              I Lost
            </button>
            <button
              type="button"
              onClick={() => setType('found')}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all ${
                type === 'found'
                  ? 'bg-[#D97457] text-white shadow-sm'
                  : 'text-[#4E5E72] dark:text-slate-400 hover:text-[#172230] dark:hover:text-white'
              }`}
            >
              I Found
            </button>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {/* Photo upload */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#334155] dark:text-slate-200">
              Photo {type === 'found' ? <span className="text-[#D97457]">* (required)</span> : <span className="text-[#64748B]">(optional)</span>}
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            {previewUrl ? (
              <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-100 dark:bg-slate-800">
                <img src={previewUrl} alt="Selected preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setImageBase64('');
                    setPreviewUrl('');
                  }}
                  aria-label="Remove photo"
                  className="absolute top-2.5 right-2.5 min-w-[44px] min-h-[44px] rounded-xl bg-black/65 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={resizing}
                className="w-full min-h-[96px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-[#F6F8FA] dark:bg-[#0D131B] hover:border-[#4A6FA5] dark:hover:border-[#7AA2D6] flex flex-col items-center justify-center gap-2 text-sm text-[#4E5E72] dark:text-slate-300 transition-colors"
              >
                <Camera className="w-6 h-6 text-[#4A6FA5] dark:text-[#7AA2D6]" />
                <span>{resizing ? 'Resizing photo...' : 'Tap to take or upload a photo'}</span>
                <span className="text-xs text-[#64748B] dark:text-slate-400">
                  Automatically resized to max 800px JPEG
                </span>
              </button>
            )}
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#334155] dark:text-slate-200">
              Item title *
            </label>
            <input
              type="text"
              placeholder={type === 'lost' ? 'e.g. Black Casio calculator' : 'e.g. Silver water bottle'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            />
          </div>

          {/* Category + Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#334155] dark:text-slate-200">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[46px] rounded-2xl px-3.5 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#334155] dark:text-slate-200">
                Location *
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full min-h-[46px] rounded-2xl px-3.5 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
              >
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#334155] dark:text-slate-200">
              Date {type === 'lost' ? 'lost' : 'found'} *
            </label>
            <input
              type="date"
              value={date}
              max={todayISO()}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            />
          </div>

          {/* Found item custody */}
          {type === 'found' && (
            <div className="space-y-3 rounded-2xl bg-[#FCECE6]/55 dark:bg-[#241B19] p-4">
              <p className="text-sm font-medium text-[#172230] dark:text-slate-100">
                Is it with you or submitted somewhere? *
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setHolding('with_me')}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
                    holding === 'with_me'
                      ? 'bg-[#D97457] text-white'
                      : 'bg-white dark:bg-[#151E2A] text-[#4E5E72] dark:text-slate-300'
                  }`}
                >
                  With me
                </button>
                <button
                  type="button"
                  onClick={() => setHolding('submitted')}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
                    holding === 'submitted'
                      ? 'bg-[#D97457] text-white'
                      : 'bg-white dark:bg-[#151E2A] text-[#4E5E72] dark:text-slate-300'
                  }`}
                >
                  Submitted
                </button>
              </div>
              {holding === 'submitted' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <input
                    type="text"
                    placeholder="Place (e.g. Security desk) *"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    className="min-h-[44px] rounded-xl px-3.5 text-sm bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#D97457]"
                  />
                  <input
                    type="text"
                    placeholder="Department *"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="min-h-[44px] rounded-xl px-3.5 text-sm bg-white dark:bg-[#151E2A] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#D97457]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#334155] dark:text-slate-200">
              Description *
            </label>
            <textarea
              rows={3}
              placeholder="Share identifying details (color, stickers, scratches, exact spot)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-2xl p-3.5 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            />
          </div>

          {/* Contact */}
          <div className="rounded-2xl bg-[#EBF1F8]/70 dark:bg-slate-800/60 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#334155] dark:text-slate-300">
            <Info className="w-4 h-4 text-[#4A6FA5] dark:text-[#7AA2D6] shrink-0 mt-0.5" />
            <span>Your name, email, and phone number are visible to logged-in students so they can reach you.</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Your name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            />
            <input
              type="email"
              placeholder="Email address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Phone (optional, 10 digits)"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="4-digit return PIN *"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
            />
          </div>

          {backendMode === 'apps_script' && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#334155] dark:text-slate-200">
                Department campus code *
              </label>
              <input
                type="text"
                placeholder="Enter department campus code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full min-h-[46px] rounded-2xl px-4 text-sm bg-[#F6F8FA] dark:bg-[#0D131B] border border-slate-200 dark:border-slate-700 text-[#172230] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4A6FA5]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || resizing}
            className={`w-full min-h-[50px] rounded-2xl text-white text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-60 ${
              type === 'lost'
                ? 'bg-[#4A6FA5] hover:bg-[#3B5B8A]'
                : 'bg-[#D97457] hover:bg-[#C76548]'
            }`}
          >
            {submitting ? 'Submitting report...' : type === 'lost' ? 'Post Lost Item' : 'Post Found Item'}
          </button>
        </form>
      </div>
    </div>
  );
}
