import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, Animated, Easing, Alert, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, StatusBar, Linking, Modal, AppState, Appearance, Pressable, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as Google from 'expo-auth-session/providers/google';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

WebBrowser.maybeCompleteAuthSession();
const isGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
let Notifications = null;
if (!(isGo && Platform.OS === 'android')) {
  try {
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowAlert: true, shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
  } catch (e) { Notifications = null; }
}
const LOGO = require('./assets/icon.png');

/* ---------- Thème ---------- */
const LIGHT = { bg: '#F4F7FA', card: '#FFFFFF', ink: '#0E2238', text: '#22364A', mute: '#71859A', line: '#E3EAF0', lagon: '#1F7A8C', soft: '#E3F1F4', beacon: '#F2B134', ok: '#1E9E6A', bad: '#D64545', sosbg: '#FFF3F2', g1: '#0E2238', g2: '#1F7A8C', shadow: '#0E2238' };
const DARK = { bg: '#0A1118', card: '#131E28', ink: '#F2F6FA', text: '#DCE6EE', mute: '#8499AD', line: '#223342', lagon: '#41B3C8', soft: '#173543', beacon: '#F2B134', ok: '#3DD598', bad: '#F06A6A', sosbg: '#2A1517', g1: '#0F2A3B', g2: '#1F7A8C', shadow: '#000000' };
const C = { ...LIGHT };

/* ---------- Données ---------- */
const AICON = { Cigarette: 'flame-outline', Cannabis: 'leaf-outline', Paris: 'cash-outline', Autre: 'ellipsis-horizontal-circle-outline' };
const ADDICTIONS = ['Cigarette', 'Cannabis', 'Paris', 'Autre'];
const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365];
const DAY = 24 * 3600 * 1000;
const PWD_RULES = [[/.{8,}/, '8 caractères minimum'], [/[A-Z]/, 'Une majuscule'], [/\d/, 'Un chiffre'], [/[^A-Za-z0-9]/, 'Un caractère spécial']];
const SLIDES = [
  { icon: 'compass', title: 'Un repère pour avancer', text: 'Repère t’accompagne chaque jour pour arrêter n’importe quelle addiction, à ton rythme.' },
  { icon: 'leaf', title: 'Des outils face à l’envie', text: 'Respiration, ancrage, relaxation : 7 techniques simples à utiliser dès que l’envie monte.' },
  { icon: 'wallet', title: 'Compte tes jours et tes économies', text: 'Valide chaque jour, suis ta série, vois l’argent que tu gardes et reçois des messages qui te motivent.' },
];
const MSG = {
  Cigarette: ['Chaque jour sans cigarette, tes poumons se réparent.', 'L’envie dure 3 minutes. Respire, elle va passer.', 'Ton souffle et ton énergie reviennent un peu plus chaque jour.', 'Une cigarette de moins, c’est du temps de vie en plus.', 'Tu n’as pas besoin de fumer pour gérer ton stress. Respire.', 'Ton odorat et ton goût s’améliorent déjà. Continue !'],
  Cannabis: ['Ta mémoire et ta motivation reviennent jour après jour.', 'Une envie est une vague : laisse-la passer.', 'Ton sommeil s’améliore chaque nuit sans cannabis.', 'Tu reprends le contrôle de tes journées.', 'Bouge 5 minutes : l’envie baisse presque toujours.', 'Chaque jour clair te rapproche de tes objectifs.'],
  Paris: ['Chaque pari évité est de l’argent qui reste à toi.', 'Le jeu ne rend jamais ce qu’il prend. Tu l’as compris.', 'Bloque l’accès aux sites de paris : tu protèges ton avenir.', 'Pense à ce que tu peux faire avec l’argent que tu gardes.', 'Une envie de parier passe. Attends 10 minutes avant de décider.', 'Tu es plus fort que le prochain coup.'],
  Autre: ['Tu es plus fort que ton envie.', 'Un jour à la fois : c’est comme ça qu’on gagne.', 'Fier de toi pour chaque effort d’aujourd’hui.', 'Respire profondément : l’envie va retomber.', 'Chaque jour compte, même les plus difficiles.', 'Tu n’es pas seul(e), l’aide est à un message de distance.'],
};
const PROCS = [
  { id: 1, icon: 'leaf-outline', color: '#1F9DB0', title: 'Respiration 4-7-8', dur: '3 min', desc: 'Calme le système nerveux en quelques cycles.', breath: [4, 7, 8, 0], steps: ['Assieds-toi le dos droit.', 'Inspire par le nez 4 secondes.', 'Retiens ton souffle 7 secondes.', 'Expire par la bouche 8 secondes.', 'Répète 4 cycles.'] },
  { id: 2, icon: 'heart-outline', color: '#E0566C', title: 'Cohérence cardiaque', dur: '5 min', desc: '5 secondes d’inspiration, 5 d’expiration pour apaiser le cœur.', breath: [5, 0, 5, 0], steps: ['Pose une main sur ton ventre.', 'Inspire 5 secondes en gonflant le ventre.', 'Expire 5 secondes doucement.', 'Continue pendant 5 minutes.'] },
  { id: 3, icon: 'square-outline', color: '#6C63D9', title: 'Respiration carrée', dur: '4 min', desc: 'Quatre temps égaux pour retrouver le contrôle.', breath: [4, 4, 4, 4], steps: ['Inspire 4 secondes.', 'Retiens 4 secondes.', 'Expire 4 secondes.', 'Poumons vides 4 secondes, puis recommence.'] },
  { id: 4, icon: 'eye-outline', color: '#2E9D6B', title: 'Ancrage 5-4-3-2-1', dur: '3 min', desc: 'Ramène ton attention dans le présent avec tes sens.', steps: ['Nomme 5 choses que tu vois.', 'Touche 4 objets et sens leur texture.', 'Écoute 3 sons autour de toi.', 'Repère 2 odeurs.', 'Identifie 1 goût dans ta bouche.'] },
  { id: 5, icon: 'timer-outline', color: '#E08A1E', title: 'La règle des 10 minutes', dur: '10 min', desc: 'Retarde l’envie : elle s’affaiblit toute seule.', steps: ['Dis-toi : « J’attends 10 minutes. »', 'Bois un grand verre d’eau.', 'Change de pièce ou sors prendre l’air.', 'Observe l’envie sans la combattre, comme une vague.', 'Après 10 minutes, note si elle a baissé.'] },
  { id: 6, icon: 'body-outline', color: '#8B5CF6', title: 'Relaxation musculaire', dur: '8 min', desc: 'Contracte puis relâche chaque muscle pour évacuer la tension.', steps: ['Allonge-toi ou assieds-toi confortablement.', 'Serre les poings 5 secondes, relâche.', 'Contracte bras, épaules, visage, 5 secondes chacun.', 'Contracte ventre, jambes, pieds, puis relâche.', 'Respire lentement et savoure la détente.'] },
  { id: 7, icon: 'walk-outline', color: '#0EA5E9', title: 'Bouger 5 minutes', dur: '5 min', desc: 'L’activité physique réduit l’envie et libère de l’énergie.', steps: ['Marche d’un pas rapide ou fais 20 squats.', 'Étire ta nuque et tes épaules.', 'Bois de l’eau.', 'Écris une raison pour laquelle tu arrêtes.'] },
];
const NUMBERS = [['Protection civile / ambulance', '14', 'medkit'], ['Police secours', '17', 'shield'], ['Gendarmerie nationale', '1055', 'shield-checkmark'], ['SAMU', '115', 'medical'], ['Police – numéro vert', '1548', 'call']];
const PLACES = [
  ['medkit-outline', '#1F9DB0', 'Centres d’addictologie', 'Consultations et suivi spécialisé près de toi.', 'centre addictologie'],
  ['business-outline', '#E0566C', 'Hôpitaux et urgences', 'Les urgences les plus proches.', 'hôpital urgences'],
  ['bed-outline', '#6C63D9', 'Centres de désintoxication', 'Sevrage accompagné par des professionnels.', 'centre de désintoxication'],
  ['people-outline', '#2E9D6B', 'Groupes d’entraide', 'Rencontre d’autres personnes qui arrêtent.', 'groupe de soutien addiction'],
  ['medical-outline', '#E08A1E', 'Pharmacies de garde', 'Substituts et conseils pharmaceutiques.', 'pharmacie de garde'],
];

