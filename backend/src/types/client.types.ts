export interface ProfileView {
  name: string | null;
  email: string;
}

export interface UpdateProfileView extends ProfileView {
  id: string;
}
