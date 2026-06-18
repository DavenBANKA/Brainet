import React from 'react';
import {
    Image as ImageIcon,
    FileText,
    Video,
    X,
    User,
    Users,
    Globe,
    MapPin,
    AtSign,
    BookImage
} from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';
import RichTextEditor from './RichTextEditor';
import {
    formatMaxVideoDurationLabel,
    formatMaxVideoSizeLabel
} from '../constants/uploadLimits';

/**
 * Formulaire de publication.
 * @param {'modal'|'searchPage'} variant — page plein écran alignée Recherche, ou mise en page type modal.
 */
const SocialFeedComposerBody = ({
    idPrefix = 'modal',
    variant = 'modal',
    user,
    displayName,
    authorId,
    postContent,
    setPostContent,
    uploadPreviews,
    currentImageIndex,
    prevImage,
    nextImage,
    goToImage,
    removeImage,
    selectedFiles,
    selectedVideo,
    videoPreview,
    clearVideo,
    selectedDocument,
    clearDocument,
    selectedLocation,
    clearLocation,
    handleFileSelect,
    handleVideoSelect,
    handleDocumentSelect,
    handleLocationSelect,
    handleCreatePost,
    onOpenMentionPicker,
    onCloseHeader = () => {},
    onCancel = () => {},
    showInnerHeader = true,
    onOpenAlbum = null,   // NEW: ouvre le composeur d'album
    onOpenCollab = null,  // NEW: ouvre le sélecteur de collaborateurs
    collabCollaborators = [], // NEW: collaborateurs sélectionnés
    onPublishCollab = null,   // NEW: publie le post collab
    collabPublishing = false, // NEW: en cours de publication collab
}) => {
    const mediaId = `${idPrefix}-media`;
    const videoId = `${idPrefix}-video`;
    const documentId = `${idPrefix}-document`;
    const isPage = variant === 'searchPage';

    const publishDisabled =
        !postContent.trim() &&
        selectedFiles.length === 0 &&
        !selectedVideo &&
        !selectedDocument &&
        !selectedLocation;

    const toolbar = (
        <div className="modal-tools-icons post-composer-toolbar create-post-page__attach-toolbar" role="toolbar" aria-label="Pièces jointes, mentions et localisation">
            <div className="modal-tool-icon post-composer-tool">
                <input type="file" id={mediaId} hidden accept="image/*" multiple onChange={handleFileSelect} />
                <label htmlFor={mediaId} className="post-composer-tool__btn" title={`Photos (${selectedFiles.length}/10)`}>
                    <ImageIcon size={20} strokeWidth={2} />
                    <span className="post-composer-tool__label">Photos</span>
                    {selectedFiles.length > 0 && <span className="file-count-badge">{selectedFiles.length}</span>}
                </label>
            </div>
            <div className="modal-tool-icon post-composer-tool">
                <input type="file" id={videoId} hidden accept="video/*" onChange={handleVideoSelect} />
                <label
                    htmlFor={videoId}
                    className="post-composer-tool__btn"
                    title={`Vidéo (max ${formatMaxVideoSizeLabel()}, ${formatMaxVideoDurationLabel()})`}
                >
                    <Video size={20} strokeWidth={2} />
                    <span className="post-composer-tool__label">Vidéo</span>
                    {selectedVideo && <span className="file-count-badge">1</span>}
                </label>
            </div>
            <div className="modal-tool-icon post-composer-tool">
                <input
                    type="file"
                    id={documentId}
                    hidden
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf"
                    onChange={handleDocumentSelect}
                />
                <label htmlFor={documentId} className="post-composer-tool__btn" title="Document">
                    <FileText size={20} strokeWidth={2} />
                    <span className="post-composer-tool__label">Fichier</span>
                </label>
            </div>
            {typeof onOpenMentionPicker === 'function' && (
                <div className="modal-tool-icon post-composer-tool">
                    <button
                        type="button"
                        className="post-composer-tool__btn post-composer-tool__btn--mention"
                        onClick={onOpenMentionPicker}
                        title="Mentions @"
                    >
                        <AtSign size={20} strokeWidth={2} />
                        <span className="post-composer-tool__label">Mention</span>
                    </button>
                </div>
            )}
            <div className="modal-tool-icon post-composer-tool">
                <button
                    type="button"
                    className="post-composer-tool__btn post-composer-tool__btn--location"
                    onClick={handleLocationSelect}
                    title="Localisation"
                >
                    <MapPin size={20} strokeWidth={2} />
                    <span className="post-composer-tool__label">Lieu</span>
                </button>
            </div>
            {typeof onOpenAlbum === 'function' && (
                <div className="modal-tool-icon post-composer-tool">
                    <button
                        type="button"
                        className="post-composer-tool__btn post-composer-tool__btn--album"
                        onClick={onOpenAlbum}
                        title="Créer un album (jusqu'à 20 posts)"
                    >
                        <BookImage size={20} strokeWidth={2} />
                        <span className="post-composer-tool__label">Album</span>
                    </button>
                </div>
            )}
            {typeof onOpenCollab === 'function' && (
                <div className="modal-tool-icon post-composer-tool">
                    <button
                        type="button"
                        className="post-composer-tool__btn post-composer-tool__btn--collab"
                        onClick={onOpenCollab}
                        title="Inviter des collaborateurs"
                    >
                        <Users size={20} strokeWidth={2} />
                        <span className="post-composer-tool__label">Collab</span>
                        {collabCollaborators.length > 0 && (
                            <span className="file-count-badge">{collabCollaborators.length}</span>
                        )}
                    </button>
                </div>
            )}
        </div>
    );

    if (isPage) {
        return (
            <div className="create-post-page__composer-inner">
                <div className="create-post-page__editor-unified">
                    <RichTextEditor
                        className="rich-text-editor--create-post"
                        value={postContent}
                        onChange={setPostContent}
                        placeholder={`Quoi de neuf, ${user?.first_name || user?.firstName || user?.name?.split(' ')[0] || 'vous'} ?`}
                        maxLength={500}
                        authorId={authorId}
                    />
                </div>

                {(uploadPreviews.length > 0 ||
                    (selectedVideo && videoPreview) ||
                    selectedDocument ||
                    selectedLocation) && (
                    <div className="create-post-page__media-strip" aria-label="Aperçus des pièces jointes">
                        {uploadPreviews.map((src, index) => (
                            <div key={`${index}-${src}`} className="create-post-page__thumb-wrap">
                                <img src={src} alt="" className="create-post-page__thumb-img" />
                                <button
                                    type="button"
                                    className="create-post-page__thumb-remove"
                                    onClick={() => removeImage(index)}
                                    aria-label="Retirer cette image"
                                >
                                    <X size={12} strokeWidth={2.5} />
                                </button>
                            </div>
                        ))}
                        {selectedVideo && videoPreview && (
                            <div className="create-post-page__thumb-wrap create-post-page__thumb-wrap--video">
                                <video src={videoPreview} className="create-post-page__thumb-video" muted playsInline />
                                <button type="button" className="create-post-page__thumb-remove" onClick={clearVideo} aria-label="Retirer la vidéo">
                                    <X size={12} strokeWidth={2.5} />
                                </button>
                            </div>
                        )}
                        {selectedDocument && (
                            <div className="create-post-page__thumb-wrap create-post-page__thumb-wrap--doc">
                                <FileText size={18} strokeWidth={2} aria-hidden />
                                <button type="button" className="create-post-page__thumb-remove" onClick={clearDocument} aria-label="Retirer le fichier">
                                    <X size={12} strokeWidth={2.5} />
                                </button>
                            </div>
                        )}
                        {selectedLocation && (
                            <div className="create-post-page__thumb-wrap create-post-page__thumb-wrap--loc">
                                <MapPin size={18} strokeWidth={2} aria-hidden />
                                <button type="button" className="create-post-page__thumb-remove" onClick={clearLocation} aria-label="Retirer le lieu">
                                    <X size={12} strokeWidth={2.5} />
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {toolbar}

                <div className="create-post-page__action-row">
                    <button type="button" className="create-post-page__btn-cancel" onClick={onCancel}>
                        Annuler
                    </button>
                    {collabCollaborators.length > 0 ? (
                        <button
                            type="button"
                            className="create-post-page__btn-publish create-post-page__btn-collab"
                            disabled={collabPublishing}
                            onClick={onPublishCollab}
                        >
                            {collabPublishing ? 'Envoi…' : `Publier en collab (${collabCollaborators.length})`}
                        </button>
                    ) : (
                        <button type="button" className="create-post-page__btn-publish" disabled={publishDisabled} onClick={handleCreatePost}>
                            Publier
                        </button>
                    )}
                </div>

                {/* Preview des collaborateurs sélectionnés */}
                {collabCollaborators.length > 0 && (
                    <div className="collab-preview-bar">
                        <Users size={13} strokeWidth={2} />
                        <span>Avec :</span>
                        {collabCollaborators.map(c => (
                            <span key={c.id} className={`collab-preview-pill collab-preview-pill--${c.role === 'coauteur' ? 'coauteur' : 'invite'}`}>
                                {c.name}
                                <em>{c.role === 'coauteur' ? ' · co-auteur' : ' · invité'}</em>
                            </span>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    /* ——— Variante modal (classique) ——— */
    return (
        <>
            {showInnerHeader && (
                <div className="modal-header-fb post-composer-modal__header">
                    <div className="post-composer-modal__headline">
                        <p className="post-composer-modal__eyebrow" id={`${idPrefix}-composer-eyebrow`}>
                            Nouvelle publication
                        </p>
                        <h3 id={`${idPrefix}-composer-title`}>Créer un post</h3>
                    </div>
                    <button type="button" className="modal-close-btn post-composer-modal__close" onClick={onCloseHeader} aria-label="Fermer">
                        <X size={20} strokeWidth={2} />
                    </button>
                </div>
            )}
            <div className="modal-body-fb post-composer-modal__body">
                <div className="modal-user-row post-composer-identity">
                    <div className="user-avatar-fb post-composer-identity__avatar">
                        {user?.avatar_url ? (
                            <img src={getAvatarUrl(user.avatar_url)} alt="" />
                        ) : (
                            <User size={22} strokeWidth={2} aria-hidden />
                        )}
                    </div>
                    <div className="modal-user-info">
                        <strong className="post-composer-identity__name">{displayName}</strong>
                        <span className="post-visibility post-composer-visibility">
                            <Globe size={12} strokeWidth={2} aria-hidden />
                            Visible par tout le réseau Brainet
                        </span>
                    </div>
                </div>
                <div className="post-composer-editor-wrap">
                    <RichTextEditor
                        value={postContent}
                        onChange={setPostContent}
                        placeholder={`Quoi de neuf, ${user?.first_name || user?.firstName || user?.name?.split(' ')[0] || 'vous'} ?`}
                        maxLength={500}
                        authorId={authorId}
                    />

                    {uploadPreviews.length > 0 && (
                        <div className="image-carousel-container">
                            <div className="carousel-main">
                                <img src={uploadPreviews[currentImageIndex]} alt="" className="carousel-image" />
                                {uploadPreviews.length > 1 && (
                                    <>
                                        <button type="button" className="carousel-btn carousel-prev" onClick={prevImage}>
                                            ‹
                                        </button>
                                        <button type="button" className="carousel-btn carousel-next" onClick={nextImage}>
                                            ›
                                        </button>
                                    </>
                                )}
                                <button
                                    type="button"
                                    className="carousel-remove-btn"
                                    onClick={() => removeImage(currentImageIndex)}
                                    title="Supprimer cette image"
                                >
                                    <X size={16} />
                                </button>
                                <div className="carousel-counter">
                                    {currentImageIndex + 1} / {uploadPreviews.length}
                                </div>
                            </div>
                            {uploadPreviews.length > 1 && (
                                <div className="carousel-dots">
                                    {uploadPreviews.map((_, index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            className={`carousel-dot ${index === currentImageIndex ? 'active' : ''}`}
                                            onClick={() => goToImage(index)}
                                            aria-label={`Aller à l'image ${index + 1}`}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {selectedVideo && videoPreview && (
                        <div className="preview-container">
                            <div className="video-preview-modal">
                                <video
                                    src={videoPreview}
                                    controls
                                    style={{
                                        width: '100%',
                                        maxHeight: '400px',
                                        borderRadius: '12px',
                                        backgroundColor: '#000'
                                    }}
                                />
                                <div className="video-info">
                                    <Video size={20} />
                                    <span>{selectedVideo.name}</span>
                                </div>
                            </div>
                            <button type="button" className="remove-btn" onClick={clearVideo}>
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    {selectedDocument && (
                        <div className="preview-container">
                            <div className="document-preview-modal">
                                <FileText size={32} />
                                <span>{selectedDocument?.name}</span>
                            </div>
                            <button type="button" className="remove-btn" onClick={clearDocument}>
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    {selectedLocation && (
                        <div className="preview-container">
                            <div className="location-preview-modal-gps">
                                <MapPin size={32} />
                                <div className="location-info-gps">
                                    <div className="location-coords-preview">
                                        📍 {selectedLocation.latitude}, {selectedLocation.longitude}
                                    </div>
                                    {selectedLocation.address &&
                                        selectedLocation.address !==
                                            `${selectedLocation.latitude}, ${selectedLocation.longitude}` && (
                                            <div className="location-address-preview">{selectedLocation.address}</div>
                                        )}
                                </div>
                            </div>
                            <button type="button" className="remove-btn" onClick={clearLocation}>
                                <X size={14} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <div className="modal-footer-fb post-composer-modal__footer">
                {toolbar}
                <button type="button" className="fb-post-btn-modal post-composer-publish" disabled={publishDisabled} onClick={handleCreatePost}>
                    Publier
                </button>
            </div>
        </>
    );
};

export default SocialFeedComposerBody;
