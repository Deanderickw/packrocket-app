import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { call, getSession } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { estimate } from '../../lib/load';
import { fromApi, LETTERING, paint, signage, TRUCK_COLORS, type LetterKey } from '../../lib/movers';
import { useStore } from '../../lib/store';
import type { Mover, Pricing } from '../../lib/types';
import { setDraft, setUnsaved } from '../../lib/unsaved';
import { Choice, ErrorLine, Field } from '../../ui/form';
import { Btn, H, Icon, Round, Segments, T, Truck, tap } from '../../ui/kit';
import { useTabSpace } from '../../ui/TabBar';
import { MoverTrouble, useMoverSignOut } from '../../ui/moverExit';
import { HourlyInput, StartInput } from '../../ui/PriceInput';
import { C } from '../../ui/theme';
import { column, READ, useLayout } from '../../lib/layout';

type Look = 'letters' | 'logo' | 'crew';
type Form = { business: string; pricing: Pricing; rate: string; start: string; crew: string; insurance: '' | 'insured' | 'on_request' | 'none'; color: string; side: Look; logo: string; cover: string; letters: LetterKey; line1: string; line2: string; description: string };
const PRICING: { key: Pricing; title: string; sub: string }[] = [
  { key: 'hourly', title: 'Hourly rate', sub: 'Customers see $100/hr' },
  { key: 'start', title: 'Starting price', sub: 'Customers see From $400' },
  { key: 'quote', title: 'Free quote', sub: 'You price each list, for free' },
  { key: 'custom', title: 'Custom quote', sub: 'You price each move your way' },
];

