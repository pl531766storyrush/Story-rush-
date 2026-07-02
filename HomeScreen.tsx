/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ActivityIndicator, 
  FlatList, 
  Dimensions, 
  Share, 
  Modal, 
  TextInput, 
  KeyboardAvoidingView, 
  Platform,
  useWindowDimensions
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  setDoc, 
  doc, 
  deleteDoc, 
  updateDoc, 
  increment, 
  orderBy, 
  getDocs 
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { Drama, Comment } from '../types';
import { 
  Heart, 
  MessageCircle, 
  Star, 
  Share2, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Award, 
  Plus, 
  Check, 
  X, 
  Send,
  Play
} from 'lucide-react-native';
import tw from 'twrnc';

interface HomeScreenProps {
  onPremiumNav: () => void;
  activeCategory?: string | null;
}

const ExpoVideo = Video as any;

export default function HomeScreen({ onPremiumNav, activeCategory }: HomeScreenProps) {
  const [dramas, setDramas] = useState<Drama[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [showVolumeToast, setShowVolumeToast] = useState(false);
  
  // Interactions mapping
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [favoriteMap, setFavoriteMap] = useState<Record<string, boolean>>({});
  const [followedMap, setFollowedMap] = useState<Record<string, boolean>>({});

  // Comments drawer states
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  const { height, width } = useWindowDimensions();
  const currentUser = auth.currentUser;

  // Calculate exact item height for the video feed:
  const isWebFrame = Platform.OS === 'web' && width > 480;
  const containerPadding = width >= 768 ? 48 : 24; // p-6 is 48px, p-3 is 24px
  // Account for AndroidFrame status bar (40px) + bottom indicator (24px) + app's bottom tab bar (64px) = 128px
  const itemHeight = isWebFrame 
    ? (height - containerPadding - 128) 
    : (height - 96); // On standard mobile, minus bottom navigation and notch/status bar spacing

  // Track video players
  const videoRefs = useRef<Record<string, Video | null>>({});

  // 1. Fetch dramas
  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    const dramasRef = collection(db, 'episodes');
    const unsubscribe = onSnapshot(dramasRef, (snapshot) => {
      let loadedDramas: Drama[] = [];
      snapshot.forEach((docSnap) => {
        loadedDramas.push({ id: docSnap.id, ...docSnap.data() } as Drama);
      });

      loadedDramas.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      if (activeCategory) {
        // If Category matches or is a direct drama ID override
        const directOverride = loadedDramas.find(d => d.id === activeCategory);
        if (directOverride) {
          // Put the override at the front of the feed
          loadedDramas = [directOverride, ...loadedDramas.filter(d => d.id !== activeCategory)];
        } else {
          loadedDramas = loadedDramas.filter(d => d.category === activeCategory);
        }
      }

      setDramas(loadedDramas);
      setLoading(false);
      setActiveIndex(0);
      setIsPlaying(true);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'episodes');
    });

    return () => unsubscribe();
  }, [activeCategory, currentUser]);

  // 2. Fetch User likes, favorites, follows
  useEffect(() => {
    if (!currentUser || dramas.length === 0) return;

    // Fetch Likes
    const likesQuery = query(collection(db, 'likes'), where('userId', '==', currentUser.uid));
    const unsubscribeLikes = onSnapshot(likesQuery, (snapshot) => {
      const likes: Record<string, boolean> = {};
      snapshot.forEach(docSnap => {
        likes[docSnap.data().dramaId] = true;
      });
      setLikedMap(likes);
    });

    // Fetch Favorites
    const favQuery = query(collection(db, 'favorites'), where('userId', '==', currentUser.uid));
    const unsubscribeFavs = onSnapshot(favQuery, (snapshot) => {
      const favs: Record<string, boolean> = {};
      snapshot.forEach(docSnap => {
        favs[docSnap.data().dramaId] = true;
      });
      setFavoriteMap(favs);
    });

    // Fetch Follows
    const followQuery = query(collection(db, 'follows'), where('followerId', '==', currentUser.uid));
    const unsubscribeFollows = onSnapshot(followQuery, (snapshot) => {
      const follows: Record<string, boolean> = {};
      snapshot.forEach(docSnap => {
        follows[docSnap.data().followedId] = true;
      });
      setFollowedMap(follows);
    });

    return () => {
      unsubscribeLikes();
      unsubscribeFavs();
      unsubscribeFollows();
    };
  }, [currentUser, dramas]);

  // 3. Manage video autoplay/pause on index changes
  useEffect(() => {
    // Stop all videos except the active index
    Object.keys(videoRefs.current).forEach((key) => {
      const video = videoRefs.current[key];
      if (video) {
        if (key === dramas[activeIndex]?.id) {
          if (isPlaying) {
            video.playAsync().catch(() => {});
          } else {
            video.pauseAsync().catch(() => {});
          }
        } else {
          video.stopAsync().catch(() => {});
        }
      }
    });

    if (dramas[activeIndex]) {
      saveWatchProgress(dramas[activeIndex]);
    }
  }, [activeIndex, isPlaying, dramas]);

  // 4. Watch progress tracker
  const saveWatchProgress = async (drama: Drama) => {
    if (!currentUser) return;
    const historyId = `${currentUser.uid}_${drama.id}`;
    try {
      await setDoc(doc(db, 'history', historyId), {
        id: historyId,
        userId: currentUser.uid,
        dramaId: drama.id,
        progress: 10, // Simulated watch progress in seconds
        duration: drama.duration || 30,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      // Catch history update errors silently
    }
  };

  // 5. User Interaction Actions
  const handleLike = async (drama: Drama) => {
    if (!currentUser) return;
    const dramaId = drama.id;
    const likeId = `${currentUser.uid}_${dramaId}`;
    const liked = likedMap[dramaId];

    try {
      if (liked) {
        await deleteDoc(doc(db, 'likes', likeId));
        await updateDoc(doc(db, 'dramas', dramaId), { likesCount: increment(-1) });
        await updateDoc(doc(db, 'episodes', dramaId), { likesCount: increment(-1) });
      } else {
        await setDoc(doc(db, 'likes', likeId), {
          id: likeId,
          userId: currentUser.uid,
          dramaId: dramaId,
          createdAt: new Date().toISOString()
        });
        await updateDoc(doc(db, 'dramas', dramaId), { likesCount: increment(1) });
        await updateDoc(doc(db, 'episodes', dramaId), { likesCount: increment(1) });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `likes/${likeId}`);
    }
  };

  const handleFavorite = async (drama: Drama) => {
    if (!currentUser) return;
    const dramaId = drama.id;
    const favId = `${currentUser.uid}_${dramaId}`;
    const favorited = favoriteMap[dramaId];

    try {
      if (favorited) {
        await deleteDoc(doc(db, 'favorites', favId));
      } else {
        await setDoc(doc(db, 'favorites', favId), {
          id: favId,
          userId: currentUser.uid,
          dramaId: dramaId,
          createdAt: new Date().toISOString()
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `favorites/${favId}`);
    }
  };

  const handleFollow = async (drama: Drama) => {
    if (!currentUser) return;
    const followedId = drama.creator || 'storyrush_creator';
    const followId = `${currentUser.uid}_${followedId}`;
    const followed = followedMap[followedId];

    try {
      if (followed) {
        await deleteDoc(doc(db, 'follows', followId));
      } else {
        await setDoc(doc(db, 'follows', followId), {
          id: followId,
          followerId: currentUser.uid,
          followedId: followedId,
          createdAt: new Date().toISOString()
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `follows/${followId}`);
    }
  };

  const handleShare = async (drama: Drama) => {
    const shareText = `Check out Episode ${drama.episodeNumber} of "${drama.seriesName}" on Story Rush!`;
    try {
      await Share.share({
        message: shareText,
        url: drama.videoUrl
      });
      await updateDoc(doc(db, 'dramas', drama.id), { sharesCount: increment(1) });
      await updateDoc(doc(db, 'episodes', drama.id), { sharesCount: increment(1) });
    } catch (err) {
      // Error sharing
    }
  };

  // Comments handlers
  const openComments = async (drama: Drama) => {
    setShowComments(true);
    const commentsQuery = query(
      collection(db, 'comments'),
      where('dramaId', '==', drama.id),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(commentsQuery, (snapshot) => {
      const list: Comment[] = [];
      snapshot.forEach(docSnap => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Comment);
      });
      setComments(list);
    }, () => {
      // Fallback
      const fallbackQuery = query(collection(db, 'comments'), where('dramaId', '==', drama.id));
      getDocs(fallbackQuery).then(snapshot => {
        const list: Comment[] = [];
        snapshot.forEach(docSnap => {
          list.push({ id: docSnap.id, ...docSnap.data() } as Comment);
        });
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setComments(list);
      });
    });

    return unsubscribe;
  };

  const handleAddComment = async () => {
    if (!newCommentText.trim() || !currentUser) return;
    const activeDrama = dramas[activeIndex];
    if (!activeDrama) return;

    setSendingComment(true);
    const commentId = `comment_${Date.now()}`;
    const commentData: Comment = {
      id: commentId,
      dramaId: activeDrama.id,
      userId: currentUser.uid,
      userName: currentUser.displayName || 'Drama Fan',
      userPhoto: currentUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.uid}`,
      text: newCommentText.trim(),
      createdAt: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'comments', commentId), commentData);
      await updateDoc(doc(db, 'dramas', activeDrama.id), { commentsCount: increment(1) });
      await updateDoc(doc(db, 'episodes', activeDrama.id), { commentsCount: increment(1) });
      setNewCommentText('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `comments/${commentId}`);
    } finally {
      setSendingComment(false);
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    setShowVolumeToast(true);
    setTimeout(() => setShowVolumeToast(false), 1500);
  };

  // 6. Viewable item detection
  const viewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems && viewableItems.length > 0) {
      const idx = viewableItems[0].index ?? 0;
      setActiveIndex(idx);
    }
  }).current;

  if (loading) {
    return (
      <View style={tw`flex-grow bg-black items-center justify-center`}>
        <ActivityIndicator size="large" color="#dc2626" />
        <Text style={tw`text-neutral-400 text-sm font-semibold mt-4`}>Summoning Blockbusters...</Text>
      </View>
    );
  }

  if (dramas.length === 0) {
    return (
      <View style={tw`flex-grow bg-black items-center justify-center p-6`}>
        <Sparkles size={48} color="#dc2626" style={tw`mb-4`} />
        <Text style={tw`text-lg font-bold text-white mb-2`}>No Dramas Available</Text>
        <Text style={tw`text-xs text-neutral-400 text-center max-w-[280px] leading-relaxed mb-6`}>
          There are no episodes loaded in this category yet. Visit the profile page & click "Admin Console" to seed sample vertical dramas!
        </Text>
      </View>
    );
  }

  return (
    <View style={tw`flex-1 bg-black`}>
      {/* Absolute Header Overlay */}
      <View style={tw`absolute top-4 left-0 right-0 px-5 flex-row items-center justify-between z-30`}>
        <View style={tw`flex-row items-center`}>
          <Text style={tw`text-red-600 font-black tracking-wider text-sm mr-1`}>STORY</Text>
          <Text style={tw`text-white font-bold text-sm`}>RUSH</Text>
        </View>

        {/* Premium badge */}
        <TouchableOpacity 
          onPress={onPremiumNav}
          style={tw`flex-row items-center bg-gradient-to-r from-red-600 to-amber-500 px-3 py-1.5 rounded-full`}
        >
          <Award size={12} color="#ffffff" style={tw`mr-1.5`} />
          <Text style={tw`text-white font-extrabold text-[10px] uppercase`}>Go Premium</Text>
        </TouchableOpacity>
      </View>

      {/* Swipeable FlatList Feed */}
      <FlatList
        data={dramas}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={viewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 75 }}
        keyExtractor={(item) => item.id}
        style={tw`flex-1`}
        getItemLayout={(data, index) => ({
          length: itemHeight,
          offset: itemHeight * index,
          index,
        })}
        renderItem={({ item, index }) => {
          const isCurrent = index === activeIndex;
          const liked = likedMap[item.id];
          const favorited = favoriteMap[item.id];
          const creatorId = item.creator || 'storyrush_creator';
          const followed = followedMap[creatorId];

          return (
            <View style={{ height: itemHeight, width: '100%', position: 'relative', backgroundColor: '#000' }}>
              <ExpoVideo
                ref={(el) => { videoRefs.current[item.id] = el; }}
                source={{ uri: item.videoUrl }}
                resizeMode={ResizeMode.COVER}
                shouldPlay={isCurrent && isPlaying}
                isLooping
                isMuted={isMuted}
                style={tw`absolute inset-0 w-full h-full`}
              />

              {/* Tap to Play/Pause overlay */}
              <TouchableOpacity 
                activeOpacity={0.9} 
                onPress={() => setIsPlaying(!isPlaying)}
                style={tw`absolute inset-0 z-10`}
              />

              {/* Play state Indicator overlay */}
              {!isPlaying && (
                <View style={tw`absolute inset-0 m-auto w-16 h-16 bg-black/50 rounded-full items-center justify-center z-20 border border-neutral-800/30`}>
                  <Play size={24} color="#ffffff" fill="#ffffff" style={tw`ml-1`} />
                </View>
              )}

              {/* Right Side Bar Controls */}
              <View style={tw`absolute right-4 bottom-24 z-20 items-center gap-5`}>
                {/* Creator Avatar & Follow Button */}
                <View style={tw`relative mb-2`}>
                  <View style={tw`w-11 h-11 rounded-full border border-white/40 bg-neutral-900 overflow-hidden items-center justify-center`}>
                    <Text style={tw`text-white text-xs font-bold`}>{item.creator?.slice(0, 2).toUpperCase() || 'SR'}</Text>
                  </View>
                  <TouchableOpacity 
                    onPress={() => handleFollow(item)}
                    style={tw`absolute -bottom-1 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full items-center justify-center ${
                      followed ? 'bg-emerald-500' : 'bg-red-600'
                    }`}
                  >
                    {followed ? <Check size={10} color="#ffffff" /> : <Plus size={10} color="#ffffff" />}
                  </TouchableOpacity>
                </View>

                {/* Like Button */}
                <TouchableOpacity onPress={() => handleLike(item)} style={tw`items-center`}>
                  <Heart size={28} color={liked ? '#ef4444' : '#ffffff'} fill={liked ? '#ef4444' : 'none'} />
                  <Text style={tw`text-white text-[10px] font-bold mt-1 shadow`}>{item.likesCount || 0}</Text>
                </TouchableOpacity>

                {/* Comments Button */}
                <TouchableOpacity onPress={() => { openComments(item); }} style={tw`items-center`}>
                  <MessageCircle size={28} color="#ffffff" />
                  <Text style={tw`text-white text-[10px] font-bold mt-1 shadow`}>{item.commentsCount || 0}</Text>
                </TouchableOpacity>

                {/* Favorite Button */}
                <TouchableOpacity onPress={() => handleFavorite(item)} style={tw`items-center`}>
                  <Star size={28} color={favorited ? '#f59e0b' : '#ffffff'} fill={favorited ? '#f59e0b' : 'none'} />
                  <Text style={tw`text-white text-[10px] font-bold mt-1 shadow`}>Save</Text>
                </TouchableOpacity>

                {/* Share Button */}
                <TouchableOpacity onPress={() => handleShare(item)} style={tw`items-center`}>
                  <Share2 size={26} color="#ffffff" />
                  <Text style={tw`text-white text-[10px] font-bold mt-1 shadow`}>Share</Text>
                </TouchableOpacity>

                {/* Volume Toggle */}
                <TouchableOpacity onPress={toggleMute} style={tw`w-10 h-10 rounded-full bg-black/40 items-center justify-center border border-white/10 mt-1`}>
                  {isMuted ? <VolumeX size={18} color="#ef4444" /> : <Volume2 size={18} color="#ffffff" />}
                </TouchableOpacity>
              </View>

              {/* Bottom Video Metadata Description overlay */}
              <View style={tw`absolute left-4 right-20 bottom-8 z-20`}>
                <Text style={tw`text-white font-black text-sm mb-1 tracking-wide`}>
                  @{item.creator || 'storyrush_creator'}
                </Text>
                <Text style={tw`text-amber-500 text-xs font-black mb-1.5`}>
                  {item.seriesName} • Ep. {item.episodeNumber}
                </Text>
                <Text style={tw`text-neutral-200 text-xs font-medium leading-relaxed mb-2`}>
                  {item.title} - {item.description}
                </Text>
                
                {/* Horizontal tags */}
                <View style={tw`flex-row flex-wrap gap-1.5`}>
                  {item.tags?.map((tag) => (
                    <View key={tag} style={tw`bg-white/10 px-2 py-0.5 rounded`}>
                      <Text style={tw`text-[9px] text-white font-semibold font-mono`}>#{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Progress Slider Bar */}
              <View style={tw`absolute bottom-0 left-0 right-0 h-1 bg-neutral-900 z-20`}>
                <View style={tw`h-full bg-red-600 w-1/3`} />
              </View>
            </View>
          );
        }}
      />

      {/* Volume Toast Notification Overlay */}
      {showVolumeToast && (
        <View style={tw`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/70 px-4 py-3 rounded-2xl flex-row items-center z-50`}>
          {isMuted ? <VolumeX size={18} color="#ef4444" style={tw`mr-2`} /> : <Volume2 size={18} color="#ffffff" style={tw`mr-2`} />}
          <Text style={tw`text-white font-bold text-xs`}>{isMuted ? 'Muted' : 'Sound On'}</Text>
        </View>
      )}

      {/* Native Comments Modal Sheet Drawer */}
      <Modal
        visible={showComments}
        animationType="slide"
        transparent
        onRequestClose={() => setShowComments(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={tw`flex-1 justify-end bg-black/50`}
        >
          <View style={tw`h-[60%] bg-neutral-900 rounded-t-3xl p-4 flex-col justify-between`}>
            {/* Header */}
            <View style={tw`flex-row items-center justify-between pb-3 border-b border-neutral-800`}>
              <Text style={tw`text-white font-bold text-sm`}>Comments ({comments.length})</Text>
              <TouchableOpacity onPress={() => setShowComments(false)} style={tw`p-1`}>
                <X size={20} color="#a3a3a3" />
              </TouchableOpacity>
            </View>

            {/* List */}
            <FlatList
              data={comments}
              keyExtractor={(item) => item.id}
              style={tw`flex-1 my-3`}
              renderItem={({ item }) => (
                <View style={tw`flex-row gap-3 py-3 border-b border-neutral-800/40`}>
                  <View style={tw`w-8 h-8 rounded-full bg-neutral-800 items-center justify-center overflow-hidden border border-white/10`}>
                    <Text style={tw`text-white text-xs font-bold`}>{item.userName.slice(0, 2).toUpperCase()}</Text>
                  </View>
                  <View style={tw`flex-1`}>
                    <Text style={tw`text-neutral-400 text-xs font-semibold mb-0.5`}>{item.userName}</Text>
                    <Text style={tw`text-white text-xs`}>{item.text}</Text>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <View style={tw`items-center justify-center py-8`}>
                  <Text style={tw`text-neutral-500 text-xs font-medium`}>Be the first to leave a comment!</Text>
                </View>
              }
            />

            {/* Input Footer */}
            <View style={tw`flex-row gap-2.5 items-center pt-2.5 border-t border-neutral-800`}>
              <TextInput
                placeholder="Share your thoughts..."
                placeholderTextColor="#737373"
                value={newCommentText}
                onChangeText={setNewCommentText}
                style={tw`flex-1 bg-neutral-950 border border-neutral-800 text-white text-xs px-4 py-3 rounded-xl`}
              />
              <TouchableOpacity 
                onPress={handleAddComment} 
                disabled={sendingComment}
                style={tw`w-11 h-11 bg-red-600 rounded-xl items-center justify-center`}
              >
                {sendingComment ? <ActivityIndicator size="small" color="#ffffff" /> : <Send size={16} color="#ffffff" />}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