/* ---------- Utilitaires ---------- */
const hash = (x) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, x);
const store = { get: async (k, d) => { try { const v = await AsyncStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set: (k, v) => AsyncStorage.setItem(k, JSON.stringify(v)) };
const fmt = (ms) => { const x = Math.max(0, Math.ceil(ms / 1000)); const p = (n) => String(n).padStart(2, '0'); return `${p(Math.floor(x / 3600))}:${p(Math.floor((x % 3600) / 60))}:${p(x % 60)}`; };
const money = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' DA';
const dailyCost = (u) => { const h = u.habit || {}; return u.type === 'Cigarette' ? (Number(h.perDay) || 0) * ((Number(h.pack) || 0) / 20) : (Number(h.week) || 0) / 7; };
const pool = (u) => { const b = [...(MSG[u.type] || MSG.Autre)]; const d = dailyCost(u); if (d > 0) b.push('Tu gardes ' + money(d) + ' chaque jour sans ' + u.addiction.toLowerCase() + '.', 'Déjà ' + money(d * 30) + ' sur un mois d’efforts : bravo !'); return b; };
let skipLock = false;
const leaveApp = () => { skipLock = true; };
const call = (n) => { leaveApp(); Linking.openURL('tel:' + n).catch(() => Alert.alert('Appel impossible', 'Compose le ' + n + ' manuellement.')); };
const openMap = (q) => { leaveApp(); Linking.openURL('geo:0,0?q=' + encodeURIComponent(q)).catch(() => Linking.openURL('https://www.google.com/maps/search/' + encodeURIComponent(q))); };

async function setupNotifications(u, every) {
  if (!Notifications) return;
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'Motivation', importance: Notifications.AndroidImportance.HIGH });
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!every) return;
    const msgs = pool(u);
    const step = every * 60000;
    let t = Date.now() + step, n = 0, i = Math.floor(Math.random() * msgs.length);
    const end = Date.now() + 2 * DAY;
    while (t < end && n < 130) {
      const h = new Date(t).getHours();
      if (h >= 7 && h < 23) {
        await Notifications.scheduleNotificationAsync({ content: { title: 'Repère · ' + u.prenom, body: msgs[i % msgs.length] }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(t) } });
        i++; n++;
      }
      t += step;
    }
  } catch (e) {}
}

/* ---------- Briques UI ---------- */
const Icon = ({ name, size = 22, color, style }) => {
  const col = color || C.text;
  if (isGo) return <Ionicons name={name} size={size} color={col} style={style} />;
  const g = Ionicons.glyphMap[name];
  return <Text allowFontScaling={false} style={[{ fontFamily: 'ionicons', fontSize: size, lineHeight: Math.round(size * 1.2), color: col, textAlign: 'center', includeFontPadding: false }, style]}>{String.fromCodePoint(g || 0x2022)}</Text>;
};
const Logo = ({ size = 40 }) => <Image source={LOGO} style={{ width: size, height: size, borderRadius: size * 0.24 }} />;
const Avatar = ({ user, size = 44 }) => user.photo
  ? <Image source={{ uri: user.photo }} style={{ width: size, height: size, borderRadius: size / 2 }} />
  : <LinearGradient colors={['#2796AB', '#1A6676']} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.4 }}>{(user.prenom || '?')[0].toUpperCase()}</Text></LinearGradient>;

function FadeIn({ children, delay = 0, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>{children}</Animated.View>;
}
function Press({ onPress, style, children, disabled, scale = 0.96 }) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x) => Animated.spring(v, { toValue: x, useNativeDriver: true, speed: 40, bounciness: 5 }).start();
  const flat = StyleSheet.flatten(style) || {};
  return (
    <Pressable onPress={onPress} disabled={disabled} onPressIn={() => to(scale)} onPressOut={() => to(1)} style={flat.flex != null ? { flex: flat.flex } : flat.alignSelf ? { alignSelf: flat.alignSelf } : null}>
      <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
const GRAD = { primary: ['#2796AB', '#1A6676'], beacon: ['#F8C550', '#F2A91E'], danger: ['#E25555', '#C23B3B'] };
function Btn({ label, onPress, kind = 'primary', disabled, style, icon, small }) {
  const fg = kind === 'ghost' ? C.lagon : kind === 'beacon' ? '#10243B' : '#fff';
  const body = (<>{!!icon && <Icon name={icon} size={19} color={fg} style={{ marginRight: 8 }} />}<Text style={[s.btnTxt, { color: fg }, small && { fontSize: 14 }]}>{label}</Text></>);
  const box = [s.btn, small && { paddingVertical: 11, paddingHorizontal: 18 }];
  return (
    <Press onPress={onPress} disabled={disabled} style={[{ opacity: disabled ? 0.45 : 1 }, style]} scale={0.97}>
      {kind === 'ghost' ? <View style={[box, s.btnGhost]}>{body}</View> : <LinearGradient colors={GRAD[kind]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={box}>{body}</LinearGradient>}
    </Press>
  );
}
function Field({ label, icon, secureTextEntry, ...p }) {
  const [hide, setHide] = useState(!!secureTextEntry);
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      {!!label && <Text style={s.label}>{label}</Text>}
      <View style={[s.inputWrap, focus && { borderColor: C.lagon }]}>
        {!!icon && <Icon name={icon} size={19} color={focus ? C.lagon : C.mute} style={{ marginRight: 10 }} />}
        <TextInput placeholderTextColor={C.mute} style={s.inputIn} autoCapitalize="none" secureTextEntry={hide} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} {...p} />
        {!!secureTextEntry && <Pressable onPress={() => setHide(!hide)} hitSlop={10}><Icon name={hide ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.mute} /></Pressable>}
      </View>
    </View>
  );
}
const Seg = ({ items, value, onPick }) => (
  <View style={s.seg}>{items.map(([k, ic, l]) => (
    <Pressable key={String(k)} style={[s.segBtn, value === k && s.segOn]} onPress={() => onPick(k)}>
      <Icon name={ic} size={17} color={value === k ? '#fff' : C.mute} /><Text style={{ color: value === k ? '#fff' : C.mute, fontWeight: '600', marginLeft: 6 }}>{l}</Text>
    </Pressable>))}</View>
);
const Chips = ({ value, onPick }) => (
  <View style={s.chips}>{ADDICTIONS.map((a) => (
    <Pressable key={a} onPress={() => onPick(a)} style={[s.chip, value === a && s.chipOn]}>
      <Icon name={AICON[a]} size={16} color={value === a ? '#fff' : C.lagon} /><Text style={[s.chipTxt, value === a && { color: '#fff' }]}>{a}</Text>
    </Pressable>))}</View>
);
function HabitFields({ type, v, set }) {
  if (!type) return null;
  return (
    <View>
      <Text style={s.hint}>Pour calculer l’argent que tu vas garder (facultatif).</Text>
      {type === 'Cigarette'
        ? <><Field label="Cigarettes par jour" icon="flame-outline" value={v.perDay} onChangeText={set('perDay')} keyboardType="number-pad" placeholder="Ex. 15" /><Field label="Prix d’un paquet (DA)" icon="cash-outline" value={v.pack} onChangeText={set('pack')} keyboardType="number-pad" placeholder="Ex. 400" /></>
        : <Field label="Dépense par semaine (DA)" icon="cash-outline" value={v.week} onChangeText={set('week')} keyboardType="number-pad" placeholder="Ex. 3000" />}
    </View>
  );
}

