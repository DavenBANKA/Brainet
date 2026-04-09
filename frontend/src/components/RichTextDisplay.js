import React from 'react';
import { useNavigate } from 'react-router-dom';
import './RichTextDisplay.css';

const RichTextDisplay = ({ text, className = "rich-text-display" }) => {
    const navigate = useNavigate();

    if (!text) return null;

    // Fonction pour gérer les clics sur les mentions
    const handleMentionClick = (username) => {
        // Pour l'instant, naviguer avec le username
        // TODO: Améliorer pour utiliser l'ID utilisateur
        navigate(`/dashboard/social?user=${username}`);
    };

    // Fonction pour gérer les clics sur les hashtags
    const handleHashtagClick = (hashtag) => {
        // Naviguer vers la recherche de hashtag
        navigate(`/dashboard/social?hashtag=${hashtag}`);
    };

    // Parser le texte pour identifier mentions, hashtags et liens
    const parseText = (text) => {
        const parts = [];
        let lastIndex = 0;
        
        // Regex pour mentions (@username), hashtags (#tag) et liens (URLs)
        const mentionRegex = /@([a-zA-Z0-9_]+)/g;
        const hashtagRegex = /#([a-zA-Z0-9_]+)/g;
        const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/g;
        
        // Combiner toutes les correspondances
        const allMatches = [];
        
        let match;
        while ((match = mentionRegex.exec(text)) !== null) {
            allMatches.push({
                type: 'mention',
                match: match[0],
                username: match[1],
                index: match.index,
                length: match[0].length
            });
        }
        
        // Reset regex
        hashtagRegex.lastIndex = 0;
        while ((match = hashtagRegex.exec(text)) !== null) {
            allMatches.push({
                type: 'hashtag',
                match: match[0],
                hashtag: match[1],
                index: match.index,
                length: match[0].length
            });
        }
        
        // Reset regex pour les URLs
        urlRegex.lastIndex = 0;
        while ((match = urlRegex.exec(text)) !== null) {
            allMatches.push({
                type: 'url',
                match: match[0],
                url: match[0],
                index: match.index,
                length: match[0].length
            });
        }
        
        // Trier par position dans le texte
        allMatches.sort((a, b) => a.index - b.index);
        
        // Construire les éléments
        allMatches.forEach((item, index) => {
            // Ajouter le texte avant la correspondance
            if (item.index > lastIndex) {
                const textBefore = text.substring(lastIndex, item.index);
                if (textBefore) {
                    parts.push(
                        <span key={`text-${index}-${lastIndex}`}>
                            {textBefore}
                        </span>
                    );
                }
            }
            
            // Ajouter l'élément cliquable
            if (item.type === 'mention') {
                parts.push(
                    <span
                        key={`mention-${index}`}
                        className="mention-link"
                        onClick={() => handleMentionClick(item.username)}
                    >
                        {item.match}
                    </span>
                );
            } else if (item.type === 'hashtag') {
                parts.push(
                    <span
                        key={`hashtag-${index}`}
                        className="hashtag-link"
                        onClick={() => handleHashtagClick(item.hashtag)}
                    >
                        {item.match}
                    </span>
                );
            } else if (item.type === 'url') {
                const fullUrl = item.url.startsWith('http') ? item.url : `https://${item.url}`;
                parts.push(
                    <a
                        key={`url-${index}`}
                        href={fullUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="url-link"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {item.match}
                    </a>
                );
            }
            
            lastIndex = item.index + item.length;
        });
        
        // Ajouter le texte restant
        if (lastIndex < text.length) {
            const remainingText = text.substring(lastIndex);
            if (remainingText) {
                parts.push(
                    <span key={`text-end-${lastIndex}`}>
                        {remainingText}
                    </span>
                );
            }
        }
        
        return parts.length > 0 ? parts : [text];
    };

    // Gérer les retours à la ligne
    const renderWithLineBreaks = (text) => {
        return text.split('\n').map((line, index, array) => (
            <React.Fragment key={index}>
                {parseText(line)}
                {index < array.length - 1 && <br />}
            </React.Fragment>
        ));
    };

    return (
        <div className={className}>
            {renderWithLineBreaks(text)}
        </div>
    );
};

export default RichTextDisplay;