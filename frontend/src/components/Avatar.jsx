export default function Avatar({ user, size = "md" }) {
  const name = user?.username || "Member";
  const initial = name.trim().charAt(0).toUpperCase() || "M";
  if (user?.profilePicture) {
    return <img className={`avatar avatar-${size}`} src={user.profilePicture} alt={name} />;
  }
  return <div className={`avatar avatar-${size}`} aria-label={name}>{initial}</div>;
}
