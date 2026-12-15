import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Animated, Easing, Alert, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, StatusBar, Dimensions, Linking, Modal, AppState, Appearance } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as Google from 'expo-auth-session/providers/google';

WebBrowser.maybeCompleteAuthSession();
const isGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
// Les notifications sont chargées à la demande : Expo Go (Android) ne les supporte plus, l'APK oui.
let Notifications = null;
if (!(isGo && Platform.OS === 'android')) {
  try {
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowAlert: true, shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
  } catch (e) { Notifications = null; }
}

/* ---------- Thème ---------- */
const LIGHT = { ink: '#10243B', deep: '#10243B', hero: '#10243B', lagon: '#1F7A8C', mist: '#EEF3F7', white: '#FFFFFF', card: '#FFFFFF', beacon: '#F2B134', text: '#1B2B3A', mute: '#6B7C8C', line: '#DCE5EC', ok: '#2E9D6B', bad: '#C8453B', sosbg: '#FFF4F3' };
const DARK = { ink: '#F1F5F9', deep: '#08111A', hero: '#12303F', lagon: '#3AA8BD', mist: '#0C1620', white: '#FFFFFF', card: '#15242F', beacon: '#F2B134', text: '#E3EAF0', mute: '#8DA2B5', line: '#25384A', ok: '#46C28B', bad: '#E5645A', sosbg: '#2A1517' };
const C = { ...LIGHT };
const W = Dimensions.get('window').width;

/* ---------- Données ---------- */
const AICON = { Cigarette: 'flame-outline', Cannabis: 'leaf-outline', Paris: 'cash-outline', Autre: 'ellipsis-horizontal-circle-outline' };
const ADDICTIONS = ['Cigarette', 'Cannabis', 'Paris', 'Autre'];
const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365];
const PWD_RULES = [[/.{8,}/, '8 caractères minimum'], [/[A-Z]/, 'Une majuscule'], [/\d/, 'Un chiffre'], [/[^A-Za-z0-9]/, 'Un caractère spécial']];
const SLIDES = [
  { icon: 'compass-outline', title: 'Un repère pour avancer', text: 'Repère t’accompagne chaque jour pour arrêter n’importe quelle addiction, à ton rythme.' },
  { icon: 'leaf-outline', title: 'Des outils face à l’envie', text: 'Respiration, ancrage, relaxation : 7 techniques simples à utiliser dès que l’envie monte.' },
  { icon: 'flame-outline', title: 'Compte tes jours', text: 'Valide chaque jour, suis ta série et reçois des messages qui te motivent.' },
];
const MSG = {
  Cigarette: ['Chaque jour sans cigarette, tes poumons se réparent.', 'L’envie dure 3 minutes. Respire, elle va passer.', 'Tu économises de l’argent et tu gagnes du souffle.'],
  Cannabis: ['Ta mémoire et ta motivation reviennent jour après jour.', 'Une envie n’est qu’une vague : laisse-la passer.', 'Ton sommeil s’améliore chaque nuit sans cannabis.'],
  Paris: ['Chaque pari évité est de l’argent qui reste à toi.', 'Le jeu ne rend jamais ce qu’il prend. Tu l’as compris.', 'Bloque l’accès aux sites : tu protèges ton avenir.'],
  Autre: ['Tu es plus fort que ton envie.', 'Un jour à la fois : c’est comme ça qu’on gagne.', 'Fier de toi pour chaque effort d’aujourd’hui.'],
};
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

async function setupNotifications(addiction) {
  if (!Notifications) return;
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'Motivation', importance: Notifications.AndroidImportance.HIGH });
    await Notifications.cancelAllScheduledNotificationsAsync();
    const list = MSG[addiction] || MSG.Autre;
    const hours = [9, 14, 20];
    for (let i = 0; i < hours.length; i++) {
      await Notifications.scheduleNotificationAsync({ content: { title: 'Repère', body: list[i % list.length] }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: hours[i], minute: 0 } });
    }
  } catch (e) {}
}

/* ---------- Composants ---------- */
const Btn = ({ label, onPress, kind = 'primary', disabled, style, icon }) => (
  <TouchableOpacity activeOpacity={0.85} disabled={disabled} onPress={onPress} style={[s.btn, kind === 'ghost' && s.btnGhost, kind === 'beacon' && { backgroundColor: C.beacon }, disabled && { opacity: 0.45 }, style]}>
    {!!icon && <Ionicons name={icon} size={19} color={kind === 'ghost' ? C.lagon : kind === 'beacon' ? '#10243B' : '#fff'} style={{ marginRight: 8 }} />}
    <Text style={[s.btnTxt, kind === 'ghost' && { color: C.lagon }, kind === 'beacon' && { color: '#10243B' }]}>{label}</Text>
  </TouchableOpacity>
);
const Field = ({ label, icon, secureTextEntry, ...p }) => {
  const [hide, setHide] = useState(!!secureTextEntry);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <View style={s.inputWrap}>
        {!!icon && <Ionicons name={icon} size={19} color={C.mute} style={{ marginRight: 10 }} />}
        <TextInput placeholderTextColor={C.mute} style={s.inputIn} autoCapitalize="none" secureTextEntry={hide} {...p} />
        {!!secureTextEntry && <TouchableOpacity onPress={() => setHide(!hide)}><Ionicons name={hide ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.mute} /></TouchableOpacity>}
      </View>
    </View>
  );
};
const Seg = ({ items, value, onPick }) => (
  <View style={s.seg}>{items.map(([k, ic, l]) => (
    <TouchableOpacity key={k} style={[s.segBtn, value === k && s.segOn]} onPress={() => onPick(k)}>
      <Ionicons name={ic} size={17} color={value === k ? '#fff' : C.mute} /><Text style={{ color: value === k ? '#fff' : C.mute, fontWeight: '600', marginLeft: 6 }}>{l}</Text>
    </TouchableOpacity>))}</View>
);

