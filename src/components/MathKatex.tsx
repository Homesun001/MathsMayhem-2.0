import katex from 'katex';
import { useMemo } from 'react';

export function renderKatexHtml(latex: string, displayMode = true): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: false,
      output: 'html',
    });
  } catch {
    return latex;
  }
}

interface MathKatexProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathKatex({ latex, displayMode = true, className }: MathKatexProps) {
  const html = useMemo(() => renderKatexHtml(latex, displayMode), [latex, displayMode]);

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