/* ---------- Introduction ---------- */
function Onboarding({ onDone }) {
  const [i, setI] = useState(0);
  const sl = SLIDES[i], last = i === SLIDES.length - 1;
  return (
    <LinearGradient colors={['#08111A', '#0E2A3B', '#1B6577']} style={s.fill}>
      <SafeAreaView style={[s.fill, { paddingTop: StatusBar.currentHeight || 0 }]}>
        <View style={s.skipRow}>{!last && <Pressable onPress={onDone} hitSlop={12}><Text style={{ color: '#9FB6C8', fontSize: 15 }}>Passer</Text></Pressable>}</View>
        <FadeIn key={i} style={s.slide}>
          {i === 0 ? <Logo size={150} /> : <View style={s.ring}><Icon name={sl.icon} size={64} color="#F2B134" /></View>}
          <Text style={s.slideTitle}>{sl.title}</Text>
          <Text style={s.slideTxt}>{sl.text}</Text>
        </FadeIn>
        <View style={{ padding: 24 }}>
          <View style={s.dots}>{SLIDES.map((_, k) => <View key={k} style={[s.dot, k === i && { backgroundColor: '#F2B134', width: 28 }]} />)}</View>
          <Btn kind="beacon" icon={last ? 'rocket-outline' : 'arrow-forward'} label={last ? 'Commencer' : 'Suivant'} onPress={() => (last ? onDone() : setI(i + 1))} />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

/* ---------- Authentification ---------- */
const GoogleBtn = ({ onPress, disabled }) => (
  <Press onPress={onPress} disabled={disabled} style={s.google}><Icon name="logo-google" size={20} color="#4285F4" style={{ marginRight: 10 }} /><Text style={{ color: C.text, fontWeight: '600', fontSize: 16 }}>Continuer avec Google</Text></Press>
);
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
function GoogleDemo({ onProfile }) {
  const [open, setOpen] = useState(false);
  const [mail, setMail] = useState('');
  const go = () => {
    if (!/^\S+@gmail\.com$/i.test(mail.trim())) return Alert.alert('Gmail invalide', 'Entre une adresse se terminant par @gmail.com.');
    const name = mail.split('@')[0];
    onProfile({ email: mail.trim(), given_name: name.charAt(0).toUpperCase() + name.slice(1), family_name: '' });
  };
  if (!open) return <GoogleBtn onPress={() => setOpen(true)} />;
  return (<View><Text style={s.hint}>Mode démo Expo Go : entre ton adresse Gmail.</Text><Field icon="mail-outline" value={mail} onChangeText={setMail} placeholder="prenom@gmail.com" keyboardType="email-address" /><Btn label="Valider avec Gmail" onPress={go} /></View>);
}

function Auth({ onAuth }) {
  const [mode, setMode] = useState('signup');
  const [step, setStep] = useState(0);
  const [google, setGoogle] = useState(false);
  const [f, setF] = useState({ nom: '', prenom: '', age: '', addiction: '', autre: '', perDay: '', pack: '', week: '', email: '', pwd: '', pwd2: '' });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const pwdOk = PWD_RULES.every(([r]) => r.test(f.pwd));

  const googleProfile = async (g) => {
    const users = await store.get('users', []);
    const found = users.find((u) => u.email === g.email.toLowerCase());
    if (found) return onAuth(found);
    setGoogle(true); setMode('signup'); setStep(0);
    setF((x) => ({ ...x, prenom: g.given_name || '', nom: g.family_name || '', email: g.email || '' }));
    Alert.alert('Presque fini', 'Complète ces quelques informations pour terminer.');
  };
  const finish = async () => {
    if (!google) {
      if (!/^\S+@\S+\.\S+$/.test(f.email)) return Alert.alert('Email invalide', 'Vérifie ton adresse email.');
      if (!pwdOk) return Alert.alert('Mot de passe faible', 'Respecte les 4 critères.');
      if (f.pwd !== f.pwd2) return Alert.alert('Vérification', 'Les mots de passe ne correspondent pas.');
    }
    const users = await store.get('users', []);
    const email = f.email.toLowerCase();
    if (users.some((u) => u.email === email)) return Alert.alert('Compte existant', 'Cet email est déjà utilisé.');
    const user = { nom: f.nom.trim(), prenom: f.prenom.trim(), age: parseInt(f.age, 10), addiction: f.addiction === 'Autre' ? f.autre.trim() : f.addiction, type: f.addiction, email, pwd: google ? null : await hash(f.pwd), photo: null, habit: { perDay: Number(f.perDay) || 0, pack: Number(f.pack) || 0, week: Number(f.week) || 0 } };
    await store.set('users', [...users, user]);
    onAuth(user);
  };
  const next = () => {
    if (step === 0) {
      const age = parseInt(f.age, 10);
      if (!f.nom.trim() || !f.prenom.trim()) return Alert.alert('Champs manquants', 'Entre ton nom et ton prénom.');
      if (!(age >= 10 && age <= 120)) return Alert.alert('Âge invalide', 'Entre un âge valide.');
      return setStep(1);
    }
    if (!(f.addiction === 'Autre' ? f.autre.trim() : f.addiction)) return Alert.alert('Addiction', 'Choisis ou précise ton addiction.');
    if (google) return finish();
    setStep(2);
  };
  const login = async () => {
    const users = await store.get('users', []);
    const u = users.find((x) => x.email === f.email.toLowerCase());
    if (!u || u.pwd !== (await hash(f.pwd))) return Alert.alert('Connexion impossible', 'Email ou mot de passe incorrect.');
    onAuth(u);
  };
  const googleBlock = (
    <View>
      <View style={s.or}><View style={s.orLine} /><Text style={{ color: C.mute, marginHorizontal: 10 }}>ou</Text><View style={s.orLine} /></View>
      {isGo ? <GoogleDemo onProfile={googleProfile} /> : <GoogleReal onProfile={googleProfile} />}
    </View>
  );
  const titles = ['Faisons connaissance', 'Ton addiction', 'Sécurise ton compte'];
  return (
    <View style={[s.fill, { backgroundColor: C.bg }]}>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <LinearGradient colors={['#08111A', '#0E2A3B', '#1B6577']} style={s.authHead}>
            <Logo size={68} />
            <Text style={s.authBrand}>Repère</Text>
            <Text style={s.authTag}>{mode === 'login' ? 'Content de te revoir' : 'Un jour à la fois, on avance ensemble'}</Text>
          </LinearGradient>
          <View style={s.sheet}>
            {mode === 'login' ? (
              <FadeIn key="login">
                <Text style={s.h1}>Connexion</Text><Text style={s.sub}>Reprends ta série là où tu t’es arrêté(e).</Text>
                <Field label="Email" icon="mail-outline" value={f.email} onChangeText={set('email')} keyboardType="email-address" />
                <Field label="Mot de passe" icon="lock-closed-outline" value={f.pwd} onChangeText={set('pwd')} secureTextEntry />
                <Btn icon="log-in-outline" label="Se connecter" onPress={login} />
                {googleBlock}
              </FadeIn>
            ) : (
              <FadeIn key={'s' + step}>
                <View style={s.stepRow}>{[0, 1, 2].map((i) => <View key={i} style={[s.stepBar, i <= step && { backgroundColor: C.lagon }]} />)}</View>
                <Text style={s.h1}>{titles[step]}</Text>
                {step === 0 && <>
                  <Text style={s.sub}>Quelques infos pour personnaliser ton accompagnement.</Text>
                  <Field label="Prénom" icon="person-outline" value={f.prenom} onChangeText={set('prenom')} autoCapitalize="words" />
                  <Field label="Nom" icon="person-outline" value={f.nom} onChangeText={set('nom')} autoCapitalize="words" />
                  <Field label="Âge" icon="calendar-outline" value={f.age} onChangeText={set('age')} keyboardType="number-pad" maxLength={3} />
                  <Btn icon="arrow-forward" label="Continuer" onPress={next} />
                  {!google && googleBlock}
                </>}
                {step === 1 && <>
                  <Text style={s.sub}>Choisis ce que tu veux arrêter.</Text>
                  <Chips value={f.addiction} onPick={set('addiction')} />
                  {f.addiction === 'Autre' && <Field label="Précise ton addiction" icon="create-outline" value={f.autre} onChangeText={set('autre')} placeholder="Ex. réseaux sociaux, sucre…" />}
                  <HabitFields type={f.addiction} v={f} set={set} />
                  <View style={s.btnRow}><Btn kind="ghost" icon="arrow-back" label="Retour" onPress={() => setStep(0)} style={{ flex: 1 }} /><Btn icon={google ? 'checkmark' : 'arrow-forward'} label={google ? 'Terminer' : 'Continuer'} onPress={next} style={{ flex: 1.4 }} /></View>
                </>}
                {step === 2 && <>
                  <Text style={s.sub}>Ton email et un mot de passe solide.</Text>
                  <Field label="Email" icon="mail-outline" value={f.email} onChangeText={set('email')} keyboardType="email-address" />
                  <Field label="Mot de passe" icon="lock-closed-outline" value={f.pwd} onChangeText={set('pwd')} secureTextEntry />
                  <View style={{ marginBottom: 14 }}>{PWD_RULES.map(([r, t]) => (
                    <View key={t} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 3 }}><Icon name={r.test(f.pwd) ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={r.test(f.pwd) ? C.ok : C.mute} /><Text style={{ color: r.test(f.pwd) ? C.ok : C.mute, fontSize: 13, marginLeft: 6 }}>{t}</Text></View>))}</View>
                  <Field label="Vérification du mot de passe" icon="lock-closed-outline" value={f.pwd2} onChangeText={set('pwd2')} secureTextEntry />
                  {f.pwd2.length > 0 && <Text style={{ color: f.pwd === f.pwd2 ? C.ok : C.bad, marginTop: -8, marginBottom: 12, fontSize: 13 }}>{f.pwd === f.pwd2 ? 'Les mots de passe correspondent' : 'Les mots de passe sont différents'}</Text>}
                  <View style={s.btnRow}><Btn kind="ghost" icon="arrow-back" label="Retour" onPress={() => setStep(1)} style={{ flex: 1 }} /><Btn icon="person-add-outline" label="Créer mon compte" onPress={finish} style={{ flex: 1.6 }} /></View>
                </>}
              </FadeIn>
            )}
            <Pressable onPress={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setGoogle(false); setStep(0); }} style={{ marginTop: 22, alignItems: 'center' }}>
              <Text style={{ color: C.lagon, fontWeight: '700' }}>{mode === 'signup' ? 'J’ai déjà un compte' : 'Je n’ai pas de compte'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/* ---------- Accueil ---------- */
const ACircle = Animated.createAnimatedComponent(Circle);
function Ring({ pct, size = 196, stroke = 14, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: pct, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [pct]);
  const r = (size - stroke) / 2, circ = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.16)" strokeWidth={stroke} fill="none" />
        <ACircle cx={size / 2} cy={size / 2} r={r} stroke="#F2B134" strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={circ} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [circ, 0] })} />
      </Svg>
      {children}
    </View>
  );
}
function Home({ user, data, setData, go }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const canCheck = !data.last || now - data.last >= DAY;
  const next = MILESTONES.find((m) => m > data.streak) || data.streak + 1;
  const prev = [...MILESTONES].reverse().find((m) => m <= data.streak) || 0;
  const pct = Math.min(1, (data.streak - prev) / (next - prev));
  const msgs = MSG[user.type] || MSG.Autre;
  const msg = msgs[new Date().getDate() % msgs.length];
  const daily = dailyCost(user), saved = daily * data.streak;
  const avoided = user.type === 'Cigarette' ? data.streak * (Number(user.habit?.perDay) || 0) : 0;
  const h = new Date().getHours();
  const plusOne = () => setData({ ...data, streak: data.streak + 1, best: Math.max(data.best, data.streak + 1), last: Date.now() });
  const relapse = () => Alert.alert('Tout le monde trébuche', 'Remettre le compteur à 0 ? Ce n’est pas un échec, c’est un nouveau départ.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Recommencer', style: 'destructive', onPress: () => setData({ ...data, streak: 0, last: null }) }]);
  return (
    <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <FadeIn><View style={s.hRow}>
        <View style={{ flex: 1 }}><Text style={s.hi}>{h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir'}</Text><Text style={s.hello}>{user.prenom}</Text></View>
        <Press onPress={() => go('me')}><Avatar user={user} size={50} /></Press>
      </View></FadeIn>
      <FadeIn delay={70}>
        <LinearGradient colors={[C.g1, C.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <Text style={s.heroTag}>SANS {user.addiction.toUpperCase()}</Text>
          <Ring pct={pct}>
            <Icon name="flame" size={26} color="#F2B134" />
            <Text style={s.heroNum}>{data.streak}</Text>
            <Text style={s.heroLbl}>{data.streak > 1 ? 'jours' : 'jour'}</Text>
          </Ring>
          <View style={s.heroFoot}>
            <View style={s.heroStat}><Text style={s.heroStatV}>{next} j</Text><Text style={s.heroStatL}>prochain palier</Text></View>
            <View style={s.heroDiv} />
            <View style={s.heroStat}><Text style={s.heroStatV}>{data.best} j</Text><Text style={s.heroStatL}>record</Text></View>
          </View>
        </LinearGradient>
      </FadeIn>
      <FadeIn delay={130}><Btn kind="beacon" icon={canCheck ? 'add-circle-outline' : 'time-outline'} label={canCheck ? '+1 jour : je tiens bon' : `Prochain +1 dans ${fmt(data.last + DAY - now)}`} disabled={!canCheck} onPress={plusOne} style={{ marginTop: 16 }} /></FadeIn>
      <FadeIn delay={180}>
        {daily > 0 ? (
          <View style={s.card}>
            <View style={s.rowC}><View style={[s.tile, { backgroundColor: C.ok + '22' }]}><Icon name="wallet-outline" size={22} color={C.ok} /></View>
              <View style={{ flex: 1 }}><Text style={s.cardLbl}>Argent gardé</Text><Text style={s.bigMoney}>{money(saved)}</Text></View></View>
            <View style={s.statRow}>{[['Par jour', daily], ['Par mois', daily * 30], ['Par an', daily * 365]].map(([l, v]) => (
              <View key={l} style={s.statBox}><Text style={s.statV}>{money(v)}</Text><Text style={s.statL}>{l}</Text></View>))}</View>
            {avoided > 0 && <View style={s.avoid}><Icon name="ban-outline" size={16} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700', marginLeft: 6 }}>{avoided} cigarettes évitées</Text></View>}
          </View>
        ) : (
          <Press onPress={() => go('me')} style={[s.card, s.rowC]}>
            <View style={[s.tile, { backgroundColor: C.ok + '22' }]}><Icon name="wallet-outline" size={22} color={C.ok} /></View>
            <View style={{ flex: 1 }}><Text style={s.procTitle}>Calcule l’argent que tu gardes</Text><Text style={s.procDesc}>Ajoute tes dépenses dans ton profil.</Text></View>
            <Icon name="chevron-forward" size={20} color={C.mute} />
          </Press>
        )}
      </FadeIn>
      <FadeIn delay={230}>
        <Text style={s.secT}>Mes repères</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>{MILESTONES.map((m) => {
          const on = data.best >= m;
          return (<View key={m} style={[s.ms, on && { backgroundColor: C.beacon, borderColor: C.beacon }]}><Icon name={on ? 'trophy' : 'lock-closed-outline'} size={16} color={on ? '#10243B' : C.mute} /><Text style={{ fontSize: 13, fontWeight: '800', marginLeft: 5, color: on ? '#10243B' : C.mute }}>{m} j</Text></View>);
        })}</ScrollView>
        <View style={s.quote}><Icon name="chatbox-ellipses-outline" size={22} color={C.lagon} /><Text style={s.quoteTxt}>{msg}</Text></View>
        <Text style={s.secT}>Accès rapide</Text>
        <View style={s.qaRow}>{[['leaf', 'Respirer', 'help', '#1F9DB0'], ['chatbubbles', 'Assistant', 'ai', '#6C63D9'], ['location', 'Carte', 'map', '#E0566C']].map(([i, l, k, col]) => (
          <Press key={k} style={s.qa} onPress={() => go(k)}><View style={[s.tileSm, { backgroundColor: col + '22' }]}><Icon name={i} size={22} color={col} /></View><Text style={s.qaTxt}>{l}</Text></Press>))}</View>
        <Pressable onPress={relapse} style={{ alignItems: 'center', marginTop: 8, flexDirection: 'row', justifyContent: 'center' }}><Icon name="refresh-outline" size={16} color={C.mute} /><Text style={{ color: C.mute, marginLeft: 6, textDecorationLine: 'underline' }}>J’ai craqué</Text></Pressable>
      </FadeIn>
    </ScrollView>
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
    <View style={{ alignItems: 'center', marginVertical: 14 }}>
      <View style={{ height: 270, width: 270, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[s.orbOuter, { transform: [{ scale: sc.interpolate({ inputRange: [0.55, 1], outputRange: [0.8, 1.22] }) }] }]} />
        <Animated.View style={[s.orb, { transform: [{ scale: sc }] }]} />
        <Text style={s.orbTxt}>{label}</Text>
      </View>
      <Text style={{ color: C.mute, marginBottom: 14 }}>Cycles terminés : {n}</Text>
      <Btn kind={run ? 'ghost' : 'primary'} icon={run ? 'stop-circle-outline' : 'play'} label={run ? 'Arrêter' : 'Démarrer'} onPress={() => { setN(0); setRun(!run); }} style={{ width: 210 }} />
    </View>
  );
}
function Help({ open }) {
  return (
    <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <FadeIn><Text style={s.h1}>Face à l’envie</Text><Text style={s.sub}>Choisis une technique et suis le guide.</Text></FadeIn>
      <FadeIn delay={60}>
        <Press onPress={() => open(PROCS[0])} style={{ marginBottom: 16 }}>
          <LinearGradient colors={[C.g1, C.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.banner}>
            <View style={{ flex: 1 }}><Text style={s.bannerT}>Une envie maintenant ?</Text><Text style={s.bannerS}>Lance une respiration guidée de 3 minutes.</Text></View>
            <View style={s.bannerBtn}><Icon name="play" size={22} color="#10243B" /></View>
          </LinearGradient>
        </Press>
      </FadeIn>
      {PROCS.map((p, i) => (
        <FadeIn key={p.id} delay={100 + i * 45}>
          <Press onPress={() => open(p)} style={s.proc}>
            <View style={[s.tile, { backgroundColor: p.color + '22' }]}><Icon name={p.icon} size={24} color={p.color} /></View>
            <View style={{ flex: 1, marginHorizontal: 12 }}><Text style={s.procTitle}>{p.title}</Text><Text style={s.procDesc}>{p.desc}</Text></View>
            <View style={s.durChip}><Icon name="time-outline" size={13} color={C.mute} /><Text style={s.durTxt}>{p.dur}</Text></View>
          </Press>
        </FadeIn>
      ))}
    </ScrollView>
  );
}
function ProcDetail({ p, back }) {
  return (
    <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <Pressable onPress={back} style={s.backRow}><Icon name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Retour</Text></Pressable>
      <FadeIn>
        <View style={[s.tile, { backgroundColor: p.color + '22', marginBottom: 12 }]}><Icon name={p.icon} size={26} color={p.color} /></View>
        <Text style={s.h1}>{p.title}</Text><Text style={s.sub}>{p.desc}</Text>
      </FadeIn>
      {p.breath && <Breath p={p.breath} />}
      {p.steps.map((t, i) => (
        <FadeIn key={i} delay={80 + i * 50}><View style={s.step}><View style={[s.stepNum, { backgroundColor: p.color }]}><Text style={{ color: '#fff', fontWeight: '800' }}>{i + 1}</Text></View><Text style={s.stepTxt}>{t}</Text></View></FadeIn>
      ))}
    </ScrollView>
  );
}

/* ---------- Carte ---------- */
function MapTab() {
  return (
    <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
      <FadeIn><Text style={s.h1}>Trouver de l’aide</Text><Text style={s.sub}>Ouvre Google Maps avec la recherche déjà faite autour de ta position.</Text></FadeIn>
      {PLACES.map(([ic, col, t, d, q], i) => (
        <FadeIn key={t} delay={60 + i * 50}>
          <Press onPress={() => openMap(q)} style={s.proc}>
            <View style={[s.tile, { backgroundColor: col + '22' }]}><Icon name={ic} size={24} color={col} /></View>
            <View style={{ flex: 1, marginHorizontal: 12 }}><Text style={s.procTitle}>{t}</Text><Text style={s.procDesc}>{d}</Text></View>
            <Icon name="navigate-outline" size={20} color={C.lagon} />
          </Press>
        </FadeIn>
      ))}
    </ScrollView>
  );
}

/* ---------- Assistant ---------- */
const AI_URL = ''; // URL de ton Worker Cloudflare (voir worker.js). Vide = réponses locales.
const CRISIS = /suicid|me tuer|mourir|en finir|me faire du mal|plus envie de vivre/i;
function localReply(t, u) {
  const list = MSG[u.type] || MSG.Autre;
  if (/rechute|craqu|recommenc/i.test(t)) return 'Une rechute n’efface pas tes efforts. Remets ton compteur à zéro si tu le souhaites et repars : chaque jour compte. Qu’est-ce qui a déclenché l’envie ?';
  if (/envie|craving|fumer|joint|parier|pari|joue/i.test(t)) return 'Une envie monte puis redescend en quelques minutes. Essaie la respiration 4-7-8 dans l’onglet Aide, bois un verre d’eau, puis attends 10 minutes avant de décider. ' + list[0];
  if (/triste|stress|anx|angoiss|seul|nerv|colère/i.test(t)) return 'Merci de me le dire. Ces émotions sont souvent un déclencheur. Prends 5 minutes pour la cohérence cardiaque (onglet Aide), puis parle à une personne de confiance. Je reste avec toi.';
  if (/motiv/i.test(t)) return list[Math.floor(Math.random() * list.length)] + ' Tu avances, ' + u.prenom + '.';
  if (/merci/i.test(t)) return 'Avec plaisir, ' + u.prenom + '. Tu fais du bon travail. ' + list[1];
  return list[2] + ' Raconte-moi comment se passe ta journée ou ce qui rend les choses difficiles.';
}
function Assistant({ user, openSos }) {
  const [msgs, setMsgs] = useState([{ r: 'ai', t: 'Bonjour ' + user.prenom + ', je suis ton assistant Repère. Comment te sens-tu aujourd’hui ?' }]);
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const send = async (forced) => {
    const t = (typeof forced === 'string' ? forced : txt).trim();
    if (!t || busy) return;
    const next = [...msgs, { r: 'me', t }];
    setMsgs(next); setTxt(''); setBusy(true);
    if (CRISIS.test(t)) { setMsgs([...next, { r: 'ai', sos: true, t: 'Je suis inquiet pour toi et ce que tu ressens compte beaucoup. Ne reste pas seul(e) : appelle les secours ou une personne proche maintenant.' }]); return setBusy(false); }
    let out = '';
    if (AI_URL) {
      try {
        const r = await fetch(AI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ addiction: user.addiction, prenom: user.prenom, messages: next.slice(1).slice(-10).map((m) => ({ role: m.r === 'me' ? 'user' : 'assistant', content: m.t })) }) });
        out = (await r.json()).reply;
      } catch (e) {}
    }
    setMsgs([...next, { r: 'ai', t: out || localReply(t, user) }]);
    setBusy(false);
  };
  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <View style={s.aiHead}><Logo size={40} /><View style={{ marginLeft: 12 }}><Text style={s.procTitle}>Assistant Repère</Text><View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={s.online} /><Text style={{ color: C.mute, fontSize: 12.5 }}>toujours là pour toi</Text></View></View></View>
      <ScrollView ref={ref} contentContainerStyle={{ padding: 16, paddingBottom: 8 }} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: true })}>
        {msgs.map((m, i) => (
          <View key={i} style={[s.bub, m.r === 'me' ? s.bubMe : s.bubAi]}>
            <Text style={{ color: m.r === 'me' ? '#fff' : C.text, fontSize: 15.5, lineHeight: 22 }}>{m.t}</Text>
            {m.sos && <Btn kind="danger" icon="warning" label="Ouvrir SOS" onPress={openSos} small style={{ marginTop: 10 }} />}
          </View>
        ))}
        {busy && <Text style={{ color: C.mute, marginLeft: 6 }}>L’assistant écrit…</Text>}
      </ScrollView>
      {msgs.length < 3 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 8 }}>
        {['J’ai une envie', 'Je suis stressé(e)', 'J’ai craqué', 'Motive-moi'].map((q) => <Pressable key={q} style={s.sugg} onPress={() => send(q)}><Text style={s.suggTxt}>{q}</Text></Pressable>)}
      </ScrollView>}
      <View style={s.chatBar}>
        <TextInput style={s.chatIn} value={txt} onChangeText={setTxt} placeholder="Écris ton message…" placeholderTextColor={C.mute} multiline />
        <Press onPress={() => send()} style={s.send}><Icon name="send" size={19} color="#fff" /></Press>
      </View>
    </KeyboardAvoidingView>
  );
}