function Onboarding({ onDone }) {
  const [i, setI] = useState(0);
  const sl = SLIDES[i], last = i === SLIDES.length - 1;
  return (
    <SafeAreaView style={[s.fill, { backgroundColor: C.deep }]}>
      <View style={s.skipRow}>{!last && <TouchableOpacity onPress={onDone}><Text style={{ color: '#9FB6C8', fontSize: 15 }}>Passer</Text></TouchableOpacity>}</View>
      <View style={s.slide}>
        <View style={s.ring}><Ionicons name={sl.icon} size={72} color={C.beacon} /></View>
        <Text style={s.slideTitle}>{sl.title}</Text>
        <Text style={s.slideTxt}>{sl.text}</Text>
      </View>
      <View style={{ padding: 24 }}>
        <View style={s.dots}>{SLIDES.map((_, k) => <View key={k} style={[s.dot, k === i && { backgroundColor: C.beacon, width: 26 }]} />)}</View>
        <Btn kind="beacon" label={last ? 'Commencer' : 'Suivant'} onPress={() => (last ? onDone() : setI(i + 1))} />
      </View>
    </SafeAreaView>
  );
}

const GoogleBtn = ({ onPress, disabled }) => (
  <TouchableOpacity style={s.google} disabled={disabled} onPress={onPress}>
    <Ionicons name="logo-google" size={20} color="#4285F4" style={{ marginRight: 10 }} />
    <Text style={{ color: C.text, fontWeight: '600', fontSize: 16 }}>Continuer avec Google</Text>
  </TouchableOpacity>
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
  const set = (k) => (v) => setF({ ...f, [k]: v });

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
    <SafeAreaView style={[s.fill, { backgroundColor: C.mist }]}>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
          <View style={s.brandRow}><Ionicons name="compass" size={26} color={C.lagon} /><Text style={s.brand}>Repère</Text></View>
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
                <TouchableOpacity key={a} onPress={() => set('addiction')(a)} style={[s.chip, f.addiction === a && s.chipOn]}>
                  <Ionicons name={AICON[a]} size={16} color={f.addiction === a ? '#fff' : C.lagon} /><Text style={[s.chipTxt, f.addiction === a && { color: '#fff' }]}>{a}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {f.addiction === 'Autre' && <Field label="Précise ton addiction" icon="create-outline" value={f.autre} onChangeText={set('autre')} placeholder="Ex. réseaux sociaux, sucre…" />}
          </>}

          <Field label="Email" icon="mail-outline" value={f.email} onChangeText={set('email')} keyboardType="email-address" editable={!google} />
          {!google && <Field label="Mot de passe" icon="lock-closed-outline" value={f.pwd} onChangeText={set('pwd')} secureTextEntry />}
          {mode === 'signup' && !google && <>
            <View style={{ marginBottom: 14 }}>
              {PWD_RULES.map(([r, t]) => (
                <Text key={t} style={{ color: r.test(f.pwd) ? C.ok : C.mute, fontSize: 13, marginBottom: 2 }}>{r.test(f.pwd) ? '✓' : '○'}  {t}</Text>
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
          <TouchableOpacity onPress={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setGoogle(false); }} style={{ marginTop: 22, alignItems: 'center' }}>
            <Text style={{ color: C.lagon, fontWeight: '600' }}>{mode === 'signup' ? 'J’ai déjà un compte' : 'Je n’ai pas de compte'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  const plusOne = () => setData({ ...data, streak: data.streak + 1, best: Math.max(data.best, data.streak + 1), last: Date.now() });
  const relapse = () => Alert.alert('Tout le monde trébuche', 'Remettre le compteur à 0 ? Ce n’est pas un échec, c’est un nouveau départ.', [
    { text: 'Annuler', style: 'cancel' }, { text: 'Recommencer', style: 'destructive', onPress: () => setData({ ...data, streak: 0, last: null }) }]);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={s.hRow}>
        <View style={{ flex: 1 }}><Text style={s.hello}>Bonjour {user.prenom}</Text><Text style={s.subTight}>Objectif : arrêter {user.addiction.toLowerCase()}</Text></View>
        <View style={s.avatarSm}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>{user.prenom[0]?.toUpperCase()}</Text></View>
      </View>
      <View style={s.hero}>
        <View style={s.flameBadge}><Ionicons name="flame" size={22} color={C.beacon} /></View>
        <Text style={s.heroNum}>{data.streak}</Text>
        <Text style={s.heroLbl}>{data.streak > 1 ? 'jours consécutifs' : 'jour'}</Text>
        <View style={s.bar}><View style={[s.barFill, { width: `${pct * 100}%` }]} /></View>
        <Text style={{ color: '#9FB6C8', marginTop: 8 }}>Prochain repère : {next} jours · Record : {data.best}</Text>
      </View>
      <Btn kind="beacon" icon={canCheck ? 'add-circle-outline' : 'time-outline'} label={canCheck ? '+1 jour : je tiens bon' : `Prochain +1 dans ${fmt(data.last + DAY - now)}`} disabled={!canCheck} onPress={plusOne} style={{ marginTop: 16 }} />
      <View style={s.msRow}>{MILESTONES.slice(0, 7).map((m) => (
        <View key={m} style={[s.ms, data.best >= m && { backgroundColor: C.beacon, borderColor: C.beacon }]}>
          <Ionicons name="trophy" size={14} color={data.best >= m ? '#10243B' : C.mute} /><Text style={{ fontSize: 12, fontWeight: '700', color: data.best >= m ? '#10243B' : C.mute }}>{m}j</Text>
        </View>))}</View>
      <View style={s.quote}><Ionicons name="chatbox-ellipses-outline" size={20} color={C.lagon} style={{ marginBottom: 6 }} /><Text style={s.quoteTxt}>{msg}</Text></View>
      <Text style={s.secT}>Accès rapide</Text>
      <View style={s.qaRow}>{[['leaf', 'Respirer', 'help'], ['chatbubbles', 'Assistant', 'ai'], ['location', 'Carte', 'map']].map(([i, l, k]) => (
        <TouchableOpacity key={k} style={s.qa} onPress={() => go(k)} activeOpacity={0.85}><Ionicons name={i} size={24} color={C.lagon} /><Text style={s.qaTxt}>{l}</Text></TouchableOpacity>))}</View>
      <Btn icon="alert-circle-outline" label="J’ai une envie, aide-moi" onPress={() => go('help')} />
      <TouchableOpacity onPress={relapse} style={{ alignItems: 'center', marginTop: 18, flexDirection: 'row', justifyContent: 'center' }}><Ionicons name="refresh-outline" size={16} color={C.mute} /><Text style={{ color: C.mute, marginLeft: 6, textDecorationLine: 'underline' }}>J’ai craqué</Text></TouchableOpacity>
    </ScrollView>
  );
}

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
      <View style={{ height: 230, justifyContent: 'center' }}>
        <Animated.View style={[s.orb, { transform: [{ scale: sc }] }]} />
        <Text style={s.orbTxt}>{label}</Text>
      </View>
      <Text style={{ color: C.mute, marginBottom: 12 }}>Cycles : {n}</Text>
      <Btn label={run ? 'Arrêter' : 'Démarrer'} kind={run ? 'ghost' : 'primary'} onPress={() => { setN(0); setRun(!run); }} style={{ width: 200 }} />
    </View>
  );
}

