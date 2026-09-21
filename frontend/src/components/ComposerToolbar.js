import React, { useRef } from 'react';
import EmojiPicker from 'emoji-picker-react';
import {
    Smile,
    Image as ImageIcon,
    Video,
    FileText,
    MapPin,
    X
} from 'lucide-react';
import LocationPicker from './LocationPicker';
import './ComposerToolbar.css';

/**
 * ComposerToolbar — deux sous-composants :
 *
 * <ComposerToolbar.Buttons>  — boutons emoji + attach (dans le wrapper input)
 * <ComposerToolbar.Panel>    — panel inline (dans le footer, pleine largeur)
 *
 * Usage :
 *   const [cmpPanel, setCmpPanel] = useState(null); // null | 'emoji' | 'attach'
 *
 *   <footer>
 *     <ComposerToolbar.Panel panel={cmpPanel} onClose={() => setCmpPanel(null)}
 *       onEmoji={...} onFileSelect={...} onLocation={...} />
 *     <div className="modern-input-wrapper">
 *       <ComposerToolbar.Buttons panel={cmpPanel} onToggle={setCmpPanel} disabled={...} />
 *       <input ... />
 *     </div>
 *   </footer>
 */

/* ── Boutons ── */
const Buttons = ({ panel, onToggle, disabled = false }) => {
    const toggle = (name) => onToggle((prev) => (prev === name ? null : name));

    return (
        <div className="cmp-btns">
            <button
                type="button"
                className={`cmp-btn${panel === 'emoji' ? ' cmp-btn--active' : ''}`}
                onClick={() => toggle('emoji')}
                disabled={disabled}
                aria-label="Emoji"
                title="Emoji"
            >
                <Smile size={18} strokeWidth={1.75} />
            </button>
            <button
                type="button"
                className={`cmp-btn${panel === 'attach' ? ' cmp-btn--active' : ''}`}
                onClick={() => toggle('attach')}
                disabled={disabled}
                aria-label="Joindre un fichier"
                title="Joindre"
            >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
                </svg>
            </button>
        </div>
    );
};

/* ── Panel inline pleine largeur ── */
const Panel = ({ panel, onClose, onEmoji, onFileSelect, onLocation }) => {
    const imageRef = useRef(null);
    const videoRef = useRef(null);
    const docRef   = useRef(null);
    const [showLocation, setShowLocation] = React.useState(false);

    if (!panel) return null;

    const handleFile = (e, type) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';
        onClose();
        onFileSelect?.(file, type);
    };

    const handleLocation = (loc) => {
        setShowLocation(false);
        onLocation?.(loc);
    };

    return (
        <>
            <input ref={imageRef} type="file" accept="image/*"   hidden onChange={(e) => handleFile(e, 'image')} />
            <input ref={videoRef} type="file" accept="video/*"   hidden onChange={(e) => handleFile(e, 'video')} />
            <input ref={docRef}   type="file" accept=".pdf,.doc,.docx,.txt,.xlsx,.xls,.ppt,.pptx" hidden onChange={(e) => handleFile(e, 'document')} />

            <div className="cmp-inline-panel">
                <div className="cmp-inline-panel-head">
                    <span className="cmp-inline-panel-label">
                        {panel === 'emoji' ? 'Emoji' : 'Joindre un fichier'}
                    </span>
                    <button type="button" className="cmp-inline-close" onClick={onClose} aria-label="Fermer">
                        <X size={14} strokeWidth={2.5} />
                    </button>
                </div>

                {panel === 'emoji' && (
                    <EmojiPicker
                        onEmojiClick={(data) => onEmoji?.(data.emoji)}
                        theme="light"
                        lazyLoadEmojis
                        width="100%"
                        height={280}
                        searchDisabled={false}
                        skinTonesDisabled
                        previewConfig={{ showPreview: false }}
                        style={{ border: 'none', borderRadius: 0, boxShadow: 'none' }}
                    />
                )}

                {panel === 'attach' && (
                    <div className="cmp-attach-row">
                        <button type="button" className="cmp-attach-btn" onClick={() => imageRef.current?.click()}>
                            <ImageIcon size={22} strokeWidth={1.75} />
                            <span>Photo</span>
                        </button>
                        <button type="button" className="cmp-attach-btn" onClick={() => videoRef.current?.click()}>
                            <Video size={22} strokeWidth={1.75} />
                            <span>Video</span>
                        </button>
                        <button type="button" className="cmp-attach-btn" onClick={() => docRef.current?.click()}>
                            <FileText size={22} strokeWidth={1.75} />
                            <span>Document</span>
                        </button>
                        <button type="button" className="cmp-attach-btn" onClick={() => { setShowLocation(true); onClose(); }}>
                            <MapPin size={22} strokeWidth={1.75} />
                            <span>Position</span>
                        </button>
                    </div>
                )}
            </div>

            <LocationPicker
                isOpen={showLocation}
                onClose={() => setShowLocation(false)}
                onLocationSelect={handleLocation}
            />
        </>
    );
};

const ComposerToolbar = { Buttons, Panel };
export default ComposerToolbar;
