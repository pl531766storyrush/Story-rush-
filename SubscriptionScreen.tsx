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
  Modal, 
  Alert,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { Sparkles, CheckCircle2, ShieldCheck, Zap, X, CreditCard, Award } from 'lucide-react-native';
import tw from 'twrnc';

interface SubscriptionScreenProps {
  onSuccess: () => void;
}

export default function SubscriptionScreen({ onSuccess }: SubscriptionScreenProps) {
  const [selectedPlan, setSelectedPlan] = useState<'weekly' | 'monthly'>('monthly');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cvv, setCvv] = useState('');
  const [isPremium, setIsPremium] = useState(false);

  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;
    const fetchUser = async () => {
      try {
        const userSnap = await getDoc(doc(db, 'users', currentUser.uid));
        if (userSnap.exists()) {
          setIsPremium(userSnap.data().isPremium || false);
        }
      } catch (err) {
        // Handle error silently
      }
    };
    fetchUser();
  }, [currentUser]);

  const handleSubscribe = () => {
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async () => {
    if (!currentUser) return;
    if (!cardName.trim() || !cardNumber.trim() || !cvv.trim()) {
      Alert.alert('Payment Error', 'Please complete all card details');
      return;
    }

    setLoading(true);
    try {
      // Simulate payment delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const expiresAt = new Date();
      if (selectedPlan === 'weekly') {
        expiresAt.setDate(expiresAt.getDate() + 7);
      } else {
        expiresAt.setDate(expiresAt.getDate() + 30);
      }

      // Persist in Firestore
      await updateDoc(doc(db, 'users', currentUser.uid), {
        isPremium: true,
        premiumExpiresAt: expiresAt.toISOString()
      });

      setIsPremium(true);
      setShowPaymentModal(false);
      Alert.alert('Subscription Activated!', 'You are now a Story Rush VIP!');
      onSuccess();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}`);
    } finally {
      setLoading(false);
    }
  };

  const benefits = [
    'Unlimited Access to All Episodes',
    'No Ads & No Interruptions',
    'Simultaneous Streams on 2 Devices',
    'Early Access to Release Day Episodes',
    'Stunning HD Cinema Quality (1080p)',
    'Exclusive VIP Profile Emblem'
  ];

  return (
    <ScrollView style={tw`flex-grow bg-neutral-950 px-4 pt-6`}>
      <View style={tw`items-center mb-6`}>
        <View style={tw`w-12 h-12 bg-amber-500 rounded-2xl items-center justify-center mb-3 shadow border border-amber-400/25`}>
          <Zap size={24} color="#ffffff" fill="#ffffff" />
        </View>
        <Text style={tw`text-xl font-black text-white tracking-wide uppercase`}>
          STORY<Text style={tw`text-red-500`}>RUSH</Text> VIP
        </Text>
        <Text style={tw`text-[10px] text-neutral-400 mt-1 max-w-[240px] text-center leading-relaxed`}>
          Unlimited dramatic twists. No token lockouts. Ever.
        </Text>
      </View>

      {/* Premium Badge active status banner */}
      {isPremium ? (
        <View style={tw`bg-emerald-950/25 border border-emerald-500/30 p-5 rounded-2xl items-center mb-6`}>
          <ShieldCheck size={40} color="#10b981" style={tw`mb-2`} />
          <Text style={tw`text-sm font-bold text-white text-center`}>Your Premium is Active!</Text>
          <Text style={tw`text-[10px] text-neutral-400 mt-1 text-center leading-relaxed`}>
            You have unrestricted VIP access to all short dramas, series, and features.
          </Text>
        </View>
      ) : (
        <View style={tw`gap-4`}>
          {/* Package Choices */}
          <View style={tw`flex-row gap-3`}>
            {/* Weekly Option */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setSelectedPlan('weekly')}
              style={tw`flex-1 p-4 rounded-2xl border ${
                selectedPlan === 'weekly' ? 'bg-neutral-900 border-red-600' : 'bg-neutral-900/45 border-neutral-800'
              }`}
            >
              <View style={tw`flex-row justify-between items-center mb-2`}>
                <Text style={tw`text-[10px] uppercase font-black tracking-wider text-neutral-400`}>Weekly Pass</Text>
                <View style={tw`w-3.5 h-3.5 rounded-full border items-center justify-center ${
                  selectedPlan === 'weekly' ? 'border-red-600 bg-red-600' : 'border-neutral-700'
                }`}>
                  {selectedPlan === 'weekly' && <View style={tw`w-1.5 h-1.5 bg-white rounded-full`} />}
                </View>
              </View>
              <Text style={tw`text-lg font-black text-white`}>$2.99</Text>
              <Text style={tw`text-[9px] text-neutral-500`}>Billed weekly</Text>
            </TouchableOpacity>

            {/* Monthly Option */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setSelectedPlan('monthly')}
              style={tw`flex-1 p-4 rounded-2xl border relative ${
                selectedPlan === 'monthly' ? 'bg-neutral-900 border-red-600' : 'bg-neutral-900/45 border-neutral-800'
              }`}
            >
              <View style={tw`absolute -top-2.5 right-3 bg-red-600 px-2 py-0.5 rounded-full shadow`}>
                <Text style={tw`text-white text-[8px] uppercase font-black`}>SAVE 40%</Text>
              </View>
              <View style={tw`flex-row justify-between items-center mb-2`}>
                <Text style={tw`text-[10px] uppercase font-black tracking-wider text-neutral-400`}>Monthly VIP</Text>
                <View style={tw`w-3.5 h-3.5 rounded-full border items-center justify-center ${
                  selectedPlan === 'monthly' ? 'border-red-600 bg-red-600' : 'border-neutral-700'
                }`}>
                  {selectedPlan === 'monthly' && <View style={tw`w-1.5 h-1.5 bg-white rounded-full`} />}
                </View>
              </View>
              <Text style={tw`text-lg font-black text-white`}>$6.99</Text>
              <Text style={tw`text-[9px] text-neutral-500`}>Billed monthly</Text>
            </TouchableOpacity>
          </View>

          {/* Benefits List */}
          <View style={tw`bg-neutral-900/35 border border-neutral-800/40 p-4 rounded-2xl gap-2.5`}>
            <Text style={tw`text-[11px] font-bold text-neutral-300 uppercase tracking-wider mb-1`}>VIP Features Included:</Text>
            {benefits.map((benefit, i) => (
              <View key={i} style={tw`flex-row items-center gap-2.5`}>
                <CheckCircle2 size={14} color="#ef4444" style={tw`shrink-0`} />
                <Text style={tw`text-[10px] text-neutral-400 flex-1`}>{benefit}</Text>
              </View>
            ))}
          </View>

          {/* Subscription Trigger Action button */}
          <TouchableOpacity
            onPress={handleSubscribe}
            style={tw`w-full bg-red-600 py-3.5 rounded-xl mt-3 flex-row items-center justify-center gap-2 shadow-lg`}
          >
            <Sparkles size={16} color="#ffffff" fill="#ffffff" />
            <Text style={tw`text-white font-extrabold text-xs uppercase tracking-widest`}>Unlock Premium Now</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Trust terms */}
      <Text style={tw`text-center text-[9px] text-neutral-500 leading-relaxed px-2 mt-6 pb-12`}>
        Subscriptions will renew automatically at the price chosen. Cancel anytime under Google Play Account settings with a simple tap.
      </Text>

      {/* Premium Payment Drawer Modal */}
      <Modal
        visible={showPaymentModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={tw`flex-1 justify-end bg-black/60`}
        >
          <View style={tw`bg-neutral-900 rounded-t-[32px] p-6 border-t border-neutral-800`}>
            <View style={tw`flex-row items-center justify-between mb-5`}>
              <View style={tw`flex-row items-center gap-2`}>
                <CreditCard size={18} color="#ef4444" />
                <Text style={tw`text-xs font-black text-white uppercase tracking-wider ml-1.5`}>Secure Payment</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowPaymentModal(false)}
                style={tw`w-7 h-7 rounded-full bg-neutral-950 items-center justify-center`}
              >
                <X size={16} color="#a3a3a3" />
              </TouchableOpacity>
            </View>

            {/* Form details */}
            <View style={tw`gap-4`}>
              <View style={tw`bg-neutral-950 p-3.5 rounded-xl border border-neutral-850 flex-row justify-between items-center`}>
                <View>
                  <Text style={tw`text-[10px] text-neutral-400 uppercase font-black`}>Plan Selected</Text>
                  <Text style={tw`text-xs font-bold text-white uppercase`}>{selectedPlan} VIP Package</Text>
                </View>
                <Text style={tw`text-sm font-black text-red-500`}>
                  {selectedPlan === 'weekly' ? '$2.99' : '$6.99'}
                </Text>
              </View>

              <View style={tw`gap-3`}>
                <View>
                  <Text style={tw`text-[9px] text-neutral-400 font-bold uppercase mb-1`}>Cardholder Name</Text>
                  <TextInput
                    placeholder="John Doe"
                    placeholderTextColor="#737373"
                    value={cardName}
                    onChangeText={setCardName}
                    style={tw`w-full bg-neutral-950 border border-neutral-800 text-xs text-white px-3 py-2.5 rounded-xl`}
                  />
                </View>

                <View>
                  <Text style={tw`text-[9px] text-neutral-400 font-bold uppercase mb-1`}>Card Number</Text>
                  <TextInput
                    placeholder="4111 2222 3333 4444"
                    placeholderTextColor="#737373"
                    keyboardType="numeric"
                    maxLength={19}
                    value={cardNumber}
                    onChangeText={setCardNumber}
                    style={tw`w-full bg-neutral-950 border border-neutral-800 text-xs text-white px-3 py-2.5 rounded-xl`}
                  />
                </View>

                <View style={tw`flex-row gap-3`}>
                  <View style={tw`flex-1`}>
                    <Text style={tw`text-[9px] text-neutral-400 font-bold uppercase mb-1`}>Expiry Date</Text>
                    <TextInput
                      placeholder="MM / YY"
                      placeholderTextColor="#737373"
                      maxLength={5}
                      style={tw`w-full bg-neutral-950 border border-neutral-800 text-xs text-white px-3 py-2.5 rounded-xl`}
                    />
                  </View>
                  <View style={tw`flex-1`}>
                    <Text style={tw`text-[9px] text-neutral-400 font-bold uppercase mb-1`}>CVV / Security Code</Text>
                    <TextInput
                      placeholder="•••"
                      placeholderTextColor="#737373"
                      secureTextEntry
                      keyboardType="numeric"
                      maxLength={3}
                      value={cvv}
                      onChangeText={setCvv}
                      style={tw`w-full bg-neutral-950 border border-neutral-800 text-xs text-white px-3 py-2.5 rounded-xl text-center`}
                    />
                  </View>
                </View>
              </View>

              <TouchableOpacity
                onPress={handlePaymentSubmit}
                disabled={loading}
                style={tw`w-full bg-red-600 py-3.5 rounded-xl items-center justify-center shadow-lg mt-4`}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={tw`text-white text-xs font-bold uppercase tracking-widest`}>Activate Access</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}