function Help({ open }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={s.h1}>Face à l’envie</Text>
      <Text style={s.sub}>Choisis une technique et suis le guide.</Text>
      {PROCS.map((p) => (
        <TouchableOpacity key={p.id} style={s.proc} onPress={() => open(p)} activeOpacity={0.85}>
          <View style={s.icoBox}><Ionicons name={p.icon} size={24} color={C.lagon} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.procTitle}>{p.title}</Text>
            <Text style={{ color: C.mute, marginTop: 2 }}>{p.desc}</Text>
          </View>
          <Text style={{ color: C.lagon, fontWeight: '700' }}>{p.dur}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

function ProcDetail({ p, back }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <TouchableOpacity onPress={back}><Text style={{ color: C.lagon, fontWeight: '700', marginBottom: 14 }}>‹ Retour</Text></TouchableOpacity>
      <View style={[s.icoBox, { marginBottom: 12 }]}><Ionicons name={p.icon} size={26} color={C.lagon} /></View><Text style={s.h1}>{p.title}</Text>
      <Text style={s.sub}>{p.desc}</Text>
      {p.breath && <Breath p={p.breath} />}
      {p.steps.map((t, i) => (
        <View key={i} style={s.step}><View style={s.stepNum}><Text style={{ color: C.white, fontWeight: '700' }}>{i + 1}</Text></View><Text style={{ flex: 1, color: C.text, fontSize: 16, lineHeight: 22 }}>{t}</Text></View>
      ))}
    </ScrollView>
  );
}

function Profile({ user, data, contact, saveContact, updateUser, mode, setTheme, lock, setLockTarget, logout }) {
  const [c, setC] = useState(contact || '');
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ prenom: user.prenom, nom: user.nom, age: String(user.age), type: user.type, autre: user.type === 'Autre' ? user.addiction : '' });
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const save = () => {
    const age = parseInt(f.age, 10);
    const add = f.type === 'Autre' ? f.autre.trim() : f.type;
    if (!f.prenom.trim() || !f.nom.trim()) return Alert.alert('Champs manquants', 'Entre ton nom et ton prénom.');
    if (!(age >= 10 && age <= 120)) return Alert.alert('Âge invalide', 'Entre un âge valide.');
    if (!add) return Alert.alert('Addiction', 'Précise ton addiction.');
    updateUser({ ...user, prenom: f.prenom.trim(), nom: f.nom.trim(), age, type: f.type, addiction: add });
    setEdit(false);
  };
  const rows = [['person-outline', 'Nom', user.prenom + ' ' + user.nom], ['calendar-outline', 'Âge', user.age + ' ans'], ['medkit-outline', 'Addiction', user.addiction], ['mail-outline', 'Email', user.email], ['flame-outline', 'Série actuelle', data.streak + ' jours'], ['trophy-outline', 'Meilleure série', data.best + ' jours']];
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={s.avatar}><Text style={{ color: '#fff', fontSize: 32, fontWeight: '700' }}>{user.prenom[0]?.toUpperCase()}</Text></View>
      <View style={s.card}>
        <View style={s.cardHead}><Text style={s.secT2}>Mes informations</Text>
          <TouchableOpacity onPress={() => setEdit(!edit)} style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name={edit ? 'close' : 'create-outline'} size={18} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700', marginLeft: 4 }}>{edit ? 'Annuler' : 'Modifier'}</Text></TouchableOpacity></View>
        {!edit ? rows.map(([ic, k, v]) => (
          <View key={k} style={s.row}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name={ic} size={18} color={C.mute} /><Text style={{ color: C.mute, marginLeft: 10 }}>{k}</Text></View><Text style={{ color: C.text, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 }}>{v}</Text></View>
        )) : <View style={{ marginTop: 10 }}>
          <Field label="Prénom" icon="person-outline" value={f.prenom} onChangeText={set('prenom')} autoCapitalize="words" />
          <Field label="Nom" icon="person-outline" value={f.nom} onChangeText={set('nom')} autoCapitalize="words" />
          <Field label="Âge" icon="calendar-outline" value={f.age} onChangeText={set('age')} keyboardType="number-pad" maxLength={3} />
          <Text style={s.label}>Type d’addiction</Text>
          <View style={s.chips}>{ADDICTIONS.map((a) => (
            <TouchableOpacity key={a} onPress={() => set('type')(a)} style={[s.chip, f.type === a && s.chipOn]}>
              <Ionicons name={AICON[a]} size={16} color={f.type === a ? '#fff' : C.lagon} /><Text style={[s.chipTxt, f.type === a && { color: '#fff' }]}>{a}</Text></TouchableOpacity>))}</View>
          {f.type === 'Autre' && <Field label="Précise ton addiction" icon="create-outline" value={f.autre} onChangeText={set('autre')} />}
          <Btn icon="checkmark" label="Enregistrer" onPress={save} />
        </View>}
      </View>
      <View style={s.card}>
        <Text style={s.secT2}>Apparence</Text>
        <Seg items={[['light', 'sunny-outline', 'Mode jour'], ['dark', 'moon-outline', 'Mode nuit']]} value={mode} onPick={setTheme} />
      </View>
      <View style={s.card}>
        <Text style={s.secT2}>Sécurité de l’application</Text>
        <Text style={{ color: C.mute, marginBottom: 12, lineHeight: 20 }}>Protège Repère par un code ou laisse-la ouverte.</Text>
        <Seg items={[['none', 'lock-open-outline', 'Ouverte'], ['pin', 'keypad-outline', 'PIN'], ['pattern', 'grid-outline', 'Schéma']]} value={lock.type} onPick={(k) => k !== lock.type && setLockTarget(k)} />
        {lock.type !== 'none' && <TouchableOpacity onPress={() => setLockTarget(lock.type)} style={{ marginTop: 12 }}><Text style={{ color: C.lagon, fontWeight: '600' }}>Changer mon code</Text></TouchableOpacity>}
      </View>
      <View style={s.card}>
        <Text style={s.secT2}>Contact de confiance</Text>
        <Field label="Téléphone" icon="call-outline" value={c} onChangeText={setC} keyboardType="phone-pad" placeholder="0555 00 00 00" />
        <Btn kind="ghost" icon="save-outline" label="Enregistrer le contact" onPress={() => saveContact(c)} />
      </View>
      <Text style={{ color: C.mute, marginVertical: 14 }}>Des rappels motivants sont envoyés chaque jour à 9h, 14h et 20h.</Text>
      <Btn kind="ghost" icon="log-out-outline" label="Se déconnecter" onPress={logout} />
    </ScrollView>
  );
}

