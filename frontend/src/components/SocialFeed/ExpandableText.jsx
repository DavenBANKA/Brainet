// Texte repliable « Voir plus / Voir moins » — extrait de SocialFeed.js.
import React, { useState, useRef, useLayoutEffect } from 'react';
import RichTextDisplay from '../RichTextDisplay';

const ExpandableText = ({ text, maxLines = 5, className = 'post-text' }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [shouldTruncate, setShouldTruncate] = useState(false);
  const textRef = useRef(null);

  // Mesurer si le texte dépasse avant le rendu (évite le flash)
  useLayoutEffect(() => {
    if (textRef.current) {
      const actualHeight = textRef.current.scrollHeight;
      const clientHeight = textRef.current.clientHeight;
      if (actualHeight > clientHeight) {
        setShouldTruncate(true);
      }
    }
  }, [text, maxLines]);

  const textStyle = {
    display: '-webkit-box',
    WebkitLineClamp: isExpanded ? 'unset' : maxLines,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    overflowWrap: 'break-word',
    cursor: shouldTruncate ? 'pointer' : 'default',
  };

  return (
    <div
      ref={textRef}
      className={`${className} ${shouldTruncate && !isExpanded ? 'is-truncated' : ''}`}
      style={textStyle}
      onClick={() => shouldTruncate && setIsExpanded(!isExpanded)}
    >
      <RichTextDisplay text={text} />
      {shouldTruncate && !isExpanded && (
        <div
          className="expand-text-hint"
          style={{ fontSize: '12px', color: 'var(--accent-primary)', fontWeight: '600', marginTop: '4px' }}
        >
          Voir plus...
        </div>
      )}
    </div>
  );
};

export default ExpandableText;
