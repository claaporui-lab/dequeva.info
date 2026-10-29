export type Profile = { id: string; display_name: string; avatar_path: string | null; member_number: string; joined_at: string };

export type ForumTopic = {
  id: string;
  author_id: string;
  author_name: string;
  title: string;
  body: string;
  comment_count: number;
  created_at: string;
};

export type ForumComment = {
  id: string;
  topic_id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
};

export type ChatMessage = {
  id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
};

export type Report = {
  id: string;
  reporter_id: string;
  target_type: 'topic' | 'comment' | 'message';
  target_id: string;
  reason: string | null;
  created_at: string;
};

export type EpisodeKind = 'free' | 'premium';
export type EpisodeType = 'tertulia' | 'debate' | 'tema';

export type Episode = {
  id: string;
  kind: EpisodeKind;
  title: string;
  description: string;
  published_at: string;
  audio_path: string | null;
  spotify_url: string | null;
  episode_type: EpisodeType | null;
  duration_minutes: number | null;
  created_at: string;
};

export type AuthMode = 'signup' | 'signin' | 'reset';