/* ---------- SOS (Algérie) ---------- */
const NUMBERS = [['Protection civile / ambulance', '14', 'medkit'], ['Police secours', '17', 'shield'], ['Gendarmerie nationale', '1055', 'shield-checkmark'], ['SAMU', '115', 'medical'], ['Police – numéro vert', '1548', 'call']];
const call = (n) => Linking.openURL('tel:' + n).catch(() => Alert.alert('Appel impossible', 'Compose le ' + n + ' manuellement.'));
function SOS({ visible, close, contact }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.sosbg }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
          <TouchableOpacity onPress={close} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}><Ionicons name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Fermer</Text></TouchableOpacity>
          <View style={s.sosIco}><Ionicons name="warning" size={30} color="#fff" /></View>
          <Text style={[s.h1, { color: C.bad }]}>Besoin d’aide urgente ?</Text>
          <Text style={s.sub}>Numéros d’urgence en Algérie. Si ta vie ou celle de quelqu’un d’autre est en danger, appelle maintenant. Tu n’es pas seul(e).</Text>
          {NUMBERS.map(([l, n, ic]) => (
            <TouchableOpacity key={n} style={s.callRow} onPress={() => call(n)} activeOpacity={0.85}>
              <Ionicons name={ic} size={22} color="#fff" /><Text style={s.callLbl}>{l}</Text><Text style={s.callNum}>{n}</Text>
            </TouchableOpacity>
          ))}
          {!!contact && <Btn kind="ghost" icon="person-circle-outline" label={'Appeler mon contact de confiance'} onPress={() => call(contact)} style={{ marginTop: 6, borderColor: C.bad }} />}
          <Text style={{ color: C.mute, marginTop: 18, lineHeight: 20 }}>Cette application ne remplace pas un professionnel de santé. Appelle toujours les secours en cas de danger immédiat.</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