/* ---------- SOS (Algérie) ---------- */
function SOS({ visible, close, contact, saveContact }) {
  const [n, setN] = useState('');
  const [p, setP] = useState('');
  const [editing, setEditing] = useState(false);
  const has = !!contact?.phone && !editing;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.sosbg, paddingTop: StatusBar.currentHeight || 0 }}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          <Pressable onPress={close} style={s.backRow}><Icon name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Fermer</Text></Pressable>
          <View style={s.sosIco}><Icon name="warning" size={30} color="#fff" /></View>
          <Text style={[s.h1, { color: C.bad }]}>Besoin d’aide urgente ?</Text>
          <Text style={s.sub}>Si ta vie ou celle de quelqu’un d’autre est en danger, appelle maintenant. Tu n’es pas seul(e).</Text>
          <View style={s.card}>
            <View style={[s.rowC, { marginBottom: 12 }]}><Icon name="heart" size={20} color={C.bad} /><Text style={[s.secT2, { marginLeft: 8, marginBottom: 0 }]}>Mon contact de confiance</Text></View>
            {has ? (<>
              <View style={[s.rowC, { marginBottom: 14 }]}><Avatar user={{ prenom: contact.name || 'C' }} size={48} /><View style={{ flex: 1, marginLeft: 12 }}><Text style={s.procTitle}>{contact.name || 'Contact'}</Text><Text style={{ color: C.mute }}>{contact.phone}</Text></View></View>
              <Btn kind="danger" icon="call" label={'Appeler ' + (contact.name || 'mon contact')} onPress={() => call(contact.phone)} />
              <Pressable onPress={() => { setN(contact.name || ''); setP(contact.phone); setEditing(true); }} style={{ alignSelf: 'center', marginTop: 12 }}><Text style={{ color: C.lagon, fontWeight: '600' }}>Modifier ce contact</Text></Pressable>
            </>) : (<>
              <Text style={{ color: C.mute, lineHeight: 20, marginBottom: 12 }}>Ajoute une personne proche que tu pourras appeler en un clic quand ça devient difficile.</Text>
              <Field label="Prénom ou nom" icon="person-outline" value={n} onChangeText={setN} autoCapitalize="words" />
              <Field label="Téléphone" icon="call-outline" value={p} onChangeText={setP} keyboardType="phone-pad" placeholder="0555 00 00 00" />
              <Btn icon="save-outline" label="Enregistrer le contact" onPress={() => { if (p.trim().length < 6) return Alert.alert('Numéro invalide', 'Entre un numéro de téléphone valide.'); saveContact({ name: n.trim() || 'Contact', phone: p.trim() }); setEditing(false); }} />
            </>)}
          </View>
          <Text style={s.secT}>Numéros d’urgence · Algérie</Text>
          {NUMBERS.map(([l, num, ic]) => (
            <Press key={num} style={s.callRow} onPress={() => call(num)}>
              <Icon name={ic} size={22} color="#fff" /><Text style={s.callLbl}>{l}</Text><Text style={s.callNum}>{num}</Text>
            </Press>
          ))}
          <Text style={{ color: C.mute, marginTop: 14, lineHeight: 20 }}>Cette application ne remplace pas un professionnel de santé. Appelle toujours les secours en cas de danger immédiat.</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

