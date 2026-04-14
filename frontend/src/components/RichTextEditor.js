import React, { useState, useRef, useEffect } from 'react';
import { User, Hash, X } from 'lucide-react';
import axios from 'axios';
import './RichTextEditor.css';

const RichTextEditor = ({ 
    value, 
    onChange, 
    placeholder = "Quoi de neuf ?", 
    maxLength = 500,
    authorId 
}) => {
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [suggestionType, setSuggestionType] = useState(null); // 'mention' ou 'hashtag'
    const [currentQuery, setCurrentQuery] = useState('');
    const [cursorPosition, setCursorPosition] = useState(0);
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
    
    const textareaRef = useRef(null);
    const overlayRef = useRef(null);
    const suggestionsRef = useRef(null);

    // Rechercher des utilisateurs réels de la base de données
    const searchUsers = async (query) => {
        console.log('🔍 searchUsers appelé avec query:', query);
        
        try {
            // Rechercher les vrais utilisateurs dans la base
            const searchParam = query || '';
            const response = await axios.get(`/social/search/users?q=${encodeURIComponent(searchParam)}&limit=20`);
            
            let users = response.data.map(user => ({
                id: user.id,
                type: 'mention',
                display: user.first_name ? `${user.first_name} ${user.last_name}` : user.name,
                username: generateUsername(user),
                avatar: user.avatar_url,
                firstName: user.first_name,
                lastName: user.last_name,
                name: user.name
            }));
            
            console.log('✅ Utilisateurs trouvés:', users);
            setSuggestions(users);
            
        } catch (error) {
            console.error('❌ Erreur recherche utilisateurs:', error);
            // En cas d'erreur, créer des utilisateurs de test avec avatars
            const testUsers = [
                {
                    id: 'demo1',
                    type: 'mention',
                    display: 'David Martin',
                    username: 'davidmartin',
                    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
                    firstName: 'David',
                    lastName: 'Martin'
                },
                {
                    id: 'demo2',
                    type: 'mention',
                    display: 'Sophie Dubois',
                    username: 'sophiedubois',
                    avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
                    firstName: 'Sophie',
                    lastName: 'Dubois'
                },
                {
                    id: 'demo3',
                    type: 'mention',
                    display: 'Alexandre Petit',
                    username: 'alexandrepetit',
                    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
                    firstName: 'Alexandre',
                    lastName: 'Petit'
                },
                {
                    id: 'demo4',
                    type: 'mention',
                    display: 'Marie Durand',
                    username: 'mariedurand',
                    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
                    firstName: 'Marie',
                    lastName: 'Durand'
                },
                {
                    id: 'demo5',
                    type: 'mention',
                    display: 'Thomas Bernard',
                    username: 'thomasbernard',
                    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
                    firstName: 'Thomas',
                    lastName: 'Bernard'
                }
            ].filter(user => !query || user.username.toLowerCase().includes(query.toLowerCase()) || user.display.toLowerCase().includes(query.toLowerCase()));
            
            setSuggestions(testUsers);
        }
    };

    // Rechercher des hashtags populaires
    const searchHashtags = async (query) => {
        console.log('🔍 searchHashtags appelé avec query:', query);
        
        try {
            // Rechercher les hashtags dans la base ou utiliser des populaires
            const searchParam = query || '';
            const response = await axios.get(`/social/search/hashtags?q=${encodeURIComponent(searchParam)}&limit=20`);
            
            let hashtags = response.data.map(item => ({
                id: item.tag,
                type: 'hashtag',
                display: `#${item.tag}`,
                tag: item.tag,
                count: item.count || 0
            }));
            
            console.log('✅ Hashtags trouvés:', hashtags);
            setSuggestions(hashtags);
            
        } catch (error) {
            console.error('❌ Erreur recherche hashtags:', error);
            // En cas d'erreur, créer des hashtags de test
            const testHashtags = [
                {
                    id: 'brainet',
                    type: 'hashtag',
                    display: '#brainet',
                    tag: 'brainet',
                    count: 150
                },
                {
                    id: 'education',
                    type: 'hashtag',
                    display: '#education',
                    tag: 'education',
                    count: 120
                },
                {
                    id: 'apprentissage',
                    type: 'hashtag',
                    display: '#apprentissage',
                    tag: 'apprentissage',
                    count: 95
                },
                {
                    id: 'formation',
                    type: 'hashtag',
                    display: '#formation',
                    tag: 'formation',
                    count: 80
                },
                {
                    id: 'tech',
                    type: 'hashtag',
                    display: '#tech',
                    tag: 'tech',
                    count: 75
                },
                {
                    id: 'innovation',
                    type: 'hashtag',
                    display: '#innovation',
                    tag: 'innovation',
                    count: 60
                }
            ].filter(hashtag => !query || hashtag.tag.toLowerCase().includes(query.toLowerCase()));
            
            setSuggestions(testHashtags);
        }
    };

    // Générer un nom d'utilisateur
    const generateUsername = (user) => {
        if (user.first_name && user.last_name) {
            return `${user.first_name.toLowerCase()}${user.last_name.toLowerCase()}`;
        }
        return user.name ? user.name.toLowerCase().replace(/\s+/g, '') : `user${user.id}`;
    };

    // Gérer les changements de texte
    const handleTextChange = (e) => {
        const newValue = e.target.value;
        const cursorPos = e.target.selectionStart;
        
        console.log('📝 Texte changé:', { newValue, cursorPos });
        
        onChange(newValue);
        setCursorPosition(cursorPos);
        
        // Synchroniser l'overlay
        setTimeout(syncScroll, 0);
        
        // Analyser le texte pour détecter @ ou #
        const textBeforeCursor = newValue.substring(0, cursorPos);
        const words = textBeforeCursor.split(/\s/);
        const lastWord = words[words.length - 1];
        
        console.log('🔍 Analyse:', { textBeforeCursor, words, lastWord });
        
        if (lastWord.startsWith('@')) {
            // Mention détectée - ouvrir le popup de sélection
            const query = lastWord.substring(1); // Peut être vide
            console.log('🔍 Mention détectée - ouverture popup:', { lastWord, query, cursorPos });
            setCurrentQuery(query);
            setSuggestionType('mention');
            setShowSuggestions(true);
            setActiveSuggestionIndex(0);
            searchUsers(query);
        } else if (lastWord.startsWith('#')) {
            // Hashtag détecté
            const query = lastWord.substring(1);
            console.log('🔍 Hashtag détecté:', { lastWord, query });
            setCurrentQuery(query);
            setSuggestionType('hashtag');
            setShowSuggestions(true);
            setActiveSuggestionIndex(0);
            searchHashtags(query);
        } else {
            // Aucune mention/hashtag
            console.log('❌ Aucune mention/hashtag détectée');
            setShowSuggestions(false);
            setSuggestions([]);
            setCurrentQuery('');
            setSuggestionType(null);
        }
    };

    // Gérer les touches du clavier
    const handleKeyDown = (e) => {
        if (!showSuggestions || suggestions.length === 0) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setActiveSuggestionIndex(prev => 
                    prev < suggestions.length - 1 ? prev + 1 : 0
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                setActiveSuggestionIndex(prev => 
                    prev > 0 ? prev - 1 : suggestions.length - 1
                );
                break;
            case 'Enter':
            case 'Tab':
                e.preventDefault();
                if (suggestions[activeSuggestionIndex]) {
                    selectSuggestion(suggestions[activeSuggestionIndex]);
                }
                break;
            case 'Escape':
                setShowSuggestions(false);
                break;
        }
    };

    // Sélectionner une suggestion
    const selectSuggestion = (suggestion) => {
        const textarea = textareaRef.current;
        const cursorPos = textarea.selectionStart;
        const textBeforeCursor = value.substring(0, cursorPos);
        const textAfterCursor = value.substring(cursorPos);
        
        // Trouver le début du mot actuel (@ ou #)
        const words = textBeforeCursor.split(/\s/);
        const lastWordIndex = textBeforeCursor.lastIndexOf(words[words.length - 1]);
        
        let replacement;
        if (suggestion.type === 'mention') {
            replacement = `@${suggestion.username}`;
        } else {
            replacement = `#${suggestion.tag}`;
        }
        
        const newText = textBeforeCursor.substring(0, lastWordIndex) + 
                       replacement + ' ' + textAfterCursor;
        
        onChange(newText);
        setShowSuggestions(false);
        
        // Repositionner le curseur
        setTimeout(() => {
            const newCursorPos = lastWordIndex + replacement.length + 1;
            textarea.setSelectionRange(newCursorPos, newCursorPos);
            textarea.focus();
        }, 0);
    };

    // Fonction pour formater le texte avec mentions en gras
    const formatTextWithMentions = (text) => {
        if (!text) return '';
        
        // Remplacer les mentions par des spans avec style gras
        return text.replace(/@([a-zA-Z0-9_]+)/g, '<span class="mention-highlight">@$1</span>')
                  .replace(/#([a-zA-Z0-9_]+)/g, '<span class="hashtag-highlight">#$1</span>');
    };

    // Synchroniser le scroll entre textarea et overlay
    const syncScroll = () => {
        if (textareaRef.current && overlayRef.current) {
            overlayRef.current.scrollTop = textareaRef.current.scrollTop;
            overlayRef.current.scrollLeft = textareaRef.current.scrollLeft;
        }
    };

    return (
        <div className="rich-text-editor">
            <div className="textarea-container">
                {/* Overlay pour afficher le texte formaté */}
                <div 
                    ref={overlayRef}
                    className="text-overlay"
                    dangerouslySetInnerHTML={{ 
                        __html: value ? formatTextWithMentions(value) : `<span class="placeholder-text">${placeholder}</span>`
                    }}
                />
                
                {/* Textarea transparent par-dessus */}
                <textarea
                    ref={textareaRef}
                    value={value}
                    onChange={handleTextChange}
                    onKeyDown={handleKeyDown}
                    onScroll={syncScroll}
                    placeholder=""
                    maxLength={maxLength}
                    className="rich-textarea transparent"
                    rows={4}
                />
            </div>
            
            <div className="text-info">
                <span className="char-count">
                    {value.length}/{maxLength}
                </span>
                <div className="text-hints">
                    <span className="hint">
                        <User size={12} /> @mention
                    </span>
                    <span className="hint">
                        <Hash size={12} /> #hashtag
                    </span>
                </div>
            </div>

            {/* POPUP MODAL POUR LES MENTIONS */}
            {showSuggestions && suggestions.length > 0 && suggestionType === 'mention' && (
                <div className="mention-popup-overlay" onClick={() => setShowSuggestions(false)}>
                    <div className="mention-popup-content" onClick={(e) => e.stopPropagation()}>
                        <div className="mention-popup-header">
                            <h3>mentionner</h3>
                            <button className="mention-popup-close" onClick={() => setShowSuggestions(false)}>
                                <X size={12} />
                            </button>
                        </div>
                        
                        <div className="mention-search-box">
                            <input
                                type="text"
                                placeholder="rechercher..."
                                value={currentQuery}
                                onChange={(e) => {
                                    setCurrentQuery(e.target.value);
                                    searchUsers(e.target.value);
                                }}
                                autoFocus
                            />
                        </div>
                        
                        <div className="mention-users-list">
                            {console.log('🎯 Affichage suggestions popup:', { showSuggestions, suggestions, suggestionType })}
                            {suggestions.map((suggestion, index) => (
                                <div
                                    key={suggestion.id}
                                    className={`mention-user-item ${index === activeSuggestionIndex ? 'active' : ''}`}
                                    onClick={() => selectSuggestion(suggestion)}
                                >
                                    <div className="mention-user-avatar">
                                        {suggestion.avatar ? (
                                            <img src={suggestion.avatar} alt={suggestion.display} />
                                        ) : (
                                            <div className="mention-user-initial">
                                                {(suggestion.firstName || suggestion.display || 'U')[0]}
                                            </div>
                                        )}
                                    </div>
                                    <div className="mention-user-info">
                                        <div className="mention-user-name">
                                            {suggestion.display}
                                        </div>
                                        <div className="mention-user-username">
                                            @{suggestion.username}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* POPUP MODAL POUR LES HASHTAGS */}
            {showSuggestions && suggestions.length > 0 && suggestionType === 'hashtag' && (
                <div className="mention-popup-overlay" onClick={() => setShowSuggestions(false)}>
                    <div className="mention-popup-content" onClick={(e) => e.stopPropagation()}>
                        <div className="mention-popup-header">
                            <h3>hashtag</h3>
                            <button className="mention-popup-close" onClick={() => setShowSuggestions(false)}>
                                <X size={12} />
                            </button>
                        </div>
                        
                        <div className="mention-search-box">
                            <input
                                type="text"
                                placeholder="rechercher hashtag..."
                                value={currentQuery}
                                onChange={(e) => {
                                    setCurrentQuery(e.target.value);
                                    searchHashtags(e.target.value);
                                }}
                                autoFocus
                            />
                        </div>
                        
                        <div className="mention-users-list">
                            {suggestions.map((suggestion, index) => (
                                <div
                                    key={suggestion.id}
                                    className={`mention-user-item ${index === activeSuggestionIndex ? 'active' : ''}`}
                                    onClick={() => selectSuggestion(suggestion)}
                                >
                                    <div className="mention-user-avatar hashtag-icon">
                                        <Hash size={10} />
                                    </div>
                                    <div className="mention-user-info">
                                        <div className="mention-user-name">
                                            #{suggestion.tag}
                                        </div>
                                        <div className="mention-user-username">
                                            {suggestion.count} posts
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RichTextEditor;