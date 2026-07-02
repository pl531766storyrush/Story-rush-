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
  FlatList, 
  ScrollView, 
  Image 
} from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth } from '../firebase';
import { Category, Drama } from '../types';
import { Film, Play, Heart, Star, Sparkles } from 'lucide-react-native';
import tw from 'twrnc';

interface CategoriesScreenProps {
  onSelectDrama: (dramaId: string) => void;
  initialCategory?: Category | null;
}

export default function CategoriesScreen({ onSelectDrama, initialCategory }: CategoriesScreenProps) {
  const [dramas, setDramas] = useState<Drama[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category>(Category.ROMANCE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialCategory) {
      setActiveCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (!auth.currentUser) return;
    setLoading(true);
    const dramasRef = collection(db, 'episodes');
    const unsubscribe = onSnapshot(dramasRef, (snapshot) => {
      const list: Drama[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Drama);
      });
      setDramas(list);
      setLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'episodes');
    });

    return () => unsubscribe();
  }, []);

  const [categoriesList, setCategoriesList] = useState<any[]>([
    { key: Category.ROMANCE, label: 'Romance 💖', desc: 'Heartwarming encounters & forbidden desires' },
    { key: Category.ACTION, label: 'Action ⚡', desc: 'High-octane stuntwork & cinematic combat' },
    { key: Category.HORROR, label: 'Horror 👻', desc: 'Eerie cults & heart-stopping supernatural thrills' },
    { key: Category.COMEDY, label: 'Comedy 😂', desc: 'Quirky dynamics & laugh-out-loud moments' },
    { key: Category.THRILLER, label: 'Thriller 🔪', desc: 'Mind-bending conspiracies & betrayal' }
  ]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubscribe = onSnapshot(collection(db, 'categories'), (snapshot) => {
      if (!snapshot.empty) {
        const list: any[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            key: (data.name as string) as Category,
            label: `${data.name} ${data.icon || ''}`,
            desc: data.desc || ''
          });
        });
        list.sort((a, b) => a.key.localeCompare(b.key));
        setCategoriesList(list);
      }
    }, (err) => {
      console.error('Failed to load categories dynamically from Firestore: ', err);
    });
    return () => unsubscribe();
  }, []);

  const filteredDramas = dramas.filter(d => d.category === activeCategory);

  const renderDramaItem = ({ item }: { item: Drama }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onSelectDrama(item.id)}
      style={tw`flex-1 m-2 bg-neutral-900 rounded-2xl border border-neutral-800/60 overflow-hidden relative`}
    >
      {/* Cover Thumbnail */}
      <View style={[tw`relative bg-neutral-950`, { aspectRatio: 9 / 13 }]}>
        <Image
          source={{ uri: item.thumbnailUrl }}
          style={tw`w-full h-full`}
          resizeMode="cover"
        />

        {/* Play Icon Overlaid */}
        <View style={tw`absolute inset-0 bg-black/25 items-center justify-center`}>
          <View style={tw`w-9 h-9 rounded-full bg-red-600 items-center justify-center shadow-md`}>
            <Play size={16} color="#ffffff" fill="#ffffff" style={tw`ml-0.5`} />
          </View>
        </View>

        {/* Left episode counter chip */}
        <View style={tw`absolute top-2 left-2 bg-black/85 px-2 py-0.5 rounded`}>
          <Text style={tw`text-[9px] font-mono font-bold text-red-500`}>Ep. {item.episodeNumber}</Text>
        </View>

        {/* Duration chip */}
        <View style={tw`absolute bottom-2 right-2 bg-black/85 px-1.5 py-0.5 rounded`}>
          <Text style={tw`text-[8px] text-neutral-300 font-mono`}>
            {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
          </Text>
        </View>
      </View>

      {/* metadata description */}
      <View style={tw`p-3`}>
        <Text style={tw`text-xs font-bold text-neutral-200 mb-0.5`} numberOfLines={1}>
          {item.seriesName}
        </Text>
        <Text style={tw`text-[10px] text-neutral-400`} numberOfLines={1}>
          {item.title}
        </Text>

        <View style={tw`flex-row items-center justify-between mt-2.5 pt-2 border-t border-neutral-800/50`}>
          <View style={tw`flex-row items-center`}>
            <Heart size={10} color="#ef4444" fill="#ef4444" style={tw`mr-1`} />
            <Text style={tw`text-[9px] font-bold text-neutral-400`}>{item.likesCount || 0}</Text>
          </View>
          <Text style={tw`text-[8px] text-neutral-500 uppercase font-black`}>
            Play
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={tw`flex-1 bg-neutral-950 px-4 pt-6`}>
      {/* Visual Header */}
      <View style={tw`mb-5 flex-row items-center justify-between`}>
        <View>
          <Text style={tw`text-xl font-black text-white tracking-wide uppercase`}>
            Browse <Text style={tw`text-red-500`}>Genres</Text>
          </Text>
          <Text style={tw`text-[10px] text-neutral-400 mt-0.5`}>Curated, fast-paced cinematic dramas</Text>
        </View>
        <Film size={20} color="#dc2626" />
      </View>

      {/* Categories Horizontal Tabs */}
      <View style={tw`h-12 shrink-0`}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={tw`flex-row gap-2 pb-2`}
        >
          {categoriesList.map((cat) => (
            <TouchableOpacity
              key={cat.key}
              onPress={() => setActiveCategory(cat.key)}
              style={tw`px-4 py-2 rounded-full border ${
                activeCategory === cat.key
                  ? 'bg-red-600 border-red-500'
                  : 'bg-neutral-900 border-neutral-800'
              }`}
            >
              <Text style={tw`text-xs font-extrabold ${
                activeCategory === cat.key ? 'text-white' : 'text-neutral-400'
              }`}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* active category descriptive card */}
      <View style={tw`bg-neutral-900/50 p-4 rounded-2xl border border-neutral-800/40 mb-4 flex-row items-start`}>
        <Sparkles size={16} color="#dc2626" style={tw`mr-3 mt-0.5`} />
        <View style={tw`flex-1`}>
          <Text style={tw`text-xs font-bold text-neutral-200`}>
            {categoriesList.find(c => c.key === activeCategory)?.label} Blockbusters
          </Text>
          <Text style={tw`text-[10px] text-neutral-400 mt-1 leading-relaxed`}>
            {categoriesList.find(c => c.key === activeCategory)?.desc}
          </Text>
        </View>
      </View>

      {/* Grid Content */}
      {loading ? (
        <View style={tw`flex-1 items-center justify-center py-12`}>
          <ActivityIndicator size="small" color="#dc2626" />
          <Text style={tw`text-[11px] text-neutral-500 mt-2`}>Loading dramas...</Text>
        </View>
      ) : filteredDramas.length === 0 ? (
        <View style={tw`flex-1 items-center justify-center py-16 text-center`}>
          <Star size={32} color="#404040" style={tw`mb-3`} />
          <Text style={tw`text-xs font-bold text-neutral-400`}>Coming Soon</Text>
          <Text style={tw`text-[10px] text-neutral-500 max-w-[200px] text-center mt-1.5 leading-relaxed`}>
            No dramas are loaded in this category yet. Head to profile and click admin console to seed sample dramas!
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredDramas}
          keyExtractor={(item) => item.id}
          renderItem={renderDramaItem}
          numColumns={2}
          contentContainerStyle={tw`pb-6`}
          columnWrapperStyle={tw`justify-between`}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}
