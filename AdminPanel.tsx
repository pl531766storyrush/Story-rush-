/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ActivityIndicator, 
  ScrollView, 
  TextInput, 
  Alert,
  FlatList,
  Platform,
  Image
} from 'react-native';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  onSnapshot
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Category, Drama, DramaCategory, Series } from '../types';
import { 
  FolderPlus, 
  Users, 
  Database, 
  X, 
  Trash2, 
  Edit, 
  Plus, 
  Play, 
  Sparkles,
  Check,
  ShieldCheck,
  Layers,
  Clapperboard
} from 'lucide-react-native';
import tw from 'twrnc';

interface AdminPanelProps {
  onClose: () => void;
}

type AdminSubTab = 'create' | 'manage' | 'series' | 'categories' | 'users' | 'seed';

export default function AdminPanel({ onClose }: AdminPanelProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('create');
  const [dramas, setDramas] = useState<Drama[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Dynamic Categories and Series list
  const [categories, setCategories] = useState<DramaCategory[]>([]);
  const [seriesList, setSeriesList] = useState<Series[]>([]);

  // Categories management inputs
  const [editingCategory, setEditingCategory] = useState<DramaCategory | null>(null);
  const [catId, setCatId] = useState('');
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Series management inputs
  const [editingSeries, setEditingSeries] = useState<Series | null>(null);
  const [seriesIdInput, setSeriesIdInput] = useState('');
  const [seriesTitle, setSeriesTitle] = useState('');
  const [seriesDesc, setSeriesDesc] = useState('');
  const [seriesCategory, setSeriesCategory] = useState('');
  const [seriesThumb, setSeriesThumb] = useState('');
  const [seriesCreator, setSeriesCreator] = useState('');
  const [seriesTags, setSeriesTags] = useState('');

  // Form inputs for new / edited Drama
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seriesName, setSeriesName] = useState('');
  const [episodeTitle, setEpisodeTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>(Category.ROMANCE);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [duration, setDuration] = useState('60');
  const [episodeNumber, setEpisodeNumber] = useState('1');
  const [creator, setCreator] = useState('Story Rush Originals');
  const [tagsInput, setTagsInput] = useState('');

  // Fetch dramas, users, categories, series
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'episodes'), (snapshot) => {
      const list: Drama[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Drama);
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setDramas(list);
    });

    // Fetch users list
    const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const list: any[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data());
      });
      setUsersList(list);
    });

    // Fetch categories list
    const unsubscribeCategories = onSnapshot(collection(db, 'categories'), (snapshot) => {
      const list: DramaCategory[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as DramaCategory);
      });
      list.sort((a, b) => a.name.localeCompare(b.name));
      setCategories(list);
    });

    // Fetch series list
    const unsubscribeSeries = onSnapshot(collection(db, 'series'), (snapshot) => {
      const list: Series[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Series);
      });
      list.sort((a, b) => a.name.localeCompare(b.name));
      setSeriesList(list);
    });

    return () => {
      unsubscribe();
      unsubscribeUsers();
      unsubscribeCategories();
      unsubscribeSeries();
    };
  }, []);

  // Form submission handler
  const handleSaveDrama = async () => {
    if (!seriesName.trim() || !episodeTitle.trim() || !thumbnailUrl.trim() || !videoUrl.trim()) {
      Alert.alert('Form Error', 'Please fill out all required fields');
      return;
    }

    setLoading(true);
    const dramaId = editingId || `drama_${Date.now()}`;
    const tags = tagsInput
      .split(',')
      .map(tag => tag.trim().replace(/^#/, ''))
      .filter(tag => tag.length > 0);

    const dramaPayload: Drama = {
      id: dramaId,
      title: episodeTitle.trim(),
      description: description.trim(),
      category,
      thumbnailUrl: thumbnailUrl.trim(),
      videoUrl: videoUrl.trim(),
      likesCount: editingId ? (dramas.find(d => d.id === editingId)?.likesCount || 0) : 0,
      commentsCount: editingId ? (dramas.find(d => d.id === editingId)?.commentsCount || 0) : 0,
      sharesCount: editingId ? (dramas.find(d => d.id === editingId)?.sharesCount || 0) : 0,
      creator: creator.trim() || 'Story Rush Originals',
      duration: Number(duration) || 60,
      episodeNumber: Number(episodeNumber) || 1,
      seriesName: seriesName.trim(),
      tags,
      createdAt: editingId ? (dramas.find(d => d.id === editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
      timestamp: editingId ? (dramas.find(d => d.id === editingId)?.timestamp || new Date().toISOString()) : new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'episodes', dramaId), dramaPayload);
      await setDoc(doc(db, 'dramas', dramaId), dramaPayload);
      Alert.alert('Success', editingId ? 'Drama Updated!' : 'Drama Uploaded Successfully!');
      resetForm();
      setSubTab('manage');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `episodes/${dramaId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEditInit = (drama: Drama) => {
    setEditingId(drama.id);
    setSeriesName(drama.seriesName || '');
    setEpisodeTitle(drama.title || '');
    setDescription(drama.description || '');
    setCategory(drama.category || Category.ROMANCE);
    setThumbnailUrl(drama.thumbnailUrl || '');
    setVideoUrl(drama.videoUrl || '');
    setDuration(String(drama.duration || 60));
    setEpisodeNumber(String(drama.episodeNumber || 1));
    setCreator(drama.creator || 'Story Rush Originals');
    setTagsInput(drama.tags ? drama.tags.join(', ') : '');
    setSubTab('create');
  };

  const resetForm = () => {
    setEditingId(null);
    setSeriesName('');
    setEpisodeTitle('');
    setDescription('');
    setCategory(Category.ROMANCE);
    setThumbnailUrl('');
    setVideoUrl('');
    setDuration('60');
    setEpisodeNumber('1');
    setCreator('Story Rush Originals');
    setTagsInput('');
  };

  const handleDeleteDrama = async (dramaId: string) => {
    Alert.alert(
      'Delete Episode',
      'Are you sure you want to delete this episode?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'dramas', dramaId));
              await deleteDoc(doc(db, 'episodes', dramaId));
              Alert.alert('Deleted', 'Episode deleted successfully.');
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `dramas/${dramaId}`);
            }
          }
        }
      ]
    );
  };

  // Categories management handlers
  const handleSaveCategory = async () => {
    if (!catName.trim() || !catIcon.trim()) {
      Alert.alert('Form Error', 'Please fill out Name and Icon');
      return;
    }
    setLoading(true);
    const finalId = editingCategory ? editingCategory.id : (catId.trim().toLowerCase() || `cat_${Date.now()}`);
    const catPayload: DramaCategory = {
      id: finalId,
      name: catName.trim(),
      icon: catIcon.trim(),
      desc: catDesc.trim(),
      createdAt: editingCategory ? editingCategory.createdAt : new Date().toISOString()
    };
    try {
      await setDoc(doc(db, 'categories', finalId), catPayload);
      Alert.alert('Success', editingCategory ? 'Category Updated!' : 'Category Created!');
      resetCategoryForm();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `categories/${finalId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEditCategoryInit = (cat: DramaCategory) => {
    setEditingCategory(cat);
    setCatId(cat.id);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setCatDesc(cat.desc);
  };

  const resetCategoryForm = () => {
    setEditingCategory(null);
    setCatId('');
    setCatName('');
    setCatIcon('');
    setCatDesc('');
  };

  const handleDeleteCategory = async (id: string) => {
    Alert.alert(
      'Delete Category',
      'Are you sure you want to delete this Category?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'categories', id));
              Alert.alert('Deleted', 'Category deleted successfully.');
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
            }
          }
        }
      ]
    );
  };

  // Series management handlers
  const handleSaveSeries = async () => {
    if (!seriesTitle.trim() || !seriesCategory.trim() || !seriesThumb.trim()) {
      Alert.alert('Form Error', 'Please fill out Title, Category, and Thumbnail');
      return;
    }

    setLoading(true);
    const finalId = editingSeries ? editingSeries.id : (seriesIdInput.trim().toLowerCase() || `series_${Date.now()}`);
    const tags = seriesTags
      .split(',')
      .map(t => t.trim().replace(/^#/, ''))
      .filter(t => t.length > 0);

    const seriesPayload: Series = {
      id: finalId,
      name: seriesTitle.trim(),
      description: seriesDesc.trim(),
      category: seriesCategory.trim(),
      thumbnailUrl: seriesThumb.trim(),
      creator: seriesCreator.trim() || 'Story Rush Originals',
      tags,
      createdAt: editingSeries ? editingSeries.createdAt : new Date().toISOString()
    };
    try {
      await setDoc(doc(db, 'series', finalId), seriesPayload);
      Alert.alert('Success', editingSeries ? 'Series Updated!' : 'Series Created!');
      resetSeriesForm();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `series/${finalId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSeriesInit = (ser: Series) => {
    setEditingSeries(ser);
    setSeriesIdInput(ser.id);
    setSeriesTitle(ser.name || '');
    setSeriesDesc(ser.description || '');
    setSeriesCategory(ser.category || '');
    setSeriesThumb(ser.thumbnailUrl || '');
    setSeriesCreator(ser.creator || '');
    setSeriesTags(ser.tags ? ser.tags.join(', ') : '');
  };

  const resetSeriesForm = () => {
    setEditingSeries(null);
    setSeriesIdInput('');
    setSeriesTitle('');
    setSeriesDesc('');
    setSeriesCategory('');
    setSeriesThumb('');
    setSeriesCreator('');
    setSeriesTags('');
  };

  const handleDeleteSeries = async (id: string) => {
    Alert.alert(
      'Delete Series',
      'Are you sure you want to delete this Series?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'series', id));
              Alert.alert('Deleted', 'Series deleted successfully.');
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `series/${id}`);
            }
          }
        }
      ]
    );
  };

  // Toggle user permissions (Admin/Premium status)
  const handleToggleAdmin = async (user: any) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    try {
      await updateDoc(doc(db, 'users', user.uid), { role: newRole });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  const handleTogglePremium = async (user: any) => {
    const newPremium = !user.isPremium;
    try {
      await updateDoc(doc(db, 'users', user.uid), { 
        isPremium: newPremium,
        premiumExpiresAt: newPremium ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  // Seed sample database
  const seedSampleDramas = async () => {
    setLoading(true);
    const sampleEpisodes: Drama[] = [
      {
        id: 'drama_ceo_1',
        title: 'The Unwanted Groom',
        description: 'Sophia, CEO of Sophia Creations, makes an unexpected agreement with a dancer with a hidden past.',
        category: Category.ROMANCE,
        thumbnailUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500&q=80',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-dancing-woman-in-the-city-lights-34199-large.mp4',
        likesCount: 1420,
        commentsCount: 382,
        sharesCount: 120,
        creator: 'Sophia_Creations',
        duration: 38,
        episodeNumber: 1,
        seriesName: "CEO's Secret Dancer",
        tags: ['ceo', 'romance', 'secrets'],
        createdAt: new Date(Date.now() - 10000).toISOString()
      },
      {
        id: 'drama_ninja_1',
        title: 'Neon Shadows Rise',
        description: 'An assassin makes a final stand against clan masters seeking the ultimate scroll under cyberpunk neon lights.',
        category: Category.ACTION,
        thumbnailUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=500&q=80',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-man-dancing-under-neon-lights-34407-large.mp4',
        likesCount: 2315,
        commentsCount: 450,
        sharesCount: 290,
        creator: 'Shogun_Claw',
        duration: 25,
        episodeNumber: 1,
        seriesName: 'Shadow Ninja: Vengeance',
        tags: ['action', 'ninja', 'swords'],
        createdAt: new Date(Date.now() - 20000).toISOString()
      },
      {
        id: 'drama_horror_1',
        title: 'The Midnight Flame',
        description: 'An ancient ritual in the dark forest turns terrifying as the sparkler candle stays green.',
        category: Category.HORROR,
        thumbnailUrl: 'https://images.unsplash.com/photo-1505635339358-13248cf10323?w=500&q=80',
        videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-holding-sparklers-in-the-dark-42416-large.mp4',
        likesCount: 955,
        commentsCount: 212,
        sharesCount: 88,
        creator: 'GhostHunter_X',
        duration: 28,
        episodeNumber: 1,
        seriesName: 'The Midnight Ritual',
        tags: ['horror', 'spooky', 'cult'],
        createdAt: new Date(Date.now() - 30000).toISOString()
      }
    ];

    try {
      for (const ep of sampleEpisodes) {
        await setDoc(doc(db, 'dramas', ep.id), ep);
        await setDoc(doc(db, 'episodes', ep.id), ep);
      }
      Alert.alert('Success', 'Dummy data loop clips seeded successfully!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'dramas/seed');
    } finally {
      setLoading(false);
    }
  };

  const TABS: { key: AdminSubTab; label: string; icon: any }[] = [
    { key: 'create', label: 'Add Ep', icon: FolderPlus },
    { key: 'manage', label: 'Manage', icon: Play },
    { key: 'series', label: 'Series', icon: Clapperboard },
    { key: 'categories', label: 'Categories', icon: Layers },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'seed', label: 'Seed', icon: Database }
  ];

  return (
    <View style={tw`flex-1 bg-neutral-950`}>
      {/* Header */}
      <View style={tw`p-4 bg-neutral-900 border-b border-neutral-800 flex-row items-center justify-between`}>
        <View style={tw`flex-row items-center`}>
          <ShieldCheck size={18} color="#ef4444" style={tw`mr-2`} />
          <Text style={tw`text-sm font-black text-white uppercase tracking-wider`}>Admin Console</Text>
        </View>
        <TouchableOpacity onPress={onClose} style={tw`p-1 bg-neutral-950 rounded-full`}>
          <X size={18} color="#a3a3a3" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={tw`flex-row bg-neutral-900 border-b border-neutral-800 p-1`}>
        {TABS.map((tab) => {
          const TabIcon = tab.icon;
          const isActive = subTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSubTab(tab.key)}
              style={tw`flex-1 py-2 items-center justify-center rounded-lg ${
                isActive ? 'bg-red-600/10 border border-red-500/30' : ''
              }`}
            >
              <TabIcon size={14} color={isActive ? '#ef4444' : '#737373'} style={tw`mb-0.5`} />
              <Text style={tw`text-[8px] uppercase tracking-wider font-extrabold ${
                isActive ? 'text-red-500' : 'text-neutral-500'
              }`}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Main Content Area */}
      <ScrollView contentContainerStyle={tw`p-4 pb-12`}>
        {loading && (
          <View style={tw`py-4 flex-row justify-center items-center`}>
            <ActivityIndicator size="small" color="#dc2626" style={tw`mr-2`} />
            <Text style={tw`text-neutral-400 text-xs`}>Processing workspace action...</Text>
          </View>
        )}

        {/* Create Form */}
        {subTab === 'create' && (
          <View style={tw`gap-4`}>
            <Text style={tw`text-xs font-bold text-neutral-400 uppercase tracking-widest flex-row items-center`}>
              <Sparkles size={12} color="#ef4444" style={tw`mr-1`} />
              {editingId ? 'Edit Episode Entry' : 'Add New Episode'}
            </Text>

            <View style={tw`gap-3`}>
              <View>
                <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Series Title / Name *</Text>
                <TextInput
                  placeholder="e.g. CEO's Secret Dancer"
                  placeholderTextColor="#737373"
                  value={seriesName}
                  onChangeText={setSeriesName}
                  style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                />
              </View>

              <View>
                <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Episode Title *</Text>
                <TextInput
                  placeholder="e.g. The Unwanted Groom"
                  placeholderTextColor="#737373"
                  value={episodeTitle}
                  onChangeText={setEpisodeTitle}
                  style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                />
              </View>

              <View>
                <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Description</Text>
                <TextInput
                  placeholder="Sophia makes a binding agreement with..."
                  placeholderTextColor="#737373"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={2}
                  style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800 min-h-[50px]`}
                />
              </View>

              <View>
                <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Category Tag (romance, action, horror, comedy, thriller)</Text>
                <TextInput
                  placeholder="romance"
                  placeholderTextColor="#737373"
                  value={category}
                  onChangeText={(val) => setCategory(val.toLowerCase() as Category)}
                  style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                />
              </View>

              <View>
                <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Creator Name</Text>
                <TextInput
                  placeholder="Story Rush Originals"
                  placeholderTextColor="#737373"
                  value={creator}
                  onChangeText={setCreator}
                  style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                />
              </View>

              <View>
                <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Cover Thumbnail URL *</Text>
                <TextInput
                  placeholder="https://images.unsplash.com/..."
                  placeholderTextColor="#737373"
                  value={thumbnailUrl}
                  onChangeText={setThumbnailUrl}
                  style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                />
              </View>

              <View>
                <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Drama Video Stream URL (MP4) *</Text>
                <TextInput
                  placeholder="https://assets.mixkit.co/..."
                  placeholderTextColor="#737373"
                  value={videoUrl}
                  onChangeText={setVideoUrl}
                  style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                />
              </View>

              <View style={tw`flex-row gap-3`}>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Duration (sec)</Text>
                  <TextInput
                    placeholder="60"
                    placeholderTextColor="#737373"
                    keyboardType="numeric"
                    value={duration}
                    onChangeText={setDuration}
                    style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                  />
                </View>
                <View style={tw`flex-1`}>
                  <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Episode Num</Text>
                  <TextInput
                    placeholder="1"
                    placeholderTextColor="#737373"
                    keyboardType="numeric"
                    value={episodeNumber}
                    onChangeText={setEpisodeNumber}
                    style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                  />
                </View>
              </View>

              <View>
                <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase mb-1`}>Comma-separated Tags</Text>
                <TextInput
                  placeholder="ceo, drama, romance"
                  placeholderTextColor="#737373"
                  value={tagsInput}
                  onChangeText={setTagsInput}
                  style={tw`w-full bg-neutral-900 text-xs text-white px-3 py-2.5 rounded-xl border border-neutral-800`}
                />
              </View>
            </View>

            <View style={tw`flex-row gap-3 mt-4`}>
              {editingId && (
                <TouchableOpacity
                  onPress={resetForm}
                  style={tw`flex-1 bg-neutral-900 border border-neutral-800 py-3.5 rounded-xl items-center`}
                >
                  <Text style={tw`text-xs text-neutral-400 font-bold`}>Cancel</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleSaveDrama}
                style={tw`flex-2 bg-red-600 py-3.5 rounded-xl items-center justify-center flex-row shadow-lg`}
              >
                <Plus size={16} color="#ffffff" style={tw`mr-2`} />
                <Text style={tw`text-white text-xs font-black uppercase tracking-wider`}>
                  {editingId ? 'Save Changes' : 'Upload Episode'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Manage Feed Grid */}
        {subTab === 'manage' && (
          <View style={tw`gap-4`}>
            <Text style={tw`text-xs font-bold text-neutral-400 uppercase tracking-widest`}>
              Active Episodes ({dramas.length})
            </Text>

            {dramas.length === 0 ? (
              <View style={tw`py-12 items-center border border-dashed border-neutral-800 rounded-2xl`}>
                <Database size={24} color="#404040" style={tw`mb-2`} />
                <Text style={tw`text-xs font-medium text-neutral-400`}>No active dramas</Text>
              </View>
            ) : (
              <View style={tw`gap-3`}>
                {dramas.map((drama) => (
                  <View 
                    key={drama.id}
                    style={tw`bg-neutral-900 p-3 rounded-2xl border border-neutral-850 flex-row justify-between items-center`}
                  >
                    <View style={tw`flex-row items-center flex-1 mr-3`}>
                      <Image source={{ uri: drama.thumbnailUrl }} style={tw`w-10 h-14 bg-black rounded-lg shrink-0`} resizeMode="cover" />
                      <View style={tw`ml-3 flex-1`}>
                        <Text style={tw`text-xs font-bold text-neutral-200`} numberOfLines={1}>{drama.seriesName}</Text>
                        <Text style={tw`text-[9px] text-neutral-500 mt-0.5`}>Ep. {drama.episodeNumber} - {drama.category}</Text>
                      </View>
                    </View>

                    <View style={tw`flex-row gap-2`}>
                      <TouchableOpacity
                        onPress={() => handleEditInit(drama)}
                        style={tw`w-8 h-8 rounded-full bg-neutral-950 border border-neutral-800 items-center justify-center`}
                      >
                        <Edit size={14} color="#3b82f6" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteDrama(drama.id)}
                        style={tw`w-8 h-8 rounded-full bg-neutral-950 border border-neutral-800 items-center justify-center`}
                      >
                        <Trash2 size={14} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Series Management */}
        {subTab === 'series' && (
          <View style={tw`gap-4`}>
            <Text style={tw`text-xs font-bold text-neutral-400 uppercase tracking-widest`}>Series Directory</Text>
            
            <View style={tw`bg-neutral-900 p-4 rounded-2xl border border-neutral-800 gap-3`}>
              <Text style={tw`text-[10px] text-neutral-300 font-bold`}>
                {editingSeries ? 'Edit Series Detail' : 'Create New Series Catalog'}
              </Text>

              <TextInput
                placeholder="Series Title Name (e.g. CEO's Secret Bride)"
                placeholderTextColor="#737373"
                value={seriesTitle}
                onChangeText={setSeriesTitle}
                style={tw`w-full bg-neutral-950 text-xs text-white px-3 py-2 rounded-xl border border-neutral-800`}
              />

              <TextInput
                placeholder="Description / Logline"
                placeholderTextColor="#737373"
                value={seriesDesc}
                onChangeText={setSeriesDesc}
                multiline
                numberOfLines={2}
                style={tw`w-full bg-neutral-950 text-xs text-white px-3 py-2 rounded-xl border border-neutral-800`}
              />

              <TextInput
                placeholder="Category (romance, action, horror, comedy, thriller)"
                placeholderTextColor="#737373"
                value={seriesCategory}
                onChangeText={setSeriesCategory}
                style={tw`w-full bg-neutral-950 text-xs text-white px-3 py-2 rounded-xl border border-neutral-800`}
              />

              <TextInput
                placeholder="Banner Thumbnail URL"
                placeholderTextColor="#737373"
                value={seriesThumb}
                onChangeText={setSeriesThumb}
                style={tw`w-full bg-neutral-950 text-xs text-white px-3 py-2 rounded-xl border border-neutral-800`}
              />

              <TextInput
                placeholder="Creator"
                placeholderTextColor="#737373"
                value={seriesCreator}
                onChangeText={setSeriesCreator}
                style={tw`w-full bg-neutral-950 text-xs text-white px-3 py-2 rounded-xl border border-neutral-800`}
              />

              <TouchableOpacity
                onPress={handleSaveSeries}
                style={tw`w-full bg-red-600 py-3 rounded-xl items-center mt-2`}
              >
                <Text style={tw`text-white font-bold text-xs uppercase`}>
                  {editingSeries ? 'Update Series' : 'Create Series'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={tw`gap-3 mt-2`}>
              {seriesList.map((ser) => (
                <View key={ser.id} style={tw`bg-neutral-900 p-3 rounded-xl border border-neutral-850 flex-row justify-between items-center`}>
                  <View style={tw`flex-1 mr-2`}>
                    <Text style={tw`text-xs font-bold text-white`}>{ser.name}</Text>
                    <Text style={tw`text-[9px] text-neutral-400`}>{ser.category}</Text>
                  </View>
                  <View style={tw`flex-row gap-2`}>
                    <TouchableOpacity onPress={() => handleEditSeriesInit(ser)} style={tw`w-7 h-7 bg-neutral-950 items-center justify-center rounded-full border border-neutral-800`}>
                      <Edit size={12} color="#3b82f6" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteSeries(ser.id)} style={tw`w-7 h-7 bg-neutral-950 items-center justify-center rounded-full border border-neutral-800`}>
                      <Trash2 size={12} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Categories Management */}
        {subTab === 'categories' && (
          <View style={tw`gap-4`}>
            <Text style={tw`text-xs font-bold text-neutral-400 uppercase tracking-widest`}>Category Directory</Text>

            <View style={tw`bg-neutral-900 p-4 rounded-2xl border border-neutral-800 gap-3`}>
              <Text style={tw`text-[10px] text-neutral-300 font-bold`}>
                {editingCategory ? 'Edit Category' : 'Create New Category'}
              </Text>

              <TextInput
                placeholder="Category Name ID (e.g. Romance)"
                placeholderTextColor="#737373"
                value={catName}
                onChangeText={setCatName}
                style={tw`w-full bg-neutral-950 text-xs text-white px-3 py-2 rounded-xl border border-neutral-800`}
              />

              <TextInput
                placeholder="Icon emoji (e.g. 💖)"
                placeholderTextColor="#737373"
                value={catIcon}
                onChangeText={setCatIcon}
                style={tw`w-full bg-neutral-950 text-xs text-white px-3 py-2 rounded-xl border border-neutral-800`}
              />

              <TextInput
                placeholder="Short Desc"
                placeholderTextColor="#737373"
                value={catDesc}
                onChangeText={setCatDesc}
                style={tw`w-full bg-neutral-950 text-xs text-white px-3 py-2 rounded-xl border border-neutral-800`}
              />

              <TouchableOpacity
                onPress={handleSaveCategory}
                style={tw`w-full bg-red-600 py-3 rounded-xl items-center mt-2`}
              >
                <Text style={tw`text-white font-bold text-xs uppercase`}>
                  {editingCategory ? 'Update Category' : 'Create Category'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={tw`gap-3 mt-2`}>
              {categories.map((cat) => (
                <View key={cat.id} style={tw`bg-neutral-900 p-3 rounded-xl border border-neutral-850 flex-row justify-between items-center`}>
                  <View style={tw`flex-1 mr-2`}>
                    <Text style={tw`text-xs font-bold text-white`}>{cat.name} {cat.icon}</Text>
                    <Text style={tw`text-[9px] text-neutral-400`}>{cat.desc}</Text>
                  </View>
                  <View style={tw`flex-row gap-2`}>
                    <TouchableOpacity onPress={() => handleEditCategoryInit(cat)} style={tw`w-7 h-7 bg-neutral-950 items-center justify-center rounded-full border border-neutral-800`}>
                      <Edit size={12} color="#3b82f6" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteCategory(cat.id)} style={tw`w-7 h-7 bg-neutral-950 items-center justify-center rounded-full border border-neutral-800`}>
                      <Trash2 size={12} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Users Management */}
        {subTab === 'users' && (
          <View style={tw`gap-4`}>
            <Text style={tw`text-xs font-bold text-neutral-400 uppercase tracking-widest`}>
              Binge Users Directory ({usersList.length})
            </Text>

            <View style={tw`gap-3`}>
              {usersList.map((user) => (
                <View 
                  key={user.uid}
                  style={tw`bg-neutral-900 p-3.5 rounded-2xl border border-neutral-850 flex-col gap-3`}
                >
                  <View style={tw`flex-row items-center gap-3`}>
                    <View style={tw`w-9 h-9 rounded-full bg-neutral-950 items-center justify-center overflow-hidden border border-white/10`}>
                      <Text style={tw`text-white text-xs font-bold`}>{user.displayName?.slice(0, 2).toUpperCase() || 'SR'}</Text>
                    </View>
                    <View style={tw`flex-1`}>
                      <Text style={tw`text-xs font-bold text-white`}>{user.displayName || 'Binger'}</Text>
                      <Text style={tw`text-[10px] text-neutral-500 mt-0.5`}>{user.email}</Text>
                    </View>
                  </View>

                  <View style={tw`flex-row gap-2 pt-2 border-t border-neutral-800/50`}>
                    <TouchableOpacity
                      onPress={() => handleToggleAdmin(user)}
                      style={tw`flex-1 py-1.5 px-2 rounded-lg border items-center justify-center flex-row ${
                        user.role === 'admin' ? 'bg-red-950/20 border-red-800/60' : 'bg-neutral-950 border-neutral-800'
                      }`}
                    >
                      <Text style={tw`text-[9px] font-bold ${
                        user.role === 'admin' ? 'text-red-400' : 'text-neutral-500'
                      }`}>ADMIN: {user.role === 'admin' ? 'ON' : 'OFF'}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleTogglePremium(user)}
                      style={tw`flex-1 py-1.5 px-2 rounded-lg border items-center justify-center flex-row ${
                        user.isPremium ? 'bg-amber-950/20 border-amber-800/60' : 'bg-neutral-950 border-neutral-800'
                      }`}
                    >
                      <Text style={tw`text-[9px] font-bold ${
                        user.isPremium ? 'text-amber-400' : 'text-neutral-500'
                      }`}>VIP: {user.isPremium ? 'ON' : 'OFF'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Database Seeding */}
        {subTab === 'seed' && (
          <View style={tw`gap-4`}>
            <Text style={tw`text-xs font-bold text-neutral-400 uppercase tracking-widest`}>
              Database Seeds
            </Text>

            <View style={tw`bg-neutral-900/60 p-5 rounded-2xl border border-neutral-800 text-center`}>
              <Database size={32} color="#ef4444" style={tw`align-self-center mb-3`} />
              <Text style={tw`text-sm font-bold text-white mb-1.5`}>1-Tap Catalog Populator</Text>
              <Text style={tw`text-[10px] text-neutral-400 leading-relaxed mb-4`}>
                Instantly populate your Firestore database with 3 high-quality, vertical (9:16) portrait loop clips spanning Romance, Action, and Horror! This creates and configures the required collections dynamically.
              </Text>

              <TouchableOpacity
                onPress={seedSampleDramas}
                style={tw`bg-red-600 py-3 rounded-xl items-center flex-row justify-center gap-2`}
              >
                <Sparkles size={14} color="#ffffff" fill="#ffffff" />
                <Text style={tw`text-white font-black text-xs uppercase tracking-wider`}>Seed Catalog</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
