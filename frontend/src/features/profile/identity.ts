export const avatars = ['Shuttle', 'Racket', 'Court', 'Initials'] as const;
export const hands = ['Right-handed', 'Left-handed', 'Either hand'] as const;
export const experiences = ['Complete beginner', 'Beginner', 'Intermediate', 'Advanced'] as const;
export const characters = ['Duo', 'Ace', 'Ember', 'Neon', 'Ronin', 'Peach', 'Tempo', 'Blaze', 'Luna', 'Volt', 'Sage', 'Dash', 'Goku', 'Naruto', 'Asta'] as const;
export type Character = typeof characters[number];
export type Identity = {
  character?: Character;
  name: string;
  avatar: typeof avatars[number];
  hand?: typeof hands[number];
  experience?: typeof experiences[number];
};

export type Passport = { schema: 1; identity: Identity; seen: string[] | null };
export const emptyPassport: Passport = { schema: 1, identity: { name: '', avatar: 'Shuttle' }, seen: null };

export function normalizeName(name: string) {
  return name.trim().replace(/[^\S\r\n]+/gu, ' ');
}

export function validName(name: string) {
  return Array.from(normalizeName(name)).length <= 32 && !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(name);
}

export function avatarInitials(name: string) {
  return normalizeName(name).split(' ').slice(0, 2).map((part) => Array.from(part)[0] ?? '').join('').toLocaleUpperCase();
}

export function decodePassport(raw: string | null): Passport {
  if (raw === null) return emptyPassport;
  const saved = JSON.parse(raw) as Partial<Passport> | null;
  if (saved?.schema !== 1 || typeof saved.identity?.name !== 'string' || !validName(saved.identity.name) ||
      !avatars.includes(saved.identity.avatar) ||
      (saved.identity.hand !== undefined && !hands.includes(saved.identity.hand)) ||
      (saved.identity.experience !== undefined && !experiences.includes(saved.identity.experience)) ||
      (saved.seen !== null && (!Array.isArray(saved.seen) || saved.seen.some((id) => typeof id !== 'string')))) {
    throw new Error('Unrecognised athlete passport');
  }
  const identity = saved.identity;
  if (identity.character !== undefined && !characters.includes(identity.character)) {
    delete identity.character;
  }
  return { schema: 1, identity, seen: saved.seen };
}

export function discoverAwards(seen: string[] | null, earned: readonly string[]) {
  const newIds = earned.filter((id) => !seen?.includes(id));
  if (seen !== null && !newIds.length) return { seen, newIds };
  return { seen: [...new Set([...(seen ?? []), ...newIds])], newIds: seen === null ? [] : [...new Set(newIds)] };
}
