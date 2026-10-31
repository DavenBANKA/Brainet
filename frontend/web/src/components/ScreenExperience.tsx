import { Navigate } from 'react-router-dom'
import {
  CreatePage,
  ExplorePage,
  FeedPage,
  MessagesPage,
  ProfilePage,
  ReelsPage,
  SettingsPage,
} from '../pages/MainPages'

export function ScreenExperience({ id }: { id: number }) {
  if (id >= 13 && id <= 25) return <FeedPage initialScreen={id} />
  if (id >= 26 && id <= 31) return <ExplorePage initialScreen={id} />
  if (id >= 32 && id <= 36) return <ReelsPage initialScreen={id} />
  if (id >= 37 && id <= 59) return <MessagesPage initialScreen={id} />
  if (id >= 60 && id <= 87) return <CreatePage initialScreen={id} />
  if (id >= 88 && id <= 96) return <ProfilePage initialScreen={id} />
  if (id >= 97 && id <= 125) return <SettingsPage initialScreen={id} />
  return <Navigate to="/welcome" replace />
}