/* ---------- Profil ---------- */
function Profile({ user, data, contact, saveContact, updateUser, pickPhoto, mode, setTheme, lock, setLockTarget, notif, setNotif, logout }) {
  const [edit, setEdit] = useState(false);
  const [cn, setCn] = useState(contact?.name || '');
  const [cp, setCp] = useState(contact?.phone || '');
  const [f, setF] = useState({ prenom: user.prenom, nom: user.nom, age: String(user.age), type: user.type, autre: user.type === 'Autre' ? user.addiction : '', perDay: String(user.habit?.perDay || ''), pack: String(user.habit?.pack || ''), week: String(user.habit?.week || '') });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const save = () => {
    const age = parseInt(f.age, 10);
    const add = f.type === 'Autre' ? f.autre.trim() : f.type;
    if (!f.prenom.trim() || !f.nom.trim()) return Alert.alert('Champs manquants', 'Entre ton nom et ton prénom.');
    if (!(age >= 10 && age <= 120)) return Alert.alert('Âge invalide', 'Entre un âge valide.');
    if (!add) return Alert.alert('Addiction', 'Précise ton addiction.');
    updateUser({ ...user, prenom: f.prenom.trim(), nom: f.nom.trim(), age, type: f.type, addiction: add, habit: { perDay: Number(f.perDay) || 0, pack: Number(f.pack) || 0, week: Number(f.week) || 0 } });
    setEdit(false);
  };
  const rows = [['person-outline', 'Nom', user.prenom + ' ' + user.nom], ['calendar-outline', 'Âge', user.age + ' ans'], ['medkit-outline', 'Addiction', user.addiction], ['wallet-outline', 'Économie / jour', dailyCost(user) > 0 ? money(dailyCost(user)) : 'Non renseignée'], ['mail-outline', 'Email', user.email], ['flame-outline', 'Série actuelle', data.streak + ' jours'], ['trophy-outline', 'Meilleure série', data.best + ' jours']];
  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <FadeIn style={{ alignItems: 'center', marginBottom: 18 }}>
        <Pressable onPress={pickPhoto}><Avatar user={user} size={104} /><View style={s.camBadge}><Icon name="camera" size={16} color="#fff" /></View></Pressable>
        <Text style={[s.h1, { marginTop: 12, marginBottom: 2 }]}>{user.prenom} {user.nom}</Text>
        <Text style={{ color: C.mute }}>{user.email}</Text>
      </FadeIn>
      <View style={s.card}>
        <View style={s.cardHead}><Text style={s.secT2}>Mes informations</Text>
          <Pressable onPress={() => setEdit(!edit)} style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name={edit ? 'close' : 'create-outline'} size={18} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700', marginLeft: 4 }}>{edit ? 'Annuler' : 'Modifier'}</Text></Pressable></View>
        {!edit ? rows.map(([ic, k, v]) => (
          <View key={k} style={s.row}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name={ic} size={18} color={C.mute} /><Text style={{ color: C.mute, marginLeft: 10 }}>{k}</Text></View><Text style={{ color: C.text, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 }}>{v}</Text></View>
        )) : <View style={{ marginTop: 10 }}>
          <Field label="Prénom" icon="person-outline" value={f.prenom} onChangeText={set('prenom')} autoCapitalize="words" />
          <Field label="Nom" icon="person-outline" value={f.nom} onChangeText={set('nom')} autoCapitalize="words" />
          <Field label="Âge" icon="calendar-outline" value={f.age} onChangeText={set('age')} keyboardType="number-pad" maxLength={3} />
          <Text style={s.label}>Type d’addiction</Text>
          <Chips value={f.type} onPick={set('type')} />
          {f.type === 'Autre' && <Field label="Précise ton addiction" icon="create-outline" value={f.autre} onChangeText={set('autre')} />}
          <HabitFields type={f.type} v={f} set={set} />
          <Btn icon="checkmark" label="Enregistrer" onPress={save} />
        </View>}
      </View>
      <View style={s.card}>
        <Text style={s.secT2}>Rappels motivants</Text>
        <Text style={s.hint}>Un message de motivation à la fréquence choisie, de 7 h à 23 h.</Text>
        <Seg items={[[20, 'timer-outline', '20 min'], [60, 'time-outline', '1 heure'], [0, 'notifications-off-outline', 'Aucun']]} value={notif} onPick={setNotif} />
      </View>
      <View style={s.card}>
        <Text style={s.secT2}>Apparence</Text>
        <Seg items={[['light', 'sunny-outline', 'Mode jour'], ['dark', 'moon-outline', 'Mode nuit']]} value={mode} onPick={setTheme} />
      </View>
      <View style={s.card}>
        <Text style={s.secT2}>Sécurité de l’application</Text>
        <Text style={s.hint}>Protège Repère par un code ou laisse-la ouverte.</Text>
        <Seg items={[['none', 'lock-open-outline', 'Ouverte'], ['pin', 'keypad-outline', 'PIN'], ['pattern', 'grid-outline', 'Schéma']]} value={lock.type} onPick={(k) => k !== lock.type && setLockTarget(k)} />
        {lock.type !== 'none' && <Pressable onPress={() => setLockTarget(lock.type)} style={{ marginTop: 12 }}><Text style={{ color: C.lagon, fontWeight: '600' }}>Changer mon code</Text></Pressable>}
      </View>
      <View style={s.card}>
        <Text style={s.secT2}>Contact de confiance</Text>
        <Text style={s.hint}>Il apparaît dans l’écran SOS pour être appelé en un clic.</Text>
        <Field label="Nom" icon="person-outline" value={cn} onChangeText={setCn} autoCapitalize="words" />
        <Field label="Téléphone" icon="call-outline" value={cp} onChangeText={setCp} keyboardType="phone-pad" placeholder="0555 00 00 00" />
        <Btn kind="ghost" icon="save-outline" label="Enregistrer le contact" onPress={() => { if (cp.trim().length < 6) return Alert.alert('Numéro invalide', 'Entre un numéro valide.'); saveContact({ name: cn.trim() || 'Contact', phone: cp.trim() }); Alert.alert('Enregistré', 'Ton contact apparaît maintenant dans SOS.'); }} />
      </View>
      <Btn kind="ghost" icon="log-out-outline" label="Se déconnecter" onPress={logout} />
    </ScrollView>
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
        <View style={s.keypad}>{keys.map((k, i) => k === '' ? <View key={i} style={s.key} /> : (
          <Pressable key={i} style={({ pressed }) => [s.key, s.keyOn, pressed && { backgroundColor: C.soft }]} onPress={() => (k === 'del' ? setPin(pin.slice(0, -1)) : pin.length < 4 && setPin(pin + k))}>
            {k === 'del' ? <Icon name="backspace-outline" size={26} color={C.text} /> : <Text style={s.keyTxt}>{k}</Text>}
          </Pressable>))}</View>
      </View>
    );
  }
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={s.grid}>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const n = seq.indexOf(i); return (
        <Pressable key={i} style={s.cell} onPress={() => n < 0 && setSeq([...seq, i])}>
          <View style={[s.patDot, n >= 0 && { backgroundColor: C.lagon, borderColor: C.lagon }]}>{n >= 0 && <Text style={{ color: '#fff', fontWeight: '800' }}>{n + 1}</Text>}</View>
        </Pressable>); })}</View>
      <View style={[s.btnRow, { marginTop: 10 }]}>
        <Btn kind="ghost" icon="refresh" label="Effacer" onPress={() => setSeq([])} small />
        <Btn icon="checkmark" label="Valider" disabled={seq.length < 4} onPress={() => onComplete(seq.join(''))} small />
      </View>
      <Text style={{ color: C.mute, marginTop: 12 }}>Touche au moins 4 points dans l’ordre de ton choix.</Text>
    </View>
  );
}
function Unlock({ lock, onOk, logout }) {
  const [err, setErr] = useState(0);
  const check = async (code) => { if ((await hash('lock:' + code)) === lock.h) onOk(); else setErr((e) => e + 1); };
  return (
    <SafeAreaView style={[s.fill, { backgroundColor: C.bg, justifyContent: 'center', padding: 20 }]}>
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <Logo size={72} />
        <Text style={[s.h1, { marginTop: 14 }]}>Repère est verrouillé</Text>
        <Text style={[s.sub, { marginBottom: 6 }, err > 0 && { color: C.bad }]}>{err > 0 ? 'Code incorrect, réessaie.' : lock.type === 'pin' ? 'Entre ton code PIN' : 'Dessine ton schéma'}</Text>
      </View>
      <LockPad key={err} mode={lock.type} onComplete={check} />
      <Pressable onPress={logout} style={{ alignItems: 'center', marginTop: 24 }}><Text style={{ color: C.lagon, fontWeight: '600' }}>Code oublié ? Se déconnecter</Text></Pressable>
    </SafeAreaView>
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
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 20, paddingTop: 20 + (StatusBar.currentHeight || 0) }}>
        <Pressable onPress={close} style={s.backRow}><Icon name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Annuler</Text></Pressable>
        <View style={{ alignItems: 'center', marginVertical: 20 }}>
          <View style={s.lockIco}><Icon name="shield-checkmark" size={30} color="#fff" /></View>
          <Text style={s.h1}>Verrouillage</Text><Text style={s.sub}>{title}</Text>
          {!!msg && <Text style={{ color: C.bad, marginBottom: 6 }}>{msg}</Text>}
        </View>
        <LockPad key={step + err} mode={mode} onComplete={onCode} />
      </SafeAreaView>
    </Modal>
  );
}

