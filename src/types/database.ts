export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  bio: string;
  reputation_points: number;
  level: number;
  role?: 'user' | 'admin' | 'moderator';
  claims?: {
    admin?: boolean;
    moderator?: boolean;
    [key: string]: any;
  };
  created_at: string;
  updated_at: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  points_required: number;
  created_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
  badges?: Badge;
}

export interface ForumCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  order_index: number;
  created_at: string;
}

export interface ForumPost {
  id: string;
  category_id: string;
  author_id: string;
  title: string;
  content: string;
  views: number;
  likes: number;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
  forum_categories?: ForumCategory;
}

export interface ForumComment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  likes: number;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface ForumLike {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'like' | 'comment' | 'badge' | 'mention';
  title: string;
  message: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface Class {
  id: string;
  title: string;
  description: string;
  thumbnail_url?: string;
  video_url?: string;
  instructor_id?: string;
  duration_minutes: number;
  level: string;
  created_at: string;
  profiles?: Profile;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  image_url?: string;
  link?: string;
  expires_at?: string;
  created_at: string;
}

export interface Creative {
  id: string;
  title: string;
  description: string;
  file_url: string;
  thumbnail_url?: string;
  category: string;
  author_id: string;
  downloads: number;
  created_at: string;
  profiles?: Profile;
}
