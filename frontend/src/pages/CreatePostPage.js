import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SocialFeed from '../components/SocialFeed';
import './SearchPage.css';
import './CreatePostPage.css';

/**
 * Page dédiée à la création de publication (même formulaire qu’ancien popup).
 * Query optionnelle : ?group=<id> pour publier dans une communauté.
 */
const CreatePostPage = () => {
  const { user, role } = useAuth();
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('group') || null;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role === 'organization') {
    return (
      <div className="search-page">
        <div className="search-page__inner">
          <p className="search-page__hint">La publication est disponible pour les comptes membres.</p>
        </div>
      </div>
    );
  }

  return (
    <SocialFeed
      user={user}
      role={role}
      filterMode="global"
      groups={[]}
      groupId={groupId}
      hideInternalProfileHeader
      fullPageComposer
      smartFeedEnabled={true}
    />
  );
};

export default CreatePostPage;