/* ---------- Carte ---------- */
const openMap = (q) => Linking.openURL('geo:0,0?q=' + encodeURIComponent(q)).catch(() => Linking.openURL('https://www.google.com/maps/search/' + encodeURIComponent(q)));
const PLACES = [
  ['medkit-outline', 'Centres d’addictologie', 'Consultations et suivi spécialisé près de toi.', 'centre addictologie'],
  ['business-outline', 'Hôpitaux et urgences', 'Les urgences les plus proches.', 'hôpital urgences'],
  ['bed-outline', 'Centres de désintoxication', 'Sevrage accompagné par des professionnels.', 'centre de désintoxication'],
  ['people-outline', 'Groupes d’entraide', 'Rencontre d’autres personnes qui arrêtent.', 'groupe de soutien addiction'],
  ['medical-outline', 'Pharmacies de garde', 'Substituts et conseils pharmaceutiques.', 'pharmacie de garde'],
];
function MapTab() {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={s.h1}>Trouver de l’aide</Text>
      <Text style={s.sub}>Ouvre Google Maps avec la recherche déjà faite autour de ta position.</Text>
      {PLACES.map(([ic, t, d, q]) => (
        <TouchableOpacity key={t} style={s.proc} onPress={() => openMap(q)} activeOpacity={0.85}>
          <View style={s.icoBox}><Ionicons name={ic} size={24} color={C.lagon} /></View>
          <View style={{ flex: 1 }}><Text style={s.procTitle}>{t}</Text><Text style={{ color: C.mute, marginTop: 2 }}>{d}</Text></View>
          <Ionicons name="chevron-forward" size={20} color={C.mute} />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

/* ---------- Assistant IA ---------- */
// Colle ici l'URL de ton Worker Cloudflare (voir worker.js). Vide = réponses locales de secours.
const AI_URL = '';
const CRISIS = /suicid|me tuer|mourir|en finir|me faire du mal|plus envie de vivre/i;
function localReply(t, u) {
  const list = MSG[u.type] || MSG.Autre;
  if (/rechute|craqu|recommenc/i.test(t)) return 'Une rechute n’efface pas tes efforts. Remets ton compteur à zéro si tu le souhaites et repars : chaque jour compte. Qu’est-ce qui a déclenché l’envie ?';
  if (/envie|craving|fumer|joint|parier|pari|joue/i.test(t)) return 'Une envie monte puis redescend en quelques minutes. Essaie la respiration 4-7-8 dans l’onglet Aide, bois un verre d’eau, puis attends 10 minutes avant de décider. ' + list[0];
  if (/triste|stress|anx|angoiss|seul|nerv|colère/i.test(t)) return 'Merci de me le dire. Ces émotions sont souvent un déclencheur. Prends 5 minutes pour la cohérence cardiaque (onglet Aide), puis parle à une personne de confiance. Je reste avec toi.';
  if (/merci/i.test(t)) return 'Avec plaisir, ' + u.prenom + '. Tu fais du bon travail. ' + list[1];
  return list[2] + ' Raconte-moi comment se passe ta journée ou ce qui rend les choses difficiles.';
}
function Assistant({ user, openSos, goHelp }) {
  const [msgs, setMsgs] = useState([{ r: 'ai', t: 'Bonjour ' + user.prenom + ', je suis ton assistant Repère. Comment te sens-tu aujourd’hui ?' }]);
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const send = async () => {
    const t = txt.trim();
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
    }
    setMsgs([...next, { r: 'ai', t: out || localReply(t, user) }]);
    setBusy(false);
  };
  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView ref={ref} contentContainerStyle={{ padding: 16, paddingBottom: 8 }} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: true })}>
        {msgs.map((m, i) => (
          <View key={i} style={[s.bub, m.r === 'me' ? s.bubMe : s.bubAi]}>
            <Text style={{ color: m.r === 'me' ? C.white : C.text, fontSize: 15.5, lineHeight: 22 }}>{m.t}</Text>
            {m.sos && <Btn label="Ouvrir SOS" onPress={openSos} style={{ marginTop: 10, backgroundColor: C.bad, paddingVertical: 12 }} />}
          </View>
        ))}
        {busy && <Text style={{ color: C.mute, marginLeft: 6 }}>L’assistant écrit…</Text>}
      </ScrollView>
      <View style={s.chatBar}>
        <TextInput style={[s.input, { flex: 1, marginRight: 8 }]} value={txt} onChangeText={setTxt} placeholder="Écris ton message…" placeholderTextColor={C.mute} multiline />
        <TouchableOpacity style={s.send} onPress={send}><Ionicons name="send" size={20} color={C.white} /></TouchableOpacity>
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
          <TouchableOpacity key={i} style={s.key} onPress={() => (k === 'del' ? setPin(pin.slice(0, -1)) : pin.length < 4 && setPin(pin + k))}>
            {k === 'del' ? <Ionicons name="backspace-outline" size={26} color={C.text} /> : <Text style={s.keyTxt}>{k}</Text>}
          </TouchableOpacity>))}</View>
      </View>
    );
  }
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={s.grid}>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const n = seq.indexOf(i); return (
        <TouchableOpacity key={i} style={s.cell} onPress={() => n < 0 && setSeq([...seq, i])}>
          <View style={[s.patDot, n >= 0 && { backgroundColor: C.lagon, borderColor: C.lagon }]}>{n >= 0 && <Text style={{ color: '#fff', fontWeight: '800' }}>{n + 1}</Text>}</View>
        </TouchableOpacity>); })}</View>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
        <Btn kind="ghost" icon="refresh" label="Effacer" onPress={() => setSeq([])} style={{ paddingHorizontal: 22 }} />
        <Btn icon="checkmark" label="Valider" disabled={seq.length < 4} onPress={() => onComplete(seq.join(''))} style={{ paddingHorizontal: 22 }} />
      </View>
      <Text style={{ color: C.mute, marginTop: 12 }}>Touche au moins 4 points dans l’ordre de ton choix.</Text>
    </View>
  );
}
function Unlock({ lock, onOk, logout }) {
  const [err, setErr] = useState(0);
  const check = async (code) => { if ((await hash('lock:' + code)) === lock.h) onOk(); else setErr((e) => e + 1); };
  return (
    <SafeAreaView style={[s.fill, { backgroundColor: C.mist, justifyContent: 'center', padding: 20 }]}>
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <View style={s.lockIco}><Ionicons name="lock-closed" size={30} color="#fff" /></View>
        <Text style={s.h1}>Repère est verrouillé</Text>
        <Text style={[s.sub, err > 0 && { color: C.bad }]}>{err > 0 ? 'Code incorrect, réessaie.' : lock.type === 'pin' ? 'Entre ton code PIN' : 'Dessine ton schéma'}</Text>
      </View>
      <LockPad key={err} mode={lock.type} onComplete={check} />
      <TouchableOpacity onPress={logout} style={{ alignItems: 'center', marginTop: 24 }}><Text style={{ color: C.lagon, fontWeight: '600' }}>Code oublié ? Se déconnecter</Text></TouchableOpacity>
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
      <SafeAreaView style={{ flex: 1, backgroundColor: C.mist, padding: 20 }}>
        <TouchableOpacity onPress={close} style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="chevron-back" size={20} color={C.lagon} /><Text style={{ color: C.lagon, fontWeight: '700' }}>Annuler</Text></TouchableOpacity>
        <View style={{ alignItems: 'center', marginVertical: 24 }}>
          <View style={s.lockIco}><Ionicons name="shield-checkmark" size={30} color="#fff" /></View>
          <Text style={s.h1}>Verrouillage</Text>
          <Text style={s.sub}>{title}</Text>
          {!!msg && <Text style={{ color: C.bad, marginBottom: 6 }}>{msg}</Text>}
        </View>
        <LockPad key={step + err} mode={mode} onComplete={onCode} />
      </SafeAreaView>
    </Modal>
  );
}

