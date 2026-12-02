export const AVATAR_PRESETS = {
  male: [
    { id: 'm-1', name: 'Liam', gender: 'male', image: '/avatars/male-1.jpg', aura: '#6366F1' },
    { id: 'm-2', name: 'Noah', gender: 'male', image: '/avatars/male-2.jpg', aura: '#38BDF8' },
    { id: 'm-3', name: 'Arjun', gender: 'male', image: '/avatars/male-3.jpg', aura: '#10B981' },
    { id: 'm-4', name: 'Kai', gender: 'male', image: '/avatars/male-4.jpg', aura: '#0EA5E9' },
    { id: 'm-5', name: 'Marcus', gender: 'male', image: '/avatars/male-5.jpg', aura: '#F43F5E' },
    { id: 'm-6', name: 'Leo', gender: 'male', image: '/avatars/male-6.jpg', aura: '#A855F7' },
  ],
  female: [
    { id: 'f-1', name: 'Aria', gender: 'female', image: '/avatars/female-1.jpg', aura: '#EC4899' },
    { id: 'f-2', name: 'Zara', gender: 'female', image: '/avatars/female-2.jpg', aura: '#14B8A6' },
    { id: 'f-3', name: 'Maya', gender: 'female', image: '/avatars/female-3.jpg', aura: '#F97316' },
    { id: 'f-4', name: 'Amara', gender: 'female', image: '/avatars/female-4.jpg', aura: '#38BDF8' },
    { id: 'f-5', name: 'Hana', gender: 'female', image: '/avatars/female-5.jpg', aura: '#8B5CF6' },
    { id: 'f-6', name: 'Elena', gender: 'female', image: '/avatars/female-6.jpg', aura: '#10B981' },
  ],
};

export const ALL_AVATARS = [...AVATAR_PRESETS.male, ...AVATAR_PRESETS.female];

export function findAvatarById(id) {
  return ALL_AVATARS.find((item) => item.id === id) || AVATAR_PRESETS.male[0];
}
