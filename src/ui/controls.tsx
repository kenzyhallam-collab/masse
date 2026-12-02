import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { fmtInput, parseNum } from '../core/format';

/**
 * Champ numérique adapté au téléphone (pavé numérique, virgule acceptée).
 * Enregistre à chaque frappe : la valeur est sauvée même si on valide tout de suite après.
 */
export function NumInput({
  value,
  onCommit,
  decimals = true,
  placeholder,
  class: cls = '',
  label,
}: {
  value: number | null | undefined;
  onCommit: (v: number | null) => void;
  decimals?: boolean;
  placeholder?: string;
  class?: string;
  label?: string;
}) {
  const [text, setText] = useState(fmtInput(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(fmtInput(value));
  }, [value]);
  return (
    <input
      class={`input num ${cls}`}
      type="text"
      inputMode={decimals ? 'decimal' : 'numeric'}
      autoComplete="off"
      aria-label={label}
      value={text}
      placeholder={placeholder}
      onFocus={(e) => {
        focused.current = true;
        const el = e.currentTarget as HTMLInputElement;
        setTimeout(() => el.select(), 0);
      }}
      onInput={(e) => {
        const t = (e.currentTarget as HTMLInputElement).value;
        setText(t);
        const v = parseNum(t);
        if (v !== null) onCommit(decimals ? v : Math.round(v));
        else if (t.trim() === '') onCommit(null);
      }}
      onBlur={() => {
        focused.current = false;
        const v = parseNum(text);
        setText(fmtInput(v === null ? null : decimals ? v : Math.round(v)));
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
      }}
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ComponentChildren; children: ComponentChildren }) {
  return (
    <div class="field">
      <span class="label">{label}</span>
      {children}
      {hint ? <div class="hint">{hint}</div> : null}
    </div>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div class="seg" role="radiogroup">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          class={o.value === value ? 'on' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  format = (v: number) => String(v),
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <div class="stepper">
      <button type="button" class="btn" onClick={() => set(value - step)} disabled={value <= min} aria-label="Moins">
        −
      </button>
      <div class="stepper-v">{format(value)}</div>
      <button type="button" class="btn" onClick={() => set(value + step)} disabled={value >= max} aria-label="Plus">
        +
      </button>
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ComponentChildren;
  hint?: ComponentChildren;
  disabled?: boolean;
}) {
  return (
    <label class={`toggle-row ${disabled ? 'disabled' : ''}`}>
      <div class="grow">
        <div>{label}</div>
        {hint ? <div class="hint">{hint}</div> : null}
      </div>
      <input
        type="checkbox"
        class="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)}
      />
    </label>
  );
}

export function TagsInput({
  values,
  onChange,
  placeholder,
  suggestions = [],
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  suggestions?: string[];
}) {
  const [text, setText] = useState('');
  const add = (v: string) => {
    const s = v.trim().toLowerCase();
    if (!s) return;
    if (!values.includes(s)) onChange([...values, s]);
    setText('');
  };
  const rest = suggestions.filter((s) => !values.includes(s));
  return (
    <div class="stack-sm">
      {values.length > 0 && (
        <div class="chips">
          {values.map((v) => (
            <button key={v} type="button" class="chip on" onClick={() => onChange(values.filter((x) => x !== v))}>
              {v} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
      <div class="row">
        <input
          class="input"
          value={text}
          placeholder={placeholder}
          enterKeyHint="done"
          onInput={(e) => setText((e.currentTarget as HTMLInputElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(text);
            }
          }}
        />
        <button type="button" class="btn" disabled={!text.trim()} onClick={() => add(text)}>
          Ajouter
        </button>
      </div>
      {rest.length > 0 && (
        <div class="chips">
          {rest.map((s) => (
            <button key={s} type="button" class="chip" onClick={() => add(s)}>
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