/* ---------- App ---------- */
function applyTheme(m) { Object.assign(C, m === 'dark' ? DARK : LIGHT); s = makeStyles(); }

export default function App() {
  const [mode, setMode] = useState(() => { const m = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'; applyTheme(m); return m; });
  const [screen, setScreen] = useState('loading');
  const [user, setUser] = useState(null);
  const [data, setDataState] = useState({ streak: 0, best: 0, last: null });
  const [tab, setTab] = useState('home');
  const [proc, setProc] = useState(null);
  const [sos, setSos] = useState(false);
  const [contact, setContact] = useState('');
  const [lock, setLock] = useState({ type: 'none' });
  const [locked, setLocked] = useState(false);
  const [lockTarget, setLockTarget] = useState(null);
  const lockRef = useRef(lock);
  lockRef.current = lock;

  const setTheme = (m) => { applyTheme(m); store.set('theme', m); setMode(m); };
  const enter = async (u, restore) => {
    const d = await store.get('data:' + u.email, { streak: 0, best: 0, last: null });
    if (d.last && Date.now() - d.last > 2 * DAY) { d.streak = 0; d.last = null; }
    await store.set('session', u.email);
    setContact(await store.get('contact:' + u.email, ''));
    const lk = await store.get('lock:' + u.email, { type: 'none' });
    setLock(lk); setLocked(!!restore && lk.type !== 'none');
    setUser(u); setDataState(d); setTab('home'); setScreen('app');
    setupNotifications(u.type);
  };
  const setData = (d) => { setDataState(d); store.set('data:' + user.email, d); };
  const updateUser = async (nu) => {
    const users = await store.get('users', []);
    await store.set('users', users.map((x) => (x.email === nu.email ? nu : x)));
    setUser(nu); setupNotifications(nu.type);
    Alert.alert('Enregistré', 'Tes informations ont été mises à jour.');
  };
  const saveContact = (v) => { setContact(v); store.set('contact:' + user.email, v); Alert.alert('Enregistré', 'Ton contact de confiance est sauvegardé.'); };
  const saveLock = (l) => { setLock(l); store.set('lock:' + user.email, l); setLockTarget(null); };
  const logout = async () => { await store.set('session', null); try { await Notifications?.cancelAllScheduledNotificationsAsync(); } catch (e) {} setLocked(false); setScreen('auth'); };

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
    const sub = AppState.addEventListener('change', (st) => { if (st === 'background' && lockRef.current.type !== 'none') setLocked(true); });
    return () => sub.remove();
  }, []);

  if (screen === 'loading') return <View style={[s.fill, { backgroundColor: C.deep }]} />;
  if (screen === 'onboarding') return <Onboarding onDone={async () => { await store.set('seen', true); setScreen('auth'); }} />;
  if (screen === 'auth') return <Auth onAuth={enter} />;
  if (locked) return <Unlock lock={lock} onOk={() => setLocked(false)} logout={logout} />;

  const tabs = [['home', 'Accueil', 'home'], ['help', 'Aide', 'leaf'], ['map', 'Carte', 'location'], ['ai', 'Assistant', 'chatbubbles'], ['me', 'Profil', 'person']];
  return (
    <SafeAreaView style={[s.fill, { backgroundColor: C.mist, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }]}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={C.card} />
      <View style={s.topbar}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="compass" size={24} color={C.lagon} /><Text style={s.topBrand}>Repère</Text></View>
        <TouchableOpacity style={s.sosPill} onPress={() => setSos(true)} activeOpacity={0.85}><Ionicons name="warning" size={16} color="#fff" /><Text style={s.sosTxt}>SOS</Text></TouchableOpacity>
      </View>
      <View style={s.fill}>
        {tab === 'home' && <Home user={user} data={data} setData={setData} go={(k) => { setProc(null); setTab(k); }} />}
        {tab === 'help' && (proc ? <ProcDetail p={proc} back={() => setProc(null)} /> : <Help open={setProc} />)}
        {tab === 'map' && <MapTab />}
        <View style={[s.fill, tab !== 'ai' && { display: 'none' }]}><Assistant user={user} openSos={() => setSos(true)} /></View>
        {tab === 'me' && <Profile user={user} data={data} contact={contact} saveContact={saveContact} updateUser={updateUser} mode={mode} setTheme={setTheme} lock={lock} setLockTarget={setLockTarget} logout={logout} />}
      </View>
      <View style={s.tabbar}>
        {tabs.map(([k, l, i]) => (
          <TouchableOpacity key={k} style={s.tab} onPress={() => { setTab(k); setProc(null); }}>
            <Ionicons name={tab === k ? i : i + '-outline'} size={23} color={tab === k ? C.lagon : C.mute} />
            <Text style={{ fontSize: 11.5, marginTop: 2, color: tab === k ? C.lagon : C.mute, fontWeight: tab === k ? '700' : '500' }}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <SOS visible={sos} close={() => setSos(false)} contact={contact} />
      {!!lockTarget && <LockSetup target={lockTarget} lock={lock} close={() => setLockTarget(null)} save={saveLock} />}
    </SafeAreaView>
  );
}

/* ---------- Styles ---------- */
const makeStyles = () => StyleSheet.create({
  fill: { flex: 1 },
  skipRow: { height: 50, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 24 },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  ring: { width: 170, height: 170, borderRadius: 85, borderWidth: 2, borderColor: C.lagon, alignItems: 'center', justifyContent: 'center', marginBottom: 36 },
  slideTitle: { color: C.white, fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 14 },
  slideTxt: { color: '#9FB6C8', fontSize: 16, lineHeight: 24, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 22 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#35506B', marginHorizontal: 4 },
  brand: { color: C.lagon, fontWeight: '800', fontSize: 20, marginLeft: 8 },
  h1: { fontSize: 28, fontWeight: '800', color: C.ink, marginBottom: 6 },
  sub: { color: C.mute, fontSize: 15, marginBottom: 22, lineHeight: 21 },
  label: { color: C.ink, fontWeight: '600', marginBottom: 6, fontSize: 14 },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: C.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.lagon, borderColor: C.lagon },
  chipTxt: { color: C.text, fontWeight: '600' },
  btn: { flexDirection: 'row', justifyContent: 'center', backgroundColor: C.lagon, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.lagon },
  btnTxt: { color: C.white, fontSize: 16, fontWeight: '700' },
  or: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  orLine: { flex: 1, height: 1, backgroundColor: C.line },
  google: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 14 },
  hello: { fontSize: 26, fontWeight: '800', color: C.ink },
  hero: { backgroundColor: C.hero, borderRadius: 24, padding: 26, alignItems: 'center', shadowColor: '#10243B', shadowOpacity: 0.09, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  heroNum: { color: C.beacon, fontSize: 88, fontWeight: '800', lineHeight: 96 },
  heroLbl: { color: C.white, fontSize: 18, marginBottom: 18 },
  bar: { height: 8, borderRadius: 4, backgroundColor: '#25405C', alignSelf: 'stretch' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: C.beacon },
  quote: { borderLeftWidth: 4, borderLeftColor: C.lagon, paddingLeft: 14, marginVertical: 24 },
  quoteTxt: { color: C.ink, fontSize: 18, lineHeight: 26, fontWeight: '500' },
  proc: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#10243B', shadowOpacity: 0.09, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  procTitle: { fontSize: 17, fontWeight: '700', color: C.ink },
  orb: { position: 'absolute', alignSelf: 'center', width: 220, height: 220, borderRadius: 110, backgroundColor: C.lagon, opacity: 0.85 },
  orbTxt: { alignSelf: 'center', color: C.white, fontSize: 22, fontWeight: '700' },
  step: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginVertical: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  tabbar: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: 6 },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line },
  topBrand: { fontSize: 20, fontWeight: '800', color: C.ink },
  sosPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bad, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  sosTxt: { color: C.white, fontWeight: '800', marginLeft: 6, letterSpacing: 0.5 },
  callRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bad, borderRadius: 16, padding: 18, marginBottom: 12 },
  callLbl: { flex: 1, color: C.white, fontWeight: '700', fontSize: 16, marginLeft: 12 },
  callNum: { color: C.white, fontWeight: '800', fontSize: 22 },
  icoBox: { width: 46, height: 46, borderRadius: 14, backgroundColor: C.mist, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  bub: { maxWidth: '84%', padding: 14, borderRadius: 18, marginBottom: 10 },
  bubMe: { alignSelf: 'flex-end', backgroundColor: C.lagon, borderBottomRightRadius: 4 },
  bubAi: { alignSelf: 'flex-start', backgroundColor: C.card, borderBottomLeftRadius: 4 },
  chatBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8 },

  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14 },
  inputIn: { flex: 1, paddingVertical: 13, fontSize: 16, color: C.text },
  brandRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  hRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  subTight: { color: C.mute, fontSize: 14, marginTop: 2 },
  avatarSm: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center' },
  flameBadge: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(242,177,52,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  msRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  ms: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  secT: { color: C.mute, fontWeight: '700', fontSize: 13, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 10 },
  qaRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  qa: { flex: 1, alignItems: 'center', backgroundColor: C.card, borderRadius: 16, paddingVertical: 16, borderWidth: 1, borderColor: C.line },
  qaTxt: { color: C.text, fontWeight: '600', marginTop: 6, fontSize: 13 },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.line },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secT2: { color: C.ink, fontWeight: '800', fontSize: 16, marginBottom: 8 },
  seg: { flexDirection: 'row', backgroundColor: C.mist, borderRadius: 12, padding: 4 },
  segBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 9 },
  segOn: { backgroundColor: C.lagon },
  sosIco: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.bad, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  lockIco: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.lagon, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  dotsRow: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  pinDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: C.mute },
  pad: { width: 264, flexDirection: 'row', flexWrap: 'wrap' },
  key: { width: 76, height: 76, borderRadius: 38, margin: 6, alignItems: 'center', justifyContent: 'center' },
  keyTxt: { fontSize: 28, fontWeight: '600', color: C.text },
  grid: { width: 252, flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
  patDot: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: C.mute, alignItems: 'center', justifyContent: 'center' },
});
let s = makeStyles();
