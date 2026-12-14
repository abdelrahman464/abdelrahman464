export type PublicUser = {
  id: string;
  email: string;
  name: string;
};

type UserLike = {
  id?: string;
  _id?: { toString(): string };
  email: string;
  name: string;
};

export function toPublicUser(user: UserLike): PublicUser {
  const id = user.id ?? user._id?.toString();
  if (!id) {
    throw new Error('User is missing an id.');
  }
  return { id, email: user.email, name: user.name };
}
