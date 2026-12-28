import { FormEvent, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Calendar, Clock, MapPin, User, ArrowRight, AlertCircle } from 'lucide-react';
import { BirthInput, GenderOption } from '../types/cosmic';

interface LandingPortalProps {
  visible: boolean;
  initialValues?: BirthInput;
  onSubmit: (data: BirthInput) => void;
}

interface FormErrors {
  fullName?: string;
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
}

export function LandingPortal({ visible, initialValues, onSubmit }: LandingPortalProps) {
  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [fullName, setFullName] = useState(initialValues?.fullName ?? '');
  const [birthDate, setBirthDate] = useState(initialValues?.birthDate ?? '');
  const [birthTime, setBirthTime] = useState(initialValues?.birthTime ?? '');
  const [birthPlace, setBirthPlace] = useState(initialValues?.birthPlace ?? '');
  const [gender, setGender] = useState<GenderOption>(initialValues?.gender ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const validate = (fields: {
    fullName: string;
    birthDate: string;
    birthTime: string;
    birthPlace: string;
  }): FormErrors => {
    const nextErrors: FormErrors = {};
    const trimmedName = fields.fullName.trim();

    if (!trimmedName) {
      nextErrors.fullName = 'Please enter your name so the stars know whose story to chart.';
    } else if (trimmedName.length < 2) {
      nextErrors.fullName = 'Please enter at least 2 characters for your name.';
    } else if (trimmedName.length > 64) {
      nextErrors.fullName = 'Name must be 64 characters or fewer.';
    }

    if (!fields.birthDate) {
      nextErrors.birthDate = 'Please select your date of birth to align your zodiac constellation.';
    } else {
      const parsed = new Date(`${fields.birthDate}T00:00:00Z`);
      const minDate = new Date('1900-01-01T00:00:00Z');
      const maxDate = new Date(`${todayIso}T23:59:59Z`);
      if (Number.isNaN(parsed.getTime())) {
        nextErrors.birthDate = 'Please enter a valid calendar date.';
      } else if (parsed < minDate) {
        nextErrors.birthDate = 'Please choose a date from 1900 onward.';
      } else if (parsed > maxDate) {
        nextErrors.birthDate = 'Date of birth cannot be in the future.';
      }
    }

    if (fields.birthTime && !/^\d{2}:\d{2}$/.test(fields.birthTime)) {
      nextErrors.birthTime = 'Use HH:MM format or leave blank.';
    }

    if (fields.birthPlace.trim().length > 80) {
      nextErrors.birthPlace = 'Place of birth must be 80 characters or fewer.';
    }

    return nextErrors;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmittedOnce(true);
    const nextErrors = validate({ fullName, birthDate, birthTime, birthPlace });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      fullName: fullName.trim(),
      birthDate,
      birthTime,
      birthPlace: birthPlace.trim(),
      gender,
    });
  };

  const handleFieldChange = (patch: Partial<{ fullName: string; birthDate: string; birthTime: string; birthPlace: string }>) => {
    const next = {
      fullName: patch.fullName ?? fullName,
      birthDate: patch.birthDate ?? birthDate,
      birthTime: patch.birthTime ?? birthTime,
      birthPlace: patch.birthPlace ?? birthPlace,
    };
    if (patch.fullName !== undefined) setFullName(patch.fullName);
    if (patch.birthDate !== undefined) setBirthDate(patch.birthDate);
    if (patch.birthTime !== undefined) setBirthTime(patch.birthTime);
    if (patch.birthPlace !== undefined) setBirthPlace(patch.birthPlace);

    if (submittedOnce) {
      setErrors(validate(next));
    }
  };

  if (!visible) return null;

  return (
    <motion.main
      className="landing-stage"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="landing-container">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="hero-eyebrow">
            <Sparkles size={14} className="eyebrow-icon" />
            <span>CELESTIAL OBSERVATORY · ENTER YOUR UNIVERSE</span>
          </div>

          <h1 className="hero-heading">
            THE UNIVERSE HAS A STORY WRITTEN FOR YOU.
          </h1>

          <p className="hero-subtitle">
            Every star has a place. Every constellation has a story. Discover yours.
          </p>
        </motion.div>

        <motion.form
          className="glass-card portal-form"
          onSubmit={handleSubmit}
          noValidate
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="portal-form-header">
            <span className="portal-form-title">Chart Your Celestial Coordinates</span>
            <span className="portal-form-hint">Fields marked Optional enrich your personal star signature</span>
          </div>

          <div className="form-grid">
            {/* Full Name */}
            <div className={`form-field form-field-full ${errors.fullName ? 'has-error' : ''}`}>
              <label htmlFor="astraeon-name" className="field-label">
                <User size={14} />
                <span>Full Name</span>
                <span className="badge-required">Required</span>
              </label>
              <input
                id="astraeon-name"
                type="text"
                className="cosmic-input"
                placeholder="e.g., Elena Vance"
                value={fullName}
                maxLength={64}
                autoComplete="name"
                onChange={(e) => handleFieldChange({ fullName: e.target.value })}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? 'err-name' : undefined}
              />
              {errors.fullName && (
                <p id="err-name" className="field-error" role="alert">
                  <AlertCircle size={13} />
                  <span>{errors.fullName}</span>
                </p>
              )}
            </div>

            {/* Date of Birth */}
            <div className={`form-field ${errors.birthDate ? 'has-error' : ''}`}>
              <label htmlFor="astraeon-dob" className="field-label">
                <Calendar size={14} />
                <span>Date of Birth</span>
                <span className="badge-required">Required</span>
              </label>
              <input
                id="astraeon-dob"
                type="date"
                className="cosmic-input cosmic-input-date"
                value={birthDate}
                min="1900-01-01"
                max={todayIso}
                onChange={(e) => handleFieldChange({ birthDate: e.target.value })}
                aria-invalid={Boolean(errors.birthDate)}
                aria-describedby={errors.birthDate ? 'err-dob' : undefined}
              />
              {errors.birthDate && (
                <p id="err-dob" className="field-error" role="alert">
                  <AlertCircle size={13} />
                  <span>{errors.birthDate}</span>
                </p>
              )}
            </div>

            {/* Time of Birth (optional) */}
            <div className={`form-field ${errors.birthTime ? 'has-error' : ''}`}>
              <label htmlFor="astraeon-time" className="field-label">
                <Clock size={14} />
                <span>Time of Birth</span>
                <span className="badge-optional">Optional</span>
              </label>
              <input
                id="astraeon-time"
                type="time"
                className="cosmic-input cosmic-input-date"
                value={birthTime}
                onChange={(e) => handleFieldChange({ birthTime: e.target.value })}
                aria-invalid={Boolean(errors.birthTime)}
              />
              {errors.birthTime && (
                <p className="field-error" role="alert">
                  <AlertCircle size={13} />
                  <span>{errors.birthTime}</span>
                </p>
              )}
            </div>

            {/* Place of Birth (optional) */}
            <div className={`form-field ${errors.birthPlace ? 'has-error' : ''}`}>
              <label htmlFor="astraeon-place" className="field-label">
                <MapPin size={14} />
                <span>Place of Birth</span>
                <span className="badge-optional">Optional</span>
              </label>
              <input
                id="astraeon-place"
                type="text"
                className="cosmic-input"
                placeholder="City, Country (e.g., Kyoto, Japan)"
                value={birthPlace}
                maxLength={80}
                onChange={(e) => handleFieldChange({ birthPlace: e.target.value })}
                aria-invalid={Boolean(errors.birthPlace)}
              />
              {errors.birthPlace && (
                <p className="field-error" role="alert">
                  <AlertCircle size={13} />
                  <span>{errors.birthPlace}</span>
                </p>
              )}
            </div>

            {/* Gender (optional) */}
            <div className="form-field">
              <label htmlFor="astraeon-gender" className="field-label">
                <Sparkles size={14} />
                <span>Gender</span>
                <span className="badge-optional">Optional</span>
              </label>
              <select
                id="astraeon-gender"
                className="cosmic-input cosmic-select"
                value={gender}
                onChange={(e) => setGender(e.target.value as GenderOption)}
              >
                <option value="">Prefer not to specify</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="non-binary">Non-binary</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="portal-submit-row">
            <button type="submit" className="primary-cosmic-btn">
              <span>LET&apos;S GO</span>
              <ArrowRight size={18} className="btn-arrow" />
            </button>
            <p className="portal-privacy-note">
              Calculated locally in your browser · Astronomical coordinates paired with deterministic birth personalization
            </p>
          </div>
        </motion.form>
      </div>
    </motion.main>
  );
}
