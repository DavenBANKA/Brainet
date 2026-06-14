import React, { useState } from 'react';
import { X, Mic, MicOff, Shield, UserPlus, UserMinus, Ban, Flag, MoreHorizontal, Search, Hand } from 'lucide-react';
import { getAvatarUrl } from '../utils/imageUtils';

const SpaceParticipantsSheet = ({ isOpen, onClose, participants, isHost, onPromote, onRemove }) => {
    const [search, setSearch] = useState('');
    if (!isOpen) return null;

    const filteredParticipants = participants.filter(p => 
        (p.name || p.identity).toLowerCase().includes(search.toLowerCase())
    );

    const hosts = filteredParticipants.filter(p => p.metadata?.role === 'host' || p.metadata?.role === 'co-host');
    const speakers = filteredParticipants.filter(p => p.metadata?.role === 'speaker');
    const listeners = filteredParticipants.filter(p => !['host', 'co-host', 'speaker'].includes(p.metadata?.role));

    const ParticipantItem = ({ p }) => {
        const role = p.metadata?.role || 'listener';
        const name = p.name || p.identity;
        const avatar = getAvatarUrl(p.metadata?.avatar_url);

        return (
            <div className="x-participant-row">
                <div className="x-participant-left">
                    <div className="x-avatar-wrapper">
                        <img src={avatar || '/images/default-avatar.png'} alt="" className="x-participant-avatar" />
                        {role === 'host' || role === 'co-host' ? (
                            <div className="x-role-icon host"><Shield size={10} fill="currentColor" /></div>
                        ) : role === 'speaker' ? (
                            <div className="x-role-icon speaker"><Mic size={10} fill="currentColor" /></div>
                        ) : null}
                    </div>
                    <div className="x-participant-meta">
                        <div className="x-name-hand-row">
                            <span className="x-participant-name">{name}</span>
                            {p.metadata?.handRaised && (
                                <Hand size={14} color="#1d9bf0" fill="#1d9bf0" className="x-hand-icon-list" />
                            )}
                        </div>
                        <span className="x-participant-handle">@{p.identity?.split('-')[0] || 'user'}</span>
                    </div>
                </div>
                <div className="x-participant-right">
                    {role === 'host' ? (
                        <span className="x-label-host">Hôte</span>
                    ) : isHost ? (
                        <button className="x-more-btn" onClick={() => onPromote(p)}>
                            <MoreHorizontal size={20} />
                        </button>
                    ) : (
                        role === 'speaker' ? <Mic size={18} color="#00ba7c" /> : null
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="x-sheet-overlay" onClick={onClose}>
            <div className="x-sheet-content" onClick={e => e.stopPropagation()}>
                <div className="x-sheet-handle" />
                
                <div className="x-sheet-header">
                    <div className="x-header-top">
                        <button className="x-close-btn" onClick={onClose}><X size={22} /></button>
                        <span className="x-sheet-title">Participants</span>
                        <div style={{ width: 40 }} />
                    </div>
                    
                    <div className="x-search-wrapper">
                        <Search size={18} className="x-search-icon" />
                        <input 
                            type="text" 
                            placeholder="Rechercher des participants" 
                            className="x-search-input"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="x-sheet-body">
                    {hosts.length > 0 && (
                        <div className="x-section">
                            <h3 className="x-section-title">Hôtes • {hosts.length}</h3>
                            {hosts.map(p => <ParticipantItem key={p.sid || p.identity} p={p} />)}
                        </div>
                    )}

                    {speakers.length > 0 && (
                        <div className="x-section">
                            <h3 className="x-section-title">Intervenants • {speakers.length}</h3>
                            {speakers.map(p => <ParticipantItem key={p.sid || p.identity} p={p} />)}
                        </div>
                    )}

                    {listeners.length > 0 && (
                        <div className="x-section">
                            <h3 className="x-section-title">Auditeurs • {listeners.length}</h3>
                            {listeners.map(p => <ParticipantItem key={p.sid || p.identity} p={p} />)}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SpaceParticipantsSheet;