// The mover's profile editor. Everything here saves together with one "Save changes".
// The truck at the top previews unsaved changes right away; customers see a change once it's saved.
export default function Listing() {
  const { wide, width: winW } = useLayout(), pw = wide ? 420 : winW; // pw: the width of the truck panel
  const { top } = useSafeAreaInsets(), bottom = useTabSpace(), { width } = useWindowDimensions(), a = useAuth(), s = useStore(), email = getSession()?.email ?? '';
  const [rec, setRec] = useState<{ id: string; fields: Record<string, any> } | null>(null), [photos, setPhotos] = useState<string[]>([]);
  const [f, setF] = useState<Form | null>(null), [base, setBase] = useState<Form | null>(null);
  const [busy, setBusy] = useState(''), [err, setErr] = useState(''), [done, setDone] = useState(false), [loadErr, setLoadErr] = useState(''), [attempt, setAttempt] = useState(0);
  const signOut = useMoverSignOut(), tries = useRef(0);

  const formFrom = (r: { id: string; fields: Record<string, any> }): Form => {
    const x = r.fields, m = fromApi(r);
    const style = (LETTERING.some((l) => l.key === x['Truck Font']) ? x['Truck Font'] : paint(r.id, m.name).letterKey) as LetterKey;
    return { business: m.name, pricing: m.pricing, rate: m.rate ? String(Math.round(m.rate)) : '', start: m.from ? String(Math.round(m.from)) : '', crew: x['Crew Size'] ? String(x['Crew Size']) : '', insurance: m.insurance,
      color: x['Truck Color'] || m.color, side: (x['Truck Look'] as Look) || (x['Truck Font'] === 'logo' || x['Truck Font'] === 'crew' ? x['Truck Font'] : 'letters'),
      logo: x.Logo?.[0]?.url ?? '', cover: x['Hero Photo']?.[0]?.url ?? '', letters: style,
      line1: x['Truck Line 1'] || signage(m.name).line1, line2: x['Truck Line 1'] ? x['Truck Line 2'] || '' : signage(m.name).line2, description: m.about };
  };
  useEffect(() => {
    setLoadErr('');
    call('/api/movers/by-email', { query: { email } }).then((r) => {
      const v = formFrom(r.record); setRec(r.record); setPhotos((r.record.fields.Photo ?? []).map((p: { url: string }) => p.url)); setF(v); setBase(v);
    }).catch((e) => {
      // A brand-new mover's profile can take a moment to appear. Look again a few times before showing a problem.
      if (e?.status === 404 && tries.current < 3) { tries.current++; setTimeout(() => setAttempt((n) => n + 1), 1500); return; }
      setLoadErr(e?.status === 404 ? "We can't find your mover profile yet. Try again in a moment, or sign out and back in." : e.message);
    });
  }, [email, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = !!f && !!base && JSON.stringify(f) !== JSON.stringify(base);
  useEffect(() => { setUnsaved(dirty); }, [dirty]);

  // What customers would see with these edits: the editor's truck, the Preview screen, and the hints.
  const draft = useMemo<Mover | null>(() => {
    if (!rec || !f) return null;
    const m = fromApi(rec), look: Look = f.side === 'logo' && !f.logo ? 'letters' : f.side === 'crew' && !f.cover ? 'letters' : f.side;
    const look2 = paint(rec.id, f.business || m.name, f.color, { font: look === 'logo' ? 'logo' : f.letters, line1: f.line1, line2: f.line2, logo: f.logo });
    return { ...m, ...look2, name: f.business.trim() || m.name, look, cover: look === 'crew' ? f.cover : undefined, badge: f.logo || undefined,
      pricing: f.pricing, rate: Number(f.rate) || undefined, from: Number(f.start) || undefined, insurance: f.insurance, about: f.description };
  }, [rec, f]);
  useEffect(() => { setDraft(dirty ? draft : null); }, [draft, dirty]);
  useEffect(() => () => { setDraft(null); setUnsaved(false); }, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((p) => p && { ...p, [k]: v }); setDone(false); };
  // Renaming the business also renames the truck, unless the mover wrote their own lettering.
  const rename = (v: string) => setF((p) => {
    if (!p) return p; const was = signage(p.business), now = signage(v.trim() || p.business);
    const auto = p.line1 === was.line1 && p.line2 === was.line2;
    return { ...p, business: v.slice(0, 80), ...(auto ? { line1: now.line1.slice(0, 14), line2: now.line2.slice(0, 14) } : {}) };
  });

  const problem = !f ? '' : f.business.trim().length < 2 ? 'Enter your business name.'
    : f.pricing === 'hourly' && !(Number(f.rate) > 0) ? 'Enter your hourly rate.'
    : f.pricing === 'start' && !(Number(f.start) > 0) ? 'Enter your starting price.' : '';
  const save = async () => {
    if (!f || !dirty || problem) return; setBusy('save'); setErr('');
    try {
      await call('/api/update-listing', { body: { email, business_name: f.business.trim(), pricing_type: f.pricing,
        hourly_rate: f.pricing === 'hourly' ? Number(f.rate) : f.rate ? Number(f.rate) : null, starting_price: f.pricing === 'start' ? Number(f.start) : f.start ? Number(f.start) : null,
        crew_size: f.crew || null, insurance_status: f.insurance || null, truck_color: f.color, truck_look: f.side, truck_font: f.letters,
        truck_line1: f.line1.trim(), truck_line2: f.line2.trim(), description: f.description } });
      // Read it back, so this screen shows exactly what's saved, then refresh customers' lists.
      const r = await call('/api/movers/by-email', { query: { email } }).catch(() => null);
      const v = r ? formFrom(r.record) : f; if (r) setRec(r.record);
      setF(v); setBase(v); setDone(true); s.retry(); a.refresh().catch(() => {});
      setTimeout(() => setDone(false), 3000);
    } catch (e: any) { setErr(e.message); } // the edits stay on screen, so nothing is lost
    setBusy('');
  };

  const upload = async (kind: 'logo' | 'cover' | 'photo') => {
    const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: kind === 'logo' ? 0.9 : 0.85, ...(kind === 'logo' ? {} : { allowsEditing: true, aspect: [4, 3] as [number, number] }) });
    if (pick.canceled) return;
    const asset = pick.assets[0];
    const fd = new FormData(); fd.append('email', email);
    fd.append('file', { uri: asset.uri, name: asset.fileName ?? `${kind}.jpg`, type: asset.mimeType ?? 'image/jpeg' } as unknown as Blob);
    setBusy(kind); setErr('');
    try {
      const r = await call(kind === 'logo' ? '/api/upload-logo' : kind === 'cover' ? '/api/upload-hero' : '/api/upload-gallery-photo', { form: fd });
      if (kind === 'photo') setPhotos(r.gallery ?? photos);
      // The picture is stored now. Showing it on the card is part of the profile, saved with Save changes.
      else { setF((p) => p && { ...p, [kind]: r.url, side: kind === 'logo' ? 'logo' : 'crew' }); setBase((b) => b && { ...b, [kind]: r.url }); }
    } catch (e: any) { setErr(e.message); }
    setBusy('');
  };
  const removePhoto = (url: string) => Alert.alert('Remove this photo?', undefined, [{ text: 'Keep', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: async () => { try { const r = await call('/api/delete-gallery-photo', { body: { email, url } }); setPhotos(r.gallery ?? photos.filter((p) => p !== url)); } catch (e: any) { setErr(e.message); } } }]);

  if (!f || !draft) return loadErr ? <MoverTrouble message={loadErr} retry={() => setAttempt((n) => n + 1)} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#fff' }}><ActivityIndicator color={C.green} /></View>;
  const tint = draft.tint, priceShown = estimate(draft, {}).label, swatch = Math.min(52, (pw - 32 - 3 * 14) / 4);
  const bar = dirty || busy === 'save' || done;

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#fff' }}>
    {wide ? <View style={{ flex: 1, flexDirection: 'row' }}>
      {/* iPad: the truck and its look stay on the left while the details scroll on the right. */}
      <ScrollView keyboardShouldPersistTaps="handled" style={{ width: pw, flexGrow: 0, backgroundColor: tint }} contentContainerStyle={{ paddingBottom: bar ? 120 + bottom : 40 + bottom }}>
      {/* The truck scrolls away with the page, so it never covers what's being edited. */}
      <View style={{ backgroundColor: tint, paddingTop: top + 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}><H size={width < 380 ? 25 : 30}>How customers see you</H><T color={C.mut}>Your card and profile. Changes show here right away; customers see them after you save.</T></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Preview your profile as customers see it" onPress={() => router.push('/mover/me')} style={{ height: 40, borderRadius: 99, backgroundColor: '#fff', paddingHorizontal: 14, justifyContent: 'center' }}><T size={14} bold>Preview</T></Pressable>
        <Round icon="gear" label="Settings" bg="#fff" size={40} onPress={() => router.push('/account')} />
      </View>
      <View style={{ backgroundColor: tint, alignItems: 'center', paddingTop: 6 }}>{draft.look === 'crew' && draft.cover ? <Image source={{ uri: draft.cover }} accessibilityLabel="Your crew photo" style={{ width: Math.min(340, pw - 40), height: 170, borderRadius: 16, marginVertical: 2 }} resizeMode="cover" /> : <Truck m={draft} w={Math.min(360, pw - 20)} />}</View>
      <View style={{ backgroundColor: tint, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 18, gap: 12 }}>
        <T bold>Truck color</T>
        <View style={{ gap: 14 }}>{[TRUCK_COLORS.slice(0, 4), TRUCK_COLORS.slice(4, 8)].map((row, i) => <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{row.map((c) => <Pressable key={c} accessibilityRole="radio" accessibilityLabel={`Truck color ${c}`} accessibilityState={{ checked: c === f.color }} onPress={() => { tap(); set('color', c); }}
          style={{ width: swatch, height: swatch, borderRadius: swatch, backgroundColor: c, borderWidth: c === f.color ? 4 : 0, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>{c === f.color && <Icon name="check" size={20} color={c === '#141414' ? '#fff' : '#141414'} />}</Pressable>)}</View>)}</View>
        <T bold style={{ marginTop: 4 }}>Pick your look</T>
        <Segments options={['Lettering', 'Logo', 'Crew photo'] as const} value={f.side === 'logo' ? 'Logo' : f.side === 'crew' ? 'Crew photo' : 'Lettering'} onChange={(v) => set('side', v === 'Logo' ? 'logo' : v === 'Crew photo' ? 'crew' : 'letters')} />
        <T size={14} color={C.mut} style={{ marginTop: -4 }}>{f.side === 'crew' ? 'A picture of your crew shows in place of the truck.' : f.side === 'logo' ? 'Your logo goes on the side of your truck.' : 'Your business name on your truck, in the style you pick.'}</T>
        {f.side === 'crew' && <Pressable accessibilityRole="button" onPress={() => upload('cover')} disabled={!!busy} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{busy === 'cover' ? <ActivityIndicator color={C.green} /> : f.cover ? <Image source={{ uri: f.cover }} style={{ width: 52, height: 52 }} resizeMode="cover" /> : <Icon name="plus" />}</View>
          <View style={{ flex: 1 }}><T bold>{f.cover ? 'Replace your crew photo' : 'Upload your crew photo'}</T><T size={14} color={C.mut}>Your whole crew, ideally with the truck, in good light.</T></View></Pressable>}
        {f.side === 'logo' && <Pressable accessibilityRole="button" onPress={() => upload('logo')} disabled={!!busy} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{busy === 'logo' ? <ActivityIndicator color={C.green} /> : f.logo ? <Image source={{ uri: f.logo }} style={{ width: 52, height: 52 }} resizeMode="contain" /> : <Icon name="plus" />}</View>
          <View style={{ flex: 1 }}><T bold>{f.logo ? 'Replace your logo' : 'Upload your logo'}</T><T size={14} color={C.mut}>Works best on a white or clear background. It also shows next to your name.</T></View></Pressable>}
        {f.side === 'letters' && <>
          <T bold>Lettering style</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" contentContainerStyle={{ gap: 8, paddingRight: 8 }}>{LETTERING.map((l) => { const on = l.key === f.letters, size = l.key === 'script' ? 22 : l.key === 'tall' ? 20 : 18; return <Pressable key={l.key} accessibilityRole="radio" accessibilityLabel={`${l.label} lettering`} accessibilityState={{ checked: on }} onPress={() => { tap(); set('letters', l.key); }}
            style={{ height: 56, minWidth: 96, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : '#fff', borderWidth: on ? 0 : 1, borderColor: C.border }}>
            {/* Script letters lean past their box, so the label gets room on both sides and a taller line. */}
            <T numberOfLines={1} style={{ fontFamily: l.font, fontSize: size, lineHeight: Math.round(size * 1.45), paddingHorizontal: l.key === 'script' ? 6 : 2, color: on ? '#fff' : C.ink }}>{l.caps ? l.label.toUpperCase() : l.label}</T>
          </Pressable>; })}</ScrollView>
          <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Field label="Top line" value={f.line1} onChange={(v) => set('line1', v.slice(0, 14))} placeholder="Your company" /></View><View style={{ flex: 1 }}><Field label="Bottom line" value={f.line2} onChange={(v) => set('line2', v.slice(0, 14))} placeholder="Movers" /></View></View>
          <T size={14} color={C.mut}>Up to 14 letters a line. Pick the style closest to your logo.</T></>}
      </View>
      </ScrollView>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={[{ paddingTop: top + 4, paddingBottom: bar ? 120 + bottom : 40 + bottom }, column(READ)]}>
      <View style={{ padding: 20, gap: 14 }}>
        <H>Your business</H>
        <Field label="Business name" value={f.business} onChange={rename} auto="organization" hint="Customers see this on your card and profile." error={f.business.trim().length < 2 ? 'Enter your business name.' : undefined} />

        <H style={{ marginTop: 8 }}>How you price</H>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{PRICING.map((p) => { const on = f.pricing === p.key; return <Pressable key={p.key} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={p.title} onPress={() => { tap(); set('pricing', p.key); }}
          style={{ width: wide ? '48.5%' : (width - 50) / 2, minHeight: 74, padding: 12, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? C.green : C.border, backgroundColor: '#fff', gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T bold>{p.title}</T>{on && <Icon name="check" size={18} color={C.green} />}</View><T size={13} color={C.mut}>{p.sub}</T></Pressable>; })}</View>
        {f.pricing === 'hourly' && <HourlyInput value={f.rate} onChange={(v) => set('rate', v)} />}
        {f.pricing === 'start' && <StartInput value={f.start} onChange={(v) => set('start', v)} />}
        {f.pricing === 'quote' && <T color={C.mut}>Customers send their item list, and you reply with a price. Free for them.</T>}
        {f.pricing === 'custom' && <T color={C.mut}>You set a price for each move, for example after a call or a quick look.</T>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T size={14} color={C.mut}>Customers see:</T><T size={14} bold>{priceShown}</T></View>
        <Field label="Movers on a typical crew" value={f.crew} onChange={(v) => set('crew', v.replace(/\D/g, '').slice(0, 2))} keyboard="number-pad" />

        <H style={{ marginTop: 8 }}>Insurance</H>
        <T color={C.mut}>Pick what customers see on your profile.</T>
        <Choice title="We're insured" sub="Your profile says: Mover is insured." on={f.insurance === 'insured'} onPress={() => set('insurance', 'insured')} />
        <Choice title="We'll show it when we arrive" sub="Your profile says: Mover will show insurance upon arrival." on={f.insurance === 'on_request'} onPress={() => set('insurance', 'on_request')} />
        <Choice title="Don't show anything" on={!f.insurance || f.insurance === 'none'} onPress={() => set('insurance', 'none')} />

        <H style={{ marginTop: 8 }}>About you</H>
        <Field label="Description" value={f.description} onChange={(v) => set('description', v)} lines={4} placeholder="Who you are and what you're good at" />

        <ErrorLine text={err} />
        <Btn title={busy === 'save' ? 'Saving…' : 'Save changes'} disabled={!dirty || !!problem || !!busy} onPress={save} />
        {done && <T bold color={C.green} style={{ textAlign: 'center' }}>Profile updated successfully.</T>}

        <H style={{ marginTop: 14 }}>Services offered</H>
        <T color={C.mut}>Customers who pick one of these services under "Just need a hand?" find you.</T>
        <Btn kind="outline" title="Edit services" onPress={() => router.push('/edit-services')} />
        <H style={{ marginTop: 8 }}>Service areas</H>
        <T color={C.mut}>The cities you serve and the kinds of moves you take. Customers see them on your profile map.</T>
        <Btn kind="outline" title="Edit service areas" onPress={() => router.push('/edit-service-areas')} />

        <H style={{ marginTop: 14 }}>Photos of your work</H>
        <View style={{ gap: 4 }}><T bold>{photos.length >= 3 ? 'Your card shows a "real photos" tag' : `Add ${3 - photos.length} more ${3 - photos.length === 1 ? 'photo' : 'photos'} for a "real photos" tag`}</T><T size={14} color={C.mut}>Customers tap your card to see them. These save as soon as you add them.</T></View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{photos.map((u) => <Pressable key={u} accessibilityRole="button" accessibilityLabel="Remove photo" onLongPress={() => removePhoto(u)} onPress={() => removePhoto(u)}><Image source={{ uri: u }} style={{ width: 106, height: 80, borderRadius: 12, backgroundColor: C.fill }} /></Pressable>)}
          {photos.length < 5 && <Pressable accessibilityRole="button" onPress={() => upload('photo')} disabled={!!busy} style={{ width: 106, height: 80, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: '#A8A8A8', alignItems: 'center', justifyContent: 'center' }}>{busy === 'photo' ? <ActivityIndicator color={C.green} /> : <><Icon name="plus" /><T size={13} bold>Add photo</T></>}</Pressable>}</View>
        <T size={14} color={C.mut}>Up to 5. Tap a photo to remove it.</T>
      </View>
      </ScrollView>
    </View> : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: bar ? 120 + bottom : 40 + bottom }}>
      {/* The truck scrolls away with the page, so it never covers what's being edited. */}
      <View style={{ backgroundColor: tint, paddingTop: top + 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}><H size={width < 380 ? 25 : 30}>How customers see you</H><T color={C.mut}>Your card and profile. Changes show here right away; customers see them after you save.</T></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Preview your profile as customers see it" onPress={() => router.push('/mover/me')} style={{ height: 40, borderRadius: 99, backgroundColor: '#fff', paddingHorizontal: 14, justifyContent: 'center' }}><T size={14} bold>Preview</T></Pressable>
        <Round icon="gear" label="Settings" bg="#fff" size={40} onPress={() => router.push('/account')} />
      </View>
      <View style={{ backgroundColor: tint, alignItems: 'center', paddingTop: 6 }}>{draft.look === 'crew' && draft.cover ? <Image source={{ uri: draft.cover }} accessibilityLabel="Your crew photo" style={{ width: Math.min(340, pw - 40), height: 170, borderRadius: 16, marginVertical: 2 }} resizeMode="cover" /> : <Truck m={draft} w={Math.min(360, pw - 20)} />}</View>
      <View style={{ backgroundColor: tint, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 18, gap: 12 }}>
        <T bold>Truck color</T>
        <View style={{ gap: 14 }}>{[TRUCK_COLORS.slice(0, 4), TRUCK_COLORS.slice(4, 8)].map((row, i) => <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{row.map((c) => <Pressable key={c} accessibilityRole="radio" accessibilityLabel={`Truck color ${c}`} accessibilityState={{ checked: c === f.color }} onPress={() => { tap(); set('color', c); }}
          style={{ width: swatch, height: swatch, borderRadius: swatch, backgroundColor: c, borderWidth: c === f.color ? 4 : 0, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>{c === f.color && <Icon name="check" size={20} color={c === '#141414' ? '#fff' : '#141414'} />}</Pressable>)}</View>)}</View>
        <T bold style={{ marginTop: 4 }}>Pick your look</T>
        <Segments options={['Lettering', 'Logo', 'Crew photo'] as const} value={f.side === 'logo' ? 'Logo' : f.side === 'crew' ? 'Crew photo' : 'Lettering'} onChange={(v) => set('side', v === 'Logo' ? 'logo' : v === 'Crew photo' ? 'crew' : 'letters')} />
        <T size={14} color={C.mut} style={{ marginTop: -4 }}>{f.side === 'crew' ? 'A picture of your crew shows in place of the truck.' : f.side === 'logo' ? 'Your logo goes on the side of your truck.' : 'Your business name on your truck, in the style you pick.'}</T>
        {f.side === 'crew' && <Pressable accessibilityRole="button" onPress={() => upload('cover')} disabled={!!busy} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{busy === 'cover' ? <ActivityIndicator color={C.green} /> : f.cover ? <Image source={{ uri: f.cover }} style={{ width: 52, height: 52 }} resizeMode="cover" /> : <Icon name="plus" />}</View>
          <View style={{ flex: 1 }}><T bold>{f.cover ? 'Replace your crew photo' : 'Upload your crew photo'}</T><T size={14} color={C.mut}>Your whole crew, ideally with the truck, in good light.</T></View></Pressable>}
        {f.side === 'logo' && <Pressable accessibilityRole="button" onPress={() => upload('logo')} disabled={!!busy} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff', borderRadius: 16, padding: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: C.fill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{busy === 'logo' ? <ActivityIndicator color={C.green} /> : f.logo ? <Image source={{ uri: f.logo }} style={{ width: 52, height: 52 }} resizeMode="contain" /> : <Icon name="plus" />}</View>
          <View style={{ flex: 1 }}><T bold>{f.logo ? 'Replace your logo' : 'Upload your logo'}</T><T size={14} color={C.mut}>Works best on a white or clear background. It also shows next to your name.</T></View></Pressable>}
        {f.side === 'letters' && <>
          <T bold>Lettering style</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" contentContainerStyle={{ gap: 8, paddingRight: 8 }}>{LETTERING.map((l) => { const on = l.key === f.letters, size = l.key === 'script' ? 22 : l.key === 'tall' ? 20 : 18; return <Pressable key={l.key} accessibilityRole="radio" accessibilityLabel={`${l.label} lettering`} accessibilityState={{ checked: on }} onPress={() => { tap(); set('letters', l.key); }}
            style={{ height: 56, minWidth: 96, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : '#fff', borderWidth: on ? 0 : 1, borderColor: C.border }}>
            {/* Script letters lean past their box, so the label gets room on both sides and a taller line. */}
            <T numberOfLines={1} style={{ fontFamily: l.font, fontSize: size, lineHeight: Math.round(size * 1.45), paddingHorizontal: l.key === 'script' ? 6 : 2, color: on ? '#fff' : C.ink }}>{l.caps ? l.label.toUpperCase() : l.label}</T>
          </Pressable>; })}</ScrollView>
          <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Field label="Top line" value={f.line1} onChange={(v) => set('line1', v.slice(0, 14))} placeholder="Your company" /></View><View style={{ flex: 1 }}><Field label="Bottom line" value={f.line2} onChange={(v) => set('line2', v.slice(0, 14))} placeholder="Movers" /></View></View>
          <T size={14} color={C.mut}>Up to 14 letters a line. Pick the style closest to your logo.</T></>}
      </View>

      <View style={{ padding: 20, gap: 14 }}>
        <H>Your business</H>
        <Field label="Business name" value={f.business} onChange={rename} auto="organization" hint="Customers see this on your card and profile." error={f.business.trim().length < 2 ? 'Enter your business name.' : undefined} />

        <H style={{ marginTop: 8 }}>How you price</H>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{PRICING.map((p) => { const on = f.pricing === p.key; return <Pressable key={p.key} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={p.title} onPress={() => { tap(); set('pricing', p.key); }}
          style={{ width: wide ? '48.5%' : (width - 50) / 2, minHeight: 74, padding: 12, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? C.green : C.border, backgroundColor: '#fff', gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T bold>{p.title}</T>{on && <Icon name="check" size={18} color={C.green} />}</View><T size={13} color={C.mut}>{p.sub}</T></Pressable>; })}</View>
        {f.pricing === 'hourly' && <HourlyInput value={f.rate} onChange={(v) => set('rate', v)} />}
        {f.pricing === 'start' && <StartInput value={f.start} onChange={(v) => set('start', v)} />}
        {f.pricing === 'quote' && <T color={C.mut}>Customers send their item list, and you reply with a price. Free for them.</T>}
        {f.pricing === 'custom' && <T color={C.mut}>You set a price for each move, for example after a call or a quick look.</T>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T size={14} color={C.mut}>Customers see:</T><T size={14} bold>{priceShown}</T></View>
        <Field label="Movers on a typical crew" value={f.crew} onChange={(v) => set('crew', v.replace(/\D/g, '').slice(0, 2))} keyboard="number-pad" />

        <H style={{ marginTop: 8 }}>Insurance</H>
        <T color={C.mut}>Pick what customers see on your profile.</T>
        <Choice title="We're insured" sub="Your profile says: Mover is insured." on={f.insurance === 'insured'} onPress={() => set('insurance', 'insured')} />
        <Choice title="We'll show it when we arrive" sub="Your profile says: Mover will show insurance upon arrival." on={f.insurance === 'on_request'} onPress={() => set('insurance', 'on_request')} />
        <Choice title="Don't show anything" on={!f.insurance || f.insurance === 'none'} onPress={() => set('insurance', 'none')} />

        <H style={{ marginTop: 8 }}>About you</H>
        <Field label="Description" value={f.description} onChange={(v) => set('description', v)} lines={4} placeholder="Who you are and what you're good at" />

        <ErrorLine text={err} />
        <Btn title={busy === 'save' ? 'Saving…' : 'Save changes'} disabled={!dirty || !!problem || !!busy} onPress={save} />
        {done && <T bold color={C.green} style={{ textAlign: 'center' }}>Profile updated successfully.</T>}

        <H style={{ marginTop: 14 }}>Services offered</H>
        <T color={C.mut}>Customers who pick one of these services under "Just need a hand?" find you.</T>
        <Btn kind="outline" title="Edit services" onPress={() => router.push('/edit-services')} />
        <H style={{ marginTop: 8 }}>Service areas</H>
        <T color={C.mut}>The cities you serve and the kinds of moves you take. Customers see them on your profile map.</T>
        <Btn kind="outline" title="Edit service areas" onPress={() => router.push('/edit-service-areas')} />

        <H style={{ marginTop: 14 }}>Photos of your work</H>
        <View style={{ gap: 4 }}><T bold>{photos.length >= 3 ? 'Your card shows a "real photos" tag' : `Add ${3 - photos.length} more ${3 - photos.length === 1 ? 'photo' : 'photos'} for a "real photos" tag`}</T><T size={14} color={C.mut}>Customers tap your card to see them. These save as soon as you add them.</T></View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{photos.map((u) => <Pressable key={u} accessibilityRole="button" accessibilityLabel="Remove photo" onLongPress={() => removePhoto(u)} onPress={() => removePhoto(u)}><Image source={{ uri: u }} style={{ width: 106, height: 80, borderRadius: 12, backgroundColor: C.fill }} /></Pressable>)}
          {photos.length < 5 && <Pressable accessibilityRole="button" onPress={() => upload('photo')} disabled={!!busy} style={{ width: 106, height: 80, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: '#A8A8A8', alignItems: 'center', justifyContent: 'center' }}>{busy === 'photo' ? <ActivityIndicator color={C.green} /> : <><Icon name="plus" /><T size={13} bold>Add photo</T></>}</Pressable>}</View>
        <T size={14} color={C.mut}>Up to 5. Tap a photo to remove it.</T>
      </View>
    </ScrollView>}

    {/* Sticks above the tab bar while there are changes to save. */}
    {bar && <View style={{ position: 'absolute', left: wide ? pw : 0, right: 0, bottom, paddingHorizontal: wide ? 32 : 16, paddingTop: 10, paddingBottom: 12, backgroundColor: '#fff', borderTopWidth: 1, borderColor: C.line, gap: 6 }}>
      {done ? <View accessibilityLiveRegion="polite" style={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icon name="check" color={C.green} /><T bold color={C.green}>Profile updated successfully.</T></View>
        : <>{!!problem && <T size={14} color={C.red} style={{ textAlign: 'center' }}>{problem}</T>}{!!err && !problem && <T size={14} color={C.red} style={{ textAlign: 'center' }} numberOfLines={2}>{err}</T>}
          <Btn title={busy === 'save' ? 'Saving…' : 'Save changes'} disabled={!dirty || !!problem || !!busy} onPress={save} /></>}
    </View>}
  </KeyboardAvoidingView>;
}
