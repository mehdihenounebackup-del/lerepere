import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, Animated, Easing, Alert, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, StatusBar, Linking, Modal, AppState, Appearance, Pressable, Image, Switch, BackHandler, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as Font from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as Google from 'expo-auth-session/providers/google';

WebBrowser.maybeCompleteAuthSession();
try { SplashScreen.preventAutoHideAsync().catch(() => {}); } catch (e) {}
const isGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
// Les notifications sont chargées à la demande : Expo Go (Android) ne les supporte plus, l'APK oui.
let Notifications = null;
if (!(isGo && Platform.OS === 'android')) {
  try {
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowAlert: true, shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
  } catch (e) { Notifications = null; }
}
const LOGO = require('./assets/logo.png');

/* ---------- Thème ---------- */
const LIGHT = { ink: '#10243B', deep: '#10243B', heroA: '#10243B', heroB: '#1F6C80', lagon: '#1F7A8C', lagonHi: '#2C97AB', soft: '#E3F1F4', mist: '#F3F6F9', white: '#FFFFFF', card: '#FFFFFF', beacon: '#F2B134', text: '#1B2B3A', mute: '#6B7C8C', line: '#E1E8EE', ok: '#2E9D6B', bad: '#C8453B', sosbg: '#FFF4F3', shadow: '#10243B' };
const DARK = { ink: '#F1F5F9', deep: '#08111A', heroA: '#12303F', heroB: '#1B6275', lagon: '#3AA8BD', lagonHi: '#5CC3D6', soft: '#173845', mist: '#0C1620', white: '#FFFFFF', card: '#15242F', beacon: '#F2B134', text: '#E3EAF0', mute: '#8DA2B5', line: '#25384A', ok: '#46C28B', bad: '#E5645A', sosbg: '#2A1517', shadow: '#000000' };
const C = { ...LIGHT };

/* ---------- Données ---------- */
const AICON = { Cigarette: 'flame-outline', Cannabis: 'leaf-outline', Paris: 'cash-outline', Autre: 'ellipsis-horizontal-circle-outline' };
const ADDICTIONS = ['Cigarette', 'Cannabis', 'Paris', 'Autre'];
const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365];
const PWD_RULES = [[/.{8,}/, '8 caractères minimum'], [/[A-Z]/, 'Une majuscule'], [/\d/, 'Un chiffre'], [/[^A-Za-z0-9]/, 'Un caractère spécial']];
const SLIDES = [
  { icon: 'compass-outline', title: 'Un repère pour avancer', text: 'Repère t’accompagne chaque jour pour arrêter n’importe quelle addiction, à ton rythme.' },
  { icon: 'leaf-outline', title: 'Des outils face à l’envie', text: 'Respiration, ancrage, relaxation : 7 techniques simples à utiliser dès que l’envie monte.' },
  { icon: 'wallet-outline', title: 'Compte tes jours et tes économies', text: 'Valide chaque jour, suis ta série, vois l’argent que tu gardes et reçois des messages qui te motivent.' },
];
const MSG = {
  Cigarette: ['Chaque jour sans cigarette, tes poumons se réparent.', 'L’envie dure 3 minutes. Respire, elle va passer.', 'Tu économises de l’argent et tu gagnes du souffle.', 'Ton souffle, ton goût et ton odorat reviennent peu à peu.'],
  Cannabis: ['Ta mémoire et ta motivation reviennent jour après jour.', 'Une envie n’est qu’une vague : laisse-la passer.', 'Ton sommeil s’améliore chaque nuit sans cannabis.', 'Tu reprends le contrôle de ton énergie et de tes projets.'],
  Paris: ['Chaque pari évité est de l’argent qui reste à toi.', 'Le jeu ne rend jamais ce qu’il prend. Tu l’as compris.', 'Bloque l’accès aux sites : tu protèges ton avenir.', 'Chaque mise évitée est une victoire pour ta famille et toi.'],
  Autre: ['Tu es plus fort que ton envie.', 'Un jour à la fois : c’est comme ça qu’on gagne.', 'Fier de toi pour chaque effort d’aujourd’hui.'],
};
const GENERIC = [
  'Respire un grand coup : cette envie va passer.', 'Tu es en train de te construire une vie meilleure.', 'Un petit pas maintenant vaut mieux qu’un grand regret demain.',
  'Bois un verre d’eau et change d’air 2 minutes.', 'Tu as déjà tenu jusqu’ici, tu peux tenir encore.', 'Pense à la personne que tu veux devenir.',
  'Tu n’es pas seul(e) : ton assistant est là si tu en as besoin.', 'Une envie dure quelques minutes. Ta liberté dure toute la vie.', 'Chaque minute gagnée compte.',
  'Tu mérites une vie libre et sereine.', 'Étire-toi, marche un peu, ça fait redescendre l’envie.', 'Ne lâche rien : le plus dur est derrière toi.',
];
const FREQ = [['20', '20 min'], ['60', '1 heure'], ['3', '3 / jour'], ['0', 'Aucun']];
const PROCS = [
  { id: 1, icon: 'leaf-outline', title: 'Respiration 4-7-8', dur: '3 min', desc: 'Calme le système nerveux en quelques cycles.', breath: [4, 7, 8, 0], steps: ['Assieds-toi le dos droit.', 'Inspire par le nez 4 secondes.', 'Retiens ton souffle 7 secondes.', 'Expire par la bouche 8 secondes.', 'Répète 4 cycles.'] },
  { id: 2, icon: 'heart-outline', title: 'Cohérence cardiaque', dur: '5 min', desc: '5 secondes d’inspiration, 5 d’expiration pour apaiser le cœur.', breath: [5, 0, 5, 0], steps: ['Pose une main sur ton ventre.', 'Inspire 5 secondes en gonflant le ventre.', 'Expire 5 secondes doucement.', 'Continue pendant 5 minutes.'] },
  { id: 3, icon: 'square-outline', title: 'Respiration carrée', dur: '4 min', desc: 'Quatre temps égaux pour retrouver le contrôle.', breath: [4, 4, 4, 4], steps: ['Inspire 4 secondes.', 'Retiens 4 secondes.', 'Expire 4 secondes.', 'Poumons vides 4 secondes, puis recommence.'] },
  { id: 4, icon: 'eye-outline', title: 'Ancrage 5-4-3-2-1', dur: '3 min', desc: 'Ramène ton attention dans le présent avec tes sens.', steps: ['Nomme 5 choses que tu vois.', 'Touche 4 objets et sens leur texture.', 'Écoute 3 sons autour de toi.', 'Repère 2 odeurs.', 'Identifie 1 goût dans ta bouche.'] },
  { id: 5, icon: 'timer-outline', title: 'La règle des 10 minutes', dur: '10 min', desc: 'Retarde l’envie : elle s’affaiblit toute seule.', steps: ['Dis-toi : « J’attends 10 minutes. »', 'Bois un grand verre d’eau.', 'Change de pièce ou sors prendre l’air.', 'Observe l’envie sans la combattre, comme une vague.', 'Après 10 minutes, note si elle a baissé.'] },
  { id: 6, icon: 'body-outline', title: 'Relaxation musculaire', dur: '8 min', desc: 'Contracte puis relâche chaque muscle pour évacuer la tension.', steps: ['Allonge-toi ou assieds-toi confortablement.', 'Serre les poings 5 secondes, relâche.', 'Contracte bras, épaules, visage, 5 secondes chacun.', 'Contracte ventre, jambes, pieds, puis relâche.', 'Respire lentement et savoure la détente.'] },
  { id: 7, icon: 'walk-outline', title: 'Bouger 5 minutes', dur: '5 min', desc: 'L’activité physique réduit l’envie et libère de l’énergie.', steps: ['Marche d’un pas rapide ou fais 20 squats.', 'Étire ta nuque et tes épaules.', 'Bois de l’eau.', 'Écris une raison pour laquelle tu arrêtes.'] },
];

