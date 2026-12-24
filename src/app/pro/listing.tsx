import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { call, getSession } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { DEMO_TOKEN } from '../../lib/demoMover';
// In sample mode the picked file stays on the phone, so it is shown straight from where it is.
const sample = () => getSession()?.accessToken === DEMO_TOKEN;
import { fromApi, LETTERING, paint, signage, TRUCK_COLORS, type LetterKey } from '../../lib/movers';
import { Btn, H, Icon, Segments, T, Truck, tap } from '../../ui/kit';
import { Choice, ErrorLine, Field } from '../../ui/form';
import { MoverTrouble, useMoverSignOut } from '../../ui/moverExit';
import { C } from '../../ui/theme';

type Form = { pricing: 'hourly' | 'start' | 'quote'; rate: string; start: string; crew: string; insurance: '' | 'insured' | 'on_request' | 'none'; color: string; side: 'letters' | 'logo' | 'crew'; logo: string; cover: string; letters: LetterKey; line1: string; line2: string; description: string; services: string };
const PRICING = { Hourly: 'hourly', 'Starting price': 'start', 'Free quote': 'quote' } as const;
export default function Listing() {
  const { top } = useSafeAreaInsets(), a = useAuth(), email = getSession()?.email ?? '';
  const [id, setId] = useState(''), [name, setName] = useState(a.session?.name ?? ''), [photos, setPhotos] = useState<string[]>([]), [f, setF] = useState<Form | null>(null);
  const [busy, setBusy] = useState(''), [err, setErr] = useState(''), [saved, setSaved] = useState(false), [loadErr, setLoadErr] = useState(''), [attempt, setAttempt] = useState(0);
  const signOut = useMoverSignOut(), tries = useRef(0);
  useEffect(() => {
    setLoadErr('');
    call('/api/movers/by-email', { query: { email } }).then((r) => {
      const x = r.record.fields, m = fromApi(r.record);
      setId(r.record.id); setName(m.name); setPhotos((x.Photo ?? []).map((p: { url: string }) => p.url));
      setF({ pricing: m.pricing, rate: m.rate ? String(m.rate) : '', start: m.from ? String(m.from) : '', crew: x['Crew Size'] ? String(x['Crew Size']) : '', insurance: m.insurance, color: x['Truck Color'] || m.color, side: x['Truck Font'] === 'crew' && x['Hero Photo']?.[0]?.url ? 'crew' : x['Truck Font'] === 'logo' && x.Logo?.[0]?.url ? 'logo' : 'letters', logo: x.Logo?.[0]?.url ?? '', cover: x['Hero Photo']?.[0]?.url ?? '', letters: (x['Truck Font'] && !['logo', 'crew'].includes(x['Truck Font']) ? x['Truck Font'] : paint(r.record.id, m.name).letterKey) as LetterKey, line1: x['Truck Line 1'] || signage(m.name).line1, line2: x['Truck Line 1'] ? x['Truck Line 2'] || '' : signage(m.name).line2, description: m.about, services: m.services.join(', ') });
    }).catch((e) => {
      // A brand-new mover's profile can take a moment to appear. Look again a few times before showing a problem.
      if (e?.status === 404 && tries.current < 3) { tries.current++; setTimeout(() => setAttempt((n) => n + 1), 1500); return; }
      setLoadErr(e?.status === 404 ? "We can't find your mover profile yet. Try again in a moment, or sign out and back in." : e.message);
    });
  }, [email, attempt]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((p) => p && { ...p, [k]: v }); setSaved(false); };
  const save = async () => {
    if (!f) return; setBusy('save'); setErr('');
    try {
      await call('/api/update-listing', { body: { email, pricing_type: f.pricing, hourly_rate: f.rate || null, starting_price: f.start || null, crew_size: f.crew || null, insurance_status: f.insurance || null, truck_color: f.color, truck_font: f.side === 'crew' && f.cover ? 'crew' : f.side === 'logo' && f.logo ? 'logo' : f.letters, ...(sample() ? { sample_logo: f.logo, sample_cover: f.cover, sample_photos: photos } : {}), truck_line1: f.line1.trim(), truck_line2: f.line2.trim(), description: f.description, services: f.services.split(',').map((s) => s.trim()).filter(Boolean) } });
      setSaved(true);
    } catch (e: any) { setErr(e.message); }
    setBusy('');
  };
  const addPhoto = async () => {
    const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [4, 3] });
    if (pick.canceled) return;
    const fd = new FormData(), asset = pick.assets[0];
    if (sample()) { setPhotos((p) => [...p, asset.uri].slice(0, 5)); return; }
    fd.append('email', email);
    fd.append('file', { uri: asset.uri, name: asset.fileName ?? 'photo.jpg', type: asset.mimeType ?? 'image/jpeg' } as unknown as Blob);
    setBusy('photo'); setErr('');
    try { const r = await call('/api/upload-gallery-photo', { form: fd }); setPhotos(r.gallery ?? photos); } catch (e: any) { setErr(e.message); }
    setBusy('');
  };
  const addLogo = async () => {
    const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (pick.canceled) return;
    const fd = new FormData(), asset = pick.assets[0];
    if (sample()) { setF((p) => p && { ...p, logo: asset.uri, side: 'logo' }); return; }
    fd.append('email', email);
    fd.append('file', { uri: asset.uri, name: asset.fileName ?? 'logo.png', type: asset.mimeType ?? 'image/png' } as unknown as Blob);
    setBusy('logo'); setErr('');
    try { const r = await call('/api/upload-logo', { form: fd }); setF((p) => p && { ...p, logo: r.url, side: 'logo' }); setSaved(false); } catch (e: any) { setErr(e.message); }
    setBusy('');
  };
  const addCover = async () => {
    const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [4, 3] });
    if (pick.canceled) return;
    const fd = new FormData(), asset = pick.assets[0];
    if (sample()) { setF((p) => p && { ...p, cover: asset.uri, side: 'crew' }); return; }
    fd.append('email', email);
    fd.append('file', { uri: asset.uri, name: asset.fileName ?? 'crew.jpg', type: asset.mimeType ?? 'image/jpeg' } as unknown as Blob);
    setBusy('cover'); setErr('');
    try { const r = await call('/api/upload-hero', { form: fd }); setF((p) => p && { ...p, cover: r.url, side: 'crew' }); setSaved(false); } catch (e: any) { setErr(e.message); }
    setBusy('');
  };
  const removePhoto = (url: string) => Alert.alert('Remove this photo?', undefined, [{ text: 'Keep', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: async () => { try { const r = await call('/api/delete-gallery-photo', { body: { email, url } }); setPhotos(r.gallery ?? photos.filter((p) => p !== url)); } catch (e: any) { setErr(e.message); } } }]);
  const del = () => Alert.alert('Delete your mover account?', 'Your profile comes off PackRocket and you are signed out. This cannot be undone.', [{ text: 'Keep my account', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { try { await a.deleteAccount(); router.dismissAll(); router.replace('/'); } catch (e: any) { setErr(e.message); } } }]);
  if (!f) return loadErr ? <MoverTrouble message={loadErr} retry={() => setAttempt((n) => n + 1)} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' }}><ActivityIndicator color={C.green} /></View>;
  const truck = paint(id || email, name, f.color, { font: f.side === 'logo' ? 'logo' : f.letters, line1: f.line1, line2: f.line2, logo: f.logo });
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}><ScrollView keyboardShouldPersistTaps="handled" stickyHeaderIndices={[1]} contentContainerStyle={{ paddingBottom: 40 }}>
    <View style={{ backgroundColor: truck.tint, paddingTop: top + 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}><View style={{ flex: 1 }}><H size={30}>How customers see you</H><T color={C.mut}>This is the first thing people see on your card and profile. Pick one of 3 looks below.</T></View><Pressable accessibilityRole="button" onPress={() => router.push('/mover/me')} style={{ height: 40, borderRadius: 99, backgroundColor: '#fff', paddingHorizontal: 14, justifyContent: 'center' }}><T size={14} bold>Preview</T></Pressable></View>
    {/* Stays at the top while scrolling, so the truck is in view while editing. */}
    <View style={{ backgroundColor: truck.tint, alignItems: 'center', borderBottomWidth: 1, borderColor: 'rgba(16,38,26,.08)' }}>{f.side === 'crew' && f.cover ? <Image source={{ uri: f.cover }} accessibilityLabel="Your crew photo" style={{ width: 340, height: 170, borderRadius: 16, marginVertical: 2 }} resizeMode="cover" /> : <Truck m={truck} w={360} />}</View>
    <View style={{ backgroundColor: truck.tint }}>
      <View style={{ flexDirection: 'row', gap: 10, padding: 16, paddingTop: 12, flexWrap: 'wrap' }}>{TRUCK_COLORS.map((c) => <Pressable key={c} accessibilityRole="radio" accessibilityLabel={`Paint ${c}`} accessibilityState={{ checked: c === f.color }} onPress={() => { tap(); set('color', c); }} style={{ width: 44, height: 44, borderRadius: 44, backgroundColor: c, borderWidth: c === f.color ? 4 : 0, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>{c === f.color && <Icon name="check" size={18} color={c === '#10261A' ? '#fff' : '#10261A'} />}</Pressable>)}</View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 18, gap: 12 }}>
        <T bold>Pick your look</T>
        <T size={14} color={C.mut} style={{ marginTop: -6 }}>{f.side === 'crew' ? 'Crew photo: a picture of your crew shows in place of the truck.' : f.side === 'logo' ? 'Logo: your logo goes on the side of your truck.' : 'Lettering: your business name on your truck, in the style you pick.'}</T>
        <Segments options={['Lettering', 'Logo', 'Crew photo'] as const} value={f.side === 'logo' ? 'Logo' : f.side === 'crew' ? 'Crew photo' : 'Lettering'} onChange={(v) => set('side', v === 'Logo' ? 'logo' : v === 'Crew photo' ? 'crew' : 'letters')} />
        {f.side === 'crew' && <Pressable accessibilityRole="button" onPress={addCover} disabled={!!busy} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{busy === 'cover' ? <ActivityIndicator color={C.green} /> : f.cover ? <Image source={{ uri: f.cover }} style={{ width: 52, height: 52 }} resizeMode="cover" /> : <Icon name="plus" />}</View>
          <View style={{ flex: 1 }}><T bold>{f.cover ? 'Replace your crew photo' : 'Upload your crew photo'}</T><T size={14} color={C.mut}>Your whole crew, ideally with the truck, in good light. It replaces the truck on your card and profile.</T></View></Pressable>}
        {f.side === 'crew' ? null : f.side === 'logo' ? <Pressable accessibilityRole="button" onPress={addLogo} disabled={!!busy} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{busy === 'logo' ? <ActivityIndicator color={C.green} /> : f.logo ? <Image source={{ uri: f.logo }} style={{ width: 52, height: 52 }} resizeMode="contain" /> : <Icon name="plus" />}</View>
          <View style={{ flex: 1 }}><T bold>{f.logo ? 'Replace your logo' : 'Upload your logo'}</T><T size={14} color={C.mut}>Works best on a white or clear background. It shows on your truck and next to your name.</T></View></Pressable> : <>
        <T bold>Lettering</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{LETTERING.map((l) => <Pressable key={l.key} accessibilityRole="radio" accessibilityLabel={`${l.label} lettering`} accessibilityState={{ checked: l.key === f.letters }} onPress={() => { tap(); set('letters', l.key); }} style={{ height: 52, minWidth: 82, paddingHorizontal: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: l.key === f.letters ? C.ink : '#fff' }}><T style={{ fontFamily: l.font, fontSize: l.key === 'script' ? 24 : 19, color: l.key === f.letters ? '#fff' : C.ink }}>{l.caps ? l.label.toUpperCase() : l.label}</T></Pressable>)}</ScrollView>
        <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Field label="Top line" value={f.line1} onChange={(v) => set('line1', v.slice(0, 14))} placeholder="Otter" /></View><View style={{ flex: 1 }}><Field label="Bottom line" value={f.line2} onChange={(v) => set('line2', v.slice(0, 14))} placeholder="& Sons" /></View></View>
        <T size={14} color={C.mut}>Up to 14 letters a line. Pick the style closest to your logo.</T></>}</View></View>
    <View style={{ padding: 20, gap: 14 }}>
      <H>How you price</H>
      <Segments options={Object.keys(PRICING) as (keyof typeof PRICING)[]} value={(Object.keys(PRICING) as (keyof typeof PRICING)[]).find((k) => PRICING[k] === f.pricing)!} onChange={(k) => set('pricing', PRICING[k])} />
      {f.pricing === 'hourly' && <Field label="Hourly rate" value={f.rate} onChange={(v) => set('rate', v.replace(/[^\d.]/g, ''))} keyboard="decimal-pad" hint="Customers see an estimate for their own load." />}
      {f.pricing === 'start' && <Field label="Starting price" value={f.start} onChange={(v) => set('start', v.replace(/[^\d.]/g, ''))} keyboard="decimal-pad" hint="The least a move costs with you." />}
      {f.pricing === 'quote' && <T color={C.mut}>Customers ask, and you reply with a price for their list.</T>}
      <Field label="Movers on a typical crew" value={f.crew} onChange={(v) => set('crew', v.replace(/\D/g, ''))} keyboard="number-pad" />
      <H style={{ marginTop: 8 }}>Insurance</H>
      <T color={C.mut}>Pick what customers see on your profile.</T>
      <Choice title="We're insured" sub="Your profile says: Mover is insured." on={f.insurance === 'insured'} onPress={() => set('insurance', 'insured')} />
      <Choice title="We'll show it when we arrive" sub="Your profile says: Mover will show insurance upon arrival." on={f.insurance === 'on_request'} onPress={() => set('insurance', 'on_request')} />
      <Choice title="Don't show anything" on={!f.insurance || f.insurance === 'none'} onPress={() => set('insurance', 'none')} />
      <H style={{ marginTop: 8 }}>Services offered</H>
      <T color={C.mut}>Customers who pick one of these services under "Just need a hand?" find you.</T>
      <Btn kind="outline" title="Edit services" onPress={() => router.push('/edit-services')} />
      <H style={{ marginTop: 8 }}>Service areas</H>
      <T color={C.mut}>The cities you serve and the kinds of moves you take. Customers see them on your profile map.</T>
      <Btn kind="outline" title="Edit service areas" onPress={() => router.push('/edit-service-areas')} />
      <H style={{ marginTop: 8 }}>About you</H>
      <Field label="Description" value={f.description} onChange={(v) => set('description', v)} lines={4} placeholder="Who you are and what you're good at" />

      <ErrorLine text={err} />
      <Btn title={busy === 'save' ? 'Saving' : saved ? 'Saved' : 'Save profile'} disabled={!!busy} onPress={save} />
      <H style={{ marginTop: 14 }}>Photos of your work</H>
      <View style={{ gap: 4 }}><T bold>{photos.length >= 3 ? 'Your card shows a "real photos" tag' : `Add ${3 - photos.length} more ${3 - photos.length === 1 ? 'photo' : 'photos'} for a "real photos" tag`}</T><T size={14} color={C.mut}>Customers tap your card to see them. Your truck, your crew and furniture wrapped up all help people pick you.</T></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{photos.map((u) => <Pressable key={u} accessibilityRole="button" accessibilityLabel="Remove photo" onLongPress={() => removePhoto(u)} onPress={() => removePhoto(u)}><Image source={{ uri: u }} style={{ width: 106, height: 80, borderRadius: 12, backgroundColor: C.fill }} /></Pressable>)}
        {photos.length < 5 && <Pressable accessibilityRole="button" onPress={addPhoto} disabled={!!busy} style={{ width: 106, height: 80, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: '#A9BBB0', alignItems: 'center', justifyContent: 'center' }}>{busy === 'photo' ? <ActivityIndicator color={C.green} /> : <><Icon name="plus" /><T size={13} bold>Add photo</T></>}</Pressable>}</View>
      <T size={14} color={C.mut}>Up to 5. Tap a photo to remove it.</T>
      <View style={{ gap: 10, marginTop: 20 }}><Btn kind="soft" title="Safety and trust" onPress={() => router.push('/safety')} />{a.session?.accessToken !== DEMO_TOKEN && <Btn kind="soft" title="Change password" onPress={() => router.push('/change-password')} />}<Btn kind="soft" title={a.session?.accessToken === DEMO_TOKEN ? 'Leave the sample' : 'Sign out'} onPress={() => { if (a.session?.accessToken === DEMO_TOKEN) { a.signOut(); if (router.canDismiss()) router.dismissAll(); router.replace('/'); } else signOut(); }} /></View>
      <Pressable accessibilityRole="button" onPress={del} style={{ height: 44, justifyContent: 'center' }}><T bold color={C.red} style={{ textAlign: 'center' }}>Delete my account</T></Pressable>
    </View></ScrollView></KeyboardAvoidingView>;
}
