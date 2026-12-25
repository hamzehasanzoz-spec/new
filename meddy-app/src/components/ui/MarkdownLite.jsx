import React from 'react';
import { safeExternalUrl } from '../../lib/safeUrl';

/**
 * MarkdownLite - عرض نص الرد بشكل منسّق دون مكتبات ثقيلة
 * يدعم: العناوين، النقاط، الروابط، الخط العريض، الفقرات، الأسطر الجديدة
 * آمن (لا يستخدم dangerouslySetInnerHTML)
 */

function renderInline(text) {
  // روابط [نص](رابط)
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const href = safeExternalUrl(linkMatch[2]);
      if (!href) return linkMatch[1];
      return (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-brand underline break-all">
          {linkMatch[1]}
        </a>
      );
    }
    // خط عريض **نص**
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((bp, j) => {
      if (bp.startsWith('**') && bp.endsWith('**')) {
        return <strong key={`${i}-${j}`}>{bp.slice(2, -2)}</strong>;
      }
      return bp;
    });
  });
}

export default function MarkdownLite({ text, className = '' }) {
  if (!text) return null;
  const lines = String(text).split('\n');
  const blocks = [];
  let listBuffer = [];

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="list-disc pr-5 space-y-1 my-2">
          {listBuffer.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listBuffer = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (line === '') {
      flushList();
      return;
    }

    // عنوان: كل عناوين ردود المدرّب تُعرض كعناوين h2 فرعية للصفحة،
    // كي لا يقفز ترتيب العناوين من h1 إلى h3/4 مهما كان عمق # في الرد.
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushList();
      const level = heading[1].length;
      const content = renderInline(heading[2]);
      blocks.push(
        <h2 key={idx} className={level <= 2 ? 'text-base font-bold mt-3 mb-1' : 'text-sm font-bold mt-2 mb-1'}>
          {content}
        </h2>,
      );
      return;
    }

    // نقطة
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    if (bullet) {
      listBuffer.push(bullet[1]);
      return;
    }

    // رقم قائمة
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (numbered) {
      flushList();
      blocks.push(<p key={idx} className="my-1">{renderInline(line)}</p>);
      return;
    }

    flushList();
    blocks.push(<p key={idx} className="my-1.5">{renderInline(line)}</p>);
  });

  flushList();

  return <div className={`whitespace-pre-wrap break-words ${className}`}>{blocks}</div>;
}