/* ---------- Application ---------- */
function applyTheme(m) { Object.assign(C, m === 'dark' ? DARK : LIGHT); s = makeStyles(); }

export default function App() {
  const [mode, setMode] = useState(() => { const m = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'; applyTheme(m); return m; });
  const [screen, setScreen] = useState('loading');
  const [user, setUser] = useState(null);
  const [data, setDataState] = useState({ streak: 0, best: 0, last: null });
  const [tab, setTab] = useState('home');
  const [proc, setProc] = useState(null);
  const [sos, setSos] = useState(false);
  const [contact, setContact] = useState(null);
  const [lock, setLock] = useState({ type: 'none' });
  const [locked, setLocked] = useState(false);
  const [lockTarget, setLockTarget] = useState(null);
  const [notif, setNotifState] = useState(20);
  const lockRef = useRef(lock); lockRef.current = lock;
  const userRef = useRef(null); userRef.current = user;
  const notifRef = useRef(20); notifRef.current = notif;
  const schedRef = useRef(0);

  const reschedule = (u, every) => { schedRef.current = Date.now(); setupNotifications(u, every); };
  const setTheme = (m) => { applyTheme(m); store.set('theme', m); setMode(m); };
  const enter = async (u, restore) => {
    const d = await store.get('data:' + u.email, { streak: 0, best: 0, last: null });
    if (d.last && Date.now() - d.last > 2 * DAY) { d.streak = 0; d.last = null; }
    await store.set('session', u.email);
    const c = await store.get('contact:' + u.email, null);
    setContact(typeof c === 'string' ? (c ? { name: 'Contact', phone: c } : null) : c);
    const lk = await store.get('lock:' + u.email, { type: 'none' });
    const nf = await store.get('notif:' + u.email, 20);
    setLock(lk); setLocked(!!restore && lk.type !== 'none'); setNotifState(nf);
    setUser(u); setDataState(d); setTab('home'); setScreen('app');
    reschedule(u, nf);
  };
  const setData = (d) => { setDataState(d); store.set('data:' + user.email, d); };
  const updateUser = async (nu, silent) => {
    const users = await store.get('users', []);
    await store.set('users', users.map((x) => (x.email === nu.email ? nu : x)));
    setUser(nu); reschedule(nu, notifRef.current);
    if (!silent) Alert.alert('Enregistré', 'Tes informations ont été mises à jour.');
  };
  const saveContact = (c) => { setContact(c); store.set('contact:' + user.email, c); };
  const saveLock = (l) => { setLock(l); store.set('lock:' + user.email, l); setLockTarget(null); };
  const setNotif = (v) => { setNotifState(v); store.set('notif:' + user.email, v); reschedule(user, v); };
  const logout = async () => { await store.set('session', null); try { await Notifications?.cancelAllScheduledNotificationsAsync(); } catch (e) {} setLocked(false); setScreen('auth'); };

  const getPhoto = async (cam) => {
    try {
      leaveApp();
      let r;
      if (cam) {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) return Alert.alert('Permission', 'Autorise l’appareil photo dans les réglages du téléphone.');
        r = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.5 });
      } else r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.5 });
      if (r.canceled) return;
      const dest = FileSystem.documentDirectory + 'photo_' + Date.now() + '.jpg';
      await FileSystem.copyAsync({ from: r.assets[0].uri, to: dest });
      updateUser({ ...userRef.current, photo: dest }, true);
    } catch (e) { Alert.alert('Erreur', 'Impossible d’ajouter la photo.'); }
  };
  const pickPhoto = () => Alert.alert('Photo de profil', 'Choisis une source', [
    { text: 'Prendre une photo', onPress: () => getPhoto(true) },
    { text: 'Choisir dans la galerie', onPress: () => getPhoto(false) },
    ...(user.photo ? [{ text: 'Supprimer la photo', style: 'destructive', onPress: () => updateUser({ ...user, photo: null }, true) }] : []),
    { text: 'Annuler', style: 'cancel' }]);

  useEffect(() => {
    (async () => {
      const th = await store.get('theme', null);
      if (th) { applyTheme(th); setMode(th); }
      const email = await store.get('session', null);
      const users = await store.get('users', []);
      const u = users.find((x) => x.email === email);
      if (u) return enter(u, true);
      setScreen((await store.get('seen', false)) ? 'auth' : 'onboarding');
    })();
  }, []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background' && lockRef.current.type !== 'none' && !skipLock) setLocked(true);
      if (st === 'active') { skipLock = false; if (userRef.current && Date.now() - schedRef.current > 3 * 3600 * 1000) reschedule(userRef.current, notifRef.current); }
    });
    return () => sub.remove();
  }, []);

  const bar = (light) => <StatusBar barStyle={light ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />;
  if (screen === 'loading') return <LinearGradient colors={['#08111A', '#1B6577']} style={[s.fill, { alignItems: 'center', justifyContent: 'center' }]}>{bar(true)}<Logo size={110} /></LinearGradient>;
  if (screen === 'onboarding') return <>{bar(true)}<Onboarding onDone={async () => { await store.set('seen', true); setScreen('auth'); }} /></>;
  if (screen === 'auth') return <>{bar(true)}<Auth onAuth={enter} /></>;
  if (locked) return <>{bar(mode === 'dark')}<Unlock lock={lock} onOk={() => setLocked(false)} logout={logout} /></>;

  const tabs = [['home', 'Accueil', 'home'], ['help', 'Aide', 'leaf'], ['map', 'Carte', 'location'], ['ai', 'Assistant', 'chatbubbles'], ['me', 'Profil', 'person']];
  return (
    <SafeAreaView style={[s.fill, { backgroundColor: C.bg, paddingTop: StatusBar.currentHeight || 0 }]}>
      {bar(mode === 'dark')}
      <View style={s.topbar}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><Logo size={34} /><Text style={s.topBrand}>Repère</Text></View>
        <Press style={s.sosPill} onPress={() => setSos(true)}><Icon name="warning" size={16} color="#fff" /><Text style={s.sosTxt}>SOS</Text></Press>
      </View>
      <View style={s.fill}>
        {tab !== 'ai' && <FadeIn key={tab + (proc ? proc.id : '')} style={s.fill}>
          {tab === 'home' && <Home user={user} data={data} setData={setData} go={(k) => { setProc(null); setTab(k); }} />}
          {tab === 'help' && (proc ? <ProcDetail p={proc} back={() => setProc(null)} /> : <Help open={setProc} />)}
          {tab === 'map' && <MapTab />}
          {tab === 'me' && <Profile user={user} data={data} contact={contact} saveContact={saveContact} updateUser={updateUser} pickPhoto={pickPhoto} mode={mode} setTheme={setTheme} lock={lock} setLockTarget={setLockTarget} notif={notif} setNotif={setNotif} logout={logout} />}
        </FadeIn>}
        <View style={[s.fill, tab !== 'ai' && { display: 'none' }]}><Assistant user={user} openSos={() => setSos(true)} /></View>
      </View>
      <View style={s.tabbar}>
        {tabs.map(([k, l, i]) => {
          const on = tab === k;
          return (
            <Pressable key={k} style={s.tab} onPress={() => { setTab(k); setProc(null); }}>
              <View style={[s.tabPill, on && { backgroundColor: C.soft }]}><Icon name={on ? i : i + '-outline'} size={22} color={on ? C.lagon : C.mute} /></View>
              <Text style={[s.tabTxt, { color: on ? C.lagon : C.mute, fontWeight: on ? '800' : '500' }]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
      <SOS visible={sos} close={() => setSos(false)} contact={contact} saveContact={saveContact} />
      {!!lockTarget && <LockSetup target={lockTarget} lock={lock} close={() => setLockTarget(null)} save={saveLock} />}
    </SafeAreaView>
  );
}

/* ---------- Styles ---------- */
const makeStyles = () => {
  const sh = { shadowColor: C.shadow, shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 };
  return StyleSheet.create({
    fill: { flex: 1 },
    page: { padding: 20, paddingBottom: 30 },
    skipRow: { height: 50, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 24 },
    slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
    ring: { width: 150, height: 150, borderRadius: 75, borderWidth: 2, borderColor: 'rgba(242,177,52,0.5)', backgroundColor: 'rgba(242,177,52,0.08)', alignItems: 'center', justifyContent: 'center' },
    slideTitle: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center', marginTop: 34, marginBottom: 14, letterSpacing: -0.3 },
    slideTxt: { color: '#A9C0D1', fontSize: 16, lineHeight: 24, textAlign: 'center' },
    dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 22 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.28)', marginHorizontal: 4 },
    authHead: { alignItems: 'center', paddingTop: (StatusBar.currentHeight || 24) + 28, paddingBottom: 54 },
    authBrand: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 12, letterSpacing: -0.5 },
    authTag: { color: '#A9C0D1', marginTop: 4, fontSize: 14.5 },
    sheet: { flex: 1, marginTop: -26, backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: 36 },
    stepRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
    stepBar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: C.line },
    btnRow: { flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
    h1: { fontSize: 27, fontWeight: '800', color: C.ink, marginBottom: 6, letterSpacing: -0.4 },
    sub: { color: C.mute, fontSize: 15, marginBottom: 20, lineHeight: 21 },
    hint: { color: C.mute, fontSize: 13.5, marginBottom: 12, lineHeight: 19 },
    label: { color: C.ink, fontWeight: '700', marginBottom: 7, fontSize: 13.5 },
    inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14 },
    inputIn: { flex: 1, paddingVertical: 13, fontSize: 16, color: C.text },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 22, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card },
    chipOn: { backgroundColor: C.lagon, borderColor: C.lagon },
    chipTxt: { color: C.text, fontWeight: '600' },
    btn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 22 },
    btnGhost: { borderWidth: 1.5, borderColor: C.lagon, backgroundColor: 'transparent' },
    btnTxt: { fontSize: 16, fontWeight: '700' },
    or: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
    orLine: { flex: 1, height: 1, backgroundColor: C.line },
    google: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 16, paddingVertical: 14 },
    hRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
    hi: { color: C.mute, fontSize: 14.5 },
    hello: { fontSize: 28, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
    hero: { borderRadius: 28, padding: 22, alignItems: 'center', ...sh, shadowOpacity: 0.22 },
    heroTag: { color: 'rgba(255,255,255,0.75)', fontWeight: '700', fontSize: 12, letterSpacing: 1.4, marginBottom: 14 },
    heroNum: { color: '#fff', fontSize: 62, fontWeight: '800', lineHeight: 68, letterSpacing: -1 },
    heroLbl: { color: 'rgba(255,255,255,0.8)', fontSize: 16, marginTop: -2 },
    heroFoot: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 20, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, paddingVertical: 12 },
    heroStat: { flex: 1, alignItems: 'center' },
    heroStatV: { color: '#fff', fontSize: 18, fontWeight: '800' },
    heroStatL: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },
    heroDiv: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
    card: { backgroundColor: C.card, borderRadius: 20, padding: 16, marginTop: 14, marginBottom: 2, borderWidth: 1, borderColor: C.line, ...sh },
    cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    rowC: { flexDirection: 'row', alignItems: 'center' },
    tile: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    tileSm: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
    cardLbl: { color: C.mute, fontSize: 13.5, marginLeft: 12 },
    bigMoney: { color: C.ink, fontSize: 26, fontWeight: '800', marginLeft: 12, letterSpacing: -0.5 },
    statRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
    statBox: { flex: 1, backgroundColor: C.bg, borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
    statV: { color: C.ink, fontWeight: '800', fontSize: 13.5 },
    statL: { color: C.mute, fontSize: 11.5, marginTop: 2 },
    avoid: { flexDirection: 'row', alignItems: 'center', marginTop: 12, alignSelf: 'flex-start', backgroundColor: C.soft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 },
    secT: { color: C.mute, fontWeight: '800', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', marginTop: 20, marginBottom: 10 },
    secT2: { color: C.ink, fontWeight: '800', fontSize: 16.5, marginBottom: 8 },
    ms: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card, marginRight: 8 },
    quote: { flexDirection: 'row', backgroundColor: C.soft, borderRadius: 18, padding: 16, alignItems: 'flex-start', gap: 12 },
    quoteTxt: { flex: 1, color: C.ink, fontSize: 16.5, lineHeight: 24, fontWeight: '600' },
    qaRow: { flexDirection: 'row', gap: 10 },
    qa: { flex: 1, alignItems: 'center', backgroundColor: C.card, borderRadius: 18, paddingVertical: 16, borderWidth: 1, borderColor: C.line, ...sh },
    qaTxt: { color: C.text, fontWeight: '700', marginTop: 8, fontSize: 13 },
    banner: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, padding: 20, ...sh, shadowOpacity: 0.2 },
    bannerT: { color: '#fff', fontSize: 19, fontWeight: '800' },
    bannerS: { color: 'rgba(255,255,255,0.78)', marginTop: 4, lineHeight: 19 },
    bannerBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.beacon, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
    proc: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 20, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: C.line, ...sh },
    procTitle: { fontSize: 16.5, fontWeight: '800', color: C.ink },
    procDesc: { color: C.mute, marginTop: 2, fontSize: 13.5, lineHeight: 18 },
    durChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.bg, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 },
    durTxt: { color: C.mute, fontWeight: '700', fontSize: 12 },
    backRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    step: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.line },
    stepNum: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    stepTxt: { flex: 1, color: C.text, fontSize: 15.5, lineHeight: 22 },
    orb: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: C.lagon, opacity: 0.9 },
    orbOuter: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: C.lagon, opacity: 0.2 },
    orbTxt: { color: '#fff', fontSize: 22, fontWeight: '800' },
    topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 },
    topBrand: { fontSize: 21, fontWeight: '800', color: C.ink, marginLeft: 10, letterSpacing: -0.3 },
    sosPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bad, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 9, shadowColor: C.bad, shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
    sosTxt: { color: '#fff', fontWeight: '800', marginLeft: 6, letterSpacing: 0.6 },
    tabbar: { flexDirection: 'row', backgroundColor: C.card, marginHorizontal: 12, marginBottom: 10, marginTop: 4, borderRadius: 26, paddingVertical: 8, borderWidth: 1, borderColor: C.line, ...sh, shadowOpacity: 0.14 },
    tab: { flex: 1, alignItems: 'center' },
    tabPill: { width: 52, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    tabTxt: { fontSize: 11, marginTop: 2 },
    aiHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
    online: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.ok, marginRight: 6 },
    bub: { maxWidth: '84%', padding: 14, borderRadius: 20, marginBottom: 10 },
    bubMe: { alignSelf: 'flex-end', backgroundColor: C.lagon, borderBottomRightRadius: 5 },
    bubAi: { alignSelf: 'flex-start', backgroundColor: C.card, borderBottomLeftRadius: 5, borderWidth: 1, borderColor: C.line },
    sugg: { backgroundColor: C.soft, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, marginRight: 8 },
    suggTxt: { color: C.lagon, fontWeight: '700' },
    chatBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, gap: 10 },
    chatIn: { flex: 1, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 11, fontSize: 15.5, color: C.text, maxHeight: 110 },
    send: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center' },
    sosIco: { width: 62, height: 62, borderRadius: 31, backgroundColor: C.bad, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
    callRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bad, borderRadius: 18, padding: 18, marginBottom: 10 },
    callLbl: { flex: 1, color: '#fff', fontWeight: '700', fontSize: 16, marginLeft: 12 },
    callNum: { color: '#fff', fontWeight: '800', fontSize: 22 },
    avatarWrap: { alignItems: 'center' },
    camBadge: { position: 'absolute', right: 0, bottom: 2, width: 34, height: 34, borderRadius: 17, backgroundColor: C.lagon, borderWidth: 3, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.line },
    seg: { flexDirection: 'row', backgroundColor: C.bg, borderRadius: 14, padding: 4 },
    segBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 11 },
    segOn: { backgroundColor: C.lagon },
    lockIco: { width: 66, height: 66, borderRadius: 33, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
    dotsRow: { flexDirection: 'row', gap: 16, marginBottom: 22 },
    pinDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: C.mute },
    keypad: { width: 276, flexDirection: 'row', flexWrap: 'wrap' },
    key: { width: 78, height: 78, borderRadius: 39, margin: 7, alignItems: 'center', justifyContent: 'center' },
    keyOn: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
    keyTxt: { fontSize: 28, fontWeight: '600', color: C.text },
    grid: { width: 252, flexDirection: 'row', flexWrap: 'wrap' },
    cell: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
    patDot: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: C.mute, alignItems: 'center', justifyContent: 'center' },
  });
};
let s = makeStyles();
