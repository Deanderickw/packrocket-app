import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { api } from '../../lib/live';
import { ReviewCard, type Review } from '../../ui/form';
import { back, H, Round, T, useTopGap } from '../../ui/kit';
import { C } from '../../ui/theme';

// Every review for one mover, in a sheet that scrolls. The overall rating stays on the profile.
export default function Reviews() {
  const topGap = useTopGap(20);
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [data, setData] = useState<{ list: Review[] } | null>(null), [err, setErr] = useState('');
  useEffect(() => { api.moverReviews(id).then((j) => setData({ list: j.reviews.map((x) => ({ id: x.id, rating: x.rating, comment: x.comment, customerName: x.customer_name, createdAt: x.created_at, moveDate: x.move_date, verified: !!x.verified, moverReply: x.mover_reply || '' })) })).catch((e) => setErr(e.message)); }, [id]);
  return <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ padding: 20, paddingTop: topGap, paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><H size={26}>Reviews</H><Round icon="close" label="Close" onPress={back} /></View>
    </View>
    {!data ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>{err ? <T color={C.mut}>{err}</T> : <ActivityIndicator color={C.green} />}</View>
      : <FlatList data={data.list} keyExtractor={(r) => r.id} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} renderItem={({ item }) => <ReviewCard r={item} mover={name} />} />}
  </View>;
}
