import type { Person } from '../data/people'
import { avatarSrc } from '../data/people'

type AvatarProps = {
  person: Person
  size: number
  className?: string
  decorative?: boolean
}

export function Avatar({ person, size, className, decorative = true }: AvatarProps) {
  return (
    <img
      className={['bn-avatar', className].filter(Boolean).join(' ')}
      src={avatarSrc(person, size)}
      width={size}
      height={size}
      alt={decorative ? '' : person.name}
      loading="lazy"
      decoding="async"
    />
  )
}