/* ---------- Utilitaires ---------- */
const hash = (s) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s);
const store = { get: async (k, d) => { try { const v = await AsyncStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set: (k, v) => AsyncStorage.setItem(k, JSON.stringify(v)) };
const DAY = 24 * 3600 * 1000;
const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); const p = (n) => String(n).padStart(2, '0'); return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`; };
const fmtDA = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' DA';
const num = (v) => parseFloat(String(v == null ? '' : v).replace(',', '.')) || 0;
const tap = () => { try { Haptics.selectionAsync().catch(() => {}); } catch (e) {} };
const buzz = (t) => { try { Haptics.notificationAsync(t || Haptics.NotificationFeedbackType.Success).catch(() => {}); } catch (e) {} };
const normContact = (c) => (typeof c === 'string' ? { name: '', phone: c } : c && c.phone ? c : { name: '', phone: '' });
const DEFAULT_PREFS = { daily: 0, cigs: 0, pack: 0, goalName: '', goalAmount: 0, freq: '20', quiet: true, savingsSeen: false };
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/* ---------- Notifications motivantes ---------- */
let planId = 0;
function buildPool(user, streak, daily) {
  const pool = [...(MSG[user.type] || MSG.Autre), ...GENERIC];
  if (streak > 0) pool.push(`${streak} ${streak > 1 ? 'jours' : 'jour'} de série. Tiens bon, ${user.prenom} !`);
  if (daily > 0 && streak > 0) pool.push(`Tu as déjà gardé ${fmtDA(streak * daily)}. Cet argent reste à toi !`);
  if (daily > 0) pool.push(`Chaque jour, ce sont ${fmtDA(daily)} qui restent dans ta poche.`);
  return pool;
}
async function planReminders({ user, streak, daily, freq, quiet }) {
  if (!Notifications || !user) return;
  const my = ++planId;
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('motivation', { name: 'Motivation', importance: Notifications.AndroidImportance.HIGH });
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (freq === '0') return;
    const pool = shuffle(buildPool(user, streak, daily));
    const T = Notifications.SchedulableTriggerInputTypes;
    if (freq === '3') {
      for (const [i, h] of [9, 14, 20].entries()) {
        if (my !== planId) return;
        await Notifications.scheduleNotificationAsync({ content: { title: 'Repère', body: pool[i % pool.length] }, trigger: { type: T.DAILY, hour: h, minute: 0, channelId: 'motivation' } });
      }
      return;
    }
    const step = (freq === '60' ? 60 : 20) * 60000;
    const max = freq === '60' ? 48 : 110;
    const start = Date.now();
    let t = start + step, n = 0, i = 0;
    while (n < max && t < start + 72 * 3600000) {
      if (my !== planId) return;
      const h = new Date(t).getHours();
      if (!(quiet && (h >= 23 || h < 7))) {
        await Notifications.scheduleNotificationAsync({ content: { title: 'Repère', body: pool[i % pool.length] }, trigger: { type: T.DATE, date: new Date(t), channelId: 'motivation' } });
        n++; i++;
      }
      t += step;
    }
  } catch (e) {}
}

/* ---------- Composants de base ---------- */
const Press = ({ onPress, style, wrap, children, disabled, scale = 0.96, haptic = true }) => {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x) => Animated.spring(v, { toValue: x, useNativeDriver: true, speed: 40, bounciness: 5 }).start();
  return (
    <Pressable disabled={disabled} style={wrap} onPressIn={() => to(scale)} onPressOut={() => to(1)} onPress={() => { if (haptic) tap(); onPress && onPress(); }}>
      <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
};
const FadeIn = ({ delay = 0, y = 16, children, style }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 450, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) }] }]}>{children}</Animated.View>;
};
const Screen = ({ bg, light, children, style }) => (
  <View style={{ flex: 1, backgroundColor: bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0 }}>
    <StatusBar translucent backgroundColor="transparent" barStyle={light ? 'light-content' : 'dark-content'} />
    <SafeAreaView style={[s.fill, style]}>{children}</SafeAreaView>
  </View>
);
const Btn = ({ label, onPress, kind = 'primary', disabled, style, icon }) => {
  const grad = kind === 'beacon' ? ['#F8CB66', C.beacon] : kind === 'danger' ? ['#EA7268', C.bad] : [C.lagonHi, C.lagon];
  const fg = kind === 'ghost' ? C.lagon : kind === 'beacon' ? '#10243B' : '#fff';
  const inner = (<>
    {!!icon && <Ionicons name={icon} size={20} color={fg} style={{ marginRight: 8 }} />}
    <Text style={[s.btnTxt, { color: fg }]}>{label}</Text>
  </>);
  return (
    <Press disabled={disabled} onPress={onPress} wrap={style} style={disabled && { opacity: 0.45 }}>
      {kind === 'ghost'
        ? <View style={[s.btn, s.btnGhost]}>{inner}</View>
        : <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.btn, kind === 'beacon' && s.btnGlow]}>{inner}</LinearGradient>}
    </Press>
  );
};
const Field = ({ label, icon, secureTextEntry, ...p }) => {
  const [hide, setHide] = useState(!!secureTextEntry);
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.inputWrap, focus && { borderColor: C.lagon, backgroundColor: C.card }]}>
        {!!icon && <Ionicons name={icon} size={19} color={focus ? C.lagon : C.mute} style={{ marginRight: 10 }} />}
        <TextInput placeholderTextColor={C.mute} style={s.inputIn} autoCapitalize="none" secureTextEntry={hide} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} {...p} />
        {!!secureTextEntry && <Pressable onPress={() => setHide(!hide)} hitSlop={10}><Ionicons name={hide ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.mute} /></Pressable>}
      </View>
    </View>
  );
};
const Seg = ({ items, value, onPick }) => (
  <View style={s.seg}>{items.map(([k, ic, l]) => (
    <Pressable key={k} style={[s.segBtn, value === k && s.segOn]} onPress={() => { tap(); onPick(k); }}>
      {!!ic && <Ionicons name={ic} size={16} color={value === k ? '#fff' : C.mute} style={{ marginRight: 5 }} />}<Text style={{ color: value === k ? '#fff' : C.mute, fontWeight: '700', fontSize: 13 }}>{l}</Text>
    </Pressable>))}</View>
);
const Avatar = ({ uri, name, size = 44, badge, onPress }) => {
  const inner = (
    <View style={{ width: size, height: size }}>
      {uri
        ? <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.soft }} />
        : <LinearGradient colors={[C.lagonHi, C.lagon]} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.4 }}>{(name || '?')[0]?.toUpperCase()}</Text></LinearGradient>}
      {badge && <View style={[s.camBadge, { width: size * 0.32, height: size * 0.32, borderRadius: size * 0.16 }]}><Ionicons name="camera" size={size * 0.18} color="#fff" /></View>}
    </View>
  );
  return onPress ? <Press onPress={onPress} scale={0.94}>{inner}</Press> : inner;
};
const ActionSheet = ({ visible, close, title, actions }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
    <Pressable style={s.sheetBack} onPress={close}>
      <Pressable style={s.sheetBox} onPress={() => {}}>
        <Text style={[s.secT2, { textAlign: 'center', marginBottom: 14 }]}>{title}</Text>
        {actions.map(([ic, l, fn, danger]) => (
          <Press key={l} onPress={() => { close(); setTimeout(fn, 250); }} style={s.sheetRow}>
            <Ionicons name={ic} size={22} color={danger ? C.bad : C.lagon} /><Text style={{ marginLeft: 14, fontSize: 16, fontWeight: '700', color: danger ? C.bad : C.text }}>{l}</Text>
          </Press>
        ))}
        <Btn kind="ghost" label="Annuler" onPress={close} style={{ marginTop: 6 }} />
      </Pressable>
    </Pressable>
  </Modal>
);
const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;
const SectionTitle = ({ icon, children }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
    {!!icon && <View style={s.secIco}><Ionicons name={icon} size={16} color={C.lagon} /></View>}
    <Text style={s.secT2}>{children}</Text>
  </View>
);

/* ---------- Intro ---------- */
function Onboarding({ onDone }) {
  const [i, setI] = useState(0);
  const sl = SLIDES[i], last = i === SLIDES.length - 1;
  return (
    <Screen bg={C.deep} light>
      <LinearGradient colors={['#0B1A2B', '#10243B', '#17475A']} style={StyleSheet.absoluteFill} />
      <View style={s.skipRow}>{!last && <Pressable onPress={onDone} hitSlop={12}><Text style={{ color: '#9FB6C8', fontSize: 15, fontWeight: '600' }}>Passer</Text></Pressable>}</View>
      <FadeIn key={i} style={s.slide}>
        <Image source={LOGO} style={s.logoBig} />
        <View style={s.ring}><Ionicons name={sl.icon} size={54} color={C.beacon} /></View>
        <Text style={s.slideTitle}>{sl.title}</Text>
        <Text style={s.slideTxt}>{sl.text}</Text>
      </FadeIn>
      <View style={{ padding: 24 }}>
        <View style={s.dots}>{SLIDES.map((_, k) => <View key={k} style={[s.dot, k === i && { backgroundColor: C.beacon, width: 28 }]} />)}</View>
        <Btn kind="beacon" label={last ? 'Commencer' : 'Suivant'} icon={last ? 'checkmark' : 'arrow-forward'} onPress={() => (last ? onDone() : setI(i + 1))} />
      </View>
    </Screen>
  );
}

/* ---------- Connexion / inscription ---------- */
const GoogleBtn = ({ onPress, disabled }) => (
  <Press disabled={disabled} onPress={onPress} style={s.google}>
    <Ionicons name="logo-google" size={20} color="#4285F4" style={{ marginRight: 10 }} />
    <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>Continuer avec Google</Text>
  </Press>
);
// Vraie connexion Google (APK / development build)
function GoogleReal({ onProfile }) {
  const [req, res, prompt] = Google.useAuthRequest({ androidClientId: 'VOTRE_ANDROID_CLIENT_ID.apps.googleusercontent.com', webClientId: 'VOTRE_WEB_CLIENT_ID.apps.googleusercontent.com' });
  useEffect(() => {
    (async () => {
      if (res?.type !== 'success') return;
      const r = await fetch('https://www.googleapis.com/userinfo/v2/me', { headers: { Authorization: `Bearer ${res.authentication.accessToken}` } });
      onProfile(await r.json());
    })();
  }, [res]);
  return <GoogleBtn disabled={!req} onPress={() => prompt()} />;
}
// Version démo pour Expo Go : l'utilisateur saisit son adresse Gmail
function GoogleDemo({ onProfile }) {
  const [open, setOpen] = useState(false);
  const [mail, setMail] = useState('');
  const go = () => {
    if (!/^\S+@gmail\.com$/i.test(mail.trim())) return Alert.alert('Gmail invalide', 'Entre une adresse se terminant par @gmail.com.');
    const name = mail.split('@')[0];
    onProfile({ email: mail.trim(), given_name: name.charAt(0).toUpperCase() + name.slice(1), family_name: '' });
  };
  if (!open) return <GoogleBtn onPress={() => setOpen(true)} />;
  return (
    <View>
      <Text style={{ color: C.mute, fontSize: 13, marginBottom: 8 }}>Mode démo Expo Go : entre ton adresse Gmail.</Text>
      <TextInput style={s.input} placeholder="prenom@gmail.com" placeholderTextColor={C.mute} autoCapitalize="none" keyboardType="email-address" value={mail} onChangeText={setMail} />
      <Btn label="Valider avec Gmail" onPress={go} style={{ marginTop: 10 }} />
    </View>
  );
}

function Auth({ onAuth }) {
  const [mode, setMode] = useState('signup');
  const [f, setF] = useState({ nom: '', prenom: '', age: '', addiction: '', autre: '', email: '', pwd: '', pwd2: '' });
  const [google, setGoogle] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const googleProfile = async (g) => {
    const users = await store.get('users', []);
    const found = users.find((u) => u.email === g.email.toLowerCase());
    if (found) return onAuth(found);
    setGoogle(true); setMode('signup');
    setF((x) => ({ ...x, prenom: g.given_name || '', nom: g.family_name || '', email: g.email || '' }));
    Alert.alert('Presque fini', 'Complète ton âge et ton addiction pour terminer.');
  };
  const pwdOk = PWD_RULES.every(([r]) => r.test(f.pwd));
  const signup = async () => {
    const age = parseInt(f.age, 10);
    const add = f.addiction === 'Autre' ? f.autre.trim() : f.addiction;
    if (!f.nom.trim() || !f.prenom.trim()) return Alert.alert('Champs manquants', 'Entre ton nom et ton prénom.');
    if (!(age >= 10 && age <= 120)) return Alert.alert('Âge invalide', 'Entre un âge valide.');
    if (!add) return Alert.alert('Addiction', 'Choisis le type d’addiction.');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return Alert.alert('Email invalide', 'Vérifie ton adresse email.');
    if (!google) {
      if (!pwdOk) return Alert.alert('Mot de passe faible', 'Respecte les 4 critères.');
      if (f.pwd !== f.pwd2) return Alert.alert('Vérification', 'Les mots de passe ne correspondent pas.');
    }
    const users = await store.get('users', []);
    if (users.some((u) => u.email === f.email.toLowerCase()) && !google) return Alert.alert('Compte existant', 'Cet email est déjà utilisé.');
    const user = { nom: f.nom.trim(), prenom: f.prenom.trim(), age, addiction: add, type: f.addiction, email: f.email.toLowerCase(), pwd: google ? null : await hash(f.pwd) };
    await store.set('users', [...users, user]);
    onAuth(user);
  };
  const login = async () => {
    const users = await store.get('users', []);
    const u = users.find((x) => x.email === f.email.toLowerCase());
    if (!u || u.pwd !== (await hash(f.pwd))) return Alert.alert('Connexion impossible', 'Email ou mot de passe incorrect.');
    onAuth(u);
  };

  return (
    <Screen bg={C.deep} light>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <LinearGradient colors={['#0B1A2B', '#10243B', '#17475A']} style={s.authHead}>
            <Image source={LOGO} style={s.logoMid} />
            <Text style={s.authBrand}>Repère</Text>
            <Text style={s.authTag}>{mode === 'signup' ? 'Ton compagnon pour arrêter, un jour à la fois.' : 'Content de te revoir.'}</Text>
          </LinearGradient>
          <View style={[s.sheet, { backgroundColor: C.mist }]}>
            <Text style={s.h1}>{mode === 'signup' ? 'Crée ton compte' : 'Bon retour'}</Text>
            <Text style={s.sub}>{mode === 'signup' ? 'Quelques infos pour personnaliser ton accompagnement.' : 'Connecte-toi pour reprendre ta série.'}</Text>
            {mode === 'signup' && <>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}><Field label="Prénom" icon="person-outline" value={f.prenom} onChangeText={set('prenom')} autoCapitalize="words" /></View>
                <View style={{ flex: 1 }}><Field label="Nom" icon="person-outline" value={f.nom} onChangeText={set('nom')} autoCapitalize="words" /></View>
              </View>
              <Field label="Âge" icon="calendar-outline" value={f.age} onChangeText={set('age')} keyboardType="number-pad" maxLength={3} />
              <Text style={s.label}>Type d’addiction</Text>
              <View style={s.chips}>
                {ADDICTIONS.map((a) => (
                  <Press key={a} onPress={() => set('addiction')(a)} style={[s.chip, f.addiction === a && s.chipOn]} scale={0.94}>
                    <Ionicons name={AICON[a]} size={16} color={f.addiction === a ? '#fff' : C.lagon} /><Text style={[s.chipTxt, f.addiction === a && { color: '#fff' }]}>{a}</Text>
                  </Press>
                ))}
              </View>
              {f.addiction === 'Autre' && <Field label="Précise ton addiction" icon="create-outline" value={f.autre} onChangeText={set('autre')} placeholder="Ex. réseaux sociaux, sucre…" />}
            </>}
            <Field label="Email" icon="mail-outline" value={f.email} onChangeText={set('email')} keyboardType="email-address" editable={!google} />
            {!google && <Field label="Mot de passe" icon="lock-closed-outline" value={f.pwd} onChangeText={set('pwd')} secureTextEntry />}
            {mode === 'signup' && !google && <>
              <View style={{ marginBottom: 14 }}>
                {PWD_RULES.map(([r, t]) => (
                  <View key={t} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 3 }}>
                    <Ionicons name={r.test(f.pwd) ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={r.test(f.pwd) ? C.ok : C.mute} />
                    <Text style={{ color: r.test(f.pwd) ? C.ok : C.mute, fontSize: 13, marginLeft: 6 }}>{t}</Text>
                  </View>
                ))}
              </View>
              <Field label="Vérification du mot de passe" icon="lock-closed-outline" value={f.pwd2} onChangeText={set('pwd2')} secureTextEntry />
              {f.pwd2.length > 0 && <Text style={{ color: f.pwd === f.pwd2 ? C.ok : C.bad, marginTop: -8, marginBottom: 12, fontSize: 13 }}>{f.pwd === f.pwd2 ? 'Les mots de passe correspondent' : 'Les mots de passe sont différents'}</Text>}
            </>}
            <Btn icon={mode === 'signup' ? 'person-add-outline' : 'log-in-outline'} label={mode === 'signup' ? 'Créer mon compte' : 'Se connecter'} onPress={mode === 'signup' ? signup : login} />
            {!google && <>
              <View style={s.or}><View style={s.orLine} /><Text style={{ color: C.mute, marginHorizontal: 10 }}>ou</Text><View style={s.orLine} /></View>
              {isGo ? <GoogleDemo onProfile={googleProfile} /> : <GoogleReal onProfile={googleProfile} />}
            </>}
            <Pressable onPress={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setGoogle(false); }} style={{ marginTop: 22, alignItems: 'center', paddingBottom: 30 }}>
              <Text style={{ color: C.lagon, fontWeight: '700' }}>{mode === 'signup' ? 'J’ai déjà un compte' : 'Je n’ai pas de compte'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

/* ---------- Accueil ---------- */
function useCount(target) {
  const [n, setN] = useState(target);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; setN(target); return; }
    const v = new Animated.Value(n);
    const id = v.addListener(({ value }) => setN(Math.round(value)));
    Animated.timing(v, { toValue: target, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => v.removeListener(id));
    return () => v.removeListener(id);
  }, [target]);
  return n;
}
const AnimBar = ({ pct, color, track, h = 8 }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: pct, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [pct]);
  return <View style={{ height: h, borderRadius: h / 2, backgroundColor: track, alignSelf: 'stretch', overflow: 'hidden' }}><Animated.View style={{ height: h, borderRadius: h / 2, backgroundColor: color, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /></View>;
};
function Flame() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true })])).start(); }, []);
  return <Animated.View style={[s.flameBadge, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }] }]}><Ionicons name="flame" size={24} color={C.beacon} /></Animated.View>;
}

function Home({ user, data, setData, go, prefs, photo, openSavings }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const canCheck = !data.last || now - data.last >= DAY;
  const next = MILESTONES.find((m) => m > data.streak) || data.streak + 1;
  const prev = [...MILESTONES].reverse().find((m) => m <= data.streak) || 0;
  const pct = Math.min(1, (data.streak - prev) / (next - prev));
  const msgs = MSG[user.type] || MSG.Autre;
  const msg = msgs[new Date().getDate() % msgs.length];
  const shown = useCount(data.streak);
  const saved = data.streak * (prefs.daily || 0);
  const goalPct = prefs.goalAmount > 0 ? Math.min(1, saved / prefs.goalAmount) : 0;
  const bump = useRef(new Animated.Value(1)).current;
  const plusOne = () => {
    const n = data.streak + 1;
    setData({ ...data, streak: n, best: Math.max(data.best, n), last: Date.now() });
    buzz();
    Animated.sequence([Animated.timing(bump, { toValue: 1.08, duration: 160, useNativeDriver: true }), Animated.spring(bump, { toValue: 1, useNativeDriver: true, bounciness: 14 })]).start();
    if (MILESTONES.includes(n)) setTimeout(() => Alert.alert('Bravo ' + user.prenom + ' !', `${n} ${n > 1 ? 'jours' : 'jour'} d’affilée. Un nouveau repère est franchi.`), 500);
  };
  const relapse = () => Alert.alert('Tout le monde trébuche', 'Remettre le compteur à 0 ? Ce n’est pas un échec, c’est un nouveau départ.', [
    { text: 'Annuler', style: 'cancel' }, { text: 'Recommencer', style: 'destructive', onPress: () => setData({ ...data, streak: 0, last: null }) }]);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
      <FadeIn style={s.hRow}>
        <View style={{ flex: 1 }}><Text style={s.hello}>Bonjour {user.prenom}</Text><Text style={s.subTight}>Objectif : arrêter {user.addiction.toLowerCase()}</Text></View>
        <Avatar uri={photo} name={user.prenom} size={46} onPress={() => go('me')} />
      </FadeIn>
      <FadeIn delay={80}>
        <Animated.View style={{ transform: [{ scale: bump }] }}>
          <LinearGradient colors={[C.heroA, C.heroB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
            <View style={s.heroGlow} />
            <Flame />
            <Text style={s.heroNum}>{shown}</Text>
            <Text style={s.heroLbl}>{data.streak > 1 ? 'jours consécutifs' : 'jour'}</Text>
            <AnimBar pct={pct} color={C.beacon} track="rgba(255,255,255,0.18)" />
            <Text style={{ color: '#B7CBDA', marginTop: 10, fontSize: 13 }}>Prochain repère : {next} jours  ·  Record : {data.best}</Text>
          </LinearGradient>
        </Animated.View>
      </FadeIn>
      <FadeIn delay={140}>
        <Btn kind="beacon" icon={canCheck ? 'add-circle-outline' : 'time-outline'} label={canCheck ? '+1 jour : je tiens bon' : `Prochain +1 dans ${fmt(data.last + DAY - now)}`} disabled={!canCheck} onPress={plusOne} style={{ marginTop: 16 }} />
      </FadeIn>

      <FadeIn delay={200}>
        <Press onPress={openSavings} style={s.money} scale={0.98}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[s.icoBox, { backgroundColor: 'rgba(46,157,107,0.14)' }]}><Ionicons name="wallet-outline" size={24} color={C.ok} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.moneyLbl}>Argent gardé depuis ton arrêt</Text>
              <Text style={s.moneyNum}>{prefs.daily > 0 ? fmtDA(saved) : '—'}</Text>
            </View>
            <Ionicons name="create-outline" size={20} color={C.mute} />
          </View>
          {prefs.daily > 0 ? (
            <>
              <View style={s.moneyRow}>
                {[['Semaine', prefs.daily * 7], ['Mois', prefs.daily * 30], ['Année', prefs.daily * 365]].map(([l, v]) => (
                  <View key={l} style={s.moneyCell}><Text style={s.moneyCellV}>{fmtDA(v)}</Text><Text style={s.moneyCellL}>{l}</Text></View>
                ))}
              </View>
              {prefs.goalAmount > 0 && <View style={{ marginTop: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={{ color: C.text, fontWeight: '700' }} numberOfLines={1}>Objectif : {prefs.goalName || 'mon projet'}</Text>
                  <Text style={{ color: C.mute, fontWeight: '600' }}>{Math.round(goalPct * 100)} %</Text>
                </View>
                <AnimBar pct={goalPct} color={C.ok} track={C.line} />
                <Text style={{ color: C.mute, fontSize: 12.5, marginTop: 6 }}>{fmtDA(saved)} sur {fmtDA(prefs.goalAmount)}</Text>
              </View>}
            </>
          ) : <Text style={{ color: C.mute, marginTop: 10, lineHeight: 20 }}>Touche pour indiquer ce que tu dépensais chaque jour et voir tes économies grandir.</Text>}
        </Press>
      </FadeIn>

      <FadeIn delay={260}>
        <View style={s.msRow}>{MILESTONES.slice(0, 7).map((m) => (
          <View key={m} style={[s.ms, data.best >= m && { backgroundColor: C.beacon, borderColor: C.beacon }]}>
            <Ionicons name="trophy" size={14} color={data.best >= m ? '#10243B' : C.mute} /><Text style={{ fontSize: 12, fontWeight: '800', color: data.best >= m ? '#10243B' : C.mute }}>{m}j</Text>
          </View>))}</View>
        <View style={s.quote}><Ionicons name="chatbox-ellipses-outline" size={20} color={C.lagon} style={{ marginBottom: 6 }} /><Text style={s.quoteTxt}>{msg}</Text></View>
      </FadeIn>

      <FadeIn delay={320}>
        <Text style={s.secT}>Accès rapide</Text>
        <View style={s.qaRow}>{[['leaf', 'Respirer', 'help', '#2E9D6B'], ['chatbubbles', 'Assistant', 'ai', '#1F7A8C'], ['location', 'Carte', 'map', '#7B61C9']].map(([i, l, k, col]) => (
          <Press key={k} wrap={{ flex: 1 }} style={s.qa} onPress={() => go(k)}>
            <View style={[s.qaIco, { backgroundColor: col + '22' }]}><Ionicons name={i} size={22} color={col} /></View><Text style={s.qaTxt}>{l}</Text>
          </Press>))}</View>
        <Btn icon="alert-circle-outline" label="J’ai une envie, aide-moi" onPress={() => go('help')} />
        <Pressable onPress={relapse} style={{ alignItems: 'center', marginTop: 20, flexDirection: 'row', justifyContent: 'center' }}><Ionicons name="refresh-outline" size={16} color={C.mute} /><Text style={{ color: C.mute, marginLeft: 6, textDecorationLine: 'underline' }}>J’ai craqué</Text></Pressable>
      </FadeIn>
    </ScrollView>
  );
}

/* ---------- Économies ---------- */
function SavingsModal({ visible, close, user, prefs, save }) {
  const [daily, setDaily] = useState('');
  const [cigs, setCigs] = useState('');
  const [pack, setPack] = useState('');
  const [gn, setGn] = useState('');
  const [ga, setGa] = useState('');
  useEffect(() => {
    if (!visible) return;
    setDaily(prefs.daily ? String(prefs.daily) : ''); setCigs(prefs.cigs ? String(prefs.cigs) : ''); setPack(prefs.pack ? String(prefs.pack) : '');
    setGn(prefs.goalName || ''); setGa(prefs.goalAmount ? String(prefs.goalAmount) : '');
  }, [visible]);
  const isCig = user.type === 'Cigarette';
  const calc = isCig ? (num(cigs) * num(pack)) / 20 : num(daily);
  const lbl = user.type === 'Paris' ? 'Mise moyenne par jour (DA)' : 'Dépense par jour (DA)';
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent>
      <Screen bg={C.mist} light={false}>
        <KeyboardAvoidingView style={s.fill} behavior="padding">
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <Pressable onPress={close} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }} hitSlop={10}><Ionicons name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Fermer</Text></Pressable>
            <View style={[s.lockIco, { backgroundColor: C.ok }]}><Ionicons name="wallet" size={30} color="#fff" /></View>
            <Text style={s.h1}>Mes économies</Text>
            <Text style={s.sub}>Dis-nous ce que tu dépensais par jour : on calcule l’argent que tu gardes à chaque jour tenu.</Text>
            {isCig ? <>
              <Field label="Cigarettes fumées par jour" icon="flame-outline" value={cigs} onChangeText={setCigs} keyboardType="decimal-pad" placeholder="Ex. 15" />
              <Field label="Prix d’un paquet de 20 (DA)" icon="pricetag-outline" value={pack} onChangeText={setPack} keyboardType="decimal-pad" placeholder="Ex. 400" />
            </> : <Field label={lbl} icon="cash-outline" value={daily} onChangeText={setDaily} keyboardType="decimal-pad" placeholder="Ex. 1000" />}
            <View style={[s.card, { alignItems: 'center' }]}>
              <Text style={{ color: C.mute }}>Tu gardes par jour</Text>
              <Text style={[s.moneyNum, { fontSize: 30 }]}>{fmtDA(calc)}</Text>
              <Text style={{ color: C.mute, marginTop: 4 }}>soit {fmtDA(calc * 30)} par mois et {fmtDA(calc * 365)} par an</Text>
            </View>
            <Text style={[s.secT2, { marginTop: 6 }]}>Objectif (facultatif)</Text>
            <Field label="Qu’aimerais-tu t’offrir ?" icon="gift-outline" value={gn} onChangeText={setGn} autoCapitalize="sentences" placeholder="Ex. voyage, téléphone, Omra…" />
            <Field label="Montant visé (DA)" icon="flag-outline" value={ga} onChangeText={setGa} keyboardType="decimal-pad" placeholder="Ex. 50000" />
            <Btn icon="checkmark" label="Enregistrer" onPress={() => save({ daily: Math.round(calc * 100) / 100, cigs: num(cigs), pack: num(pack), goalName: gn.trim(), goalAmount: num(ga) })} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Screen>
    </Modal>
  );
}

/* ---------- Aide ---------- */
function Breath({ p }) {
  const sc = useRef(new Animated.Value(0.55)).current;
  const [run, setRun] = useState(false);
  const [label, setLabel] = useState('Prêt ?');
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) { setLabel('Prêt ?'); return; }
    let on = true;
    (async () => {
      while (on) {
        for (const [name, sec, to] of [['Inspirez', p[0], 1], ['Retenez', p[1], 1], ['Expirez', p[2], 0.55], ['Retenez', p[3], 0.55]]) {
          if (!on) return; if (!sec) continue;
          setLabel(name);
          await new Promise((r) => Animated.timing(sc, { toValue: to, duration: sec * 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }).start(() => r()));
        }
        if (on) setN((x) => x + 1);
      }
    })();
    return () => { on = false; sc.stopAnimation(); };
  }, [run]);
  return (
    <View style={{ alignItems: 'center', marginVertical: 18 }}>
      <View style={{ height: 250, width: 250, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[s.orb, { width: 250, height: 250, borderRadius: 125, opacity: 0.18, transform: [{ scale: sc }] }]} />
        <Animated.View style={[s.orb, { transform: [{ scale: sc }] }]} />
        <Text style={s.orbTxt}>{label}</Text>
      </View>
      <Text style={{ color: C.mute, marginBottom: 12 }}>Cycles : {n}</Text>
      <Btn label={run ? 'Arrêter' : 'Démarrer'} icon={run ? 'stop' : 'play'} kind={run ? 'ghost' : 'primary'} onPress={() => { setN(0); setRun(!run); }} style={{ width: 210 }} />
    </View>
  );
}
function Help({ open }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
      <Text style={s.h1}>Face à l’envie</Text>
      <Text style={s.sub}>Choisis une technique et suis le guide.</Text>
      <FadeIn>
        <Press onPress={() => open(PROCS[0])} scale={0.98}>
          <LinearGradient colors={[C.heroA, C.heroB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.helpHero}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.beacon, fontWeight: '800', fontSize: 12, letterSpacing: 1 }}>RECOMMANDÉ MAINTENANT</Text>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 20, marginVertical: 4 }}>Respiration 4-7-8</Text>
              <Text style={{ color: '#B7CBDA', lineHeight: 20 }}>3 minutes pour faire redescendre l’envie.</Text>
            </View>
            <View style={s.playBtn}><Ionicons name="play" size={24} color="#10243B" /></View>
          </LinearGradient>
        </Press>
      </FadeIn>
      {PROCS.map((p, i) => (
        <FadeIn key={p.id} delay={60 + i * 50}>
          <Press style={s.proc} onPress={() => open(p)} scale={0.98}>
            <View style={s.icoBox}><Ionicons name={p.icon} size={24} color={C.lagon} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.procTitle}>{p.title}</Text>
              <Text style={{ color: C.mute, marginTop: 2, lineHeight: 19 }}>{p.desc}</Text>
            </View>
            <View style={s.durPill}><Text style={{ color: C.lagon, fontWeight: '800', fontSize: 12 }}>{p.dur}</Text></View>
          </Press>
        </FadeIn>
      ))}
    </ScrollView>
  );
}
function ProcDetail({ p, back }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
      <Pressable onPress={back} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }} hitSlop={10}><Ionicons name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Retour</Text></Pressable>
      <View style={[s.icoBox, { marginBottom: 12 }]}><Ionicons name={p.icon} size={26} color={C.lagon} /></View><Text style={s.h1}>{p.title}</Text>
      <Text style={s.sub}>{p.desc}</Text>
      {p.breath && <Breath p={p.breath} />}
      {p.steps.map((t, i) => (
        <FadeIn key={i} delay={i * 60}><View style={s.step}><View style={s.stepNum}><Text style={{ color: C.white, fontWeight: '800' }}>{i + 1}</Text></View><Text style={{ flex: 1, color: C.text, fontSize: 16, lineHeight: 23 }}>{t}</Text></View></FadeIn>
      ))}
    </ScrollView>
  );
}

/* ---------- Profil ---------- */
function Profile({ user, data, prefs, setPrefs, contact, saveContact, updateUser, mode, setTheme, lock, setLockTarget, logout, photo, changePhoto, openSavings }) {
  const [cn, setCn] = useState(contact.name || '');
  const [cp, setCp] = useState(contact.phone || '');
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ prenom: user.prenom, nom: user.nom, age: String(user.age), type: user.type, autre: user.type === 'Autre' ? user.addiction : '' });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    const age = parseInt(f.age, 10);
    const add = f.type === 'Autre' ? f.autre.trim() : f.type;
    if (!f.prenom.trim() || !f.nom.trim()) return Alert.alert('Champs manquants', 'Entre ton nom et ton prénom.');
    if (!(age >= 10 && age <= 120)) return Alert.alert('Âge invalide', 'Entre un âge valide.');
    if (!add) return Alert.alert('Addiction', 'Précise ton addiction.');
    updateUser({ ...user, prenom: f.prenom.trim(), nom: f.nom.trim(), age, type: f.type, addiction: add });
    setEdit(false);
  };
  const rows = [['person-outline', 'Nom', user.prenom + ' ' + user.nom], ['calendar-outline', 'Âge', user.age + ' ans'], ['medkit-outline', 'Addiction', user.addiction], ['mail-outline', 'Email', user.email]];
  const hasContact = !!contact.phone;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <FadeIn style={{ alignItems: 'center', marginVertical: 6 }}>
        <Avatar uri={photo} name={user.prenom} size={104} badge onPress={changePhoto} />
        <Text style={[s.h1, { marginTop: 14, marginBottom: 2 }]}>{user.prenom} {user.nom}</Text>
        <Pressable onPress={changePhoto} hitSlop={8}><Text style={{ color: C.lagon, fontWeight: '700' }}>{photo ? 'Changer la photo' : 'Ajouter une photo'}</Text></Pressable>
      </FadeIn>
      <View style={s.statRow}>
        {[['flame', data.streak, 'Série'], ['trophy', data.best, 'Record'], ['wallet', fmtDA(data.streak * (prefs.daily || 0)), 'Économisé']].map(([ic, v, l]) => (
          <View key={l} style={s.stat}><Ionicons name={ic} size={18} color={C.beacon} /><Text style={s.statV} numberOfLines={1} adjustsFontSizeToFit>{v}</Text><Text style={s.statL}>{l}</Text></View>
        ))}
      </View>

      <Card>
        <View style={s.cardHead}><SectionTitle icon="person">Mes informations</SectionTitle>
          <Pressable onPress={() => setEdit(!edit)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }} hitSlop={8}><Ionicons name={edit ? 'close' : 'create-outline'} size={18} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700', marginLeft: 4 }}>{edit ? 'Annuler' : 'Modifier'}</Text></Pressable></View>
        {!edit ? rows.map(([ic, k, v], i) => (
          <View key={k} style={[s.row, i === rows.length - 1 && { borderBottomWidth: 0 }]}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name={ic} size={18} color={C.mute} /><Text style={{ color: C.mute, marginLeft: 10 }}>{k}</Text></View><Text style={{ color: C.text, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 }}>{v}</Text></View>
        )) : <View>
          <Field label="Prénom" icon="person-outline" value={f.prenom} onChangeText={set('prenom')} autoCapitalize="words" />
          <Field label="Nom" icon="person-outline" value={f.nom} onChangeText={set('nom')} autoCapitalize="words" />
          <Field label="Âge" icon="calendar-outline" value={f.age} onChangeText={set('age')} keyboardType="number-pad" maxLength={3} />
          <Text style={s.label}>Type d’addiction</Text>
          <View style={s.chips}>{ADDICTIONS.map((a) => (
            <Press key={a} onPress={() => set('type')(a)} style={[s.chip, f.type === a && s.chipOn]} scale={0.94}>
              <Ionicons name={AICON[a]} size={16} color={f.type === a ? '#fff' : C.lagon} /><Text style={[s.chipTxt, f.type === a && { color: '#fff' }]}>{a}</Text></Press>))}</View>
          {f.type === 'Autre' && <Field label="Précise ton addiction" icon="create-outline" value={f.autre} onChangeText={set('autre')} />}
          <Btn icon="checkmark" label="Enregistrer" onPress={save} />
        </View>}
      </Card>

      <Card>
        <SectionTitle icon="wallet">Mes économies</SectionTitle>
        <Text style={{ color: C.mute, lineHeight: 20, marginBottom: 12 }}>{prefs.daily > 0 ? `Tu gardes ${fmtDA(prefs.daily)} par jour sans ${user.addiction.toLowerCase()}.` : 'Indique ce que tu dépensais par jour pour suivre l’argent que tu gardes.'}</Text>
        <Btn kind="ghost" icon="calculator-outline" label={prefs.daily > 0 ? 'Modifier mes économies' : 'Calculer mes économies'} onPress={openSavings} />
      </Card>

      <Card>
        <SectionTitle icon="people">Contact de confiance</SectionTitle>
        <Text style={{ color: C.mute, lineHeight: 20, marginBottom: 12 }}>Cette personne apparaît dans l’écran SOS : tu peux l’appeler ou lui envoyer un SMS en un geste.</Text>
        <Field label="Nom (ex. maman, Karim)" icon="person-outline" value={cn} onChangeText={setCn} autoCapitalize="words" />
        <Field label="Téléphone" icon="call-outline" value={cp} onChangeText={setCp} keyboardType="phone-pad" placeholder="0555 00 00 00" />
        <Btn kind={hasContact && cp.trim() === contact.phone && cn.trim() === contact.name ? 'ghost' : 'primary'} icon="checkmark-circle-outline" label={hasContact && cp.trim() === contact.phone && cn.trim() === contact.name ? 'Contact enregistré' : 'Enregistrer le contact'} onPress={() => saveContact({ name: cn.trim(), phone: cp.trim() })} />
        {hasContact && <Pressable onPress={() => { setCn(''); setCp(''); saveContact({ name: '', phone: '' }); }} style={{ alignItems: 'center', marginTop: 12 }}><Text style={{ color: C.bad, fontWeight: '600' }}>Supprimer ce contact</Text></Pressable>}
      </Card>

      <Card>
        <SectionTitle icon="notifications">Rappels motivants</SectionTitle>
        <Text style={{ color: C.mute, lineHeight: 20, marginBottom: 12 }}>Un message pour te soutenir à intervalle régulier. Ils tiennent compte de ta série et de tes économies.</Text>
        <Seg items={FREQ.map(([k, l]) => [k, null, l])} value={prefs.freq} onPick={(k) => setPrefs({ freq: k })} />
        {prefs.freq !== '0' && prefs.freq !== '3' && <View style={[s.row, { borderBottomWidth: 0, alignItems: 'center', marginTop: 8 }]}>
          <View style={{ flex: 1, paddingRight: 10 }}><Text style={{ color: C.text, fontWeight: '700' }}>Silence la nuit</Text><Text style={{ color: C.mute, fontSize: 13 }}>Pas de rappel entre 23 h et 7 h</Text></View>
          <Switch value={!!prefs.quiet} onValueChange={(v) => setPrefs({ quiet: v })} trackColor={{ true: C.lagon, false: C.line }} thumbColor="#fff" />
        </View>}
      </Card>

      <Card>
        <SectionTitle icon="color-palette">Apparence</SectionTitle>
        <Seg items={[['light', 'sunny-outline', 'Mode jour'], ['dark', 'moon-outline', 'Mode nuit']]} value={mode} onPick={setTheme} />
      </Card>

      <Card>
        <SectionTitle icon="lock-closed">Sécurité de l’application</SectionTitle>
        <Text style={{ color: C.mute, marginBottom: 12, lineHeight: 20 }}>Protège Repère par un code ou laisse-la ouverte.</Text>
        <Seg items={[['none', 'lock-open-outline', 'Ouverte'], ['pin', 'keypad-outline', 'PIN'], ['pattern', 'grid-outline', 'Schéma']]} value={lock.type} onPick={(k) => k !== lock.type && setLockTarget(k)} />
        {lock.type !== 'none' && <Pressable onPress={() => setLockTarget(lock.type)} style={{ marginTop: 12 }}><Text style={{ color: C.lagon, fontWeight: '700' }}>Changer mon code</Text></Pressable>}
      </Card>
      <Btn kind="ghost" icon="log-out-outline" label="Se déconnecter" onPress={logout} style={{ marginTop: 6 }} />
    </ScrollView>
  );
}

/* ---------- SOS (Algérie) ---------- */
const NUMBERS = [['Protection civile / ambulance', '14', 'medkit'], ['Police secours', '17', 'shield'], ['Gendarmerie nationale', '1055', 'shield-checkmark'], ['SAMU', '115', 'medical'], ['Police – numéro vert', '1548', 'call']];
const call = (n) => Linking.openURL('tel:' + n.replace(/\s/g, '')).catch(() => Alert.alert('Appel impossible', 'Compose le ' + n + ' manuellement.'));
const sms = (n, who) => Linking.openURL('sms:' + n.replace(/\s/g, '') + '?body=' + encodeURIComponent('Salut' + (who ? ' ' + who : '') + ', j’ai besoin de toi maintenant. Peux-tu m’appeler s’il te plaît ?')).catch(() => Alert.alert('SMS impossible', 'Envoie-lui un message manuellement.'));
function SOS({ visible, close, contact, goProfile }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (!visible) return; const l = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: true })); l.start(); return () => l.stop(); }, [visible]);
  const has = !!contact.phone;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent>
      <Screen bg={C.sosbg} light={false}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
          <Pressable onPress={close} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }} hitSlop={10}><Ionicons name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Fermer</Text></Pressable>
          <View style={{ width: 64, height: 64, marginBottom: 14, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: C.bad, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2] }) }] }} />
            <View style={s.sosIco}><Ionicons name="warning" size={30} color="#fff" /></View>
          </View>
          <Text style={[s.h1, { color: C.bad }]}>Besoin d’aide urgente ?</Text>
          <Text style={s.sub}>Si ta vie ou celle de quelqu’un d’autre est en danger, appelle maintenant. Tu n’es pas seul(e).</Text>

          <Text style={s.secT}>Ma personne de confiance</Text>
          {has ? (
            <View style={s.trust}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={[s.icoBox, { backgroundColor: C.soft }]}><Ionicons name="heart" size={24} color={C.lagon} /></View>
                <View style={{ flex: 1 }}><Text style={s.procTitle}>{contact.name || 'Contact de confiance'}</Text><Text style={{ color: C.mute, marginTop: 2 }}>{contact.phone}</Text></View>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                <Btn icon="call" label="Appeler" onPress={() => call(contact.phone)} style={{ flex: 1 }} />
                <Btn kind="ghost" icon="chatbubble-ellipses-outline" label="SMS" onPress={() => sms(contact.phone, contact.name)} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <Press onPress={goProfile} style={[s.trust, { borderStyle: 'dashed', alignItems: 'center', flexDirection: 'row' }]}>
              <View style={[s.icoBox, { backgroundColor: C.soft }]}><Ionicons name="person-add" size={22} color={C.lagon} /></View>
              <View style={{ flex: 1 }}><Text style={s.procTitle}>Ajouter un contact de confiance</Text><Text style={{ color: C.mute, marginTop: 2 }}>Un proche à joindre en un geste.</Text></View>
              <Ionicons name="chevron-forward" size={20} color={C.mute} />
            </Press>
          )}

          <Text style={[s.secT, { marginTop: 22 }]}>Numéros d’urgence en Algérie</Text>
          {NUMBERS.map(([l, n, ic]) => (
            <Press key={n} style={s.callRow} onPress={() => call(n)} scale={0.98}>
              <Ionicons name={ic} size={22} color="#fff" /><Text style={s.callLbl}>{l}</Text><Text style={s.callNum}>{n}</Text>
            </Press>
          ))}
          <Text style={{ color: C.mute, marginTop: 18, lineHeight: 20 }}>Cette application ne remplace pas un professionnel de santé. Appelle toujours les secours en cas de danger immédiat.</Text>
        </ScrollView>
      </Screen>
    </Modal>
  );
}

/* ---------- Carte ---------- */
const openMap = (q) => Linking.openURL('geo:0,0?q=' + encodeURIComponent(q)).catch(() => Linking.openURL('https://www.google.com/maps/search/' + encodeURIComponent(q)));
const PLACES = [
  ['medkit-outline', 'Centres d’addictologie', 'Consultations et suivi spécialisé près de toi.', 'centre addictologie', '#1F7A8C'],
  ['business-outline', 'Hôpitaux et urgences', 'Les urgences les plus proches.', 'hôpital urgences', '#C8453B'],
  ['bed-outline', 'Centres de désintoxication', 'Sevrage accompagné par des professionnels.', 'centre de désintoxication', '#7B61C9'],
  ['people-outline', 'Groupes d’entraide', 'Rencontre d’autres personnes qui arrêtent.', 'groupe de soutien addiction', '#2E9D6B'],
  ['medical-outline', 'Pharmacies de garde', 'Substituts et conseils pharmaceutiques.', 'pharmacie de garde', '#E08A1E'],
];
function MapTab() {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
      <Text style={s.h1}>Trouver de l’aide</Text>
      <Text style={s.sub}>Ouvre Google Maps avec la recherche déjà faite autour de ta position.</Text>
      {PLACES.map(([ic, t, d, q, col], i) => (
        <FadeIn key={t} delay={i * 60}>
          <Press style={s.proc} onPress={() => openMap(q)} scale={0.98}>
            <View style={[s.icoBox, { backgroundColor: col + '1F' }]}><Ionicons name={ic} size={24} color={col} /></View>
            <View style={{ flex: 1 }}><Text style={s.procTitle}>{t}</Text><Text style={{ color: C.mute, marginTop: 2, lineHeight: 19 }}>{d}</Text></View>
            <Ionicons name="navigate-circle-outline" size={26} color={C.lagon} />
          </Press>
        </FadeIn>
      ))}
    </ScrollView>
  );
}

/* ---------- Assistant IA ---------- */
// Colle ici l'URL de ton Worker Cloudflare (voir worker.js). Vide = réponses locales de secours.
const AI_URL = '';
const CRISIS = /suicid|me tuer|mourir|en finir|me faire du mal|plus envie de vivre/i;
const CHIPS = ['J’ai une envie', 'Je suis stressé(e)', 'J’ai craqué', 'Un conseil'];
function localReply(t, u) {
  const list = MSG[u.type] || MSG.Autre;
  if (/rechute|craqu|recommenc/i.test(t)) return 'Une rechute n’efface pas tes efforts. Remets ton compteur à zéro si tu le souhaites et repars : chaque jour compte. Qu’est-ce qui a déclenché l’envie ?';
  if (/envie|craving|fumer|joint|parier|pari|joue/i.test(t)) return 'Une envie monte puis redescend en quelques minutes. Essaie la respiration 4-7-8 dans l’onglet Aide, bois un verre d’eau, puis attends 10 minutes avant de décider. ' + list[0];
  if (/triste|stress|anx|angoiss|seul|nerv|colère/i.test(t)) return 'Merci de me le dire. Ces émotions sont souvent un déclencheur. Prends 5 minutes pour la cohérence cardiaque (onglet Aide), puis parle à une personne de confiance. Je reste avec toi.';
  if (/conseil/i.test(t)) return 'Voici un conseil simple : repère ton moment le plus risqué de la journée et prépare une alternative (eau, marche, appel à un proche). ' + list[1];
  if (/merci/i.test(t)) return 'Avec plaisir, ' + u.prenom + '. Tu fais du bon travail. ' + list[1];
  return list[2] + ' Raconte-moi comment se passe ta journée ou ce qui rend les choses difficiles.';
}
function Typing() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const l = Animated.loop(Animated.timing(v, { toValue: 3, duration: 1200, useNativeDriver: true })); l.start(); return () => l.stop(); }, []);
  return <View style={[s.bub, s.bubAi, { flexDirection: 'row', paddingVertical: 16 }]}>{[0, 1, 2].map((i) => <Animated.View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.mute, marginHorizontal: 3, opacity: v.interpolate({ inputRange: [i, i + 0.5, i + 1], outputRange: [0.3, 1, 0.3], extrapolate: 'clamp' }) }} />)}</View>;
}
function Assistant({ user, openSos }) {
  const [msgs, setMsgs] = useState([{ r: 'ai', t: 'Bonjour ' + user.prenom + ', je suis ton assistant Repère. Comment te sens-tu aujourd’hui ?' }]);
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const send = async (override) => {
    const t = (typeof override === 'string' ? override : txt).trim();
    if (!t || busy) return;
    const next = [...msgs, { r: 'me', t }];
    setMsgs(next); setTxt(''); setBusy(true);
    if (CRISIS.test(t)) {
      setMsgs([...next, { r: 'ai', sos: true, t: 'Je suis inquiet pour toi et ce que tu ressens compte beaucoup. Ne reste pas seul(e) : appelle les secours ou une personne proche maintenant.' }]);
      return setBusy(false);
    }
    let out = '';
    if (AI_URL) {
      try {
        const r = await fetch(AI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ addiction: user.addiction, prenom: user.prenom, messages: next.slice(1).slice(-10).map((m) => ({ role: m.r === 'me' ? 'user' : 'assistant', content: m.t })) }) });
        out = (await r.json()).reply;
      } catch (e) {}
    } else await new Promise((r) => setTimeout(r, 700));
    setMsgs([...next, { r: 'ai', t: out || localReply(t, user) }]);
    setBusy(false);
  };
  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <View style={s.chatHead}>
        <LinearGradient colors={[C.lagonHi, C.lagon]} style={s.botAva}><Ionicons name="sparkles" size={20} color="#fff" /></LinearGradient>
        <View style={{ marginLeft: 12 }}><Text style={{ color: C.ink, fontWeight: '800', fontSize: 16 }}>Assistant Repère</Text><View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.ok, marginRight: 5 }} /><Text style={{ color: C.mute, fontSize: 12.5 }}>Toujours là pour t’écouter</Text></View></View>
      </View>
      <ScrollView ref={ref} contentContainerStyle={{ padding: 16, paddingBottom: 8 }} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: true })} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {msgs.map((m, i) => (
          <View key={i} style={[s.bub, m.r === 'me' ? s.bubMe : s.bubAi]}>
            <Text style={{ color: m.r === 'me' ? '#fff' : C.text, fontSize: 15.5, lineHeight: 22 }}>{m.t}</Text>
            {m.sos && <Btn kind="danger" label="Ouvrir SOS" icon="warning" onPress={openSos} style={{ marginTop: 10 }} />}
          </View>
        ))}
        {busy && <Typing />}
      </ScrollView>
      {msgs.length < 3 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8 }} keyboardShouldPersistTaps="handled">
        {CHIPS.map((c) => <Press key={c} onPress={() => send(c)} style={[s.chip, { marginRight: 8 }]} scale={0.95}><Text style={s.chipTxt}>{c}</Text></Press>)}
      </ScrollView>}
      <View style={s.chatBar}>
        <TextInput style={[s.input, { flex: 1, marginRight: 10, maxHeight: 110 }]} value={txt} onChangeText={setTxt} placeholder="Écris ton message…" placeholderTextColor={C.mute} multiline />
        <Press onPress={() => send()} style={s.send} scale={0.9}><Ionicons name="send" size={19} color="#fff" /></Press>
      </View>
    </KeyboardAvoidingView>
  );
}

/* ---------- Verrouillage ---------- */
function LockPad({ mode, onComplete }) {
  const [pin, setPin] = useState('');
  const [seq, setSeq] = useState([]);
  useEffect(() => { if (mode === 'pin' && pin.length === 4) onComplete(pin); }, [pin]);
  if (mode === 'pin') {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={s.dotsRow}>{[0, 1, 2, 3].map((i) => <View key={i} style={[s.pinDot, pin.length > i && { backgroundColor: C.lagon, borderColor: C.lagon }]} />)}</View>
        <View style={s.pad}>{keys.map((k, i) => k === '' ? <View key={i} style={s.key} /> : (
          <Press key={i} style={s.key} scale={0.88} onPress={() => (k === 'del' ? setPin(pin.slice(0, -1)) : pin.length < 4 && setPin(pin + k))}>
            {k === 'del' ? <Ionicons name="backspace-outline" size={26} color={C.text} /> : <Text style={s.keyTxt}>{k}</Text>}
          </Press>))}</View>
      </View>
    );
  }
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={s.grid}>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const n = seq.indexOf(i); return (
        <Press key={i} style={s.cell} scale={0.9} onPress={() => n < 0 && setSeq([...seq, i])}>
          <View style={[s.patDot, n >= 0 && { backgroundColor: C.lagon, borderColor: C.lagon }]}>{n >= 0 && <Text style={{ color: '#fff', fontWeight: '800' }}>{n + 1}</Text>}</View>
        </Press>); })}</View>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
        <Btn kind="ghost" icon="refresh" label="Effacer" onPress={() => setSeq([])} style={{ width: 140 }} />
        <Btn icon="checkmark" label="Valider" disabled={seq.length < 4} onPress={() => onComplete(seq.join(''))} style={{ width: 140 }} />
      </View>
      <Text style={{ color: C.mute, marginTop: 12 }}>Touche au moins 4 points dans l’ordre de ton choix.</Text>
    </View>
  );
}
function Unlock({ lock, onOk, logout }) {
  const [err, setErr] = useState(0);
  const check = async (code) => { if ((await hash('lock:' + code)) === lock.h) { buzz(); onOk(); } else { buzz(Haptics.NotificationFeedbackType.Error); setErr((e) => e + 1); } };
  return (
    <Screen bg={C.mist} light={false} style={{ justifyContent: 'center', padding: 20 }}>
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <Image source={LOGO} style={s.logoMid} />
        <Text style={s.h1}>Repère est verrouillé</Text>
        <Text style={[s.sub, err > 0 && { color: C.bad }]}>{err > 0 ? 'Code incorrect, réessaie.' : lock.type === 'pin' ? 'Entre ton code PIN' : 'Dessine ton schéma'}</Text>
      </View>
      <LockPad key={err} mode={lock.type} onComplete={check} />
      <Pressable onPress={logout} style={{ alignItems: 'center', marginTop: 24 }}><Text style={{ color: C.lagon, fontWeight: '700' }}>Code oublié ? Se déconnecter</Text></Pressable>
    </Screen>
  );
}
function LockSetup({ target, lock, close, save }) {
  const [step, setStep] = useState(lock.type !== 'none' ? 'verify' : 'new');
  const [first, setFirst] = useState(null);
  const [err, setErr] = useState(0);
  const [msg, setMsg] = useState('');
  const mode = step === 'verify' ? lock.type : target;
  const onCode = async (code) => {
    if (step === 'verify') {
      if ((await hash('lock:' + code)) !== lock.h) { setMsg('Code incorrect'); return setErr((e) => e + 1); }
      if (target === 'none') return save({ type: 'none' });
      setMsg(''); return setStep('new');
    }
    if (step === 'new') { setFirst(code); setMsg(''); return setStep('confirm'); }
    if (code !== first) { setMsg('Les codes ne correspondent pas, recommence.'); setErr((e) => e + 1); return setStep('new'); }
    save({ type: target, h: await hash('lock:' + code) });
  };
  const title = step === 'verify' ? 'Entre ton code actuel' : step === 'new' ? (target === 'pin' ? 'Choisis un code PIN à 4 chiffres' : 'Dessine ton nouveau schéma') : 'Confirme ton code';
  return (
    <Modal visible animationType="slide" onRequestClose={close} statusBarTranslucent>
      <Screen bg={C.mist} light={false} style={{ padding: 20 }}>
        <Pressable onPress={close} style={{ flexDirection: 'row', alignItems: 'center' }} hitSlop={10}><Ionicons name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Annuler</Text></Pressable>
        <View style={{ alignItems: 'center', marginVertical: 24 }}>
          <View style={s.lockIco}><Ionicons name="shield-checkmark" size={30} color="#fff" /></View>
          <Text style={s.h1}>Verrouillage</Text>
          <Text style={s.sub}>{title}</Text>
          {!!msg && <Text style={{ color: C.bad, marginBottom: 6 }}>{msg}</Text>}
        </View>
        <LockPad key={step + err} mode={mode} onComplete={onCode} />
      </Screen>
    </Modal>
  );
}

/* ---------- Barre d'onglets ---------- */
const TabItem = ({ active, label, icon, onPress }) => {
  const a = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => { Animated.spring(a, { toValue: active ? 1 : 0, useNativeDriver: true, speed: 18, bounciness: 10 }).start(); }, [active]);
  return (
    <Press wrap={{ flex: 1 }} style={s.tab} onPress={onPress} scale={0.9}>
      <View style={s.tabIcoWrap}>
        <Animated.View style={[s.tabPill, { opacity: a, transform: [{ scaleX: a.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]} />
        <Animated.View style={{ transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -1] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] }}>
          <Ionicons name={active ? icon : icon + '-outline'} size={23} color={active ? C.lagon : C.mute} />
        </Animated.View>
      </View>
      <Text style={{ fontSize: 11.5, marginTop: 3, color: active ? C.lagon : C.mute, fontWeight: active ? '800' : '500' }}>{label}</Text>
    </Press>
  );
};

/* ---------- App ---------- */
function applyTheme(m) { Object.assign(C, m === 'dark' ? DARK : LIGHT); s = makeStyles(); }

export default function App() {
  const [mode, setMode] = useState(() => { const m = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'; applyTheme(m); return m; });
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState('loading');
  const [user, setUser] = useState(null);
  const [data, setDataState] = useState({ streak: 0, best: 0, last: null });
  const [tab, setTab] = useState('home');
  const [proc, setProc] = useState(null);
  const [sos, setSos] = useState(false);
  const [contact, setContact] = useState({ name: '', phone: '' });
  const [prefs, setPrefsState] = useState(DEFAULT_PREFS);
  const [photo, setPhoto] = useState(null);
  const [savingsOpen, setSavingsOpen] = useState(false);
  const [photoSheet, setPhotoSheet] = useState(null);
  const [lock, setLock] = useState({ type: 'none' });
  const [locked, setLocked] = useState(false);
  const [lockTarget, setLockTarget] = useState(null);
  const [kb, setKb] = useState(false);
  const lockRef = useRef(lock);
  lockRef.current = lock;
  const planArgs = useRef(null);

  const setTheme = (m) => { applyTheme(m); store.set('theme', m); setMode(m); };
  const enter = async (u, restore) => {
    const d = await store.get('data:' + u.email, { streak: 0, best: 0, last: null });
    if (d.last && Date.now() - d.last > 2 * DAY) { d.streak = 0; d.last = null; }
    await store.set('session', u.email);
    setContact(normContact(await store.get('contact:' + u.email, '')));
    const p = { ...DEFAULT_PREFS, ...(await store.get('prefs:' + u.email, {})) };
    setPrefsState(p);
    setPhoto(await store.get('photo:' + u.email, null));
    const lk = await store.get('lock:' + u.email, { type: 'none' });
    setLock(lk); setLocked(!!restore && lk.type !== 'none');
    setUser(u); setDataState(d); setTab('home'); setProc(null); setScreen('app');
    if (!p.savingsSeen) setTimeout(() => setSavingsOpen(true), 900);
  };
  const setData = (d) => { setDataState(d); store.set('data:' + user.email, d); };
  const setPrefs = (patch) => setPrefsState((old) => { const n = { ...old, ...patch }; store.set('prefs:' + user.email, n); return n; });
  const updateUser = async (nu) => {
    const users = await store.get('users', []);
    await store.set('users', users.map((x) => (x.email === nu.email ? nu : x)));
    setUser(nu);
    Alert.alert('Enregistré', 'Tes informations ont été mises à jour.');
  };
  const saveContact = (c) => { setContact(c); store.set('contact:' + user.email, c); buzz(); Alert.alert('Enregistré', c.phone ? 'Ton contact de confiance est sauvegardé et visible dans l’écran SOS.' : 'Contact supprimé.'); };
  const saveLock = (l) => { setLock(l); store.set('lock:' + user.email, l); setLockTarget(null); };
  const saveSavings = (v) => { setPrefs({ ...v, savingsSeen: true }); setSavingsOpen(false); buzz(); };
  const closeSavings = () => { if (!prefs.savingsSeen) setPrefs({ savingsSeen: true }); setSavingsOpen(false); };
  const logout = async () => { await store.set('session', null); planId++; try { await Notifications?.cancelAllScheduledNotificationsAsync(); } catch (e) {} setLocked(false); setScreen('auth'); };

  const changePhoto = () => {
    const pick = async (from) => {
      try {
        const perm = from === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) return Alert.alert('Autorisation refusée', 'Autorise l’accès dans les réglages du téléphone pour ajouter une photo.');
        const opts = { mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.6 };
        const r = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
        if (r.canceled || !r.assets?.length) return;
        const dest = FileSystem.documentDirectory + 'avatar-' + Date.now() + '.jpg';
        await FileSystem.copyAsync({ from: r.assets[0].uri, to: dest });
        if (photo) FileSystem.deleteAsync(photo, { idempotent: true }).catch(() => {});
        setPhoto(dest); store.set('photo:' + user.email, dest); buzz();
      } catch (e) { Alert.alert('Photo', 'Impossible d’ajouter la photo. Réessaie.'); }
    };
    setPhotoSheet([
      ['camera-outline', 'Prendre une photo', () => pick('camera')],
      ['images-outline', 'Choisir dans la galerie', () => pick('gallery')],
      ...(photo ? [['trash-outline', 'Supprimer la photo', () => { FileSystem.deleteAsync(photo, { idempotent: true }).catch(() => {}); setPhoto(null); store.set('photo:' + user.email, null); }, true]] : []),
    ]);
  };

  // Chargement : police des icônes, thème, session
  useEffect(() => {
    (async () => {
      try { await Promise.race([Font.loadAsync({ ionicons: require('./assets/fonts/ionicons.ttf') }), new Promise((r) => setTimeout(r, 3000))]); } catch (e) {}
      setReady(true);
      const th = await store.get('theme', null);
      if (th) { applyTheme(th); setMode(th); }
      const email = await store.get('session', null);
      const users = await store.get('users', []);
      const u = users.find((x) => x.email === email);
      if (u) await enter(u, true);
      else setScreen((await store.get('seen', false)) ? 'auth' : 'onboarding');
      try { await SplashScreen.hideAsync(); } catch (e) {}
    })();
  }, []);
  // Verrouillage en arrière-plan + replanification des rappels au retour
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background' && lockRef.current.type !== 'none') setLocked(true);
      if (st === 'active' && planArgs.current) planReminders(planArgs.current);
    });
    return () => sub.remove();
  }, []);
  // Rappels motivants : replanifiés dès que la série, les économies ou les réglages changent
  useEffect(() => {
    if (screen !== 'app' || !user) return;
    planArgs.current = { user, streak: data.streak, daily: prefs.daily || 0, freq: prefs.freq, quiet: prefs.quiet };
    const t = setTimeout(() => planReminders(planArgs.current), 800);
    return () => clearTimeout(t);
  }, [screen, user?.email, user?.type, data.streak, prefs.daily, prefs.freq, prefs.quiet]);
  // Bouton retour Android
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen !== 'app') return false;
      if (proc) { setProc(null); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [screen, proc, tab]);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(false));
    return () => { a.remove(); b.remove(); };
  }, []);

  if (!ready || screen === 'loading') return <View style={{ flex: 1, backgroundColor: '#10243B', alignItems: 'center', justifyContent: 'center' }}><Image source={LOGO} style={s.logoBig} /></View>;
  if (screen === 'onboarding') return <Onboarding onDone={async () => { await store.set('seen', true); setScreen('auth'); }} />;
  if (screen === 'auth') return <Auth onAuth={enter} />;
  if (locked) return <Unlock lock={lock} onOk={() => setLocked(false)} logout={logout} />;

  const tabs = [['home', 'Accueil', 'home'], ['help', 'Aide', 'leaf'], ['map', 'Carte', 'location'], ['ai', 'Assistant', 'chatbubbles'], ['me', 'Profil', 'person']];
  const go = (k) => { setProc(null); setTab(k); };
  return (
    <Screen bg={C.card} light={mode === 'dark'}>
      <View style={s.topbar}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><Image source={LOGO} style={s.logoSm} /><Text style={s.topBrand}>Repère</Text></View>
        <Press style={s.sosPill} onPress={() => setSos(true)} scale={0.92}><Ionicons name="warning" size={16} color="#fff" /><Text style={s.sosTxt}>SOS</Text></Press>
      </View>
      <View style={[s.fill, { backgroundColor: C.mist }]}>
        {tab === 'home' && <FadeIn key="home" y={10} style={s.fill}><Home user={user} data={data} setData={setData} go={go} prefs={prefs} photo={photo} openSavings={() => setSavingsOpen(true)} /></FadeIn>}
        {tab === 'help' && <FadeIn key={'help' + (proc ? proc.id : '')} y={10} style={s.fill}>{proc ? <ProcDetail p={proc} back={() => setProc(null)} /> : <Help open={setProc} />}</FadeIn>}
        {tab === 'map' && <FadeIn key="map" y={10} style={s.fill}><MapTab /></FadeIn>}
        <View style={[s.fill, tab !== 'ai' && { display: 'none' }]}><Assistant user={user} openSos={() => setSos(true)} /></View>
        {tab === 'me' && <FadeIn key="me" y={10} style={s.fill}><Profile user={user} data={data} prefs={prefs} setPrefs={setPrefs} contact={contact} saveContact={saveContact} updateUser={updateUser} mode={mode} setTheme={setTheme} lock={lock} setLockTarget={setLockTarget} logout={logout} photo={photo} changePhoto={changePhoto} openSavings={() => setSavingsOpen(true)} /></FadeIn>}
      </View>
      {!kb && <View style={s.tabbar}>
        {tabs.map(([k, l, i]) => <TabItem key={k} active={tab === k} label={l} icon={i} onPress={() => go(k)} />)}
      </View>}
      <SOS visible={sos} close={() => setSos(false)} contact={contact} goProfile={() => { setSos(false); go('me'); }} />
      <ActionSheet visible={!!photoSheet} close={() => setPhotoSheet(null)} title="Photo de profil" actions={photoSheet || []} />
      <SavingsModal visible={savingsOpen} close={closeSavings} user={user} prefs={prefs} save={saveSavings} />
      {!!lockTarget && <LockSetup target={lockTarget} lock={lock} close={() => setLockTarget(null)} save={saveLock} />}
    </Screen>
  );
}

/* ---------- Styles ---------- */
const sh = (o = 0.08, r = 14, y = 5) => ({ shadowColor: C.shadow, shadowOpacity: o, shadowRadius: r, shadowOffset: { width: 0, height: y }, elevation: 4 });
const makeStyles = () => StyleSheet.create({
  fill: { flex: 1 },
  skipRow: { height: 50, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 24 },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  logoBig: { width: 96, height: 96, borderRadius: 28, marginBottom: 28 },
  logoMid: { width: 80, height: 80, borderRadius: 24, marginBottom: 14 },
  logoSm: { width: 32, height: 32, borderRadius: 10, marginRight: 10 },
  ring: { width: 120, height: 120, borderRadius: 60, borderWidth: 2, borderColor: C.lagon, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', marginBottom: 30 },
  slideTitle: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 14 },
  slideTxt: { color: '#9FB6C8', fontSize: 16, lineHeight: 24, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 22 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#35506B', marginHorizontal: 4 },
  authHead: { paddingTop: 30, paddingBottom: 56, alignItems: 'center' },
  authBrand: { color: '#fff', fontWeight: '800', fontSize: 30, letterSpacing: 0.5 },
  authTag: { color: '#9FB6C8', marginTop: 6, fontSize: 14.5, textAlign: 'center', paddingHorizontal: 30 },
  sheetBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheetBox: { backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 28 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  sheet: { flex: 1, marginTop: -28, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24 },
  h1: { fontSize: 27, fontWeight: '800', color: C.ink, marginBottom: 6 },
  sub: { color: C.mute, fontSize: 15, marginBottom: 22, lineHeight: 21 },
  label: { color: C.ink, fontWeight: '700', marginBottom: 6, fontSize: 13.5 },
  input: { backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: C.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 22, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.lagon, borderColor: C.lagon },
  chipTxt: { color: C.text, fontWeight: '700' },
  btn: { flexDirection: 'row', justifyContent: 'center', borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  btnGhost: { borderWidth: 1.5, borderColor: C.lagon, backgroundColor: 'transparent' },
  btnGlow: { shadowColor: '#F2B134', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  btnTxt: { fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },
  or: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  orLine: { flex: 1, height: 1, backgroundColor: C.line },
  google: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 16, paddingVertical: 14 },
  hello: { fontSize: 26, fontWeight: '800', color: C.ink },
  hero: { borderRadius: 28, padding: 26, alignItems: 'center', overflow: 'hidden', ...sh(0.18, 18, 8) },
  heroGlow: { position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(242,177,52,0.10)' },
  heroNum: { color: C.beacon, fontSize: 92, fontWeight: '800', lineHeight: 100 },
  heroLbl: { color: '#fff', fontSize: 18, marginBottom: 18, fontWeight: '600' },
  quote: { borderLeftWidth: 4, borderLeftColor: C.lagon, paddingLeft: 14, marginTop: 4, marginBottom: 24 },
  quoteTxt: { color: C.ink, fontSize: 18, lineHeight: 26, fontWeight: '600' },
  proc: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.line, ...sh(0.06, 12, 4) },
  procTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  durPill: { backgroundColor: C.soft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, marginLeft: 8 },
  helpHero: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, padding: 20, marginBottom: 16, ...sh(0.15, 16, 6) },
  playBtn: { width: 54, height: 54, borderRadius: 27, backgroundColor: C.beacon, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  orb: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: C.lagon, opacity: 0.9 },
  orbTxt: { alignSelf: 'center', color: '#fff', fontSize: 22, fontWeight: '800' },
  step: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  stepNum: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  camBadge: { position: 'absolute', right: 0, bottom: 0, backgroundColor: C.beacon, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.mist },
  statRow: { flexDirection: 'row', gap: 10, marginVertical: 14 },
  stat: { flex: 1, alignItems: 'center', backgroundColor: C.card, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 6, borderWidth: 1, borderColor: C.line },
  statV: { color: C.ink, fontWeight: '800', fontSize: 16, marginTop: 6 },
  statL: { color: C.mute, fontSize: 12, marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  tabbar: { flexDirection: 'row', backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 6, paddingBottom: 8, ...sh(0.12, 16, -4) },
  tab: { alignItems: 'center', paddingVertical: 6 },
  tabIcoWrap: { width: 56, height: 32, alignItems: 'center', justifyContent: 'center' },
  tabPill: { position: 'absolute', width: 56, height: 32, borderRadius: 16, backgroundColor: C.soft },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10, backgroundColor: C.card },
  topBrand: { fontSize: 21, fontWeight: '800', color: C.ink },
  sosPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bad, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 9, shadowColor: C.bad, shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  sosTxt: { color: '#fff', fontWeight: '800', marginLeft: 6, letterSpacing: 0.8 },
  sosIco: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.bad, alignItems: 'center', justifyContent: 'center' },
  trust: { backgroundColor: C.card, borderRadius: 20, padding: 16, borderWidth: 1.5, borderColor: C.lagon },
  callRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bad, borderRadius: 18, padding: 18, marginBottom: 12 },
  callLbl: { flex: 1, color: '#fff', fontWeight: '700', fontSize: 16, marginLeft: 12 },
  callNum: { color: '#fff', fontWeight: '800', fontSize: 22 },
  icoBox: { width: 48, height: 48, borderRadius: 15, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  chatHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 12, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, borderBottomWidth: 1, borderBottomColor: C.line },
  botAva: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  bub: { maxWidth: '84%', padding: 14, borderRadius: 20, marginBottom: 10 },
  bubMe: { alignSelf: 'flex-end', backgroundColor: C.lagon, borderBottomRightRadius: 5 },
  bubAi: { alignSelf: 'flex-start', backgroundColor: C.card, borderBottomLeftRadius: 5, borderWidth: 1, borderColor: C.line },
  chatBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center' },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14 },
  inputIn: { flex: 1, paddingVertical: 13, fontSize: 16, color: C.text },
  hRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  subTight: { color: C.mute, fontSize: 14, marginTop: 2 },
  flameBadge: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(242,177,52,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  money: { backgroundColor: C.card, borderRadius: 22, padding: 18, marginTop: 16, borderWidth: 1, borderColor: C.line, ...sh(0.06, 12, 4) },
  moneyLbl: { color: C.mute, fontSize: 13, fontWeight: '600' },
  moneyNum: { color: C.ok, fontSize: 26, fontWeight: '800', marginTop: 2 },
  moneyRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  moneyCell: { flex: 1, backgroundColor: C.mist, borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  moneyCellV: { color: C.ink, fontWeight: '800', fontSize: 13 },
  moneyCellL: { color: C.mute, fontSize: 11.5, marginTop: 2 },
  msRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18, marginBottom: 14 },
  ms: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  secT: { color: C.mute, fontWeight: '800', fontSize: 12.5, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10 },
  qaRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  qa: { alignItems: 'center', backgroundColor: C.card, borderRadius: 20, paddingVertical: 16, borderWidth: 1, borderColor: C.line, ...sh(0.05, 10, 3) },
  qaIco: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  qaTxt: { color: C.text, fontWeight: '700', marginTop: 8, fontSize: 13 },
  card: { backgroundColor: C.card, borderRadius: 22, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: C.line, ...sh(0.05, 10, 3) },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secT2: { color: C.ink, fontWeight: '800', fontSize: 16 },
  secIco: { width: 28, height: 28, borderRadius: 9, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  seg: { flexDirection: 'row', backgroundColor: C.mist, borderRadius: 14, padding: 4 },
  segBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 11 },
  segOn: { backgroundColor: C.lagon },
  lockIco: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  dotsRow: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  pinDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: C.mute },
  pad: { width: 264, flexDirection: 'row', flexWrap: 'wrap' },
  key: { width: 76, height: 76, borderRadius: 38, margin: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  keyTxt: { fontSize: 28, fontWeight: '600', color: C.text },
  grid: { width: 252, flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
  patDot: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: C.mute, alignItems: 'center', justifyContent: 'center' },
});
let s = makeStyles();
