import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { getAvatarUrl } from '../utils/imageUtils';
import BadgeIcon from './BadgeIcon';
import LocationPicker from './LocationPicker';
import RichTextDisplay from './RichTextDisplay';
import CommunityCard from './CommunityCard';
import SocialFeedComposerBody from './SocialFeedComposerBody';
import AlbumComposer from './AlbumComposer';
import CollabComposer from './CollabComposer';
import CreatePostComposer from './CreatePostComposer';
import FollowSuggestions from './FollowSuggestions';
import StoriesBar from './StoriesBar';
import ShareSheet from './ShareSheet';
import PostCommentSheet from './PostCommentSheet';
import { generatePostShareUrl } from '../utils/shareUtils';
import {
  getPersonalizedFeed,
  mergeFeedItems,
} from '../services/recommendationService';
import {
    MAX_VIDEO_DURATION_SEC,
    MAX_VIDEO_SIZE_BYTES,
    formatMaxVideoDurationLabel,
    formatMaxVideoSizeLabel,
    getVideoDurationFromFile
} from '../constants/uploadLimits';
import {
    Heart,
    MessageCircle,
    Repeat,
    Share2,
    Image as ImageIcon,
    FileText,
    Send,
    X,
    Trophy,
    MoreVertical,
    User,
    Users,
    ArrowUpRight,
    Globe,
    Plus,
    Clock,
    Shield,
    Wind,
    Link,
    Flag,
    UserPlus,
    UserMinus,
    Check,
    Trash2,
    Pin,
    PinOff,
    Bookmark,
    Copy,
    LogIn,
    MapPin,
    Hash,
    Video,
    ChevronLeft,
    ChevronRight,
    Download,
    BookImage,
    Layers,
    Mic,
    Info,
    Calendar,
    Volume2,
    VolumeX,
} from 'lucide-react';
import './SocialFeed.css';
import './DocumentPreview.css';
import { feedbackService } from '../services/feedbackService';
import NotificationCenter from './NotificationCenter';
import ComposerToolbar from './ComposerToolbar';

// ── Sous-modules extraits (voir src/components/SocialFeed/) ─────────────────
import {
  POST_OVERFLOW_SHEET_MEDIA,
  getProfilePostThumb,
  generateAlias,
  filterAlbumSlides,
  addDeletedPostId,
  filterDeletedPosts,
} from './SocialFeed/postUtils';
import { PostCertificationBadge, AlbumCertificationBadge } from './SocialFeed/certification';
import { MediaDisplay } from './SocialFeed/media';
import ExpandableText from './SocialFeed/ExpandableText';

import SocialPostCard from './SocialFeed/SocialPostCard';

import SuggestionCarousel from './SocialFeed/SuggestionCarousel';

