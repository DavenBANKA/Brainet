import React, { useState, useCallback, useRef } from 'react';
import { X, Search, Users, UserCheck, ChevronDown } from 'lucide-react';
import axios from 'axios';
import { getAvatarUrl } from '../utils/imageUtils';
import './CollabComposer.css';

/**
 * Sélecteur de collaborateurs pour un post collab.
 *
 * Props:
 *   currentUserId   — pour s'exclure des résultats
 *   onConfirm(list) — appelé avec [{ id, type, name, avatar, role }]
 *   onClose()
 */
const CollabComposer = ({ currentUserId, onConfirm, onClose }) => {
    const [query, setQuery]           = useState('');
    const [results, setResults]       = useState([]);
    const [selected, setSelected]     = useState([]); // [{ id, type, name, avatar, role }]
    const [searching, setSearching]   = useState(false);
    const [openRoleId, setOpenRoleId] = useState(null); // id dont le dropdown de rôle est ouvert
    const searchTimer                 = useRef(null);

    /* ── Recherche d'utilisateurs ── */
    const search = useCallback(async (q) => {
        if (!q.trim()) { setResults([]); return; }
        setSearching(true);
        try {
            const res = await axios.get(`/students/search?q=${encodeURIComponent(q)}&limit=15`);
            // Exclure l'utilisateur courant et déjà sélectionnés
            const selectedIds = new Set(selected.map(s => s.id));
            const filtered = (res.data || []).filter(u => {
                const uid = u.id || u.student_id;
                return uid !== currentUserId && !selectedIds.has(uid);
            });
            setResults(filtered);
        } catch (e) {
            console.error('Collab search error:', e);
        } finally {
            setSearching(false);
        }
    }, [currentUserId, selected]);

    const handleQueryChange = (e) => {
        const val = e.target.value;
        setQuery(val);
        clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => search(val), 350);
    };

    /* ── Sélection / désélection ── */
    const addUser = (u) => {
        const uid   = u.id || u.student_id;
        const utype = u.type || (u.student_id ? 'student' : 'organization');
        const uname = u.first_name
            ? `${u.first_name} ${u.last_name || ''}`.trim()
            : u.name || 'Utilisateur';

        setSelected(prev => [...prev, {
            id:     uid,
            type:   utype,
            name:   uname,
            avatar: u.avatar_url || null,
            role:   'invité',  // rôle par défaut
        }]);
        setResults(prev => prev.filter(r => (r.id || r.student_id) !== uid));
        setQuery('');
    };

    const removeUser = (id) => {
        setSelected(prev => prev.filter(s => s.id !== id));
    };

    const setRole = (id, role) => {
        setSelected(prev => prev.map(s => s.id === id ? { ...s, role } : s));
        setOpenRoleId(null);
    };

    const handleConfirm = () => {
        if (selected.length === 0) return;
        onConfirm(selected);
    };

    return (
        <div className="collab-composer">
            <div className="collab-composer__header">
                <div className="collab-composer__header-left">
                    <Users size={18} strokeWidth={2} />
                    <span>Inviter des collaborateurs</span>
                </div>
                <button className="collab-composer__close" onClick={onClose}>
                    <X size={18} />
                </button>
            </div>

            {/* Sélectionnés */}
            {selected.length > 0 && (
                <div className="collab-composer__selected">
                    {selected.map(s => (
                        <div key={s.id} className="collab-selected-chip">
                            {/* Avatar */}
                            <div className="collab-selected-chip__avatar">
                                {s.avatar
                                    ? <img src={getAvatarUrl(s.avatar)} alt="" />
                                    : <span>{(s.name[0] || '?').toUpperCase()}</span>
                                }
                            </div>

                            {/* Nom */}
                            <span className="collab-selected-chip__name">{s.name}</span>

                            {/* Rôle dropdown */}
                            <div className="collab-role-dropdown">
                                <button
                                    className={`collab-role-btn collab-role-btn--${s.role === 'coauteur' ? 'coauteur' : 'invite'}`}
                                    onClick={() => setOpenRoleId(openRoleId === s.id ? null : s.id)}
                                >
                                    {s.role === 'coauteur' ? 'Co-auteur' : 'Invité'}
                                    <ChevronDown size={12} />
                                </button>
                                {openRoleId === s.id && (
                                    <div className="collab-role-menu">
                                        <button
                                            className={`collab-role-menu__item ${s.role === 'invité' ? 'active' : ''}`}
                                            onClick={() => setRole(s.id, 'invité')}
                                        >
                                            <span className="collab-role-menu__title">Invité</span>
                                            <span className="collab-role-menu__desc">Peut accepter ou refuser uniquement</span>
                                        </button>
                                        <button
                                            className={`collab-role-menu__item ${s.role === 'coauteur' ? 'active' : ''}`}
                                            onClick={() => setRole(s.id, 'coauteur')}
                                        >
                                            <span className="collab-role-menu__title">Co-auteur</span>
                                            <span className="collab-role-menu__desc">Peut modifier le contenu du post</span>
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Retirer */}
                            <button className="collab-selected-chip__remove" onClick={() => removeUser(s.id)}>
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Recherche */}
            <div className="collab-composer__search">
                <Search size={16} className="collab-composer__search-icon" />
                <input
                    type="text"
                    placeholder="Rechercher un utilisateur…"
                    value={query}
                    onChange={handleQueryChange}
                    className="collab-composer__search-input"
                    autoFocus
                />
                {searching && <span className="collab-composer__spinner" />}
            </div>

            {/* Résultats */}
            {results.length > 0 && (
                <div className="collab-composer__results">
                    {results.map(u => {
                        const uid   = u.id || u.student_id;
                        const uname = u.first_name
                            ? `${u.first_name} ${u.last_name || ''}`.trim()
                            : u.name || 'Utilisateur';
                        return (
                            <button
                                key={uid}
                                className="collab-result-item"
                                onClick={() => addUser(u)}
                            >
                                <div className="collab-result-item__avatar">
                                    {u.avatar_url
                                        ? <img src={getAvatarUrl(u.avatar_url)} alt="" />
                                        : <span>{(uname[0] || '?').toUpperCase()}</span>
                                    }
                                </div>
                                <span className="collab-result-item__name">{uname}</span>
                                <UserCheck size={14} className="collab-result-item__add" />
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Footer */}
            <div className="collab-composer__footer">
                <span className="collab-composer__footer-info">
                    {selected.length === 0
                        ? 'Ajoutez jusqu\'à 5 collaborateurs'
                        : `${selected.length} collaborateur${selected.length > 1 ? 's' : ''} · max 5`
                    }
                </span>
                <button
                    className="collab-composer__confirm"
                    disabled={selected.length === 0 || selected.length > 5}
                    onClick={handleConfirm}
                >
                    Confirmer
                </button>
            </div>
        </div>
    );
};

export default CollabComposer;
