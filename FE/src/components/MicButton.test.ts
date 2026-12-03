import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { MicButton } from './MicButton';

describe('MicButton', () => {
  it('renders as a centered circular control', () => {
    const markup = renderToStaticMarkup(
      createElement(MicButton, {
        isListening: false,
        isStarting: false,
        isProcessing: false,
        speechRecognitionSupported: true,
        statusMessage: 'Bác bấm để nói.',
        speechError: null,
        onStartListening: () => {},
        onStopListening: () => {},
        onSimulatePhrase: () => {},
      })
    );

    expect(markup).toContain('rounded-full');
    expect(markup).toContain('aspect-square');
    expect(markup).not.toContain('w-full min-h-[72px]');
  });

  it('does not show a static voice intro or instructions', () => {
    const markup = renderToStaticMarkup(
      createElement(MicButton, {
        isListening: false,
        isStarting: false,
        isProcessing: false,
        speechRecognitionSupported: true,
        statusMessage: 'Sẵn sàng nghe',
        speechError: null,
        onStartListening: () => {},
        onStopListening: () => {},
        onSimulatePhrase: () => {},
      })
    );

    expect(markup).not.toContain('Hoặc nói trực tiếp với MoMo');
    expect(markup).not.toContain('Bấm nút mic rồi nói');
    expect(markup).toContain('Sẵn sàng nghe');
  });
});