const SocialFeed = ({
    user,
    role, // Added
    organization,
    filterMode = 'global',
    groups = [],
    onRefreshGroups,
    groupId = null,
    hideInternalProfileHeader = false,
    targetUserId = null,
    groupAdminId = null,
    externalNewPost = null, // NEW PROP: Allows parents to inject a new post
    isPublicView = false, // NEW PROP: Indicates public viewing mode
    onActionClick = null, // NEW PROP: Callback for actions in public mode
    hashtagFilter = null, // NEW PROP: Filter posts by hashtag
    fullPageComposer = false, // Page plein écran /dashboard/create-post (même UI que l’ancien modal)
    profilePostsLayout = null, // 'grid' = grille carrée type Instagram (page profil)
    initialPosts = null, // ALBUM: si fourni, skip le fetch API et affiche ces posts directement
}) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [originalFeedState, setOriginalFeedState] = useState([]);
    const [feedState, setFeedState] = useState([]);

    const originalFeed = filterDeletedPosts(originalFeedState);
    const feed = filterDeletedPosts(feedState);

    const setOriginalFeed = (val) => {
        setOriginalFeedState(prev => {
            const raw = typeof val === 'function' ? val(prev) : val;
            return filterDeletedPosts(raw);
        });
    };

    const setFeed = (val) => {
        setFeedState(prev => {
            const raw = typeof val === 'function' ? val(prev) : val;
            return filterDeletedPosts(raw);
        });
    };
    const [publicCommunities, setPublicCommunities] = useState([]);
    const [postContent, setPostContent] = useState('');
    const [reposting, setReposting] = useState(null);
    const [, setShowAlbumComposer] = useState(false);
    const [albumPublishing, setAlbumPublishing] = useState(false);
    const [, setShowCollabComposer] = useState(false);
    const [collabCollaborators, setCollabCollaborators] = useState([]); // invités confirmés
    const [, setCollabPublishing] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState([]); // Changé de selectedFile à selectedFiles (array)
    const [uploadPreviews, setUploadPreviews] = useState([]); // Changé de uploadPreview à uploadPreviews (array)
    const [currentImageIndex, setCurrentImageIndex] = useState(0); // Pour le carrousel
    const [selectedVideo, setSelectedVideo] = useState(null); // Pour les vidéos
    const [videoPreview, setVideoPreview] = useState(null); // Prévisualisation vidéo
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [showLocationPicker, setShowLocationPicker] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newCommunity, setNewCommunity] = useState({ name: '', description: '' });
    const [suggestedUsers, setSuggestedUsers] = useState([]);
    const [suggestedCommunities, setSuggestedCommunities] = useState([]);
    const [followedIds, setFollowedIds] = useState(new Set());
    const [joinedGroupIds, setJoinedGroupIds] = useState(new Set());
    /** Barre type Instagram sous « Quoi de neuf » pendant l’envoi */
    const [postUploadProgress, setPostUploadProgress] = useState(null);
    const publishInFlightRef = useRef(false);

    // PAGINATION
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const loaderRef = useRef(null);
    const LIMIT = 20;

    // SMART FEED (Recommandations IA)
    const [smartFeedEnabled, setSmartFeedEnabled] = useState(false);
    const [aiSuggestions, setAiSuggestions] = useState([]);
    const [aiPattern, setAiPattern] = useState(null);
    const [, setAiLoading] = useState(false);

    const authorId = user?.id || organization?.id;
    const authorType = role || (user ? 'student' : 'organization');

    const [likingPosts, setLikingPosts] = useState(new Set());
    const [bookmarkingPosts, setBookmarkingPosts] = useState(new Set());
    const likingPostsRef = useRef(new Set());
    const bookmarkingPostsRef = useRef(new Set());

    useEffect(() => {
        likingPostsRef.current = likingPosts;
    }, [likingPosts]);

    useEffect(() => {
        bookmarkingPostsRef.current = bookmarkingPosts;
    }, [bookmarkingPosts]);

    const [activeMenuId, setActiveMenuId] = useState(null);
    const [storiesRefreshKey, setStoriesRefreshKey] = useState(0);
    const [activeShareMenuId, setActiveShareMenuId] = useState(null);
    const feedNoticeTimerRef = useRef(null);
    const [feedNotice, setFeedNotice] = useState(null);
    const showFeedNotice = (message, tone = 'info') => {
        if (feedNoticeTimerRef.current) clearTimeout(feedNoticeTimerRef.current);
        setFeedNotice({ message, tone });
        feedNoticeTimerRef.current = setTimeout(() => {
            setFeedNotice(null);
            feedNoticeTimerRef.current = null;
        }, 4200);
    };
    const [targetUserProfile, setTargetUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const feedRef = useRef(feed);

    useEffect(() => {
        feedRef.current = feed;
    }, [feed]);



    // Raccourci legacy : ouvrir la page de publication (ex. intégrations tierces)
    useEffect(() => {
        const handleOpenComposer = (event) => {
            const gid = event.detail?.groupId;
            if (gid) {
                navigate(`/dashboard/create-post?group=${encodeURIComponent(gid)}`);
            } else {
                navigate('/dashboard/create-post');
            }
        };

        window.addEventListener('openSocialComposer', handleOpenComposer);

        return () => {
            window.removeEventListener('openSocialComposer', handleOpenComposer);
        };
    }, [navigate]);

    /** Retour depuis /dashboard/create-post/mentions : réinjecter le texte (brouillon transmis par l’état de route). */
    useEffect(() => {
        if (!fullPageComposer) return;
        const patch = location.state?.fromMentionPicker;
        if (patch && typeof patch.postContent === 'string') {
            setPostContent(patch.postContent);
            const search = groupId ? `?group=${encodeURIComponent(groupId)}` : '';
            navigate(`/dashboard/create-post${search}`, { replace: true, state: {} });
        }
    }, [fullPageComposer, location.state, navigate, groupId]);

    const [searchParams, setSearchParams] = useSearchParams();
    const userIdInQuery = searchParams.get('user') || targetUserId;
    const postIdInQuery = searchParams.get('post');

    const clearPostQueryParam = () => {
        const next = new URLSearchParams(searchParams);
        next.delete('post');
        setSearchParams(next, { replace: true });
    };

    useEffect(() => {
        if (userIdInQuery) {
            const fetchTargetUser = async () => {
                try {
                    const res = await axios.get(`/social/profile/${userIdInQuery}`);
                    setTargetUserProfile(res.data);
                } catch (e) {
                    console.error("Target user fetch failed", e);
                }
            };
            fetchTargetUser();
        } else {
            setTargetUserProfile(null);
        }
    }, [userIdInQuery]);

    // Scroll automatique vers le post ciblé
    useEffect(() => {
        if (postIdInQuery && feed.length > 0) {
            const timer = setTimeout(() => {
                const postElement = document.getElementById(`post-${postIdInQuery}`);
                if (postElement) {
                    postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Ajouter un effet de highlight temporaire
                    postElement.classList.add('post-highlighted');
                    setTimeout(() => {
                        postElement.classList.remove('post-highlighted');
                    }, 3000);
                }
            }, 500); // Délai pour s'assurer que le DOM est prêt
            return () => clearTimeout(timer);
        }
    }, [postIdInQuery, feed]);

    // LISTEN FOR EXTERNAL NEW POSTS
    useEffect(() => {
        if (externalNewPost) {
            setFeed(prev => prev.some(p => p.id === externalNewPost.id) ? prev : [externalNewPost, ...prev]);
        }
    }, [externalNewPost]);

    // REAL-TIME POLLING (Auto-refresh every 8s) - Optimized with setTimeout
    useEffect(() => {
        let timerId;
        
        const poll = async () => {
            if (initialPosts !== null) return;
            
            if (!document.hidden && (authorId || isPublicView)) {
                if ((filterMode === 'groups' && !groupId) || filterMode === 'following') {
                    timerId = setTimeout(poll, 8000);
                    return;
                }
                
                const pollParams = {
                    userId: authorId || 'anonymous',
                    userType: authorType || 'anonymous',
                    groupId: groupId || undefined,
                };
                if (userIdInQuery) pollParams.profileUserId = userIdInQuery;

                try {
                    const res = await axios.get('/social/feed', { params: pollParams });
                    const newFeedData = filterAlbumSlides(filterDeletedPosts(res.data));
                    
                    const currentPostIds = new Set(feedRef.current.map(p => p.id));
                    const newPosts = newFeedData.filter(post => !currentPostIds.has(post.id));
                    
                    let hasChanges = newPosts.length > 0;
                    
                    let reconciledFeed = feedRef.current.map(currentPost => {
                        const updatedPost = newFeedData.find(p => p.id === currentPost.id);
                        if (updatedPost) {
                            // Check if stats changed significantly to justify re-render
                            if (updatedPost.likes_count !== currentPost.likes_count || 
                                updatedPost.comments_count !== currentPost.comments_count ||
                                updatedPost.views_count !== currentPost.views_count) {
                                hasChanges = true;
                            }

                            if (likingPostsRef.current.has(currentPost.id)) {
                                return {
                                    ...updatedPost,
                                    is_liked: currentPost.is_liked,
                                    likes_count: currentPost.likes_count
                                };
                            }
                            if (bookmarkingPostsRef.current.has(currentPost.id)) {
                                return { ...updatedPost, is_bookmarked: currentPost.is_bookmarked };
                            }
                            
                            const serverViews = updatedPost.views_count || 0;
                            const localViews = currentPost.views_count || 0;
                            const finalViews = Math.max(serverViews, localViews);

                            return { ...updatedPost, views_count: finalViews };
                        }
                        return currentPost;
                    });

                    if (newPosts.length > 0) {
                        reconciledFeed = [...newPosts, ...reconciledFeed];
                    }

                    if (hasChanges) {
                        setFeed(reconciledFeed);
                        setOriginalFeed(reconciledFeed);
                    }
                } catch (err) {
                    console.error("Polling error", err);
                }
            }
            timerId = setTimeout(poll, 8000);
        };

        timerId = setTimeout(poll, 8000);
        return () => clearTimeout(timerId);
    }, [authorId, authorType, groupId, filterMode, user, organization, isPublicView, userIdInQuery, initialPosts]);

    const loadFeed = async (isInitial = true) => {
        // Si le mode Smart Feed est activé, utiliser le chargement IA
        if (smartFeedEnabled && !isPublicView && filterMode === 'global') {
            await loadSmartFeed(isInitial);
            return;
        }

        if (isInitial) {
            setLoading(true);
            setOffset(0);
            setHasMore(true);
        } else {
            setLoadingMore(true);
        }

        try {
            const currentOffset = isInitial ? 0 : offset;
            
            const feedParams = {
                userId: authorId || 'anonymous',
                userType: authorType || 'anonymous',
                groupId: groupId || undefined,
                _t: Date.now(),
                limit: LIMIT,
                offset: currentOffset
            };
            if (userIdInQuery) feedParams.profileUserId = userIdInQuery;

            const promises = [
                axios.get('/social/feed', { params: feedParams })
            ];

            if (isInitial && !isPublicView) {
                promises.push(axios.get('/students/groups/public'));
                promises.push(axios.get('/students/popular'));
                promises.push(axios.get('/students/groups/trending'));
                if (authorId) {
                    promises.push(axios.get(`/social/profile/${authorId}/following`));
                    promises.push(axios.get(`/students/${authorId}/groups`));
                }
            }

            const results = await Promise.all(promises);
            
            const feedRes = results[0];
            const rawData = feedRes.data || [];
            const feedData = filterAlbumSlides(rawData);
            
            if (isInitial) {
                setOriginalFeed(feedData);
                applyFilter(feedData, filterMode);
                setOffset(LIMIT);
            } else {
                let addedCount = 0;
                setOriginalFeed(prev => {
                    const ids = new Set(prev.map(p => p.id));
                    const newPosts = feedData.filter(p => !ids.has(p.id));
                    addedCount = newPosts.length;
                    return [...prev, ...newPosts];
                });
                setFeed(prev => {
                    const ids = new Set(prev.map(p => p.id));
                    return [...prev, ...feedData.filter(p => !ids.has(p.id))];
                });
                setOffset(prev => prev + LIMIT);
                // Si aucun nouveau post après déduplication → plus rien à charger
                if (addedCount === 0) {
                    setHasMore(false);
                }
            }

            // Si le backend retourne moins que LIMIT → plus de posts disponibles
            if (rawData.length < LIMIT) {
                setHasMore(false);
            }

            // Si le backend retourne 0 posts → stopper immédiatement
            if (rawData.length === 0) {
                setHasMore(false);
            }

            if (isInitial && results.length > 1) {
                setPublicCommunities(results[1].data);
                setSuggestedUsers(results[2]?.data || []);
                setSuggestedCommunities(results[3]?.data || []);
                
                if (results[4]) {
                    setFollowedIds(new Set(results[4].data.map(f => String(f.following_id))));
                }
                if (results[5]) {
                    setJoinedGroupIds(new Set(results[5].data.map(g => String(g.group?.id))));
                }
            }
        } catch (error) {
            console.error('Erreur chargement:', error);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    // ─────────────────────────────────────────────────────────────
    // SMART FEED (Recommandations IA)
    // ─────────────────────────────────────────────────────────────

    const loadSmartFeed = async (isInitial = true) => {
        if (isInitial) {
            setLoading(true);
            setAiLoading(true);
            setOffset(0);
            setHasMore(true);
        } else {
            setLoadingMore(true);
        }

        try {
            const currentOffset = isInitial ? 0 : offset;

            const result = await getPersonalizedFeed(currentOffset, LIMIT);

            if (result.success) {
                const feedData = filterAlbumSlides(result.posts || []);

                if (isInitial) {
                    setOriginalFeed(feedData);
                    setFeed(feedData);
                    setAiSuggestions(result.suggestions || []);
                    setAiPattern(result.pattern);
                    setOffset(LIMIT);
                } else {
                    let addedCount = 0;
                    setOriginalFeed(prev => {
                        const ids = new Set(prev.map(p => p.id));
                        const newPosts = feedData.filter(p => !ids.has(p.id));
                        addedCount = newPosts.length;
                        return [...prev, ...newPosts];
                    });
                    setFeed(prev => {
                        const ids = new Set(prev.map(p => p.id));
                        return [...prev, ...feedData.filter(p => !ids.has(p.id))];
                    });
                    // Ajouter les nouvelles suggestions
                    setAiSuggestions(prev => [...prev, ...(result.suggestions || [])]);
                    setOffset(prev => prev + LIMIT);
                    if (addedCount === 0) {
                        setHasMore(false);
                    }
                }

                // Si pas assez de posts → plus de contenu disponible
                if (feedData.length < LIMIT / 2) {
                    setHasMore(false);
                }
            } else {
                // Fallback: désactiver le smart feed et charger le feed normal
                setSmartFeedEnabled(false);
                await loadFeed(isInitial);
            }
        } catch (error) {
            console.error('[SmartFeed] Erreur chargement:', error);
            // Fallback: désactiver le smart feed
            setSmartFeedEnabled(false);
            await loadFeed(isInitial);
        } finally {
            setLoading(false);
            setLoadingMore(false);
            setAiLoading(false);
        }
    };

    useEffect(() => {
        if (initialPosts !== null || !hasMore || loading || loadingMore) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    loadFeed(false);
                }
            },
            { threshold: 0.1 }
        );

        if (loaderRef.current) {
            observer.observe(loaderRef.current);
        }

        return () => observer.disconnect();
    }, [hasMore, loading, loadingMore, initialPosts, offset]);

    const applyFilter = (data, mode) => {
        let filtered = data;

        // Filtrage par hashtag si spécifié
        if (hashtagFilter) {
            const hashtagRegex = new RegExp(`#${hashtagFilter}\\b`, 'i');
            filtered = filtered.filter(post => {
                // Vérifier dans le contenu du post
                if (post.content && hashtagRegex.test(post.content)) {
                    return true;
                }
                // Vérifier dans le contenu du post original (pour les reposts)
                if (post.original_post?.content && hashtagRegex.test(post.original_post.content)) {
                    return true;
                }
                return false;
            });
        }

        // Le filtrage est désormais géré côté serveur via profileUserId

        if (mode === 'groups' && !groupId) {
            setFeed(filtered.filter(post => post.group_id));
        } else {
            setFeed(filtered);
        }
    };

    // Si initialPosts fourni (mode album), injecter directement sans fetch
    useEffect(() => {
        if (initialPosts !== null) {
            setFeed(initialPosts);
            setOriginalFeed(initialPosts);
            setLoading(false);
            return;
        }
        if (user || organization || isPublicView) {
            loadFeed();
        }
    }, [filterMode, user, organization, userIdInQuery, groupId, isPublicView, hashtagFilter, initialPosts]);

    const handleJoinPublic = async (commId) => {
        try {
            await axios.post(`/students/${authorId}/groups/${commId}/join`, { accessCode: null });
            showFeedNotice('Communauté rejointe.', 'success');
            setJoinedGroupIds(prev => new Set(prev).add(String(commId)));
            loadFeed();
            if (onRefreshGroups) onRefreshGroups();
        } catch (error) {
            showFeedNotice(error.response?.data?.error || "Erreur lors de l'adhésion.", 'error');
        }
    };

    const handleCreateCommunity = async () => {
        if (!newCommunity.name.trim()) return;
        try {
            await axios.post(`/students/${authorId}/communities`, newCommunity);
            setNewCommunity({ name: '', description: '' });
            setShowCreateModal(false);
            loadFeed();
            if (onRefreshGroups) onRefreshGroups();
            showFeedNotice('Votre communauté a été créée.', 'success');
        } catch (error) {
            console.error('Erreur creation:', error);
            showFeedNotice(error.response?.data?.error || 'Impossible de créer la communauté.', 'error');
        }
    };

    const _handleFileSelect = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        // Limiter à 10 images maximum
        const maxImages = 10;
        if (selectedFiles.length + files.length > maxImages) {
            showFeedNotice(`Vous ne pouvez uploader que ${maxImages} images maximum.`, 'error');
            return;
        }

        // Validation des fichiers
        const validFiles = [];
        const validPreviews = [];

        for (const file of files) {
            // Validation du type de fichier (images seulement pour le multi-upload)
            const isImage = file.type.startsWith('image/');
            
            if (!isImage) {
                showFeedNotice('Seules les images sont acceptées pour le multi-upload.', 'error');
                continue;
            }

            // Validation de la taille (10MB max par image)
            const maxSize = 10 * 1024 * 1024; // 10MB
            if (file.size > maxSize) {
                showFeedNotice(`${file.name} est trop volumineux (max. 10 Mo par image).`, 'error');
                continue;
            }

            try {
                // Compression côté client
                const { clientMediaCompression } = await import('../utils/mediaCompression');
                const compressedFile = await clientMediaCompression.processFile(file, 'post');
                validFiles.push(compressedFile);
                validPreviews.push(URL.createObjectURL(compressedFile));
                console.log(`✅ Image compressée: ${file.name}`);
            } catch (error) {
                console.error('Erreur traitement fichier:', error);
                // Fallback: utiliser le fichier original
                validFiles.push(file);
                validPreviews.push(URL.createObjectURL(file));
            }
        }

        // Ajouter les nouveaux fichiers aux existants
        setSelectedFiles([...selectedFiles, ...validFiles]);
        setUploadPreviews([...uploadPreviews, ...validPreviews]);
        setCurrentImageIndex(selectedFiles.length); // Aller à la première nouvelle image
        
        // Réinitialiser la vidéo si des images sont sélectionnées
        if (validFiles.length > 0) {
            setSelectedVideo(null);
            setVideoPreview(null);
        }
    };

    const _handleVideoSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const resetInput = () => {
            e.target.value = '';
        };

        // Validation du type de fichier (vidéos seulement)
        const isVideo = file.type.startsWith('video/');
        
        if (!isVideo) {
            showFeedNotice('Seules les vidéos sont acceptées (MP4, MOV, AVI, etc.).', 'error');
            resetInput();
            return;
        }

        if (file.size > MAX_VIDEO_SIZE_BYTES) {
            showFeedNotice(`Vidéo trop volumineuse (max. ${formatMaxVideoSizeLabel()}).`, 'error');
            resetInput();
            return;
        }

        try {
            const durationSec = await getVideoDurationFromFile(file);
            if (durationSec > MAX_VIDEO_DURATION_SEC) {
                showFeedNotice(`Vidéo trop longue (max. ${formatMaxVideoDurationLabel()}).`, 'error');
                resetInput();
                return;
            }
        } catch {
            showFeedNotice('Impossible de lire la durée de cette vidéo. Essayez le format MP4.', 'error');
            resetInput();
            return;
        }

        // Créer une prévisualisation
        const preview = URL.createObjectURL(file);
        setSelectedVideo(file);
        setVideoPreview(preview);
        
        // Réinitialiser les autres médias
        setSelectedFiles([]);
        setUploadPreviews([]);
        setSelectedDocument(null);
    };

    const _removeImage = (index) => {
        const newFiles = selectedFiles.filter((_, i) => i !== index);
        const newPreviews = uploadPreviews.filter((_, i) => i !== index);
        
        // Libérer la mémoire de l'URL
        URL.revokeObjectURL(uploadPreviews[index]);
        
        setSelectedFiles(newFiles);
        setUploadPreviews(newPreviews);
        
        // Ajuster l'index si nécessaire
        if (currentImageIndex >= newFiles.length && newFiles.length > 0) {
            setCurrentImageIndex(newFiles.length - 1);
        } else if (newFiles.length === 0) {
            setCurrentImageIndex(0);
        }
    };

    const _nextImage = () => {
        setCurrentImageIndex((prev) => (prev + 1) % uploadPreviews.length);
    };

    const _prevImage = () => {
        setCurrentImageIndex((prev) => (prev - 1 + uploadPreviews.length) % uploadPreviews.length);
    };

    const _goToImage = (index) => {
        setCurrentImageIndex(index);
    };

    const _handleDocumentSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validation du type de fichier (documents seulement)
        const isDocument = file.type === 'application/pdf' || 
                          file.type.includes('document') || 
                          file.type.includes('spreadsheet') || 
                          file.type.includes('presentation') ||
                          file.type === 'text/plain' ||
                          ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf'].includes(
                              file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
                          );
        
        if (!isDocument) {
            showFeedNotice('Veuillez sélectionner un document (PDF, Word, Excel, PowerPoint, etc.).', 'error');
            return;
        }

        // Validation de la taille (50MB max)
        const maxSize = 50 * 1024 * 1024; // 50MB
        if (file.size > maxSize) {
            showFeedNotice('Fichier trop volumineux (max. 50 Mo).', 'error');
            return;
        }

        console.log(`📄 Document sélectionné: ${file.name} (${Math.round(file.size / 1024 / 1024)}MB)`);

        // Pour les documents, pas de compression côté client
        setSelectedDocument(file);
    };

    const _handleLocationSelect = () => {
        setShowLocationPicker(true);
    };

    const handleLocationPicked = (location) => {
        setSelectedLocation(location);
        setShowLocationPicker(false);
    };

    const _handleOpenMentionPicker = () => {
        const qs = groupId ? `?group=${encodeURIComponent(groupId)}` : '';
        navigate(`/dashboard/create-post/mentions${qs}`, {
            state: { draftPostContent: postContent }
        });
    };

    const _handleCreatePost = async () => {
        if (!postContent.trim() && selectedFiles.length === 0 && !selectedDocument && !selectedVideo && !selectedLocation) return;
        if (publishInFlightRef.current) return;
        publishInFlightRef.current = true;

        const snap = {
            content: postContent,
            files: [...selectedFiles],
            video: selectedVideo,
            document: selectedDocument,
            location: selectedLocation,
            repostTarget: reposting
        };

        const previewsToRevoke = [...uploadPreviews];
        const videoPrev = videoPreview;

        setPostContent('');
        setSelectedFiles([]);
        setUploadPreviews([]);
        setCurrentImageIndex(0);
        setSelectedVideo(null);
        setVideoPreview(null);
        setSelectedDocument(null);
        setSelectedLocation(null);
        setReposting(null);

        previewsToRevoke.forEach((u) => {
            try {
                URL.revokeObjectURL(u);
            } catch {
                /* ignore */
            }
        });
        if (videoPrev) {
            try {
                URL.revokeObjectURL(videoPrev);
            } catch {
                /* ignore */
            }
        }

        const totalUploadParts =
            snap.files.length + (snap.video ? 1 : 0) + (snap.document ? 1 : 0);
        const showProgressRail = totalUploadParts > 0 || !!snap.repostTarget;

        if (showProgressRail) {
            setPostUploadProgress({ percent: totalUploadParts > 0 ? 2 : 25 });
        }

        const uploadMediaConfig = {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 3 * 60 * 60 * 1000
        };

        try {
            let mediaUrls = [];
            let videoData = null;
            let documentData = null;
            let newPost = null;

            const seg = totalUploadParts > 0 ? 78 / totalUploadParts : 0;
            let offset = 0;

            if (snap.repostTarget) {
                setPostUploadProgress({ percent: 35 });
                const res = await axios.post(`/social/posts/${snap.repostTarget.id}/repost`, {
                    authorId,
                    authorType,
                    content: snap.content
                });
                newPost = res.data;
                setPostUploadProgress({ percent: 100 });
            } else {
                for (const file of snap.files) {
                    const formData = new FormData();
                    formData.append('file', file);
                    const uploadRes = await axios.post('/upload/media', formData, {
                        ...uploadMediaConfig,
                        onUploadProgress: (ev) => {
                            if (!ev.total || !totalUploadParts) return;
                            const intra = (ev.loaded / ev.total) * seg;
                            setPostUploadProgress({
                                percent: Math.min(92, offset + intra)
                            });
                        }
                    });
                    mediaUrls.push(uploadRes.data.url);
                    offset += seg;
                    setPostUploadProgress({ percent: Math.min(92, offset) });
                }

                if (snap.video) {
                    const formData = new FormData();
                    formData.append('file', snap.video);
                    const uploadRes = await axios.post('/upload/media', formData, {
                        ...uploadMediaConfig,
                        onUploadProgress: (ev) => {
                            if (!ev.total || !totalUploadParts) return;
                            const intra = (ev.loaded / ev.total) * seg;
                            setPostUploadProgress({
                                percent: Math.min(92, offset + intra)
                            });
                        }
                    });
                    videoData = uploadRes.data;
                    offset += seg;
                    setPostUploadProgress({ percent: Math.min(92, offset) });
                }

                if (snap.document) {
                    const formData = new FormData();
                    formData.append('file', snap.document);
                    const uploadRes = await axios.post('/upload/media', formData, {
                        ...uploadMediaConfig,
                        onUploadProgress: (ev) => {
                            if (!ev.total || !totalUploadParts) return;
                            const intra = (ev.loaded / ev.total) * seg;
                            setPostUploadProgress({
                                percent: Math.min(92, offset + intra)
                            });
                        }
                    });
                    documentData = uploadRes.data;
                    offset += seg;
                    setPostUploadProgress({ percent: Math.min(92, offset) });
                }

                if (totalUploadParts > 0) {
                    setPostUploadProgress({ percent: Math.min(96, offset || 90) });
                }

                const res = await axios.post('/social/posts', {
                    authorId,
                    authorType,
                    content: snap.content,
                    mediaType:
                        mediaUrls.length > 0
                            ? 'images'
                            : videoData
                              ? 'video'
                              : documentData
                                ? documentData.type
                                : snap.location
                                  ? 'location'
                                  : 'text',
                    mediaUrl:
                        mediaUrls.length > 0
                            ? JSON.stringify(mediaUrls)
                            : videoData
                              ? videoData.url
                              : documentData
                                ? documentData.url
                                : null,
                    groupId: groupId || null,
                    location: snap.location
                        ? {
                              latitude: snap.location.latitude,
                              longitude: snap.location.longitude,
                              address:
                                  snap.location.address ||
                                  `${snap.location.latitude}, ${snap.location.longitude}`
                          }
                        : null
                });
                newPost = res.data;
                if (showProgressRail) {
                    setPostUploadProgress({ percent: 100 });
                }
            }

            feedbackService.play('SUCCESS');

            if (newPost) {
                // Si on publie dans un groupe, recharger le feed pour avoir les données complètes
                if (groupId) {
                    loadFeed();
                } else {
                    setFeed((prev) => [newPost, ...prev]);
                    setOriginalFeed((prev) => [newPost, ...prev]);
                }
            } else {
                loadFeed();
            }

            if (showProgressRail) {
                window.setTimeout(() => setPostUploadProgress(null), 550);
            }

            if (fullPageComposer) {
                if (groupId) {
                    navigate(`/dashboard/group/${groupId}`, { replace: true });
                } else {
                    navigate('/dashboard', { replace: true, state: { feedTab: 0 } });
                }
            }
        } catch (error) {
            console.error('Erreur publication:', error);
            setPostUploadProgress(null);
            showFeedNotice('Impossible de publier : ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            publishInFlightRef.current = false;
        }
    };

    // Live en pause — démarrage désactivé
    // (handler retiré volontairement)

    /**
     * Publication d'un album : upload des médias de chaque slide,
     * puis création d'un post réel par slide + 1 post parent album.
     * Les slides sont de vrais posts social_posts avec extra.parent_album_id.
     */
    const handlePublishAlbum = async (slides, albumCaption = '') => {
        setAlbumPublishing(true);
        try {
            const uploadMediaConfig = {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 3 * 60 * 60 * 1000
            };

            // 1. Upload les médias de chaque slide
            const resolvedSlides = [];
            for (const slide of slides) {
                const mediaItems = [];
                const slideFiles = slide.files || (slide.file ? [slide.file] : []);

                if (slideFiles.length > 0) {
                    for (const file of slideFiles) {
                        const formData = new FormData();
                        formData.append('file', file);
                        const uploadRes = await axios.post('/upload/media', formData, uploadMediaConfig);
                        mediaItems.push({
                            url: uploadRes.data.url,
                            type: file.type.startsWith('video/') ? 'video' : 'image'
                        });
                    }
                }

                let mediaUrl = null;
                let mediaType = slide.mediaType || 'text';

                if (mediaItems.length === 1) {
                    mediaUrl = mediaItems[0].url;
                    mediaType = mediaItems[0].type;
                } else if (mediaItems.length > 1) {
                    mediaUrl = JSON.stringify(mediaItems);
                    mediaType = 'mixed';
                }

                resolvedSlides.push({
                    content: slide.content || '',
                    mediaUrl,
                    mediaType
                });
            }

            // 2. Générer un ID d'album côté frontend (évite le besoin d'un PATCH)
            //    Cet ID est stocké dans le media_url de chaque slide pour les filtrer du feed global.
            const frontendAlbumId = `alb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            // 3. Créer un vrai post par slide AVANT le post album
            //    Chaque slide stocke frontendAlbumId pour être filtré du feed global.
            const slidePostIds = [];
            for (const slide of resolvedSlides) {
                const slideMediaUrl = JSON.stringify({
                    url: slide.mediaUrl || null,
                    parentAlbumId: frontendAlbumId
                });
                const slideRes = await axios.post('/social/posts', {
                    authorId,
                    authorType,
                    content: slide.content || '',
                    mediaType: slide.mediaType || 'text',
                    mediaUrl: slideMediaUrl,
                    groupId: groupId || null,
                    location: null,
                });
                slidePostIds.push(slideRes.data.id);
            }

            // 4. Créer le post album EN DERNIER avec tous les IDs slides déjà inclus
            //    → Aucun PATCH nécessaire, tout est complet dès la création
            const slidesWithIds = resolvedSlides.map((s, i) => ({
                ...s,
                postId: slidePostIds[i]
            }));
            const albumRes = await axios.post('/social/posts', {
                authorId,
                authorType,
                content: albumCaption,
                mediaType: 'album',
                mediaUrl: JSON.stringify({ slides: slidesWithIds }),
                groupId: groupId || null,
                location: null
            });
            const albumPost = albumRes.data;
            const albumPostId = albumPost.id;

            // Ajouter au feed local
            if (albumPost) {
                setFeed(prev => [albumPost, ...prev]);
                setOriginalFeed(prev => [albumPost, ...prev]);
            }

            setShowAlbumComposer(false);
            feedbackService.play('SUCCESS');
            showFeedNotice('Album publié avec succès.', 'success');

            // Naviguer vers la page album après création
            if (fullPageComposer) {
                navigate(`/album/${albumPostId}`, { replace: true });
            }
        } catch (error) {
            console.error('Erreur publication album:', error);
            feedbackService.play('ERROR');
            showFeedNotice('Erreur lors de la publication de l\'album : ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            setAlbumPublishing(false);
        }
    };

    /**
     * Publication d'un post collab : upload du média si présent,
     * puis POST /social/collab avec les collaborateurs.
     */
    const _handlePublishCollab = async () => {
        if (collabCollaborators.length === 0) return;
        setCollabPublishing(true);
        try {
            const uploadMediaConfig = {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 3 * 60 * 60 * 1000
            };

            let uploadedMediaUrl  = null;
            let uploadedMediaType = 'text';

            // Upload du média si présent dans le composeur normal
            if (selectedFiles.length > 0) {
                const formData = new FormData();
                formData.append('file', selectedFiles[0]);
                const res = await axios.post('/upload/media', formData, uploadMediaConfig);
                uploadedMediaUrl  = res.data.url;
                uploadedMediaType = 'image';
            } else if (selectedVideo) {
                const formData = new FormData();
                formData.append('file', selectedVideo);
                const res = await axios.post('/upload/media', formData, uploadMediaConfig);
                uploadedMediaUrl  = res.data.url;
                uploadedMediaType = 'video';
            }

            await axios.post('/social/collab', {
                authorId:      authorId,
                authorType:    authorType,
                content:       postContent,
                mediaUrl:      uploadedMediaUrl,
                mediaType:     uploadedMediaType,
                collaborators: collabCollaborators,
            });

            // Réinitialiser le composeur
            setPostContent('');
            setSelectedFiles([]);
            setUploadPreviews([]);
            setSelectedVideo(null);
            setVideoPreview(null);
            setCollabCollaborators([]);
            setShowCollabComposer(false);

            feedbackService.play('SUCCESS');
            showFeedNotice(
                `Post collab créé — en attente de ${collabCollaborators.length} collaborateur(s).`,
                'success'
            );
        } catch (error) {
            console.error('Erreur publication collab:', error);
            feedbackService.play('ERROR');
            showFeedNotice('Erreur lors de la création du post collab : ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            setCollabPublishing(false);
        }
    };

    // === handleCreatePostDirect : version directe pour CreatePostComposer ===
    // Accepte { files, videoFile, caption } sans passer par l'état React
    const handleCreatePostDirect = React.useCallback(async ({ files = [], videoFile = null, caption = '', location = null, doc = null, isReel = false, isMoment = false }) => {
        if (!caption.trim() && files.length === 0 && !videoFile && !doc) return;
        if (publishInFlightRef.current) return;
        publishInFlightRef.current = true;

        const uploadMediaConfig = {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 3 * 60 * 60 * 1000
        };

        // Tous les médias (images + vidéos) dans un seul tableau
        const allMediaFiles = [
            ...files,
            ...(videoFile ? [videoFile] : [])
        ];
        const totalParts = allMediaFiles.length + (doc ? 1 : 0);
        if (totalParts > 0) setPostUploadProgress({ percent: 2 });

        try {
            const mediaItems = []; // [{url, type}]
            let docData = null;
            const seg = totalParts > 0 ? 78 / totalParts : 0;
            let offset = 0;

            // Uploader tous les médias (images + vidéos mélangés) — indépendamment
            for (const file of allMediaFiles) {
                try {
                    const fd = new FormData();
                    fd.append('file', file);
                    const r = await axios.post('/upload/media', fd, {
                        ...uploadMediaConfig,
                        onUploadProgress: (ev) => {
                            if (!ev.total) return;
                            setPostUploadProgress({ percent: Math.min(92, offset + (ev.loaded / ev.total) * seg) });
                        }
                    });
                    mediaItems.push({
                        url:  r.data.url,
                        type: file.type.startsWith('video/') ? 'video' : 'image'
                    });
                } catch (err) {
                    console.warn(`Upload échoué pour ${file.name}:`, err.message);
                    // On continue avec les autres fichiers
                }
                offset += seg;
                setPostUploadProgress({ percent: Math.min(92, offset) });
            }

            if (doc) {
                const fd = new FormData();
                fd.append('file', doc);
                const r = await axios.post('/upload/media', fd, {
                    ...uploadMediaConfig,
                    onUploadProgress: (ev) => {
                        if (!ev.total) return;
                        setPostUploadProgress({ percent: Math.min(92, offset + (ev.loaded / ev.total) * seg) });
                    }
                });
                docData = r.data;
                offset += seg;
                setPostUploadProgress({ percent: Math.min(92, offset) });
            }

            if (totalParts > 0) setPostUploadProgress({ percent: 96 });

            // Déterminer le type de média
            let mediaType, mediaUrl, filename;
            const hasVideo = mediaItems.some(m => m.type === 'video');
            const hasImage = mediaItems.some(m => m.type === 'image');

            if (mediaItems.length === 0 && docData) {
                // Uniquement un document
                mediaType = docData.type || 'document';
                mediaUrl  = docData.url;
                filename  = doc.name;
            } else if (mediaItems.length === 1 && !hasVideo) {
                // Une seule image — moment si publié depuis l'onglet MOMENT
                mediaType = isMoment ? 'moment' : 'image';
                mediaUrl  = mediaItems[0].url;
            } else if (mediaItems.length === 1 && hasVideo) {
                // Une seule vidéo — reel si publié depuis l'onglet REEL
                mediaType = isReel ? 'reel' : 'video';
                mediaUrl  = mediaItems[0].url;
            } else if (hasVideo || (hasImage && mediaItems.length > 1)) {
                // Mélange ou plusieurs images → mixed/images
                if (hasVideo && hasImage) {
                    // Vrai mélange : mixed avec metadata de type
                    mediaType = 'mixed';
                    mediaUrl  = JSON.stringify(mediaItems); // [{url, type}]
                } else {
                    // Plusieurs images seulement — moment si onglet MOMENT
                    mediaType = isMoment ? 'moment' : 'images';
                    mediaUrl  = JSON.stringify(mediaItems.map(m => m.url));
                }
            } else {
                mediaType = 'text';
                mediaUrl  = null;
            }

            const res = await axios.post('/social/posts', {
                authorId,
                authorType,
                content: caption,
                mediaType,
                mediaUrl,
                filename: filename || null,
                groupId: groupId || null,
                location: location ? {
                    latitude:  location.latitude,
                    longitude: location.longitude,
                    address:   location.address || `${location.latitude}, ${location.longitude}`
                } : null,
                extra: (mediaItems.length > 0 && docData)
                    ? JSON.stringify({ doc: { url: docData.url, name: doc.name, type: docData.type } })
                    : null
            });

            const newPost = res.data;
            feedbackService.play('SUCCESS');
            if (totalParts > 0) {
                setPostUploadProgress({ percent: 100 });
                window.setTimeout(() => setPostUploadProgress(null), 550);
            }

            if (newPost) {
                if (groupId) loadFeed();
                else if (isMoment) {
                    // Un moment ne doit PAS apparaître dans le feed des posts
                    // (il est filtré côté backend via media_type='moment')
                } else {
                    setFeed(prev => [newPost, ...prev]);
                    setOriginalFeed(prev => [newPost, ...prev]);
                }
            } else {
                if (!isMoment) loadFeed();
            }
            // Navigation gérée par CreatePostComposer (timer 3s)
        } catch (error) {
            console.error('Erreur publication directe:', error);
            setPostUploadProgress(null);
            showFeedNotice('Impossible de publier : ' + (error.response?.data?.error || error.message), 'error');
        } finally {
            publishInFlightRef.current = false;
        }
     
    }, [authorId, authorType, groupId, navigate]);



    const handleLike = useCallback(async (postId) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('like');
            return;
        }

        // Prevent double-clicks during active request
        if (likingPosts.has(postId)) return;

        // 1. Mark as being processed
        setLikingPosts(prev => new Set(prev).add(postId));

        // 2. Optimistic Update
        const updateFeedState = (currentFeed) => currentFeed.map(post => {
            if (post.id === postId) {
                const isNowLiked = !post.is_liked;
                return {
                    ...post,
                    is_liked: isNowLiked,
                    likes_count: isNowLiked ? (post.likes_count + 1) : Math.max(0, post.likes_count - 1)
                };
            }
            return post;
        });

        const postBeforeUpdate = feed.find(p => p.id === postId);
        const targetIsLiked = !postBeforeUpdate?.is_liked;

        const originalFeedStateBefore = [...feed];
        setFeed(updateFeedState);
        setOriginalFeed(updateFeedState);

        if (targetIsLiked) {
            feedbackService.play('CLICK');
        }

        try {
            // 3. Server Sync
            const response = await axios.post(`/social/posts/${postId}/like`, {
                userId: authorId,
                userType: authorType
            });
            const { liked, likes_count: serverCount } = response.data || {};
            if (typeof serverCount === 'number') {
                const sync = (current) =>
                    current.map((p) =>
                        p.id === postId
                            ? { ...p, is_liked: !!liked, likes_count: serverCount }
                            : p
                    );
                setFeed(sync);
                setOriginalFeed(sync);
            }
        } catch (error) {
            console.error('Erreur like:', error);
            // 4. Revert on failure
            setFeed(originalFeedStateBefore);
            setOriginalFeed(originalFeedStateBefore);

            if (error.response?.status === 403 || error.response?.status === 401) {
                showFeedNotice(
                    "J'aime non enregistrés : exécutez backend/RLS_POLICIES.sql dans l'éditeur SQL Supabase.",
                    'error'
                );
            } else {
                showFeedNotice("Erreur lors du j'aime : " + (error.response?.data?.error || error.message), 'error');
            }
        } finally {
            // 5. Remove from processing set
            setLikingPosts(prev => {
                const newSet = new Set(prev);
                newSet.delete(postId);
                return newSet;
            });
        }
    }, [authorId, authorType, isPublicView, onActionClick, likingPosts, feed, showFeedNotice]);

    const _handleViewIncrement = async (postId) => {
        try {
            await axios.post(`/social/posts/${postId}/view`, { viewerId: authorId });
        } catch (error) {
            console.error('Error incrementing view:', error);
        }
    };

    const handleToggleFollow = async (followingId, followingType) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('follow');
            return;
        }

        const snapshotFeed = feed;
        const snapshotOrig = originalFeed;

        const optimisticToggle = (current) =>
            current.map((p) =>
                String(p.author_id) === String(followingId)
                    ? { ...p, is_following: !p.is_following }
                    : p
            );
        setFeed(optimisticToggle);
        setOriginalFeed(optimisticToggle);

        try {
            const { data } = await axios.post('/social/follow', {
                followerId: authorId,
                followerType: authorType,
                followingId,
                followingType
            });

            const syncFromServer = (current) =>
                current.map((p) => {
                    if (String(p.author_id) !== String(followingId)) return p;
                    return {
                        ...p,
                        is_following: data.followed,
                        followers_count:
                            data.stats?.followersCount != null
                                ? data.stats.followersCount
                                : p.followers_count
                    };
                });
            setFeed(syncFromServer);
            setOriginalFeed(syncFromServer);
            
            setFollowedIds(prev => {
                const next = new Set(prev);
                if (data.followed) next.add(String(followingId));
                else next.delete(String(followingId));
                return next;
            });

            if (data.followed) {
                feedbackService.play('SUCCESS');
            }

            setActiveMenuId(null);
        } catch (error) {
            console.error('❌ Error following:', error);
            setFeed(snapshotFeed);
            setOriginalFeed(snapshotOrig);

            showFeedNotice('Erreur lors du suivi : ' + (error.response?.data?.error || error.message), 'error');
        }
    };

    const copyToClipboard = (postId) => {
        const url = generatePostShareUrl(postId);
        navigator.clipboard.writeText(url);
        showFeedNotice('Lien du post copié.', 'success');
        setActiveMenuId(null);
    };

    const handleShare = (postId, platform) => {
        const url = generatePostShareUrl(postId);
        const text = "Découvrez ce post sur Brainet !";
        
        let shareUrl = '';
        
        switch(platform) {
            case 'whatsapp':
                shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
                break;
            case 'whatsapp-status':
                shareUrl = `whatsapp://send?text=${encodeURIComponent(text + ' ' + url)}`;
                break;
            case 'instagram':
                // Instagram ne permet pas de partage direct via URL, on copie le lien
                navigator.clipboard.writeText(url);
                showFeedNotice('Lien copié. Collez-le dans votre story Instagram.', 'success');
                setActiveMenuId(null);
                setActiveShareMenuId(null);
                return;
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
                break;
            case 'telegram':
                shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
                break;
            case 'linkedin':
                shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
                break;
            default:
                return;
        }
        
        if (shareUrl) {
            window.open(shareUrl, '_blank', 'width=600,height=400');
        }
        
        setActiveMenuId(null);
        setActiveShareMenuId(null);
    };

    const handleDeletePost = async (postId) => {
        try {
            await axios.delete(`/social/posts/${postId}`, {
                params: { userId: authorId, userType: authorType }
            });

            // Sauvegarder dans le localStorage pour filtrage persistant côté frontend
            addDeletedPostId(postId);

            // Recharger le feed complet avec un nouvel ordre mélangé
            // (pas de filtre local — on veut un ordre totalement nouveau)
            setActiveMenuId(null);
            feedbackService.play('SUCCESS');
            showFeedNotice('Post supprimé.', 'success');
            await loadFeed(true);
        } catch (error) {
            console.error('Error deleting post:', error);
            const msg = error.response?.data?.error || error.message || 'Erreur inconnue';
            feedbackService.play('ERROR');
            showFeedNotice(`Suppression échouée : ${msg}`, 'error');
        }
    };

    const searchQuery = searchParams.get('q')?.toLowerCase() || '';

    const handleToggleBookmark = async (post) => {
        if (bookmarkingPosts.has(post.id)) return;

        const isCurrentlyBookmarked = post.is_bookmarked;
        setBookmarkingPosts(prev => new Set(prev).add(post.id));

        // Optimistic update
        const updateBookmarkState = current => current.map(p => {
            if (p.id === post.id) {
                return { ...p, is_bookmarked: !isCurrentlyBookmarked };
            }
            return p;
        });

        setFeed(updateBookmarkState);
        setOriginalFeed(updateBookmarkState);

        try {
            await axios.post('/favorites/toggle', {
                userId: authorId,
                userType: authorType,
                itemId: post.id,
                itemType: 'post'
            });
            feedbackService.play('SUCCESS');
        } catch (error) {
            console.error('Error toggling bookmark:', error);
            // Revert
            const revertBookmarkState = current => current.map(p => {
                if (p.id === post.id) {
                    return { ...p, is_bookmarked: isCurrentlyBookmarked };
                }
                return p;
            });
            setFeed(revertBookmarkState);
            setOriginalFeed(revertBookmarkState);
            showFeedNotice("Erreur lors de l'enregistrement en favoris.", 'error');
        } finally {
            setBookmarkingPosts(prev => {
                const newSet = new Set(prev);
                newSet.delete(post.id);
                return newSet;
            });
        }
    };

    const handleTogglePin = async (postId) => {
        try {
            const res = await axios.post(`/social/posts/${postId}/pin`, { userId: authorId });
            feedbackService.play('SUCCESS');
            const updatePinState = current => current.map(p => p.id === postId ? { ...p, is_pinned: res.data.pinned } : p);
            setFeed(updatePinState);
            setOriginalFeed(updatePinState);
        } catch (error) {
            showFeedNotice(error.response?.data?.error || "Erreur lors de l'épinglage.", 'error');
        }
    };

    const sortedFeed = [...feed].sort((a, b) => {
        // First priority: Pinned status
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;

        // Second priority: Respect the order from server (already shuffled in backend)
        // If we want to keep newest first ONLY when NOT in shuffle mode, 
        // we'd need to know if we are in discovery mode.
        // But the user wants shuffle on home page, and the server handles that.
        // So we just keep the array as is from the server.
        return 0; 
    });

    const filteredFeed = sortedFeed.filter(post => {
        // Filter by user ID if requested in URL
        if (userIdInQuery && String(post.author_id) !== String(userIdInQuery)) {
            return false;
        }

        const content = post.content?.toLowerCase() || '';
        const authorStr = post.author ? (post.author.first_name + ' ' + post.author.last_name + ' ' + (post.author.name || '')) : '';
        return content.includes(searchQuery) || authorStr.toLowerCase().includes(searchQuery);
    });

    const profileGridActive =
        profilePostsLayout === 'grid' &&
        userIdInQuery &&
        filterMode === 'global' &&
        !groupId &&
        !isPublicView;

    const highlightPost =
        profileGridActive && postIdInQuery
            ? filteredFeed.find((p) => String(p.id) === String(postIdInQuery))
            : null;

    const gridFeedPosts =
        profileGridActive && highlightPost
            ? filteredFeed.filter((p) => String(p.id) !== String(highlightPost.id))
            : filteredFeed;

    // Scroll lock quand la modal de post est ouverte
    useEffect(() => {
        if (highlightPost) {
            document.body.classList.add('profile-post-open');
        } else {
            document.body.classList.remove('profile-post-open');
        }
        return () => document.body.classList.remove('profile-post-open');
    }, [highlightPost]);

    const openPostInProfile = (postId) => {
        const next = new URLSearchParams(searchParams);
        next.set('post', String(postId));
        const uid = searchParams.get('user') || targetUserId;
        if (uid) next.set('user', String(uid));
        setSearchParams(next, { replace: false });
    };

    const initRepost = async (post) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('repost');
            return;
        }

        // Optimistic increment
        const updateCount = curr => curr.map(p =>
            p.id === post.id ? { ...p, reposts_count: (p.reposts_count || 0) + 1 } : p
        );
        setFeed(updateCount);
        setOriginalFeed(updateCount);

        try {
            await axios.post(`/social/posts/${post.id}/repost`, {
                authorId,
                authorType,
                content: ''
            });
            feedbackService.play('SUCCESS');
            showFeedNotice('Publication republicée.', 'success');
        } catch (error) {
            // Revert
            const revert = curr => curr.map(p =>
                p.id === post.id ? { ...p, reposts_count: Math.max(0, (p.reposts_count || 1) - 1) } : p
            );
            setFeed(revert);
            setOriginalFeed(revert);
            console.error('Erreur repost instantané:', error);
            feedbackService.play('ERROR');
            showFeedNotice('Erreur lors de la republication.', 'error');
        }
    };



    const [activeCommentPostId, setActiveCommentPostId] = useState(null);
    const [postComments, setPostComments] = useState({}); // Map: postId -> [comments]
    const [commentText, setCommentText] = useState('');

    const toggleComments = async (postId) => {
        // Si en mode public, déclencher le callback d'action
        if (isPublicView && onActionClick) {
            onActionClick('comment');
            return;
        }

        if (activeCommentPostId === postId || !postId) {
            setActiveCommentPostId(null);
            return;
        }
        // Charger d'abord les commentaires, puis ouvrir
        await loadComments(postId);
        setActiveCommentPostId(postId);
    };

    const loadComments = async (postId) => {
        if (!postId) return;
        try {
            const res = await axios.get(`/social/posts/${postId}/comments`, {
                params: { userId: authorId, userType: authorType }
            });
            setPostComments(prev => ({ ...prev, [postId]: res.data }));
        } catch (error) {
            console.error('Erreur chargement commentaires:', error);
        }
    };

    const handleAddComment = async (postId) => {
        if (!commentText.trim()) return;

        // Optimistic Feed Count Update
        const previousFeed = [...feed];
        const updateCommentCount = current => current.map(p => p.id === postId ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p);
        setFeed(updateCommentCount);
        setOriginalFeed(updateCommentCount);

        const tempComment = {
            id: Date.now(), // Temp ID
            content: commentText,
            author: user || organization || { firstName: 'Moi' },
            created_at: new Date().toISOString()
        };
        // Optimistic Comment List Update
        setPostComments(prev => ({
            ...prev,
            [postId]: [...(prev[postId] || []), tempComment]
        }));

        const textToSend = commentText;
        setCommentText(''); // Clear input immediately

        try {
            await axios.post(`/social/posts/${postId}/comments`, { authorId, authorType, content: textToSend });
            feedbackService.play('CLICK');
            loadComments(postId); // Reload real comments to get correct ID/dates from server
        } catch (error) {
            feedbackService.play('ERROR');
            showFeedNotice('Impossible d’envoyer le commentaire.', 'error');
            setFeed(previousFeed); // Revert count
            setOriginalFeed(previousFeed);
            loadComments(postId); // Revert list
        }
    };

    const handleDeleteComment = async (postId, commentId) => {
        // Optimistic remove
        setPostComments(prev => ({
            ...prev,
            [postId]: (prev[postId] || []).filter(c => c.id !== commentId)
        }));
        setFeed(curr => curr.map(p => p.id === postId ? { ...p, comments_count: Math.max(0, (p.comments_count || 1) - 1) } : p));
        setOriginalFeed(curr => curr.map(p => p.id === postId ? { ...p, comments_count: Math.max(0, (p.comments_count || 1) - 1) } : p));
        try {
            await axios.delete(`/social/posts/${postId}/comments/${commentId}`, { data: { authorId, authorType } });
            feedbackService.play('CLICK');
        } catch (error) {
            feedbackService.play('ERROR');
            loadComments(postId); // Revert on error
        }
    };

    const handleLikeComment = async (postId, commentId) => {
        // Optimistic toggle
        setPostComments(prev => ({
            ...prev,
            [postId]: (prev[postId] || []).map(c =>
                c.id === commentId
                    ? { ...c, is_liked: !c.is_liked, likes_count: (c.likes_count || 0) + (c.is_liked ? -1 : 1) }
                    : c
            )
        }));
        try {
            await axios.post(`/social/posts/${postId}/comments/${commentId}/like`, { userId: authorId, userType: authorType });
            feedbackService.play('CLICK');
        } catch (error) {
            feedbackService.play('ERROR');
            // Revert
            setPostComments(prev => ({
                ...prev,
                [postId]: (prev[postId] || []).map(c =>
                    c.id === commentId
                        ? { ...c, is_liked: !c.is_liked, likes_count: Math.max(0, (c.likes_count || 0) + (c.is_liked ? -1 : 1)) }
                        : c
                )
            }));
        }
    };

    /** Interleave suggestions into the feed */
    const interleavedFeed = useMemo(() => {
        if (profilePostsLayout === 'grid') return filteredFeed.map(p => ({ type: 'post', data: p }));

        // Mode Smart Feed activé: utiliser le merge avec suggestions IA
        if (smartFeedEnabled && !isPublicView && filterMode === 'global' && aiSuggestions.length > 0) {
            const merged = mergeFeedItems(filteredFeed, aiSuggestions, aiPattern);
            return merged.map(item => {
                if (item.type === 'suggestion') {
                    // Spaces en pause — ne pas afficher
                    if (item.suggestionType === 'space') return null;
                    // Convertir au format attendu par le rendu
                    return {
                        type: 'suggestion',
                        suggestType: item.suggestionType,
                        title: item.suggestionType === 'reel' ? '🎬 Reels pour vous' :
                               '🏘️ Communautés recommandées',
                        data: item.suggestionType === 'community' ? [item.data] :
                               [item.data],
                        aiReason: item.reason,
                    };
                }
                return item;
            }).filter(Boolean);
        }

        const items = [];
        // Determine insertion points (semi-random but stable for this feed instance)
        const firstInsert = filteredFeed.length > 3 ? 3 : -1;
        const secondInsert = filteredFeed.length > 10 ? 10 : -1;

        filteredFeed.forEach((post, idx) => {
            items.push({ type: 'post', data: post });

            if (idx === firstInsert && !isPublicView && filterMode === 'global' && !userIdInQuery) {
                if (suggestedUsers.length > 0) {
                    items.push({
                        type: 'suggestion',
                        suggestType: 'users',
                        title: 'Suggestions pour vous',
                        data: suggestedUsers.slice(0, 10)
                    });
                }
            }

            if (idx === secondInsert && !isPublicView && filterMode === 'global' && !userIdInQuery) {
                if (suggestedCommunities.length > 0) {
                    items.push({
                        type: 'suggestion',
                        suggestType: 'communities',
                        title: 'Communautés à découvrir',
                        data: suggestedCommunities.slice(0, 10)
                    });
                }
            }
        });

        return items.length > 0 ? items : feed.map(p => ({ type: 'post', data: p }));
    }, [feed, suggestedUsers, suggestedCommunities, filterMode, userIdInQuery, isPublicView, profilePostsLayout, smartFeedEnabled, aiSuggestions, aiPattern]);

    if (fullPageComposer) {
        if (isPublicView || !user) {
            return null;
        }
        return (
            <>
                {postUploadProgress && (
                    <div
                        className={`post-upload-progress-instagram${postUploadProgress.percent >= 100 ? ' post-upload-progress-instagram--done' : ''}`}
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.min(100, Math.round(postUploadProgress.percent || 0))}
                        aria-label="Envoi de la publication"
                        style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999 }}
                    >
                        <div
                            className="post-upload-progress-instagram__fill"
                            style={{
                                transform: `scaleX(${Math.min(1, Math.max(0.04, (postUploadProgress.percent || 0) / 100))})`
                            }}
                        />
                    </div>
                )}
                {feedNotice && (
                    <div className={`social-feed-notice social-feed-notice--${feedNotice.tone}`} role="status"
                        style={{ position: 'fixed', top: 48, left: 0, right: 0, zIndex: 9998 }}>
                        {feedNotice.message}
                    </div>
                )}
                <CreatePostComposer
                    user={user}
                    groupId={groupId}
                    isPublishing={albumPublishing || publishInFlightRef.current}
                    onPublishPost={({ files, caption, location, doc }) => {
                        handleCreatePostDirect({
                            files: files || [],
                            videoFile: null, // tous les fichiers passent via files[]
                            caption: caption || '',
                            location: location || null,
                            doc: doc || null,
                        });
                    }}
                    onPublishAlbum={({ files, caption, slides: combineSlides }) => {
                        // Format Combiné : { slides: [{files, caption, location, doc}] }
                        if (combineSlides && combineSlides.length > 0) {
                            // Convertir chaque slide combiné au format handlePublishAlbum
                            const albumSlides = combineSlides.map((slide, i) => {
                                if (slide.files && slide.files.length > 0) {
                                    // Garder tous les fichiers dans un seul slide
                                    return {
                                        id: Date.now() + i * 100,
                                        files: slide.files,
                                        preview: URL.createObjectURL(slide.files[0]),
                                        mediaType: slide.files.length > 1 ? 'mixed' : (slide.files[0].type.startsWith('video/') ? 'video' : 'image'),
                                        content: slide.caption || '',
                                    };
                                } else {
                                    // Slide texte pur (Mémo)
                                    return {
                                        id: Date.now() + i * 100,
                                        files: [],
                                        file: null,
                                        preview: null,
                                        mediaType: 'text',
                                        content: slide.caption || '',
                                    };
                                }
                            });
                            handlePublishAlbum(albumSlides, '');
                            return;
                        }
                        // Format classique : { files, caption }
                        if (!files || files.length === 0) return;
                        const slides = files.map((f, i) => ({
                            id: Date.now() + i,
                            file: f,
                            preview: URL.createObjectURL(f),
                            mediaType: f.type.startsWith('video/') ? 'video' : 'image',
                            content: i === 0 ? caption : '',
                        }));
                        handlePublishAlbum(slides, caption);
                    }}
                    onPublishReel={({ file, caption }) => {
                        if (!file) return;
                        handleCreatePostDirect({ files: [], videoFile: file, caption: caption || '', isReel: true });
                    }}
                    onPublishMoment={({ files, caption }) => {
                        if (!files?.length) return;
                        handleCreatePostDirect({ files, caption: caption || '', isMoment: true });
                        // Rafraîchir la StoriesBar après publication
                        setTimeout(() => setStoriesRefreshKey(k => k + 1), 3500);
                    }}
                />
            </>
        );
    }

    return (
        <div className="social-feed-container">
            {feedNotice && (
                <div className={`social-feed-notice social-feed-notice--${feedNotice.tone}`} role="status">
                    {feedNotice.message}
                </div>
            )}
            {/* ── BARRE DE MOMENTS (stories) — visible sur le feed global uniquement ── */}
            {!userIdInQuery && !groupId && !isPublicView && (
                <StoriesBar key={storiesRefreshKey} user={user} />
            )}
            {/* PROFILE HEADER VIEW */}
            {(targetUserProfile && !hideInternalProfileHeader) && (
                <div className="profile-header-premium fadeInFast">
                    <div className="profile-cover-mini"></div>
                    <div className="profile-main-content">
                        <div className="profile-avatar-wrapper">
                            <div className="profile-avatar-large">
                                {targetUserProfile.avatar_url ? (
                                    <img src={targetUserProfile.avatar_url.startsWith('http') ? targetUserProfile.avatar_url : getAvatarUrl(targetUserProfile.avatar_url)} alt="Avatar" />
                                ) : (
                                    <span>{(targetUserProfile.first_name || targetUserProfile.name || '?')[0]}</span>
                                )}
                            </div>
                        </div>
                        <div className="profile-info-block">
                            <div className="profile-info-header">
                                <h2 className="profile-display-name">
                                    {targetUserProfile.first_name ? `${targetUserProfile.first_name} ${targetUserProfile.last_name}` : targetUserProfile.name}
                                    {targetUserProfile.badge_type && <BadgeIcon type={targetUserProfile.badge_type} size={40} />}
                                </h2>
                                <div className="profile-alias-tag">@{generateAlias(targetUserProfile)}</div>
                            </div>
                            <p className="profile-bio-lite">Passionné par les connexions professionnelles et le networking sur Brainet.</p>
                            <div className="profile-stats-row">
                                <div className="p-stat"><strong>{filteredFeed.length}</strong> Post{filteredFeed.length > 1 ? 's' : ''}</div>
                                <div className="p-stat"><strong>124</strong> Abonnés</div>
                                <div className="p-stat"><strong>89</strong> Abonnements</div>
                            </div>
                        </div>
                        <button className="close-profile-btn" onClick={() => navigate('/dashboard/social')} title="Retour au fil">
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}

            {/* HASHTAG FILTER INDICATOR */}
            {hashtagFilter && (
                <div className="hashtag-filter-banner">
                    <div className="hashtag-filter-content">
                        <Hash size={20} />
                        <span>Posts avec #{hashtagFilter}</span>
                        <button 
                            className="clear-filter-btn" 
                            onClick={() => navigate('/dashboard/social')}
                            title="Effacer le filtre"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* DESKTOP COMPOSER BAR (Restored for Desktop Only) */}
            {(!isPublicView && user) && (
                <div className="fb-feed-top-bar post-composer-shell desktop-only-composer">
                    <div className="user-avatar-fb" onClick={() => navigate('/dashboard/profile')}>
                        {user?.avatar_url ? (
                            <img src={getAvatarUrl(user.avatar_url)} alt="Avatar" />
                        ) : (
                            <User size={22} strokeWidth={2} />
                        )}
                    </div>
                    <div className="fb-composer-trigger" onClick={() => navigate('/dashboard/create-post')}>
                        <span className="composer-placeholder-text">
                            Quoi de neuf, {user?.first_name || user?.firstName || 'vous'} ?
                        </span>
                        <div className="composer-actions-hint">
                            <ImageIcon size={20} strokeWidth={1.75} />
                            <Video size={20} strokeWidth={1.75} />
                            <FileText size={20} strokeWidth={1.75} />
                        </div>
                    </div>
                </div>
            )}

            {postUploadProgress && (
                <div
                    className={`post-upload-progress-instagram${postUploadProgress.percent >= 100 ? ' post-upload-progress-instagram--done' : ''}`}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.min(100, Math.round(postUploadProgress.percent || 0))}
                    aria-label="Envoi de la publication"
                >
                    <div
                        className="post-upload-progress-instagram__fill"
                        style={{
                            transform: `scaleX(${Math.min(1, Math.max(0.04, (postUploadProgress.percent || 0) / 100))})`
                        }}
                    />
                </div>
            )}

            {/* MODAL: CREATE COMMUNITY */}
            {showCreateModal && createPortal(
                <div className="social-feed-modal-overlay" onClick={() => setShowCreateModal(false)}>
                    <div className="social-feed-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header-fb">
                            <h3>Créer une nouvelle communauté</h3>
                            <button className="modal-close-btn" onClick={() => setShowCreateModal(false)}><X size={20} /></button>
                        </div>
                        <div className="modal-body-fb">
                            <div className="form-group-elite">
                                <label>Nom de la communauté</label>
                                <input
                                    className="elite-input"
                                    placeholder="Ex: Intelligence Artificielle & Santé"
                                    value={newCommunity.name}
                                    onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                                />
                            </div>
                            <div className="form-group-elite">
                                <label>Description (Objectifs, thématiques...)</label>
                                <textarea
                                    className="elite-textarea"
                                    placeholder="Décrivez ce que les membres apprendront ici..."
                                    value={newCommunity.description}
                                    onChange={(e) => setNewCommunity({ ...newCommunity, description: e.target.value })}
                                />
                            </div>
                            <div className="community-legal-note">
                                En créant cette communauté, elle sera visible par tous les utilisateurs de la plateforme Brainet.
                            </div>
                        </div>
                        <div className="modal-footer-fb">
                            <button className="fb-post-btn-modal" onClick={handleCreateCommunity}>CRÉER LA COMMUNAUTÉ</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* FEED STREAM */}
            <div className="feed-stream-v2">


                {loading ? (
                    <div className="feed-skeleton-stack" role="status" aria-live="polite" aria-busy="true" aria-label="Chargement du fil">
                        {[0, 1, 2].map((k) => (
                            <div key={k} className="feed-skeleton-card">
                                <div className="feed-skeleton-head">
                                    <div className="feed-skeleton-avatar" />
                                    <div className="feed-skeleton-meta">
                                        <div className="feed-skeleton-line feed-skeleton-line--title" />
                                        <div className="feed-skeleton-line feed-skeleton-line--sub" />
                                    </div>
                                </div>
                                <div className="feed-skeleton-body">
                                    <div className="feed-skeleton-line" />
                                    <div className="feed-skeleton-line feed-skeleton-line--mid" />
                                    <div className="feed-skeleton-line feed-skeleton-line--short" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filterMode === 'following' ? (
                    <div className="feed-view-shell feed-view-following">
                        <FollowSuggestions
                            userId={authorId}
                            userType={authorType}
                        />
                    </div>
                ) : filterMode === 'groups' && !groupId ? (
                    // Afficher les cartes de communautés triées par activité
                    (() => {
                        // Regrouper les posts par communauté
                        const communitiesMap = new Map();
                        
                        filteredFeed.forEach(post => {
                            if (post.group_id && post.group) {
                                if (!communitiesMap.has(post.group_id)) {
                                    communitiesMap.set(post.group_id, {
                                        community: post.group,
                                        latestPost: post,
                                        latestPostDate: new Date(post.created_at),
                                        postsCount: 1
                                    });
                                } else {
                                    const existing = communitiesMap.get(post.group_id);
                                    existing.postsCount++;
                                    const postDate = new Date(post.created_at);
                                    // Garder le post le plus récent
                                    if (postDate > existing.latestPostDate) {
                                        existing.latestPost = post;
                                        existing.latestPostDate = postDate;
                                    }
                                }
                            }
                        });
                        
                        // Ajouter TOUTES les communautés publiques (avec ou sans posts)
                        publicCommunities.forEach(comm => {
                            if (!communitiesMap.has(comm.id)) {
                                communitiesMap.set(comm.id, {
                                    community: comm,
                                    latestPost: null,
                                    latestPostDate: comm.created_at ? new Date(comm.created_at) : new Date(0),
                                    postsCount: 0
                                });
                            } else {
                                // Mettre à jour les infos de la communauté si elle existe déjà
                                const existing = communitiesMap.get(comm.id);
                                existing.community = { ...existing.community, ...comm };
                            }
                        });
                        
                        // Convertir en array et trier par date du dernier post (plus récent en premier)
                        const sortedCommunities = Array.from(communitiesMap.values())
                            .sort((a, b) => b.latestPostDate - a.latestPostDate);

                        const hubHero = (
                            <header className="feed-communities-hero">
                                <div className="feed-communities-hero__accent" aria-hidden />
                                <div className="feed-communities-hero__inner">
                                    <div className="feed-communities-hero__row">
                                        <div className="feed-communities-hero__brand">
                                            <Globe size={20} strokeWidth={2} className="feed-communities-hero__glyph" aria-hidden />
                                            <span className="feed-communities-hero__eyebrow">Brainet · cercles ouverts</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="feed-communities-hero__link"
                                            onClick={() => navigate('/dashboard/communities')}
                                        >
                                            Explorateur complet
                                            <ArrowUpRight size={16} strokeWidth={2} aria-hidden />
                                        </button>
                                    </div>
                                    <h2 className="feed-communities-hero__title">Communautés publiques</h2>
                                    <p className="feed-communities-hero__lede">
                                        Même esprit que la page Communautés : explorez les thèmes, rejoignez un groupe ou
                                        ouvrez l’explorateur pour recherche et filtres avancés.
                                    </p>
                                    {sortedCommunities.length > 0 ? (
                                        <p className="feed-communities-hero__meta">
                                            {sortedCommunities.length} espace{sortedCommunities.length > 1 ? 's' : ''}{' '}
                                            {sortedCommunities.length > 1 ? 'listés' : 'listé'}
                                        </p>
                                    ) : null}
                                </div>
                            </header>
                        );

                        if (sortedCommunities.length === 0) {
                            return (
                                <div className="feed-view-shell feed-view-communities feed-view-communities--empty feed-communities-hub-root">
                                    {hubHero}
                                    <div className="feed-communities-empty">
                                        <div className="feed-communities-empty__visual" aria-hidden>
                                            <Users size={40} strokeWidth={1.35} />
                                        </div>
                                        <h3 className="feed-communities-empty__title">Aucun cercle pour l’instant</h3>
                                        <p className="feed-communities-empty__text">
                                            Les communautés publiques apparaîtront ici. En attendant, ouvrez l’explorateur
                                            pour parcourir le réseau Brainet.
                                        </p>
                                        <button
                                            type="button"
                                            className="feed-communities-empty__cta"
                                            onClick={() => navigate('/dashboard/communities')}
                                        >
                                            Ouvrir l’explorateur
                                            <ArrowUpRight size={18} strokeWidth={2} aria-hidden />
                                        </button>
                                    </div>
                                </div>
                            );
                        }

                        return (
                            <div className="feed-view-shell feed-view-communities feed-communities-hub-root">
                                {hubHero}
                                <div className="communities-list-container">
                                    {sortedCommunities.map(({ community }) => {
                                        return (
                                            <CommunityCard
                                                key={community.id}
                                                community={{
                                                    ...community,
                                                    members_count: community.member_count || 0
                                                }}
                                                onView={(id) => navigate(`/dashboard/group/${id}`)}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })()
                ) : filteredFeed.length === 0 ? (
                    <div className="empty-feed-pro fadeIn">
                        <div className="empty-icon-wrapper">
                            <Wind size={48} strokeWidth={1.5} />
                        </div>
                        <h3>{profileGridActive ? 'Aucune publication' : 'FIL SILENCIEUX'}</h3>
                        <p>
                            {profileGridActive
                                ? 'Les publications de ce profil apparaîtront ici sous forme de grille.'
                                : filterMode === 'global'
                                  ? "Aucun partage n'a encore été publié sur le réseau. Soyez le premier à inspirer la communauté."
                                  : 'Vos cercles de recherche sont calmes pour le moment. Lancez une discussion stratégique !'}
                        </p>
                    </div>
                ) : profileGridActive ? (
                    <div className="profile-feed-grid-mode">
                        {highlightPost && (
                            <div className="profile-feed-highlight" id={`post-${highlightPost.id}`} onClick={clearPostQueryParam}>
                                <div onClick={e => e.stopPropagation()}>
                                <div className="profile-feed-highlight-bar">
                                    <button type="button" className="profile-feed-highlight-close" onClick={clearPostQueryParam}>
                                        ✕ Fermer
                                    </button>
                                </div>
                                <SocialPostCard
                                    post={highlightPost}
                                    user={user}
                                    authorId={authorId}
                                    authorType={authorType}
                                    activeMenuId={activeMenuId}
                                    setActiveMenuId={setActiveMenuId}
                                    activeShareMenuId={activeShareMenuId}
                                    setActiveShareMenuId={setActiveShareMenuId}
                                    handleLike={handleLike}
                                    handleToggleFollow={handleToggleFollow}
                                    copyToClipboard={copyToClipboard}
                                    handleShare={handleShare}
                                    toggleComments={toggleComments}
                                    initRepost={initRepost}
                                    activeCommentPostId={activeCommentPostId}
                                    postComments={postComments}
                                    commentText={commentText}
                                    setCommentText={setCommentText}
                                    handleAddComment={handleAddComment}
                                    handleDeletePost={handleDeletePost}
                                    handleDeleteComment={handleDeleteComment}
                                    handleLikeComment={handleLikeComment}
                                    navigate={navigate}
                                    groupAdminId={groupAdminId}
                                    handleTogglePin={handleTogglePin}
                                    handleToggleBookmark={handleToggleBookmark}
                                    userJoinedGroups={groups}
                                    handleJoinPublic={handleJoinPublic}
                                groupChatMode={!!groupId}
                                    isPublicView={isPublicView}
                                    onActionClick={onActionClick}
                                    onViewIncrement={(postId) => {
                                        setFeed(prev => prev.map(p => p.id === postId ? { ...p, views_count: (p.views_count || 0) + 1 } : p));
                                    }}
                                    showFeedNotice={showFeedNotice}
                                />
                                </div>
                            </div>
                        )}
                        <div className="profile-posts-grid" role="list">
                            {gridFeedPosts.map((post) => {
                                const thumb = getProfilePostThumb(post);
                                return (
                                    <button
                                        key={post.id}
                                        type="button"
                                        className="profile-posts-grid-cell"
                                        role="listitem"
                                        onClick={() => openPostInProfile(post.id)}
                                        aria-label="Ouvrir la publication"
                                    >
                                        {thumb.type === 'image' && (
                                            <img src={thumb.src} alt="" className="profile-posts-grid-img" loading="lazy" decoding="async" />
                                        )}
                                        {thumb.type === 'video' && (
                                            <>
                                                <video
                                                    src={thumb.src}
                                                    className="profile-posts-grid-video"
                                                    muted
                                                    playsInline
                                                    preload="metadata"
                                                    aria-hidden
                                                />
                                                <span className="profile-posts-grid-badge" aria-hidden>
                                                    <Video size={18} strokeWidth={2.25} />
                                                </span>
                                            </>
                                        )}
                                        {thumb.type === 'doc' && (
                                            <span className="profile-posts-grid-fallback profile-posts-grid-fallback--doc">
                                                <FileText size={28} strokeWidth={1.75} aria-hidden />
                                            </span>
                                        )}
                                        {thumb.type === 'text' && (
                                            <span className="profile-posts-grid-fallback profile-posts-grid-fallback--text">
                                                {thumb.preview || 'Publication'}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    interleavedFeed.map((item, index) => (
                        item.type === 'suggestion' ? (
                            <SuggestionCarousel
                                key={`suggest-${index}`}
                                title={item.title}
                                items={item.data}
                                type={item.suggestType}
                                onAction={item.suggestType === 'users' ? handleToggleFollow : handleJoinPublic}
                                navigate={navigate}
                                followedIds={followedIds}
                                joinedGroupIds={joinedGroupIds}
                            />
                        ) : (
                            <SocialPostCard
                                key={item.data.id}
                                post={item.data}
                                user={user}
                                authorId={authorId}
                                authorType={authorType}
                                activeMenuId={activeMenuId}
                                setActiveMenuId={setActiveMenuId}
                                activeShareMenuId={activeShareMenuId}
                                setActiveShareMenuId={setActiveShareMenuId}
                                handleLike={handleLike}
                                handleToggleFollow={handleToggleFollow}
                                copyToClipboard={copyToClipboard}
                                handleShare={handleShare}
                                toggleComments={toggleComments}
                                initRepost={initRepost}
                                activeCommentPostId={activeCommentPostId}
                                postComments={postComments}
                                commentText={commentText}
                                setCommentText={setCommentText}
                                handleAddComment={handleAddComment}
                                handleDeletePost={handleDeletePost}
                                handleDeleteComment={handleDeleteComment}
                                handleLikeComment={handleLikeComment}
                                navigate={navigate}
                                groupAdminId={groupAdminId}
                                handleTogglePin={handleTogglePin}
                                handleToggleBookmark={handleToggleBookmark}
                                userJoinedGroups={groups}
                                handleJoinPublic={handleJoinPublic}
                                isPublicView={isPublicView}
                                onActionClick={onActionClick}
                                onViewIncrement={(postId) => {
                                    setFeed(prev => prev.map(p => p.id === postId ? { ...p, views_count: (p.views_count || 0) + 1 } : p));
                                }}
                                showFeedNotice={showFeedNotice}
                            />
                        )
                    ))
                )}

                {/* INFINITE SCROLL LOADER */}
                {hasMore && initialPosts === null && (
                    <div ref={loaderRef} className="feed-infinite-loader">
                        {loadingMore && <div className="spinner-ios-pro" />}
                    </div>
                )}
                {!hasMore && initialPosts === null && feed.length > 0 && (
                    <div className="feed-end-indicator">
                        Vous avez tout vu 👋
                    </div>
                )}
            </div>

            {/* Location Picker Modal */}
            <LocationPicker
                isOpen={showLocationPicker}
                onClose={() => setShowLocationPicker(false)}
                onLocationSelect={handleLocationPicked}
            />
        </div>
    );
};

export { SocialPostCard };
export default SocialFeed;

