import { QUICK_SUGGESTIONS } from '../data/mockData';
import type { QuickSuggestion } from '../types/assistant';

interface QuickSuggestionsProps {
  onSelectSuggestion: (suggestion: QuickSuggestion) => void;
}

function getSuggestionVisual(icon: QuickSuggestion['icon']) {
  if (icon === 'transfer') {
    return {
      symbol: 'send',
      boxClass: 'bg-light-surface-variant text-light-primary',
    };
  }
  if (icon === 'electric') {
    return {
      symbol: 'bolt',
      boxClass: 'bg-light-secondary-container text-light-secondary',
    };
  }
  return {
    symbol: 'smartphone',
    boxClass: 'bg-light-surface-container-low text-light-on-surface',
  };
}

export function QuickSuggestions({ onSelectSuggestion }: QuickSuggestionsProps) {
  return (
    <section aria-labelledby="presets-heading" className="flex flex-col gap-2">
      <h3 id="presets-heading" className="font-title text-[16px] leading-5 text-light-on-surface">
        Việc quen thuộc (chạm 1 lần)
      </h3>

      <div className="grid grid-cols-1 gap-2">
        {QUICK_SUGGESTIONS.map((item) => {
          const visual = getSuggestionVisual(item.icon);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSuggestion(item)}
              className="w-full min-h-[58px] text-left bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-3.5 py-2 flex items-center justify-between gap-3 transition-colors duration-state-change ease-state-change hover:bg-light-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-lg border border-light-outline-variant inline-flex items-center justify-center shrink-0 ${visual.boxClass}`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {visual.symbol}
                  </span>
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-[17px] leading-5 text-light-on-surface truncate">
                    {item.title}
                  </span>
                  <span className="font-body text-[14px] leading-5 text-light-on-surface-variant tabular-nums truncate">
                    {item.subtitle}
                  </span>
                </div>
              </div>
              <span
                className="material-symbols-outlined text-light-on-surface-variant shrink-0"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
