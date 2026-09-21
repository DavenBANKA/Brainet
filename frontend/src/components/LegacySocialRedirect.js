import React from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';

/** Anciennes URL /social → fil principal unifié /dashboard */
const LegacySocialRedirect = () => {
  const { postId } = useParams();
  const [searchParams] = useSearchParams();
  const id = postId || searchParams.get('post');
  if (id) {
    return <Navigate to={`/dashboard?post=${encodeURIComponent(id)}`} replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

export default LegacySocialRedirect;
