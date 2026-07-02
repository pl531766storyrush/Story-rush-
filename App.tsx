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
  Platform,
  Alert,
  SafeAreaView
} from 'react-native';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { Category, Drama, DramaCategory, Series } from './types';

// Components
import AndroidFrame from './components/AndroidFrame';
import AuthScreen from './components/AuthScreen';
import HomeScreen from './components/HomeScreen';
import CategoriesScreen from './components/CategoriesScreen';
import SearchScreen from './components/SearchScreen';
import SubscriptionScreen from './components/SubscriptionScreen';
import ProfileScreen from './components/ProfileScreen';
import AdminPanel from './components/AdminPanel';

import { 
  Home, 
  Compass, 
  Search, 
  Zap, 
  User, 
  Sparkles,
  Play
} from 'lucide-react-native';
import tw from 'twrnc';

type Tab = 'home' | 'categories' | 'search' | 'subscription' | 'profile';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [showAdminConsole, setShowAdminConsole] = useState(false);
  const [selectedDramaId, setSelectedDramaId] = useState<string | null>(null);
  const [companionCategory, setCompanionCategory] = useState<Category | null>(null);
  const [companionDramas, setCompanionDramas] = useState<Drama[]>([]);

  // Track authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
      
      if (user) {
        autoSeedIfEmpty();
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch dramas for companion displays
  useEffect(() => {
    if (!currentUser) {
      setCompanionDramas([]);
      return;
    }
    const unsubscribe = onSnapshot(collection(db, 'episodes'), (snapshot) => {
      const list: Drama[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Drama);
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setCompanionDramas(list);
    }, (error) => {
      // Catch Firestore snapshot errors silently
    });
    return () => unsubscribe();
  }, [currentUser]);

  // Seed DB tables if empty
  const autoSeedIfEmpty = async () => {
    try {
      const catsSnap = await getDocs(collection(db, 'categories'));
      if (catsSnap.empty) {
        const defaultCats: DramaCategory[] = [
          { id: 'romance', name: 'Romance', icon: '💖', desc: 'Heartwarming encounters & forbidden desires', createdAt: new Date().toISOString() },
          { id: 'action', name: 'Action', icon: '⚡', desc: 'High-octane stuntwork & cinematic combat', createdAt: new Date().toISOString() },
          { id: 'horror', name: 'Horror', icon: '👻', desc: 'Eerie cults & supernatural thrills', createdAt: new Date().toISOString() },
          { id: 'comedy', name: 'Comedy', icon: '😂', desc: 'Quirky dynamics & laugh-out-loud moments', createdAt: new Date().toISOString() },
          { id: 'thriller', name: 'Thriller', icon: '🔪', desc: 'Mind-bending conspiracies & betrayal', createdAt: new Date().toISOString() }
        ];
        for (const cat of defaultCats) {
          await setDoc(doc(db, 'categories', cat.id), cat);
        }
      }

      const seriesSnap = await getDocs(collection(db, 'series'));
      if (seriesSnap.empty) {
        const defaultSeries: Series[] = [
          {
            id: 'series_ceo',
            name: "CEO's Secret Dancer",
            description: 'CEO Sophia makes an unexpected agreement with a mysterious dancer.',
            category: 'Romance',
            thumbnailUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500&q=80',
            creator: 'Sophia_Creations',
            tags: ['ceo', 'romance', 'secrets'],
            createdAt: new Date().toISOString()
          },
          {
            id: 'series_ninja',
            name: 'Shadow Ninja: Vengeance',
            description: 'An elite assassin retreats to make a final stand under cyberpunk lights.',
            category: 'Action',
            thumbnailUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=500&q=80',
            creator: 'Shogun_Claw',
            tags: ['action', 'ninja', 'swords'],
            createdAt: new Date().toISOString()
          }
        ];
        for (const ser of defaultSeries) {
          await setDoc(doc(db, 'series', ser.id), ser);
        }
      }

      const dramasSnap = await getDocs(collection(db, 'dramas'));
      if (dramasSnap.empty) {
        const sampleEpisodes: Drama[] = [
          {
            id: 'drama_ceo_1',
            title: 'The Unwanted Groom',
            description: 'Underneath city skyline lights, CEO Sophia makes an unexpected agreement with a mysterious dancer who has a hidden past.',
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
            description: 'An elite assassin retreats under cyberpunk lights to make a final stand against clan masters seeking the ultimate scroll.',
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
          }
        ];

        for (const ep of sampleEpisodes) {
          await setDoc(doc(db, 'dramas', ep.id), ep);
          await setDoc(doc(db, 'episodes', ep.id), ep);
        }
      }
    } catch (err) {
      // Auto-seeding silences exceptions to keep user flow seamless
    }
  };

  const handleLaunchDrama = (dramaId: string) => {
    setSelectedDramaId(dramaId);
    setActiveTab('home');
  };

  const isWeb = Platform.OS === 'web';

  const renderMobileContent = () => {
    if (authLoading) {
      return (
        <View style={tw`flex-1 bg-black items-center justify-center`}>
          <ActivityIndicator size="large" color="#dc2626" />
          <Text style={tw`text-xs text-neutral-400 font-bold uppercase tracking-widest mt-4`}>Story Rush</Text>
        </View>
      );
    }

    if (!currentUser) {
      return <AuthScreen onAuthSuccess={() => setActiveTab('home')} />;
    }

    return (
      <SafeAreaView style={tw`flex-1 bg-black text-white relative`}>
        {/* NavigationContainer (flex:1) */}
        <View style={tw`flex-1 relative flex-col min-h-0`}>
          {showAdminConsole ? (
            <AdminPanel onClose={() => setShowAdminConsole(false)} />
          ) : (
            <>
              {activeTab === 'home' && (
                <HomeScreen 
                  onPremiumNav={() => setActiveTab('subscription')} 
                  activeCategory={selectedDramaId} 
                />
              )}
              {activeTab === 'categories' && (
                <CategoriesScreen 
                  onSelectDrama={handleLaunchDrama} 
                  initialCategory={companionCategory}
                />
              )}
              {activeTab === 'search' && (
                <SearchScreen onSelectDrama={handleLaunchDrama} />
              )}
              {activeTab === 'subscription' && (
                <SubscriptionScreen onSuccess={() => setActiveTab('profile')} />
              )}
              {activeTab === 'profile' && (
                <ProfileScreen 
                  onLogout={() => {}} 
                  onSelectDrama={handleLaunchDrama}
                  onOpenAdminPanel={() => setShowAdminConsole(true)}
                  onPremiumNav={() => setActiveTab('subscription')}
                />
              )}
            </>
          )}
        </View>

        {/* BottomTabNavigator (flex:1) */}
        {!showAdminConsole && (
          <View style={tw`h-16 bg-neutral-950 border-t border-neutral-900 flex-row items-center justify-around px-2 z-30 shrink-0`}>
            {[
              { key: 'home', label: 'Home', icon: Home },
              { key: 'categories', label: 'Genres', icon: Compass },
              { key: 'search', label: 'Search', icon: Search },
              { key: 'subscription', label: 'Premium', icon: Zap, highlight: true },
              { key: 'profile', label: 'Profile', icon: User }
            ].map((tab) => {
              const TabIcon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  activeOpacity={0.7}
                  onPress={() => {
                    setActiveTab(tab.key as Tab);
                    if (tab.key !== 'home') {
                      setSelectedDramaId(null);
                    }
                  }}
                  style={tw`flex-col items-center justify-center py-2 px-1 relative flex-1`}
                >
                  <TabIcon size={18} color={
                    active 
                      ? (tab.highlight ? '#f59e0b' : '#ef4444') 
                      : '#737373'
                  } style={tw`mb-1`} />
                  <Text style={tw`text-[9px] font-bold ${active ? 'text-white' : 'text-neutral-500'}`}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </SafeAreaView>
    );
  };

  // Dual-Pane visual setup if loaded in web iframe, fullscreen on native phone screens
  if (isWeb) {
    return (
      <View style={tw`h-screen w-full bg-neutral-950 flex-row items-center justify-center p-3 md:p-6 gap-8`}>
        {/* Mobile Simulated Screen Frame */}
        <View style={tw`flex-1 max-w-[400px] h-full shrink-0 shadow-2xl rounded-[40px]`}>
          <AndroidFrame>
            {renderMobileContent()}
          </AndroidFrame>
        </View>

        {/* Premium Companion Desktop Dashboard (rendered in web for high fidelity) */}
        {currentUser && !showAdminConsole && (
          <View style={tw`hidden lg:flex w-[480px] h-[800px] flex-col justify-between p-8 bg-neutral-900 rounded-[32px] border border-neutral-800 shadow-2xl`}>
            <View>
              <Text style={tw`text-2xl font-black text-white tracking-tighter`}>
                STORY<Text style={tw`text-red-600`}>RUSH</Text> COMPANION
              </Text>
              <Text style={tw`text-neutral-500 text-[10px] uppercase font-bold tracking-widest mt-1`}>
                Short dramas. Massive stories.
              </Text>
            </View>

            <ScrollView contentContainerStyle={tw`gap-6 py-4`}>
              {/* Premium Promotion */}
              <View style={tw`bg-gradient-to-r from-red-950/40 to-neutral-950 border border-red-900/45 p-5 rounded-2xl`}>
                <View style={tw`bg-amber-500/10 border border-amber-500/35 px-2 py-0.5 rounded self-start mb-2`}>
                  <Text style={tw`text-amber-500 text-[8px] font-black uppercase tracking-wider`}>VIP PROMO</Text>
                </View>
                <Text style={tw`text-xs font-black text-white uppercase`}>Unlock Instant Premium VIP</Text>
                <Text style={tw`text-[10px] text-neutral-400 mt-1 leading-relaxed`}>
                  Enjoy direct unrestricted access, no timers, completely ad-free vertical movie theater layouts, and HD quality streams!
                </Text>
                <TouchableOpacity 
                  onPress={() => setActiveTab('subscription')}
                  style={tw`bg-red-600 py-2 rounded-xl mt-4 items-center`}
                >
                  <Text style={tw`text-white font-black text-[9px] uppercase tracking-wider`}>Upgrade Now &rarr;</Text>
                </TouchableOpacity>
              </View>

              {/* Showcase list */}
              <View style={tw`gap-3`}>
                <Text style={tw`text-[10px] font-bold text-neutral-500 uppercase tracking-wider`}>LIVE FRANCHISES</Text>
                {companionDramas.slice(0, 3).map((drama) => (
                  <TouchableOpacity
                    key={drama.id}
                    onPress={() => handleLaunchDrama(drama.id)}
                    style={tw`flex-row gap-3 bg-neutral-950 p-3 rounded-xl border border-neutral-800`}
                  >
                    <View style={tw`w-10 h-14 bg-black rounded-lg overflow-hidden shrink-0`}>
                      <AndroidFrame>
                        <View style={tw`w-full h-full bg-red-600`} />
                      </AndroidFrame>
                    </View>
                    <View style={tw`flex-1 justify-center`}>
                      <Text style={tw`text-xs font-bold text-white`} numberOfLines={1}>{drama.seriesName}</Text>
                      <Text style={tw`text-[9px] text-neutral-400 mt-0.5`} numberOfLines={1}>{drama.title} • Ep. {drama.episodeNumber}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={tw`flex-row justify-between items-center pt-4 border-t border-neutral-850`}>
              <Text style={tw`text-[9px] text-neutral-500 font-bold uppercase`}>© 2026 Story Rush</Text>
              <View style={tw`flex-row items-center gap-1.5`}>
                <View style={tw`w-1.5 h-1.5 bg-green-500 rounded-full`} />
                <Text style={tw`text-[8px] font-mono text-neutral-500`}>SYNC STATUS: ACTIVE</Text>
              </View>
            </View>
          </View>
        )}
      </View>
    );
  }

  // Full Screen layout for native Android / iOS devices
  return (
    <View style={tw`flex-1 bg-black`}>
      {renderMobileContent()}
    </View>
  );
}
