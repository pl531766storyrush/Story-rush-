/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Category {
  ROMANCE = 'Romance',
  ACTION = 'Action',
  HORROR = 'Horror',
  COMEDY = 'Comedy',
  THRILLER = 'Thriller'
}

export interface DramaCategory {
  id: string;
  name: string;
  icon: string;
  desc: string;
  createdAt: string;
}

export interface Series {
  id: string;
  name: string;
  description: string;
  category: string;
  thumbnailUrl: string;
  creator: string;
  tags: string[];
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'user' | 'admin';
  isPremium: boolean;
  premiumExpiresAt?: string;
  createdAt: string;
}

export interface Drama {
  id: string;
  title: string;
  description: string;
  category: Category;
  thumbnailUrl: string;
  videoUrl: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  creator: string;
  duration: number; // in seconds
  episodeNumber: number;
  seriesName: string;
  tags: string[];
  createdAt: string;
  timestamp?: string;
}

export interface Comment {
  id: string;
  dramaId: string;
  userId: string;
  userName: string;
  userPhoto: string;
  text: string;
  createdAt: string;
}

export interface WatchHistory {
  id: string; // userId_dramaId
  userId: string;
  dramaId: string;
  progress: number; // seconds watched
  duration: number; // total duration in seconds
  updatedAt: string;
}

export interface Favorite {
  id: string; // userId_dramaId
  userId: string;
  dramaId: string;
  createdAt: string;
}

export interface Like {
  id: string; // userId_dramaId
  userId: string;
  dramaId: string;
  createdAt: string;
}

export interface Follow {
  id: string; // followerId_followedId
  followerId: string;
  followedId: string;
  createdAt: string;
}
