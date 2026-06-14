import React, { useState, useRef } from 'react';
import {
    Plus,
    X,
    Image as ImageIcon,
    Video,
    FileText,
    ChevronUp,
    ChevronDown,
    BookImage
} from 'lucide-react';
import './AlbumComposer.css';

const MAX_SLIDES = 20;

const emptySlide = () => ({
    id: Date.now() + Math.random(),
    content: '',
    file: null,
    preview: null,
    mediaType: 'text', // 'text' | 'image' | 'video'
    uploading: false,
});

/**
 * Composeur d'album : jusqu'à 20 slides, chacune avec texte + 1 média.
 *
 * Props :
 *   onPublish(slides)  — appelé avec le tableau de slides finalisées
 *   onCancel()         — ferme le composeur
 *   isPublishing       — booléen : désactive les boutons pendant la publication
 */
const AlbumComposer = ({ onPublish, onCancel, isPublishing = false }) => {
    const [slides, setSlides] = useState([emptySlide()]);
    const [activeSlide, setActiveSlide] = useState(0);
    const [albumCaption, setAlbumCaption] = useState('');
    const fileRefs = useRef({});

    /* ── Gestion des slides ── */
    const addSlide = () => {
        if (slides.length >= MAX_SLIDES) return;
        const newSlide = emptySlide();
        const next = [...slides, newSlide];
        setSlides(next);
        setActiveSlide(next.length - 1);
    };

    const removeSlide = (index) => {
        if (slides.length === 1) return; // garder au moins 1
        const next = slides.filter((_, i) => i !== index);
        setSlides(next);
        setActiveSlide(Math.min(activeSlide, next.length - 1));
    };

    const moveSlide = (index, direction) => {
        const next = [...slides];
        const target = index + direction;
        if (target < 0 || target >= next.length) return;
        [next[index], next[target]] = [next[target], next[index]];
        setSlides(next);
        setActiveSlide(target);
    };

    const updateContent = (index, value) => {
        setSlides(prev => prev.map((s, i) => i === index ? { ...s, content: value } : s));
    };

    /* ── Sélection média ── */
    const handleFileSelect = (index, e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const isVideo = file.type.startsWith('video/');
        const preview = URL.createObjectURL(file);
        setSlides(prev => prev.map((s, i) => i === index ? {
            ...s,
            file,
            preview,
            mediaType: isVideo ? 'video' : 'image'
        } : s));
        // reset input pour permettre re-sélection
        e.target.value = '';
    };

    const clearMedia = (index) => {
        const slide = slides[index];
        if (slide.preview) URL.revokeObjectURL(slide.preview);
        setSlides(prev => prev.map((s, i) => i === index ? {
            ...s,
            file: null,
            preview: null,
            mediaType: 'text'
        } : s));
    };

    /* ── Validation ── */
    const canPublish = slides.some(s => s.content.trim() || s.file) && !isPublishing;

    /* ── Publication ── */
    const handlePublish = () => {
        const valid = slides.filter(s => s.content.trim() || s.file);
        if (valid.length === 0) return;
        onPublish(valid, albumCaption.trim());
    };

    const current = slides[activeSlide];

    return (
        <div className="album-composer">
            {/* En-tête */}
            <div className="album-composer__header">
                <div className="album-composer__header-left">
                    <BookImage size={18} strokeWidth={2} />
                    <span>Album · <strong>{slides.length}</strong>/{MAX_SLIDES} slides</span>
                </div>
                <button type="button" className="album-composer__close" onClick={onCancel}>
                    <X size={18} />
                </button>
            </div>

            {/* Description globale de l'album */}
            <div className="album-composer__global-caption">
                <textarea
                    className="album-composer__global-textarea"
                    placeholder="Écrire quelque chose sur cet album… (optionnel)"
                    value={albumCaption}
                    onChange={(e) => setAlbumCaption(e.target.value)}
                    maxLength={500}
                    rows={2}
                />
                {albumCaption.length > 0 && (
                    <span className="album-composer__global-count">{albumCaption.length}/500</span>
                )}
            </div>

            <div className="album-composer__body">
                {/* Colonne gauche : liste des slides */}
                <div className="album-composer__sidebar">
                    {slides.map((slide, index) => (
                        <div
                            key={slide.id}
                            className={`album-slide-thumb ${index === activeSlide ? 'album-slide-thumb--active' : ''}`}
                            onClick={() => setActiveSlide(index)}
                        >
                            <div className="album-slide-thumb__number">{index + 1}</div>
                            <div className="album-slide-thumb__preview">
                                {slide.preview ? (
                                    slide.mediaType === 'video'
                                        ? <video src={slide.preview} className="album-slide-thumb__img" muted />
                                        : <img src={slide.preview} className="album-slide-thumb__img" alt="" />
                                ) : (
                                    <div className="album-slide-thumb__empty">
                                        {slide.content ? (
                                            <span className="album-slide-thumb__text-preview">
                                                {slide.content.slice(0, 30)}{slide.content.length > 30 ? '…' : ''}
                                            </span>
                                        ) : (
                                            <span className="album-slide-thumb__placeholder">Vide</span>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div className="album-slide-thumb__actions">
                                <button
                                    type="button"
                                    className="album-slide-thumb__move"
                                    onClick={(e) => { e.stopPropagation(); moveSlide(index, -1); }}
                                    disabled={index === 0}
                                    title="Monter"
                                >
                                    <ChevronUp size={12} />
                                </button>
                                <button
                                    type="button"
                                    className="album-slide-thumb__move"
                                    onClick={(e) => { e.stopPropagation(); moveSlide(index, 1); }}
                                    disabled={index === slides.length - 1}
                                    title="Descendre"
                                >
                                    <ChevronDown size={12} />
                                </button>
                                {slides.length > 1 && (
                                    <button
                                        type="button"
                                        className="album-slide-thumb__remove"
                                        onClick={(e) => { e.stopPropagation(); removeSlide(index); }}
                                        title="Supprimer"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}

                    {slides.length < MAX_SLIDES && (
                        <button type="button" className="album-composer__add-slide" onClick={addSlide}>
                            <Plus size={16} />
                            <span>Ajouter</span>
                        </button>
                    )}
                </div>

                {/* Éditeur de la slide active */}
                <div className="album-composer__editor">
                    <div className="album-composer__slide-label">
                        Slide {activeSlide + 1} / {slides.length}
                    </div>

                    <textarea
                        className="album-composer__textarea"
                        placeholder="Quoi de neuf pour cette slide ?"
                        value={current.content}
                        onChange={(e) => updateContent(activeSlide, e.target.value)}
                        maxLength={500}
                        rows={4}
                    />
                    <div className="album-composer__char-count">
                        {current.content.length}/500
                    </div>

                    {/* Aperçu média */}
                    {current.preview && (
                        <div className="album-composer__media-preview">
                            {current.mediaType === 'video' ? (
                                <video src={current.preview} controls className="album-composer__media-img" />
                            ) : (
                                <img src={current.preview} alt="" className="album-composer__media-img" />
                            )}
                            <button
                                type="button"
                                className="album-composer__media-remove"
                                onClick={() => clearMedia(activeSlide)}
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    {/* Toolbar média */}
                    {!current.file && (
                        <div className="album-composer__toolbar">
                            <input
                                type="file"
                                id={`album-media-${current.id}`}
                                hidden
                                accept="image/*,video/*"
                                onChange={(e) => handleFileSelect(activeSlide, e)}
                            />
                            <label htmlFor={`album-media-${current.id}`} className="album-composer__tool-btn">
                                <ImageIcon size={16} />
                                <span>Photo / Vidéo</span>
                            </label>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div className="album-composer__footer">
                <span className="album-composer__footer-info">
                    {slides.filter(s => s.content.trim() || s.file).length} slide(s) avec contenu
                </span>
                <div className="album-composer__footer-actions">
                    <button type="button" className="album-composer__btn-cancel" onClick={onCancel}>
                        Annuler
                    </button>
                    <button
                        type="button"
                        className="album-composer__btn-publish"
                        disabled={!canPublish}
                        onClick={handlePublish}
                    >
                        {isPublishing ? 'Publication…' : 'Publier l\'album'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AlbumComposer;
