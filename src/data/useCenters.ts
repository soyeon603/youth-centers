import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Center, CenterType, Feature, Space } from '../types';
import { allCenters as bundled, usingSampleData as bundledIsSample } from './index';

type Row = {
  id: string; name: string; type: CenterType; address: string; sido: string; sigungu: string;
  lat: number; lng: number; phone: string | null; homepage: string | null; hours: string | null; reservation_url: string | null; reservation_source: string | null; image_url: string | null; image_source: string | null; spaces: Space[] | null;
  age_min: number; age_max: number; age_is_default: boolean; features: Feature[]; source: 'public' | 'manual';
};

const fromRow = (r: Row): Center => ({
  id: r.id, name: r.name, type: r.type, address: r.address, sido: r.sido, sigungu: r.sigungu,
  lat: r.lat, lng: r.lng, phone: r.phone ?? undefined, homepage: r.homepage ?? undefined, hours: r.hours ?? undefined, reservationUrl: r.reservation_url ?? undefined, reservationSource: r.reservation_source ?? undefined, imageUrl: r.image_url ?? undefined, imageSource: r.image_source ?? undefined, spaces: r.spaces ?? undefined,
  ageMin: r.age_min, ageMax: r.age_max, ageIsDefault: r.age_is_default, features: r.features ?? [], source: r.source,
});

/**
 * 센터 목록. 앱에 들어 있는 데이터(centers.json)로 바로 시작하고,
 * Supabase에서 최신 데이터를 받으면 교체합니다. 네트워크가 없어도 동작합니다.
 */
export function useCenters() {
  const [state, setState] = useState({ centers: bundled, isSample: bundledIsSample, source: 'bundled' as 'bundled' | 'supabase' });

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase
      .from('centers')
      .select('*')
      .order('name')
      .then(({ data, error }) => {
        if (!alive || error || !data?.length) return;
        setState({ centers: (data as Row[]).map(fromRow), isSample: false, source: 'supabase' });
      });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
