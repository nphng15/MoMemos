import type { FormEvent, RefObject } from 'react';
import type { Contact } from '../types/assistant';

interface QuickTextInputProps {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (command: string) => void;
  helperMessage: string | null;
  missingType: 'none' | 'missing_amount' | 'missing_recipient' | 'other';
  partialRecipient?: Contact;
  contacts: Contact[];
  onQuickPickAmount: (amountText: string) => void;
  onQuickPickContact: (contact: Contact) => void;
}

const QUICK_AMOUNTS = ['100 ngàn', '200 ngàn', '500 ngàn', '1 triệu'];

export function QuickTextInput({
  inputRef,
  value,
  onChange,
  onSubmit,
  helperMessage,
  missingType,
  partialRecipient,
  contacts,
  onQuickPickAmount,
  onQuickPickContact,
}: QuickTextInputProps) {
  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(value);
  };

  return (
    <section aria-labelledby="type-heading" className="flex flex-col gap-1.5">
      <label
        htmlFor="quickCommandInput"
        id="type-heading"
        className="font-label text-[13px] leading-4 text-light-on-surface"
      >
        Gõ 1 câu ngắn (dành cho người khiếm thanh)
      </label>

      <form onSubmit={handleFormSubmit} className="flex items-stretch gap-2">
        <input
          ref={inputRef}
          id="quickCommandInput"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ví dụ: chuyển Kiên 500k"
          autoComplete="off"
          className="flex-1 min-w-0 h-12 px-4 rounded-full bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant border border-light-outline font-body text-[16px] focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
        <button
          type="submit"
          className="h-12 px-5 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-primary font-label text-[16px] inline-flex items-center justify-center shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span>Gửi</span>
        </button>
      </form>

      {helperMessage && (
        <div
          className="bg-light-surface-variant border border-light-outline-variant rounded-lg p-3 flex flex-col gap-2"
          role="status"
          aria-live="polite"
        >
          <p className="font-body text-[14px] leading-5 text-light-on-surface-variant">
            {helperMessage}
          </p>

          {missingType === 'missing_amount' && partialRecipient && (
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => onQuickPickAmount(amt)}
                  className="min-h-10 px-3 py-1 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-primary font-label text-[14px] hover:bg-light-surface-container"
                >
                  {amt}
                </button>
              ))}
            </div>
          )}

          {missingType === 'missing_recipient' && (
            <div className="grid grid-cols-2 gap-1.5">
              {contacts.map((contact) => (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => onQuickPickContact(contact)}
                  className="min-h-10 px-3 py-1 rounded-full bg-light-surface-container-lowest text-light-primary border border-light-primary font-label text-[14px] hover:bg-light-surface-container"
                >
                  {contact.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
