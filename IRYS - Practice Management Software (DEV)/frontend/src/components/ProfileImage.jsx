import { getProfileImageUrl } from '../utils/profileImage';
import './ProfileImage.css';

export default function ProfileImage({ user, size = 'md', className = '' }) {
  const url = user?.profile_image ? getProfileImageUrl(user.profile_image) : null;
  const initials = user
    ? [user.first_name, user.last_name].filter(Boolean).map((n) => n[0]).join('').toUpperCase() || user.email?.slice(0, 2).toUpperCase() || '?'
    : '?';

  return (
    <div className={`profile-image profile-image-${size} ${className}`} title={user ? `${user.title || ''} ${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email : ''}>
      {url ? (
        <img src={url} alt="" />
      ) : (
        <span className="profile-image-initials">{initials}</span>
      )}
    </div>
  );
}
