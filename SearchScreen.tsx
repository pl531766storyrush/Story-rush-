/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  ScrollView, 
  Image 
} from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth } from '../firebase';
import { Drama } from '../types';
import { Search, X, Flame, Play, Award } from 'lucide-react-native';
import tw from 'twrnc';

interface SearchScreenProps {
  onSelectDrama: (dramaId: string) => void;
}

export default function SearchScreen({ onSelectDrama }: SearchScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dramas, setDramas] = useState<Drama[]>([]);
  const [loading, setLoading] = useState(true);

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

  // Filter dramas based on search query
  const filteredDramas = dramas.filter((drama) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return false;
    return (
      drama.title.toLowerCase().includes(q) ||
      drama.seriesName.toLowerCase().includes(q) ||
      drama.category.toLowerCase().includes(q) ||
      drama.description.toLowerCase().includes(q) ||
      drama.tags.some(tag => tag.toLowerCase().includes(q))
    );
  });

  const popularSearches = [
    'CEO Secret Bride',
    'Shadow Ninja',
    'Horror Ritual',
    'Comedy Space',
    'Romance',
    'Thriller hacker'
  ];

  return (
    <ScrollView style={tw`flex-1 bg-neutral-950 px-4 pt-6`}>
      {/* Search Header and Input */}
      <View style={tw`mb-5`}>
        <Text style={tw`text-xl font-black text-white tracking-wide uppercase`}>
          Search <Text style={tw`text-red-500`}>Dramas</Text>
        </Text>
        <Text style={tw`text-[10px] text-neutral-400 mt-0.5`}>Find your next favorite 1-minute binge</Text>
      </View>

      {/* Input Tray */}
      <View style={tw`relative mb-6`}>
        <Search size={16} color="#737373" style={tw`absolute left-4 top-3.5 z-10`} />
        <TextInput
          placeholder="Search title, creators, or tags..."
          placeholderTextColor="#737373"
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={tw`w-full bg-neutral-900 text-xs text-white pl-11 pr-11 py-3.5 rounded-2xl border border-neutral-800 focus:border-red-600`}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            style={tw`absolute right-4 top-3.5 z-10`}
          >
            <X size={16} color="#737373" />
          </TouchableOpacity>
        )}
      </View>

      {/* Popular / Recommended Tags */}
      {!searchQuery && (
        <View style={tw`gap-4`}>
          <View style={tw`flex-row items-center`}>
            <Flame size={14} color="#dc2626" style={tw`mr-2`} />
            <Text style={tw`text-xs font-bold text-neutral-200 uppercase tracking-wider`}>Popular Searches</Text>
          </View>
          <View style={tw`flex-row flex-wrap gap-2`}>
            {popularSearches.map((term, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => setSearchQuery(term)}
                style={tw`bg-neutral-900 px-3.5 py-2 rounded-xl border border-neutral-800/60`}
              >
                <Text style={tw`text-[10px] text-neutral-300 font-semibold`}>{term}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Prompt banner */}
          <View style={tw`bg-neutral-900/40 border border-neutral-800 p-5 rounded-2xl text-center mt-8`}>
            <Award size={28} color="#dc2626" style={tw`align-self-center mb-2`} />
            <Text style={tw`text-xs font-bold text-neutral-200 text-center`}>Binge Smarter with VIP Access</Text>
            <Text style={tw`text-[10px] text-neutral-400 mt-1 max-w-[240px] text-center align-self-center leading-relaxed`}>
              Unlock the entire library with priority viewing. Go Premium today!
            </Text>
          </View>
        </View>
      )}

      {/* Results Section */}
      {searchQuery.length > 0 && (
        <View style={tw`gap-4 pb-12`}>
          <Text style={tw`text-xs font-bold text-neutral-400 uppercase tracking-wider`}>
            Search Results ({filteredDramas.length})
          </Text>

          {loading ? (
            <View style={tw`py-8 items-center`}>
              <ActivityIndicator size="small" color="#dc2626" />
            </View>
          ) : filteredDramas.length === 0 ? (
            <View style={tw`items-center py-12`}>
              <Text style={tw`text-neutral-500 text-xs`}>
                No dramas match "<Text style={tw`text-white font-medium`}>{searchQuery}</Text>".
              </Text>
              <Text style={tw`text-[10px] text-neutral-500 mt-1`}>Try another keyword or popular search!</Text>
            </View>
          ) : (
            <View style={tw`gap-3`}>
              {filteredDramas.map((drama) => (
                <TouchableOpacity
                  key={drama.id}
                  onPress={() => onSelectDrama(drama.id)}
                  style={tw`bg-neutral-900/50 border border-neutral-800/40 p-2.5 rounded-2xl flex-row gap-3.5`}
                >
                  <View style={tw`w-16 h-20 rounded-xl overflow-hidden bg-neutral-950 relative shrink-0`}>
                    <Image source={{ uri: drama.thumbnailUrl }} style={tw`w-full h-full`} resizeMode="cover" />
                    <View style={tw`absolute inset-0 bg-black/40 items-center justify-center`}>
                      <Play size={16} color="#ffffff" fill="#ffffff" />
                    </View>
                  </View>
                  <View style={tw`flex-1 justify-center`}>
                    <View style={tw`bg-red-600/10 px-2 py-0.5 rounded-md self-start mb-1`}>
                      <Text style={tw`text-red-500 text-[8px] uppercase tracking-wider font-extrabold`}>
                        {drama.category}
                      </Text>
                    </View>
                    <Text style={tw`text-xs font-bold text-neutral-100 mb-0.5`} numberOfLines={1}>
                      {drama.seriesName}
                    </Text>
                    <Text style={tw`text-[10px] text-neutral-400 mb-1`} numberOfLines={1}>
                      Ep. {drama.episodeNumber} - {drama.title}
                    </Text>
                    <Text style={tw`text-[9px] text-neutral-500`} numberOfLines={1}>
                      {drama.description}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}
